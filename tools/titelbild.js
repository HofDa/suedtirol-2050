// The 2050 half of the picture on the start page: a vision of Meran that is meant
// to make pupils think further than solar panels and trees. It is only used to take
// the picture: node tools/titelbild.mjs. The example town itself does not contain it.
//
// One green path runs over the roofs, circles above the Passer and leads to three
// planted towers. Everything else hangs on that line. Metres, x to the east,
// z to the south, 0/0 is the centre of the Meran map.
import * as THREE from '../vendor/three.js';
import {Kit, KIND, C, crease} from '../js/kit.js';
import {human} from '../js/parts.js';
import {mainMaterial} from '../js/materials.js';
import {makeForest} from '../js/nature.js';

const TAU = Math.PI * 2, {sin, cos, abs, max, min, hypot, PI} = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t;
const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const CREAM = '#fbf3e4', SHELL = '#fffaf0', TIMBER = '#d79a5e', TIMBER2 = '#b97a45', CORAL = '#ff7a5c', SUN = '#ffc94d', AQUA = '#37bfc0', LILAC = '#a58be0';
const LEAF = ['#4fae6a', '#6cc06b', '#93d06a', '#2f9470', '#b9dc6b'], GRASS = '#8fd06c', BLOOM = ['#ff8f7a', '#ffd257', '#ffffff', '#c79bf0', '#ff9fc0'];

// The view for both halves of the slider: target x, z, height; camera offset; field of view.
export const VIEW = {x: 80, z: 60, up: 70, dx: -260, dy: 60, dz: 150, fov: 55};

// ---------- surfaces between outlines ----------
class Skin {
  constructor() { this.p = []; }
  tri(a, b, c, out) {
    const n = V().subVectors(b, a).cross(V().subVectors(c, a));
    if (n.dot(out) < 0) [b, c] = [c, b];
    this.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  }
  // a band between two rows of points; `out(mid)` says which way it faces
  band(A, B, out, closed = false) {
    const n = A.length, m = closed ? n : n - 1, mid = V();
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % n; mid.addVectors(A[i], B[j]).multiplyScalar(.5); const o = out(mid, i);
      this.tri(A[i], B[i], A[j], o); this.tri(A[j], B[i], B[j], o);
    }
    return this;
  }
  fan(c, A, out) { for (let i = 0; i < A.length; i++) this.tri(c, A[i], A[(i + 1) % A.length], out); return this; }
  to(k, color, kind = KIND.plain, deg = 42) {
    if (!this.p.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    k.as(kind, () => k.add(deg ? crease(g, deg) : g, color, Kit.m()));
  }
}
const UPW = V(0, 1, 0), DOWN = V(0, -1, 0);

// a plant that hangs over an edge
function trail(k, x, y, z, l, w, c, i) { for (let j = 0, n = max(2, Math.round(l / w * 1.1)); j < n; j++) { const t = j / (n - 1); k.lump(w * (1 - t * .55), c, x + sin(i + j) * w * .18, y - t * l, z + cos(i + j) * w * .18, 1.15, i + j, 1); } }

// ---------- the green path ----------
// pts [[x, y, z], …] is the middle of the deck. Returns points along it for people and trees.
function skyPath(k, trees, H, pts, {w = 12, closed = false, seed = 1, post = 34, wet = () => false, solid = () => false, treeEvery = 11, big = 1} = {}) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed, 'centripetal'), L = cv.getLength(), n = Math.round(L / 2.2), R = rnd(seed * 7919 + 3);
  const P = cv.getSpacedPoints(n); if (closed) P.pop();
  const side = P.map((p, i) => { const a = P[closed ? (i + P.length - 1) % P.length : max(0, i - 1)], b = P[closed ? (i + 1) % P.length : min(P.length - 1, i + 1)], d = V(b.x - a.x, 0, b.z - a.z).normalize(); return V(-d.z, 0, d.x); });
  const row = (u, y) => P.map((p, i) => { const q = typeof u === 'function' ? u(i) : u; return V(p.x + side[i].x * q, p.y + y, p.z + side[i].z * q); });
  const h = w / 2, wander = i => sin(i * .11 + seed) * h * .28, up = () => UPW;
  const lane = 2.1, g1 = new Skin(), path = new Skin(), rim = new Skin(), hull = new Skin();
  const Lg = row(-h + .5, .1), Ll = row(i => wander(i) - lane, .34), Lr = row(i => wander(i) + lane, .34), Rg = row(h - .5, .1);
  g1.band(Lg, Ll, up, closed).band(Lr, Rg, up, closed); path.band(Ll, Lr, up, closed);
  for (const s of [-1, 1]) {
    const o = (m, i) => V(side[i].x * s, 0, side[i].z * s), inn = (m, i) => V(-side[i].x * s, 0, -side[i].z * s);
    const a = row(s * (h - .5), .1), b = row(s * (h - .5), 1.15), c = row(s * h, 1.15), d = row(s * (h + .25), -.5), e = row(s * h * .72, -1.7), f = row(0, -2.5);
    rim.band(a, b, inn, closed).band(b, c, up, closed).band(c, d, o, closed);
    hull.band(d, e, () => DOWN, closed).band(e, f, () => DOWN, closed);
  }
  if (!closed) for (const i of [0, P.length - 1]) { const c = [h, -h].map(q => V(P[i].x + side[i].x * q, P[i].y + 1, P[i].z + side[i].z * q)), d = V(P[i].x, P[i].y - 2.5, P[i].z), o = V().subVectors(P[i], P[i ? i - 1 : 1]); rim.tri(c[0], c[1], d, o); }
  g1.to(k, GRASS, KIND.natural); path.to(k, '#f3dcae', KIND.plain); rim.to(k, SHELL); hull.to(k, TIMBER);
  const at = (i, u, y = .35) => V(P[i].x + side[i].x * u, P[i].y + y, P[i].z + side[i].z * u);
  // planting beside the lane
  const step = max(1, Math.round(treeEvery / 2.2));
  for (let i = 1; i < P.length - 1; i++) {
    if (i % step === 0) { const s = (i / step) % 2 ? 1 : -1, u = s * (h - 2 - R() * .8); if (abs(u - wander(i)) > lane + .4) { const q = at(i, u); trees.push({x: q.x, z: q.z, y: q.y, kind: 'leaf', s: (.72 + R() * .42) * big, color: LEAF[R() * 5 | 0]}); } }
    for (const s of [-1, 1]) if (R() < .62) { const u = s * (h - .95 - R() * .7), q = at(i, u, .3); if (abs(u - wander(i)) > lane) k.lump(.55 + R() * .75, R() < .16 ? BLOOM[R() * 5 | 0] : LEAF[R() * 5 | 0], q.x, q.y, q.z, .8, i, 1); }
    // green hangs over the edge
    for (const s of [-1, 1]) if (R() < .38) { const q = at(i, s * (h + .15), .9), l = .9 + R() * 1.9; trail(k, q.x, q.y, q.z, l, .52, LEAF[R() * 5 | 0], i); }
  }
  // posts like trees with open arms
  const ps = Math.round(post / 2.2);
  for (let i0 = Math.round(ps * .5); i0 < P.length; i0 += ps) {
    let i = i0; for (let d = 1; d <= 6 && solid(P[i].x, P[i].z); d++) for (const e of [i0 - d, i0 + d]) if (P[e] && solid(P[i].x, P[i].z)) i = e;
    if (solid(P[i].x, P[i].z)) continue;
    const p = P[i], y0 = H(p.x, p.z), top = p.y - 1.9; if (wet(p.x, p.z) || top - y0 < 5) continue;
    const j = mix(y0, top, .5);
    k.as(KIND.plain, () => { k.bar(p.x, y0 - 1, p.z, p.x, j, p.z, 1.15, SHELL, 14, .72); for (const s of [-1, 1]) for (const t of [-1, 1]) { const f = V(side[i].z, 0, -side[i].x).multiplyScalar(t * 4.4); k.bar(p.x, j - .3, p.z, p.x + side[i].x * s * h * .72 + f.x, top + .35, p.z + side[i].z * s * h * .72 + f.z, .66, SHELL, 10, .34); } });
  }
  return {P, side, at, wander, n: P.length};
}

