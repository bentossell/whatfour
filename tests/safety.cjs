// Local file only. No tile servers, geocoder, GPS hardware or user photographs.
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { PNG } = require('pngjs');
const jsQR = require('jsqr');
const makeSpotHTML = require('../site/embed/widget.js');
const file = (name) => pathToFileURL(path.resolve(__dirname, '../dist', name + '.html')).href;
const tower = '9C3XGW4F+5RX';
const scene = 'salty.blackbird.flings.chocolates';
const address = `v2/${scene}/${tower}`;
const globalTower = 'playpen.paperboy.valet.hedgehog';
const other = 'v2g/graphics.ride.blockade.breaking/9C3XGV6G+HXX';

async function verify(browser) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  p.setDefaultTimeout(4000);
  const errors = [],
    requests = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route(/^https?:/, (route) => {
    requests.push(route.request().url());
    return route.abort();
  });
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'onLine', { value: false });
    Object.defineProperty(navigator, 'geolocation', {
      value: {
        getCurrentPosition(ok) {
          window.resolveGPS = ok;
        },
      },
    });
  });
  const load = async (hash) => {
    await p.goto('about:blank');
    await p.goto(file('index') + hash);
  };
  async function checkPolicy() {
    const policy = await p.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
    assert.match(
      policy,
      /(?:^|; )script-src(?: 'self')?(?: 'sha256-[\w+/=]+')+(?: https:\/\/cdn\.apple-mapkit\.com)?(?:;|$)/,
    );
    assert(!policy.includes('arcgisonline.com'), 'Esri must not appear in CSP');
    assert(policy.includes("base-uri 'none'") && policy.includes("form-action 'none'"));
  }
  async function cannotExport() {
    await p.keyboard.press('Escape');
    assert.equal(await p.isVisible('#card'), false);
    await p.click('#more');
    for (const id of ['saveBtn', 'toWeb']) {
      assert(await p.isDisabled('#' + id), 'No exports without a valid pin');
      await p.evaluate((id) => $(id).onclick(), id);
      assert.equal(await p.locator('#createCard[open], #website[open]').count(), 0);
      assert.match(await p.innerText('#toasts'), /Choose a spot/);
    }
    await p.keyboard.press('Escape');
  }
  await load('#' + address.replace('5RX', '5R2'));
  await checkPolicy();
  assert(await p.isVisible('#move[open]'));
  await cannotExport();
  for (const hash of [
    '#%20' + globalTower,
    '#' + globalTower + '%20',
    '#%20' + scene,
    '#mounted.ropes.jeep.spices',
  ]) {
    await load(hash);
    assert(await p.isVisible('#guard[open]'), hash);
    await cannotExport();
  }
  await load('');
  const round = await p.evaluate(() => {
    const pins = [];
    for (let i = 0; i < landmarks.length; i++) {
      $('shuffle').click();
      const s = parseVerifiedLink(fullLink(selected).split('#')[1]);
      if (!s || s.plus !== selected.plus || $('placeLine').title !== place) return [];
      pins.push(s.plus);
    }
    return pins;
  });
  assert.equal(new Set(round).size, 60);
  await p.click('#shuffle');
  assert.notEqual(await p.evaluate(() => selected.plus), round.at(-1));
  await load('');
  await p.fill('#q', '# ' + globalTower);
  await p.press('#q', 'Enter');
  await p.waitForSelector('#guard[open]');
  await p.click('#guardMap');
  assert.equal(await p.evaluate(() => selected.words), globalTower);
  await p.fill('#q', 'salty.blackbird.flings');
  await p.press('#q', 'Enter');
  assert.match(await p.innerText('#search'), /No match/);
  await p.press('#q', 'Escape');
  // UI-only UK/US spelling suggestion: strict codec stays untouched, no silent jump
  assert.equal(await p.evaluate(() => four.decode('stage.empress.colouring.mattresses')), null);
  await p.fill('#q', 'stage.empress.colouring.mattresses');
  assert.equal(await p.locator('#results .suggestHead').textContent(), 'Did you mean this spelling?');
  assert.deepEqual(await p.locator('#results .wordSwap').allTextContents(), ['coloring']);
  assert.equal(await p.locator('#results .suggestRow small').textContent(), 'Colosseum · 8FHJVFRR+3VQ');
  assert.equal(await p.evaluate(() => selected.words), globalTower);
  await p.click('#results .suggestRow');
  await p.waitForSelector('#guard[open]');
  await p.click('#guardMap');
  assert.equal(await p.evaluate(() => selected.words), 'stage.empress.coloring.mattresses');
  await p.fill('#q', 'calm.captain.visits.catalogs');
  assert.deepEqual(await p.locator('#results .wordSwap').allTextContents(), ['catalogues']);
  await p.fill('#q', 'colour.harbour.jewellery.theatre');
  assert.deepEqual(await p.locator('#results .wordSwap').allTextContents(), [
    'color',
    'harbor',
    'jewelry',
    'theater',
  ]);
  await p.fill('#q', 'calm.pilot.follows.airplanes');
  assert.equal(await p.locator('#results .suggestHead').count(), 0);
  await p.fill('#q', 'stage.empress.colourr.mattresses');
  assert.equal(await p.locator('#results .suggestHead').count(), 0);
  assert.match(await p.innerText('#search'), /No match/);
  await p.press('#q', 'Escape');
  await p.goto(file('index') + '#%20' + scene);
  await p.waitForSelector('#guard[open]');
  await cannotExport();
  await load('');
  const ll = '51.5054875,-0.0753906';
  for (const url of [
    `https://maps.apple.com/?coordinate=${ll}`,
    `https://maps.apple.com/?q=Tower+Bridge&daddr=${ll}`,
    `https://www.google.com/maps/dir/?query=Bridge&destination=${ll}`,
    `https://www.google.com/maps/search/?query=${ll}%20`,
    'https://www.openstreetmap.org/?mlat=51.5054875&mlon=-0.0753906#map=7/0/0',
  ]) {
    assert.equal(await p.evaluate((u) => mapPin(u)?.plus, url), tower, url);
  }
  for (const url of [
    `https://maps.apple.com/?ll=${ll}`,
    `https://www.google.com/maps/@${ll},19z`,
    `https://maps.google.com/?query_place_id=abc&query=${ll}`,
    `https://maps.google.com/?query=${ll}&destination=0,0`,
    `https://maps.apple.com/?q=${ll}&q=0,0`,
    'https://www.openstreetmap.org/#map=19/51/0',
    'https://maps.app.goo.gl/example',
  ]) {
    assert.equal(await p.evaluate((u) => mapPin(u), url), null, url);
  }
  const cardHeight = await p.locator('#card').evaluate(el => el.offsetHeight);
  await p.click('#locate');
  await p.evaluate(() => resolveGPS({ coords: { latitude: 51.505476, longitude: -0.075405, accuracy: 6 } }));
  assert.equal(await p.locator('#card').evaluate(el => el.offsetHeight), cardHeight);
  assert.doesNotMatch(await p.innerText('#card'), /accuracy/i);
  await p.click('#locate');
  await p.fill('#q', '0,0');
  await p.press('#q', 'Enter');
  await p.evaluate(() =>
    resolveGPS({ coords: { latitude: 51.505476, longitude: -0.075405, accuracy: 4 } }),
  );
  assert.equal(await p.evaluate(() => selected.plus), '6FG22222+222');
  await p.emulateMedia({ media: 'print' });
  assert(await p.isVisible('#card'));
  await p.emulateMedia({ media: 'screen' });
  for (const [code, geo] of [
    [tower, 'geo:51.5054875,-0.0753906'],
    ['22222222+222', 'geo:-89.9999875,-179.9999844'],
  ]) {
    await p.fill('#q', code);
    await p.press('#q', 'Enter');
    await p.click('#more');
    await p.click('#saveBtn');
    const src = await p.getAttribute('#png', 'src');
    const img = PNG.sync.read(Buffer.from(src.split(',')[1], 'base64'));
    const scan = jsQR(new Uint8ClampedArray(img.data), img.width, img.height);
    assert.equal(scan?.data, geo);
    const { topLeftCorner, bottomRightCorner } = scan.location;
    assert(Math.abs((topLeftCorner.x + bottomRightCorner.x) / 2 - 1198) < 2);
    await p.keyboard.press('Escape');
  }
  await p.click('#more');
  await p.click('#saveBtn');
  assert(!(await p.isVisible('#editFields')));
  await p.click('#editCard');
  await p.fill('#titleInput', 'My gate');
  await p.fill('#note', 'Ring twice');
  await p.setInputFiles('#picture', {
    name: 'gate.png',
    mimeType: 'image/png',
    buffer: PNG.sync.write(new PNG({ width: 16, height: 8 })),
  });
  await p.waitForFunction(() => entrance?.width === 16);
  await p.evaluate(() => (window.lastPhoto = entrance));
  await p.emulateMedia({ media: 'print' });
  assert(await p.isVisible('#png'));
  for (const id of ['#card', '#titleInput', '#editCard', 'header'])
    assert(!(await p.isVisible(id)));
  await p.emulateMedia({ media: 'screen' });
  await p.keyboard.press('Escape');
  await p.fill('#q', tower);
  await p.press('#q', 'Enter');
  assert.deepEqual(await p.evaluate(() => [lastPhoto.width, entrance, $('note').value]), [
    0,
    null,
    '',
  ]);
  await p.click('#more');
  await p.click('#saveBtn');
  assert(!(await p.isVisible('#editFields')));
  await p.click('#editCard');
  await p.fill('#titleInput', 'Gate');
  await p.fill('#note', 'Knock twice');
  await p.setInputFiles('#picture', {
    name: 'door.png',
    mimeType: 'image/png',
    buffer: PNG.sync.write(new PNG({ width: 20, height: 10 })),
  });
  await p.waitForFunction(() => entrance?.width === 20);
  await p.keyboard.press('Escape');
  for (const expectedVersion of ['v2g', 'v2']) {
    await p.click('#more');
    await p.click('#aboutBtn');
    if (!(await p.isVisible('#switchWords'))) await p.locator('#about summary').first().click();
    await p.click('#switchWords');
    assert.deepEqual(
      await p.evaluate(() => [selected.version, selected.plus, custom, $('note').value, entrance?.width]),
      [expectedVersion, tower, 'Gate', 'Knock twice', 20],
    );
  }
  await load('#' + other);
  for (const selector of ['#brand', '#more', '#words', '#copyLink', '#shareMore'])
    assert(await p.isVisible(selector), `Shared links must show ${selector}`);
  assert.equal(await p.textContent('#words'), other.split('/')[1]);
  await p.emulateMedia({ media: 'print' });
  assert(await p.isVisible('#words'));
  await p.emulateMedia({ media: 'screen' });
  await p.goto(file('offline') + '#' + other);
  await checkPolicy();
  assert.match(await p.innerText('#out'), /9C3XGV6G\+HXX/);
  await p.goto(file('offline') + '#' + address);
  await p.waitForFunction(
    (code) => document.querySelector('#out').textContent.includes(code),
    tower,
  );
  await p.goto(file('offline') + '#' + address.replace('5RX', '5R2'));
  await p.waitForFunction(() => document.querySelector('#out').textContent.includes('No match'));
  const link = makeSpotHTML({ lat: -5e-8, lng: -0.12345675 }, { mode: 'link' });
  assert(link.includes('destination=0.0000000,-0.1234567'));
  for (const name of ['embed', 'pin']) {
    await p.goto(file(name));
    await checkPolicy();
    await p.fill('#pin', '51.5054875\t-0.0753906');
    await p.click('#pinForm button');
    assert(await p.isVisible('#outputArea'));
    assert.equal(await p.inputValue('#pin'), '51.5054875, -0.0753906');
    await p.fill('#pin', '-0.00000005, -0.12345675');
    await p.click('#pinForm button');
    assert.equal(await p.inputValue('#pin'), '0.0000000, -0.1234567');
    assert((await p.inputValue('#webSource')).includes('destination=0.0000000,-0.1234567'));
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(requests, []);
  console.log(
    'Offline browser safety checks passed: guards, import, GPS, card, print, photo, aliases, links and builders',
  );
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    await verify(browser);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
