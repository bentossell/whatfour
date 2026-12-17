// Mapfold v2g. Global pair-based English codec; standalone, no remote lookups.
// Maps (row, col) directly to a 2-tuple (s, t) with 2D modular shears, never forming a cell scalar.
function MapfoldGlobal(words) {
  'use strict';
  const alphabet = '23456789CFGHJMPQRVWX',
    M = 7200000,
    N = 11520000,
    S = 12943900,
    T = 6408000;
  const index = new Map(words.map((s, i) => [s, i]));
  if (words.length !== 3600 || index.size !== 3600) throw Error('Invalid dictionary');
  const mod = (x, m) => ((x % m) + m) % m;
  function mix(u, r) {
    let x = (u ^ Math.imul(r, 0x9e3779b1)) >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d) >>> 0;
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b) >>> 0;
    return (x ^ (x >>> 16)) >>> 0;
  }
  function parity(a, b, c, d) {
    return (
      (Number(a > b) +
        Number(a > c) +
        Number(a > d) +
        Number(b > c) +
        Number(b > d) +
        Number(c > d)) &
      1
    );
  }
  function plus(row, col) {
    let s = alphabet[(row % 5) * 4 + (col % 4)];
    row = Math.floor(row / 5);
    col = Math.floor(col / 4);
    for (let i = 0; i < 5; i++) {
      s = alphabet[row % 20] + alphabet[col % 20] + s;
      row = Math.floor(row / 20);
      col = Math.floor(col / 20);
    }
    return s.slice(0, 8) + '+' + s.slice(8);
  }
  function fromPlus(s) {
    if (!/^[23456789CFGHJMPQRVWX]{8}\+[23456789CFGHJMPQRVWX]{3}$/i.test(s)) return null;
    const v = [...s.toUpperCase().replace('+', '')].map((c) => alphabet.indexOf(c));
    let r = 0,
      c = 0;
    for (let i = 0; i < 10; i += 2) {
      r = r * 20 + v[i];
      c = c * 20 + v[i + 1];
    }
    r = r * 5 + Math.floor(v[10] / 4);
    c = c * 4 + (v[10] % 4);
    return r >= M || c >= N ? null : cell(r, c);
  }
  function phrase(row, col) {
    const rq = Math.floor(row / 100),
      rr = row % 100;
    const cq = Math.floor(col / 89),
      cr = col % 89;
    let s = cq * 100 + rr,
      t = rq * 89 + cr;
    t = (t + mix(s, 1)) % T;
    s = (s + mix(t, 2)) % S;
    t = (t + mix(s, 3)) % T;
    s = (s + mix(t, 4)) % S;
    t = (t + mix(s, 5)) % T;
    const a = Math.floor(s / 3599),
      br = s % 3599,
      b = br >= a ? br + 1 : br;
    let v = Math.floor((1 + Math.sqrt(1 + 8 * t)) / 2);
    while ((v * (v - 1)) / 2 > t) v--;
    while (((v + 1) * v) / 2 <= t) v++;
    const u = t - (v * (v - 1)) / 2;
    const lo = a < b ? a : b,
      hi = a < b ? b : a;
    const skip = (x) => {
      if (x >= lo) x++;
      if (x >= hi) x++;
      return x;
    };
    let c = skip(u),
      d = skip(v);
    if (parity(a, b, c, d)) [c, d] = [d, c];
    return words[a] + '.' + words[b] + '.' + words[c] + '.' + words[d];
  }
  function cell(row, col) {
    const south = row / 40000 - 90,
      west = col / 32000 - 180;
    return {
      row,
      col,
      lat: south + 0.5 / 40000,
      lng: west + 0.5 / 32000,
      south,
      west,
      north: south + 1 / 40000,
      east: west + 1 / 32000,
      plus: plus(row, col),
      words: phrase(row, col),
      version: 'v2g',
    };
  }
  function encode(lat, lng) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
      return null;
    const r = Math.round(lat * 1e9) + 9e10,
      c = Math.round(lng * 1e9) + 18e10;
    return cell(Math.min(M - 1, Math.floor(r / 25000)), Math.floor(c / 31250) % N);
  }
  function decode(text) {
    if (typeof text !== 'string') return null;
    const sText = text.trim().toLowerCase();
    if (!/^[a-z]+(?:[.\s]+[a-z]+){3}$/.test(sText)) return null;
    const ids = sText.split(/[.\s]+/).map((w) => index.get(w));
    if (ids.includes(undefined) || new Set(ids).size !== 4) return null;
    const [a, b, c, d] = ids;
    if (parity(a, b, c, d)) return null;
    let s = a * 3599 + (b > a ? b - 1 : b);
    if (s >= S) return null;
    const lo = a < b ? a : b,
      hi = a < b ? b : a;
    const unskip = (x) => x - Number(x > lo) - Number(x > hi);
    const c0 = c < d ? c : d,
      d0 = c < d ? d : c;
    const u = unskip(c0),
      v = unskip(d0);
    let t = (v * (v - 1)) / 2 + u;
    if (t >= T) return null;
    t = mod(t - mix(s, 5), T);
    s = mod(s - mix(t, 4), S);
    t = mod(t - mix(s, 3), T);
    s = mod(s - mix(t, 2), S);
    t = mod(t - mix(s, 1), T);
    const cq = Math.floor(s / 100),
      rr = s % 100;
    const rq = Math.floor(t / 89),
      cr = t % 89;
    const row = rq * 100 + rr,
      col = cq * 89 + cr;
    if (row >= M || col >= N) return null;
    return cell(row, col);
  }
  return { encode, decode, fromPlus, has: (w) => index.has(w) };
}
if (typeof module !== 'undefined') module.exports = MapfoldGlobal;
