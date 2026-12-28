// Interactive 3D atlas, for South Tyrol (suedtirol.html) and North Tyrol (tirol.html,
// `data-land` on the page says which): orbit the whole land in real WebGL 3D,
// filter all 116 municipalities in German, Italian and Ladin, jump into all 116 curated 2050 worlds
// (100% of South Tyrol across all 8 districts) or one of the 21 of North Tyrol, or click any spot for a live 3D view or class project.
import {t, pick, lang, applyTexts, langSwitch} from './texts.js';
import {loadDem, drawMap, describe, nearestTown} from './terrain.js';
import {fetchSchools, orthoUrl} from './geo.js';
import {REGIONS, covered} from './region.js';
import {DEMOS, DISTRICTS, districtsOf, loadGemeinden, townLabel} from './orte.js';
import {createSouthTyrol3D} from './suedtirol-3d.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

const land = REGIONS[document.documentElement.dataset.land] || REGIONS.suedtirol, districts = districtsOf(land.id);
const demos = Object.fromEntries(Object.entries(DEMOS).filter(([, d]) => districts.some(([k]) => k === d.g)));
let dem = null, map3d = null, map2d = null, marker = null, exact = null, photoBox = null, schoolList = [];
let munis = [], district = '', demoDistrict = '', pickedName = '', pickedSchool = '', pickedDemo = null, pickedMuni = null;

langSwitch($('langs'), () => { applyTexts(); paintDemoDistricts(); paintDemos(); paintDistricts(); paintTowns(); paintPicked(); map3d?.refreshLabels(); });
applyTexts();

function paintDemoDistricts() {
  const el = $('demoDistricts'); if (!el) return;
  const all = Object.values(demos);
  if (el.hidden = all.length < 9) return;
  el.innerHTML = `<button type="button" data-g="" aria-pressed="${!demoDistrict}">${esc(t('wAll'))} (${all.length})</button>` +
    districts.map(([k, v]) => {
      const n = all.filter(d => d.g === k).length;
      return `<button type="button" data-g="${k}" aria-pressed="${demoDistrict === k}">${esc(pick(v))} <small>${n}</small></button>`;
    }).join('');
}
$('demoDistricts')?.addEventListener('click', e => {
  const b = e.target.closest('button[data-g]'); if (!b) return;
  demoDistrict = b.dataset.g;
  paintDemoDistricts(); paintDemos();
});

function paintDemos() {
  const list = Object.values(demos).filter(d => !demoDistrict || d.g === demoDistrict);
  $('demos').innerHTML = list.map(d => `
    <a class="demo-card" href="welt.html?ort=${d.id}">
      <span class="ic">${d.icon}</span>
      <div>
        <b>${esc(pick(d.name))} 2050</b>
        <span>${esc(pick(d.tagline))}</span>
      </div>
      <em class="arrow">→</em>
    </a>`).join('');
}

function paintDistricts() {
  $('districts').innerHTML = `<button type="button" data-g="" aria-pressed="${!district}">${esc(t('wAll'))} (${munis.length || (land.id === 'tirol' ? 244 : 116)})</button>` +
    districts.map(([k, v]) => {
      const n = munis.filter(m => m.g === k).length;
      return `<button type="button" data-g="${k}" aria-pressed="${district === k}">${esc(pick(v))}${n ? ` <small>${n}</small>` : ''}</button>`;
    }).join('');
}
$('districts').addEventListener('click', e => {
  const b = e.target.closest('button[data-g]'); if (!b) return;
  district = b.dataset.g;
  paintDistricts(); paintTowns();
});

function filteredMunis() {
  const q = ($('filter').value || '').trim().toLowerCase();
  return munis.filter(m => {
    if (district && m.g !== district) return false;
    if (!q) return true;
    const dg = DISTRICTS[m.g] || {};
    return `${m.de} ${m.it} ${m.lld || ''} ${dg.de || ''} ${dg.it || ''}`.toLowerCase().includes(q);
  });
}

function paintTowns() {
  const list = filteredMunis();
  $('muniCount').textContent = list.length;
  map3d?.setFilter((district || $('filter').value.trim()) ? new Set(list.map(m => m.id)) : null);
  $('towns').innerHTML = list.map(m => {
    const active = exact && Math.hypot(m.E - exact.E, m.N - exact.N) < 400;
    const lbl = townLabel(m, lang);
    const sub = m.lld && !lbl.includes(m.lld) ? `${m.it} · ${m.lld}` : (lang === 'de' && m.it !== m.de ? m.it : lang === 'it' && m.de !== m.it ? m.de : pick(DISTRICTS[m.g]));
    return `<button type="button" class="muni ${m.demo ? 'has-demo' : ''}" data-id="${m.id}" aria-pressed="${active}">
      <b>${m.demo ? '✨ ' : ''}${esc(lbl)}</b>
      <span>${esc(sub || '')} · ${m.el} m</span>
    </button>`;
  }).join('');
}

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
});
$('flightBtn').onclick = () => {
  const on = map3d?.toggleFlight(() => $('flightBtn').setAttribute('aria-pressed', 'false'));
  $('flightBtn').setAttribute('aria-pressed', String(Boolean(on)));
};

