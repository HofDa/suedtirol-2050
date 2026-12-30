// Small helpers shared by the world builders.
export function hash(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export function noise2(seed) {
  const r = rng(seed), P = new Float32Array(512); for (let i = 0; i < 512; i++) P[i] = r();
  const h = (x, z) => P[((x * 73856093) ^ (z * 19349663)) & 511];
  return (x, z) => {
    const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    return lerp(lerp(h(xi, zi), h(xi + 1, zi), u), lerp(h(xi, zi + 1), h(xi + 1, zi + 1), u), v) * 2 - 1;
  };
}
export function fbm(n, x, z, oct = 4) { let s = 0, a = .5, f = 1; for (let i = 0; i < oct; i++) { s += a * n(x * f, z * f); a *= .5; f *= 2.03; } return s; }
export const DIR = {center: [0, 0], n: [0, -1], ne: [.707, -.707], e: [1, 0], se: [.707, .707], s: [0, 1], sw: [-.707, .707], w: [-1, 0], nw: [-.707, -.707]};
export const SIZE_R = {village: 330, town: 520, city: 760};

// Rasterize polygons, including holes, at cell centres. Visit only the rows
// crossed by each edge and reuse the per-row lists across the whole site.
export function makeRingScanner(size, half, step) {
  const rows = Array.from({length: size}, () => []);
  const ascending = (a, b) => a - b;
  return function scanRings(rings, onSpan) {
    let first = size, end = 0;
    for (const r of rings) {
      for (let i = 0, k = r.length - 2; i < r.length; k = i, i += 2) {
        const a = r[i + 1], b = r[k + 1];
        // Include the lower endpoint only, so a shared vertex counts once.
        const lo = Math.max(0, Math.ceil((Math.min(a, b) + half) / step - .5));
        const hi = Math.min(size, Math.ceil((Math.max(a, b) + half) / step - .5));
        if (lo >= hi) continue;
        first = Math.min(first, lo); end = Math.max(end, hi);
        for (let j = lo; j < hi; j++) {
          const z = -half + (j + .5) * step;
          rows[j].push(r[i] + (z - a) * (r[k] - r[i]) / (b - a));
        }
      }
    }
    for (let j = first; j < end; j++) {
      const xs = rows[j];
      if (xs.length > 2) xs.sort(ascending);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const left = Math.min(xs[k], xs[k + 1]), right = Math.max(xs[k], xs[k + 1]);
        const x0 = Math.max(0, Math.ceil((left + half) / step - .5));
        const x1 = Math.min(size - 1, Math.floor((right + half) / step - .5));
        if (x0 <= x1) onSpan(j * size + x0, j * size + x1);
      }
      xs.length = 0;
    }
  };
}

// segments in a bucket grid, for fast "distance to nearest street/river" queries
export class SegIndex {
  constructor(cell = 60) { this.cell = cell; this.map = new Map(); this.segs = []; }
  add(a, b, data) {
    const s = {a, b, data}; this.segs.push(s);
    const c = this.cell, x0 = Math.floor(Math.min(a.x, b.x) / c) - 1, x1 = Math.floor(Math.max(a.x, b.x) / c) + 1, z0 = Math.floor(Math.min(a.z, b.z) / c) - 1, z1 = Math.floor(Math.max(a.z, b.z) / c) + 1;
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 100003 + z; if (!this.map.has(k)) this.map.set(k, []); this.map.get(k).push(s); }
  }
  // For a verge, compare distances to the actual edges of every nearby
  // road. The closest centreline can belong to a narrower crossing path.
  nearest(x, z, fromEdge = false) {
    const k = Math.floor(x / this.cell) * 100003 + Math.floor(z / this.cell), list = this.map.get(k);
    let best = Infinity, seg = null, t = 0;
    if (list) for (const s of list) {
      const dx = s.b.x - s.a.x, dz = s.b.z - s.a.z, L = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - s.a.x) * dx + (z - s.a.z) * dz) / L));
      const ex = s.a.x + dx * u - x, ez = s.a.z + dz * u - z, d = ex * ex + ez * ez;
      const score = fromEdge ? Math.sqrt(d) - s.data.w * .5 : d;
      if (score < best) { best = score; seg = s; t = u; }
    }
    return {d: fromEdge ? best : Math.sqrt(best), seg, t};
  }
}

