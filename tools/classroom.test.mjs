import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DEMOS, DISTRICTS, demoFor, loadLiveSite} from '../js/orte.js';
import {loadStudyArea, inStudyArea, loadDem} from '../js/terrain.js';
import {findTowns, focusedSpot, placeLinks, sheetLink, startsToday} from '../js/ortswahl.js';
import {catalog, checkSite, nameSpots, unpackSite} from '../js/geo.js';
import {attachSpots} from '../js/entdecken.js';
import {walkFor} from '../js/runde.js';
import {decisionSheet, walkMap, walkSheet} from '../js/arbeitsblatt.js';
import {walkStart, x} from '../js/aufgaben.js';
import {checkPlan, giveVoices, THEMES} from '../js/plan.js';
import {flowFor, cleanEntry, usableAnswers} from '../js/questions.js';
import {synthesizeFromAnswers} from '../js/sofortplan.js';
import {packWorld, readWorld, translatePlan} from '../js/teilen.js';
import {encodeCustom, decodeCustom, mergeIdeas, localStrategy, MAX_IDEAS} from '../js/ideen.js';
import {TOPICS, countIdeas} from '../js/werkstatt.js';
import '../js/texts-klasse.js';

const json = async file => JSON.parse(await readFile(new URL('../' + file, import.meta.url), 'utf8'));
const towns = (await json('data/gemeinden.json')).map(m => ({...m, demo: demoFor(m.id)?.id}));
const siteAt = async town => attachSpots(unpackSite(await json(DEMOS[town].siteUrl)));
const query = str => new URL(str, 'https://example.test/').searchParams;

test('direct links stay within the province and check its boundary without downloading the terrain', async t => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async file => {
    requests.push(file);
    return new Response(await readFile(new URL('../' + file, import.meta.url)));
  });
  const area = await loadStudyArea();
  for (const d of Object.values(DEMOS)) assert.ok(inStudyArea(area, d.E, d.N), d.id);
  // Points inside the rectangular extent but beyond the provincial boundary.
  for (const [e, n] of [[685000, 5215000], [663000, 5116000], [604020, 5223900]]) {
    assert.equal(inStudyArea(area, e, n), false);
    assert.equal(await loadLiveSite(e, n), null);
  }
  assert.deepEqual(requests, ['data/grid.json', 'data/inside.bin']);
  const dem = await loadDem({withInside: true});
  assert.equal(dem.inside, area.inside);
  assert.equal(dem.h.length, dem.width * dem.height);
  assert.deepEqual(requests, ['data/grid.json', 'data/inside.bin', 'data/dem.bin']);
});

test('all 116 municipalities have one distinct map, an example and a walk with real stops', async t => {
  assert.equal(towns.length, 116);
  assert.equal(new Set(towns.map(m => m.demo)).size, 116);
  assert.equal(Object.keys(DISTRICTS).length, 8);
  let stopCount = 0, places = 0, trees = 0;
  for (const m of towns) {
    const d = DEMOS[m.demo];
    assert.equal(d?.g, m.g, m.id);
    const site = await siteAt(d.id);
    assert.equal(checkSite(site), null, m.id);
    assert.ok(Math.hypot(site.E - d.E, site.N - d.N) < 1, m.id);
    const world = await json(d.worldUrl);
    assert.equal(world.siteUrl, d.siteUrl, m.id);
    assert.deepEqual(checkPlan(world.plan).errors, [], m.id);
    const marks = site.spots;
    assert.ok(marks?.length && marks.every(q => q.l === 's' || q.l === 'o'), m.id);
    const origin = walkStart(site);
    assert.equal(origin.icon, site.school?.n?.trim() ? 'school' : 'flag', m.id);
    const route = walkFor(site);
    assert.ok(route?.stops.length >= 3 && route.stops.every(i => marks[i]?.n), m.id);
    assert.equal(new Set(route.stops).size, route.stops.length);
    assert.ok(Math.hypot(route.line[0] - route.line.at(-2), route.line[1] - route.line.at(-1)) < 40, m.id);
    const links = placeLinks({...d, name: m.de}, d.id);
    assert.equal(query(links.today).get('ort'), d.id);
    for (const key of ['project', 'walk', 'strategy']) {
      assert.equal(Number(query(links[key]).get('E')), site.E);
      assert.equal(Number(query(links[key]).get('N')), site.N);
    }
    const pinned = nameSpots([{spots: {...marks}}], site)[0].spots;
    for (const [i, mark] of marks.entries()) assert.equal(pinned[i].at?.id, 'h' + (i + 1), d.id + ' ' + mark.n);
    places += marks.length;
    trees += marks.filter(q => q.k === 'tree').length;
    stopCount += route.stops.length;
  }
  t.diagnostic(`${places} discoveries including ${trees} tree entries, ${stopCount} stops`);
});

