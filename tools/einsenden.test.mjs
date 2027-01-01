// A class sends its answers in, the project team puts a world online.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdtemp, rm, access} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {publicationStatus} from '../js/publication.js';
import {forTeam} from '../js/questions.js';
import {synthesizeFromAnswers} from '../js/sofortplan.js';
import {unpackSite} from '../js/geo.js';
import {DEMOS} from '../js/orte.js';
import {writeView, packCard, cardHref} from '../js/post.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const json = async f => JSON.parse(await readFile(f, 'utf8'));
const revision = '1234567890abcdef';
const sample = (await json(path.join(ROOT, 'demo/beispiel-antworten.json'))).sets.de;

test('the file for the team holds only what may go out', () => {
  const list = [{id: 'x', cid: 'y', at: 'z', nick: '🦊 Fuchs 1', answers: {love: 'Fluss', ai: 'geheim'}, off: ['ai'], spots: {}}, {nick: '🐻 Bär 1', hidden: true, answers: {love: 'weg'}}, {nick: '🦉 Eule 1', demo: true, answers: {love: 'Beispiel'}}];
  const f = forTeam({id: 'abcd1234'}, {place: {name: 'Klausen', school: 'Mittelschule, 2B'}, lang: 'de'}, list, {title: '2B'});
  assert.deepEqual(f.answers, [{nick: '🦊 Fuchs 1', answers: {love: 'Fluss'}, spots: {}}]);
  assert.ok(!/geheim|weg|Beispiel|Mittelschule|"cid"/.test(JSON.stringify(f)) && f.agreed && !f.list);
});

