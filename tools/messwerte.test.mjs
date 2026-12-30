// What a group measures on the walk: typing it in, keeping it, comparing it, and
// carrying it into an answer and the plan without turning numbers into wishes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {FIELDS, FEEL, NOTE_MAX, parse, noteAt, keepNote, notesAround, numbers, headline, inWords, gaps, reversed, forAnswer, splitAnswer, typed} from '../js/messwerte.js';
import {setLang} from '../js/texts.js';
import {attachSpots} from '../js/entdecken.js';
import {unpackSite} from '../js/geo.js';
import {spotName, toCompare} from '../js/aufgaben.js';
import {synthesizeFromAnswers} from '../js/sofortplan.js';
import {buildUserMessage} from '../js/prompt.js';
import {cleanEntry, personal} from '../js/questions.js';

const box = new Map();
globalThis.localStorage = {getItem: k => box.has(k) ? box.get(k) : null, setItem: (k, v) => { box.set(k, String(v)); }, removeItem: k => box.delete(k)};
const LANGS = ['de', 'it', 'en'], inEach = fn => { globalThis.document = {documentElement: {}}; try { for (const l of LANGS) { setLang(l); fn(l); } setLang('de'); } finally { delete globalThis.document; } };
const site = {E: 680000, N: 5170000}, hot = {k: 'hot', x: 120, z: 80}, cool = {k: 'cool', x: -60, z: 200};

test('typing: commas, units, words, and nothing that cannot be true', () => {
  for (const [field, text, want] of [['air', '24,5', 24.5], ['air', ' 24.5 °C ', 24.5], ['air', '-3', -3], ['air', '−3', -3], ['air', '', null], ['ground', 'Heiß', 'w3'], ['ground', 'tiepido', 'w1'], ['ground', '48', 48], ['shade', '0', 0], ['shade', '10', 10],
    ['air', 'heiß', undefined], ['air', '245', undefined], ['shade', '11', undefined], ['shade', '-1', undefined], ['hard', 'viel', undefined], ['air', '24,5,1', undefined], ['ground', '1e1', undefined]]) assert.equal(parse(field, text), want, `${field}: ${text}`);
  inEach(l => { for (const v of [24.5, -3, 0]) assert.equal(parse('air', typed(v)), v, l); FEEL.forEach((_, i) => assert.equal(parse('ground', typed('w' + i)), 'w' + i, l)); });
});

test('keeping: found again on a class map with another centre, replaced, forgotten, never broken by old data', () => {
  box.clear(); assert.equal(noteAt(site, hot), null);
  assert.ok(keepNote(site, hot, 'Parkplatz', {air: 31, ground: 48, shade: 1, hard: 9, note: '  Kein   Baum '}));
  assert.deepEqual((({air, ground, shade, hard, note}) => ({air, ground, shade, hard, note}))(noteAt(site, hot)), {air: 31, ground: 48, shade: 1, hard: 9, note: 'Kein Baum'});
  const moved = {E: site.E + 400, N: site.N - 250}, there = notesAround(moved)[0];
  assert.deepEqual([there.x, there.z], [120 - 400, 80 - 250]); assert.ok(noteAt(moved, {k: 'hot', x: -280, z: -170}));
  assert.equal(noteAt(site, {...hot, k: 'cool'}), null); assert.equal(notesAround({E: site.E + 9000, N: site.N}).length, 0); assert.equal(notesAround({}).length, 0);
  keepNote(site, hot, 'Parkplatz', {ground: 50}); assert.equal(notesAround(site).length, 1); assert.equal(noteAt(site, hot).air, undefined);
  keepNote(site, hot, 'Parkplatz', {}); assert.equal(notesAround(site).length, 0);
  keepNote(site, hot, 'x', {ground: 900, shade: 'w1', note: 'a'.repeat(400)}); const e = noteAt(site, hot); assert.equal(e.ground, undefined); assert.equal(e.shade, undefined); assert.equal(e.note.length, NOTE_MAX);
  for (const bad of ['{', 'null', '{"a":1}', '[1,null,{"k":"hot"}]']) { box.set('zk-messung', bad); assert.deepEqual(notesAround(site), []); assert.ok(keepNote(site, hot, 'P', {air: 20})); assert.equal(notesAround(site).length, 1); }
  const works = localStorage.setItem; localStorage.setItem = () => { throw new Error('full'); }; assert.equal(keepNote(site, hot, 'P', {air: 1}), false); localStorage.setItem = works;
});

