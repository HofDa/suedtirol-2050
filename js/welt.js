// The explorable world: loads the plan, builds the scene, and ties together
// light, movement, the wave from today to 2050, idea markers, cards and the tour.
import * as THREE from '../vendor/three.js';
import {t, pick, lang, applyTexts, langSwitch, THEME_INFO, ENERGY_INFO, CHANGE_INFO, RIDE_INFO, AGREEMENT_INFO} from './texts.js';
import {sourcesHtml} from './quellen.js';
import {publicCentre} from './privacy.js';
import {startsToday, placeLinks, focusedSpot} from './ortswahl.js';
import {encodeCustom, decodeCustom, mergeIdeas, localStrategy, MAX_IDEAS} from './ideen.js';
import {openWorkshop, countIdeas, TOPICS} from './werkstatt.js';
import {checkPlan, giveVoices} from './plan.js';
import {attachSpots, officialSpots} from './entdecken.js';
import {exampleStrategies, walkStart, x} from './aufgaben.js';
import {terrainRequests, decodeTerrain} from './height-grid.js';
import {orthoUrl, inProvince, ORTHO_YEAR, unpackSite, SITE_HALF} from './geo.js';
import {DEMOS, demoFor, exploreBundle, loadLiveSite, nearbyTowns, townLabel, compassDir, getCachedTerrain, putCachedTerrain} from './orte.js';
import {loadDem, loadStudyArea, inStudyArea} from './terrain.js';
import {buildWorld} from './world-build.js';
import {Picture, TIERS} from './render.js';
import {warmToday, warmFuture} from './warm.js';
import {makeSky, lightAt} from './sky.js';
import {Rig} from './move.js';
import {Sound, Found, MiniMap, confetti, postcard, Recorder} from './play.js';
import {sign, face, plainName, putSign, placeSigns} from './zeichen.js';
import {ICON} from './prefabs.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const params = new URLSearchParams(location.search);
const THEME_COLOR = {climate: '#2f7fb5', energy: '#b87a08', mobility: '#cf5a46', community: '#bf5a80', democracy: '#2b8580', digital: '#4b55a0', nature: '#3f8a4a', food: '#b9493c', housing: '#94683f', work: '#62727f', culture: '#8158a8', fantasy: '#a44fb5'};
const swatch = th => `<i class="sw" style="background:${THEME_COLOR[th]}"></i>`;
// who had an idea: the animal as a small portrait with its name
const people = list => list.map(n => `<span class="kid">${face(n)}${esc(plainName(n))}</span>`).join(' ');
const closeX = () => `<button type="button" class="x" aria-label="${esc(t('wClose'))}">${sign('close')}</button>`;
const SPEECH = {de: 'de-DE', it: 'it-IT', en: 'en-GB'};
const quiet = params.has('ruhig') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = ms => new Promise(r => setTimeout(r, ms));

