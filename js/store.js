// Where classes, answers and worlds live: on the classroom server when the page
// comes from one, otherwise in this browser's localStorage (one class per
// device; teilen.js carries it to the other devices).

import {clearLesson} from './device.js';
import {movePins} from './privacy.js';
import {demoFor} from './orte.js';
import {packSite, unpackSite, checkSite} from './geo.js';
import {attachSpots} from './entdecken.js';
import {cleanEntry, freeNick} from './questions.js';
import {readClass, readAnswers, packAnswers, packWorld} from './teilen.js';

const API = new URL('api/', location.href).href;
let health = null;

export async function server() {
  if (health) return health;
  if (!document.documentElement.hasAttribute('data-server')) return health = {ok: false}; // the plain website
  try {
    const r = await fetch(API + 'health', {cache: 'no-store'});
    health = r.ok ? await r.json() : {ok: false};
  } catch { health = {ok: false}; }
  return health;
}

async function call(path, {method = 'GET', body, key} = {}) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (key) headers['x-teacher-key'] = key;
  const r = await fetch(API + path, {method, headers, body: body === undefined ? undefined : JSON.stringify(body)});
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || r.statusText), {status: r.status, data});
  return data;
}

function jsonStore(storage) {
  return {
    get(k, fallback = null) { try { return JSON.parse(storage.getItem(k)) ?? fallback; } catch { return fallback; } },
    set: (k, v) => storage.setItem(k, JSON.stringify(v)),
  };
}
const local = jsonStore(localStorage), tab = jsonStore(sessionStorage);
// Transfer previously saved server keys once into the teacher's current tab.
// The local class itself remains on the teacher's device until explicitly erased.
function migrateKeys() {
  const prior = local.get('zk-teacher');
  if (prior?.key) {
    if (!tab.get('zk-teacher')) tab.set('zk-teacher', prior);
    localStorage.removeItem('zk-teacher');
  }
  const old = local.get('zk-classes');
  if (old) {
    const here = tab.get('zk-classes', []);
    tab.set('zk-classes', [...here, ...old.filter(c => !here.some(x => x.code === c.code))].slice(0, 60));
    localStorage.removeItem('zk-classes');
  }
}
const uid = () => Math.random().toString(36).slice(2, 10);

// --- teacher side ---
const remember = c => tab.set('zk-classes', [c, ...tab.get('zk-classes', []).filter(x => x.code !== c.code)].slice(0, 60));

