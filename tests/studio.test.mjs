import './terminal-viewport.test.mjs';
import './fuss.test.mjs';
import './headstart.test.mjs';
import './sideeye.test.mjs';
import './contact-terminal.test.mjs';
import './terminal-preparation.test.mjs';
import './terminal-exploded.test.mjs';
import './terminal-scene-motion.test.mjs';
import './terminal-construction.test.mjs';
import './motion-policy.test.mjs';
import './portal-path.test.mjs';
import './javascript-playground.test.mjs';
import './terminal-layout.test.mjs';
import './terminal-controls.test.mjs';
import './key-spring.test.mjs';
import './terminal-key-input.test.mjs';
import './terminal-reflection.test.mjs';
import './secret-terminal.test.mjs';
import './hero-background.test.mjs';
import './terminal-volume-calibration.test.mjs';
import './gallery-startup.test.mjs';
import './gallery-navigation.test.mjs';
import './og-image.test.mjs';
import './links.test.mjs';
import './gallery.test.mjs';
import './gallery-loading.test.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile, stat, mkdtemp, mkdir, cp, rm, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mixAlchemyTopics } from '../x-search/alchemy-dialog.mjs';
import { peerInvites } from '../x-search/queries.mjs';
import { tmpdir } from 'node:os';

const root = fileURLToPath(new URL('../', import.meta.url));
const runtimeFiles = [
  'nosedive/index.html', 'nosedive/mark.svg', 'nosedive/licenses.txt',
  'nosedive/assets/index-x1bkqhdq.js', 'nosedive/assets/style-BPxJY5zn.css',
  'nosedive/beach.webp', 'nosedive/cafe.webp', 'nosedive/cast.webp', 'nosedive/friends.webp',
  'nosedive/posts.webp', 'nosedive/sky.webp', 'nosedive/star.webp',
  '1000-lives/index.html', '1000-lives/engine.js', '1000-lives/demo.js', '1000-lives/remote.js',
  '1000-lives/page.css', '1000-lives/remote.css', '1000-lives/pair.png', '1000-lives/glass.png',
  '1000-lives/dm.ttf', '1000-lives/OFL.txt',
  'privacy/index.html',
  'fuss/index.html',
  'fuss/app.mjs', 'fuss/model.mjs', 'fuss/style.css', 'fuss/mark.svg', 'fuss/share.jpg',
  'fuss/crew.webp', 'fuss/bricolage-grotesque.woff2', 'fuss/dm-sans.woff2', 'fuss/feedback.mjs', 'fuss/licenses.txt',
  'money-printer/index.html',
  'money-printer/app.mjs', 'money-printer/style.css', 'money-printer/bill.svg',
  'money-printer/plex.woff2', 'money-printer/plex-LICENSE.txt', 'money-printer/share.jpg',
  'headstart/index.html',
  'headstart/app.mjs', 'headstart/style.css', 'headstart/mark.svg', 'headstart/portrait.jpg',
  'headstart/listener.js', 'headstart/timing.mjs', 'headstart/summit.wav', 'headstart/credits.txt',
  'headstart/english.tar.gz', 'headstart/vosk.js', 'headstart/apache.txt',
  'sideeye/index.html',
  'sideeye/app.mjs', 'sideeye/icons.mjs', 'sideeye/model.mjs', 'sideeye/style.css',
  'sideeye/cat.svg', 'sideeye/eyes.svg', 'sideeye/share.jpg',
  'sideeye/dm.woff2', 'sideeye/kalam.woff2', 'sideeye/licenses.txt',
  'wallkit/index.html',
  'wallkit/editor.js', 'wallkit/editor.css', 'wallkit/mark.svg', 'wallkit/share.jpg',
  'wallkit/inter.woff2', 'wallkit/manrope.woff2', 'wallkit/licenses.txt',
  'wallkit/loft.webp', 'wallkit/bedroom.webp', 'wallkit/reading.webp', 'wallkit/console.webp',
  'wallkit/dining.webp', 'wallkit/studio.webp', 'wallkit/print.webp',
  'assets/contact-terminal.mjs','assets/contact-terminal.css','assets/contact-screen-frame.png',
  'assets/terminal-inner-board.webp','assets/terminal-inner-shell.webp',
  'assets/terminal-scene-motion.mjs','assets/terminal-room.mjs',
  'assets/terminal-construction.mjs', 'assets/terminal-renderer.mjs', 'assets/terminal-exploded.mjs', 'assets/terminal-exploded.css',
  'assets/terminal-photo-renderer.mjs', 'assets/terminal-volume/calibration.mjs', 'assets/terminal-volume/model.mjs',
  'assets/terminal-volume/native-surfaces.mjs', 'assets/terminal-volume/room-clean.mjs',
  'assets/terminal-volume/internal-skins.mjs',
  'assets/terminal-volume/environment.mjs', 'assets/terminal-volume/studio-environment.bin.gz',
  'assets/terminal-volume/vendor/three.mjs', 'assets/terminal-volume/vendor/LICENSE-three.txt',
  'assets/terminal-viewport.mjs', 'assets/motion-preferences.mjs', 'motion-study.mjs', 'motion-study.css', 'entry-paths.mjs',
  'index.html', 'products/index.html', 'products/website-client-handoff-kit/index.html',
  'link-drop/index.html', 'link-drop/icon.png', 'link-drop/share.png',
  'clout-run/index.html', 'clout-run/icon.png', 'clout-run/share.png', 'clout-run/Clout-Run-6a642b68.mp4',
  'love/index.html', 'love/share.jpg', 'love/Astra-c919a3c7.mp4', 'love/Astra-17b11703.mp4', 'love/Astra-533a3385.mp4', 'love/Stay-31522392.mp4', 'love/Stay-3512de49.mp4', 'love/Stay-992ff806.mp4',
  'products/reseller-profit-workbook/index.html', 'products/website-scope-review/index.html',
  'products/catalog-cutover/index.html', 'products/caption-bench/index.html', 'products/bid-revision/index.html',
  'products/store-shot-preflight/index.html', 'products/saas-renewal-desk/index.html', 'products/invoice-review/index.html',
  'x-search/index.html', 'x-search/search.css', 'x-search/search.mjs', 'x-search/queries.mjs', 'x-search/pickers.mjs', 'x-search/share-card.jpg', 'x-search/pixel-icons.mjs', 'x-search/alchemy-dialog.mjs',
  'x-search/circle.mjs', 'x-search/avatars/bisyriy.jpg', 'x-search/avatars/ayodejiolujare.jpg', 'x-search/avatars/adammalherbe.jpg', 'x-search/avatars/nthntrvls.jpg', 'x-search/avatars/marycher_18.jpg', 'x-search/avatars/ilyapion.jpg',
  'links/x-analytics.jpg', 'links/x-audience.jpg',
  'links/guide/harbor.jpg', 'links/guide/x.png', 'links/guide/sami.png', 'links/guide/quote.png',
  'links/index.html', 'links/og-image.jpg', 'links/16-to-10k-cover.jpg', 'links/links.css', 'links/links.mjs', 'links/motion.mjs', 'links/pixel-icons.mjs', 'links/ambient.mjs',
  'assets/merchant-center-guide.css',
  'guides/merchant-center-feed-migration/index.html', 'guides/merchant-center-feed-migration/current-feed.csv', 'guides/merchant-center-feed-migration/replacement-feed.csv',
  'guides/iphone-duo-app-store-screenshots/index.html', 'guides/iphone-duo-app-store-screenshots/sample-screenshot-sets.zip',
  'guides/iphone-duo-app-store-screenshots/screenshot-checker.css', 'guides/iphone-duo-app-store-screenshots/screenshot-checker.mjs',
  'google8c2e9c4a971627c0.html', 'BingSiteAuth.xml', '5beb3e80778f4453a944669d318d18b0.txt',
  'robots.txt', 'assets/products.css', 'assets/website-release-gate-preview.png',
  'assets/payout-reconciliation-preview.png', 'assets/website-brief-comparison.png',
  'assets/catalog-cutover-preview.png', 'assets/caption-bench-preview.png', 'assets/bid-revision-preview.png',
  'products/caption-bench/sample-repair.mjs',
  'assets/store-shot-preflight-browser-preview.png',
  'assets/store-shot-preflight-preview.png', 'assets/saas-renewal-desk-preview.png', 'assets/invoice-review-preview.png',
  'assets/product-icons/website-client-handoff-kit.webp',
  'assets/product-icons/reseller-profit-workbook.webp',
  'assets/product-icons/website-scope-review.webp',
  'assets/product-icons/catalog-cutover.webp',
  'assets/product-icons/caption-bench.webp',
  'assets/product-icons/bid-revision.webp',
  'assets/product-icons/store-shot-preflight.webp',
  'assets/product-icons/saas-renewal-desk.webp',
  'assets/product-icons/invoice-review.webp',
  'favicon.svg', 'og-image.jpg', 'assets/studio.css', 'assets/studio.js',
  'assets/key-spring.mjs', 'assets/terminal-controls.mjs', 'assets/terminal-housing.webp',
  'assets/secret-terminal.mjs', 'assets/javascript-playground.mjs',
  'assets/terminal-housing-mobile.webp', 'assets/terminal-keycaps.webp',
  'assets/terminal-keycaps-mobile.webp', 'assets/terminal-wide.webp',
  'assets/project-gallery.js', 'assets/project-gallery.css', 'assets/project-data.mjs', 'assets/gallery-geometry.mjs', 'assets/gallery-loading.mjs', 'assets/gallery-navigation.mjs',
  'assets/terminal-art/doodle.png', 'assets/terminal-art/autolister.png', 'assets/terminal-art/cryptik.png',
  'assets/gallery/stage-background.webp',
  'assets/gallery/doodle-atelier-desktop.webp', 'assets/gallery/doodle-atelier-portrait-room.webp', 'assets/gallery/doodle-atelier-landscape.webp', 'assets/gallery/doodle-atelier-panorama.webp',
  'assets/gallery/doodle-landscape.webp', 'assets/gallery/autolister-landscape.webp', 'assets/gallery/cryptik-landscape.webp',
  'assets/gallery/doodle-portrait-room.webp', 'assets/gallery/autolister-portrait-room.webp', 'assets/gallery/cryptik-portrait-room.webp',
  'assets/gallery/doodle-mobile-room.webp', 'assets/gallery/autolister-mobile-room.webp', 'assets/gallery/cryptik-mobile-room.webp',
  'assets/gallery/doodle-stage-reference.webp', 'assets/gallery/doodle-mobile-v2.webp',
  'assets/gallery/doodle-desktop-v2.webp', 'assets/gallery/doodle-room-wide-v2.webp',
  'assets/gallery/autolister-desktop.webp', 'assets/gallery/autolister-mobile.webp',
  'assets/gallery/autolister-desktop-patch-wordmark.webp', 'assets/gallery/autolister-desktop-patch-back.webp', 'assets/gallery/autolister-desktop-patch-caption.webp',
  'assets/gallery/autolister-mobile-patch-wordmark.webp', 'assets/gallery/autolister-mobile-patch-back.webp', 'assets/gallery/autolister-mobile-patch-caption.webp',
  'assets/gallery/cryptik-desktop.webp', 'assets/gallery/cryptik-mobile-intro.webp',
  'assets/gallery/cryptik-desktop-patch-wordmark.webp', 'assets/gallery/cryptik-desktop-patch-back.webp', 'assets/gallery/cryptik-desktop-patch-caption.webp',
  'assets/gallery/autolister-room-wide.webp', 'assets/gallery/cryptik-room-wide.webp',
  'assets/fonts/dm-serif-display-latin.woff2', 'assets/fonts/inter-latin.woff2',
  'assets/fonts/dmserifdisplay-OFL.txt', 'assets/fonts/inter-OFL.txt',
  'assets/icons/caret-right.svg', 'assets/icons/arrow-left.svg', 'assets/icons/LICENSE.txt',
];
const text = path => readFile(join(root, path), 'utf8');

