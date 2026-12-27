// Parts that many places share: people, vehicles, animals, plants, furniture and
// the two standard houses. Everything is drawn into a Kit (kit.js).
import * as THREE from '../vendor/three.js';
import {C, KIND, Kit} from './kit.js';

export const pal = [C.red, C.yellow, C.blue, C.orange, C.purple, C.pink, C.green];
export const BLOOM = ['#f2c14e', '#e0608f', '#f6f2e8', '#9a6cc2', '#ec8a3a', '#d6483c'];
const pick = (a, h) => a[Math.floor(Math.abs(h)) % a.length];
const spot = (x, z) => Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453);

// ---------- people ----------
const SKIN = ['#f2cda9', '#e6b48a', '#c78f63', '#8a5a3c', '#f0c8a4', '#d9a274'], HAIR = ['#3b2a20', '#6b4a2c', '#c39a58', '#232222', '#a3a19c', '#9a4a2c'], PANTS = ['#3a4a63', '#5a5148', '#2f3b52', '#7d6d58', '#46515c'];
// a standing, walking, sitting or climbing figure at the origin of the frame, looking along +z
export function human(k, {shirt = C.blue, h = 0, kid = false, sit = false, stride = 0, arms = 'down', helmet = null, hat = null, skirt = false, seg = 8} = {}) {
  const skin = pick(SKIN, h), hair = pick(HAIR, h / 7), pants = pick(PANTS, h / 3), S = kid ? .74 : 1, m = v => v * S, b = (a, c, r, colr, r2) => k.bar(m(a[0]), m(a[1]), m(a[2]), m(c[0]), m(c[1]), m(c[2]), m(r), colr, 6, m(r2 ?? r));
  const hip = sit ? .52 : .86;
  k.as(KIND.plain, () => {
    for (const s of [-1, 1]) {
      const z = stride * s, x = s * .1, foot = sit ? [x * 1.3, .06, .42] : [x * 1.1, .06, z * .9];
      if (sit) { b([x, hip, 0], [x * 1.3, hip, .4], .085, pants, .075); b([x * 1.3, hip + .02, .4], foot, .07, pants, .055); }
      else { b([x, hip, 0], [x * 1.05, .46, z * .55 + .03], .09, pants, .07); b([x * 1.05, .47, z * .55 + .03], foot, .07, pants, .05); }
      k.ball(m(.1), '#4a3b32', m(foot[0]), m(.06), m(foot[2] + .05), .62, 6);
      // arms: down, up (climbing, cheering), forward (working), hip
      const sh = [s * .21, hip + .55, 0], A = arms === 'up' ? [[s * .32, hip + .78, .08], [s * .27, hip + 1.05, .14]] : arms === 'wave' && s > 0 ? [[.36, hip + .62, .05], [.42, hip + .95, .05]] : arms === 'fore' ? [[s * .25, hip + .33, .1], [s * .15, hip + .34, .38]] : [[s * .27, hip + .28, -.03 - z * .4], [s * .25, hip + .02, .08 - z * .8]];
      b(sh, A[0], .062, shirt, .052); b(A[0], A[1], .048, skin, .04); k.ball(m(.055), skin, m(A[1][0]), m(A[1][1]), m(A[1][2]), 1, 5);
    }
    k.lathe([[0, m(hip + .66)], [m(.1), m(hip + .64)], [m(.19), m(hip + .56)], [m(.205), m(hip + .4)], [m(.17), m(hip + .12)], [m(skirt ? .3 : .18), m(skirt ? hip - .3 : hip - .06)], [0, m(skirt ? hip - .3 : hip - .08)]].reverse(), shirt, 0, 0, 0, seg);
    const y = hip + .82; b([0, hip + .58, 0], [0, y - .06, .01], .06, skin); k.ball(m(.155), skin, 0, m(y + .02), m(.01), 1.12, seg);
    k.half(m(.172), helmet || hat || hair, 0, m(y + .035), m(-.012), helmet ? 1.05 : 1.12, seg);
    if (hat) k.cyl(m(.3), m(.3), m(.02), hat, 0, m(y + .05), 0, seg + 2);
    else if (!helmet && h % 5 < 2) k.ball(m(.13), hair, 0, m(y - .05), m(-.09), 1.35, 6);
    for (const s of [-1, 1]) k.ball(m(.02), '#1d1a18', m(s * .055), m(y + .03), m(.155), 1, 4);
  });
}
export function person(k, x, z, color, o = {}) {
  const h = o.h ?? spot(x, z);
  k.small(() => k.in(x, z, o.ry ?? (h % 6.28), () => human(k, {shirt: color, h, kid: h % 3 < 1, ...o}), k.ground(x, z) + (o.y ?? .28)));
}