export const teacher = {
  saved() { migrateKeys(); return tab.get('zk-teacher') || local.get('zk-teacher'); },          // {code, key} of the class shown on this device
  forget() {
    if (teacher.saved()?.code === 'LOCAL') clearLesson();
    localStorage.removeItem('zk-teacher');
    sessionStorage.removeItem('zk-teacher');
  },
  // every class on the server this device has the key to: [{code, key, name}]
  mine() {
    const s = teacher.saved(), all = tab.get('zk-classes', []);
    if (s?.key && !all.some(c => c.code === s.code)) { remember({...s, name: ''}); return teacher.mine(); }
    return all;
  },
  name(label) { const s = teacher.saved(); if (s?.key) { const all = teacher.mine(); const c = all.find(x => x.code === s.code); if (c && c.name !== label) { c.name = label; tab.set('zk-classes', all); } } },
  open(code, key = null) { const k = key ?? teacher.mine().find(c => c.code === code)?.key; if (!k) return false; tab.set('zk-teacher', {code, key: k}); teacher.mine(); return true; },
  // the link that opens this class on another device; the part after # never reaches a server log
  keyLink(base = location.href) { const s = teacher.saved(); return s?.key ? new URL(`lehrer.html#${s.code}.${s.key}`, base).href : null; },
  fromHash() {
    const m = /^#([A-Z0-9]{4,8})\.([\w-]{10,60})$/.exec(location.hash); if (!m) return false;
    history.replaceState(null, '', location.pathname + location.search);
    return teacher.open(m[1], m[2]);
  },
  async remove() {
    const s = teacher.saved(); if (!s) return;
    if (s.code !== 'LOCAL') { await call(`classes/${s.code}`, {method: 'DELETE', key: s.key}); tab.set('zk-classes', tab.get('zk-classes', []).filter(c => c.code !== s.code)); }
    teacher.forget();
  },
  async create(cls) {
    const h = await server();
    if (h.ok) {
      const {code, key} = await call('classes', {method: 'POST', body: cls});
      tab.set('zk-teacher', {code, key}); teacher.mine();
      return {...cls, code};
    }
    const c = {...cls, code: 'LOCAL', id: /^[a-z0-9]{4,20}$/.test(cls.id || '') ? cls.id : uid()};
    navigator.storage?.persist?.().catch(() => {}); // ask the browser not to clear this away
    clearLesson();
    sessionStorage.removeItem('zk-teacher');
    local.set('zk-class', c);
    local.set('zk-teacher', {code: 'LOCAL', key: ''});
    return c;
  },
  async update(cls) {
    const s = teacher.saved();
    if (s?.code && s.code !== 'LOCAL') return call(`classes/${s.code}`, {method: 'PUT', body: cls, key: s.key});
    local.set('zk-class', {...cls, code: 'LOCAL', id: local.get('zk-class')?.id || uid()});
  },
  async load() {
    const s = teacher.saved();
    if (!s) return null;
    if (s.code === 'LOCAL') { const c = local.get('zk-class'); if (c && !c.id) { c.id = uid(); local.set('zk-class', c); } return c; }
    try { return await call(`classes/${s.code}`, {key:s.key}); } catch (e) { if (e.status === 404) { teacher.forget(); tab.set('zk-classes', tab.get('zk-classes', []).filter(c => c.code !== s.code)); } return null; }
  },
  async answers() {
    const s = teacher.saved();
    if (s.code === 'LOCAL') return local.get('zk-answers', []);
    return (await call(`classes/${s.code}/answers`, {key: s.key})).answers;
  },
  async setHidden(id, hidden) {
    const s = teacher.saved();
    if (s.code === 'LOCAL') {
      local.set('zk-answers', local.get('zk-answers', []).map(a => a.id === id ? {...a, hidden} : a));
      return;
    }
    await call(`classes/${s.code}/answers/${id}`, {method: 'PATCH', body: {hidden}, key: s.key});
  },
  // switch a single answer off or on again
  async setOff(id, q, off) {
    const s = teacher.saved(), change = a => ({...a, off: [...(a.off || []).filter(x => x !== q), ...(off ? [q] : [])]});
    if (s.code === 'LOCAL') { local.set('zk-answers', local.get('zk-answers', []).map(a => a.id === id ? change(a) : a)); return; }
    await call(`classes/${s.code}/answers/${id}`, {method: 'PATCH', body: {q, off}, key: s.key});
  },
  async removeAnswers(ids) {
    const s = teacher.saved();
    if (s.code === 'LOCAL') { local.set('zk-answers', local.get('zk-answers', []).filter(a => !ids.includes(a.id))); return; }
    for (const id of ids) await call(`classes/${s.code}/answers/${id}`, {method: 'DELETE', key: s.key});
  },
  // answers from a pupil's link or QR code: {nick, again}
  async addShared(text) {
    const cls = teacher.saved()?.code === 'LOCAL' ? local.get('zk-class') : null, a = await readAnswers(text);
    if (!cls || a.cls !== cls.id) throw Object.assign(new Error('other class'), {other: true});
    const before = local.get('zk-answers', []).some(x => x.cid && x.cid === a.cid);
    await teacher.importAnswers([a]);
    return {nick: local.get('zk-answers', []).find(x => x.cid === a.cid)?.nick || a.nick, again: before, n: Object.keys(a.answers).length};
  },
  // the whole class with its world, as a file and back
  async everything(settings, answers) {
    const s = teacher.saved();
    const world = s?.code === 'LOCAL' && local.get('zk-world');
    const site = s?.code === 'LOCAL' && settings.place?.realMap && local.get('zk-site');
    return {kind: 'zukunft-klasse', id: s?.code === 'LOCAL' ? local.get('zk-class')?.id : undefined,
      settings, answers, ...(site ? {site} : {}), ...(world ? {world} : {})};
  },
  async restore(file) {
    if (file?.kind !== 'zukunft-klasse' || !file.settings?.place || !Array.isArray(file.answers)) throw new Error('not a class');
    // Keep the exact map under the pins, including for a school outside a
    // town centre. Older exports contain just the coordinates.
    const {E, N, realMap} = file.settings.place;
    let site = null;
    if (realMap && Number.isFinite(E) && Number.isFinite(N)) {
      if (file.site) {
        if (checkSite(file.site) || Math.hypot(file.site.E - E, file.site.N - N) > 2) throw new Error('wrong map');
        site = unpackSite(file.site);
      } else {
        const {shippedSite} = await import('./orte.js');
        site = await shippedSite(E, N).catch(() => null);
      }
    }
    await teacher.create({...file.settings, id: file.id});
    await teacher.importAnswers(file.answers);
    if (site) await teacher.saveSite(site);
    if (file.world?.plan) await teacher.savePlan(file.world);
  },
  async worldLink(site, base = location.href) {
    const {catalog} = await import('./geo.js');
    return new URL(`welt.html#plan=${await packWorld(local.get('zk-world'), site ? catalog(site) : [])}`, base).href;
  },
  // answers from files or the examples: [{id, cid, nick, answers, spots, hidden, off, demo}]
  async importAnswers(list) {
    const s = teacher.saved();
    if (s.code !== 'LOCAL') return (await call(`classes/${s.code}/import`, {method: 'POST', body: {answers: list}, key: s.key})).added;
    const all = local.get('zk-answers', []); let added = 0;
    for (const a of list) {
      const e = cleanEntry(a), origin = demoFor(a.centre), old = a.cid && all.find(x => x.cid === a.cid);
      if (origin) e.spots = movePins(e.spots, {...origin, realMap:true}, local.get('zk-class')?.place);
      if (!Object.keys(e.answers).length || (a.id && all.some(x => x.id === a.id))) continue;
      if (old) { Object.assign(old, e); added++; continue; } // the same pupil once more
      all.push({...e, id: a.id || uid(), ...(a.cid ? {cid: a.cid} : {}), nick: freeNick(a.nick, all.map(x => x.nick)), at: a.at || new Date().toISOString(), hidden: Boolean(a.hidden), off: a.off || [], ...(a.demo ? {demo: true} : {})}); added++;
    }
    local.set('zk-answers', all); return added;
  },
  async brief() {
    const s = teacher.saved();
    return call(`classes/${s.code}/brief`, {key:s.key});
  },
  async generate(review) {
    const s = teacher.saved();
    return call(`classes/${s.code}/generate`, {method: 'POST', body: review ? {approved:true, review} : {}, key: s.key});
  },
  async generateStatus() {
    const s = teacher.saved();
    return call(`classes/${s.code}/generate`, {key: s.key});
  },
  async savePlan(bundle) {
    const s = teacher.saved();
    if (s?.code && s.code !== 'LOCAL') return call(`classes/${s.code}/plan`, {method: 'PUT', body: bundle, key: s.key});
    local.set('zk-world', bundle);
  },
  // the real map around the school (see geo.js)
  async saveSite(site) {
    const packed = packSite(await attachSpots(site));
    const s = teacher.saved();
    if (s?.code && s.code !== 'LOCAL') return call(`classes/${s.code}/site`, {method: 'PUT', body: packed, key: s.key});
    try { localStorage.setItem('zk-site', JSON.stringify(packed)); } catch { throw new Error('Speicher voll'); }
  },
  async loadSite() {
    const s = teacher.saved();
    if (!s) return null;
    try { return await attachSpots(unpackSite(s.code === 'LOCAL' ? local.get('zk-site') : await call(`classes/${s.code}/site`))); } catch { return null; }
  },
  async forgetSite() {
    const s = teacher.saved();
    if (s?.code && s.code !== 'LOCAL') return call(`classes/${s.code}/site`, {method: 'DELETE', key: s.key}).catch(() => {});
    localStorage.removeItem('zk-site');
  },
  worldUrl() {
    const s = teacher.saved();
    return s?.code && s.code !== 'LOCAL' ? `welt.html?k=${s.code}` : 'welt.html?lokal=1';
  },
};