function walkers(k, way, every, seed, kidShare = .4) {
  const R = rnd(seed * 31 + 7), pal = [CORAL, SUN, AQUA, LILAC, '#ffffff', '#3d6fb4', '#ff9fc0'];
  for (let i = 4; i < way.n - 3; i += max(2, Math.round(every * (.5 + R()) / 2.2))) {
    const p = way.at(i, way.wander(i) + (R() - .5) * 2.6, .4), d = way.side[i], ry = Math.atan2(-d.z, d.x) + (R() < .5 ? 0 : PI);
    k.in(p.x, p.z, ry, () => human(k, {shirt: pal[R() * 7 | 0], h: R() * 90 | 0, kid: R() < kidShare, stride: .3, arms: R() < .2 ? 'wave' : 'down'}), p.y);
  }
}

// ---------- towers that carry gardens ----------
function gardenTower(k, trees, H, x, z, {R = 17, h = 180, lobes = 3, wob = .2, twist = 1.1, seed = 1, lean = [0, 0], fh = 5.6, accent = TIMBER, glass = '#4fb6c2'}) {
  const y0 = min(...Array.from({length: 16}, (_, i) => H(x + cos(i / 16 * TAU) * R, z + sin(i / 16 * TAU) * R))) - 1, n = Math.round(h / fh), S = 54, rr = rnd(seed * 104729 + 11);
  const body = t => .84 + .32 * sin(PI * min(1, t * .98 + .10)) ** 1.5 - .20 * max(0, t - .72) / .28; // slim foot, full middle, narrow head
  const at = (t, a, inset, y) => { const q = (R * body(t) - inset) * (1 + wob * cos(lobes * (a - twist * t * TAU / lobes * 1.6))); return V(x + lean[0] * t * t + cos(a) * q, y, z + lean[1] * t * t + sin(a) * q); };
  const ringAt = (t, inset, y) => Array.from({length: S}, (_, i) => at(t, i / S * TAU, inset, y));
  const cAt = (t, y) => V(x + lean[0] * t * t, y, z + lean[1] * t * t), out = t => m => V(m.x - cAt(t, 0).x, 0, m.z - cAt(t, 0).z);
  const slab = new Skin(), soffit = new Skin(), glassA = new Skin(), glassB = new Skin(), floor = new Skin();
  const sky = i => i > 2 && i < n - 2 && (i + seed) % 8 < 2; // open garden storeys
  for (let i = 1; i <= n; i++) {
    const t = i / n, y = y0 + i * fh, O = ringAt(t, 0, y + .95), U = ringAt(t, .3, y - .75), I = ringAt(t, .55, y + .95), D = ringAt(t, .55, y + .1), G = ringAt(t, 3, y + .1), N = ringAt(t, 3, y - .75);
    slab.band(O, U, out(t), true).band(O, I, () => UPW, true); floor.band(D, G, () => UPW, true); soffit.band(U, N, () => DOWN, true);
    if (i === n) floor.fan(cAt(t, y + .1), G, UPW);
    if (i < n && !sky(i)) { const t2 = (i + 1) / n, A = ringAt(t, 3, y), B = ringAt(t2, 3, y + fh - .7); for (let j = 0; j < S; j++) { const e = (j + 1) % S; ((j / 3 | 0) % 3 ? glassA : glassB).band([A[j], A[e]], [B[j], B[e]], out(t)); } }
    if (sky(i)) for (let j = 0; j < 9; j++) { const a = at(t, j / 9 * TAU, 4.2, y), b = at(t, (j + .7) / 9 * TAU, 4.2, y + fh); k.as(KIND.plain, () => k.bar(a.x, a.y, a.z, b.x, b.y, b.z, .42, accent, 7)); }
    // plants on the edge of every storey
    const dense = sky(i) ? 26 : 17;
    for (let j = 0; j < dense; j++) if (rr() < .82) {
      const a = (j + rr()) / dense * TAU, q = at(t, a, 1.25, y + 1), s = 1.05 + rr() * 1.35; k.lump(s, rr() < .07 ? BLOOM[rr() * 5 | 0] : LEAF[rr() * 5 | 0], q.x, q.y, q.z, .86, j + i, 1);
      if (rr() < .55) { const e = at(t, a, -.1, y + .9), l = 1.6 + rr() * 2.8; trail(k, e.x, e.y, e.z, l, .85, LEAF[rr() * 5 | 0], i + j); }
    }
    if (sky(i) || i === n || rr() < .5) for (let j = 0, m = sky(i) ? 8 : i === n ? 10 : 2; j < m; j++) { const a = (j + rr() * .8) / m * TAU, q = at(t, a, i === n && j % 2 ? R * .45 : 1.7, y + .3); trees.push({x: q.x, z: q.z, y: q.y, kind: 'leaf', s: i === n ? .95 + rr() * .55 : sky(i) ? .8 + rr() * .25 : .5 + rr() * .16, color: LEAF[rr() * 5 | 0]}); }
  }
  // stem and foot
  const A = ringAt(0, 5, y0), B = ringAt(1 / n, 3, y0 + fh - .5); glassA.band(A, B, out(0), true);
  slab.to(k, SHELL, KIND.plain, 30); soffit.to(k, accent, KIND.plain, 0); floor.to(k, GRASS, KIND.natural, 0); glassA.to(k, glass, KIND.plain, 30); glassB.to(k, '#bdeae6', KIND.plain, 30);
  // three timber ribs wind up the outside
  k.as(KIND.plain, () => { for (let r = 0; r < lobes; r++) { const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = r / lobes * TAU + twist * t * TAU / lobes * 1.6, q = at(t, a, -.35, y0 + h * t * .985 + 1); pts.push([q.x, q.y, q.z]); } k.tube(pts, .72, accent, 90, 8); } });
  return {top: cAt(1, y0 + h), level: y => max(.05, min(.95, (y - y0) / h)), at: (t, a, inset = 0) => at(t, a, inset, y0 + Math.round(t * n) * fh)};
}
function skyBridge(k, trees, a, b, w = 7) { const m = V().addVectors(a, b).multiplyScalar(.5); m.y += 3; return skyPath(k, trees, () => -999, [a.toArray(), m.toArray(), b.toArray()], {w, post: 1e6, treeEvery: 12, seed: 5, big: .6}); }

