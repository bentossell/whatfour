const invalidPin =
  'Check the coordinates, full Plus Code or WhatFour link. Four words alone cannot verify a pin.';
function examplePin(lat, lng) {
  return codec.encode(lat, lng);
}
function readPin(t) {
  const gps = readCoordinates(t);
  if (gps) return { ...examplePin(gps.lat, gps.lng), ...gps };
  try {
    t = decodeURIComponent(t);
  } catch {
    return null;
  }
  const fragment = t.replace(/^(?:https?:\/\/[^\s#]*#|#)/i, '');
  return codec.checked(fragment) || codec.fromPlus(t);
}
