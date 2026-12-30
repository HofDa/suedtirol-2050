// What there is to discover around the school today: protected trees and other
// natural monuments, historic buildings, and a few places from the map. Picks
// the best ones within walking distance and keeps them in the map as `spots`:
//
//   {k: kind, n: name, it: Italian name, x, z, sp: tree species, y: protected since,
//    d: dating ("1763", "~1500", "18c"), u: number of the official page, l: 's' | 'o' (list it comes from)}
//
// The official lists lie in data/entdecken/, made by tools/entdecken.mjs. Works
// without the DOM, the server and the tools use it too.
import {TILES} from './entdecken-kacheln.js';
import {unpackSite} from './geo.js';
import {comparePlaces} from './heisskuehl.js';

export const MAX_SPOTS = 14;
const HALF = 1600;

// ---------- the lists ----------
const tiles = new Map();
function tile(key) {
  if (!TILES.has(key)) return Promise.resolve(null);
  if (!tiles.has(key)) tiles.set(key, (async () => {
    const u = new URL(`../data/entdecken/${key}.json`, import.meta.url);
    if (u.protocol === 'file:') { const fs = await import('node:fs/promises'); return JSON.parse(await fs.readFile(u, 'utf8')); }
    const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${key}`);
    return r.json();
  })().catch(e => { tiles.delete(key); throw e; }));
  return tiles.get(key);
}
export async function officialSpots(E, N, half = HALF) {
  const keys = []; for (let e = Math.floor((E - half) / 1e4); e <= Math.floor((E + half) / 1e4); e++) for (let n = Math.floor((N - half) / 1e4); n <= Math.floor((N + half) / 1e4); n++) keys.push(`${e}_${n}`);
  const out = [];
  for (const t of await Promise.all(keys.map(tile))) if (t) for (const [k, n, it, e, m, sp, y, d, u] of t.s) {
    const x = Math.round(e - E), z = Math.round(N - m); if (Math.abs(x) > half || Math.abs(z) > half) continue;
    out.push({k, n, ...(it ? {it} : {}), x, z, ...(sp ? {sp} : {}), ...(y ? {y} : {}), ...(d ? {d} : {}), ...(u ? {u} : {}), l: 's'});
  }
  return out;
}

// ---------- the choice ----------
// how much a place gives a class, and which ones are alike
export const FAMILY = {hot: 'hot', cool: 'cool', tree: 'tree', grove: 'nature', water: 'water', wet: 'water', rock: 'rock', church: 'church', chapel: 'church', monastery: 'church', castle: 'castle', fort: 'castle', manor: 'castle', house: 'house', inn: 'house', public: 'house', garden: 'house', sight: 'house', farm: 'farm', mill: 'mill', wayside: 'sign', memorial: 'sign', fountain: 'fountain', bridge: 'bridge', station: 'station', museum: 'museum', viewpoint: 'view'};
const WORTH = {tree: 3.6, castle: 3.2, monastery: 2.7, church: 2.5, water: 2.4, rock: 2.4, fort: 2.4, museum: 2.4, mill: 2.3, bridge: 2, wet: 2, grove: 2, fountain: 2, station: 1.9, viewpoint: 1.9, manor: 1.8, public: 1.7, garden: 1.6, inn: 1.6, sight: 1.6, chapel: 1.5, memorial: 1.3, house: 1.2, wayside: 1.1, farm: .7};
export const CONIFERS = new Set(['sequoia', 'cedar', 'larch', 'stonepine', 'pine', 'spruce', 'fir', 'yew', 'cypress', 'juniper', 'araucaria']); // for the 3D model
const FROM_MAP = {church: 'church', castle: 'castle', ruins: 'castle', tower: 'fort', city_gate: 'fort', museum: 'museum', viewpoint: 'viewpoint', attraction: 'sight', townhall: 'public', fountain: 'fountain', station: 'station', cable_car_station: 'station', monument: 'memorial'};
const SIGN = /denkmal|monument|memorial|brunnen|fontan|säule|colonna|statue|statua|kreuz|croce|stein\b|tafel|mahnmal|gedenk/i, CABLE = /bahn|funivia|cabinovia|telecabina|gondel|gondola|funicolare/i;
const MAIN = /\bdom\b|münster|pfarrkirche|basilika|stiftskirche|hofkirche|landesfürst|hofburg|stadtturm|goldenes dachl/i;
const VAGUE = /^(bildstock|wegkreuz|kapelle|brunnen|denkmal|marterl|bahnhof|museum|seilbahn|amtsgebäude|schulgebäude|grabmal|kriegerdenkmal|kirche|pfarrkirche)$/i;
const words = s => new Set(String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^\p{L}]+/u).filter(w => w.length > 3));
const alike = (a, b) => { const A = words(a.n), B = words(b.n); for (const w of A) if (B.has(w)) return true; return false; };

export function chooseSpots(official, {pois = [], rails = [], half = HALF} = {}, max = MAX_SPOTS) {
  const byRail = p => rails.some(r => { const q = r.p; for (let i = 0; i < q.length; i += 2) if (Math.hypot(q[i] - p.x, q[i + 1] - p.z) < 120) return true; return false; });
  const list = [];
  // the same thing twice in the lists: a church and its cemetery, a tree as a point and as an area
  for (const s of [...official].sort((a, b) => WORTH[b.k] - WORTH[a.k])) if (!list.some(q => FAMILY[q.k] === FAMILY[s.k] && Math.hypot(q.x - s.x, q.z - s.z) < (q.n === s.n ? 150 : 14))) list.push({...s});
  for (const p of pois) {
    const k = FROM_MAP[p.k]; if (!k || Math.abs(p.x) > half || Math.abs(p.z) > half) continue;
    if (p.k === 'monument' && !SIGN.test(p.n || '') || k === 'station' && (/lift/i.test(p.n || '') || !(p.k === 'station' && byRail(p)) && !CABLE.test(p.n || ''))) continue; // memorial stones for single people and ski lifts
    const s = {k, n: p.n || '', x: Math.round(p.x), z: Math.round(p.z), l: 'o'}, same = list.find(q => { const d = Math.hypot(q.x - s.x, q.z - s.z); return (FAMILY[q.k] === FAMILY[k] || k === 'sight' || q.l !== 'o') && (d < 40 || d < 150 && s.n && alike(q, s)); });
    if (same && ['attraction', 'castle', 'museum'].includes(p.k) && s.n && alike(same, s)) same.star = 1.5;
    if (same) { if (s.n && VAGUE.test(same.n) && same.l !== 'o') { same.n = s.n; delete same.it; } }
    else if (s.n) list.push(s);
  }
  for (const s of list) {
    const d = Math.hypot(s.x, s.z);
    s.w = WORTH[s.k] * (s.star || 1) * (MAIN.test(s.n) ? 1.35 : 1) * (s.d ? 1.12 : 1) * (s.sp ? 1.1 : 1) * (s.l === 'o' ? .7 : 1) * (VAGUE.test(s.n) ? .6 : 1) / (1 + (d / 650) ** 2);
  }
  const out = [], fam = {};
  while (out.length < max) {
    let best = null, bw = .16;
    for (const s of list) {
      if (out.includes(s)) continue;
      const gap = Math.min(1e9, ...out.map(o => Math.hypot(o.x - s.x, o.z - s.z))), w = s.w * .55 ** (fam[FAMILY[s.k]] || 0) * (gap < 30 ? .25 : gap < 80 ? .7 : 1) * (s.k === 'farm' && out.length >= 8 ? .5 : 1);
      if (w > bw) { bw = w; best = s; }
    }
    if (!best) break;
    out.push(best); fam[FAMILY[best.k]] = (fam[FAMILY[best.k]] || 0) + 1;
  }
  return out.map(({w, star, ...s}) => s);
}

// adds the places to a map (packed or not) that has none yet; without them the map still works
export async function attachSpots(site) {
  if (!site || !Number.isFinite(site.E)) return site;
  if (Array.isArray(site.spots) && site.spots.every(q => q.l === 's' || q.l === 'o')) return addCompare(site);
  delete site.spots;
  try { site.spots = chooseSpots(await officialSpots(site.E, site.N, site.half), unpackSite(site)); } catch (e) { console.warn('entdecken', e); }
  return addCompare(site);
}
// the hot and the cool place come last, so older marks and plans keep their numbers
function addCompare(site) {
  if (site.spots?.length && !site.spots.some(q => q.k === 'hot' || q.k === 'cool')) try { site.spots.push(...comparePlaces(unpackSite(site))); } catch (e) { console.warn('heisskuehl', e); }
  return site;
}

// ---------- links to the official pages ----------
export function officialPage(s) {
  if (s.l === 's') return ['tree', 'grove', 'water', 'wet', 'rock'].includes(s.k) ? (s.u ? `https://geoservices.buergernetz.bz.it/newplan/naturalmonuments.jsp?id=${s.u}` : null) : 'https://kulturgueter.provinz.bz.it/de/home';
  return null;
}
