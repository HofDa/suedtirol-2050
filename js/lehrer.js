// Teacher page: set up the class, collect answers, generate the world.
import {t, pick, lang, applyTexts, langSwitch} from './texts.js';
import './texts-klasse.js';
import {CHAPTERS, QUESTIONS, SETS, flowFor, minutesFor, answeredQuestions, usableAnswers, wording, isYoung, personal, forTeam} from './questions.js';
import {KONTAKT} from './kontakt.js';
import {buildManualPrompt} from './prompt.js';
import {checkPlan} from './plan.js';
import {teacher, server, download} from './store.js';
import {loadDem, drawMap, describe, nearestTown} from './terrain.js';
import {fetchSite, fetchSchools, orthoUrl, catalog} from './geo.js';
import {REGIONS, regionOf, regionOfPlace, covered} from './region.js';
import {loadAllGemeinden, townLabel, DISTRICTS, shippedSite} from './orte.js';
import {synthesizeFromAnswers} from './sofortplan.js';
import {qrSvg} from './qr.js';
import {packClass, findShared} from './teilen.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
let health, cls = null, answers = [], marker = null, map = null, dem = null, munis = [];
let selfBuild = false; // website: the class sends its answers in; building it yourself is folded away
let worldLang = lang, qset = 'short', qpick = [];
let answerView = 'pupil', pinMap = null, pinned = null;
let land = 'suedtirol', landReady = null, oldSpot = null; // the land on the map; classes from before the exact spot know a grid cell
let exact = null, site = null, schoolList = [], photoBox = null, autoPoll = 0, poll = null; // exact = {E, N} of the school

langSwitch($('langs'), () => { applyTexts(); paintStatus(); paint(); paintWhere(); paintSite(); paintQuestions(); paintClasses(); });
applyTexts();

function seg(el, get, set) {
  const sync = () => el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === get()));
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { set(b.dataset.v); sync(); } });
  sync();
  return sync;
}
const syncLang = seg($('worldLang'), () => worldLang, v => worldLang = v);
const syncQ = seg($('qset'), () => qset, v => { if (v === 'custom' && qset !== 'custom') { qpick = (SETS[qset] || SETS.short).map(q => q.id); $('qbox').open = true; } qset = v; paintQuestions(); });
const syncView = seg($('answerView'), () => answerView, v => { answerView = v; paintAnswers(); });

// ---------- which questions ----------
const ownInputs = [...document.querySelectorAll('#own input')];
const questionSettings = () => ({questions: qset, pick: qset === 'custom' ? qpick : [], own: ownInputs.map(i => i.value.trim()).filter(Boolean), dictation: $('dictation').checked, age: $('age').value});
const chosen = () => new Set(qset === 'custom' ? qpick : (SETS[qset] || SETS.short).map(q => q.id));
function paintCount() {
  const c = questionSettings(), flow = flowFor(c);
  $('qcount').textContent = t('tQCount', {q: flow.filter(s => s.q).length, s: flow.stations, m: minutesFor(c)});
}
function paintQuestions() {
  const on = chosen(), young = isYoung(questionSettings());
  $('qlist').innerHTML = CHAPTERS.filter(ch => ch.id !== 'own').map(ch => `<fieldset><legend>${ch.e} ${esc(pick(ch.name))}</legend>${QUESTIONS.filter(q => q.ch === ch.id).map(q =>
    `<label><input type="checkbox" value="${q.id}" ${on.has(q.id) ? 'checked' : ''}> <span>${esc(pick(wording(q, young).q))}</span></label>`).join('')}</fieldset>`).join('');
  paintCount();
}
$('qlist').addEventListener('change', e => {
  const on = chosen(), id = e.target.value;
  if (e.target.checked) on.add(id); else on.delete(id);
  if (!on.size) { e.target.checked = true; return; } // at least one question
  qpick = QUESTIONS.map(q => q.id).filter(x => on.has(x)); qset = 'custom'; syncQ(); paintCount();
});
$('own').addEventListener('input', paintCount);
$('age').addEventListener('change', paintQuestions);

$('outside').addEventListener('change', () => { $('terrainBox').hidden = !$('outside').checked; showExact(false); paintWhere(); });

// ---------- the municipalities of both lands, while typing ----------
loadAllGemeinden().then(list => { munis = list; });
$('place').addEventListener('input', () => {
  const q = $('place').value.trim().toLowerCase(), box = $('muniAc');
  if (!q || !munis.length) { box.hidden = true; return; }
  const hits = munis.filter(m => `${m.de} ${m.it} ${m.lld || ''}`.toLowerCase().includes(q)).slice(0, 6);
  if (!hits.length) { box.hidden = true; return; }
  box.innerHTML = hits.map(m => `<button type="button" data-id="${m.id}"><b>${esc(townLabel(m, lang))}</b><span>${esc(pick(DISTRICTS[m.g]))} · ${m.el} m</span></button>`).join('');
  box.hidden = false;
});
$('muniAc').addEventListener('click', e => {
  const b = e.target.closest('button[data-id]'); if (!b) return;
  const m = munis.find(x => x.id === b.dataset.id); if (!m) return;
  $('muniAc').hidden = true;
  $('place').value = townLabel(m, lang);
  $('outside').checked = false; $('terrainBox').hidden = true; $('realMap').checked = true;
  exact = {E: m.E, N: m.N};
  showExact(true); showSpot();
});
document.addEventListener('click', e => { if (!e.target.closest('.muni-pick')) $('muniAc').hidden = true; });