// ---------- in the air ----------
// a quiet cargo ship with the shape of a whale; solar cells on its back
function airship(k, x, y, z, ry, s = 1) {
  k.in(x, z, ry, () => {
    const N = 44, M = 36, len = 92 * s, rad = u => 13.8 * s * (u < .38 ? Math.sqrt(max(0, 1 - ((.38 - u) / .38) ** 2)) : max(.05, cos((u - .38) / .62 * PI / 2) ** .92));
    const pt = (u, a) => V(cos(a) * rad(u) * 1.12, sin(a) * rad(u) * (sin(a) < 0 ? .86 : 1) + s * 5.5 * max(0, u - .55) ** 1.5 * 3, (.5 - u) * len);
    const top = new Skin(), belly = new Skin(), solar = new Skin(), line = new Skin();
    for (let j = 0; j < M; j++) { const a0 = j / M * TAU, a1 = (j + 1) / M * TAU, am = (a0 + a1) / 2, A = [], B = []; for (let i = 0; i <= N; i++) { const u = (i / N) ** 1.7; A.push(pt(u, a0)); B.push(pt(u, a1)); }
      const e = sin(am), skin = e < -.17 ? belly : e < .06 ? line : top; skin.band(A, B, m => V(m.x, m.y - s * 2, 0)); }
    for (let j = 0; j < 6; j++) for (let i = 5; i < 24; i++) { const a = PI / 2 + (j - 2.5) * .24, g = q => q.multiplyScalar(1), l = (u, b) => { const p = pt(u, b), c = pt(u, PI / 2); return g(V(p.x * 1.018, (p.y) * 1.018 + .02 * s, p.z)); }; const u0 = i / N + .003, u1 = (i + 1) / N - .003; solar.band([l(u0, a - .11), l(u1, a - .11)], [l(u0, a + .11), l(u1, a + .11)], () => UPW); }
    top.to(k, '#58b7d6'); belly.to(k, SHELL); line.to(k, '#ffd98a'); solar.to(k, '#2d5f8e', KIND.plain, 0);
    k.as(KIND.plain, () => {
      const T = pt(1, 0); // tail fluke
      for (const q of [-1, 1]) {
        const f = (P, y0, th, c) => { const up = P.map(([a, b]) => V(q * a * s, y0 + th * s + abs(a) * s * .10, b * s)), lo = up.map(p => V(p.x, p.y - th * 2 * s, p.z)), mid = up.reduce((m, p) => m.add(p), V()).multiplyScalar(1 / up.length), ml = mid.clone(); ml.y -= th * 2 * s; new Skin().fan(mid, up, UPW).fan(ml, lo, DOWN).band(up, lo, m => V(m.x - mid.x, 0, m.z - mid.z), true).to(k, c, KIND.plain, 0); };
        f([[0, -38], [6, -43], [13, -52], [19, -58], [14, -56.5], [7, -55], [0, -51]], T.y, .7, '#3a9cc2');
        f([[11.5, 17], [17, 13], [25, 3], [30, -7], [23, -4], [15, 1], [11.5, 4]], -3.6 * s, .6, '#3a9cc2');
      }
      // cabin with a garden deck
      k.loaf(8 * s, 4.6 * s, 34 * s, 2 * s, SHELL, 0, -16.2 * s, 7 * s, 8 * s); k.box(8.2 * s, 1.5 * s, 27 * s, '#4fb6c2', 0, -14.2 * s, 7 * s); k.box(8.6 * s, .5 * s, 28 * s, CORAL, 0, -14.9 * s, 7 * s);
      for (let i = 0; i < 4; i++) for (const q of [-1, 1]) k.bar(q * 3.2 * s, -12 * s, (17 - i * 7) * s, q * 5 * s, -9 * s, (17 - i * 7) * s, .3 * s, TIMBER, 6);
    });
  }, y);
}
// a wind turbine that floats where the wind is steady, held by one rope
function windRing(k, H, x, y, z, ry, s, c) {
  k.in(x, z, ry, () => k.as(KIND.plain, () => {
    const pr = [[12, -5], [13.6, -6.4], [15.4, -5], [16, 0], [14.6, 5], [12.6, 6.6], [11.6, 5]], A = pr.map(([r, d]) => Array.from({length: 48}, (_, i) => V(cos(i / 48 * TAU) * r * s, sin(i / 48 * TAU) * r * s, -d * s)));
    pr.forEach((q, i) => { const e = (i + 1) % pr.length, m = [(q[0] + pr[e][0]) / 2 - 13.8, -(q[1] + pr[e][1]) / 2]; new Skin().band(A[i], A[e], v => { const l = hypot(v.x, v.y); return V(v.x / l * m[0], v.y / l * m[0], m[1]); }, true).to(k, i === 2 || i === 3 ? c : SHELL, KIND.plain, 50); });
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .4, L = 11.2 * s, B = [V(cos(a) * s, sin(a) * s, .5), V(cos(a + .24) * L * .4, sin(a + .24) * L * .4, .9), V(cos(a) * L, sin(a) * L, .2), V(cos(a - .07) * L * .5, sin(a - .07) * L * .5, -.6)], m = V(cos(a) * L * .45, sin(a) * L * .45, .1); new Skin().fan(m, B, V(0, 0, 1)).fan(m, B, V(0, 0, -1)).to(k, c, KIND.plain, 0); k.bar(0, 0, 0, cos(a + 1.05) * 12 * s, sin(a + 1.05) * 12 * s, 0, .22 * s, '#8fa3a8', 5); }
    k.ball(1.5 * s, SHELL, 0, 0, 0, 1, 16);
  }), y);
  k.as(KIND.plain, () => k.tube([[x, y - 13 * s, z], [x + 10, mix(H(x + 30, z), y, .45), z + 4], [x + 30, H(x + 30, z), z + 8]], .16, '#6c8791', 30, 4));
}
function gondolas(k, a, b, sag, n, colors) {
  const at = t => V(mix(a.x, b.x, t), mix(a.y, b.y, t) - sag * 4 * t * (1 - t), mix(a.z, b.z, t)), ry = Math.atan2(b.x - a.x, b.z - a.z), pts = Array.from({length: 25}, (_, i) => at(i / 24).toArray());
  k.as(KIND.plain, () => { k.tube(pts, .22, '#5b7480', 72, 5); });
  for (let i = 0; i < n; i++) { const p = at((i + .5) / n); k.in(p.x, p.z, ry, () => k.as(KIND.plain, () => { k.bar(0, 0, 0, 0, -3, 0, .16, '#5b7480', 5); k.ball(3.1, colors[i % colors.length], 0, -5.9, 0, .96, 20); k.ring(3.0, .75, '#d9f6f3', 0, -5.6, 0, 28, PI / 2, 0, TAU, 8); }), p.y); }
}

