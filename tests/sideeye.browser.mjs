import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.STUDIO_PREVIEW || 'http://127.0.0.1:8090';
const captures = process.env.SIDEEYE_CAPTURE_DIR;

for (const engine of [webkit, chromium]) {
  const browser = await engine.launch(engine === chromium ? { channel: 'chrome' } : {});
  try {
    for (const width of [390, 1180, 320]) {
      const touch = width < 600;
      const viewport = { width, height: touch ? (width === 390 ? 844 : 568) : 840 };
      const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch });
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(new URL('/sideeye/', origin).href);
      await page.locator('#habits li').first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      const activate = selector => touch ? page.locator(selector).tap() : page.locator(selector).click();
      const focused = () => page.evaluate(() => [
        document.activeElement.id, getComputedStyle(document.activeElement).outlineStyle,
      ]);
      async function open(selector, title, capture) {
        await activate(selector);
        await page.locator('dialog[open]').waitFor();
        assert.equal(await page.locator('#title').textContent(), title);
        assert.deepEqual(await focused(), ['title', 'none'], title);
        assert.equal(await page.locator('dialog').evaluate(el => el.scrollTop), 0);
        if (captures && capture && ((touch && width === 390 && engine === webkit) || (!touch && engine === chromium))) {
          await page.mouse.move(0, 0);
          await page.screenshot({
            path: join(captures, 'after-' + capture + '-' + (touch ? 'mobile' : 'desktop') + '.png'),
            clip: touch ? undefined : { x: 220, y: 0, width: 740, height: 840 },
          });
        }
      }
      async function dismiss() {
        await activate('#close');
        await page.locator('dialog').waitFor({ state: 'hidden' });
        assert.equal((await focused())[1], 'none');
      }
      await open('#settings', 'Settings', 'settings');
      await dismiss();
      await open('#settings', 'Settings');
      await open('#clear', 'Remove starter habits?');
      await open('#cancel', 'Settings');
      await open('#manage button:first-child', 'Edit habit');
      await open('#remove', 'Delete habit?');
      await open('#cancel', 'Edit habit');
      await dismiss();
      await open('#history', 'History');
      await dismiss();
      await open('#add', 'Add habit', 'add');
      await activate('#name');
      assert.deepEqual(await focused(), ['name', 'none']);
      await page.keyboard.type('Test');
      await activate('[data-icon="book"]');
      assert.equal(await page.locator('[data-icon="book"]').getAttribute('aria-pressed'), 'true');
      await dismiss();

      if (!touch) {
        await page.locator('#settings').focus();
        await page.keyboard.press('Enter');
        assert.deepEqual(await focused(), ['title', 'none']);
        await page.keyboard.press('Tab');
        assert.deepEqual(await focused(), ['close', 'solid']);
        await page.keyboard.press('Escape');
        await page.locator('dialog').waitFor({ state: 'hidden' });
        assert.deepEqual(await focused(), ['settings', 'solid']);
        await open('#settings', 'Settings');
        await dismiss();
        const first = page.locator('#habits button.description').first();
        await first.focus();
        await page.keyboard.press('Enter');
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        assert.equal((await focused())[0], 'name');
        await page.keyboard.press('Enter');
        assert.ok(await first.evaluate(el => el === document.activeElement));
        await page.keyboard.press('Enter');
        await page.locator('#remove').press('Enter');
        await page.locator('#delete').press('Enter');
        assert.ok(await first.evaluate(el => el === document.activeElement));
      }
      assert.deepEqual(errors, []);
      console.log(engine.name(), width, 'focus checks passed');
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