const gridOf = p => ({col: (p.E - dem.west) / dem.step, row: (dem.north - p.N) / dem.step});
const syncLand = seg($('land'), () => land, v => showLand(v));
// put one land on the map; the spot is marked if it lies there
function showLand(id) {
  land = id; syncLand();
  return landReady = (async () => {
    try {
      const d = await loadDem({withInside: true, region: id});
      if (land !== id) return;
      dem = d; map = drawMap($('map'), d);
      marker = exact ? regionOf(exact.E, exact.N) === id ? gridOf(exact) : null : id === 'suedtirol' ? oldSpot : null;
      map.draw(marker); paintWhere();
    } catch (e) { console.warn(e); if (land === id && !exact) { $('outside').checked = true; $('terrainBox').hidden = false; } }
  })();
}
/** Mark the chosen spot, on the map of its land. */
function showSpot() {
  const id = exact && regionOf(exact.E, exact.N) || land;
  if (id !== land || dem?.region !== id) return showLand(id);
  if (exact) marker = gridOf(exact);
  map.draw(marker); paintWhere();
  return landReady;
}
$('map').addEventListener('click', e => {
  if (!map) return;
  const m = map.toGrid(e), spot = {E: dem.west + m.col * dem.step, N: dem.north - m.row * dem.step};
  if (!covered(spot.E, spot.N)) { $('where').textContent = t('tBeyond'); return; }
  $('outside').checked = false; $('terrainBox').hidden = true;
  const town = nearestTown(dem, m.col, m.row);
  if (!$('place').value && town && town.km < 1.5) $('place').value = town.name;
  exact = spot;
  showExact(true); showSpot();
});

// ---------- the exact spot: aerial photo and schools nearby ----------
const PHOTO_HALF = 900;
function showExact(newArea) {
  const ok = exact && covered(exact.E, exact.N) && !$('outside').checked;
  $('exact').hidden = !ok;
  if (!ok) return;
  if (newArea || !photoBox) {
    photoBox = {E0: exact.E - PHOTO_HALF, N0: exact.N - PHOTO_HALF, E1: exact.E + PHOTO_HALF, N1: exact.N + PHOTO_HALF};
    $('photo').src = orthoUrl(photoBox, 900);
    schoolList = [];
    paintSchools();
    const box = photoBox;
    fetchSchools(exact.E, exact.N, PHOTO_HALF).then(list => { if (box === photoBox) { schoolList = list; paintSchools(); } }).catch(() => {});
  }
  paintPin();
}
function paintPin() {
  const f = (exact.E - photoBox.E0) / (photoBox.E1 - photoBox.E0), g = (photoBox.N1 - exact.N) / (photoBox.N1 - photoBox.N0);
  const pin = $('pin'); pin.hidden = f < 0 || f > 1 || g < 0 || g > 1;
  pin.style.left = f * 100 + '%'; pin.style.top = g * 100 + '%';
}
function paintSchools() {
  const at = s => `left:${(s.E - photoBox.E0) / (photoBox.E1 - photoBox.E0) * 100}%;top:${(photoBox.N1 - s.N) / (photoBox.N1 - photoBox.N0) * 100}%`;
  $('schoolPins').innerHTML = schoolList.map((s, i) => `<button type="button" class="sp" data-i="${i}" style="${at(s)}" title="${esc(s.name)}"></button>`).join('');
  $('schools').innerHTML = schoolList.length ? `<span class="muted small">${esc(t('tSchoolsNear'))}:</span>` + schoolList.map((s, i) => `<button type="button" data-i="${i}" aria-pressed="${Math.hypot(s.E - exact.E, s.N - exact.N) < 5}">${s.kind === 'kindergarten' ? '🧸' : '🏫'} ${esc(s.name)}</button>`).join('') : '';
}
function pickSchool(i) {
  const s = schoolList[i]; if (!s) return;
  exact = {E: s.E, N: s.N};
  if (!$('school').value || schoolList.some(x => x.name === $('school').value)) $('school').value = s.name;
  paintPin(); paintSchools(); paintWhere();
}
$('schools').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) pickSchool(+b.dataset.i); });
$('schoolPins').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) { e.stopPropagation(); pickSchool(+b.dataset.i); } });
document.querySelector('.photobox').addEventListener('click', e => {
  if (e.target.closest('.sp')) return;
  const r = $('photo').getBoundingClientRect(), f = (e.clientX - r.left) / r.width, g = (e.clientY - r.top) / r.height;
  exact = {E: photoBox.E0 + f * (photoBox.E1 - photoBox.E0), N: photoBox.N1 - g * (photoBox.N1 - photoBox.N0)};
  paintPin(); paintSchools(); showSpot();
});

