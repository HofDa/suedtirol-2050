// The exhibition of a class: its town today and in 2050, its inventions, what
// it proposes, and its postcards. As a page to read, full screen for a school
// event, and as printed panels. The pictures are taken here in the browser, by
// the 3D world itself, so they always match it and no files have to be kept.
import {t, lang, applyTexts, langSwitch} from './texts.js';
import './texts-klasse.js';
import {checkPlan, giveVoices} from './plan.js';
import {DEMOS, demoFor} from './orte.js';
import {face, plainName} from './zeichen.js';
import {sourcesHtml} from './quellen.js';
import {qrSvg} from './qr.js';
import {stations, apart} from './klassenwelten.js';
import {readView, signature} from './post.js';

const $ = id => document.getElementById(id), $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
const params = new URLSearchParams(location.search), linked = /^#plan=([jz][\w-]+)/.exec(location.hash)?.[1] || null;
const klasse = !linked && /^[a-z0-9]{4,20}$/.exec(params.get('klasse') || '')?.[0] || null;
const own = !linked && !klasse && ['k', 'lokal', 'datei'].find(k => params.has(k)); // a world that only exists on this device
const demo = !linked && !klasse && !own && (demoFor(params.get('ort')) || DEMOS.brixen);
const SIZE = small ? {width: 960, height: 540} : {width: 1600, height: 900};

let bundle, plan, entry = null, show = null, posts = [], rooms = [], rest = [];
const shots = new Map(); // per room: {today, future} as addresses of pictures, and the view they were taken from

// ---------- the class and its world ----------
async function load() {
  if (linked) return (await import('./teilen.js')).readWorld(linked);
  if (own === 'datei') return JSON.parse(sessionStorage.getItem('zk-file-world') || 'null');
  if (own) return (await import('./store.js')).loadWorld(params);
  const r = await fetch(klasse ? `welten/${klasse}.json` : demo.worldUrl); return r.ok ? r.json() : null;
}
// The same world at a given spot. Only public worlds get a code to scan.
function worldHref(view) {
  const url = new URL('welt.html', location.href), q = url.searchParams;
  if (klasse) q.set('klasse', klasse); else if (demo) { q.set('ort', demo.id); q.set('zukunft', '1'); } else if (own) q.set(own, params.get(own));
  if (view) q.set('bild', view);
  if (linked) url.hash = 'plan=' + linked;
  return url.href;
}

