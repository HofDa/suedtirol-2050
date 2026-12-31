// Plan data only: no scripts or external model URLs. Unit solids are shared
// across designs. The kit bakes every transformed part into one place mesh.
// Parts that move stay in that mesh: each corner carries the number of its
// motion and the graphics card turns it (moveMat in materials.js).
import * as THREE from '../vendor/three.js';
import {Kit, KIND} from './kit.js';

const solids = new Map();
function source({form, geometry}) {
  if (form === 'facets') {
    // Paper-thin surfaces must also be visible from underneath.
    const p = geometry.slice();
    for (let i = 0; i < geometry.length; i += 9) {
      for (const j of [6, 3, 0]) p.push(...geometry.slice(i + j, i + j + 3));
    }
    return {p};
  }
  if (!solids.has(form)) {
    const unit = {
      box: () => new THREE.BoxGeometry(),
      cylinder: () => new THREE.CylinderGeometry(.5, .5, 1, 20),
      cone: () => new THREE.ConeGeometry(.5, 1, 20),
      ellipsoid: () => new THREE.SphereGeometry(.5, 20, 12),
      dome: () => new THREE.SphereGeometry(.5, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 2, 1).translate(0, -.5, 0),
      ring: () => new THREE.TorusGeometry(.45, .05, 8, 32).rotateX(Math.PI / 2).scale(1, 10, 1),
      arch: () => new THREE.TorusGeometry(.45, .05, 8, 24, Math.PI).scale(1, 2, 10).translate(0, -.5, 0),
    }[form]().toNonIndexed();
    solids.set(form, {p: unit.attributes.position.array, n: unit.attributes.normal.array});
  }
  return solids.get(form);
}

const YUP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), M4 = new THREE.Matrix4();
const rad = THREE.MathUtils.degToRad;
const shifts = m => m.kind === 'float' || m.kind === 'slide';
const axisOf = m => m.kind === 'follow_sun' ? YUP.clone() : new THREE.Vector3(...m.axis).normalize();

// the positions a motion passes through, for the space it needs
function stops(m, scale) {
  const a = shifts(m) ? m.amount * scale : rad(m.amount);
  if (m.kind === 'turn' || m.kind === 'follow_sun') return Array.from({length: 24}, (_, i) => i * Math.PI / 12);
  if (m.kind === 'swing' || m.kind === 'float') return [-1, -.5, 0, .5, 1].map(k => k * a);
  return [0, .25, .5, .75, 1].map(k => k * a);
}

export function buildInvention(parts, scale, motions = []) {
  const kit = new Kit(), runs = [], byId = new Map(motions.map((m, i) => [m.id, i]));
  // Reserve the actual horizontal space, including overhangs, rotations and movement.
  let radius2 = 0, top = -Infinity, low = 0;
  const see = p => { radius2 = Math.max(radius2, p.x ** 2 + p.z ** 2); top = Math.max(top, p.y); low = Math.min(low, p.y); };
  for (const part of parts) {
    const [x,y,z] = part.center.map(n => n * scale);
    const [rx,ry,rz] = part.rotation.map(rad);
    const size = part.form === 'facets' ? [scale, scale, scale] : part.geometry.map(n => n * scale);
    const geo = source(part), at = (part.moves || []).map(id => byId.get(id));
    kit.as(KIND[part.material], () => {
      for (let i = 0; i < part.repeat; i++) {
        const turned = i * Math.PI * 2 / part.repeat, from = kit.pos.length;
        kit.in(0, 0, turned, () => {
          kit.add(geo, part.color, Kit.m(x, y, z, ry, rx, rz, ...size));
        }, 0);
        if (at.length) runs.push([from, kit.pos.length, at, turned]);
      }
    });
    if (!at.length) continue;
    // Copies turn around the upright axis, so one of them shows the space all need.
    let cloud = []; const seen = new Set(), place = M4.copy(Kit.m(x, y, z, ry, rx, rz, ...size));
    for (let i = 0; i < geo.p.length; i += 3) {
      const key = geo.p.slice(i, i + 3).join();
      if (!seen.has(key)) { seen.add(key); cloud.push(new THREE.Vector3(geo.p[i], geo.p[i+1], geo.p[i+2]).applyMatrix4(place)); }
    }
    for (const n of at) {
      const m = motions[n], axis = axisOf(m), pivot = new THREE.Vector3(...m.pivot).multiplyScalar(scale);
      cloud = stops(m, scale).flatMap(v => cloud.map(p => shifts(m) ? p.clone().addScaledVector(axis, v) : p.clone().sub(pivot).applyAxisAngle(axis, v).add(pivot)));
    }
    cloud.forEach(see);
  }
  const pos = kit.pos.a;
  for (let i = 0; i < kit.pos.length; i += 3) see(V.set(pos[i], pos[i+1], pos[i+2]));
  let move = null;
  if (runs.length) {
    move = new Float32Array(kit.pos.length);
    for (const [from, to, [a, b], turned] of runs) for (let i = from; i < to; i += 3) { move[i] = a + 1; move[i+1] = b === undefined ? 0 : b + 1; move[i+2] = turned; }
  }
  return {kit, move, radius: Math.max(2, Math.sqrt(radius2)), top, low};
}

