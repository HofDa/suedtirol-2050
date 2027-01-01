import {publicationStatus, validRevision} from '../js/publication.js';
import {attachSpots} from '../js/entdecken.js';
// From a class file to a world on the website. For the project team.
//   node tools/klasse.mjs neu <klasse-….json>   read the file, get the map, write the request for Claude
//   node tools/klasse.mjs online <id>           check eingang/<id>/plan.json and put the world into welten/
//   node tools/klasse.mjs weg <id>              take a world off the website
// Answers stay in eingang/, which git ignores: this repository is public.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {cleanEntry, freeNick, usableAnswers, answeredQuestions, personal, contactWarning} from '../js/questions.js';
import {buildManualPrompt} from '../js/prompt.js';
import {checkPlan} from '../js/plan.js';
import {moveSite, packSite, unpackSite, catalog} from '../js/geo.js';
import {publicCentre, publicPlace, isPublicPlace, movePins} from '../js/privacy.js';
import {galleryEntry} from '../js/klassenwelten.js';
import {cardFromLink} from '../js/post.js';

process.umask(0o077);
const ROOT = process.env.ZK_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), CODE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const IN = id => path.join(ROOT, 'eingang', id), OUT = path.join(ROOT, 'welten'), INDEX = path.join(OUT, 'index.json');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), write = (f, o) => { fs.mkdirSync(path.dirname(f), {recursive: true}); fs.writeFileSync(f, typeof o === 'string' ? o : JSON.stringify(o)); };
const str = (s, max) => typeof s === 'string' ? s.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : '';
const stop = why => { console.error('✗ ' + why); process.exit(1); };
const goodId = id => /^[a-z0-9]{4,20}$/.test(id || '') ? id : stop('Keine gültige Kennung: ' + id);
const index = () => fs.existsSync(INDEX) ? read(INDEX) : [];

async function mapFor(place) {
  const town = publicCentre(place);
  const site = moveSite(read(path.join(CODE, town.siteUrl)), town.E, town.N);
  // Public town features are fine. Never designate one school as the class's.
  delete site.school;
  return attachSpots(site);
}

async function neu(file) {
  const j = read(file); if (j.kind !== 'zukunft-klasse' || !j.settings?.place) stop('Das ist keine Klassendatei.');
  if (j.for !== 'team' || j.agreed !== true || !validRevision(j.revision)) stop('Bitte nur die bestätigte, versionierte Datei „Wünsche speichern“ verwenden. Keine private Sicherung.');
  const id = goodId(j.id), s = j.settings, p = s.place, nicks = [];
  if (id === 'index' || (id === 'merandemo' && process.env.ZK_TEAM_DEMO !== '1')) stop('Reservierte Kennung.');
  if (!Array.isArray(j.answers)) stop('Keine gültige Einsendung.');
  const answers = usableAnswers((j.answers || []).filter(a => !a.demo).map(a => { const nick = freeNick(str(a.nick, 40), nicks); nicks.push(nick); return {...cleanEntry(a), nick, hidden: a.hidden, off: a.off}; }));
  if (!answers.length) stop('In der Datei sind keine Antworten.');
  const place = publicPlace(p);
  for (const a of answers) a.spots = movePins(a.spots, p, place);
  const cls = {id, revision: j.revision, title: str(j.title, 60), list: j.list === true, agreed: true,
    lang: ['de', 'it', 'en'].includes(s.lang) ? s.lang : 'de', age: str(s.age, 20), questions: s.questions,
    pick: s.pick, own: (s.own || []).map(q => str(q, 240)).filter(Boolean).slice(0, 3), place};
  if (contactWarning(cls, answers, cls.title)) stop('Kontaktdaten gefunden. Bitte die Angaben prüfen und eine korrigierte Datei anfordern.');
  const site = place.realMap ? await mapFor(place) : null;
  // A new submission needs a fresh review of its plan and every attachment.
  for (const name of ['plan.json', 'post.txt', 'bild.webp', 'karte.json', 'freigabe.json']) {
    const prior = path.join(IN(id), name);
    if (fs.existsSync(prior)) fs.renameSync(prior, prior + '.' + Date.now() + '.archived');
  }
  if (site) write(path.join(IN(id), 'karte.json'), packSite(site));
  write(path.join(IN(id), 'klasse.json'), {...cls, answers});
  write(path.join(IN(id), 'auftrag.md'), buildManualPrompt(cls, answers, site));
  console.log(`✓ ${cls.place.name}${cls.title ? ` (${cls.title})` : ''}: ${answers.length} Kinder, ${answers.reduce((n, a) => n + Object.keys(a.answers).length, 0)} Antworten auf ${answeredQuestions(cls, answers).length} Fragen, Sprache ${cls.lang}`);
  console.log(site ? `  Karte: ${site.buildings.length} Gebäude, ${catalog(site).length} benannte Orte` : '  Ohne echte Karte');
  console.log('  Vor der Weitergabe den gesamten Auftrag und die Einwilligung prüfen. Freigabe für Version ' + cls.revision);
  console.log(`\n  Auftrag für Claude: eingang/${id}/auftrag.md\n  Antwort speichern:  eingang/${id}/plan.json\n  Danach:             node tools/klasse.mjs online ${id} --reviewed ${cls.revision}`);
}

