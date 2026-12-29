import {sourcesHtml} from './quellen.js';
// The map and the list select the same town. Walk, project and example keep its centre.
import {findTowns, placeLinks} from './ortswahl.js';
import {officialSpots, chooseSpots} from './entdecken.js';
import {spotName, kindOf} from './aufgaben.js';
import {t, pick, lang, applyTexts, langSwitch} from './texts.js';
import {loadDem, drawMap, describe, nearestTown, inStudyArea} from './terrain.js';
import {fetchSchools, orthoUrl, inProvince} from './geo.js';
import {DEMOS, DISTRICTS, loadGemeinden, townLabel, shippedSite} from './orte.js';
import {createSouthTyrol3D} from './suedtirol-3d.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

let dem = null, map3d = null, map2d = null, marker = null, exact = null, photoBox = null, schoolList = [];
let munis = [], district = '', pickedName = '', pickedSchool = '', pickedDemo = null, pickedMuni = null;

langSwitch($('langs'), () => { applyTexts(); paintDistricts(); paintTowns(); paintPicked(); map3d?.refreshLabels(); paintSources(); });
applyTexts();
function paintSources() { $('sources').innerHTML = sourcesHtml(lang); }
paintSources();

function paintDistricts() {
  $('districts').innerHTML = `<button type="button" data-g="" aria-pressed="${!district}">${esc(t('wAll'))} (${munis.length || 116})</button>` +
    Object.entries(DISTRICTS).map(([k, v]) => {
      const n = munis.filter(m => m.g === k).length;
      return `<button type="button" data-g="${k}" aria-pressed="${district === k}">${esc(pick(v))}${n ? ` <small>${n}</small>` : ''}</button>`;
    }).join('');
}
$('districts').addEventListener('click', e => {
  const b = e.target.closest('button[data-g]'); if (!b) return;
  district = b.dataset.g;
  paintDistricts(); paintTowns();
  $('districts').querySelector('[data-g="' + district + '"]').focus({preventScroll:true});
});

function paintTowns() {
  const list = findTowns(munis, $('filter').value, district);
  $('muniCount').textContent = list.length;
  map3d?.setFilter((district || $('filter').value.trim()) ? new Set(list.map(m => m.id)) : null);
  $('towns').innerHTML = list.map(m => {
    const active = pickedMuni === m;
    const lbl = townLabel(m, lang);
    const sub = m.lld && !lbl.includes(m.lld) ? `${m.it} · ${m.lld}` : (lang === 'de' && m.it !== m.de ? m.it : lang === 'it' && m.de !== m.it ? m.de : pick(DISTRICTS[m.g]));
    return `<button type="button" class="muni" data-id="${m.id}" aria-pressed="${active}">
      <b>${esc(lbl)}</b>
      <span>${esc(sub || '')} · ${m.el} m</span>
    </button>`;
  }).join('') || `<p class="muted">${esc(t('noTown'))}</p>`;
}

$('filter').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.isComposing) $('towns').querySelector('button')?.click();
});
$('filter').addEventListener('input', paintTowns);
$('towns').addEventListener('click', e => {
  const b = e.target.closest('button[data-id]'); if (!b) return;
  const m = munis.find(x => x.id === b.dataset.id); if (!m) return;
  selectPoint(m.E, m.N, m, {fly: true, scroll: true});
});
$('resetCam').onclick = () => map3d?.reset();
$('layers').addEventListener('click', e => {
  const b = e.target.closest('button[data-layer]'); if (!b) return;
  $('layers').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  map3d?.setLayer(b.dataset.layer);
  $('layerNote').textContent = t($('layerNote').dataset.t = {photo: 'stPhotoNote', climate: 'stHeightNote', solar: 'stSolarNote'}[b.dataset.layer]);
});
$('flightBtn').onclick = () => {
  const on = map3d?.toggleFlight(() => $('flightBtn').setAttribute('aria-pressed', 'false'));
  $('flightBtn').setAttribute('aria-pressed', String(Boolean(on)));
};

