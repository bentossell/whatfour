"""Check the Python reader against the JavaScript implementation. Node 20+, Python 3.9+."""

import json, subprocess, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from whatfour import decode, read_fragment, resolve, BASE

program = r"""
const fs=require('fs'),base=require('./src/global-v2.js')(fs.readFileSync('data/english-global.txt','utf8').trim().split('\n'));
const current=require('./index.cjs'),cases=[];
function add(o){cases.push([o.version,o.words,o.plus,o.lat,o.lng])}
for (const {lat,lng} of require('./tests/vectors.json')){add(base.encode(lat,lng));add(current.encode(lat,lng))}
let seed=19,rand=()=>seed=(Math.imul(1664525,seed)+1013904223)>>>0;
for(let i=0;i<10000;i++){
  add(base.encode((rand()%7200000+.5)/40000-90,(rand()%11520000+.5)/32000-180));
}
// 10,000 real v2 cells, deterministic and distributed across occupied tiles.
const centers = require('./tests/vectors.json').filter(v => v.version === 'v2');
let v2=0;
for(let i=0;i<200000 && v2<10000;i++){
  const c = centers[rand() % centers.length];
  const dlat = ((rand() % 4000) - 2000) * 0.0005;
  const dlng = ((rand() % 4000) - 2000) * 0.0005;
  const p = current.encode(Math.max(-89.9, Math.min(89.9, c.lat + dlat)), Math.max(-179.9, Math.min(179.9, c.lng + dlng)));
  if(p && p.version==='v2'){add(p);v2++}
}
if(v2!==10000)throw Error('Too few v2 examples: ' + v2);
console.log(JSON.stringify(cases));"""
records = json.loads(
    subprocess.run(
        ["node", "-e", program], cwd=BASE, check=True, capture_output=True, text=True
    ).stdout
)
for v, w, code, lat, lng in records:
    got = read_fragment(f"#{v}/{w}/{code}")
    assert abs(got["lat"] - lat) < 1e-10 and abs(got["lng"] - lng) < 1e-10 and got["checked"]
for fragment in [
    "#v2/salty.blackbird.flings.chocolates/9C3XGW4F+5R2",
    "#v2g/salty.blackbird.flings.chocolates/9C3XGW4F+5RX",
    "#v2/blackbird.salty.flings.chocolates/9C3XGW4F+5RX",
    "#v2/playpen.paperboy.valet.hedgehog/9C3XGW4F+5RX",
    "#v2g/paperboy.playpen.valet.hedgehog/9C3XGW4F+5RX",
    "#v0/silver.river.paper.boat/9C3XGW4F+5RX",
    "#v1/bubbly.beavers.push.buttercups/9C3XGW4F+5RX",
]:
    try:
        read_fragment(fragment)
    except ValueError:
        continue
    raise AssertionError(fragment)
assert not decode("playpen paperboy valet hedgehog")["checked"]
print(len(records), "cross-implementation v2/v2g address checks OK")

fragment = "V2/SALTY.BLACKBIRD.FLINGS.CHOCOLATES/9c3xgw4f+5rx"
for text in (fragment, "#" + fragment):
    assert read_fragment(text)["plus"] == "9C3XGW4F+5RX"
assert resolve("https://example.invalid/#" + fragment.replace("+", "%2B"))["plus"] == "9C3XGW4F+5RX"
for text in (None, 0, "#" + fragment + " ", "##" + fragment, "https://example.invalid/"):
    try:
        resolve(text) if isinstance(text, str) else read_fragment(text)
    except ValueError:
        continue
    raise AssertionError("Invalid fragment accepted")