// ---------- vehicles ----------
export function bike(k, x, z, color, ry = 0, {y = .3, lite = false} = {}) {
  k.small(() => k.in(x, z, ry, () => k.as(KIND.plain, () => {
    const R = .34, a = -.53, b = .53, seg = lite ? 10 : 14;
    for (const o of [a, b]) { k.ring(R, .028, C.dark, 0, R, o, seg, 0, Math.PI / 2, Math.PI * 2, 4); if (!lite) { k.bar(0, .04, o, 0, R * 2 - .04, o, .008, '#c9ced2', 3); k.bar(0, R, o - R, 0, R, o + R, .008, '#c9ced2', 3); } }
    const S = [0, .78, -.2], P = [0, .32, -.04], H = [0, .82, .36]; // saddle, pedals, steering
    const t = (p, q, r = .024, c = color) => k.bar(...p, ...q, r, c, 5);
    t(P, S); t([0, .72, -.18], H); t(P, [0, .72, .38]); t([0, R, a], P, .016); t([0, R, a], [0, .7, -.18], .016); t([0, R, b], [0, .92, .34], .022);
    k.box(.12, .05, .26, C.dark, 0, .84, -.24); k.bar(-.26, .96, .3, .26, .96, .3, .018, C.dark, 5); if (!lite) k.cyl(.09, .09, .02, C.metalDark, .05, .31, -.04, 8, 0, 0, Math.PI / 2);
  }), k.ground(x, z) + y));
}
export function cargoBike(k, x, z, color, ry = 0, {rider = true, y = .3} = {}) {
  k.small(() => k.in(x, z, ry, () => k.as(KIND.plain, () => {
    for (const [o, r] of [[-.75, .33], [1.35, .25]]) k.ring(r, .03, C.dark, 0, r, o, 12, 0, Math.PI / 2, Math.PI * 2, 4);
    const t = (p, q, r = .028) => k.bar(...p, ...q, r, color, 5); t([0, .33, -.75], [0, .3, -.2]); t([0, .3, -.2], [0, .28, 1.35]); t([0, .3, -.2], [0, .82, -.42]); t([0, .75, -.4], [0, .8, .15]); t([0, .3, .1], [0, .95, .12]);
    k.box(.12, .05, .26, C.dark, 0, .86, -.46); k.bar(-.28, .98, .05, .28, .98, .05, .02, C.dark, 5);
    k.profile([[.32, .3], [1.12, .3], [1.22, .86], [.24, .86]], .66, color, 0, .06, 0); k.box(.56, .1, .78, '#f0e2c4', 0, .84, .72); k.box(.3, .28, .34, C.woodLight, -.08, .92, .62); k.box(.22, .2, .26, C.green, .14, .92, .92);
    if (rider) k.in(0, -.42, 0, () => human(k, {shirt: C.orange, h: spot(x, z), sit: true, arms: 'fore', helmet: '#f4f1ea'}), .34);
  }), k.ground(x, z) + y));
}
export function car(k, x, z, color, ry = 0, {y = 0} = {}) {
  k.in(x, z, ry, () => k.as(KIND.plain, () => {
    k.profile([[-1.9, .34], [1.86, .34], [1.93, .62], [1.74, .80], [.86, .96], [-1.62, 1.0], [-1.93, .84]], 1.78, color, 0, 0, 0, 0, .09, 60);
    k.as(KIND.glass, () => k.profile([[-1.70, .90], [1.02, .90], [.22, 1.50], [-1.26, 1.50]], 1.56, C.glass, 0, 0, 0, 0, .06, 30));
    k.profile([[-1.36, 1.44], [.28, 1.44], [.12, 1.56], [-1.16, 1.56]], 1.50, color, 0, 0, 0, 0, .05, 60);
    for (const s of [-1, 1]) {
      k.box(.05, .56, .09, color, s * .755, .96, -.42, 0, 0, s * .06);
      for (const w of [-1.18, 1.18]) { k.cyl(.33, .33, .2, '#2b2f33', s * .80, .16, w, 12, 0, 0, Math.PI / 2); k.cyl(.18, .18, .215, C.metal, s * .80, .22, w, 8, 0, 0, Math.PI / 2); }
      k.as(KIND.light, () => { k.box(.36, .13, .05, '#fff3cf', s * .58, .62, 1.90); k.box(.32, .12, .05, '#c8362e', s * .60, .68, -1.92); });
      k.box(.16, .1, .1, color, s * .94, .94, .62);
    }
    k.box(1.5, .1, .06, '#2b2f33', 0, .40, 1.90); k.box(.42, .1, .04, '#eef2f2', 0, .50, -1.94);
  }), k.ground(x, z) + y);
}
export function van(k, x, z, color, ry = 0, {y = .3, cross = false} = {}) {
  k.in(x, z, ry, () => k.as(KIND.plain, () => {
    k.profile([[-2.5, .38], [2.45, .38], [2.55, .9], [2.3, 1.15], [1.5, 2.2], [1.2, 2.32], [-2.5, 2.32]], 2, color, 0, 0, 0, 0, .1, 50);
    k.as(KIND.glass, () => { k.profile([[1.62, 1.16], [2.24, 1.16], [1.56, 2.06], [1.4, 2.06]], 1.8, C.glass, 0, 0, .06, 0, .02); for (const s of [-1, 1]) k.box(.03, .7, 1.1, C.glass, s * 1.0, 1.25, .95); });
    for (const s of [-1, 1]) for (const w of [-1.55, 1.55]) { k.cyl(.38, .38, .22, '#2b2f33', s * .92, .15, w, 12, 0, 0, Math.PI / 2); k.cyl(.2, .2, .235, C.metal, s * .92, .27, w, 8, 0, 0, Math.PI / 2); }
    for (const s of [-1, 1]) { k.as(KIND.light, () => k.box(.36, .16, .05, '#fff3cf', s * .7, .72, 2.5)); k.box(.02, .24, 3.2, C.green, s * 1.01, .95, -.7); if (cross) { k.box(.03, .6, .2, C.red, s * 1.02, 1.4, -.9); k.box(.03, .2, .6, C.red, s * 1.02, 1.6, -.9); } }
  }), k.ground(x, z) + y);
}
export function tractor(k, x, z, color, ry = 0) {
  k.small(() => k.in(x, z, ry, () => k.as(KIND.plain, () => {
    for (const s of [-1, 1]) { k.cyl(.85, .85, .42, '#2b2f33', s * .85, .64, -.7, 14, 0, 0, Math.PI / 2); k.cyl(.45, .45, .46, C.yellow, s * .85, .62, -.7, 10, 0, 0, Math.PI / 2); k.cyl(.45, .45, .28, '#2b2f33', s * .75, .3, 1.25, 12, 0, 0, Math.PI / 2); k.cyl(.22, .22, .3, C.yellow, s * .75, .3, 1.25, 8, 0, 0, Math.PI / 2); }
    k.loaf(.95, .95, 2, .2, color, 0, .7, .95, .4); k.box(1.2, .5, 1.3, color, 0, .7, -.6); k.as(KIND.glass, () => k.box(1.25, 1.1, 1.2, C.glass, 0, 1.2, -.6)); k.box(1.4, .12, 1.4, color, 0, 2.3, -.6); k.cyl(.05, .05, .9, C.dark, .3, 1.6, .9, 6);
  }), k.ground(x, z) + .28));
}

