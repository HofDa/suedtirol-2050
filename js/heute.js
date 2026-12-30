// Step one, "discover": the real place today with its protected trees, historic
// buildings and other landmarks, a walk past them drawn on the ground, small
// tasks for each stop, and a way on to step two, the climate-fit place of 2050.
// Loaded by welt.js once the world stands.
import * as THREE from '../vendor/three.js';
import {officialPage} from './entdecken.js';
import {Walks, withWish, handle, redraw, toAddress, copyLink} from './stationen.js';
import {walkStart, kindOf, spotName, speciesName, dating, tasksFor, toCompare, LIVED_IN, X, x, walkInfo} from './aufgaben.js';
import {t, pick, lang} from './texts.js';
import {sign} from './zeichen.js';
import {FIELDS, NOTE_MAX, noteAt, keepNote, measured, headline, inWords, typed, parse, gaps, reversed, inside, show, day} from './messwerte.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const visitId = s => `${s.k}:${s.x},${s.z}`;
const km = m => (m / 1000).toLocaleString(lang, {minimumFractionDigits: 1, maximumFractionDigits: 1});

// a flat band along a line, about the same width on the screen from near and far
const VERT = `attribute vec2 aSide; attribute float aLen; uniform float uW; varying float vL; varying float vD;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.); vD = distance(w.xyz, cameraPosition); float k = clamp(vD * .0042, .55, 7.) * uW; w.xz += aSide * k; w.y += clamp(vD * .003, .05, 4.); vL = aLen; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `uniform vec3 uCol; uniform float uA; uniform float uDash; uniform float uTime; varying float vL; varying float vD;
  void main(){ if (uDash > 0.) { float p = max(uDash, vD * .03); p = uDash * exp2(floor(log2(p / uDash) + .5)); if (fract((vL - uTime * 5.) / p) > .62) discard; } gl_FragColor = vec4(uCol, uA < 1. ? uA * smoothstep(90., 260., vD) * (1. + 1.2 * smoothstep(300., 800., vD)) : uA); }`;
function band(line, ground, {color, width = 1, dash = 0, closed = false, behind = .3, under = 0}) {
  const pts = [], n = line.length / 2;
  for (let i = 0; i < n - (closed ? 0 : 1); i++) {
    const ax = line[i * 2], az = line[i * 2 + 1], j = (i + 1) % n, bx = line[j * 2], bz = line[j * 2 + 1], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 7));
    for (let k = 0; k < m; k++) pts.push([ax + (bx - ax) * k / m, az + (bz - az) * k / m]);
  }
  pts.push(closed ? pts[0] : [line.at(-2), line.at(-1)]); if (pts.length < 2) return null;
  const pos = [], side = [], len = [], idx = []; let L = 0;
  pts.forEach(([px, pz], i) => {
    const a = pts[i - 1] || (closed ? pts.at(-2) : pts[i]), b = pts[i + 1] || (closed ? pts[1] : pts[i]); let dx = b[0] - a[0], dz = b[1] - a[1]; const q = Math.hypot(dx, dz) || 1; dx /= q; dz /= q;
    if (i) L += Math.hypot(px - pts[i - 1][0], pz - pts[i - 1][1]);
    const y = ground(px, pz) + .75; for (const s of [-1, 1]) { pos.push(px, y, pz); side.push(-dz * s, dx * s); len.push(L); }
    if (i) { const v = i * 2; idx.push(v - 2, v, v - 1, v - 1, v, v + 1); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 2)); g.setAttribute('aLen', new THREE.Float32BufferAttribute(len, 1)); g.setIndex(idx);
  const out = new THREE.Group();
  for (const [depthTest, a] of [[false, behind], [true, 1]]) { // faint where houses are in front of it
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest, side: THREE.DoubleSide, uniforms: {uW: {value: width}, uCol: {value: new THREE.Color(color).convertLinearToSRGB()}, uA: {value: a}, uDash: {value: dash}, uTime: {value: 0}}}));
    m.renderOrder = (depthTest ? 5 : 4) - under; m.frustumCulled = false; out.add(m);
  }
  return out;
}

export class Today {
  // ui: what welt.js lends: {addMarker, showCard, closeCard, toast, speak, fly, look, rig, setEra, confetti, workshop, frame, sheetHref, todayHref, wish}
  constructor({world, site, quiet}, ui) {
    Object.assign(this, {world, site, quiet, ui}); this.spots = site.spots || []; this.walk = null; this.at = null; this.walks = null; this.route = null; this.routeReady = false;
    this.key = `zk-da:${Math.round(site.E)},${Math.round(site.N)}`;
    try { this.seen = new Set(JSON.parse(localStorage.getItem(this.key) || '[]')); } catch { this.seen = new Set(); }
    this.group = new THREE.Group(); this.group.visible = false; world.root.add(this.group);
    const ground = (px, pz) => Math.max(world.H(px, pz), world.deckAt?.(px, pz) ?? -1e9); this.ground = ground;
    this.items = this.spots.map((s, i) => {
      const b = world.catalog.find(o => o.spot === i)?.b ?? null, B = b === null ? null : site.buildings[b], k = kindOf(s), y = ground(s.x, s.z);
      let px = s.x, pz = s.z, high = s.k === 'tree' ? 17 : 5, foot = s.k === 'tree' ? 9 : 14, line;
      if (B) { let sx = 0, sz = 0; const n = B.p.length / 2; for (let j = 0; j < n; j++) { sx += B.p[j * 2]; sz += B.p[j * 2 + 1]; } px = sx / n; pz = sz / n; high = (B.h || 9) + 4; foot = Math.max(12, Math.max(...B.p.map((v, j) => Math.abs(v - (j % 2 ? pz : px))))); line = B.p; }
      else { line = []; const r = s.k === 'tree' ? 6.5 : 8; for (let a = 0; a < 28; a++) line.push(s.x + Math.cos(a / 28 * 6.2832) * r, s.z + Math.sin(a / 28 * 6.2832) * r); }
      const ring = band(line, ground, {color: '#ffffff', width: .8, closed: true, behind: .16}); if (ring) this.group.add(ring);
      const it = {s, i, k, b, visitId: visitId(s), pl: {p: {}, copies: [{x: px, z: pz, upgrade: true}], foot, top: y + high}, x: px, z: pz};
      it.m = ui.addMarker('spot' + (this.seen.has(visitId(s)) ? ' seen' : ''), k.e, spotName(s), k.c, () => this.open(i), {today: true, spot: i, pl: it.pl, pos: new THREE.Vector3(px, y + high + 3, pz)});
      this.tag(it); return it;
    });
    this.box = document.getElementById('heute'); this.paint();
    setTimeout(() => this.findRoute(), quiet ? 0 : 900);
  }
  findRoute() {
    try { this.walks = new Walks(this.site, this.ui.wish); } catch (e) { console.warn('runde', e); }
    this.routeReady = true; this.useRoute();
  }
  // the long walk, the short one or the teacher's: its line on the ground, its numbers on the signs
  useRoute() {
    this.route = this.walks?.route || null;
    if (this.trail) { this.group.remove(this.trail); for (const m of this.trail.children) { m.geometry.dispose(); m.material.dispose(); } this.trail = null; }
    for (const {m} of this.items) { m.el.classList.remove('stop'); delete m.el.dataset.n; }
    if (this.route) {
      // red on white, as on the worksheet, or it is lost between red roofs
      const parts = [{color: '#ffffff', width: 1.75, behind: .3, under: 2}, {color: '#c8321f', width: 1.15, dash: 10, behind: .32}].map(o => band(this.route.line, this.ground, o)).filter(Boolean);
      if (parts.length) { this.trail = new THREE.Group(); this.trail.add(...parts.flatMap(q => [...q.children])); this.group.add(this.trail); }
      this.route.stops.forEach((i, n) => { const el = this.items[i].m.el; el.classList.add('stop'); el.dataset.n = n + 1; });
    }
    this.paint();
  }
  sheet() { return withWish(this.ui.sheetHref(), this.walks?.wish); }
  // every frame
  step(now, shown) {
    if (this.group.visible !== shown) this.group.visible = shown;
    if (shown && this.trail && !this.quiet) for (const m of this.trail.children) m.material.uniforms.uTime.value = now / 1000;
  }
  relabel() { for (const it of this.items) { const n = spotName(it.s), m = it.m; m.label = n; m.labelLen = n.length; m.el.querySelector('.lb').textContent = n; this.tag(it); } this.paint(); }

  // ---------- the buttons on top ----------
  paint() {
    queueMicrotask(() => this.ui.painted());
    const n = this.items.filter(it => this.seen.has(visitId(it.s))).length, all = this.items.length, r = this.route;
    this.box.innerHTML = `${all ? `<button type="button" data-h="next" title="${esc(x('spots'))}">${n} ${esc(t('wOf'))} ${all} <em>${esc(x('found'))}</em></button>` : ''}
      ${r ? `<button type="button" data-h="walk" aria-pressed="${Boolean(this.walk)}">${esc(x('walk'))} <em>${km(r.length)} km</em></button>` : ''}
      ${all ? `<a href="${esc(this.sheet())}" target="_blank" rel="noopener">${esc(x('sheet'))}</a>` : ''}
      <button type="button" class="go" data-h="future">${esc(t('wsMake'))}</button>`;
    this.box.onclick = e => {
      const h = e.target.closest('[data-h]')?.dataset.h;
      if (h === 'next') this.next(); if (h === 'walk') this.walk ? this.endWalk() : this.startWalk(); if (h === 'future') this.ui.workshop(this.at);
    };
  }
  next() {
    const from = this.at ?? -1, left = this.items.filter(it => !this.seen.has(visitId(it.s)) && it.i !== from), list = left.length ? left : this.items.filter(it => it.i !== from), p = this.ui.look();
    const it = list.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (it) this.open(it.i); else if (this.items.length) this.open(0);
  }

  // ---------- one place ----------
  open(i, {fly = true} = {}) {
    const it = this.items[i]; if (!it) return; const {s, k} = it, {two, more, ask} = tasksFor(this.spots, i, this.route?.stops), stop = this.walk ? this.route.stops.indexOf(i) : -1, page = officialPage(s), sp = speciesName(s), name = spotName(s), done = this.seen.has(visitId(s)), mine = noteAt(this.site, s); // results first, the empty form after the tasks
    if (this.walk && stop >= 0) this.walk.i = stop; else if (this.walk) this.walk = null;
    this.at = i; const n = this.route?.stops.length, d = Math.round(Math.hypot(s.x, s.z) / 10) * 10, li = q => `<li><b>${esc(pick(q[0]))}</b> ${esc(pick(q[1]))}</li>`;
    const facts = [pick(k.name), sp && !name.toLowerCase().includes(sp.toLowerCase().split(' ')[0]) ? sp : '', ...dating(s), d >= 30 ? x(walkStart(this.site).distance, {m: d}) : ''].filter(Boolean);
    this.ui.showCard(`<button type="button" class="x" aria-label="${esc(t('wClose'))}">${sign('close')}</button>
      ${this.walk && !stop ? this.walks.choice() : ''}${this.walk ? `<p class="step">${esc(x('stop', {i: stop + 1, n}))}</p>` : ''}
      <div class="ch"><span class="disc" style="--ring:${k.c}">${sign(k.e)}</span><div><h2>${esc(name)}</h2><p class="facts">${facts.map(f => `<span>${esc(f)}</span>`).join('')}</p></div></div>
      ${stop === 0 ? `<p class="route-warning">${esc(x('walkCheck'))}</p>` : ''}
      ${mine ? this.notes(s) : ''}
      <ul class="todo">${two.map(li).join('')}</ul>${more.length ? `<details class="todo-more"><summary>${esc(x('more'))}</summary><ul class="todo">${more.map(li).join('')}</ul></details>` : ''}
      ${mine ? '' : this.notes(s)}
      <p class="ask"><b>${esc(x('ask'))}</b> ${esc(pick(ask))} <button class="link" data-a="workshop">${esc(t('wsMake'))}</button></p>
      <p class="src">${LIVED_IN.has(s.k) ? esc(x('lived')) + ' ' : toCompare(s) ? esc(x('safe')) + ' ' : ''}${esc(pick(X.from[s.l] || X.from.o))}${page ? `. <a href="${esc(page)}" target="_blank" rel="noopener">${esc(x('page'))}</a>` : ''}</p>
      <div class="acts"><button class="link" data-a="read">${esc(t('wRead'))}</button><button class="check" data-a="here" aria-pressed="${done}"><i>${done ? sign('tick') : ''}</i>${esc(x('here'))}</button><span class="steps">${this.walk && stop ? `<button class="btn small sec" data-a="prev">${esc(t('wTourBack'))}</button>` : ''}<button class="btn small" data-a="next">${esc(this.walk && stop === n - 1 ? x('end') : t('wTourNext'))}</button></span></div>`, el => {
      el.querySelectorAll('[data-walk-kind]').forEach(b => b.onclick = () => { this.walks.use(b.dataset.walkKind); this.useRoute(); toAddress(this.walks.wish); this.go(0); this.paint(); });
      this.useNotes(el, i);
      el.querySelector('[data-a="read"]').onclick = () => this.ui.speak([name + '.', ...two.map(q => `${pick(q[0])}: ${pick(q[1])}`), pick(ask)].join(' '));
      el.querySelector('[data-a="workshop"]').onclick = () => this.ui.workshop(i);
      el.querySelector('[data-a="here"]').onclick = () => this.mark(i);
      el.querySelector('[data-a="prev"]')?.addEventListener('click', () => this.go(stop - 1));
      el.querySelector('[data-a="next"]').onclick = () => this.walk ? stop < n - 1 ? this.go(stop + 1) : this.endWalk() : this.next();
    }, {place: it.pl, spot: i, refresh: () => this.open(i, {fly: false})});
    if (fly) this.ui.fly(it.pl);
  }
  // ---------- what the group measured or noticed ----------
  tag({s, m}) {
    const v = headline(noteAt(this.site, s)); m.el.setAttribute('aria-label', spotName(s) + (v ? ', ' + v : ''));
    if (v) m.el.dataset.v = v; else delete m.el.dataset.v;
  }
  versus(s) {
    if (!toCompare(s)) return ''; const other = this.spots.find(q => q !== s && toCompare(q)), mine = noteAt(this.site, s), its = other && noteAt(this.site, other), list = gaps(mine, its); if (!list.length) return '';
    const said = list.map(({f, d}) => x(d > 0 ? 'warmer' : d < 0 ? 'cooler' : 'equal', {f: inside(f), d: show(Math.abs(d))})).join(', ');
    return `<p><b>${esc(x('versus', {o: spotName(other)}))}</b> ${esc(said)}. ${esc(x(s.k === 'hot' ? reversed(mine, its) ? 'otherWay' : 'why' : reversed(its, mine) ? 'otherWay' : 'why'))}</p>${mine.at !== its.at ? `<p class="muted small">${esc(x('otherDay'))}</p>` : ''}`;
  }
  notes(s) {
    const e = noteAt(this.site, s), both = toCompare(s), field = f => `<label><span>${esc(pick(FIELDS[f].ask))}</span><input class="t" name="${f}" maxlength="12" autocomplete="off"${FIELDS[f].unit ? '' : ' inputmode="numeric"'} value="${esc(typed(e?.[f]))}"></label>`;
    return `<section class="mine">${e ? `<p><b>${esc(x(measured(e) ? 'notes' : 'noteHere'))}</b> (${esc(day(e))}): ${esc(inWords(e))}</p>${this.versus(s)}` : ''}
      <details><summary>${esc(x(e ? 'change' : both ? 'enter' : 'enterNote'))}</summary><form novalidate>
        ${both ? `<div class="fields">${Object.keys(FIELDS).map(field).join('')}</div>` : ''}
        <label><span>${esc(x('noticed'))}</span><input class="t" name="note" maxlength="${NOTE_MAX}" autocomplete="off" value="${esc(e?.note || '')}"></label>
        <p class="muted small">${esc(x('onlyHere'))}</p>
        <div class="row"><button class="btn small">${esc(x('keep'))}</button>${e ? `<button type="button" class="link" data-a="drop">${esc(x('drop'))}</button>` : ''}</div>
      </form></details></section>`;
  }
  useNotes(el, i) {
    const s = this.items[i].s, form = el.querySelector('.mine form'), after = ok => {
      if (!ok) { this.ui.toast(x('notKept'), 7000); return; }
      this.tag(this.items[i]); if (noteAt(this.site, s) && !this.seen.has(visitId(s))) this.mark(i); else this.open(i, {fly: false});
    };
    form.oninput = e => e.target.setCustomValidity('');
    form.onsubmit = e => {
      e.preventDefault(); const values = {note: form.elements.note.value};
      for (const f of Object.keys(FIELDS)) {
        const box = form.elements[f]; if (!box) continue; const v = parse(f, box.value);
        if (v === undefined) { box.setCustomValidity(x(f === 'ground' ? 'rangeWord' : 'range', {a: FIELDS[f].min, b: FIELDS[f].max})); box.reportValidity(); return; }
        if (v !== null) values[f] = v;
      }
      after(keepNote(this.site, s, spotName(s), values));
    };
    el.querySelector('[data-a="drop"]')?.addEventListener('click', () => after(keepNote(this.site, s, spotName(s), {})));
  }
  mark(i) {
    const s = this.items[i].s, on = !this.seen.has(visitId(s)); on ? this.seen.add(visitId(s)) : this.seen.delete(visitId(s));
    try { localStorage.setItem(this.key, JSON.stringify([...this.seen])); } catch { /* private mode */ }
    this.items[i].m.el.classList.toggle('seen', on); this.paint(); this.open(i, {fly: false});
    if (on && this.items.every(it => this.seen.has(visitId(it.s)))) { this.ui.confetti(); this.ui.toast(x('allFound', {n: this.items.length}), 9000); }
  }
  // the spot a real building stands for
  ofBuilding(px, pz) { const it = this.items.find(q => q.b !== null && Math.hypot(q.x - px, q.z - pz) < 14); return it ? it.i : -1; }

  // ---------- the walk ----------
  startWalk() { if (!this.route) return; this.walk = {i: 0}; this.go(0); this.paint(); }
  go(n) { this.walk = {i: n}; this.open(this.route.stops[n]); }
  endWalk() { this.walk = null; this.at = null; this.ui.closeCard(); this.paint(); this.ui.overview(); }
  closed() { if (this.walk) { this.walk = null; this.paint(); } }

  // ---------- list in the side panel ----------
  // another walk, a place more or less, or the link for the class; true if it was one of these
  usePanel(e, root, draw) {
    if (e.type === 'click' && e.target.closest('[data-stops-link]')) { copyLink(withWish(this.ui.todayHref(), this.walks.wish), root().querySelector('.stops .said')); return true; }
    if (!handle(this.walks, e)) return false; if (this.walk) this.endWalk();
    this.useRoute(); if (this.route) this.ui.frame(this.route.line); toAddress(this.walks.wish); redraw(root, draw); return true;
  }
  panel() {
    if (!this.items.length) return ''; const r = this.route;
    return `<h2>${esc(x('walk'))}</h2>${this.walks?.choice() || ''}${r ? `<p>${esc(walkInfo(r))}.</p><p class="muted">${esc(x('walkCheck'))}</p>` : this.routeReady ? `<p class="muted">${esc(x('walkNone'))}</p>` : ''}
      <div class="row">${r ? `<button type="button" class="btn sec" data-walk>${esc(x('start'))}</button>` : ''}<a class="btn sec" href="${esc(this.sheet())}" target="_blank" rel="noopener">${esc(x('sheet'))}</a></div>
      ${this.walks?.editor() || ''}
      <h2>${esc(x('spots'))}</h2>
      <div class="idea-list spots">${this.items.map(it => `<button type="button" data-spot="${it.i}"${this.seen.has(visitId(it.s)) ? ' class="seen"' : ''}><span class="disc" style="--ring:${it.k.c}">${sign(it.k.e)}</span><span>${esc(spotName(it.s))}<small>${esc(pick(it.k.name))}</small></span>${this.seen.has(visitId(it.s)) ? sign('tick') : ''}</button>`).join('')}</div>`;
  }
}
