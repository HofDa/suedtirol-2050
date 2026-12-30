// Trees, bushes and grass. Trees stand in square chunks: chunks out of view are
// skipped, near ones get full crowns, far ones a handful of triangles.
import * as THREE from '../vendor/three.js';
import {patch, eraMat, U} from './materials.js';
import {crease} from './kit.js';

const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);

// merges shapes into one: position, a rounded normal (as if the crown were one
// soft ball) and a shade that darkens the inside and the underside
function crown(list, {cy, soft = .75, y0, y1}) {
  const pos = [], nor = [], sh = [];
  for (const g0 of list) {
    const g = crease(g0, 100);
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), R = Math.hypot(x, (y - cy) * .9, z) || 1;
      let nx = n.getX(i) * (1 - soft) + x / R * soft, ny = n.getY(i) * (1 - soft) + ((y - cy) * .9 / R + .15) * soft, nz = n.getZ(i) * (1 - soft) + z / R * soft;
      const L = Math.hypot(nx, ny, nz) || 1;
      pos.push(x, y, z); nor.push(nx / L, ny / L, nz / L);
      sh.push(Math.max(0, Math.min(1, (y - y0) / (y1 - y0))));
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('aShade', new THREE.Float32BufferAttribute(sh, 1));
  return out;
}
// a lumpy ball
function blob(r, detail, x, y, z, sy = .88, seed = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    _v.fromBufferAttribute(p, i).normalize();
    const k = r * (1 + (detail ? .05 : .022) * Math.sin(_v.x * 5.1 + seed) * Math.sin(_v.y * 4.3 + seed * 1.7) * 1.4 + (detail ? .028 : 0) * Math.sin(_v.z * 7.7 + seed * 2.3));
    p.setXYZ(i, _v.x * k, _v.y * k * sy, _v.z * k);
  }
  return g.translate(x, y, z);
}
// one skirt of a spruce, drooping, with an uneven hem
function skirt(r, h, y, seg, seed) {
  const g = new THREE.ConeGeometry(r, h, seg, 1, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .055 * Math.sin(a * 5 + seed) + .025 * Math.sin(a * 9 + seed * 2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, p.getY(i) - .22 * r * (k - .85)); }
  return g.translate(0, y, 0);
}

// The handful of protected trees in a town can afford individual limbs.
// These are illustrative growth habits, not surveyed crown dimensions.
function habit(t) {
  if (!t.grand) return '';
  switch (t.species) {
    case 'araucaria': return 'whorled';
    case 'stonepine': case 'cedar': return 'tiered';
    case 'cypress': case 'juniper': return 'column';
    case 'sequoia': return 'giant';
    case 'lime': return 'heart';
    default: return t.kind === 'pine' ? 'spire' : 'spreading';
  }
}