// The picture for the gallery is optional. An older one of the same class goes away with it.
function gallery(id, from, listed) {
  const to = path.join(OUT, `${id}.webp`);
  if (!listed || !fs.existsSync(from)) { fs.rmSync(to, {force: true}); return false; }
  const pic = fs.readFileSync(from);
  if (pic.length > 600_000 || pic.toString('latin1', 0, 4) !== 'RIFF' || pic.toString('latin1', 8, 12) !== 'WEBP') stop('bild.webp: bitte ein WebP-Bild mit höchstens 600 KB');
  fs.mkdirSync(OUT, {recursive: true}); fs.writeFileSync(to, pic); return true;
}

// Cards for the exhibition are optional too: one link per line in post.txt. A
// picture can only be taken again for cards from this world.
async function cards(id, from) {
  const links = fs.existsSync(from) ? fs.readFileSync(from, 'utf8').split(/\s+/).filter(Boolean) : [], out = [];
  if (links.length > 12) stop('post.txt: höchstens 12 Karten');
  for (const [i, href] of links.entries()) {
    const {card, klasse, view} = await cardFromLink(href).catch(() => stop(`post.txt, Karte ${i + 1}: Der Link ist unvollständig.`));
    out.push({...card, ...(klasse === id && view ? {view} : {})});
  }
  return out;
}

async function online(id) {
  const f = n => path.join(IN(goodId(id)), n); if (!fs.existsSync(f('klasse.json'))) stop(`eingang/${id}/ fehlt. Zuerst: node tools/klasse.mjs neu <Datei>`);
  if (!fs.existsSync(f('plan.json'))) stop(`eingang/${id}/plan.json fehlt. Das ist die Antwort von Claude auf auftrag.md.`);
  const cls = read(f('klasse.json')), site = fs.existsSync(f('karte.json')) ? read(f('karte.json')) : null, {plan, errors, warnings} = checkPlan(fs.readFileSync(f('plan.json'), 'utf8'));
  if (!plan) stop('Der Plan passt nicht:\n  ' + errors.join('\n  '));
  if (id === 'merandemo' || id === 'index' || cls.id !== id || cls.agreed !== true || !validRevision(cls.revision))
    stop('Das Einverständnis der Schule fehlt. Bitte eine bestätigte Datei anfordern.');
  const preview = process.env.ZK_ROOT && path.resolve(ROOT) !== path.resolve(CODE) && process.env.ZK_TEAM_PREVIEW === cls.revision;
  const reviewed = process.argv[4] === '--reviewed' ? process.argv[5] : process.env.ZK_TEAM_REVIEWED;
  if (!preview && reviewed !== cls.revision) stop('Ort, Texte, Bild, Karten und Freigabe prüfen, dann --reviewed ' + cls.revision + ' angeben.');
  if (!isPublicPlace(cls.place) || Boolean(site) !== cls.place.realMap ||
      (site && (site.E !== cls.place.E || site.N !== cls.place.N || site.school?.n))) stop('Private Karte. Bitte die Klasse neu importieren.');
  if (contactWarning(cls, cls.answers, cls.title)) stop('Bitte Kontaktdaten entfernen und neu importieren.');
  const bad = [], nicks = new Set(cls.answers.map(a => a.nick)), ids = new Set(site ? catalog(unpackSite(site)).map(o => o.id) : []);
  const from = [...plan.places, ...plan.changes, ...plan.agreements, ...plan.first_steps, ...plan.strategies];
  for (const x of from) for (const n of x.contributors || []) if (!nicks.has(n)) bad.push(`„${x.name || x.title}“ nennt ${n}, das Kind gibt es nicht`);
  for (const v of plan.voices) if (!nicks.has(v.from)) bad.push(`Botschaft von ${v.from}, das Kind gibt es nicht`);
  for (const [what, a] of [...plan.places.map(x => [x.name, x.anchor]), ...plan.districts.map(x => [x.name, x.anchor]), ...plan.changes.map(x => [x.title, x.feature]), ...plan.strategies.map(x => [x.title, x.anchor])]) if (a && !ids.has(a)) bad.push(`„${what}“ steht bei ${a}, das gibt es auf der Karte nicht`);
  const posts = await cards(id, f('post.txt')), look = (o, at) => { if (typeof o === 'string') { if (personal(o)) bad.push(`Kontaktdaten in ${at}: ${o.slice(0, 100)}`); } else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) look(v, at ? `${at}.${k}` : k); };
  look(plan, ''); look(posts.map(({view, ...card}) => card), 'post.txt');
  if (bad.length) stop('Bitte im Plan ändern:\n  ' + bad.join('\n  '));
  const told = new Set([...from.flatMap(x => x.contributors || []), ...plan.voices.map(v => v.from)]), missing = [...nicks].filter(n => !told.has(n));
  const place = publicPlace(cls.place), world = path.join(OUT, `${id}.json`), again = fs.existsSync(world);
  fs.mkdirSync(OUT, {recursive:true});
  const image = gallery(id, f('bild.webp'), cls.list), rest = index().filter(w => w.id !== id);
  write(world, {revision: cls.revision, lang: cls.lang, place, ...(site ? {siteUrl: `welten/${id}-karte.json`} : {}), generatedAt: new Date().toISOString(), answerCount: cls.answers.length, plan, ...(posts.length ? {posts} : {})});
  if (site) write(path.join(OUT, `${id}-karte.json`), site);
  else fs.rmSync(path.join(OUT, `${id}-karte.json`), {force:true});
  if (cls.list) rest.push(galleryEntry(id, cls, plan, {image, date: new Date().toISOString()}));
  write(INDEX, JSON.stringify(rest.sort((a, b) => a.name.localeCompare(b.name)), null, 1) + '\n');
  if (!preview) write(f('freigabe.json'), {revision:cls.revision, reviewedAt:new Date().toISOString(), listed:cls.list, cards:posts.length});
  console.log(`✓ ${again ? 'Neu gebaut' : 'Fertig'}: „${plan.title}“, ${plan.places.length} Ideen, ${plan.changes.length} Veränderungen, ${plan.strategies.length} Strategien, ${posts.length ? `${posts.length} Postkarten, ` : ''}${cls.list ? `in der Galerie${image ? '' : ' (ohne Bild)'}` : 'nur über den Link zu finden'}`);
  for (const w of warnings) console.log('  ' + w);
  if (missing.length) console.log(`  ⚠ Ohne eigene Idee in der Welt: ${missing.join(', ')}`);
  if (cls.revision) console.log('  Nach dem Veröffentlichen Antwort vorbereiten: node tools/klasse.mjs antwort ' + id);
  console.log(`\n  Ansehen:  npm run mock, dann http://localhost:8790/welt.html?klasse=${id}\n  Nach dem Veröffentlichen: https://hofda.github.io/suedtirol-2050/welt.html?klasse=${id}`);
}

