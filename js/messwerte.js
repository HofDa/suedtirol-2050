// What a group measured or noticed at a stop of the walk. It is typed in at the
// place in the 3D map and stays on this device. From there it can go into the
// workshop and, when a pupil wants it, as plain text into an answer.
//
// One list for all towns. A place is kept by its position in South Tyrol (E, N in
// metres), so it is found again when the class map has another centre:
//   {k: kind of place, n: its name, E, N, at: day, air, ground, shade, hard, note}
// ground is a number, or a word for groups without a thermometer.
import {pick, lang} from './texts.js';

const T = (de, it, en) => ({de, it, en});
const KEY = 'zk-messung', MOST = 200, NEAR = 30; // NEAR: metres, within which it is the same place
export const NOTE_MAX = 80;
export const FIELDS = {
  air: {name: T('Luft', 'Aria', 'Air'), ask: T('Luft in °C', 'Aria in °C', 'Air in °C'), min: -30, max: 50, unit: ' °C'},
  ground: {name: T('Boden', 'Suolo', 'Ground'), ask: T('Boden in °C oder ein Wort', 'Suolo in °C o una parola', 'Ground in °C or a word'), min: -30, max: 90, unit: ' °C'},
  shade: {name: T('Schatten', 'Ombra', 'Shade'), ask: T('Schatten (von 10)', 'Ombra (su 10)', 'Shade (out of 10)'), min: 0, max: 10},
  hard: {name: T('Asphalt oder Stein', 'Asfalto o pietra', 'Asphalt or stone'), ask: T('Asphalt, Stein (von 10)', 'Asfalto, pietra (su 10)', 'Asphalt, stone (out of 10)'), min: 0, max: 10},
};
// the words on the worksheet for the back of the hand
export const FEEL = [T('kalt', 'freddo', 'cold'), T('lau', 'tiepido', 'lukewarm'), T('warm', 'caldo', 'warm'), T('heiß', 'bollente', 'hot')];
const OUT_OF = T('{n} von 10', '{n} su 10', '{n} out of 10');
const TOOK = T('Gemessen', 'Misurato', 'Measured'), NOTE = T('Notiert', 'Annotato', 'Noted');

export const show = n => n.toLocaleString(lang, {maximumFractionDigits: 1});
// '24,5' or '24.5 °C' to 24.5; '' to null; undefined for what is no answer to this field
export function parse(field, text) {
  const s = String(text ?? '').trim().toLowerCase(); if (!s) return null;
  if (field === 'ground') { const i = FEEL.findIndex(w => Object.values(w).includes(s)); if (i >= 0) return 'w' + i; }
  const m = /^([-−–]?\d{1,3}(?:[.,]\d{1,2})?)\s*(?:°\s*c?|c)?$/.exec(s); if (!m) return undefined;
  const v = Math.round(Number(m[1].replace(/[−–]/, '-').replace(',', '.')) * 10) / 10, {min, max} = FIELDS[field];
  return v >= min && v <= max ? v : undefined;
}
const value = (field, v) => typeof v === 'string' ? pick(FEEL[v[1]]) : FIELDS[field].unit ? show(v) + FIELDS[field].unit : pick(OUT_OF).replace('{n}', show(v));
export const typed = v => v === null || v === undefined ? '' : typeof v === 'string' ? pick(FEEL[v[1]]) : show(v);

// ---------- on this device ----------
const good = (field, v) => typeof v === 'number' ? v >= FIELDS[field].min && v <= FIELDS[field].max : field === 'ground' && /^w[0-3]$/.test(v);
function clean(e) {
  if (!e || typeof e !== 'object' || !Number.isFinite(e.E) || !Number.isFinite(e.N)) return null;
  const out = {k: String(e.k || '').slice(0, 20), n: String(e.n || '').slice(0, 80), E: e.E, N: e.N, at: /^\d{4}-\d\d-\d\d$/.test(e.at) ? e.at : ''};
  for (const f of Object.keys(FIELDS)) if (good(f, e[f])) out[f] = e[f];
  const note = String(e.note || '').replace(/\s+/g, ' ').trim().slice(0, NOTE_MAX); if (note) out.note = note;
  return measured(out) || out.note ? out : null;
}
function all() { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.map(clean).filter(Boolean) : []; } catch { return []; } }
const place = (site, s) => ({E: Math.round((site.E + s.x) * 10) / 10, N: Math.round((site.N - s.z) * 10) / 10});
const same = (e, k, p) => e.k === k && Math.hypot(e.E - p.E, e.N - p.N) <= NEAR;
export const measured = e => Object.keys(FIELDS).some(f => e?.[f] !== undefined);