test('from the file to the website and off again', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'zk-team-')), id = 'abcd1234', at = f => path.join(dir, f), there = f => access(at(f)).then(() => true, () => false);
  const run = (...a) => new Promise(res => execFile('node', [path.join(ROOT, 'tools/klasse.mjs'), ...a], {env: {...process.env, ZK_ROOT: dir}}, (e, out, err) => res({code: e ? e.code : 0, out: out + err})));
  try {
    const {E, N} = DEMOS.klausen, place = {name: 'Klausen', E, N, realMap: true, region: 'South Tyrol (Alps)'};
    await writeFile(at('klasse.json'), JSON.stringify(forTeam({id}, {place, lang: 'de', age: '10-12', questions: 'long'}, [...sample, {nick: '🐸 Frosch 9', answers: {love: 'Ruf mich an: 0472 123 45 67'}}], {title: '2B', list: true})));
    const submission = {...await json(at('klasse.json')), revision};
    await writeFile(at('klasse.json'), JSON.stringify(submission));
    let r = await run('neu', at('klasse.json')); assert.equal(r.code, 1); assert.match(r.out, /Kontaktdaten/);
    submission.answers.pop();
    for (const change of [{agreed:false},{for:'backup'},{revision:undefined},{id:'index'}]) {
      await writeFile(at('klasse.json'), JSON.stringify({...submission,...change}));
      assert.equal((await run('neu', at('klasse.json'))).code, 1);
      assert.ok(!await there('eingang'), 'reject before processing');
    }
    await writeFile(at('klasse.json'), JSON.stringify(submission));
    r = await run('neu', at('klasse.json')); assert.equal(r.code, 0, r.out); assert.match(r.out, /Karte: \d{3,} Gebäude/);
    const release = () => run('online', id, '--reviewed', revision);
    const order = await readFile(at(`eingang/${id}/auftrag.md`), 'utf8'); assert.ok(order.includes(`[${sample[0].nick}]`) && order.includes('additionalProperties'));
    const plan = synthesizeFromAnswers(sample, unpackSite(await json(at(`eingang/${id}/karte.json`))), place, 'de').plan;
    assert.match(order, /"parts"/);
    const flower = (await json(path.join(ROOT, 'demo/meran-welt.json'))).plan.places.find(p => p.id === 'p2');
    plan.places.push({...flower, id: 'rainflower', anchor: null, contributors: [sample[0].nick]});
    const put = p => writeFile(at(`eingang/${id}/plan.json`), JSON.stringify(p));
    await put({...plan, summary: 'Schreib an kind@example.org', places: plan.places.map((p, i) => i ? p : {...p, contributors: ['👻 Niemand 1'], anchor: 'l999'})});
    r = await release(); assert.equal(r.code, 1); for (const x of [/Niemand 1, das Kind gibt es nicht/, /l999, das gibt es auf der Karte nicht/, /Kontaktdaten in summary/]) assert.match(r.out, x); assert.ok(!await there(`welten/${id}.json`), 'nothing published');
    await put(plan);
    assert.equal((await run('online',id)).code,1);
    assert.equal((await run('online',id,'--reviewed','0000000000000000')).code,1);
    r = await release(); assert.equal(r.code, 0, r.out); assert.ok(await there(`eingang/${id}/freigabe.json`));
    const world = await json(at(`welten/${id}.json`)); assert.equal(world.revision, revision); assert.equal(world.siteUrl, `welten/${id}-karte.json`); assert.ok(!('answers' in world) && !JSON.stringify(world).includes('Ruf mich an'));
    assert.deepEqual(world.plan.places.find(p => p.id === 'rainflower').parts, flower.parts.map(q => ({moves: [], ...q})));
    assert.deepEqual(world.plan.places.find(p => p.id === 'rainflower').motions, flower.motions);
    const [entry, ...others] = await json(at('welten/index.json'));
    assert.deepEqual([entry.id, entry.name, entry.group, entry.image, others.length], [id, 'Klausen: 2B', '2B', undefined, 0]);
    // a picture for the gallery is taken along, anything else is refused
    await writeFile(at(`eingang/${id}/bild.webp`), 'kein Bild'); r = await release(); assert.equal(r.code, 1); assert.match(r.out, /WebP/);
    await writeFile(at(`eingang/${id}/bild.webp`), Buffer.from('RIFF0000WEBPVP8 ')); r = await release(); assert.equal(r.code, 0, r.out);
    assert.ok(await there(`welten/${id}.webp`) && (await json(at('welten/index.json')))[0].image);
    // postcards for the exhibition: only complete links, and the picture only from this world
    const base = 'https://example.org/welt.html', view = writeView({eye: [1, 2, 3], at: [4, 5, 6], fov: 40, hour: 10.5, weather: 'sun'});
    const link = async (message, klasse) => cardHref({klasse, view, post: await packCard({to: 'Klasse 2A', from: '2B', town: 'Klausen', message, lang: 'de'})}, base), posts = (...links) => writeFile(at(`eingang/${id}/post.txt`), links.join('\n') + '\n');
    const good = await link('Bei uns blüht es.', id);
    await posts(good, good.slice(0, -30)); r = await release(); assert.equal(r.code, 1); assert.match(r.out, /Karte 2: Der Link ist unvollständig/);
    await posts(await link('Schreib an kind@example.org', id)); r = await release(); assert.equal(r.code, 1); assert.match(r.out, /Kontaktdaten in post\.txt/);
    await posts(good, await link('Hallo Klausen', 'other123')); r = await release(); assert.equal(r.code, 0, r.out); assert.match(r.out, /2 Postkarten/);
    assert.deepEqual((await json(at(`welten/${id}.json`))).posts.map(p => [p.message, p.view]), [['Bei uns blüht es.', view], ['Hallo Klausen', undefined]]);
    const lookup = file => json(at(file)).then(data => Response.json(data));
    assert.equal(await publicationStatus({id, revision}, lookup), 'ready');
    await writeFile(at('klasse.json'), JSON.stringify({...submission, agreed: false}));
    r = await run('neu', at('klasse.json')); assert.equal(r.code, 1);
    assert.ok(await there(`eingang/${id}/plan.json`), 'invalid import cannot overwrite previous work');
    const next = {...submission, list:false, revision:'0123456789abcdef'};
    next.settings.place = {name:'Example', E:E+88.1, N:N-65.4, col:35, row:42, school:'PRIVATE', realMap:false};
    await writeFile(at('klasse.json'),JSON.stringify(next));
    r = await run('neu', at('klasse.json')); assert.equal(r.code,0,r.out);
    for (const file of ['plan.json','post.txt','bild.webp','karte.json','freigabe.json'])
      assert.ok(!await there(`eingang/${id}/${file}`), file);
    await put(synthesizeFromAnswers(sample,null,{name:'Example'},'de').plan);
    r = await run('online',id,'--reviewed',next.revision); assert.equal(r.code,0,r.out);
    const unlisted = await json(at(`welten/${id}.json`));
    assert.deepEqual(unlisted.place,{name:'Example',region:'',terrain:null,realMap:false});
    assert.ok(!unlisted.posts && !unlisted.siteUrl && !await there(`welten/${id}-karte.json`));
    assert.deepEqual(await json(at('welten/index.json')),[]);
    r = await run('weg', id); assert.equal(r.code, 0); assert.ok(!await there(`welten/${id}.json`) && !await there(`welten/${id}-karte.json`) && !await there(`welten/${id}.webp`)); assert.deepEqual(await json(at('welten/index.json')), []);
    r = await run('neu', at('../nix.json')); assert.notEqual(r.code, 0);
  } finally { await rm(dir, {recursive: true, force: true}); }
});

test('only listed worlds are named on the start page, and each one is complete', async () => {
  for (const w of await json(path.join(ROOT, 'welten/index.json'))) { const b = await json(path.join(ROOT, `welten/${w.id}.json`)); assert.ok(b.plan && w.name, w.id); if (b.siteUrl) await access(path.join(ROOT, b.siteUrl)); }
});

test('publication checks distinguish missing, stale, unavailable and ready worlds', async () => {
  const request = {id: 'myclass', revision};
  const world = {revision, plan: {title: 'Meran'}};
  const status = fn => publicationStatus(request, fn);
  assert.equal(await status(() => new Response(null, {status: 404})), 'waiting');
  assert.equal(await status(() => Response.json({...world, revision: 'old'})), 'waiting');
  assert.equal(await status(() => { throw Error('offline'); }), 'offline');
  assert.equal(await status(() => new Response(null, {status: 503})), 'offline');
  assert.equal(await status(() => Response.json({...world, siteUrl: 'welten/myclass-karte.json'})), 'offline');
  assert.equal(await status(() => Response.json(world)), 'ready');
  assert.equal(await publicationStatus({...request, id: '../bad'}, () => Response.json(world)), 'offline');
});