function limb(a, b, base, tip, sides = 6) {
  const d = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(tip, base, d.length(), sides, 1, true);
  g.applyQuaternion(_q.setFromUnitVectors(UP, d.normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

const monuments = new Map();
function monument(form) {
  if (monuments.has(form)) return monuments.get(form);
  const leaves = [], wood = [];
  const point = (r, y, a = 0) => new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a));
  const broad = form === 'heart' || form === 'spreading';
  const base = broad ? .67 : form === 'giant' ? .85 : .41;
  const top = broad ? 9 : form === 'giant' ? 14 : 11;
  wood.push(limb(point(0, -.45), point(0, 1), base * 1.65, base, 10),
    limb(point(0, .98), point(0, top), base, .08, 10));
  for (let i = 0; i < 7; i++) wood.push(limb(point(0, .65), point(base * 2.65, -.16, i * .898), base * .62, .08));
  if (broad) {
    const heart = form === 'heart';
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, h = 2.2 + i * .36, r = (heart ? 2.78 : 3.65) - i * .098;
      const elbow = point(r * .59, h + 1.1, a), end = point(r, h + 3 + .5 * Math.sin(i), a + .18);
      const fork = point(r * 1.18, h + 2.1, a - .26);
      wood.push(limb(point(0, h), elbow, .32, .21), limb(elbow, end, .22, .09), limb(elbow, fork, .16, .055));
      leaves.push(blob(2.15, 1, end.x, end.y + .85, end.z, heart ? 1.23 : .87, i),
        blob(1.38, 1, fork.x, fork.y + .65, fork.z, .83, i + 12));
    }
    leaves.push(blob(3.2, 2, 0, 9.25, 0, heart ? 1.13 : .85));
  } else if (form === 'tiered' || form === 'whorled') {
    const whorl = form === 'whorled';
    for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + j * 2.12, y = 3.3 + j * 1.24;
      const r = (whorl ? 2.78 : 3.45) * (1 - j * .103);
      const elbow = point(r * .62, y - .42, a), end = point(r, y + .24, a);
      wood.push(limb(point(0, y), elbow, .155, .1), limb(elbow, end, .105, .055));
      if (whorl) {
        leaves.push(limb(point(r * .3, y - .18, a), elbow, .14, .21),
          limb(elbow, end, .23, .18), limb(end, point(r * 1.04, y + .89, a), .19, .015));
        for (const side of [-1, 1]) {
          const tip = point(r * .95, y + .32, a + side * .24);
          leaves.push(limb(elbow, tip, .15, .035, 5));
        }
      } else {
        leaves.push(blob(1.65 - j * .11, 1, end.x * .82, y + .1, end.z * .82, .42, i + j));
      }
    }
    leaves.push(skirt(1.22, 2.46, 10.36, 10, 5));
  } else {
    const width = form === 'column' ? 1.24 : form === 'giant' ? 3.1 : 2.52;
    for (let i = 0; i < 8; i++) {
      const y = 2.6 + i * (top - 2.6) / 7;
      const r = width * (1 - (form === 'column' ? .012 * i * i : .093 * i));
      leaves.push(blob(r, 1, .12 * Math.sin(i), y, .14 * Math.cos(i), 1.64 / r, i));
    }
  }
  const geo = {crown: crown(leaves, {cy: 7, soft: .42, y0: 2, y1: top + 1}),
    trunk: crown(wood, {cy: 4, soft: 0, y0: 0, y1: top})};
  monuments.set(form, geo);
  return geo;
}