export function noteAt(site, s) {
  const p = place(site, s), far = e => Math.hypot(e.E - p.E, e.N - p.N);
  return all().filter(e => same(e, s.k, p)).sort((a, b) => far(a) - far(b))[0] || null;
}
// saves what was typed, or forgets the place when nothing is left. False when the device keeps nothing.
export function keepNote(site, s, name, values) {
  const p = place(site, s), old = noteAt(site, s), day = new Date(), two = n => String(n).padStart(2, '0');
  const list = all().filter(e => !(old && e.k === old.k && e.E === old.E && e.N === old.N));
  const e = clean({...values, k: s.k, n: name, ...p, at: `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`}); if (e) list.push(e);
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(-MOST))); return true; } catch { return false; }
}
// everything around a place, with x and z on its map; measured places first, then the latest
export function notesAround({E, N}, half = 1500) {
  if (!Number.isFinite(E) || !Number.isFinite(N)) return [];
  return all().map(e => ({...e, x: Math.round((e.E - E) * 10) / 10, z: Math.round((N - e.N) * 10) / 10}))
    .filter(e => Math.max(Math.abs(e.x), Math.abs(e.z)) <= half).sort((a, b) => measured(b) - measured(a) || b.at.localeCompare(a.at));
}

// ---------- in words ----------
export const day = e => e.at ? new Date(e.at + 'T12:00').toLocaleDateString(lang, {day: 'numeric', month: 'numeric', year: 'numeric'}) : '';
// inside a sentence only German writes them with a capital letter
export const inside = f => { const n = pick(FIELDS[f].name); return lang === 'de' ? n : n[0].toLowerCase() + n.slice(1); };
// 'Luft 31 °C, Boden 48 °C, Schatten 1 von 10'
export const numbers = e => Object.keys(FIELDS).filter(f => e?.[f] !== undefined).map((f, i) => `${i ? inside(f) : pick(FIELDS[f].name)} ${value(f, e[f])}`).join(', ');
// the one number for the sign on the map
export const headline = e => { const f = Object.keys(FIELDS).filter(f => e?.[f] !== undefined).sort((a, b) => (b === 'ground') - (a === 'ground'))[0]; return f ? `${pick(FIELDS[f].name)} ${value(f, e[f])}` : ''; };
const stop = s => s && !/[.!?…]$/.test(s) ? s + '.' : s;
export const inWords = e => [stop(numbers(e)), stop(e.note || '')].filter(Boolean).join(' ');

// What this place is, set against the other one: [{f, d}] with d in °C; only numbers can be compared
export function gaps(here, there) {
  return ['ground', 'air'].filter(f => typeof here?.[f] === 'number' && typeof there?.[f] === 'number').map(f => ({f, d: Math.round((here[f] - there[f]) * 10) / 10}));
}
// did the class find it the other way round than the map guessed? The ground counts first.
export const reversed = (hot, cool) => { const g = gaps(hot, cool)[0]; return Boolean(g && g.d < 0); };

// ---------- inside an answer ----------
// Square brackets mark what is a fact about today, so that it is not mistaken for
// a wish: 'Schatten 1 von 10' does not ask for shade, 'Kein Baum' is not against trees.
const MARK = /\[(Gemessen|Notiert|Misurato|Annotato|Measured|Noted), ([^\]:]*): ([^\]]*)\]/g, NOTED = /^(Notiert|Annotato|Noted)$/;
const plain = s => s.replace(/[[\]]/g, ' ').replace(/\s+/g, ' ').trim();
export const forAnswer = e => `[${pick(measured(e) ? TOOK : NOTE)}, ${plain(e.n.replace(/:/g, ' '))}: ${plain(inWords(e))}]`;
// an answer without these facts, and the facts on their own; an answer that is
// nothing but a note keeps it as its words
export function splitAnswer(text) {
  const found = [], all = String(text ?? ''), rest = all.replace(MARK, (_, word, n, what) => { found.push({word, n: n.trim(), what: what.trim()}); return ' '; });
  if (!found.length) return {text: all, found};
  return {text: rest.replace(/[ \t]{2,}/g, ' ').trim() || found.filter(f => NOTED.test(f.word)).map(f => f.what).join(' '), found};
}
