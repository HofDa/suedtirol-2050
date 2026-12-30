// The places of today, the walk past them, the tasks and the class's strategies.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir, readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {TILES} from '../js/entdecken-kacheln.js';
import {officialSpots, chooseSpots, attachSpots, FAMILY, MAX_SPOTS, officialPage} from '../js/entdecken.js';
import {walkFor, walksFor} from '../js/runde.js';
import {comparePlaces, PLACE} from '../js/heisskuehl.js';
import {KINDS, TASKS, EXAMPLES, X, tasksFor, exampleStrategies, spotName, toCompare} from '../js/aufgaben.js';
import {RUNDE, STRATEGIE, VERGLEICH, walkSheet, strategySheet} from '../js/arbeitsblatt.js';
import {unpackSite, packSite, checkSite, catalog, moveSite} from '../js/geo.js';
import {checkPlan, giveVoices} from '../js/plan.js';
import {synthesizeFromAnswers} from '../js/sofortplan.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), LANGS = ['de', 'it', 'en'];
const json = async f => JSON.parse(await readFile(path.join(ROOT, f), 'utf8'));
const town = async f => attachSpots(unpackSite(await json(`demo/${f}.json`)));

test('the lists: every square is there and every entry is usable', async () => {
  const dir = path.join(ROOT, 'data/entdecken'), files = (await readdir(dir)).map(f => f.replace('.json', '')).sort();
  assert.deepEqual(files, [...TILES].sort()); let n = 0;
  for (const f of files) {
    const [e, m] = f.split('_').map(Number), t = JSON.parse(await readFile(path.join(dir, f + '.json'), 'utf8'));
    assert.deepEqual(Object.keys(t), ['s']);
    for (const [k, name, it, E, N, sp, y] of t.s) {
      n++; assert.ok(FAMILY[k] && KINDS[k], `${f}: ${k}`); assert.ok(name && !/[<>]|^\s|\s$/.test(name), `${f}: ${name}`); assert.ok(!it || it !== name);
      assert.ok(Math.floor(E / 1e4) === e && Math.floor(N / 1e4) === m, `${f}: ${name} is in another square`); assert.ok(!sp || k === 'tree' || k === 'grove', name); assert.ok(!y || y > 1800 && y < 2030, `${name} ${y}`);
    }
  }
  assert.ok(n > 4500, String(n));
});

test('texts are complete in three languages', () => {
  let n = 0; const walk = (o, at) => { if (Array.isArray(o)) o.forEach((v, i) => walk(v, `${at}[${i}]`)); else if (o && typeof o === 'object') { if ('de' in o) { n++; LANGS.forEach(l => assert.ok(o[l]?.trim(), `${at} ${l}`)); const holes = l => (o[l].match(/\{\w+\}/g) || []).sort().join(); LANGS.forEach(l => assert.equal(holes(l), holes('de'), `${at} ${l}`)); } else for (const [k, v] of Object.entries(o)) walk(v, `${at}.${k}`); } };
  walk({KINDS, TASKS, EXAMPLES, X, RUNDE, STRATEGIE, VERGLEICH, PLACE}, ''); assert.ok(n > 150, String(n));
  for (const fam of new Set(Object.values(FAMILY))) { assert.ok(TASKS[fam]?.do.length >= 2 && TASKS[fam].ask, fam); assert.ok(EXAMPLES[fam], fam); }
});