// ---------- the real map: fetched when the class is saved ----------
const siteFits = () => site && exact && Math.hypot(site.E - exact.E, site.N - exact.N) < 2;
async function ensureSite() {
  const want = exact && $('realMap').checked && !$('exact').hidden;
  if (!want) { if (site) { site = null; await teacher.forgetSite(); } $('siteMsg').textContent = ''; return; }
  if (siteFits()) { paintSite(); return; }
  $('siteMsg').innerHTML = `<span class="spinner"></span> ${esc(t('tSiteLoading'))}`;
  const {E, N} = exact, schoolName = $('school').value.trim() || null;
  let shipped = false;
  try {
    // exactly the middle of a municipality: that map comes with the website
    const s = await shippedSite(E, N, {reach: 1, schoolName}).catch(() => null) || await fetchSite(E, N, {schoolName, onStep: (k, n) => { if (k === 'wait') $('siteMsg').innerHTML = `<span class="spinner"></span> ${esc(t('tSiteWait'))} (${n})`; }})
      .catch(async e => { const near = await shippedSite(E, N, {schoolName}).catch(() => null); if (!near) throw e; console.warn(e); shipped = true; return near; });
    await teacher.saveSite(s);
    site = s; paintSite();
    if (shipped) $('siteMsg').textContent += ` ${t('tSiteShipped')}`;
  } catch (e) {
    console.warn(e);
    $('siteMsg').innerHTML = `<span class="err">${esc(t('tSiteFail', {e: e.message}))}</span>`;
  }
}
function paintSite() {
  if (!site) { $('siteMsg').textContent = ''; return; }
  const cat = catalog(site);
  $('siteMsg').textContent = t('tSiteDone', {b: site.buildings.length.toLocaleString(lang), s: cat.filter(o => o.kind === 'street').length, l: cat.length});
}

function paintWhere() {
  if ($('outside').checked || !marker || !dem) { $('where').textContent = ''; return; }
  const d = describe(dem, marker.col, marker.row);
  const names = {valley: {de: 'Tal', it: 'valle', en: 'valley'}, slope: {de: 'Hang', it: 'pendio', en: 'slope'}, basin: {de: 'Talkessel', it: 'conca', en: 'basin'}, plateau: {de: 'Hochebene', it: 'altopiano', en: 'plateau'}};
  const town = nearestTown(dem, marker.col, marker.row);
  $('where').textContent = `📍 ≈ ${d.elevation} m · ${pick(names[d.terrain])}${town ? ` · ${town.km.toFixed(1)} km → ${town.name}` : ''}`;
}

function settings() {
  const place = {name: $('place').value.trim(), school: $('school').value.trim(), region: ''};
  const seen = marker && dem, old = cls?.place; // seen = the map shows the land of the spot
  if (!$('outside').checked && (seen || exact)) {
    if (seen) {
      const d = describe(dem, marker.col, marker.row);
      Object.assign(place, {col: +marker.col.toFixed(2), row: +marker.row.toFixed(2), elevation: d.elevation, terrain: d.terrain, terrainHint: d.hint, region: REGIONS[dem.region].prompt});
    } else if (old && Math.hypot(old.E - exact.E, old.N - exact.N) < 1) {
      for (const k of ['col', 'row', 'elevation', 'terrain', 'terrainHint', 'region']) place[k] = old[k];
    } else place.region = REGIONS[regionOf(exact.E, exact.N)]?.prompt || '';
    if (exact) Object.assign(place, {E: Math.round(exact.E * 10) / 10, N: Math.round(exact.N * 10) / 10, realMap: $('realMap').checked && !$('exact').hidden});
  } else {
    place.terrain = $('terrain').value; place.region = '';
  }
  return {place, lang: worldLang, ...questionSettings()};
}

function fill(c) {
  $('place').value = c.place?.name || '';
  $('school').value = c.place?.school || '';
  $('age').value = c.age || '13-15';
  worldLang = c.lang || worldLang; syncLang();
  qset = c.questions || 'short'; qpick = c.pick || []; syncQ();
  ownInputs.forEach((el, i) => { el.value = c.own?.[i] || ''; });
  $('dictation').checked = Boolean(c.dictation);
  paintQuestions();
  if (Number.isFinite(c.place?.col)) { oldSpot = {col: c.place.col, row: c.place.row}; $('outside').checked = false; $('terrainBox').hidden = true; }
  if (Number.isFinite(c.place?.E)) { exact = {E: c.place.E, N: c.place.N}; $('realMap').checked = c.place.realMap !== false; photoBox = null; showExact(true); }
  else if (c.place?.terrain) { $('outside').checked = true; $('terrainBox').hidden = false; $('terrain').value = c.place.terrain; }
  land = regionOfPlace(c.place) || land;
  showLand(land);
}