function shapes() {
  const C = (l, o) => crown(l, o);
  const lazy = fns => {
    const cache = [null, null, fns[2]()];
    return i => (cache[i] ||= fns[i]());
  };
  return {
    pine: {trunk: 3, r: [.2, .42], getLod: lazy([
      () => C([skirt(2.75, 3.6, 3.9, 9, 1), skirt(2.35, 3.4, 5.6, 9, 2), skirt(1.9, 3.1, 7.3, 8, 3), skirt(1.4, 2.8, 8.9, 7, 4), skirt(.85, 2.6, 10.5, 6, 5)], {cy: 4.5, soft: .45, y0: 1.8, y1: 11.5}),
      () => C([skirt(2.6, 5, 4.6, 6, 1), skirt(1.9, 4.4, 7.3, 6, 2), skirt(1.1, 3.8, 9.9, 5, 3)], {cy: 4.5, soft: .45, y0: 1.8, y1: 11.5}),
      () => C([new THREE.ConeGeometry(2.4, 10.2, 5, 1, true).translate(0, 6.6, 0)], {cy: 4.5, soft: .45, y0: 1.8, y1: 11.5})])},
    leaf: {trunk: 4.2, r: [.24, .46], getLod: lazy([
      () => C([blob(2.6, 1, 0, 6.7, 0, .92, 1), blob(1.75, 1, 1.75, 5.5, .5, .85, 2), blob(1.7, 1, -1.5, 5.6, 1.1, .85, 3), blob(1.6, 1, -.2, 5.4, -1.8, .85, 4)], {cy: 5.6, y0: 3.6, y1: 9}),
      () => C([blob(2.65, 1, 0, 6.6, 0, .95, 1), blob(2.2, 0, .9, 5.5, .8, .85, 2)], {cy: 5.6, soft: .9, y0: 3.6, y1: 9}),
      () => C([blob(3.1, 0, 0, 6.1, 0, .9, 1)], {cy: 5.6, soft: .95, y0: 3.6, y1: 9})])},
    big: {trunk: 5, r: [.4, .72], getLod: lazy([
      () => C([blob(3.7, 1, 0, 9.4, 0, .9, 1), blob(2.8, 1, 2.9, 7.6, .8, .85, 2), blob(2.7, 1, -2.4, 7.7, 1.8, .85, 3), blob(2.6, 1, -.6, 7.4, -2.9, .85, 4), blob(2, 1, 1.4, 7.1, 2.9, .85, 5)], {cy: 7.8, y0: 4.6, y1: 12.6}),
      () => C([blob(3.8, 1, 0, 9.1, 0, .92, 1), blob(3.1, 1, 2, 7.5, 1, .85, 2), blob(3, 1, -1.9, 7.5, -1.2, .85, 3)], {cy: 7.8, soft: .9, y0: 4.6, y1: 12.6}),
      () => C([blob(4.5, 0, 0, 8.6, 0, .88, 1)], {cy: 7.8, soft: .95, y0: 4.6, y1: 12.6})])},
    fruit: {trunk: 1.9, r: [.14, .24], getLod: lazy([
      () => C([blob(1.65, 1, 0, 3.3, 0, .86, 1), blob(1.05, 1, .9, 2.8, .5, .85, 2), blob(1, 1, -.8, 2.8, -.5, .85, 3)], {cy: 2.9, y0: 1.7, y1: 4.7}),
      () => C([blob(1.85, 0, 0, 3.1, 0, .88, 1)], {cy: 2.9, soft: .95, y0: 1.7, y1: 4.7}),
      () => C([new THREE.OctahedronGeometry(1.9, 0).scale(1, .85, 1).translate(0, 3.1, 0)], {cy: 2.9, soft: .95, y0: 1.7, y1: 4.7})])},
    // a crown on its own, for giant trees
    cloud: {trunk: 0, r: [.1, .1], getLod: lazy([[2], [2], [1]].map(([d]) => () => C([blob(3, d, 0, 0, 0, .86, 1)], {cy: -.4, soft: .6, y0: -2.6, y1: 2.6})))},
    willow: {trunk: 3.6, r: [.26, .5], getLod: lazy([
      () => C([blob(2.5, 1, 0, 6.2, 0, 1.05, 1), blob(1.7, 1, 1.6, 4.7, .4, 1.35, 2), blob(1.7, 1, -1.3, 4.6, 1, 1.35, 3), blob(1.6, 1, -.2, 4.6, -1.6, 1.35, 4)], {cy: 5, y0: 2.4, y1: 8.8}),
      () => C([blob(2.6, 0, 0, 6, 0, 1.1, 1), blob(2, 0, .8, 4.7, .6, 1.3, 2)], {cy: 5, soft: .9, y0: 2.4, y1: 8.8}),
      () => C([blob(2.7, 0, 0, 5.4, 0, 1.25, 1)], {cy: 5, soft: .95, y0: 2.4, y1: 8.8})])},
  };
}
const COLOR = {
  cloud: {summer: '#74b879', spring: '#93cf82', autumn: '#db9955', winter: '#afc5b9'},
  pine: {summer: '#327d70', spring: '#41967a', autumn: '#497e69', winter: '#5e968b'},
  leaf: {summer: '#65ac70', spring: '#86c76c', autumn: '#e49942', winter: '#b2ad9e'},
  big: {summer: '#409c72', spring: '#70be73', autumn: '#d4773a', winter: '#ababa0'},
  fruit: {summer: '#94bd65', spring: '#f5bcce', autumn: '#d8a747', winter: '#aca394'},
  willow: {summer: '#a5be60', spring: '#b5d46d', autumn: '#ddb65b', winter: '#b9b9a2'},
};

// Solid crowns retain each species' silhouette at all viewing distances.
function leafMaterial() {
  return patch(new THREE.MeshLambertMaterial(), 'leaf', {
    vHead: 'attribute float aShade; varying float vShade;',
    vBegin: `vShade = aShade;
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz;
        float sway = sin(uTime * 1.1 + ip.x * .07 + ip.z * .05);
        transformed.xz += vec2(.012, .008) * sway * max(position.y - 1.5, 0.);
      #endif`,
    fHead: 'varying float vShade;',
    fColor: `
      float future = futureAt(vWPos.xz);
      vec3 tint = mix(vec3(.74, .88, .95), vec3(1.13, 1.08, .90), smoothstep(.34, .68, vShade));
      diffuseColor.rgb = atlasTint(diffuseColor.rgb * tint, future);
      if (uWhite > 0.) {
        vec3 wn = inverseTransformDirection(normalize(vNormal), viewMatrix);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.87, .93, .97), smoothstep(.23, .42, wn.y) * uWhite);
      }`,
  });
}