// Growable Float32Array builder: avoids millions of boxed JS Array pushes & GC churn during world build
export class F32 {
  constructor(cap = 65536) { this.a = new Float32Array(cap); this.length = 0; }
  _grow(need) {
    let n = this.a.length;
    while (n < need) n *= 2;
    const b = new Float32Array(n); b.set(this.a); this.a = b;
  }
  ensure(need) { if (need > this.a.length) this._grow(need); }
  p3(x, y, z) {
    const o = this.length, n = o + 3;
    if (n > this.a.length) this._grow(n);
    const a = this.a; a[o] = x; a[o + 1] = y; a[o + 2] = z;
    this.length = n;
  }
  p9(x0, y0, z0, x1, y1, z1, x2, y2, z2) {
    const o = this.length, n = o + 9;
    if (n > this.a.length) this._grow(n);
    const a = this.a;
    a[o] = x0; a[o + 1] = y0; a[o + 2] = z0; a[o + 3] = x1; a[o + 4] = y1; a[o + 5] = z1; a[o + 6] = x2; a[o + 7] = y2; a[o + 8] = z2;
    this.length = n;
  }
  p18(a0, a1, a2, a3, a4, a5, a6, a7, a8, b0, b1, b2, b3, b4, b5, b6, b7, b8) {
    const o = this.length, n = o + 18;
    if (n > this.a.length) this._grow(n);
    const a = this.a;
    a[o] = a0; a[o + 1] = a1; a[o + 2] = a2; a[o + 3] = a3; a[o + 4] = a4; a[o + 5] = a5; a[o + 6] = a6; a[o + 7] = a7; a[o + 8] = a8;
    a[o + 9] = b0; a[o + 10] = b1; a[o + 11] = b2; a[o + 12] = b3; a[o + 13] = b4; a[o + 14] = b5; a[o + 15] = b6; a[o + 16] = b7; a[o + 17] = b8;
    this.length = n;
  }
  push(...vals) {
    const k = vals.length, o = this.length, n = o + k;
    if (n > this.a.length) this._grow(n);
    const a = this.a;
    for (let i = 0; i < k; i++) a[o + i] = vals[i];
    this.length = n;
  }
}

// Growable Int32Array builder for triangle indices & building IDs (avoids boxed JS arrays)
export class I32 {
  constructor(cap = 65536) { this.a = new Int32Array(cap); this.length = 0; }
  _grow(need) {
    let n = this.a.length;
    while (n < need) n *= 2;
    const b = new Int32Array(n); b.set(this.a); this.a = b;
  }
  fillCount(val, count) {
    if (count <= 0) return;
    const o = this.length, n = o + count;
    if (n > this.a.length) this._grow(n);
    this.a.fill(val, o, n);
    this.length = n;
  }
  p6(v0, v1, v2, v3, v4, v5) {
    const o = this.length, n = o + 6;
    if (n > this.a.length) this._grow(n);
    const a = this.a; a[o] = v0; a[o + 1] = v1; a[o + 2] = v2; a[o + 3] = v3; a[o + 4] = v4; a[o + 5] = v5;
    this.length = n;
  }
  push(...vals) {
    const k = vals.length, o = this.length, n = o + k;
    if (n > this.a.length) this._grow(n);
    const a = this.a;
    for (let i = 0; i < k; i++) a[o + i] = vals[i];
    this.length = n;
  }
}

