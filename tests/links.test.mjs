import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { studioFiles } from '../scripts/build-studio.mjs';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('links page and its runtime are included in the explicit studio build', async () => {
  for (const file of ['links/index.html', 'links/links.css', 'links/links.mjs', 'links/motion.mjs', 'links/pixel-icons.mjs', 'links/ambient.mjs']) {
    assert.ok(studioFiles.includes(file), file);
    assert.ok((await read(file)).length > 0, file);
  }
  const html = await read('links/index.html');
  assert.match(html, /rel="canonical" href="https:\/\/samistudio\.nl\/links\/"/);
  assert.deepEqual([...html.matchAll(/data-row="([^"]+)"/g)].map(([, row]) => row), ['growth', 'search', 'build', 'collabs', 'stream', 'coffee']);
  assert.deepEqual([...html.matchAll(/class="reveal" id="([^"]+)-details"/g)].map(([, row]) => row), ['growth', 'search', 'build', 'collabs', 'stream', 'coffee']);
  assert.match(html, /id="search-details">[\s\S]*?<a class="action" href="\/x-search\/">Open X Search/);
  assert.match(html, /Glad you&rsquo;re here\./);
  assert.match(html, /<h2 class="row-heading"><span class="title">What can I build for you\?<\/span><\/h2>/);
  assert.match(html, /id="build-details">\s*<div class="drawer-clip">\s*<div class="drawer-body">\s*<p class="drawer-note">Web apps, mobile apps, Chrome extensions, and more\.<\/p>/);
  assert.match(html, /id="collabs-details">[\s\S]*?<a class="action" href="https:\/\/x\.com\/messages\/compose\?recipient_id=1054696011866759169">DM me on X/);
  assert.ok(studioFiles.includes('x-search/index.html'));
  assert.match(html, /How I went from 16 to 10k <span class="title-tail">in 2 months<\/span>/);
  assert.doesNotMatch(html, /href="#"|javascript:/);
});

test('the links page and entry module request matching revisions of the glyphs', async () => {
  const html = await read('links/index.html');
  const runtime = await read('links/links.mjs');
  const revision = html.match(/src="\/links\/links\.mjs\?v=([a-z0-9-]+)"/)?.[1];
  assert.ok(revision);
  assert.ok(html.includes(`href="/links/links.css?v=${revision}"`));
  assert.ok(html.includes(`href="/links/pixel-icons.mjs?v=${revision}"`));
  assert.ok(runtime.includes(`from './pixel-icons.mjs?v=${revision}'`));
});

test('drawers use a faster close than open', async () => {
  const { OPEN_MS, CLOSE_MS } = await import('../links/motion.mjs');
  assert.equal(OPEN_MS, 320);
  assert.equal(CLOSE_MS, 240);
});

test('every row has a distinct glyph and an ordered sequence of light cells', async () => {
  const { pixelIcons } = await import('../links/pixel-icons.mjs');
  const names = ['growth', 'search', 'build', 'collabs', 'stream', 'coffee'];
  assert.deepEqual(Object.keys(pixelIcons), names);
  for (const name of names) {
    const cells = pixelIcons[name];
    assert.ok(cells.length > 35, name);
    assert.equal(new Set(cells.map(cell => cell.slice(0, 2).join(','))).size, cells.length, name);
    assert.ok(cells.every(([x, y, delay]) => x >= 0 && y >= 0 && x < 25 && y < 25 && delay >= 0 && delay < 390), name);
    assert.ok(new Set(cells.map(cell => cell[2] >> 5)).size >= 5, name);
  }
});

test('expanded rows expose one signup, project contact, stream and tip controls', async () => {
  const html = await read('links/index.html');
  assert.equal((html.match(/data-newsletter/g) || []).length, 1);
  assert.ok(!studioFiles.includes('links/build-in-public-playbook.txt'));
  assert.ok(html.includes('id="growth-email" type="email" placeholder="you@example.com"'));
  assert.ok(html.includes('class="action icon-action signup-send" type="submit" aria-label="Subscribe"'));
  assert.ok(html.includes('What helped me grow on X,</span> <span>in a guide I&rsquo;m writing.'));
  assert.match(html, /aria-describedby="growth-signup-note"/);
  assert.match(html, /<input type="checkbox" name="newsletter">/);
  assert.doesNotMatch(html, /Download free playbook/);
  assert.match(html, /Request a 30-min call/);
  assert.match(html, /Send a brief/);
  assert.match(html, /Christmas market tech stream/);
  assert.match(html, /Netherlands · <time/);
  assert.match(html, /href="https:\/\/kick\.com\/thexsami" aria-label="Open Kick"/);
  assert.ok(html.includes('datetime="2026-12-12T19:00:00+01:00">Sat 12 Dec · 19:00 CET</time>'));
  assert.match(html, /type="range" min="0" max="3"/);
  assert.match(html, /a Claude subscription/);
  assert.match(html, /€100/);
});

test('share crawlers get the same versioned links-page image on Open Graph and X', async () => {
  const page = await read('links/index.html');
  const getMeta = field => [...page.matchAll(/<meta\b[^>]*>/gi)]
    .map(match => match[0])
    .find(tag => tag.includes('property="' + field + '"') || tag.includes('name="' + field + '"'))
    ?.match(/\bcontent="([^"]*)"/)?.[1];
  assert.equal(getMeta('og:url'), 'https://samistudio.nl/links/');
  assert.equal(getMeta('og:type'), 'website');
  assert.equal(getMeta('twitter:card'), 'summary_large_image');
  assert.equal(getMeta('og:image:width'), '1200');
  assert.equal(getMeta('og:image:height'), '630');
  assert.equal(getMeta('og:image:type'), 'image/jpeg');
  assert.ok(getMeta('og:image:alt'));
  assert.equal(getMeta('twitter:image:alt'), getMeta('og:image:alt'));
  assert.ok(studioFiles.includes('links/og-image.jpg'));
  const bytes = await readFile(new URL('../links/og-image.jpg', import.meta.url));
  assert.deepEqual([...bytes.subarray(0, 3)], [0xff, 0xd8, 0xff]);
  assert.ok(bytes.length < 150_000, 'share image should be small');
  const { createHash } = await import('node:crypto');
  const version = createHash('sha256').update(bytes).digest('hex').slice(0, 8);
  const image = 'https://samistudio.nl/links/og-image.jpg?v=' + version;
  assert.equal(getMeta('og:image'), image);
  assert.equal(getMeta('og:image:secure_url'), image);
  assert.equal(getMeta('twitter:image'), image);
});
