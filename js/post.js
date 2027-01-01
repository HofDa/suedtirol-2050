// Post between classes, without a server. The text of a card travels behind the
// '#' of a link and stays in the browser. The link opens the world the picture
// was taken in, at the same place, hour and weather.
import {pack, unpack} from './teilen.js';

export const MAX = {to: 64, from: 68, message: 420, town: 80};
const WEATHERS = ['sunny', 'cloudy', 'rain', 'snow'];
const HIDDEN = /[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g;

// ---------- the view ----------
// eye, point looked at (metres on the map), angle of the picture, hour, weather
export const writeView = ({eye, at, fov, hour, weather}) =>
  [...eye, ...at, fov, hour, Math.max(0, WEATHERS.indexOf(weather))].map(n => String(Math.round(n * 10) / 10)).join('_');
export function readView(text) {
  if (!/^-?\d+(\.\d)?(_-?\d+(\.\d)?){8}$/.test(text || '')) return null;
  const n = text.split('_').map(Number), eye = n.slice(0, 3), at = n.slice(3, 6), [fov, hour, w] = n.slice(6);
  if (n.slice(0, 6).some(v => Math.abs(v) > 40000) || Math.hypot(...eye.map((v, i) => v - at[i])) < 1) return null;
  if (fov < 5 || fov > 90 || hour < 0 || hour > 24 || !WEATHERS[w]) return null;
  return {eye, at, fov, hour, weather: WEATHERS[w]};
}

// ---------- the text ----------
const line = (s, max) => typeof s === 'string' ? s.replace(HIDDEN, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim() : '';
const text = (s, max) => typeof s === 'string' ? s.replace(/\r\n?/g, '\n').replace(HIDDEN, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max).trim() : '';
const clean = r => ({to: line(r?.t, MAX.to), from: line(r?.f, MAX.from), town: line(r?.o, MAX.town), message: text(r?.m, MAX.message),
  lang: ['de', 'it', 'en'].includes(r?.l) ? r.l : 'de', visit: r?.v === 1});
const short = c => ({t: c.to, f: c.from, o: c.town, m: c.message, l: c.lang, ...(c.visit ? {v: 1} : {})});

// `re` is the card this one answers. Older cards are left out.
export const packCard = card => pack({...short(card), ...(card.re ? {r: short(card.re)} : {})}, {plainUpTo: 700});
export async function readCard(token) {
  const r = await unpack(token), card = clean(r), re = r.r ? clean(r.r) : null;
  if (!card.message || !card.town) throw new Error('no card');
  return {...card, re: re?.message ? re : null};
}
// The card inside a link. The project team collects the links that a class
// passed on for its exhibition (tools/klasse.mjs).
export async function cardFromLink(href) {
  const url = new URL(href), {re, ...card} = await readCard(/[#&]post=([jz][\w-]+)/.exec(url.hash)?.[1] || ''), view = url.searchParams.get('bild');
  return {card, klasse: url.searchParams.get('klasse'), view: readView(view) ? view : null};
}
// a visiting class writes from a world that is not its own
export const signature = c => c.visit && c.from ? c.from : !c.from ? c.town : c.from.toLowerCase().includes(c.town.toLowerCase()) ? c.from : `${c.from}, ${c.town}`;

// ---------- the link ----------
// A published class or an example town has a short address. A class model that
// only exists on one device, and ideas added to a world, go along in the link.
export function cardHref({klasse, demo, live, plan, ideas, view, post}, base) {
  const url = new URL('welt.html', base), q = url.searchParams;
  if (plan) { /* the whole world is in the link */ }
  else if (klasse) q.set('klasse', klasse);
  else if (demo) { q.set('ort', demo); q.set('zukunft', '1'); }
  else if (live) { for (const [k, v] of Object.entries({E: live.E, N: live.N, name: live.name, ...(live.auto ? {auto: 1} : {}), zukunft: 1})) if (v) q.set(k, v); }
  if (view) q.set('bild', view);
  url.hash = [plan && 'plan=' + plan, ideas && 'ideen=' + ideas, post && 'post=' + post].filter(Boolean).join('&');
  return url.href;
}

// The preview and final URL use the same snapshot. Forwarding each extra
// requires its own choice. An unpublished world has no stand-alone link.
export function outgoingCard(card, source, options = {}) {
  const {re, ...current} = card;
  const {plan, ideas, ...world} = source;
  if (plan && options.world !== true) return null;
  return {world: {...world, ...(plan ? {plan} : {}), ...(ideas && options.ideas === true ? {ideas} : {})},
    card: {...current, ...(re && options.previous === true ? {re: clean(short(re))} : {})}};
}

// ---------- the card a class wants to answer from its own world ----------
const KEY = 'zk-post', DAYS = 30;
export function keepForAnswer(card, home) {
  try { localStorage.setItem(KEY, JSON.stringify({at: Date.now(), home, card: short(card)})); return true; } catch { return false; }
}
export function waitingAnswer(home, now = Date.now()) {
  try {
    const w = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!w || !(now - w.at < DAYS * 864e5)) { localStorage.removeItem(KEY); return null; }
    const card = clean(w.card);
    return w.home !== home && card.message ? card : null;
  } catch { return null; }
}
export const answered = () => { try { localStorage.removeItem(KEY); } catch { /* private mode */ } };
