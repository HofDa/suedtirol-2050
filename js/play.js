// The playful part of the world: sounds, the little map, discovered ideas,
// confetti, the postcard and the bird you fly with.
import * as THREE from '../vendor/three.js';
export {MiniMap} from './minimap.js';

// ---------- sound: everything is synthesised, nothing is downloaded ----------
export class Sound {
  constructor() { this.on = false; }
  toggle() {
    this.on = !this.on;
    if (this.on && !this.ac) this.start();
    this.ac?.[this.on ? 'resume' : 'suspend']();
    return this.on;
  }
  start() {
    const A = this.ac = new (window.AudioContext || window.webkitAudioContext)(), out = this.out = A.createGain(); out.gain.value = .5; out.connect(A.destination);
    const buf = A.createBuffer(1, A.sampleRate * 3, A.sampleRate), d = buf.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { b = b * .97 + (Math.random() * 2 - 1) * .03; d[i] = b * 9; }
    const layer = (type, f, q) => { const s = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain(); s.buffer = buf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(out); s.start(Math.random()); return {g: g.gain, f: fl.frequency}; };
    this.wind = layer('lowpass', 420, .4); this.river = layer('bandpass', 1500, .5); this.next = 0;
  }
  tone(f0, f1, len, vol, type = 'sine', at = 0) {
    const A = this.ac, t = A.currentTime + at, o = A.createOscillator(), g = A.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.015, len * .3)); g.gain.exponentialRampToValueAtTime(.0004, t + len);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + len + .05);
  }
  bell() { if (this.on) for (let k = 0; k < 3; k++) for (const [m, v] of [[1, .16], [2.01, .09], [2.4, .07], [3.02, .04], [.5, .1]]) this.tone(196 * m, 195 * m, 3.2 / Math.sqrt(m), v, 'sine', k * 1.5); }
  ding() { if (this.on) [523, 659, 784].forEach((f, i) => this.tone(f, f, .5, .1, 'triangle', i * .09)); }
  whoosh() { if (!this.on) return; const t = this.ac.currentTime; this.wind.g.cancelScheduledValues(t); this.wind.g.setTargetAtTime(.9, t, .5); this.hold = performance.now() + 3200; }
  // height above the ground, distance to the river, speed, night 0..1
  update(alt, river, speed, night) {
    if (!this.on || !this.ac) return; const t = this.ac.currentTime, now = performance.now();
    if (!(now < this.hold)) this.wind.g.setTargetAtTime(Math.min(.5, .03 + alt / 1500 + speed / 90), t, .6);
    this.river.g.setTargetAtTime(Math.max(0, .5 - river / 130) * Math.max(0, 1 - alt / 160), t, .6);
    if (now > this.next && alt < 260) {
      const v = .05 * (1 - alt / 280);
      if (night < .5) { const f = 2300 + Math.random() * 2200, n = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) this.tone(f * (1 + Math.random() * .2), f * (.75 + Math.random() * .5), .07 + Math.random() * .08, v, 'sine', i * .13); this.next = now + 700 + Math.random() * 3200; }
      else { for (let i = 0; i < 4; i++) this.tone(4300, 4250, .035, v * .5, 'triangle', i * .055); this.next = now + 420 + Math.random() * 500; }
    }
  }
}

// ---------- which ideas this visitor has found ----------
export class Found {
  constructor(key, ids) { this.key = 'zk-seen-' + key; this.ids = ids; this.set = new Set(); try { for (const i of JSON.parse(localStorage.getItem(this.key) || '[]')) if (ids.includes(i)) this.set.add(i); } catch { /* fresh start */ } }
  add(id) { if (this.set.has(id) || !this.ids.includes(id)) return false; this.set.add(id); try { localStorage.setItem(this.key, JSON.stringify([...this.set])); } catch { /* private mode */ } return true; }
  has(id) { return this.set.has(id); }
  get n() { return this.set.size; }
  get all() { return this.ids.length; }
}