// Branches reach into the lower lobes of the corresponding crown.
const BLOBS = {
  leaf: [[2.6, 0, 6.7, 0, .92], [1.75, 1.75, 5.5, .5, .85], [1.7, -1.5, 5.6, 1.1, .85], [1.6, -.2, 5.4, -1.8, .85]],
  big: [[3.7, 0, 9.4, 0, .9], [2.8, 2.9, 7.6, .8, .85], [2.7, -2.4, 7.7, 1.8, .85], [2.6, -.6, 7.4, -2.9, .85], [2, 1.4, 7.1, 2.9, .85]],
  fruit: [[1.65, 0, 3.3, 0, .86], [1.05, .9, 2.8, .5, .85], [1, -.8, 2.8, -.5, .85]],
  willow: [[2.5, 0, 6.2, 0, 1.05], [1.7, 1.6, 4.7, .4, 1.35], [1.7, -1.3, 4.6, 1, 1.35], [1.6, -.2, 4.6, -1.6, 1.35]],
};

function trunkMaterial() {
  return patch(new THREE.MeshLambertMaterial({color: '#926246'}), 'trunk', {
    vHead: 'attribute float aShade; varying float vShade;',
    vBegin: 'vShade = aShade;', fHead: 'varying float vShade;',
    fColor: 'diffuseColor.rgb *= 1. - .24 * smoothstep(.58, .92, vShade);',
  });
}
let S = null, mats = null;
const trunkGeos = {};
function getTrunkGeo(k, level) {
  const key = k + level;
  if (trunkGeos[key]) return trunkGeos[key];
  if (level === 1) {
    // At street-block distances the whole chunk can share simple tapered stems.
    // They reach well into the crown, whose underside sits higher than up close.
    const [a, b] = S[k].r;
    const g = new THREE.CylinderGeometry(a, b * 1.18, 1.25, 5, 1, true).translate(0, .625, 0);
    return (trunkGeos[key] = crown([g], {cy: .5, soft: 0, y0: 0, y1: 1}));
  }
  const [a, b] = S[k].r, parts = [new THREE.LatheGeometry([[b * 1.75, 0], [b * 1.12, .10], [b * .86, .30], [a, .74], [a * .8, 1]].map(p => new THREE.Vector2(...p)), 8)];
  if (k !== 'pine') {
    // Branches rise into the lower lobes of this crown. Trunks are scaled
    // vertically to their full height by the instance matrix.
    const tips = BLOBS[k].slice(1);
    for (let i = 0; i < tips.length; i++) {
      const [, x, y, z] = tips[i], start = new THREE.Vector3(0, .54 + .08 * (i % 3), 0);
      const end = new THREE.Vector3(x * .82, y / S[k].trunk * .94, z * .82);
      const fork = start.clone().lerp(end, .48); fork.y -= .055;
      parts.push(limb(start, fork, a * .84, a * .53, 5), limb(fork, end, a * .55, a * .19, 5));
    }
  }
  return (trunkGeos[key] = crown(parts, {cy: .5, soft: 0, y0: 0, y1: 1}));
}
export function natureMaterials() {
  return mats ||= {crown: leafMaterial(), trunk: trunkMaterial()};
}
// list: [{x, z, kind, s, dy}]. Returns a group with .update(camera, detail).
export function makeForest(list, H, season, era = null) {
  S ||= shapes();
  const materials = natureMaterials();
  const root = new THREE.Group(); root.name = 'forest';
  const foliage = eraMat(materials.crown, era), mT = eraMat(materials.trunk, era);
  const chunks = new Map();
  for (const t of list) {
    let k = t.kind === 'mixed' ? ((t.x * 7.3 + t.z * 3.1) % 2 > 0 ? 'pine' : 'leaf') : S[t.kind] ? t.kind : 'leaf';
    const far = Math.max(Math.abs(t.x), Math.abs(t.z)) > 1700, C = far ? 2600 : 520;
    const form = habit(t);
    const key = `${k}|${form}|${far}|${Math.floor(t.x / C)}|${Math.floor(t.z / C)}`;
    let c = chunks.get(key); if (!c) chunks.set(key, c = {k, form, far, items: []});
    c.items.push(t);
  }
  const col = new THREE.Color(), out = [];
  for (const c of chunks.values()) {
    const n = c.items.length, K = S[c.k], baseHex = COLOR[c.k][season] || COLOR[c.k].summer;
    col.set(baseHex);
    const br = col.r, bg = col.g, bb = col.b, useCustom = season === 'summer' || season === 'spring';
    let sx = 0, sz = 0, sy = 0; for (const t of c.items) { t._y = H(t.x, t.z) + (t.dy || 0); sx += t.x; sz += t.z; sy += t._y; }
    const cx = sx / n, cz = sz / n, cy = sy / n; let rad2 = 0;
    const mat = new Float32Array(n * 16), tm = new Float32Array(n * 16), cl = new Float32Array(n * 3);
    const trH = K.trunk;
    for (let i = 0; i < n; i++) {
      const t = c.items[i], tx = t.x, ty = t._y, tz = t.z, s = t.s || 1;
      const v = Math.abs(Math.sin(tx * 12.9 + tz * 78.2)), w = Math.abs(Math.sin(tx * 3.7 - tz * 5.1));
      const dx = tx - cx, dy = ty - cy, dz = tz - cz, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > rad2) rad2 = d2;
      const ang = v * 6.283, ca = Math.cos(ang), sa = Math.sin(ang);
      const sx2 = s * (.9 + w * .2), sy2 = s * (.88 + v * .26);
      const o = i * 16;
      mat[o] = ca * sx2; mat[o + 2] = -sa * sx2; mat[o + 5] = sy2; mat[o + 8] = sa * sx2; mat[o + 10] = ca * sx2;
      mat[o + 12] = tx; mat[o + 13] = ty - .15; mat[o + 14] = tz; mat[o + 15] = 1;
      const tsy = trH * sy2 + .6;
      tm[o] = mat[o]; tm[o + 2] = mat[o + 2]; tm[o + 5] = tsy; tm[o + 8] = mat[o + 8]; tm[o + 10] = mat[o + 10];
      tm[o + 12] = tx; tm[o + 13] = ty - .6; tm[o + 14] = tz; tm[o + 15] = 1;
      if (c.form) tm.set(mat.subarray(o, o + 16), o);
      let cr = br, cg = bg, cb = bb;
      if (c.form === 'tiered') { cr *= .8; cb *= 1.65; }
      if (useCustom && t.color) { col.set(t.color); cr = col.r; cg = col.g; cb = col.b; }
      const lum = .92 + (v * w) * .16, warm = (v - .5) * .08;
      const c3 = i * 3;
      cl[c3] = Math.min(1, Math.max(0, cr * (lum + warm)));
      cl[c3 + 1] = Math.min(1, Math.max(0, cg * lum));
      cl[c3 + 2] = Math.min(1, Math.max(0, cb * (lum - warm * .7)));
    }
    const rad = Math.sqrt(rad2);
    const sphere = new THREE.Sphere(new THREE.Vector3(cx, cy + 6, cz), rad + (c.form ? 29 : 16));
    const mk = (geo, m, arr, colors) => {
      const im = new THREE.InstancedMesh(geo, m, 0); im.instanceMatrix = new THREE.InstancedBufferAttribute(arr, 16); im.count = n;
      if (colors) im.instanceColor = colors;
      im.boundingSphere = sphere; im.visible = false; im.receiveShadow = true; root.add(im); return im;
    };
    const colors = new THREE.InstancedBufferAttribute(cl, 3), shared = mk(K.getLod(2), foliage, mat, colors);
    const e = {
      k: c.k, form: c.form, n, mat, cl, c: sphere.center, r: rad, far: c.far,
      lod: [null, null, shared], trunk: null,
      make(i) {
        const geo = c.form ? monument(c.form).crown : K.getLod(i);
        const q = mk(geo, foliage, mat, colors);
        q.instanceMatrix = shared.instanceMatrix;
        q.castShadow = true;
        return q;
      },
      showTrunk(i) {
        const geo = c.form ? monument(c.form).trunk : getTrunkGeo(c.k, i);
        if (!this.trunk) this.trunk = mk(geo, mT, tm);
        else this.trunk.geometry = geo;
      },
    };
    shared.castShadow = !c.far; out.push(e);
  }
  const lodAt = new THREE.Vector3(1e9, 0, 0); let lodDet = -1;
  root.userData.update = (cam, detail) => {
    if (detail === lodDet && cam.distanceToSquared(lodAt) < 16) return;
    lodDet = detail; lodAt.copy(cam);
    for (const e of out) {
      const d = Math.max(0, cam.distanceTo(e.c) - e.r) / detail, l = e.far ? 2 : d < 95 ? 0 : d < 380 ? 1 : 2;
      if (e.l === l) continue; e.l = l;
      if (!e.lod[l]) e.lod[l] = e.make(l);
      if (l < 2 && S[e.k].trunk) e.showTrunk(l);
      e.lod.forEach((q, i) => { if (q) q.visible = i === l; }); if (e.trunk) e.trunk.visible = l < 2;
      root.userData.changed = true;
    }
  };
  return root;
}

