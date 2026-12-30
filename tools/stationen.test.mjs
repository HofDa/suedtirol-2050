// The teacher's own walk: chosen places, the best way past them, and the same
// walk again from the address, on paper and on another device.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {walksFor, planner} from '../js/runde.js';
import {Walks, packStops, readStops, withWish, handle} from '../js/stationen.js';
import {attachSpots} from '../js/entdecken.js';
import {unpackSite, packSite, moveSite} from '../js/geo.js';
import {tasksFor, walkInfo, toCompare} from '../js/aufgaben.js';
import {walkSheet} from '../js/arbeitsblatt.js';

const kept = new Map(); globalThis.localStorage = {getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: k => kept.delete(k)};
const town = async f => attachSpots(unpackSite(JSON.parse(await readFile(new URL(`../demo/${f}-site.json`, import.meta.url), 'utf8'))));
const metres = w => { let L = 0; for (let i = 2; i < w.line.length; i += 2) L += Math.hypot(w.line[i] - w.line[i - 2], w.line[i + 1] - w.line[i - 1]); return L; };

test('any choice of places becomes a round walk past exactly these places', async () => {
  for (const f of ['meran', 'hafling', 'aldein']) {
    const site = await town(f), plan = planner(site), all = site.spots.map((_, i) => i).filter(plan.reaches), {long} = walksFor(site);
    assert.deepEqual(plan.suggest(), walksFor(site), 'a choice does not change what the computer suggests');
    for (const list of [[all[0]], all.slice(0, 2), all.filter((_, i) => i % 2), all]) {
      const w = plan.own(list); assert.deepEqual([...w.stops].sort((a, b) => a - b), list, f); assert.equal(w.legs.length, list.length + 1);
      assert.ok(Math.abs(metres(w) - w.length) < w.length * .06 + 60 && Math.hypot(w.line[0] - w.line.at(-2), w.line[1] - w.line.at(-1)) < 1, `${f}: ${metres(w)} ${w.length}`);
      const rest = list.reduce((s, i) => s + (toCompare(site.spots[i]) ? 10 : 8), 0); assert.ok(Math.abs(w.minutes - (w.length * .017 + w.up / 10 + rest)) <= 2.6);
      assert.deepEqual(plan.own([...list].reverse()), w, 'the order of ticking does not matter');
    }
    const again = plan.own(long.stops); assert.ok(again.length <= long.length + 100, `${f}: ${again.length} ${long.length}`);
  }
  const site = await town('meran'), plan = planner(site); assert.equal(plan.own([]), null); assert.equal(plan.own([999]), null); assert.equal(plan.reaches(999), false);
  assert.match(walkInfo(plan.own([0])), /^1 Station,/);
  // twelve old houses: always two different tasks, even when they come again
  const spots = Array.from({length: 12}, (_, i) => ({k: 'house', n: 'Haus ' + i, x: i, z: 0, l: 's'})), order = spots.map((_, i) => i);
  for (const i of order) { const {two} = tasksFor(spots, i, order); assert.equal(two.length, 2); assert.notEqual(two[0], two[1]); }
});

test('the places in the address: found again on a moved map, nonsense ignored', async () => {
  const site = await town('meran'), stops = [3, 0, 5], text = packStops(site.spots, stops); assert.match(text, /^[-\d._]+$/); assert.equal(encodeURIComponent(text), text);
  assert.deepEqual(readStops(site.spots, text), {stops, lost: 0});
  const near = unpackSite(moveSite(packSite(site), site.E + .6, site.N - .7)); assert.deepEqual(readStops(near.spots, text), {stops, lost: 0});
  assert.deepEqual(readStops(site.spots, text + '_9000.9000'), {stops, lost: 1});
  for (const bad of ['', null, 'kurz', 'lang', '1', '1.2_', '<b>', '1.2;3.4', '1e9.2', Array(60).fill('1.2').join('_')]) assert.equal(readStops(site.spots, bad), null, String(bad));
  assert.equal(withWish('a.html?x=1', text), 'a.html?x=1&runde=' + text); assert.equal(withWish('a.html', 'kurz'), 'a.html?runde=kurz'); assert.equal(withWish('a.html', ''), 'a.html');
});

