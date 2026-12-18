const projectRoot = require('node:path').resolve(__dirname, '..');
const { chromium } = require('playwright-core'),
  { PNG } = require('pngjs'),
  jsQR = require('jsqr'),
  assert = require('node:assert/strict'),
  fs = require('node:fs');
const prod = process.argv.includes('--live'),
  root = prod ? 'https://whatfour.org/' : 'file://' + projectRoot + '/dist/',
  old = process.env.WHATFOUR_LEGACY_ORIGIN || 'https://example.invalid/',
  sample = 'salty.blackbird.flings.chocolates/9C3XGW4F+5RX',
  legacySample = 'v2/' + sample,
  globalTower = 'playpen.paperboy.valet.hedgehog/9C3XGW4F+5RX',
  legacyGlobalTower = 'v2g/' + globalTower,
  globalOther = 'graphics.ride.blockade.breaking/9C3XGV6G+HXX',
  url = (n) => root + (prod ? n : n + '.html');
const screenshotDir = projectRoot + '/checks/';
fs.mkdirSync(screenshotDir, { recursive: true });
// The card's QR canvas is hidden; read it straight from its pixels.
async function scanCanvas(p, selector) {
  const url = await p.$eval(selector, (c) => c.toDataURL('image/png'));
  return scan(Buffer.from(url.split(',')[1], 'base64'));
}
function scan(b) {
  const img = PNG.sync.read(b);
  return jsQR(new Uint8ClampedArray(img.data), img.width, img.height)?.data;
}
(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const c = await b.newContext({
      viewport: { width: 1280, height: 840 },
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    c.setDefaultTimeout(10500);
    const p = await c.newPage(),
      errors = [];
    p.on('pageerror', (e) => {
      console.error(e);
      errors.push(e.message);
    });
    const snap = async (n) => {
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({ path: screenshotDir + n + '.png', fullPage: true });
    };
    const file = prod ? root : url('index');
    for (const name of ['embed', 'pin']) {
      const gps = name === 'pin';
      await p.goto(url(name));
      await p.waitForSelector('#webExample img');
      await c.setOffline(true);
      await snap(name);
      assert.equal(await p.evaluate(() => typeof MapfoldGlobal), gps ? 'undefined' : 'function');
      assert.equal(await p.evaluate(() => typeof codec), gps ? 'undefined' : 'object');
      await p.click('#webCopy');
      const code = await p.evaluate(() => navigator.clipboard.readText());
      assert.equal(code, await p.inputValue('#webSource'));
      assert(!/[\r\n]|<script|<iframe/.test(code));
      assert.equal(code.includes('whatfour.org/#' + sample), !gps);
      const q = await c.newPage();
      await q.setContent(code);
      assert.equal(await q.locator('details a').count(), 4);
      await q.click('summary');
      assert.equal(await scan(await q.locator('img').screenshot()), 'geo:51.5054875,-0.0753906');
      await q.close();
      const input = async (t, valid) => {
        await p.fill('#pin', t);
        await p.click('#pinForm button');
        assert.equal(await p.isVisible('#outputArea'), valid, t);
      };
      await input('salty.blackbird.flings', false);
      await input(old + '#' + legacyGlobalTower, !gps);
      if (!gps) assert((await p.inputValue('#webSource')).includes('#' + globalTower));
      await input('#' + sample, !gps);
      await input('#' + legacySample, !gps);
      await input('#' + legacySample.replace('v2', 'v2g'), false);
      await input('#' + sample.replace('5RX', '5R2'), false);
      await input('https://whatfour.org/#' + globalOther, !gps);
      await input('https://mapfold.org/#' + globalOther, !gps);
      await input('9C3XGW4F+5RX', !gps);
      await input('95,4', false);
      await input('geo:-33.8567891,151.2153472', true);
      assert.equal(
        scan(await p.locator('#webExample img').screenshot()),
        'geo:-33.8567891,151.2153472',
      );
      await p.fill('#webName', 'a<&"<script>');
      assert(!(await p.inputValue('#webSource')).includes('<script>'));
      await p.click('[data-mode=button]');
      await p.selectOption('#webMapApp', { index: 1 });
      assert((await p.inputValue('#webSource')).includes('maps.apple.com'));
      await p.click('[data-mode=link]');
      assert(!(await p.inputValue('#webSource')).includes('style='));
      await p.click('[data-page=examples]');
      await p.click('#exampleTabs button:last-child');
      await p.click('#useExample');
      assert(await p.isVisible('#webExample img'));
      for (const width of [320, 390, 768, 1024, 1280, 1600]) {
        await p.setViewportSize({ width, height: 844 });
        await p.emulateMedia({ colorScheme: width === 390 ? 'dark' : 'light' });
        assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (width === 390) await snap(name + '-mobile');
      }
      await c.setOffline(false);
      console.log(name, 'passed: clipboard, inputs, QR, offline, breakpoints');
    }
    await p.goto(url('offline'));
    await c.setOffline(true);
    for (const s of [sample, globalTower, globalOther]) {
      await p.fill('#q', s.split('/')[0]);
      await p.press('#q', 'Enter');
      assert((await p.innerText('#out')).includes(s.split('/')[1]));
    }
    for (const t of [
      'https://mapfold.org/#' + sample,
      'https://mapfold.org/#' + legacySample,
      'https://whatfour.org/#' + sample,
      '9C3XGW4F+5RX',
      '51.505476, -0.075405',
    ]) {
      await p.fill('#q', t);
      await p.press('#q', 'Enter');
      assert((await p.innerText('#out')).includes(sample.split('/')[0]));
    }
    for (const t of [
      sample.replace('5RX', '5R2'),
      legacySample.replace('v2', 'v2g'),
      'blackbird.salty.flings.chocolates',
      'paperboy.playpen.valet.hedgehog',
    ]) {
      await p.fill('#q', t);
      await p.press('#q', 'Enter');
      assert((await p.innerText('#out')).includes('No match'));
    }
    await c.setOffline(false);
    console.log('Offline v2 and v2g passed');
    await p.setViewportSize({ width: 1280, height: 840 });
    await p.goto(file);
    await p.waitForFunction(() => ready);
    await p.waitForFunction(() => map.areTilesLoaded(), null, { timeout: 19000 });
    await snap('finder');
    assert.equal(await p.innerText('#placeName'), 'Tower Bridge');
    assert.equal(await p.innerText('#placeArea'), 'London');
    assert.equal(await p.innerText('#copyLink'), 'Copy link');
    for (const [id, text, note] of [
      ['gpsCopy', '51.5054875, -0.0753906', 'Coordinates copied'],
      ['plusCopy', '9C3XGW4F+5RX', 'Plus Code copied'],
    ]) {
      await p.click('#shareMore');
      await p.click('#' + id);
      assert.equal(await p.evaluate(() => navigator.clipboard.readText()), text);
      assert(await p.isHidden('#shareMenu'), 'The menu closes after an item');
      assert.equal(await p.textContent('.bubble'), note);
    }
    await p.click('#more');
    await p.click('#toWeb');
    await p.waitForSelector('#webExample img');
    assert((await p.inputValue('#webSource')).includes('https://whatfour.org/#' + sample));
    await p.click('#webClose');
    await p.click('#words');
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), sample.split('/')[0]);
    await p.click('#copyLink');
    assert.equal(
      await p.evaluate(() => navigator.clipboard.readText()),
      'https://whatfour.org/#' + sample,
    );
    assert.equal(await p.locator('dialog[open]').count(), 0);
    assert.equal(await scanCanvas(p, '#code'), 'geo:51.5054875,-0.0753906');
    await p.click('#shareMore');
    await p.click('#qr');
    assert.equal(scan(await p.locator('#largeQR').screenshot()), 'geo:51.5054875,-0.0753906');
    await p.click('#coords');
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), '51.5054875, -0.0753906');
    await p.keyboard.press('Escape');
    await p.click('#more');
    await p.click('#saveBtn');
    await p.waitForSelector('#png');
    const data = await p.getAttribute('#png', 'src');
    const png = Buffer.from(data.split(',')[1], 'base64');
    fs.writeFileSync(screenshotDir + 'printed.png', png);
    assert.equal(scan(png), 'geo:51.5054875,-0.0753906');
    await p.keyboard.press('Escape');
    for (const name of ['data/grammar-v2.json', 'data/english-global.txt'])
      assert.equal(await p.evaluate((n) => ARCHIVE.files[n], name), fs.readFileSync(name, 'utf8'));
    assert.equal(
      await p.locator('#codec').textContent(),
      fs.readFileSync('src/global-v2.js', 'utf8'),
    );
    // Moving the marker previews words but must not commit or copy a location until release.
    const pin = p.locator('#map .pin');
    const box = await pin.boundingBox();
    const before = await p.evaluate(() => [location.hash, $('card').offsetHeight, map.getZoom()]);
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await p.mouse.down();
    await p.mouse.move(box.x + 105, box.y + 86, { steps: 4 });
    await p.waitForFunction(() => $('card').inert && $('words').textContent !== selected.words);
    assert.deepEqual(
      await p.evaluate(() => [location.hash, $('card').offsetHeight, map.getZoom()]),
      before,
    );
    await p.mouse.up();
    const moved = await p.evaluate(() => selected);
    assert.notEqual(moved.plus, sample.split('/')[1]);
    assert.equal(await p.textContent('#words'), moved.words);
    assert.equal(await p.textContent('#plusCopy .value'), moved.plus);
    assert.equal(await p.textContent('#gpsCopy .value'), await p.evaluate(() => coords(selected)));
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), '51.5054875, -0.0753906');
    await p.click('#copyLink');
    assert.equal(
      await p.evaluate(() => navigator.clipboard.readText()),
      `https://whatfour.org/#${moved.words}/${moved.plus}`,
    );
    assert.equal(await scanCanvas(p, '#code'), await p.evaluate(() => geo(selected)));
    await pin.focus();
    await p.keyboard.press('ArrowRight');
    assert.notEqual(await p.evaluate(() => selected.plus), moved.plus);
    await p.keyboard.press('ArrowLeft');
    assert.equal(await p.evaluate(() => selected.plus), moved.plus);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.goto('about:blank');
    await p.goto(file + '#' + globalOther);
    await p.waitForFunction(() => ready && receiving && map.areTilesLoaded(), null, {
      timeout: 19500,
    });
    await snap('recipient');
    for (const selector of ['#brand', '#more', '#words', '#copyLink', '#shareMore'])
      assert(await p.isVisible(selector), `Shared links must show ${selector}`);
    await p.click('#words');
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), globalOther.split('/')[0]);
    await p.click('#copyLink');
    assert.equal(
      await p.evaluate(() => navigator.clipboard.readText()),
      'https://whatfour.org/#' + globalOther,
    );
    await p.click('#map .pin');
    await p.waitForTimeout(700);
    await p.mouse.click(95, 194);
    assert.equal(await p.evaluate(() => selected.plus), '9C3XGV6G+HXX');
    await p.click('#shareMore');
    await p.click('#qr');
    assert.equal(
      scan(await p.locator('#largeQR').screenshot()),
      await p.evaluate(() => geo(selected)),
    );
    await p.keyboard.press('Escape');
    await p.click('#shareMore');
    await p.click('#goBtn');
    assert.equal(await p.locator('#routeList a').count(), 3);
    await p.keyboard.press('Escape');
    await p.locator('#map .pin').press('ArrowRight');
    assert.equal(await p.evaluate(() => location.hash), '');
    assert.notEqual(await p.evaluate(() => selected.plus), '9C3XGV6G+HXX');
    await p.goBack();
    await p.waitForFunction(() => receiving && selected.plus === '9C3XGV6G+HXX');
    await p.goto(file + '#' + legacySample);
    await p.waitForFunction(() => receiving && selected.version === 'v2');
    await p.goto(file + '#' + sample);
    await p.waitForFunction(() => receiving && selected.version === 'v2');
    assert.equal(await p.evaluate(() => selected.plus), '9C3XGW4F+5RX');
    assert.equal(await p.evaluate(() => fullLink(selected)), 'https://whatfour.org/#' + sample);
    await p.goto(file + '#' + sample.replace('5RX', '5R2'));
    await p.waitForSelector('#move[open]');
    assert.equal(await p.evaluate(() => receiving), false);
    await p.goto(file + '#' + globalTower);
    await p.waitForFunction(
      () => receiving && selected.words === 'playpen.paperboy.valet.hedgehog',
    );
    await p.goto(file + '#v2/playpen.paperboy.valet.hedgehog/9C3XGW4F+5RX');
    await p.waitForSelector('#move[open]');
    assert.equal(await p.evaluate(() => receiving), false);
    await p.goto('about:blank');
    await p.goto(file);
    await p.click('#more');
    await p.click('#toWeb');
    assert(!(await p.isVisible('#webName')));
    await p.click('#editEmbed');
    assert(await p.isVisible('#webName'));
    await p.waitForSelector('#webExample img');
    assert((await p.inputValue('#webSource')).includes('https://whatfour.org/#' + sample));
    console.log(
      'Map, archived data and codecs, card QR, recipient, immutable pin, v2/v2g and invalid links passed',
    );
    if (prod && process.env.WHATFOUR_LEGACY_ORIGIN) {
      for (const s of [globalTower, globalOther, sample]) {
        await p.goto(old + '#' + s);
        await p.waitForFunction((w) => receiving && selected.words === w, s.split('/')[0]);
        assert.equal(await p.evaluate(() => selected.plus), s.split('/')[1]);
      }
      console.log('Legacy origin v2 and v2g passed');
    }
    assert.deepEqual(errors, []);
    console.log('PASS', root);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