// ---------- animals ----------
export function animal(k, kind, x, z, ry = 0, {y = .28, s = 1} = {}) {
  const four = (body, leg, w, l, hgt, r) => { for (const a of [-1, 1]) for (const b of [-1, 1]) k.bar(a * w, 0, b * l, a * w, hgt, b * l, r, leg, 5, r * 1.3); };
  k.small(() => k.in(x, z, ry, () => k.as(KIND.plain, () => {
    if (s !== 1) k.B = new THREE.Matrix4().multiplyMatrices(k.B, new THREE.Matrix4().makeScale(s, s, s));
    switch (kind) {
      case 'sheep': four(0, '#4b4440', .17, .28, .42, .045); k.lump(.44, '#f1ece0', 0, .64, 0, .82, x, 1); k.lump(.36, '#f1ece0', 0, .64, -.26, .86, z, 1); k.ball(.15, '#4b4440', 0, .78, .5, 1.15, 7); for (const a of [-1, 1]) k.ball(.06, '#4b4440', a * .16, .84, .46, .6, 5); break;
      case 'cow': four(0, '#7a5334', .26, .55, .72, .075); k.loaf(.72, .72, 1.6, .26, '#a8764a', 0, .62, 0, .35); k.ball(.3, '#f3ece0', 0, .92, -.2, .9, 8); k.loaf(.34, .36, .5, .12, '#a8764a', 0, 1.15, 1.02, .2); k.ball(.13, '#ecd2bd', 0, 1.26, 1.28, .8, 6); for (const a of [-1, 1]) { k.bar(a * .14, 1.5, .9, a * .3, 1.68, .92, .035, '#efe6d2', 5, .015); k.ball(.08, '#7a5334', a * .26, 1.42, .86, .6, 5); } k.bar(0, 1.2, -.8, 0, .6, -.86, .03, '#7a5334', 4); break;
      case 'deer': four(0, '#80502f', .16, .4, .78, .04); k.loaf(.4, .46, 1.15, .18, '#a26a3e', 0, .7, 0, .35); k.bar(0, 1.0, .45, 0, 1.5, .72, .13, '#a26a3e', 7, .09); k.ball(.14, '#a26a3e', 0, 1.56, .8, .9, 7); k.bar(0, 1.54, .84, 0, 1.46, 1.06, .09, '#a26a3e', 6, .05); k.ball(.1, '#f4ecdc', 0, 1.0, -.58, 1, 6);
        for (const a of [-1, 1]) { k.ball(.06, '#a26a3e', a * .16, 1.66, .74, .6, 5); k.bar(a * .05, 1.68, .76, a * .26, 2.1, .62, .022, '#d8c4a0', 4); k.bar(a * .17, 1.92, .68, a * .16, 2.12, .84, .016, '#d8c4a0', 4); k.bar(a * .22, 2.02, .64, a * .38, 2.14, .74, .016, '#d8c4a0', 4); } break;
      case 'fox': four(0, '#3a2c26', .09, .2, .3, .028); k.loaf(.24, .24, .62, .1, '#d9762f', 0, .27, 0, .2); k.ball(.13, '#d9762f', 0, .52, .38, .95, 7); k.bar(0, .5, .42, 0, .46, .6, .06, '#fbf3e6', 5, .02); k.bar(0, .4, -.3, 0, .46, -.72, .06, '#d9762f', 6, .1); k.ball(.09, '#fbf3e6', 0, .47, -.78, 1, 6); for (const a of [-1, 1]) k.add(new THREE.ConeGeometry(.05, .13, 4), '#d9762f', Kit.m(a * .08, .67, .36)); break;
      case 'duck': k.ball(.2, '#f4efe4', 0, .1, 0, .7, 8); k.bar(0, .14, .12, 0, .32, .18, .06, '#f4efe4', 6); k.ball(.09, '#f4efe4', 0, .36, .2, 1, 7); k.box(.07, .03, .1, C.orange, 0, .33, .3); k.ball(.08, '#e6dfd0', 0, .16, -.2, .7, 5); break;
      case 'mallard': k.ball(.2, '#a88f74', 0, .1, 0, .7, 8); k.bar(0, .14, .12, 0, .32, .18, .055, '#f4efe4', 6); k.ball(.09, '#2f7a55', 0, .36, .2, 1, 7); k.box(.07, .03, .1, C.yellow, 0, .33, .3); break;
      case 'heron': for (const a of [-1, 1]) k.bar(a * .06, 0, 0, a * .06, .6, 0, .015, '#c9a25a', 4); k.loaf(.24, .24, .6, .1, '#aab4bb', 0, .58, -.05, .28); k.bar(0, .74, .2, 0, 1.15, .32, .045, '#eef0ee', 6); k.ball(.07, '#eef0ee', 0, 1.18, .35, 1, 6); k.bar(0, 1.17, .4, 0, 1.13, .66, .02, '#e0a23a', 4, .004); break;
      case 'hen': k.ball(.17, pick(['#f4efe4', '#a5653a', '#4a4038'], spot(x, z)), 0, .26, 0, .85, 7); k.ball(.08, '#f4efe4', 0, .44, .13, 1, 6); k.box(.03, .07, .08, C.red, 0, .5, .13); k.box(.03, .03, .06, C.yellow, 0, .42, .22); k.bar(0, 0, 0, 0, .15, 0, .02, C.orange, 4); break;
      case 'butterfly': for (const a of [-1, 1]) k.add(new THREE.CircleGeometry(.13, 6), pick(BLOOM, spot(x, z)), Kit.m(a * .1, 0, 0, 0, -1.1, a * .5)); break;
      default: break;
    }
  }), k.ground(x, z) + y));
}

