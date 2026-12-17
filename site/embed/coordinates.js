function readCoordinates(t) {
  const m = t.match(/^(?:geo:)?\s*([+-]?\d+(?:\.\d+)?)\s*(?:,\s*|\s+)([+-]?\d+(?:\.\d+)?)$/i);
  if (!m || Math.abs(+m[1]) > 90 || Math.abs(+m[2]) > 180) return null;
  return { lat: pinDecimal(+m[1]), lng: pinDecimal(+m[2]) };
}
