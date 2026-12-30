// Two places near the start that a class can compare: one that is probably hot
// (a car park, a paved square) and one that is probably cool (a park, a bank,
// trees). The map only suggests them. Whether it is true, the class measures.
//
// They join the other places in `spots`, always at the end, so that the numbers
// of the places before them stay the same:
//   {k: 'hot' | 'cool', a: what it is, n: name, it: Italian name, r: street or water, x, z, l: 'o'}
import {inRings, ringCentroid} from './geo.js';
import {network, join, pathsFrom, effort, trouble} from './wegenetz.js';

const T = (de, it, en) => ({de, it, en});
export const PLACE = {
  parking: T('Parkplatz', 'Parcheggio', 'Car park'), square: T('Platz', 'Piazza', 'Square'),
  park: T('Park', 'Parco', 'Park'), playground: T('Spielplatz', 'Parco giochi', 'Playground'),
  water: T('Am Wasser', 'Vicino all’acqua', 'By the water'), trees: T('Baumgruppe', 'Gruppo di alberi', 'Group of trees'), forest: T('Waldrand', 'Margine del bosco', 'Edge of the wood'),
};
// the name of such a place, with the street or the water it lies on
export const placeName = (s, l) => { const what = PLACE[s.a]?.[l] || ''; return s.own || !what ? s.n : s.r ? `${what} (${s.r})` : what; };

const REACH = 900, APART = 60, CELL = 60, STEP = 42; // metres; STEP: how far from a quiet way a place may lie
const SHORT = 1400; // a pair within this distance fits into the walk of 45 minutes
const QUIET = new Set(['pedestrian', 'foot', 'living', 'residential', 'track', 'cycle', 'service', 'minor']);
// what belongs to guests, customers, the fire service or a works is no place for a class
const PRIVATE = /hotel|gasthof|gasthaus|garni|residence|albergo|pension|camping|privat|kunden|clienti|friedhof|cimitero|speicher|stausee|becken|bacino|serbatoio|kläranlage|depuratore|feuerwehr|vigili|mpreis|spar\b|lidl|aldi\b|coop\b|conad|eurospin|poli\b|supermarkt|supermercato|market\b/i;
const FAIR = /festplatz|festwiese|piazza delle feste/i; // open ground, whatever the map calls it
const far = (x, z) => Math.hypot(x, z);
const mid = (v, a, b) => Math.max(a, Math.min(b, v));
const foot = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, f = mid(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return {x: ax + dx * f, z: az + dz * f, d: far(ax + dx * f - x, az + dz * f - z)}; };
// things by square, to look only at what is close
function grid() {
  const m = new Map(), key = (i, j) => i * 4096 + j, at = v => Math.floor(v / CELL);
  return {
    add(x0, z0, x1, z1, o) { for (let i = at(Math.min(x0, x1)); i <= at(Math.max(x0, x1)); i++) for (let j = at(Math.min(z0, z1)); j <= at(Math.max(z0, z1)); j++) { const k = key(i, j); m.has(k) ? m.get(k).push(o) : m.set(k, [o]); } },
    around(x, z, see) { const i = at(x), j = at(z); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const o of m.get(key(a, b)) || []) see(o); },
  };
}

