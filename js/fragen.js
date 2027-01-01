// Start page and questionnaire for pupils: a station card with a little
// background, then its questions, then a last look before sending.
import {t, pick, lang, setLang, applyTexts, langSwitch, ANIMALS} from './texts.js';
import {sign, face, plainName} from './zeichen.js';
import './texts-klasse.js';
import {GROUPS} from './gruppen.js';
import {flowFor, questionsFor, minutesFor, factsFor, wording, isYoung} from './questions.js';
import {publicCentre} from './privacy.js';
import {loadGemeinden} from './orte.js';
import {townPicker, placeLinks} from './ortswahl.js';
import {loadWorlds, worldCard} from './klassenwelten.js';
import {notesAround, forAnswer, inWords, day} from './messwerte.js';

let pupil = null, server = null, download = null;
const loadStore = async () => {
  if (!pupil) ({pupil, server, download} = await import('./store.js'));
};

const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
const SPEECH_LANG = {de: 'de-DE', it: 'it-IT', en: 'en-GB'};
let rec = null;

const view = document.getElementById('view');
const params = new URLSearchParams(location.search);
const onServer = document.documentElement.hasAttribute('data-server'); // otherwise this is the plain website
const inLink = (kind = 'k') => new RegExp(`^#${kind}=([jz][\\w-]+)`).exec(location.hash)?.[1] || null; // a class inside the link
const probe = params.has('probe'); // a teacher looks through the questions: nothing is kept
let cls = null;        // the class being answered
let flow = [];         // station cards and questions, in order
let state = null;      // {code, cid, at, nick, animal, lang, answers, spots}; at: 'intro', a key of the flow, or 'review'
let site = null;       // promise of the class's map, asked for when somebody points at it
let render = start, later = 0;

applyTexts();
langSwitch(document.getElementById('langs'), () => { if (state) { state.lang = lang; save(); } render(); });

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const classCode = () => cls.id || cls.code || 'LOCAL';
const fresh = () => ({code: classCode(), cid: pupil.newId(), at: 'intro', animal: null, nick: '', lang, answers: {}, spots: {}});
const written = id => (state.answers[id] || '').trim();
const save = () => { if (!probe) pupil.draft.set(state); };
const go = at => { state.at = at; save(); show(); scrollTo(0, 0); };

function useLang(l) {
  if (!l || l === lang) return;
  setLang(l); applyTexts();
  document.querySelectorAll('#langs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === l));
}

// When the page opens, the line comes in from the right: first the place today, then 2050
// opens up to where the slider rests. It runs once, and anyone who takes the slider stops it.
let swept = false;
function sweep(cut) {
  if (swept || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = cut.parentElement, rest = Number(cut.value), hold = 700, run = 2200;
  let at = 100, going = true;
  const show = v => { at = v; box.style.setProperty('--cut', v + 'cqw'); };
  const stop = () => { if (going) { going = false; swept = true; cut.value = at; } };
  cut.value = 100; show(100);
  for (const e of ['pointerdown', 'keydown', 'input']) cut.addEventListener(e, stop, {once: true});
  const seen = new Promise(done => { const eye = new IntersectionObserver(l => { if (l.some(q => q.isIntersecting)) { eye.disconnect(); done(); } }, {threshold: .5}); eye.observe(box); });
  Promise.all([seen, ...[...box.querySelectorAll('img')].map(i => i.decode().catch(() => {}))]).then(() => {
    let t0 = 0;
    const step = now => {
      if (!going || !cut.isConnected) return;
      swept = true; t0 ||= now;
      const k = Math.min(1, Math.max(0, now - t0 - hold) / run), e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
      show(100 + (rest - 100) * e);
      if (k < 1) requestAnimationFrame(step); else stop();
    };
    requestAnimationFrame(step);
  });
}

function start() {
  render = start;
  view.replaceChildren(document.getElementById('tpl-start').content.cloneNode(true));
  applyTexts();
  document.body.classList.add('landing');
  document.querySelector('.start-nav').hidden = false;
  document.title = t('appName');
  const field = view.querySelector('#findName'), results = view.querySelector('#foundTowns');
  let towns = [];
  const refresh = townPicker(field, results, () => towns, m => {
    location.href = `welt.html?ort=${encodeURIComponent(m.demo || m.id)}&heute=1`;
  }, {browse: true, submit: view.querySelector('#find')});
  loadGemeinden().then(list => { towns = list; refresh(); }).catch(() => {
    field.disabled = true; field.placeholder = t('noTown');
    field.form.onsubmit = e => { e.preventDefault(); location.href = 'suedtirol.html'; };
  });
  // one view, today and 2050: the line between them can be dragged
  const cut = view.querySelector('#cut'), slide = () => cut.parentElement.style.setProperty('--cut', cut.value + 'cqw');
  if (matchMedia('(max-width: 860px)').matches) cut.value = 24; // the phone shows less of the picture
  cut.setAttribute('aria-label', t('homeCompare')); cut.oninput = slide; slide(); sweep(cut);
  const shared = view.querySelector('#classWorlds');
  loadWorlds().then(list => {
    if (!list.length || !shared.isConnected) return;
    const newest = [...list].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 3);
    shared.querySelector('.cws').innerHTML = newest.map(w => worldCard({...w, best: [], group: w.name}, t)).join('');
    shared.hidden = false;
  }).catch(() => {});
  const form = view.querySelector('#join');
  if (!onServer) { website(form); return; }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const code = form.code.value.trim();
    try { await begin(code); } catch { view.querySelector('#joinMsg').innerHTML = `<span class="err">${esc(t('codeUnknown'))}</span>`; }
  });
}

