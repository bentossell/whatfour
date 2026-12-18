// Exercise the actual data embedded in the site without running page scripts.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const assetMatch = html.match(/src="(assets\/archive\.[0-9a-f]+\.js)"/);
const source = assetMatch
  ? fs.readFileSync(path.join(root, 'dist', assetMatch[1]), 'utf8')
  : html;
const prefixMatch = source.match(/(?:const|var) ARCHIVE=/);
assert(prefixMatch);
const start = prefixMatch.index + prefixMatch[0].length;
const archive = JSON.parse(source.slice(start, source.indexOf(';\n', start)));
assert.deepEqual(Object.keys(archive.files), require('../scripts/archive-files.json'));
for (const [name, body] of Object.entries(archive.files))
  assert.equal(body, fs.readFileSync(path.join(root, name), 'utf8'), name);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'whatfour-'));
try {
  const file = path.join(temp, 'bundle.json'),
    out = path.join(temp, 'reader');
  function restore() {
    fs.writeFileSync(file, JSON.stringify(archive));
    execFileSync(process.execPath, [path.join(root, 'scripts/restore.cjs'), file, out], {
      stdio: 'pipe',
    });
  }
  const original = archive.files['index.cjs'];
  archive.files['index.cjs'] += ' ';
  assert.throws(restore, /Missing or corrupt/);
  assert(!fs.existsSync(out));
  archive.files['index.cjs'] = original;
  const frozen = 'src/global-v2.js';
  const digest = archive.sha256[frozen];
  archive.files[frozen] += ' ';
  archive.sha256[frozen] = require('node:crypto')
    .createHash('sha256')
    .update(archive.files[frozen])
    .digest('hex');
  assert.throws(restore, /Missing or corrupt/);
  assert(!fs.existsSync(out));
  archive.files[frozen] = archive.files[frozen].slice(0, -1);
  archive.sha256[frozen] = digest;
  archive.files['../outside'] = 'bad';
  assert.throws(restore, /Unexpected archive/);
  assert(!fs.existsSync(path.join(temp, 'outside')));
  delete archive.files['../outside'];
  restore();
  assert.throws(restore, /EEXIST/);
  const run = (cmd, args, cwd = out) => execFileSync(cmd, args, { cwd, stdio: 'inherit' });
  run(process.execPath, [path.join(out, 'build.cjs'), '--offline'], temp);
  assert(
    fs
      .readFileSync(path.join(out, 'dist/offline.html'))
      .equals(fs.readFileSync(path.join(root, 'dist/offline.html'))),
  );
  run('python3', ['-B', 'tests/crosscheck.py']);
  run('python3', ['-B', 'test.py'], path.join(out, 'pins'));
  console.log('Archive checks frozen files and restores the identical converter without npm');
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
