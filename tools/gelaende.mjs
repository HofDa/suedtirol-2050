// Adds the ground and the stairs to the maps in demo/, so that the walks can avoid
// climbs. New maps from make-site.mjs have both already.
//   node tools/gelaende.mjs [folder with heights fetched before]
// Heights: Autonome Provinz Bozen – Südtirol. Stairs: © OpenStreetMap contributors.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {fetchHeights, fetchOsm, heightAt, toUtm, unpackSite, checkSite} from '../js/geo.js';
import {packHeights} from '../js/hoehen.js';

const DEMO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../demo'), KEPT = process.argv[2];
const kept = async (name, get) => { const f = KEPT && path.join(KEPT, name); if (f && fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8')); const d = await get(); if (f) fs.writeFileSync(f, JSON.stringify(d)); return d; };
const osm = await kept('steps.json', () => fetchOsm(0, 0, {query: '[out:json][timeout:90];area["ISO3166-2"="IT-BZ"]->.a;way(area.a)[highway=steps];out tags geom;'}));
const stairs = osm.elements.map(e => e.geometry.map(p => { const u = toUtm(p.lat, p.lon); return [u.E, u.N]; }));
const off = (x, y, line) => { let d = Infinity; for (let i = 1; i < line.length; i++) { const [ax, ay] = line[i - 1], dx = line[i][0] - ax, dy = line[i][1] - ay, f = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(ax + dx * f - x, ay + dy * f - y)); } return d; };
async function ground(town, E, N) {
  const raw = KEPT && path.join(KEPT, 'dtm', town + '.f32');
  if (raw && fs.existsSync(raw)) return {...JSON.parse(fs.readFileSync(raw.replace(/f32$/, 'json'), 'utf8')), data: new Float32Array(new Uint8Array(fs.readFileSync(raw)).buffer)};
  await new Promise(r => setTimeout(r, 400)); // the server of the province does not like haste
  return fetchHeights({E0: E - 1800, N0: N - 1800, E1: E + 1800, N1: N + 1800}, 10);
}
let towns = 0, marked = 0;
for (const f of fs.readdirSync(DEMO).filter(f => f.endsWith('-site.json'))) {
  const file = path.join(DEMO, f), raw = JSON.parse(fs.readFileSync(file, 'utf8')), {E, N, half} = raw; if (raw.dm !== 2) throw new Error(f + ': old format');
  const g = await ground(f.slice(0, -10), E, N), hm = packHeights((x, z) => heightAt(g, E + x, N - z), half); if (!hm) throw new Error(f + ': no heights');
  raw.hm = hm;
  const near = stairs.filter(l => l.some(([x, y]) => Math.abs(x - E) < half + 200 && Math.abs(y - N) < half + 200));
  unpackSite(raw).roads.forEach((r, i) => {
    if (r.c !== 'foot') return; const row = raw.roads[i], on = near.some(l => { for (let k = 0; k < r.p.length; k += 2) if (off(E + r.p[k], N - r.p[k + 1], l) > 1.5) return false; return true; });
    if (on) { while (row.length < 4) row.push(0); row[4] = 1; marked++; } else if (row.length > 4) row.length = 4;
  });
  const bad = checkSite(raw); if (bad) throw new Error(`${f}: ${bad}`); fs.writeFileSync(file, JSON.stringify(raw)); towns++;
}
console.log(`${towns} maps, ${marked} stairs marked of ${stairs.length} in South Tyrol`);