// ---------- rooms ----------
const people = list => list.map(n => `<span class="kid">${face(n)}${esc(plainName(n))}</span>`).join(' ');
const compare = (id, name) => `<figure class="compare" data-shot="${esc(id)}"><div class="views"><b>${esc(t('wToday'))}</b><b>2050</b><input type="range" min="0" max="100" step="0.5" value="50" aria-label="${esc(name + ': ' + t('wCompare'))}"><i></i></div></figure>`;
const scan = id => klasse || demo ? `<div class="scan" data-scan="${esc(id)}"></div>` : '';
function station(p, i) {
  const said = p.strategy, waits = p.motions?.find(m => m.when !== 'always' && p.parts.some(q => q.moves.includes(m.id)))?.when;
  return `<section class="room st" id="idee-${esc(p.id)}" data-room="${esc(p.id)}">${compare(p.id, p.name || p.title)}
    <div class="tx"><h2><i class="g-no">${i + 1}</i><span lang="${bundle.lang}">${esc(p.name || p.title)}</span></h2>
      <div lang="${bundle.lang}"><p>${esc(p.description || p.text)}</p>
      ${said ? `<p class="said">${esc(said.text)}</p>` : p.why ? `<p><b>${esc(t('wWhy'))}</b> ${esc(p.why)}</p>` : ''}</div>
      ${waits ? `<p class="muted noshow">${esc(t('wMoves_' + waits))}</p>` : ''}
      <p class="who">${esc(t('wFrom'))} ${people(p.contributors)}</p>
      <p class="noprint noshow"><a data-there="${esc(p.id)}" href="${esc(worldHref())}">${esc(t('xThere'))}</a></p>${scan(p.id)}</div></section>`;
}
const wall = (id, title, items) => items.length ? `<section class="room wall" data-room="${id}"><h2>${esc(title)}</h2><ul class="n${Math.min(items.length, 7)}" lang="${bundle.lang}">${items.map(i => `<li>${i}</li>`).join('')}</ul></section>` : '';
function card(c, i) {
  return `<section class="room st post" data-room="post-${i}">${c.view ? `<figure class="compare" data-shot="post-${i}"><div class="views"></div></figure>` : ''}
    <div class="tx"><h2>${esc(t('poFrom', {o: signature(c)}))}</h2>${c.to ? `<p class="muted">${esc(t('xTo', {o: c.to}))}</p>` : ''}<p class="message" lang="${esc(c.lang)}">${esc(c.message)}</p>${c.view ? scan('post-' + i) : ''}</div></section>`;
}
function paint() {
  const town = entry?.town || bundle.place?.name || demo?.name[lang] || '', made = bundle.answerCount;
  document.title = `${plan.title} · ${t('wExhibition')}`;
  $('rooms').innerHTML = `<section class="room title" data-room="start">
      <div class="tx"><p class="eyebrow">${esc([town, entry?.group].filter(Boolean).join(', '))}</p><h1 lang="${bundle.lang}">${esc(plan.title)}</h1>
        ${plan.tagline ? `<p class="lead" lang="${bundle.lang}">${esc(plan.tagline)}</p>` : ''}
        <p class="muted">${demo ? esc(t('wExampleNote')) : made ? esc(t('xMade', {n: made})) : ''}</p>
        <div class="row noprint noshow"><a class="btn" href="${esc(worldHref())}">${esc(t('xOpen'))}</a><button type="button" class="btn sec" id="play">${esc(t('xShow'))}</button><button type="button" class="btn sec" id="print">${esc(t('xPrint'))}</button><span class="muted" id="progress" role="status"></span></div>
        ${scan('start')}</div>
      ${compare('start', plan.title)}
      <p class="summary" lang="${bundle.lang}">${esc(plan.summary)}</p></section>
    ${rooms.map(station).join('')}
    ${wall('care', t('xCare'), plan.places.filter(p => p.type === 'voice').map(p => `<b>${esc(p.name)}</b> ${esc(p.why)} <span class="muted">${people(p.contributors)}</span>`))}
    ${wall('steps', t('wFirstSteps'), plan.first_steps.map(q => `<b>${esc(q.title)}</b> ${esc(q.text)}${q.who ? ` <span class="muted">${esc(t('wWho'))} ${esc(q.who)}</span>` : ''}`))}
    ${wall('rules', t('wAgreements'), plan.agreements.map(a => `<b>${esc(a.title)}</b> ${esc(a.text)}`))}
    ${wall('voices', t('wVoices'), plan.voices.map(v => `<q>${esc(v.text)}</q> <span class="muted">${people([v.from])}</span>`))}
    ${wall('talk', t('wTensions'), plan.tensions.map(q => `<b>${esc(q.topic)}</b> ${q.sides.map(esc).join(' / ')} ${esc(q.question)}`))}
    ${posts.map(card).join('')}
    ${rest.length ? `<section class="room noshow more"><h2>${esc(t('xMore'))}</h2><ul lang="${bundle.lang}">${rest.map(p => `<li>${esc(p.name || p.title)}</li>`).join('')}</ul></section>` : ''}`;
  $('foot').innerHTML = sourcesHtml(lang, false);
  $('play').onclick = () => startShow(); $('print').onclick = async () => { $('print').disabled = true; await taken; $('print').disabled = false; window.print(); };
  for (const input of $$('.compare input')) input.oninput = () => cut(input.parentElement, +input.value);
  for (const id of shots.keys()) hang(id);
  for (const el of $$('[data-scan]')) if (!el.firstChild) code(el, worldHref());
}
const cut = (box, v) => { box.style.setProperty('--cut', v + 'cqw'); const input = box.querySelector('input'); if (input) input.value = v; };
const code = (el, href) => { el.innerHTML = `${qrSvg(href, 120)}<span>${esc(t('xScan'))}</span>`; };

