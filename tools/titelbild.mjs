// Takes the pictures of the start page: img/meran-heute.webp, img/meran-2050.webp and
// img/vorschau.jpg. The 2050 half is modelled in tools/titelbild.js.
//
//   node tools/titelbild.mjs [folder] [file …]
//
// Needs Chromium, ImageMagick and Playwright. Playwright is not a dependency of this
// project: PLAYWRIGHT=/path/to/node_modules/playwright points to an installed one.
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {join, resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), out = resolve(process.argv[2] || join(root, 'img'));
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const site = 'https://ort.test/', tmp = mkdtempSync(join(out, '.titelbild-'));
// name, era, size of the finished picture, quality, field of view (the share image is less wide, so it needs
// a larger one to show the same width); everything is drawn at double size
const SHOTS = [['meran-heute.webp', 'today', 1680, 760, 82, 55], ['meran-2050.webp', 'future', 1680, 760, 82, 55], ['vorschau.jpg', 'future', 1200, 630, 86, 62.3]]
  .filter(([name]) => process.argv.length < 4 || process.argv.slice(3).includes(name));

const browser = await chromium.launch({executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-angle=gl-egl', '--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist']});
try {
  const page = await (await browser.newContext({viewport: {width: 840, height: 380}, reducedMotion: 'reduce', locale: 'de'})).newPage();
  page.on('pageerror', e => { throw e; });
  await page.route(site + '**', r => r.fulfill({path: join(root, decodeURIComponent(new URL(r.request().url()).pathname))}).catch(() => r.fulfill({status: 404, body: ''})));
  await page.goto(site + 'welt.html?ort=meran&q=2&ruhig', {waitUntil: 'commit'});
  await page.waitForFunction(() => window.zukunft?.heute()?.routeReady && !document.querySelector('#loading'), null, {timeout: 90000});
  await page.evaluate(() => { const b = document.querySelector('#pinsBtn'); if (b?.getAttribute('aria-pressed') !== 'false') b?.click(); });
  await page.addStyleTag({content: 'body > :not(#c) {visibility: hidden !important} #c {visibility: visible !important}'});
  for (const [name, era, w, h, quality, fov] of SHOTS) {
    await page.setViewportSize({width: w * 2, height: h * 2});
    const info = await page.evaluate(async ([e, f]) => (await import('/tools/titelbild.js')).pose(window.zukunft, e, f), [era, fov]);
    await page.waitForTimeout(2500); // trees, shadows and the change of era settle
    const raw = join(tmp, 'raw.png'); await page.screenshot({path: raw, timeout: 60000});
    execFileSync('magick', [raw, '-filter', 'Lanczos', '-resize', `${w}x${h}!`, '-strip', '-quality', String(quality), ...(name.endsWith('webp') ? ['-define', 'webp:method=6'] : []), join(out, name)]);
    console.log(name, era, JSON.stringify(info));
  }
} finally { await browser.close(); rmSync(tmp, {recursive: true, force: true}); }
