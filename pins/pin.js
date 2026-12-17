// Portable pin. No dependencies. Raw QR payload, no words or redirect.
function portablePin(latitude, longitude, name = '', note = '') {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  )
    throw new RangeError('Latitude, longitude out of bounds');
  if (typeof name !== 'string' || typeof note !== 'string') throw new TypeError('Expected text');
  // Quantize to seven decimal places; ties round towards positive infinity.
  const decimal = (n) => Math.round(n * 1e7) / 1e7 || 0;
  const lat = decimal(latitude),
    lng = decimal(longitude);
  const geo = `geo:${lat.toFixed(7)},${lng.toFixed(7)}`;
  return {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [lng, lat] },
    properties: { name, note, geo },
  };
}
function readPin(feature) {
  if (
    feature?.type !== 'Feature' ||
    feature.geometry?.type !== 'Point' ||
    !Array.isArray(feature.geometry.coordinates) ||
    feature.geometry.coordinates.length !== 2
  )
    throw Error('Expected one 2D point');
  const [lng, lat] = feature.geometry.coordinates;
  const { name, note, geo } = feature.properties || {};
  const pin = portablePin(lat, lng, name, note);
  if (geo !== pin.properties.geo) throw Error('Inconsistent coordinates');
  return pin;
}
if (typeof module !== 'undefined') module.exports = { portablePin, readPin };