// ---------- plants ----------
// flowers with leaves; `at(i)` gives the spot, `cols` the colours (drifts of the same one)
export function blooms(k, n, at, cols = BLOOM, s = 1, lift = .2) {
  k.small(() => {
    for (let i = 0; i < n; i++) {
      const [x, z, c = null] = at(i), y = k.ground(x, z) + lift, h = spot(x, z), H = (.28 + (h % 1) * .3) * s;
      k.as(KIND.natural, () => k.add(new THREE.ConeGeometry(.15 * s, H, 3, 1, true), h % 2 < 1 ? '#6fa04a' : '#5c8d3f', Kit.m(x, y + H / 2, z, h % 6)));
      k.as(KIND.plain, () => k.add(new THREE.ConeGeometry((.13 + (h % 3) * .02) * s, .09 * s, 5, 1, true), c || pick(cols, Math.floor(x * .35) * 3 + Math.floor(z * .35) * 5 + (h % 9 < 2 ? 1 : 0)), Kit.m(x, y + H, z, h % 6, .15 * Math.sin(h))));
    }
  });
}
export const inRing = (r, x0, z0, a, b) => () => { const t = r() * Math.PI * 2, d = Math.sqrt(a * a + r() * (b * b - a * a)); return [x0 + Math.cos(t) * d, z0 + Math.sin(t) * d]; };
export function bush(k, x, z, r, color = C.green2, y = .1) { const h = spot(x, z); k.lump(r, color, x, k.ground(x, z) + y + r * .45, z, .78, h % 9, 1); if (r > .7) k.lump(r * .7, color, x + r * .7, k.ground(x, z) + y + r * .3, z + r * .3, .8, h % 7, 1); }
export function reeds(k, x, z, n = 9, s = 1) {
  k.small(() => k.as(KIND.natural, () => { for (let i = 0; i < n; i++) { const a = i * 2.4, d = .12 * Math.sqrt(i) * 2.2 * s, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, y = k.ground(px, pz), h = (1.3 + (i * 7 % 5) * .16) * s; k.bar(px, y, pz, px + Math.cos(a) * .16, y + h, pz + Math.sin(a) * .16, .035, i % 2 ? '#7d9a46' : '#93ab57', 3, .012); if (i % 3 === 0) k.bar(px + Math.cos(a) * .13, y + h * .82, pz + Math.sin(a) * .13, px + Math.cos(a) * .17, y + h * 1.02, pz + Math.sin(a) * .17, .055, '#6e4a2e', 6); } }));
}
export function boulders(k, r, n, at, s = 1) { for (let i = 0; i < n; i++) { const [x, z] = at(i), q = (.35 + r() * .55) * s; k.rock(q, pick(['#a9a498', '#97938a', '#b8b1a2'], r() * 9), x, k.ground(x, z) + q * .3, z, r() * 9, .66); } }
export function scatterTrees(k, r, n, radius, kind = 'leaf', s = 1, avoid = 0) { for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = avoid + Math.sqrt(r()) * (radius - avoid); k.tree(Math.cos(a) * d, Math.sin(a) * d, kind, s * (.8 + r() * .5)); } }
// a raised bed; `what`: salad, tomato, flower, pumpkin, sunflower, carrot
export function bed(k, x, z, w, d, what = 'salad', ry = 0) {
  k.in(x, z, ry, () => {
    k.box(w, .5, d, C.wood2, 0, 0, 0); k.as(KIND.natural, () => k.box(w - .2, .1, d - .2, C.soil, 0, .46, 0));
    k.small(() => {
      const nx = Math.max(1, Math.round(w / .7)), nz = Math.max(1, Math.round(d / .7)), cx = i => (i + .5) / nx * (w - .3) - (w - .3) / 2, cz = j => (j + .5) / nz * (d - .3) - (d - .3) / 2;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const px = cx(i), pz = cz(j), v = (i * 5 + j * 3) % 4;
        if (what === 'salad') k.lump(.23, v % 2 ? '#8cc152' : '#a8407a', px, .62, pz, .62, v, 1);
        else if (what === 'tomato') { k.bar(px, .5, pz, px, 1.7, pz, .02, C.woodLight, 4); k.lump(.24, '#4f8a3a', px, 1.0, pz, 1.7, v, 1); k.as(KIND.plain, () => { for (let q = 0; q < 3; q++) k.ball(.08, C.red, px + Math.cos(q * 2 + v) * .23, .85 + q * .22, pz + Math.sin(q * 2 + v) * .23, 1, 6); }); }
        else if (what === 'pumpkin') { k.lump(.2, '#5d9440', px, .6, pz, .5, v, 1); if (v < 2) k.as(KIND.plain, () => k.ball(.22, '#e8862e', px + .1, .68, pz, .72, 8)); }
        else if (what === 'sunflower') { k.bar(px, .5, pz, px, 1.9 + v * .1, pz, .03, '#5d9440', 4); k.as(KIND.plain, () => { k.cyl(.23, .23, .04, '#f2b92c', px, 1.88 + v * .1, pz + .04, 9, 0, 1.2); k.cyl(.11, .11, .06, '#5a3a20', px, 1.88 + v * .1, pz + .055, 7, 0, 1.2); }); k.lump(.16, '#5d9440', px, .95, pz, .7, v, 1); }
        else if (what === 'carrot') k.as(KIND.natural, () => { for (let q = 0; q < 4; q++) k.bar(px, .52, pz, px + Math.cos(q * 1.6) * .12, .86, pz + Math.sin(q * 1.6) * .12, .02, '#6fb04a', 3, .03); });
        else { k.lump(.17, '#6a9d48', px, .6, pz, .7, v, 1); k.as(KIND.plain, () => k.ball(.12, pick(BLOOM, i * 3 + j), px, .78, pz, .7, 6)); }
      }
    });
  });
}
export function pot(k, x, z, r = .55, flower = true, color = '#b8a68e') {
  const y = k.ground(x, z) + .28; k.small(() => { k.as(KIND.plain, () => k.lathe([[r * .7, 0], [r, .75 * r * 1.6], [r * .9, .8 * r * 1.6], [0, .72 * r * 1.6]], color, x, y, z, 12)); k.lump(r * .85, C.green2, x, y + r * 1.6, z, .85, x + z, 1);
    if (flower) k.as(KIND.plain, () => { for (let i = 0; i < 7; i++) { const a = i * .9; k.ball(.1, pick(BLOOM, x * 3 + i % 3), x + Math.cos(a) * r * .62, y + r * 1.9 + (i % 2) * .12, z + Math.sin(a) * r * .62, .8, 5); } }); });
}

