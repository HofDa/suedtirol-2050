// Sharing a class, answers and a world without a server.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DEMOS} from '../js/orte.js';
import {pack, packClass, readClass, packAnswers, readAnswers, packWorld, readWorld, translatePlan, toFrames, Collector, findShared} from '../js/teilen.js';
import {unpackSite, moveSite, catalog} from '../js/geo.js';
import {synthesizeFromAnswers} from '../js/sofortplan.js';
import {flowFor} from '../js/questions.js';
import {checkPlan} from '../js/plan.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const json = async f => JSON.parse(await readFile(path.join(ROOT, f), 'utf8'));
const cls = {id: 'ab12cd34', code: 'LOCAL', place: {name: 'Klausen', school: 'Mittelschule, 2B', E: 693000.4, N: 5168000, realMap: true}, lang: 'it', age: '10-12', questions: 'custom', pick: ['love', 'ai'], own: ['Und der alte Bahnhof?'], dictation: false};

test('a class link carries place and questions, but not the school', async () => {
  const text = await packClass(cls), back = await readClass(text);
  assert.ok(text.startsWith('j') && text.length < 500, 'short, and readable for older browsers');
  assert.ok(!Buffer.from(text.slice(1), 'base64url').toString().includes('2B'));
  assert.deepEqual([back.id, back.place.name, back.place.E, back.lang, back.age, back.own], ['ab12cd34', 'Klausen', DEMOS.klausen.E, 'it', '10-12', cls.own]);
  assert.deepEqual(flowFor(back).map(s => s.key), flowFor(cls).map(s => s.key));
  await assert.rejects(async () => readClass(await pack({i: '<script>'})));
});

test('answers come back as written, and anything foreign is dropped', async () => {
  const entry = {cid: 'xy98', nick: '🦊 Fuchs 3', answers: {love: 'Der Eisack – und "alles" <b>andere</b> 💚', ai: 'gar nicht'}, spots: {love: {x: 12, z: -40}}};
  const back = await readAnswers(await packAnswers(cls, entry));
  assert.deepEqual(back, {cls: cls.id, ...entry});
  const evil = await readAnswers(await pack({c: 'x', i: 'y', n: '<img src=x>', a: {love: 'ok', boom: 'x', ai: {}}, s: {love: [9e9, 0]}}));
  assert.deepEqual(evil, {cls: 'x', cid: 'y', nick: 'img srcx', answers: {love: 'ok'}, spots: {}});
  await assert.rejects(async () => readAnswers(await pack({c: 'x', a: {}})));
  await assert.rejects(async () => readAnswers(await pack({c: 'x', a: {love: 'a'.repeat(5e6)}})), /too big/);
});

test('long texts travel as a row of codes, mixed and in any order', async () => {
  const a = await packAnswers(cls, {cid: '1', nick: '🐻 Bär 1', answers: {love: Array.from({length: 400}, (_, i) => (i * 7919 % 1000).toString(36)).join(' ')}});
  const b = await packAnswers(cls, {cid: '2', nick: '🐸 Frosch 1', answers: {ai: 'kurz'}});
  const rows = [...toFrames('a', a), ...toFrames('a', b)].sort((x, y) => x.slice(-9) < y.slice(-9) ? -1 : 1), c = new Collector(), got = [];
  assert.ok(toFrames('a', a).length > 2 && toFrames('a', b).length === 1 && rows.every(r => r.length < 335));
  for (const r of rows) { const x = c.add(r); if (x.data) got.push(x.data); }
  assert.deepEqual(c.add(rows[0]), {again: true}, 'a code that keeps running is not read twice');
  assert.deepEqual(got.slice(0, 2).sort(), [a, b].sort());
  assert.equal(c.add('https://example.org'), null); assert.equal(c.add('ZK1.a.x.3.2.abc'), null);
  assert.deepEqual(findShared(`Hallo https://x.org/lehrer.html#a=${b} und https://x.org/#k=jabc!`), [{kind: 'a', data: b}, {kind: 'k', data: 'jabc'}]);
});

test('a map with another middle keeps every place where it was', async () => {
  const raw = await json('demo/meran-site.json'), site = unpackSite(raw), dx = 300, dz = -200, moved = moveSite(raw, site.E - dx, site.N + dz, 'Test');
  const by = (list, n) => list.find(q => q.n === n), q = site.quarters.find(q => Math.hypot(q.x, q.z) < 800);
  assert.ok(Math.abs(by(moved.quarters, q.n).x - q.x - dx) < .01 && Math.abs(by(moved.quarters, q.n).z - q.z - dz) < .01);
  assert.ok(moved.buildings.length > 3000 && moved.buildings.length <= site.buildings.length);
  for (const p of moved.pois.filter(p => p.b !== undefined)) assert.equal(moved.buildings[p.b].n, p.n);
  assert.ok(moved.roads.every(r => r.p.length >= 4 && r.p.every(Number.isFinite))); assert.equal(moved.school.n, 'Test');
  assert.deepEqual(moveSite(raw, site.E, site.N).school, site.school);
});

test('a shared world finds its real places again on another map', async () => {
  const raw = await json('demo/meran-site.json'), site = unpackSite(raw), cat = catalog(site);
  const answers = (await json('demo/beispiel-antworten.json')).sets.de;
  const bundle = synthesizeFromAnswers(answers, site, {name: 'Meran', school: 'Geheim', E: site.E, N: site.N, realMap: true}, 'de');
  const text = await packWorld(bundle, cat), back = await readWorld(text);
  assert.ok(text.length < 16000, `${text.length} characters`); assert.ok(!JSON.stringify(back).includes('Geheim'));
  const {plan} = checkPlan(back.plan); assert.ok(plan);
  assert.deepEqual(translatePlan(plan, back.refs, cat), plan, 'same map, same plan');
  const other = catalog(moveSite(raw, site.E + 150, site.N + 90)), there = translatePlan(plan, back.refs, other), name = (c, id) => c.find(o => o.id === id)?.name;
  const used = plan.places.filter(p => p.anchor && name(cat, p.anchor)); assert.ok(used.length > 2);
  const kept = used.filter(p => name(other, there.places.find(q => q.id === p.id).anchor) === name(cat, p.anchor));
  assert.ok(kept.length >= used.length * .8, `${kept.length} of ${used.length}`);
  assert.ok(checkPlan(translatePlan(plan, back.refs, [])).plan, 'also without a map');
});