// Without a server there are no codes to type in: a class comes with its link or QR code.
function website(form) {
  const msg = view.querySelector('#joinMsg'), here = (() => { try { return JSON.parse(localStorage.getItem('zk-class')); } catch { return null; } })();
  form.innerHTML = `<button class="btn sec">${esc(t('wScan'))}</button>`; view.querySelector('#joinHelp').textContent = t('wJoin');
  msg.innerHTML = here ? `${esc(t('wHere'))} <a href="./?lokal=1">${esc(here.place?.name || t('tOpenQuestionnaire'))}</a>` : '';
  view.insertAdjacentHTML('beforeend', `<p class="muted small foot">${esc(t('wFoot'))} <a href="https://github.com/HofDa/suedtirol-2050">GitHub</a></p>`);
  form.onsubmit = e => { e.preventDefault(); scanShared(); };
}
// the camera takes a class or a finished world
async function scanShared() {
  const {scan} = await import('./scan.js');
  await scan({title: t('wScan'), help: t('wScanHelp'), onData: async (kind, data) => {
    if (kind === 'plan') { location.href = `welt.html#plan=${data}`; return true; }
    if (kind !== 'k') return {ok: false, text: t('sForeign')};
    try { await begin('', data); return true; } catch { return {ok: false, text: t('wBroken')}; }
  }});
}

async function begin(code, link = null) {
  await loadStore();
  if (code) { const h = await server(); if (!h.ok) throw new Error('offline'); }
  cls = await pupil.classFor(code, link);
  document.body.classList.remove('landing');
  document.querySelector('.start-nav').hidden = true;
  site = null;
  document.body.classList.toggle('young', isYoung(cls));
  const draft = probe ? null : pupil.draft.get();
  const mine = draft && draft.at && draft.code === classCode() ? draft : null;
  useLang(mine?.lang || cls.lang);
  state = mine || fresh();
  state.answers ||= {}; state.spots ||= {};
  history.replaceState(null, '', link ? `${location.pathname}${probe ? '?probe=1' : ''}#k=${link}` : (code ? `?k=${cls.code}` : '?lokal=1') + (probe ? '&probe=1' : ''));
  // on a shared tablet these may be somebody else's answers
  if (mine && Object.values(mine.answers).some(v => v.trim())) resume(); else show();
}

function resume() {
  render = resume;
  view.innerHTML = `<div class="thanks">
    ${face(state.nick)}
    <h1>${esc(t('kResume', {n: plainName(state.nick)}))}</h1>
    <div class="row"><button class="btn big" id="yes">${esc(t('kResumeYes'))}</button><button class="btn sec" id="no">${esc(t('kResumeNo'))}</button></div></div>`;
  view.querySelector('#yes').onclick = () => show();
  view.querySelector('#no').onclick = () => { state = fresh(); pupil.draft.clear(); show(); };
}

function show() {
  render = show; clearTimeout(later);
  const grouped = cls.questions === 'groups';
  if (grouped && !GROUPS.some(g => g.id === state.group)) return intro();
  flow = flowFor(grouped ? {...cls, group: state.group} : cls);
  const step = flow.find(s => s.key === state.at);
  if (state.at === 'review') review();
  else if (!step || state.animal === null) intro();
  else if (step.chapter) station(step);
  else ask(step);
}

