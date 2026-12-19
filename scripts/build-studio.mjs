import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const indexablePages = [
  '/',
  '/privacy/',
  '/fuss/',
  '/money-printer/',
  '/headstart/',
  '/x-search/',
  '/link-drop/',
  '/wallkit/',
  '/sideeye/',
  '/clout-run/',
  '/love/',
  '/products/',
  '/products/website-client-handoff-kit/',
  '/products/reseller-profit-workbook/',
  '/products/website-scope-review/',
  '/products/catalog-cutover/',
  '/products/caption-bench/',
  '/products/bid-revision/',
  '/products/store-shot-preflight/',
  '/products/saas-renewal-desk/',
  '/products/invoice-review/',
  '/guides/merchant-center-feed-migration/',
  '/guides/iphone-duo-app-store-screenshots/',
];
const origin = 'https://samistudio.nl';

// Publish only the explicitly listed site files.
export const studioFiles = [
  'nosedive/index.html', 'nosedive/mark.svg', 'nosedive/licenses.txt',
  'nosedive/assets/index-x1bkqhdq.js', 'nosedive/assets/style-BPxJY5zn.css',
  'nosedive/beach.webp', 'nosedive/cafe.webp', 'nosedive/cast.webp', 'nosedive/friends.webp',
  'nosedive/posts.webp', 'nosedive/sky.webp', 'nosedive/star.webp',
  '1000-lives/index.html', '1000-lives/engine.js', '1000-lives/demo.js', '1000-lives/remote.js',
  '1000-lives/page.css', '1000-lives/remote.css', '1000-lives/pair.png', '1000-lives/glass.png',
  '1000-lives/dm.ttf', '1000-lives/OFL.txt',
  'fuss/app.mjs', 'fuss/model.mjs', 'fuss/style.css', 'fuss/mark.svg', 'fuss/share.jpg',
  'fuss/crew.webp', 'fuss/bricolage-grotesque.woff2', 'fuss/dm-sans.woff2', 'fuss/feedback.mjs', 'fuss/licenses.txt',
  'money-printer/app.mjs', 'money-printer/style.css', 'money-printer/bill.svg',
  'money-printer/plex.woff2', 'money-printer/plex-LICENSE.txt', 'money-printer/share.jpg',
  'headstart/app.mjs', 'headstart/style.css', 'headstart/mark.svg', 'headstart/portrait.jpg',
  'headstart/listener.js', 'headstart/timing.mjs', 'headstart/summit.wav', 'headstart/credits.txt',
  'headstart/english.tar.gz', 'headstart/vosk.js', 'headstart/apache.txt',
  'sideeye/app.mjs', 'sideeye/icons.mjs', 'sideeye/model.mjs', 'sideeye/style.css',
  'sideeye/cat.svg', 'sideeye/eyes.svg', 'sideeye/share.jpg',
  'sideeye/dm.woff2', 'sideeye/kalam.woff2', 'sideeye/licenses.txt',
  'wallkit/editor.js', 'wallkit/editor.css', 'wallkit/mark.svg', 'wallkit/share.jpg',
  'wallkit/inter.woff2', 'wallkit/manrope.woff2', 'wallkit/licenses.txt',
  'wallkit/loft.webp', 'wallkit/bedroom.webp', 'wallkit/reading.webp', 'wallkit/console.webp',
  'wallkit/dining.webp', 'wallkit/studio.webp', 'wallkit/print.webp',
  'link-drop/icon.png', 'link-drop/share.png',
  'clout-run/icon.png', 'clout-run/share.png', 'clout-run/Clout-Run-6a642b68.mp4',
  'love/share.jpg', 'love/Astra-c919a3c7.mp4', 'love/Astra-17b11703.mp4', 'love/Astra-533a3385.mp4', 'love/Stay-31522392.mp4', 'love/Stay-3512de49.mp4', 'love/Stay-992ff806.mp4',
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
  ...indexablePages.map(path => `${path.slice(1)}index.html`),
  'x-search/search.css', 'x-search/search.mjs', 'x-search/queries.mjs', 'x-search/pickers.mjs', 'x-search/share-card.jpg', 'x-search/pixel-icons.mjs', 'x-search/alchemy-dialog.mjs',
  'x-search/circle.mjs', 'x-search/avatars/bisyriy.jpg', 'x-search/avatars/ayodejiolujare.jpg', 'x-search/avatars/adammalherbe.jpg', 'x-search/avatars/nthntrvls.jpg', 'x-search/avatars/marycher_18.jpg', 'x-search/avatars/ilyapion.jpg',
  'links/x-analytics.jpg', 'links/x-audience.jpg',
  'links/guide/harbor.jpg', 'links/guide/x.png', 'links/guide/sami.png', 'links/guide/quote.png',
  'links/index.html', 'links/og-image.jpg', 'links/16-to-10k-cover.jpg', 'links/links.css', 'links/links.mjs', 'links/motion.mjs', 'links/pixel-icons.mjs', 'links/ambient.mjs',
  'assets/merchant-center-guide.css',
  'guides/merchant-center-feed-migration/current-feed.csv', 'guides/merchant-center-feed-migration/replacement-feed.csv',
  'guides/iphone-duo-app-store-screenshots/sample-screenshot-sets.zip',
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

export async function buildStudio(root = fileURLToPath(new URL('../', import.meta.url))) {
  root = resolve(root);
  for (const path of studioFiles) {
    const source = join(root, path);
    if (!(await stat(source)).isFile() || (await readFile(source)).length === 0) {
      throw new Error(`Missing or empty studio asset: ${path}`);
    }
  }
  const output = join(root, 'dist');
  await rm(output, { recursive: true, force: true });
  for (const path of studioFiles) {
    const target = join(output, path);
    await mkdir(dirname(target), { recursive: true });
    await cp(join(root, path), target);
  }
  const entries = indexablePages.map(path => `  <url><loc>${origin}${path}</loc></url>`).join('\n');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
  await writeFile(join(output, 'sitemap.xml'), sitemap);
  return output;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const output = await buildStudio();
    console.log(`Built ${studioFiles.length + 1} studio files in ${output}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
