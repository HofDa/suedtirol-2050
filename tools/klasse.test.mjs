// The questionnaire from the questions to the world plan, and the classroom server.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir, writeFile, mkdir, mkdtemp, rm, rmdir} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CHAPTERS, QUESTIONS, SETS, OWN_IDS, questionsFor, answeredQuestions, flowFor, usableAnswers, cleanEntry, freeNick, factsFor} from '../js/questions.js';
import {PLAN_SCHEMA, checkPlan} from '../js/plan.js';
import {buildUserMessage} from '../js/prompt.js';
import {synthesizeFromAnswers} from '../js/sofortplan.js';
import {unpackSite, catalog, nameSpots, whatIsAt} from '../js/geo.js';
import {TILES} from '../js/entdecken-kacheln.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const json = async f => JSON.parse(await readFile(path.join(ROOT, f), 'utf8'));
const LANGS = ['de', 'it', 'en'];
const ids = list => list.map(q => q.id);

test('every question, station and fact is complete in three languages', () => {
  const full = (o, where) => LANGS.forEach(l => assert.ok(o?.[l]?.trim(), `${where} ${l}`));
  for (const q of QUESTIONS) {
    full(q.q, q.id); if (q.help) full(q.help, q.id); if (q.kid?.q) full(q.kid.q, q.id + ' kid');
    assert.ok(CHAPTERS.some(c => c.id === q.ch), q.id);
    assert.equal(new Set(LANGS.map(l => q.sparks[l].length)).size, 1, `${q.id}: same sparks everywhere`);
  }
  for (const c of CHAPTERS) { full(c.name, c.id); full(c.intro, c.id); for (const f of c.facts) { full(f.text, c.id); full(f.kid, c.id); assert.ok(f.src && f.url.startsWith('https://'), 'a source for every fact'); } }
});

test('saved answers depend on these ids: they may grow, never change', () => {
  const known = ['love', 'bother', 'climate', 'strategy', 'nature', 'energy', 'move', 'home', 'food', 'work', 'together', 'care', 'decide', 'dilemma', 'ai', 'data', 'morning', 'wild', 'start', 'message'];
  known.forEach(id => assert.ok(ids(QUESTIONS).includes(id), id)); assert.deepEqual(OWN_IDS, ['owna', 'ownb', 'ownc']);
});

test('each set asks about living together, deciding and AI as well as the climate', () => {
  for (const [name, set] of Object.entries(SETS)) for (const ch of ['climate', 'together', 'decide', 'ai']) assert.ok(set.some(q => q.ch === ch), `${name}: ${ch}`);
  assert.equal(SETS.mini.length, 6);
  assert.deepEqual(ids(questionsFor({questions: 'custom', pick: ['ai', 'love'], own: ['Und der Bahnhof?', ' ']})), ['love', 'ai', 'owna']);
  assert.deepEqual(ids(questionsFor({questions: 'custom', pick: []})), ids(questionsFor({questions: 'short'})), 'never an empty questionnaire');
  const flow = flowFor({questions: 'mini'}); assert.equal(flow.stations, 6); assert.ok(flow[0].chapter && flow[1].q);
  assert.ok(ids(answeredQuestions({questions: 'mini'}, [{answers: {food: 'Äpfel'}}])).includes('food'), 'answers survive a change of the set');
  assert.ok(factsFor(CHAPTERS.find(c => c.id === 'climate'), {place: {name: 'Hamburg'}}).every(f => f.st !== true), 'facts about South Tyrol only there');
});

test('hidden pupils and answers switched off never go further', () => {
  const list = [{nick: 'A 1', answers: {love: 'x', ai: 'geheim'}, off: ['ai'], spots: {ai: {x: 1, z: 1}}}, {nick: 'B 1', hidden: true, answers: {love: 'weg'}}, {nick: 'C 1', answers: {love: ' '}}];
  const use = usableAnswers(list); assert.deepEqual(use.map(a => a.nick), ['A 1']); assert.deepEqual(use[0].answers, {love: 'x'}); assert.deepEqual(use[0].spots, {});
  const msg = buildUserMessage({place: {name: 'Klausen', school: 'Mittelschule, 2B'}, questions: 'short', lang: 'de'}, list);
  assert.ok(msg.includes('[A 1] x') && !/geheim|weg|2B/.test(msg));
});

test('the brief measures from the town centre and names no school as the class’s own', async () => {
  const site = unpackSite(await json('demo/meran-site.json')); assert.ok(site.school?.n, 'this map knows a school at its centre');
  const msg = buildUserMessage({place: {name: 'Meran', realMap: true}, questions: 'short', lang: 'de'}, [{nick: 'A 1', answers: {love: 'x'}}], site);
  assert.ok(msg.includes('centre of the municipality') && !/at the school|from the school|The school:/.test(msg));
});

