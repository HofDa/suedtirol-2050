// Trees, bushes and grass. Trees stand in square chunks: chunks out of view are
// skipped, near ones get full crowns, far ones a handful of triangles.
import * as THREE from '../vendor/three.js';
import {patch, eraMat, U, NOISE3} from './materials.js';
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
    const k = r * (1 + (detail ? .13 : .04) * Math.sin(_v.x * 5.1 + seed) * Math.sin(_v.y * 4.3 + seed * 1.7) * 1.4 + (detail ? .08 : 0) * Math.sin(_v.z * 7.7 + seed * 2.3));
    p.setXYZ(i, _v.x * k, _v.y * k * sy, _v.z * k);
  }
  return g.translate(x, y, z);
}
// one skirt of a spruce, drooping, with an uneven hem
function skirt(r, h, y, seg, seed) {
  const g = new THREE.ConeGeometry(r, h, seg, 1, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .15 * Math.sin(a * 5 + seed) + .06 * Math.sin(a * 9 + seed * 2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, p.getY(i) - .22 * r * (k - .85)); }
  return g.translate(0, y, 0);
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
      () => C([blob(2.75, 0, 0, 6.6, 0, .95, 1), blob(2.2, 0, .9, 5.5, .8, .85, 2)], {cy: 5.6, soft: .9, y0: 3.6, y1: 9}),
      () => C([blob(3.1, 0, 0, 6.1, 0, .9, 1)], {cy: 5.6, soft: .95, y0: 3.6, y1: 9})])},
    big: {trunk: 5, r: [.4, .72], getLod: lazy([
      () => C([blob(3.7, 1, 0, 9.4, 0, .9, 1), blob(2.8, 1, 2.9, 7.6, .8, .85, 2), blob(2.7, 1, -2.4, 7.7, 1.8, .85, 3), blob(2.6, 1, -.6, 7.4, -2.9, .85, 4), blob(2, 1, 1.4, 7.1, 2.9, .85, 5)], {cy: 7.8, y0: 4.6, y1: 12.6}),
      () => C([blob(3.9, 0, 0, 9.2, 0, .9, 1), blob(3.1, 0, 2, 7.6, 1, .85, 2), blob(3, 0, -1.9, 7.6, -1.2, .85, 3)], {cy: 7.8, soft: .9, y0: 4.6, y1: 12.6}),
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
  cloud: {summer: '#7aa953', spring: '#8bb85f', autumn: '#c98a34', winter: '#a9b8a8'},
  pine: {summer: '#3d6444', spring: '#36703d', autumn: '#31603a', winter: '#54705c'}, leaf: {summer: '#6d9a4a', spring: '#86c04e', autumn: '#d18a2c', winter: '#8b7a66'},
  big: {summer: '#5f8f48', spring: '#74b545', autumn: '#c2712a', winter: '#8b7a66'}, fruit: {summer: '#7fa857', spring: '#f0c0d0', autumn: '#b9a03c', winter: '#8b7a66'}, willow: {summer: '#93b957', spring: '#a9cf62', autumn: '#c9b04a', winter: '#9a8b6a'},
};

// `extra` = colours of single trees; leaves let a little sunlight through
function leafMaterial(near) {
  return patch(new THREE.MeshLambertMaterial({color: '#ffffff'}), 'leaf' + near, {
    vHead: 'attribute float aShade; varying float vShade; varying vec3 vLoc;',
    vBegin: `vShade = aShade; vLoc = position;
      #ifdef USE_INSTANCING
      { vec3 ip = instanceMatrix[3].xyz; float sw = sin(uTime * 1.1 + ip.x * .07 + ip.z * .05) * .6 + sin(uTime * 2.3 + ip.x * .21) * .25;
        transformed.xz += vec2(.045, .025) * sw * max(position.y - 1.5, 0.) * .55; }
      #endif`,
    fHead: `varying float vShade; varying vec3 vLoc;\n${NOISE3}`,
    fColor: `
      ${near ? `{ // tufts of leaves; the outline frays into single leaves
        vec3 q = vLoc + 40.; float n2 = znN3(q * 3.1), n3 = znN3(q * 9.3), leaf = n2 * .5 + n3 * .5;
        float face = dot(normalize(vNormal), normalize(vViewPosition)), px = length(fwidth(vLoc));
        if (face < .40 && leaf > .33 + face * 1.05) discard;
        diffuseColor.rgb *= .70 + smoothstep(.30, .72, n2) * .34 + (n3 - .5) * .62 * (1. - smoothstep(.05, .22, px)) + .06; }` : `{ float px = length(fwidth(vLoc)), k = 1. - smoothstep(.25, .8, px); if (k > 0.) diffuseColor.rgb *= 1. + (znN3(vLoc * 1.9 + 40.) - .5) * .62 * k; }`}
      if (uWhite > 0.) { vec3 wn = inverseTransformDirection(normalize(vNormal), viewMatrix); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .90, .95), smoothstep(.12, .62, wn.y + (znN3(vLoc * 2.3 + 20.) - .5) * .8)); }
      diffuseColor.rgb *= mix(vec3(.50, .58, .62), vec3(1.16, 1.12, .92), vShade);
      vec3 VV = normalize(vWPos - cameraPosition); float thru = pow(max(dot(VV, uSunDir), 0.), 3.) * vShade;
      vec3 leafGlow = diffuseColor.rgb * uSunCol * thru * .55 * uDay;`,
    fEmissive: 'totalEmissiveRadiance += leafGlow;',
  });
}

// ---------- leaves up close ----------
// The crowns around you get a coat of leaf sprays: small cards that always face
// you, painted with a cluster of leaves, lit like the crown they sit on.
const BLOBS = {
  leaf: [[2.6, 0, 6.7, 0, .92], [1.75, 1.75, 5.5, .5, .85], [1.7, -1.5, 5.6, 1.1, .85], [1.6, -.2, 5.4, -1.8, .85]],
  big: [[3.7, 0, 9.4, 0, .9], [2.8, 2.9, 7.6, .8, .85], [2.7, -2.4, 7.7, 1.8, .85], [2.6, -.6, 7.4, -2.9, .85], [2, 1.4, 7.1, 2.9, .85]],
  fruit: [[1.65, 0, 3.3, 0, .86], [1.05, .9, 2.8, .5, .85], [1, -.8, 2.8, -.5, .85]],
  willow: [[2.5, 0, 6.2, 0, 1.05], [1.7, 1.6, 4.7, .4, 1.35], [1.7, -1.3, 4.6, 1, 1.35], [1.6, -.2, 4.6, -1.6, 1.35]],
  shrub: [[1, 0, .55, 0, .75], [.7, .75, .42, .4, .72]],
  cloud: [[3, 0, 0, 0, .86]],
};
const CROWN = {leaf: [5.6, 3.6, 9], big: [7.8, 4.6, 12.6], fruit: [2.9, 1.7, 4.7], willow: [5, 2.4, 8.8], shrub: [.3, -.1, 1.3], cloud: [-.4, -2.6, 2.6], pine: [4.5, 1.8, 11.5]};
function sprayGeometry(kind) {
  const P = [], nor = [], sh = [], card = [], idx = [], [cy, y0, y1] = CROWN[kind]; let q = 0, seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const put = (x, y, z, size, turn) => {
    const R = Math.hypot(x, (y - cy) * .9, z) || 1, n = [x / R, (y - cy) * .9 / R + .22, z / R], L = Math.hypot(...n), tone = .86 + rnd() * .3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, y, z); nor.push(n[0] / L, n[1] / L, n[2] / L); sh.push(Math.max(0, Math.min(1, (y - y0) / (y1 - y0)))); const c = Math.cos(turn), s = Math.sin(turn); card.push((a * c - b * s) * size, (a * s + b * c) * size, tone + (b > 0 ? 10 : 0)); }
    idx.push(q, q + 1, q + 2, q, q + 2, q + 3); q += 4;
  };
  if (kind === 'pine') {
    for (const [r, h, y, n] of [[2.75, 3.6, 3.9, 15], [2.35, 3.4, 5.6, 13], [1.9, 3.1, 7.3, 11], [1.4, 2.8, 8.9, 8], [.85, 2.6, 10.5, 5]]) for (let i = 0; i < n; i++) for (const k of [.98, .62]) {
      const a = (i + (k < .9 ? .5 : 0)) / n * 6.283 + y, rr = r * k * (.94 + rnd() * .1); put(Math.cos(a) * rr, y - h / 2 + h * (1 - k) * .92 - .05, Math.sin(a) * rr, .62 + r * .10, (rnd() - .5) * .5);
    }
  } else {
    const B = BLOBS[kind], all = kind === 'shrub' ? 17 : 8.6;
    for (const [r, x, y, z, sy] of B) {
      const n = Math.round(all * (kind === 'shrub' ? r : kind === 'cloud' ? 17 : kind === 'fruit' ? r * r * 1.6 : r * r * (kind === 'big' ? .62 : .88)) + 6), size = kind === 'shrub' ? .34 : kind === 'cloud' ? .55 : .36 + r * .15;
      for (let i = 0; i < n; i++) { // even points on the ball, only where it shows
        const v = 1 - (i + .5) / n * (kind === 'cloud' ? 2 : 1.86), w = Math.sqrt(1 - v * v), a = i * 2.39996 + r, px = x + w * Math.cos(a) * r, py = y + v * r * sy, pz = z + w * Math.sin(a) * r;
        if (B.some(b => b[1] !== x && Math.hypot(px - b[1], (py - b[2]) / b[4], pz - b[3]) < b[0] * .84)) continue;
        put(px, py, pz, size * (.85 + rnd() * .4), rnd() * 6.283);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aShade', new THREE.Float32BufferAttribute(sh, 1)); g.setAttribute('aCard', new THREE.Float32BufferAttribute(card, 3)); g.setIndex(idx);
  return g;
}
// the painted clusters: broad leaves, long willow leaves, or needles
function sprayTexture(style) {
  const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d', {willReadFrequently: true});
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, grey = v => { const q = Math.round(255 * v); return `rgb(${q},${q},${q})`; };
  c.translate(N / 2, N / 2);
  if (style === 'pine') {
    for (let i = 0; i < 90; i++) { const a = Math.PI / 2 + (r() - .5) * 2.7, t = r(), L = 20 + r() * 22, x = Math.sin(i * 1.7) * 30 * t, y = -30 + t * 34; c.strokeStyle = grey(.55 + r() * .45); c.lineWidth = 3.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke(); }
  } else {
    const long = style === 'willow', n = long ? 46 : 34;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, d = Math.sqrt((n - i) / n) * 43, L = long ? 20 : 15 + r() * 5, W = long ? 4 : 7.5 + r() * 2;
      c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.rotate(long ? Math.PI / 2 + (r() - .5) * .9 : a + (r() - .5) * 1.7); const v = .60 + .4 * (i / n) * (.7 + r() * .5); c.fillStyle = grey(Math.min(1, v));
      c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(-L * .2, -W * 1.35, L, 0); c.quadraticCurveTo(-L * .2, W * 1.35, -L, 0); c.fill();
      c.strokeStyle = grey(Math.min(1, v * 1.16)); c.lineWidth = 1.2; c.beginPath(); c.moveTo(-L * .8, 0); c.lineTo(L * .8, 0); c.stroke(); c.restore();
    }
  }
  const im = c.getImageData(0, 0, N, N), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) d[i] = d[i + 1] = d[i + 2] = 165; // no dark seams in the small versions
  const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), N, N, THREE.RGBAFormat); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const sprays = {}, uCoat = {value: 46};
