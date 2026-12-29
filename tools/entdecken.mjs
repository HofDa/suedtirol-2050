// Protected trees, other natural monuments and historic places of South Tyrol,
// for the discovery walk in the "today" view:
//
//   node tools/entdecken.mjs            downloads the official lists and writes data/entdecken/
//   node tools/entdecken.mjs <folder>   keeps the raw downloads there and uses them the next time
//
// Sources
//   South Tyrol: WFS geoservices1.civis.bz.it, "Baudenkmäler" and "Naturdenkmäler" (CC0)
//
// Left out on purpose: natural monuments whose protection was withdrawn, buildings that no longer stand,
// plain flats and houses known only by their address, stations of the cross, protection zones.
//
// Result: one small file per 10 x 10 km square, {s: [South Tyrol]}, each entry
//   [kind, name (de), name (it) or 0, E, N, species or 0, protected since or 0, dating or 0, number of the official page or 0]
// The dating is "1763", "~1500" (about) or "18c" (century).
import fs from 'node:fs';
import path from 'node:path';

const cache = process.argv[2] || null, out = new URL('../data/entdecken/', import.meta.url);
const WFS = 'https://geoservices1.civis.bz.it/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&outputFormat=application/json&srsName=EPSG:25832&typeNames=p_bz-';
const json = async u => { const r = await fetch(u, {headers: {'user-agent': 'generic-client'}}); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.json(); };
const wfs = async name => (await json(WFS + name)).features;
async function raw(name, get) {
  const f = cache && path.join(cache, name + '.json');
  if (f && fs.existsSync(f)) return JSON.parse(fs.readFileSync(f));
  const d = await get(); if (f) { fs.mkdirSync(cache, {recursive: true}); fs.writeFileSync(f, JSON.stringify(d)); }
  return d;
}
const [bzBau, bzPt, bzFl] = await Promise.all([
  raw('bz-bau', () => wfs('CulturalHeritage:HistoricalMonuments')), raw('bz-natp', () => wfs('TerritorialPlans:LandscapePlan-NaturalMonuments-Points')), raw('bz-natf', () => wfs('TerritorialPlans:LandscapePlan-NaturalMonuments-Polygons')),
]);

// ---------- geometry ----------
const area = r => { let s = 0; for (let i = 0, n = r.length; i < n; i++) { const [a, b] = r[i], [c, d] = r[(i + 1) % n]; s += a * d - c * b; } return s / 2; };
const inside = (r, x, y) => { let odd = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) odd = !odd; return odd; };
// a point that really lies in the ring: the centre of mass, or the middle of the widest cut through it
function middle(r) {
  const o = r[0]; let A = 0, x = 0, y = 0; for (let i = 0, n = r.length; i < n; i++) { const a = r[i][0] - o[0], b = r[i][1] - o[1], c = r[(i + 1) % n][0] - o[0], d = r[(i + 1) % n][1] - o[1], f = a * d - c * b; A += f; x += (a + c) * f; y += (b + d) * f; }
  if (Math.abs(A) < 1e-6) return o;
  x = x / (3 * A) + o[0]; y = y / (3 * A) + o[1]; if (inside(r, x, y)) return [x, y];
  const cuts = []; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y)) cuts.push((r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]);
  cuts.sort((a, b) => a - b); let best = [o[0], 0]; for (let i = 0; i + 1 < cuts.length; i += 2) if (cuts[i + 1] - cuts[i] > best[1]) best = [(cuts[i] + cuts[i + 1]) / 2, cuts[i + 1] - cuts[i]];
  return [best[0], y];
}
const outer = g => g.type === 'Point' ? null : (g.type === 'Polygon' ? [g.coordinates[0]] : g.coordinates.map(p => p[0])).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0];