// ---------- furniture ----------
export function bench(k, x, z, ry = 0, {y = .28, sitters = 0} = {}) {
  k.small(() => k.in(x, z, ry, () => {
    for (const s of [-.72, .72]) { k.box(.07, .42, .42, C.dark, s, 0, .02); k.box(.07, .5, .07, C.dark, s, .4, -.22, 0, -.2); }
    for (let i = 0; i < 3; i++) k.box(1.9, .05, .14, C.wood, 0, .42, -.12 + i * .17);
    for (let i = 0; i < 2; i++) k.box(1.9, .13, .04, C.wood, 0, .6 + i * .18, -.27 - i * .035, 0, -.2);
    for (let i = 0; i < sitters; i++) k.in(i * .8 - .4, .06, (i - .5) * .3, () => human(k, {shirt: pal[(x * 3 + i * 2 + 20 | 0) % pal.length], h: spot(x + i, z), sit: true, kid: i === 1}), -.04);
  }, k.ground(x, z) + y));
}
export function lamp(k, x, z, h = 3.6) {
  const y = k.ground(x, z); k.as(KIND.plain, () => { k.pipe(.05, .09, h, '#464b52', x, y, z, 6); k.cyl(.3, .06, .1, '#464b52', x, y + h + .34, z, 10); });
  k.as(KIND.light, () => k.ball(.2, '#ffe2a6', x, y + h + .16, z, .95, 8));
}
export function parasol(k, x, z, color, r = 1.7, h = 2.3, y = .28) {
  k.in(x, z, 0, () => k.as(KIND.plain, () => {
    k.pipe(.035, .045, h + .5, C.wood2, 0, 0, 0, 5); const n = 12, tint = '#f8f1e4';
    for (let i = 0; i < n; i++) { const c = i % 2 ? tint : color, a = i / n * Math.PI * 2, b = Math.PI * 2 / n; k.add(new THREE.ConeGeometry(r, .62, 1, 1, true, a, b), c, Kit.m(0, h + .31, 0)); k.add(new THREE.CylinderGeometry(r, r * 1.01, .2, 1, 1, true, a, b), c, Kit.m(0, h - .09, 0)); }
    k.add(new THREE.ConeGeometry(r * .98, .56, n, 1, true), '#d8cdb8', Kit.m(0, h + .24, 0, 0, 0, 0, -1, 1, 1));
  }), k.ground(x, z) + y);
}
export function table(k, x, z, {r = .6, seats = 3, people = 0, long = 0, ry = 0, y = .28} = {}) {
  k.small(() => k.in(x, z, ry, () => {
    if (long) { k.box(long, .07, .85, C.woodLight, 0, .72, 0); for (const s of [-1, 1]) { k.box(.1, .72, .7, C.wood2, s * (long / 2 - .4), 0, 0); k.box(long, .06, .32, C.wood, 0, .42, s * .75); k.box(.08, .42, .28, C.wood2, s * (long / 2 - .4), 0, .75); k.box(.08, .42, .28, C.wood2, s * (long / 2 - .4), 0, -.75); } }
    else { k.cyl(r, r, .05, C.woodLight, 0, .72, 0, 14); k.pipe(.04, .06, .72, C.dark, 0, 0, 0, 6); k.cyl(.3, .32, .04, C.dark, 0, 0, 0, 10); }
    const S = long ? Math.max(2, Math.floor(long / .95)) * 2 : seats;
    for (let i = 0; i < S; i++) {
      const side = i % 2 ? 1 : -1, px = long ? (Math.floor(i / 2) + .5) / (S / 2) * long - long / 2 : Math.sin(i / S * 6.283 + .5) * (r + .45), pz = long ? side * .75 : Math.cos(i / S * 6.283 + .5) * (r + .45), a = long ? (side > 0 ? Math.PI : 0) : Math.atan2(-px, -pz);
      if (!long) k.in(px, pz, a, () => { k.as(KIND.plain, () => { k.box(.42, .05, .42, pal[(i + Math.floor(spot(x, z))) % 7], 0, .42, 0); k.box(.42, .38, .05, pal[(i + Math.floor(spot(x, z))) % 7], 0, .5, -.2, 0, -.12); }); for (const [u, v] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) k.bar(u, 0, v, u, .42, v, .015, C.dark, 3); }, 0);
      if (i < people) k.in(px, pz, a, () => human(k, {shirt: pal[(i * 3 + Math.floor(spot(x, z))) % 7], h: spot(x + i, z - i), sit: true, arms: i % 2 ? 'fore' : 'down', kid: i % 3 === 2}), -.06);
    }
    k.as(KIND.plain, () => { for (let i = 0; i < (long ? 5 : 2); i++) k.cyl(.05, .04, .1, pick(['#f6f2e8', C.red, C.yellow], i), long ? (i / 4 - .5) * long * .8 : (i - .5) * .4, .77, .12 * (i % 2 ? 1 : -1), 7); });
  }, k.ground(x, z) + y));
}
// striped awning in front of a wall, w wide, reaching d forward
export function awning(k, w, d, color, x, y, z) {
  k.as(KIND.plain, () => { const n = Math.max(5, Math.round(w / .6)) | 1, L = Math.hypot(d, .6); for (let i = 0; i < n; i++) { const c = i % 2 ? '#f8f1e4' : color, px = x + (i + .5) / n * w - w / 2; k.box(w / n, .06, L, c, px, y - .3, z + d / 2, 0, Math.atan2(.6, d)); k.box(w / n, .26, .05, c, px, y - .84, z + d); } });
}
// posts and rails through points
export function fence(k, pts, {h = 1.05, color = C.wood2, gap = 2.2, rails = 2, y = 0} = {}) {
  k.small(() => { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / gap)); let p = null;
    for (let j = 0; j <= n; j++) { const x = ax + (bx - ax) * j / n, z = az + (bz - az) * j / n, g = k.ground(x, z) + y; k.pipe(.06, .07, h, color, x, g, z, 5); if (p) for (let q = 1; q <= rails; q++) k.bar(p[0], p[1] + h * q / rails - .1, p[2], x, g + h * q / rails - .1, z, .04, color, 4); p = [x, g, z]; } } });
}
// a chain of warm bulbs between two points
export function bulbs(k, ax, ay, az, bx, by, bz, n = 9, sag = .5) {
  k.small(() => { let p = [ax, ay, az]; for (let i = 1; i <= n; i++) { const t = i / n, q = [ax + (bx - ax) * t, ay + (by - ay) * t - Math.sin(t * Math.PI) * sag, az + (bz - az) * t]; k.as(KIND.plain, () => k.bar(...p, ...q, .015, C.dark, 3)); if (i < n) k.as(KIND.light, () => k.ball(.09, '#ffd98a', q[0], q[1] - .08, q[2], 1.2, 6)); p = q; } });
}
export function sign(k, x, z, color, ry = 0, w = 1.1) { k.small(() => k.in(x, z, ry, () => { k.pipe(.05, .05, 1.5, C.wood2, 0, 0, 0, 5); k.box(w, .7, .06, C.woodLight, 0, 1.1, .06); k.as(KIND.plain, () => { k.box(w * .8, .5, .02, color, 0, 1.2, .1); for (let i = 0; i < 3; i++) k.box(w * .5, .04, .01, C.white, 0, 1.3 + i * .12, .115); }); }, k.ground(x, z) + .2)); }
export function bin(k, x, z, color = C.green2) { k.small(() => { const y = k.ground(x, z) + .28; k.as(KIND.plain, () => { k.cyl(.24, .2, .8, color, x, y, z, 10); k.cyl(.26, .26, .06, C.dark, x, y + .8, z, 10); }); }); }