const privacyNote = () => esc(t(cls.questions === 'groups' ? 'kGroupPrivacy' : onServer ? 'kPrivacy' : 'kPrivacyWeb'));
const probeNote = () => probe ? `<p class="note">${esc(t('kProbe'))}</p>` : '';

// The way through the stations. Any station can be opened, so a class can also
// work on one of them together.
function way(step) {
  const at = step ? flow.indexOf(step) : flow.length;
  return `${probeNote()}<nav class="way" aria-label="${esc(t('kStations'))}">${flow.filter(s => s.chapter).map(s => {
    const own = flow.filter(x => x.no === s.no), first = flow.indexOf(own[0]), done = Math.max(0, Math.min(1, (at - first) / own.length));
    return `<button type="button" data-key="${s.key}" class="${done >= 1 ? 'done' : done > 0 || at === first ? 'now' : ''}" ${step?.no === s.no ? 'aria-current="step"' : ''} title="${esc(pick(s.chapter.name))}" aria-label="${esc(pick(s.chapter.name))}"><i style="--p:${Math.round(done * 100)}%"></i></button>`;
  }).join('')}</nav>`;
}
view.addEventListener('click', e => { const b = e.target.closest('.way button'); if (b) { stopMic(); go(b.dataset.key); } });
const heading = () => view.querySelector('h1')?.focus({preventScroll: true});

function intro() {
  const grouped = cls.questions === 'groups';
  const n = flow.filter(s => s.q).length;
  const ready = () => state.animal !== null && (!grouped || GROUPS.some(g => g.id === state.group));
  view.innerHTML = `${probeNote()}
    <h1 tabindex="-1">${esc(cls.place?.name ? t('kIntroPlace', {o: cls.place.name}) : t('kIntroTitle'))}</h1>
    <p class="lead">${esc(grouped ? t('kGroupLead') : t('kIntro', {s: flow.stations, q: n, m: minutesFor(cls)}))}</p>
    ${cls.hasWorld ? `<p><a class="btn sec" href="${worldLink()}">${esc(t('kSeeWorld'))}</a></p>` : ''}
    ${grouped ? `<fieldset class="team-picker"><legend>${esc(t('kGroupPick'))}</legend>
      ${GROUPS.map(g => {
        const c = {...cls, group: g.id};
        return `<label><input type="radio" name="group" value="${g.id}" ${state.group === g.id ? 'checked' : ''}>
          <span>${esc(pick(g.name))}<small>${esc(t('kGroupCount', {q: questionsFor(c).length, m: minutesFor(c)}))}</small></span></label>`;
      }).join('')}</fieldset>` : ''}
    <div class="card">
      <h2>${esc(t('pickAnimal'))}</h2>
      <p class="muted" style="margin:0">${esc(t('pickAnimalHelp'))}</p>
      <div class="animals">${ANIMALS.map((a, i) => `<button type="button" class="animal" data-i="${i}" aria-pressed="${state.animal === i}">${face(a.e)}${esc(pick(a))}</button>`).join('')}</div>
    </div>
    <p class="note">${privacyNote()}</p>
    <div class="nav"><span class="grow"></span><button class="btn big" id="go" ${ready() ? '' : 'disabled'}>${esc(t('join'))}</button></div>`;
  view.querySelector('.team-picker')?.addEventListener('change', e => {
    state.group = e.target.value;
    view.querySelector('#go').disabled = !ready();
  });
  view.querySelector('.animals').addEventListener('click', e => {
    const b = e.target.closest('.animal'); if (!b) return;
    state.animal = +b.dataset.i;
    view.querySelectorAll('.animal').forEach(x => x.setAttribute('aria-pressed', x === b));
    view.querySelector('#go').disabled = !ready();
  });
  view.querySelector('#go').onclick = () => {
    // one language for the whole class, so every list and every world says the same name
    const a = ANIMALS[state.animal], base = `${a.e} ${a[cls.lang] || a.de}`, taken = new Set(pupil.nicksTaken());
    // devices that cannot ask each other get higher numbers, so two foxes rarely share one
    let n = cls.link ? 10 + Math.floor(Math.random() * 90) : 1 + Math.floor(Math.random() * 9), nick;
    do nick = `${base} ${n++}`; while (taken.has(nick));
    state.nick = state.nick?.startsWith(base) ? state.nick : nick;
    go(grouped ? 'c:' + state.group : flow[0].key);
  };
}

