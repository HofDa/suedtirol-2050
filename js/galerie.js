// The gallery: a map of South Tyrol with a number for every place that takes
// part, and next to it the worlds of its classes.
import {t, lang, applyTexts, langSwitch} from './texts.js';
import './texts-klasse.js';
import {loadDem} from './terrain.js';
import {loadWorlds, byPlace, apart, worldCard} from './klassenwelten.js';

const $ = id => document.getElementById(id);
const TOWNS = {Bozen: 'Bolzano', Meran: 'Merano', Brixen: 'Bressanone', Bruneck: 'Brunico', Sterzing: 'Vipiteno', Schlanders: 'Silandro', Neumarkt: 'Egna', Innichen: 'San Candido', Mals: 'Malles'};
const smooth = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
let groups = [], dem = null, box = null, failed = false;

langSwitch($('langs'), () => { applyTexts(); paint(); });
applyTexts();

function paint() {
  document.title = `${t('appName')} · ${t('wClassWorlds')}`;
  $('worlds').hidden = !groups.length; $('none').hidden = Boolean(groups.length); $('lead').hidden = $('foot').hidden = !groups.length;
  $('noneText').textContent = t(failed ? 'gFailed' : 'gNone');
  $('list').innerHTML = groups.map((g, i) => `<section class="g-place" id="ort-${i + 1}" data-i="${i}" tabindex="-1"><h2><i class="g-no">${i + 1}</i>${esc(g.town)}</h2>${g.worlds.map(w => worldCard(w, t)).join('')}</section>`).join('');
  $('pins').innerHTML = groups.map((g, i) => Number.isFinite(g.E) ? `<a class="g-no" href="#ort-${i + 1}" data-i="${i}" aria-label="${esc(g.town)}">${i + 1}</a>` : '').join('');
  place();
}
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

// The province in four height bands with a little shade, cut out along its border.
const BAND = [[700, [150, 194, 137]], [1500, [186, 209, 153]], [2300, [214, 207, 172]], [9999, [238, 236, 228]]];
function drawProvince(canvas, d) {
  const W = d.width, H = d.height, on = (c, r) => c >= 0 && r >= 0 && c < W && r < H && d.inside[r * W + c];
  let c0 = W, c1 = 0, r0 = H, r1 = 0;
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (d.inside[r * W + c]) { c0 = Math.min(c0, c); c1 = Math.max(c1, c); r0 = Math.min(r0, r); r1 = Math.max(r1, r); }
  c0 -= 6; r0 -= 6; c1 += 6; r1 += 6;
  const w = c1 - c0 + 1, h = r1 - r0 + 1, g = canvas.getContext('2d'); canvas.width = w; canvas.height = h;
  const img = g.createImageData(w, h);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    if (!on(c, r)) continue;
    const i = r * W + c, o = ((r - r0) * w + c - c0) * 4, z = d.h[i], border = !on(c - 1, r) || !on(c + 1, r) || !on(c, r - 1) || !on(c, r + 1);
    const slope = (d.h[Math.min(H - 1, r + 1) * W + c] - d.h[Math.max(0, r - 1) * W + c]) + (d.h[i + 1] - d.h[i - 1]);
    const k = slope < -160 ? .9 : slope > 220 ? 1.045 : 1, col = border ? [92, 112, 104] : BAND.find(b => z < b[0])[1];
    for (let q = 0; q < 3; q++) img.data[o + q] = Math.min(255, col[q] * (border ? 1 : k));
    img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return {c0, r0, w, h};
}
const spot = (col, row, size) => ({x: (col - box.c0) / box.w * size.width, y: (row - box.r0) / box.h * size.height});

// numbers and names sit on the drawn map, so they follow its size
function place() {
  if (!box) return;
  const size = $('map').getBoundingClientRect(), pins = [...$('pins').children]; if (!size.width) return;
  const real = pins.map(a => { const g = groups[a.dataset.i]; return spot((g.E - dem.west) / dem.step, (dem.north - g.N) / dem.step, size); }), at = apart(real, 34, size.width, size.height);
  pins.forEach((a, i) => { a.style.transform = `translate(${at[i].x}px, ${at[i].y}px)`; });
  $('names').innerHTML = dem.labels.filter(l => l.kind === 'town' && TOWNS[l.name]).map(l => {
    // the name stands on the side with more room, and gives way to a number
    const p = spot(l.col, l.row, size), name = lang === 'it' ? TOWNS[l.name] : l.name, long = name.length * 7.4 + 9, left = p.x + long > size.width, from = left ? p.x - long : p.x;
    if (at.some(q => q.x > from - 18 && q.x < from + long + 18 && Math.abs(q.y - p.y) < 25)) return '';
    return `<span class="${left ? 'left' : ''}" style="left: ${p.x}px; top: ${p.y}px">${esc(name)}</span>`;
  }).join('');
}
new ResizeObserver(place).observe($('mapBox'));

const mark = i => { for (const el of document.querySelectorAll('[data-i]')) el.classList.toggle('on', el.dataset.i === i); };
for (const [on, off] of [['pointerover', 'pointerleave'], ['focusin', 'focusout']]) {
  $('worlds').addEventListener(on, e => { const el = e.target.closest('[data-i]'); mark(el?.dataset.i); });
  $('worlds').addEventListener(off, () => mark());
}
$('pins').addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a) return;
  e.preventDefault(); const el = $('ort-' + (Number(a.dataset.i) + 1));
  el.scrollIntoView({block: 'start', behavior: smooth()}); el.focus({preventScroll: true}); mark(a.dataset.i);
});

try { groups = byPlace(await loadWorlds()); } catch { failed = true; }
paint();
if (groups.length) {
  try { dem = await loadDem({withInside: true}); box = drawProvince($('map'), dem); place(); }
  catch { $('mapBox').hidden = true; $('worlds').classList.add('no-map'); }
}