// The state of one invention's motions. `step` moves it on and says whether a
// part is somewhere else than before. `ry` is how the whole place is turned.
export function motionPose(motions, scale, ry = 0) {
  const uniforms = {uMovePivot: {value: []}, uMoveAxis: {value: []}};
  const own = motions.map(m => m.kind === 'follow_sun' && Math.hypot(m.pivot[0], m.pivot[2]) > .05); // each copy faces the sun by itself
  for (let i = 0; i < 8; i++) {
    const m = motions[i];
    uniforms.uMovePivot.value.push(m ? new THREE.Vector4(...m.pivot.map(n => n * scale), shifts(m) ? 2 : own[i] ? 1 : 0) : new THREE.Vector4());
    uniforms.uMoveAxis.value.push(m ? new THREE.Vector4(...axisOf(m), 0) : new THREE.Vector4(0, 1, 0, 0));
  }
  const state = motions.map(() => ({k: 0, at: 0})); let fresh = true;
  // sky: {weather, day, sun (direction), near, calm}
  function step(dt, sky) {
    const on = {always: true, rain: sky.weather === 'rain', snow: sky.weather === 'snow', sun: sky.weather === 'sunny' && sky.day > .5, day: sky.day > .5, night: sky.day <= .5, near: Boolean(sky.near)};
    let changed = false;
    motions.forEach((m, i) => {
      const s = state[i], go = on[m.when] ? 1 : 0, full = shifts(m) ? m.amount * scale : rad(m.amount), jump = fresh || sky.calm;
      const ease = secs => { s.k = jump ? go : s.k + Math.max(-dt / secs, Math.min(dt / secs, go - s.k)); return s.k * s.k * (3 - 2 * s.k); };
      let v = 0;
      if (m.kind === 'follow_sun') {
        const want = Math.atan2(sky.sun.x, sky.sun.z) - ry; let d = (want - s.at) % (Math.PI * 2);
        if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
        if (go && sky.day > .2) s.at += jump ? d : Math.max(-.6 * dt, Math.min(.6 * dt, d));
        v = s.at;
      } else if (m.kind === 'fold' || m.kind === 'slide') {
        if (m.when === 'always') { if (!sky.calm) s.at += dt / m.seconds; v = full * (.5 - .5 * Math.cos(s.at * Math.PI)); }
        else v = full * ease(m.seconds);
      } else if (!sky.calm) {
        const k = ease(2);
        if (m.kind === 'turn') v = s.at = (s.at + full * k * dt / m.seconds) % (Math.PI * 2);
        else { s.at = (s.at + dt / m.seconds) % 1; v = full * k * Math.sin(s.at * Math.PI * 2); }
      }
      const A = uniforms.uMoveAxis.value[i];
      if (Math.abs(A.w - v) > 1e-5) { A.w = v; changed = true; }
    });
    fresh = false;
    return changed;
  }
  return {uniforms, step};
}
