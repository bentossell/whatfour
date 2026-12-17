import json, random, subprocess
from pin import portable_pin, read_pin

random.seed(9274)
pairs = [
    [51.5054875, -0.0753906],
    [90, 180],
    [-90, -180],
    [0, 0],
    [-0.00000005, 0.00000005],
    [-0.00000001, -0.000000001],
]
pairs += [[random.uniform(-90, 90), random.uniform(-180, 180)] for _ in range(10000)]
script = """const {portablePin,readPin}=require('./pin.js');
for(const n of [-1e-8,-5e-8,-0]){
  const point=portablePin(n,n).geometry.coordinates;
  require('node:assert/strict').deepEqual(point,[0,0]);
}
const pairs=JSON.parse(require('fs').readFileSync(0,'utf8'));
console.log(JSON.stringify(pairs.map(([a,b])=>readPin(portablePin(a,b,'École','左')))));
for (const bad of [[NaN,0],[0,181],[-91,0],[false,1]]) {try { portablePin(...bad) } catch { continue } throw Error('invalid accepted')}
const bad=portablePin(20,40);bad.geometry.coordinates.reverse();require('node:assert').throws(()=>readPin(bad));"""
js = json.loads(
    subprocess.run(
        ["node", "-e", script], input=json.dumps(pairs), text=True, check=True, capture_output=True
    ).stdout
)
assert len(js) == len(pairs)
for q, (lat, lng) in zip(js, pairs):
    assert read_pin(q) == q == portable_pin(lat, lng, "École", "左")
assert js[0]["properties"]["geo"] == "geo:51.5054875,-0.0753906"
bad = portable_pin(20, 40)
bad["geometry"]["coordinates"].reverse()
try:
    read_pin(bad)
except ValueError:
    pass
else:
    raise AssertionError("inconsistent pin")
for a, b in [(None, 0), (0, 181), (-91, 0), (False, 1), (1, float("nan"))]:
    try:
        portable_pin(a, b)
    except ValueError:
        continue
    raise AssertionError("invalid coordinates")
print(len(js), "cross-language pin checks OK")