test('the places of a town, and a walk a class can do', async () => {
  for (const f of ['kastelruth-site', 'site']) {
    const site = await town(f), s = site.spots; assert.ok(s.length > 8 && s.filter(q => !toCompare(q)).length <= MAX_SPOTS, `${f}: ${s.length}`);
    assert.equal(new Set(s.map(q => q.n + q.k)).size, s.length, 'nothing twice'); assert.ok(s.some(q => q.l !== 'o'), 'from the official lists');
    for (const [i, q] of s.entries()) { assert.ok(Math.abs(q.x) <= site.half && Math.abs(q.z) <= site.half); const {two, ask} = tasksFor(s, i); assert.ok(two.length === 2 && two[0] !== two[1] && ask); const u = officialPage(q); assert.ok(u === null || u.startsWith('https://')); }
    const w = walkFor(site), again = walkFor(site); assert.deepEqual(w.stops, again.stops, 'always the same walk');
    assert.ok(w.stops.length >= 3 && w.stops.length <= 8 && new Set(w.stops).size === w.stops.length); assert.ok(w.length > 300 && w.length <= 3400, String(w.length));
    let L = 0; for (let i = 2; i < w.line.length; i += 2) L += Math.hypot(w.line[i] - w.line[i - 2], w.line[i + 1] - w.line[i - 1]); assert.ok(Math.abs(L - w.length) < w.length * .06 + 60, `${f}: ${L} ${w.length}`);
    assert.ok(Math.hypot(w.line[0] - w.line.at(-2), w.line[1] - w.line.at(-1)) < 40, 'back at the start');
    const big = site.roads.filter(r => r.c === 'motorway' || r.c === 'trunk'), on = (px, pz) => big.some(r => { for (let i = 0; i < r.p.length; i += 2) if (Math.hypot(r.p[i] - px, r.p[i + 1] - pz) < .5) return true; return false; });
    let k = 0; for (let i = 0; i < w.line.length; i += 2) if (on(w.line[i], w.line[i + 1])) k++; assert.ok(k < 3, 'never along a motorway');
  }
});

test('a hot and a cool place to compare, and a walk that fits into a lesson', async () => {
  for (const f of ['kastelruth-site', 'site', 'meran-site', 'aldein-site']) {
    const site = await town(f), two = site.spots.slice(-2); assert.deepEqual(two.map(q => q.k), ['hot', 'cool'], f);
    assert.equal(site.spots.filter(toCompare).length, 2); assert.deepEqual(comparePlaces(site), two, 'always the same places');
    assert.ok(Math.hypot(two[0].x - two[1].x, two[0].z - two[1].z) > 55, 'not the same spot'); for (const q of two) for (const l of LANGS) assert.ok(spotName(q, l).length > 2, `${f} ${l}`);
    // both get the same tasks, or the results cannot be compared
    const [a, b] = [site.spots.length - 2, site.spots.length - 1].map(i => tasksFor(site.spots, i)); assert.deepEqual([a.two, a.more], [b.two, b.more]); assert.notEqual(a.ask, b.ask);
    const {long, short} = walksFor(site); if (f === 'aldein-site') { assert.deepEqual(walkFor(site, {short: true}), short); assert.deepEqual(walkFor(site), long); }
    assert.ok(short.minutes <= 45 && short.minutes < long.minutes, `${f}: ${short.minutes} min`); assert.ok(short.stops.length >= 2 && short.stops.length <= 3);
    for (const w of [long, short]) assert.equal(w.stops.filter(i => toCompare(site.spots[i])).length, 2, `${f}: both on the walk`);
    assert.ok(Math.abs(short.legs.reduce((a, b) => a + b, 0) - short.length) <= 30);
  }
});

test('the two places to compare change nothing that was there before', async () => {
  // a map saved before there was anything to compare gets the two at the end, once
  const old = await town('meran-site'), before = old.spots.filter(q => !toCompare(q)); old.spots = [...before]; await attachSpots(old); await attachSpots(old);
  assert.deepEqual(old.spots.slice(0, before.length), before); assert.equal(old.spots.length, before.length + 2);
  // the word "car park" in an answer does not turn the hot place into a landmark, a mark on the map still counts
  const site = await town('aldein-site'), say = spots => synthesizeFromAnswers([{nick: 'A 1', answers: {love: 'Der Parkplatz und das Wasser'}, spots}], site, {name: 'Aldein', realMap: true, E: site.E, N: site.N}, 'de').plan.places, ids = catalog(site).filter(o => o.compare).map(o => o.id);
  assert.equal(ids.length, 2); assert.ok(!say({}).some(p => ids.includes(p.anchor))); const {x, z} = site.spots.at(-1); assert.ok(say({love: {x, z}}).some(p => p.anchor === ids[1]));
  // nothing suitable within reach: the walk is the way it was
  const none = await town('karneid-site'); assert.ok(!none.spots.some(toCompare)); assert.ok(walksFor(none).long);
});