// cuts triangle lists ({pos, col?, tri?, index?}; `stride` vertices belong together)
// into square tiles using O(1) flat bucket arrays & sequential AABB scan (zero Map churn)
export function tiles(A, size, stride = 3) {
  const pos = A.pos?.a || A.pos, posLen = A.pos.length;
  const col = A.col ? (A.col.a || A.col) : null, tri = A.tri ? (A.tri.a || A.tri) : null;
  const index = A.index?.a || A.index;
  const n = index ? A.index.length : posLen / 3, prims = (n / stride) | 0;
  if (!prims) return [];
  const stepF = stride * 3, stepT = (stride / 3) | 0, inv = 1 / size;
  // Direct 32x32 lookup grid covers +/-15 tiles without Map hashing
  const GRID = 32, HALF = 16, slots = new Int32Array(GRID * GRID), slotToTile = new Int32Array(GRID * GRID);
  const keys = new Int32Array(prims);
  let overflow = null;
  for (let p = 0, i = 0; p < prims; p++, i += stepF) {
    const at = index ? index[p * stride] * 3 : i;
    const gx = Math.floor(pos[at] * inv) + HALF, gz = Math.floor(pos[at + 2] * inv) + HALF;
    if ((gx | gz) >= 0 && gx < GRID && gz < GRID) {
      const idx = (gx << 5) | gz;
      keys[p] = idx;
      slots[idx]++;
    } else {
      const key = ((gx - HALF) << 12) + (gz - HALF);
      if (!overflow) overflow = new Map();
      let entry = overflow.get(key);
      if (!entry) { entry = {id: -1 - overflow.size, cnt: 0}; overflow.set(key, entry); }
      keys[p] = entry.id;
      entry.cnt++;
    }
  }
  const out = [];
  for (let idx = 0; idx < GRID * GRID; idx++) {
    const cnt = slots[idx];
    if (!cnt) continue;
    slotToTile[idx] = out.length;
    out.push({pos: new Float32Array(cnt * stepF), col: col ? new Float32Array(cnt * stepF) : [], tri: tri ? new Int32Array(cnt * stepT) : [], _o: 0, _t: 0, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0});
  }
  const ovTiles = overflow ? new Array(overflow.size) : null;
  if (overflow) {
    for (const entry of overflow.values()) {
      const T = {pos: new Float32Array(entry.cnt * stepF), col: col ? new Float32Array(entry.cnt * stepF) : [], tri: tri ? new Int32Array(entry.cnt * stepT) : [], _o: 0, _t: 0, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0};
      ovTiles[-1 - entry.id] = T;
      out.push(T);
    }
  }
  if (index) {
    for (let p = 0, i = 0, t = 0; p < prims; p++, t += stepT) {
      const k = keys[p], T = k >= 0 ? out[slotToTile[k]] : ovTiles[-1 - k];
      for (let q = 0; q < stride; q++) {
        const src = index[i++] * 3, o = T._o;
        T.pos[o] = pos[src]; T.pos[o + 1] = pos[src + 1]; T.pos[o + 2] = pos[src + 2];
        if (col) { T.col[o] = col[src]; T.col[o + 1] = col[src + 1]; T.col[o + 2] = col[src + 2]; }
        T._o += 3;
      }
      if (tri) for (let q = 0; q < stepT; q++) T.tri[T._t++] = tri[t + q];
    }
  } else if (stepF === 9) {
    for (let p = 0, i = 0; p < prims; p++, i += 9) {
      const k = keys[p], T = k >= 0 ? out[slotToTile[k]] : ovTiles[-1 - k], o = T._o, tp = T.pos;
      tp[o] = pos[i]; tp[o + 1] = pos[i + 1]; tp[o + 2] = pos[i + 2];
      tp[o + 3] = pos[i + 3]; tp[o + 4] = pos[i + 4]; tp[o + 5] = pos[i + 5];
      tp[o + 6] = pos[i + 6]; tp[o + 7] = pos[i + 7]; tp[o + 8] = pos[i + 8];
      if (col) {
        const tc = T.col;
        tc[o] = col[i]; tc[o + 1] = col[i + 1]; tc[o + 2] = col[i + 2];
        tc[o + 3] = col[i + 3]; tc[o + 4] = col[i + 4]; tc[o + 5] = col[i + 5];
        tc[o + 6] = col[i + 6]; tc[o + 7] = col[i + 7]; tc[o + 8] = col[i + 8];
      }
      T._o = o + 9;
      if (tri) T.tri[T._t++] = tri[p];
    }
  } else {
    for (let p = 0, i = 0, t = 0; p < prims; p++, i += stepF, t += stepT) {
      const k = keys[p], T = k >= 0 ? out[slotToTile[k]] : ovTiles[-1 - k], o = T._o, tp = T.pos;
      for (let q = 0; q < stepF; q++) tp[o + q] = pos[i + q];
      if (col) { const tc = T.col; for (let q = 0; q < stepF; q++) tc[o + q] = col[i + q]; }
      T._o = o + stepF;
      if (tri) { const to = T._t; for (let q = 0; q < stepT; q++) T.tri[to + q] = tri[t + q]; T._t = to + stepT; }
    }
  }
  // Sequential register-only AABB scan per tile (eliminates random heap writes inside scatter)
  for (let ti = 0; ti < out.length; ti++) {
    const T = out[ti], tp = T.pos, len = tp.length;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < len; i += 3) {
      const x = tp[i], y = tp[i + 1], z = tp[i + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    T.x0 = x0; T.y0 = y0; T.z0 = z0; T.x1 = x1; T.y1 = y1; T.z1 = z1;
  }
  return out;
}

// the parts of a line outside of all circles [{x, z, r}]; `f` shrinks the circles
export function cutLine(pts, circles, f = 1) {
  if (!circles.length || !pts.length) return [pts];
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x;
    if (p.z < z0) z0 = p.z; if (p.z > z1) z1 = p.z;
  }
  const hit = [];
  for (let c = 0; c < circles.length; c++) {
    const t = circles[c], pad = t.r * f + 14;
    if (t.x + pad < x0 || t.x - pad > x1 || t.z + pad < z0 || t.z - pad > z1) continue;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[i + 1] || p;
      if (Math.hypot(p.x - t.x, p.z - t.z) < t.r * f + Math.hypot(q.x - p.x, q.z - p.z) + 8) { hit.push(t); break; }
    }
  }
  if (!hit.length) return [pts];
  const inn = p => { for (let i = 0; i < hit.length; i++) { const t = hit[i], dx = p.x - t.x, dz = p.z - t.z, rr = t.r * f; if (dx * dx + dz * dz < rr * rr) return true; } return false; };
  const runs = []; let run = [], cut = false;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[i - 1], ia = inn(a); if (ia) cut = true;
    if (b && ia !== inn(b)) {
      const io = !ia, mix = t => ({x: b.x + (a.x - b.x) * t, z: b.z + (a.z - b.z) * t, ...(a.y !== undefined && b.y !== undefined ? {y: b.y + (a.y - b.y) * t} : {})}); let lo = 0, hi = 1;
      for (let q = 0; q < 7; q++) { const m = (lo + hi) / 2; if (inn(mix(m)) === io) lo = m; else hi = m; }
      if (io) run = [mix(hi)]; else { run.push(mix(lo)); runs.push(run); run = []; }
    }
    if (!ia) run.push(a);
  }
  if (!cut) return [pts];
  if (run.length > 1) runs.push(run); return runs.filter(q => q.length > 1);
}