// ---------- by the river ----------
function solarFlower(k, H, x, z, s, c, turn = 0) {
  const y = H(x, z); k.in(x, z, turn, () => {
    k.as(KIND.plain, () => {
      k.tube([[0, -1, 0], [.5 * s, 5 * s, 0], [.3 * s, 10 * s, 0], [0, 14 * s, .6 * s]], .46 * s, '#58b368', 22, 9);
      for (const q of [-1, 1]) { const w = new Skin(), m = V(q * 3.4 * s, 5.8 * s, 0), L = [V(.5 * s * q, 4 * s, 0), V(q * 2 * s, 5.2 * s, 1.1 * s), V(q * 5.8 * s, 7.2 * s, 0), V(q * 2.2 * s, 5.6 * s, -1.1 * s)]; w.fan(m, L, UPW).fan(m, L, DOWN).to(k, '#6cc06b', KIND.plain, 0); }
    });
    const n = 8, C0 = V(0, 14 * s, .6 * s), tilt = .42; // petals turned to the sun
    const p = (r, a, lift) => { const X = cos(a) * r, Z = sin(a) * r, Y = lift; return V(C0.x + X, C0.y + Y * cos(tilt) - Z * sin(tilt), C0.z + Z * cos(tilt) + Y * sin(tilt)); };
    const petal = new Skin(), under = new Skin(), cells = new Skin(), N = V(0, cos(tilt), sin(tilt)), M = N.clone().negate();
    for (let i = 0; i < n; i++) { const a = i / n * TAU, w = PI / n * .92, r1 = 1.4 * s, r2 = 5.2 * s, r3 = 7.6 * s, u = .9 * s, o = [p(r1, a - w * .5, .1), p(r2, a - w, u), p(r3 * .93, a - w * .55, u * 1.7), p(r3, a, u * 1.9), p(r3 * .93, a + w * .55, u * 1.7), p(r2, a + w, u), p(r1, a + w * .5, .1)], m = p(4.6 * s, a, u * .9);
      petal.fan(m, o, N); under.fan(p(4.6 * s, a, u * .9 - .12), o.map(q => q.clone().addScaledVector(M, .12)), M);
      cells.band([p(1.6 * s, a - w * .5, .35 * s), p(3.3 * s, a - w * .62, u * .7 + .3)], [p(1.6 * s, a + w * .5, .35 * s), p(3.3 * s, a + w * .62, u * .7 + .3)], () => N); }
    petal.to(k, c, KIND.plain, 0); under.to(k, c, KIND.plain, 0); cells.to(k, '#2f6d97', KIND.plain, 0);
    k.as(KIND.plain, () => k.ball(1.5 * s, SUN, C0.x, C0.y + .35 * s, C0.z + .2 * s, .7, 18));
  }, y);
}
function floatingGarden(k, trees, x, z, y, r, seed) {
  const R = rnd(seed * 97 + 5);
  k.in(x, z, seed, () => {
    k.as(KIND.plain, () => { k.cyl(r, r * .9, .9, SHELL, 0, -.1, 0, 40); k.cyl(r * .93, r * .93, .2, TIMBER, 0, .72, 0, 40); });
    k.as(KIND.natural, () => k.cyl(r * .66, r * .7, .34, GRASS, -r * .1, .84, r * .06, 34));
    for (let i = 0; i < 12; i++) { const a = R() * TAU, q = r * (.35 + R() * .3); k.lump(.5 + R() * .7, R() < .3 ? BLOOM[R() * 5 | 0] : LEAF[R() * 5 | 0], cos(a) * q - r * .1, 1.3, sin(a) * q, .8, i, 1); }
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + 1; k.in(cos(a) * r * .82, sin(a) * r * .82, -a + (i % 2 ? PI / 2 : -PI / 2), () => human(k, {shirt: [CORAL, SUN, AQUA, '#ffffff'][i], h: i * 23 + seed, kid: i % 2 === 0, sit: i === 1, arms: i === 2 ? 'wave' : 'down'}), i === 1 ? .5 : .92); }
  }, y);
  for (let i = 0; i < 3; i++) { const a = seed + i * 2.2; trees.push({x: x + cos(a) * r * .3, z: z + sin(a) * r * .3, y: y + 1, kind: 'leaf', s: .55 + R() * .3, color: LEAF[(seed + i) % 5]}); }
}
function boat(k, x, z, y, ry, c, s = 1) {
  k.in(x, z, ry, () => k.as(KIND.plain, () => {
    k.loaf(3 * s, 1.5 * s, 11 * s, .6 * s, SHELL, 0, -.2, 0, 4 * s); k.box(2.6 * s, .16, 7.4 * s, TIMBER, 0, 1.25 * s, 0);
    k.in(0, 0, 0, () => { const A = [], B = []; for (let i = 0; i <= 10; i++) { const t = i / 10; A.push(V(-1.9 * s, (3.6 + sin(t * PI) * .5) * s, (t - .5) * 8 * s)); B.push(V(1.9 * s, (3.6 + sin(t * PI) * .5) * s, (t - .5) * 8 * s)); } new Skin().band(A, B, () => UPW).to(k, c, KIND.plain); new Skin().band(A, B, () => DOWN).to(k, c, KIND.plain); }, 0);
    for (const q of [-1, 1]) for (const t of [-1, 1]) k.bar(q * 1.4 * s, 1.2 * s, t * 3 * s, q * 1.5 * s, 3.7 * s, t * 3 * s, .1, SHELL, 5);
    for (let i = 0; i < 3; i++) k.in((i % 2 - .5) * s, (i - 1) * 2 * s, i, () => human(k, {shirt: [AQUA, CORAL, SUN][i], h: i * 31, sit: true}), 1.1 * s);
  }), y);
}
// a train on a slim beam; bogies are inside, so nothing shows but the pods
function glideTrain(k, H, pts, wet, trainAt, cars = 4) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), L = cv.getLength(), n = Math.round(L / 3), P = cv.getSpacedPoints(n);
  k.as(KIND.plain, () => {
    k.tube(P.filter((_, i) => i % 3 === 0 || i === n).map(p => p.toArray()), .8, SHELL, n, 8);
    for (let i = 6; i < n; i += 13) { const p = P[i], y = H(p.x, p.z); if (!wet(p.x, p.z)) { k.bar(p.x, y - 1, p.z, p.x, p.y - .6, p.z, .85, SHELL, 12, .5); } }
    for (const [t0, col] of trainAt) for (let c = 0; c < cars; c++) {
      const t = t0 + c * 15.4 / L, p = cv.getPointAt(min(1, t)), d = cv.getTangentAt(min(1, t)); k.in(p.x, p.z, Math.atan2(d.x, d.z), () => {
        const nose = c === 0 || c === cars - 1; k.loaf(3.7, 4.1, 14.6, 1.6, SHELL, 0, .9, 0, nose ? 5 : 1.2); k.loaf(3.82, 1.6, nose ? 11.5 : 13, .7, '#38a3b4', 0, 2.55, 0, nose ? 4 : .6); k.loaf(3.86, .62, 14, .25, col, 0, 1.35, 0, nose ? 5 : 1.2);
      }, p.y);
    }
  });
}
function dome(k, shell, trees, H, x, z, r, seed) {
  const y = H(x, z) - r * .12, q = new THREE.IcosahedronGeometry(r, 3).attributes.position, R = rnd(seed * 13 + 1), edges = new Map(), id = v => v.toArray().map(n => Math.round(n * 50)).join();
  for (let i = 0; i < q.count; i += 3) for (let j = 0; j < 3; j++) { const a = V().fromBufferAttribute(q, i + j), b = V().fromBufferAttribute(q, i + (j + 1) % 3); edges.set([id(a), id(b)].sort().join('|'), [a, b]); }
  k.as(KIND.plain, () => { for (const [a, b] of edges.values()) { if (min(a.y, b.y) < -r * .05) continue; k.bar(x + a.x, y + a.y, z + a.z, x + b.x, y + b.y, z + b.z, r * .012 + .1, SHELL, 5); } k.cyl(r * 1.03, r * 1.06, r * .13, SHELL, x, y - r * .02, z, 48); });
  k.as(KIND.natural, () => k.cyl(r * .97, r * .97, .5, GRASS, x, y + r * .11, z, 40));
  shell.push(new THREE.SphereGeometry(r * .985, 40, 16, 0, TAU, 0, PI / 2).translate(x, y, z));
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * .72 * Math.sqrt(i / 9); trees.push({x: x + cos(a) * q, z: z + sin(a) * q, y: y + r * .12, kind: 'leaf', s: r / 26 * (.8 + R() * .5), color: LEAF[i % 5]}); }
}