// --- pupil side ---
export const pupil = {
  async classFor(code, link = null) {
    if (link) return readClass(link);
    if (code) return call(`classes/${encodeURIComponent(code.trim().toUpperCase())}`);
    const c = local.get('zk-class') || {code: 'LOCAL', place: {name: ''}, questions: 'short', lang: null};
    return {...c, hasWorld: Boolean(localStorage.getItem('zk-world'))};
  },
  // `cid` is the same when a pupil has to press "send" again, so nothing arrives twice
  async send(cls, entry) {
    // nothing leaves the device by itself: the teacher takes it from the screen
    if (cls.code === 'LINK') return {handIn: await packAnswers(cls, entry), nick: entry.nick};
    if (cls.code && cls.code !== 'LOCAL') { const r = await call(`classes/${cls.code}/answers`, {method: 'POST', body: entry}); return {local: false, nick: r.nick || entry.nick, at: r.at}; }
    const all = local.get('zk-answers', []), again = entry.cid && all.find(a => a.cid === entry.cid), at = new Date().toISOString();
    const nick = again ? again.nick : freeNick(entry.nick, all.map(a => a.nick));
    if (again) Object.assign(again, cleanEntry(entry));
    else all.push({...cleanEntry(entry), id: uid(), cid: entry.cid, nick, at, hidden: false});
    local.set('zk-answers', all);
    return {local: true, nick, at};
  },
  newId: uid,
  // the class's own map, to point at
  async site(cls) {
    if (!cls.place?.realMap) return null;
    if (cls.code === 'LINK') {
      const {shippedSite, loadLiveSite} = await import('./orte.js');
      return await shippedSite(cls.place.E, cls.place.N).catch(() => null) || loadLiveSite(cls.place.E, cls.place.N);
    }
    return attachSpots(unpackSite(cls.code && cls.code !== 'LOCAL' ? await call(`classes/${cls.code}/site`) : local.get('zk-site')));
  },
  // is there a world built after `since`?
  async hasWorld(cls, since = '') {
    const at = cls.code && cls.code !== 'LOCAL' ? (await call(`classes/${cls.code}`)).worldAt : local.get('zk-world')?.generatedAt;
    return Boolean(at && at >= since);
  },
  draft: {
    get() {
      const draft = tab.get('zk-draft');
      if (draft && Date.now() - draft.savedAt < 30 * 60_000) return draft;
      pupil.draft.clear();
      return null;
    },
    set: d => tab.set('zk-draft', {...d, savedAt:Date.now()}),
    clear() { sessionStorage.removeItem('zk-draft'); localStorage.removeItem('zk-draft'); },
  },
  nicksTaken: () => local.get('zk-answers', []).map(a => a.nick),
};

