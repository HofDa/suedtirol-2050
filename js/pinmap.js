// A map to point at: pupils mark the spot an answer is about, teachers see all
// marks of the class. Drawn from the class's own map data, no outside service.
import {drawSite} from './minimap.js';
import {catalog, whatIsAt} from './geo.js';
import {t, lang} from './texts.js';
import {kindOf, walkStart} from './aufgaben.js';
import {drawSign} from './zeichen.js';

const FONT = '"Ort Null", "Atkinson Next", system-ui, sans-serif';
const LABEL = { // catalogue labels (English) in German and Italian
  'car park': ['Parkplatz', 'parcheggio'], park: ['Park', 'parco'], 'sports field': ['Sportplatz', 'campo sportivo'], playground: ['Spielplatz', 'parco giochi'], square: ['Platz', 'piazza'], meadow: ['Wiese', 'prato'],
  'apple orchard': ['Apfelwiese', 'meleto'], vineyard: ['Weinberg', 'vigneto'], field: ['Feld', 'campo'], cemetery: ['Friedhof', 'cimitero'], 'building site': ['Baustelle', 'cantiere'], 'unused land': ['ungenutzte Fläche', 'area inutilizzata'],
  'school grounds': ['Schulgelände', 'area scolastica'], gardens: ['Gärten', 'giardini'], lawn: ['Rasen', 'prato'], 'swimming pool': ['Schwimmbad', 'piscina'], 'industrial area': ['Gewerbegebiet', 'zona produttiva'], forest: ['Wald', 'bosco'], greenhouses: ['Gewächshäuser', 'serre'],
  'hospital grounds': ['Krankenhausgelände', 'area ospedaliera'], wetland: ['Feuchtgebiet', 'zona umida'], church: ['Kirche', 'chiesa'], school: ['Schule', 'scuola'], kindergarten: ['Kindergarten', 'scuola dell’infanzia'], 'town hall': ['Rathaus', 'municipio'], library: ['Bibliothek', 'biblioteca'],
  'market place': ['Marktplatz', 'piazza del mercato'], 'railway station': ['Bahnhof', 'stazione'], 'cable car station': ['Seilbahnstation', 'stazione della funivia'], museum: ['Museum', 'museo'], castle: ['Schloss', 'castello'], fountain: ['Brunnen', 'fontana'], 'youth centre': ['Jugendzentrum', 'centro giovani'],
  river: ['Fluss', 'fiume'], stream: ['Bach', 'torrente'], canal: ['Kanal', 'canale'], street: ['Straße', 'strada'],
};
// a short readable name for what lies at a spot
export function spotName(o) {
  if (!o) return t('kPinSpot');
  if (o.name) return o.name;
  if (o.label === 'spot') return t('kPinNear', {b: o.near});
  const l = LABEL[o.label], word = lang === 'en' || !l ? o.label : l[lang === 'it' ? 1 : 0];
  return o.near ? t('kPinAt', {a: word, b: o.near}) : word;
}