export function confetti(big = false) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = Object.assign(document.createElement('canvas'), {className: 'confetti', width: innerWidth, height: innerHeight}), g = cv.getContext('2d'); document.body.append(cv);
  const P = Array.from({length: big ? 220 : 90}, () => ({x: innerWidth * (.5 + (Math.random() - .5) * .3), y: innerHeight * .42, vx: (Math.random() - .5) * 13, vy: -5 - Math.random() * 10, r: Math.random() * 6, s: 5 + Math.random() * 7, c: ['#ffcf5c', '#e8725f', '#4fa3d1', '#5fae57', '#b07cd6', '#fff'][Math.random() * 6 | 0]}));
  let n = 0; const f = () => { g.clearRect(0, 0, cv.width, cv.height); for (const p of P) { p.vy += .24; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += .12; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.globalAlpha = Math.max(0, 1 - n / 170); g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2 * Math.abs(Math.cos(p.r * 1.7)) + 1); g.restore(); } if (++n < 170) requestAnimationFrame(f); else cv.remove(); }; f();
}

// ---------- a postcard of the current view ----------
export function postcard(src, {title, line, stamp}) {
  const W = 1800, H = 1200, M = 54, foot = 168, cv = Object.assign(document.createElement('canvas'), {width: W, height: H}), g = cv.getContext('2d');
  g.fillStyle = '#fffdf7'; g.fillRect(0, 0, W, H);
  const w = W - 2 * M, h = H - M - foot, a = src.width / src.height, b = w / h, sw = a > b ? src.height * b : src.width, sh = a > b ? src.height : src.width / b;
  g.save(); g.beginPath(); g.roundRect(M, M, w, h, 22); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, M, M, w, h); g.restore();
  const font = 'ui-rounded, "SF Pro Rounded", "Segoe UI", system-ui, sans-serif';
  g.fillStyle = '#1d3b30'; let fs = 58; do g.font = `800 ${fs}px ${font}`; while (g.measureText(title).width > w - 330 && (fs -= 2) > 26); g.fillText(title, M, H - 88);
  g.fillStyle = '#4d6b5f'; g.font = `500 31px ${font}`; let s = line; while (g.measureText(s).width > w - 330 && s.length > 8) s = s.slice(0, -2); g.fillText(s === line ? s : s + '…', M, H - 38);
  g.save(); g.translate(W - M - 118, H - 96); g.rotate(-.09); g.strokeStyle = g.fillStyle = '#c8553d'; g.lineWidth = 6; g.beginPath(); g.roundRect(-108, -58, 216, 116, 16); g.stroke(); g.textAlign = 'center'; g.font = `900 62px ${font}`; g.fillText('2050', 0, 14); g.font = `700 21px ${font}`; g.fillText(stamp, 0, 43); g.restore();
  return cv;
}