export function makeShrubs(list, H, season, era = null) {
  const root = new THREE.Group(); if (!list?.length) return root;
  const geo = crown([blob(1, 0, 0, .55, 0, .75, 1), blob(.7, 0, .75, .42, .4, .72, 2)], {cy: .3, y0: -.1, y1: 1.3});
  const flowerCols = ['#e58fae', '#f2cf66', '#b48ad8', '#f6efe2'].map(h => new THREE.Color(h));
  const greenCol = new THREE.Color({autumn: '#9b8d42', winter: '#a9b8a8', spring: '#74b84a'}[season] || '#86b05e');
  const chunks = new Map(), m = eraMat(natureMaterials().crown, era);
  for (const b of list) { const key = Math.floor(b.x / 450) + '|' + Math.floor(b.z / 450); if (!chunks.has(key)) chunks.set(key, []); chunks.get(key).push(b); }
  const all = [];
  for (const items of chunks.values()) {
    const n = items.length, mat = new Float32Array(n * 16), cl = new Float32Array(n * 3);
    let sx = 0, sy = 0, sz = 0;
    const ys = new Float32Array(n);
    for (let i = 0; i < n; i++) { const b = items[i], y = H(b.x, b.z) - .1; ys[i] = y; sx += b.x; sy += y; sz += b.z; }
    const cx = sx / n, cy = sy / n, cz = sz / n; let rad2 = 0;
    for (let i = 0; i < n; i++) {
      const b = items[i], s = b.s || 1, ang = (b.x * 11.3 + b.z * 5.7) % 6.28, ca = Math.cos(ang) * s, sa = Math.sin(ang) * s, y = ys[i];
      const o = i * 16;
      mat[o] = ca; mat[o + 2] = -sa; mat[o + 5] = s; mat[o + 8] = sa; mat[o + 10] = ca;
      mat[o + 12] = b.x; mat[o + 13] = y; mat[o + 14] = b.z; mat[o + 15] = 1;
      const dx = b.x - cx, dy = y - cy, dz = b.z - cz, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > rad2) rad2 = d2;
      const c3 = i * 3;
      if (b.flower && season !== 'winter') { const fc = flowerCols[i & 3]; cl[c3] = fc.r; cl[c3 + 1] = fc.g; cl[c3 + 2] = fc.b; }
      else { const k = .92 + (((b.x * 7 + b.z * 5) % 10 + 10) % 10) * .016; cl[c3] = Math.min(1, greenCol.r * k); cl[c3 + 1] = Math.min(1, greenCol.g * k); cl[c3 + 2] = Math.min(1, greenCol.b * k); }
    }
    const im = new THREE.InstancedMesh(geo, m, 0);
    im.instanceMatrix = new THREE.InstancedBufferAttribute(mat, 16);
    im.instanceColor = new THREE.InstancedBufferAttribute(cl, 3);
    im.count = n;
    im.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy + .8, cz), Math.sqrt(rad2) + 4);
    im.castShadow = false; im.receiveShadow = true; root.add(im); all.push(im);
  }
  let visDet = -1; const visAt = new THREE.Vector3(1e9, 0, 0);
  root.userData.update = (cam, detail) => {
    if (detail !== visDet || cam.distanceToSquared(visAt) > 16) {
      visDet = detail; visAt.copy(cam);
      const lim = 280 * detail;
      for (const q of all) q.visible = cam.distanceTo(q.boundingSphere.center) - q.boundingSphere.radius < lim;
    }
  };
  return root;
}