// ---------- names ----------
const SMALL = new Set(('mit und in im bei beim am an auf der die das des dem den zu zum zur von vom für di da del della dei degli delle dello e ed con a ad al alla ai agli alle la il lo le i presso per nel nella nei su sul sulla de do dla nach verso sopra sotto unter über ober neben hinter vor aus oder o ai bis fuori').split(' '));
const cap = w => w.replace(/^([^\p{L}]*)(\p{L})/u, (_, a, b) => a + b.toUpperCase());
function title(s) { // the official list of South Tyrol is written in capitals
  if (s.replace(/ß/g, '') !== s.replace(/ß/g, '').toUpperCase()) return s;
  return s.toLowerCase().split(/\s+/).map((w, i) => /^[ivx]+\.?$/.test(w) && w.length > 1 && w !== 'im' ? w.toUpperCase() : /^hll?\.$/.test(w) ? w : i && SMALL.has(w) ? w : w.split('-').map(cap).join('-').replace(/(\p{L})([’'])(\p{L})/gu, (_, z, a, b) => z + a + b.toUpperCase()).replace(/^(Dell|All|Nell|Sull|Dall|Coll|D|L)(?=[’'])/, q => i ? q.toLowerCase() : q)).join(' ');
}
const tidy = s => String(s || '').replace(/\s+/g, ' ').replace(/^[\s,;"-]+|[\s,;-]+$/g, '').trim();
const short = s => { s = tidy(s); if (s.length > 44 && s.includes(',')) s = tidy(s.split(',')[0]); return s.length > 60 ? s.slice(0, 58).replace(/\s+\S*$/, '') + ' …' : s; };
const ADDRESS = /(^|,\s*|\s-\s*|\s)(?:[\p{L}.’'-]+\s){0,3}?[\p{L}.’'-]*(?:gasse|strasse|straße|platz|weg|graben|lauben|promenade|allee|via|vicolo|piazza|viale|corso|portici|passeggiata|str\.)(?:\s[\p{L}.’'-]+){0,4}\s\d+.*$/iu;
const bzName = (s, cut) => { let n = tidy(s).replace(cut, '').replace(ADDRESS, ''); return short(title(tidy(n))); };

// ---------- trees ----------
const SPECIES = [['sequoia', /mammutbaum|sequoi|wellington/i], ['cedar', /zeder|cedrus|calocedrus/i], ['horsechestnut', /ro(ss|ß)kastanie|aesculus/i], ['chestnut', /kastanie/i], ['walnut', /nussbaum|walnu/i], ['lime', /linde/i], ['oak', /eiche/i],
  ['hophornbeam', /hopfenbuche/i], ['beech', /buche/i], ['ash', /esche/i], ['plane', /platan/i], ['maple', /ahorn/i], ['larch', /lärche/i], ['stonepine', /zirbe|zirbel|zirm/i], ['pine', /föhre|kiefer/i], ['spruce', /fichte/i], ['fir', /tanne/i], ['yew', /\beibe/i], ['elm', /ulme/i],
  ['robinia', /robinie/i], ['cypress', /zypresse/i], ['juniper', /wacholder/i], ['poplar', /pappel/i], ['pear', /birnbaum/i], ['cherry', /kirschbaum/i], ['apple', /apfelbaum/i], ['nettle', /zürgel/i], ['vine', /weinrebe|hausrebe|\brebe/i], ['service', /speierling/i], ['araucaria', /araukari/i], ['ginkgo', /ginkgo/i], ['magnolia', /magnoli/i], ['mulberry', /maulbeer/i], ['sophora', /schnurbaum|sophora/i], ['hazel', /baumhasel/i], ['willow', /weide(n)?(baum)?\b/i], ['birch', /birke/i], ['tulip', /tulpenbaum/i], ['olive', /olivenbaum|ölbaum/i], ['camphor', /kampfer/i], ['eucalyptus', /eukalyptus/i], ['paulownia', /paulown|blauglocken/i], ['catalpa', /trompetenbaum/i], ['palm', /palme/i]];
const species = s => SPECIES.find(([, rx]) => rx.test(s))?.[0] || 0;
const GROVE = /wald\b|wälder|hain|bestand|bestände|park\b|allee|streuobst|\bau\b|auwald|gebüsch|hecke|sträucher|rasen|wiese|weide|alpenrose/i;
const WET = /moor|feucht|schilf|verlandung|lacke|tümpel|weiher|teich|biotop|tamariskenau/i;
const WATER = /see\b|seen\b|wasserfall|wasserfälle|fall\b|fälle\b|quell|bach\b|ache\b|schlucht|klamm|gumpen|giessen|gießen|flussdelta|wassergraben|see\s|gola/i;
function natural(note, name) { // the official note first, then the name
  for (const s of [note, name]) {
    if (!s) continue;
    if (/kalkquell|warmluft/i.test(s)) return 'rock';
    if (WET.test(s) && !species(s)) return 'wet';
    if (GROVE.test(s) && !/baum\b|bäume\b|parkbaum/i.test(s) && !(species(s) && !/wald|hain|bestand|bestände|allee|gebüsch/i.test(s))) return 'grove';
    if (/moräne|gletscher|findling|erdpyramid|karst|doline|eisl[oö]ch|höhle|fels|tuff|mineral|fossil|gestein|geolog|geomorph|murkegel|porphyr|sinter|gande|toteis|megablock|bergsturz|rundbuckel|topf/i.test(s) && !/quelle/i.test(s)) return 'rock';
    if (species(s) || /baum|bäume/i.test(s)) return 'tree';
    if (WATER.test(s)) return 'water';
  }
  return 'grove';
}
const count = s => tidy(s).replace(/^(1|ein|eine|einer|un|una|uno)\s+/i, '').replace(/^./, c => c.toUpperCase());

// ---------- South Tyrol ----------
const list = [];
const add = (k, de, it, [E, N], sp = 0, since = 0, dated = 0, page = 0) => { if (!de || !Number.isFinite(E)) return; const r = [k, de, it && it !== de ? it : 0, Math.round(E), Math.round(N), sp || 0, since || 0, dated || 0, page || 0]; while (!r.at(-1)) r.pop(); list.push(r); };

const seenNat = new Set();
for (const f of [...bzPt, ...bzFl]) {
  const p = f.properties, note = p.NSO_NOTE_DE || '', name = count(p.NSO_DESC_DE || note), k = natural(note, name), at = f.geometry.type === 'Point' ? f.geometry.coordinates : middle(outer(f.geometry));
  const key = p.NSO_CODE || name + Math.round(at[0] / 50); if (seenNat.has(key)) continue; seenNat.add(key);
  if (/moräne|geomorph|murkegel|gebiet$/i.test(note) && k === 'rock' && /stadium|material|zeitlich/i.test(name)) continue; // nothing to see for a class without a geologist
  add(k, short(name), short(count(p.NSO_DESC_IT || p.NSO_NOTE_IT)), at, k === 'tree' ? species(note) || species(name) : 0, 0, 0, +(p.NSO_LINK_DE || '').match(/id=(\d+)/)?.[1] || 0);
}
const BZ = {'Kirche': 'church', 'Kirchenruine': 'church', 'Synagoge': 'church', 'Kapelle': 'chapel', 'Kloster': 'monastery', 'Priesterseminar': 'monastery', 'Bildstock': 'wayside', 'Burg/Schloß': 'castle', 'Burgruine': 'castle', 'Befestigungsanlagen': 'fort', 'Ansitz': 'manor', 'Palais': 'manor',
  'Städtisches Wohnhaus': 'house', 'Villa/Sommerfrischhaus': 'house', 'Widum/Kanonikerhaus': 'house', 'Gasthaus': 'inn', 'Hotel': 'inn', 'Ländliches Wohnhaus/Bauernhof': 'farm', 'Stadel': 'farm', 'Kornkasten': 'farm', 'Alm': 'farm', 'Backofen': 'farm',
  'Mühle': 'mill', 'Sägewerk': 'mill', 'Schmiede': 'mill', 'Schmelzofen': 'mill', 'Fabrik': 'mill', 'Ziegelei': 'mill', 'E-Werke': 'mill', 'Wasserschleuse': 'mill', 'Wassermauer': 'mill', 'Erzkasten': 'mill', 'Tankstelle': 'mill', 'Brücke': 'bridge', 'Bahnhof/Remise': 'station', 'Brunnen': 'fountain', 'Denkmal': 'memorial',
  'Schule': 'public', 'Verwaltungsbau': 'public', 'Museum': 'public', 'Theater': 'public', 'Zollhaus': 'public', 'Schießstand': 'public', 'Spital': 'public', 'Krankenhaus/Sanatorium': 'public', 'Kurhaus': 'public', 'Badehaus': 'public', 'Münzbank': 'public', 'Schutzhütte': 'inn', 'Pavillon': 'garden'};
const byNo = new Map(); for (const f of bzBau) { const no = f.properties.KULTIS_NR; if (no && BZ[f.properties.SUBCAT_DE]) byNo.set(no, [...(byNo.get(no) || []), f]); }
for (const parts of byNo.values()) {
  const own = parts.filter(f => f.properties.CAD_PARC_T === 'E'), best = (own.length ? own : parts).map(f => ({f, r: outer(f.geometry)})).sort((a, b) => Math.abs(area(b.r)) - Math.abs(area(a.r)))[0], p = best.f.properties, k = /statue|bildsäule/i.test(p.DESCR_DE) && p.SUBCAT_DE !== 'Kirche' ? 'memorial' : BZ[p.SUBCAT_DE];
  const de = bzName(p.DESCR_DE, /\s+mit\s.*$/i), it = bzName(p.DESCR_IT, /\s+con\s.*$/i), addressOnly = !de || /^(wohn|bauern|gast|doppel|stadt|laub|reihen)?h(aus|of)$|^(stadel|villa|widum|gebäude|kornkasten)$/i.test(de) || /^\d|\d+[a-z]?$/i.test(de) && ['house', 'farm', 'inn'].includes(k);
  if (addressOnly) continue;
  add(k, de, it || 0, middle(best.r), 0, +(p.PROTECT_DE || '').match(/(?:19|20)\d\d$/)?.[0] || 0);
}

// ---------- squares ----------
const tilesOut = new Map();
for (const r of list) { const key = `${Math.floor(r[3] / 1e4)}_${Math.floor(r[4] / 1e4)}`; let t = tilesOut.get(key); if (!t) tilesOut.set(key, t = {s: []}); t.s.push(r); }
fs.mkdirSync(out, {recursive: true});
for (const f of fs.readdirSync(out)) if (/^\d+_\d+\.json$/.test(f) && !tilesOut.has(f.slice(0, -5))) fs.unlinkSync(new URL(f, out));
let bytes = 0;
for (const [key, t] of tilesOut) { const s = JSON.stringify(t); bytes += Buffer.byteLength(s); fs.writeFileSync(new URL(key + '.json', out), s); }
fs.writeFileSync(new URL('../js/entdecken-kacheln.js', import.meta.url), `// tools/entdecken.mjs\nexport const TILES = new Set(${JSON.stringify([...tilesOut.keys()].sort())});\n`);
console.log(`South Tyrol ${list.length}: ${tilesOut.size} squares, ${(bytes / 1024) | 0} KB`);