// --- world side ---
export async function loadWorld(params) {
  if (params.get('k')) return call(`classes/${params.get('k').toUpperCase()}/plan`);
  if (params.has('lokal')) return local.get('zk-world');
  return null;
}

// the real map for a world: inside the bundle, next to the class, or the demo's
export const loadSite = async (params, bundle, onStep) => attachSpots(await mapOf(params, bundle, onStep));
async function mapOf(params, bundle, onStep) {
  if (bundle?.site) return unpackSite(bundle.site);
  if (!Number.isFinite(bundle?.place?.E) || bundle.place.realMap === false) return null;
  try {
    if (bundle.siteUrl) return unpackSite(await fetch(bundle.siteUrl).then(r => r.ok ? r.json() : null));
    if (params.get('k')) return unpackSite(await call(`classes/${params.get('k').toUpperCase()}/site`));
    if (params.has('lokal')) return unpackSite(local.get('zk-site'));
    // a shared world: the map that comes with the website if it fits well, otherwise fresh from OpenStreetMap
    const {E, N} = bundle.place, {shippedSite, loadLiveSite} = await import('./orte.js');
    return await shippedSite(E, N, {reach: 250}).catch(() => null) || await loadLiveSite(E, N, {onStep}).catch(e => { console.warn(e); return shippedSite(E, N); });
  } catch { /* no map */ }
  return null;
}

export function download(name, data) {
  const blob = new Blob([typeof data === 'string' ? data : JSON.stringify(data, null, 2)], {type: 'application/json'});
  const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(blob), download: name});
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