function station(step) {
  const ch = step.chapter, young = isYoung(cls), facts = factsFor(ch, cls), i = flow.indexOf(step);
  view.innerHTML = `${way(step)}
    <section class="station">
      <p class="muted">${esc(t('kStation', {n: step.no, total: flow.stations}))}</p>
      <h1 tabindex="-1">${esc(pick(ch.name))}</h1>
      <p class="lead">${esc(pick(ch.intro))}</p>
      ${facts.length ? `<h2>${esc(t('kKnow'))}</h2><ul class="facts">${facts.map(f => `<li>${esc(pick(young && f.kid || f.text))}
        <small><a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.src)}</a></small></li>`).join('')}</ul>` : ''}
      ${ch.id === 'climate' ? `<p class="note">${esc(t('kFeel'))}</p>` : ''}
      ${(ch.id === 'today' || ch.group) && cls.place?.realMap ? '<div id="spots" hidden></div>' : ''}
    </section>
    <div class="nav"><button class="btn ghost" id="back">${esc(t('back'))}</button><span class="grow"></span><button class="btn big" id="next">${esc(t('kGo'))}</button></div>`;
  discover(view.querySelector('#spots'));
  view.querySelector('#back').onclick = () => go(i ? flow[i - 1].key : 'intro');
  view.querySelector('#next').onclick = () => go(flow[i + 1].key);
  heading();
}

// The choice belongs to the draft. Only pins explicitly attached to a
// written answer cross over to the teacher, never a browsing history.
const samePoint = (a, b) => a && b && Math.hypot(a.x - b.x, a.z - b.z) < 1;
async function discover(box) {
  if (!box) return;
  try {
    const [{kindOf, spotName, tasksFor}, s] = await Promise.all([import('./aufgaben.js'), site ||= pupil.site(cls)]);
    if (!box.isConnected || !s?.spots?.length) return;
    const links = placeLinks({...cls.place, E: s.E, N: s.N});
    const options = s.spots.map((q, i) => {
      const d = Math.round(Math.hypot(q.x, q.z) / 10) * 10;
      return `<option value="${i}" ${samePoint(q, state.focus) ? 'selected' : ''}>${esc(spotName(q))} (${esc(pick(kindOf(q).name))}, ${d} m)</option>`;
    });
    box.innerHTML = `<label for="focusSpot">${esc(t('kDiscover'))}</label>
      <select id="focusSpot"><option value="">${esc(t('kFreeSpot'))}</option>${options.join('')}</select>
      <div class="field-task" aria-live="polite"></div>
      <div class="row"><a id="seePoint" target="_blank" rel="noopener">${esc(t('kDiscoverAll'))}</a>
      <a href="${esc(links.walk)}" target="_blank" rel="noopener">${esc(t('stWalk'))}</a></div>`;
    const select = box.querySelector('select');
    const paint = () => {
      const i = select.value === '' ? -1 : Number(select.value), q = s.spots[i];
      const task = box.querySelector('.field-task');
      task.innerHTML = q ? tasksFor(s.spots, i).two.map(([subject, prompt]) =>
        `<p><b>${esc(pick(subject))}</b> ${esc(pick(prompt))}</p>`).join('') : `<p>${esc(t('kFocusHelp'))}</p>`;
      box.querySelector('#seePoint').href = links.today + (q ? '&blick=' + Math.round(q.x) + ',' + Math.round(q.z) : '');
    };
    select.onchange = () => {
      const q = s.spots[select.value];
      state.focus = q ? {x: q.x, z: q.z, n: spotName(q)} : null;
      save(); paint();
    };
    paint(); box.hidden = false;
  } catch (e) { site = null; console.warn(e); }
}

// Re-read observations without copying them into another answer. A pupil can
// choose the fieldwork point, reuse a manual pin, move it or leave it out.
function fieldNotes(q, canPin) {
  if (!q.age && !['love', 'bother', 'strategy'].includes(q.id)) return {html: '', points: []};
  const notes = q.id === 'strategy' ? ['love', 'bother'].filter(id =>
    written(id) && flow.some(step => step.q?.id === id)) : [];
  const points = [];
  if (canPin) for (const point of [state.focus, ...notes.map(id => state.spots[id])]) {
    if (point && !points.some(p => samePoint(p, point))) points.push(point);
  }
  if (!notes.length && !points.length) return {html: '', points};
  const html = `<aside class="field-notes">
    ${notes.length ? `<b>${esc(t('kYourNotes'))}</b>` : ''}
    ${notes.map(id => `<p><q>${esc(written(id))}</q>${points.length > 1 && state.spots[id]?.n ? ` (${esc(state.spots[id].n)})` : ''}</p>`).join('')}
    ${points.map((p, i) => `<button type="button" class="btn small sec" data-use="${i}">${esc(p.n || t('kPinSpot'))}: <span></span></button>`).join('')}
  </aside>`;
  return {html, points};
}

