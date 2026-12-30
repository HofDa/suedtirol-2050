// The construction kit behind every model: a Kit collects simple shapes in local
// metres (ground at y = 0, front facing +z) and merges them into one mesh.
//  * curved shapes get smooth normals, flat ones sharp edges
//  * k.kind / k.as() says what a surface is made of; mainMaterial draws it
//  * k.small() marks details that are only shown when the visitor is near
//  * k.in() builds a part in its own turned and shifted frame
import * as THREE from '../vendor/three.js';
import {F32} from './wutil.js';

export const C = {
  wall: '#f3ede0', wall2: '#eadfc8', wood: '#b08c66', wood2: '#84674c', woodLight: '#cdb08c',
  roof: '#8a5242', roof2: '#5f5c5a', roofRed: '#b0584a', copper: '#5b8a79',
  stone: '#aca69a', stoneDark: '#8a8479', glass: '#7db3c8', glassLight: '#bfe2ee',
  solar: '#233f69', solarFrame: '#98a3ad', green: '#6aa84f', green2: '#54853f', grass: '#8dbb6a',
  dark: '#383d42', paving: '#d8ccb4', paving2: '#c9b994', water: '#5ea9b8', turf: '#86b05c', sand: '#e6d39a',
  soil: '#7d5c42', white: '#ffffff', metal: '#b8bec4', metalDark: '#6b737b',
  red: '#d65a4a', yellow: '#f2c14e', blue: '#4f86c6', orange: '#e98a3c', purple: '#9a6cc2', pink: '#e98aa6',
};
// what a surface is made of; travels in the blue channel of the vertex colour
export const KIND = {built: 0, plain: 2, natural: 4, glass: 6, water: 8, wood: 10, light: 12, paving: 14, meadow: 16, masonry: 18};
// these colours bring their surface with them (as long as nothing else is asked for)
const AUTO = new Map([[C.glass, 6], [C.glassLight, 6], [C.water, 8], [C.wood, 10], [C.wood2, 10], [C.woodLight, 10], [C.paving, 14], [C.paving2, 14], [C.turf, 16]]);

const col = new THREE.Color(), _M = new THREE.Matrix4(), _m4 = new THREE.Matrix4(), _mBar = new THREE.Matrix4(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

// smooth shading across edges flatter than `deg`, sharp ones stay sharp
export function crease(geo, deg = 40) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, m = p.length / 3, n = m / 3, lim = Math.cos(deg * Math.PI / 180);
  const F = new Float64Array(n * 3), U = new Float64Array(n * 3), key = new Float64Array(m), at = new Map(), q = v => Math.round(v * 1e3) + 65536;
  for (let i = 0; i < m; i++) { const k = key[i] = (q(p[i * 3]) * 131072 + q(p[i * 3 + 1])) * 131072 + q(p[i * 3 + 2]), a = at.get(k); if (a) a.push(i / 3 | 0); else at.set(k, [i / 3 | 0]); }
  for (let t = 0; t < n; t++) {
    const o = t * 9, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2];
    const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1;
    F[t * 3] = x; F[t * 3 + 1] = y; F[t * 3 + 2] = z; U[t * 3] = x / l; U[t * 3 + 1] = y / l; U[t * 3 + 2] = z / l;
  }
  const out = new Float32Array(m * 3);
  for (let i = 0; i < m; i++) {
    const f = (i / 3 | 0) * 3; let x = 0, y = 0, z = 0;
    for (const t of at.get(key[i])) { const u = t * 3; if (U[u] * U[f] + U[u + 1] * U[f + 1] + U[u + 2] * U[f + 2] > lim) { x += F[u]; y += F[u + 1]; z += F[u + 2]; } }
    const l = Math.hypot(x, y, z) || 1; out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g;
}
// basic shapes are made once and then only placed: {p: positions, n: normals}, three corners per triangle
const shapes = new Map();
const raw = geo => { const g = geo.index ? geo.toNonIndexed() : geo, r = {p: g.attributes.position.array, n: g.attributes.normal?.array || null}; geo.dispose(); if (g !== geo) g.dispose(); return r; };
function shape(key, make) { let s = shapes.get(key); if (!s) { s = raw(make()); if (shapes.size < 6000) shapes.set(key, s); } return s; }
let T = new Float64Array(0); // room for moved corners