function sprayMaterial(style) {
  return sprays['m' + style] ||= patch(new THREE.MeshLambertMaterial({color: '#ffffff', map: sprayTexture(style), alphaTest: .42, alphaToCoverage: true}), 'spray', {
    uniforms: {uCoat, uFlipPine: {value: style === 'pine' ? 1 : 0}},
    vHead: 'attribute float aShade; attribute vec3 aCard; varying float vShade, vTone; uniform float uCoat, uFlipPine;',
    vBegin: `vShade = aShade; vTone = mod(aCard.z, 10.); vMapUv = vec2(mod(float(gl_VertexID), 4.) == 1. || mod(float(gl_VertexID), 4.) == 2. ? 1. : 0., aCard.z > 9. ? 1. - uFlipPine : uFlipPine);
      { vec3 ip = instanceMatrix[3].xyz; float sw = sin(uTime * 1.1 + ip.x * .07 + ip.z * .05) * .6 + sin(uTime * 2.3 + ip.x * .21) * .25;
        transformed.xz += vec2(.045, .025) * sw * max(position.y - 1.5, 0.) * .55;
        float size = 1. - smoothstep(uCoat * .72, uCoat, distance(ip, cameraPosition)), flutter = sin(uTime * 2.7 + position.x * 5. + position.z * 7. + ip.x) * .10;
        vec3 side = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), top = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        size *= smoothstep(1.2, 3.6, distance((instanceMatrix * vec4(position, 1.)).xyz, cameraPosition)); // none right in front of your eyes
        vec2 k = vec2(aCard.x - aCard.y * flutter, aCard.y + aCard.x * flutter) * size; float s = length(instanceMatrix[0].xyz);
        transformed += inverse(mat3(instanceMatrix)) * ((side * k.x + top * k.y) * s) + normal * (size - .75) * .16; }`,
    fHead: 'varying float vShade, vTone;',
    fColor: `if (uWhite > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .90, .95), smoothstep(.35, .75, vShade * vTone));
      diffuseColor.rgb *= vTone * 1.12 * mix(vec3(.56, .62, .62), vec3(1.16, 1.12, .92), vShade);
      vec3 VV = normalize(vWPos - cameraPosition); float thru = pow(max(dot(VV, uSunDir), 0.), 3.) * vShade; vec3 leafGlow = diffuseColor.rgb * uSunCol * thru * .7 * uDay;`,
    fEmissive: 'totalEmissiveRadiance += leafGlow;',
  });
}
// one coat for a whole wood: the nearest crowns, chosen again whenever you have moved on
function makeCoat(root, kind, era, max) {
  const style = kind === 'pine' || kind === 'willow' ? kind : 'leaf', g = sprays['g' + kind] ||= sprayGeometry(kind);
  const m = new THREE.InstancedMesh(g, eraMat(sprayMaterial(style), era), max); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.name = 'leaves'; m.visible = false; root.add(m);
  return {m, fill(list) { // [{d, mat, cl, i}]
    list.sort((a, b) => a.d - b.d); const n = Math.min(max, list.length), M = m.instanceMatrix.array, K = m.instanceColor.array;
    for (let k = 0; k < n; k++) { const q = list[k]; for (let j = 0; j < 16; j++) M[k * 16 + j] = q.mat[q.i * 16 + j]; for (let j = 0; j < 3; j++) K[k * 3 + j] = q.cl[q.i * 3 + j]; }
    m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  }};
}

