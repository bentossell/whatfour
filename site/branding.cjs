function parseOrigin(value, name) {
  const url = new URL(value);
  if (url.origin !== value || !/^https?:\/\/[a-zA-Z0-9.-]+(?::\d+)?$/.test(value))
    throw Error(`${name} must be a plain HTTP(S) origin with no trailing slash`);
  return value;
}
const origin = parseOrigin(process.env.WHATFOUR_ORIGIN || 'https://whatfour.org', 'WHATFOUR_ORIGIN');
const selfHosted = origin !== 'https://whatfour.org';
const permalinkOrigin = parseOrigin(
  process.env.WHATFOUR_PERMALINK_ORIGIN || origin,
  'WHATFOUR_PERMALINK_ORIGIN',
);
const host = (text) => {
  // Canonical navigation and shared map links can have different origins on a mirror.
  const out = text.replace(/https:\/\/whatfour\.org(\/#)?/g, (_, hash) =>
    hash ? permalinkOrigin + hash : origin,
  );
  if (!selfHosted) return out;
  return out
    .replaceAll('href="/pin"', 'href="/pin.html"')
    .replaceAll(`href="${origin}/pin"`, `href="${origin}/pin.html"`)
    .replaceAll(`href="${origin}/embed"`, `href="${origin}/embed.html"`);
};
const fs = require('node:fs');
const mark = fs.readFileSync(__dirname + '/brand.svg', 'utf8').trim();
const logo = fs.readFileSync(__dirname + '/logo.svg', 'utf8').trim();
const faviconSvg = fs.readFileSync(__dirname + '/favicon.svg', 'utf8').trim();
const favicon = `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(faviconSvg)}"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="/apple-touch-icon.png">`;
function head(path, description) {
  return host(
    `${favicon}\n<link rel="canonical" href="https://whatfour.org${path}"><meta name="description" content="${description}"><meta property="og:site_name" content="WhatFour"><meta property="og:title" content="WhatFour · ${description}"><meta property="og:description" content="Share a precise location, a note and a QR code. No app or account required.">`,
  );
}
function scriptHashes(html) {
  const scripts = Array.from(html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))
    .filter(([, attrs]) => !/\bsrc\s*=/i.test(attrs))
    .map(([, , source]) => {
      const hash = require('node:crypto')
        .createHash('sha256')
        .update(source.replace(/\r\n?/g, '\n'))
        .digest('base64');
      return `'sha256-${hash}'`;
    });
  if (!scripts.length) throw Error('No inline scripts found');
  return scripts.join(' ');
}
module.exports = { logo, mark, faviconSvg, head, host, selfHosted, origin, permalinkOrigin, scriptHashes };