test('fieldwork identifies the map start independently of the example class', async () => {
  for (const [id, label, icon] of [['tirol', 'Start', 'flag'], ['aldein', 'Schule', 'school']]) {
    const site = await siteAt(id), origin = walkStart(site);
    assert.equal(origin.label, label);
    assert.equal(origin.icon, icon);
    assert.ok(walkMap(site, walkFor(site)).includes('>' + label + '</text>'));
    const distance = x(origin.distance, {m: 380});
    assert.ok(distance.includes('380 m Luftlinie') && distance.includes(label));
  }
  assert.equal(walkStart({school: {n: ' '}}).label, 'Start');
  assert.equal(walkStart({school: {n: '  Schulhaus  '}}).name, 'Schulhaus');
});

test('multilingual search and explicit map centres, including the South Tyrolean town of Tirol', () => {
  for (const [term, id] of [['Bressanone', 'brixen'], ['merano', 'meran'], ['Urtijëi', 'urtijei'],
    ['Urtijei', 'urtijei'], ['Bozen', 'bozen'], ['Tirolo', 'tirol'], ['strobl', undefined], ['Innsbruck', undefined]]) {
    assert.equal(findTowns(towns, term)[0]?.demo, id, term);
  }
  assert.equal(findTowns(towns, 'Merano', 'pustertal').length, 0);
  const c = DEMOS.aldein, links = placeLinks({...c, name: 'A & B', E: c.E + 375, school: 'School'}, c.id);
  assert.equal(query(links.today).get('ort'), null);
  assert.equal(query(links.today).get('name'), 'A & B');
  assert.equal(query(links.today).get('E'), String(c.E + 375));
  assert.equal(query(links.example).get('auto'), '1');
});

test('a visit begins with fieldwork while a completed class project opens its result', () => {
  for (const q of ['', 'ort=meran', 'E=681084&N=5137705', 'ort=aldein&heute=1', 'lokal=1&heute=1']) {
    assert.ok(startsToday(new URLSearchParams(q)), q);
  }
  for (const q of ['auto=1','zukunft=1','k=ABCD','klasse=abcd','datei=1','lokal=1','intro=1']) {
    assert.ok(!startsToday(new URLSearchParams(q)), q);
  }
  for (const h of ['#plan=jabc', '#ideen=abc', '#plan=zabc&ideen=foo']) assert.ok(!startsToday(new URLSearchParams(), h));
});

test('worksheets and place links preserve location but never forward a draft or teacher key', () => {
  const params = new URLSearchParams('E=681084&N=5137705&name=Aldein&blatt=runde&answer=secret&key=secret');
  assert.equal(sheetLink(params, 'strategie'), 'unterricht.html?E=681084&N=5137705&name=Aldein&blatt=strategie');
  params.set('lokal', '1');
  assert.equal(sheetLink(params, 'beschluss'), 'unterricht.html?lokal=1&blatt=beschluss');
  params.set('k', 'ABCD');
  assert.equal(sheetLink(params), 'unterricht.html?k=ABCD');
  const spots = [{x: 457, z: -111}];
  for (const [p, i] of [['457,-111',0], ['458,-111',-1], ['0,0',-1], ['x',-1], ['',-1]]) {
    assert.equal(focusedSpot(spots, new URLSearchParams({blick:p})), i);
  }
  const decision = decisionSheet('A & B', ['<b>Our experiment</b>']);
  assert.ok(decision.includes('A &amp; B') && decision.includes('&lt;b&gt;Our experiment'));
  assert.equal(decision.match(/data-answer=/g).length, 6);
  assert.ok(walkSheet({fail:true}).includes('field-sketch'));
});

test('all standard sets move from observation to action, care, participation and AI', () => {
  for (const questions of ['mini','short','long']) {
    const keys = flowFor({questions}).filter(s => s.q).map(s => s.q.id);
    assert.ok(keys.indexOf('love') < keys.indexOf('strategy'));
    for (const id of ['love','strategy','care','decide','ai']) assert.ok(keys.includes(id), id);
  }
  assert.deepEqual(cleanEntry({answers:{love:'  ', strategy:'We help'}, spots:{love:{x:1,z:2}, strategy:{x:1,z:2,n:'private'}}}),
    {answers:{strategy:'We help'},spots:{strategy:{x:1,z:2}}});
});

