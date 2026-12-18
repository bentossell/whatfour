// This CLI always writes into the source tree, even when invoked from elsewhere.
process.chdir(__dirname);
const { converter, inlineJSON } = require('./scripts/offline.js');
const { logo, head, host, selfHosted, scriptHashes } = require('./site/branding.cjs');
const { locked } = require('./scripts/restore.cjs');
for (const [file, hash] of Object.entries(locked)) {
  if (
    require('node:crypto')
      .createHash('sha256')
      .update(require('fs').readFileSync(file))
      .digest('hex') !== hash
  )
    throw Error(`Published address data changed: ${file}`);
}
const fs = require('fs'),
  read = (p) => fs.readFileSync(p, 'utf8'),
  nm = 'node_modules/',
  codec = read('src/global-v2.js');
function normalizeHost(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '');
}
function tokenOrigin(jwt) {
  const parts = String(jwt || '').split('.');
  if (parts.length !== 3) return '';
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return typeof payload.origin === 'string' ? normalizeHost(payload.origin) : '';
  } catch {
    return '';
  }
}
function parseMapkitTokens(env) {
  const hosts = Object.create(null);
  let fallback = '';
  const add = (raw, explicitHost = '') => {
    const token = String(raw || '').trim();
    if (!token) return;
    const hostKey = normalizeHost(explicitHost) || tokenOrigin(token);
    if (!hostKey || hostKey === '*' || hostKey === 'default') fallback = token;
    else hosts[hostKey] = token;
  };
  for (const part of String(env.MAPKIT_TOKEN || '')
    .split(/[\s,]+/)
    .filter(Boolean))
    add(part);
  if (env.MAPKIT_TOKEN_MAPFOLD) add(env.MAPKIT_TOKEN_MAPFOLD, tokenOrigin(env.MAPKIT_TOKEN_MAPFOLD) || 'mapfold.org');
  if (env.MAPKIT_TOKENS) {
    const raw = String(env.MAPKIT_TOKENS).trim();
    if (raw.startsWith('{')) {
      for (const [k, v] of Object.entries(JSON.parse(raw))) add(v, k);
    } else {
      for (const part of raw.split(/[\s,]+/).filter(Boolean)) add(part);
    }
  }
  return { hosts, default: fallback };
}
const mapkitTokens = parseMapkitTokens(process.env),
  hasMapkit = Boolean(mapkitTokens.default || Object.keys(mapkitTokens.hosts).length);
