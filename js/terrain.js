// South Tyrol elevation model (200 m grid): loading, sampling,
// a hillshaded map for picking the school's location, and a short description
// of the landscape around a point that goes into Claude's request.

function decodeDem(buf, W, H) {
  const u8 = new Uint8Array(buf);
  if (u8.length >= 4 && u8[0] === 68 && u8[1] === 69 && u8[2] === 77 && u8[3] === 50) { // 'DEM2'
    const n = W * H, out = new Float32Array(n), lo = 4, hi = 4 + n;
    for (let r = 0; r < H; r++) {
      const ro = r * W;
      for (let c = 0; c < W; c++) {
        const i = ro + c;
        const zz = u8[lo + i] | (u8[hi + i] << 8);
        const diff = (zz >>> 1) ^ -(zz & 1);
        const a = c > 0 ? out[i - 1] : 0, b = r > 0 ? out[i - W] : 0, d = (c > 0 && r > 0) ? out[i - W - 1] : 0;
        out[i] = diff + ((c > 0 && r > 0) ? (a + b - d) : (c > 0 ? a : b));
      }
    }
    return out;
  }
  return Float32Array.from(new Int16Array(buf));
}
function decodeInside(buf, n) {
  const u8 = new Uint8Array(buf);
  if (u8.length >= 4 && u8[0] === 73 && u8[1] === 78 && u8[2] === 83 && u8[3] === 50) { // 'INS2'
    const out = new Uint8Array(n);
    for (let i = 0; i < n; i++) out[i] = (u8[4 + (i >>> 3)] >>> (i & 7)) & 1;
    return out;
  }
  return u8;
}

// The boundary can be checked on its own. Direct links to a school need
// only the 55 KiB mask, even when the 3D terrain comes from the live service.
let gridPromise, areaPromise, demPromise;
const grid = () => gridPromise ??= fetch('data/grid.json').then(r => r.json());
export function loadStudyArea() {
  return areaPromise ??= Promise.all([
    grid(), fetch('data/inside.bin').then(r => {
      if (!r.ok) throw Error('Missing study area');
      return r.arrayBuffer();
    }),
  ]).then(([meta, buf]) => ({...meta, inside: decodeInside(buf, meta.width * meta.height)}));
}
export async function loadDem({withInside = false} = {}) {
  demPromise ??= Promise.all([
    grid(), fetch('data/dem.bin').then(r => r.arrayBuffer()),
  ]).then(([meta, buf]) => ({...meta, h: decodeDem(buf, meta.width, meta.height)}));
  const [dem, area] = await Promise.all([demPromise, withInside ? loadStudyArea() : null]);
  return {...dem, inside: area?.inside ?? null};
}

// Use the provincial mask for clicks on the relief, including border valleys.
export function inStudyArea(d, E, N) {
  const c = Math.round((E - d.west) / d.step), r = Math.round((d.north - N) / d.step);
  return c >= 0 && c < d.width && r >= 0 && r < d.height && Boolean(d.inside?.[r * d.width + c]);
}

// bilinear height at fractional grid position (col east, row south)
export function sample(d, col, row) {
  const c = Math.max(0, Math.min(d.width - 1.001, col)), r = Math.max(0, Math.min(d.height - 1.001, row));
  const c0 = Math.floor(c), r0 = Math.floor(r), fc = c - c0, fr = r - r0, W = d.width;
  const a = d.h[r0 * W + c0], b = d.h[r0 * W + c0 + 1], e = d.h[(r0 + 1) * W + c0], f = d.h[(r0 + 1) * W + c0 + 1];
  return (a * (1 - fc) + b * fc) * (1 - fr) + (e * (1 - fc) + f * fc) * fr;
}

// Catmull-Rom sampling: smooth enough to upscale 200 m cells to a few metres
export function sampleSmooth(d, col, row) {
  const c0 = Math.floor(col), r0 = Math.floor(row), fc = col - c0, fr = row - r0;
  const cr = (p0, p1, p2, p3, x) => p1 + .5 * x * (p2 - p0 + x * (2 * p0 - 5 * p1 + 4 * p2 - p3 + x * (3 * (p1 - p2) + p3 - p0)));
  const W = d.width, H = d.height;
  const at = (c, r) => d.h[Math.max(0, Math.min(H - 1, r)) * W + Math.max(0, Math.min(W - 1, c))];
  const rows = [-1, 0, 1, 2].map(j => cr(at(c0 - 1, r0 + j), at(c0, r0 + j), at(c0 + 1, r0 + j), at(c0 + 2, r0 + j), fc));
  return cr(rows[0], rows[1], rows[2], rows[3], fr);
}

export function nearestTown(d, col, row) {
  let best = null, bd = Infinity;
  for (const l of d.labels) if (l.kind === 'town') {
    const dist = Math.hypot(l.col - col, l.row - row);
    if (dist < bd) { bd = dist; best = l; }
  }
  return best && {name: best.name, km: bd * d.step / 1000};
}

