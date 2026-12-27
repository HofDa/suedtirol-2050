// Fetches the real map around a point, as the teacher page does, and writes it
// to a file. Used for demo/site.json.
//   node tools/make-site.mjs <E> <N> <out.json> ["School name"]
// E and N in ETRS89 / UTM 32N (EPSG:25832).
import fs from 'node:fs';
import {fetchSite, catalog, packSite} from '../js/geo.js';

const [E, N, out, name] = process.argv.slice(2);
if (!out) { console.log('node tools/make-site.mjs <E> <N> <out.json> ["School name"]'); process.exit(1); }
const site = await fetchSite(+E, +N, {schoolName: name || null, onStep: (k, n) => console.log(k, n ?? '')});
fs.writeFileSync(out, JSON.stringify(packSite(site)));
console.log(`${out}: ${site.buildings.length} buildings, ${site.roads.length} roads, ${catalog(site).length} named features, ${(fs.statSync(out).size / 1024) | 0} KB, school height ${site.e0} m`);
