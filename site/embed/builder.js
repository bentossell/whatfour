const $ = (id) => document.getElementById(id);
function saveText(text, name, mime) {
  const url = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
addEventListener('keydown', (e) => {
  if (e.key === 'Tab') document.documentElement.dataset.kbd = '';
});
addEventListener('pointerdown', () => delete document.documentElement.dataset.kbd);
const icon = (s, n = 18) =>
  `<svg width="${n}" height="${n}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;
const paths = {
  copy: 'M9 9h12v12H9zM15 5V3H3v12h2',
  download: 'M12 2v13m-5-5 5 5 5-5M4 15v6h16v-6',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
};
for (const el of document.querySelectorAll('[data-i]'))
  el.outerHTML = icon(`<path d="${paths[el.dataset.i] || ''}"/>`, 16);
function go(name) {
  if (!['builder', 'examples'].includes(name)) name = 'builder';
  for (const b of document.querySelectorAll('[data-page]')) {
    const id = b.dataset.page;
    $(id).hidden = id !== name;
    b.setAttribute('aria-current', id === name ? 'page' : 'false');
  }
  window.scrollTo(0, 0);
}
for (const b of document.querySelectorAll('[data-page]'))
  b.onclick = () => {
    location.hash = b.dataset.page;
    go(b.dataset.page);
  };
addEventListener('hashchange', () => go(location.hash.slice(1)));
const web = initWebsite();
const tower = examplePin(51.5054875, -0.0753906);
function select(s, name = '', hint = '') {
  $('pin').value = [s.lat.toFixed(7), s.lng.toFixed(7)].join(', ');
  $('verifyPin').href =
    'https://www.openstreetmap.org/?mlat=' +
    s.lat.toFixed(7) +
    '&mlon=' +
    s.lng.toFixed(7) +
    '#map=19/' +
    s.lat.toFixed(7) +
    '/' +
    s.lng.toFixed(7);
  $('pin').setAttribute('aria-invalid', 'false');
  $('invalid').hidden = true;
  $('outputArea').hidden = false;
  $('verifyPin').hidden = false;
  web.setLocation(s, name, hint);
}
$('pin').oninput = () => {
  $('outputArea').hidden = true;
  $('invalid').hidden = true;
  $('pin').setAttribute('aria-invalid', 'false');
  $('verifyPin').hidden = true;
};
$('pinForm').onsubmit = (e) => {
  e.preventDefault();
  const p = readPin($('pin').value.trim());
  if (!p) {
    $('pin').setAttribute('aria-invalid', 'true');
    $('invalid').hidden = false;
    $('invalid').textContent = invalidPin;
    $('outputArea').hidden = true;
    $('verifyPin').hidden = true;
    return;
  }
  select(p, 'Find us', '');
  $('webName').focus();
  $('webName').select();
};
select(tower, 'Tower Bridge, London', 'Meet halfway across on the east side.');
function tabs(id, labels, cb) {
  const list = labels.map((s, i) => {
    const button = document.createElement('button');
    button.textContent = s;
    button.onclick = () => {
      list.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      cb(i);
    };
    $(id).append(button);
    return button;
  });
  list[0].click();
}
const scenes = [
  {
    tab: 'Restaurant',
    name: 'The Long Table',
    detail: 'Dinner is served upstairs. The front arch closes at six, so come round the corner.',
    hours: 'Wednesday to Saturday · 6–10 pm',
    title: 'Side entrance',
    hint: 'Southampton Street, beside the market.',
    pin: examplePin(51.5114875, -0.1225156),
    art: 'M10 50h120M29 50V26h77v24M26 25l8-14h66l9 14M26 25q4 9 9 0 5 9 10 0 6 9 11 0 5 9 11 0 5 9 11 0 6 9 11 0 5 9 10 0 5 9 10 0M35 25l5-14m5 14 3-14m8 14 2-14m9 14V11m11 14-2-14m13 14-3-14m13 14-5-14M34 32h26v12H34zm13 0v12m-13-6h26m14-6h26v12H74zm13 0v12m-13-6h26M63 50V32h8v18M16 50l2-12h6l2 12m85 0V38m5 12V38m-9 0h13',
  },
  {
    tab: 'Wedding',
    name: 'June & Alex',
    detail:
      'We’re getting married on the Thames. Join us on the bridge for photographs before the ceremony.',
    hours: 'Saturday, 12 June · 2 pm',
    title: 'Tower Bridge, London',
    hint: 'Meet halfway across on the east side.',
    pin: tower,
    art: 'M5 43h130M8 39h124M33 43V21l4-8 4 8v22m-4-30V8m9 35V21l4-8 4 8v22m-4-30V8m-9 15h5M86 43V21l4-8 4 8v22m-4-30V8m9 35V21l4-8 4 8v22m-4-30V8m-9 15h5M54 22h32M54 25h32M5 39q18-1 28-18m74 0q10 17 28 18M54 29q16 17 32 0m-25 6v4m9-2v2m9-4v4M22 33v6m-7-2v2m102-6v6m7-2v2M10 50q5-3 10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0',
  },
  {
    tab: 'Walking tour',
    name: 'The river after dark',
    detail: 'Our walk starts under the bridge. Look for a guide with a small lantern.',
    hours: 'Fridays · 8 pm · 90 minutes',
    title: 'Riverside meeting point',
    hint: 'Use the steps down to the water.',
    pin: examplePin(51.50956, -0.118),
    art: 'M5 43h128M7 39h123M21 39V22h12v17m5 0V14h9v25m-4-25V6M57 39V24h10v15m13-1a16 16 0 1 1 23 0m-23-11h24M91 39V12m-10 5 19 21M81 37l20-20m15 22V20m-3 0h6l-1-7h-4zM8 51q4-4 9 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0M9 12h7m-3-4v8m47-8h7m-3-4v8',
  },
];
let chosen;
tabs(
  'exampleTabs',
  scenes.map((s) => s.tab),
  (i) => {
    const scene = (chosen = scenes[i]);
    $('sample').dataset.scene = ['cafe', 'wedding', 'walk'][i];
    $('business').textContent = scene.name;
    $('detail').textContent = scene.detail;
    $('hours').textContent = scene.hours;
    $('art').innerHTML =
      `<svg class="emblem" aria-hidden="true" viewBox="0 0 140 60" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round"><path d="${scene.art}"/></svg>`;
    $('rendered').innerHTML = makeSpotHTML(
      scene.pin,
      {
        mode: 'card',
        title: scene.title,
        hint: scene.hint,
        qr: true,
        words: !!$('webWords'),
        dark: i === 2,
      },
      qrcode,
    );
  },
);
$('useExample').onclick = () => {
  $('webDark').checked = chosen.tab === 'Walking tour';
  $('webQR').checked = true;
  if ($('webWords')) $('webWords').checked = true;
  select(chosen.pin, chosen.title, chosen.hint);
  document.querySelector('[data-mode="card"]').click();
  location.hash = 'builder';
  go('builder');
};
go(location.hash.slice(1));