// ---------- the two standard houses ----------
export function alpineHouse(k, r, {w = 9, d = 11, floors = 2, x = 0, z = 0, ry = 0, solar = false, green = false, wood = false, roof = null, wall = null} = {}) {
  const fh = 2.9, H = floors * fh, up = fh * (floors - 1), y0 = k.ground(x, z), base = Math.min(y0, ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => k.ground(x + a * w * .45, z + b * d * .45))) - y0;
  const clad = floors > 1 && (wood || r() < .65), shut = !wood && r() < .7, tone = wall || pick(['#f6f0e3', '#f3e6cf', '#f4dcc4', '#efe9df'], r() * 4), rc = roof || (r() < .55 ? C.roof : C.roof2);
  k.in(x, z, ry, () => {
    k.box(w + .16, 1.4 - base, d + .16, C.stone, 0, base - 1, 0);
    k.box(w, floors > 1 ? up : H, d, wood ? C.wood : tone, 0, 0, 0);
    const o = clad || wood ? .14 : 0;
    if (floors > 1) { k.box(w + o * 2, fh, d + o * 2, clad || wood ? C.wood : tone, 0, up, 0); if (o) k.box(w + .42, .18, d + .42, C.wood2, 0, up - .1, 0); }
    k.windows(w, d, Math.max(1, floors - 1), fh, 0, 0, 0, 0, 3, shut && !wood);
    if (floors > 1) k.windows(w, d, floors, fh, 0, 0, 0, 0, 3, false, {from: floors - 1, out: o + .05});
    k.door(1.15, 2.15, 0, .12, d / 2 + .06, 0, C.wood2, floors < 2);
    if (green) {
      k.box(w + .9, .42, d + .9, C.wood2, 0, H, 0); k.as(KIND.meadow, () => k.box(w + .3, .3, d + .3, '#8fb86a', 0, H + .22, 0));
      if (solar) for (let i = -1; i <= 1; i++) k.solarPanel(w * .7, d * .2, 0, H + 1, i * d * .28, 0, .42);
      k.small(() => { for (let i = 0; i < 5; i++) k.lump(.4 + r() * .3, C.green, (r() - .5) * w, H + .7, (i / 4 - .5) * d * .9, .7, i, 1); });
    } else {
      const rh = w * .36, a = k.roof(w + o * 2, rh, d + o * 2, rc, 0, H, 0, {over: .95, end: 1.15, fill: wood || clad || r() < .5 ? C.wood : tone});
      k.win1(.95, 1.05, 0, H + rh * .4, d / 2 + o + .05, 0, true); k.win1(.95, 1.05, 0, H + rh * .4, -d / 2 - o - .05, Math.PI, false);
      k.chimney(-w * .2, H + rh * .5, -d * .22);
      if (solar) { const nx = Math.cos(a), len = Math.hypot(rh, w / 2) * .72; for (const tz of [-d * .24, d * .24]) k.solarPanel(len, d * .42, w * .25 + Math.sin(a) * .32, H + rh * .5 + nx * .22, tz, 0, 0, -a); }
      k.small(() => { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.box(.7, .12, .1, C.wood2, s * (w / 2 + .5), H - .36, (i / 4 - .5) * d * .95, 0, 0, -s * a); });
    }
    if (floors > 1) k.balcony(w * .86, 1.25, 0, up - .06, d / 2 + .72, 0, true);
    k.small(() => { // beside the door: bench, firewood, a barrel for the rain
      k.box(1.6, .08, .4, C.wood, w * .32, .5, d / 2 + .4); for (const s of [-.6, .6]) k.box(.1, .5, .34, C.wood2, w * .32 + s, 0, d / 2 + .4);
      k.as(KIND.plain, () => { for (let i = 0; i < 12; i++) k.cyl(.13, .13, .5, i % 3 ? '#c39a68' : '#a87f50', w / 2 + .42, .05 + (i / 4 | 0) * .26, -d * .2 + (i % 4) * .28 + (i / 4 | 0) % 2 * .1, 7, 0, 0, Math.PI / 2); k.cyl(.42, .38, 1.05, '#5c7f96', -w / 2 - .6, 0, d * .32, 12); k.cyl(.44, .44, .06, '#48677b', -w / 2 - .6, 1.05, d * .32, 12); });
    });
  });
  k.block(x, z, Math.max(w, d) * .62);
}