test('what a pupil sends is cleaned', () => {
  const e = cleanEntry({answers: {love: 'a'.repeat(5000), ai: 7, evil: 'x', wild: '  '}, spots: {love: {x: 12.4, z: -3.6}, ai: {x: 1, z: 1}, wild: {x: 1e9, z: 0}}});
  assert.equal(e.answers.love.length, 2000); assert.deepEqual(Object.keys(e.answers), ['love']); assert.deepEqual(e.spots, {love: {x: 12, z: -4}});
  assert.equal(freeNick('🦊 Fuchs 3', ['🦊 Fuchs 3', '🦊 Fuchs 1']), '🦊 Fuchs 2'); assert.equal(freeNick('🦊 Fuchs 3', []), '🦊 Fuchs 3');
});

test('the plan schema keeps to what structured outputs accept', () => {
  const walk = (s, at) => {
    if (s.type === 'object') { assert.equal(s.additionalProperties, false, at); assert.deepEqual([...s.required].sort(), Object.keys(s.properties).sort(), at); for (const [k, v] of Object.entries(s.properties)) walk(v, `${at}.${k}`); }
    if (s.items) walk(s.items, at + '[]');
    for (const k of ['minimum', 'maximum', 'minLength', 'maxLength', 'minItems', 'maxItems', 'nullable']) assert.ok(!(k in s), `${at}: ${k}`);
  };
  walk(PLAN_SCHEMA, 'plan');
});

test('all worlds that come with the app are still valid', async () => {
  const files = (await readdir(path.join(ROOT, 'demo'))).filter(f => /welt\.json$/.test(f)); assert.ok(files.length >= 1);
  for (const f of files) { const b = await json('demo/' + f); assert.deepEqual(checkPlan(b.plan).errors, [], f); }
});

test('the instant builder turns the examples into a fair world in each language', async () => {
  const site = unpackSite(await json('demo/site.json')), {sets} = await json('demo/beispiel-antworten.json');
  for (const l of LANGS) {
    const {plan} = synthesizeFromAnswers(sets[l], site, {name: 'Brixen', realMap: true, E: site.E, N: site.N}, l);
    const {errors, warnings} = checkPlan(plan); assert.deepEqual([errors, warnings], [[], []], l);
    for (const topic of ['together', 'decisions', 'ai']) assert.ok(plan.agreements.some(a => a.topic === topic), `${l}: ${topic}`);
    const nicks = new Set(sets[l].map(a => a.nick)), named = [...plan.places, ...plan.agreements, ...plan.strategies].flatMap(p => p.contributors);
    assert.ok(named.every(n => nicks.has(n)), l + ': only pupils who are there'); assert.equal(new Set(named).size, nicks.size, l + ': everyone is in it');
  }
});

test('the instant builder hears a no', () => {
  const place = {name: 'Dorf'}, types = a => synthesizeFromAnswers([{nick: 'A 1', answers: a}], null, place, 'de').plan.places.filter(p => p.contributors.length).map(p => p.type);
  assert.ok(types({energy: 'Windräder am Berg'}).includes('wind_turbine')); assert.ok(!types({energy: 'Keine Windräder am Berg'}).includes('wind_turbine'));
});

test('a mark on the map gets the name of what is there', async () => {
  const site = unpackSite(await json('demo/site.json')), cat = catalog(site), dom = cat.find(o => o.kind === 'landmark' && o.name);
  assert.equal(whatIsAt(site, cat, dom.x, dom.z).name, dom.name);
  const [a] = nameSpots([{nick: 'A 1', answers: {love: 'x'}, spots: {love: {x: dom.x, z: dom.z}}}], site); assert.equal(a.spots.love.at.id, dom.id);
});