// ---------- pictures ----------
// puts finished pictures on the wall, also after the language has changed
function hang(id) {
  const s = shots.get(id), box = $$('[data-shot]').find(e => e.dataset.shot === id)?.querySelector('.views'); if (!s || !box) return;
  box.querySelectorAll('img, .g-no').forEach(e => e.remove()); box.classList.toggle('single', !s.today); box.classList.add('ready');
  box.insertAdjacentHTML('afterbegin', [s.today, s.future].filter(Boolean).map(src => `<img src="${src}" alt="" width="${SIZE.width}" height="${SIZE.height}">`).join(''));
  const href = worldHref(s.view);
  $$('[data-there]').filter(e => e.dataset.there === id).forEach(e => { e.href = href; }); $$('[data-scan]').filter(e => e.dataset.scan === id).forEach(e => code(e, href));
  if (s.spots?.length) {
    const {width, height} = box.getBoundingClientRect(), at = apart(s.spots.map(p => ({x: p.x * width, y: p.y * height})), 34, width, height);
    box.insertAdjacentHTML('beforeend', s.spots.map((p, i) => { const n = rooms.findIndex(r => r.id === p.id), r = rooms[n]; return `<a class="g-no" href="#idee-${esc(p.id)}" style="--x:${(at[i].x / width).toFixed(4)};--y:${(at[i].y / height).toFixed(4)}" aria-label="${esc(r.name || r.title)}">${n + 1}</a>`; }).join(''));
  }
}
let taken = null, wanted = null;
async function takePictures() {
  const queue = [{id: 'start', spots: rooms.map(p => p.id)}, ...rooms.map(p => ({id: p.id, place: p.id})), ...posts.map((c, i) => c.view && {id: 'post-' + i, view: readView(c.view), both: false}).filter(Boolean)], n = queue.length;
  const tell = text => { const el = $('progress'); if (el) el.textContent = text; };
  try {
    if (!document.createElement('canvas').getContext('webgl2')) throw Error('no WebGL');
    const frame = document.createElement('iframe'), url = new URL(worldHref()); url.searchParams.set('ruhig', '1'); url.searchParams.set('zukunft', '1');
    frame.src = url.href; frame.width = SIZE.width / 1.25; frame.height = SIZE.height / 1.25; frame.tabIndex = -1; frame.title = ''; $('stage').append(frame);
    tell(t('xPictures', {i: 0, n}));
    const world = await until(() => frame.contentWindow?.zukunft?.exhibit && !frame.contentDocument.getElementById('loading') && frame.contentWindow.zukunft, 60000);
    while (queue.length) {
      // first what is on the screen, then the rest from top to bottom
      const near = id => { const el = $$('[data-room]').find(e => e.dataset.room === id), r = el?.getBoundingClientRect(); return !r || !r.height ? 1e6 : Math.max(0, r.top - innerHeight, -r.bottom); };
      const at = Math.max(0, wanted ? queue.findIndex(q => q.id === wanted) : 0) || queue.reduce((b, q, i) => near(q.id) < near(queue[b].id) ? i : b, 0);
      const [job] = queue.splice(at, 1), s = await world.exhibit({...SIZE, ...job});
      shots.set(job.id, {view: s.view, spots: s.spots, future: URL.createObjectURL(s.future), today: s.today && URL.createObjectURL(s.today)});
      hang(job.id); tell(queue.length ? t('xPictures', {i: n - queue.length, n}) : ''); await sleep(0);
    }
  } catch (e) {
    console.warn(e); tell(t('xNoPictures')); $('rooms').classList.add('no-pictures');
  } finally { $('stage').replaceChildren(); $('rooms').removeAttribute('aria-busy'); }
}
async function until(ready, ms) { for (const end = Date.now() + ms; Date.now() < end; await sleep(120)) { const v = ready(); if (v) return v; } throw Error('timeout'); }