// What was measured on the walk, if this is the device it was typed in on.
// Nothing of it goes into an answer unless the pupil takes it over.
const ABOUT_PLACES = new Set(['love', 'bother', 'climate', 'strategy', 'nature']);
function walkNotes(q) {
  const place = cls.place, list = place?.realMap && (q.age || ABOUT_PLACES.has(q.id)) ? notesAround(place) : [];
  if (!list.length) return {html: '', list};
  const row = (e, i) => `<p><b>${esc(e.n)}</b> (${esc(day(e))}): ${esc(inWords(e))} <button type="button" class="btn small sec" data-take="${i}">${esc(t('kTake'))}</button></p>`;
  return {list, html: `<details class="field-notes walk-notes" ${q.age ? '' : 'open'}><summary>${esc(t('kWalkNotes'))}</summary><div>${list.map(row).join('')}</div></details>`};
}

let stopMic = () => {};
function ask(step) {
  const raw = step.q, q = wording(raw, isYoung(cls)), i = flow.indexOf(step), qs = flow.filter(s => s.q), nr = qs.indexOf(step) + 1;
  const sparks = pick(q.sparks), canPin = raw.pin && cls.place?.realMap, canSpeak = cls.dictation && SpeechRec && isSecureContext;
  const notes = fieldNotes(q, canPin), walked = walkNotes(q);
  view.innerHTML = `${way(step)}
    <p class="muted">${face(state.nick)}${esc(t('question', {n: nr, total: qs.length}))}</p>
    <h1 class="qtext" id="qtext" tabindex="-1">${esc(pick(q.q))}</h1>
    ${q.help ? `<p class="muted" id="qhelp">${esc(pick(q.help))}</p>` : ''}
    ${notes.html}${walked.html}
    <textarea class="answer" id="answer" aria-labelledby="qtext" ${q.help ? 'aria-describedby="qhelp"' : ''} placeholder="${esc(t('writeHere'))}" maxlength="2000">${esc(state.answers[q.id] || '')}</textarea>
    <div class="row tools">
      ${canPin ? `<button type="button" class="mic" id="pin">${sign('pin')}<span>${esc(t('kPin'))}</span></button>` : ''}
      ${canSpeak ? `<button type="button" class="mic" id="mic">${sign('speech')}<span>${esc(t('speak'))}</span></button>` : ''}
      <span class="pinned" id="pinned" aria-live="polite"></span>
    </div>
    ${sparks.length ? `<p class="muted" style="margin:14px 0 0">${esc(t('sparksLabel'))}</p><div class="sparks">${sparks.map(s => `<button type="button" class="spark">${esc(s)}</button>`).join('')}</div>` : ''}
    <div class="nav">
      <button class="btn ghost" id="back">${esc(t('back'))}</button>
      <span class="grow"></span>
      ${state.checking ? `<button class="btn sec" id="over">${esc(t('kToReview'))}</button>` : ''}
      <button class="btn big" id="next"></button>
    </div>`;
  const ta = view.querySelector('#answer'), next = view.querySelector('#next');
  const paint = () => {
    const has = ta.value.trim(), s = state.spots[q.id];
    view.querySelectorAll('[data-use]').forEach(button => {
      const on = Boolean(samePoint(notes.points[button.dataset.use], s));
      button.setAttribute('aria-pressed', on);
      button.querySelector('span').textContent = t(on ? 'kPinRemove' : 'kUseSpot');
    });
    view.querySelectorAll('[data-take]').forEach(b => { const on = ta.value.includes(forAnswer(walked.list[b.dataset.take])); b.disabled = on; b.textContent = t(on ? 'kTaken' : 'kTake'); });
    next.textContent = t(has ? 'next' : 'skip'); next.classList.toggle('sec', !has);
    view.querySelector('#pinned').innerHTML = s ? `${esc(t('kPinHere', {n: s.n || t('kPinSpot')}))}${has ? '' : ` <b>${esc(t('kPinWrite'))}</b>`}` : '';
  };
  const keep = () => { state.answers[q.id] = ta.value; save(); paint(); };
  paint();
  ta.addEventListener('input', keep);
  if (matchMedia('(pointer: fine)').matches) ta.focus({preventScroll: true}); else heading();

  view.querySelectorAll('[data-use]').forEach(button => button.onclick = () => {
    const point = notes.points[button.dataset.use];
    if (samePoint(state.spots[q.id], point)) delete state.spots[q.id];
    else state.spots[q.id] = {...point};
    save(); paint();
  });
  view.querySelectorAll('[data-take]').forEach(b => b.onclick = () => {
    const e = walked.list[b.dataset.take], v = ta.value.trim(), more = [v, forAnswer(e)].filter(Boolean).join(v.includes('\n') ? '\n' : ' ');
    if (more.length > ta.maxLength) return;
    ta.value = more; if (canPin && !state.spots[q.id]) state.spots[q.id] = {x: e.x, z: e.z, n: e.n};
    keep();
  });
  view.querySelector('#pin')?.addEventListener('click', () => pointAt(raw, paint));
  const mic = view.querySelector('#mic');
  stopMic = () => { if (rec) { try { rec.stop(); } catch {} rec = null; } if (mic?.isConnected) { mic.classList.remove('on'); mic.querySelector('span').textContent = t('speak'); } };
  if (mic) mic.onclick = () => {
    if (rec) { stopMic(); return; }
    rec = new SpeechRec();
    rec.lang = SPEECH_LANG[lang] || 'de-DE';
    rec.interimResults = false; rec.continuous = false;
    mic.classList.add('on'); mic.querySelector('span').textContent = t('listening');
    rec.onresult = e => {
      const spoken = Array.from(e.results).map(r => r[0]?.transcript || '').join(' ').trim();
      if (spoken) { const v = ta.value.trim(); ta.value = v ? `${v} ${spoken}` : spoken; keep(); }
    };
    rec.onend = rec.onerror = () => stopMic();
    try { rec.start(); } catch { stopMic(); }
  };
  view.querySelector('.sparks')?.addEventListener('click', e => {
    const b = e.target.closest('.spark'); if (!b) return;
    const v = ta.value.trim();
    ta.value = v ? `${v}${/[.!?,;:]$/.test(v) ? ' ' : ', '}${b.textContent}` : b.textContent;
    keep(); b.disabled = true;
  });
  const leave = at => { stopMic(); keep(); go(at); };
  view.querySelector('#back').onclick = () => leave(flow[i - 1].key);
  next.onclick = () => leave(flow[i + 1]?.key || 'review');
  view.querySelector('#over')?.addEventListener('click', () => leave('review'));
}