export function flatBuilding(k, {w, d, h, color = C.wall, x = 0, z = 0, ry = 0, floors = 0, roof = 'green', glass = false, louvers = false, door = true}) {
  const y0 = k.ground(x, z), lo = Math.min(y0, ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => k.ground(x + a * w * .5, z + b * d * .5))) - y0, n = floors || Math.max(1, Math.round(h / 3.2)), fh = h / n;
  k.in(x, z, ry, () => {
    k.box(w + .2, 1.3 - lo, d + .2, C.stone, 0, lo - 1, 0);
    k.box(w, h, d, color, 0, 0, 0);
    for (let f = 1; f < n; f++) k.box(w + .16, .16, d + .16, C.wall2, 0, f * fh - .08, 0);
    if (glass) {
      const gw = w * .9, m = Math.max(3, Math.round(gw / 2)), post = louvers ? C.wood2 : C.metalDark;
      k.box(gw, h - .75, .2, C.glass, 0, .35, d / 2);
      for (let i = 0; i <= m; i++) k.box(.12, h - .6, .32, post, -gw / 2 + i * gw / m, .3, d / 2 + .12);
      for (let f = 1; f < n; f++) k.box(gw, .28, .26, post, 0, f * fh - .14, d / 2 + .08); k.box(gw + .2, .2, .34, post, 0, h - .5, d / 2 + .1);
      if (louvers) k.small(() => { for (let i = 0; i < m * 3; i++) k.box(.07, h - .7, .12, C.wood, -gw / 2 + (i + .5) * gw / (m * 3), .3, d / 2 + .34); });
    }
    k.windows(w, d, n, fh, 0, 0, 0, 0, 3.2, false, {skipFront: glass});
    if (door) {
      const dw = Math.min(2.6, w * .22); k.box(dw + .3, 2.5, .3, C.dark, 0, .1, d / 2 + .1); for (const s of [-1, 1]) k.box(dw / 2 - .06, 2.3, .16, C.glassLight, s * dw / 4, .14, d / 2 + .22);
      k.box(dw + 1.6, .16, 1.9, louvers ? C.wood2 : C.metalDark, 0, 2.72, d / 2 + .95); k.small(() => { k.box(dw + 1.2, .14, 1.5, C.paving, 0, .0, d / 2 + .9); for (const s of [-1, 1]) pot(k, s * (dw / 2 + 1), d / 2 + .9, .42, true); });
    }
    if (roof !== 'none') {
      for (const s of [-1, 1]) { k.box(w + .34, .62, .3, C.stone, 0, h, s * d / 2); k.box(.3, .62, d + .3, C.stone, s * w / 2, h, 0); }
      if (roof === 'solar') k.box(w - .2, .16, d - .2, C.roof2, 0, h, 0); else k.as(KIND.meadow, () => k.box(w - .2, .3, d - .2, '#8fb86a', 0, h, 0));
      const rows = Math.max(2, Math.floor((d - 1.6) / 2.1)), sx = roof === 'mixed' ? w * .22 : 0, sw = roof === 'mixed' ? w * .46 : w * .84;
      if (roof !== 'green') for (let i = 0; i < rows; i++) k.solarPanel(sw, 1.35, sx, h + .72, (i + .5) / rows * (d - 1.4) - (d - 1.4) / 2, 0, .42);
      if (roof !== 'solar') {
        const x0 = roof === 'mixed' ? -w * .24 : 0, W = roof === 'mixed' ? w * .4 : w * .82, m = Math.max(4, Math.round(W * d / 14));
        for (let i = 0; i < m; i++) { const a = i * 2.4, q = Math.sqrt((i + .5) / m); k.lump(.5 + (i * 7 % 5) * .1, pick([C.green, C.green2, '#86ad55'], i), x0 + Math.cos(a) * q * W * .46, h + .5, Math.sin(a) * q * d * .4, .75, i, 1); }
        k.small(() => { k.box(2.1, .4, .5, C.wood, x0, h + .3, d * .28); for (let i = 0; i < 10; i++) k.as(KIND.plain, () => k.ball(.12, pick(BLOOM, i), x0 + (i / 9 - .5) * 2, h + .82, d * .28 + (i % 2 - .5) * .2, 1, 5)); });
      }
      k.box(2.2, 1.7, 2, color, roof === 'mixed' ? -w * .36 : w * .34, h, -d * .3); k.box(2.5, .16, 2.3, C.stoneDark, roof === 'mixed' ? -w * .36 : w * .34, h + 1.7, -d * .3);
    }
  });
  k.block(x, z, Math.max(w, d) * .6);
  return y0 + h;
}
