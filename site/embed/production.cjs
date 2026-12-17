// Two builds. /pin intentionally has no address inputs, word codec or resolver.
const fs = require('node:fs'),
  { logo, head, host, scriptHashes } = require('../branding.cjs');
const load = (f) => fs.readFileSync(__dirname + '/' + f, 'utf8');
const project = (f) => fs.readFileSync(__dirname + '/../../' + f, 'utf8');
const font = (f) => fs.readFileSync(__dirname + '/../../node_modules/' + f).toString('base64');
const css = (load('panel.css') + load('base.css') + load('mobile.css'))
  .replace('INTER64', font('@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'))
  .replace(
    'MONO64',
    font('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'),
  );
const notices = [
  '../../LICENSE',
  '../../licenses/Lucide.txt',
  '../../licenses/qr-license.txt',
  '../../node_modules/@fontsource-variable/inter/LICENSE',
  '../../node_modules/@fontsource/jetbrains-mono/LICENSE',
];
function page(gps) {
  const name = gps ? 'pin' : 'embed',
    desc = gps ? 'Create a GPS card with directions.' : 'Add a pin to your website.';
  const editor = load('panel.html')
    .replace(
      '<dialog id="website" aria-labelledby="webTitle">',
      '<section id="website" class="frame">',
    )
    .replace('</dialog>', '</section>')
    .replace(
      '<div class="webGrid">',
      `<form class="pinForm" id="pinForm"><label for="pin"><i data-i="pin"></i>Location</label><input id="pin" type="text" required autocomplete="off" spellcheck="false" aria-describedby="invalid" placeholder="${gps ? 'Latitude, longitude' : 'GPS or WhatFour link'}"><button class="btn" type="submit">Use pin</button></form><div role="alert" id="invalid" hidden></div><div class="webGrid" id="outputArea">`,
    );
  const credits = (
    gps
      ? notices
      : [
          ...notices,
          '../../NOTICE',
          '../../RIGHTS.md',
          '../../SPEC.md',
          '../../licenses/cmu-license.txt',
          '../../licenses/WordNet.txt',
          '../../licenses/LemmInflect.txt',
          '../../licenses/CC0-1.0.txt',
          '../../licenses/CC-BY-4.0.txt',
          '../../licenses/GHSL.txt',
        ]
  )
    .map(load)
    .join('\n')
    .replace(/--!?>/g, '—>');
  const data = gps
    ? ''
    : [
        project('src/global-v2.js'),
        project('src/paired-v2.js'),
        `const codec=MapfoldV2(MapfoldGlobal(${JSON.stringify(project('data/english-global.txt').trim().split('\n'))}),${project('data/grammar-v2.json').trim()},${JSON.stringify(project('data/tiles-v2.gamma64').trim())});`,
        '',
      ].join('\n');
  const code =
    data +
    [
      '../../node_modules/qrcode-generator/dist/qrcode.js',
      'widget.js',
      'panel.js',
      'coordinates.js',
      gps ? 'gps.js' : 'address.js',
      'builder.js',
    ]
      .map((file) =>
        gps && file === 'widget.js'
          ? load(file).replace(
              /\/\/ BEGIN ADDRESS PARTS[\s\S]*?\/\/ END ADDRESS PARTS/,
              `function addressParts(){return {sub:'',pinLink:''}}`,
            )
          : load(file),
      )
      .join('\n');
  const html = load('builder.html')
    .replace('<!--HEAD-->', () => head('/' + name, desc))
    .replace('<!--TITLE-->', gps ? 'GPS cards' : 'Website cards')
    .replace('<!--LOGO-->', logo)
    .replace(
      '<!--PICK-->',
      gps
        ? ''
        : '<a target="_blank" rel="noopener noreferrer" href="https://whatfour.org/">Pick a spot on the map ↗</a>',
    )
    .replace('<!--INTRO-->', gps ? 'Make a GPS card' : 'Add a pin to your website')
    .replace(
      '<!--HELP-->',
      gps
        ? 'Enter latitude and longitude or a geo: URI. This builder only uses coordinates. It works offline once loaded.'
        : 'Use a full WhatFour link, an 11-character Plus Code or GPS coordinates. GPS keeps seven decimal places. Words describe the cell containing the point. <a href="/pin">GPS-only builder</a>',
    )
    .replace('/*STYLES*/', () => css)
    .replace('<!--PANEL-->', () =>
      gps
        ? editor.replace(/<label data-address-only>[\s\S]*?<\/label>/, '')
        : editor,
    )
    .replace('/*CODE*/', () => code);
  const branded = host(html);
  const result = branded.replace('SCRIPT_HASHES', scriptHashes(branded)) + `\n<!--\n${credits}\n-->`;
  if (
    gps &&
    /MapfoldV2|MapfoldGlobal|fromPlus|salty\.blackbird|codec\.|(?:whatfour|mapfold)\.org\/#|english-global/.test(
      result,
    )
  )
    throw Error('GPS-only boundary failed');
  fs.writeFileSync(`dist/${name}.html`, result);
}
page(false);
page(true);