function selectPoint(E, N, muni = null, {fly = false, scroll = true} = {}) {
  if (muni?.demo) ({E, N} = DEMOS[muni.demo]);
  if (!inProvince(E, N) || dem && !inStudyArea(dem, E, N)) { $('where').textContent = t('insideSouth'); return; }
  pickedDemo = muni?.demo || null;
  exact = {E, N};
  if (!muni && munis.length) {
    let best = null, bd = 2600;
    for (const m of munis) { const d = Math.hypot(m.E - E, m.N - N); if (d < bd) { bd = d; best = m; } }
    muni = best;
  }
  pickedMuni = muni;
  if (dem) {
    marker = {col: (E - dem.west) / dem.step, row: (dem.north - N) / dem.step};
    map2d?.draw(marker);
    map3d?.setMarker(E, N, fly);
  }
  if (muni) pickedName = townLabel(muni, lang);
  else if (dem && marker) {
    const nt = nearestTown(dem, marker.col, marker.row);
    pickedName = nt && nt.km < 3 ? nt.name : t('stSpot');
  } else pickedName = t('stSpot');
  pickedSchool = '';
  $('picked').hidden = false;
  photoBox = null; schoolList = [];
  if ($('adjust').open) showPhoto();
  paintTowns(); paintPicked();
  if (scroll) {
    $('pickTitle').focus({preventScroll: true});
    $('picked').scrollIntoView({block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }
}

$('adjust').ontoggle = () => { if ($('adjust').open && !photoBox) showPhoto(); };
$('photo').onerror = () => { $('photoFail').hidden = false; $('photo').hidden = true; };
$('photo').onload = () => { $('photoFail').hidden = true; $('photo').hidden = false; };

const PHOTO_HALF = 900;
function showPhoto() {
  if (!exact) return;
  $('picked').hidden = false;
  if (!photoBox) {
    photoBox = {E0: exact.E - PHOTO_HALF, N0: exact.N - PHOTO_HALF, E1: exact.E + PHOTO_HALF, N1: exact.N + PHOTO_HALF};
    $('photo').src = orthoUrl(photoBox, 720);
    schoolList = [];
    paintSchools();
    const box = photoBox;
    fetchSchools(exact.E, exact.N, PHOTO_HALF).then(list => { if (box === photoBox) { schoolList = list.filter(s => !dem || inStudyArea(dem, s.E, s.N)); paintSchools(); } }).catch(() => {});
  }
  paintPin();
}

function paintPin() {
  if (!exact || !photoBox) return;
  const f = (exact.E - photoBox.E0) / (photoBox.E1 - photoBox.E0), g = (photoBox.N1 - exact.N) / (photoBox.N1 - photoBox.N0);
  const pin = $('pin'); pin.hidden = f < 0 || f > 1 || g < 0 || g > 1;
  pin.style.left = f * 100 + '%'; pin.style.top = g * 100 + '%';
}

function paintSchools() {
  if (!photoBox) return;
  const at = s => `left:${(s.E - photoBox.E0) / (photoBox.E1 - photoBox.E0) * 100}%;top:${(photoBox.N1 - s.N) / (photoBox.N1 - photoBox.N0) * 100}%`;
  $('schoolPins').innerHTML = schoolList.map((s, i) => `<button type="button" class="sp" data-i="${i}" style="${at(s)}" title="${esc(s.name)}" aria-label="${esc(s.name)}"></button>`).join('');
  $('schools').innerHTML = schoolList.length
    ? `<span class="muted small">${esc(t('tSchoolsNear'))}:</span>` + schoolList.slice(0, 8).map((s, i) => `<button type="button" data-i="${i}" aria-pressed="${Math.hypot(s.E - exact.E, s.N - exact.N) < 8}">${s.kind === 'kindergarten' ? '🧸' : '🏫'} ${esc(s.name)}</button>`).join('')
    : '';
}

function pickSchool(i) {
  const s = schoolList[i]; if (!s) return;
  exact = {E: s.E, N: s.N}; pickedSchool = s.name;
  if (dem) { marker = {col: (exact.E - dem.west) / dem.step, row: (dem.north - exact.N) / dem.step}; map2d?.draw(marker); map3d?.setMarker(exact.E, exact.N, false); }
  paintPin(); paintSchools(); paintPicked();
}

$('schools').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) pickSchool(+b.dataset.i); });
$('schoolPins').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) { e.stopPropagation(); pickSchool(+b.dataset.i); } });
document.querySelector('.photobox').addEventListener('click', e => {
  if (e.target.closest('.sp') || !photoBox || $('photo').hidden || !$('photo').naturalWidth) return;
  const r = $('photo').getBoundingClientRect(), f = (e.clientX - r.left) / r.width, g = (e.clientY - r.top) / r.height;
  const E = photoBox.E0 + f * (photoBox.E1 - photoBox.E0), N = photoBox.N1 - g * (photoBox.N1 - photoBox.N0);
  if (dem && !inStudyArea(dem, E, N)) { $('pickMeta').textContent = t('insideSouth'); return; }
  exact = {E, N};
  pickedSchool = '';
  if (dem) { marker = {col: (exact.E - dem.west) / dem.step, row: (dem.north - exact.N) / dem.step}; map2d?.draw(marker); map3d?.setMarker(exact.E, exact.N, false); }
  paintPin(); paintSchools(); paintPicked();
});