$('setupForm').addEventListener('submit', async e => {
  e.preventDefault();
  await showSpot(); // the landscape around the spot is part of the settings
  const s = settings(), isNew = !cls;
  $('saveSetup').disabled = true; $('setupMsg').textContent = '';
  try {
    if (cls) { await teacher.update(s); cls = {...cls, ...s}; }
    else { cls = await teacher.create(s); answers = []; }
    teacher.name(className(cls));
    $('setupMsg').innerHTML = isNew ? '' : `<span class="ok">✓ ${esc(t(cls.code === 'LOCAL' ? 'tLinkNew' : 'tSavedSet'))}</span>`;
    // the code can be handed out while the map is still loading
    if (isNew) $('setup').open = false;
    paint(); paintClasses();
    $(isNew ? 'invite' : 'setupMsg').scrollIntoView({behavior: 'smooth', block: isNew ? 'start' : 'center'});
    await ensureSite();
    paintAnswers();
  } catch (err) {
    $('setupMsg').innerHTML = `<span class="err">${esc(t('tSaveFail', {e: err.message}))}</span>`;
  } finally { $('saveSetup').disabled = false; }
});
$('newClass').onclick = () => {
  if (!confirm(t(cls?.code === 'LOCAL' ? 'tNewLocalSure' : 'tNewClassSure'))) return;
  teacher.forget(); location.href = 'lehrer.html';
};
$('deleteClass').onclick = async () => {
  if (!confirm(t('tDeleteClassSure', {n: className(cls)}))) return;
  try { await teacher.remove(); location.href = 'lehrer.html'; } catch (e) { $('setupMsg').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
};

// ---------- the classes of this teacher ----------
const className = c => [c.place?.name, c.place?.school].filter(Boolean).join(' · ') || c.code;
function paintClasses() {
  const all = health?.ok ? teacher.mine() : [], el = $('classes');
  el.hidden = !all.length || (all.length === 1 && cls?.code === all[0].code);
  el.innerHTML = `<span class="muted">${esc(t('tMine'))}:</span>` + all.map(c => `<button type="button" data-code="${esc(c.code)}" aria-pressed="${c.code === cls?.code}">${esc(c.name || c.code)} <small>${esc(c.code)}</small></button>`).join('');
}
$('classes').addEventListener('click', e => { const b = e.target.closest('button[data-code]'); if (b && b.dataset.code !== cls?.code && teacher.open(b.dataset.code)) location.href = 'lehrer.html'; });

// ---------- inviting ----------
// Opened on the machine that runs the server, "localhost" means nothing to a
// tablet: use this machine's address in the school network.
const onlyHere = () => ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
function invitation() {
  const lan = onlyHere() ? (health.lan || []) : [];
  const base = lan.length ? new URL(location.pathname, lan[0]) : new URL(location.pathname, location.href);
  return {link: new URL(`./?k=${cls.code}`, base).href, others: lan.slice(1).map(u => new URL(`./?k=${cls.code}`, new URL(location.pathname, u)).href), note: lan.length ? 'tSameNet' : onlyHere() ? 'tOnlyHere' : null};
}
let inviteNo = 0;
async function paintInvite() {
  const isLocal = cls.code === 'LOCAL', q = isLocal ? 'lokal=1' : `k=${cls.code}`, no = ++inviteNo;
  const {link, others, note} = isLocal ? {link: new URL(`./#k=${await packClass(cls)}`, location.href).href, others: [], note: onlyHere() ? 'tOnlyHere' : null} : invitation();
  if (no !== inviteNo) return;
  $('inviteBody').innerHTML = `<div class="invite-grid"><div>
      ${isLocal ? `<p>${esc(t('tLinkHelp'))}</p><p class="row"><button type="button" class="btn" id="copyLink">🔗 ${esc(t('tLinkCopy'))}</button> <span class="ok" id="linkMsg" role="status"></span></p><p class="note">${esc(t('tLinkBack'))}</p>
        <p><a href="./?lokal=1">${esc(t('tOneDevice'))}</a></p>` : `<p><span class="bigcode">${cls.code}</span></p><p class="muted">${esc(t('tShareHelp'))}</p>
      <p class="link"><a href="${esc(link)}">${esc(link)}</a></p>`}
      ${others.length ? `<p class="muted small">${esc(t('tOtherAddress'))} ${others.map(o => `<a href="${esc(o)}">${esc(o)}</a>`).join(', ')}</p>` : ''}
      ${note ? `<p class="${note === 'tOnlyHere' ? 'err' : 'muted'} small">📶 ${esc(t(note))}</p>` : ''}</div>
      <div class="qr-box">${qrSvg(link, isLocal ? 190 : 142)}<small class="muted">${esc(t('tQrScan'))}</small><button type="button" class="btn ghost small" id="showBig">${esc(t('tBig'))}</button></div></div>
    <p class="row">
      <a class="btn sec small" href="./?${q}&probe=1" target="_blank">👀 ${esc(t('tTry'))}</a>
      <a class="btn sec small" href="unterricht.html?${q}&blatt=fragebogen" target="_blank">🖨️ ${esc(t('tPaper'))}</a>
      <a class="btn sec small" href="unterricht.html?${q}" target="_blank">📚 ${esc(t('tMaterial'))}</a></p>
    ${isLocal ? '' : `<p class="muted small"><button type="button" class="btn ghost small" id="keyLink">🔑 ${esc(t('tKeyLink'))}</button> <span id="keyMsg" class="ok"></span> ${esc(t('tKeyHelp'))}</p>`}`;
  $('showBig').onclick = () => showBig(isLocal ? `<p>${esc(cls.place?.name || '')}</p>` : `<p>${esc(new URL(link).host)}</p><p class="bigcode">${cls.code}</p>`, el => { el.innerHTML = qrSvg(link, bigSize()); });
  if (isLocal) $('copyLink').onclick = () => copied(link, $('linkMsg'));
  else $('keyLink').onclick = () => copied(teacher.keyLink(new URL('.', link).href), $('keyMsg'));
}
const bigSize = () => Math.round(Math.min(innerWidth * .8, innerHeight * .62));
function showBig(head, draw) {
  $('big').innerHTML = `<button type="button" class="btn ghost" aria-label="${esc(t('kPinClose'))}">✕</button>${head}<div class="film"></div>`;
  $('big').showModal();
  const stop = draw($('big').querySelector('.film'));
  $('big').onclick = () => $('big').close(); $('big').onclose = () => { stop?.(); $('big').replaceChildren(); };
}
async function copied(text, msg) { await copy(text); msg.textContent = t('tCopied'); setTimeout(() => { msg.textContent = ''; }, 2500); }
async function copy(text) {
  try { await navigator.clipboard.writeText(text); } catch {
    const ta = Object.assign(document.createElement('textarea'), {value: text}); document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
  }
}

function paint() {
  $('saveSetup').textContent = t(cls ? 'tSaveSetup' : 'tCreate');
  $('setupName').textContent = cls ? className(cls) : '';
  $('newClass').hidden = $('deleteClass').hidden = !cls;
  $('reopen').hidden = Boolean(cls);
  for (const id of ['invite', 'answersCard']) $(id).hidden = !cls;
  $('send').hidden = cls?.code !== 'LOCAL'; $('generate').hidden = !cls || (cls.code === 'LOCAL' && !selfBuild);
  if (!cls) return;
  const isLocal = cls.code === 'LOCAL';
  paintInvite();
  paintAnswers();
  const usable = usableAnswers(answers).length;
  const canClaude = health.ok && health.claude && !isLocal;
  $('genNote').innerHTML = !health.ok || isLocal ? '' : health.mock ? `<span class="muted">${esc(t('tMock'))}</span>` : !health.claude ? `<span class="err">${esc(t('tServerNoKey'))}</span>` : '';
  $('collect').hidden = $('shareWorld').hidden = !isLocal; $('refresh').hidden = isLocal;
  $('exportAnswers').textContent = t(isLocal ? 'tSaveClass' : 'tExportAnswers');
  $('genTitle').textContent = t(isLocal ? 'tSelfBuild' : 'tGenerate'); $('selfBuild').setAttribute('aria-expanded', !$('generate').hidden);
  $('sendFile').disabled = !$('pubOk').checked || !usableAnswers(answers).some(a => !a.demo);
  $('futureLink').href = $('futureLink').textContent = new URL(`welt.html?klasse=${cls.id}`, location.href).href;
  $('genHelp').textContent = t(isLocal ? 'tGenerateWeb' : 'tGenerateHelp'); $('manualTitle').textContent = t(isLocal ? 'tManualWeb' : 'tManual'); $('privacy').textContent = t(isLocal ? 'tPrivacyWeb' : 'tPrivacy');
  $('genBtn').hidden = !canClaude;
  $('genBtn').disabled = !usable || Boolean(poll);
  $('instantBtn').disabled = !usable;
  $('instantBtn').classList.toggle('sec', canClaude);
  $('noAnswers').hidden = usable > 0;
  $('openWorld').href = teacher.worldUrl();
  $('done').hidden = !cls.hasWorld;
  // new answers appear by themselves while the page is open
  clearInterval(autoPoll);
  if (health.ok && !isLocal) autoPoll = setInterval(async () => {
    if (document.hidden) return;
    try { const next = await teacher.answers(); if (JSON.stringify(next) !== JSON.stringify(answers)) { answers = next; paint(); } } catch { /* next time */ }
  }, 5000);
}

// ---------- reading the answers ----------
const PIN_COLOR = {today: '#2f7d55', climate: '#2f7fc4', daily: '#b9791f', together: '#d9604c', decide: '#1f8580', ai: '#4b4fa8', own: '#6d5d4b', vision: '#9c4488'};
function paintAnswers() {
  const box = $('answers'), usable = usableAnswers(answers), demo = answers.some(a => a.demo), withMap = Boolean(cls.place?.realMap && site);
  if (answerView === 'map' && !withMap) answerView = 'pupil';
  $('count').textContent = answers.length;
  $('exampleOut').hidden = !demo; $('exampleIn').hidden = answers.length > 0;
  $('answerView').hidden = !answers.length; $('answerView').querySelector('[data-v="map"]').hidden = !withMap; syncView();
  $('answersMap').hidden = answerView !== 'map' || !answers.length;
  if (!answers.length) { box.innerHTML = `<p class="muted">${esc(t('tNoAnswers'))}</p>`; return; }
  if (answerView === 'map') { box.innerHTML = ''; paintMap(usable); return; }
  const young = isYoung(cls), qs = answeredQuestions(cls, answers), off = (a, q) => a.off?.includes(q.id);
  const eye = (a, q) => `<button type="button" class="eye" data-id="${esc(a.id)}" data-q="${q.id}" data-off="${off(a, q) ? 0 : 1}" title="${esc(t(off(a, q) ? 'tShow' : 'tHide'))}" aria-label="${esc(t(off(a, q) ? 'tShow' : 'tHide'))}">${off(a, q) ? '🙈' : '👁️'}</button>`;
  const text = (a, q) => `${esc(a.answers[q.id])}${a.spots?.[q.id] ? ' <span title="' + esc(t('tByMap')) + '">📍</span>' : ''}${personal(a.answers[q.id]) ? ` <mark>${esc(t('tCheck'))}</mark>` : ''}`;
  const tag = a => a.demo ? ` <span class="pill">${esc(t('tExampleTag'))}</span>` : '';
  if (answerView === 'question') {
    box.innerHTML = qs.map(q => [q, answers.filter(a => a.answers?.[q.id])]).filter(([, l]) => l.length).map(([q, list]) => `
      <article class="ans"><header><span>${q.e} ${esc(pick(wording(q, young).q))}</span><span class="pill">${list.length}</span></header>
      ${list.map(a => `<p class="${a.hidden || off(a, q) ? 'off' : ''}">${a.hidden ? '' : eye(a, q)}<b>${esc(a.nick)}:</b> ${text(a, q)}</p>`).join('')}</article>`).join('');
    return;
  }
  box.innerHTML = [...answers].reverse().map(a => `
    <article class="ans ${a.hidden ? 'hidden' : ''}">
      <header><span>${esc(a.nick)}${tag(a)}</span><span><button type="button" class="btn ghost small" data-id="${esc(a.id)}" data-h="${a.hidden ? 0 : 1}">${esc(t(a.hidden ? 'tShow' : 'tHide'))}</button><button type="button" class="btn ghost small" data-id="${esc(a.id)}" data-del="1">${esc(t('tDeleteAnswer'))}</button></span></header>
      ${qs.filter(q => a.answers?.[q.id]).map(q => `<p class="${off(a, q) ? 'off' : ''}" title="${esc(pick(wording(q, young).q))}">${a.hidden ? '' : eye(a, q)}<b>${q.e}</b> ${text(a, q)}</p>`).join('')}
    </article>`).join('');
}
async function paintMap(usable) {
  const {PinMap} = await import('./pinmap.js');
  if (answerView !== 'map') return;
  if (pinMap?.site !== site) {
    pinMap?.close();
    pinMap = new PinMap($('pinCanvas'), site, {span: 700, onTap: (x, z, pin) => { pinned = pin ? pin.id + pin.q : null; paintAnswers(); }});
    $('pinZoom').onclick = e => { const b = e.target.closest('button'); if (b) pinMap.zoom(+b.dataset.z); };
  }
  const qs = new Map(answeredQuestions(cls, answers).map(q => [q.id, q]));
  const pins = usable.flatMap(a => Object.entries(a.spots).filter(([q]) => qs.has(q)).map(([q, s]) => ({...s, id: a.id, q, nick: a.nick, text: a.answers[q], e: qs.get(q).e, c: PIN_COLOR[qs.get(q).ch], on: pinned === a.id + q})));
  pinMap.pins = pins.sort((a, b) => a.on - b.on || a.z - b.z); pinMap.draw();
  const p = pins.find(x => x.on);
  $('pinText').innerHTML = p ? `<b>${p.e} ${esc(p.nick)}:</b> ${esc(p.text)}` : `<span class="muted">${esc(t(pins.length ? 'tMapTap' : 'tNoPins'))}</span>`;
}
$('answers').addEventListener('click', async e => {
  const b = e.target.closest('button[data-id]'); if (!b) return;
  const {id, q, h, off, del} = b.dataset;
  if (del) { if (!confirm(t('tDeleteAnswerSure', {n: answers.find(a => a.id === id)?.nick}))) return; await teacher.removeAnswers([id]); }
  else if (q) await teacher.setOff(id, q, off === '1');
  else await teacher.setHidden(id, h === '1');
  await refresh();
});
$('exampleIn').onclick = async () => {
  const j = await (await fetch('demo/beispiel-antworten.json')).json();
  await teacher.importAnswers((j.sets[cls.lang] || j.sets.de).map(a => ({...a, demo: true})));
  await refresh();
};
$('exampleOut').onclick = async () => { await teacher.removeAnswers(answers.filter(a => a.demo).map(a => a.id)); await refresh(); };

async function refresh() {
  try { answers = await teacher.answers(); } catch (e) { console.warn(e); }
  paint();
}
$('refresh').onclick = refresh;
// ---------- the website: sending the class in ----------
$('pubOk').onchange = paint;
$('selfBuild').onclick = () => { selfBuild = !selfBuild; paint(); if (!$('generate').hidden) $('generate').scrollIntoView({behavior: 'smooth'}); };
$('sendFile').onclick = () => {
  const data = forTeam(cls, settings(), answers, {title: $('pubName').value.trim(), list: $('pubList').checked}), name = `klasse-${fileName()}-${cls.id}.json`;
  download(name, data);
  const {mail} = KONTAKT, subject = encodeURIComponent(`Unser Ort 2050: ${cls.place?.name || ''} (${cls.id})`);
  $('sendMsg').innerHTML = `<p class="note"><b>✓ ${esc(t('tSendSaved', {f: name, n: data.answers.length}))}</b><br>${mail ? `${esc(t('tSendTo'))} <a href="mailto:${esc(mail)}?subject=${subject}">${esc(mail)}</a>` : esc(t('tSendBack'))}<br>${esc(t('tSendThen'))}</p>`;
};
const fileName = () => (cls.place?.name || 'ort').toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-');
$('exportAnswers').onclick = async () => download(cls.code === 'LOCAL' ? `klasse-${fileName()}.json` : `antworten-${cls.code}.json`, await teacher.everything(settings(), answers));
$('classFile').addEventListener('change', async e => {
  try { await teacher.restore(JSON.parse(await e.target.files[0].text())); location.href = 'lehrer.html'; } catch (err) { console.warn(err); $('reopenMsg').textContent = t('tOpenClassNo'); e.target.value = ''; }
});

// ---------- the website: answers from links and QR codes ----------
async function take(kind, data) {
  if (kind !== 'a') return {ok: false, text: t('sForeign')};
  try { const a = await teacher.addShared(data); await refresh(); return {ok: true, name: a.nick, text: t(a.again ? 'tGotAgain' : 'tGot', {name: a.nick, n: a.n})}; } catch (e) { return {ok: false, text: t(e.other ? 'tOtherClass' : 'tNotAnswers')}; }
}
const sayTaken = list => { $('collectMsg').innerHTML = list.map(a => `<span class="${a.ok ? 'ok' : 'err'}">${a.ok ? '✓ ' : ''}${esc(a.text)}</span>`).join('<br>'); };
$('scanIn').onclick = async () => { const {scan} = await import('./scan.js'); $('collectMsg').textContent = ''; await scan({title: t('tCollect'), help: t('tCollectHelp'), onData: take}); };
$('pasteIn').addEventListener('input', async () => {
  const text = $('pasteIn').value.trim(), found = findShared(text); if (!text) return;
  const said = []; for (const s of found) said.push(await take(s.kind, s.data));
  $('pasteIn').value = ''; sayTaken(said.length ? said : [{ok: false, text: t('tNotAnswers')}]);
});
// lehrer.html#a=…: an answer link opened here
async function fromLink() {
  const found = findShared(location.hash).filter(s => s.kind === 'a'); if (!found.length) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (!cls) { $('setupMsg').innerHTML = `<span class="err">${esc(t('tOtherClass'))}</span>`; return; }
  sayTaken([await take('a', found[0].data)]); $('answersCard').scrollIntoView();
}
addEventListener('hashchange', fromLink);
// the same class open in a second tab, or pupils answering on this device
addEventListener('storage', e => { if (cls?.code === 'LOCAL' && e.key === 'zk-answers') refresh(); });
$('worldLink').onclick = async () => copied(await teacher.worldLink(site), $('worldMsg'));
$('worldQr').onclick = async () => {
  const [{film}, link] = await Promise.all([import('./scan.js'), teacher.worldLink(site)]);
  showBig(`<p class="small">${esc(t('tWorldFilm'))}</p>`, el => film(el, 'plan', findShared(link)[0].data, {size: bigSize(), chunk: 560}));
};
$('importFiles').addEventListener('change', async e => {
  const list = [];
  for (const f of e.target.files) {
    try {
      const j = JSON.parse(await f.text());
      if (j.kind === 'zukunft-antwort') list.push({cid: j.cid, nick: j.nick, answers: j.answers, spots: j.spots});
      if (j.kind === 'zukunft-klasse') list.push(...j.answers);
    } catch { /* not ours */ }
  }
  const n = list.length ? await teacher.importAnswers(list) : 0;
  $('importMsg').textContent = n ? t('tImportDone', {n}) : t('tImportNone');
  e.target.value = '';
  await refresh();
});

// --- generating ---
$('genBtn').onclick = async () => {
  $('genBtn').disabled = true;
  try { await teacher.generate(); watch(); } catch (e) { $('genMsg').innerHTML = `<span class="err">${esc(e.message)}</span>`; $('genBtn').disabled = false; }
};
async function buildInstantWorld() {
  const s = settings();
  const bundle = synthesizeFromAnswers(answers, s.place.realMap ? site : null, s.place, s.lang);
  try {
    await teacher.savePlan(bundle);
    cls.hasWorld = true;
    paint();
    $('genMsg').innerHTML = `<span class="ok">✨ ${esc(t('tInstantDone', {n: bundle.plan.places.length}))}</span>`;
    $('done').scrollIntoView({behavior: 'smooth'});
  } catch (e) {
    $('genMsg').innerHTML = `<span class="err">${esc(e.message)}</span>`;
  }
}
$('instantBtn').onclick = buildInstantWorld;
function watch() {
  clearInterval(poll);
  const tick = async () => {
    let s;
    try { s = await teacher.generateStatus(); } catch { return; }
    if (s.state === 'running') {
      $('genMsg').innerHTML = `<span class="spinner"></span> ${esc(t('tGenerating', {s: Math.round((Date.now() - s.started) / 1000)}))}`;
      return;
    }
    clearInterval(poll); poll = null;
    $('genBtn').disabled = false;
    if (s.state === 'error') { $('genMsg').innerHTML = `<span class="err">${esc(s.error)}</span>`; return; }
    if (s.state === 'done') { $('genMsg').innerHTML = ''; cls.hasWorld = true; paint(); $('done').scrollIntoView({behavior: 'smooth'}); }
  };
  poll = setInterval(tick, 2500); tick();
}

$('copyPrompt').onclick = async () => {
  const text = buildManualPrompt({...cls, ...settings()}, answers, settings().place.realMap ? site : null);
  await copy(text);
  $('copyMsg').textContent = t('tCopied'); setTimeout(() => $('copyMsg').textContent = '', 2500);
};
$('usePlan').onclick = async () => {
  const {plan, errors, warnings} = checkPlan($('pasted').value);
  if (!plan) { $('pasteMsg').innerHTML = `<span class="err">${errors.map(esc).join('<br>')}</span>`; return; }
  const bundle = {plan, place: settings().place, generatedAt: new Date().toISOString(), answerCount: usableAnswers(answers).length};
  try { await teacher.savePlan(bundle); } catch (e) { $('pasteMsg').innerHTML = `<span class="err">${esc(e.message)}</span>`; return; }
  $('pasteMsg').innerHTML = warnings.length ? `<span class="muted">${warnings.map(esc).join('<br>')}</span>` : '';
  cls.hasWorld = true; paint();
};
$('dlPlan').onclick = async () => {
  const url = teacher.worldUrl();
  const bundle = url.includes('lokal') ? JSON.parse(localStorage.getItem('zk-world')) : await (await fetch(`api/classes/${cls.code}/plan`)).json();
  if (site && bundle.place?.realMap) bundle.site = site;
  download(`welt-${fileName()}.json`, bundle);
};

const paintStatus = () => { $('status').innerHTML = health?.ok ? `<span class="ok">● ${esc(t('tServerOn'))}</span>` : esc(t('tWebOn')); };
// --- start ---
(async () => {
  health = await server();
  teacher.fromHash();
  paintStatus();
  const q = new URLSearchParams(location.search);
  if (REGIONS[q.get('land')]) land = q.get('land');
  cls = await teacher.load();
  if (cls) {
    if (cls.code === 'LOCAL') selfBuild = cls.hasWorld = Boolean(localStorage.getItem('zk-world'));
    fill(cls); $('setup').open = false; teacher.name(className(cls));
    site = cls.place?.realMap ? await teacher.loadSite() : null; paintSite();
    await refresh();
  } else {
    const qE = q.has('E') ? Number(q.get('E')) : NaN, qN = q.has('N') ? Number(q.get('N')) : NaN;
    if (Number.isFinite(qE) && Number.isFinite(qN) && covered(qE, qN)) {
      if (q.get('name')) $('place').value = q.get('name');
      if (q.get('school')) $('school').value = q.get('school');
      exact = {E: qE, N: qN};
      $('outside').checked = false; $('terrainBox').hidden = true; $('realMap').checked = true;
      showExact(true);
    }
    showSpot();
    paintQuestions(); paint();
  }
  paintClasses();
  await fromLink();
  if (cls && health.ok && cls.code !== 'LOCAL') { const s = await teacher.generateStatus().catch(() => null); if (s?.state === 'running') watch(); }
})();