// ---------- point at a spot ----------
async function pointAt(q, done) {
  const box = document.getElementById('mapDialog');
  box.innerHTML = `<div class="mapdlg">
    <p id="mapHelp">${esc(t('kPinHelp'))}</p>
    <div class="pinmap"><canvas aria-describedby="mapHelp"></canvas><p class="wait"><span class="spinner"></span></p>
      <div class="zoom"><button type="button" data-z=".6" aria-label="${esc(t('kZoomIn'))}">+</button><button type="button" data-z="1.7" aria-label="${esc(t('kZoomOut'))}">−</button></div></div>
    <p class="pinned" aria-live="polite"></p>
    <div class="nav"><button type="button" class="btn ghost" id="unpin">${esc(t('kPinRemove'))}</button><span class="grow"></span><button type="button" class="btn big" id="ok">${esc(t('kPinClose'))}</button></div></div>`;
  let map = null;
  const say = html => { box.querySelector('.pinned').innerHTML = html; };
  box.onclose = () => { map?.close(); box.replaceChildren(); done(); view.querySelector('#pin')?.focus(); };
  box.querySelector('#ok').onclick = () => box.close();
  box.showModal();
  try {
    const [{PinMap, spotName}, s] = await Promise.all([import('./pinmap.js'), site ||= pupil.site(cls)]);
    if (!s) throw new Error('no map');
    if (!box.open) return;
    const paint = () => {
      const p = state.spots[q.id];
      map.pins = p ? [{x: p.x, z: p.z, on: true}] : []; map.draw();
      box.querySelector('#unpin').hidden = !p;
      say(p ? esc(t('kPinHere', {n: p.n})) : '');
    };
    map = new PinMap(box.querySelector('canvas'), s, {onTap: (x, z) => {
      state.spots[q.id] = {x, z, n: spotName(map.at(x, z))}; save(); paint();
    }});
    const p = state.spots[q.id]; if (p) map.focus(p.x, p.z, 420);
    box.querySelector('.wait').remove();
    box.querySelector('.zoom').onclick = e => { const b = e.target.closest('button'); if (b) map.zoom(+b.dataset.z); };
    box.querySelector('#unpin').onclick = () => { delete state.spots[q.id]; save(); paint(); };
    paint();
  } catch (e) {
    console.warn(e); site = null;
    if (box.open) { box.querySelector('.pinmap').remove(); box.querySelector('#unpin').remove(); say(`<span class="err">${esc(t('kMapFail'))}</span>`); }
  }
}