function paintPicked() {
  if (!exact) return;
  const E = Math.round(exact.E), N = Math.round(exact.N);
  const titleBase = pickedMuni ? townLabel(pickedMuni, lang) : pickedName;
  $('pickTitle').textContent = pickedSchool ? `${titleBase} · ${pickedSchool}` : titleBase;
  if (dem && marker) {
    const d = describe(dem, marker.col, marker.row);
    const names = {valley: {de: 'Tal', it: 'valle', en: 'valley'}, slope: {de: 'Hang', it: 'pendio', en: 'slope'}, basin: {de: 'Talkessel', it: 'conca', en: 'basin'}, plateau: {de: 'Hochebene', it: 'altopiano', en: 'plateau'}};
    const distName = pickedMuni?.g ? ` · ${pick(DISTRICTS[pickedMuni.g])}` : '';
    const popStr = pickedMuni?.pop ? ` · ${pickedMuni.pop.toLocaleString(lang)} Einw.` : '';
    const meta = `📍 ≈ ${d.elevation} m · ${pick(names[d.terrain])}${distName}${lang === 'de' ? popStr : ''}`;
    $('where').textContent = `${titleBase} · ${meta} · ${t(map2d ? 'stMap2d' : 'st3dHint')}`;
    $('pickMeta').textContent = `${meta} · UTM ${E}, ${N}`;
  }
  const urls = placeLinks({E, N, name: titleBase, school: pickedSchool}, pickedDemo);
  $('goExplore').href = urls.today;
  $('goWalk').href = urls.walk;
  $('goPlan').href = urls.project;
  $('goDemo').href = urls.example;
  showLandmarks(exact);
}

// Sample the same data as the walk. No school or imagery requests until the
// teacher opens the fine adjustment. A late reply cannot replace another town.
async function showLandmarks(point) {
  const box = $('landmarks');
  box.hidden = true;
  try {
    const {E, N} = point, saved = await shippedSite(E, N, {reach: 1});
    const spots = saved?.spots || chooseSpots(await officialSpots(E, N), {});
    if (point !== exact || !spots.length) return;
    box.innerHTML = `<b>${esc(t('stStops'))}</b><ul>${spots.slice(0, 3).map(s =>
      `<li><span aria-hidden="true">${kindOf(s).e}</span> ${esc(spotName(s))}</li>`).join('')}</ul>`;
    box.hidden = false;
  } catch { /* the location and the links still work */ }
}

(async () => {
  const relief = loadDem({withInside: true}).catch(() => null);
  munis = await loadGemeinden();
  paintDistricts(); paintTowns();
  dem = await relief;
  if (!dem) { document.querySelector('.st-stage-card').hidden = true; return; }
  const cv = $('map2d');
  try {
    map3d = createSouthTyrol3D({
      container: $('map3d'),
      dem,
      demos: DEMOS,
      towns: munis,
      getLang: () => lang,
      onPick: (E, N, tw) => selectPoint(E, N, tw ? (munis.find(m => m.id === tw.id || m.demo === tw.demo) || tw) : null),
    });
    map3d.refreshLabels();
  } catch {
    // Graceful 2D hillshade fallback if WebGL2 is unavailable
    $('map3d').replaceChildren(cv);
    cv.hidden = false;
    document.querySelector('.st3d-bar').hidden = true;
    $('layerNote').hidden = true;
    $('map3d').classList.add('flat');
    $('where').textContent = t($('where').dataset.t = 'stMap2d');
    map2d = drawMap(cv, dem);
    map2d.draw(marker);
    cv.addEventListener('click', e => {
      const g = map2d.toGrid(e);
      selectPoint(dem.west + g.col * dem.step, dem.north - g.row * dem.step);
    });
  }
  paintTowns();
  if (exact) {
    marker = {col: (exact.E - dem.west) / dem.step, row: (dem.north - exact.N) / dem.step};
    map2d?.draw(marker); map3d?.setMarker(exact.E, exact.N, false); paintPicked();
  }
})();
