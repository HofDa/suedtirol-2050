import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {galleryEntry, bestIdeas, byPlace, apart, worldCard, stations} from '../js/klassenwelten.js';
import {checkPlan} from '../js/plan.js';

const {plan} = checkPlan(JSON.parse(await readFile(new URL('../demo/meran-welt.json', import.meta.url))).plan);
const cls = {title: '2B', lang: 'de', place: {name: 'Meran', E: 665312.4, N: 5170187.9, region: 'Schulstraße 3', terrainHint: 'x'}, answers: [{nick: '🦊 Fuchs 1', answers: {love: 'geheim'}}, {nick: '🐻 Bär 2', answers: {}}]};
const t = (key, v = {}) => key + (v.n ?? '');

test('the public list names place, class, title and ideas, never answers or an exact position', () => {
  const e = galleryEntry('abcd12', cls, plan, {image: true, date: '2027-01-02T10:00:00.000Z'});
  assert.deepEqual([e.name, e.town, e.group, e.children, e.E, e.N, e.image], ['Meran: 2B', 'Meran', '2B', 2, 665300, 5170200, true]);
  assert.equal(e.ideas, plan.places.length + plan.changes.length + plan.strategies.length);
  assert.ok(!/geheim|Fuchs|Schulstraße/.test(JSON.stringify(e)));
  assert.equal(e.best[0], 'Regenblume am Thermenplatz', 'an invention of their own comes first');
  assert.ok(e.best.length === 3 && new Set(e.best).size === 3 && bestIdeas(plan, 1).length === 1);
  const free = galleryEntry('abcd12', {...cls, title: '', place: {name: 'Irgendwo'}}, plan, {date: ''});
  assert.ok(!('E' in free) && !('image' in free) && free.name === 'Irgendwo');
});

test('the exhibition gives every child a room before anyone gets a second one', () => {
  const {rooms, rest} = stations(plan), all = [...rooms, ...rest];
  assert.ok(rooms.length === 8 && new Set(all).size === all.length);
  assert.equal(rooms[0].id, 'p2', 'an invention of their own comes first');
  assert.ok(all.every(p => p.contributors.length && !['landmark', 'voice'].includes(p.type)));
  const idea = (id, ...contributors) => ({id, type: 'park', contributors}), few = {places: [idea('a', 'x'), idea('b', 'x'), idea('c', 'y')], changes: [idea('d', 'z')], strategies: [], tour: []};
  assert.deepEqual([stations(few, 3).rooms.map(p => p.id), stations(few, 3).rest.map(p => p.id)], [['a', 'c', 'd'], ['b']]);
  assert.deepEqual(stations({places: [], changes: [], strategies: [], tour: []}), {rooms: [], rest: []});
});

test('classes of one place share a number, neighbours stay tappable', () => {
  const at = (id, town, E, N, date) => ({id, town, name: town, E, N, date});
  const groups = byPlace([at('a', 'Meran', 665000, 5170000, '2027-01'), at('b', 'Algund', 662500, 5171500, '2027-02'), at('c', 'Meran', 665400, 5170300, '2027-03'), {id: 'd', name: 'Ohne Karte'}]);
  assert.deepEqual(groups.map(g => [g.town, g.worlds.map(w => w.id).join('')]), [['Algund', 'b'], ['Meran', 'ca'], ['Ohne Karte', 'd']]);
  const near = apart([{x: 100, y: 100}, {x: 104, y: 100}, {x: 104, y: 100}, {x: 300, y: 5}], 34, 400, 300);
  for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) assert.ok(Math.hypot(near[i].x - near[j].x, near[i].y - near[j].y) > 33);
  assert.deepEqual(near[3], {x: 300, y: 17}, 'never beyond the edge of the map');
  assert.deepEqual(apart([{x: 50, y: 50}], 34), [{x: 50, y: 50}]);
});

test('a card escapes what a class wrote and leaves out what is missing', () => {
  const html = worldCard({id: 'abcd12', name: 'X', title: '<img src=x onerror=1>', lang: 'it', best: ['a & b'], children: 3}, t);
  assert.ok(html.includes('&lt;img') && html.includes('a &amp; b') && html.includes('welt.html?klasse=abcd12') && html.includes('lang="it"') && html.includes('ausstellung.html?klasse=abcd12'));
  assert.ok(!html.includes('<img') && !html.includes('gIdeas'));
  assert.match(worldCard({id: 'abcd12', title: 'X', image: true, date: '2027-01-02T10:00:00.000Z'}, t), /<img src="welten\/abcd12\.webp\?v=2027/);
});
