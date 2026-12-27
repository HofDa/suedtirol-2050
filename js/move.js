// How you move through the world: from above, on foot, as an eagle, or riding
// along with the tram, the cable car, the bus or a bike.
import * as THREE from '../vendor/three.js';
import {OrbitControls} from '../vendor/three.js';
import {makeEagle} from './play.js';

const ease = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const turn = (from, to) => { let d = (to - from) % 6.283185; if (d > Math.PI) d -= 6.283185; if (d < -Math.PI) d += 6.283185; return d; };
const EYE = 1.62;

export class Rig {
  constructor({camera, canvas, world, scene, stick, onMode, onUser}) {
    Object.assign(this, {camera, canvas, world, onMode, onUser, mode: 'orbit', yaw: 0, pitch: 0, keys: new Set(), stick: {x: 0, y: 0}, flight: null, blend: null, speed: 0, vy: 0, lift: 0});
    const c = this.controls = new OrbitControls(camera, canvas);
    c.enableDamping = true; c.dampingFactor = .07; c.maxPolarAngle = Math.PI * .485; c.minDistance = 14; c.maxDistance = world.R * 9; c.screenSpacePanning = false; c.zoomToCursor = true; c.rotateSpeed = .75;
    c.autoRotateSpeed = .28;
    this.eagle = makeEagle(); this.eagle.visible = false; scene.add(this.eagle);
    // where a tap sent you
    this.ring = new THREE.Mesh(new THREE.RingGeometry(.55, .78, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#ffe08a', transparent: true, depthWrite: false})); this.ring.visible = false; this.ring.renderOrder = 4; scene.add(this.ring);
    this.input(stick);
  }

  ground(x, z) { return Math.max(this.world.H(x, z), this.world.deckAt(x, z)); }
  altitude() { const p = this.camera.position; return p.y - this.world.H(p.x, p.z); }

  // ---------- keys, dragging, the touch stick ----------
  input(stick) {
    const K = this.keys, typing = e => e.target.closest?.('input, textarea');
    addEventListener('keydown', e => { if (typing(e)) return; K.add(e.key.toLowerCase()); if (e.key === ' ' && this.mode !== 'orbit') { e.preventDefault(); if (this.mode === 'walk' && !this.lift && !this.vy) this.vy = 4.6; } if (this.mode === 'orbit' && e.key.startsWith('Arrow')) this.user(); });
    addEventListener('keyup', e => K.delete(e.key.toLowerCase()));
    addEventListener('blur', () => K.clear());
    let drag = null; const cv = this.canvas;
    cv.addEventListener('pointerdown', e => { this.user(); if (this.mode === 'orbit' || drag) return; drag = {x: e.clientX, y: e.clientY, id: e.pointerId}; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('wheel', () => this.user(), {passive: true});
    cv.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; this.dragged = performance.now();
      if (this.mode === 'walk') { this.yaw += dx * .0046; this.pitch = clamp(this.pitch + dy * .0036, -1.2, 1.2); }
      else if (this.mode === 'fly') { this.yaw -= dx * .0036; this.pitch = clamp(this.pitch - dy * .003, -.75, .6); this.roll = clamp((this.roll || 0) - dx * .006, -.8, .8); }
      else if (this.mode === 'ride') { this.look.x -= dx * .005; this.look.y = clamp(this.look.y + dy * .004, -.45, 1.1); }
    });
    const end = e => { if (drag?.id === e.pointerId) drag = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    if (stick) {
      const knob = stick.querySelector('i'); let id = null;
      const move = e => { const b = stick.getBoundingClientRect(), x = (e.clientX - b.left - b.width / 2) / (b.width / 2), y = (e.clientY - b.top - b.height / 2) / (b.height / 2), L = Math.max(1, Math.hypot(x, y)); this.stick = {x: x / L, y: y / L}; knob.style.transform = `translate(${x / L * 35}px, ${y / L * 35}px)`; };
      stick.addEventListener('pointerdown', e => { id = e.pointerId; stick.setPointerCapture(id); this.user(); move(e); });
      stick.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
      const up = () => { id = null; this.stick = {x: 0, y: 0}; knob.style.transform = ''; }; stick.addEventListener('pointerup', up); stick.addEventListener('pointercancel', up);
    }
  }
  user() { this.controls.autoRotate = false; this.onUser?.(); }

  // ---------- changing the mode ----------
  // opts.place: stand in front of it; opts.at: {x, z}; opts.vehicle: ride this one
  set(mode, opts = {}) {
    const p = this.camera.position, from = this.mode, t = this.controls.target;
    if (mode === 'ride' && !this.pickRide(opts.vehicle)) return false;
    if (from !== 'orbit' || mode !== 'orbit') this.blend = {p: p.clone(), q: this.camera.quaternion.clone(), start: performance.now(), ms: opts.ms ?? 1300};
    this.flight = null; this.goal = null; this.ring.visible = false; this.eagle.visible = mode === 'fly';
    if (mode !== 'ride' && this.vehicle) { this.vehicle.ride = false; this.vehicle = null; }
    this.controls.enabled = mode === 'orbit'; this.controls.autoRotate = false;
    if (mode === 'walk') {
      const at = this.spawn(opts, from); this.pos = new THREE.Vector3(at.x, this.ground(at.x, at.z), at.z); this.yaw = at.yaw; this.pitch = at.pitch; this.vy = this.lift = 0;
    } else if (mode === 'fly') {
      const y = this.world.H(p.x, p.z), dir = this.camera.getWorldDirection(new THREE.Vector3()); let x = p.x, z = p.z, h = p.y;
      if (opts.at) { x = opts.at.x; z = opts.at.z; h = this.world.H(x, z) + 90; }
      else if (from === 'orbit') { const k = Math.min(1, 260 / Math.max(260, p.distanceTo(t))); x = t.x + (p.x - t.x) * k; z = t.z + (p.z - t.z) * k; h = clamp(p.y, this.world.H(x, z) + 45, this.world.H(x, z) + 170); }
      else h = Math.max(p.y, y + 25);
      this.pos = new THREE.Vector3(x, h, z); this.yaw = Math.atan2(-dir.x, -dir.z); this.pitch = from === 'orbit' ? -.12 : .25; this.roll = 0; this.speed = 22;
    } else if (mode === 'ride') this.look = {x: 0, y: .12};
    else if (from !== 'orbit') { // back up
      const f = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), a = this.pos || p, tgt = new THREE.Vector3(a.x + f.x * 40, 0, a.z + f.z * 40); tgt.y = this.world.H(tgt.x, tgt.z) + 4;
      this.blend = null; t.copy(p).addScaledVector(this.camera.getWorldDirection(new THREE.Vector3()), 20); this.flyTo(new THREE.Vector3(tgt.x - f.x * 170, tgt.y + 125, tgt.z - f.z * 170), tgt, opts.ms ?? 1500);
    }
    this.mode = mode; this.onMode?.(mode, from);
    return true;
  }

  // a free spot to stand on: not in a wall, a tree or the river, looking at something
  spawn({place, at}, from) {
    const w = this.world, t = this.controls.target, c = at ? at : place ? place.copies[0] : from === 'orbit' ? t : this.pos || t, look = place ? place.copies[0] : null;
    const tall = place ? Math.max(0, place.top - w.H(c.x, c.z)) : 0, r0 = place && !at ? Math.max(9, place.copies[0].upgrade ? 16 : place.foot * 1.05) + clamp(tall * .55 - 6, 0, 26) : 0, cx = this.camera.position.x - c.x, cz = this.camera.position.z - c.z, a0 = Math.atan2(cz, cx);
    const kid = place && w.kids.find(k => k.pl === place);
    let best = null, bs = Infinity;
    for (let r = r0; r < r0 + 80 && (!best || r < r0 + 24); r += 3) for (let i = 0; i < 16; i++) {
      const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .3927, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
      if (this.blocked(x, z, 1.2) || w.wet(x, z, 7)) continue;
      let s = r * .6 + Math.abs(turn(a0, a)) * 4 + (kid ? Math.hypot(kid.x - x, kid.z - z) * .5 : 0);
      if (look) for (let k = 1; k < 8; k++) { const u = k / 9; if (w.solidAt?.(x + (look.x - x) * u, z + (look.z - z) * u)) s += (1 - u) * 14; }
      s += w.treesNear(x, z).filter(q => Math.hypot(q.x - x, q.z - z) < 5).length * 5;
      if (s < bs) { bs = s; best = {x, z}; }
      if (!r) break;
    }
    best ||= {x: c.x, z: c.z};
    const dir = this.camera.getWorldDirection(new THREE.Vector3());
    best.yaw = look && Math.hypot(look.x - best.x, look.z - best.z) > 1 ? Math.atan2(-(look.x - best.x), -(look.z - best.z)) : Math.atan2(-dir.x, -dir.z);
    best.pitch = look ? clamp(Math.atan2(tall * .42 - EYE, Math.hypot(look.x - best.x, look.z - best.z)), -.04, .42) : -.04;
    return best;
  }
  blocked(x, z, pad = .45) {
    const w = this.world, deck = w.deckAt(x, z) !== -Infinity; if (!deck && w.wet(x, z)) return true; if (w.solidAt && !deck && (w.solidAt(x, z) || pad > 1 && (w.solidAt(x + pad, z) || w.solidAt(x - pad, z) || w.solidAt(x, z + pad) || w.solidAt(x, z - pad)))) return true;
    return pad > 1 && (w.solids.some(o => Math.hypot(o.x - x, o.z - z) < o.r + pad) || w.treesNear(x, z).some(o => Math.hypot(o.x - x, o.z - z) < o.r + pad));
  }

  flyTo(pos, target, ms = 1500) { this.controls.autoRotate = false; this.flight = {p0: this.camera.position.clone(), t0: this.controls.target.clone(), p1: pos, t1: target, start: performance.now(), ms}; }
  goTo(x, z) { this.goal = {x, z, stuck: 0}; this.ring.position.set(x, this.ground(x, z) + .12, z); this.ring.visible = true; }

  // the next thing to ride on: tram, cable car, bus, bike, car
  pickRide(want) {
    const w = this.world, p = this.camera.position, today = w.wave.z < 1, all = [];
    for (const m of w.movers) if (m.kind !== 'ped' && (m.era === 'today' ? today : m.era === 'future' ? !today : true)) all.push({m, kind: m.kind, d: m.obj.position.distanceTo(p)});
    for (const c of w.cabins) if (!today || c.era === 'both') all.push({m: c, kind: 'cabin', d: c.obj.position.distanceTo(p)});
    const order = ['tram', 'cabin', 'bus', 'bike', 'car'].filter(k => all.some(a => a.kind === k)); if (!order.length) return false;
    const kind = want ? all.find(a => a.m === want)?.kind : this.vehicle ? order[(order.indexOf(this.rideKind) + 1) % order.length] : order[0];
    const next = want ? all.find(a => a.m === want) : all.filter(a => a.kind === kind).sort((a, b) => a.d - b.d)[0]; if (!next) return false;
    if (this.vehicle) this.vehicle.ride = false;
    this.vehicle = next.m; this.rideKind = next.kind; next.m.ride = true; this.head = null; return true;
  }

  // ---------- every frame ----------
  step(dt, now) {
    const cam = this.camera;
    if (this.mode === 'orbit') {
      const f = this.flight, t = this.controls.target;
      if (f) { const k = Math.min(1, (now - f.start) / f.ms), e = ease(k); cam.position.lerpVectors(f.p0, f.p1, e); t.lerpVectors(f.t0, f.t1, e); const hop = Math.sin(e * Math.PI) * Math.min(120, f.p0.distanceTo(f.p1) * .1); cam.position.y += hop; if (k >= 1) this.flight = null; }
      else if (this.keys.size) { // arrow keys push the view along
        const K = this.keys, a = Math.atan2(cam.position.x - t.x, cam.position.z - t.z), f2 = (K.has('arrowup') || K.has('w') ? 1 : 0) - (K.has('arrowdown') || K.has('s') ? 1 : 0), s = (K.has('arrowright') || K.has('d') ? 1 : 0) - (K.has('arrowleft') || K.has('a') ? 1 : 0), v = cam.position.distanceTo(t) * .7 * dt;
        const dx = (-Math.sin(a) * f2 + Math.cos(a) * s) * v, dz = (-Math.cos(a) * f2 - Math.sin(a) * s) * v, h0 = this.world.H(t.x, t.z); t.x += dx; t.z += dz; const dy = this.world.H(t.x, t.z) - h0; t.y += dy; cam.position.x += dx; cam.position.z += dz; cam.position.y += dy;
      }
      const L = Math.hypot(t.x, t.z), M = Math.max(4200, this.world.R * 3); if (L > M) { t.x *= M / L; t.z *= M / L; }
      this.controls.update(dt);
      const p = cam.position, g = this.world.H(p.x, p.z) + (this.world.solidAt?.(p.x, p.z) ? 22 : 5); if (p.y < g) p.y = g;
    } else this[this.mode](dt, now);
    if (this.blend) { const k = Math.min(1, (now - this.blend.start) / this.blend.ms), e = ease(k); cam.position.lerpVectors(this.blend.p, cam.position, e); cam.quaternion.slerpQuaternions(this.blend.q, cam.quaternion, e); if (k >= 1) this.blend = null; }
    this.nearPlane();
    if (this.ring.visible) { const s = 1 + Math.sin(now / 160) * .12; this.ring.scale.set(s, 1, s); }
  }
  nearPlane() {
    const cam = this.camera, a = Math.max(1, this.altitude());
    const near = this.mode === 'walk' ? .12 : this.mode === 'ride' ? .4 : this.mode === 'fly' ? .5 : clamp(Math.min(a * .13, cam.position.distanceTo(this.controls.target) * .06), .5, 30), n = this.blend ? .3 : near;
    if (Math.abs(cam.near - n) > n * .12) { cam.near = n; cam.updateProjectionMatrix(); }
  }

  walk(dt, now) {
    const K = this.keys, P = this.pos, w = this.world;
    let f = (K.has('w') || K.has('arrowup') ? 1 : 0) - (K.has('s') || K.has('arrowdown') ? 1 : 0) - this.stick.y, s = (K.has('d') ? 1 : 0) - (K.has('a') ? 1 : 0) + this.stick.x;
    const steer = (K.has('arrowleft') ? 1 : 0) - (K.has('arrowright') ? 1 : 0); this.yaw += steer * dt * 1.7;
    let max = K.has('shift') ? 17 : 5.6;
    if (f || s || steer) { this.goal = null; this.ring.visible = false; }
    let wx = -Math.sin(this.yaw) * f + Math.cos(this.yaw) * s, wz = -Math.cos(this.yaw) * f - Math.sin(this.yaw) * s; const L = Math.hypot(wx, wz); if (L > 1) { wx /= L; wz /= L; }
    if (this.goal) {
      const gx = this.goal.x - P.x, gz = this.goal.z - P.z, d = Math.hypot(gx, gz);
      if (d < .8 || this.goal.stuck > .7) { this.goal = null; this.ring.visible = false; }
      else { wx = gx / d; wz = gz / d; max = clamp(d * .8, 5, 13); if (now - (this.dragged || 0) > 900) { this.yaw += turn(this.yaw, Math.atan2(-wx, -wz)) * Math.min(1, dt * 2.6); this.pitch += (-.05 - this.pitch) * Math.min(1, dt); } }
    }
    this.vx = (this.vx || 0) + (wx * max - (this.vx || 0)) * Math.min(1, dt * 9); this.vz = (this.vz || 0) + (wz * max - (this.vz || 0)) * Math.min(1, dt * 9);
    let nx = P.x + this.vx * dt, nz = P.z + this.vz * dt;
    for (const o of w.solids) { const dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz), m = o.r + .5; if (d < m && d > 0) { nx = o.x + dx / d * m; nz = o.z + dz / d * m; } }
    const future = w.wave.z > 1;
    for (const o of w.treesNear(nx, nz)) { if (o.era === 'future' && !future) continue; const dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz), m = o.r + .35; if (d < m && d > 0) { nx = o.x + dx / d * m; nz = o.z + dz / d * m; } }
    if (this.blocked(nx, nz) && !this.blocked(P.x, P.z)) { if (!this.blocked(nx, P.z)) nz = P.z; else if (!this.blocked(P.x, nz)) nx = P.x; else { nx = P.x; nz = P.z; } }
    const moved = Math.hypot(nx - P.x, nz - P.z); this.speed = moved / Math.max(dt, .001);
    if (this.goal) this.goal.stuck = moved < dt * 1.2 ? this.goal.stuck + dt : 0;
    P.x = nx; P.z = nz; const g = this.ground(nx, nz); P.y += (g - P.y) * Math.min(1, dt * 14); if (Math.abs(g - P.y) > 3) P.y = g;
    if (this.vy || this.lift > 0) { this.lift += this.vy * dt; this.vy -= 11 * dt; if (this.lift <= 0) this.lift = this.vy = 0; }
    this.bob = this.speed > .5 ? (this.bob || 0) + this.speed * dt * 1.35 : (this.bob || 0);
    this.camera.position.set(P.x, P.y + EYE + this.lift + (this.speed > .5 && !this.lift ? Math.abs(Math.sin(this.bob)) * .055 : 0), P.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  fly(dt, now) {
    const K = this.keys, P = this.pos, w = this.world, steer = (K.has('arrowleft') || K.has('a') ? 1 : 0) - (K.has('arrowright') || K.has('d') ? 1 : 0) - this.stick.x, nose = (K.has('arrowup') || K.has('w') ? 1 : 0) - (K.has('arrowdown') || K.has('s') ? 1 : 0) - this.stick.y;
    this.roll += (steer * .75 - this.roll) * Math.min(1, dt * 2.6); this.yaw += this.roll * dt * 1.35;
    if (nose) this.pitch = clamp(this.pitch - nose * dt * .8, -.8, .6); else if (now - (this.dragged || 0) > 500) this.pitch += (-.02 - this.pitch) * Math.min(1, dt * .8);
    if (K.has(' ')) this.pitch = Math.min(.5, this.pitch + dt * 1.4);
    const alt = P.y - w.H(P.x, P.z), want = clamp(20 + alt * .11, 20, 95) * (K.has('shift') ? 2.3 : 1) * (1 - this.pitch * .5); this.speed += (want - this.speed) * Math.min(1, dt * 1.3);
    const cp = Math.cos(this.pitch); P.x -= Math.sin(this.yaw) * cp * this.speed * dt; P.z -= Math.cos(this.yaw) * cp * this.speed * dt; P.y += Math.sin(this.pitch) * this.speed * dt;
    // rise before a slope or a roof, turn around at the edge of the world
    const ax = P.x - Math.sin(this.yaw) * this.speed * .7, az = P.z - Math.cos(this.yaw) * this.speed * .7, roof = (x, z) => w.H(x, z) + (w.solidAt?.(x, z) ? 24 : 5), low = Math.max(roof(P.x, P.z), roof(ax, az)); if (P.y < low) { P.y += (low - P.y) * Math.min(1, dt * 3.2); this.pitch = Math.max(this.pitch, .02); } if (P.y < w.H(P.x, P.z) + 3) P.y = w.H(P.x, P.z) + 3;
    P.y = Math.min(P.y, w.H(0, 0) + 2600);
    const L = Math.hypot(P.x, P.z), M = Math.max(5200, w.R * 4); if (L > M) this.yaw += turn(this.yaw, Math.atan2(P.x, P.z)) * Math.min(1, dt * 1.2);
    const E = this.eagle; E.position.copy(P); E.rotation.set(this.pitch, this.yaw, this.roll * .95, 'YXZ'); E.userData.flap(now / 1000, clamp(this.pitch * 1.6 + (K.has('shift') ? .5 : 0), 0, .8));
    const back = 8.6, cy = this.camYaw = (this.camYaw ?? this.yaw) + turn(this.camYaw ?? this.yaw, this.yaw) * Math.min(1, dt * 4.5), cq = this.pitch * .75;
    this.camera.position.set(P.x + Math.sin(cy) * back * Math.cos(cq), Math.max(P.y + 2.5 - Math.sin(cq) * back, w.H(P.x, P.z) + 2), P.z + Math.cos(cy) * back * Math.cos(cq));
    this.camera.rotation.set(cq - .13, cy, this.roll * .28, 'YXZ');
  }

  ride(dt, now) {
    const o = this.vehicle.obj.position, k = this.rideKind, [back, up, eye] = {tram: [18, 4.4, 2.8], bus: [14, 3.8, 2.4], car: [8, 2.6, 1.3], bike: [5.2, 1.9, 1.4], cabin: [12, 1.2, -2.4]}[k];
    if (this.lastO && this.lastO.distanceTo(o) > .001 && this.lastO.distanceTo(o) < 30) { const h = Math.atan2(-(o.x - this.lastO.x), -(o.z - this.lastO.z)); this.head ??= h; this.head += turn(this.head, h) * Math.min(1, dt * 1.7); }
    (this.lastO ||= new THREE.Vector3()).copy(o); this.head ??= Math.PI + this.vehicle.obj.rotation.y;
    if (now - (this.dragged || 0) > 3500) { this.look.x *= 1 - Math.min(1, dt * .9); this.look.y += (.12 - this.look.y) * Math.min(1, dt * .9); }
    const a = this.head + this.look.x, e = this.look.y + up / back, x = o.x + Math.sin(a) * back * Math.cos(e), z = o.z + Math.cos(a) * back * Math.cos(e), g = this.world.H(x, z) + (this.world.solidAt?.(x, z) ? 15 : 1.2);
    this.rideY = this.rideY === undefined || Math.abs(this.rideY - o.y) > 60 ? Math.max(o.y + eye + Math.sin(e) * back, g) : this.rideY + (Math.max(o.y + eye + Math.sin(e) * back, g) - this.rideY) * Math.min(1, dt * 4);
    this.camera.position.set(x, this.rideY, z); this.camera.lookAt(o.x - Math.sin(a) * back * .55, o.y + eye, o.z - Math.cos(a) * back * .55);
    this.yaw = this.head; this.pos = (this.pos || new THREE.Vector3()).copy(o); this.speed = this.vehicle.speed || 6;
  }

  // what the shadows should cover: centre and half width
  shadowArea() {
    if (this.mode === 'orbit') { const d = this.camera.position.distanceTo(this.controls.target); return {c: this.controls.target, span: clamp(d * .72, 90, this.world.R * 1.35)}; }
    const p = this.pos, f = this.mode === 'walk' ? 60 : this.mode === 'ride' ? 70 : clamp(this.altitude() * 1.1, 60, 420); this._c ||= new THREE.Vector3();
    return {c: this._c.set(p.x - Math.sin(this.yaw) * f, this.world.H(p.x, p.z), p.z - Math.cos(this.yaw) * f), span: this.mode === 'fly' ? clamp(this.altitude() * 2.2, 170, 700) : 135};
  }
  // where a ray meets the ground, without testing a single triangle
  hitGround(ray) {
    const o = ray.origin, d = ray.direction, w = this.world, h = t => o.y + d.y * t - this.ground(o.x + d.x * t, o.z + d.z * t);
    let a = 0, s = h(0) < 0 ? 0 : h(0); for (let t = Math.max(.5, s * .2); t < 14000;) { const y = h(t); if (y < 0) { let lo = a, hi = t; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; h(m) < 0 ? hi = m : lo = m; } return {t: hi, point: new THREE.Vector3(o.x + d.x * hi, w.H(o.x + d.x * hi, o.z + d.z * hi), o.z + d.z * hi)}; } a = t; t += Math.max(.6, y * .45, t * .004); }
    return null;
  }
}