// Pane order is left top/bottom, then right top/bottom. windowMaterial uses
// the four vertex IDs for UVs and the pane number for its lighting seed.
const unitPane = {p: [-.5, .5, 0, -.5, -.5, 0, .5, .5, 0, .5, -.5, 0]};
export function windowGeometry(pos) {
  const count = pos.length / 3, Index = count <= 65535 ? Uint16Array : Uint32Array;
  const ix = new Index(count / 4 * 6), nor = new Int8Array(pos.length);
  const box = new THREE.Box3(), point = new THREE.Vector3();
  for (let v = 0, k = 0; v < count; v += 4) {
    ix[k++] = v; ix[k++] = v + 1; ix[k++] = v + 2;
    ix[k++] = v + 1; ix[k++] = v + 3; ix[k++] = v + 2;
    // The two vertical edges are parallel, so one normal and two opposite
    // corners suffice for both triangles and the axis-aligned bounds.
    const i = v * 3, dy = pos[i + 4] - pos[i + 1];
    const nx = dy * (pos[i + 8] - pos[i + 2]), nz = -dy * (pos[i + 6] - pos[i]);
    const f = 127 / (Math.sqrt(nx * nx + nz * nz) || 1);
    nor[i] = nor[i + 3] = nor[i + 6] = nor[i + 9] = nx * f;
    nor[i + 2] = nor[i + 5] = nor[i + 8] = nor[i + 11] = nz * f;
    box.expandByPoint(point.fromArray(pos, i));
    box.expandByPoint(point.fromArray(pos, i + 9));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
  g.setIndex(new THREE.BufferAttribute(ix, 1));
  g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  return g;
}

export class Kit {
  constructor(ground = () => 0) {
    this.G = ground; this.B = null; this.F = null; // matrix and {x, z, y, cos, sin, ry} of the current frame
    this.pos = new F32(4096); this.col = new F32(4096); this.nor = new F32(4096);
    this.detail = {pos: new F32(256), col: new F32(256), nor: new F32(256)};
    this.win = []; this.winDark = [];
    this.spin = []; this.trees = []; this.solid = []; this.bob = 0; this.maxY = -Infinity;
    this.kind = 0; this.flat = false; this.fine = false;
    // 'split' keeps details apart, 'merge' puts them into the main mesh, 'skip' leaves them out, 'only' makes nothing else
    this.fineMode = 'split';
  }
  // height of the ground at a spot of the current frame
  ground(x, z) { const f = this.F; return f ? this.G(f.x + x * f.cos + z * f.sin, f.z - x * f.sin + z * f.cos) - f.y : this.G(x, z); }
  in(x, z, ry, fn, y = this.ground(x, z)) {
    const F0 = this.F, B0 = this.B, m = Kit.m(x, y, z, ry), f = F0 || {x: 0, z: 0, y: 0, cos: 1, sin: 0, ry: 0};
    this.F = {x: f.x + x * f.cos + z * f.sin, z: f.z - x * f.sin + z * f.cos, y: f.y + y, ry: f.ry + ry, cos: Math.cos(f.ry + ry), sin: Math.sin(f.ry + ry)};
    this.B = B0 ? new THREE.Matrix4().multiplyMatrices(B0, m) : m.clone();
    fn(); this.F = F0; this.B = B0;
  }
  as(kind, fn) { const o = this.kind; this.kind = kind; fn(); this.kind = o; }
  small(fn) { if (this.fineMode === 'skip') return; const o = this.fine; this.fine = true; fn(); this.fine = o; }
  sharp(fn) { const o = this.flat; this.flat = true; fn(); this.flat = o; }

  add(geo, color, m, target = 'main') {
    if (this.fineMode === 'skip' ? this.fine && target === 'main' : this.fineMode === 'only' && !(this.fine && target === 'main')) { geo.dispose?.(); return; }
    const S = geo.p ? geo : raw(geo), p0 = S.p, L = p0.length, e = (this.B ? _M.multiplyMatrices(this.B, m) : m).elements;
    if (T.length < L) T = new Float64Array(L * 2);
    const p = T, a0 = e[0], a1 = e[1], a2 = e[2], b0 = e[4], b1 = e[5], b2 = e[6], c0 = e[8], c1 = e[9], c2 = e[10], tx = e[12], ty = e[13], tz = e[14];
    for (let i = 0; i < L; i += 3) { const x = p0[i], y = p0[i + 1], z = p0[i + 2], wy = a1 * x + b1 * y + c1 * z + ty; p[i] = a0 * x + b0 * y + c0 * z + tx; p[i + 1] = wy; p[i + 2] = a2 * x + b2 * y + c2 * z + tz; if (wy > this.maxY) this.maxY = wy; }
    if (target !== 'main') { const dst = target === 'win' ? this.win : this.winDark; for (let i = 0; i < L; i++) dst.push(p[i]); return; }
    const D = this.fine && this.fineMode !== 'merge' ? this.detail : this, P = D.pos, Q = D.col, N = D.nor, n = this.flat ? null : S.n, fn = typeof color === 'function';
    // Pre-reserve typed array capacity once per mesh add (zero boxed array pushes / GC churn)
    const base = P.length, end = base + L;
    P.ensure(end); Q.ensure(end); N.ensure(end);
    const pa = P.a, qa = Q.a, na = N.a;
    // normals turn with the matrix of cofactors, so stretched shapes stay right
    const A0 = b1 * c2 - b2 * c1, A1 = b2 * c0 - b0 * c2, A2 = b0 * c1 - b1 * c0, B0 = c1 * a2 - c2 * a1, B1 = c2 * a0 - c0 * a2, B2 = c0 * a1 - c1 * a0, C0 = a1 * b2 - a2 * b1, C1 = a2 * b0 - a0 * b2, C2 = a0 * b1 - a1 * b0;
    const kind = c => this.kind || (AUTO.get(c) ?? 0);
    let kd = 0; if (!fn) { col.set(color); kd = kind(color); }
    for (let i = 0; i < L; i += 9) {
      let nx, ny, nz;
      if (!n || fn) {
        const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
        nx = ay * bz - az * by; ny = az * bx - ax * bz; nz = ax * by - ay * bx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
      }
      if (fn) { const c = color((p[i] + p[i + 3] + p[i + 6]) / 3, (p[i + 1] + p[i + 4] + p[i + 7]) / 3, (p[i + 2] + p[i + 5] + p[i + 8]) / 3, ny); col.set(c); kd = kind(c); }
      const r = col.r, g = col.g, b = col.b + kd;
      for (let j = i; j < i + 9; j += 3) {
        const o = base + j;
        pa[o] = p[j]; pa[o + 1] = p[j + 1]; pa[o + 2] = p[j + 2];
        qa[o] = r; qa[o + 1] = g; qa[o + 2] = b;
        if (n) { const x = n[j], y = n[j + 1], z = n[j + 2], X = A0 * x + B0 * y + C0 * z, Y = A1 * x + B1 * y + C1 * z, Z = A2 * x + B2 * y + C2 * z, l = Math.sqrt(X * X + Y * Y + Z * Z) || 1; na[o] = X / l; na[o + 1] = Y / l; na[o + 2] = Z / l; }
        else { na[o] = nx; na[o + 1] = ny; na[o + 2] = nz; }
      }
    }
    P.length = Q.length = N.length = end;
  }
  static m(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    return _m4.compose(
      _p.set(x, y, z),
      _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')),
      _s.set(sx, sy, sz),
    );
  }
  // the merged mesh data: 'main', 'detail' or both together
  geometry(part = 'all') {
    const L = part === 'main' ? [this] : part === 'detail' ? [this.detail] : this.detail.pos.length ? [this, this.detail] : [this];
    const total = L.length === 1 ? L[0].pos.length : L[0].pos.length + L[1].pos.length;
    if (!total) return null;
    let pos, colA, norSrc;
    if (L.length === 1) {
      pos = L[0].pos.a.slice(0, total); colA = L[0].col.a.slice(0, total); norSrc = L[0].nor.a;
    } else {
      const n0 = L[0].pos.length, n1 = L[1].pos.length;
      pos = new Float32Array(total); pos.set(L[0].pos.a.subarray(0, n0), 0); pos.set(L[1].pos.a.subarray(0, n1), n0);
      colA = new Float32Array(total); colA.set(L[0].col.a.subarray(0, n0), 0); colA.set(L[1].col.a.subarray(0, n1), n0);
      norSrc = new Float32Array(total); norSrc.set(L[0].nor.a.subarray(0, n0), 0); norSrc.set(L[1].nor.a.subarray(0, n1), n0);
    }
    const norI8 = new Int8Array(total);
    for (let i = 0; i < total; i++) norI8[i] = (norSrc[i] * 127) | 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colA, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(norI8, 3, true));
    return g;
  }

  // ---------- solids ----------
  box(w, h, d, color, x, y, z, ry = 0, rx = 0, rz = 0, target) { this.add(shape('b', () => new THREE.BoxGeometry(1, 1, 1)), color, Kit.m(x, y + h / 2, z, ry, rx, rz, w, h, d), target); }
  cyl(r1, r2, h, color, x, y, z, seg = 12, ry = 0, rx = 0, rz = 0) { this.add(shape('c' + r1 + '|' + r2 + '|' + h + '|' + seg, () => new THREE.CylinderGeometry(r1, r2, h, seg)), color, Kit.m(x, y + h / 2, z, ry, rx, rz)); }
  pipe(r1, r2, h, color, x, y, z, seg = 6) { this.add(shape('o' + r1 + '|' + r2 + '|' + h + '|' + seg, () => new THREE.CylinderGeometry(r1, r2, h, seg, 1, true)), color, Kit.m(x, y + h / 2, z)); } // a post without ends
  cone(r, h, color, x, y, z, seg = 12, ry = 0) { this.add(shape('k' + r + '|' + h + '|' + seg, () => new THREE.ConeGeometry(r, h, seg)), color, Kit.m(x, y + h / 2, z, ry)); }
  ball(r, color, x, y, z, sy = 1, seg = 12) { this.add(shape('s' + seg, () => new THREE.SphereGeometry(1, seg, Math.max(4, seg * .6 | 0))), color, Kit.m(x, y, z, 0, 0, 0, r, r * sy, r)); }
  half(r, color, x, y, z, sy = 1, seg = 16) { this.add(shape('h' + seg, () => new THREE.SphereGeometry(1, seg, Math.max(3, seg * .35 | 0), 0, Math.PI * 2, 0, Math.PI / 2)), color, Kit.m(x, y, z, 0, 0, 0, r, r * sy, r)); }
  ring(r, t, color, x, y, z, seg = 24, rx = Math.PI / 2, ry = 0, arc = Math.PI * 2, side = 6) { this.add(shape('r' + [r, t, side, seg, arc], () => new THREE.TorusGeometry(r, t, side, seg, arc)), color, Kit.m(x, y, z, ry, rx)); }
  // a round bar from a to b
  bar(ax, ay, az, bx, by, bz, r, color, seg = 5, r2 = r) {
    _a.set(bx - ax, by - ay, bz - az); const l = _a.length(); if (!l) return;
    _a.divideScalar(l);
    this.add(shape('a' + r2 / r + '|' + seg, () => new THREE.CylinderGeometry(r2 / r, 1, 1, seg, 1, true)), color,
      _mBar.compose(_p.set((ax + bx) * .5, (ay + by) * .5, (az + bz) * .5), _q.setFromUnitVectors(UP, _a), _s.set(r, l, r)));
  }
  // a bent tube through points [[x, y, z], …]
  tube(pts, r, color, steps = pts.length * 4, seg = 6, closed = false) { this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), steps, r, seg, closed), color, Kit.m()); }
  // turned shape: profile [[radius, height], …]
  lathe(pts, color, x, y, z, seg = 16) { this.add(shape('l' + seg + '|' + pts.join('|'), () => crease(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg), 35)), color, Kit.m(x, y, z)); }
  // a side view [[z, y], …] pulled out to width w (along x), edges rounded by `bevel`
  profile(pts, w, color, x, y, z, ry = 0, bevel = 0, deg = 38) {
    const S = shape('pr' + w + '|' + bevel + '|' + deg + '|' + pts.join('|'), () => {
      const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
      const g = new THREE.ExtrudeGeometry(sh, {depth: w - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 4});
      g.translate(0, 0, -(w - bevel * 2) / 2); g.rotateY(-Math.PI / 2); g.scale(1, 1, 1);
      return crease(g, deg);
    });
    this.add(S, color, Kit.m(x, y, z, ry));
  }
  // a flat outline [[x, y], …] seen from the front, d thick
  plate(pts, d, color, x, y, z, ry = 0, rx = 0, holes = []) {
    const hk = holes.length ? '|' + holes.map(h => h.join(',')).join(';') : '';
    const S = shape('pl' + d + '|' + pts.join('|') + hk, () => {
      const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); for (const h of holes) sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))));
      const g = new THREE.ExtrudeGeometry(sh, {depth: d, bevelEnabled: false, curveSegments: 6}); g.translate(0, 0, -d / 2);
      return crease(g, 30);
    });
    this.add(S, color, Kit.m(x, y, z, ry, rx));
  }
  // a lumpy ball for crowns, bushes, boulders and clouds; facets if `flat`
  lump(r, color, x, y, z, sy = .85, seed = 1, detail = 2) {
    const sk = Math.abs(Math.round(seed * 3)) & 7;
    const S = shape('u' + detail + '|' + sk + '|' + (this.flat ? 1 : 0), () => {
      const g = new THREE.IcosahedronGeometry(1, detail), q = g.attributes.position, v = new THREE.Vector3(), sd = sk + 1;
      for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).normalize(); const f = 1 + .15 * Math.sin(v.x * 4.7 + sd) * Math.sin(v.y * 4.1 + sd * 1.7) + .09 * Math.sin(v.z * 7.3 + sd * 2.3) + .05 * Math.sin(v.x * 13 + v.y * 11 + sd); q.setXYZ(i, v.x * f, v.y * f, v.z * f); }
      return this.flat ? g : crease(g, 89);
    });
    const old = this.kind; this.kind = old || KIND.natural; this.add(S, color, Kit.m(x, y, z, seed * 1.7, 0, 0, r, r * sy, r)); this.kind = old;
  }
  rock(r, color, x, y, z, seed = 1, sy = .7) { this.sharp(() => this.lump(r, color, x, y, z, sy, seed, 1)); }
  // a long body with rounded edges along z; `nose` metres at both ends get slimmer
  loaf(w, h, d, r, color, x, y, z, nose = 0, ry = 0) {
    const key = 'lf' + Math.round(w * 50) + '|' + Math.round(h * 50) + '|' + Math.round(d * 50) + '|' + Math.round(r * 50) + '|' + Math.round(nose * 50);
    const S = shape(key, () => {
      const a = w / 2 - r, sh = new THREE.Shape(); sh.moveTo(-a, 0); sh.lineTo(a, 0); sh.lineTo(w / 2, r * .5); sh.lineTo(w / 2, h - r); sh.absarc(a, h - r, r, 0, Math.PI / 2); sh.absarc(-a, h - r, r, Math.PI / 2, Math.PI); sh.lineTo(-w / 2, r * .5);
      const g = new THREE.ExtrudeGeometry(sh, {depth: d, bevelEnabled: false, curveSegments: 3, steps: nose ? 10 : 1}), q = g.attributes.position; g.translate(0, 0, -d / 2);
      if (nose) for (let i = 0; i < q.count; i++) { const t = Math.max(0, (Math.abs(q.getZ(i)) - (d / 2 - nose)) / nose); q.setX(i, q.getX(i) * (1 - .22 * t * t)); q.setY(i, q.getY(i) * (1 - .10 * t * t * (q.getY(i) / h))); }
      return crease(g, 44);
    });
    this.add(S, color, Kit.m(x, y, z, ry));
  }
  // solid prism: ridge along z, w across, h tall, d long
  gable(w, h, d, color, x, y, z, ry = 0) {
    const g = new THREE.BufferGeometry(), a = w / 2, b = d / 2;
    const v = [-a, 0, -b, a, 0, -b, 0, h, -b, -a, 0, b, 0, h, b, a, 0, b];
    const idx = [0, 2, 1, 3, 5, 4, 0, 3, 4, 0, 4, 2, 1, 2, 4, 1, 4, 5, 0, 1, 5, 0, 5, 3];
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx);
    this.add(g, color, Kit.m(x, y, z, ry));
  }
  // pitched roof: two slabs with overhang, wooden underside, ridge cap and filled gable ends
  roof(w, h, d, color, x, y, z, {ry = 0, over = .8, end = over, fill = C.wood, thick = .2} = {}) {
    const m = Kit.m(x, y, z, ry).clone(), W = w / 2 + over, k = h / (w / 2), a = Math.atan(k), L = Math.hypot(W, W * k) + .06;
    const bx = shape('b', () => new THREE.BoxGeometry(1, 1, 1));
    for (const s of [-1, 1]) {
      const q = new THREE.Matrix4().multiplyMatrices(m, Kit.m(s * W / 2, h - W * k / 2 + thick / 2 + .02, 0, 0, 0, -s * a, L, thick, d + end * 2));
      this.add(bx, (px, py, pz, ny) => ny > .2 ? color : C.wood2, q);
    }
    if (fill) this.add(this.#prism(w, h, d), fill, m);
    this.add(bx, C.dark, new THREE.Matrix4().multiplyMatrices(m, Kit.m(0, h + thick + .06, 0, 0, 0, 0, .34, .16, d + end * 2 + .1)));
    return a;
  }
  #prism(w, h, d) { const g = new THREE.BufferGeometry(), a = w / 2, b = d / 2; g.setAttribute('position', new THREE.Float32BufferAttribute([-a, 0, b, a, 0, b, 0, h, b, a, 0, -b, -a, 0, -b, 0, h, -b], 3)); return g; }
  // hipped roof: ridge along z shortened by `inset` at both ends
  hip(w, h, d, color, x, y, z, ry = 0, inset = Math.min(w * .45, d * .3)) {
    const g = new THREE.BufferGeometry(), a = w / 2, b = d / 2, rb = Math.max(.1, b - inset);
    const v = [-a, 0, -b, a, 0, -b, a, 0, b, -a, 0, b, 0, h, -rb, 0, h, rb];
    const idx = [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 3, 5, 4, 3, 4, 0, 0, 1, 2, 0, 2, 3];
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx);
    this.add(g, color, Kit.m(x, y, z, ry));
  }

  // ---------- parts of a house ----------
  // framed window pane (glows at night if lit, stays dark blue-grey if !lit)
  win1(w, h, x, y, z, ry = 0, lit = true, sill = true) {
    this.add(unitPane, null, Kit.m(x, y, z, ry, 0, 0, w, h, 1), lit ? 'win' : 'winDark');
    if (sill) this.small(() => { const s = Math.sin(ry), c = Math.cos(ry); this.box(w + .2, .1, .2, C.stone, x + s * .06, y - h / 2 - .1, z + c * .06, ry); this.box(w + .2, .12, .1, C.wall2, x + s * .02, y + h / 2, z + c * .02, ry); });
  }
  door(w, h, x, y, z, ry = 0, color = C.wood2, canopy = true) {
    const s = Math.sin(ry), c = Math.cos(ry);
    this.box(w + .3, h + .16, .16, C.stone, x, y, z, ry);
    this.box(w, h, .16, color, x + s * .05, y, z + c * .05, ry);
    this.small(() => { this.box(w + .7, .16, .9, C.stoneDark, x + s * .4, y - .06, z + c * .4, ry); this.ball(.06, C.yellow, x + s * .16 + c * w * .34, y + h * .48, z + c * .16 - s * w * .34, 1, 6); });
    if (canopy) this.box(w + .8, .13, 1.05, C.wood2, x + s * .5, y + h + .18, z + c * .5, ry);
  }
  // balcony on brackets with wooden railing; geraniums if `flowers`
  balcony(w, d, x, y, z, ry = 0, flowers = false) {
    this.in(x, z, ry, () => {
      this.box(w, .18, d, C.wood2, 0, 0, 0);
      this.box(w, .09, .12, C.wood2, 0, 1.0, d / 2 - .06);
      for (const sg of [-1, 1]) { this.box(.1, .09, d, C.wood2, sg * (w / 2 - .05), 1.0, 0); this.box(.06, .74, d - .1, C.wood, sg * (w / 2 - .06), .22, 0); }
      this.box(w - .1, .74, .06, C.wood, 0, .22, d / 2 - .06);
      this.small(() => { const n = Math.max(2, Math.round(w / 2) + 1); for (let i = 0; i < n; i++) this.box(.12, .9, .14, C.wood2, -w / 2 + .1 + i * (w - .2) / (n - 1), .16, d / 2 - .06); });
      if (flowers) this.flowerBox(w * .9, 0, .72, d / 2 + .13);
    }, y);
  }
  flowerBox(w, x, y, z, colors = [C.red, '#e2607a', '#f4efe6']) {
    this.box(w, .26, .28, C.wood2, x, y, z);
    this.as(KIND.natural, () => { this.loaf(w - .06, .3, .36, .12, C.green2, x, y + .16, z); });
    this.small(() => this.as(KIND.plain, () => { const n = Math.round(w / .24); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5; this.ball(.12, colors[(i * 7 >> 1) % colors.length], x + t * (w - .1), y + .44 + (i % 3) * .05, z + ((i % 2) - .5) * .2, .8, 5); } }));
  }
  solarPanel(w, d, x, y, z, ry = 0, rx = 0, rz = 0) {
    this.box(w + .12, .08, d + .12, C.solarFrame, x, y, z, ry, rx, rz);
    this.box(w, .12, d, C.solar, x, y + .02, z, ry, rx, rz);
  }
  chimney(x, y, z, ry = 0) { this.box(.75, 1.6, .75, C.wall2, x, y, z, ry); this.box(.95, .12, .95, C.stone, x, y + 1.6, z, ry); this.small(() => { for (const s of [-1, 1]) this.box(.12, .3, .7, C.stoneDark, x + s * .28, y + 1.72, z); this.box(.95, .1, .95, C.dark, x, y + 2, z, ry); }); }
  // windows on the four walls of a box building; `out` = how far cladding stands off the wall
  windows(w, d, floors, fh, x0, z0, ry = 0, y0 = 0, every = 3.2, shutters = false, {out = .05, from = 0, skipFront = false} = {}) {
    this.in(x0, z0, ry, () => {
      const put = (lx, ly, lz, rot, seed) => {
        this.win1(1.05, 1.35, lx, ly, lz, rot, (seed % 5) < 3, true);
        if (shutters) { const c2 = Math.cos(rot), s2 = Math.sin(rot); for (const sg of [-1, 1]) this.box(.46, 1.4, .06, '#4f7053', lx + sg * .78 * c2, ly - .7, lz - sg * .78 * s2, rot); }
      };
      for (let f = from; f < floors; f++) {
        const y = f * fh + fh * .54;
        for (let i = 0, n = Math.max(1, Math.floor(w / every)); i < n; i++) {
          const lx = -w / 2 + (i + .5) * w / n;
          if (!skipFront && !(f === 0 && Math.abs(lx) < 1.2)) put(lx, y, d / 2 + out, 0, f * 7 + i * 3 + 1);
          put(lx, y, -d / 2 - out, Math.PI, f * 7 + i * 5 + 2);
        }
        for (let i = 0, n = Math.max(1, Math.floor(d / every)); i < n; i++) {
          const lz = -d / 2 + (i + .5) * d / n;
          put(w / 2 + out, y, lz, Math.PI / 2, f * 11 + i * 3 + 3);
          put(-w / 2 - out, y, lz, -Math.PI / 2, f * 11 + i * 5 + 4);
        }
      }
    }, y0);
  }

  // ---------- things that lie on the ground ----------
  // a grid of points that follows the ground; the rim goes down into the earth
  #sheet(nu, nv, at, color, lift, closed = false) {
    const pos = [], idx = [], U = nu + 1, V = nv + 1;
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const [x, z, dy = 0] = at(i, j), rim = closed ? j === nv : i === 0 || j === 0 || i === nu || j === nv; pos.push(x, this.ground(x, z) + (rim ? -.35 : lift + dy), z); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * U + i, b = a + 1, c = a + U, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { _a.set(n.getX(i) * .5, Math.abs(n.getY(i)) + 1.2, n.getZ(i) * .5).normalize(); n.setXYZ(i, _a.x, _a.y, _a.z); }
    if (this.kind || AUTO.has(color)) this.add(g, color, Kit.m()); else this.as(KIND.natural, () => this.add(g, color, Kit.m())); // never roof tiles on a slope
  }
  patch(w, d, color, x = 0, z = 0, ry = 0, lift = .25, seg = 8) {
    const c = Math.cos(ry), s = Math.sin(ry), n = Math.max(1, seg), u = i => Math.max(0, Math.min(1, (i - 1) / n)) - .5;
    this.#sheet(n + 2, n + 2, (i, j) => { const lx = u(i) * w, lz = u(j) * d; return [x + lx * c + lz * s, z - lx * s + lz * c]; }, color, lift);
  }
  disc(r, color, x = 0, z = 0, lift = .25, seg = 28) { this.area(r, r, color, x, z, lift, 0, 0, seg); }
  // a round or, with `wob`, a natural outline; `edge(a)` gives the same outline to others
  area(rx, rz, color, x = 0, z = 0, lift = .25, seed = 1, wob = .12, seg = 36) {
    const rings = Math.max(2, Math.min(5, Math.round(Math.max(rx, rz) / 6)));
    this.#sheet(seg, rings + 2, (i, j) => { const a = -i / seg * Math.PI * 2, k = Math.min(1, j / (rings + 1)) * Kit.edge(a, seed, wob); return [x + Math.cos(a) * rx * k, z + Math.sin(a) * rz * k]; }, color, lift, true);
  }
  static edge(a, seed = 1, wob = .12) { return 1 + wob * (.6 * Math.sin(a * 2 + seed) + .45 * Math.sin(a * 3 + seed * 2.1) + .3 * Math.sin(a * 5 + seed * 3.7)); }
  // a path through points [[x, z], …], softly bent; `rise(t, side)` lifts it
  path(pts, w, color, lift = .33, {closed = false, step = 1.6, rise = null} = {}) {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), closed), n = Math.max(2, Math.round(cv.getLength() / step)), P = cv.getSpacedPoints(n), m = rise ? 6 : 4;
    const S = rise ? [-.5, -.5, -.25, 0, .25, .5, .5] : [-.5, -.5, 0, .5, .5];
    this.#sheet(m, n, (i, j) => { const p = P[j], q = P[Math.min(n, j + 1)], o = P[Math.max(0, j - 1)], q2 = closed && j === n ? P[1] : q, o2 = closed && j === 0 ? P[n - 1] : o; let dx = q2.x - o2.x, dz = q2.z - o2.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const s = S[i] * w; return [p.x + dz * s, p.z - dx * s, rise ? rise(j / n, S[i] * 2) : 0]; }, color, lift, null);
  }
  // a planted row: hedge, vines, crops; `level` = on a floor instead of on the ground
  hedge(pts, w, h, color, {step = 1.4, lift = -.1, seed = 1, wild = .16, level = false} = {}) {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1]))), n = Math.max(2, Math.round(cv.getLength() / step)), P = cv.getSpacedPoints(n), pos = [], idx = [];
    const S = [[-.5, 0], [-.52, .55], [-.3, .95], [.3, .95], [.52, .55], [.5, 0]], m = S.length;
    for (let j = 0; j <= n; j++) {
      const p = P[j], q = P[Math.min(n, j + 1)], o = P[Math.max(0, j - 1)]; let dx = q.x - o.x, dz = q.z - o.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const y = (level ? 0 : this.ground(p.x, p.z)) + lift, end = j === 0 || j === n ? .55 : 1;
      S.forEach(([a, b], i) => { const f = (1 + wild * Math.sin(j * 1.9 + i * 2.3 + seed)) * end, s = a * w * f; pos.push(p.x + dz * s, y + b * h * (1 + wild * Math.sin(j * 1.3 + i + seed * 2)) * (end < 1 ? .8 : 1), p.z - dx * s); });
      if (j) for (let i = 0; i < m - 1; i++) { const a = (j - 1) * m + i, b = a + 1, c = a + m, d = c + 1; idx.push(a, c, b, b, c, d); }
    }
    for (const o of [0, n * m]) for (let i = 1; i < m - 1; i++) o ? idx.push(o, o + i + 1, o + i) : idx.push(o, o + i, o + i + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    this.as(this.kind || KIND.natural, () => this.add(g, color, Kit.m()));
  }
  // where a frame's spot lies for the kit as a whole
  #out(x, z) { const f = this.F; return f ? [f.x + x * f.cos + z * f.sin, f.z - x * f.sin + z * f.cos] : [x, z]; }
  tree(x, z, kind = 'leaf', s = 1, color = null, dy = 0) { [x, z] = this.#out(x, z); this.trees.push({x, z, kind, s, color, dy}); }
  block(x, z, r) { [x, z] = this.#out(x, z); this.solid.push({x, z, r}); }
}