test('ticking, keeping, sharing and going back', async () => {
  kept.clear(); const site = await town('meran'), w = new Walks(site); assert.equal(w.kind, 'long'); assert.equal(w.wish, ''); const suggested = w.long.stops, out = suggested[1];
  w.toggle(out); assert.equal(w.kind, 'own'); assert.deepEqual([...w.route.stops].sort(), suggested.filter(i => i !== out).sort()); assert.equal(kept.size, 1);
  const other = site.spots.findIndex((_, i) => !suggested.includes(i) && w.can(i)); w.toggle(other); assert.ok(w.own.stops.includes(other)); const mine = w.own.stops;
  // opened again on this device, and with the link on another one, which keeps nothing
  assert.deepEqual(new Walks(site).route.stops, mine); assert.equal(new Walks(site, 'kurz').kind, 'short'); const long = new Walks(site, 'lang'); assert.equal(long.kind, 'long'); assert.equal(long.wish, 'lang'); assert.ok(long.own);
  const link = w.wish; kept.clear(); const there = new Walks(site, link); assert.deepEqual(there.route, w.route); assert.equal(there.wish, link); assert.equal(kept.size, 0);
  // the same places as suggested are the suggested walk again
  w.toggle(other); w.toggle(out); assert.equal(w.kind, 'long'); assert.equal(w.own, null); assert.equal(kept.size, 0);
  // the last place stays
  for (const i of suggested.slice(1)) w.toggle(i); assert.deepEqual(w.route.stops, [suggested[0]]); assert.equal(w.can(suggested[0]), false); w.toggle(suggested[0]); assert.equal(w.route.stops.length, 1);
  w.reset(); assert.equal(w.kind, 'long'); assert.equal(kept.size, 0);
  // a link with only unknown places falls back to the suggestion and says so
  const lost = new Walks(site, '9000.9000'); assert.equal(lost.kind, 'long'); assert.equal(lost.lost, 1); assert.ok(lost.editor().includes('nicht gibt: 1'));
  // events from the page
  const on = (type, sel, data = {}) => ({type, target: {closest: s => s === sel ? data : null}}); assert.equal(handle(w, on('click', '[data-walk-kind]', {dataset: {walkKind: 'short'}})), true); assert.equal(w.kind, 'short');
  assert.equal(handle(w, on('change', '.stops input', {value: String(other)})), true); assert.equal(w.kind, 'own'); assert.equal(handle(w, on('click', '[data-stops-reset]')), true); assert.equal(w.kind, 'long'); assert.equal(handle(w, on('click', '.x')), false); assert.equal(handle(null, on('click', '.x')), false);
  // without storage it still works
  const keep = globalThis.localStorage; globalThis.localStorage = {getItem() { throw Error('no'); }, setItem() { throw Error('no'); }, removeItem() { throw Error('no'); }}; try { const p = new Walks(site); p.toggle(out); assert.equal(p.kind, 'own'); p.reset(); } finally { globalThis.localStorage = keep; }
});

test('on paper: the own walk, its list, and the link to the 3D map', async () => {
  kept.clear(); const site = await town('meran'), stops = [0, 2, site.spots.length - 1], text = packStops(site.spots, stops), html = walkSheet({site, name: 'Meran', look: 'welt.html?ort=meran&heute=1', wish: text});
  assert.equal(html.match(/class="stop"/g).length, 3); assert.equal(html.match(/<input type="checkbox"/g).length, site.spots.length); assert.equal(html.match(/ checked/g).length, 3); assert.ok(!html.includes('stop versus'), 'one alone cannot be compared'); assert.equal(html.match(/class="measure"/g).length, 1);
  assert.ok(html.includes('data-stops-reset') && html.includes('Eigene, ') && html.includes('heute=1&amp;runde=') && !/undefined|NaN|\[object/.test(html)); for (const cls of ['stops noprint', 'lengths noprint']) assert.ok(html.includes(cls), cls);
  const plain = walkSheet({site, name: 'Meran', look: 'welt.html?ort=meran'}); assert.ok(!plain.includes('data-stops-reset') && !plain.includes('runde=') && plain.includes('data-stops-link'));
});
