const projectRoot = require('node:path').resolve(__dirname, '..');
const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  fs = require('node:fs');
fs.mkdirSync(projectRoot + '/checks', { recursive: true });
const live = process.argv.includes('--live'),
  url = live ? 'https://whatfour.org/' : 'file://' + projectRoot + '/dist/index.html';
(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    for (const [width, height, colorScheme] of [
      [1280, 900, 'light'],
      [390, 844, 'dark'],
      [320, 568, 'light'],
    ]) {
      const c = await b.newContext({ viewport: { width, height }, colorScheme });
      const p = await c.newPage();
      p.setDefaultTimeout(13000);
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      await p.goto(url, { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => ready);
      await p.evaluate(() => document.fonts.ready);
      assert.equal(
        await p.locator('#card').evaluate((el) => getComputedStyle(el).colorScheme),
        'light',
      );
      assert(await p.locator('#words').evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
      await p.click('#more');
      await p.click('#aboutBtn');
      await p.waitForSelector('#about[open]');
      const fits = async (sel) =>
        assert(
          await p
            .locator(sel)
            .evaluate(
              (e) =>
                e.scrollWidth <= e.clientWidth + 1 &&
                e.getBoundingClientRect().bottom <= innerHeight + 1,
            ),
        );
      await fits('#about');
      if (!live && width !== 320)
        await p.screenshot({ path: projectRoot + '/checks/about-' + width + '.png' });
      const items = p.locator('#about summary');
      assert.equal(await items.count(), 6);
      for (let i = 0; i < 6; i++) {
        await items.nth(i).click();
        await fits('#about');
        if (i === 0) assert(await p.locator('#switchWords').isVisible());
        if (i === 4) assert(await p.locator('#import').isVisible());
        await items.nth(i).click();
      }
      await p.locator('#about').evaluate((e) => (e.scrollTop = 0));
      await p.click('#specBtn');
      await p.waitForSelector('#spec[open]');
      await fits('#spec');
      await c.setOffline(true);
      if (width === 390) {
        const ev = p.waitForEvent('download');
        await p.click('#getArchive');
        const download = await ev;
        assert.equal(download.suggestedFilename(), 'whatfour-v2.json');
        const archive = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
        assert.deepEqual(Object.keys(archive.files), require('../scripts/archive-files.json'));
        assert.deepEqual(archive.sha256, await p.evaluate(() => ARCHIVE.sha256));
      }
      await p.keyboard.press('Escape');
      await p.click('#more');
      await p.click('#aboutBtn');
      const dl = p.waitForEvent('download');
      await p.click('#offline');
      assert(
        fs
          .readFileSync(await (await dl).path())
          .equals(fs.readFileSync(projectRoot + '/dist/offline.html')),
      );
      assert.deepEqual(errors, []);
      await c.close();
      console.log('About, layout and offline downloads passed', width, colorScheme);
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