// bark: upright ridges, darker below the crown
function trunkMaterial() {
  return patch(new THREE.MeshLambertMaterial({color: '#8a7259'}), 'trunk', {
    vHead: 'attribute float aShade; varying float vShade; varying vec3 vLoc;', vBegin: 'vShade = aShade; vLoc = (instanceMatrix * vec4(position, 0.)).xyz;', fHead: 'varying float vShade; varying vec3 vLoc;',
    fColor: `{ float px = length(fwidth(vLoc)), a = atan(vLoc.z, vLoc.x); float n = znN(vec2(a * 7. + 30., vLoc.y * 1.4)) * .6 + znN(vec2(a * 17. + 60., vLoc.y * 4.)) * .4;
      diffuseColor.rgb *= mix(1., .55 + n * .9, 1. - smoothstep(.03, .2, px)) * mix(1.05, .55, smoothstep(.62, 1., vShade)); }`,
  });
}
let S = null, mats = null;
const trunkGeos = {};
function getTrunkGeo(k) {
  if (trunkGeos[k]) return trunkGeos[k];
  const [a, b] = S[k].r, parts = [new THREE.LatheGeometry([[b * 1.75, 0], [b * 1.12, .10], [b * .86, .30], [a, .74], [a * .8, 1]].map(p => new THREE.Vector2(...p)), 8)];
  if (k !== 'pine') for (const [ang, y, l] of [[.6, .60, .42], [2.9, .68, .36], [4.6, .56, .40]]) { const g = new THREE.CylinderGeometry(a * .32, a * .62, 1, 5, 1, true).translate(0, .5, 0); g.scale(1, l, 1); g.rotateZ(-.12); g.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, k === 'fruit' ? 1.6 : 3.2, 0, 0, 0)); g.rotateY(ang); parts.push(g.translate(0, y, 0)); }
  return (trunkGeos[k] = crown(parts, {cy: .5, soft: 0, y0: 0, y1: 1}));
}
export function natureMaterials(coat, winter) {
  mats ||= {near: leafMaterial(true), far: leafMaterial(false), trunk: trunkMaterial()};
  return {trunk: mats.trunk, crowns: [mats.near, mats.far, ...(coat ? winter ? ['pine'] : ['leaf', 'pine', 'willow'] : []).map(sprayMaterial)]};
}
// list: [{x, z, kind, s, dy}]. Returns a group with .update(camera, detail).
export function makeForest(list, H, season, era = null) {
  S ||= shapes();
  mats ||= {near: leafMaterial(true), far: leafMaterial(false), trunk: trunkMaterial()};
  const root = new THREE.Group(); root.name = 'forest';
  const mN = eraMat(mats.near, era), mF = eraMat(mats.far, era), mT = eraMat(mats.trunk, era);
  const chunks = new Map();
  for (const t of list) {
    let k = t.kind === 'mixed' ? ((t.x * 7.3 + t.z * 3.1) % 2 > 0 ? 'pine' : 'leaf') : S[t.kind] ? t.kind : 'leaf';
    const far = Math.max(Math.abs(t.x), Math.abs(t.z)) > 1700, C = far ? 2600 : 520;
    const key = `${k}|${far}|${Math.floor(t.x / C)}|${Math.floor(t.z / C)}`;
    let c = chunks.get(key); if (!c) chunks.set(key, c = {k, far, items: []});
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
      const tsy = trH * s + .6;
      tm[o] = ca * s; tm[o + 2] = -sa * s; tm[o + 5] = tsy; tm[o + 8] = sa * s; tm[o + 10] = ca * s;
      tm[o + 12] = tx; tm[o + 13] = ty - .6; tm[o + 14] = tz; tm[o + 15] = 1;
      let cr = br, cg = bg, cb = bb;
      if (useCustom && t.color) { col.set(t.color); cr = col.r; cg = col.g; cb = col.b; }
      const lum = .92 + (v * w) * .16, warm = (v - .5) * .08;
      const c3 = i * 3;
      cl[c3] = Math.min(1, Math.max(0, cr * (lum + warm)));
      cl[c3 + 1] = Math.min(1, Math.max(0, cg * lum));
      cl[c3 + 2] = Math.min(1, Math.max(0, cb * (lum - warm * .7)));
    }
    const rad = Math.sqrt(rad2);
    const sphere = new THREE.Sphere(new THREE.Vector3(cx, cy + 6, cz), rad + 16);
    const mk = (geo, m, arr, colors) => {
      const im = new THREE.InstancedMesh(geo, m, 0); im.instanceMatrix = new THREE.InstancedBufferAttribute(arr, 16); im.count = n;
      if (colors) im.instanceColor = colors;
      im.boundingSphere = sphere; im.visible = false; im.receiveShadow = true; root.add(im); return im;
    };
    const colors = new THREE.InstancedBufferAttribute(cl, 3), shared = mk(K.getLod(2), mF, mat, colors);
    const e = {k: c.k, n, mat, cl, c: sphere.center, r: rad, far: c.far, lod: [null, null, shared], trunk: null, make: i => { const q = mk(K.getLod(i), i ? mF : mN, mat, colors); q.instanceMatrix = shared.instanceMatrix; q.castShadow = true; return q; }, makeTrunk: () => { const q = mk(getTrunkGeo(c.k), mT, tm); q.castShadow = false; return q; }};
    shared.castShadow = !c.far; out.push(e);
  }
  const coats = {}, at = new THREE.Vector3(1e9, 0, 0), lodAt = new THREE.Vector3(1e9, 0, 0); let had = 0, lodDet = -1;
  root.userData.update = (cam, detail) => {
    const R = detail < .7 ? 0 : 44 * detail; uCoat.value = R || 1;
    if (R !== had || cam.distanceToSquared(at) > 25) {
      had = R; at.copy(cam); const near = {};
      if (R) for (const e of out) {
        if (e.far || (season === 'winter' && e.k !== 'pine') || cam.distanceTo(e.c) - e.r > R + 12) continue;
        for (let i = 0; i < e.n; i++) { const dx = e.mat[i * 16 + 12] - cam.x, dy = e.mat[i * 16 + 13] - cam.y, dz = e.mat[i * 16 + 14] - cam.z, d = dx * dx + dy * dy + dz * dz; if (d < (R + 5) * (R + 5)) (near[e.k] ||= []).push({d, mat: e.mat, cl: e.cl, i}); }
      }
      for (const k in coats) if (!near[k]) coats[k].m.visible = false;
      for (const k in near) (coats[k] ||= makeCoat(root, k, era, 90)).fill(near[k].slice(0, 4000));
    }
    if (detail === lodDet && cam.distanceToSquared(lodAt) < 16) return;
    lodDet = detail; lodAt.copy(cam);
    for (const e of out) {
      const d = Math.max(0, cam.distanceTo(e.c) - e.r) / detail, l = e.far ? 2 : d < 95 ? 0 : d < 380 ? 1 : 2;
      if (e.l === l) continue; e.l = l;
      if (!e.lod[l]) e.lod[l] = e.make(l);
      if (l < 2 && !e.trunk && S[e.k].trunk) e.trunk = e.makeTrunk();
      e.lod.forEach((q, i) => { if (q) q.visible = i === l; }); if (e.trunk) e.trunk.visible = l < 2;
      root.userData.changed = true;
    }
  };
  return root;
}