// ---------- the bird that carries you in flying mode ----------
export function makeEagle() {
  const g = new THREE.Group(), M = c => new THREE.MeshLambertMaterial({color: c, flatShading: true, side: THREE.DoubleSide}), brown = M('#6b4a30'), dark = M('#46301f'), white = M('#f6f1e4'), beak = M('#eeb02f');
  const add = (geo, m, p = g) => { const q = new THREE.Mesh(geo, m); p.add(q); return q; };
  add(new THREE.SphereGeometry(.36, 9, 7).scale(.85, .75, 2.1), brown); add(new THREE.SphereGeometry(.25, 9, 7).translate(0, .16, -.82), white);
  add(new THREE.ConeGeometry(.08, .27, 6).rotateX(-Math.PI / 2).translate(0, .12, -1.12), beak);
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(.035, 6, 5).translate(s * .15, .23, -.98), M('#171310'));
  add(new THREE.ConeGeometry(.42, .85, 5).scale(1, 1, .18).rotateX(-Math.PI / 2).translate(0, 0, 1), white);
  const wing = s => {
    const inner = new THREE.Group(), outer = new THREE.Group(), tri = v => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.computeVertexNormals(); return q; };
    add(tri([0, 0, -.42, s * 1.2, .05, -.5, s * 1.2, 0, .3, 0, 0, -.42, s * 1.2, 0, .3, 0, 0, .52]), brown, inner);
    outer.position.set(s * 1.2, .05, 0); const v = [0, 0, -.5, s * .8, 0, -.42, 0, -.03, .3]; for (let i = 0; i < 5; i++) { const a = i * .15; v.push(s * .1 * i, -.01, -.1, s * (1.28 - i * .09), 0, -.38 + a * 1.25, s * .12 * i, -.02, .26); }
    add(tri(v), dark, outer); inner.add(outer); inner.position.set(s * .2, .1, 0); g.add(inner); return {inner, outer, s};
  };
  const W = [wing(-1), wing(1)];
  g.userData.flap = (t, power) => { const a = Math.sin(t * (3 + power * 6)) * (.12 + power * .5); for (const w of W) { w.inner.rotation.z = w.s * (.1 + a); w.outer.rotation.z = w.s * (-.12 + a * .8); } };
  return g;
}

// ---------- browser-native WebM video recorder for classroom lessons ----------
export class Recorder {
  constructor() { this.rec = null; this.chunks = []; this.active = false; this.started = 0; this.comp = null; this.ctx = null; this.label = ''; this.raf = 0; }
  static supported() { return typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement !== 'undefined' && Boolean(HTMLCanvasElement.prototype.captureStream); }
  start(srcCanvas, {title = 'Unser Ort 2050', onStop} = {}) {
    if (this.active || !Recorder.supported()) return false;
    const W = Math.min(1280, srcCanvas.width || 1280), H = Math.round(W * (srcCanvas.height || 720) / Math.max(1, srcCanvas.width || 1280));
    const comp = this.comp = Object.assign(document.createElement('canvas'), {width: W, height: H});
    const ctx = this.ctx = comp.getContext('2d');
    this.label = title; this.src = srcCanvas; this.chunks = []; this.started = performance.now(); this.active = true;
    const draw = () => {
      if (!this.active) return;
      ctx.drawImage(this.src, 0, 0, W, H);
      // Crisp lower-left classroom title badge
      ctx.save();
      ctx.font = '700 18px ui-rounded, "Segoe UI", system-ui, sans-serif';
      const txt = `2050 · ${this.label}`;
      const tw = ctx.measureText(txt).width;
      ctx.fillStyle = 'rgba(29,59,48,0.78)';
      ctx.beginPath(); ctx.roundRect(18, H - 50, tw + 26, 34, 17); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(txt, 31, H - 27);
      ctx.restore();
      this.raf = requestAnimationFrame(draw);
    };
    draw();
    const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) || '';
    const stream = comp.captureStream(30);
    const rec = this.rec = new MediaRecorder(stream, mime ? {mimeType: mime, videoBitsPerSecond: 3_600_000} : {videoBitsPerSecond: 3_600_000});
    rec.ondataavailable = e => { if (e.data && e.data.size > 0) this.chunks.push(e.data); };
    rec.onstop = () => {
      cancelAnimationFrame(this.raf);
      stream.getTracks().forEach(tr => tr.stop());
      this.active = false;
      const blob = new Blob(this.chunks, {type: mime || 'video/webm'});
      this.chunks = [];
      onStop?.(blob);
    };
    rec.start(250);
    return true;
  }
  stop() {
    if (!this.active || !this.rec) return;
    this.active = false;
    cancelAnimationFrame(this.raf);
    if (this.rec.state !== 'inactive') this.rec.stop();
  }
  elapsedSec() { return this.active ? Math.floor((performance.now() - this.started) / 1000) : 0; }
}