// Landscape around a point: terrain kind, valley direction, plain-English hint.
export function describe(d, col, row) {
  const e0 = sample(d, col, row);
  const dirs = 16, ring = [];
  for (let i = 0; i < dirs; i++) {
    const a = i / dirs * Math.PI * 2;
    let maxH = -Infinity;
    for (let s = 3; s <= 25; s++) maxH = Math.max(maxH, sample(d, col + Math.sin(a) * s, row - Math.cos(a) * s));
    ring.push(maxH);
  }
  const gx = (sample(d, col + 1, row) - sample(d, col - 1, row)) / (2 * d.step);
  const gz = (sample(d, col, row + 1) - sample(d, col, row - 1)) / (2 * d.step);
  const slope = Math.atan(Math.hypot(gx, gz)) * 180 / Math.PI;
  let low3 = Infinity;
  for (let r = -15; r <= 15; r++) for (let c = -15; c <= 15; c++) if (c * c + r * r <= 225) low3 = Math.min(low3, sample(d, col + c, row + r));
  const peak = Math.max(...ring);
  // valley axis: the pair of opposite directions where the ground stays lowest
  let axis = 0, axisH = Infinity;
  for (let i = 0; i < dirs / 2; i++) { const h = Math.max(ring[i], ring[i + dirs / 2]); if (h < axisH) { axisH = h; axis = i; } }
  const enclosed = Math.min(...ring) - e0 > 350;
  const above = e0 - low3;
  let terrain = 'valley';
  if (enclosed) terrain = 'basin';
  else if (slope > 11 || above > 220) terrain = 'slope';
  else if (e0 > 1250 && peak - e0 < 900) terrain = 'plateau';
  const names = ['north–south', 'north-northeast–south-southwest', 'northeast–southwest', 'east-northeast–west-southwest', 'east–west', 'east-southeast–west-northwest', 'southeast–northwest', 'south-southeast–north-northwest'];
  const where = {valley: 'on a valley floor', slope: `on a slope about ${Math.round(above / 10) * 10} m above the valley bottom`, basin: 'in a basin surrounded by mountains', plateau: 'on a high plateau'}[terrain];
  const hint = `The school is at about ${Math.round(e0 / 10) * 10} m ${where}. Within 5 km the mountains rise to about ${Math.round(peak / 50) * 50} m. ` +
    (terrain !== 'basin' ? `The open valley runs ${names[axis]}.` : '');
  return {elevation: Math.round(e0), terrain, slope, hint, axis: axis / dirs * Math.PI * 2, peak};
}

// Hillshaded overview map on a canvas; returns {draw(marker), toGrid(evt)}.
export function drawMap(canvas, d) {
  const W = d.width, H = d.height;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const i = r * W + c, h = d.h[i];
    const dx = d.h[r * W + Math.min(W - 1, c + 1)] - d.h[r * W + Math.max(0, c - 1)];
    const dy = d.h[Math.min(H - 1, r + 1) * W + c] - d.h[Math.max(0, r - 1) * W + c];
    const shade = Math.max(0, Math.min(1, .72 + (-dx - dy) / 900));
    const col = h < 1100 ? mix([132, 186, 116], [170, 200, 130], (h - 200) / 900) : h < 2200 ? mix([170, 200, 130], [184, 168, 136], (h - 1100) / 1100) : h < 2900 ? mix([184, 168, 136], [236, 236, 236], (h - 2200) / 700) : [246, 246, 246];
    const fade = !d.inside || d.inside[i] ? 1 : .55;
    img.data[i * 4] = (col[0] * shade) * fade + 235 * (1 - fade);
    img.data[i * 4 + 1] = (col[1] * shade) * fade + 238 * (1 - fade);
    img.data[i * 4 + 2] = (col[2] * shade) * fade + 235 * (1 - fade);
    img.data[i * 4 + 3] = 255;
  }
  const base = document.createElement('canvas'); base.width = W; base.height = H;
  base.getContext('2d').putImageData(img, 0, 0);
  const draw = marker => {
    ctx.drawImage(base, 0, 0);
    ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    for (const l of d.labels) if (l.kind === 'town' && l.name !== 'Predazzo') {
      ctx.fillStyle = '#1d3b30'; ctx.beginPath(); ctx.arc(l.col, l.row, 3, 0, 7); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.strokeText(l.name, l.col, l.row - 7); ctx.fillText(l.name, l.col, l.row - 7);
    }
    if (marker) {
      ctx.fillStyle = '#e8725f'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(marker.col, marker.row, 9, 0, 7); ctx.fill(); ctx.stroke();
    }
  };
  const toGrid = e => {
    const b = canvas.getBoundingClientRect();
    return {col: (e.clientX - b.left) / b.width * W, row: (e.clientY - b.top) / b.height * H};
  };
  return {draw, toGrid};
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