test('comparing: only numbers, and it says so when the map guessed wrong', () => {
  assert.deepEqual(gaps({ground: 48, air: 31}, {ground: 27.5, air: 31}), [{f: 'ground', d: 20.5}, {f: 'air', d: 0}]);
  assert.deepEqual(gaps({ground: 'w3', air: 31}, {ground: 20}), []); assert.deepEqual(gaps(null, {air: 3}), []);
  assert.ok(reversed({ground: 20}, {ground: 25})); assert.ok(!reversed({ground: 25}, {ground: 20})); assert.ok(!reversed({}, {}));
  assert.equal(headline({air: 31, ground: 48}), 'Boden 48 °C'); assert.equal(headline({air: 31}), 'Luft 31 °C'); assert.equal(headline({note: 'x'}), ''); assert.equal(headline({ground: 'w3'}), 'Boden heiß');
});

test('words: three languages, short enough for the workshop, and out of an answer again', () => {
  const long = {n: 'Parkplatz [Bahnhof]: Süd', air: -28.5, ground: -28.5, shade: 10, hard: 10, note: 'a'.repeat(NOTE_MAX)};
  inEach(l => {
    for (const f of Object.values(FIELDS)) assert.ok(f.name[l] && f.ask[l]);
    assert.ok(inWords(long).length <= 170, `${l}: ${inWords(long).length}`); assert.ok(!personal(forAnswer(long)), l);
    const {text, found} = splitAnswer('Wir pflanzen Bäume. ' + forAnswer(long)); assert.equal(text, 'Wir pflanzen Bäume.'); assert.equal(found.length, 1); assert.equal(found[0].n, 'Parkplatz Bahnhof Süd'); assert.equal(found[0].what, `${numbers(long)}. ${long.note}.`);
  });
  assert.equal(forAnswer({n: 'Baum', note: 'Er [ist] hohl'}), '[Notiert, Baum: Er ist hohl.]'); assert.equal(splitAnswer('[Notiert, Baum: Er ist hohl.]').text, 'Er ist hohl.'); assert.equal(splitAnswer('Schön! [Notiert, Baum: Er ist hohl.]').text, 'Schön!'); assert.equal(splitAnswer('[Gemessen, Platz: Luft 3 °C.]').text, ''); assert.deepEqual(splitAnswer('[so], ein Text  hier'), {text: '[so], ein Text  hier', found: []});
});

test('the plan: numbers become the reason for a strategy and never a wish', async () => {
  const s = await attachSpots(unpackSite(JSON.parse(await readFile(new URL('../demo/meran-site.json', import.meta.url), 'utf8')))), spot = s.spots.find(q => q.k === 'hot'), at = {x: spot.x, z: spot.z, n: spotName(spot)};
  assert.ok(s.spots.filter(toCompare).length === 2);
  const took = forAnswer({n: spotName(spot), air: 31, ground: 48, shade: 1, hard: 9, note: 'Kein Baum, viele Autos'}), kid = (answers, spots = {}) => cleanEntry({nick: 'Fuchs', answers, spots});
  const plain = {love: 'Ich mag die Passer.', strategy: 'Wir besuchen alte Nachbarn.', message: 'Hört uns zu.'}, more = {...plain, love: `${took} ${plain.love}`, strategy: `${plain.strategy} ${took}`};
  const without = synthesizeFromAnswers([kid(plain)], s, {name: 'Meran'}, 'de').plan, withIt = synthesizeFromAnswers([kid(more)], s, {name: 'Meran'}, 'de').plan;
  assert.deepEqual(withIt.places, without.places); assert.deepEqual(withIt.changes, without.changes); assert.deepEqual(withIt.agreements, without.agreements);
  assert.equal(withIt.strategies[0].text, without.strategies[0].text); assert.equal(withIt.strategies[0].problem, 'Gemessen: Luft 31 °C, Boden 48 °C, Schatten 1 von 10, Asphalt oder Stein 9 von 10. Kein Baum, viele Autos.');
  // the observation written at the same place counts too
  const pinned = synthesizeFromAnswers([kid({bother: `Kein Baum weit und breit. ${took}`, strategy: 'Wir pflanzen Bäume.'}, {bother: at, strategy: at})], s, {name: 'Meran'}, 'de').plan.strategies[0].problem;
  assert.match(pinned, /^Gemessen: Luft 31 °C.*viele Autos\. Kein Baum weit und breit\.$/);
  // an answer that is only a measurement breaks nothing
  assert.ok(synthesizeFromAnswers([kid({bother: took}), kid(plain)], s, {name: 'Meran'}, 'de').plan);
  const said = buildUserMessage({place: {name: 'Meran', realMap: true}, lang: 'de', questions: ['bother', 'strategy']}, [kid({strategy: more.strategy}, {strategy: at})], s);
  assert.ok(said.includes('Boden 48 °C')); assert.match(said, /marked on the map: h\d+/);
});
