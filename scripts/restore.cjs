// Run a trusted copy of this script, not one supplied in an unknown download.
// Only the frozen files have independent hashes. Authenticate the release before running code.
const fs = require('node:fs');
const { dirname, join, resolve } = require('node:path');
const { createHash } = require('node:crypto');
const files = require('./archive-files.json');
const locked = {
  'tests/vectors.json': 'abd30960098342d1fd8bd5f408c5ac1c4158d43012da681da6f49466ba5b72aa',
  'src/paired-v2.js': 'a4af2a12b4dddf7f532257df25fc89a1f46d3d85d2957995702d2526b4fa9a48',
  'data/grammar-v2.json': 'b4bab65f4015a5f51bbde33b9a306632825bc6b1510eec278564616138b3df6b',
  'data/tiles-v2.gamma64': 'e3337e4ae5fe2117c1342879a6dc0e319fc466364dcdae6a1926828af28ac9ec',
  'data/english-v0.txt': '49f8cfc50e9912c27e8ef43ed609cd1e14f0b63002877bd46cc118ae141ad6f9',
  'data/scenes-v1.json': 'f530db93082db29bf42a510c9111c27465e88cb00d320ae79e17fc30c8490642',
  'src/core.js': '2caa79bbe78b90b4ecbc83017296bf28208cf2f127c0ec737b9a3e3d989e3736',
  'src/scenes.js': 'c7e7daf6534a9d8738091016c4372c12258217328d1679659b468ed5a9231985',
};
module.exports = { locked };

if (require.main === module) {
  const [file, out] = process.argv.slice(2);
  if (!file || !out) throw Error('Usage: node scripts/restore.cjs preservation.json NEW_DIRECTORY');
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!data.files || !data.sha256 || Object.keys(data.files).length !== files.length)
    throw Error('Unexpected archive version');
  for (const name of files) {
    const body = data.files[name];
    if (
      typeof body !== 'string' ||
      (locked[name] && data.sha256[name] !== locked[name]) ||
      createHash('sha256').update(body).digest('hex') !== data.sha256[name]
    )
      throw Error(`Missing or corrupt: ${name}`);
  }
  const dir = resolve(out);
  fs.mkdirSync(dir, { mode: 0o700 }); // require a fresh directory
  for (const name of files) {
    const destination = join(dir, name);
    if (dirname(destination) !== dir) fs.mkdirSync(dirname(destination), { recursive: true });
    fs.writeFileSync(destination, data.files[name], { flag: 'wx' });
  }
  console.log(`Restored ${files.length} files. Verify provenance before running the code.`);
}
