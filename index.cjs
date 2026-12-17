// Keep the published codecs byte-identical; normalize their public Node API here.
const fs = require('node:fs');
const read = (f) => fs.readFileSync(__dirname + '/' + f, 'utf8');
const base = require('./src/global-v2.js')(read('data/english-global.txt').trim().split('\n'));
const codec = require('./src/paired-v2.js')(
  base,
  require('./data/grammar-v2.json'),
  read('data/tiles-v2.gamma64'),
);
module.exports = {
  ...codec,
  fromPlus: (code) => (typeof code === 'string' ? codec.fromPlus(code) : null),
  checked: (fragment) =>
    typeof fragment === 'string' ? codec.checked(fragment.replace(/^#/, '')) : null,
};