// ---------- houses that are not built but grown ----------
const BARK = ['#9b6a43', '#b47f52', '#87583a'], ROOM = ['#fff4de', '#f8e3bd', '#fbead0'];
// a living stem through points [[x, y, z], …], thick at the foot and thin at the end
function limb(k, pts, r0, r1, color, steps = 26, seg = 9) {
  const P = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal').getSpacedPoints(steps), rows = []; let u = V(1, 0, 0);
  P.forEach((p, i) => {
    const d = V().subVectors(P[min(steps, i + 1)], P[max(0, i - 1)]).normalize(); u = u.clone().addScaledVector(d, -u.dot(d)); if (u.lengthSq() < .01) u = V(0, 0, 1).addScaledVector(d, -d.z); u.normalize();
    const w = V().crossVectors(d, u), q = mix(r0, r1, (i / steps) ** .8); rows.push(Array.from({length: seg}, (_, j) => { const a = j / seg * TAU; return p.clone().addScaledVector(u, cos(a) * q).addScaledVector(w, sin(a) * q); }));
  });
  const skin = new Skin(); for (let i = 0; i < steps; i++) { const c = P[i]; skin.band(rows[i], rows[i + 1], m => V(m.x - c.x, m.y - (P[i].y + P[i + 1].y) / 2, m.z - c.z), true); }
  skin.fan(P[steps], rows[steps], V().subVectors(P[steps], P[steps - 1])); skin.to(k, color, KIND.plain, 70);
}
// one window that runs round a curved wall: rad(v) is the wall's radius at height v
function panorama(k, c, rad, v0, v1, a0, half, frame, seed = 0) {
  const n = 14, m = 5, at = (i, j, o = 0) => { const a = a0 + (i / n * 2 - 1) * half, v = mix(v0, v1, j / m); return V(c.x + cos(a) * (rad(v) + o), c.y + v, c.z + sin(a) * (rad(v) + o)); }, out = q => V(q.x - c.x, 0, q.z - c.z), dark = new Skin(), pale = new Skin();
  for (let i = 0; i < n; i++) (((i + seed) / 2 | 0) % 3 ? dark : pale).band(Array.from({length: m + 1}, (_, j) => at(i, j, frame * .5)), Array.from({length: m + 1}, (_, j) => at(i + 1, j, frame * .5)), out);
  dark.to(k, '#45b3c1', KIND.plain, 60); pale.to(k, '#c4f0ec', KIND.plain, 60);
  const row = j => Array.from({length: n + 1}, (_, i) => at(i, j, frame * .4).toArray()), col = i => Array.from({length: m + 1}, (_, j) => at(i, j, frame * .4).toArray());
  for (const q of [row(0), row(m)]) limb(k, q, frame, frame, BARK[1], 22, 7); for (const i of [0, n]) limb(k, col(i), frame, frame, BARK[1], 8, 7); for (const i of [4, 7, 10]) limb(k, col(i), frame * .45, frame * .45, SHELL, 8, 6);
}
// `cam` is the angle towards the viewer; rooms and balconies turn that way
function grownHouse(k, trees, H, x, z, {s = 1, seed = 1, cam = 0}) {
  const R = rnd(seed * 7127 + 19), y0 = H(x, z) - .4, at = (a, r, h) => [x + cos(a) * r * s, y0 + h * s, z + sin(a) * r * s], tw = seed % 2 ? 1 : -1, n = 8;
  // the living frame: stems rise from the roots, wind round the rooms and open into the crown
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + R() * .2, t = h => a + tw * h * .062, out = 5.4 + R() * 1.4;
    limb(k, [[0, out + 1.6], [.7, out - .6], [3, 2.9], [6, 2.7], [9.5, 4.5], [13.5, 4.9], [17.5, 3.6], [20.5, 2.3], [23, 3.2], [26, 6 + R() * 2]].map(([h, q]) => at(t(h), q, h)), .82 * s, .34 * s, BARK[i % 3], 34, 8);
  }
  k.as(KIND.plain, () => {
    const L = (pts, c) => k.lathe(pts.map(([q, h]) => [q * s, h * s]), c, x, y0, z, 30);
    L([[2.5, 0], [2.1, 3], [2, 7]], BARK[2]); L([[0, 5.6], [2.3, 6.2], [3.9, 8.8], [4.45, 12], [3.9, 15.2], [2.3, 18], [0, 18.8]], ROOM[seed % 2 ? 0 : 2]); L([[1.6, 17], [1.5, 22], [2.6, 25]], BARK[1]);
  });
  const wall = v => (v < 3.2 ? mix(3.9, 4.45, v / 3.2) : mix(4.45, 3.9, (v - 3.2) / 3.2)) * s, room = V(x, y0 + 8.8 * s, z), wallAt = v => wall(v / s);
  panorama(k, room, wallAt, -.3 * s, 1.9 * s, cam - .1, 1.45, .2 * s, seed); panorama(k, room, wallAt, 3.7 * s, 5.9 * s, cam + .15, 1.45, .2 * s, seed + 1);
  // balconies like bracket fungi
  for (const [h, da, w] of [[7.2, -.35, 3.1], [11.3, .8, 2.7], [11.6, -1.05, 2.5], [16.4, .1, 2.2]]) {
    const [X, Y, Z] = at(cam + da, 4.6 - max(0, h - 13) * .3, h);
    k.as(KIND.plain, () => { k.lathe([[0, -.95 * s], [w * .55 * s, -.6 * s], [w * s, .02 * s], [w * .97 * s, .26 * s], [0, .34 * s]], CORAL, X, Y, Z, 26); k.lathe([[0, -1 * s], [w * .55 * s, -.66 * s], [w * .96 * s, -.05 * s]], '#ffeccb', X, Y, Z, 26); });
    const p = at(cam + da, 5.9 - max(0, h - 13) * .3, h + .34); k.in(p[0], p[2], PI / 2 - cam - da + (R() - .5), () => human(k, {shirt: [SUN, AQUA, '#ffffff', LILAC][R() * 4 | 0], h: R() * 80 | 0, kid: R() < .5, arms: R() < .5 ? 'wave' : 'down'}), p[1]);
    for (let j = 0; j < 3; j++) { const e = at(cam + da + (j - 1) * .36, 4.7 + w * .72, h - .1); trail(k, ...e, (1.3 + R() * 1.6) * s, .42 * s, LEAF[R() * 5 | 0], j + seed); }
  }
  // rooms that hang in the branches like fruit
  const pods = [];
  for (const [i, [da, q, h, w]] of [[1.42, 10, 19.4, 3], [-1.4, 10.4, 15.6, 3.2], [-.42, 8.8, 21.6, 2.6], [.62, 9.4, 14.2, 2.5]].entries()) {
    const a = cam + da + (R() - .5) * .3, c = at(a, q, h), top = at(a, q * .93, h + w * 1.35);
    limb(k, [at(a - tw * .5, 2.6, h - 1), at(a - tw * .2, 4.8, h + w * 1.2), at(a, q * .72, h + w * 1.75), top], .62 * s, .26 * s, BARK[i % 3], 16, 8);
    k.as(KIND.plain, () => { k.lathe([[0, -1.12], [.5, -.98], [.86, -.55], [1, 0], [.86, .5], [.5, .86], [0, 1.02]].map(([a, b]) => [a * w * s, b * w * s]), ROOM[(i + seed) % 3], ...c, 30); k.lathe([[1.0, -.06], [1.09, -.02], [1.0, .04]].map(([a, b]) => [a * w * s, (b - .42) * w * s]), CORAL, ...c, 30); });
    for (let j = 0; j < 7; j++) { const b = j / 7 * TAU, e = [V(0, 1.22, 0), V(cos(b - .5) * .74, .74, sin(b - .5) * .74), V(cos(b) * 1.22, .2, sin(b) * 1.22), V(cos(b + .5) * .74, .74, sin(b + .5) * .74)].map(v => v.multiplyScalar(w * s).add(V(...c))), m = V(cos(b) * .78, .84, sin(b) * .78).multiplyScalar(w * s).add(V(...c)); new Skin().fan(m, e, UPW).to(k, j % 2 ? '#2f86a0' : LEAF[1], KIND.plain, 0); }
    panorama(k, V(...c), v => w * s * Math.sqrt(max(.05, 1 - (v / (w * s)) ** 2)) * 1.01, -.3 * w * s, .3 * w * s, cam + (i % 2 ? .2 : -.2), 1.12, .075 * w * s, i + seed);
    pods.push(V(...c));
  }
  // the crown is alive and keeps growing
  for (let i = 0; i < 34; i++) { const a = i * 2.4, t = i / 34, q = 7.6 * Math.sqrt(t), [X, Y, Z] = at(a, q, 30.6 - t * 4.4 + R() * 1.6); k.lump((2.5 - t * .8 + R() * .5) * s, LEAF[[0, 1, 0, 2, 0, 1, 4, 0, 3][i % 9]], X, Y, Z, .84, i + seed, 3); }
  for (let i = 0; i < 16; i++) { const h = 1 + R() * 20, a = R() * TAU; k.lump((.5 + R() * .5) * s, R() < .2 ? BLOOM[R() * 5 | 0] : LEAF[R() * 5 | 0], ...at(a, h < 5 ? 4.6 - h * .4 : 5, h), .8, i, 1); }
  return {pods, at: (a, h, q = 5.2) => V(...at(a, q, h))};
}
// a bridge of living roots, plaited from both ends
function rootBridge(k, a, b, sag = 2.4) {
  const L = a.distanceTo(b), n = Math.round(L / 1.6), d = V().subVectors(b, a), u = V(-d.z, 0, d.x).normalize(), p = t => V().lerpVectors(a, b, t).add(V(0, -sag * 4 * t * (1 - t), 0)), T = Array.from({length: 13}, (_, i) => i / 12);
  for (let j = 0; j < 4; j++) limb(k, T.map(t => { const w = t * L * .5 + j * TAU / 4; return p(t).addScaledVector(u, cos(w) * 1.15).add(V(0, sin(w) * .5 - .35, 0)).toArray(); }), .34, .34, BARK[j % 3], 40, 7);
  for (const q of [-1, 1]) limb(k, T.map(t => p(t).addScaledVector(u, q * 1.5).add(V(0, 1.25 + abs(t - .5) * 1.4, 0)).toArray()), .2, .2, BARK[1], 30, 6);
  k.as(KIND.plain, () => { for (let i = 0; i <= n; i++) { const c = p(i / n), t = i / n; k.box(2.3, .14, 1.25, i % 2 ? TIMBER : '#e4b27c', c.x, c.y + .12, c.z, Math.atan2(d.x, d.z)); for (const q of [-1, 1]) k.bar(c.x + u.x * q * 1.1, c.y, c.z + u.z * q * 1.1, c.x + u.x * q * 1.5, c.y + 1.25 + abs(t - .5) * 1.4, c.z + u.z * q * 1.5, .08, BARK[2], 5); } });
  for (let i = 1; i < n; i += 2) { const c = p(i / n).addScaledVector(u, i % 4 === 1 ? 1.3 : -1.3); trail(k, c.x, c.y - .2, c.z, 1 + (i * 7 % 5) * .35, .36, LEAF[i % 5], i); }
  for (const [t, c, kid] of [[.36, SUN, true], [.44, AQUA, false], [.68, CORAL, true]]) { const q = p(t); k.in(q.x, q.z, Math.atan2(d.x, d.z), () => human(k, {shirt: c, h: t * 90 | 0, kid, stride: .3}), q.y + .26); }
}

