// Passing a class around without a server. The class, a pupil's answers and the
// finished world each fit into a link: the part after # stays in the browser
// and is never sent to the website. The same text can be shown as QR codes, one
// after the other if it is long.
import {publicPlace, publicCentre} from './privacy.js';
import {LEVELS, LEGACY_AGES} from './gruppen.js';
import {QUESTIONS, cleanEntry} from './questions.js';

const LIMIT = 3_000_000; // no link of ours unpacks to more than this
const chars = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return s; };
const to64 = bytes => btoa(chars(bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const from64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function through(bytes, stream) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = []; let size = 0;
  for (;;) { const {done, value} = await reader.read(); if (done) break; size += value.length; if (size > LIMIT) { reader.cancel(); throw new Error('too big'); } parts.push(value); }
  const out = new Uint8Array(size); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

// Short things stay readable for older tablets, whose browsers cannot unpack.
export async function pack(data, {plainUpTo = 0} = {}) {
  const raw = new TextEncoder().encode(JSON.stringify(data)), plain = () => 'j' + to64(raw);
  if (raw.length <= plainUpTo || typeof CompressionStream === 'undefined') return plain();
  return 'z' + to64(await through(raw, new CompressionStream('deflate-raw')));
}
export async function unpack(text) {
  const bytes = from64(text.slice(1));
  return JSON.parse(new TextDecoder().decode(text[0] === 'z' ? await through(bytes, new DecompressionStream('deflate-raw')) : bytes));
}

const str = (s, max) => typeof s === 'string' ? s.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : '';
const num = v => Number.isFinite(v) ? v : null;
const one = (v, list, other) => list.includes(v) ? v : other;

// ---------- the class: place and questions, nothing about the school ----------
export function packClass(c) {
  const centre = publicCentre(c.place);
  return pack({i: c.id, p: c.place?.name, ...(centre ? {E: centre.E, N: centre.N, m: 1} : {}),
  l: c.lang, a: c.age, q: c.questions, ...(c.questions === 'custom' ? {k: c.pick} : {}), ...(c.own?.length ? {o: c.own} : {}), ...(c.dictation ? {d: 1} : {})}, {plainUpTo: 600});
}
export async function readClass(text) {
  const r = await unpack(text), E = num(r.E), N = num(r.N), id = str(r.i, 20);
  if (!/^[a-z0-9]{4,20}$/.test(id)) throw new Error('no class');
  return {code: 'LINK', link: text, id, place: {name: str(r.p, 80), ...(E !== null && N !== null ? {E, N, realMap: Boolean(r.m)} : {})},
    lang: one(r.l, ['de', 'it', 'en'], 'de'), age: one(r.a, [...Object.keys(LEVELS), ...LEGACY_AGES], '10-14'), questions: one(r.q, ['mini', 'short', 'long', 'custom', 'groups'], 'short'),
    pick: QUESTIONS.map(q => q.id).filter(q => Array.isArray(r.k) && r.k.includes(q)), own: (Array.isArray(r.o) ? r.o : []).map(q => str(q, 240)).filter(Boolean).slice(0, 3), dictation: r.d === 1};
}

// ---------- a pupil's answers ----------
export const packAnswers = (cls, e) => pack({c: cls.id, ...(cls.code === 'LINK' && publicCentre(cls.place) ? {centre: publicCentre(cls.place).id} : {}), i: e.cid, n: e.nick, a: e.answers, s: Object.fromEntries(Object.entries(e.spots || {}).map(([q, s]) => [q, [s.x, s.z]]))});
export async function readAnswers(text) {
  const r = await unpack(text), spots = Object.fromEntries(Object.entries(r.s || {}).map(([q, s]) => [q, {x: s?.[0], z: s?.[1]}]));
  const entry = cleanEntry({answers: r.a, spots});
  if (!Object.keys(entry.answers).length) throw new Error('no answers');
  return {cls: str(r.c, 20), ...(r.centre ? {centre: str(r.centre, 70)} : {}), cid: str(r.i, 20), nick: str(r.n, 40).replace(/[^\p{L}\p{M}\p{N}\p{Extended_Pictographic}\u200d\ufe0f '’-]/gu, ''), ...entry};
}

// ---------- the finished world ----------
// A plan names real places by their number in the class's map ("s4"). Another
// device may load a slightly different map, so the link says what each number meant.
const anchorsOf = plan => new Set([...plan.places.map(p => p.anchor), ...plan.districts.map(d => d.anchor), ...plan.changes.map(c => c.feature), ...(plan.strategies || []).map(s => s.anchor)].filter(Boolean));
export function packWorld(bundle, cat = []) {
  const ids = anchorsOf(bundle.plan), p = publicPlace(bundle.place);
  const dx = p.E - bundle.place?.E, dz = bundle.place?.N - p.N;
  const refs = p.realMap ? cat.filter(o => ids.has(o.id)).map(o =>
    [o.id, o.kind, o.label, o.name || '', Math.round(o.x + dx), Math.round(o.z + dz)]) : [];
  return pack({w: 1, l: bundle.lang, g: bundle.generatedAt, n: bundle.answerCount, plan: bundle.plan, p, r: refs});
}
export async function readWorld(text) {
  const r = await unpack(text), p = r.p || {};
  if (r.w !== 1 || !r.plan) throw new Error('no world');
  return {plan: r.plan, lang: one(r.l, ['de', 'it', 'en'], 'de'), generatedAt: str(r.g, 40), answerCount: num(r.n), refs: Array.isArray(r.r) ? r.r : [],
    place: {name: str(p.name, 80), region: str(p.region, 80), terrain: str(p.terrain, 20) || null, realMap: p.realMap === true, ...Object.fromEntries(['E', 'N', 'elevation', 'col', 'row'].filter(k => num(p[k]) !== null).map(k => [k, p[k]]))}};
}
// the plan with the numbers of the map at hand; what is not on it stands freely
export function translatePlan(plan, refs, cat) {
  const same = new Map();
  for (const [id, kind, label, name, x, z] of refs) {
    const far = o => Math.hypot(o.x - x, o.z - z), best = list => list.sort((a, b) => far(a) - far(b))[0];
    const hit = (name && best(cat.filter(o => o.kind === kind && o.name === name && far(o) < 700))) || best(cat.filter(o => o.kind === kind && o.label === label && (!name || !o.name) && far(o) < 60));
    if (hit) same.set(id, hit.id);
  }
  const at = id => same.get(id) || null;
  const changes = plan.changes.filter(c => at(c.feature)).map(c => ({...c, feature: at(c.feature)})), gone = new Set(plan.changes.map(c => c.id).filter(id => !changes.some(c => c.id === id)));
  return {...plan, changes, places: plan.places.map(p => ({...p, anchor: at(p.anchor)})), districts: plan.districts.map(d => ({...d, anchor: at(d.anchor)})), tour: plan.tour.filter(s => !gone.has(s.place)),
    strategies: (plan.strategies || []).map(s => ({...s, anchor: at(s.anchor), place: gone.has(s.place) ? null : s.place}))};
}

// ---------- links and QR codes ----------
// '#k=' a class, '#a=' answers, '#plan=' a world; found anywhere in a text
export const findShared = text => [...String(text).matchAll(/#(k|a|plan)=([jz][\w-]+)/g)].map(m => ({kind: m[1], data: m[2]}));

const hash = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36); };
// one text as a row of short ones, each small enough for a code a webcam can read
export function toFrames(kind, data, size = 300) {
  const n = Math.ceil(data.length / size), id = hash(kind + data);
  return Array.from({length: n}, (_, i) => `ZK1.${kind}.${id}.${i + 1}.${n}.${data.slice(i * size, (i + 1) * size)}`);
}
// puts the row together again, in any order and with several rows at once
export class Collector {
  constructor() { this.rows = new Map(); this.full = new Set(); }
  // {kind, data} when complete, {have, of} while something is missing, {again} for a row already read, null if the code is not ours
  add(text) {
    const link = findShared(text)[0]; if (link) return link;
    const m = /^ZK1\.(k|a|plan)\.([a-z0-9]{1,8})\.(\d{1,3})\.(\d{1,3})\.([\w-]+)$/.exec(text); if (!m) return null;
    const [, kind, id, i, n, part] = m; if (+i < 1 || +i > +n) return null;
    if (this.rows.size > 60) this.rows.clear();
    const key = `${kind}${id}.${n}`; if (this.full.has(key)) return {again: true};
    const row = this.rows.get(key) || new Map(); this.rows.set(key, row.set(+i, part));
    if (row.size < +n) return {have: row.size, of: +n};
    const data = Array.from({length: +n}, (_, k) => row.get(k + 1)).join('');
    this.rows.delete(key); if (hash(kind + data) !== id) return {have: 0, of: +n};
    this.full.add(key); return {kind, data};
  }
}
