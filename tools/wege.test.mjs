// The way of a walk: around the hill, past the stairs, away from the large road,
// with the climb in the time, and a new task at every stop.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir, readFile} from 'node:fs/promises';
import {packHeights, heightsOf, goodHeights} from '../js/hoehen.js';
import {network, join, pathsFrom, effort, trouble} from '../js/wegenetz.js';
import {walksFor, climb} from '../js/runde.js';
import {attachSpots} from '../js/entdecken.js';
import {buildSite, unpackSite, packSite, moveSite, checkSite} from '../js/geo.js';
import {TASKS, ANYWHERE, tasksFor, toCompare, walkInfo, spotName} from '../js/aufgaben.js';

const DEMO = new URL('../demo/', import.meta.url), files = (await readdir(DEMO)).filter(f => f.endsWith('-site.json')), load = async f => JSON.parse(await readFile(new URL(f, DEMO), 'utf8'));
const hill = (x, z) => 500 + 80 * Math.exp(-(((x - 300) / 90) ** 2 + (z / 90) ** 2)); // 80 m high, halfway to a place 600 m to the east
const bare = roads => ({v: 1, E: 680000, N: 5170000, half: 800, buildings: [], roads, rails: [], waterways: [], water: [], areas: [], pois: [], quarters: [], trees: []});
const route = (site, x, z) => { const {g, ok, start} = network(site), p = pathsFrom(g, start.i, 5000), j = join(g, x, z, ok), q = pathsFrom(g, start.i, 5000); return {len: Math.round(q.len[j.i]), rise: Math.round(q.rise[j.i]), big: Math.round(q.big[j.i]), effort: effort(q, j.i), trouble: trouble(q, j.i), p}; };
const straight = {p: [0, 0, 300, 0, 600, 0]}, round = {p: [0, 0, 100, 230, 500, 230, 600, 0], c: 'residential'}; // 600 m, or 900 m around

test('heights: small, exact enough, with a gap at the border, and moved with the map', () => {
  const hm = packHeights(hill, 800), at = heightsOf({hm}); assert.ok(goodHeights(hm)); assert.ok(JSON.stringify(hm).length < 6500);
  for (const [x, z] of [[0, 0], [300, 0], [310, 13], [-800, -800], [800, 800], [255, -61]]) assert.ok(Math.abs(at(x, z) - hill(x, z)) < 3, `${x},${z}`);
  assert.ok(Number.isNaN(at(801, 0))); assert.equal(heightsOf({}), null); assert.equal(heightsOf({hm: {...hm, h: hm.h.slice(0, -9)}}), null);
  const cliff = heightsOf({hm: packHeights((x, z) => x > 0 ? 2500 : 200, 800)}); assert.equal(cliff(-100, 0), 200); assert.equal(cliff(100, 0), 2500);
  const cut = heightsOf({hm: packHeights((x, z) => z < -500 ? NaN : hill(x, z), 800)}); assert.ok(Math.abs(cut(300, -700) - hill(300, -500)) < 1); assert.equal(packHeights((x) => x < 100 ? NaN : 1, 800), null);
  const site = {...bare([{...straight, c: 'foot', s: 1}, round]), hm}, moved = moveSite(packSite(site), site.E + 100, site.N - 50), there = heightsOf(moved);
  assert.ok(Math.abs(there(200, -50) - hill(300, 0)) < .3); assert.equal(checkSite(packSite(site)), null); assert.match(checkSite({...site, hm: {...hm, n: 9999}}), /Höhen/);
  assert.deepEqual(unpackSite(packSite(site)).roads.map(r => r.s), [1, undefined]); assert.equal(moved.roads[0].s, 1);
});

test('the way goes around a hill, past stairs and away from a large road', () => {
  const flat = packHeights(() => 500, 800), hm = packHeights(hill, 800), way = (road, m) => route({...bare([{...straight, ...road}, round]), ...(m ? {hm: m} : {})}, 600, 0);
  assert.equal(way({c: 'residential'}, flat).len, 600); assert.equal(way({c: 'residential'}, flat).rise, 0);
  const around = way({c: 'residential'}, hm); assert.ok(around.len > 850 && around.rise < 25, JSON.stringify([around.len, around.rise]));
  assert.ok(way({c: 'foot', s: 1}, flat).len > 850); assert.equal(way({c: 'foot'}, flat).len, 600); assert.ok(way({c: 'secondary'}, flat).len > 850);
  // without heights: as before, and with no other way it goes over the hill
  assert.equal(way({c: 'residential'}).len, 600); const over = route({...bare([{...straight, c: 'secondary'}]), hm}, 600, 0); assert.ok(over.rise > 140 && over.effort > 1000); assert.equal(over.big, 600); assert.ok(over.trouble > over.effort + 600);
  // a bridge is level, although the ground below is not
  assert.ok(route({...bare([{...straight, c: 'foot', b: 1}]), hm: packHeights((x, z) => 1000 - hill(x, z), 800)}, 600, 0).rise < 2);
});