export class PinMap {
  // onTap(x, z, pin): where the map was tapped, and the pin under the finger if any
  constructor(canvas, site, {onTap = null, span = 520} = {}) {
    this.cv = canvas; this.site = site; this.cat = catalog(site); this.onTap = onTap;
    this.k = .75; this.big = drawSite(site, this.k); this.g = canvas.getContext('2d');
    this.view = {x: 0, z: 0, span}; this.pins = [];
    this.names = [];
    for (const o of this.cat) if (o.name && (o.kind === 'landmark' || o.kind === 'quarter' || o.kind === 'street' || o.kind === 'water' || o.area === 'square' || o.area === 'park')) this.names.push({n: o.name.length > 26 ? o.name.slice(0, 25) + '…' : o.name, x: o.x, z: o.z, k: o.kind, s: o.spot !== undefined, w: {quarter: 0, landmark: 1, area: 2, street: 3, water: 2}[o.kind]});
    this.names.sort((a, b) => a.w - b.w);
    this.icons = (site.spots || []).map(s => {
      const {e, c} = kindOf(s);
      return {x: s.x, z: s.z, e, c};
    });
    this.listen();
    this.ro = new ResizeObserver(() => this.draw()); this.ro.observe(canvas);
  }
  close() { this.ro.disconnect(); }
  at(x, z) { return whatIsAt(this.site, this.cat, x, z); }
  px(e) { const b = this.cv.getBoundingClientRect(); return {x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.width, h: b.height / b.width}; }
  // canvas fractions (of the width) to metres
  world(p) { const v = this.view; return {x: v.x + (p.x - .5) * 2 * v.span, z: v.z + (p.y - p.h / 2) * 2 * v.span}; }
  clamp() { const v = this.view, H = this.site.half; v.span = Math.max(130, Math.min(H, v.span)); v.x = Math.max(-H + v.span * .5, Math.min(H - v.span * .5, v.x)); v.z = Math.max(-H + v.span * .4, Math.min(H - v.span * .4, v.z)); }
  zoom(f, about = null) {
    const v = this.view, old = v.span; v.span *= f; this.clamp(); const r = v.span / old;
    if (about) { v.x = about.x + (v.x - about.x) * r; v.z = about.z + (v.z - about.z) * r; }
    this.clamp(); this.draw();
  }
  focus(x, z, span = this.view.span) { Object.assign(this.view, {x, z, span}); this.clamp(); this.draw(); }
  listen() {
    const down = new Map(), cv = this.cv; let moved = 0, gap = 0;
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); down.set(e.pointerId, this.px(e)); if (down.size === 1) moved = 0; gap = 0; });
    cv.addEventListener('pointermove', e => {
      const last = down.get(e.pointerId); if (!last) return;
      const now = this.px(e); down.set(e.pointerId, now);
      const W = cv.clientWidth; moved += Math.hypot(now.x - last.x, now.y - last.y) * W;
      if (down.size === 2) {
        const [a, b] = [...down.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mid = this.world({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, h: a.h});
        if (gap && d > .02) this.zoom(gap / d, mid); gap = d; moved = 99; return;
      }
      if (moved < 7) return;
      this.view.x -= (now.x - last.x) * 2 * this.view.span; this.view.z -= (now.y - last.y) * 2 * this.view.span; this.clamp(); this.draw();
    });
    const up = e => {
      const p = down.get(e.pointerId); down.delete(e.pointerId); gap = 0;
      if (!p || e.type !== 'pointerup' || moved >= 7 || down.size) return;
      const w = this.world(p), reach = this.view.span * .06;
      const pin = [...this.pins].reverse().find(q => Math.abs(q.x - w.x) < reach && w.z < q.z + reach * .3 && w.z > q.z - reach * 1.8) || null;
      const H = this.site.half; this.onTap?.(Math.round(Math.max(-H, Math.min(H, w.x))), Math.round(Math.max(-H, Math.min(H, w.z))), pin);
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); this.zoom(e.deltaY > 0 ? 1.18 : 1 / 1.18, this.world(this.px(e))); }, {passive: false});
    cv.tabIndex = 0;
    cv.addEventListener('keydown', e => {
      const s = this.view.span * .2, d = {ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s]}[e.key];
      if (d) { this.view.x += d[0]; this.view.z += d[1]; this.clamp(); this.draw(); }
      else if (e.key === '+') this.zoom(1 / 1.3); else if (e.key === '-') this.zoom(1.3);
      else if (e.key === 'Enter' || e.key === ' ') this.onTap?.(Math.round(this.view.x), Math.round(this.view.z), null); else return;
      e.preventDefault();
    });
  }
  draw() {
    const cv = this.cv, cw = cv.clientWidth, ch = cv.clientHeight; if (!cw) return;
    const r = Math.min(2, devicePixelRatio || 1), W = Math.round(cw * r), H = Math.round(ch * r);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = this.g, v = this.view, k = W / (v.span * 2), X = x => (x - v.x) * k + W / 2, Z = z => (z - v.z) * k + H / 2, q = m => (m + this.site.half) * this.k;
    g.fillStyle = '#d5e6bd'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high';
    const w = W / k, h = H / k; g.drawImage(this.big, q(v.x - w / 2), q(v.z - h / 2), w * this.k, h * this.k, 0, 0, W, H);
    // names, the most useful first, never on top of each other
    const boxes = []; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const label = (n, x, y, size, color, weight = 700) => {
      g.font = `${weight} ${size}px ${FONT}`; const tw = g.measureText(n).width / 2 + 4 * r, th = size * .75;
      if (x - tw < 0 || x + tw > W || y < th || y > H - th || boxes.some(b => Math.abs(b.x - x) < b.w + tw && Math.abs(b.y - y) < b.h + th)) return;
      boxes.push({x, y, w: tw, h: th}); g.lineWidth = 3.5 * r; g.strokeStyle = 'rgba(255,255,255,.92)'; g.strokeText(n, x, y); g.fillStyle = color; g.fillText(n, x, y);
    };
    const start = walkStart(this.site);
    g.beginPath(); g.arc(X(0), Z(0), 13 * r, 0, 7); g.fillStyle = '#1b2a2b'; g.fill(); g.fillStyle = '#fff'; drawSign(g, start.icon, X(0), Z(0), 15 * r); boxes.push({x: X(0), y: Z(0), w: 14 * r, h: 14 * r});
    label(start.label, X(0), Z(0) + 24 * r, 13 * r, '#1b2a2b', 700);
    // protected trees and historic places, the best first
    for (const o of this.icons) { const x = X(o.x), y = Z(o.z), s = 11 * r; if (x < s || x > W - s || y < s || y > H - s || boxes.some(b => Math.abs(b.x - x) < b.w + s && Math.abs(b.y - y) < b.h + s)) continue; boxes.push({x, y, w: s, h: s}); g.beginPath(); g.arc(x, y, s, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.5 * r; g.strokeStyle = o.c; g.stroke(); g.fillStyle = o.c; drawSign(g, o.e, x, y, 12.5 * r); }
    for (const o of this.names) if (o.k !== 'street' || v.span < 700) label(o.n, X(o.x), Z(o.z) + (o.s ? 20 * r : 0), (o.k === 'quarter' ? 14 : 11.5) * r, o.k === 'water' ? '#1f6d95' : o.k === 'street' ? '#5d5348' : '#1b2a2b', o.k === 'quarter' ? 700 : 600);
    for (const p of this.pins) {
      const x = X(p.x), y = Z(p.z), s = (p.on ? 19 : 15) * r; if (x < -s || x > W + s || y < -s || y > H + 3 * s) continue;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - s * .55, y - s * 1.15); g.lineTo(x + s * .55, y - s * 1.15); g.closePath(); g.fillStyle = p.c || '#c8321f'; g.fill();
      g.beginPath(); g.arc(x, y - s * 1.7, s, 0, 7); g.fill(); g.lineWidth = 2.5 * r; g.strokeStyle = '#fff'; g.stroke();
      g.fillStyle = '#fff'; if (p.mark) { g.font = `700 ${s * 1.1}px ${FONT}`; g.fillText(p.mark, x, y - s * 1.66); } else { g.beginPath(); g.arc(x, y - s * 1.7, s * .3, 0, 7); g.fill(); }
    }
  }
}
