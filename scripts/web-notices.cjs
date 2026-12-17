// Preserve dependency licences in the generated site as well as in npm packages.
const fs = require('node:fs'),
  lock = require('../package-lock.json');
// Only used by the GeoJSON and protobuf command-line tools, not the map bundle.
const cliOnly = new Set(['get-stream', 'minimist', 'protocol-buffers-schema', 'resolve-protobuf-schema']);
const notices = new Map();
for (const [dir, meta] of Object.entries(lock.packages)) {
  if (!dir) continue;
  const name = dir.split('node_modules/').pop();
  if (meta.dev || name === 'qrcode-generator' || name.startsWith('@types/') || cliOnly.has(name))
    continue;
  const file = fs.readdirSync(dir).find((n) => /^licen[cs]e(?:\.\w+)?$/i.test(n));
  let body;
  if (file) body = fs.readFileSync(dir + '/' + file, 'utf8');
  else if (name === 'murmurhash-js')
    body = fs.readFileSync(dir + '/README.md', 'utf8').match(/^## License\b.*\n([\s\S]+)/im)?.[1];
  if (!body) throw Error('Missing notice: ' + name);
  const text = body.trim();
  if (!notices.has(text)) notices.set(text, []);
  notices.get(text).push(`${name} ${meta.version} (${meta.license})`);
}
module.exports = Array.from(notices, ([body, names]) => `${names.join('\n')}\n${body}`).join('\n\n');