async function fixture() {
  const directory = await mkdtemp(join(tmpdir(), 'studio-build-test-'));
  for (const path of runtimeFiles) {
    await mkdir(dirname(join(directory, path)), { recursive: true });
    await cp(join(root, path), join(directory, path));
  }
  return directory;
}

async function walk(directory, prefix = '') {
  const result = [];
  for (const entry of await readdir(join(directory, prefix), { withFileTypes: true })) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) result.push(...await walk(directory, path));
    else result.push(path);
  }
  return result.sort();
}

test('homepage and manifest describe the current studio', async () => {
  const html = await text('index.html');
  assert.match(html, /<title>Sami Studio \| Websites and apps<\/title>/);
  assert.match(html, /id="terminal-display"/);
  assert.match(html, /data-view="about"/);
  assert.match(html, /data-view="work"/);
  assert.match(html, /data-view="contact"/);
  assert.doesNotMatch(html, /Bespoke Presence|Crafting premium landing pages|cdn\.tailwindcss\.com/i);
  const manifest = JSON.parse(await text('site.webmanifest'));
  assert.match(manifest.description, /websites and apps/);
  assert.doesNotMatch(manifest.description, /premium landing pages|elevate your digital presence/i);
  assert.equal(manifest.theme_color, '#ad9ba2');
});