// ---------- the terrace in front: children look at what they came up with ----------
function terrace(k, trees, eye, dir) {
  const ry = Math.atan2(-dir.x, -dir.z); // local -z looks into the picture, +x to the right
  k.in(eye.x, eye.z, ry, () => {
    const Y = -3.5, cx = 9.4, cz = -3.2, R = 8.2, edge = (r, a) => [cx + cos(a) * r, cz + sin(a) * r];
    const ring = (r, y, n = 90) => Array.from({length: n}, (_, i) => { const [x, z] = edge(r, i / n * TAU); return V(x, y, z); }), out = m => V(m.x - cx, 0, m.z - cz);
    const top = new Skin().fan(V(cx, Y, cz), ring(R, Y), UPW); top.to(k, '#e7b57c', KIND.wood, 0);
    new Skin().band(ring(R, Y + .12), ring(R + .22, Y - .55), out, true).band(ring(R, Y + .12), ring(R - .22, Y + .12), () => UPW, true).to(k, SHELL);
    new Skin().band(ring(R + .22, Y - .55), ring(R * .5, Y - 2.4), () => DOWN, true).to(k, TIMBER);
    // slim rail
    k.as(KIND.plain, () => { k.ring(R - .12, .05, TIMBER2, cx, Y + 1.0, cz, 120, PI / 2, 0, TAU, 8); for (let i = 0; i < 40; i++) { const [x, z] = edge(R - .12, i / 40 * TAU); k.bar(x, Y + .1, z, x, Y + 1, z, .022, SHELL, 6); } });
    // the sun is low behind the camera, so the shadows point into the picture
    const shade = (x, z, w, l, y = Y + .012) => new Skin().fan(V(x + .12 * l, y, z - l * .5), Array.from({length: 28}, (_, i) => { const a = i / 28 * TAU, t = (1 - sin(a)) / 2; return V(x + cos(a) * w + t * l * .24, y, z - t * l); }), UPW).to(k, '#bd8650', KIND.wood, 0);
    const kid = (x, z, turn, o) => { shade(x, z + .1, .2, o.kid ? 1 : 1.35); k.in(x, z, turn, () => human(k, {seg: 20, ...o}), Y); };
    // two look out over the town, two build the model, a grown-up listens
    kid(4.25, -8.75, PI + .55, {shirt: CORAL, h: 8, kid: true, arms: 'fore'});
    kid(4.95, -9.35, PI - .35, {shirt: SUN, h: 41, kid: true, arms: 'wave'});
    kid(5.85, -8.45, 1.9, {shirt: AQUA, h: 22, kid: true, arms: 'fore'});
    kid(7.05, -9.75, -.15, {shirt: LILAC, h: 63, kid: true, arms: 'up'});
    kid(8.2, -9.0, -1.35, {shirt: '#3d6fb4', h: 77, arms: 'down'});
    // the model of their town: river, ring, towers, little houses
    shade(6.95, -8.1, .8, 1.5);
    k.in(6.95, -8.5, .3, () => k.as(KIND.plain, () => {
      k.cyl(.1, .26, .62, SHELL, 0, 0, 0, 20); k.cyl(.92, .86, .07, SHELL, 0, .62, 0, 48); k.cyl(.84, .84, .04, '#a9dd8a', 0, .69, 0, 44); k.tube([[-.8, .73, .16], [-.3, .73, -.1], [.25, .73, .14], [.8, .73, -.05]], .06, AQUA, 26, 8);
      for (const [x, z, h, c] of [[.36, -.34, .52, SHELL], [.55, -.18, .36, SHELL], [-.5, -.42, .4, SHELL]]) { k.lathe([[.055, 0], [.085, h * .45], [.05, h]], c, x, .72, z, 18); for (let i = 0; i < 4; i++) k.ring(.078, .014, LEAF[i], x, .78 + h * i * .24, z, 18, PI / 2, 0, TAU, 6); k.ball(.07, LEAF[1], x, .74 + h, z, .7, 14); }
      for (const [x, z, c] of [[-.2, -.42, CORAL], [-.05, -.55, SUN], [-.36, .42, CORAL], [-.12, .5, '#ffffff'], [.12, .42, SUN], [.38, .44, CORAL], [.12, -.36, '#ffffff'], [-.62, -.12, SUN]]) { k.box(.12, .09, .14, '#ffffff', x, .72, z, x * 3); k.gable(.14, .08, .16, c, x, .81, z, x * 3); }
      k.ring(.2, .022, SHELL, 0, .9, .02, 34, PI / 2 - .3, 0, TAU, 8); for (let i = 0; i < 9; i++) k.ball(.035, LEAF[i % 5], cos(i * .7) * .2, .93 - sin(i * .7) * .055, .02 + sin(i * .7) * .19, 1, 8);
    }), Y);
    // flowers and grasses along the edge
    const R1 = rnd(77);
    for (let i = 0; i < 64; i++) { const a = PI * (.86 + i / 64 * .86), [x, z] = edge(R + .2, a), s = .1 + R1() * .13; k.lump(s, i % 6 === 0 ? BLOOM[(i / 6 | 0) % 5] : LEAF[R1() * 5 | 0], x, Y + .05 + R1() * .08, z, .9, i, 2); if (i % 3 === 0) k.as(KIND.natural, () => k.bar(x, Y, z, x - .05, Y - .4 - R1() * .5, z, .1, LEAF[R1() * 4 | 0], 7, .02)); }
    k.as(KIND.plain, () => k.lathe([[0, 0], [.4, 0], [.56, .6], [.5, .6], [.48, .5], [0, .5]], CORAL, 9.5, Y, -10.05, 30));
    for (let i = 0; i < 26; i++) { const a = R1() * TAU, q = R1() * .42; k.lump(.13 + R1() * .14, i % 5 === 0 ? BLOOM[(i / 5 | 0) % 5] : LEAF[R1() * 5 | 0], 9.5 + cos(a) * q, Y + .62 + R1() * .6, -10.05 + sin(a) * q, .95, i, 2); }
  }, eye.y);
}

