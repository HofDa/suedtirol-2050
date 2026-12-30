import {attachSpots} from './js/entdecken.js';
// Small classroom server: serves the pages, stores classes and answers as JSON
// files in klassen/, and asks Claude to turn a class's answers into a world plan.
//
//   npm install
//   ant auth login        # or set ANTHROPIC_API_KEY
//   node server.mjs       # http://localhost:8790, also reachable from tablets in the same network
//   node server.mjs --mock   # no Claude, generate a model from the class answers locally
import http from 'node:http';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import {PLAN_SCHEMA, checkPlan} from './js/plan.js';
import {SYSTEM_PROMPT, buildUserMessage} from './js/prompt.js';
import {checkSite, packSite, unpackSite, fetchSite, inProvince, SITE_HALF} from './js/geo.js';
import {DEMOS} from './js/orte.js';
import {terrainRequests, encodeTerrain} from './js/height-grid.js';
import {synthesizeFromAnswers} from './js/sofortplan.js';
import {QUESTIONS, usableAnswers, cleanEntry, freeNick} from './js/questions.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const STORE = process.env.ZK_STORE || path.join(ROOT, 'klassen');
const SITE_CACHE = path.join(STORE, '_sites');
const PORT = Number(process.env.PORT) || 8790;
const MOCK = process.argv.includes('--mock') || process.env.ZK_MOCK === '1';
const MODEL = process.env.ZK_MODEL || 'claude-opus-5-6';
const hasCredentials = Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_PROFILE
  || existsSync(path.join(os.homedir(), '.config', 'anthropic')));
const client = MOCK ? null : new Anthropic();

await fs.mkdir(STORE, {recursive: true});

// ---------- storage ----------
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from(crypto.randomBytes(5), b => CODE_CHARS[b % CODE_CHARS.length]).join('');
const fileOf = code => path.join(STORE, `${code}.json`);
const siteOf = code => path.join(STORE, `${code}.site.json`);
async function readSite(code) { try { return await attachSpots(unpackSite(JSON.parse(await fs.readFile(siteOf(code), 'utf8')))); } catch { return null; } }
const validCode = code => /^[A-Z0-9]{4,8}$/.test(code);

async function readClass(code) {
  if (!validCode(code)) return null;
  try { return JSON.parse(await fs.readFile(fileOf(code), 'utf8')); } catch { return null; }
}
// one write at a time per class, so two pupils sending at once do not overwrite each other
const queues = new Map();
function updateClass(code, change) {
  const run = (queues.get(code) || Promise.resolve()).then(async () => {
    const data = await readClass(code);
    if (!data) return null;
    const result = await change(data);
    const tmp = fileOf(code) + '.tmp';
    await fs.writeFile(tmp, JSON.stringify(data, null, 1));
    await fs.rename(tmp, fileOf(code));
    return result ?? data;
  });
  queues.set(code, run.catch(() => {}));
  return run;
}

const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').slice(0, max);
function cleanSettings(body) {
  const p = body.place || {};
  return {
    place: {
      name: clean(p.name, 80), school: clean(p.school, 120), region: clean(p.region, 80),
      terrain: ['valley', 'slope', 'basin', 'plateau', 'lake', 'city'].includes(p.terrain) ? p.terrain : null,
      terrainHint: clean(p.terrainHint, 300),
      elevation: Number.isFinite(p.elevation) ? Math.round(p.elevation) : null,
      col: Number.isFinite(p.col) ? p.col : null, row: Number.isFinite(p.row) ? p.row : null,
      E: Number.isFinite(p.E) ? Math.round(p.E * 10) / 10 : null, N: Number.isFinite(p.N) ? Math.round(p.N * 10) / 10 : null,
      realMap: Boolean(p.realMap),
    },
    age: clean(body.age, 20) || '10-14',
    lang: ['de', 'it', 'en'].includes(body.lang) ? body.lang : 'de',
    questions: ['mini', 'short', 'long', 'custom', 'groups'].includes(body.questions) ? body.questions : 'short',
    pick: QUESTIONS.map(q => q.id).filter(id => Array.isArray(body.pick) && body.pick.includes(id)),
    own: (Array.isArray(body.own) ? body.own : []).map(q => clean(q, 240).trim()).filter(Boolean).slice(0, 3),
    dictation: body.dictation === true,
  };
}
const publicClass = d => ({code: d.code, ...d.settings, answerCount: d.answers.length, hasWorld: Boolean(d.world), worldAt: d.world?.generatedAt || null});

