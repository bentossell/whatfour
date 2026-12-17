'use strict';
const assert = require('node:assert/strict'),
  codec = require('../index.cjs');
const list = require('./vectors.json');
const roles = require('../data/grammar-v2.json').roles;
assert.equal(new Set(roles.flat()).size, roles.flat().length);
assert(roles[3].every((w) => !codec.base.has(w)));
assert.deepEqual(
  roles.map((l) => l.length),
  [1095, 852, 732, 1302],
);
for (const coords of [
  [91, 0],
  [-91, 0],
  [0, 181],
  [0, -181],
  [NaN, 0],
  [Infinity, 0],
])
  assert.equal(codec.encode(...coords), null);
assert.equal(codec.encode(0, 180).plus, codec.encode(0, -180).plus);
assert.equal(codec.decode('salty.blackbird.flings'), null);
assert.equal(codec.fromPlus('9C3XGW4F+5R'), null);
function orders(words) {
  if (!words.length) return [[]];
  return words.flatMap((w, i) => orders(words.filter((_, j) => j !== i)).map((p) => [w, ...p]));
}
const upper = 'V2/SALTY.BLACKBIRD.FLINGS.CHOCOLATES/9c3xgw4f+5rx';
for (const text of [upper, '#' + upper]) assert.equal(codec.checked(text).plus, '9C3XGW4F+5RX');
const upperGlobal = 'V2G/PLAYPEN.PAPERBOY.VALET.HEDGEHOG/9c3xgw4f+5rx';
for (const text of [upperGlobal, '#' + upperGlobal])
  assert.equal(codec.checked(text).plus, '9C3XGW4F+5RX');
for (const bad of [null, undefined, {}, 1, upper + ' ', '##' + upper])
  assert.equal(codec.checked(bad), null);
assert.equal(codec.encode(0, 0).version, 'v2g');
let scenes = 0;
for (const { lat, lng, words, plus, version, global } of list) {
  const a = codec.encode(lat, lng),
    b = codec.base.fromPlus(plus);
  assert.equal(a.plus, plus);
  assert.equal(a.words, words);
  assert.equal(a.version, version);
  assert.equal(b.words, global);
  assert.equal(codec.fromPlus(plus).words, words);
  for (const [v, w] of [
    [version, words],
    ['v2g', global],
  ]) {
    if (!w) continue;
    const q = codec.checked(`${v}/${w}/${plus}`);
    assert(q && q.row === b.row && q.col === b.col);
    for (const other of ['v0', 'v1', 'v2', 'v2g', 'v3'])
      if (other !== v) assert.equal(codec.checked(`${other}/${w}/${plus}`), null);
    assert.equal(codec.decode(w.split('.').slice(1).join('.')), null);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < i; j++) {
        const a = w.split('.');
        [a[i], a[j]] = [a[j], a[i]];
        assert.equal(codec.decode(a.join('.')), null);
      }
    if (v === 'v2') {
      scenes++;
      for (const p of orders(w.split('.')))
        if (p.join('.') !== w) assert.equal(codec.decode(p.join('.')), null);
    }
  }
}
for (const text of [
  'v2g/salty.blackbird.flings/9C3XGW4F+5RX',
  'v2/playpen.paperboy.valet.hedgehog/9C3XGW4F+5RX',
  'v2g/playpen.paperboy.valet.hedgehog/9C3XGW4F+5R2',
  'v2/salty.blackbird.flings.chocolates/9C3XGW4F+5R2',
  'v0/silver.river.paper.boat/9C3XGW4F+5RX',
  'v1/bubbly.beavers.push.buttercups/9C3XGW4F+5RX',
])
  assert.equal(codec.checked(text), null);
for (const w of ['playpen.paperboy.valet.hedgehog', 'salty.blackbird.flings.chocolates'])
  assert.equal(codec.decode(w).plus, '9C3XGW4F+5RX');
assert(scenes > 0);
console.log(
  'WhatFour: ' +
    list.length +
    ' locations, both v2/v2g formats, boundaries, order and mismatch tests passed.',
);
