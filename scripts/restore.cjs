// Run a trusted copy of this script, not one supplied in an unknown download.
// Only the frozen files have independent hashes. Authenticate the release before running code.
const fs = require('node:fs');
const { dirname, join, resolve } = require('node:path');
const { createHash } = require('node:crypto');
const files = require('./archive-files.json');
const locked = {
  'tests/vectors.json': 'd2aeb4cada5f5438bc221290e91bf8a3a2e974f657a522975636903aede3c1f9',
  'src/paired-v2.js': '98e3658f93fe64bf43d0d90f84c4ce95b8bf58c33a4ea900382a92fdebe82fd1',
  'src/global-v2.js': '7846edb23fe33eddb1d134ab34be213c9a40754bafdc63b88dc0fa3c20cfd8b6',
  'data/grammar-v2.json': 'b4bab65f4015a5f51bbde33b9a306632825bc6b1510eec278564616138b3df6b',
  'data/tiles-v2.gamma64': 'e3337e4ae5fe2117c1342879a6dc0e319fc466364dcdae6a1926828af28ac9ec',
  'data/english-global.txt': '49f8cfc50e9912c27e8ef43ed609cd1e14f0b63002877bd46cc118ae141ad6f9',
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