// ---------- Claude ----------
const jobs = new Map(); // code -> {state, started, error}

async function askClaude(settings, answers, site) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 64000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      thinking: {type: 'adaptive'},
      output_config: {effort: 'high', format: {type: 'json_schema', schema: PLAN_SCHEMA}},
      system: SYSTEM_PROMPT,
      messages: [{role: 'user', content: buildUserMessage(settings, answers, site)}],
    });
    const msg = await stream.finalMessage();
    console.log(`[claude] ${msg.model} stop=${msg.stop_reason} in=${msg.usage.input_tokens} out=${msg.usage.output_tokens}`);
    if (msg.stop_reason === 'refusal') throw new Error('Claude hat diese Anfrage abgelehnt. Bitte die Antworten prüfen und auffällige ausblenden.');
    if (msg.stop_reason === 'max_tokens') throw new Error('Der Plan wurde zu lang. Bitte noch einmal versuchen.');
    if (msg.stop_reason === 'schema_enforcement_failed') { console.log('[claude] schema not met, retrying'); continue; }
    const text = msg.content.filter(b => b.type === 'text').at(-1)?.text;
    const {plan, errors, warnings} = checkPlan(text || '');
    if (plan) { if (warnings.length) console.log('[claude] repaired:', warnings.join('; ')); return plan; }
    console.log('[claude] unusable plan:', errors.join('; '));
  }
  throw new Error('Claude hat keinen brauchbaren Plan geliefert. Bitte noch einmal versuchen.');
}

async function generate(code) {
  const data = await readClass(code);
  const answers = usableAnswers(data.answers);
  const site = data.settings.place.realMap ? await readSite(code) : null;
  let plan;
  if (MOCK) {
    await new Promise(r => setTimeout(r, 800));
    plan = synthesizeFromAnswers(answers, site, data.settings.place, data.settings.lang).plan;
  } else {
    plan = await askClaude(data.settings, answers, site);
  }
  await updateClass(code, d => { d.world = {plan, place: d.settings.place, generatedAt: new Date().toISOString(), answerCount: answers.length}; });
}

function describeError(e) {
  if (e instanceof Anthropic.AuthenticationError) return 'Der Server hat keinen gültigen Claude-Zugang (ant auth login oder ANTHROPIC_API_KEY).';
  if (e instanceof Anthropic.RateLimitError) return 'Claude ist gerade ausgelastet. Bitte in einer Minute noch einmal versuchen.';
  if (e instanceof Anthropic.APIError) return `Claude-Fehler ${e.status ?? ''}: ${e.message}`;
  return e.message || String(e);
}

// ---------- http ----------
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.bin': 'application/octet-stream', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.md': 'text/plain; charset=utf-8'};
const COMPRESSIBLE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.bin', '.svg', '.webmanifest', '.md']);
const pickEnc = req => {
  const ae = String(req?.headers?.['accept-encoding'] || '');
  return /\bbr\b/.test(ae) ? 'br' : /\bgzip\b/.test(ae) ? 'gzip' : null;
};
const zipBuf = (buf, enc, q = 5) => enc === 'br'
  ? zlib.brotliCompressSync(buf, {params: {[zlib.constants.BROTLI_PARAM_QUALITY]: q}})
  : zlib.gzipSync(buf, {level: 6});

