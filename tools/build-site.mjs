// GitHub Pages serves this directory verbatim. Keep local drafts, classroom
// files and any data for other regions outside the deployment.
import {copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {DEMOS, demoFor} from '../js/orte.js';
import {isPublicPlace} from '../js/privacy.js';
import {validRevision} from '../js/publication.js';
import {TILES} from '../js/entdecken-kacheln.js';

const root = fileURLToPath(new URL('../', import.meta.url)), out = join(root, '_site');
const json = file => JSON.parse(readFileSync(join(root, file), 'utf8'));
const assets = new Set([
  '404.html', 'index.html', 'galerie.html', 'ausstellung.html', 'suedtirol.html', 'lehrer.html', 'unterricht.html', 'welt.html',
  'css/app.css', 'css/start.css', 'css/galerie.css', 'css/ausstellung.css', 'css/unterricht.css', 'css/welt.css',
  'img/zeichen.svg', 'img/vorschau.jpg', 'img/tiere.webp', 'img/meran-heute.webp', 'img/meran-2050.webp',
  'vendor/fonts/atkinson-next-latin.woff2', 'vendor/fonts/atkinson-next-latin-ext.woff2', 'vendor/fonts/OFL.txt',
  'vendor/jsqr.js', 'vendor/jsqr.LICENSE', 'vendor/three.js', 'vendor/three.LICENSE',
  'data/grid.json', 'data/dem.bin', 'data/inside.bin', 'data/gemeinden.json',
  'demo/beispiel-antworten.json', 'welten/index.json',
]);

// Follow static and lazy imports from the browser entry points.
function browserModule(file) {
  if (assets.has(file)) return;
  if (!/^js\/[\w-]+\.js$/.test(file)) throw Error('Unexpected browser module: ' + file);
  assets.add(file);
  const source = readFileSync(join(root, file), 'utf8');
  for (const [, name] of source.matchAll(/\b(?:from\s+|import\s*\(?\s*)['"]\.\/([\w-]+\.js)['"]/g)) browserModule('js/' + name);
}
for (const name of ['fragen', 'galerie', 'ausstellung', 'suedtirol', 'lehrer', 'unterricht', 'welt']) browserModule('js/' + name + '.js');

const towns = json('data/gemeinden.json'), ids = new Set();
for (const town of towns) {
  const d = demoFor(town.id);
  if (!d || d.g !== town.g || ids.has(d.id) || Math.hypot(town.E - d.E, town.N - d.N) > 1000)
    throw Error('Check the map for ' + town.id);
  ids.add(d.id);
  for (const file of [d.siteUrl, d.worldUrl]) {
    if (!/^demo\/(?:[a-z0-9_]+-)?(?:site|welt)\.json$/.test(file)) throw Error(file);
    assets.add(file);
  }
}
if (ids.size !== 116 || Object.keys(DEMOS).length !== ids.size) throw Error('Expected the 116 South Tyrolean municipalities');

for (const key of TILES) {
  const file = 'data/entdecken/' + key + '.json', tile = json(file);
  if (Object.keys(tile).length !== 1 || !Array.isArray(tile.s) || !tile.s.length) throw Error('Check the sources in ' + file);
  assets.add(file);
}

// Public class projects can be listed or reachable only via their link.
// The publishing tool writes a plan and, optionally, its referenced map.
for (const name of readdirSync(join(root, 'welten'))) {
  if (name === 'index.json' || !/^[a-z0-9]{4,20}\.json$/.test(name)) continue;
  const file = 'welten/' + name, world = json(file);
  if (!validRevision(world.revision) || !isPublicPlace(world.place) || Boolean(world.siteUrl) !== world.place.realMap || !world.plan || world.answers || world.settings) throw Error('Check the public world ' + file);
  assets.add(file);
  if (world.siteUrl) {
    if (world.siteUrl !== file.replace('.json', '-karte.json')) throw Error('Unexpected map for ' + file);
    const map = json(world.siteUrl);
    if (map.E !== world.place.E || map.N !== world.place.N || map.school?.n) throw Error('Check the public map for ' + file);
    assets.add(world.siteUrl);
  }
}
for (const entry of json('welten/index.json')) {
  if (!assets.has('welten/' + entry.id + '.json')) throw Error('Missing world ' + entry.id);
  if (entry.image) assets.add('welten/' + entry.id + '.webp');
}

rmSync(out, {recursive: true, force: true});
for (const file of assets) {
  mkdirSync(join(out, dirname(file)), {recursive: true});
  copyFileSync(join(root, file), join(out, file));
}
console.log(`Built ${assets.size} files for ${ids.size} municipalities with ${TILES.size} discovery tiles.`);
