// Compare cell centres, not points on a boundary: floating point implementations
// can pick opposite sides of an exact edge. Boundary behaviour is fixed by SPEC.md.
const assert = require('node:assert/strict');
const { OpenLocationCode } = require('open-location-code');
const reference = new OpenLocationCode();
const codec = require('../index.cjs');
function check(lat, lng) {
  const pin = codec.encode(lat, lng);
  assert.equal(reference.encode(pin.lat, pin.lng, 11), pin.plus);
  const cell = reference.decode(pin.plus);
  assert(Math.abs(cell.latitudeCenter - pin.lat) < 1e-10);
  assert(Math.abs(cell.longitudeCenter - pin.lng) < 1e-10);
}
for (const { lat, lng } of require('./vectors.json')) check(lat, lng);
let seed = 427;
const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32;
for (let i = 0; i < 10000; i++) check(random() * 180 - 90, random() * 360 - 180);
console.log('Plus Code centres agree on fixtures and 10,000 sampled locations');
