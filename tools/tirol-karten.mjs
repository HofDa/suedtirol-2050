// Builds the maps of North Tyrol's municipalities that come with the website.
// First: uv run tools/tirol-osm.py   (one download of OpenStreetMap for all of them)
//   node tools/tirol-karten.mjs                 all that are missing
//   node tools/tirol-karten.mjs innsbruck imst  only these, again
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fetchSite, packSite} from '../js/geo.js';

const only = process.argv.slice(2), dir = new URL('../demo/tirol/', import.meta.url), T0 = Date.now();
const osmDir = path.join(process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'suedtirol-2050', 'tirol');
fs.mkdirSync(dir, {recursive: true});
const towns = JSON.parse(fs.readFileSync(new URL('../data/gemeinden-tirol.json', import.meta.url))), failed = [];
const todo = towns.filter(m => only.length ? only.includes(m.id) : !fs.existsSync(new URL(`${m.id}.json`, dir))), count = todo.length;
async function worker() {
  for (let m; (m = todo.shift());) for (let attempt = 1; ; attempt++) try {
    const osm = JSON.parse(fs.readFileSync(path.join(osmDir, `${m.id}.json`)));
    const s = await fetchSite(m.E, m.N, {osm, signal: AbortSignal.timeout(90000)}); if (!s.e0) throw new Error('no heights');
    const out = new URL(`${m.id}.json`, dir); fs.writeFileSync(out, JSON.stringify(packSite(s)));
    console.log(`${count - todo.length}/${count} ${m.de}: ${s.buildings.length} buildings, ${(fs.statSync(out).size / 1024) | 0} KB, ${s.e0} m, ${((Date.now() - T0) / 1000).toFixed(0)} s`); break;
  } catch (e) { console.log(`${m.de}: ${e.message}`); if (attempt === 3) { failed.push(m.id); break; } await new Promise(r => setTimeout(r, 5000 * attempt)); }
}
await Promise.all([worker(), worker()]); // two at a time: Land Tirol's height service is shared too
console.log(failed.length ? 'failed: ' + failed.join(' ') : 'done');
process.exit(failed.length ? 1 : 0);
