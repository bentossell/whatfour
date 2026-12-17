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
    for (const [id, v] of [
      ['switchWords', 'v1'],
      ['switchOlder', 'v0'],
      ['switchWords', 'v2'],
    ]) {
      await p.click('#brand');
      if (!(await p.isVisible('#' + id))) await p.locator('#about summary').first().click();
      await p.click('#' + id);
      assert.equal(await p.evaluate(() => version(selected)), v);
      assert.equal(await p.evaluate(() => selected.plus), '9C3XGW4F+5RX');
    }
    for (const [q, expect] of [
      ['salty blackbird flings chocolates', 'Check the location'],
      ['bubbly.beavers.push.buttercups', 'Check the word order'],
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
    assert.equal(await p.evaluate(() => selected.version), 'v1');
    assert.match(await p.innerText('#search'), /No match/);
    await p.fill('#q', 'https://whatfour.org/#v2/salty.blackbird.flings.chocolates/9C3XGW4F+5RX');
    await p.press('#q', 'Enter');
    assert.equal(await p.evaluate(() => selected.version), 'v2');
    await p.goto(url + '#v2/salty.blackbird.flings.chocolates/9C3XGW4F+5RX');
    if (!(await p.evaluate(() => receiving))) await p.reload();
    await p.waitForFunction(() => ready && receiving);
    await p.tap('#entrance');
    await p.waitForTimeout(600);
    await p.touchscreen.tap(132, 190);
    assert.equal(await p.evaluate(() => selected.plus), '9C3XGW4F+5RX');
    assert.equal(await p.evaluate(() => selected.version), 'v2');
    await p.click('#doorGo');
    assert.match(
      await p.locator('#routeList a').first().getAttribute('href'),
      /51.5054875,-0.0753906/,
    );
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