// ---------- grass around the walker ----------
// One patch of tufts that wraps around the camera. The shader reads the ground
// height and where grass may grow from two small textures.
export function makeGrass({heights, n, step, half, mask, maskN, maskHalf, season}, count = 9000) {
  const SPAN = 30, blades = [];
  for (let b = 0; b < 3; b++) { const a = b / 3 * 6.283, w = .061, h = .20 + (b % 3) * .06, lx = Math.cos(a) * .17, lz = Math.sin(a) * .17, bx = Math.cos(a) * .13, bz = Math.sin(a) * .13, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    blades.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, bx + lx, h, bz + lz); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3));
  const off = new Float32Array(count * 3); for (let i = 0; i < count; i++) { off[i * 3] = Math.random() * SPAN * 2; off[i * 3 + 1] = Math.random() * SPAN * 2; off[i * 3 + 2] = Math.random(); }
  g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 3)); g.instanceCount = count;
  const hT = new THREE.DataTexture(heights, n, n, THREE.RedFormat, THREE.FloatType); hT.needsUpdate = true;
  const mT = new THREE.DataTexture(mask, maskN, maskN, THREE.RedFormat, THREE.UnsignedByteType); mT.unpackAlignment = 1; mT.needsUpdate = true;
  const hue = {autumn: ['#8f9440', '#c3b45c'], spring: ['#5f9a34', '#b7d862'], winter: ['#b9c4b4', '#e8eeea']}[season] || ['#84ad58', '#bfd97c'];
  const u = {hT: {value: hT}, mT: {value: mT}, uEye: {value: new THREE.Vector3()}, uG: {value: new THREE.Vector4(half, step, n, maskN)}, uMH: {value: maskHalf}, uA: {value: new THREE.Color(hue[0])}, uB: {value: new THREE.Color(hue[1])}, uAmb: {value: new THREE.Color()}, uSun: {value: new THREE.Color()}};
  const m = new THREE.ShaderMaterial({uniforms: {...u, uTime: U.uTime, uWave: U.uWave}, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aOff; uniform sampler2D hT, mT; uniform vec3 uEye; uniform vec4 uG, uWave; uniform float uTime, uMH; varying float vH, vR, vF;
      float hAt(vec2 p){ vec2 g = (p + uG.x) / uG.y, i = floor(g), f = g - i; ivec2 k = ivec2(clamp(i, vec2(0.), vec2(uG.z - 2.)));
        float a = texelFetch(hT, k, 0).r, b = texelFetch(hT, k + ivec2(1, 0), 0).r, c = texelFetch(hT, k + ivec2(0, 1), 0).r, d = texelFetch(hT, k + ivec2(1, 1), 0).r;
        return f.x >= f.y ? a + (b - a) * f.x + (d - b) * f.y : a + (d - c) * f.x + (c - a) * f.y; }
      void main(){
        const float S = ${SPAN.toFixed(1)}; vec2 p = mod(aOff.xy - uEye.xz + S, 2. * S) - S; float d = length(p); p += uEye.xz;
        vec2 q = (p + uMH) / (uMH * 2.) * uG.w; float raw = floor(texelFetch(mT, ivec2(clamp(q, vec2(0.), vec2(uG.w - 1.))), 0).r * 255. + .5);
        float inToday = step(3.5, raw), k = mod(raw, 4.);
        float eraOk = max(inToday, step(distance(p, uWave.xy), uWave.z));
        float grow = step(.5, k) * (1. - smoothstep(S * .55, S * .98, d)) * eraOk;
        vF = step(1.5, k) * step(.80, aOff.z) * step(.2, position.y); vR = aOff.z;
        float a = aOff.z * 40., c = cos(a), s = sin(a), sz = grow * (.75 + aOff.z * .8) * (k > 1.5 ? 1.55 : 1.);
        vec3 v = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c) * sz; vH = position.y / .4;
        float w = sin(uTime * 1.7 + p.x * .35 + p.y * .22) * .5 + sin(uTime * 3.1 + p.x * .9) * .2; v.xz += vec2(.13, .07) * w * vH * sz;
        gl_Position = projectionMatrix * viewMatrix * vec4(p.x + v.x, hAt(p) + v.y - .02, p.y + v.z, 1.);
        if (grow <= 0.) gl_Position = vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: `uniform vec3 uA, uB, uAmb, uSun; varying float vH, vR, vF;
      void main(){ vec3 c = mix(uA, uB, clamp(vH, 0., 1.) * (.55 + vR * .45)); if (vF > .5 && vH > .55) c = vR < .87 ? vec3(.86, .22, .16) : vR < .94 ? vec3(.93, .72, .12) : vec3(.62, .40, .80);
        gl_FragColor = vec4(c * (uAmb + uSun * (.35 + .65 * vH)), 1.); }`});
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.name = 'grass'; mesh.userData = {u, max: count};
  return mesh;
}