export function comparePlaces(site) {
  const net = network(site); if (!net) return [];
  const ways = grid(), named = grid(), trees = grid(), stems = [];
  for (const r of site.roads) if (QUIET.has(r.c) || r.n && r.c !== 'motorway' && r.c !== 'trunk') for (let i = 2; i < r.p.length; i += 2) {
    const q = [r.p[i - 2], r.p[i - 1], r.p[i], r.p[i + 1]]; if (far(q[0], q[1]) > REACH + 400 && far(q[2], q[3]) > REACH + 400) continue;
    if (QUIET.has(r.c) && !r.b) ways.add(...q, q); if (r.n) named.add(...q, [q, r.n]);
  }
  for (let i = 0, t = site.trees || []; i + 1 < t.length; i += 2) if (far(t[i], t[i + 1]) < REACH) { const q = [t[i], t[i + 1]]; stems.push(q); trees.add(...q, ...q, q); }
  const toWay = (x, z) => { let best = {d: Infinity}; ways.around(x, z, q => { const p = foot(x, z, ...q); if (p.d < best.d) best = p; }); return best; };
  const street = (x, z) => { let bd = CELL, n = ''; named.around(x, z, ([q, name]) => { const {d} = foot(x, z, ...q); if (d < bd) { bd = d; n = name; } }); return n; };
  // where to stand: at the edge of the place, where a quiet way comes closest
  const edge = ring => {
    let best = null;
    for (let i = 0, n = ring.length; i < n; i += 2) {
      const ax = ring[i], az = ring[i + 1], bx = ring[(i + 2) % n], bz = ring[(i + 3) % n], m = mid(Math.ceil(far(bx - ax, bz - az) / 10), 1, 12);
      for (let k = 0; k < m; k++) { const x = ax + (bx - ax) * k / m, z = az + (bz - az) * k / m, {d} = toWay(x, z), w = d + far(x, z) / 40; if (d < STEP && (!best || w < best.w)) best = {x, z, w}; }
    }
    if (!best) return null;
    const c = ringCentroid(ring), L = far(c.x - best.x, c.z - best.z) || 1, k = Math.min(4, L) / L, x = best.x + (c.x - best.x) * k, z = best.z + (c.z - best.z) * k;
    return inRings([ring], x, z) ? {x, z} : best;
  };
  const list = {hot: [], cool: []}, put = (k, w, o) => { if (w > 0) list[k].push({...o, w, r0: w / (1 + (o.d / 330) ** 2)}); };
  for (const a of site.areas) {
    const ring = a.rings[0]; if (!ring || !['parking', 'square', 'park', 'playground', 'forest'].includes(a.k) || a.m2 < 150 || PRIVATE.test(a.n || '')) continue;
    let d = Infinity, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < ring.length; i += 2) { d = Math.min(d, far(ring[i], ring[i + 1])); x0 = Math.min(x0, ring[i]); x1 = Math.max(x1, ring[i]); z0 = Math.min(z0, ring[i + 1]); z1 = Math.max(z1, ring[i + 1]); }
    if (d > REACH) continue;
    const n = (a.n || '').trim().length > 3 ? a.n.trim() : '', shade = a.k === 'forest' ? 1 : Math.min(1, stems.filter(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1 && inRings(a.rings, x, z)).length * 45 / a.m2);
    const w = Math.sqrt(Math.min(a.m2, 2500) / 2500) * (n ? 1.15 : 1), o = {a: a.k, n, d, at: () => edge(ring)};
    if (a.k === 'parking' && a.m2 >= 350) put('hot', w * (1 - .7 * shade), o); if (a.k === 'square') put('hot', 1.3 * w * (1 - .7 * shade), o);
    if (a.k === 'park' && a.m2 >= 300 && !FAIR.test(n)) put('cool', 1.25 * w * (.75 + .5 * shade), o); if (a.k === 'playground') put('cool', .75 * w * (.6 + .8 * shade), o); if (a.k === 'forest') put('cool', .7 * w, o);
  }
  // a quiet way beside a river, a stream or a lake; every 150 m a new place
  const banks = new Map();
  const shore = (p, n, w, off) => {
    if (PRIVATE.test(n || '')) return;
    for (let i = 2; i < p.length; i += 2) { const L = far(p[i] - p[i - 2], p[i + 1] - p[i - 1]), m = Math.max(1, Math.ceil(L / 12)); for (let k = 0; k < m; k++) {
      const x = p[i - 2] + (p[i] - p[i - 2]) * k / m, z = p[i - 1] + (p[i + 1] - p[i - 1]) * k / m; if (far(x, z) > REACH) continue;
      const q = toWay(x, z); if (q.d < 3 || q.d > off) continue; const d = far(q.x, q.z), id = `${Math.round(q.x / 150)},${Math.round(q.z / 150)}`, old = banks.get(id); if (!old || w > old.w || w === old.w && d < old.d) banks.set(id, {a: 'water', r: n, w, d, at: () => q});
    } }
  };
  for (const o of site.waterways) shore(o.p, o.n, o.k === 'river' ? 1.2 : o.n ? .85 : .5, o.k === 'river' ? 34 : 14);
  for (const o of site.water || []) if (o.n) shore(o.rings[0], o.n, 1.1, 16);
  for (const {w, ...o} of banks.values()) put('cool', w, o);
  // trees that stand together
  for (const [x, z] of stems) { let n = 0; trees.around(x, z, q => { if (far(q[0] - x, q[1] - z) < 16) n++; }); if (n >= 6) put('cool', Math.min(1, n / 12), {a: 'trees', d: far(x, z), at: () => toWay(x, z).d < STEP ? {x, z} : null}); }

  // the best pair: good examples, and a short way there, across and back
  const {g, ok, start} = net, top = k => {
    const out = [];
    for (const o of list[k].sort((p, q) => q.r0 - p.r0)) {
      if (out.length >= (k === 'hot' ? 7 : 10)) break;
      const p = o.at(); if (!p || out.some(q => far(q.x - p.x, q.z - p.z) < 30)) continue;
      const j = join(g, p.x, p.z, ok); if (j && j.off < 70) out.push({...o, x: p.x, z: p.z, i: j.i});
    }
    return out;
  };
  const hot = top('hot'), cool = top('cool'), home = pathsFrom(g, start.i, 2000); let pair = null, most = 0;
  for (const h of hot) {
    if (home.cost[h.i] === Infinity) continue; const from = pathsFrom(g, h.i, 1500);
    for (const c of cool) {
      if (home.cost[c.i] === Infinity || from.cost[c.i] === Infinity || far(h.x - c.x, h.z - c.z) < APART) continue;
      const v = h.w * c.w / (1 + ((trouble(home, h.i) + trouble(from, c.i) + trouble(home, c.i)) / 900) ** 2) * (effort(home, h.i) + effort(from, c.i) + effort(home, c.i) <= SHORT ? 1 : .5); if (v > most) { most = v; pair = [h, c]; }
    }
  }
  if (!pair) return []; // one alone cannot be compared
  return pair.map((o, i) => {
    const s = {k: i ? 'cool' : 'hot', a: o.a, x: Math.round(o.x), z: Math.round(o.z), l: 'o'}, r = o.n ? '' : o.r || street(o.x, o.z);
    if (o.n) Object.assign(s, {own: 1, n: o.n}); else { if (r) s.r = r; s.n = placeName(s, 'de'); s.it = placeName(s, 'it'); }
    return s;
  });
}
