import {sourcesHtml} from './quellen.js';
// Teacher page: set up the class, collect answers, generate the world.
import {t, pick, lang, applyTexts, langSwitch} from './texts.js';
import './texts-klasse.js';
import {GROUPS, LEVELS, LEGACY_AGES} from './gruppen.js';
import {CHAPTERS, QUESTIONS, questionsFor, SETS, flowFor, minutesFor, answeredQuestions, usableAnswers, wording, isYoung, personal, forTeam, contactWarning} from './questions.js';
import {handover} from './device.js';
import {publicCentre, publicPlace, movePins} from './privacy.js';
import {publicationStatus, validRevision} from './publication.js';
import {KONTAKT} from './kontakt.js';
import {buildManualPrompt, buildUserMessage} from './prompt.js';
import {checkPlan} from './plan.js';
import {teacher, server, download} from './store.js';
import {loadDem, drawMap, describe, nearestTown, inStudyArea} from './terrain.js';
import {fetchSite, fetchSchools, orthoUrl, inProvince, catalog, nameSpots} from './geo.js';
import {townPicker, placeLinks} from './ortswahl.js';
import {DEMOS, loadGemeinden, townLabel, shippedSite} from './orte.js';
import {synthesizeFromAnswers} from './sofortplan.js';
import {qrSvg} from './qr.js';
import {packClass, findShared, packWorld, readWorld, unpack} from './teilen.js';
import {planText, wishesText} from './inhalt.js';
import {sign, face, plainName} from './zeichen.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
let health, cls = null, answers = [], marker = null, map = null, dem = null, munis = [];
const requested = new URLSearchParams(location.search);
let requestedPlace = null;
let worldLang = lang, qset = 'short', qpick = [];
let answerView = 'pupil', pinMap = null, pinned = null;
let exact = null, site = null, schoolList = [], photoBox = null, autoPoll = 0, poll = null; // exact = {E, N} of the school