test('the classroom server, from setting up to deleting', async t => {
  const store = await mkdtemp(path.join(tmpdir(), 'zk-')), PORT = 20000 + Math.floor(Math.random() * 20000);
  const srv = spawn(process.execPath, ['server.mjs', '--mock'], {cwd: ROOT, env: {PATH: process.env.PATH, HOME: store, PORT, ZK_STORE: store}, stdio: 'ignore'});
  t.after(async () => { srv.kill(); await rm(store, {recursive: true, force: true}); });
  const call = async (method, p, body, key) => { const r = await fetch(`http://127.0.0.1:${PORT}/api/${p}`, {method, headers: {'content-type': 'application/json', ...(key ? {'x-teacher-key': key} : {})}, body: body && JSON.stringify(body)}); return {s: r.status, ...await r.json()}; };
  for (let i = 0; ; i++) { try { await call('GET', 'health'); break; } catch (e) { if (i > 60) throw e; await new Promise(r => setTimeout(r, 80)); } }
  const health = await call('GET', 'health');
  assert.deepEqual([health.operator, health.lan, health.mock], [true, [], true]);
  const page = p => fetch(`http://127.0.0.1:${PORT}/${p}`).then(r => r.status);
  await mkdir(path.join(ROOT, 'eingang'), {recursive: true}); const secret = await mkdtemp(path.join(ROOT, 'eingang', 'test-')); await writeFile(path.join(secret, 'klasse.json'), '{}');
  t.after(async () => { await rm(secret, {recursive: true, force: true}); await rmdir(path.join(ROOT, 'eingang')).catch(() => {}); }); // the folder stays if classes are in it
  assert.equal(await page(`data/entdecken/${[...TILES][0]}.json`), 200, 'the places of today');
  assert.deepEqual([await page('welten/index.json'), await page(`eingang/${path.basename(secret)}/klasse.json`), await page(`./eingang%2F${path.basename(secret)}%2Fklasse.json`)], [200, 404, 404], 'answers sent in are not served');
  assert.deepEqual(await Promise.all(['server.mjs','tools/klasse.mjs','js/store.js','lehrer.html'].map(page)), [404,404,200,200]);
  const place = {name:'Klausen', school:'Private school name', E:696414.2, N:5168353.8, col:12, row:14, realMap:false};
  const {code, key} = await call('POST', 'classes', {place, lang: 'de', questions: 'custom', pick: ['love', 'nix'], own: ['a', 'b', 'c', 'd'], dictation: 'yes'});
  const c = await call('GET', 'classes/' + code); assert.deepEqual([c.pick, c.own, c.dictation, c.key], [['love'], ['a', 'b', 'c'], false, undefined]);
  assert.deepEqual(c.place, {name:'Klausen', region:'', terrain:null, realMap:false});
  assert.equal((await call('GET', 'classes/' + code, null, key)).place.school, place.school);
  const A = `classes/${code}/answers`, one = {cid: 'abc12345', nick: '🦊 Fuchs 1', answers: {love: 'Der Bach'}};
  const first = await call('POST', A, one); assert.equal(first.s, 201);
  assert.equal((await call('POST', A, {...one, answers: {love: 'Der Dorfplatz'}})).id, first.id, 'sent again: the same entry');
  assert.equal((await call('POST', A, {nick: '🦊 Fuchs 1', answers: {love: 'Die Ruhe'}})).nick, '🦊 Fuchs 2');
  assert.equal((await call('POST', A, {nick: 'x', answers: {}})).s, 400);
  assert.equal((await call('GET', A)).s, 403); assert.equal((await call('GET', A, null, 'falsch')).s, 403);
  await call('PATCH', `${A}/${first.id}`, {q: 'love', off: true}, key);
  const {answers} = await call('GET', A, null, key); assert.deepEqual([answers.length, answers[0].answers.love, answers[0].off], [2, 'Der Dorfplatz', ['love']]);
  assert.equal((await call('POST', `classes/${code}/import`, {answers: [{nick: 'Igel 1', answers: {ai: 'gar nicht'}, demo: true}]}, key)).added, 1);
  assert.equal((await call('POST', `classes/${code}/generate`, {})).s, 403);
  await call('POST', `classes/${code}/generate`, {}, key); let g; do { await new Promise(r => setTimeout(r, 150)); g = await call('GET', `classes/${code}/generate`, null, key); } while (g.state === 'running'); assert.equal(g.state, 'done');
  const w = await call('GET', `classes/${code}/plan`); assert.equal(w.answerCount, 2); assert.ok(!JSON.stringify(w.plan).includes('Fuchs 1'), 'the switched-off answer is not in the world');
  assert.deepEqual(w.place, c.place);
  const map = await json('demo/klausen-site.json');
  map.school = {n: place.school};
  const S = `classes/${code}/site`;
  assert.equal((await call('PUT', S, map, key)).s, 400, 'no map if the setting is off');
  assert.equal((await call('PUT', 'classes/'+code, {place:{...place,realMap:true}}, key)).s,400,'no private map centre');
  assert.equal((await call('PUT', 'classes/'+code, {place:{...place,E:map.E,N:map.N,realMap:true}}, key)).s,200);
  assert.equal((await call('PUT', S, map, key)).s,200);
  const shared = await call('GET', S);
  assert.deepEqual([shared.s,shared.E,shared.N,shared.school],[200,map.E,map.N,undefined]);
  assert.equal((await call('PUT', 'classes/'+code, {place}, key)).s,200);
  assert.equal((await call('GET', S)).s,404, 'old maps are withheld after switching off the map');
  assert.equal((await call('DELETE', 'classes/' + code)).s, 403); assert.equal((await call('DELETE', 'classes/' + code, null, key)).s, 200);
  assert.equal((await call('GET', 'classes/' + code)).s, 404); assert.deepEqual((await readdir(store)).filter(f => f.startsWith(code)), []);
});