test('Wallkit uses the editor route for sharing and has its own large preview', async () => {
  const page = await text('wallkit/index.html');
  const url = 'https://samistudio.nl/wallkit/';
  for (const tag of [
    'rel="canonical" href="' + url + '"',
    'property="og:url" content="' + url + '"',
    'property="og:image" content="' + url + 'share.jpg"',
    'name="twitter:image" content="' + url + 'share.jpg"',
    'name="twitter:card" content="summary_large_image"',
    'src="/wallkit/editor.js"', 'href="/wallkit/editor.css"'
  ]) assert.ok(page.includes(tag), tag);
  assert.doesNotMatch(page, /wallkitDemo|localhost|127\.0\.0\.1/);
});

test('all runtime files exist and image formats are valid', async () => {
  for (const path of runtimeFiles) {
    assert.ok((await stat(join(root, path))).size > 0, `${path} is empty`);
    const bytes = await readFile(join(root, path));
    if (path.endsWith('.webp')) {
      assert.equal(bytes.subarray(0, 4).toString(), 'RIFF', path);
      assert.equal(bytes.subarray(8, 12).toString(), 'WEBP', path);
    } else if (path.endsWith('.jpg')) {
      assert.deepEqual([...bytes.subarray(0, 3)], [0xff, 0xd8, 0xff], path);
    } else if (!path.endsWith('.html')) {
      assert.doesNotMatch(bytes.toString(), /^\s*<!doctype html/i, path);
    }
  }
});