// ---------- full screen, one room after the other ----------
const words = el => el.innerText.split(/\s+/).length;
async function startShow() {
  const list = $$('.room:not(.noshow)'); show = {list, i: -1, run: true};
  document.body.classList.add('show'); $('showBar').hidden = false;
  document.documentElement.requestFullscreen?.().catch(() => {});
  try { show.lock = await navigator.wakeLock?.request('screen'); } catch { /* the screen may dim */ }
  go(0);
}
function go(i) {
  if (!show) return;
  clearTimeout(show.timer); cancelAnimationFrame(show.wipe); show.i = (i + show.list.length) % show.list.length;
  const el = show.list[show.i], box = el.querySelector('.views:not(.single)'); wanted = el.dataset.room;
  show.list.forEach(e => e.classList.toggle('on', e === el)); el.scrollTop = 0;
  $('showAt').textContent = `${show.i + 1} / ${show.list.length}`; $('showRun').textContent = t(show.run ? 'xPause' : 'xPlay');
  const read = Math.max(9000, Math.min(26000, 4500 + words(el) * 330));
  if (box) {
    // two seconds of today, then 2050 moves in
    cut(box, calm ? 50 : 100);
    if (!calm) { const from = performance.now() + 2200, step = now => { const k = Math.max(0, Math.min(1, (now - from) / 3200)); cut(box, 100 * (1 - k * k * (3 - 2 * k))); if (k < 1) show.wipe = requestAnimationFrame(step); }; show.wipe = requestAnimationFrame(step); }
  }
  if (show.run) show.timer = setTimeout(() => go(show.i + 1), read);
}
function endShow() {
  if (!show) return;
  clearTimeout(show.timer); cancelAnimationFrame(show.wipe); show.lock?.release?.().catch(() => {});
  const el = show.list[show.i]; show = wanted = null; $('showBar').hidden = true; document.body.classList.remove('show');
  $$('.room.on').forEach(e => e.classList.remove('on')); $$('.compare .views:not(.single)').forEach(b => cut(b, 50));
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  el?.scrollIntoView({block: 'start'}); $('play').focus({preventScroll: true});
}
const toggleRun = () => { show.run = !show.run; if (show.run) go(show.i + 1); else { clearTimeout(show.timer); $('showRun').textContent = t('xPlay'); } };
$('showBack').onclick = () => go(show.i - 1); $('showNext').onclick = () => go(show.i + 1); $('showRun').onclick = toggleRun; $('showEnd').onclick = endShow;
addEventListener('keydown', e => {
  if (!show) return;
  const act = {ArrowRight: () => go(show.i + 1), PageDown: () => go(show.i + 1), ArrowLeft: () => go(show.i - 1), PageUp: () => go(show.i - 1), Escape: endShow, ' ': () => e.target.closest('button') ? null : toggleRun()}[e.key];
  if (act && !(e.key === ' ' && e.target.closest('button')) && e.target.type !== 'range') { e.preventDefault(); act(); }
});
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && show) endShow(); });
addEventListener('beforeprint', () => $$('.compare .views:not(.single)').forEach(b => cut(b, 50)));

// ---------- start ----------
langSwitch($('langs'), () => { if (show) endShow(); applyTexts(); if (plan) paint(); });
applyTexts();
(async () => {
  bundle = await load().catch(() => null);
  plan = bundle?.plan && checkPlan(bundle.plan).plan;
  if (!plan) { $('rooms').innerHTML = `<p class="note">${esc(t('xMissing'))}</p>`; $('rooms').removeAttribute('aria-busy'); return; }
  plan = giveVoices(plan); bundle.lang ||= 'de';
  if (klasse) entry = await fetch('welten/index.json').then(r => r.json()).then(l => l.find(w => w.id === klasse)).catch(() => null) || null;
  posts = (Array.isArray(bundle.posts) ? bundle.posts : []).filter(c => c?.message && c.town).slice(0, 12);
  ({rooms, rest} = stations(plan));
  // the picture from the gallery stands in until the first one is taken here
  if (entry?.image) shots.set('start', {future: `welten/${klasse}.webp`});
  paint(); taken = takePictures();
  if (params.has('vorfuehren')) startShow();
})();