// Flat roofs near the camera turn into gardens: the roof surfaces of the real houses, planted.
function greenRoofs(k, trees, world, H, box) {
  const [x0, x1, z0, z1] = box, a = V(), b = V(), c = V(), n = V(), R = rnd(4711), skin = new Skin(); let area = 0;
  world.root.updateMatrixWorld(true);
  world.root.traverse(m => {
    if (!m.isMesh || m.isInstancedMesh || !m.geometry.attributes.color || !m.geometry.attributes.position) return;
    for (let o = m; o; o = o.parent) if (o.name === 'vision') return;
    const p = m.geometry.attributes.position, q = m.geometry.attributes.color, ix = m.geometry.index, N = ix ? ix.count : p.count;
    for (let i = 0; i < N; i += 3) {
      const t = ix ? [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)] : [i, i + 1, i + 2];
      a.fromBufferAttribute(p, t[0]).applyMatrix4(m.matrixWorld); if (a.x < x0 || a.x > x1 || a.z < z0 || a.z > z1) continue;
      b.fromBufferAttribute(p, t[1]).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(p, t[2]).applyMatrix4(m.matrixWorld);
      n.subVectors(b, a).cross(c.clone().sub(a)); const A = n.length() / 2; if (A < 9 || n.y / (2 * A) < .985) continue;
      if (a.y - H(a.x, a.z) < 7) continue;
      const blue = q.getZ(t[0]) % 2; if (blue > q.getX(t[0]) * 1.25) continue; // solar panels and skylights stay
      const l = v => v.clone().setY(v.y + .3); skin.tri(l(a), l(b), l(c), UPW); area += A;
      for (let j = 0, m2 = A / 13 + R(); j < m2; j++) {
        let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } u = .08 + u * .84; v = .08 + v * .84 * (1 - u) / (1 - u + .001); if (u + v > .94) continue;
        const X = a.x + (b.x - a.x) * u + (c.x - a.x) * v, Z = a.z + (b.z - a.z) * u + (c.z - a.z) * v, w = R();
        if (w < .2) trees.push({x: X, z: Z, y: a.y + .3, kind: 'leaf', s: .48 + R() * .3, color: LEAF[R() * 5 | 0]}); else k.lump(.5 + R() * .8, w < .45 ? BLOOM[R() * 5 | 0] : LEAF[R() * 5 | 0], X, a.y + .5, Z, .75, j + i, 1);
      }
    }
  });
  skin.to(k, GRASS, KIND.natural, 0); return Math.round(area);
}