test('climbing: only real hills count', () => {
  assert.equal(climb([0, 0, 600, 0], hill), 80); assert.equal(climb([0, 0, 600, 0, 0, 0], hill), 160); assert.equal(climb([0, 0, 600, 0], null), null); assert.equal(climb([0, 0, 600, 0], x => 500 + (Math.round(x / 25) % 2) * .5), 0);
  assert.equal(climb([0, 0, 500, 0], x => 500 + x / 10), 50); assert.equal(climb([500, 0, 0, 0], x => 500 + x / 10), 0);
});

test('stairs and heights come with a new map', () => {
  const osm = {elements: [{type: 'way', tags: {highway: 'steps'}, geometry: [{lat: 46.67, lon: 11.16}, {lat: 46.6701, lon: 11.16}]}]}, dtm = {w: 400, h: 400, E0: 664000, N1: 5173000, res: 10, data: new Float32Array(160000).fill(321)};
  const site = buildSite({E: 665300, N: 5170900, osm, dtm}); assert.equal(site.roads[0]?.s, 1); assert.equal(heightsOf(site)(10, 10), 321); assert.equal(buildSite({E: 665300, N: 5170900, osm}).hm, undefined);
});

test('every town: heights are there, times hold the climb, and no task comes twice', async () => {
  let stairs = 0; const some = files.filter((_, i) => i % 6 === 0 || /meran|taufers|hafling/.test(files[i]));
  for (const f of files) { const raw = await load(f); assert.ok(goodHeights(raw.hm) && heightsOf(raw), f); stairs += raw.roads.filter(r => r[4]).length; } assert.ok(stairs > 1000);
  for (const f of some) {
    const site = await attachSpots(unpackSite(await load(f))), {long, short} = walksFor(site);
    for (const w of [long, short].filter(Boolean)) {
      assert.ok(Number.isFinite(w.up) && w.stairs >= 0 && w.big >= 0, f); const rest = w.stops.reduce((s, i) => s + (toCompare(site.spots[i]) ? 10 : 8), 0);
      assert.ok(Math.abs(w.minutes - (w.length * .017 + w.up / 10 + rest)) <= 2.6, `${f}: ${w.minutes}`); assert.match(walkInfo(w), w.up ? /bergauf/ : /Stationen/);
      const seen = new Set(); for (const i of w.stops) { const {two, ask} = tasksFor(site.spots, i, w.stops); assert.equal(two.length, 2, f); assert.ok(ask.de); if (!toCompare(site.spots[i])) for (const [s, q] of two) { assert.ok(s.de && s.it && s.en && q.de && q.it && q.en && !/[{}]/.test(q.de + q.it + q.en)); assert.ok(!seen.has(q.de), `${f}: ${q.de}`); seen.add(q.de); } }
      assert.ok(w !== short || w.minutes <= 45, f);
    }
  }
});

test('tasks: three churches, a comparison with the first, and the order of the walk', () => {
  const spots = ['church', 'chapel', 'church', 'tree', 'hot', 'cool'].map((k, i) => ({k, n: 'Ort ' + i, x: i, z: 0, l: 's'})), stops = [2, 3, 0, 1, 4, 5];
  assert.deepEqual(tasksFor(spots, 2, stops).two, TASKS.church.do.slice(0, 2)); const second = tasksFor(spots, 0, stops).two; assert.equal(second[0], TASKS.church.do[2]); assert.ok(second[1][1].de.includes(`„${spotName(spots[2])}“`) && second[1][1].en.includes('Ort 2'));
  assert.deepEqual(tasksFor(spots, 1, stops).two, ANYWHERE.slice(0, 2)); assert.deepEqual(tasksFor(spots, 4, stops).two, tasksFor(spots, 5, stops).two);
  assert.equal(tasksFor(spots, 1).two.length, 2); assert.equal(tasksFor(spots, 3, [0]).two.length, 2);
});