test('a town without lists still works', async () => {
  assert.deepEqual(await officialSpots(400000, 5900000), []); assert.deepEqual(chooseSpots([], {}), []);
  const site = await town('kastelruth-site'); site.spots = []; assert.equal(walkFor(site), null); assert.ok(walkSheet({site, name: 'X'}).length > 50 && walkSheet(null).includes('suedtirol.html'));
});

test('old marks keep their meaning: places of today only add new ids', async () => {
  const raw = await json('demo/kastelruth-site.json'), before = catalog(unpackSite(raw)), site = await town('kastelruth-site'), after = catalog(site), m = new Map(after.map(o => [o.id, o]));
  for (const o of before) assert.deepEqual([m.get(o.id)?.kind, m.get(o.id)?.x, m.get(o.id)?.name], [o.kind, o.x, o.name], o.id);
  assert.ok(after.filter(o => !before.some(q => q.id === o.id)).every(o => /^h\d+$/.test(o.id)));
  const packed = packSite(site); assert.equal(checkSite(packed), null); assert.deepEqual(unpackSite(packed).spots, site.spots);
  const far = moveSite(packSite(site), site.E + 100, site.N, 'Schule'), k = unpackSite(far).spots.find(q => q.n === site.spots[0].n); assert.equal(k.x, site.spots[0].x - 100);
});

test('a strategy belongs to a building of the class, or a figure tells it', async () => {
  const site = await town('site'), {sets} = await json('demo/beispiel-antworten.json');
  for (const l of LANGS) {
    const answers = sets[l].map(a => ({...a, spots: a.answers.strategy ? {strategy: {x: site.spots[0].x, z: site.spots[0].z}} : {}}));
    const {plan} = synthesizeFromAnswers(answers, site, {name: 'Brixen', realMap: true, E: site.E, N: site.N}, l), checked = checkPlan(plan); assert.deepEqual(checked.errors, [], l);
    const want = sets[l].filter(a => a.answers.strategy), S = checked.plan.strategies; assert.equal(S.length, want.length, `${l}: every strategy is kept`);
    for (const s of S) { assert.ok(s.title && s.text && s.contributors.length === 1, JSON.stringify(s)); assert.ok(want.some(a => a.nick === s.contributors[0] && a.answers.strategy.includes(s.text.replace(/…$/, '').slice(0, 20))), 'in the pupils’ own words'); }
    const told = giveVoices(checked.plan), at = [...told.places, ...told.changes].filter(o => o.strategy || o.type === 'voice'); assert.equal(at.length, S.length, `${l}: every strategy has a place in the world`);
  }
  const ex = exampleStrategies(site.spots, 'de'); assert.ok(ex.length >= 3 && ex.every(s => s.example && /^h\d+$/.test(s.anchor) && s.who.includes('Beispiel')));
  const old = checkPlan((await json('demo/kastelruth-welt.json')).plan).plan; assert.deepEqual(old.strategies, []); assert.equal(giveVoices(old, ex).places.length, old.places.length + ex.length);
});

test('the worksheets', async () => {
  const site = await town('kastelruth-site'), html = walkSheet({site, name: 'Kastelruth <b>', look: 'welt.html?E=1&N=2'}), w = walkFor(site);
  assert.equal(html.match(/class="stop"/g).length, w.stops.length); assert.ok(html.includes('<svg') && html.includes('&lt;b&gt;') && !/undefined|NaN|\[object/.test(html)); assert.ok(html.length < 200000, String(html.length));
  const brief = walkSheet({site, name: 'Kastelruth', look: 'welt.html?E=1&N=2'}, undefined, true);
  assert.equal(brief.match(/class="stop"/g).length, walkFor(site, {short: true}).stops.length); assert.equal(brief.match(/class="measure"/g).length, 2); assert.equal(brief.match(/stop versus/g).length, 1);
  assert.ok(brief.includes('runde=kurz') && !html.includes('runde=kurz') && !/undefined|NaN|\[object/.test(brief));
  assert.ok(!/undefined|NaN/.test(strategySheet()));
});