async function antwort(id) {
  const cls = read(path.join(IN(goodId(id)), 'klasse.json'));
  if (!cls.agreed || !validRevision(cls.revision)) stop('Keine bestätigte Version.');
  const base = 'https://hofda.github.io/suedtirol-2050/';
  const status = await publicationStatus({id, revision: cls.revision}, (file, options) => fetch(base + file, options));
  if (status !== 'ready') stop('Diese Version konnte online nicht bestätigt werden. Bitte später erneut versuchen.');
  const greeting = {
    de: 'Grüße aus dem Jahr 2050! Eure Welt ist online. Öffnet sie und wählt „Vergleichen“. Welche eurer Ideen erkennt ihr wieder?',
    it: 'Saluti dal 2050! Il vostro mondo è online. Apritelo e scegliete “Confronta”. Quali delle vostre idee riconoscete?',
    en: 'Greetings from 2050! Your world is online. Open it and choose “Compare”. Which of your ideas can you spot?'
  };
  console.log(greeting[cls.lang] + '\n\n' + base + 'welt.html?klasse=' + id);
}

function weg(id) {
  let n = 0; for (const f of [`${goodId(id)}.json`, `${id}-karte.json`, `${id}.webp`]) if (fs.existsSync(path.join(OUT, f))) { fs.rmSync(path.join(OUT, f)); n++; }
  write(INDEX, JSON.stringify(index().filter(w => w.id !== id), null, 1) + '\n');
  console.log(n ? `✓ ${id} ist aus welten/ entfernt. Nach dem Veröffentlichen ist die Seite weg, in der Git-Geschichte bleibt sie lesbar.` : `${id} war nicht in welten/.`);
}

const [what, arg] = process.argv.slice(2);
if (what === 'neu' && arg) await neu(arg); else if (what === 'online' && arg) await online(arg); else if (what === 'antwort' && arg) await antwort(arg); else if (what === 'weg' && arg) weg(arg);
else { console.log('node tools/klasse.mjs neu <Klassendatei> | online <Kennung> --reviewed <Version> | antwort <Kennung> | weg <Kennung>'); process.exit(what ? 1 : 0); }
