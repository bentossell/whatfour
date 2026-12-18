const projectRoot = require('node:path').resolve(__dirname, '..');
const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict');
const live = process.argv.includes('--live'),
  url = live ? 'https://whatfour.org/' : 'file://' + projectRoot + '/dist/index.html';
(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    p.setDefaultTimeout(15000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(url, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => ready);
    assert.equal(await p.evaluate(() => selected.words), 'salty.blackbird.flings.chocolates');
    assert.equal(await p.evaluate(() => location.hash), '');
    await p.reload();
    await p.waitForFunction(() => ready && !receiving);
    // iOS Safari blurs the input on mousedown before dispatching the click.
    await p.fill('#q', '51.5054875, -0.0753906');
    await p.waitForSelector('#results button');
    const expanded = await p.locator('#results').boundingBox();
    await p.locator('#q').blur();
    assert.equal((await p.locator('#results').boundingBox()).width, expanded.width);
    await p.tap('#results button');
    await p.waitForFunction(() => !$('results').children.length && map.getZoom() > 18);
    await p.goto('about:blank');
    await p.goto(url);
    await p.waitForFunction(() => ready);
    const startZoom = await p.evaluate(() => map.getZoom());
    await p.touchscreen.tap(115, 241);
    await p.waitForFunction(() => map.getZoom() > 16.75);
    await p.waitForTimeout(650);
    const closer = await p.evaluate(() => map.getZoom());
    assert(closer > startZoom && closer <= startZoom + 2.01);
    await p.touchscreen.tap(120, 201);
    await p.waitForTimeout(500);
    assert(Math.abs((await p.evaluate(() => map.getZoom())) - closer) < 0.01);
    await p.goto('about:blank');
    await p.goto(url);
    await p.waitForFunction(() => ready);
    await p.tap('#map .pin');
    await p.waitForFunction(() => map.getZoom() > 18);
    assert.equal(await p.evaluate(() => selected.plus), '9C3XGW4F+5RX');
    for (const v of ['v2g', 'v2']) {
      await p.click('#more');
      await p.click('#aboutBtn');
      if (!(await p.isVisible('#switchWords'))) await p.locator('#about summary').first().click();
      await p.click('#switchWords');
      assert.equal(await p.evaluate(() => version(selected)), v);
      assert.equal(await p.evaluate(() => selected.plus), '9C3XGW4F+5RX');
    }
    for (const [q, expect] of [
      ['salty blackbird flings chocolates', 'Check the location'],
      ['playpen.paperboy.valet.hedgehog', 'Check the word order'],
    ]) {
      await p.fill('#q', q);
      await p.press('#q', 'Enter');
      await p.waitForSelector('#guard[open]');
      assert.equal(await p.innerText('#guard h2'), expect);
      await p.click('#guardMap');
      assert.equal(await p.evaluate(() => selected.words), q.split(' ').join('.'));
    }
    await p.fill('#q', 'blackbird.salty.flings.chocolates');
    await p.press('#q', 'Enter');
    assert.equal(await p.evaluate(() => selected.version), 'v2g');
    assert.match(await p.innerText('#search'), /No match/);
    await p.fill('#q', 'https://mapfold.org/#salty.blackbird.flings.chocolates/9C3XGW4F+5RX');
    await p.press('#q', 'Enter');
    assert.equal(await p.evaluate(() => selected.version), 'v2');
    await p.goto(url + '#salty.blackbird.flings.chocolates/9C3XGW4F+5RX');
    if (!(await p.evaluate(() => receiving))) await p.reload();
    await p.waitForFunction(() => ready && receiving);
    await p.waitForTimeout(550);
    await p.tap('#map .pin');
    await p.waitForTimeout(900);
    const closeZoom = await p.evaluate(() => map.getZoom());
    await p.tap('#map .pin');
    await p.waitForTimeout(700);
    assert((await p.evaluate(() => map.getZoom())) >= closeZoom - 0.01);
    await p.touchscreen.tap(132, 190);
    assert.equal(await p.evaluate(() => selected.plus), '9C3XGW4F+5RX');
    assert.equal(await p.evaluate(() => selected.version), 'v2');
    await p.click('#shareMore');
    await p.click('#goBtn');
    assert.match(
      await p.locator('#routeList a').first().getAttribute('href'),
      /51.5054875,-0.0753906/,
    );
    await p.keyboard.press('Escape');
    await p.tap('#shuffle');
    await p.waitForFunction(() => !receiving && landmarkByCode.has(selected.plus));
    assert.equal(await p.evaluate(() => location.hash), '');
    const landmark = await p.evaluate(() => landmarkByCode.get(selected.plus));
    assert.equal(await p.getAttribute('#placeLine', 'title'), landmark.label);
    assert.equal(await p.textContent('#plusCopy .value'), landmark.spot.plus);
    await p.goBack();
    await p.waitForFunction(() => receiving && selected.plus === '9C3XGW4F+5RX');
    assert.equal(await p.innerText('#placeName'), 'Tower Bridge');
    assert.deepEqual(errors, []);
    console.log(
      'All alias switches, spoken confirmation, wrong order, verified input and fixed mobile destination passed',
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
