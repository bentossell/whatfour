// Same builder for Node and the map's offline download. All inputs come from
// the preservation bundle, so the site never needs a second copy of the data.
function inlineJSON(value) {
  return JSON.stringify(value).replaceAll('<', '\\u003c');
}
function specification(files) {
  return [
    'SPEC.md',
    'NOTICE',
    'RIGHTS.md',
    'LICENSE',
    'licenses/cmu-license.txt',
    'licenses/WordNet.txt',
    'licenses/LemmInflect.txt',
    'licenses/CC0-1.0.txt',
    'licenses/CC-BY-4.0.txt',
    'licenses/GHSL.txt',
  ]
    .map((name) => files[name])
    .join('\n');
}
function converter(files, hashes) {
  const faviconTag = `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(files['site/favicon.svg'].trim())}">`;
  const parts = {
    '<!--FAVICON-->': faviconTag,
    '<!--LOGO-->': files['site/logo.svg'].trim(),
    '/*CORE*/': ['src/global-v2.js', 'src/paired-v2.js']
      .map((name) => files[name])
      .join('\n'),
    WORDS_HERE: files['data/english-global.txt'].trim().split('\n').join(' '),
    GRAMMAR_HERE: files['data/grammar-v2.json'].trim(),
    TILES_HERE: files['data/tiles-v2.gamma64'].trim(),
    SPEC_HERE: inlineJSON(specification(files)),
  };
  let html = files['site/converter.html'];
  for (const [token, value] of Object.entries(parts)) {
    if (!html.includes(token)) throw Error(`Missing converter placeholder: ${token}`);
    html = html.replace(token, () => value);
  }
  return html.replace('SCRIPT_HASHES', hashes ?? require('../site/branding.cjs').scriptHashes(html));
}
if (typeof module !== 'undefined') module.exports = { converter, inlineJSON };