test('every visible strategy in a large class gets a speaker, even at the same landmark', async () => {
  const site = await siteAt('aldein'), {x,z} = site.spots[0], place = {name:'Aldein', E:site.E, N:site.N, realMap:true};
  const answers = Array.from({length: 32}, (_,i) => ({nick:'🦊 Fox ' + (i+1),
    answers:{bother:'Our observation ' + i, strategy:'We map shade together with group ' + i},
    spots:{bother:{x,z},strategy:{x,z}}}));
  answers[0].off = ['bother'];
  answers[1].spots.bother = site.spots[1];
  answers.push({...answers[3], nick:'hidden pupil', hidden:true}, {...answers[2], nick:'hidden strategy', off:['strategy']});
  assert.equal(usableAnswers(answers).filter(a => a.answers.strategy).length, 32);
  const bundle = synthesizeFromAnswers(answers, site, place, 'en');
  assert.equal(bundle.plan.strategies.length, 32);
  assert.ok(bundle.plan.strategies.every(s => s.anchor === 'h1'));
  assert.equal(bundle.plan.strategies[2].problem, 'Our observation 2');
  assert.ok(!bundle.plan.strategies[0].problem.includes('Our observation'));
  assert.ok(!bundle.plan.strategies[1].problem.includes('Our observation'));
  assert.ok(!JSON.stringify(bundle.plan).includes('hidden pupil'));
  const world = giveVoices(bundle.plan);
  assert.equal([...world.places,...world.changes].filter(p => p.strategy).length,32);
  const shared = await readWorld(await packWorld(bundle, catalog(site)));
  const restored = translatePlan(shared.plan, shared.refs, catalog(site));
  assert.equal(restored.strategies.filter(s => s.anchor === 'h1').length,32);
  const simple = giveVoices(synthesizeFromAnswers(answers, null, {}, 'en').plan);
  assert.equal(simple.places.filter(p => p.strategy).length,32);
});

test('local ideas survive shared links, including older links without a speech bubble', () => {
  const base = {id:'fox', type:'voice', x:9,z:7,theme:'democracy',name:'Piazza',why:'Shall we vote?'};
  const item = {...base,strategy:localStrategy(base.id,base.name,'Lacked a say',base.why)};
  const old = {...base,id:'tree',type:'park',theme:'nature',name:'Bäume & café'};
  const decoded = decodeCustom(encodeCustom([item,old]));
  assert.equal(decoded.length,2);
  assert.equal(decoded[0].strategy.text,base.why);
  assert.equal(decoded[1].name,old.name);
  assert.equal(mergeIdeas([item,old],decoded).length,2);
  assert.deepEqual(decodeCustom('not-a-link'),[]);
  assert.equal(mergeIdeas(Array.from({length:60},(_,x)=>({...old,x})),[]).length,MAX_IDEAS);
  assert.deepEqual(TOPICS.flatMap(q=>q[2]).sort(),[...THEMES].sort());
  const counts=countIdeas([{p:old},{p:item}], [{topic:'ai'}, {topic:'decisions'}]);
  assert.deepEqual([counts.nature, counts.decisions, counts.ai, counts.energy],[1,2,1,0]);
});

test('the example towns only propose what could really be built', async () => {
  for (const {id, worldUrl} of Object.values(DEMOS)) {
    const {plan} = JSON.parse(await readFile(new URL('../' + worldUrl, import.meta.url), 'utf8'));
    for (const p of plan.places) {
      assert.ok(!p.wild && p.theme !== 'fantasy', `${id}: ${p.name}`);
      if (id === 'meran' && p.id === 'p2') {
        assert.equal(p.type, 'custom');
        assert.equal(p.shape, 'dome');
        assert.equal(p.anchor, 'a2');
        assert.ok(p.parts.some(part => part.material === 'water'));
        assert.ok(p.parts.some(part => part.form === 'ellipsoid' && part.repeat === 12));
      } else if (p.type === 'custom') {
        assert.equal(p.shape, 'bridge', `${id}: ${p.name}`);
        assert.ok(!p.parts?.length, `${id}: ${p.name}`);
      }
    }
  }
});