function selectPoint(E, N, muni = null, {fly = false, scroll = false, deferPhoto = false} = {}) {
  if (!covered(E, N)) return;
  exact = {E, N};
  if (!muni && munis.length) {
    let best = null, bd = 2600;
    for (const m of munis) { const d = Math.hypot(m.E - E, m.N - N); if (d < bd) { bd = d; best = m; } }
    muni = best;
  }
  pickedMuni = muni;
  pickedDemo = muni?.demo || Object.values(DEMOS).find(d => Math.hypot(d.E - E, d.N - N) < 960)?.id || null;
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
  if (deferPhoto) {
    $('picked').hidden = false;
    const snap = exact;
    setTimeout(() => { if (exact === snap) showPhoto(true); }, 350);
  } else showPhoto(true);
  paintTowns();
  paintPicked();
  if (scroll) $('picked').scrollIntoView({behavior: 'smooth', block: 'nearest'});
}

const PHOTO_HALF = 900;
function showPhoto(newArea) {
  if (!exact) return;
  $('picked').hidden = false;
  if (newArea || !photoBox) {
    photoBox = {E0: exact.E - PHOTO_HALF, N0: exact.N - PHOTO_HALF, E1: exact.E + PHOTO_HALF, N1: exact.N + PHOTO_HALF};
    $('photo').src = orthoUrl(photoBox, 720);
    schoolList = [];
    paintSchools();
    const box = photoBox;
    fetchSchools(exact.E, exact.N, PHOTO_HALF).then(list => { if (box === photoBox) { schoolList = list; paintSchools(); } }).catch(() => {});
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
  $('schoolPins').innerHTML = schoolList.map((s, i) => `<button type="button" class="sp" data-i="${i}" style="${at(s)}" title="${esc(s.name)}"></button>`).join('');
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
  if (e.target.closest('.sp') || !photoBox) return;
  const r = $('photo').getBoundingClientRect(), f = (e.clientX - r.left) / r.width, g = (e.clientY - r.top) / r.height;
  exact = {E: photoBox.E0 + f * (photoBox.E1 - photoBox.E0), N: photoBox.N1 - g * (photoBox.N1 - photoBox.N0)};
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
    $('where').textContent = `${titleBase} · ${meta} · ${t('st3dHint')}`;
    $('pickMeta').textContent = `${meta} · UTM ${E}, ${N}`;
  }
  const q = new URLSearchParams({E: String(E), N: String(N), name: titleBase});
  if (pickedSchool) q.set('school', pickedSchool);
  const qAuto = new URLSearchParams(q); qAuto.set('auto', '1');
  $('goExplore').href = `welt.html?${q}`;
  $('goAuto').href = `welt.html?${qAuto}`;
  $('goPlan').href = `lehrer.html?${q}`;
  const demoBtn = $('goDemo'), autoBtn = $('goAuto');
  if (pickedDemo && DEMOS[pickedDemo]) {
    demoBtn.hidden = false;
    autoBtn.hidden = true;
    demoBtn.href = `welt.html?ort=${pickedDemo}`;
    demoBtn.querySelector('span').textContent = `${pick(DEMOS[pickedDemo].name)} 2050`;
  } else {
    demoBtn.hidden = true;
    autoBtn.hidden = false;
  }
}

paintDemoDistricts();
paintDemos();

(async () => {
  const [d, list] = await Promise.all([loadDem({withInside: true, region: land.id}), loadGemeinden(land.id)]);
  dem = d; munis = list;
  paintDistricts();
  try {
    map3d = createSouthTyrol3D({
      container: $('map3d'),
      dem,
      demos,
      towns: munis,
      getLang: () => lang,
      onPick: (E, N, tw) => selectPoint(E, N, tw ? (munis.find(m => m.id === tw.id || m.demo === tw.demo) || tw) : null),
    });
    map3d.refreshLabels();
  } catch {
    // Graceful 2D hillshade fallback if WebGL2 is unavailable
    const cv = $('map2d');
    cv.hidden = false;
    $('resetCam').hidden = true;
    map2d = drawMap(cv, dem);
    map2d.draw(marker);
    cv.addEventListener('click', e => {
      const g = map2d.toGrid(e);
      selectPoint(dem.west + g.col * dem.step, dem.north - g.row * dem.step);
    });
  }
  // Pre-select the capital so actions are ready immediately; defer off-screen Bozen photo & school lookup until relief is painted
  const bz = munis.find(m => m.demo === (land.id === 'tirol' ? 'innsbruck' : 'bozen')) || munis[0];
  if (bz) selectPoint(bz.E, bz.N, bz, {fly: false, deferPhoto: true});
  else paintTowns();
})();