function fill(s, o) {
  for (const [a, b] of Object.entries(o)) {
    if (!s.includes(a)) throw Error(a);
    s = s.replace(a, () => b);
  }
  return s;
}
require('./tests/conformance.cjs');
const packageFiles = require('./scripts/archive-files.json');
const packageData = Object.fromEntries(packageFiles.map((file) => [file, read(file)]));
const packageDigest = Object.fromEntries(
  packageFiles.map((file) => [
    file,
    require('node:crypto').createHash('sha256').update(packageData[file]).digest('hex'),
  ]),
);
const documentBundle = {
  status: 'WhatFour English v2/v2g. See RIGHTS.md for software, specification and data licences.',
  sha256: packageDigest,
  files: packageData,
};
const portable = converter(packageData);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/offline.html', portable);
if (process.argv.includes('--offline')) process.exit(0);
fs.copyFileSync('site/favicon.svg', 'dist/favicon.svg');
fs.copyFileSync('site/icons/favicon.ico', 'dist/favicon.ico');
fs.copyFileSync('site/icons/apple-touch-icon.png', 'dist/apple-touch-icon.png');
const crypto = require('node:crypto');
const assetDir = 'dist/assets';
fs.rmSync(assetDir, { recursive: true, force: true });
fs.mkdirSync(assetDir, { recursive: true });
function writeAsset(base, ext, content) {
  const digest = crypto.createHash('sha256').update(content).digest('hex').slice(0, 12);
  const rel = `assets/${base}.${digest}.${ext}`;
  fs.writeFileSync('dist/' + rel, content);
  return rel;
}
const archiveAsset = writeAsset('archive', 'js', `var ARCHIVE=${inlineJSON(documentBundle)};\n`);
const maplibreJsAsset = writeAsset(
  'maplibre-gl',
  'js',
  read(nm + 'maplibre-gl/dist/maplibre-gl.js').replace(/\/\/# sourceMappingURL=.*/g, ''),
);
const maplibreCssAsset = writeAsset(
  'maplibre-gl',
  'css',
  read(nm + 'maplibre-gl/dist/maplibre-gl.css'),
);
const credits = [
  read('licenses/qr-license.txt'),
  read('licenses/Lucide.txt'),
  require('./scripts/web-notices.cjs'),
].join('\n');
const app =
  read(nm + 'qrcode-generator/dist/qrcode.js') +
  '\n' +
  `const WEB_NOTICES=${inlineJSON(credits)};\n` +
  `const OFFLINE_SCRIPTS=${inlineJSON(scriptHashes(portable))};\n` +
  `const MAPLIBRE_ASSETS=${inlineJSON({ js: maplibreJsAsset, css: maplibreCssAsset })};\n` +
  (hasMapkit ? '' : `var MAPKIT_TOKENS=${inlineJSON(mapkitTokens)};\n`) +
  [
    read('scripts/offline.js'),
    read('pins/pin.js'),
    `const destinations=${inlineJSON(JSON.parse(read('site/landmarks.json')))};`,
    ...['site/app.js', 'site/interaction.js', 'site/locations.js', 'site/feedback.js', 'site/embed/widget.js', 'site/embed/panel.js', 'site/embed/map.js']
      .map(read)
      .map(host),
    'route(true);\nstartMap();',
  ].join('\n');
const appAsset = writeAsset('app', 'js', app);
const earlyHead = hasMapkit
  ? '<link rel="preconnect" href="https://cdn.apple-mapkit.com" crossorigin />\n' +
    `<script>var MAPKIT_TOKENS=${inlineJSON(mapkitTokens)};window.__mapkitBoot=(function(){if(navigator.onLine===false)return null;var h=(location.hostname||'').toLowerCase(),m=MAPKIT_TOKENS.hosts||{},t=(h&&m[h])||'';if(!t&&h)for(var k in m)if(k.startsWith('*.')&&h.endsWith(k.slice(1))&&h.length>k.length-1){t=m[k];break}t=t||MAPKIT_TOKENS.default||'';if(!t)return null;var s=document.createElement('script');s.src='https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js';s.crossOrigin='anonymous';s.async=true;var p=new Promise(function(ok,err){s.onload=function(){ok(t)};s.onerror=err});document.head.append(s);return p})();</script>`
  : '';
const scriptsBlock =
  `<script src="${archiveAsset}" defer></script>\n    <script src="${appAsset}" defer></script>`;
const html = fill(host(read('site/page.html')).replaceAll('<!--LOGO-->', logo), {
  '<!--HEAD-->': head('/', 'Four words, a QR code and directions for any spot on Earth.'),
  '<!--EARLY-->': earlyHead,
  '/*CORE*/': codec,
  '/*STYLES*/': read('site/styles.css'),
  '/*PAIRED*/': read('src/paired-v2.js'),
  '<!--SCRIPTS-->': scriptsBlock,
  '/*WEBCSS*/': read('site/embed/panel.css'),
  '<!--WEBSITE-->': read('site/embed/panel.html')
    .replace('Add to your website', 'Embed')
    .replace('<!--MAP_EDIT-->', '<button class="btn" id="editEmbed" aria-expanded="false"><i data-i="pencil"></i>Edit</button>'),
  INTER64: fs
    .readFileSync(nm + '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')
    .toString('base64'),
  MONO64: fs
    .readFileSync(nm + '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2')
    .toString('base64'),
});
// Allow only scripts emitted by this build (plus Apple MapKit JS when MAPKIT_TOKEN is set).
// MapLibre uses blob workers.
const appleDomains = hasMapkit ? ' https://*.apple-mapkit.com https://*.ls.apple.com' : '';
const policy = [
  "default-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  `script-src 'self' ${scriptHashes(html)}${hasMapkit ? ' https://cdn.apple-mapkit.com' : ''}`,
  'worker-src blob:',
  "style-src 'self' 'unsafe-inline'",
  `font-src data:${hasMapkit ? ' https://*.apple-mapkit.com' : ''}`,
  `img-src 'self' data: blob:${appleDomains} https://tiles.openfreemap.org`,
  `connect-src${appleDomains} https://tiles.openfreemap.org https://photon.komoot.io blob: data:`,
].join('; ');
fs.writeFileSync(
  'dist/index.html',
  fill(html, { '<!--CSP-->': `<meta http-equiv="Content-Security-Policy" content="${policy}">` }),
);
require('./site/embed/production.cjs');
const config = JSON.parse(read('vercel.json'));
if (selfHosted)
  config.redirects = config.redirects.filter(
    (r) => !r.destination.startsWith('https://whatfour.org/'),
  );
fs.writeFileSync('dist/vercel.json', JSON.stringify(config, null, 2) + '\n');
