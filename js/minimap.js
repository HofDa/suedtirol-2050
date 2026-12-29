// The town drawn flat from its real map: the little map in the 3D world, and the
// map pupils and teachers point at. No three.js here, the questionnaire uses it too.

export function drawSite(site, k = .5) {
  const N = Math.round(site.half * 2 * k), big = Object.assign(document.createElement('canvas'), {width: N, height: N}), g = big.getContext('2d');
  const off = site.half;
  const trace = (path, p) => {
    path.moveTo((p[0] + off) * k, (p[1] + off) * k);
    for (let i = 2; i < p.length; i += 2) path.lineTo((p[i] + off) * k, (p[i + 1] + off) * k);
  };
  // Closing a subpath can rescan everything drawn so far. Close rings in
  // short batches, then fill the whole style once to preserve even-odd holes.
  const fillGroup = (list, color) => {
    if (!list.length) return;
    const path = new Path2D();
    let batch = new Path2D(), coords = 0;
    const ring = r => {
      trace(batch, r); batch.closePath();
      coords += r.length;
      if (coords >= 512) { path.addPath(batch); batch = new Path2D(); coords = 0; }
    };
    for (const shape of list) {
      if (shape.rings) shape.rings.forEach(ring);
      else { ring(shape.p); shape.holes?.forEach(ring); }
    }
    if (coords) path.addPath(batch);
    g.fillStyle = color; g.fill(path, 'evenodd');
  };
  g.fillStyle = '#d5e6bd'; g.fillRect(0, 0, N, N);
  const A = {forest: '#9cc08a', scrub: '#b3cd99', orchard: '#c0d79d', vineyard: '#cbd99b', park: '#bcdc9c', pitch: '#a9d08d', parking: '#dcdad4', square: '#efe4cc', residential: '#e2e8cf', industrial: '#dddcd4', commercial: '#e3ded2', water: '#8cc6dd', pool: '#8cc6dd'};
  // Batch areas, water, roads, and buildings by style so 10,000+ shapes draw in ~25 canvas calls
  const areaBy = new Map();
  for (const a of site.areas) { const c = A[a.k]; if (!c) continue; let l = areaBy.get(c); if (!l) areaBy.set(c, l = []); l.push(a); }
  for (const [c, list] of areaBy) fillGroup(list, c);
  fillGroup(site.water, '#74b9d6');
  g.lineJoin = g.lineCap = 'round';
  const strokeGroup = (items, getKey, fn) => {
    const by = new Map();
    for (const it of items) { const key = getKey(it); let l = by.get(key); if (!l) by.set(key, l = []); l.push(it); }
    for (const [, list] of by) { const [w, c] = fn(list[0]); g.beginPath(); for (const it of list) trace(g, it.p); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
  };
  strokeGroup(site.waterways, w => w.k === 'river' ? 1 : 0, w => [w.k === 'river' ? 8 : 1.5, '#74b9d6']);
  if (site.rails.length) { g.beginPath(); for (const r of site.rails) trace(g, r.p); g.lineWidth = 1.2; g.strokeStyle = '#8b8f95'; g.stroke(); }
  const RW = {motorway: 6, trunk: 5, primary: 4.5, secondary: 4, tertiary: 3.6, foot: .9, track: .9, cycle: 1.2, service: 1.6};
  const roadStyle = r => [RW[r.c] || 2.8, r.c === 'motorway' ? '#f3b562' : r.c === 'foot' || r.c === 'track' || r.c === 'cycle' ? '#f6f1e2' : '#ffffff'];
  strokeGroup(site.roads, r => roadStyle(r).join('|'), roadStyle);
  const bNorm = [], bCh = [];
  for (const b of site.buildings) (b.k === 'church' || b.k === 'cathedral' ? bCh : bNorm).push(b);
  fillGroup(bNorm, '#c9a08a');
  fillGroup(bCh, '#a9654f');
  return big;
}

// ---------- the little map in the 3D world ----------
export class MiniMap {
  constructor(canvas, site) {
    this.cv = canvas; this.half = site.half; this.k = .5; this.size = 0; this._last = '';
    this.big = drawSite(site, this.k); this.N = this.big.width;
    this.g = canvas.getContext('2d');
  }
  resize() { this.size = 0; this._last = ''; }
  // x, z: where you are; yaw: where you look; dots: [{x, z, c, on}]
  draw(x, z, yaw, dots, span = 330) {
    const cv = this.cv;
    if (!this.size) { const w = cv.clientWidth; if (!w) return; this.size = Math.round(w * Math.min(2, devicePixelRatio)); }
    const s = this.size;
    const sig = `${Math.round(x)}|${Math.round(z)}|${(yaw * 30) | 0}|${Math.round(span)}|${dots.length}|${dots.reduce((n, d) => n + (d.on ? 1 : 0), 0)}|${s}`;
    if (sig === this._last) return;
    this._last = sig;
    if (cv.width !== s) cv.width = cv.height = s;
    const g = this.g, k = s / (span * 2), q = v => (v + this.half) * this.k; this.view = {x, z, span};
    g.fillStyle = '#c9dab4'; g.fillRect(0, 0, s, s); g.imageSmoothingQuality = 'high';
    g.drawImage(this.big, q(x - span), q(z - span), span * 2 * this.k, span * 2 * this.k, 0, 0, s, s);
    for (const d of dots) { const px = (d.x - x + span) * k, py = (d.z - z + span) * k; if (px < -9 || py < -9 || px > s + 9 || py > s + 9) continue; g.beginPath(); g.arc(px, py, s * .024, 0, 7); g.fillStyle = d.on ? 'rgba(255,255,255,.75)' : d.c; g.fill(); g.lineWidth = s * .011; g.strokeStyle = d.on ? d.c : '#fff'; g.stroke(); }
    g.save(); g.translate(s / 2, s / 2); g.rotate(-yaw); g.beginPath(); g.moveTo(0, -s * .30); g.arc(0, 0, s * .30, -Math.PI / 2 - .42, -Math.PI / 2 + .42); g.lineTo(0, 0); g.fillStyle = 'rgba(47,125,85,.20)'; g.fill();
    g.beginPath(); g.moveTo(0, -s * .062); g.lineTo(s * .043, s * .046); g.lineTo(0, s * .022); g.lineTo(-s * .043, s * .046); g.closePath(); g.fillStyle = '#1d3b30'; g.strokeStyle = '#fff'; g.lineWidth = s * .014; g.stroke(); g.fill(); g.restore();
  }
  at(e) { const b = this.cv.getBoundingClientRect(), v = this.view; return {x: v.x + ((e.clientX - b.left) / b.width * 2 - 1) * v.span, z: v.z + ((e.clientY - b.top) / b.height * 2 - 1) * v.span}; }
}