export function build(world) {
  const H = world.H, wet = (x, z) => Boolean(world.wet?.(x, z)), k = new Kit(H), trees = [], shell = [], solid = (x, z) => Boolean(world.solidAt?.(x, z));
  // the path: over the roofs of the old school quarter, once around above the river, on to the towers
  const ringC = V(112, 0, 150), r0 = 56, loop = Array.from({length: 20}, (_, i) => { const a = i / 20 * TAU; return [ringC.x + cos(a) * r0, 36 + 13 * cos(a + .52), ringC.z + sin(a) * r0]; });
  const ring = skyPath(k, trees, H, loop, {w: 14, closed: true, seed: 2, post: 37, wet, solid, treeEvery: 13});
  const west = skyPath(k, trees, H, [[-196, 38, -84], [-150, 34, -66], [-116, 27, -22], [-84, 24, 26], [-44, 26, 46], [-8, 31, 40], [28, 32, 58], [47, 29, 96], [57, 25, 136]], {w: 12, seed: 4, wet, solid, post: 30, treeEvery: 10});
  const east = skyPath(k, trees, H, [[158, 42.5, 180], [184, 43, 198], [216, 43, 206], [252, 44, 218]], {w: 12, seed: 6, wet, solid, treeEvery: 10});
  walkers(k, ring, 8, 1); walkers(k, west, 9, 2); walkers(k, east, 9, 3);

  const A = gardenTower(k, trees, H, 268, 224, {R: 20, h: 240, seed: 2, twist: 1.0, lean: [10, -6]});
  const B = gardenTower(k, trees, H, 318, 292, {R: 18, h: 172, seed: 5, twist: -1.1, lean: [4, 10], accent: CORAL, glass: '#6fc7c0'});
  const D = gardenTower(k, trees, H, 338, 214, {R: 14, h: 128, seed: 8, twist: 1.3, lean: [8, -4]});
  const bridge = (P, t, a, Q, b) => { const p = P.at(t, a, 1); skyBridge(k, trees, p, Q.at(Q.level(p.y), b, 1)); };
  bridge(A, .52, 1.05, B, -2.0); bridge(A, .33, -.2, D, PI - .1);
  const E = gardenTower(k, trees, H, 40, -452, {R: 20, h: 176, seed: 3, twist: 1.0, lean: [-6, 4]}), F = gardenTower(k, trees, H, 108, -486, {R: 16, h: 120, seed: 6, twist: -1.2, lean: [6, 2], accent: '#e2a05f'});
  bridge(E, .5, -.4, F, PI - .4);

  const hill = V(300, H(300, -560) + 26, -560);
  gondolas(k, hill, A.at(.66, -2.3), 30, 7, [CORAL, SUN, AQUA, SHELL]); gondolas(k, E.at(.8, -.4), hill, 14, 4, [SUN, CORAL, AQUA]);

  airship(k, 146, 186, 98, -2.2, 1.35); airship(k, 520, 300, -470, -2.5, 1); airship(k, 900, 330, -140, .5, .9);
  windRing(k, H, 150, 238, -330, -.9, 1.15, CORAL); windRing(k, H, 250, 262, -420, -.8, 1.15, SUN); windRing(k, H, 300, 214, -500, -.9, 1.1, AQUA);

  glideTrain(k, H, [[-150, 15, 178], [-104, 15, 164], [-60, 15, 151], [-14, 15, 143], [30, 15, 133], [70, 15, 125], [120, 16, 122], [170, 17, 119], [230, 18, 123], [300, 19, 139], [370, 19, 159], [450, 19, 192], [540, 20, 246]], wet, [[.135, CORAL], [.50, SUN]]);

  for (const [x, z, s, c, t] of [[-42, 133, .78, CORAL, -.9], [12, 126, .9, SUN, -1.1], [-14, 196, .82, '#ff9fc0', -.8], [18, 194, .95, SUN, -1.0], [46, 186, .85, CORAL, -.9], [152, 186, 1.05, '#ff9fc0', -.8], [184, 190, .95, SUN, -1], [160, 116, 1, CORAL, -1.1], [206, 192, .9, CORAL, -.9]]) solarFlower(k, H, x, z, s, c, t);
  const wl = (x, z) => H(x, z) + .5;
  for (const [x, z, r, s] of [[-26, 171, 6.4, 1], [2, 158, 5.4, 2], [22, 168, 7.2, 3], [66, 150, 7.5, 4], [150, 152, 9, 5], [196, 150, 8, 6]]) floatingGarden(k, trees, x, z, wl(x, z), r, s);
  boat(k, -6, 174, wl(-6, 174), -1.2, CORAL, .9); boat(k, 46, 158, wl(46, 158), 1.9, SUN, 1); boat(k, 122, 146, wl(122, 146), -1.4, AQUA, 1.1);

  for (const [x, z, r, s] of [[222, -556, 40, 1], [282, -520, 27, 2], [172, -590, 25, 3], [430, 330, 44, 4], [505, 372, 32, 5]]) dome(k, shell, trees, H, x, z, r, s);

  // grown houses between the old ones: one group in the middle, one on the left, one by the path
  const cam = (x, z) => Math.atan2(VIEW.z + VIEW.dz - z, VIEW.x + VIEW.dx - x), grow = (x, z, o) => Object.assign(grownHouse(k, trees, H, x, z, {cam: cam(x, z), ...o}), {x, z});
  const link = (P, hp, Q, hq) => { const a = Math.atan2(Q.z - P.z, Q.x - P.x); rootBridge(k, P.at(a, hp), Q.at(a + PI, hq)); };
  const g1 = grow(-90, 124, {s: 1.5, seed: 1}), g2 = grow(-66, 92, {s: 1.15, seed: 2}), g3 = grow(-2, 86, {s: 1.5, seed: 3}), g4 = grow(-24, 64, {s: 1.2, seed: 4}), g5 = grow(-133, 40, {s: 1.3, seed: 5}), g6 = grow(-103, 44, {s: 1.12, seed: 6});
  link(g1, 11.5, g2, 14.2); link(g3, 11.5, g4, 14); link(g5, 11.5, g6, 13);

  const roofs = greenRoofs(k, trees, world, H, [-190, 330, -260, 330]);
  const eye = V(VIEW.x + VIEW.dx, H(VIEW.x, VIEW.z) + VIEW.dy, VIEW.z + VIEW.dz);
  terrace(k, trees, eye, V(-VIEW.dx, 0, -VIEW.dz).normalize());

  const g = new THREE.Group(); g.name = 'vision';
  const m = new THREE.Mesh(k.geometry(), mainMaterial()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m);
  const wood = makeForest(trees.map(t => ({...t, dy: t.y - H(t.x, t.z)})), H, 'summer'); g.add(wood);
  const glass = new THREE.MeshLambertMaterial({color: '#c9f4f1', emissive: '#5fc3c9', emissiveIntensity: .35, transparent: true, opacity: .46, depthWrite: false});
  for (const s of shell) g.add(new THREE.Mesh(s, glass));
  g.userData = {update: c => wood.userData.update(c, 3), info: {vertices: k.pos.length / 3, trees: trees.length, roofs}};
  return g;
}

// Puts the vision into an open world (window.zukunft), sets the camera and waits for the
// picture. `era` is 'today' or 'future'; both use the same camera and the same clouds.
export function pose(Z, era, fov = VIEW.fov) {
  if (!Z.vision) {
    Z.vision = build(Z.world); Z.world.root.add(Z.vision);
    const sky = Z.world.root.parent.children.find(o => o.userData.u?.cov).userData.u;
    sky.cov.value = .3; Object.defineProperty(sky.uTime, 'value', {get: () => 180, set() {}});
    Z.rig.nearPlane = () => { Z.camera.near = .6; Z.camera.updateProjectionMatrix(); };
  }
  const {camera, controls, rig, world} = Z, y = world.H(VIEW.x, VIEW.z);
  Z.setEra(era); Z.setWeather('sunny'); Z.vision.visible = era === 'future';
  rig.flight = null; controls.autoRotate = false; controls.maxPolarAngle = PI; controls.minDistance = 0;
  controls.target.set(VIEW.x, y + VIEW.up, VIEW.z); camera.position.set(VIEW.x + VIEW.dx, y + VIEW.dy, VIEW.z + VIEW.dz);
  camera.fov = fov; camera.updateProjectionMatrix(); controls.update();
  Z.vision.userData.update(camera.position); Z.setTime(era === 'future' ? 17.3 : 15);
  return Z.vision.userData.info;
}
