# Sami Studio links v2

The public page lives at `links/index.html`. The HTML is prebuilt so the studio production build can run without a package install. The Collabs row loads `/links/x-analytics.jpg` and `/links/x-audience.jpg` on demand. Preview it with the studio server so these paths resolve. The shared `links/links.css` is still used by X Search. The older scripts in that folder are not loaded by v2.

## Editing the page

From this directory, use Node 24, run `npm ci`, then `node build.mjs`. The page uses page.html, page.css, app.mjs, the local font files and the studio's project images. The build hashes its inputs. Keep the regenerated page with any source change. Use LF line endings for source files.

- harbor.mjs and ambient.mjs render the bridge, the opposite bank, reflections and light on the page.
- sculptures.mjs holds the large models. morph.mjs matches lights, carries velocity through a reversal and constrains travel near the edge. sprites.mjs drives the smaller icons. marks.mjs samples X and Kick brand marks.
- The display font is the supplied Inter Latin font instantiated at weight 605 with fontTools. The original variable font remains in use for body text. Inter and Lucide licenses are included. The QR renderer uses qrcode-generator.
- To regenerate the social card, make playwright-core 1.64.1 available to Node with Chrome installed. Run `node poster.cjs` after building, then `node build.mjs` again so the image URL includes its new digest.
- The local file never submits a signup. Real submission is limited to the studio production origins. The API retains the existing newsletter consent handling. The social, Stripe, portfolio, email and Calendly destinations are real.

## Checking a release

From the full studio repository root, run the production tests and build.

```sh
node --test tests/studio.test.mjs tests/links.test.mjs tests/growth-signup.test.mjs
node scripts/build-studio.mjs
node tests/links.browser.mjs
node design-assets/links-v2/check.cjs dist/links/index.html
node design-assets/links-v2/scenes.cjs dist/links/index.html
```

The browser suites use playwright-core 1.64.1 with Chrome and matching WebKit available. They intercept browser requests locally. The API contract test uses a mock provider. The checks do not submit a real signup or process a payment. Set QA_DIR to an existing scratch directory to collect screenshots.

## V1 rollback

V1 was captured from samicodesit/samistudio at 4fe292f4519260684e8fdbec5922bdb42cef6d38. Use a fresh clone of the latest production branch. Review changes in the paths since release and preserve unrelated newer work. The v2 integration updated the two dedicated page test files. Restore them along with the page to keep the checks aligned.

```sh
git switch -c restore-links-v1
git restore --source=4fe292f4519260684e8fdbec5922bdb42cef6d38 --staged --worktree -- links/ tests/links.test.mjs tests/links.browser.mjs
git diff --cached --name-status
git diff --cached --exit-code 4fe292f4519260684e8fdbec5922bdb42cef6d38 -- links/ tests/links.test.mjs tests/links.browser.mjs
```

Run the production tests and build above, then check v1 with its own browser suite. The v2 design source can remain outside the public file list. Review the new release and get approval before publishing. Do not roll the entire site back.