// ---------- the last look, and sending ----------
function review() {
  const young = isYoung(cls);
  view.innerHTML = `${way(null)}
    <h1 tabindex="-1">${esc(t('reviewTitle'))}</h1>
    <div class="card review">${flow.filter(s => s.chapter).map(s => `<h2>${esc(pick(s.chapter.name))}</h2><dl>${flow.filter(x => x.q && x.no === s.no).map(({key, q}) => {
      const a = written(q.id), p = state.spots[q.id];
      return `<dt>${esc(pick(wording(q, young).q))} <button type="button" class="btn ghost small" data-key="${key}">${esc(t('editAnswer'))}</button></dt>
        <dd class="${a ? '' : 'empty'}">${esc(a || t(p ? 'kPinWrite' : 'reviewEmpty'))}${p ? `<span class="pinned">${esc(p.n || t('kPinSpot'))}</span>` : ''}</dd>`;
    }).join('')}</dl>`).join('')}</div>
    <p class="note">${privacyNote()}</p>
    <p id="msg" role="status"></p>
    <div class="nav"><button class="btn ghost" id="back">${esc(t('back'))}</button><span class="grow"></span><button class="btn big" id="send">${esc(t(cls.link && !probe ? 'kHandIn' : 'send'))}</button></div>`;
  view.querySelector('.review').addEventListener('click', e => {
    const b = e.target.closest('button[data-key]'); if (b) { state.checking = true; go(b.dataset.key); }
  });
  view.querySelector('#back').onclick = () => go(flow.at(-1).key);
  view.querySelector('#send').onclick = async e => {
    const btn = e.currentTarget, msg = view.querySelector('#msg');
    const asked = new Set(flow.filter(s => s.q).map(s => s.q.id));
    const answers = Object.fromEntries(Object.keys(state.answers).filter(id => asked.has(id) && written(id)).map(id => [id, written(id)]));
    const spots = Object.fromEntries(Object.entries(state.spots).filter(([id]) => id in answers).map(([id, {x, z}]) => [id, {x, z}]));
    if (!Object.keys(answers).length) { msg.innerHTML = `<span class="err">${esc(t('kEmpty'))}</span>`; return; }
    btn.disabled = true; msg.textContent = '';
    const entry = {cid: state.cid, nick: state.nick, answers, spots};
    try {
      const r = probe ? {local: true, nick: state.nick} : await pupil.send(cls, entry);
      state.nick = r.nick;
      if (r.handIn) handIn(r, {...entry, nick: r.nick}); else thanks(r, {...entry, nick: r.nick});
    } catch (err) {
      const why = {409: 'kFull', 429: 'kBusy'}[err.status] || 'sendFailed';
      msg.innerHTML = `<span class="err">${esc(t(why))}</span> ${esc(t('kKept'))}`;
      btn.disabled = false;
    }
  };
  heading();
}

const worldLink = () => cls.code && cls.code !== 'LOCAL' ? `welt.html?k=${cls.code}` : 'welt.html?lokal=1';