test('Nosedive stays unlisted and loads its assets from its own path', async () => {
  const html = await text('nosedive/index.html');
  assert.match(html, /name="robots" content="noindex, nofollow, noarchive"/);
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(match => match[1]);
  assert.equal(refs.length, 3);
  for (const ref of refs) {
    assert.ok(ref.startsWith('/nosedive/'), ref);
    assert.ok(runtimeFiles.includes(ref.slice(1)), ref);
  }
});

test('Money Printer loads all assets with or without a trailing slash', async () => {
  const html = await text('money-printer/index.html');
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map(match => match[1]).filter(ref => !ref.startsWith('https:'));
  for (const suffix of ['', '/', '?ref=x', '/?ref=x', '/index.html']) {
    const url = 'https://samistudio.nl/money-printer' + suffix;
    const files = [...new Set(refs.map(ref => new URL(ref, url).pathname.slice(1)))].sort();
    assert.deepEqual(files, ['app.mjs', 'bill.svg', 'plex.woff2', 'style.css']
      .map(file => 'money-printer/' + file), url);
    for (const file of files) assert.ok(runtimeFiles.includes(file), file);
  }
});

test('studio privacy notice is static and gives customers a direct email contact', async () => {
  const notice = await text('privacy/index.html');
  assert.ok(notice.includes('rel="canonical" href="https://samistudio.nl/privacy/"'));
  assert.ok(notice.includes('href="mailto:hello@samistudio.nl"'));
  for (const service of ['Stripe', 'Resend', 'Vercel']) assert.ok(notice.includes(service));
  assert.doesNotMatch(notice, /<script|<iframe|<form|href="tel:|gmail-local-export/i);
});

test('all public pages resolve resources and downloads identically on shared URLs', async () => {
  for (const file of runtimeFiles.filter(path => path.endsWith('/index.html'))) {
    const url = 'https://samistudio.nl/' + dirname(file).replaceAll('\\', '/');
    const html = await text(file);
    for (const [, ref] of html.matchAll(/\b(?:src|href|poster|action)=["']([^"'#?][^"']*)["']/gi)) {
      assert.equal(new URL(ref, url).href, new URL(ref, url + '/').href, file + ' ' + ref);
    }
  }
});

test('HTML, CSS and JavaScript relative asset references resolve locally', async () => {
  for (const path of ['index.html', 'assets/studio.css', 'assets/studio.js', 'assets/key-spring.mjs',
    'assets/contact-terminal.css', 'assets/contact-terminal.mjs',
    'assets/project-gallery.css', 'assets/project-gallery.js', 'assets/project-data.mjs']) {
    const source = await text(path);
    const refs = [...source.matchAll(/["']((?:\.\/|\.\.\/)[^"'\s]+\.(?:mjs|js|css|webp|svg|png|woff2?))["']/g)];
    for (const [, ref] of refs) {
      const target = resolve(dirname(join(root, path)), ref);
      assert.ok((await stat(target)).isFile(), `${path}: missing ${ref}`);
      assert.ok(runtimeFiles.includes(relative(root, target).replaceAll('\\', '/')), `${ref} excluded from deployment`);
    }
  }
});

test('build publishes only listed files and a sitemap for the canonical pages', async () => {
  const { buildStudio } = await import('../scripts/build-studio.mjs');
  const directory = await fixture();
  try {
    await mkdir(join(directory, 'doodle'));
    await writeFile(join(directory, 'doodle/private-source.ts'), 'must not be published');
    await writeFile(join(directory, '.env'), 'must not be published');
    const output = await buildStudio(directory);
    assert.deepEqual(await walk(output), [...runtimeFiles, 'sitemap.xml'].sort());
    const sitemap = await readFile(join(output, 'sitemap.xml'), 'utf8');
    const entries = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), match => match[1]);
    assert.deepEqual(entries, [
      'https://samistudio.nl/',
      'https://samistudio.nl/privacy/',
      'https://samistudio.nl/fuss/',
        'https://samistudio.nl/money-printer/',
      'https://samistudio.nl/headstart/',
      'https://samistudio.nl/x-search/',
      'https://samistudio.nl/link-drop/',
      'https://samistudio.nl/wallkit/',
      'https://samistudio.nl/sideeye/',
      'https://samistudio.nl/clout-run/',
      'https://samistudio.nl/love/',
      'https://samistudio.nl/products/',
      'https://samistudio.nl/products/website-client-handoff-kit/',
      'https://samistudio.nl/products/reseller-profit-workbook/',
      'https://samistudio.nl/products/website-scope-review/',
      'https://samistudio.nl/products/catalog-cutover/',
      'https://samistudio.nl/products/caption-bench/',
      'https://samistudio.nl/products/bid-revision/',
      'https://samistudio.nl/products/store-shot-preflight/',
      'https://samistudio.nl/products/saas-renewal-desk/',
      'https://samistudio.nl/products/invoice-review/',
      'https://samistudio.nl/guides/merchant-center-feed-migration/',
      'https://samistudio.nl/guides/iphone-duo-app-store-screenshots/',
    ]);
    for (const path of runtimeFiles) {
      assert.deepEqual(await readFile(join(output, path)), await readFile(join(directory, path)), path);
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('missing asset fails before removing an existing build', async () => {
  const { buildStudio } = await import('../scripts/build-studio.mjs');
  const directory = await fixture();
  try {
    await mkdir(join(directory, 'dist'));
    await writeFile(join(directory, 'dist/previous.txt'), 'previous build');
    await rm(join(directory, 'assets/studio.css'));
    await assert.rejects(buildStudio(directory), /studio\.css/);
    assert.equal(await readFile(join(directory, 'dist/previous.txt'), 'utf8'), 'previous build');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('Vercel builds the static site rather than serving the repository', async () => {
  const config = JSON.parse(await text('vercel.json'));
  assert.equal(config.framework, null);
  assert.equal(config.installCommand, 'npm ci --omit=dev --ignore-scripts --no-audit --no-fund');
  assert.equal(JSON.parse(await text('package.json')).dependencies['@vercel/blob'], '3.0.0');
  assert.equal(config.buildCommand, 'node --test tests/studio.test.mjs tests/links.test.mjs tests/growth-signup.test.mjs && node scripts/build-studio.mjs');
  assert.equal(config.outputDirectory, 'dist');
});

test('local Vercel links are excluded from Git', async () => {
  assert.match(await text('.gitignore'), /^\.vercel\/$/m);
});

test('the downloads catalog links to a canonical page for each paid download', async () => {
  const home = await text('index.html');
  assert.doesNotMatch(home, /href="\/products\/"|class="studio-index"/);
  const catalog = await text('products/index.html');
  assert.match(catalog, /<h1>Studio downloads<\/h1>/);
  assert.match(catalog, /rel="canonical" href="https:\/\/samistudio\.nl\/products\/"/);

  const paidDownloads = [
    ['website-client-handoff-kit', 'Website Client Handoff Kit'],
    ['reseller-profit-workbook', 'Reseller Profit Workbook for Excel'],
    ['website-scope-review', 'Website Scope Review for Claude'],
    ['catalog-cutover', 'Catalog Cutover'],
    ['caption-bench', 'Caption Bench'],
    ['bid-revision', 'Bid Revision'],
    ['store-shot-preflight', 'Store Shot Preflight'],
    ['saas-renewal-desk', 'SaaS Renewal Desk'],
    ['invoice-review', 'Invoice Review'],
  ];
  for (const [slug, title] of paidDownloads) {
    assert.ok(catalog.includes('href="/products/' + slug + '/"'), slug);
    const html = await text('products/' + slug + '/index.html');
    assert.ok(html.includes('<h1>' + title + '</h1>'), slug);
    assert.ok(html.includes('rel="canonical" href="https://samistudio.nl/products/' + slug + '/"'), slug);
    const payment = html.match(/class="buy-link" href="([^"]+)"/)?.[1];
    const destination = new URL(payment?.replaceAll('&amp;', '&'));
    const browserEdition = slug === 'store-shot-preflight';
    const itchCheckout = browserEdition || slug === 'caption-bench';
    assert.equal(destination.origin, itchCheckout ? 'https://mests.itch.io' : 'https://samicode.gumroad.com', slug);
    assert.equal(destination.pathname, (itchCheckout ? '/' : '/l/') + slug, slug);
    if (browserEdition) {
      assert.match(html, /Get the browser edition/);
      assert.match(html, /store-shot-preflight-browser-preview\.png/);
      assert.match(html, /https:\/\/samicode\.gumroad\.com\/l\/store-shot-preflight/);
    }
    assert.equal(destination.searchParams.get('utm_source'), 'samistudio', slug);
    assert.equal(destination.searchParams.get('utm_medium'), 'referral', slug);
    assert.equal(destination.searchParams.get('utm_campaign'), slug + '-product-page', slug);
    const icon = '/assets/product-icons/' + slug + '.webp';
    assert.ok(catalog.includes('src="' + icon + '"'), slug);
    assert.ok(html.includes('src="' + icon + '"'), slug);
    const hero = html.split('class="detail-hero"')[1].split('class="detail-support"')[0];
    assert.match(hero, /class="product-preview"[\s\S]*class="preview-link"[\s\S]*<img fetchpriority="high"/, slug);
  }
  assert.match(await text('robots.txt'), /^Sitemap: https:\/\/samistudio\.nl\/sitemap\.xml$/m);
});

test('Caption Bench publishes only a fixed sample alongside the paid download', async () => {
  const html = await text('products/caption-bench/index.html');
  const sample = html.match(/<section class="example caption-sample"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(sample, 'missing interactive sample');
  assert.match(sample, /00:00:08,350/);
  assert.match(sample, /00:00:08,100/);
  assert.match(sample, /<button[^>]*type="button"[^>]*>Use this change<\/button>/);
  assert.doesNotMatch(sample, /<input|<textarea|<form|\sdownload\b/i);
  assert.ok(html.includes('type="module" src="/products/caption-bench/sample-repair.mjs"'));
  assert.ok(runtimeFiles.includes('products/caption-bench/sample-repair.mjs'));
});

test('the Merchant Center guide and Catalog Cutover lead visitors to each other', async () => {
  const path = 'guides/merchant-center-feed-migration';
  const guide = await text(path + '/index.html');
  assert.ok(guide.includes('rel="canonical" href="https://samistudio.nl/' + path + '/"'));
  assert.ok(guide.includes('href="/products/catalog-cutover/"'));
  assert.match(guide, /utm_source=samistudio&amp;utm_medium=referral&amp;utm_campaign=merchant-center-feed-migration/);
  for (const file of ['current-feed.csv', 'replacement-feed.csv']) {
    assert.ok(guide.includes('href="/' + path + '/' + file + '" download'), file);
  }
  const product = await text('products/catalog-cutover/index.html');
  assert.ok(product.includes('href="/' + path + '/"'));
});

test('the iPhone Duo guide offers a practice set and a path back to the paid tool', async () => {
  const path = 'guides/iphone-duo-app-store-screenshots';
  const guide = await text(path + '/index.html');
  const product = await text('products/store-shot-preflight/index.html');
  assert.ok(guide.includes('rel="canonical" href="https://samistudio.nl/' + path + '/"'));
  assert.ok(product.includes('href="/' + path + '/"'));
  assert.ok(guide.includes('href="/products/store-shot-preflight/"'));
  assert.match(guide, /utm_source=samistudio&amp;utm_medium=referral&amp;utm_campaign=iphone-duo-screenshots/);
  assert.ok(guide.includes('href="/' + path + '/sample-screenshot-sets.zip" download'));
});

test('the iPhone Duo guide publishes a local single-image checker and an itch.io link', async () => {
  const guide = await text('guides/iphone-duo-app-store-screenshots/index.html');
  assert.ok(guide.includes('<script type="module" src="/guides/iphone-duo-app-store-screenshots/screenshot-checker.mjs"></script>'));
  assert.match(guide, /<input\b[^>]*id="screenshot-file"[^>]*type="file"/);
  assert.match(guide, /https:\/\/mests\.itch\.io\/store-shot-preflight\?utm_source=samistudio&amp;utm_medium=referral&amp;utm_campaign=iphone-duo-checker/);
  assert.match(guide, /class="checker-batch"[^>]*>[^<]*<a[^>]*>See the current price on itch\.io<\/a>/);
});

function examplePng(width, height, colorType, transparentPalette = false) {
  const chunk = (name, data) => {
    const bytes = Buffer.alloc(12 + data.length);
    bytes.writeUInt32BE(data.length);
    bytes.write(name, 4);
    Buffer.from(data).copy(bytes, 8);
    return bytes;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = colorType;
  const palette = transparentPalette ? [chunk('PLTE', [0, 0, 0]), chunk('tRNS', [0])] : [];
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    ...palette,
    chunk('IDAT', [0]),
    chunk('IEND', []),
  ]);
}

test('the screenshot checker distinguishes both display sizes in either orientation', async () => {
  const { inspectScreenshot } = await import('../guides/iphone-duo-app-store-screenshots/screenshot-checker.mjs');
  for (const [width, height, display] of [[1398, 2034, 'outer'], [2034, 1398, 'outer'], [2007, 2853, 'inner'], [2853, 2007, 'inner'], [1200, 900, null]]) {
    assert.deepEqual(inspectScreenshot(examplePng(width, height, 2)), { format: 'PNG', width, height, display, alpha: null });
  }
});

test('the screenshot checker flags channels and PNG transparency declarations', async () => {
  const { inspectScreenshot } = await import('../guides/iphone-duo-app-store-screenshots/screenshot-checker.mjs');
  assert.equal(inspectScreenshot(examplePng(1398, 2034, 6)).alpha, 'channel');
  assert.equal(inspectScreenshot(examplePng(1398, 2034, 4)).alpha, 'channel');
  assert.equal(inspectScreenshot(examplePng(1398, 2034, 3, true)).alpha, 'transparency');
});

test('the screenshot checker reads JPEG frame dimensions and rejects unrecognized or truncated headers', async () => {
  const { inspectScreenshot } = await import('../guides/iphone-duo-app-store-screenshots/screenshot-checker.mjs');
  const jpeg = Uint8Array.of(255, 216, 255, 224, 0, 4, 1, 2, 255, 194, 0, 11, 8, 11, 37, 7, 215, 1, 1, 17, 0, 255, 217);
  assert.deepEqual(inspectScreenshot(jpeg), { format: 'JPEG', width: 2007, height: 2853, display: 'inner', alpha: null });
  assert.throws(() => inspectScreenshot(Uint8Array.of(71, 73, 70)), /PNG or JPEG/);
  assert.throws(() => inspectScreenshot(examplePng(1398, 2034, 2).subarray(0, 40)), /PNG/);
  assert.throws(() => inspectScreenshot(jpeg.subarray(0, 14)), /JPEG/);
});

test('the iPhone Duo guide answers the wrong-dimensions error and leads to the checker', async () => {
  const guide = await text('guides/iphone-duo-app-store-screenshots/index.html');
  assert.match(guide, /<title>iPhone Duo Screenshot Size &amp; Alpha Checker \| Sami Studio<\/title>/);
  const answer = guide.match(/<li>\s*<h3>App Store Connect says my screenshot dimensions are wrong<\/h3>([\s\S]*?)<\/li>/)?.[1];
  assert.ok(answer);
  assert.match(answer, /1398 &times; 2034/);
  assert.match(answer, /<a href="#screenshot-checker">Check the file in your browser<\/a>/);
});

test('Alchemy mixes independently chosen connectors as required groups of alternatives', () => {
  const topics = [['SwiftUI', 'iOS developer'], ['game dev'], ['product design'], ['writing']];
  assert.equal(mixAlchemyTopics(topics, ['and', 'or', 'and'], false),
    '(SwiftUI OR "iOS developer") ("game dev" OR "product design") writing');
  assert.equal(mixAlchemyTopics(topics, ['or', 'and', 'or'], true),
    peerInvites + ' (SwiftUI OR "iOS developer" OR "game dev") ("product design" OR writing)');
});


test('Alchemy preserves topic groups and adds invitation terms only for connection searches', () => {
  const topics = [['SwiftUI', 'iOS developer'], ['game dev', '#indiegamedev']];
  assert.equal(mixAlchemyTopics(topics, 'any', true),
    peerInvites + ' (SwiftUI OR "iOS developer" OR "game dev" OR #indiegamedev)');
  assert.equal(mixAlchemyTopics(topics, 'all', false),
    '(SwiftUI OR "iOS developer") ("game dev" OR #indiegamedev)');
  assert.equal(mixAlchemyTopics([['C++ OR Rust'], ['from:somebody']], 'all', false),
    '"C++ OR Rust" "from:somebody"');
  assert.equal(mixAlchemyTopics([], 'any', true), '');
});