const send = (res, status, body, req = null) => {
  const raw = Buffer.from(JSON.stringify(body));
  const enc = raw.length > 1024 ? pickEnc(req) : null;
  const out = enc ? zipBuf(raw, enc) : raw;
  const headers = {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': out.length};
  if (enc) { headers['content-encoding'] = enc; headers.vary = 'Accept-Encoding'; }
  res.writeHead(status, headers);
  res.end(out);
};

async function body(req, limit = 300_000) {
  let size = 0; const chunks = [];
  for await (const c of req) { size += c.length; if (size > limit) throw Object.assign(new Error('zu groß'), {status: 413}); chunks.push(c); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { throw Object.assign(new Error('kein JSON'), {status: 400}); }
}
const keyOk = (data, req) => {
  const given = Buffer.from(String(req.headers['x-teacher-key'] || ''));
  const want = Buffer.from(data.key);
  return given.length === want.length && crypto.timingSafeEqual(given, want);
};

const MAX_ANSWERS = 200;
const fail = (status, message) => { throw Object.assign(new Error(message), {status}); };
// The addresses tablets in the same network can use. Virtual adapters
// (containers, virtual machines, VPNs) lead nowhere from a tablet.
const lanUrls = () => Object.entries(os.networkInterfaces()).filter(([name]) => !/^(docker|veth|br-|virbr|vmnet|vboxnet|tun|tap|wg|tailscale|zt|utun)/i.test(name))
  .flatMap(([, list]) => list || []).filter(i => i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254.')).map(i => `http://${i.address}:${PORT}/`);
const fromHere = req => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);

// a light brake against a device sending hundreds of answers; a whole school
// may share one address when the server is on the internet
const recent = new Map();
const tooMany = ip => {
  const now = Date.now(), list = (recent.get(ip) || []).filter(t => now - t < 60_000);
  list.push(now); recent.set(ip, list);
  return list.length > 90;
};

const siteCache = new Map(); // class code -> {mtimeMs, raw, br, gzip}
const siteJobs = new Map(); // cacheKey -> Promise<Buffer>
async function getOrFetchLiveSite(E, N, schoolName) {
  const k = `${Math.round(E / 50)}_${Math.round(N / 50)}`;
  const f = path.join(SITE_CACHE, `${k}.json`);
  try {
    const st = await fs.stat(f);
    if (Date.now() - st.mtimeMs < 30 * 86400e3) return await fs.readFile(f);
  } catch { /* cache miss */ }
  let p = siteJobs.get(k);
  if (!p) {
    p = (async () => {
      await fs.mkdir(SITE_CACHE, {recursive: true});
      const site = await fetchSite(E, N, {schoolName: schoolName || null});
      const buf = Buffer.from(JSON.stringify(packSite(site)));
      const tmp = f + '.tmp';
      await fs.writeFile(tmp, buf);
      await fs.rename(tmp, f);
      return buf;
    })().finally(() => siteJobs.delete(k));
    siteJobs.set(k, p);
  }
  return p;
}

// A class opening the same town shares one pair of provincial requests.
// Only registered demos are accepted. Bound both the in-flight and retained grids.
const terrainJobs = new Map(), terrainCache = new Map();
async function demoTerrain(req, res, id, lite) {
  if (!Object.hasOwn(DEMOS, id)) return send(res, 404, {error: 'Ort unbekannt'});
  const key = id + ':' + lite;
  let entry = terrainCache.get(key);
  if (!entry || entry.expires <= Date.now()) {
    let job = terrainJobs.get(key);
    if (!job) {
      if (terrainJobs.size >= 6) return send(res, 503, {error: 'Terrain ausgelastet'});
      const site = {...DEMOS[id], half: SITE_HALF};
      job = Promise.all(terrainRequests(site, lite, AbortSignal.timeout(6000))).then(grids => {
        const value = {raw: encodeTerrain(grids, {allowFloat32: true}), expires: Date.now() + 86400e3};
        if (terrainCache.size >= 24) terrainCache.delete(terrainCache.keys().next().value);
        terrainCache.set(key, value);
        return value;
      }).finally(() => terrainJobs.delete(key));
      terrainJobs.set(key, job);
    }
    try { entry = await job; }
    catch { return send(res, 502, {error: 'Höhendaten nicht verfügbar'}); }
  }
  const enc = pickEnc(req);
  const out = await compressed(entry, enc);
  res.writeHead(200, {'content-type': TYPES['.bin'], 'content-length': out.length,
    'cache-control': 'public, max-age=86400', vary: 'Accept-Encoding',
    ...(enc ? {'content-encoding': enc} : {})});
  res.end(out);
}

async function api(req, res, parts, url) {
  const [, code, sub, id] = parts; // classes/:code/:sub/:id
  if (parts[0] === 'terrain' && req.method === 'GET') return demoTerrain(req, res, code, url.searchParams.get('lite') === '1');
  if (parts[0] === 'health') return send(res, 200, {ok: true, claude: MOCK || hasCredentials, mock: MOCK, ...(fromHere(req) ? {lan: lanUrls()} : {})});
  if (parts[0] === 'site' && req.method === 'GET') {
    const E = Number(url?.searchParams.get('E')), N = Number(url?.searchParams.get('N'));
    if (!Number.isFinite(E) || !Number.isFinite(N) || !inProvince(E, N)) return send(res, 400, {error: 'Koordinaten außerhalb Südtirols'});
    const raw = await getOrFetchLiveSite(E, N, clean(url?.searchParams.get('school') || '', 120));
    const enc = raw.length > 1024 ? pickEnc(req) : null;
    const out = enc ? zipBuf(raw, enc) : raw;
    const headers = {'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=86400', 'content-length': out.length};
    if (enc) { headers['content-encoding'] = enc; headers.vary = 'Accept-Encoding'; }
    res.writeHead(200, headers); return res.end(out);
  }
  if (parts[0] !== 'classes') return send(res, 404, {error: 'unbekannt'});

  if (!code && req.method === 'POST') {
    const settings = cleanSettings(await body(req));
    let c; do c = newCode(); while (existsSync(fileOf(c)));
    const key = crypto.randomBytes(18).toString('base64url');
    await fs.writeFile(fileOf(c), JSON.stringify({code: c, key, created: new Date().toISOString(), settings, answers: [], world: null}, null, 1));
    return send(res, 201, {code: c, key});
  }
  const data = await readClass(String(code || '').toUpperCase());
  if (!data) return send(res, 404, {error: 'Klasse nicht gefunden'});
  const C = data.code;

  if (!sub) {
    if (req.method === 'GET') return send(res, 200, publicClass(data));
    if (req.method === 'PUT') {
      if (!keyOk(data, req)) return send(res, 403, {error: 'kein Zugriff'});
      const settings = cleanSettings(await body(req));
      await updateClass(C, d => { d.settings = settings; });
      return send(res, 200, {ok: true});
    }
    if (req.method === 'DELETE') {
      if (!keyOk(data, req)) return send(res, 403, {error: 'kein Zugriff'});
      await (queues.get(C) || Promise.resolve());
      await Promise.all([fileOf(C), siteOf(C)].map(f => fs.rm(f, {force: true})));
      jobs.delete(C); siteCache.delete(C);
      return send(res, 200, {ok: true});
    }
  }
  if (sub === 'answers') {
    if (req.method === 'POST' && !id) {
      if (tooMany(req.socket.remoteAddress)) return send(res, 429, {error: 'zu viele Antworten'});
      const b = await body(req, 60_000), entry = cleanEntry(b), cid = clean(b.cid, 24);
      if (!Object.keys(entry.answers).length) return send(res, 400, {error: 'keine Antworten'});
      let done = null;
      await updateClass(C, d => {
        const again = cid && d.answers.find(a => a.cid === cid);
        if (again) { Object.assign(again, entry); done = again; return; } // sent twice: the later one counts
        if (d.answers.length >= MAX_ANSWERS) fail(409, 'Diese Klasse ist voll');
        done = {id: crypto.randomBytes(6).toString('hex'), ...(cid ? {cid} : {}), nick: freeNick(clean(b.nick, 40), d.answers.map(a => a.nick)), ...entry, at: new Date().toISOString(), hidden: false};
        d.answers.push(done);
      });
      if (!done) return send(res, 404, {error: 'Klasse nicht gefunden'});
      return send(res, 201, {id: done.id, nick: done.nick, at: new Date().toISOString()});
    }
    if (!keyOk(data, req)) return send(res, 403, {error: 'kein Zugriff'});
    if (req.method === 'GET') return send(res, 200, {answers: data.answers});
    if (req.method === 'PATCH' && id) {
      const b = await body(req);
      await updateClass(C, d => {
        const a = d.answers.find(x => x.id === id); if (!a) return;
        if ('hidden' in b) a.hidden = Boolean(b.hidden);
        if (typeof b.q === 'string' && b.q in a.answers) a.off = [...(a.off || []).filter(q => q !== b.q), ...(b.off ? [b.q] : [])];
      });
      return send(res, 200, {ok: true});
    }
    if (req.method === 'DELETE' && id) {
      await updateClass(C, d => { d.answers = d.answers.filter(a => a.id !== id); });
      return send(res, 200, {ok: true});
    }
  }
  if (sub === 'import' && req.method === 'POST') { // the teacher brings answers from files, or the examples
    if (!keyOk(data, req)) return send(res, 403, {error: 'kein Zugriff'});
    const b = await body(req, 2_000_000); let added = 0;
    await updateClass(C, d => {
      for (const a of Array.isArray(b.answers) ? b.answers : []) {
        const entry = cleanEntry(a), old = clean(a?.id, 24);
        if (!Object.keys(entry.answers).length || (old && d.answers.some(x => x.id === old)) || d.answers.length >= MAX_ANSWERS) continue;
        d.answers.push({id: /^[a-z0-9-]{4,24}$/i.test(old) ? old : crypto.randomBytes(6).toString('hex'), nick: freeNick(clean(a.nick, 40), d.answers.map(x => x.nick)), ...entry,
          at: Number.isFinite(Date.parse(a.at)) ? a.at : new Date().toISOString(), hidden: Boolean(a.hidden), off: (Array.isArray(a.off) ? a.off : []).filter(q => q in entry.answers), ...(a.demo ? {demo: true} : {})});
        added++;
      }
    });
    return send(res, 200, {added});
  }
  if (sub === 'generate') {
    if (!keyOk(data, req)) return send(res, 403, {error: 'kein Zugriff'});
    const job = jobs.get(C);
    if (req.method === 'GET') return send(res, 200, job || {state: data.world ? 'done' : 'idle'});
    if (req.method === 'POST') {
      if (job?.state === 'running') return send(res, 202, job);
      if (!usableAnswers(data.answers).length) return send(res, 400, {error: 'Es sind noch keine Antworten eingeblendet.'});
      if (!MOCK && !hasCredentials) return send(res, 503, {error: 'Der Server hat keinen Claude-Zugang (ant auth login oder ANTHROPIC_API_KEY).'});
      const j = {state: 'running', started: Date.now()};
      jobs.set(C, j);
      generate(C).then(() => { j.state = 'done'; }, e => { console.error('[generate]', e); j.state = 'error'; j.error = describeError(e); });
      return send(res, 202, j);
    }
  }
  if (sub === 'site') {
    if (req.method === 'GET') {
      try {
        // a whole class opens the map at once: read and compress it only once
        const {mtimeMs} = await fs.stat(siteOf(C));
        let entry = siteCache.get(C);
        if (entry?.mtimeMs !== mtimeMs) { entry = {mtimeMs, raw: await fs.readFile(siteOf(C))}; if (siteCache.size > 40) siteCache.clear(); siteCache.set(C, entry); }
        const enc = entry.raw.length > 1024 ? pickEnc(req) : null, out = await compressed(entry, enc);
        const headers = {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': out.length};
        if (enc) { headers['content-encoding'] = enc; headers.vary = 'Accept-Encoding'; }
        res.writeHead(200, headers); return res.end(out);
      } catch { return send(res, 404, {error: 'Keine Karte'}); }
    }
    if (!keyOk(data, req)) return send(res, 403, {error: 'kein Zugriff'});
    if (req.method === 'PUT') {
      const site = await body(req, 12_000_000);
      const err = checkSite(site);
      if (err) return send(res, 400, {error: err});
      await fs.writeFile(siteOf(C), JSON.stringify(packSite(site)));
      return send(res, 200, {ok: true});
    }
    if (req.method === 'DELETE') { await fs.rm(siteOf(C), {force: true}); return send(res, 200, {ok: true}); }
  }
  if (sub === 'plan') {
    if (req.method === 'GET') return data.world ? send(res, 200, data.world, req) : send(res, 404, {error: 'Noch keine Welt'});
    if (req.method === 'PUT') {
      if (!keyOk(data, req)) return send(res, 403, {error: 'kein Zugriff'});
      const b = await body(req, 400_000);
      const {plan, errors} = checkPlan(b.plan);
      if (!plan) return send(res, 400, {error: errors.join('; ')});
      await updateClass(C, d => { d.world = {plan, place: d.settings.place, generatedAt: new Date().toISOString(), answerCount: usableAnswers(d.answers).length}; });
      return send(res, 200, {ok: true});
    }
  }
  return send(res, 405, {error: 'nicht erlaubt'});
}

// Module preloads arrive together. Compress off the event loop and share
// in-flight work between pupils opening the same page at the same time.
const brotli = promisify(zlib.brotliCompress), gzip = promisify(zlib.gzip);
function compressed(entry, enc) {
  if (!enc) return entry.raw;
  if (!entry[enc]) {
    const job = enc === 'br'
      ? brotli(entry.raw, {params: {[zlib.constants.BROTLI_PARAM_QUALITY]: 6}})
      : gzip(entry.raw);
    entry[enc] = job.catch(err => { entry[enc] = null; throw err; });
  }
  return entry[enc];
}
const fileCache = new Map(); // full -> {mtimeMs, size, etag, raw, br, gzip}

async function file(req, res, rel) {
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  const full = path.join(ROOT, rel);
  const top = rel.split('/')[0];
  if (!full.startsWith(ROOT + path.sep) || rel.split('/').some(s => s.startsWith('.')) || ['node_modules', 'klassen', 'eingang'].includes(top) || /^klasse-.*\.json$/.test(top)) { // pupils' answers stay private
    res.writeHead(404); return res.end();
  }
  try {
    const st = await fs.stat(full);
    if (!st.isFile()) { res.writeHead(404); return res.end(); }
    const etag = `W/"${st.size.toString(36)}-${Math.trunc(st.mtimeMs).toString(36)}"`;
    const cacheCtrl = (top === 'vendor' || top === 'data' || top === 'demo')
      ? 'public, max-age=3600, stale-while-revalidate=86400'
      : (top === 'js' || top === 'css')
        ? 'public, max-age=300, stale-while-revalidate=3600'
        : 'public, max-age=0, must-revalidate';
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, {etag, 'cache-control': cacheCtrl});
      return res.end();
    }
    let entry = fileCache.get(full);
    if (!entry || entry.mtimeMs !== st.mtimeMs || entry.size !== st.size) {
      let raw = await fs.readFile(full);
      // Tells the pages that a classroom server is there; the plain website works without one.
      if (rel.endsWith('.html')) raw = Buffer.from(raw.toString().replace('<html ', '<html data-server '));
      entry = {mtimeMs: st.mtimeMs, size: st.size, etag, raw, br: null, gzip: null};
      if (fileCache.size > 512) fileCache.clear();
      fileCache.set(full, entry);
    }
    const ext = path.extname(full);
    const enc = COMPRESSIBLE.has(ext) && entry.raw.length > 512 ? pickEnc(req) : null;
    const out = await compressed(entry, enc);
    const headers = {
      'content-type': TYPES[ext] || 'application/octet-stream',
      'cache-control': cacheCtrl,
      'content-length': out.length,
      etag,
      vary: 'Accept-Encoding',
    };
    if (enc) headers['content-encoding'] = enc;
    res.writeHead(200, headers);
    res.end(req.method === 'HEAD' ? undefined : out);
  } catch { res.writeHead(404); res.end('nicht gefunden'); }
}

const srv = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    if (rel.startsWith('api/')) await api(req, res, rel.slice(4).split('/').filter(Boolean), url);
    else await file(req, res, rel);
  } catch (e) {
    if (!res.headersSent) send(res, e.status || 500, {error: e.status ? e.message : 'Serverfehler'});
    if (!e.status) console.error(e);
  }
});
srv.listen(PORT, () => {
  const lan = lanUrls();
  console.log(`Unser Ort 2050 läuft auf http://localhost:${PORT}${lan.length ? '  (im Netz: ' + lan.join(', ') + ')' : ''}`);
  console.log(MOCK ? 'Testmodus mit lokalem Klassenmodell ohne KI.' : hasCredentials ? `Claude-Modell: ${MODEL}` : 'Kein Claude-Zugang gefunden: ant auth login oder ANTHROPIC_API_KEY setzen, sonst geht nur der Weg über claude.ai.');
});
