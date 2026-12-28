// South and North Tyrol: which place belongs where, and the maps that come with the website.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {REGIONS, regionOf, regionOfPlace, covered} from '../js/region.js';
import {DEMOS, DISTRICTS, tyrolMap} from '../js/orte.js';
import {toGK} from '../js/hoehen-tirol.js';
import {toLatLon, unpackSite, catalog, orthoUrl} from '../js/geo.js';
import {checkPlan} from '../js/plan.js';

const read = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url)));
const south = read('data/gemeinden.json'), north = read('data/gemeinden-tirol.json');

test('every municipality is in its own land', () => {
  assert.equal(south.length, 116); assert.equal(north.length, 244);
  for (const m of south) assert.equal(regionOf(m.E, m.N), 'suedtirol', m.de);
  for (const m of north) assert.equal(regionOf(m.E, m.N), 'tirol', m.de);
  for (const m of [...south, ...north]) assert.ok(DISTRICTS[m.g], m.g);
  assert.equal(new Set(north.map(m => m.id)).size, 244);
  assert.ok(!covered(691000, 5334000), 'Munich'); assert.ok(!covered(785000, 5192000), 'Lienz');
});

test('a class knows its land, also an old one without exact coordinates', () => {
  assert.equal(regionOfPlace({E: 681005, N: 5237438}), 'tirol'); assert.equal(regionOfPlace({col: 380, row: 350}), 'suedtirol');
  assert.equal(regionOfPlace({region: REGIONS.tirol.prompt}), 'tirol'); assert.equal(regionOfPlace({region: REGIONS.suedtirol.prompt}), 'suedtirol');
  assert.equal(regionOfPlace({name: 'Hamburg'}), null); assert.equal(regionOfPlace(null), null);
});

test('photos come from the land the place is in', () => {
  const at = (E, N) => orthoUrl({E0: E - 900, N0: N - 900, E1: E + 900, N1: N + 900}, 720);
  assert.ok(at(681005, 5237438).startsWith(REGIONS.tirol.wms)); assert.ok(at(680297, 5152156).startsWith(REGIONS.suedtirol.wms));
});

test('coordinates of the Tyrolean height model', () => {
  const p = toGK(47.26861, 11.39333, 31 / 3); // Goldenes Dachl in EPSG:31254
  assert.ok(Math.hypot(p.E - 80238.0, p.N - 237182.6) < 1, JSON.stringify(p));
});

test('the 200 m grid knows how high the towns are', () => {
  const g = read(REGIONS.tirol.grid); assert.ok(existsSync(new URL('../' + REGIONS.tirol.dem, import.meta.url)));
  for (const m of north) { const c = (m.E - g.west) / g.step, r = (g.north - m.N) / g.step; assert.ok(c > 20 && r > 20 && c < g.width - 20 && r < g.height - 20, m.de); }
});

// 244 maps: in four groups, so that they can run at the same time
for (let part = 0; part < 4; part++) test(`the maps of North Tyrol are complete (${part + 1}/4)`, () => {
  for (const m of north.filter((_, i) => i % 4 === part)) {
    const s = unpackSite(read(tyrolMap(m.id)));
    assert.ok(Math.hypot(s.E - m.E, s.N - m.N) < 1, m.de); assert.ok(Math.abs(s.e0 - m.el) < 120, `${m.de}: ${s.e0} m, not ${m.el} m`);
    assert.ok(s.buildings.length > 30, `${m.de}: ${s.buildings.length} buildings`); assert.ok(s.roads.length > 20, m.de); assert.ok(catalog(s).length > 3, m.de);
  }
});

test('the finished worlds of North Tyrol stand on real places', () => {
  const list = Object.values(DEMOS).filter(d => DISTRICTS[d.g].r === 'tirol'), titles = new Set();
  assert.deepEqual(new Set(list.map(d => d.g)).size, 8, 'every district has one');
  for (const d of list) {
    const b = read(d.worldUrl), {plan, errors, warnings} = checkPlan(b.plan), m = north.find(m => m.id === d.id), ids = new Set(catalog(unpackSite(read(d.siteUrl))).map(o => o.id));
    assert.deepEqual([errors, warnings], [[], []], d.id); assert.equal(regionOfPlace(b.place), 'tirol'); assert.deepEqual([d.E, d.N, d.g, d.name.de], [m.E, m.N, m.g, m.de]);
    assert.ok(!titles.has(plan.title)); titles.add(plan.title); assert.ok(d.tagline.de.includes(`${plan.places.length} Ideen`), d.id);
    const kids = new Set([...plan.places, ...plan.changes].flatMap(p => p.contributors));
    for (const a of [...plan.places, ...plan.districts].map(x => x.anchor).concat(plan.changes.map(c => c.feature))) assert.ok(ids.has(a), `${d.id}: ${a}`);
    assert.ok([...plan.places, ...plan.changes].every(p => p.contributors.length), 'every idea has an author'); assert.ok(plan.voices.every(v => kids.has(v.from)), d.id);
    assert.ok(plan.tour.length >= 7 && plan.agreements.length >= 4 && plan.tensions.length >= 2 && plan.first_steps.length >= 2 && plan.missing.length >= 2, d.id);
    assert.equal(plan.energy.reduce((n, e) => n + e.share, 0), 100, d.id);
  }
});