export function makeShrubs(list, H, season, era = null) {
  const root = new THREE.Group(); if (!list?.length) return root;
  mats ||= {near: leafMaterial(true), far: leafMaterial(false), trunk: trunkMaterial()};
  const geo = crown([blob(1, 0, 0, .55, 0, .75, 1), blob(.7, 0, .75, .42, .4, .72, 2)], {cy: .3, y0: -.1, y1: 1.3});
  const flowerCols = ['#e58fae', '#f2cf66', '#b48ad8', '#f6efe2'].map(h => new THREE.Color(h));
  const greenCol = new THREE.Color({autumn: '#9b8d42', winter: '#a9b8a8', spring: '#74b84a'}[season] || '#86b05e');
  const chunks = new Map(), m = eraMat(mats.near, era);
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
  let coat = null, had = 0, visDet = -1; const at = new THREE.Vector3(1e9, 0, 0), visAt = new THREE.Vector3(1e9, 0, 0);
  root.userData.update = (cam, detail) => {
    if (detail !== visDet || cam.distanceToSquared(visAt) > 16) {
      visDet = detail; visAt.copy(cam);
      const lim = 280 * detail;
      for (const q of all) q.visible = cam.distanceTo(q.boundingSphere.center) - q.boundingSphere.radius < lim;
    }
    const R = detail < .7 || season === 'winter' ? 0 : 40 * detail; if (R === had && cam.distanceToSquared(at) < 25) return;
    had = R; at.copy(cam); const near = [];
    if (R) for (const q of all) { if (cam.distanceTo(q.boundingSphere.center) - q.boundingSphere.radius > R) continue; const M = q.instanceMatrix.array; for (let i = 0; i < q.count; i++) { const d = (M[i * 16 + 12] - cam.x) ** 2 + (M[i * 16 + 13] - cam.y) ** 2 + (M[i * 16 + 14] - cam.z) ** 2; if (d < R * R) near.push({d, mat: M, cl: q.instanceColor.array, i}); } }
    if (near.length) (coat ||= makeCoat(root, 'shrub', era, 110)).fill(near); else if (coat) coat.m.visible = false;
  };
  return root;
}

// ---------- grass around the walker ----------
// One patch of tufts that wraps around the camera. The shader reads the ground
// height and where grass may grow from two small textures.
export function makeGrass({heights, n, step, half, mask, maskN, maskHalf, season}, count = 9000) {
  const SPAN = 30, blades = [];
  for (let b = 0; b < 5; b++) { const a = b / 5 * 6.283 + b, w = .026, h = .20 + (b % 3) * .06, lx = Math.cos(a) * .17, lz = Math.sin(a) * .17, bx = Math.cos(a) * .13, bz = Math.sin(a) * .13, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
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
