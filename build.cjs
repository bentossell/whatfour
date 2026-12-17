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
  codec = read('src/core.js') + '\n' + read('src/scenes.js');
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
  status: 'WhatFour English v0/v1/v2. See RIGHTS.md for software, specification and data licences.',
  sha256: packageDigest,
  files: packageData,
};
const portable = converter(packageData);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/offline.html', portable);
if (process.argv.includes('--offline')) process.exit(0);
const credits = [
  read('licenses/qr-license.txt'),
  read('licenses/Lucide.txt'),
  require('./scripts/web-notices.cjs'),
].join('\n');
const app =
  `const ARCHIVE=${inlineJSON(documentBundle)};\nconst WEB_NOTICES=${inlineJSON(credits)};\n` +
  `const OFFLINE_SCRIPTS=${inlineJSON(scriptHashes(portable))};\n` +
  [
    read('scripts/offline.js'),
    read('pins/pin.js'),
    ...['site/app.js', 'site/embed/widget.js', 'site/embed/panel.js', 'site/embed/map.js']
      .map(read)
      .map(host),
  ].join('\n');
const html = fill(host(read('site/page.html')).replaceAll('<!--LOGO-->', logo), {
  '<!--HEAD-->': head('/', 'Four words, a QR code and directions for any spot on Earth.'),
  '/*CORE*/': codec,
  '/*STYLES*/': read('site/styles.css'),
  '/*PAIRED*/': read('src/paired-v2.js'),
  '/*APPLICATION*/': app,
  '/*WEBCSS*/': read('site/embed/panel.css'),
  '<!--WEBSITE-->': read('site/embed/panel.html'),
  '/*QRLIB*/': read(nm + 'qrcode-generator/dist/qrcode.js'),
  '/*MAPLIB*/': read(nm + 'maplibre-gl/dist/maplibre-gl.js').replace(
    /\/\/# sourceMappingURL=.*/g,
    '',
  ),
  '/*MAPCSS*/': read(nm + 'maplibre-gl/dist/maplibre-gl.css'),
  INTER64: fs
    .readFileSync(nm + '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')
    .toString('base64'),
  MONO64: fs
    .readFileSync(nm + '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2')
    .toString('base64'),
});
// Allow only scripts emitted by this build. MapLibre uses blob workers.
const policy = [
  "default-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  `script-src ${scriptHashes(html)}`,
  'worker-src blob:',
  "style-src 'unsafe-inline'",
  'font-src data:',
  'img-src data: blob: https://tiles.openfreemap.org https://server.arcgisonline.com',
  'connect-src https://tiles.openfreemap.org https://server.arcgisonline.com https://photon.komoot.io blob: data:',
].join('; ');
fs.writeFileSync(
  'dist/index.html',
  fill(html, { '<!--CSP-->': `<meta http-equiv="Content-Security-Policy" content="${policy}">` }),
);
require('./site/embed/production.cjs');
const config = JSON.parse(read('vercel.json'));
if (selfHosted)
  config.redirects = config.redirects.filter((r) => r.destination !== 'https://whatfour.org/:path*');
fs.writeFileSync('dist/vercel.json', JSON.stringify(config, null, 2) + '\n');