let bundle, plan, site, world, picture, scene, camera, rig, controls, sun, hemi, fill, sky, weather = null, found, mini = null, L = null;
let heute = null; // step one: what there is to discover today (heute.js)
let theme = null, card = null, tour = null, era = 'future', pinsOn = true, hoverMk = null, hour = 10.5, wave = null, intro = false, shadowDirty = true, exploreOnly = false, neighbors = [];
let workshopIdea = null, buildMode = false, buildIdx = 0, savedCustom = [], horizonItems = [], buildRing = null;
let curWeather = 'sunny', snowTarget = 0, snowCur = 0, compareOn = false, scrubU = .5, recAutoTimer = 0, dayCycle = false;
const sound = new Sound(), recorder = new Recorder(), markers = [];
const WEATHERS = ['sunny', 'cloudy', 'rain', 'snow'];
const W_ICON = {sunny: 'sun', cloudy: 'cloud', rain: 'rain', snow: 'snow'}, W_TEXT = {sunny: 'wWeatherSunny', cloudy: 'wWeatherCloudy', rain: 'wWeatherRain', snow: 'wWeatherSnow'};
const demo = demoFor(params.get('ort'));
const liveE = params.has('E') ? Number(params.get('E')) : NaN, liveN = params.has('N') ? Number(params.get('N')) : NaN;
const linked = /^#plan=([jz][\w-]+)/.exec(location.hash)?.[1] || null; // a whole world inside the link
const klasse = /^[a-z0-9]{4,20}$/.exec(params.get('klasse') || '')?.[0] || null; // a class world published on this website
const isLiveSpot = !linked && !klasse && !params.has('datei') && inProvince(liveE, liveN);
const incomingIdeas = /[#&]ideen=([^&]*)/.exec(location.hash);
const isAuto2050 = isLiveSpot && params.get('auto') === '1';
const postToken = /[#&]post=([jz][\w-]+)/.exec(location.hash)?.[1] || null; // a card from another class (post.js)
let post = null, pending = null; // the card that came with the link; the card this class still wants to answer

const BUILD_PALETTE = [
  {type: 'cooling_fountain', theme: 'climate', de: 'Wasserspiel', it: 'Fontana fresca', en: 'Cooling fountain'},
  {type: 'park', theme: 'nature', de: 'Schattenpark', it: 'Parco verde', en: 'Shade park'},
  {type: 'tree_house', theme: 'housing', de: 'Baumhaus', it: 'Casa sull’albero', en: 'Tree house'},
  {type: 'wind_turbine', theme: 'energy', de: 'Windrad', it: 'Pala eolica', en: 'Wind turbine'},
  {type: 'solar_field', theme: 'energy', de: 'Solarpark', it: 'Parco solare', en: 'Solar park'},
  {type: 'swimming_pond', theme: 'climate', de: 'Badeteich', it: 'Laghetto balneare', en: 'Swim pond'},
  {type: 'community_garden', theme: 'food', de: 'Schulgarten', it: 'Orto condiviso', en: 'Garden'},
  {type: 'skate_park', theme: 'culture', de: 'Skatepark', it: 'Skatepark', en: 'Skate park'},
  {type: 'youth_center', theme: 'community', de: 'Jugendtreff', it: 'Spazio giovani', en: 'Youth hub'},
  {type: 'council_circle', theme: 'democracy', de: 'Rat der Kinder', it: 'Consiglio', en: 'Council circle'},
  {type: 'neighbour_help', theme: 'community', de: 'Helfen & teilen', it: 'Aiuto tra vicini', en: 'Help & share'},
  {type: 'digital_lab', theme: 'digital', de: 'KI-Werkstatt', it: 'Laboratorio IA', en: 'AI workshop'},
  {type: 'multigenerational_house', theme: 'housing', de: 'Holzhaus', it: 'Casa in legno', en: 'Timber home'},
  {type: 'custom', shape: 'floating_island', color: '#6ec486', wild: true, icon: 'islet', theme: 'fantasy', de: 'Schwebegarten', it: 'Isola volante', en: 'Floating island'},
  {type: 'custom', shape: 'giant_tree', color: '#4f9a3f', wild: true, icon: 'tree', theme: 'fantasy', de: 'Wunderbaum', it: 'Albero gigante', en: 'Giant tree'},
];
const paletteSign = b => sign(b.icon || ICON[b.type] || 'star');
// phones and small tablets get a lighter world
const touch = matchMedia('(pointer: coarse)').matches;
const openToday = startsToday(params, location.hash);
const isDemo = !isLiveSpot && !params.get('k') && !params.has('lokal') && !params.has('datei') && !linked && !klasse;
const lite = params.has('lite') || (touch && Math.min(screen.width, screen.height) < 820) || (navigator.deviceMemory && navigator.deviceMemory < 4);

applyTexts(); placeSigns();
// a second card pasted into the same tab only changes the part after '#'
addEventListener('hashchange', () => { if (/[#&](plan|ideen|post)=/.test(location.hash)) location.reload(); });
langSwitch($('langs'), () => { applyTexts(); paintPost(); heute?.relabel(); relabelStart(); paintEra(); if (!$('panel').hidden) paintPanel(); paintThemes(); paintFound(); paintImpact(); paintTitles(); makeHorizon(); if (buildMode) paintBuilder(); if (card) card.refresh(); hint(); });

// ---------- load ----------
async function loadBundle() {
  if (linked) {
    const {readWorld} = await import('./teilen.js');
    return readWorld(linked).catch(() => { throw new Error(t('wBadLink')); });
  }
  if (klasse) { const r = await fetch(`welten/${klasse}.json`); if (!r.ok) throw new Error(t('wNotYet')); return r.json(); }
  if (params.has('datei')) { const b = JSON.parse(sessionStorage.getItem('zk-file-world') || 'null'); if (b) return b; }
  if (isLiveSpot) return exploreBundle({name: params.get('name') || '', school: params.get('school') || '', E: liveE, N: liveN, lang});
  if (demo) return fetch(demo.worldUrl).then(r => r.json());
  if (params.get('ort') || params.has('E') || params.has('N')) throw new Error(t('insideSouth'));
  try {
    const {loadWorld} = await import('./store.js');
    const b = await loadWorld(params);
    if (b?.plan) return b;
  } catch (e) { console.warn(e); }
  if (params.get('k') || params.has('lokal') || params.has('datei')) throw new Error(t('wNotYet'));
  return fetch(DEMOS.brixen.worldUrl).then(r => r.json());
}

async function main() {
  // Check direct coordinates before requesting imagery or elevation. A
  // municipality in the directory already has an audited centre.
  if (isLiveSpot && !Object.values(DEMOS).some(d => d.E === liveE && d.N === liveN) &&
      !inStudyArea(await loadStudyArea(), liveE, liveN)) throw Error(t('insideSouth'));
  if (isDemo && ((!demo && params.get('ort')) || params.has('E') || params.has('N'))) throw Error(t('insideSouth'));
  // Both views use the same site. The reading view skips WebGL, imagery and terrain.
  const bundleP = loadBundle();
  try { openPicture(); } catch { picture = null; }
  const canRender = picture?.renderer?.capabilities?.isWebGL2;
  const earlyDemo = canRender && isDemo ? (demo || DEMOS.brixen) : null;
  const earlySiteUrl = earlyDemo ? earlyDemo.siteUrl : null;
  const earlyDemoSite = earlySiteUrl ? fetch(earlySiteUrl).then(r => r.ok ? r.json() : null).catch(() => null) : null;
  const earlyCoords = earlyDemo ? {E: earlyDemo.E, N: earlyDemo.N, half: SITE_HALF} : (canRender && isLiveSpot ? {E: liveE, N: liveN, half: SITE_HALF} : null);
  if (earlyCoords) officialSpots(earlyCoords.E, earlyCoords.N).catch(() => {}); // starts the download
  const earlyTerrainP = earlyCoords ? loadTerrain(earlyCoords, earlyDemo) : null;
  const wantOrthoEarly = openToday || params.has('intro');
  const earlyPhotoWide = (wantOrthoEarly && earlyCoords) ? orthoWide(earlyCoords) : null;
  bundle = await bundleP;
  exploreOnly = Boolean(bundle.exploreOnly);
  const checked = checkPlan(bundle.plan);
  if (!checked.plan) { $('loading').innerHTML = `<p class="err">${checked.errors.map(esc).join('<br>')}</p>`; return; }
  plan = checked.plan;
  if (postToken) post = await import('./post.js').then(m => m.readCard(postToken)).catch(() => 'broken');
  bundle.plan = plan; // Only the validated fields may travel in a class-model link.
  document.title = `${plan.title} · ${t('appName')}`;
  $('title').textContent = plan.title;

  // Compile while the larger site snapshot is still transferring/parsing.
  if (canRender && (earlyDemo || isLiveSpot)) {
    warmed = [warmToday(picture, {winter: plan.setting.season === 'winter', half: SITE_HALF,
      playIntro: openToday || params.has('intro'), weather: plan.setting.weather})];
  }
  let dem = null, terrain = null, photoWide = null;
  if (earlyDemoSite && bundle?.siteUrl === earlySiteUrl && bundle.place?.realMap !== false) {
    site = await attachSpots(unpackSite(await earlyDemoSite));
  } else if (isLiveSpot) {
    $('loading').querySelector('p').textContent = t('wLoadingSite', {o: bundle.place.name});
    site = await loadLiveSite(liveE, liveN, {
      schoolName: bundle.place.school || null,
      onStep: (k, n) => { if (k === 'wait') $('loading').querySelector('p').textContent = `${t('tSiteWait')} (${n})`; },
    }).catch(async () => {
      const {shippedSite} = await import('./orte.js');
      return shippedSite(liveE, liveN, {schoolName: bundle.place.school}).catch(() => null);
    });
    if (isAuto2050 && site) {
      const {synthesize2050Plan} = await import('./autoplan.js');
      bundle = synthesize2050Plan(site, bundle.place, lang);
      plan = bundle.plan;
      exploreOnly = false;
    }
  } else {
    const {loadSite} = await import('./store.js');
    site = await loadSite(params, bundle, k => { if (k === 'wait') $('loading').querySelector('p').textContent = t('tSiteWait'); });
    if (bundle.refs) {
      const [{translatePlan}, {catalog}] = await Promise.all([import('./teilen.js'), import('./geo.js')]);
      plan = translatePlan(plan, bundle.refs, site ? catalog(site) : []);
    }
  }
  // strategies are told by figures; the example worlds have none of their own and show a few examples
  plan = giveVoices(plan, plan.strategies.length || !(isDemo || isAuto2050) ? plan.strategies : exampleStrategies(site?.spots, lang));
  const missingMap = !site && (isDemo || isLiveSpot || bundle.place?.realMap === true);
  if (!canRender || missingMap) {
    const {readTown} = await import('./leseansicht.js');
    return readTown({site, plan, name: townName(), links: activityLinks(), example: isDemo || isAuto2050,
      today: openToday, sketch: exploreOnly, noMap: missingMap, proposals: customIdeas(), post});
  }
  const real = Boolean(site && inProvince(site.E, site.N));
  const winter = plan.setting.season === 'winter';
  const play = Boolean(site && !quiet && !exploreOnly && params.has('intro') && !openToday);
  const beginToday = Boolean(site && (openToday || play));
  warmed ??= [warmToday(picture, {winter, half: site?.half || 0, playIntro: beginToday, weather: plan.setting.weather})];
  if (real) {
    $('loading').querySelector('p').textContent = t('wLoadingMap');
    const sameCoords = earlyCoords && Math.hypot(site.E - earlyCoords.E, site.N - earlyCoords.N) < 40 && site.half === earlyCoords.half;
    const terrainP = sameCoords && earlyTerrainP ? earlyTerrainP : loadTerrain(site);
    if (beginToday) photoWide = sameCoords && earlyPhotoWide ? earlyPhotoWide : orthoWide(site);
    terrain = await terrainP;
    if (!terrain?.wide) dem = await loadDem().catch(() => null);
  } else {
    if (site || Number.isFinite(bundle.place?.col)) dem = await loadDem().catch(() => null);
  }
  $('loading').querySelector('p').textContent = t('wLoading');
  const deferFuture = beginToday;
  world = buildWorld(plan, bundle.place, dem, {site, terrain, lite, deferFuture});
  found = new Found(params.get('k') || plan.title, world.places.map(q => q.p.id));
  setup();
  if (exploreOnly) { $('foundBtn').hidden = true; $('themeBtn').hidden = true; }
  if (exploreOnly || !plan.tour.length) $('tourBtn').hidden = true;
  if (!isLiveSpot) {
    // the same world as an exhibition: only what names it goes along
    const q = new URLSearchParams(), own = ['k', 'lokal', 'datei'].find(k => params.has(k));
    if (!linked) klasse ? q.set('klasse', klasse) : own ? q.set(own, params.get(own)) : q.set('ort', demo?.id || 'brixen');
    $('exhibition').href = 'ausstellung.html' + (linked ? '#plan=' + linked : '?' + q); $('exhibition').hidden = false;
  }
  paintThemes(); paintFound(); paintTitles(); makeMarkers();
  restoreCustomIdeas();
  const discoveries = world.site && startToday();
  paintImpact();
  const wideReady = photoWide?.then(w => { if (w) world.setOrtho({wide: orthoTex(w)}); }).catch(e => console.warn('ortho wide', e));
  setTime(hour, true);
  overview(true);
  if (beginToday) {
    era = 'today'; world.wave.z = 0; world.setEra('today');
    if (play) { document.body.classList.add('intro'); intro = true; }
  }
  const seen = params.has('bild') && !beginToday ? (await import('./post.js')).readView(params.get('bild')) : null;
  if (seen) showView(seen);
  paintEra();
  if (beginToday && wideReady) await Promise.race([wideReady, sleep(1200)]);
  window.zukunft = {world, plan, camera, controls, rig, picture, focus: p => openPlace(world.places.find(q => q.p.id === p)), setTime: h => setTime(h, true), setCycle, setMode, setEra: e => setEra(e, true), wave: setEra, setWeather, setScrub, writeCard, exhibit, toggleBuilder, startRecording, galleryPicture, stopRecording: () => recorder.stop(), renderer: picture.renderer};
  window.zukunft.heute = () => heute;
  requestAnimationFrame(loop);
  await new Promise(r => requestAnimationFrame(r));
  $('loading').remove();
  if (world.site) setTimeout(ensureMiniMap, 0);
  // Stream wide aerial backdrop after launch; load high-res 4-tile core ortho only when Today/Compare is active
  if (real) {
    orthoWideDone = wideReady;
    if (!photoWide) setTimeout(() => { orthoWideDone = orthoWide(site).then(w => { if (w) world.setOrtho({wide: orthoTex(w)}); }).catch(e => console.warn('ortho wide', e)); }, 200);
    if (beginToday) ensureOrthoCore();
    nearbyTowns(site.E, site.N, 14).then(list => { neighbors = list; makeHorizon(); if (!$('panel').hidden) paintPanel(); }).catch(() => {});
  }
  setTimeout(() => { warmed.push(warmFuture(picture, {winter, real})); }, 150);
  if (!play) await startPost(seen);
  if (play) playIntro();
  else if (beginToday) {
    const focus = focusedSpot(site.spots, params);
    if (focus < 0) todayHint();
    else { await discoveries; if (era === 'today') heute?.open(focus); }
  }
  else { if (post !== 'broken') hint(); if (!quiet && !seen) controls.autoRotate = true; }
}

function townName() {
  const town = demo || (isDemo ? DEMOS.brixen : null);
  return (town && pick(town.name)) || bundle.place?.name || site?.name || plan.title;
}
function activityLinks() {
  const links = placeLinks({E: site?.E ?? bundle.place?.E, N: site?.N ?? bundle.place?.N,
    name: townName(), school: isLiveSpot && bundle.place?.school}, demo?.id);
  if (!isLiveSpot && !isDemo) {
    links.project = null;
    const cls = params.get('k') ? {k: params.get('k')} : params.has('lokal') ? {lokal: '1'} : null;
    if (cls) for (const [k, blatt] of [['walk', 'runde'], ['strategy', 'strategie']])
      links[k] = 'unterricht.html?' + new URLSearchParams({...cls, blatt});
  }
  if (!site) links.strategy = 'unterricht.html?blatt=strategie';
  return links;
}

const todayHint = () => toast(site.spots?.length ? x('hint', {n: site.spots.length}) : t('wTodayHint', {y: ORTHO_YEAR}), 8000);

// the first seconds: the real place today, then 2050 spreads out from the school
async function playIntro() {
  const c = world.centre, y = world.H(c.x, c.z), R = world.R, T1 = view0();
  camera.position.set(c.x + Math.sin(T1.a + .1) * R * 1.78, Math.max(y + R * .95, T1.p.y + R * .45), c.z + Math.cos(T1.a + .1) * R * 1.78); controls.target.copy(T1.t); controls.update();
  rig.flyTo(T1.p, T1.t, 7600);
  caption(t('wBrixenToday', {o: site.name || bundle.place?.name || plan.place || t('wOverview')}));
  const skip = () => { if (intro) { intro = false; caption(''); } }; $('caption').onclick = skip; addEventListener('keydown', skip, {once: true}); $('c').addEventListener('pointerdown', skip, {once: true});
  for (let i = 0; i < 26 && intro; i++) await sleep(100);
  if (intro) caption(t('wOur2050')); intro = false; document.body.classList.remove('intro');
  await setEra('future'); caption(''); hint();
  if (rig.mode === 'orbit' && !rig.flight) controls.autoRotate = true;
}
function caption(text) { const el = $('caption'); if (text) { el.textContent = text; el.classList.add('on'); } else el.classList.remove('on'); }

async function loadTerrain(site, preset) {
  const cached = await getCachedTerrain(site.E, site.N, lite).catch(() => null);
  if (cached?.core && cached.wide) return cached;
  if (preset && document.documentElement.hasAttribute('data-server')) {
    try {
      const response = await fetch('api/terrain/' + preset.id + (lite ? '?lite=1' : ''), {signal: AbortSignal.timeout(8000)});
      if (!response.ok) throw Error('HTTP ' + response.status);
      const terrain = decodeTerrain(await response.arrayBuffer());
      putCachedTerrain(site.E, site.N, lite, terrain).catch(() => {});
      return terrain;
    } catch (e) { console.warn('Terrain API, using WCS', e); }
  }
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 25000);
  const [core, wide] = await Promise.all(terrainRequests(site, lite, ctl.signal).map(request =>
    request.catch(e => { console.warn('WCS heights', e); return null; })));
  clearTimeout(timer);
  const terrain = {core: core || cached?.core, wide: wide || cached?.wide};
  if (core || wide) putCachedTerrain(site.E, site.N, lite, terrain).catch(() => {});
  return terrain;
}
// the aerial photo for "today": wide arrives fast for immediate overview, sharp core streams after launch
const loadImg = url => new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => rej(new Error('image')); i.src = url; });
async function orthoSquare(site, half, tiles, px) {
  if (tiles === 1) {
    const img = await loadImg(orthoUrl({E0: site.E - half, N0: site.N - half, E1: site.E + half, N1: site.N + half}, px));
    return {img, box: [-half, -half, half, half]};
  }
  const cv = document.createElement('canvas'); cv.width = cv.height = tiles * px;
  const g = cv.getContext('2d'), step = half * 2 / tiles;
  await Promise.all(Array.from({length: tiles * tiles}, async (_, k) => {
    const tx = k % tiles, ty = Math.floor(k / tiles), E0 = site.E - half + tx * step, N1 = site.N + half - ty * step;
    g.drawImage(await loadImg(orthoUrl({E0, N0: N1 - step, E1: E0 + step, N1}, px)), tx * px, ty * px, px, px);
  }));
  return {cv, box: [-half, -half, half, half]};
}
const orthoWide = site => orthoSquare(site, 9000, 1, lite ? 1024 : 1280).catch(() => null);
const orthoCore = site => orthoSquare(site, site.half, lite ? 1 : 2, lite ? 1280 : 1024).catch(() => null);
let orthoCoreDone = null, orthoWideDone = null;
function ensureOrthoCore() {
  if (!site || !inProvince(site.E, site.N)) return;
  return orthoCoreDone ??= orthoCore(site).then(c => { if (c) world.setOrtho({core: orthoTex(c)}); }).catch(e => console.warn('ortho core', e));
}
function orthoTex(q) {
  const x = q.img ? new THREE.Texture(q.img) : new THREE.CanvasTexture(q.cv);
  if (q.img) x.needsUpdate = true;
  x.anisotropy = Math.min(8, picture.renderer.capabilities.getMaxAnisotropy());
  return {tex: x, box: q.box};
}

// ---------- today and 2050 ----------
function paintEra() {
  $('era').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', compareOn ? b.dataset.e === 'compare' : b.dataset.e === era));
  const now = !compareOn && era === 'today'; document.body.classList.toggle('today', now);
  if (plan && site) {
    // an example is named after its town and says that nobody has planned it
    const example = isDemo || isAuto2050, note = now ? '' : exploreOnly ? t('wsSketchHint') : example ? t('wExampleNote') : plan.tagline;
    $('title').textContent = now || example || exploreOnly ? townName() : plan.title;
    $('tagline').textContent = note; $('tagline').hidden = !note;
    document.title = `${$('title').textContent} · ${now ? t('wToday') : '2050'} · ${t('appName')}`;
    if (!$('panel').hidden) paintPanel();
  }
  syncHead();
}
function toggleCompare(on) {
  if (!world?.site) return;
  compareOn = Boolean(on);
  $('scrubber').hidden = !compareOn;
  $('divider').hidden = !compareOn;
  if (compareOn) {
    if (buildMode) toggleBuilder(false);
    heute?.closed();
    ensureOrthoCore();
    wave?.done();
    if (tour) endTour(true);
    closeCard(); bubble(null);
    world.finishFuture?.();
    era = 'future';
    setScrub(50);
    toast(t('wScrubHint'), 6000);
  }
  shadowDirty = true;
  paintEra(); paintImpact();
}
function setScrub(pct) {
  if (!world?.site) return;
  if (!compareOn) toggleCompare(true);
  $('waveSlider').value = String(pct);
  applyScrub($('waveSlider').value);
}
function applyScrub(pct) {
  scrubU = Number(pct) / 100;
  $('divider').style.left = pct + '%';
}
function renderView() {
  picture.render(scene, camera, compareOn ? {
    fraction: scrubU,
    prepare(year) {
      world.wave.z = year === 'today' ? 0 : 1e6;
      world.wave.w = 0;
      world.setEra(year);
      // Refresh era-specific people and traffic without advancing time.
      world.update(0, last / 1000, camera.position, picture.T.detail);
    }
  } : null);
}
// resolves when the wave has run through
function setEra(e, now = false) {
  if (e === 'compare') { toggleCompare(!compareOn); return Promise.resolve(); }
  if (compareOn) { toggleCompare(false); now = true; }
  if (!world?.site || (e === era && !wave && world.wave.z === (e === 'future' ? 1e6 : 0))) { paintEra(); paintImpact(); return Promise.resolve(); }
  era = e; paintEra(); paintImpact();
  if (e === 'future') { heute?.closed(); world.finishFuture?.(); }
  if (e === 'today' && buildMode) toggleBuilder(false);
  if (e === 'today') { ensureOrthoCore(); if (tour) endTour(true); closeCard(); bubble(null); todayHint(); }
  if (e === 'future') { if (card?.spot !== undefined) closeCard(); if (!intro) hint(); }
  const W = world.wave, s = world.school; wave?.done();
  if (rig.mode === 'ride') setMode('walk');
  if (now || quiet) { W.z = e === 'future' ? 1e6 : 0; W.w = 0; world.setEra(e); shadowDirty = true; return Promise.resolve(); }
  W.x = s?.x || 0; W.y = s?.z || 0; world.showBoth(); sound.whoosh();
  return new Promise(res => { wave = {to: e, start: performance.now(), ms: e === 'future' ? 5200 : 2300, half: false, done: () => { W.z = e === 'future' ? 1e6 : 0; W.w = 0; world.setEra(e); wave = null; shadowDirty = true; res(); }}; });
}
function stepWave(now) {
  if (!wave) return;
  const W = world.wave, k = Math.min(1, (now - wave.start) / wave.ms), u = wave.to === 'future' ? k : 1 - k;
  W.z = 260 * u + 9500 * u ** 3.4; W.w = Math.min(1, k * 8, (1 - k) * 5) * (.55 + .45 * (1 - (L?.day ?? 1)));
  if (!wave.half && k > .5) { wave.half = true; shadowDirty = true; }
  if (k >= 1) wave.done();
}

// ---------- three ----------
let warmed = null, fixed = false; // `warmed` keeps the compiled programs
function openPicture() {
  fixed = params.has('q'); let tier = fixed ? +params.get('q') : lite ? 1 : 2;
  if (!fixed) try { const s = localStorage.getItem('zk-tier'); if (s !== null) tier = +s; } catch { /* first visit */ }
  picture = new Picture($('c'), {tier: Math.max(0, Math.min(TIERS.length - 1, tier || 0)), fixed});
}
function setup() {
  scene = new THREE.Scene(); scene.add(world.root);
  camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, .5, 40000);
  sky = makeSky(plan.setting.weather); scene.add(sky);
  hemi = new THREE.HemisphereLight('#fff', '#fff', 1);
  sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.bias = -.0004;
  fill = new THREE.DirectionalLight('#fff', .5);
  scene.add(hemi, sun, sun.target, fill, fill.target);
  const applyTier = T => {
    sun.shadow.mapSize.set(T.shadow, T.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null; shadowDirty = true;
    world.setGrassRatio?.(T.grass);
    if (!fixed) try { localStorage.setItem('zk-tier', picture.tier); } catch { /* private mode */ }
  };
  picture.onTier = applyTier; applyTier(picture.T);
  rig = new Rig({camera, canvas: $('c'), world, scene, stick: $('stick'), onMode: modeChanged}); controls = rig.controls;
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 62 : 50; camera.updateProjectionMatrix(); picture.resize(innerWidth, innerHeight); mini?.resize(); syncHead(); });
  if (innerWidth < innerHeight) { camera.fov = 62; camera.updateProjectionMatrix(); }
  // dynamic weather particles (switches seamlessly between rain streaks, snowflakes, and off)
  curWeather = plan.setting.weather || 'sunny';
  world.setMood({weather: curWeather, calm: quiet});
  snowTarget = snowCur = plan.setting.season === 'winter' || curWeather === 'snow' ? 1 : 0;
  if (curWeather === 'rain' || curWeather === 'snow') applyWeatherParticles(curWeather);
  paintWeather();
  // glowing ground ring shown while hovering in 3D Idea Builder mode
  buildRing = new THREE.Group();
  const rOuter = new THREE.Mesh(new THREE.RingGeometry(5.2, 7.0, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#e8725f', transparent: true, opacity: .88, side: THREE.DoubleSide, depthWrite: false}));
  const rInner = new THREE.Mesh(new THREE.CircleGeometry(1.4, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#ffcf5c', transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false}));
  buildRing.add(rOuter, rInner);
  buildRing.renderOrder = 3; buildRing.visible = false;
  scene.add(buildRing);
  setupPicking();
  if (world.site) { $('era').hidden = false; $('attrib').hidden = false; $('mini').hidden = touch && innerWidth < 760; $('mapBtn').hidden = false; $('mapBtn').setAttribute('aria-pressed', !$('mini').hidden); }
  $('modes').addEventListener('click', e => { const b = e.target.closest('button[data-m]'); if (b) setMode(b.dataset.m); });
  $('era').addEventListener('click', e => { const b = e.target.closest('button[data-e]'); if (b) setEra(b.dataset.e); });
  const divider = $('divider');
  const drag = e => setScrub(100 * e.clientX / innerWidth);
  divider.addEventListener('pointerdown', e => {
    divider.setPointerCapture(e.pointerId);
    drag(e);
  });
  divider.addEventListener('pointermove', e => {
    if (divider.hasPointerCapture(e.pointerId)) drag(e);
  });
  $('waveSlider').addEventListener('input', e => applyScrub(e.target.value));
  $('time').addEventListener('input', e => { setCycle(false); setTime(+e.target.value, true); });
  $('timeBtn').onclick = () => { setCycle(false); setTime([7, 10.5, 15, 19, 21.5].find(h => h > hour + .4) ?? 7); };
  $('cycleBtn').onclick = () => setCycle(!dayCycle);
  $('weatherBtn').onclick = () => setWeather(WEATHERS[(WEATHERS.indexOf(curWeather) + 1) % WEATHERS.length]);
  $('moreBtn').onclick = () => openMore($('more').hidden);
  $('writePost').onclick = () => writeCard();
  $('photo').onclick = () => { openMore(false); photo(); };
  $('recBtn').onclick = () => {
    if (recorder.active) { recorder.stop(); return; }
    const o = $('recMenu').hidden; $('recMenu').hidden = !o; $('recBtn').setAttribute('aria-expanded', o);
  };
  $('recAutoBtn').onclick = () => startRecording({autoFilm: true});
  $('recFreeBtn').onclick = () => startRecording({autoFilm: false});
  $('recBadge').onclick = () => recorder.stop();
  $('homeBtn').onclick = () => { heute?.closed(); closeCard(); if (rig.mode !== 'orbit') setMode('orbit'); overview(); };
  $('pinsBtn').onclick = () => { pinsOn = !pinsOn; $('pinsBtn').setAttribute('aria-pressed', pinsOn); };
  $('mapBtn').onclick = () => {
    $('mini').hidden = !$('mini').hidden;
    $('mapBtn').setAttribute('aria-pressed', !$('mini').hidden);
    ensureMiniMap();
  };
  $('soundBtn').onclick = () => { const on = sound.toggle(); $('soundBtn').setAttribute('aria-pressed', on); if (on) sound.bell(); };
  $('themeBtn').onclick = () => { const o = $('themes').hidden; closePops(); $('themes').hidden = !o; $('themeBtn').setAttribute('aria-expanded', o); syncHead(); };
  $('impactBtn').onclick = () => { const o = $('impactPop').hidden; closePops(); $('impactPop').hidden = !o; $('impactBtn').setAttribute('aria-expanded', o); if (o) paintImpact(); syncHead(); };
  $('buildBtn').onclick = () => toggleBuilder(!buildMode);
  $('foundBtn').onclick = nextIdea;
  $('tourBtn').onclick = () => tour ? endTour() : startTour();
  $('infoBtn').onclick = () => togglePanel();
  $('closePanel').onclick = () => togglePanel(false);
  $('map').addEventListener('pointerdown', e => {
    if (!mini?.view) return; const q = mini.at(e), y = world.H(q.x, q.z);
    if (rig.mode === 'orbit') { const d = camera.position.clone().sub(controls.target), k = Math.min(1, 320 / d.length()); rig.flyTo(new THREE.Vector3(q.x, y, q.z).addScaledVector(d, k), new THREE.Vector3(q.x, y + 4, q.z), 1200); }
    else rig.set(rig.mode === 'fly' ? 'fly' : 'walk', {at: q});
  });
  addEventListener('keydown', e => {
    if (e.target === $('waveSlider') && e.key === 'Escape') {
      toggleCompare(false);
      $('era').querySelector('[data-e="compare"]').focus();
      return;
    }
    if (e.target.closest?.('input, textarea')) return;
    if (e.key === 'Escape') { heute?.closed(); if (buildMode) toggleBuilder(false); if (compareOn) toggleCompare(false); openMore(false); closePops(); if (tour) endTour(); closeCard(); bubble(null); togglePanel(false); }
    const m = {1: 'orbit', 2: 'walk', 3: 'fly', 4: 'ride'}[e.key]; if (m) setMode(m);
    if (e.key === 'm' && world.site) $('mapBtn').click(); if (e.key === 'n') era === 'today' ? heute?.next() : nextIdea();
  });
}

function openMore(on) { $('more').hidden = !on; $('moreBtn').setAttribute('aria-expanded', on); if (!on) { $('recMenu').hidden = true; $('recBtn').setAttribute('aria-expanded', false); } }
function closePops() {
  $('themes').hidden = $('impactPop').hidden = true; $('themeBtn').setAttribute('aria-expanded', false); $('impactBtn').setAttribute('aria-expanded', false); syncHead();
}

// Small touch screens start with the map hidden. Build it only on first use.
function ensureMiniMap() {
  if (!mini && world.site && !$('mini').hidden) mini = new MiniMap($('map'), site);
}

function applyWeatherParticles(w) {
  if (!weather) {
    const n = lite ? 2400 : 5500, a = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) a[i] = Math.random();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    weather = new THREE.Points(g, new THREE.ShaderMaterial({transparent: true, depthWrite: false,
      uniforms: {uTime: {value: 0}, uEye: {value: new THREE.Vector3()}, uK: {value: new THREE.Vector4(30, .12, 190, .3)}, uSnow: {value: 0}},
      vertexShader: 'uniform float uTime; uniform vec3 uEye; uniform vec4 uK; varying float vA; void main(){ vec3 S = vec3(120., 70., 120.), p = position * S; p.y -= uTime * uK.x * (.8 + position.x * .4); p.x += sin(uTime * .8 + position.z * 40.) * uK.y; p = mod(p - uEye, S) - S * .5 + uEye; vec4 v = viewMatrix * vec4(p, 1.); vA = uK.w * smoothstep(60., 20., -v.z); gl_PointSize = clamp(uK.z * .07 / -v.z * 9., 1., 9.); gl_Position = projectionMatrix * v; }',
      fragmentShader: 'uniform float uSnow; varying float vA; void main(){ vec2 q = gl_PointCoord - .5; float a = mix(smoothstep(.12, .0, abs(q.x)), smoothstep(.5, .1, length(q)), uSnow); gl_FragColor = vec4(vec3(.92, .95, 1.), a * vA); }'}));
    weather.frustumCulled = false; scene.add(weather);
  }
  const snow = w === 'snow';
  weather.visible = w === 'rain' || snow;
  weather.material.uniforms.uSnow.value = snow ? 1 : 0;
  weather.material.uniforms.uK.value.set(snow ? 2.6 : 30, snow ? 1.4 : .12, snow ? 280 : 190, snow ? .85 : .32);
}

function setWeather(w) {
  if (!WEATHERS.includes(w)) return;
  curWeather = w;
  sky.userData.u.cov.value = {sunny: .40, cloudy: .74, rain: .90, snow: .85}[w] ?? .40;
  snowTarget = w === 'snow' || plan.setting.season === 'winter' ? 1 : 0;
  if (w === 'rain' || w === 'snow') applyWeatherParticles(w);
  else if (weather) weather.visible = false;
  world.setMood({weather: w});
  paintWeather();
  applyTime(hour);
}
function paintWeather() { putSign($('weatherBtn'), W_ICON[curWeather] || 'sun'); $('weatherBtn').querySelector('small').textContent = t(W_TEXT[curWeather] || 'wWeatherSunny'); paintMoves(); }

// ---------- classroom WebM video exporter ----------
function startRecording({autoFilm = false} = {}) {
  openMore(false);
  if (!Recorder.supported()) { toast(t('wVideoNoSup'), 5000); return; }
  if (buildMode) toggleBuilder(false);
  closeCard(); togglePanel(false); closePops();
  clearTimeout(recAutoTimer);
  const label = site?.name || bundle.place?.name || plan.title;
  const ok = recorder.start(picture.renderer.domElement, {
    title: label,
    onStop: blob => {
      clearTimeout(recAutoTimer);
      $('recBadge').hidden = true;
      if (blob && blob.size > 0) {
        const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(blob), download: `${label.replace(/[^\p{L}\p{N}]+/gu, '-')}-2050.webm`});
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        toast(t('wVideoSaved'), 6000);
      }
    },
  });
  if (!ok) return;
  $('recBadge').hidden = false;
  if (autoFilm) {
    if (rig.mode !== 'orbit') setMode('orbit', {ms: 200});
    overview(true);
    controls.autoRotate = true;
    if (world.site) {
      setEra('today', true);
      setTimeout(() => { if (recorder.active) setEra('future', false); }, 1100);
    }
    recAutoTimer = setTimeout(() => { if (recorder.active) recorder.stop(); }, 9800);
  }
}

// ---------- day and night ----------
function setCycle(on) {
  dayCycle = Boolean(on);
  timeTween = null;
  $('cycleBtn').setAttribute('aria-pressed', dayCycle);
  putSign($('cycleBtn'), dayCycle ? 'pause' : 'play');
  if (dayCycle) toast(t('wCycleOn'), 3500);
}
let timeTween = null;
function setTime(h, now = false) {
  if (!now && !quiet) { timeTween = {from: hour, to: h < hour ? h + 24 : h, start: performance.now(), ms: 1700}; $('time').value = Math.max(5, Math.min(23, h % 24)); return; }
  timeTween = null; if (sound.on && [12, 19].some(b => hour < b && h >= b)) sound.bell();
  applyTime(h); $('time').value = Math.max(5, Math.min(23, h % 24));
}
function applyTime(h) {
  hour = h; L = lightAt(h % 24, curWeather);
  const u = sky.userData.u, K = picture.look;
  u.top.value.copy(L.top); u.hor.value.copy(L.hor); u.sunDir.value.copy(L.dir); u.sunCol.value.copy(L.sunCol); u.night.value = L.night; u.gold.value = L.gold;
  sun.color.copy(L.sun); sun.intensity = L.sunAmt; sun.userData.dir = L.light;
  hemi.color.copy(L.hemiSky); hemi.groundColor.copy(L.hemiGround); hemi.intensity = L.hemiAmt;
  fill.color.copy(L.fill); fill.intensity = L.fillAmt; fill.position.set(-L.light.x, .35, -L.light.z).multiplyScalar(100);
  K.hazeCol.copy(L.haze); K.sunCol.copy(L.sunCol); K.sunDir.copy(L.dir); K.exposure = L.exposure; K.night = L.night; K.bloom = .11 + L.night * .56 + L.gold * .12; K.haze = {rain: 2.4, snow: 2.1, cloudy: 1.5}[curWeather] || 1;
  world.setLight({dir: L.light, sky: L.sky, sunCol: L.sun, sunAmt: L.sunAmt * .26, day: L.day, night: L.night, amb: L.hemiSky.clone().multiplyScalar(L.hemiAmt * .3)});
  const x = h % 24, hh = Math.floor(x), mm = Math.floor((x - hh) * 60 / 15) * 15;
  $('clock').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; const lamp = L.night > .6 ? 'moon' : 'sun'; if ($('timeBtn').dataset.sg !== lamp || !$('timeBtn').firstChild) putSign($('timeBtn'), lamp);
  document.body.classList.toggle('night', L.night > .5); shadowDirty = true;
}

// ---------- camera modes ----------
function view0() {
  if (view0.v) return view0.v;
  const c = world.centre, y = world.H(c.x, c.z), R = world.R, t = new THREE.Vector3(c.x, y + 10, c.z - R * .06), far = 1.1 * R, high = R * .5;
  // from the south-east, or from wherever no wooded hillside stands in the way
  let a = .472, up = Infinity;
  for (let i = 0; i < 15 && up > 0; i++) { const b = .472 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .45; let over = 0; for (let k = .35; k < 1.2; k += .085) over = Math.max(over, world.H(c.x + Math.sin(b) * far * k, c.z + Math.cos(b) * far * k) + 34 - y - high * k); if (over < up - 1) { up = over; a = b; } }
  return view0.v = {a, p: new THREE.Vector3(c.x + Math.sin(a) * far, y + high + up, c.z + Math.cos(a) * far), t};
}
function overview(now) { const v = view0(); if (now) { camera.position.copy(v.p); controls.target.copy(v.t); controls.update(); } else rig.flyTo(v.p, v.t, 1800); }
// the whole walk from above, in the part of the picture that the panel leaves free
function frameRoute(line) {
  if (rig.mode !== 'orbit') return; let x0 = 0, x1 = 0, z0 = 0, z1 = 0; for (let i = 0; i < line.length; i += 2) { x0 = Math.min(x0, line[i]); x1 = Math.max(x1, line[i]); z0 = Math.min(z0, line[i + 1]); z1 = Math.max(z1, line[i + 1]); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = Math.max(70, Math.hypot(x1 - x0, z1 - z0) / 2), a = view0().a, y = world.H(cx, cz), taken = innerWidth > 900 && !$('panel').hidden ? $('panel').offsetWidth / innerWidth : 0;
  const up = Math.tan(camera.fov * Math.PI / 360), wide = up * camera.aspect, d = r * 1.12 / Math.min(up * .95, wide * (1 - taken)), side = d * wide * taken, tx = cx + Math.cos(a) * side, tz = cz - Math.sin(a) * side;
  rig.flyTo(new THREE.Vector3(tx + Math.sin(a) * d * .62, y + d * .78, tz + Math.cos(a) * d * .62), new THREE.Vector3(tx, y, tz), 900);
}
function setMode(m, opts = {}) {
  if (m === rig.mode && m !== 'ride') return;
  bubble(null); if (tour && m !== 'orbit') endTour(true);
  const place = m === 'walk' ? card?.place : null; if (m !== 'orbit') closeCard();
  rig.set(m, {place, ...opts});
}
function modeChanged(m) {
  $('modes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
  document.body.dataset.mode = m; $('stick').hidden = !touch || (m !== 'walk' && m !== 'fly'); shadowDirty = true;
  if (m === 'ride') toast(`${pick(RIDE_INFO[rig.rideKind])}. ${t('wRideHelp')}`, 6000); else hint();
}

// ---------- markers ----------
function addMarker(cls, icon, label, color, onclick, extra) {
  const el = document.createElement('button'); el.className = 'mk ' + cls; el.type = 'button';
  if (color) el.style.setProperty('--ring', color);
  el.innerHTML = `<span class="lb">${esc(label)}</span><span class="ic">${sign(icon)}</span><span class="tip"></span>`; el.setAttribute('aria-label', label); el.onclick = onclick;
  const m = {el, label, labelLen: label.length, ...extra}; el.addEventListener('pointerenter', () => { hoverMk = m; }); el.addEventListener('pointerleave', () => { if (hoverMk === m) hoverMk = null; });
  $('markers').append(el); markers.push(m); return m;
}
function addPlaceMarker(pl) {
  return addMarker(found.has(pl.p.id) ? 'seen' : '', pl.icon, pl.p.name, THEME_COLOR[pl.p.theme] || '#3f8a4a', () => openPlace(pl), {pl, pos: new THREE.Vector3(pl.copies[0].x, pl.top + 4, pl.copies[0].z)});
}
function startLabel({label, name}) { return name ? label + ', ' + name : label; }
function relabelStart() {
  const m = markers.find(m => m.origin);
  if (!m) return;
  const label = startLabel(walkStart(site));
  m.label = m.el.querySelector('.lb').textContent = label;
  m.labelLen = label.length;
  m.el.setAttribute('aria-label', label);
}
function makeMarkers() {
  const s = world.school;
  if (s) {
    // An overlapping 2050 proposal only replaces the flag in the future view.
    const start = walkStart(site);
    const overlap = world.places.some(q => q.copies.some(c => c.upgrade && Math.hypot(c.x - s.x, c.z - s.z) < 30));
    addMarker('origin', start.icon, startLabel(start), null, openStart, {
      origin: true, today: overlap, pl: {copies: [{x: s.x, z: s.z}], p: {}},
      pos: new THREE.Vector3(s.x, world.H(s.x, s.z) + 22, s.z),
    });
  }
  for (const pl of world.places) addPlaceMarker(pl);
}

// what there is to discover today, with the walk past it
async function startToday() {
  const {Today} = await import('./heute.js');
  heute = new Today({world, site, quiet}, {addMarker, toast, speak: text => speak(text, lang), setEra, painted: syncHead, overview: () => { if (rig.mode !== 'orbit') setMode('orbit'); overview(); }, confetti: () => confetti(true),
    showCard: (html, extra, about) => { card = about; showCard(html, extra); }, closeCard,
    fly: pl => { if (rig.mode === 'orbit') focusPlace(pl); else if (rig.mode === 'walk') rig.set('walk', {place: pl}); }, look: () => rig.mode === 'orbit' ? controls.target : camera.position,
    workshop: startWorkshop, frame: frameRoute, sheetHref: () => activityLinks().walk, todayHref: () => activityLinks().today, wish: params.get('runde')});
  if (!$('panel').hidden) paintPanel();
}

// ---------- 3D horizon signposts to neighbouring South Tyrol municipalities ----------
// Labels keep out of the panel in the corner and the buttons on the right.
let headBox = {right: 0, bottom: 0}, sideRect;
function syncHead() {
  // Read once per layout change. Map labels move every frame.
  sideRect = $('side').getBoundingClientRect(); headBox = $('head').getBoundingClientRect();
  document.documentElement.style.setProperty('--low', `${Math.round(headBox.bottom)}px`);
}
function shortTown(m, l) {
  const s = l === 'it' ? (m.it || m.de) : m.de;
  return s.replace(/ an der Weinstraße| sulla Strada del Vino| im Pustertal| im Ahrntal| in Südtirol| am Schlern| im Eisacktal| im Vinschgau| in Passeier/gi, '');
}
function makeHorizon() {
  const box = $('horizon'); if (!box) return;
  box.innerHTML = ''; horizonItems = [];
  if (!world?.site || !neighbors.length) return;
  syncHead();
  const R_HZ = 3800, baseY = world.H(0, 0);
  for (const {m, d, dx, dz} of neighbors) {
    const len = Math.hypot(dx, dz) || 1, hx = dx / len * R_HZ, hz = dz / len * R_HZ;
    const hy = Math.max(baseY + 80, Math.min(baseY + 520, world.H(hx, hz) + 90));
    const lbl = shortTown(m, lang), full = townLabel(m, lang);
    const href = m.demo ? `welt.html?ort=${m.demo}&heute=1` : `welt.html?${new URLSearchParams({E: String(m.E), N: String(m.N), name: full, heute: '1'})}`;
    const el = document.createElement('a');
    el.className = 'hz'; el.href = href; el.title = full;
    el.innerHTML = `${esc(lbl)} <small>${(d / 1000).toFixed(0)} km</small>`;
    el.style.display = 'none';
    box.append(el);
    horizonItems.push({el, pos: new THREE.Vector3(hx, hy, hz), w: Math.min(180, lbl.length * 7.6 + 48), shown: false});
  }
}
const hzDir = new THREE.Vector3(), camFwd = new THREE.Vector3();
function placeHorizon() {
  if (!horizonItems.length) return;
  const allow = !intro && !buildMode && (rig.mode === 'orbit' || rig.mode === 'fly');
  const W = innerWidth, Hh = innerHeight, boxes = [];
  camera.getWorldDirection(camFwd); camFwd.y = 0; camFwd.normalize();
  for (const h of horizonItems) {
    if (!allow || boxes.length >= 3) { if (h.shown) { h.el.style.display = 'none'; h.shown = false; } continue; }
    hzDir.copy(h.pos).sub(camera.position); hzDir.y = 0; hzDir.normalize();
    if (hzDir.dot(camFwd) < .35) { if (h.shown) { h.el.style.display = 'none'; h.shown = false; } continue; }
    v3.copy(h.pos).project(camera);
    const sx = (v3.x * .5 + .5) * W;
    let sy = (-v3.y * .5 + .5) * Hh;
    if (sy < 24) sy = 24;
    const topLeftClash = sy < headBox.bottom + 18 && sx - h.w * .5 < headBox.right + 12;
    const onScreen = v3.z < 1 && sx - h.w * .5 > 14 && sx + h.w * .5 < W - 66 && sy >= 20 && sy < Hh - 140 && !topLeftClash;
    const b = [sx - h.w * .5, sy - 14, sx + h.w * .5, sy + 14];
    const clash = boxes.some(q => b[0] < q[2] + 8 && b[2] + 8 > q[0] && b[1] < q[3] + 6 && b[3] + 6 > q[1]);
    if (!onScreen || clash) { if (h.shown) { h.el.style.display = 'none'; h.shown = false; } continue; }
    boxes.push(b);
    if (!h.shown) { h.el.style.display = ''; h.shown = true; }
    const tr = `translate3d(${(sx - h.w * .5).toFixed(1)}px, ${(sy - 13).toFixed(1)}px, 0)`;
    if (h.tr !== tr) { h.tr = tr; h.el.style.transform = tr; }
  }
}

// ---------- a discussion starter based on the actual map ----------
function paintImpact() {
  if (!world) return;
  const pop = $('impactPop');
  if (pop.hidden) return;
  const counts = countIdeas(world.places, plan.agreements), max = Math.max(1, ...Object.values(counts));
  pop.innerHTML = `<h3>${esc(t('wImpactTitle'))}</h3>
    <table>${TOPICS.map(([key, label]) => `<tr><th scope="row">${esc(t(label))}</th><td><i style="width:${100 * counts[key] / max}%"></i></td><td>${counts[key]}</td></tr>`).join('')}</table>
    <p>${esc(t('wImpactTip'))}</p><p class="muted small">${esc(t('wImpactNote'))}</p>`;
}

// ---------- live interactive 3D idea builder ----------
function customKey() {
  if (isDemo) return 'zk-custom-' + (demo || DEMOS.brixen).id;
  if (isLiveSpot) return 'zk-custom-spot:' + Math.round(liveE) + ',' + Math.round(liveN);
  const channel = linked ? 'link' : klasse || params.get('k') || (params.has('lokal') ? 'local' : 'file');
  // Never identify a class by its title. Two school groups may use the same name.
  return bundle.generatedAt ? 'zk-custom-world:' + channel + ':' + bundle.generatedAt : null;
}
function startWorkshop(selected) {
  const view2050 = (immediate = false) => {
    togglePanel(false); closeCard(); bubble(null); heute?.closed();
    if (rig.mode !== 'orbit') setMode('orbit', {ms: 300});
    setEra('future', immediate);
  };
  openWorkshop({site, selected, links: activityLinks(), example: isDemo || isAuto2050,
    showFuture: () => view2050(),
    build(idea) {
      view2050(true);
      workshopIdea = idea;
      toggleBuilder(true);
      const pl = heute?.items.find(i => i.s.x === idea.x && i.s.z === idea.z)?.pl;
      if (pl) focusPlace(pl);
      $('bName').value = '';
      $('bWhy').value = idea.text || idea.problem;
    },
    tell(idea) {
      view2050(true);
      const id = ideaId(), strategy = localStrategy(id, idea.name, idea.problem, idea.text);
      const pl = addIdea({id, x: idea.x, z: idea.z, type: 'voice', theme: idea.theme, name: idea.name,
        description: idea.problem, why: idea.text, contributors: [t('wsLocal')], strategy});
      if (pl) openPlace(pl);
    },
  });
}
function ideaId() { return 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
function addIdea(item) {
  if (savedCustom.length >= MAX_IDEAS) { toast(t('wsLimit')); return null; }
  const pl = world.placeCustom(item);
  if (!pl) return null;
  addPlaceMarker(pl);
  savedCustom.push(item);
  saveCustomIdeas();
  confetti(); sound.ding(); shadowDirty = true; paintThemes(); paintImpact();
  return pl;
}
function ideaHash(planToken) {
  return (planToken ? '#plan=' + planToken + '&' : '#') + 'ideen=' + encodeCustom(savedCustom);
}
function saveCustomIdeas() {
  // Edit an incoming snapshot in its own link. Never overwrite this browser's
  // separate draft or mix pupils' work when they use the same classroom tablet.
  if (incomingIdeas) {
    history.replaceState(null, '', ideaHash(linked));
    return;
  }
  if (/[#&]ideen=/.test(location.hash)) {
    const url = new URL(location.href); url.hash = linked ? 'plan=' + linked : '';
    history.replaceState(null, '', url);
  }
  const key = customKey();
  if (key) try { localStorage.setItem(key, JSON.stringify(savedCustom)); } catch { /* private mode */ }
}
function customIdeas() {
  if (incomingIdeas) return mergeIdeas([], decodeCustom(incomingIdeas[1]));
  const key = customKey();
  if (key) try {
    const arr = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(arr)) return mergeIdeas(arr, []);
  } catch { /* empty */ }
  return [];
}
function restoreCustomIdeas() {
  savedCustom = customIdeas();
  if (!savedCustom.length) return;
  for (const item of savedCustom) {
    const pl = world.placeCustom(item);
    if (pl) addPlaceMarker(pl);
  }
  // Opening a shared link is read-only until somebody edits the view.
  paintThemes();
}
function toggleBuilder(on) {
  buildMode = Boolean(on);
  if (!buildMode) workshopIdea = null;
  document.body.classList.toggle('building', buildMode);
  $('buildBtn').setAttribute('aria-pressed', buildMode);
  $('builder').hidden = !buildMode;
  if (buildRing) buildRing.visible = false;
  if (buildMode) {
    if (tour) endTour(true);
    if (compareOn) toggleCompare(false);
    closeCard(); togglePanel(false); closePops(); openMore(false);
    if (era === 'today') setEra('future', true);
    if (rig.mode === 'fly' || rig.mode === 'ride') setMode('orbit', {ms: 300});
    paintBuilder();
  }
}
function paintBuilder() {
  const el = $('builder');
  const portable = !linked && (params.has('lokal') || params.has('datei'));
  const prevName = el.querySelector('#bName')?.value || '';
  const prevWhy = el.querySelector('#bWhy')?.value || '';
  el.innerHTML = `${closeX()}
    <h2>${esc(t('wBuildTitle'))}</h2>
    <p class="b-tip" id="bTip">${esc(t('wBuildPick'))}</p>
    ${workshopIdea ? `<p class="note"><b>${esc(workshopIdea.name)}</b> ${esc(workshopIdea.problem)}</p>` : ''}
    <button type="button" class="btn small sec" id="bEdit" hidden></button>
    <div class="b-grid">${BUILD_PALETTE.map((b, i) => `<button type="button" class="b-item" data-i="${i}" aria-pressed="${i === buildIdx}">${paletteSign(b)}<span>${esc(pick(b))}</span></button>`).join('')}</div>
    <input type="text" class="t" id="bName" aria-label="${esc(t('wBuildName'))}" maxlength="64" placeholder="${esc(t('wBuildName'))}" value="${esc(prevName)}">
    <input type="text" class="t" id="bWhy" aria-label="${esc(t('wBuildWhy'))}" maxlength="260" placeholder="${esc(t('wBuildWhy'))}" value="${esc(prevWhy)}">
    ${savedCustom.length ? `<div class="b-acts"><small>${esc(t('wBuildCount', {n: savedCustom.length}))}</small><button type="button" class="btn small ghost" id="bUndo">${esc(t('wBuildUndo'))}</button><button type="button" class="btn small sec" id="bShare">${esc(t(portable ? 'wsModelShare' : 'wBuildShare'))}</button></div>` : ''}`;
  el.querySelector('.x').onclick = () => toggleBuilder(false);
  const edit = el.querySelector('#bEdit'), grid = el.querySelector('.b-grid');
  el.scrollTop = 0;
  edit.onclick = () => {
    edit.hidden = true; grid.hidden = false;
    grid.querySelector('[aria-pressed=true]')?.focus({preventScroll: true});
  };
  grid.onclick = e => {
    const b = e.target.closest('button[data-i]'); if (!b) return;
    buildIdx = +b.dataset.i;
    el.querySelectorAll('.b-item').forEach((x, idx) => x.setAttribute('aria-pressed', idx === buildIdx));
    if (matchMedia('(max-width: 720px), (max-height: 640px)').matches) {
      // Keep space for placing the model and for editing its name on a phone.
      edit.innerHTML = `${paletteSign(BUILD_PALETTE[buildIdx])} ${esc(pick(BUILD_PALETTE[buildIdx]))}, ${esc(t('wBuildEdit'))}`;
      grid.hidden = true; edit.hidden = false; el.scrollTop = 0;
      edit.focus({preventScroll: true});
    }
  };
  el.querySelector('#bUndo')?.addEventListener('click', () => {
    const last = savedCustom[savedCustom.length - 1]; if (!last) return;
    const pl = world.places.find(q => q.p.id === last.id && q.customUser);
    if (pl) removeUserIdea(pl);
    paintBuilder();
  });
  el.querySelector('#bShare')?.addEventListener('click', async () => {
    if (!savedCustom.length) return;
    let href;
    if (portable) {
      // A local/file URL only works on this teacher's device. Share the
      // finished plan, without the original answers or local class details.
      if (!confirm(t('wsIncludeWorld'))) return;
      const {packWorld} = await import('./teilen.js');
      const url = new URL('welt.html', location.href);
      url.hash = ideaHash(await packWorld(bundle, world.catalog));
      href = url.href;
    } else {
      history.replaceState(null, '', ideaHash(linked));
      href = location.href;
    }
    try { await navigator.clipboard.writeText(href); } catch {
      if (portable) window.prompt(t('wsModelShare'), href);
      else toast(t('wsShareManual'));
      return;
    }
    toast(t('wBuildShared', {n: savedCustom.length}), 6000);
  });
}
function placeUserIdea(x, z) {
  const P = BUILD_PALETTE[buildIdx] || BUILD_PALETTE[0];
  const nameIn = ($('builder').querySelector('#bName')?.value || '').trim();
  const whyIn = ($('builder').querySelector('#bWhy')?.value || '').trim();
  const label = pick(P);
  const item = {
    id: ideaId(),
    x: +x.toFixed(1), z: +z.toFixed(1),
    type: P.type, shape: P.shape || 'none', color: P.color || null, wild: Boolean(P.wild), theme: P.theme,
    name: nameIn || label,
    description: nameIn && nameIn !== label ? `${label}, ${t('wsLocal')}` : t('wsLocal'),
    why: whyIn,
    contributors: [t('wsLocal')],
  };
  if (workshopIdea && whyIn) {
    item.strategy = localStrategy(item.id, workshopIdea.name, workshopIdea.problem, whyIn);
    item.theme = workshopIdea.theme;
  }
  const pl = addIdea(item);
  if (!pl) return;
  workshopIdea = null;
  if ($('builder').querySelector('#bName')) $('builder').querySelector('#bName').value = '';
  if ($('builder').querySelector('#bWhy')) $('builder').querySelector('#bWhy').value = '';
  paintBuilder();
  const tip = $('builder').querySelector('#bTip'); if (tip) tip.textContent = t('wBuildPlaced');
  if (item.strategy) openPlace(pl); else toast(t('wBuildPlaced'), 5000);
}
function removeUserIdea(pl) {
  if (!pl?.customUser) return;
  bubble(null); hushed = null;
  world.removeCustom(pl.p.id);
  const mi = markers.findIndex(m => m.pl === pl);
  if (mi >= 0) { markers[mi].el.remove(); markers.splice(mi, 1); }
  savedCustom = savedCustom.filter(x => x.id !== pl.p.id);
  saveCustomIdeas();
  closeCard(); shadowDirty = true; paintThemes(); paintImpact();
  if (!$('panel').hidden) paintPanel();
}
const v3 = new THREE.Vector3();
const reached = (x, z) => Math.hypot(x - world.wave.x, z - world.wave.y) + 20 < world.wave.z;
function placeMarkers() {
  const W = innerWidth, Hh = innerHeight, mode = rig.mode, visible = [];
  for (const m of markers) {
    const c0 = m.pl.copies[0]; v3.copy(m.pos); if (c0.group && !c0.upgrade) v3.y = m.pl.top + 4 + (c0.group.position.y - world.H(c0.x, c0.z));
    const dist = camera.position.distanceTo(v3); v3.project(camera);
    const selected = card?.place === m.pl || (card?.origin && m.origin);
    const vis = !compareOn && !intro && (pinsOn || selected) && mode !== 'x' && v3.z < 1 && Math.abs(v3.x) < 1.08 && Math.abs(v3.y) < 1.08 && dist < world.R * 7 && !(mode !== 'orbit' && dist > (mode === 'walk' ? 420 : 900)) && ((m.origin && !m.today) || (m.today ? !reached(c0.x, c0.z) : reached(c0.x, c0.z))) && !(mode === 'walk' && dist < 9);
    if (!vis) { if (m.shown !== false) { m.el.style.display = 'none'; m.shown = false; } continue; }
    if (m.shown !== true) { m.el.style.display = ''; m.shown = true; m.el.classList.add('pop'); }
    const sx = (v3.x * .5 + .5) * W, sy = (-v3.y * .5 + .5) * Hh, dimmed = Boolean(theme && !m.origin && m.pl.p.theme !== theme);
    visible.push({m, sx, sy, dist, selected, dimmed, prio: (selected ? 1e9 : 0) + (hoverMk === m ? 5e8 : 0) + (m.origin ? 1e8 : 0) + (dimmed ? -1e6 : 0) - dist});
  }
  visible.sort((a, b) => b.prio - a.prio);
  const labelBoxes = [], pinPts = [], focused = document.activeElement;
  for (const {m, sx, sy, dist, selected, dimmed} of visible) {
    const hovered = hoverMk === m, crowded = !selected && !hovered && !m.origin && !dimmed && pinPts.some(p => Math.hypot(p.x - sx, p.y - sy) < 30);
    if (!crowded && !dimmed) pinPts.push({x: sx, y: sy});
    const s = Math.max(.56, Math.min(1.12, 360 / dist + .44)) * (crowded ? .78 : 1) * (mode === 'walk' ? .85 : 1);
    const tr = `translate3d(${(sx - 20).toFixed(1)}px, ${(sy - 52).toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
    if (m.tr !== tr) { m.tr = tr; m.el.style.transform = tr; }
    const zi = hovered ? 20000 : selected ? 19000 : 10000 - ((dist * .05) | 0); if (m.zi !== zi) { m.zi = zi; m.el.style.zIndex = zi; }
    let showLabel = selected || hovered || m.el === focused;
    if (showLabel || (!crowded && !dimmed && (dist < (mode === 'walk' ? 95 : 300) || (m.origin && dist < 950) || (m.today && dist < 1100)))) {
      // Keep the pin anchored to the landmark. Only shift the text, including
      // the space it occupies when zoomed and the phone controls on the right.
      const top = sy - 84 * s - 5, bottom = sy - 52 * s;
      const right = top < sideRect?.bottom ? sideRect.left - 10 : W - 9;
      const half = Math.min(230, W * .66, Math.max(84, m.labelLen * 8 + 26)) * s / 2;
      const cx = Math.max(half + 9, Math.min(sx, right - half));
      const b = [cx - half, top, cx + half, bottom];
      const clash = labelBoxes.some(q => b[0] < q[2] + 6 && b[2] + 6 > q[0] && top < q[3] + 4 && bottom + 4 > q[1])
        || visible.some(v => v.m !== m && !v.dimmed && v.sx > b[0] - 16 && v.sx < b[2] + 16 && v.sy > top && v.sy < bottom + 44);
      if (showLabel || (!clash && top > (b[0] < headBox.right + 12 ? headBox.bottom + 6 : 10) && bottom < Hh - 76 && sx > 4 && sx < right)) {
        const shift = Math.round((cx - sx) / s);
        if (m.shift !== shift) { m.el.style.setProperty('--shift', shift + 'px'); m.shift = shift; }
        showLabel = true;
        labelBoxes.push(b);
      }
    }
    const cls = `${showLabel}${crowded}${dimmed}`; if (m.cls !== cls) { m.cls = cls; m.el.classList.toggle('near', showLabel); m.el.classList.toggle('crowded', crowded); m.el.classList.toggle('dim', dimmed); }
  }
}

// ---------- the pupils: they wave, and tell you their idea when you come close ----------
let talk = null, hushed = null;
function bubble(k) {
  const el = $('bubble');
  if (talk && talk !== k) world.kids[talk.i].talk = false;
  document.body.classList.toggle('talking', Boolean(k));
  if (!k) { talk = null; el.hidden = true; return; }
  if (talk === k) return;
  talk = k; const q = world.kids[k.i], p = q.pl.p; q.talk = true;
  // two pupils with one strategy share it out: one tells the plan, the other what it is against
  const says = p.strategy ? (q.n % 2 ? p.strategy.problem : p.strategy.text) : k.long ? p.why || p.description : p.why && p.why.length < 150 ? p.why : p.description;
  const mates = p.strategy ? world.kids.filter(o => o.pl === q.pl) : [], next = mates.length > 1 && p.strategy.problem ? mates[(mates.indexOf(q) + 1) % mates.length] : null;
  el.innerHTML = `<b class="kid">${face(q.name)}${esc(plainName(q.name))}</b><p>${esc(says)}</p>${card?.place === q.pl ? '' : `<button type="button" class="link" data-o>${esc(p.name)}</button>`}${next ? `<button type="button" class="link" data-n>${face(next.name)}${esc(t('wNextVoice'))}</button>` : ''}`;
  el.querySelector('[data-o]')?.addEventListener('click', () => { bubble(null); openPlace(q.pl, {noFly: rig.mode !== 'orbit'}); });
  el.querySelector('[data-n]')?.addEventListener('click', () => bubble({...k, i: world.kids.indexOf(next)}));
  el.hidden = false; talk.w = el.offsetWidth; talk.h = el.offsetHeight; discover(q.pl);
}
function stepBubble() {
  if (compareOn) return;
  if (rig.mode === 'walk' && era === 'future' && !wave) {
    let best = -1, bd = 7.5; world.kids.forEach((q, i) => { const d = Math.hypot(q.x - camera.position.x, q.z - camera.position.z); if (d < bd) { bd = d; best = i; } });
    if (best < 0) { hushed = null; if (talk?.near) bubble(null); }
    else if ((!talk || (talk.near && talk.i !== best && bd < 5)) && hushed !== best && card?.place !== world.kids[best].pl) bubble({i: best, near: true});
  }
  if (!talk) return;
  const q = world.kids[talk.i], el = $('bubble'); v3.set(q.x, q.g.position.y + 2.5, q.z); const d = camera.position.distanceTo(v3); v3.project(camera);
  if (v3.z > 1 || d > 420 || !q.g.visible) { el.style.visibility = 'hidden'; return; }
  const w = talk.w || el.offsetWidth, h = talk.h || el.offsetHeight, x = (v3.x * .5 + .5) * innerWidth, y = (-v3.y * .5 + .5) * innerHeight, X = Math.max(10, Math.min(innerWidth - w - 10, x - w / 2)), Y = Math.max(x - w / 2 < headBox.right ? headBox.bottom + 8 : 12, Math.min(innerHeight - h - 100, y - h - 14));
  el.style.visibility = Math.abs(v3.x) > 1.25 ? 'hidden' : ''; el.style.transform = `translate3d(${X.toFixed(1)}px, ${Y.toFixed(1)}px, 0)`; el.style.setProperty('--tail', `${Math.max(18, Math.min(w - 18, x - X)).toFixed(0)}px`);
}

// ---------- finding all the ideas ----------
function paintFound() { if (!found) return; $('foundBtn').innerHTML = `${found.n} ${esc(t('wOf'))} ${found.all} <em>${esc(t('wFound'))}</em>`; $('foundBtn').title = t('wFindNext'); }
function discover(pl) {
  if (!pl || !found.add(pl.p.id)) return;
  paintFound(); markers.find(m => m.pl === pl)?.el.classList.add('seen'); sound.ding();
  const th = pl.p.theme, same = world.places.filter(q => q.p.theme === th);
  if (found.n === found.all) { confetti(true); toast(t('wAllDone', {n: found.all}), 9000); }
  else if (same.length > 1 && same.every(q => found.has(q.p.id))) toast(t('wThemeDone', {t: pick(THEME_INFO[th])}), 5000);
  paintThemes();
}
// flies (or walks) to the nearest idea that has not been opened yet
function nextIdea() {
  if (!world?.places?.length) return;
  if (era === 'today') setEra('future');
  const p = rig.mode === 'orbit' ? controls.target : camera.position, near = list => [...list].sort((a, b) => Math.hypot(a.copies[0].x - p.x, a.copies[0].z - p.z) - Math.hypot(b.copies[0].x - p.x, b.copies[0].z - p.z))[0];
  const open = world.places.filter(q => !found.has(q.p.id) && (!theme || q.p.theme === theme)), rest = open.length ? open : world.places.filter(q => !found.has(q.p.id)), pl = near(rest) || world.places[Math.random() * world.places.length | 0];
  if (rig.mode === 'fly' || rig.mode === 'ride') setMode('orbit', {ms: 300});
  if (rig.mode === 'walk') rig.set('walk', {place: pl});
  openPlace(pl);
}

// ---------- picking ----------
function setupPicking() {
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), cv = $('c'); let down = null;
  const aim = e => { ndc.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); ray.setFromCamera(ndc, camera); };
  // small moving things: nearest one to the finger on the screen
  const nearOnScreen = (e, list, at, px, far) => { let best = null, bs = px; for (const o of list) { at(o, v3); const d = camera.position.distanceTo(v3); if (d > far) continue; v3.project(camera); if (v3.z > 1) continue; const s = Math.hypot((v3.x * .5 + .5) * innerWidth - e.clientX, (-v3.y * .5 + .5) * innerHeight - e.clientY); if (s < Math.max(px, 700 / d)) if (s < bs || !best) { bs = s; best = o; } } return best; };
  cv.addEventListener('pointerdown', e => { down = {x: e.clientX, y: e.clientY, t: performance.now()}; openMore(false); });
  cv.addEventListener('pointerleave', () => { if (buildRing) buildRing.visible = false; });
  cv.addEventListener('pointermove', e => {
    if (!buildMode || !buildRing || e.buttons) return;
    aim(e); const g = rig.hitGround(ray.ray);
    if (g) { buildRing.position.set(g.point.x, g.point.y + .45, g.point.z); buildRing.visible = true; }
    else buildRing.visible = false;
  });
  cv.addEventListener('pointerup', e => {
    if (compareOn || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7 || performance.now() - down.t > 600 || intro) return;
    if (buildMode) {
      aim(e);
      const g = rig.hitGround(ray.ray);
      if (g) placeUserIdea(g.point.x, g.point.z);
      return;
    }
    const mode = rig.mode; closePops(); aim(e);
    if (era === 'today' && !wave && heute) { const it = nearOnScreen(e, heute.items, (q, v) => v.set(q.x, q.pl.top - 5, q.z), touch ? 34 : 24, 500); if (it) { heute.open(it.i); return; } }
    if (era === 'future') { const q = nearOnScreen(e, world.kids.filter(q => q.g.visible), (q, v) => v.set(q.x, q.y + 1.3, q.z), touch ? 30 : 20, 230); if (q) { bubble({i: world.kids.indexOf(q), long: true}); return; } }
    const mv = nearOnScreen(e, [...world.movers.filter(m => m.kind !== 'ped' && m.obj.visible && m.obj.parent?.visible !== false), ...world.cabins.filter(c => c.era === 'both' || era === 'future')], (m, v) => v.copy(m.obj.position).add({x: 0, y: m.kind ? 1.4 : -2, z: 0}), touch ? 22 : 15, 700);
    if (mv) { setMode('ride', {vehicle: mv}); return; }
    const targets = [...(era === 'today' ? [] : world.places.flatMap(q => q.copies.map(c => c.group))), ...world.districtMeshes, ...(world.buildingMesh ? [world.buildingMesh] : [])];
    const hit = ray.intersectObjects(targets, true).find(h => h.object.isMesh && h.object.visible), g = mode === 'fly' || mode === 'ride' ? null : rig.hitGround(ray.ray);
    // the paving of a square or a path also counts as ground
    const floor = mode === 'walk' && hit && hit.point.y - world.H(hit.point.x, hit.point.z) < .9;
    if (floor) { rig.goTo(hit.point.x, hit.point.z); return; }
    if (!hit || (g && g.t < hit.distance - 2)) {
      if (g && mode === 'walk' && g.t < 260) rig.goTo(g.point.x, g.point.z); else if (!tour && mode === 'orbit') closeCard();
      return;
    }
    if (hit.object.userData.buildings) {
      const b = world.pickBuilding(hit); if (!b) return;
      if (era === 'today' && heute) { const i = heute.ofBuilding(b.x, b.z); if (i >= 0) { heute.open(i); return; } }
      // a real building: its idea if one is here, else its name, else its district
      const pl = era === 'today' ? null : world.places.find(q => q.copies.some(c => c.upgrade && Math.hypot(c.x - b.x, c.z - b.z) < 12));
      if (pl) openPlace(pl); else if (b.name) openBuilding(b); else if (b.district && era !== 'today') openDistrict(b.district);
      return;
    }
    let o = hit.object; while (o && !o.userData.place && !o.userData.district) o = o.parent;
    if (o?.userData.place) openPlace(world.places.find(q => q.p === o.userData.place)); else if (o?.userData.district) openDistrict(o.userData.district);
  });
  // double-click glides there
  cv.addEventListener('dblclick', e => {
    if (rig.mode !== 'orbit') return; aim(e); const g = rig.hitGround(ray.ray); if (!g) return;
    const dir = camera.position.clone().sub(controls.target), len = Math.max(55, Math.min(230, dir.length() * .45)); dir.normalize().multiplyScalar(len); if (dir.y < len * .32) dir.y = len * .32;
    rig.flyTo(g.point.clone().add(dir), g.point.clone().setY(g.point.y + 6), 1100);
  });
}

// ---------- cards ----------
function closeCard() { $('card').hidden = true; card = null; window.speechSynthesis?.cancel(); }
function showCard(html, extra) {
  $('hint').classList.remove('on'); const el = $('card'); el.innerHTML = html; el.hidden = false; el.scrollTop = 0; bubble(null);
  el.querySelector('.x')?.addEventListener('click', () => { if (tour) endTour(); else { closeCard(); bubble(null); heute?.closed(); } });
  extra?.(el); paintMoves();
}
// an invention that waits for rain or night: say so, and let the class try it
const STARTS = {
  rain: [() => curWeather === 'rain', on => setWeather(on ? 'rain' : 'sunny')],
  snow: [() => curWeather === 'snow', on => setWeather(on ? 'snow' : 'sunny')],
  sun: [() => curWeather === 'sunny', on => setWeather(on ? 'sunny' : 'cloudy')],
  day: [() => L.day > .5, on => setTime(on ? 11 : 22)],
  night: [() => L.day <= .5, on => setTime(on ? 22 : 11)],
};
function paintMoves() {
  const el = $('card').querySelector('[data-moves]'); if (!el) return;
  const k = el.dataset.moves, on = STARTS[k]?.[0]();
  el.innerHTML = `${esc(t('wMoves_' + k))}${STARTS[k] ? ` <button class="link">${esc(t(`wStart_${k}_${on ? 'off' : 'on'}`))}</button>` : ''}`;
  el.querySelector('button')?.addEventListener('click', () => { if (dayCycle) setCycle(false); STARTS[k][1](!on); setTimeout(paintMoves, 1800); });
}
// what the class agreed on is also told where it happens
const AGREED_AT = {council_circle: 'decisions', idea_wall: 'decisions', neighbour_help: 'together', digital_lab: 'ai', data_center: 'ai'};
function placeHtml(pl, step) {
  const p = pl.p, th = THEME_INFO[p.theme], rules = pl.customUser ? [] : (plan?.agreements || []).filter(a => a.topic === AGREED_AT[p.type]).slice(0, 3);
  const facts = [`${swatch(p.theme)}${esc(pick(th))}`, p.count > 1 ? `${p.count} ×` : '', p.change ? esc(pick(CHANGE_INFO[p.change])) : '', esc(realName(pl) || pl.d.name)].filter(Boolean);
  const waits = p.motions?.find(m => m.when !== 'always' && p.parts.some(q => q.moves.includes(m.id)))?.when;
  return `${closeX()}
    ${step || ''}
    <div class="ch"><span class="disc" style="--ring:${THEME_COLOR[p.theme]}">${sign(pl.icon)}</span><div><h2>${esc(p.name)}</h2><p class="facts">${facts.map(f => `<span>${f}</span>`).join('')}</p></div></div>
    ${p.type === 'voice' || p.strategy?.local ? '' : `<p>${esc(p.description)}</p>${p.why ? `<p><b>${esc(t('wWhy'))}</b> ${esc(p.why)}</p>` : ''}`}
    ${waits ? `<p data-moves="${waits}"></p>` : ''}
    ${p.strategy ? strategyHtml(p.strategy, p.type !== 'voice') : ''}
    ${p.contributors.length ? `<p class="who">${esc(t('wFrom'))} ${people(p.contributors)}</p>` : ''}
    ${rules.length ? `<div class="agreed"><b>${esc(t('wAgreed'))}</b><ul>${rules.map(a => `<li>${esc(a.title)}</li>`).join('')}</ul></div>` : ''}`;
}
const strategyHtml = (s, named) => `<div class="strat"><h3>${esc(x('strategy'))}${named ? ': ' + esc(s.title) : ''}${s.local ? ` <small>${esc(t('wsLocal'))}</small>` : s.example ? ` <small>${esc(x('example'))}</small>` : ''}</h3>${s.problem ? `<p><b>${esc(s.local ? t('wsObserved') : x('problem'))}</b> ${esc(s.problem)}</p>` : ''}<q>${esc(s.text)}</q></div>`;
// the real place an idea or change sits on, by name
function realName(pl) {
  const o = pl.feature || (pl.p.anchor && world.catalog.find(c => c.id === pl.p.anchor));
  return o ? o.name || pick({de: {area: 'Fläche', street: 'Straße', landmark: 'Gebäude', water: 'Gewässer', quarter: 'Ortsteil'}[o.kind], it: o.label, en: o.label}) : '';
}
function openStart() {
  const s = world.school, y = world.H(s.x, s.z), start = walkStart(site);
  card = {origin: true, refresh: openStart};
  showCard(`${closeX()}<div class="ch"><span class="disc start">${sign(start.icon)}</span><div><h2>${esc(start.label)}</h2>${start.name ? `<p class="facts">${esc(start.name)}</p>` : ''}</div></div>`);
  if (rig.mode === 'orbit') rig.flyTo(new THREE.Vector3(s.x + 110, y + 85, s.z + 140), new THREE.Vector3(s.x, y + 5, s.z));
}
function openBuilding(b) {
  card = {building: b, refresh: () => openBuilding(b)};
  showCard(`${closeX()}<div class="ch"><span class="disc">${sign('building')}</span><div><h2>${esc(b.name)}</h2><p class="facts">${esc(t('wRealPlace'))}</p></div></div>`);
}
function openPlace(pl, opts = {}) {
  if (!pl) return;
  if (buildMode) toggleBuilder(false);
  card = {place: pl, refresh: () => openPlace(pl, {...opts, noFly: true})};
  showCard(placeHtml(pl) + `<div class="acts"><button class="link" data-a="read">${esc(t('wRead'))}</button>${rig.mode !== 'walk' ? `<button class="link" data-a="walk">${esc(t('wWalkThere'))}</button>` : ''}${pl.customUser ? `<button class="link" data-a="remove">${esc(t('wBuildRemove'))}</button>` : ''}<span class="grow"></span><button class="btn small" data-a="next">${esc(t('wTourNext'))}</button></div>`, el => {
    el.querySelector('[data-a="read"]').onclick = () => speak([pl.p.name + '.', pl.p.description, pl.p.why, pl.p.type !== 'voice' && pl.p.strategy?.text].filter(Boolean).join(' '));
    el.querySelector('[data-a="walk"]')?.addEventListener('click', () => setMode('walk'));
    el.querySelector('[data-a="remove"]')?.addEventListener('click', () => removeUserIdea(pl));
    el.querySelector('[data-a="next"]').onclick = nextIdea;
  });
  discover(pl);
  if (!opts.noFly && rig.mode === 'orbit') focusPlace(pl);
  if (pl.p.strategy && era === 'future' && !tour) { const i = world.kids.findIndex(k => k.pl === pl); if (i >= 0) bubble({i, long: true}); }
}
function focusPlace(pl) {
  if (pl.p.type === 'voice') { const k = world.kids.find(q => q.pl === pl); if (k) { focusKid(k, pl.copies[0]); return; } }
  // the card covers the lower left, so aim a little to the side
  const v = placeView(pl, camera.position.clone().sub(controls.target), innerWidth > 760 ? .16 : 0);
  rig.flyTo(v.p, v.t);
}
// where to stand for a good look at a place, coming from the direction `from`
function placeView(pl, from, aside) {
  const c = pl.copies[0], y = world.H(c.x, c.z), dist = Math.max(48, pl.foot * 2.5 + (pl.top - y) * 1.5);
  from.y = 0; if (from.lengthSq() < 1) from.set(1, 0, 1); from.normalize();
  // look from the side the pupils stand on, if there is one, and never through a taller house
  const kid = world.kids.find(k => k.pl === pl); if (kid) { const d = new THREE.Vector3(kid.x - c.x, 0, kid.z - c.z); if (d.lengthSq() > 4) from.lerp(d.normalize(), .65).normalize(); }
  let best = from.clone(), bs = Infinity; for (let i = 0; i < 9; i++) { const a = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .45, v = from.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a); let s = Math.abs(a) * 1.6; for (let k = 2; k < 9; k++) { const r = pl.foot * .8 + dist * k / 9 * .8; if (world.solidAt?.(c.x + v.x * r, c.z + v.z * r)) s += k < 6 ? 1 : .4; } s += Math.max(0, world.H(c.x + v.x * dist, c.z + v.z * dist) - y - dist * .4) * .2; if (s < bs) { bs = s; best = v; } }
  let shut = 0; for (let k = 2; k < 8; k++) { const r = pl.foot * .8 + dist * k / 9 * .8; if (world.solidAt?.(c.x + best.x * r, c.z + best.z * r)) shut += .3; } shut = Math.min(1, shut); best.multiplyScalar(1 - .45 * shut);
  const side = dist * aside, tx = c.x - best.z * side, tz = c.z + best.x * side;
  return {p: new THREE.Vector3(tx + best.x * dist, y + dist * (.52 + .5 * shut) + (pl.top - y) * .5, tz + best.z * dist), t: new THREE.Vector3(tx, y + (pl.top - y) * .32, tz)};
}
// The same for a picture on a wall: any side will do, so take the one from which
// neither a house nor a crown stands in front of the place.
function clearView(pl) {
  const c = pl.copies[0], y = world.H(c.x, c.z), high = pl.top - y, dist = Math.max(46, pl.foot * 2.3 + high * 1.5), main = view0().a;
  let best = null, bs = Infinity;
  for (const steep of [.5, .72, 1]) for (let i = 0; i < 16; i++) {
    const a = main + i * Math.PI / 8, flat = dist * (1.12 - steep * .42), eye = new THREE.Vector3(c.x + Math.sin(a) * flat, y + dist * steep + high * .5, c.z + Math.cos(a) * flat);
    let s = (steep - .5) * 1.1 + (1 - Math.cos(a - main)) * .35 + Math.max(0, world.H(eye.x, eye.z) + 12 - eye.y) * .5;
    for (const off of [-.55, 0, .55]) {
      const from = new THREE.Vector3(c.x + Math.cos(a) * pl.foot * off, y + Math.max(2, high * .35), c.z - Math.sin(a) * pl.foot * off), d = eye.clone().sub(from), n = Math.ceil(d.length() / 3);
      let hit = 0;
      for (let k = 1; k < n; k++) {
        const x = from.x + d.x * k / n, h = from.y + d.y * k / n, z = from.z + d.z * k / n; if (Math.hypot(x - c.x, z - c.z) < pl.foot * .8) continue;
        if (world.roofAt(x, z) > h || world.H(x, z) > h) hit = 1;
        else if (h - world.H(x, z) < 9 && world.treesNear(x, z).some(o => Math.hypot(o.x - x, o.z - z) < 3)) hit = Math.max(hit, .35);
      }
      s += hit * (off ? .8 : 1.3);
    }
    if (s < bs) { bs = s; best = eye; }
  }
  return {p: best, t: new THREE.Vector3(c.x, y + high * .32, c.z)};
}
// The whole town, from where most of the numbered places can be seen: turned,
// moved towards them or further away, but only as much as it brings more of them in.
function townView(spots) {
  const v0 = view0(), R = world.R, cam = camera.clone(), v = new THREE.Vector3();
  const pts = spots.map(q => q.copies[0]).filter(Boolean).map(c => new THREE.Vector3(c.x, world.H(c.x, c.z) + 8, c.z)); if (!pts.length) return v0;
  const hidden = (from, eye) => { for (let k = .08; k < .97; k += .07) { const x = from.x + (eye.x - from.x) * k, z = from.z + (eye.z - from.z) * k; if (world.H(x, z) + 10 > from.y + (eye.y - from.y) * k) return true; } return false; };
  const near = pts.filter(q => Math.hypot(q.x - v0.t.x, q.z - v0.t.z) < R * 2), mid = new THREE.Box3().setFromPoints(near.length ? near : pts).getCenter(new THREE.Vector3());
  let best = v0, bs = -Infinity;
  for (const part of [0, .5, 1]) {
    const t = v0.t.clone().lerp(mid, part); t.y = world.H(t.x, t.z) + 10;
    for (let i = 0; i < 15; i++) for (const steep of [.45, .68]) for (let k = .6; k < 2.1; k += .15) {
      const turn = Math.ceil(i / 2) * .45, a = v0.a + (i % 2 ? turn : -turn), far = 1.1 * R * k;
      cam.position.set(t.x + Math.sin(a) * far, t.y + far * steep, t.z + Math.cos(a) * far);
      if (cam.position.y - world.H(cam.position.x, cam.position.z) < R * .14) continue;
      cam.lookAt(t); cam.updateMatrixWorld();
      const seen = pts.filter(q => { v.copy(q).project(cam); return v.z < 1 && Math.abs(v.x) < .93 && v.y < .8 && v.y > -.9 && !hidden(q, cam.position); }).length;
      const s = seen - turn * .3 - Math.abs(k - .95) * .9 - (steep - .45) * .8 - (hidden(t, cam.position) ? 2 : 0);
      if (s > bs) { bs = s; best = {p: cam.position.clone(), t}; }
    }
  }
  return best;
}
// a strategy that is told, not built: close enough to the figure to see who is talking, with the place behind it
function focusKid(k, c) {
  const wide = innerWidth > 760, dist = wide ? 21 : 24, side = wide ? 4 : 0, a0 = Math.hypot(k.x - c.x, k.z - c.z) > 1.5 ? Math.atan2(k.x - c.x, k.z - c.z) : k.ry;
  // the card covers the lower left (or, on a phone, the lower half), so the camera stands a little to the left of the line
  const eye = a => { const sx = Math.sin(a), sz = Math.cos(a); return [sx * dist - sz * side, sz * dist + sx * side]; };
  const near = new Set(); for (let x = -24; x <= 24; x += 24) for (let z = -24; z <= 24; z += 24) for (const o of world.treesNear(k.x + x, k.z + z)) near.add(o);
  const crowns = (ex, ez, n) => { let m = 0; for (const o of near) { const x = o.x - k.x, z = o.z - k.z, along = (x * ex + z * ez) / n; if (along > 1.5 && along < n + 4 && Math.abs(x * ez - z * ex) / n < 4.5) m += .7; } return m; };
  let a = a0, bs = Infinity, shut = 0;
  for (let i = 0; i < 15; i++) {
    const b = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .42, [ex, ez] = eye(b), n = Math.hypot(ex, ez); let hit = 0;
    for (const off of [0, 2, -2]) for (let r = 2.5; r <= n; r += 1.5) if (world.solidAt?.(k.x + ex / n * r - ez / n * off, k.z + ez / n * r + ex / n * off)) hit += off ? .12 : .3;
    const s = Math.abs(b - a0) * .5 + hit * 2 + Math.min(2.5, crowns(ex, ez, n)) + Math.max(0, world.H(k.x + ex, k.z + ez) - k.y - 5) * .3; if (s < bs) { bs = s; a = b; shut = Math.min(1, hit * .8); }
  }
  const [ex, ez] = eye(a), tx = k.x - Math.cos(a) * side, tz = k.z + Math.sin(a) * side, pull = 1 - .4 * shut;
  rig.flyTo(new THREE.Vector3(tx + (k.x + ex - tx) * pull, k.y + dist * (.42 + .55 * shut), tz + (k.z + ez - tz) * pull), new THREE.Vector3(tx, k.y + (wide ? 2.5 : -1.4), tz));
}
const FEATURE = {
  solar_roofs: {de: 'Solardächer', it: 'Tetti solari', en: 'Solar roofs'}, green_roofs: {de: 'Grüne Dächer', it: 'Tetti verdi', en: 'Green roofs'},
  facade_greening: {de: 'Grüne Fassaden', it: 'Facciate verdi', en: 'Green walls'}, street_trees: {de: 'Bäume an den Straßen', it: 'Alberi lungo le strade', en: 'Street trees'},
  rain_gardens: {de: 'Regengärten', it: 'Giardini della pioggia', en: 'Rain gardens'}, bike_lanes: {de: 'Radwege', it: 'Piste ciclabili', en: 'Bike lanes'},
  car_free: {de: 'Autofrei', it: 'Senza auto', en: 'Car-free'}, wooden_buildings: {de: 'Holzhäuser', it: 'Case di legno', en: 'Wooden buildings'},
  flower_strips: {de: 'Blühstreifen', it: 'Strisce fiorite', en: 'Flower strips'}, benches: {de: 'Bänke', it: 'Panchine', en: 'Benches'}, water_channels: {de: 'Wasserrinnen', it: 'Canalette d’acqua', en: 'Water channels'},
};
function openDistrict(d) {
  card = {district: d, refresh: () => openDistrict(d)};
  showCard(`${closeX()}
    <div class="ch"><span class="disc">${sign('homes')}</span><div><h2>${esc(d.name)}</h2><p class="facts">${d.features.map(f => `<span>${esc(pick(FEATURE[f]))}</span>`).join('')}</p></div></div>
    <p>${esc(d.description)}</p>`);
}

// ---------- tour ----------
function startTour() {
  if (compareOn) toggleCompare(false);
  if (!plan.tour.length) return;
  closeCard(); togglePanel(false); if (era === 'today') setEra('future'); if (rig.mode !== 'orbit') setMode('orbit', {ms: 300});
  tour = {i: 0}; paintTitles(); showStop();
}
function showStop() {
  const stop = plan.tour[tour.i], pl = world.places.find(q => q.p.id === stop.place), n = plan.tour.length;
  card = {place: pl, refresh: showStop};
  showCard(placeHtml(pl, `<p class="step">${esc(t('wTourStop', {i: tour.i + 1, n}))}</p>`).replace(`<p>${esc(pl.p.description)}</p>`, `<p><b>${esc(stop.text)}</b></p><p>${esc(pl.p.description)}</p>`) +
    `<div class="acts"><button class="link" data-a="read">${esc(t('wRead'))}</button><span class="grow"></span>${tour.i ? `<button class="btn small sec" data-a="prev">${esc(t('wTourBack'))}</button>` : ''}<button class="btn small" data-a="next">${esc(t(tour.i < n - 1 ? 'wTourNext' : 'wTourEnd'))}</button></div>`, el => {
    el.querySelector('[data-a="prev"]')?.addEventListener('click', () => { tour.i--; showStop(); });
    el.querySelector('[data-a="next"]').onclick = () => { if (tour.i < n - 1) { tour.i++; showStop(); } else endTour(); };
    el.querySelector('[data-a="read"]').onclick = () => speak(stop.text);
  });
  discover(pl); focusPlace(pl);
}
function endTour(stay) { tour = null; paintTitles(); closeCard(); if (!stay) overview(); }
function paintTitles() {
  $('tourBtn').querySelector('span').textContent = t(tour ? 'wTourEnd' : 'wTour'); paintEra();
  for (const [id, k] of [['cycleBtn', 'wCycle'], ['homeBtn', 'wHome'], ['timeBtn', 'wTime'], ['map', 'wMap'], ['infoBtn', 'wInfo'], ['stBtn', 'wAllSouthTyrol'], ['moreBtn', 'wMoreTools']]) { $(id).title = t(k); $(id).setAttribute('aria-label', t(k)); }
}

// ---------- speech ----------
function speak(text, l = bundle.lang || guessLang()) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = SPEECH[l] || 'de-DE'; u.rate = .95;
  speechSynthesis.speak(u);
}
function guessLang() {
  const s = (plan.summary + ' ' + plan.tagline).toLowerCase();
  const score = words => words.reduce((n, w) => n + (s.includes(` ${w} `) ? 1 : 0), 0);
  const de = score(['und', 'der', 'die', 'das', 'ist', 'wir']), it = score(['e', 'il', 'la', 'che', 'di', 'per']), en = score(['and', 'the', 'is', 'we', 'of', 'to']);
  return de >= it && de >= en ? 'de' : it >= en ? 'it' : 'en';
}

// ---------- themes and panel ----------
function paintThemes() {
  const all = world?.places || [], present = [...new Set(all.map(q => q.p.theme))], n = th => { const l = all.filter(q => q.p.theme === th); return `${l.filter(q => found.has(q.p.id)).length}/${l.length}`; };
  $('themes').innerHTML = `<button type="button" data-th="" aria-pressed="${!theme}">${esc(t('wAll'))}</button>` +
    present.map(th => `<button type="button" data-th="${th}" aria-pressed="${theme === th}">${swatch(th)}${esc(pick(THEME_INFO[th]))} <small>${n(th)}</small></button>`).join('');
  $('themes').onclick = e => { const b = e.target.closest('button'); if (!b) return; theme = b.dataset.th || null; paintThemes(); closePops(); };
  $('themeBtn').innerHTML = theme ? swatch(theme) + esc(pick(THEME_INFO[theme])) : esc(t('wThemes'));
}
function togglePanel(open = $('panel').hidden) {
  $('panel').hidden = !open; $('infoBtn').setAttribute('aria-expanded', open);
  if (open) paintPanel();
}
function paintPanel() {
  if (!plan) return;
  const kids = [...new Set([...plan.places, ...plan.changes, ...plan.agreements, ...plan.first_steps, ...plan.strategies].flatMap(p => p.contributors))].sort();
  const total = plan.energy.reduce((s, e) => s + e.share, 0) || 1;
  const current = Boolean(world?.site && era === 'today' && !compareOn);
  const own = world.places.filter(q => q.p.strategy?.local).map(q => q.p.strategy);
  const strategies = [...own, ...plan.strategies];
  const byTheme = {};
  for (const pl of world?.places || []) (byTheme[pl.p.theme] ||= []).push(pl);
  const links = activityLinks(), example = isDemo || isAuto2050, plan2050 = links.project ? `<a class="btn sec" href="${esc(links.project)}">${esc(t('stPlan2050'))}</a>` : '';
  $('panelBody').innerHTML = `
    <h1>${esc(current ? t('wBrixenToday', {o: townName()}) : $('title').textContent)}</h1>
    ${current ? `<p>${esc(t('wsChoose'))}</p>
      <div class="row"><button class="btn" type="button" data-workshop>${esc(t('wsMake'))}</button>${plan2050}</div>${heute?.panel() || ''}` : `
    ${example ? `<p class="muted">${esc(t('wExampleNote'))}</p>` : ''}
    <p>${esc(exploreOnly ? t('wsSketchHint') : plan.summary)}${exploreOnly ? '' : ` <button class="link" id="readSummary">${esc(t('wRead'))}</button>`}</p>
    <div class="row">${site ? `<button class="btn" type="button" data-workshop>${esc(t('wsMake'))}</button>` : ''}${plan2050}</div>
    ${strategies.length ? `<h2>${esc(x('strategies'))}</h2>${strategies.map(s => `<button type="button" class="strat-row" data-strat="${esc(s.id)}"><b>${esc(s.title)}</b>${s.local ? ` <small>${esc(t('wsLocal'))}</small>` : s.example ? ` <small>${esc(x('example'))}</small>` : ''}<span>${esc(s.problem)}</span><q>${esc(s.text)}</q>${s.contributors.length ? `<span>${people(s.contributors)}</span>` : ''}</button>`).join('')}` : ''}
    ${world?.places?.length ? `<h2>${esc(t('wIdeas'))}</h2>
    <div class="idea-list">${Object.entries(byTheme).map(([th, list]) => `<h3>${esc(pick(THEME_INFO[th]))}</h3>` + list.map(pl => `<button data-id="${esc(pl.p.id)}"><span class="disc" style="--ring:${THEME_COLOR[th]}">${sign(pl.icon)}</span><span>${esc(pl.p.name)}</span></button>`).join('')).join('')}</div>` : ''}
    ${plan.agreements.length ? `<h2>${esc(t('wAgreements'))}</h2>${Object.entries(AGREEMENT_INFO).map(([topic, info]) => { const list = plan.agreements.filter(a => a.topic === topic); return list.length ? `<h3>${esc(pick(info))}</h3><ul class="plain">${list.map(a => `<li><b>${esc(a.title)}</b> ${esc(a.text)}${a.contributors.length ? `<span>${people(a.contributors)}</span>` : ''}</li>`).join('')}</ul>` : ''; }).join('')}` : ''}
    ${plan.first_steps.length ? `<h2>${esc(t('wFirstSteps'))}</h2><ol class="plain">${plan.first_steps.map(q => `<li><b>${esc(q.title)}</b>${q.text ? ` ${esc(q.text)}` : ''}<span>${q.who ? `${esc(t('wWho'))} ${esc(q.who)}. ` : ''}${q.contributors.length ? people(q.contributors) : esc(t('wSuggestion'))}</span></li>`).join('')}</ol>` : ''}
    ${plan.voices.length ? `<h2>${esc(t('wVoices'))}</h2><ul class="plain">${plan.voices.map(v => `<li><q>${esc(v.text)}</q><span>${people([v.from])}</span></li>`).join('')}</ul>` : ''}
    ${plan.tensions.length ? `<h2>${esc(t('wTensions'))}</h2><ul class="plain">${plan.tensions.map(q => `<li><b>${esc(q.topic)}</b><ul>${q.sides.map(o => `<li>${esc(o)}</li>`).join('')}</ul>${esc(q.question)}</li>`).join('')}</ul>` : ''}
    ${plan.missing.length ? `<h2>${esc(t('wMissing'))}</h2><ul>${plan.missing.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}
    ${plan.energy.length ? `<h2>${esc(t('wEnergy'))}</h2><p class="muted">${esc(t('wEnergyHelp'))}</p><div class="energy">${plan.energy.map(e => `<i style="width:${e.share / total * 100}%;background:${ENERGY_INFO[e.source].c}" title="${esc(pick(ENERGY_INFO[e.source]))} ${e.share}%"></i>`).join('')}</div>
      <div class="legend">${plan.energy.map(e => `<span><i class="sw" style="background:${ENERGY_INFO[e.source].c}"></i>${esc(pick(ENERGY_INFO[e.source]))} ${e.share} %</span>`).join('')}</div>` : ''}
    ${kids.length ? `<h2>${esc(t('wKids'))}</h2><p class="kids">${people(kids)}</p>` : ''}
    `}
    ${neighbors.length ? `<h2>${esc(t('wNearbyTowns'))}</h2>
    <ul class="towns">${neighbors.slice(0, 6).map(({m, d, dx, dz}) => {
      const href = m.demo ? `welt.html?ort=${m.demo}&heute=1` : `welt.html?${new URLSearchParams({E: String(m.E), N: String(m.N), name: townLabel(m, lang), heute: '1'})}`;
      return `<li><a href="${href}">${esc(townLabel(m, lang))}</a> <small>${(d / 1000).toFixed(0)} km ${compassDir(dx, dz)}</small></li>`;
    }).join('')}</ul>` : ''}
    <p><a href="suedtirol.html">${esc(t('wAllSouthTyrol'))}</a></p>
    <div class="panel-foot"><p>${world?.site ? sourcesHtml(lang, false) : esc(t(world?.real ? 'wRealTerrain' : 'wFakeTerrain'))}${bundle.generatedAt ? `, ${new Date(bundle.generatedAt).toLocaleDateString(lang)}` : ''}</p>
    <label class="link">${esc(t('wLoadPlan'))}<input type="file" id="planFile" accept=".json,application/json" hidden></label></div>`;
  $('readSummary')?.addEventListener('click', () => speak(exploreOnly ? t('wsSketchHint') : plan.summary));
  $('panelBody').onclick = e => {
    if (e.target.closest('[data-workshop]')) { togglePanel(false); startWorkshop(heute?.at); return; }
    const s = e.target.closest('[data-strat]'), spot = e.target.closest('[data-spot]'), walk = e.target.closest('[data-walk]');
    if (heute?.usePanel(e, () => $('panelBody'), paintPanel) || !s && !spot && !walk) return;
    if (innerWidth < (s ? 1700 : 900)) togglePanel(false); // a bubble needs the room
    if (spot || walk) { if (rig.mode !== 'orbit') setMode('orbit', {ms: 300}); spot ? heute.open(+spot.dataset.spot) : heute.startWalk(); return; }
    const pl = world.places.find(q => q.p.strategy?.id === s.dataset.strat); if (!pl) return;
    if (era === 'today') setEra('future', true); if (rig.mode !== 'orbit') setMode('orbit', {ms: 300}); openPlace(pl);
  };
  $('panelBody').onchange = e => heute?.usePanel(e, () => $('panelBody'), paintPanel);
  const ideaList = $('panelBody').querySelector('.idea-list:not(.spots)');
  if (ideaList) ideaList.onclick = e => {
    const b = e.target.closest('button[data-id]'); if (!b) return;
    if (innerWidth < 900) togglePanel(false);
    if (era === 'today') setEra('future', true);
    if (rig.mode !== 'orbit') setMode('orbit', {ms: 300});
    openPlace(world.places.find(q => q.p.id === b.dataset.id));
  };
  $('planFile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text()); const b = j.plan ? j : {plan: j};
      if (!checkPlan(b.plan).plan) throw new Error('kein Plan');
      sessionStorage.setItem('zk-file-world', JSON.stringify(b)); location.href = 'welt.html?datei=1';
    } catch (err) { alert(err.message); }
  };
}

// ---------- misc ----------
let hintTimer;
function toast(msg, ms = 7000) { const el = $('hint'); el.textContent = msg; el.classList.add('on'); clearTimeout(hintTimer); hintTimer = setTimeout(() => el.classList.remove('on'), ms); }
function hint() { if (rig && !card) toast(t({walk: touch ? 'wWalkTouch' : 'wWalkHelp', fly: touch ? 'wFlyTouch' : 'wFlyHelp', ride: 'wRideHelp'}[rig.mode] || 'wOverviewHelp')); }
function capture(draw) {
  const old = picture.tier, n = lite ? old : Math.max(old, 3), keep = picture.onTier;
  if (n !== old) { picture.onTier = () => {}; picture.setTier(n); }
  try {
    renderView();
    return draw(picture.renderer.domElement);
  } finally {
    if (n !== old) { picture.setTier(old); picture.onTier = keep; }
  }
}
// the present view in a given size, however large the window is
function still(width, height, fov, use) {
  const own = camera.clone(), quality = TIERS[lite ? 1 : 3], {w, h} = picture;
  own.fov = fov(camera.fov, camera.aspect, width / height); own.aspect = width / height; own.updateProjectionMatrix();
  try {
    picture.resize(width, height, quality, 1);
    world.update(0, last / 1000, camera.position, quality.detail);
    picture.renderer.shadowMap.needsUpdate = true;
    picture.render(scene, own);
    return use(picture.renderer.domElement);
  } finally { picture.resize(w, h); shadowDirty = true; }
}

// ---------- post between classes (post.js, postkarte.js) ----------
const homeKey = () => customKey() || 'other';
// Stand where a card was written: in the air as from above, near the ground on foot.
function showView({eye, at, hour: h, weather: w}) {
  setTime(h, true); if (w !== curWeather) setWeather(w);
  const ground = rig.ground(eye[0], eye[2]), p = camera.position.set(eye[0], Math.max(eye[1], ground + 1.5), eye[2]), to = controls.target.set(...at);
  if (p.y - ground < 3) {
    const d = to.clone().sub(p).normalize();
    setMode('walk', {at: {x: p.x, z: p.z}, ms: 0});
    rig.blend = null; rig.pos.set(p.x, ground, p.z); rig.yaw = Math.atan2(-d.x, -d.z); rig.pitch = Math.asin(d.y);
  }
  camera.lookAt(to); camera.updateMatrixWorld(); shadowDirty = true;
}
async function writeCard(reply = pending) {
  openMore(false);
  const [{compose, postcardLink, postcardFov, photoWidth, photoHeight}, {writeView, packCard, cardHref, keepForAnswer, answered}] = await Promise.all([import('./postkarte.js'), import('./post.js')]);
  if (tour) endTour(true);
  if (buildMode) toggleBuilder(false);
  await setEra('future', true);
  const visit = Boolean(reply && reply === post), ahead = rig.mode === 'orbit' ? camera.position.distanceTo(controls.target) : 30;
  const view = writeView({eye: camera.position, at: camera.position.clone().addScaledVector(camera.getWorldDirection(new THREE.Vector3()), ahead),
    fov: postcardFov(camera.fov, camera.aspect), hour: hour % 24, weather: curWeather});
  const centre = publicCentre(bundle.place);
  const moved = centre && (centre.E !== bundle.place.E || centre.N !== bundle.place.N);
  const open = !linked && {klasse, demo: isDemo && (demo?.id || 'brixen')};
  const live = isLiveSpot && centre && {E:centre.E, N:centre.N, name:pick(centre.name), auto:isAuto2050};
  const whole = !(open && (open.klasse || open.demo)) && !live;
  // Repack incoming models too. An older link may still contain private coordinates.
  const {packWorld, unpack} = await import('./teilen.js');
  const model = whole ? await packWorld(bundle, world.catalog) : '';
  const ideas = savedCustom.length ? encodeCustom(savedCustom) : '';
  const source = {...open, live, view:moved ? null : view, plan:model, ideas};
  const preview = {...source, plan:model ? await unpack(model) : null, ideas:ideas ? decodeCustom(ideas) : null};
  const link = async ({card, world:shared}) => cardHref({...source, ideas:shared.ideas ? ideas : '', post:await packCard(card)}, location.href);
  // Render the visible crop directly at print resolution, even on a phone.
  still(photoWidth, photoHeight, postcardFov, canvas => compose(canvas, {town: townName(), lang, link, whole, reply, visit, preview, moved,
    remember() { return keepForAnswer(reply, homeKey()); },
    url: postcardLink({...open, edited: linked || savedCustom.length, view}, location.href),
    onSent() { if (reply && (visit || reply === pending)) { answered(); pending = null; paintPost(); } }}));
}
// The card that came with the link, with its picture taken again in this world.
async function readPost() {
  const {received, postcardLink, photoWidth, photoHeight} = await import('./postkarte.js');
  if (!post.picture) {
    const copy = post.picture = document.createElement('canvas'); copy.width = photoWidth; copy.height = photoHeight;
    still(photoWidth, photoHeight, fov => post.fov || fov, canvas => copy.getContext('2d').drawImage(canvas, 0, 0));
  }
  received(post.picture, post, {lang, onClose: hint,
    url: postcardLink({klasse: !linked && klasse, demo: isDemo && (demo?.id || 'brixen'), edited: linked || savedCustom.length, view: params.get('bild')}, location.href)});
}
async function startPost(view) {
  if (post === 'broken') { toast(t('poBroken'), 12000); return; }
  if (post) { post.fov = view?.fov; paintPost(); await readPost(); return; }
  if (!localStorage.getItem('zk-post')) return;
  pending = (await import('./post.js')).waitingAnswer(homeKey()); paintPost();
}
function paintPost() {
  const card = post && post !== 'broken' ? post : pending, el = $('post');
  el.hidden = !card;
  if (card) {
    const from = card.from || card.town;
    el.innerHTML = post ? `<span>${esc(t('poFrom', {o: from}))}</span><button type="button" data-read>${esc(t('poRead'))}</button><button type="button" class="go" data-answer>${esc(t('poAnswer'))}</button>`
      : `<span>${esc(t('poTo', {o: from}))}</span><button type="button" data-drop>${esc(t('poDrop'))}</button><button type="button" class="go" data-answer>${esc(t('poWrite'))}</button>`;
    el.querySelector('[data-read]')?.addEventListener('click', readPost);
    el.querySelector('[data-answer]').onclick = () => writeCard(card);
    el.querySelector('[data-drop]')?.addEventListener('click', async () => { (await import('./post.js')).answered(); pending = null; paintPost(); });
  }
  if (sideRect) syncHead();
}

// Pictures for the exhibition (ausstellung.js): a place, the view of a postcard
// or, with neither, the whole town. Today and 2050 from exactly the same spot.
async function exhibit({place = null, view = null, both = true, width, height, spots = []}) {
  const [{postcardFov}, {writeView}] = await Promise.all([import('./postkarte.js'), import('./post.js')]);
  const pl = place && world.places.find(q => q.p.id === place);
  await setEra('future', true);
  if (view) showView(view);
  else {
    if (rig.mode !== 'orbit') setMode('orbit', {ms: 0});
    rig.flight = rig.blend = null; controls.autoRotate = false;
    const v = pl ? clearView(pl) : townView(spots.map(id => world.places.find(q => q.p.id === id)).filter(Boolean));
    camera.position.copy(v.p); controls.target.copy(v.t);
    // an invention that waits for something is shown while it happens
    const waits = pl?.p.motions?.find(m => m.when !== 'always' && pl.p.parts.some(q => q.moves.includes(m.id)))?.when;
    setWeather(['rain', 'snow'].includes(waits) ? waits : plan.setting.weather || 'sunny'); setTime(waits === 'night' ? 21.5 : 10.5, true);
  }
  const frames = async n => { sh.at = 0; shadowDirty = true; for (let i = 0; i < n; i++) await new Promise(r => requestAnimationFrame(r)); };
  const shoot = async () => {
    await frames(4);
    const copy = document.createElement('canvas'); copy.width = width; copy.height = height;
    still(width, height, view ? () => view.fov : postcardFov, canvas => copy.getContext('2d').drawImage(canvas, 0, 0));
    return new Promise(done => copy.toBlob(done, 'image/webp', .86));
  };
  const out = {future: await shoot(), today: null};
  out.view = writeView({eye: camera.position, at: controls.target, fov: view?.fov || postcardFov(camera.fov, camera.aspect, width / height), hour: hour % 24, weather: curWeather});
  // where the numbered places are in this picture, in parts of its width and height
  out.spots = spots.map(id => {
    const q = world.places.find(o => o.p.id === id), c = q?.copies[0]; if (!c) return null;
    const v = new THREE.Vector3(c.x, Math.min(q.top, world.H(c.x, c.z) + 14), c.z).project(camera);
    return v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 ? {id, x: (v.x + 1) / 2, y: (1 - v.y) / 2} : null;
  }).filter(Boolean);
  if (both && world.site) {
    await setEra('today', true);
    // the ground colours of today come from the aerial photo, if it answers in time
    await Promise.race([Promise.all([ensureOrthoCore(), orthoWideDone]), sleep(9000)]);
    out.today = await shoot();
    await setEra('future', true);
  }
  return out;
}
// the picture of a class world for the gallery, taken by the project team
async function galleryPicture() {
  const {postcardFov} = await import('./postkarte.js'), copy = document.createElement('canvas'); copy.width = 960; copy.height = 540;
  still(copy.width, copy.height, postcardFov, canvas => copy.getContext('2d').drawImage(canvas, 0, 0));
  return new Promise(done => copy.toBlob(done, 'image/webp', .82));
}
function photo() {
  const card2 = capture(src => postcard(src, {title: `${t('wGreetings')} ${site?.name || bundle.place?.name || plan.title}`, line: plan.title, stamp: new Date().toLocaleDateString(lang)}));
  card2.toBlob(b => {
    const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(b), download: `${plan.title.replace(/[^\p{L}\p{N}]+/gu, '-')}.png`});
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
  const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
}
// ---------- frame ----------
const sh = {c: new THREE.Vector3(1e9, 0, 0), span: 0, dir: new THREE.Vector3(), at: 0}, X = new THREE.Vector3(), Y = new THREE.Vector3(), foc = new THREE.Vector3();
// the shadow map is only drawn again when the view has moved on or the light has changed
function stepShadows(now) {
  const a = rig.shadowArea(), span = 90 * 1.3 ** Math.ceil(Math.log(a.span / 90) / Math.log(1.3) - .15), moved = Math.hypot(a.c.x - sh.c.x, a.c.z - sh.c.z);
  if (!shadowDirty && moved < span * .2 && (span === sh.span || (span < sh.span && span > sh.span * .55))) return;
  if (now - sh.at < (shadowDirty && !wave ? 60 : 150)) return;
  shadowDirty = false; sh.at = now; sh.c.copy(a.c); sh.span = span;
  const c = sun.shadow.camera, D = sun.userData.dir, texel = span * 2 / sun.shadow.mapSize.x;
  if (c.right !== span) { c.left = -span; c.right = span; c.top = span; c.bottom = -span; c.near = 10; c.far = 5200; c.updateProjectionMatrix(); }
  sun.shadow.normalBias = Math.min(1.4, .12 + texel * 1.1); sun.shadow.radius = 2.35;
  X.set(-D.z, 0, D.x).normalize(); Y.crossVectors(D, X); foc.copy(a.c); // whole pixels, so edges do not crawl
  const x = Math.round(foc.dot(X) / texel) * texel, y = Math.round(foc.dot(Y) / texel) * texel, z = foc.dot(D);
  foc.copy(X).multiplyScalar(x).addScaledVector(Y, y).addScaledVector(D, z);
  sun.target.position.copy(foc); sun.position.copy(foc).addScaledVector(D, 2600);
  picture.renderer.shadowMap.needsUpdate = true;
}
let last = performance.now(), mapAt = 0, sndAt = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const raw = now - last, dt = Math.min(.1, raw / 1000); last = now;
  if (timeTween) { const k = Math.min(1, (now - timeTween.start) / timeTween.ms), e = k * k * (3 - 2 * k); applyTime(timeTween.from + (timeTween.to - timeTween.from) * e); if (k >= 1) { hour = timeTween.to % 24; timeTween = null; } }
  else if (dayCycle) { const nh = (hour + dt * .85) % 24; applyTime(nh); $('time').value = Math.max(5, Math.min(23, nh)); }
  if (Math.abs(snowCur - snowTarget) > .002) { snowCur += (snowTarget - snowCur) * Math.min(1, dt * 3.5); if (Math.abs(snowCur - snowTarget) < .004) snowCur = snowTarget; world.setSnow?.(snowCur); }
  if (buildRing?.visible) { const s = 1 + Math.sin(now * .006) * .12; buildRing.scale.set(s, 1, s); }
  if (recorder.active) { const sec = recorder.elapsedSec(), mm = Math.floor(sec / 60), ss = String(sec % 60).padStart(2, '0'); $('recBadge').querySelector('b').textContent = `REC ${mm}:${ss}`; }
  stepWave(now);
  heute?.step(now, era === 'today' && !wave && !compareOn && !intro);
  world.stepFuture?.(6);
  rig.step(dt, now);
  world.update(dt, now / 1000, camera.position, picture.T.detail);
  if (world.stale()) shadowDirty = true;
  stepShadows(now);
  sky.position.copy(camera.position); sky.userData.u.uTime.value = now / 1000;
  if (weather?.visible) { weather.material.uniforms.uTime.value = now / 1000; weather.material.uniforms.uEye.value.copy(camera.position); }
  camera.updateMatrixWorld();
  renderView();
  picture.watch(raw, intro || Boolean(wave) || now < 4000);
  placeMarkers(); placeHorizon(); stepBubble();
  if (mini && !$('mini').hidden && now - mapAt > 90) {
    mapAt = now; const p = rig.mode === 'orbit' ? controls.target : rig.pos || camera.position, d = rig.mode === 'orbit' ? camera.position.distanceTo(controls.target) : 0, yaw = rig.mode === 'orbit' ? Math.atan2(camera.position.x - p.x, camera.position.z - p.z) : rig.yaw;
    mini.draw(p.x, p.z, yaw, era === 'today' ? (heute?.items || []).map(q => ({x: q.x, z: q.z, c: q.k.c, on: heute.seen.has(q.visitId)})) : world.places.map(q => ({x: q.copies[0].x, z: q.copies[0].z, c: THEME_COLOR[q.p.theme], on: found.has(q.p.id)})), rig.mode === 'orbit' ? Math.max(260, Math.min(900, d * .8)) : rig.mode === 'fly' ? 420 : 210);
  }
  if (sound.on && now - sndAt > 400) { sndAt = now; const p = camera.position; let rv = 1e9; for (const w of site?.waterways || []) if (w.k === 'river') for (let i = 0; i < w.p.length; i += 4) rv = Math.min(rv, Math.hypot(w.p[i] - p.x, w.p[i + 1] - p.z)); for (const q of world.river || []) if (q.x !== undefined) rv = Math.min(rv, Math.hypot(q.x - p.x, q.z - p.z)); sound.update(Math.max(0, rig.altitude()), rv, rig.mode === 'orbit' ? 0 : rig.speed || 0, L.night); }
}

main().catch(e => {
  console.error(e);
  const box = $('loading') || document.body.appendChild(document.createElement('div'));
  box.innerHTML = `<p class="err">${esc(e.message)}</p><a class="btn" href="suedtirol.html">${esc(t('wBackMap'))}</a>`;
});
