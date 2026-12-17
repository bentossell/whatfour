function pinDecimal(n) {
  return Math.round(n * 1e7) / 1e7 || 0;
}
// Generates a self-contained fragment. The output needs no script, CSS file,
// iframe, cookie, or request to a widget server. Only explicit clicks navigate.
function makeSpotHTML(pin, opts, qrFactory) {
  'use strict';
  const { lat, lng } = pin;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
    throw Error('Invalid location');
  const coords = [lat, lng].map((x) => pinDecimal(x).toFixed(7)),
    ll = coords.join(','),
    geo = 'geo:' + ll;
  const esc = (t) =>
    String(t)
      .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g, ' ')
      .trim()
      .replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
      );
  const title = esc(opts.title || '') || 'Find us',
    hint = esc(opts.hint || '');
  const maps = [
    ['Google Maps', 'https://www.google.com/maps/dir/?api=1&destination=' + ll],
    ['Apple Maps', 'https://maps.apple.com/?daddr=' + ll],
    ['Waze', 'https://waze.com/ul?ll=' + ll + '&navigate=yes'],
    [
      'OpenStreetMap',
      `https://www.openstreetmap.org/?mlat=${coords[0]}&mlon=${coords[1]}#map=19/${coords[0]}/${coords[1]}`,
    ],
  ];
  const to = (i) => `href="${esc(maps[i][1])}" target="_blank" rel="noopener noreferrer"`;
  const primary = opts.apple ? 1 : 0;
  if (opts.mode === 'link') return `<a ${to(primary)}>Directions to ${title}</a>`;
  const dark = opts.dark,
    ink = dark ? '#ededea' : '#1c1c1a',
    bg = dark ? '#1c1c1b' : '#fff',
    secondary = dark ? '#bdbdb7' : '#62625f',
    rule = dark ? '#393937' : '#e4e4e1',
    accent = dark ? '#8aa9ff' : '#2456f5';
  const font = 'Inter,-apple-system,BlinkMacSystemFont,Segoe UI,Arial,sans-serif';
  const icon = (d, n = 16) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;display:block"><path d="${d}"/></svg>`;
  const arrow = icon('M12 2 2 12l10 10 10-10zM8 14v-3h8m-2.5-2.5L16 11l-2.5 2.5', 18);
  const cta = `box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:999px;background:${ink};color:${bg};font:500 15px/20px ${font};text-decoration:none;padding:12px 19px;cursor:pointer;list-style:none;letter-spacing:-.2px;text-transform:none;`;
  if (opts.mode === 'button')
    return `<a ${to(primary)} aria-label="Directions to ${title}" style="${cta}">${arrow}Get directions</a>`;
  let qr = '';
  if (opts.qr) {
    const q = qrFactory(0, 'M');
    q.addData(geo);
    q.make();
    const src = q.createDataURL(3, 12);
    qr = `<img src="${src}" alt="GPS QR code: ${ll}" width="99" height="99" style="display:block;margin:0;max-width:100%;width:99px;height:auto;image-rendering:pixelated;border-radius:6px;background:white;border:0"/>`;
  }
  const label = `<div style="font:500 21px/1.23 ${font};letter-spacing:-.6px;color:${ink};overflow-wrap:anywhere" dir="auto">${title}</div>`;
  const note = hint
    ? `<div dir="auto" style="font:400 14px/1.45 ${font};color:${secondary};overflow-wrap:anywhere;margin-top:6px">${hint}</div>`
    : '';
  const links = maps
    .map(
      ([name], i) =>
        `<a ${to(i)} style="color:${ink};font:400 14px/20px ${font};display:flex;justify-content:space-between;align-items:center;text-decoration:none;padding:12px 2px;border-bottom:1px solid ${rule}">${name}<span aria-hidden="true">↗</span></a>`,
    )
    .join('');
  const { sub, pinLink } = addressParts(pin, opts, { accent, font, ink, secondary });
  const backup = `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px 8px;margin-top:12px;color:${secondary}"><span dir="ltr" style="user-select:all;font:400 11px/20px ui-monospace,monospace;overflow-wrap:anywhere">${coords.join(', ')}</span>${pinLink}</div>`;
  return `<div data-spot="1" style="box-sizing:border-box;width:100%;max-width:440px;padding:18px 18px 13px;border:1px solid ${rule};border-radius:14px;background:${bg};text-align:left;font:400 14px/1.4 ${font};color:${ink};text-transform:none;letter-spacing:normal;direction:ltr"><div style="display:flex;flex-wrap:wrap;gap:10px 12px;align-items:center;justify-content:space-between;margin-bottom:16px"><div style="flex:1 1 124px;min-width:0">${label}${sub}${note}</div>${qr}</div><details style="display:block;margin:0;padding:0;border:0;background:none"><summary style="${cta}width:100%">${arrow}Directions</summary>${links}</details>${backup}</div>`;
}
// BEGIN ADDRESS PARTS
// Both the map's Copy action and embedded cards carry the full verification code.
function fullLink({ words, plus }) {
  return `https://whatfour.org/#${words}/${plus}`;
}
function addressParts({ plus, words, version }, opts, { accent, font, ink, secondary }) {
  const showWords = !!(
    opts.words &&
    words &&
    plus &&
    /^[a-z]+(?:\.[a-z]+){3}$/.test(words) &&
    /^[23456789CFGHJMPQRVWX]{8}\+[23456789CFGHJMPQRVWX]{3}$/.test(plus) &&
    /^v2g?$/.test(version)
  );
  const dot = `<span style="color:${accent}">.</span><wbr>`;
  const sub = showWords
    ? `<div style="font:500 16px/1.4 ${font};color:${ink};letter-spacing:-.35px;overflow-wrap:anywhere;margin:5px 0 0">${words.split('.').join(dot)}</div>`
    : '';
  const pinLink = showWords
    ? `<a href="${fullLink({ words, plus })}" rel="noopener noreferrer" target="_blank" style="color:${secondary};text-decoration:underline;text-underline-offset:3px;font:400 12px/20px ${font}">View pin ↗</a>`
    : '';
  return { sub, pinLink };
}
// END ADDRESS PARTS
if (typeof module !== 'undefined') module.exports = makeSpotHTML;