// Website: the answers wait here until the teacher has taken them from the screen.
async function handIn(sent, entry) {
  render = () => handIn(sent, entry);
  const {film} = await import('./scan.js'), {toFrames} = await import('./teilen.js'), n = toFrames('a', sent.handIn).length;
  const link = new URL(`lehrer.html#a=${sent.handIn}`, location.href).href, canShare = Boolean(navigator.share);
  view.innerHTML = `<div class="thanks handin">
    <h1 tabindex="-1">${esc(t('kHandTitle'))}</h1>
    <p class="lead">${esc(t('kHandHelp'))}</p>
    <div class="film" id="film"></div>
    ${n > 1 ? `<p class="muted">${esc(t('kHandFilm', {n}))}</p>` : ''}
    <div class="row"><button class="btn ghost" id="change">${esc(t('kChange'))}</button><button class="btn big" id="done">${esc(t('kHandDone'))}</button></div>
    <p class="muted other">${esc(t('kHandOther'))}</p>
    <div class="row"><button class="btn sec small" id="share">${esc(t(canShare ? 'kHandShare' : 'kHandCopy'))}</button><button class="btn sec small" id="file">${esc(t('tDownloadMine'))}</button></div>
    <p id="shareMsg" class="ok" role="status"></p></div>`;
  scrollTo(0, 0);
  const stop = film(view.querySelector('#film'), 'a', sent.handIn);
  view.querySelector('#change').onclick = () => { stop(); go('review'); };
  view.querySelector('#done').onclick = () => { stop(); thanks({nick: entry.nick, link: true}, entry); };
  view.querySelector('#file').onclick = () => saveMine(entry);
  view.querySelector('#share').onclick = async () => {
    try { if (canShare) await navigator.share({title: entry.nick, url: link}); else { await navigator.clipboard.writeText(link); view.querySelector('#shareMsg').textContent = t('tCopied'); } } catch { /* closed again */ }
  };
  heading();
}
const saveMine = entry => download(`antwort-${entry.nick.split(' ').slice(1).join('-')}.json`, {kind: 'zukunft-antwort', centre: cls.code === 'LINK' ? publicCentre(cls.place)?.id : undefined, cid: entry.cid, nick: entry.nick, answers: entry.answers, spots: entry.spots});

function thanks(sent, entry) {
  if (!probe) pupil.draft.clear(); // the next pupil on this tablet starts clean
  render = () => thanks(sent, entry);
  const key = probe ? 'kProbeEnd' : sent.link ? 'kHanded' : sent.local ? 'sentLocal' : 'sent';
  view.innerHTML = `${probeNote()}<div class="thanks">
    ${face(entry.nick)}
    <h1 tabindex="-1">${esc(t(key, {name: plainName(entry.nick)}))}</h1>
    <p id="ready" role="status">${sent.link ? esc(t('kWorldLater')) : ''}</p>
    <div class="row">
      <button class="btn ghost" id="change">${esc(t('kChange'))}</button>
      ${sent.local && !probe ? `<button class="btn sec" id="file">${esc(t('tDownloadMine'))}</button>` : ''}
      <button class="btn ${sent.local ? 'big' : 'sec'}" id="again">${esc(t('nextStudent'))}</button>
    </div></div>
    <div class="card talk"><h2>${esc(t('kMeanwhile'))}</h2><ul>${['kTalk1', 'kTalk2', 'kTalk3'].map(k => `<li>${esc(t(k))}</li>`).join('')}</ul></div>`;
  scrollTo(0, 0);
  view.querySelector('#change').onclick = () => go('review'); // sent again under the same id: replaces the first
  view.querySelector('#file')?.addEventListener('click', () => saveMine(entry));
  view.querySelector('#again').onclick = () => { state = fresh(); go('intro'); };
  heading();
  // the world the class is waiting for: only one built after these answers counts
  clearTimeout(later);
  const look = async () => {
    if (render !== waiting) return;
    if (!document.hidden && await pupil.hasWorld(cls, sent.at).catch(() => false)) {
      const el = view.querySelector('#ready');
      if (el) el.innerHTML = `<b class="ok">${esc(t('kWorldThere'))}</b><br><a class="btn big" href="${worldLink()}">${esc(t('kSeeWorld'))}</a>`;
      return;
    }
    later = setTimeout(look, 8000);
  };
  const waiting = render;
  if (!probe && !sent.local && !sent.link) look();
}

// a link with ?k=CODE, with a class inside (#k=…), or ?lokal=1 from the teacher page skips the start screen
const enter = () => {
  const link = inLink(), code = params.get('k') || '';
  if (!link && !code && !params.has('lokal')) return start();
  begin(link ? '' : code, link).catch(e => { console.warn(e); start(); view.querySelector('#joinMsg').innerHTML = `<span class="err">${esc(t(link ? 'wBroken' : onServer ? 'codeUnknown' : 'wNoCodes'))}</span>`; });
};
addEventListener('hashchange', () => { if (inLink()) enter(); else if (inLink('plan')) location.href = 'welt.html' + location.hash; });
enter();
