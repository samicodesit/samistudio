
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.STUDIO_PREVIEW || 'http://127.0.0.1:8090';
const output = process.env.LINKS_CAPTURE_DIR;
if (output) await mkdir(output, {recursive: true});
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const path = name => join(output, name);
const frameInfo = [];
const count = await (async () => {
  let checked = 0;
  try {
    for (const test of [
      { name: 'small-phone', width: 320, height: 568, touch: true },
      { name: 'mobile', width: 390, height: 844, touch: true },
      { name: 'breakpoint-phone', width: 400, height: 844, touch: true },
      { name: 'tall-phone', width: 430, height: 932, touch: true },
      { name: 'landscape', width: 844, height: 390, touch: true },
      { name: 'desktop', width: 1440, height: 900, touch: false },
    ]) {
      const { name, width, height, touch } = test;
      const context = await browser.newContext({ viewport: {width, height}, isMobile: touch, hasTouch: touch });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
      assert.equal((await page.goto(origin + '/links/')).status(), 200);
      await page.locator('.directory[data-enhanced]').waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator('.trigger').count(), 6);
      const triggers = page.locator('button.trigger');
      assert.equal(await triggers.count(), 6);
      const firstGlyph = triggers.first().locator('.glyph');
      const pixelOpacity = () => firstGlyph.evaluate(icon => {
        const cells = [...icon.querySelectorAll('.pixel')];
        return cells.reduce((sum, cell) => sum + Number(getComputedStyle(cell).opacity), 0) / cells.length;
      });
      const waitForLight = () => firstGlyph.evaluate(icon =>
        Promise.allSettled(icon.getAnimations({subtree:true})
          .filter(animation => animation.effect.getTiming().iterations !== Infinity)
          .map(animation => animation.finished)));
      const echoCycles = () => firstGlyph.evaluate(icon => icon.getAnimations({subtree:true})
        .filter(animation => animation.animationName === 'growth-echo')
        .reduce((latest, animation) => Math.max(latest ?? 0, animation.effect.getComputedTiming().currentIteration ?? 0), undefined));
      const lightStartTime = () => firstGlyph.evaluate(icon =>
        icon.getAnimations({subtree:true}).find(animation => animation.animationName === 'growth-draw')?.startTime);
      const ambientFrame = () => page.locator('.ambient-light').evaluate(canvas => {
        const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
        // Alpha is stable when Chrome changes the canvas readback path.
        let hash = 2166136261;
        for (let i = 3; i < data.length; i += 4) hash = Math.imul(hash ^ data[i], 16777619);
        return hash;
      });
      const pauseAmbient = () => page.getByRole('button',{name:'Pause background motion'}).click();
      const resumeAmbient = () => page.getByRole('button',{name:'Resume background motion'}).click();
      const getLayout = () => page.evaluate(() => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect();
        return {
          width: innerWidth, height: innerHeight, docWidth: document.documentElement.scrollWidth,
          page: document.documentElement.scrollHeight, stack: rect('.directory').height,
          footer: rect('.footer').top + scrollY,
          top: rect('.directory').top + scrollY,
          firstTitle: rect('#growth-trigger .title').top + scrollY,
          heights: [...document.querySelectorAll('.row')].map(e=>e.getBoundingClientRect().height),
          headerLengths: [...document.querySelectorAll('.trigger')].map(e=>e.getBoundingClientRect().height),
        };
      });
      const initial = await getLayout();
      assert.equal(initial.width, width, name);
      assert.equal(initial.height, height, name);
      assert.equal(initial.docWidth, width, name);
      assert.ok(initial.headerLengths.every(h=>h >= 44), name);
      assert.ok(await triggers.evaluateAll(buttons => buttons.every(button => {
        const glyph = button.querySelector('.glyph').getBoundingClientRect();
        const title = button.querySelector('.title').getBoundingClientRect();
        return glyph.width === 36 && glyph.height === 36 && title.left - glyph.right >= 10;
      })), name + ' larger icons retain their clearance');
      const publishCapture = output && ['mobile', 'desktop'].includes(name);
      const startFilm = async (label, recordFrames) => {
        await page.screencast.start({ path: path(name + '-' + label + '.webm'), fps: 60,
          size: { width, height }, ...(recordFrames && {onFrame: ({ timestamp }) => frameInfo.push([name, label, timestamp])}) });
      };
      if (publishCapture) {
        await startFilm('beam', false);
        await page.waitForTimeout(27500);
        await page.screencast.stop();
        await pauseAmbient();
        await page.screenshot({path: path(name + '-closed.png')});
      }
      const fixedHeaders = layout => {
        assert.equal(layout.docWidth, width, name);
        assert.ok(Math.abs(layout.top - initial.top) < .1, name + ' list origin');
        assert.ok(Math.abs(layout.firstTitle - initial.firstTitle) < .1, name + ' title anchor');
        assert.deepEqual(layout.headerLengths, initial.headerLengths, name + ' trigger heights');
      };
      const settleDrawers = () => page.locator('.directory').evaluate(directory =>
        Promise.allSettled(directory.getAnimations({subtree:true})
          .filter(animation => animation.transitionProperty === 'grid-template-rows')
          .map(animation => animation.finished)));
      const drawerGeometry = row => row.evaluate(el => {
        const styles = getComputedStyle(el);
        const header = el.querySelector('.trigger');
        const panel = el.querySelector('.reveal');
        const drawer = panel.querySelector('.drawer-body');
        const bounds = node => node.getBoundingClientRect();
        const headerStyles = getComputedStyle(header);
        const drawerStyles = getComputedStyle(drawer);
        const glass = getComputedStyle(el, '::after');
        const sweep = getComputedStyle(el, '::before');
        return {
          trigger: headerStyles.padding,
          padding: drawerStyles.padding,
          gap: bounds(panel).top - bounds(header).bottom,
          inset: bounds(drawer).left + parseFloat(drawerStyles.paddingLeft) - bounds(header.querySelector('.title')).left,
          above: el.previousElementSibling ? getComputedStyle(el.previousElementSibling).borderBottomColor : null,
          margin: styles.marginTop,
          edge: [styles.borderTopColor, styles.borderBottomColor, styles.borderLeftColor, styles.borderRightColor],
          radius: styles.borderTopLeftRadius,
          frost: glass.backdropFilter,
          sweep: [sweep.opacity, sweep.transform],
        };
      });
      const assertOpenDrawer = async i => {
        const row = page.locator('.row[data-open]');
        const geometry = await drawerGeometry(row);
        assert.deepEqual(geometry, {
          trigger: '20px 16px',
          padding: width < 400 ? '0px 16px 24px' : '0px 16px 24px 56px',
          gap: 0,
          inset: width < 400 ? -40 : 0,
          above: i === 0 ? null : 'rgba(0, 0, 0, 0)',
          margin: i === 0 ? '0px' : '-1px',
          edge: ['rgba(255, 255, 255, 0.16)', 'rgba(255, 255, 255, 0.16)', 'rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.08)'],
          radius: '12px',
          frost: 'blur(12px)',
          sweep: ['1', 'matrix(1, 0, 0, 1, 0, 0)'],
        }, name + ' open card geometry ' + i);
      };
      const engage = i => touch ? triggers.nth(i).tap() : triggers.nth(i).click();
      if (publishCapture) {
        await resumeAmbient();
        await startFilm('accordion', true);
        await page.waitForTimeout(250);
      }
      const restingOpacity = await pixelOpacity();
      let hoverStart;
      if (!touch) {
        await triggers.nth(0).hover();
        assert.equal(await triggers.nth(0).getAttribute('aria-expanded'), 'false');
        await waitForLight();
        hoverStart = await lightStartTime();
        assert.equal(typeof hoverStart, 'number', name + ' started a hover sequence');
        assert.ok(await pixelOpacity() > restingOpacity + .20, name + ' held the brighter hover state');
        const holdBeforeEcho = await firstGlyph.evaluate(icon => Math.min(...icon.getAnimations({subtree:true})
          .filter(animation => animation.animationName === 'growth-echo')
          .map(animation => animation.effect.getTiming().delay)));
        assert.ok(holdBeforeEcho >= 1400, name + ' holds before the first repeat');
        const echoDurations = await firstGlyph.evaluate(icon => [...new Set(icon.getAnimations({subtree:true})
          .filter(animation => animation.animationName === 'growth-echo')
          .map(animation => animation.effect.getTiming().duration))]);
        assert.ok(echoDurations.length > 1, name + ' sparks have independent repeat lengths');
        await page.waitForFunction(() => document.querySelector('#growth-trigger .glyph').getAnimations({subtree:true})
          .some(animation => animation.animationName === 'growth-echo' && animation.effect.getComputedTiming().currentIteration >= 1));
        assert.ok(await echoCycles() >= 1, name + ' repeats the draw while closed and hovered');
      }
      await engage(0);
      assert.equal(await triggers.nth(0).getAttribute('aria-expanded'), 'true');
      if (!touch) {
        assert.equal(await echoCycles(), undefined, name + ' the open row no longer loops');
        await page.mouse.move(width - 22, 65);
        assert.equal(await lightStartTime(), hoverStart, name + ' click and pointer exit preserved the same sequence');
      }
      await waitForLight();
      assert.ok(await pixelOpacity() > restingOpacity + .20, name + ' held the brighter expanded state');
      await settleDrawers();
      const expanded = await getLayout();
      fixedHeaders(expanded);
      await assertOpenDrawer(0);
      assert.ok(expanded.heights[0] - initial.heights[0] >= 68, name + ' row gains the drawer height');
      assert.deepEqual(expanded.heights.slice(1), initial.heights.slice(1), name + ' remaining headers retain their size');
      assert.equal(expanded.footer - initial.footer, expanded.stack - initial.stack, name + ' footer follows the drawer');
      const growth = page.locator('#growth-details');
      const cta = growth.getByRole('button', {name:'Subscribe'});
      assert.ok(await cta.isVisible(), name);
      assert.ok(await growth.evaluate(panel => {
        const input = panel.querySelector('input').getBoundingClientRect();
        const note = panel.querySelector('.signup-note').getBoundingClientRect();
        const send = panel.querySelector('.signup-send').getBoundingClientRect();
        return input.width >= 150 && input.width <= 210
          && Math.abs(input.left - note.left) < 1 && Math.abs(send.right - note.right) < 1;
      }), name + ' signup shares the caption width');
      assert.ok(await cta.evaluate(button => {
        const { width, height } = button.getBoundingClientRect();
        const style = getComputedStyle(button);
        return width === 44 && height === 44 && style.boxShadow !== 'none';
      }), name + ' visible 44px glowing CTA');
      assert.equal(await growth.getByRole('textbox', {name:'Email address'}).evaluate(input => getComputedStyle(input).paddingTop), '12px');
      assert.equal(await growth.getByRole('link').count(), 0, name + ' signup is the only action');
      assert.ok(await growth.getByText(/^What helped me grow on X,/).isVisible(), name);
      assert.ok(await growth.evaluate(panel => {
        const input = panel.querySelector('input'), note = panel.querySelector('.signup-note');
        return getComputedStyle(input, '::placeholder').fontSize === getComputedStyle(note).fontSize;
      }), name + ' signup placeholder matches the caption size');
      assert.ok(await growth.evaluate(panel => panel.querySelector('input').getBoundingClientRect().right
        < panel.parentElement.querySelector('.chevron').getBoundingClientRect().left - 24), name + ' input stops before the chevron');
      assert.ok(await cta.evaluate(a=>{
        const c = a.getBoundingClientRect();
        const head = a.closest('.row').querySelector('.trigger').getBoundingClientRect();
        return c.top >= head.bottom - 3;
      }), name);
      if (publishCapture) {
        await pauseAmbient();
        await page.screenshot({path: path(name + '-open.png')});
        await resumeAmbient();
      }
      for (const i of [1, 2, 3, 4, 5, 1]) {
        await engage(i);
        assert.equal(await page.locator('.trigger[aria-expanded=true]').count(), 1, name);
        assert.equal(await triggers.nth(i).getAttribute('aria-expanded'), 'true', name);
        if (i <= 3) {
          const motion = await triggers.nth(i).locator('.glyph').evaluate(icon => {
            const traces = icon.getAnimations({subtree:true}).filter(animation => animation.animationName === 'pixel-trace');
            return { pixels: icon.querySelectorAll('.pixel').length, delays: traces.map(trace => trace.effect.getTiming().delay) };
          });
          assert.equal(motion.delays.length, motion.pixels, name + ' all glyph pixels trace in ' + i);
          assert.ok(new Set(motion.delays).size > 5, name + ' glyph pixels are staggered in ' + i);
        }
        fixedHeaders(await getLayout());
        await settleDrawers();
        fixedHeaders(await getLayout());
        await assertOpenDrawer(i);
        assert.ok(await page.locator('.row[data-open] .reveal').evaluate(panel => {
          const bounds = panel.getBoundingClientRect();
          return [...panel.querySelectorAll('a, button, input')].every(control => {
            const rect = control.getBoundingClientRect();
            return rect.width > 0 && rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1;
          });
        }), name + ' controls fit ' + i);
        if (i === 5) {
          const slider = page.getByRole('slider', {name:'Tip amount'});
          await slider.press('End');
          assert.ok(await page.getByRole('button', {name:'Buy me a Claude subscription'}).isVisible());
          assert.ok(await page.locator('.tip-actions').evaluate(el => {
            const slider = el.querySelector('.tip-selector').getBoundingClientRect();
            const link = el.querySelector('.tip-checkout').getBoundingClientRect();
            return slider.right < link.left && link.right <= el.getBoundingClientRect().right + 1;
          }), name + ' €100 controls fit');
          assert.equal((await getLayout()).docWidth, width);
          await slider.press('Home');
        }
      }
      await engage(1);
      if (!touch) await page.mouse.move(width - 22, 65);
      await waitForLight();
      assert.ok(Math.abs(await pixelOpacity() - restingOpacity) < .02, name + ' released an inactive icon');
      await settleDrawers();
      const closed = await getLayout();
      fixedHeaders(closed);
      assert.equal(closed.stack, initial.stack, name + ' closed drawer releases its height');
      assert.equal(closed.footer, initial.footer, name + ' closed footer returns');
      assert.equal(await page.locator('.trigger[aria-expanded=true]').count(), 0, name);
      if (publishCapture) {
        await page.waitForTimeout(440);
        await page.screencast.stop();
      }
      await page.reload();
      await page.locator('[data-enhanced]').waitFor();
      if (!touch) {
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(()=>document.activeElement.id), 'growth-trigger');
        await waitForLight();
        const focusStart = await lightStartTime();
        assert.equal(typeof focusStart, 'number', name + ' started a keyboard focus sequence');
        await page.keyboard.press('Enter');
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(()=>document.activeElement.id), 'growth-email');
        assert.equal(await page.locator('#growth-details').evaluate(panel => Number(getComputedStyle(panel).opacity)),1);
        assert.ok(await page.locator('#growth-email').evaluate(input => {
          const panel = input.closest('.reveal');
          return panel.getBoundingClientRect().top + 1 >= panel.parentElement.querySelector('.trigger').getBoundingClientRect().bottom;
        }));
        assert.equal(await lightStartTime(), focusStart, name + ' kept the sequence when moving to the CTA');
        await page.keyboard.press('Escape');
        assert.equal(await page.evaluate(()=>document.activeElement.id), 'growth-trigger');
        assert.equal(await triggers.nth(0).getAttribute('aria-expanded'), 'false');
        assert.equal(await lightStartTime(), focusStart, name + ' kept the icon lit when restoring trigger focus');
      }
      const motion = page.getByRole('button',{name:'Pause background motion'});
      if (touch) await motion.tap(); else await motion.click();
      const pausedFrame = await ambientFrame();
      await page.waitForTimeout(150);
      assert.equal(await ambientFrame(), pausedFrame, name + ' paused canvas');
      await page.reload();
      await page.getByRole('button',{name:'Resume background motion'}).waitFor();
      const reloadedFrame = await ambientFrame();
      await page.waitForTimeout(110);
      assert.equal(await ambientFrame(), reloadedFrame, name + ' pause survives reload');
      const resume = page.getByRole('button',{name:'Resume background motion'});
      if (touch) await resume.tap(); else await resume.click();
      await page.waitForTimeout(220);
      assert.notEqual(await ambientFrame(), reloadedFrame, name + ' canvas moves after resume');
      await page.emulateMedia({reducedMotion:'reduce'});
      await engage(0);
      fixedHeaders(await getLayout());
      const reducedFrame = await ambientFrame();
      await page.waitForTimeout(140);
      assert.equal(await ambientFrame(), reducedFrame, name + ' reduced motion canvas');
      assert.equal(await firstGlyph.evaluate(e=>e.getAnimations({subtree:true}).length), 0);
      assert.ok(await pixelOpacity() > restingOpacity + .1, name + ' reduced motion goes directly to the lit state');
      assert.equal(await page.locator('.row[data-open] .reveal').evaluate(e=>e.getAnimations().length), 0);
      assert.deepEqual(errors, [], name);
      console.log(name, width + '×' + height, 'stack', initial.stack, 'footer', initial.footer, 'verified');
      checked++;
      await context.close();
    }

    const flowContext = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const flow = await flowContext.newPage();
    await flow.route(origin + '/api/growth-signup', route => route.fulfill({ status: 503 }));
    await flow.goto(origin + '/links/');
    const submissions = [];
    flow.on('request', request => {
      if (request.method() !== 'GET' || request.url().includes('preview%40example.net')) submissions.push(request.url());
    });
    await flow.locator('#growth-trigger').tap();
    const email = flow.locator('#growth-email');
    const form = flow.locator('#growth-details form');
    await email.fill('not-an-email');
    await form.getByRole('button',{name:'Subscribe'}).tap();
    assert.equal(await email.evaluate(input => input.validity.typeMismatch), true);
    assert.equal(await form.getByRole('status').textContent(), '');
    await email.fill('preview@example.net');
    await form.getByRole('button',{name:'Subscribe'}).tap();
    await form.getByText(/^Couldn.t save your request/).waitFor();
    assert.equal(await form.getByRole('link').count(), 0);
    await email.fill('another@example.net');
    assert.ok(await form.getByText(/^What helped me grow on X,/).isVisible());

    await flow.locator('#coffee-trigger').tap();
    const slider = flow.getByRole('slider',{name:'Tip amount'});
    const pixelPositions = () => flow.locator('.tip-glyph').evaluate(icon =>
      [...icon.children].filter(dot => parseFloat(dot.style.width) > 0).map(dot => [dot.style.x,dot.style.y]).sort());
    const cup = await pixelPositions();
    await slider.press('ArrowRight');
    assert.equal(await slider.getAttribute('aria-valuetext'), '€10, lunch');
    assert.ok(await flow.getByRole('button',{name:'Buy me lunch'}).isVisible());
    const lunch = await pixelPositions();
    assert.notDeepEqual(lunch,cup);
    await slider.press('ArrowRight');
    assert.equal(await slider.getAttribute('aria-valuetext'), '€25, dinner');
    assert.ok(await flow.getByRole('button',{name:'Buy me dinner'}).isVisible());
    const dinner = await pixelPositions();
    assert.notDeepEqual(dinner,lunch);
    await slider.press('End');
    assert.equal(await slider.getAttribute('aria-valuetext'), '€100, Claude subscription');
    assert.ok(await flow.getByRole('button',{name:'Buy me a Claude subscription'}).isVisible());
    assert.notDeepEqual(await pixelPositions(),dinner);
    const tip = flow.locator('[data-tip-checkout]');
    assert.equal(await tip.textContent().then(text => text.trim()), 'Tip €100');
    if (!await tip.getAttribute('data-tip-checkout')) {
      assert.equal(await tip.getAttribute('aria-disabled'), 'true');
      assert.equal(await tip.getAttribute('href'), null);
    }
    assert.deepEqual(submissions, [origin + '/api/growth-signup'], 'only the local signup fixture receives a request');
    assert.equal(flow.url(), origin + '/links/');
    for (const [row, label, href] of [
      ['search', 'Open X Search', '/x-search/'],
      ['collabs', 'DM me on X', 'https://x.com/messages/compose?recipient_id=1054696011866759169'],
    ]) {
      const action = flow.getByRole('link', {name: label});
      assert.equal(await action.count(), 0);
      await flow.locator('#' + row + '-trigger').tap();
      assert.equal(flow.url(), origin + '/links/');
      assert.equal(await action.getAttribute('href'), href);
    }
    await flow.locator('#build-trigger').tap();
    assert.equal(await flow.getByRole('link',{name:'Request a 30-min call'}).getAttribute('href'), 'https://calendly.com/hello-samistudio/30min');
    await flow.locator('#stream-trigger').tap();
    assert.equal(await flow.getByRole('link',{name:'Open Kick'}).getAttribute('href'), 'https://kick.com/thexsami');
    // Exercise routing with a local fixture, without creating or charging a payment.
    const fixture = await flowContext.newPage();
    await fixture.route(origin + '/links/', async route => {
      const response = await route.fetch();
      const html = (await response.text()).replace(/data-tip-checkout="[^"]*"/, 'data-tip-checkout="https://buy.stripe.com/test_sami_studio_fixture"');
      await route.fulfill({ response, body: html });
    });
    let paymentRequest;
    await fixture.route('https://buy.stripe.com/**', async route => {
      paymentRequest = new URL(route.request().url());
      await route.fulfill({ body: 'Checkout fixture' });
    });
    await fixture.goto(origin + '/links/');
    await fixture.locator('#coffee-trigger').tap();
    const sliderFixture = fixture.getByRole('slider',{name:'Tip amount'});
    const fixtureLink = fixture.locator('[data-tip-checkout]');
    for (const [i, amount] of [5, 10, 25, 100].entries()) {
      await sliderFixture.press(i === 0 ? 'Home' : 'ArrowRight');
      assert.equal(new URL(await fixtureLink.getAttribute('href')).searchParams.get('prefilled_amount'), String(amount * 100));
      assert.equal(await fixtureLink.getAttribute('aria-disabled'), null);
    }
    await fixture.getByRole('link',{name:'Tip €100'}).tap();
    await fixture.waitForURL(/buy\.stripe\.com/);
    assert.equal(paymentRequest.searchParams.get('prefilled_amount'), '10000');
    await flowContext.close();

    const noJS = await browser.newContext({ javaScriptEnabled: false });
    const page = await noJS.newPage();
    await page.goto(origin + '/links/');
    assert.ok(await page.locator('#growth-details').getByRole('textbox',{name:'Email address'}).isVisible());
    assert.ok(await page.getByRole('link',{name:'Request a 30-min call'}).isVisible());
    await noJS.close();
    checked++;
  } finally { await browser.close(); }
  return checked;
})();
assert.equal(count, 7);
if (output) {
  const { writeFile } = await import('node:fs/promises');
  await writeFile(path('frame-times.json'), JSON.stringify(frameInfo));
}
console.log('Verified all six panels, fixed headers, single glass borders, keyboard and touch, safe form states, four tip icons and checkout handoff, contact and stream links, reduced motion and no-JS links.');