langSwitch($('langs'), () => { applyTexts(); paintStatus(); paint(); paintWhere(); paintSite(); paintQuestions(); paintClasses(); paintSources(); });
applyTexts();
function paintSources() { $('sources').innerHTML = sourcesHtml(lang); }
paintSources();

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
function showLevels(age) {
  const options = Object.entries(LEVELS).map(([id, name]) => new Option(pick(name), id));
  // Leave the original age visible when opening a previously saved class.
  if (LEGACY_AGES.includes(age)) options.push(new Option(age, age));
  $('age').replaceChildren(...options);
  $('age').value = options.some(o => o.value === age) ? age : '10-14';
}
showLevels('10-14');
const ownInputs = [...document.querySelectorAll('#own input')];
const questionSettings = () => ({questions: qset, pick: qset === 'custom' ? qpick : [], own: ownInputs.map(i => i.value.trim()).filter(Boolean), dictation: $('dictation').checked, age: $('age').value});
const chosen = () => new Set(qset === 'custom' ? qpick : (SETS[qset] || SETS.short).map(q => q.id));
function paintCount() {
  const c = questionSettings(), flow = flowFor(c);
  if (c.questions === 'groups') {
    const teams = GROUPS.map(g => ({...c, group: g.id}));
    const range = a => [...new Set(a)].sort((a, b) => a - b).join('–');
    $('qcount').textContent = t('tPerGroup') + ': ' + t('kGroupCount', {q: range(teams.map(s => questionsFor(s).length)), m: range(teams.map(minutesFor))});
    return;
  }
  $('qcount').textContent = t('tQCount', {q: flow.filter(s => s.q).length, s: flow.stations, m: minutesFor(c)});
}
function paintQuestions() {
  showLevels($('age').value);
  const c = questionSettings(), grouped = c.questions === 'groups';
  $('groupHelp').hidden = !grouped;
  const summary = $('qbox').querySelector('summary');
  summary.dataset.t = grouped ? 'tGroupPreview' : 'tQShow';
  summary.textContent = t(summary.dataset.t);
  if (grouped) {
    const qs = questionsFor(c);
    $('qlist').innerHTML = GROUPS.map(g =>
      `<fieldset><legend>${esc(pick(g.name))}</legend><ol>${qs.filter(q => q.ch === g.id).map(q => `<li>${esc(pick(q.q))}</li>`).join('')}</ol></fieldset>`).join('');
    paintCount();
    return;
  }
  const on = chosen(), young = isYoung(c);
  $('qlist').innerHTML = CHAPTERS.filter(ch => !ch.group && ch.id !== 'own').map(ch => `<fieldset><legend>${esc(pick(ch.name))}</legend>${QUESTIONS.filter(q => q.ch === ch.id).map(q =>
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

// ---------- municipality autocomplete ----------
const refreshPicker = townPicker($('place'), $('muniAc'), () => munis, m => {
  $('place').value = townLabel(m, lang);
  $('school').value = '';
  $('outside').checked = false; $('terrainBox').hidden = true; $('realMap').checked = true;
  const {E, N} = DEMOS[m.demo] || m;
  exact = {E, N}; $('boundary').hidden = true;
  if (dem) { marker = {col: (E - dem.west) / dem.step, row: (dem.north - N) / dem.step}; map?.draw(marker); }
  showExact(true); paintWhere();
});
loadGemeinden().then(list => { munis = list; refreshPicker(); }).catch(() => {});

async function initMap() {
  try {
    dem = await loadDem({withInside: true});
    map = drawMap($('map'), dem);
    if (exact) marker = {col: (exact.E - dem.west) / dem.step, row: (dem.north - exact.N) / dem.step};
    map.draw(marker);
    $('map').addEventListener('click', e => {
      const point = map.toGrid(e);
      if (!allowedPoint(dem.west + point.col * dem.step, dem.north - point.row * dem.step)) return;
      marker = point;
      map.draw(marker);
      $('outside').checked = false; $('terrainBox').hidden = true;
      const town = nearestTown(dem, marker.col, marker.row);
      if (!$('place').value && town && town.km < 1.5) $('place').value = town.name;
      exact = {E: dem.west + marker.col * dem.step, N: dem.north - marker.row * dem.step};
      showExact(true);
      paintWhere();
    });
  } catch { $('outside').checked = true; $('terrainBox').hidden = false; }
}

// ---------- the exact spot: aerial photo and schools nearby ----------
const PHOTO_HALF = 900;
function allowedPoint(E, N) {
  const ok = inProvince(E, N) && (!dem?.inside || inStudyArea(dem, E, N));
  $('boundary').hidden = ok;
  return ok;
}
function showPhoto(ok) {
  $('photoOffline').hidden = ok;
  $('photoHint').hidden = !ok;
  document.querySelector('.photobox').hidden = !ok;
}
$('photo').onerror = () => showPhoto(false);
$('photo').onload = () => showPhoto(true);
function showExact(newArea) {
  const ok = exact && inProvince(exact.E, exact.N) && !$('outside').checked;
  $('exact').hidden = !ok;
  if (!ok) return;
  if (newArea || !photoBox) {
    photoBox = {E0: exact.E - PHOTO_HALF, N0: exact.N - PHOTO_HALF, E1: exact.E + PHOTO_HALF, N1: exact.N + PHOTO_HALF};
    showPhoto(true);
    $('photo').src = orthoUrl(photoBox, 900);
    schoolList = [];
    paintSchools();
    const box = photoBox;
    fetchSchools(exact.E, exact.N, PHOTO_HALF).then(list => { if (box === photoBox) { schoolList = list.filter(s => !dem || inStudyArea(dem, s.E, s.N)); paintSchools(); } }).catch(() => {});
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
  $('schools').innerHTML = schoolList.length ? `<span class="muted small">${esc(t('tSchoolsNear'))}:</span>` + schoolList.map((s, i) => `<button type="button" data-i="${i}" aria-pressed="${Math.hypot(s.E - exact.E, s.N - exact.N) < 5}">${esc(s.name)}</button>`).join('') : '';
}
function pickSchool(i) {
  const s = schoolList[i]; if (!s) return;
  if (!allowedPoint(s.E, s.N)) return;
  exact = {E: s.E, N: s.N};
  if (dem) { marker = {col: (s.E - dem.west) / dem.step, row: (dem.north - s.N) / dem.step}; map?.draw(marker); }
  if (!$('school').value || schoolList.some(x => x.name === $('school').value)) $('school').value = s.name;
  paintPin(); paintSchools(); paintWhere();
}
$('schools').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) pickSchool(+b.dataset.i); });
$('schoolPins').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) { e.stopPropagation(); pickSchool(+b.dataset.i); } });
document.querySelector('.photobox').addEventListener('click', e => {
  if (e.target.closest('.sp')) return;
  const r = $('photo').getBoundingClientRect(), f = (e.clientX - r.left) / r.width, g = (e.clientY - r.top) / r.height;
  const E = photoBox.E0 + f * (photoBox.E1 - photoBox.E0), N = photoBox.N1 - g * (photoBox.N1 - photoBox.N0);
  if (!allowedPoint(E, N)) return;
  exact = {E, N};
  if (dem) { marker = {col: (exact.E - dem.west) / dem.step, row: (dem.north - exact.N) / dem.step}; map?.draw(marker); }
  paintPin(); paintSchools(); paintWhere();
});

// ---------- the real map: fetched when the class is saved ----------
const siteFits = () => site && exact && Math.hypot(site.E - exact.E, site.N - exact.N) < 2;
async function ensureSite() {
  const want = exact && $('realMap').checked && !$('exact').hidden;
  if (!want) { if (site) { site = null; await teacher.forgetSite(); } $('siteMsg').textContent = ''; return; }
  if (siteFits()) { paintSite(); return; }
  // Old pins are relative to the old centre. Never load the old class map for a new town.
  if (site) { site = null; await teacher.forgetSite(); }
  $('siteMsg').innerHTML = `<span class="spinner"></span> ${esc(t('tSiteLoading'))}`;
  const {E, N} = exact, schoolName = health.ok ? null : $('school').value.trim() || null;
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
  paintGuide();
  if ($('outside').checked || !marker || !dem) { $('where').textContent = ''; return; }
  const d = describe(dem, marker.col, marker.row);
  const names = {valley: {de: 'Tal', it: 'valle', en: 'valley'}, slope: {de: 'Hang', it: 'pendio', en: 'slope'}, basin: {de: 'Talkessel', it: 'conca', en: 'basin'}, plateau: {de: 'Hochebene', it: 'altopiano', en: 'plateau'}};
  const town = nearestTown(dem, marker.col, marker.row);
  $('where').textContent = [`${d.elevation} m`, pick(names[d.terrain]), town && t('tKmTo', {k: town.km.toLocaleString(lang, {maximumFractionDigits: 1}), n: town.name})].filter(Boolean).join(', ');
}

function settings() {
  const place = {name: $('place').value.trim(), school: $('school').value.trim(), region: ''};
  if (!$('outside').checked && marker && dem) {
    const d = describe(dem, marker.col, marker.row);
    Object.assign(place, {col: +marker.col.toFixed(2), row: +marker.row.toFixed(2), elevation: d.elevation, terrain: d.terrain, terrainHint: d.hint, region: 'South Tyrol (Alps)'});
    if (exact) Object.assign(place, {E: Math.round(exact.E * 10) / 10, N: Math.round(exact.N * 10) / 10, realMap: $('realMap').checked && !$('exact').hidden});
  } else {
    place.terrain = $('terrain').value; place.region = '';
    if (exact && !$('outside').checked && !$('exact').hidden) Object.assign(place, exact, {realMap: $('realMap').checked, region: 'South Tyrol (Alps)'});
  }
  return {place: health?.ok ? publicPlace(place) : place, lang: worldLang, ...questionSettings()};
}

function fill(c) {
  $('place').value = c.place?.name || '';
  $('school').value = c.place?.school || '';
  showLevels(c.age);
  worldLang = c.lang || worldLang; syncLang();
  qset = c.questions || 'short'; qpick = c.pick || []; syncQ();
  ownInputs.forEach((el, i) => { el.value = c.own?.[i] || ''; });
  $('dictation').checked = Boolean(c.dictation);
  paintQuestions();
  if (Number.isFinite(c.place?.col)) { marker = {col: c.place.col, row: c.place.row}; $('outside').checked = false; $('terrainBox').hidden = true; }
  if (Number.isFinite(c.place?.E)) { exact = {E: c.place.E, N: c.place.N}; $('realMap').checked = c.place.realMap !== false; photoBox = null; showExact(true); }
  else if (c.place?.terrain) { $('outside').checked = true; $('terrainBox').hidden = false; $('terrain').value = c.place.terrain; }
  map?.draw(marker); paintWhere();
}

$('setupForm').addEventListener('submit', async e => {
  e.preventDefault();
  const s = settings(), isNew = !cls;
  if (cls && answers.some(a => Object.keys(a.spots || {}).length) && cls.place.realMap &&
      (!s.place.realMap || Math.hypot(s.place.E - cls.place.E, s.place.N - cls.place.N) > 2)) {
    $('setupMsg').textContent = t('tPinnedClass');
    return;
  }
  if (health.ok && s.place.realMap) {
    exact = {E:s.place.E, N:s.place.N};
    if (dem) marker = {col:(exact.E-dem.west)/dem.step, row:(dem.north-exact.N)/dem.step};
    map?.draw(marker); showExact(true);
  }
  $('saveSetup').disabled = true; $('setupMsg').textContent = '';
  try {
    if (cls) { await teacher.update(s); cls = {...cls, ...s}; }
    else { cls = await teacher.create(s); answers = []; }
    teacher.name(className(cls));
    requestedPlace = null;
    if (requested.has('E')) history.replaceState(null, '', location.pathname);
    $('setupMsg').innerHTML = isNew ? '' : `<span class="ok">${esc(t(cls.code === 'LOCAL' ? 'tLinkNew' : 'tSavedSet'))}</span>`;
    // the code can be handed out while the map is still loading
    if (isNew) $('setup').open = false;
    paint(); paintClasses();
    $(isNew ? 'invite' : 'setupMsg').scrollIntoView({behavior: 'smooth', block: isNew ? 'start' : 'center'});
    await ensureSite();
    paint();
  } catch (err) {
    $('setupMsg').innerHTML = `<span class="err">${esc(t('tSaveFail', {e: err.message}))}</span>`;
  } finally { $('saveSetup').disabled = false; }
});
$('handover').onclick = async () => {
  if (!confirm(t('tEraseDevice'))) return;
  try {
    if (!await handover()) alert(t('tCacheBlocked'));
  } catch { alert(t('tCacheBlocked')); }
  location.replace('./');
};
$('newClass').onclick = () => newProject();
function newProject(url = 'lehrer.html') {
  if (!confirm(t(cls?.code === 'LOCAL' ? 'tNewLocalSure' : 'tNewClassSure'))) return;
  teacher.forget(); location.replace(url);
}
$('deleteClass').onclick = async () => {
  if (!confirm(t('tDeleteClassSure', {n: className(cls)}))) return;
  try { await teacher.remove(); location.href = 'lehrer.html'; } catch (e) { $('setupMsg').innerHTML = `<span class="err">${esc(e.message)}</span>`; }
};

// ---------- the classes of this teacher ----------
const className = c => [c.place?.name, c.place?.school].filter(Boolean).join(', ') || c.code;
function paintClasses() {
  const all = health?.ok ? teacher.mine() : [], el = $('classes');
  el.hidden = !all.length || (all.length === 1 && cls?.code === all[0].code);
  el.innerHTML = `<span class="muted">${esc(t('tMine'))}:</span>` + all.map(c => `<button type="button" data-code="${esc(c.code)}" aria-pressed="${c.code === cls?.code}">${esc(c.name || c.code)} <small>${esc(c.code)}</small></button>`).join('');
}
$('classes').addEventListener('click', e => { const b = e.target.closest('button[data-code]'); if (b && b.dataset.code !== cls?.code && teacher.open(b.dataset.code)) location.href = 'lehrer.html'; });

// The same two phases as on the public map. Before saving, use the location
// currently selected in the form. After saving, always use the class map.
function shareLocation(place) {
  const town = publicCentre(place);
  return town ? t('tShareCentre', {town:pick(town.name)}) : t('tNoCoords');
}
function paintGuide() {
  const box = $('guide'), p = cls?.place || settings().place;
  $('sharedCentre').textContent = shareLocation(settings().place);
  const links = p.realMap && Number.isFinite(p.E) && Number.isFinite(p.N) ? placeLinks({...p, school: ''}) : null; // the name of the school stays out of web addresses
  const q = cls ? cls.code === 'LOCAL' ? 'lokal=1' : 'k=' + encodeURIComponent(cls.code) : '';
  const sheet = id => 'unterricht.html?' + (q ? q + '&' : '') + 'blatt=' + id;
  const action = (id, url, key) => `<a id="${id}" href="${esc(url)}" target="_blank" rel="noopener">${esc(t(key))}</a>`;
  box.innerHTML = `<section><h2>${esc(t('homeStepOne'))}</h2><p>${esc(t('tFieldwork'))}</p>
    <div>${links ? action('guideToday', links.today, 'stToday3D') + action('guideWalk', cls ? sheet('runde') : links.walk, 'tWalkSheet') : action('guideAtlas', 'suedtirol.html', 'wBackMap')}
    ${action('guidePlan', sheet('plan'), 'tLesson')}</div></section>
    <section><h2>${esc(t('homeStepTwo'))}</h2><p>${esc(t('tDeliberate'))}</p>
    <div>${action('guideStrategy', !cls && links ? links.strategy : sheet('strategie'), 'tGroupSheet')}
    ${action('guideDecision', sheet('beschluss'), 'tRecord')}
    ${cls?.code === 'LOCAL' ? `<a id="guideSend" href="#send">${esc(t('pubShortcut'))}</a>` : ''}</div></section>`;
  if ($('guideSend')) $('guideSend').onclick = e => {
    e.preventDefault();
    $('send').open = true;
    $('send').querySelector('summary').focus();
    $('send').scrollIntoView();
  };
  const different = cls && !$('answersCard').hidden && requestedPlace && (!links || Math.hypot(p.E - requestedPlace.E, p.N - requestedPlace.N) > 2);
  const notice = $('switchPlace');
  notice.hidden = !different;
  if (!different) return;
  notice.innerHTML = `<p>${esc(t('tExisting', {n: className(cls), m: requestedPlace.name || t('stSpot')}))}</p>
    <div class="row"><button type="button" class="btn sec small" id="keepCopy">${esc(t('tSaveClass'))}</button>
    <button type="button" class="btn small" id="startThere">${esc(t('tNewAt', {n: requestedPlace.name || t('stSpot')}))}</button></div>`;
  $('keepCopy').onclick = () => $('exportAnswers').click();
  $('startThere').onclick = () => newProject(placeLinks(requestedPlace).project);
}
$('realMap').onchange = paintGuide;

// A projection view for a class discussion. Only moderated answers are used.
// Original, separate observations and proposals stay in the teacher's file.
function showCouncil(box, usable, withMap) {
  const clean = nameSpots(usable, withMap ? site : null);
  const prompts = ['care', 'decide', 'dilemma', 'ai', 'data'];
  const discussion = new Map(answeredQuestions(cls, clean).map(q => [q.id, q]));
  for (const q of discussion.values()) {
    if (q.age || (cls.questions === 'groups' && q.own)) prompts.push(q.id);
  }
  const quote = value => personal(value) ? `<mark>${esc(t('tCheck'))}</mark>` : `<q>${esc(value)}</q>`;
  const pin = point => {
    if (!point || !withMap) return '';
    const name = point.at?.name || point.at?.near;
    const i = site.spots?.findIndex(s => Math.round(s.x) === point.x && Math.round(s.z) === point.z) ?? -1;
    if (i < 0) return name ? `<small>${esc(name)}</small>` : '';
    const label = (lang === 'it' && site.spots[i].it) || site.spots[i].n;
    const href = placeLinks({...cls.place, school: ''}).today + '&blick=' + point.x + ',' + point.z;
    return `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(label)}</a>`;
  };
  const sections = clean.filter(a => a.answers.strategy || a.answers.love || a.answers.bother);
  box.innerHTML = `<p class="note">${esc(t('tProjectHelp'))}</p>
    <div class="proposals">${sections.map((a, i) => `<article class="ans">
      <header><span>${esc(t('tContribution', {n: i + 1}))}</span>${a.demo ? `<small>${esc(t('tExampleTag'))}</small>` : ''}</header>
      ${[['love', 'tKeep'], ['bother', 'wsObserved'], ['strategy', 'tPropose']].map(([key, label]) =>
        a.answers[key] ? `<p><b>${esc(t(label))}</b> ${pin(a.spots[key])}<br>${quote(a.answers[key])}</p>` : '').join('')}
    </article>`).join('')}</div>
    ${prompts.map(id => {
      const voices = clean.filter(a => a.answers[id]);
      const q = discussion.get(id);
      return voices.length ? `<article class="ans"><header>${esc(pick(wording(q, isYoung(cls)).q))}</header>
        ${voices.map(a => `<p>${a.demo ? `<small>${esc(t('tExampleTag'))}</small> ` : ''}${pin(a.spots[id])} ${quote(a.answers[id])}</p>`).join('')}</article>` : '';
    }).join('')}
    <p>${esc(t('tDebate'))}</p><p><a class="btn" href="${esc($('guideDecision').getAttribute('href'))}" target="_blank" rel="noopener">${esc(t('tRecord'))}</a></p>`;
}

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
      ${isLocal ? `<p>${esc(t('tLinkHelp'))}</p><p class="row"><button type="button" class="btn" id="copyLink">${esc(t('tLinkCopy'))}</button> <span class="ok" id="linkMsg" role="status"></span></p><p class="note">${esc(t('tLinkBack'))}</p>
        <p class="small muted">${esc(shareLocation(cls.place))}</p>` : `<p><span class="bigcode">${cls.code}</span></p><p class="muted">${esc(t('tShareHelp'))}</p>
      <p class="link"><a href="${esc(link)}">${esc(link)}</a></p>`}
      ${others.length ? `<p class="muted small">${esc(t('tOtherAddress'))} ${others.map(o => `<a href="${esc(o)}">${esc(o)}</a>`).join(', ')}</p>` : ''}
      ${note ? `<p class="${note === 'tOnlyHere' ? 'err' : 'muted'} small">${esc(t(note))}</p>` : ''}</div>
      <div class="qr-box">${qrSvg(link, isLocal ? 190 : 142)}<small class="muted">${esc(t('tQrScan'))}</small><button type="button" class="btn ghost small" id="showBig">${esc(t('tBig'))}</button></div></div>
    <p class="row">
      <a class="btn sec small" href="./?${q}&probe=1" target="_blank">${esc(t('tTry'))}</a>
      <a class="btn sec small" href="unterricht.html?${q}&blatt=fragebogen" target="_blank">${esc(t('tPaper'))}</a>
      <a class="btn sec small" href="unterricht.html?${q}" target="_blank">${esc(t('tMaterial'))}</a></p>
    ${isLocal ? '' : `<p class="muted small"><button type="button" class="btn ghost small" id="keyLink">${esc(t('tKeyLink'))}</button> <span id="keyMsg" class="ok"></span> ${esc(t('tKeyHelp'))}</p>`}`;
  $('showBig').onclick = () => showBig(isLocal ? `<p>${esc(cls.place?.name || '')}</p>` : `<p>${esc(new URL(link).host)}</p><p class="bigcode">${cls.code}</p>`, el => { el.innerHTML = qrSvg(link, bigSize()); });
  if (isLocal) $('copyLink').onclick = () => copied(link, $('linkMsg'));
  else $('keyLink').onclick = () => copied(teacher.keyLink(new URL('.', link).href), $('keyMsg'));
}
const bigSize = () => Math.round(Math.min(innerWidth * .8, innerHeight * .62));
function showBig(head, draw) {
  $('big').innerHTML = `<button type="button" class="x" aria-label="${esc(t('kPinClose'))}">${sign('close')}</button>${head}<div class="film"></div>`;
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
  const staffOnly = !cls && health?.ok && !health.operator;
  $('saveSetup').disabled = Boolean(staffOnly);
  $('saveSetup').textContent = t(staffOnly ? 'tStaffOnly' : cls ? 'tSaveSetup' : 'tCreate');
  $('setupName').textContent = cls ? className(cls) : '';
  $('newClass').hidden = $('deleteClass').hidden = !cls;
  $('reopen').hidden = Boolean(cls || staffOnly);
  for (const id of ['invite', 'answersCard']) $(id).hidden = !cls;
  $('send').hidden = cls?.code !== 'LOCAL'; $('generate').hidden = !cls;
  paintGuide();
  if (!cls) return;
  const isLocal = cls.code === 'LOCAL';
  paintInvite();
  paintAnswers();
  const usable = usableAnswers(answers).length;
  const canClaude = health.ok && health.claude && !isLocal;
  $('genNote').innerHTML = !health.ok || isLocal ? '' : health.mock ? `<span class="muted">${esc(t('tMock'))}</span>` : !health.claude ? `<span class="err">${esc(t('tAIDisabled'))}</span>` : '';
  $('collect').hidden = $('shareWorld').hidden = !isLocal; $('refresh').hidden = isLocal;
  $('exportAnswers').textContent = t(isLocal ? 'tSaveClass' : 'tExportAnswers');
  $('sendFile').disabled = !$('pubOk').checked || !usableAnswers(answers).some(a => !a.demo);
  paintPublication();
  $('genHelp').textContent = t(isLocal ? 'tGenerateWeb' : 'tGenerateHelp'); $('manualTitle').textContent = t(isLocal ? 'tManualWeb' : 'tManual'); $('privacy').textContent = t(isLocal ? 'tPrivacyWeb' : 'tPrivacy');
  $('genBtn').hidden = !canClaude;
  $('genBtn').disabled = !usable || Boolean(poll);
  $('instantBtn').disabled = !usable;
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
const PIN_COLOR = {g1: '#b9791f', g2: '#2f7d55', g3: '#4b4fa8', g4: '#d9604c', today: '#2f7d55', climate: '#2f7fc4', daily: '#b9791f', together: '#d9604c', decide: '#1f8580', ai: '#4b4fa8', own: '#6d5d4b', vision: '#9c4488'};
const kid = a => `<b class="kid">${face(a.nick)}${esc(plainName(a.nick))}</b>`;
function paintAnswers() {
  const box = $('answers'), usable = usableAnswers(answers), demo = answers.some(a => a.demo), withMap = Boolean(cls.place?.realMap && site);
  if (answerView === 'map' && !withMap) answerView = 'pupil';
  $('count').textContent = answers.length;
  $('exampleOut').hidden = !demo; $('exampleIn').hidden = answers.length > 0;
  $('answerView').hidden = !answers.length; $('answerView').querySelector('[data-v="map"]').hidden = !withMap; syncView();
  $('answersMap').hidden = answerView !== 'map' || !answers.length;
  if (!answers.length) { box.innerHTML = `<p class="muted">${esc(t('tNoAnswers'))}</p>`; return; }
  if (answerView === 'council') { showCouncil(box, usable, withMap); return; }
  if (answerView === 'map') { box.innerHTML = ''; paintMap(usable); return; }
  const young = isYoung(cls), qs = answeredQuestions(cls, answers), off = (a, q) => a.off?.includes(q.id);
  const eye = (a, q) => `<button type="button" class="eye" data-id="${esc(a.id)}" data-q="${q.id}" data-off="${off(a, q) ? 0 : 1}" >${esc(t(off(a, q) ? 'tShow' : 'tHide'))}</button>`;
  const text = (a, q) => `${esc(a.answers[q.id])}${a.spots?.[q.id] ? ` <small class="muted">(${esc(t('tByMap'))})</small>` : ''}${personal(a.answers[q.id]) ? ` <mark>${esc(t('tCheck'))}</mark>` : ''}`;
  const tag = a => a.demo ? ` <span class="pill">${esc(t('tExampleTag'))}</span>` : '';
  if (answerView === 'question') {
    box.innerHTML = qs.map(q => [q, answers.filter(a => a.answers?.[q.id])]).filter(([, l]) => l.length).map(([q, list]) => `
      <article class="ans"><header><span>${esc(pick(wording(q, young).q))}</span><span class="pill">${list.length}</span></header>
      ${list.map(a => `<p class="${a.hidden || off(a, q) ? 'off' : ''}">${a.hidden ? '' : eye(a, q)}${kid(a)} ${text(a, q)}</p>`).join('')}</article>`).join('');
    return;
  }
  box.innerHTML = [...answers].reverse().map(a => `
    <article class="ans ${a.hidden ? 'hidden' : ''}">
      <header><span>${kid(a)}${tag(a)}</span><span><button type="button" class="btn ghost small" data-id="${esc(a.id)}" data-h="${a.hidden ? 0 : 1}">${esc(t(a.hidden ? 'tShow' : 'tHide'))}</button><button type="button" class="btn ghost small" data-id="${esc(a.id)}" data-del="1">${esc(t('tDeleteAnswer'))}</button></span></header>
      ${qs.filter(q => a.answers?.[q.id]).map(q => `<p class="${off(a, q) ? 'off' : ''}" >${a.hidden ? '' : eye(a, q)}<b>${esc(pick(wording(q, young).q))}</b><br>${text(a, q)}</p>`).join('')}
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
  const pins = usable.flatMap(a => Object.entries(a.spots).filter(([q]) => qs.has(q)).map(([q, s]) => ({...s, id: a.id, q, nick: a.nick, text: a.answers[q], c: PIN_COLOR[qs.get(q).ch], on: pinned === a.id + q})));
  pinMap.pins = pins.sort((a, b) => a.on - b.on || a.z - b.z); pinMap.draw();
  const p = pins.find(x => x.on);
  $('pinText').innerHTML = p ? `${kid(p)} ${esc(p.text)}` : `<span class="muted">${esc(t(pins.length ? 'tMapTap' : 'tNoPins'))}</span>`;
  const used = CHAPTERS.concat(GROUPS).filter((c, i, l) => l.findIndex(o => o.id === c.id) === i && pins.some(p => p.c === PIN_COLOR[c.id]));
  $('pinKey').innerHTML = used.map(c => `<span><i class="sw" style="background:${PIN_COLOR[c.id]}"></i>${esc(pick(c.name))}</span>`).join('');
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
  prepared = null;
  $('pubOk').checked = false;
  try { answers = await teacher.answers(); } catch (e) { console.warn(e); }
  paint();
}
$('refresh').onclick = refresh;
// ---------- the website: sending the class in ----------
let prepared = null, tracking = null, state = 'Checking';
function paintPublication() {
  $('sendMsg').hidden = !prepared;
  if (prepared) {
    $('savedFile').textContent = t('tSendSaved', prepared);
    const mail = KONTAKT.mail;
    $('recipient').textContent = mail ? t('pubRecipient', {mail}) : t('pubManual');
    const subject = encodeURIComponent('Unser Ort 2050 · ' + cls.id);
    $('emailDraft').href = `mailto:${mail}?subject=${subject}&body=${encodeURIComponent(t('pubBody'))}`;
  }
  $('publication').hidden = !tracking;
  if (!tracking) return;
  $('publicationState').textContent = t('pub' + state);
  $('publicationHint').hidden = $('checkPublication').hidden = state === 'Ready';
  $('checkPublication').disabled = state === 'Checking';
  $('futureLink').hidden = $('exhibitionLink').hidden = $('publicationPost').hidden = state !== 'Ready';
  $('futureLink').href = 'welt.html?klasse=' + tracking.id;
  $('exhibitionLink').href = 'ausstellung.html?klasse=' + tracking.id;
}
async function checkPublication() {
  const active = tracking;
  if (!active || active.busy) return;
  active.busy = true;
  state = 'Checking';
  paintPublication();
  const result = await publicationStatus(active);
  active.busy = false;
  if (active !== tracking) return;
  state = {ready: 'Ready', waiting: 'Waiting', offline: 'Offline'}[result];
  paintPublication();
}
function autoCheck() {
  if (!document.hidden && state !== 'Ready') checkPublication();
}
document.addEventListener('visibilitychange', autoCheck);
setInterval(autoCheck, 300000);
$('checkPublication').onclick = checkPublication;
$('stopPublication').onclick = () => {
  localStorage.removeItem('zk-publication');
  tracking = null;
  paintPublication();
};
$('trackPublication').onclick = () => {
  if (!prepared) return;
  tracking = {id: cls.id, revision: prepared.revision};
  localStorage.setItem('zk-publication', JSON.stringify(tracking));
  prepared = null;
  checkPublication();
  $('publication').scrollIntoView({block: 'center'});
};
for (const field of ['pubList', 'pubName']) $(field).oninput = () => {
  prepared = null; $('pubOk').checked = false; $('sendFile').disabled = true;
  paintPublication();
};
$('pubOk').onchange = () => { prepared = null; paint(); };
// Nothing goes out before the teacher has read it: as plain text, with the exact
// data to open below. For the AI that is the whole brief with its instructions.
function review(title, note, text, action, exact) {
  const box = $('review');
  if (box.open) return Promise.resolve(false);
  $('reviewTitle').textContent = t(title);
  $('reviewNote').textContent = note;
  const content = $('reviewText'), data = $('reviewData');
  content.textContent = text;
  data.parentElement.open = false;
  data.textContent = typeof exact === 'string' ? exact : JSON.stringify(exact, null, 2);
  box.querySelector('input').checked = false;
  box.querySelector('[value=approve]').textContent = t(action);
  box.returnValue = '';
  return new Promise(resolve => {
    box.onclose = () => { content.textContent = data.textContent = ''; resolve(box.returnValue === 'approve'); };
    box.showModal();
    content.scrollTop = 0;
    content.focus();
  });
}
$('sendFile').onclick = async () => {
  if (!$('pubOk').checked) return;
  const data = forTeam(cls, cls, answers, {title: $('pubName').value.trim(), list: $('pubList').checked});
  if (!data.answers.length) return;
  data.revision = Array.from(crypto.getRandomValues(new Uint8Array(8)), n => n.toString(16).padStart(2, '0')).join('');
  const name = `klasse-${fileName()}-${cls.id}-${data.revision}.json`;
  if (contactWarning(data.settings, data.answers, data.title)) return alert(t('tContactBlock'));
  if (!await review('tReviewWishes', shareLocation(data.settings.place) + ' ' + t('tPublicHistory'), wishesText(data), 'tSendFile', data)) return;
  download(name, data);
  prepared = {f: name, n: data.answers.length, revision: data.revision};
  paintPublication();
};
const fileName = () => (cls.place?.name || 'ort').toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-');
$('exportAnswers').onclick = async () => download(cls.code === 'LOCAL' ? `klasse-${fileName()}.json` : `antworten-${cls.code}.json`, await teacher.everything({place: cls.place, lang: cls.lang, questions: cls.questions, pick: cls.pick, own: cls.own, dictation: cls.dictation, age: cls.age}, await teacher.answers()));
$('classFile').addEventListener('change', async e => {
  try { await teacher.restore(JSON.parse(await e.target.files[0].text())); location.href = 'lehrer.html'; } catch (err) { console.warn(err); $('reopenMsg').textContent = t('tOpenClassNo'); e.target.value = ''; }
});

// ---------- the website: answers from links and QR codes ----------
async function take(kind, data) {
  if (kind !== 'a') return {ok: false, text: t('sForeign')};
  try { const a = await teacher.addShared(data); await refresh(); return {ok: true, name: a.nick, text: t(a.again ? 'tGotAgain' : 'tGot', {name: a.nick, n: a.n})}; } catch (e) { return {ok: false, text: t(e.other ? 'tOtherClass' : 'tNotAnswers')}; }
}
const sayTaken = list => { $('collectMsg').innerHTML = list.map(a => `<span class="${a.ok ? 'ok' : 'err'}">${esc(a.text)}</span>`).join('<br>'); };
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
// a teacher link pasted while this page is open
addEventListener('hashchange', () => teacher.fromHash() ? location.reload() : fromLink());
// the same class open in a second tab, or pupils answering on this device
addEventListener('storage', e => { if (cls?.code === 'LOCAL' && e.key === 'zk-answers') refresh(); });
async function reviewedWorld(link, action) {
  const data = await unpack(findShared(link)[0].data);
  return review('tCheckWorld', shareLocation(data.p), planText(data.plan), action, data);
}
$('worldLink').onclick = async () => {
  const link = await teacher.worldLink(site);
  if (await reviewedWorld(link, 'tWorldLink')) await copied(link, $('worldMsg'));
};
$('worldQr').onclick = async () => {
  const [{film}, link] = await Promise.all([import('./scan.js'), teacher.worldLink(site)]);
  if (!await reviewedWorld(link, 'tWorldQr')) return;
  showBig(`<p class="small">${esc(t('tWorldFilm'))}</p>`, el => film(el, 'plan', findShared(link)[0].data, {size: bigSize(), chunk: 560}));
};
$('importFiles').addEventListener('change', async e => {
  const list = [];
  for (const f of e.target.files) {
    try {
      const j = JSON.parse(await f.text());
      if (j.kind === 'zukunft-antwort') list.push({centre:j.centre, cid: j.cid, nick: j.nick, answers: j.answers, spots: j.spots});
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
  try {
    let reviewId;
    if (!health.mock) {
      const brief = await teacher.brief();
      if (!await review('tReviewAI', t('tExternal'), brief.message, 'tGenerateBtn', brief.text)) {
        $('genBtn').disabled = false;
        return;
      }
      reviewId = brief.review;
    }
    await teacher.generate(reviewId);
    watch();
  } catch (e) { $('genMsg').innerHTML = `<span class="err">${esc(e.message)}</span>`; $('genBtn').disabled = false; }
};
async function buildInstantWorld() {
  const s = settings();
  const bundle = synthesizeFromAnswers(answers, s.place.realMap ? site : null, s.place, s.lang);
  try {
    await teacher.savePlan(bundle);
    cls.hasWorld = true;
    paint();
    $('genMsg').innerHTML = `<span class="ok">${esc(t('tInstantDone', {n: bundle.plan.strategies.length}))}</span>`;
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
  const place = publicPlace(cls.place);
  if (contactWarning(cls, answers)) return alert(t('tContactBlock'));
  const map = place.realMap ? await shippedSite(place.E, place.N).catch(() => null) : null;
  if (map) delete map.school;
  const moved = answers.map(a => ({...a, spots:movePins(a.spots, cls.place, place)}));
  const asked = {...cls, place}, text = buildManualPrompt(asked, moved, map);
  if (!await review('tReviewAI', t('tExternal'), buildUserMessage(asked, moved, map), 'tCopyPrompt', text)) return;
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
  const shared = await readWorld(await packWorld(bundle, catalog(site)));
  if (await review('tCheckWorld', shareLocation(shared.place), planText(shared.plan), 'tDownloadPlan', shared))
    download(`welt-${fileName()}.json`, shared);
};

const paintStatus = () => {
  $('status').hidden = !health?.ok;
  $('status').innerHTML = health?.ok ? `<span class="ok">${esc(t('tServerOn'))}</span>` : '';
  $('device').textContent = t(health?.ok ? 'tServerDevice' : 'tPrivateDevice');
};
// --- start ---
(async () => {
  health = await server();
  teacher.fromHash();
  paintStatus();
  const mapReady = initMap();
  cls = await teacher.load();
  if (cls?.code === 'LOCAL') {
    let saved;
    try { saved = JSON.parse(localStorage.getItem('zk-publication')); } catch { /* ignore damaged local data */ }
    if (saved?.id === cls.id && validRevision(saved.revision)) {
      tracking = {id: cls.id, revision: saved.revision};
      checkPublication();
    }
  }
  if (requested.has('E') && requested.has('N')) {
    await mapReady;
    const E = Number(requested.get('E')), N = Number(requested.get('N'));
    if (allowedPoint(E, N)) requestedPlace = {E, N, name: (requested.get('name') || '').slice(0, 80), school: (requested.get('school') || '').slice(0, 120)};
  }
  if (cls) {
    if (cls.code === 'LOCAL') cls.hasWorld = Boolean(localStorage.getItem('zk-world'));
    fill(cls); $('setup').open = false; teacher.name(className(cls));
    site = cls.place?.realMap ? await teacher.loadSite() : null; paintSite();
    await refresh();
  } else {
    if (requestedPlace) {
      const {E: qE, N: qN, name, school} = requestedPlace;
      $('place').value = name;
      $('school').value = school;
      exact = {E: qE, N: qN};
      if (dem) { marker = {col: (qE - dem.west) / dem.step, row: (dem.north - qN) / dem.step}; map?.draw(marker); }
      $('outside').checked = false; $('terrainBox').hidden = true; $('realMap').checked = true;
      showExact(true); paintWhere();
    }
    paintQuestions(); paint();
  }
  paintClasses();
  await fromLink();
  if (cls?.place?.realMap && !site) ensureSite().then(paint); // the page was closed while the map was loading
  if (cls && health.ok && cls.code !== 'LOCAL') { const s = await teacher.generateStatus().catch(() => null); if (s?.state === 'running') watch(); }
})();
