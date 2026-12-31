// Turns a plan into a 3D scene. Two kinds of ground: an invented landscape
// (districts laid out around a centre, streets and filler houses; real South
// Tyrol heights when the school's spot is known) or, with a "site", the real
// place from open data (world-real.js). Shared here: placing the children's
// ideas, cable car, lamps, trees and everything that moves. No coordinates
// come from the plan; layout is derived deterministically from its ids.
import {buildInvention, motionPose} from './invention.js';
import {MAX_IDEAS} from './ideen.js';
import * as THREE from '../vendor/three.js';
import {Kit, BUILD, FOOT, signOf, C, alpineHouse, flatBuilding, bike, car, human, animalKid, kidArm} from './prefabs.js';
import {KIND, windowGeometry} from './kit.js';
import {mainMaterial, windowMaterial, waterMaterial, roadMaterial, patch, eraMat, moveMat, moveShadow, U} from './materials.js';
import {makeForest, makeShrubs, makeGrass} from './nature.js';
import {sampleSmooth, describe} from './terrain.js';
import {hash, rng, smooth, lerp, noise2, fbm, SegIndex, DIR, SIZE_R, cutLine} from './wutil.js';
import {realGround, CHANGE_ICON} from './world-real.js';
export {hash, rng};

const SIZE_K = {small: .75, medium: 1, large: 1.35};
// places where grass may grow right through
// places whose ground is made level first; places whose own paving or lawn takes the place of small paths; and those nobody walks through
const LEVEL = new Set(['swimming_pond', 'water_retention', 'sports_field', 'skate_park', 'cooling_fountain', 'playground', 'stage', 'market', 'bike_park', 'climbing_wall', 'greenhouse', 'rain_garden', 'river_restoration', 'council_circle']);
const OWN_GROUND = new Set([...LEVEL, 'plaza', 'community_garden', 'outdoor_gym']), WATERY = new Set(['swimming_pond', 'water_retention', 'cooling_fountain', 'sports_field', 'river_restoration']);
const SOFT = new Set(['park', 'forest', 'protection_forest', 'orchard', 'meadow', 'flower_strip', 'water_retention', 'shade_trees', 'river_restoration', 'wind_turbine', 'beehives']);
const BUILT = new Set(['center', 'housing', 'mixed', 'school', 'work', 'leisure']);


// ---------- terrain ----------
function makeTerrain(plan, place, dem, seed) {
  const R = SIZE_R[plan.setting.size] || 400;
  const n1 = noise2(seed), n2 = noise2(seed + 7);
  const real = Boolean(dem && Number.isFinite(place?.col));
  let base, axis, e0;
  if (real) {
    const c0 = place.col, r0 = place.row, step = dem.step;
    e0 = sampleSmooth(dem, c0, r0);
    axis = describe(dem, c0, r0).axis;
    const raw = (x, z) => sampleSmooth(dem, c0 + x / step, r0 + z / step) - e0;
    // a tilted plane through the core, at most 9° steep, so the village can stand
    let sx = 0, sz = 0, sxx = 0, szz = 0, sxz = 0, sh = 0, shx = 0, shz = 0, n = 0;
    for (let x = -R; x <= R; x += 40) for (let z = -R; z <= R; z += 40) {
      if (x * x + z * z > R * R) continue;
      const h = raw(x, z); n++; sx += x; sz += z; sxx += x * x; szz += z * z; sxz += x * z; sh += h; shx += h * x; shz += h * z;
    }
    const mx = sx / n, mz = sz / n, mh = sh / n, cxx = sxx / n - mx * mx, czz = szz / n - mz * mz, cxz = sxz / n - mx * mz, chx = shx / n - mh * mx, chz = shz / n - mh * mz;
    const det = cxx * czz - cxz * cxz || 1;
    let gx = (chx * czz - chz * cxz) / det, gz = (chz * cxx - chx * cxz) / det;
    const g = Math.hypot(gx, gz), gmax = Math.tan(9 * Math.PI / 180);
    if (g > gmax) { gx *= gmax / g; gz *= gmax / g; }
    const c = mh - gx * mx - gz * mz;
    base = (x, z) => {
      const h = raw(x, z), r = Math.hypot(x, z), w = 1 - smooth(R * .85, R * 1.7, r);
      if (w <= 0) return h;
      const plane = c + gx * x + gz * z;
      const core = plane + Math.max(-12, Math.min(12, h - plane)) * .35 + fbm(n2, x / 90, z / 90, 2) * 1.5;
      return lerp(h, core, w);
    };
  } else {
    const terrain = place?.terrain || plan.setting.terrain;
    axis = (seed % 628) / 100;
    e0 = {valley: 650, slope: 1050, basin: 900, plateau: 1450, lake: 520, city: 260}[terrain] ?? 700;
    const ca = Math.cos(axis), sa = Math.sin(axis);
    const half = R * 1.05;
    base = (x, z) => {
      const u = x * sa - z * ca, v = x * ca + z * sa, r = Math.hypot(x, z);
      const ridge = Math.abs(fbm(n1, x / 1400, z / 1400, 5));
      const rough = fbm(n2, x / 300, z / 300, 3) * 6;
      switch (terrain) {
        case 'slope': {
          const tilt = v * .11 + Math.max(0, v - R) * .25, low = Math.min(0, v + R * 1.6) * .1;
          return tilt + low + smooth(R * 1.6, 4500, v) * 1300 * (.6 + ridge) + rough + u * .01;
        }
        case 'basin': return smooth(R * 1.25, 3600, r) ** 1.2 * 1500 * (.6 + ridge) + rough;
        case 'plateau': return fbm(n2, x / 700, z / 700, 3) * 25 + smooth(2600, 7000, r) * 1300 * (.4 + ridge) + rough;
        case 'city': return fbm(n2, x / 900, z / 900, 2) * 6 + smooth(4500, 10000, r) * 1500 * (.5 + ridge);
        default: return smooth(half, half + 2800, Math.abs(v)) ** 1.25 * 1700 * (.55 + ridge) + rough * (1 + Math.abs(v) / 900) + u * .012;
      }
    };
  }
  return {base, axis, e0, real, R};
}

// follow the valley floor in both directions from the centre
function traceRiver(base, axis, R) {
  const dir0 = [Math.sin(axis), -Math.cos(axis)];
  let start = {x: 0, z: 0}, low = Infinity;
  for (let a = 0; a < 24; a++) for (let d = 60; d <= R * .9; d += 30) {
    const x = Math.cos(a / 24 * 6.283) * d, z = Math.sin(a / 24 * 6.283) * d, h = base(x, z) + d * .02;
    if (h < low) { low = h; start = {x, z}; }
  }
  const side = sign => {
    const pts = []; let p = {...start}, dx = dir0[0] * sign, dz = dir0[1] * sign;
    for (let i = 0; i < 180; i++) {
      const nx = p.x + dx * 35, nz = p.z + dz * 35;
      let best = null, bh = Infinity;
      for (let o = -100; o <= 100; o += 10) { const x = nx - dz * o, z = nz + dx * o, h = base(x, z) + Math.abs(o) * .03; if (h < bh) { bh = h; best = {x, z}; } }
      const q = {x: lerp(nx, best.x, .55), z: lerp(nz, best.z, .55)};
      const L = Math.hypot(q.x - p.x, q.z - p.z) || 1;
      dx = lerp(dx, (q.x - p.x) / L, .5); dz = lerp(dz, (q.z - p.z) / L, .5);
      const l2 = Math.hypot(dx, dz); dx /= l2; dz /= l2;
      p = q; pts.push(p);
      if (Math.hypot(p.x, p.z) > 6500) break;
    }
    return pts;
  };
  return [...side(-1).reverse(), start, ...side(1)];
}

// ---------- the build ----------
export function buildWorld(plan, place, dem, {site = null, terrain = null, lite = false, deferFuture = false} = {}) {
  const seed = hash(plan.title + plan.places.filter(p => p.type !== 'voice').map(p => p.id).join());
  const rand = rng(seed);
  const season = plan.setting.season;
  const root = new THREE.Group(); U.uWhite.value = season === 'winter' ? 1 : 0;
  const matMain = mainMaterial(), matWater = waterMaterial(season === 'winter');
  const matWin = windowMaterial(false), matWinShut = windowMaterial(true);
  const toMesh = (kit, mat = matMain, part = 'all') => {
    const g = kit.geometry(part); if (!g) return null;
    const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true;
    return m;
  };
  const toWindows = (kit, mat = matWin) => {
    if (!kit.win.length && !kit.winDark.length) return null;
    return new THREE.Mesh(windowGeometry(new Float32Array(kit.win.concat(kit.winDark))), mat);
  };
  const taken = []; // {x, z, r} of everything placed so far
  const G = site
    ? realGround({plan, site, terrain, coarse: dem, seed, root, toMesh, matMain, matWater, matWin, matWinShut, taken, lite})
    : genericGround({plan, place, dem, seed, rand, root, toMesh, toWindows, matWater, taken});
  const {H, R, slopeAt, wet, districts, centerD} = G;
  const sizeK = R / SIZE_R.village;
  const futureRoot = G.future || root, F = m => G.future ? eraMat(m, 'future') : m;

  // ---------- the children's places ----------
  const placesOut = [];
  const typeOrder = p => (p.anchor ? -1 : 0) + ({plaza: 0, school: 1, landmark: 1, train_station: 1, wind_turbine: 2, hydro_plant: 2, cable_car: 2, protection_forest: 2, mudflow_barrier: 2, tram_stop: 2}[p.type] ?? (FOOT[p.type] > 25 ? 3 : 4));
  const ordered = [...plan.places].sort((p, q) => typeOrder(p) - typeOrder(q));
  const trees = [], spinners = [], bobbers = [], moving = [], solids = [], far = [], details = [], futureTasks = []; // details = small things, only drawn near the viewer
  const featuresOf = d => ({solar: d.features.includes('solar_roofs'), green: d.features.includes('green_roofs'), wood: d.features.includes('wooden_buildings'), carFree: d.features.includes('car_free') || (d === centerD && plan.streets.car_free_center)});
  for (const p of ordered) {
    const d = districts.find(x => x.id === p.district) || centerD;
    const s = SIZE_K[p.size] * (p.type === 'house' ? 1 : Math.min(1.3, sizeK ** .25));
    const design = p.parts?.length ? buildInvention(p.parts, s, p.motions) : null;
    const foot = design?.radius ?? (FOOT[p.type] || 15) * SIZE_K[p.size];
    const copies = [];
    let top = -Infinity;
    const pl = {p, d, copies, foot, icon: signOf(p), top: 0};
    for (let c = 0; c < p.count; c++) {
      const at = G.spot(p, d, foot, c, placesOut);
      if (LEVEL.has(p.type) && !at.upgrade) G.flatten?.(at.x, at.z, foot * .95);
      const baseY = H(at.x, at.z);
      const group = new THREE.Group();
      group.position.set(at.x, baseY + (at.onRoad ? 1 : 0), at.z);
      futureRoot.add(group);
      if (at.upgrade) { // a real building that becomes this place: no new model
        taken.push({x: at.x, z: at.z, r: at.foot || foot * .5});
        copies.push({x: at.x, z: at.z, group, upgrade: true, tree: at.tree});
        top = Math.max(top, at.top);
        continue;
      }
      if (at.replace?.length) G.noteReplaced(at.replace);
      const ry = at.ry ?? Math.atan2(centerD.x - at.x, centerD.z - at.z) + (rng(hash(p.id + c))() - .5) * .4;
      group.rotation.y = ry;
      const cos = Math.cos(ry), sin = Math.sin(ry);
      taken.push({x: at.x, z: at.z, r: foot, soft: SOFT.has(p.type), own: OWN_GROUND.has(p.type), wet: WATERY.has(p.type)});
      copies.push({x: at.x, z: at.z, group, ry});
      const copyIdx = c;
      if (design) {
        top = Math.max(top, group.position.y + design.top);
        futureTasks.push(() => {
          const pose = design.move && motionPose(p.motions, s, ry);
          const mesh = toMesh(design.kit, F(pose ? moveMat(matMain, pose.uniforms) : matMain), 'main');
          mesh.userData.place = p;
          if (pose) {
            mesh.geometry.setAttribute('aMove', new THREE.BufferAttribute(design.move, 3));
            const mid = (design.top + design.low) / 2; // seen as long as any position of its parts could be
            mesh.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, mid, 0), Math.hypot(design.radius, design.top - mid));
            mesh.customDepthMaterial = moveShadow(pose.uniforms);
            moving.push({pose, group, r: design.radius, y: mid});
          }
          group.add(mesh);
        });
        continue;
      }
      futureTasks.push(() => {
        const kit = new Kit((lx, lz) => H(at.x + lx * cos + lz * sin, at.z - lx * sin + lz * cos) - baseY);
        const make = q => { (BUILD[p.type] || BUILD.custom)(q, rng(hash(p.id + '#' + copyIdx)), s, p, featuresOf(d)); return q; };
        kit.fineMode = 'skip'; make(kit);
        const mesh = toMesh(kit, F(matMain), 'main'); if (mesh) { mesh.userData.place = p; group.add(mesh); }
        // people, flowers, tools and other small things are made when somebody comes near
        const G0 = kit.G; details.push({x: at.x, y: baseY + 3, z: at.z, r: foot, mesh: null, make() {
          const q = new Kit(G0); q.fineMode = 'only'; const m = toMesh(make(q), F(matMain), 'detail'); this.mesh = m || true; if (m) { m.userData.place = p; m.visible = false; group.add(m); m.updateMatrixWorld(true); }
        }});
        const win = toWindows(kit, F(matWin)); if (win) group.add(win);
        for (const tr of kit.trees) { const wx = at.x + tr.x * cos + tr.z * sin, wz = at.z - tr.x * sin + tr.z * cos; if (!wet(wx, wz, 2)) trees.push({x: wx, z: wz, kind: tr.kind, s: tr.s, dy: tr.dy, color: tr.color}); }
        for (const sp of kit.spin) spinners.push({...sp, group, ry});
        for (const so of kit.solid) solids.push({x: at.x + so.x * cos + so.z * sin, z: at.z - so.x * sin + so.z * cos, r: so.r});
        if (kit.bob) bobbers.push({group, base: group.position.y, amp: kit.bob, ph: rand() * 6}); // only what really floats
        if (Number.isFinite(kit.maxY)) pl.top = Math.max(pl.top, group.position.y + kit.maxY);
      });
    }
    pl.top = Math.max(top, H(copies[0].x, copies[0].z) + 8);
    placesOut.push(pl);
  }

  // cableways: real OSM aerialways (visible Today & 2050, e.g. Rittner Seilbahn, Kohlernbahn, Meran 2000)
  // plus any new planned 2050 cable_car that isn't already covered by an existing aerialway
  const cableLines = [];
  function addCableway(pts, {era = 'future', kind = 'gondola', addTopStation = true} = {}) {
    if (pts.length < 2) return null;
    // ensure lower end is first
    if (H(pts[0].x, pts[0].z) > H(pts.at(-1).x, pts.at(-1).z)) pts = pts.slice().reverse();
    const nodes = pts.map((p, i) => {
      const g = H(p.x, p.z);
      const isEnd = i === 0 || i === pts.length - 1;
      return {x: p.x, z: p.z, g, y: g + (isEnd ? 8.5 : 15), isEnd};
    });
    // keep interior spans well clear of terrain ridges between pylons
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 1; i < nodes.length; i++) {
        const a = nodes[i - 1], b = nodes[i], span = Math.hypot(b.x - a.x, b.z - a.z);
        const sag = Math.min(24, span * .022);
        for (let k = 1; k < 8; k++) {
          const u = k / 8, x = lerp(a.x, b.x, u), z = lerp(a.z, b.z, u);
          const cy = lerp(a.y, b.y, u) - Math.sin(u * Math.PI) * sag, need = H(x, z) + 7.5;
          if (cy < need) {
            const lift = need - cy;
            if (!a.isEnd) a.y += lift * (1 - u) * 1.15;
            if (!b.isEnd) b.y += lift * u * 1.15;
            if (a.isEnd && b.isEnd) { a.y += lift * .5; b.y += lift * .5; }
          }
        }
      }
    }
    const segs = []; let L = 0;
    for (let i = 1; i < nodes.length; i++) {
      const a = nodes[i - 1], b = nodes[i], sl = Math.hypot(b.x - a.x, b.z - a.z);
      if (sl < 1) continue;
      segs.push({a, b, sl, s0: L, sag: Math.min(24, sl * .022)});
      L += sl;
    }
    if (L < 220) return null;
    const sample = (t, outV) => {
      const d = Math.max(0, Math.min(L, t * L));
      let seg = segs[segs.length - 1];
      for (let i = 0; i < segs.length; i++) if (d <= segs[i].s0 + segs[i].sl) { seg = segs[i]; break; }
      const u = seg.sl ? (d - seg.s0) / seg.sl : 0;
      const x = lerp(seg.a.x, seg.b.x, u), z = lerp(seg.a.z, seg.b.z, u);
      const y = lerp(seg.a.y, seg.b.y, u) - Math.sin(u * Math.PI) * seg.sag;
      const ry = Math.atan2(seg.b.x - seg.a.x, seg.b.z - seg.a.z);
      if (outV) outV.set(x, y, z);
      return {x, y, z, ry};
    };
    const kit = new Kit(() => 0);
    const parent = era === 'both' ? root : futureRoot;
    const mat = era === 'both' ? matMain : (G.future ? eraMat(matMain, 'future', 160) : matMain);
    for (let i = 1; i < nodes.length - 1; i++) {
      const p = nodes[i], a = nodes[i - 1], b = nodes[i + 1];
      if (Math.hypot(p.x - nodes[0].x, p.z - nodes[0].z) < 35 || Math.hypot(p.x - nodes.at(-1).x, p.z - nodes.at(-1).z) < 35) continue;
      const ph = p.y - p.g;
      if (ph < 4) continue;
      const ry = Math.atan2(b.x - a.x, b.z - a.z);
      const c = Math.cos(ry), s = Math.sin(ry), wide = kind === 'gondola' || kind === 'cable_car';
      // sturdy Alpine steel cableway pylon: concrete base, tapered steel tower, wide crossarm & red roller batteries
      kit.box(wide ? 3.8 : 2.6, 1.8, wide ? 3.8 : 2.6, C.stone, p.x, p.g - .8, p.z, ry);
      kit.cyl(wide ? .9 : .6, wide ? 1.75 : 1.1, ph, '#5e6770', p.x, p.g + .6, p.z, 8, ry);
      kit.box(wide ? 8.2 : 5.8, .75, .9, '#4c545c', p.x, p.y - .4, p.z, ry);
      for (const sg of [-1, 1]) {
        kit.cyl(.72, .72, .38, C.red, p.x + sg * (wide ? 3.6 : 2.5) * c, p.y - .1, p.z - sg * (wide ? 3.6 : 2.5) * s, 8, ry, Math.PI / 2);
      }
    }
    if (addTopStation) {
      const top = nodes.at(-1), prev = nodes[nodes.length - 2];
      const ry = Math.atan2(top.x - prev.x, top.z - prev.z);
      kit.box(11, 6.2, 9.5, C.wood, top.x, top.g - .6, top.z, ry);
      kit.box(12.8, .55, 11.4, C.metalDark, top.x, top.g + 5.6, top.z, ry, .1);
      kit.box(9.4, 3.6, 9.7, C.glass, top.x, top.g + 1.4, top.z, ry);
    }
    const mesh = toMesh(kit, mat); if (mesh) parent.add(mesh);
    const wirePts = [];
    for (const seg of segs) {
      const steps = Math.max(6, Math.min(24, Math.ceil(seg.sl / 60)));
      for (let k = 0; k < steps; k++) {
        const u = k / steps;
        wirePts.push(new THREE.Vector3(lerp(seg.a.x, seg.b.x, u), lerp(seg.a.y, seg.b.y, u) - Math.sin(u * Math.PI) * seg.sag, lerp(seg.a.z, seg.b.z, u)));
      }
    }
    wirePts.push(new THREE.Vector3(nodes.at(-1).x, nodes.at(-1).y, nodes.at(-1).z));
    parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePts), new THREE.LineBasicMaterial({color: '#333'})));
    const line = {from: nodes[0], to: nodes.at(-1), L, era, kind, sample};
    cableLines.push(line);
    return line;
  }

  // 1) Real aerialways from OpenStreetMap (Rittner Seilbahn, Kohlernbahn, Meran 2000, Kronplatz, etc.)
  for (const aw of site?.aerialways || []) {
    if (!['gondola', 'cable_car', 'chair_lift'].includes(aw.k) || aw.p.length < 4) continue;
    const pts = [];
    for (let i = 0; i < aw.p.length; i += 2) {
      const x = aw.p[i], z = aw.p[i + 1];
      if (Math.abs(x) < 8800 && Math.abs(z) < 8800) pts.push({x, z});
    }
    if (pts.length < 2) continue;
    // only draw upper mountain station if it sits outside the real OSM building square
    const hi = H(pts[0].x, pts[0].z) > H(pts.at(-1).x, pts.at(-1).z) ? pts[0] : pts.at(-1);
    const outOfCore = Math.max(Math.abs(hi.x), Math.abs(hi.z)) > (site.half - 40);
    addCableway(pts, {era: 'both', kind: aw.k, addTopStation: outOfCore});
  }

  // 2) Planned 2050 cable car from its station up to a high point (if no real aerialway already serves it)
  const cablePlace = placesOut.find(q => q.p.type === 'cable_car');
  if (cablePlace || plan.streets.cable_car) {
    const from = cablePlace ? cablePlace.copies[0] : {x: centerD.x + centerD.r * .6, z: centerD.z};
    const alreadyServed = cableLines.some(ln => Math.hypot(ln.from.x - from.x, ln.from.z - from.z) < 350 || Math.hypot(ln.to.x - from.x, ln.to.z - from.z) < 350);
    if (!alreadyServed) {
      let best = null, bs = -Infinity;
      for (let i = 0; i < 300; i++) {
        const aa = rand() * 6.283, dd = 900 + rand() * 2400, x = from.x + Math.cos(aa) * dd, z = from.z + Math.sin(aa) * dd;
        const gain = H(x, z) - H(from.x, from.z), sc = Math.min(gain, 1100) - dd * .12 - (slopeAt(x, z) > 30 ? 300 : 0);
        if (sc > bs) { bs = sc; best = {x, z}; }
      }
      if (best && bs > 100) {
        const L = Math.hypot(best.x - from.x, best.z - from.z);
        const towers = Math.max(1, Math.round(L / 450));
        const pts = [{x: from.x, z: from.z}];
        for (let i = 1; i <= towers; i++) pts.push({x: lerp(from.x, best.x, i / (towers + 1)), z: lerp(from.z, best.z, i / (towers + 1))});
        pts.push({x: best.x, z: best.z});
        addCableway(pts, {era: 'future', kind: 'gondola', addTopStation: true});
      }
    }
  }
  const cable = cableLines[0] || null;

  // the ground finishes: houses, streets, lamps, trees, routes
  G.afterPlaces(placesOut);
  solids.push(...G.solids);

  // changes to real streets and areas show up like places
  const markerAt = placesOut.map(q => q.copies[0]);
  for (const c of G.changes || []) {
    const at = G.changePoint ? G.changePoint(c, markerAt) : c;
    c.x = at.x; c.z = at.z; markerAt.push(at);
    const ch = c.ch, y = H(c.x, c.z);
    const d = districts.find(dd => Math.hypot(c.x - dd.x, c.z - dd.z) < dd.r) || centerD;
    const group = new THREE.Group(); group.position.set(c.x, y, c.z); futureRoot.add(group);
    placesOut.push({p: {id: ch.id, name: ch.title, description: ch.text, why: '', theme: ch.theme, wild: false, count: 1, contributors: ch.contributors, type: 'change', change: ch.change, size: 'medium', ...(ch.strategy ? {strategy: ch.strategy} : {})},
      d, copies: [{x: c.x, z: c.z, group, upgrade: true}], foot: c.o.kind === 'area' ? Math.min(120, Math.sqrt(c.o.m2) * .6) : 40, icon: CHANGE_ICON[ch.change] || 'star', top: y + 10, change: true, feature: c.o});
  }

  // street lamps: pole and arm, a warm lantern and, at night, a pool of light on the ground
  const lampMat = new THREE.MeshBasicMaterial({color: '#c9c2a8'});
  const poolMat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
    uniforms: {uNight: U.uNight}, vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uNight; varying vec2 vP; void main(){ float d = length(vP); float a = pow(max(0., 1. - d), 2.2); gl_FragColor = vec4(vec3(1., .62, .27) * a * .55 * uNight, 1.); }'});
  const nightOnly = [];
  {
    const poleKit = new Kit(() => 0);
    const iron = '#284846', brass = '#bd9253';
    poleKit.lathe([[.17, -.22], [.17, .14], [.135, .18], [.105, .68], [.073, .74], [.049, 4.12]], iron, 0, 0, 0, 6);
    poleKit.lathe([[.11, .65], [.11, .72], [.07, .76]], brass, 0, 0, 0, 6);
    poleKit.tube([[0, 4.08, 0], [.24, 4.4, 0], [.68, 4.46, 0], [.9, 4.29, 0]], .048, iron, 6, 5);
    poleKit.tube([[0, 3.73, 0], [.34, 3.95, 0], [.47, 4.43, 0]], .027, iron, 3, 4);
    poleKit.lathe([[.31, 4.14], [.19, 4.23], [.055, 4.26], [.055, 4.33]], iron, .9, 0, 0, 8);
    poleKit.lathe([[.3, 4.1], [.32, 4.14]], brass, .9, 0, 0, 8);
    const pg = poleKit.geometry();
    const poleMat = new THREE.MeshLambertMaterial({vertexColors: true});
    const bulbGeo = new THREE.SphereGeometry(.22, 8, 4).scale(1, .83, 1), poolGeo = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2);
    const by = new Map(), m4 = new THREE.Matrix4(), nq = new THREE.Quaternion(), nn = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), lp = new THREE.Vector3(), ls = new THREE.Vector3(9, 1, 9);
    for (const l of G.lamps) { const k = Math.floor(l.x / 650) + '|' + Math.floor(l.z / 650); if (!by.has(k)) by.set(k, []); by.get(k).push(l); }
    for (const list of by.values()) {
      const pole = new THREE.InstancedMesh(pg, poleMat, list.length), bulb = new THREE.InstancedMesh(bulbGeo, lampMat, list.length), pool = new THREE.InstancedMesh(poolGeo, poolMat, list.length);
      list.forEach((l, i) => {
        const dx = l.dx ?? 1, dz = l.dz ?? 0, x = l.x + .9 * dx, z = l.z + .9 * dz;
        pole.setMatrixAt(i, m4.makeRotationY(Math.atan2(-dz, dx)).setPosition(l.x, l.y, l.z));
        bulb.setMatrixAt(i, m4.makeTranslation(x, l.y + 4.055, z));
        nn.set(H(l.x - 4, l.z) - H(l.x + 4, l.z), 8, H(l.x, l.z - 4) - H(l.x, l.z + 4)).normalize(); nq.setFromUnitVectors(up, nn);
        pool.setMatrixAt(i, m4.compose(lp.set(x, H(x, z) + .5, z), nq, ls));
      });
      for (const q of [pole, bulb, pool]) { q.computeBoundingSphere(); root.add(q); }
      pole.userData.far = 420; far.push(pole);
      bulb.userData.far = 420; bulb.userData.nightFar = 1400; far.push(bulb);
      pool.renderOrder = 3; nightOnly.push(pool);
    }
  }

  // trees, bushes, grass (Today forest built immediately; 2050 trees/shrubs built after deferred places finish)
  const green = [];
  const trunks = new Map();
  const addTrunks = (list, era) => {
    for (const t of list) { if (t.dy > 4) continue; const k = Math.floor(t.x / 12) * 65536 + Math.floor(t.z / 12); let c = trunks.get(k); if (!c) trunks.set(k, c = []); c.push({x: t.x, z: t.z, r: .3 + .25 * (t.s || 1), era}); }
  };
  if (G.future) {
    green.push(makeForest(G.trees, H, season)); root.add(green[0]);
    addTrunks(G.trees, 'both');
    futureTasks.push(() => {
      const f = makeForest([...trees, ...G.futureTrees], H, season, 'future'), b = makeShrubs(G.bushes, H, season, 'future');
      green.push(f, b); G.future.add(f, b);
      addTrunks(trees, 'future'); addTrunks(G.futureTrees, 'future');
    });
  } else {
    futureTasks.push(() => {
      green.push(makeForest([...trees, ...G.trees], H, season), makeShrubs(G.bushes, H, season));
      root.add(...green);
      addTrunks(G.trees, null); addTrunks(trees, 'future');
    });
  }
  const treesNear = (x, z) => { const o = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = trunks.get((Math.floor(x / 12) + i) * 65536 + Math.floor(z / 12) + j); if (c) o.push(...c); } return o; };
  // Lazy-build close-up grass only when camera nears ground (< 42 m), saving ~150 ms CPU + texture upload in overview
  let grass = null, lastLight = null, grassRatio = 1;
  const ensureGrass = () => {
    if (grass || !G.grass || lite) return grass;
    const gData = typeof G.grass === 'function' ? G.grass() : G.grass;
    grass = makeGrass(gData, 1700);
    grass.geometry.instanceCount = Math.round(grass.userData.max * grassRatio);
    if (lastLight) { grass.userData.u.uAmb.value.copy(lastLight.amb); grass.userData.u.uSun.value.copy(lastLight.sunCol).multiplyScalar(lastLight.sunAmt); }
    root.add(grass);
    return grass;
  };

  // ---------- moving things ----------
  const movers = [];
  // walkers and riders come in a few looks and share their shapes
  const looks = new Map(), LOOKS = {car: 5, bike: 8, ped: 14, bus: 1, tram: 1};
  const vehicle = (build, look = null) => { let m = looks.get(look); if (m) m = m.clone(); else { const k = new Kit(() => 0); k.kind = 2; build(k); m = toMesh(k); if (look) looks.set(look, m); } m.castShadow = false; return m; };
  const BODY = {
    car: i => k => car(k, 0, 0, ['#c9503f', '#4f86c6', '#f1efe8', '#e3b246', '#5b646c'][i % 5], 0),
    bus: () => k => {
      for (const wx of [-1.12, 1.12]) for (const wz of [-3.4, 3.4]) k.cyl(.48, .48, .3, C.dark, wx, .2, wz, 12, 0, 0, Math.PI / 2);
      k.loaf(2.5, 2.85, 11.2, .38, '#3f9b72', 0, .38, 0, 1.1); k.as(KIND.glass, () => k.loaf(2.54, 1.15, 10.7, .1, C.glass, 0, 1.62, 0, 1));
      for (let i = -3; i <= 3; i++) k.box(2.57, 1.16, .16, '#3f9b72', 0, 1.62, i * 1.45);
      k.as(KIND.built, () => k.box(1.9, .16, 7.4, C.solar, 0, 3.2, 0));
      k.as(KIND.light, () => { k.box(1.6, .34, .1, '#ffd36b', 0, 2.72, 5.36); for (const sx of [-.8, .8]) k.ball(.17, '#fff3c4', sx, 1.05, 5.5, 1, 9); for (const sx of [-.8, .8]) k.box(.3, .2, .08, '#c8362e', sx, 1.0, -5.56); });
    },
    bike: i => k => { bike(k, 0, 0, [C.red, C.blue, C.yellow, C.green][i % 4], 0, {y: 0, lite: true}); k.in(0, -.2, 0, () => human(k, {shirt: [C.orange, C.purple, C.blue, '#2f9c95'][i % 4], h: i * 7 + 3, sit: true, arms: 'fore', helmet: [C.white, C.red, C.yellow][i % 3], seg: 7}), .3); },
    ped: i => k => human(k, {shirt: [C.red, C.blue, C.yellow, C.green, C.purple, C.orange, '#2f9c95', '#f0ece0'][i % 8], h: i * 13 + 5, stride: .32, kid: i % 5 === 4, skirt: i % 4 === 1, seg: 7}),
    tram: () => k => {
      const red = '#d8484c', cream = '#f7f2e6';
      for (const wz of [-6, -2.6, 2.6, 6]) k.box(2, .5, 1.7, '#3a3f45', 0, .1, wz);
      for (const z0 of [-5.75, 0, 5.75]) { // three cars, joined by dark bellows
        const end = z0 !== 0; k.loaf(2.6, 3.05, 5.35, .5, cream, 0, .36, z0, end ? 1 : 0); k.box(2.63, .82, 4.4, red, 0, .62, z0 - Math.sign(z0) * .3); k.box(2.63, .1, 4.4, '#8e2b30', 0, .52, z0 - Math.sign(z0) * .3);
        k.as(KIND.glass, () => k.box(2.65, 1.18, 4.1, C.glass, 0, 1.62, z0 - Math.sign(z0) * .3)); for (let i = -1; i <= 1; i++) k.box(2.68, 1.19, .15, cream, 0, 1.62, z0 - Math.sign(z0) * .3 + i * 1.38);
        k.box(1.7, .26, 3.3, '#cfd4d6', 0, 3.38, z0);
      }
      for (const wz of [-2.88, 2.88]) k.box(2.35, 2.75, .5, '#4a4f55', 0, .45, wz);
      for (const e of [-1, 1]) { k.as(KIND.glass, () => k.box(1.86, 1.2, .12, C.glass, 0, 1.6, e * 8.36, 0, -e * .1)); k.box(1.9, .7, .1, red, 0, .62, e * 8.4); k.as(KIND.light, () => { k.box(1.1, .26, .1, '#ffc659', 0, 2.86, e * 8.28); for (const sx of [-.72, .72]) k.ball(.16, '#fff3c4', sx, 1.12, e * 8.46, 1, 9); }); }
      k.box(.1, 1.15, .1, C.metalDark, 0, 3.62, .5, 0, .5); k.box(.1, 1.1, .1, C.metalDark, 0, 4.45, .55, 0, -.5); k.box(1.7, .08, .24, C.metalDark, 0, 5.4, .25);
    },
  };
  const parentOf = era => era === 'today' ? G.today : era === 'future' ? futureRoot : root;
  G.routes.forEach((r, i) => {
    if (!r.pts || r.pts.length < 2) return;
    // Keep every route available for ride selection, but defer the model
    // until it crosses the existing visibility threshold.
    const look = i % LOOKS[r.kind], m = new THREE.Group();
    m.visible = false;
    (parentOf(r.era) || root).add(m);
    movers.push({obj: m, look, kind: r.kind, era: r.era, path: r.pts, t: r.t ?? rand(), speed: r.speed, dir: r.loop || rand() < .5 ? 1 : -1, side: r.side, loop: r.loop});
  });
  const cabins = [];
  const CABIN_COLS = ['#d8484c', '#f0b43c', '#3f8fc0', '#4f9f63'];
  for (let li = 0; li < cableLines.length; li++) {
    const line = cableLines[li];
    const count = line.kind === 'cable_car' ? 2 : Math.max(4, Math.min(8, Math.round(line.L / 550)));
    const parent = line.era === 'both' ? root : futureRoot;
    const sc = line.kind === 'cable_car' ? 1.25 : 1.15;
    for (let i = 0; i < count; i++) {
      const ci = (li + i) % CABIN_COLS.length;
      const m = vehicle(k => {
        const col = CABIN_COLS[ci];
        k.loaf(2.7 * sc, 2.7 * sc, 3.3 * sc, .7, col, 0, -4.1 * sc, 0, .9); k.as(KIND.glass, () => { k.loaf(2.74 * sc, 1.15 * sc, 3.1 * sc, .1, C.glass, 0, -2.95 * sc, 0, .85); k.box(2.1 * sc, 1.1 * sc, 3.24 * sc, C.glass, 0, -2.95 * sc, 0); });
        for (const sz of [-.75 * sc, .75 * sc]) k.box(2.78 * sc, 1.16 * sc, .14 * sc, col, 0, -2.95 * sc, sz);
        k.box(1.2 * sc, .14 * sc, 2 * sc, '#e9ecec', 0, -1.44 * sc, 0); k.box(.18 * sc, 1.5 * sc, .32 * sc, C.metalDark, 0, -1.4 * sc, 0); k.box(.32 * sc, .32 * sc, 1.7 * sc, C.metalDark, 0, -.05, 0);
        for (const sz of [-.6 * sc, .6 * sc]) k.cyl(.22 * sc, .22 * sc, .15 * sc, '#9aa1a6', 0, .02, sz, 9, 0, 0, Math.PI / 2);
      }, `cabin${ci}_${sc}`);
      parent.add(m);
      cabins.push({obj: m, line, era: line.era, speed: line.kind === 'cable_car' ? 7 : 6.5, t: i / count});
    }
  }
  // rotors of the wind turbines: tapered airfoil blades + nose cone spinner (built after deferred places populate spinners)
  const rotors = [];
  futureTasks.push(() => {
    for (const sp of spinners) {
      const r2 = sp.r, k = new Kit(() => 0), flower = sp.kind === 'flower', n = flower ? 5 : 3; k.kind = KIND.plain;
      for (let i = 0; i < n; i++) {
        // a blade: twisted, broad near the hub, slim at the tip; petals for wind "flowers"
        const L = flower ? r2 * .62 : r2, S = [[.02, .035], [.12, .05], [.24, flower ? .15 : .062], [.42, flower ? .20 : .052], [.62, flower ? .19 : .040], [.82, flower ? .13 : .028], [.95, flower ? .05 : .018], [1, .004]], seg = 8, pos = [], idx = [];
        S.forEach(([t, w2], a) => { const tw = (1 - t) * .5, wd = w2 * (flower ? r2 * .62 : r2), th = wd * (t < .15 ? .9 : flower ? .12 : .22); for (let b = 0; b <= seg; b++) { const q = b / seg * Math.PI * 2, x = Math.cos(q) * wd, z = Math.sin(q) * th; pos.push(x * Math.cos(tw) - z * Math.sin(tw), t * L, x * Math.sin(tw) + z * Math.cos(tw)); if (a && b) { const m = a * (seg + 1) + b; idx.push(m - seg - 2, m - 1, m - seg - 1, m - seg - 1, m - 1, m); } } });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.rotateZ(i / n * Math.PI * 2);
        k.add(g, flower ? ['#f2b632', '#e8743c', '#e0608f', '#8e62b8', '#4f8fc4'][i] : (x, y) => { const d = Math.hypot(x, y) / L; return d > .86 && d < .93 ? '#d2503f' : '#f4f6f6'; }, new THREE.Matrix4());
      }
      const hub = k.pos.length; k.lathe([[1.5, 0], [1.45, .7], [1.0, 1.7], [0, 2.3]], flower ? '#7a4a2c' : '#eef1f2', 0, 0, 0, 18); for (let i = hub; i < k.pos.length; i += 3) for (const A of [k.pos.a, k.nor.a]) { const y = A[i + 1], z = A[i + 2]; A[i + 1] = -z; A[i + 2] = y; }
      const m = toMesh(k); m.position.set(sp.x, sp.y, sp.z); sp.group.add(m); rotors.push(m);
    }
  });

  // soaring Alpine birds circling gently over the town & valley
  const birds = [];
  {
    const wingGeo = new THREE.BufferGeometry(); // inner and outer wing with a bend
    wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([.08, 0, .32, .95, .16, .30, .08, 0, -.28, .08, 0, -.28, .95, .16, .30, .95, .16, -.16, .95, .16, .30, 1.95, .02, -.22, .95, .16, -.16], 3));
    wingGeo.computeVertexNormals();
    const bk = new Kit(() => 0); bk.kind = KIND.plain; bk.lathe([[0, -.62], [.10, -.42], [.17, 0], [.12, .36], [0, .56]], '#5b4c40', 0, 0, 0, 8); bk.add(new THREE.CircleGeometry(.3, 5, Math.PI * 1.25, Math.PI / 2), '#6e5d4e', Kit.m(0, -.42, 0)); bk.ball(.12, '#e9e2d2', 0, .55, .02, 1, 7); bk.cone(.045, .16, '#e0a53a', 0, .64, .02, 5);
    const bodyGeo = bk.geometry().rotateX(Math.PI / 2), birdMat = new THREE.MeshLambertMaterial({color: '#574a40', side: THREE.DoubleSide});
    const c0 = G.view || centerD;
    for (let i = 0; i < 10; i++) {
      const bGrp = new THREE.Group();
      const wL = new THREE.Mesh(wingGeo, birdMat), wR = new THREE.Mesh(wingGeo, birdMat);
      wL.scale.x = -1;
      bGrp.add(wL, wR, new THREE.Mesh(bodyGeo, matMain));
      root.add(bGrp);
      const bx = c0.x + (rand() - .5) * R * 1.1, bz = c0.z + (rand() - .5) * R * 1.1, alt = 48 + rand() * 48;
      birds.push({
        g: bGrp, wL, wR,
        cx: bx, cz: bz, baseY: H(bx, bz) + alt,
        rad: 75 + rand() * 140, alt,
        speed: .14 + rand() * .1, ph: rand() * 6.283, flap: 4.5 + rand() * 2.5,
      });
    }
  }

  // ---------- the pupils stand beside their ideas ----------
  const speakers = p => p.strategy?.who ? [p.strategy.who] : (p.contributors || []).slice(0, 3); // an example strategy brings its own figure
  const kids = [], kidGeos = new Map();
  const getKidGeo = (emoji, shirt) => {
    const key = emoji + '|' + shirt;
    let pair = kidGeos.get(key);
    if (!pair) {
      const kb = new Kit(() => 0); kb.kind = 2; animalKid(kb, emoji, shirt);
      const ka = new Kit(() => 0); ka.kind = 2; kidArm(ka, emoji, shirt);
      pair = {body: kb.geometry(), arm: ka.geometry()};
      kidGeos.set(key, pair);
    }
    return pair;
  };
  const kidMat = F(matMain);
  const SHIRT = [C.red, C.blue, C.yellow, C.green, C.purple, C.orange, '#2f9c95', C.pink];
  const blocked = (x, z) => (G.solidAt?.(x, z) || G.solidAt?.(x + 1.2, z) || G.solidAt?.(x - 1.2, z) || G.solidAt?.(x, z + 1.2) || G.solidAt?.(x, z - 1.2)) || wet(x, z, 1) || G.onTrack?.(x, z) || solids.some(o => Math.hypot(o.x - x, o.z - z) < o.r + .8) || kids.some(q => Math.hypot(q.x - x, q.z - z) < 1.7) || trees.some(q => !(q.dy > 4) && Math.abs(q.x - x) < 1.4 && Math.abs(q.z - z) < 1.4);
  function addSpeakers(pl) {
    const c = pl.copies[0], front = c.ry ?? Math.atan2(centerD.x - c.x, centerD.z - c.z);
    speakers(pl.p).forEach((name, i) => {
      const emoji = String(name).split(' ')[0], r0 = c.tree ? 11 : c.upgrade ? 2 : /^(swimming_pond|water_retention)$/.test(pl.p.type) ? pl.foot : pl.foot > 24 && SOFT.has(pl.p.type) ? 5 : Math.max(4, pl.foot * .72);
      let at = null;
      for (let r = r0; r < r0 + 45 && !at; r += 2) for (const da of [.35, -.35, .8, -.8, 1.3, -1.3, 2, -2, 2.7]) {
        const a = front + (da + i * .5) * Math.min(1.4, 9 / r + .25), x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r;
        if (!blocked(x, z) && slopeAt(x, z) < 24) { at = {x, z, ry: a}; break; }
      }
      if (!at) return;
      const id = hash(name), shirt = SHIRT[id % SHIRT.length], g = new THREE.Group();
      g.visible = false;
      g.scale.setScalar(1.12);
      const y = Math.max(H(at.x, at.z) + .04, G.deckAt?.(at.x, at.z) ?? -1e9); g.position.set(at.x, y, at.z); g.rotation.y = at.ry;
      futureRoot.add(g); kids.push({g, shirt, name, emoji, pl, n: i, x: at.x, z: at.z, y, ry: at.ry, ph: (id % 100) / 16});
    });
  }
  futureTasks.push(() => {
    for (const pl of placesOut) if (!pl.customUser) addSpeakers(pl);
  });

  // soft contact shadows under everything that moves (the sun's shadow map is only redrawn when needed)
  const maxKids = MAX_IDEAS + placesOut.reduce((s, pl) => s + speakers(pl.p).length, 0);
  const blobs = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vP; void main(){ gl_FragColor = vec4(.03, .05, .08, .5 * smoothstep(1., .35, length(vP))); }'}), movers.length + maxKids);
  const none = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < movers.length + maxKids; i++) blobs.setMatrixAt(i, none);
  blobs.instanceMatrix.needsUpdate = true;
  blobs.frustumCulled = false; blobs.renderOrder = 2; root.add(blobs);
  const BLOB = {car: [1.3, 2.5], bus: [1.7, 6.2], tram: [1.8, 8.8], bike: [.45, 1], ped: [.42, .42]}, SEEN = {car: 1100, bus: 1700, tram: 2400, bike: 480, ped: 420};
  const bm = new THREE.Matrix4(), bq = new THREE.Quaternion(), bp = new THREE.Vector3(), bs = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0);
  const reached = (x, z, pad = 0) => { const w = U.uWave.value; return Math.hypot(x - w.x, z - w.y) + pad < w.z; };

  const mood = {weather: plan.setting.weather, calm: false}, sky = {}; // what sets inventions going
  let movedAt = 0;
  let stale = false; // stale: the shadow map no longer fits what is drawn
  let ftIdx = 0;
  const stepFuture = (budgetMs = 24) => {
    if (ftIdx >= futureTasks.length) return true;
    const t0 = performance.now();
    while (ftIdx < futureTasks.length) {
      futureTasks[ftIdx++]();
      if (performance.now() - t0 >= budgetMs) break;
    }
    if (ftIdx >= futureTasks.length) { stale = true; return true; }
    return false;
  };
  const finishFuture = () => {
    if (ftIdx >= futureTasks.length) return;
    while (ftIdx < futureTasks.length) futureTasks[ftIdx++]();
    stale = true;
  };
  if (!deferFuture) finishFuture();

  const update = (dt, time, cam, detail = 1) => {
    U.uTime.value = time;
    for (const g of green) if (g.parent?.visible !== false) g.userData.update?.(cam, detail);
    const alt = cam.y - H(cam.x, cam.z);
    if (!grass && G.grass && !lite && alt < 42 && grassRatio > 0) ensureGrass();
    if (grass) { grass.userData.u.uEye.value.copy(cam); grass.visible = alt < 26 && grass.geometry.instanceCount > 0 && G.grassOn?.() !== false; }
    const isNight = U.uNight.value > .05;
    for (const p of far) {
      const lim = (isNight && p.userData.nightFar ? p.userData.nightFar : p.userData.far) * detail;
      p.visible = cam.distanceTo(p.boundingSphere.center) - p.boundingSphere.radius < lim;
    }
    let made = 0;
    for (const e of details) {
      const d = Math.hypot(e.x - cam.x, e.y - cam.y, e.z - cam.z) - e.r;
      if (!e.mesh && d < 150 * detail && made < 1) { e.make(); made++; } // one per frame to prevent walk-mode spikes
      const m = e.mesh; if (!m || m === true) continue; const on = d < (m.visible ? 125 : 110) * detail; if (on !== m.visible) m.visible = on;
    }
    for (const p of nightOnly) p.visible = U.uNight.value > .02;
    G.lod?.(cam, detail);
    let blobsDirty = false;
    for (let mi = 0; mi < movers.length; mi++) {
      const m = movers[mi];
      if (m.obj.parent && !m.obj.parent.visible) {
        if (m.blobOn) { blobs.setMatrixAt(mi, none); m.blobOn = false; blobsDirty = true; }
        continue;
      }
      const P = m.path, n = P.length - 1;
      let L = m.len; if (!L) { L = 0; for (let i = 1; i <= n; i++) L += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); m.len = L || 1; }
      m.t += m.dir * m.speed * dt / m.len;
      if (m.loop) m.t = ((m.t % 1) + 1) % 1;
      else if (m.t > 1 || m.t < 0) { m.dir *= -1; m.t = Math.max(0, Math.min(1, m.t)); } // turn around at the end of the street
      const f = m.t * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, a2 = P[i], b2 = P[i + 1];
      let dx = b2.x - a2.x, dz = b2.z - a2.z; const l = Math.sqrt(dx * dx + dz * dz) || 1; dx /= l; dz /= l;
      const side = m.side * (m.loop ? 1 : m.dir);
      const x = lerp(a2.x, b2.x, u) - dz * side, z = lerp(a2.z, b2.z, u) + dx * side;
      const seenLim = SEEN[m.kind] * detail, cdx = x - cam.x, cdz = z - cam.z;
      const vis = (m.era === 'future' ? reached(x, z) : m.era === 'today' ? !reached(x, z) : true) && (m.ride || cdx * cdx + cdz * cdz < seenLim * seenLim);
      m.obj.visible = vis;
      if (!vis) {
        m.obj.position.x = x; m.obj.position.z = z;
        if (m.blobOn) { blobs.setMatrixAt(mi, none); m.blobOn = false; blobsDirty = true; }
        continue;
      }
      const y = a2.y !== undefined ? Math.max(lerp(a2.y, b2.y, u), H(x, z) + .25) - .05 : G.roadY(x, z) - .2;
      m.obj.position.set(x, m.kind === 'ped' ? y + Math.abs(Math.sin(time * 5 + mi)) * .05 : y, z);
      m.obj.rotation.y = Math.atan2(dx * m.dir, dz * m.dir);
      if (!m.obj.children.length) m.obj.add(vehicle(BODY[m.kind](m.look), m.kind + m.look));
      const B = BLOB[m.kind] || [1, 1];
      blobs.setMatrixAt(mi, bm.compose(bp.set(x, y + .14, z), bq.setFromAxisAngle(Y1, m.obj.rotation.y), bs.set(B[0], 1, B[1])));
      m.blobOn = true; blobsDirty = true;
    }
    const kidLim = 260 * detail, kidLim2 = kidLim * kidLim;
    for (let i = 0; i < kids.length; i++) {
      const q = kids[i], dx = q.x - cam.x, dy = q.y - cam.y, dz = q.z - cam.z, d2 = dx * dx + dy * dy + dz * dz;
      const show = futureRoot.visible && d2 < kidLim2 && reached(q.x, q.z, 12);
      q.g.visible = show;
      if (!show) {
        if (q.blobOn) { blobs.setMatrixAt(movers.length + i, none); q.blobOn = false; blobsDirty = true; }
        continue;
      }
      // Positions and contributor records stay available from the overview.
      if (!q.m) {
        const {body, arm} = getKidGeo(q.emoji, q.shirt);
        q.m = new THREE.Mesh(body, kidMat);
        q.arm = new THREE.Mesh(arm, kidMat);
        q.m.castShadow = q.m.receiveShadow = q.arm.castShadow = q.arm.receiveShadow = true;
        q.m.userData.kid = i;
        q.arm.position.set(.27, 1.02, 0);
        q.g.add(q.m, q.arm);
      }
      const d = Math.sqrt(d2), near = d < 45, want = near ? Math.atan2(cam.x - q.x, cam.z - q.z) : q.ry, cur = q.g.rotation.y; let da = (want - cur) % 6.2832; if (da > Math.PI) da -= 6.2832; if (da < -Math.PI) da += 6.2832;
      q.g.rotation.y = cur + da * Math.min(1, dt * 4);
      const hop = near ? Math.abs(Math.sin(time * 3.2 + q.ph)) * .07 : 0; q.g.position.y = q.y + hop; q.m.rotation.z = Math.sin(time * 1.6 + q.ph) * .035;
      const up = q.talk || d < 70; q.arm.rotation.z = up ? -.5 + Math.sin(time * 7 + q.ph) * .38 : -2.75; q.arm.rotation.x = up ? 0 : .1;
      if (!q.blobOn) { blobs.setMatrixAt(movers.length + i, bm.compose(bp.set(q.x, q.y + .06, q.z), bq.identity(), bs.set(.55, 1, .55))); q.blobOn = true; blobsDirty = true; }
    }
    if (blobsDirty) blobs.instanceMatrix.needsUpdate = true;
    for (const c of cabins) {
      c.t = (c.t + dt * c.speed / c.line.L) % 1;
      const t = c.t < .5 ? c.t * 2 : 2 - c.t * 2;
      const q = c.line.sample(t, c.obj.position);
      c.obj.rotation.y = q.ry + (c.t < .5 ? 0 : Math.PI);
      c.obj.visible = c.era === 'both' || reached(q.x, q.z);
    }
    for (const r of rotors) { r.rotation.z -= dt * 1.4; r.visible = !G.future || reached(r.parent.position.x, r.parent.position.z, 90 + U.uWave.value.z * .2); }
    for (const q of moving) {
      const g = q.group.position, d = Math.hypot(g.x - cam.x, g.y + q.y - cam.y, g.z - cam.z) - q.r;
      const moved = q.pose.step(dt, Object.assign(sky, mood, {day: U.uDay.value, sun: U.uSunDir.value, near: d < 25}));
      // the shadow follows a little later, a full drawing of all shadows is not cheap
      if (moved && futureRoot.visible && d < 240 * detail) { if (dt && time - movedAt > .16) { movedAt = time; stale = true; } else q.late = true; }
      else if (q.late && !moved) { q.late = false; stale = true; }
    }
    for (const b2 of bobbers) b2.group.position.y = b2.base + Math.sin(time * .8 + b2.ph) * b2.amp;
    for (const b of birds) {
      const a = time * b.speed + b.ph, x = b.cx + Math.cos(a) * b.rad, z = b.cz + Math.sin(a) * b.rad;
      const y = b.baseY + Math.sin(time * .7 + b.ph) * 4;
      b.g.position.set(x, y, z);
      b.g.rotation.y = -a;
      const fl = Math.sin(time * b.flap + b.ph) * .42;
      b.wL.rotation.z = -fl; b.wR.rotation.z = fl;
    }
  };
  const setLight = L => {
    lastLight = L;
    U.uSunDir.value.copy(L.dir); U.uSkyCol.value.copy(L.sky); U.uSunCol.value.copy(L.sunCol); U.uDay.value = L.day; U.uNight.value = L.night;
    lampMat.color.set('#c9c2a8').lerp(new THREE.Color(9, 5.2, 2.2), L.night);
    if (grass) { grass.userData.u.uAmb.value.copy(L.amb); grass.userData.u.uSun.value.copy(L.sunCol).multiplyScalar(L.sunAmt); }
  };
  const setGrassRatio = r => { grassRatio = r; if (grass) grass.geometry.instanceCount = Math.round(grass.userData.max * r); };

  // Live interactive 3D idea placement: pupils can tap anywhere in their town to build a 3D idea immediately
  function placeCustom(item) {
    const p = {
      id: item.id, district: centerD.id, type: item.type || 'park', shape: item.shape || 'none', color: item.color || null,
      name: item.name || 'Meine Idee', description: item.description || '', why: item.why || '',
      theme: item.theme || 'community', wild: Boolean(item.wild), size: item.size || 'medium', count: 1,
      contributors: item.contributors || ['Du'], strategy: item.strategy || null, customUser: true,
    };
    const x = item.x, z = item.z, baseY = H(x, z), ry = Math.atan2(centerD.x - x, centerD.z - z);
    const s = SIZE_K[p.size] || 1, foot = (FOOT[p.type] || 14) * s;
    const group = new THREE.Group();
    group.position.set(x, baseY, z); group.rotation.y = ry;
    futureRoot.add(group);
    const cos = Math.cos(ry), sin = Math.sin(ry);
    const kit = new Kit((lx, lz) => H(x + lx * cos + lz * sin, z - lx * sin + lz * cos) - baseY);
    // A speech at an existing landmark adds only a figure, preserving the site.
    if (p.type !== 'voice') (BUILD[p.type] || BUILD.custom)(kit, rng(hash(p.id)), s, p, {solar: true, green: true, wood: true});
    const mesh = toMesh(kit, F(matMain)); if (mesh) { mesh.userData.place = p; group.add(mesh); }
    const win = toWindows(kit, F(matWin)); if (win) group.add(win);
    if (kit.trees.length) {
      const tList = kit.trees.map(tr => ({x: x + tr.x * cos + tr.z * sin, z: z - tr.x * sin + tr.z * cos, kind: tr.kind, s: tr.s, dy: tr.dy, color: tr.color}));
      const fg = makeForest(tList, H, season, G.future ? 'future' : null);
      fg.position.set(0, 0, 0);
      group.userData.extraTrees = fg;
      futureRoot.add(fg); green.push(fg);
    }
    const addedRotors = [];
    for (const sp of kit.spin) {
      const r2 = sp.r, k2 = new Kit(() => 0); k2.kind = KIND.plain;
      for (let i = 0; i < 3; i++) {
        const g = new THREE.BoxGeometry(r2 * .08, r2, r2 * .03); g.translate(0, r2 * .5, 0); g.rotateZ(i / 3 * Math.PI * 2);
        k2.add(g, '#f4f6f6', new THREE.Matrix4());
      }
      const rm = toMesh(k2); rm.position.set(sp.x, sp.y, sp.z); group.add(rm); rotors.push(rm); addedRotors.push(rm);
    }
    group.userData.rotors = addedRotors;
    if (kit.bob) { const bb = {group, base: group.position.y, amp: kit.bob, ph: rand() * 6}; bobbers.push(bb); group.userData.bob = bb; }
    const top = Math.max(baseY + 8, Number.isFinite(kit.maxY) ? baseY + kit.maxY : baseY + 8);
    const pl = {p, d: centerD, copies: [{x, z, group, ry}], foot, icon: signOf(p), top, customUser: true};
    if (p.strategy) {
      if (p.type === 'voice') {
        pl.copies[0].upgrade = true;
        const b = G.solidAt?.(x, z);
        if (b?.top) pl.top = Math.max(pl.top, b.top + 4);
      }
      addSpeakers(pl);
    }
    placesOut.push(pl);
    stale = true;
    return pl;
  }

  function removeCustom(id) {
    const idx = placesOut.findIndex(q => q.p.id === id && q.customUser);
    if (idx < 0) return false;
    const pl = placesOut.splice(idx, 1)[0];
    const at = kids.findIndex(k => k.pl === pl);
    if (at >= 0) {
      kids[at].g.removeFromParent();
      kids.splice(at, 1);
      // Ray picking and the shadow instances are indexed by the figure list.
      for (let j = at; j <= kids.length; j++) {
        if (kids[j]?.m) kids[j].m.userData.kid = j;
        blobs.setMatrixAt(movers.length + j, none);
      }
      blobs.instanceMatrix.needsUpdate = true;
    }
    const grp = pl.copies[0]?.group;
    if (grp) {
      grp.removeFromParent();
      if (grp.userData.extraTrees) {
        grp.userData.extraTrees.removeFromParent();
        const gi = green.indexOf(grp.userData.extraTrees); if (gi >= 0) green.splice(gi, 1);
      }
      for (const rm of grp.userData.rotors || []) { const ri = rotors.indexOf(rm); if (ri >= 0) rotors.splice(ri, 1); }
      if (grp.userData.bob) { const bi = bobbers.indexOf(grp.userData.bob); if (bi >= 0) bobbers.splice(bi, 1); }
    }
    stale = true;
    return true;
  }

  return {
    stale: () => { const s = stale; stale = false; return s; },
    root, H, R, wet, places: placesOut, districts, districtMeshes: G.districtMeshes, solids, update, setLight, setGrassRatio, kids, movers, cabins, birds, cable, get grass() { return grass; }, wave: U.uWave.value,
    real: G.real, e0: G.e0, lake: G.lake, river: G.river, centre: G.view || centerD, site: Boolean(site),
    setEra: G.setEra || (() => {}), showBoth: G.showBoth || (() => {}), hasPhoto: () => Boolean(G.hasPhoto), setOrtho: G.setOrtho || (() => {}), school: G.school || null, solidAt: G.solidAt || null, roofAt: G.roofAt || (() => -Infinity),
    deckAt: G.deckAt || (() => -Infinity), treesNear,
    pickBuilding: G.pickBuilding || null, buildingMesh: G.buildingMesh || null, catalog: G.catalog || [],
    stepFuture, finishFuture, placeCustom, removeCustom,
    setSnow(v) { U.uWhite.value = Math.max(0, Math.min(1, v)); stale = true; },
    getSnow() { return U.uWhite.value; },
    setMood(o) { Object.assign(mood, o); },
  };
}

// ---------- invented ground: districts around a centre ----------
function genericGround({plan, place, dem, seed, rand, root, toMesh, toWindows, matWater, taken}) {
  const T = makeTerrain(plan, place, dem, seed);
  const R = T.R;
  const season = plan.setting.season, winter = season === 'winter';
  const featuresOf = d => ({solar: d.features.includes('solar_roofs'), green: d.features.includes('green_roofs'), wood: d.features.includes('wooden_buildings'), carFree: d.features.includes('car_free') || (d === centerD && plan.streets.car_free_center)});

  // water: river and lake carve the ground
  const river = plan.setting.river || plan.places.some(p => p.type === 'hydro_plant' || p.type === 'river_restoration') ? traceRiver(T.base, T.axis, R) : null;
  const riverW = {village: 12, town: 18, city: 26}[plan.setting.size] || 14;
  const riverIdx = new SegIndex(80);
  if (river) for (let i = 1; i < river.length; i++) riverIdx.add(river[i - 1], river[i]);
  let lake = null;
  if (plan.setting.lake || plan.setting.terrain === 'lake' || plan.places.some(p => p.type === 'swimming_pond' && plan.setting.lake)) {
    const a = T.axis + (rand() < .5 ? 0 : Math.PI), d = R * 1.35, lr = R * .55;
    const x = Math.sin(a) * d, z = -Math.cos(a) * d;
    lake = {x, z, r: lr, level: T.base(x, z) - 4};
  }
  const H = (x, z) => {
    let h = T.base(x, z);
    if (river) {
      const {d} = riverIdx.nearest(x, z);
      if (d < riverW * 2.5) {
        const bed = riverIdx.nearest(x, z);
        const s = bed.seg, by = T.base(lerp(s.a.x, s.b.x, bed.t), lerp(s.a.z, s.b.z, bed.t));
        const k = 1 - smooth(riverW * .45, riverW * 2.5, d);
        h = lerp(h, Math.min(h, by - 2.8 * (1 - smooth(0, riverW * .55, d))), k);
      }
    }
    if (lake) {
      const d = Math.hypot(x - lake.x, z - lake.z);
      if (d < lake.r * 1.5) h = lerp(h, Math.min(h, lake.level - 6 + 6 * (d / lake.r) ** 2), 1 - smooth(lake.r * .9, lake.r * 1.5, d));
    }
    return h;
  };
  const riverLevel = (x, z) => { const n = riverIdx.nearest(x, z); if (!n.seg) return -Infinity; const s = n.seg; return T.base(lerp(s.a.x, s.b.x, n.t), lerp(s.a.z, s.b.z, n.t)) - .9; };
  const slopeAt = (x, z) => Math.atan(Math.hypot(H(x + 4, z) - H(x - 4, z), H(x, z + 4) - H(x, z - 4)) / 8) * 180 / Math.PI;
  const wet = (x, z, pad = 0) => (river && riverIdx.nearest(x, z).d < riverW * .8 + pad) || (lake && Math.hypot(x - lake.x, z - lake.z) < lake.r + pad);


  // terrain mesh: polar grid, dense in the middle
  const NR = 160, NA = 256, b = .0285, a = 9000 / (Math.exp(NR * b) - 1);
  const pos = new Float32Array((NR * NA + 1) * 3), cols = new Float32Array((NR * NA + 1) * 3);
  pos.set([0, H(0, 0), 0]);
  for (let i = 1; i <= NR; i++) { const r = a * (Math.exp(i * b) - 1); for (let j = 0; j < NA; j++) { const t = j / NA * Math.PI * 2, x = Math.cos(t) * r, z = Math.sin(t) * r, k = ((i - 1) * NA + j + 1) * 3; pos[k] = x; pos[k + 1] = H(x, z); pos[k + 2] = z; } }
  const idx = [];
  for (let j = 0; j < NA; j++) idx.push(0, 1 + (j + 1) % NA, 1 + j);
  for (let i = 1; i < NR; i++) for (let j = 0; j < NA; j++) {
    const p0 = (i - 1) * NA + j + 1, p1 = (i - 1) * NA + (j + 1) % NA + 1, q0 = i * NA + j + 1, q1 = i * NA + (j + 1) % NA + 1;
    idx.push(p0, p1, q1, p0, q1, q0);
  }
  const nz = noise2(seed + 3), cc = new THREE.Color(), forestN = noise2(seed + 11);
  const forestAt = (x, z, abs, sl) => abs > 750 && abs < 2050 && sl > 8 && sl < 42 && fbm(forestN, x / 400, z / 400, 3) > -.15 && Math.hypot(x, z) > R * 1.15;
  for (let v = 0; v < pos.length / 3; v++) {
    const x = pos[v * 3], h = pos[v * 3 + 1], z = pos[v * 3 + 2], abs = h + T.e0, r = Math.hypot(x, z);
    const sl = r < 7000 ? slopeAt(x, z) : 20;
    const nn = fbm(nz, x / 160, z / 160, 3);
    let c;
    if (winter && abs > T.e0 - 1200) c = '#f4f7fa';
    else if (abs > 2750 - (season === 'spring' ? 250 : 0) && sl < 50) c = '#f2f4f6';
    else if (abs > 2200 || sl > 42) c = sl > 50 ? '#8c8a86' : '#a5a198';
    else if (abs > 2000) c = '#a9ae86';
    else if (forestAt(x, z, abs, sl)) c = season === 'autumn' && nn > .2 ? '#a68a3c' : '#3f6b37';
    else c = season === 'autumn' ? '#a7b35e' : nn > .25 ? '#8dbd63' : nn < -.25 ? '#a3c66e' : '#97c268';
    cc.set(c);
    if (!winter && lake && Math.hypot(x - lake.x, z - lake.z) < lake.r * 1.08) cc.set('#d9cfa8');
    if (!winter && river && r < 7000 && riverIdx.nearest(x, z).d < riverW * 1.2) cc.set('#bdb8a8');
    cc.offsetHSL(0, 0, nn * .035);
    cols.set([cc.r, cc.g, cc.b], v * 3);
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(cols, 3)); tg.setIndex(idx); tg.computeVertexNormals();
  const terrainMat = patch(new THREE.MeshLambertMaterial({vertexColors: true}), 'groundG', {vHead: 'varying float vNy;', vBegin: 'vNy = normal.y;', fHead: 'varying float vNy;', fColor: `
    float cliff = (1. - smoothstep(.63, .82, vNy)) * smoothstep(25., 300., vWPos.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.32, .40, .49), cliff * .76);`});
  const terrain = new THREE.Mesh(tg, terrainMat);
  terrain.receiveShadow = true; terrain.name = 'terrain';
  root.add(terrain);

  // water surfaces
  const waterMat = matWater;
  if (river) {
    const v = [], ii = [];
    for (let i = 0; i < river.length; i++) {
      const p = river[i], q = river[Math.min(river.length - 1, i + 1)], o = river[Math.max(0, i - 1)];
      let dx = q.x - o.x, dz = q.z - o.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const lvl = T.base(p.x, p.z) - .9, w = riverW * .5;
      v.push(p.x - dz * w, lvl, p.z + dx * w, p.x + dz * w, lvl, p.z - dx * w);
      if (i) { const k = i * 2; ii.push(k - 2, k, k - 1, k - 1, k, k + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ii); g.computeVertexNormals();
    root.add(new THREE.Mesh(g, waterMat));
  }
  if (lake) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(lake.r * 1.45, 48), waterMat);
    m.rotation.x = -Math.PI / 2; m.position.set(lake.x, lake.level, lake.z); root.add(m);
  }

  // ---------- districts ----------
  const districts = plan.districts.map(d => ({...d}));
  const used = {};
  for (const d of districts) {
    const v = DIR[d.direction] || [0, 0];
    used[d.direction] = (used[d.direction] || 0) + 1;
    const n = used[d.direction] - 1, rot = n ? (n % 2 ? 1 : -1) * Math.ceil(n / 2) * .5 : 0;
    const far = !BUILT.has(d.kind) ? 1.05 : .58;
    const ang = Math.atan2(v[1], v[0]) + rot;
    let x = d.direction === 'center' ? 0 : Math.cos(ang) * R * far, z = d.direction === 'center' ? 0 : Math.sin(ang) * R * far;
    d.r = Math.max(70, R * {small: .22, medium: .3, large: .4}[d.size]);
    if (d.direction === 'center') { d.r = Math.max(d.r, R * .32); }
    else {
      // shift towards buildable, dry ground
      let best = {x, z}, bc = Infinity;
      for (let i = 0; i < 40; i++) {
        const aa = rand() * 6.283, dd = i ? Math.sqrt(rand()) * R * .35 : 0, cx = x + Math.cos(aa) * dd, cz = z + Math.sin(aa) * dd;
        const cost = slopeAt(cx, cz) * (BUILT.has(d.kind) ? 3 : 1) + dd * .02 + (wet(cx, cz, d.r * .4) ? 200 : 0) + Math.abs(H(cx, cz)) * .05;
        if (cost < bc) { bc = cost; best = {x: cx, z: cz}; }
      }
      x = best.x; z = best.z;
    }
    d.x = x; d.z = z;
  }
  const centerD = districts.find(d => d.direction === 'center') || districts[0];

  // ---------- streets ----------
  const streets = []; // {pts, w, kind: 'main'|'local', carFree}
  const carFreeAt = (x, z) => {
    for (const d of districts) if (d.features.includes('car_free') && Math.hypot(x - d.x, z - d.z) < d.r) return true;
    return plan.streets.car_free_center && Math.hypot(x - centerD.x, z - centerD.z) < centerD.r * 1.1;
  };
  const line = (a2, b2, bend = 0) => {
    const L = Math.hypot(b2.x - a2.x, b2.z - a2.z), n = Math.max(2, Math.ceil(L / 10)), pts = [];
    const nx = -(b2.z - a2.z) / L, nzz = (b2.x - a2.x) / L;
    for (let i = 0; i <= n; i++) { const t = i / n, o = Math.sin(t * Math.PI) * bend * L; pts.push({x: lerp(a2.x, b2.x, t) + nx * o, z: lerp(a2.z, b2.z, t) + nzz * o}); }
    return pts;
  };
  const built = districts.filter(d => BUILT.has(d.kind));
  for (const d of districts) if (d !== centerD) streets.push({pts: line(centerD, d, (rand() - .5) * .25), w: 7, kind: 'main'});
  const ringD = built.filter(d => d !== centerD).sort((p, q) => Math.atan2(p.z, p.x) - Math.atan2(q.z, q.x));
  for (let i = 0; i < ringD.length && ringD.length > 2; i++) {
    const p = ringD[i], q = ringD[(i + 1) % ringD.length];
    let da = Math.abs(Math.atan2(q.z, q.x) - Math.atan2(p.z, p.x)); if (da > Math.PI) da = 2 * Math.PI - da;
    if (da < 1.9) streets.push({pts: line(p, q, (rand() - .5) * .2), w: 6, kind: 'main'});
  }
  for (const d of built) {
    const n = d === centerD ? 5 : 3 + (d.size === 'large' ? 2 : 0);
    for (let i = 0; i < n; i++) {
      const ang = rand() * 6.283, L = d.r * (.7 + rand() * .4);
      streets.push({pts: line(d, {x: d.x + Math.cos(ang) * L, z: d.z + Math.sin(ang) * L}, (rand() - .5) * .3), w: 5, kind: 'local'});
    }
  }
  // an approach road into the valley along the axis
  const ax = [Math.sin(T.axis), -Math.cos(T.axis)];
  for (const s of [-1, 1]) {
    const pts = [{x: centerD.x, z: centerD.z}];
    let p = {x: centerD.x, z: centerD.z};
    for (let i = 0; i < 90; i++) {
      let best = null, bc = Infinity;
      for (let o = -40; o <= 40; o += 8) {
        const x = p.x + ax[0] * s * 30 - ax[1] * s * o, z = p.z + ax[1] * s * 30 + ax[0] * s * o;
        const c = Math.abs(H(x, z) - H(p.x, p.z)) * 3 + Math.abs(o) * .05 + (wet(x, z, 6) ? 60 : 0);
        if (c < bc) { bc = c; best = {x, z}; }
      }
      p = best; pts.push(p);
    }
    streets.push({pts, w: 7, kind: 'main', approach: true});
  }
  const roadIdx = new SegIndex(60);
  for (const s of streets) { s.carFree = carFreeAt(s.pts[(s.pts.length / 2) | 0].x, s.pts[(s.pts.length / 2) | 0].z) && !s.approach; for (let i = 1; i < s.pts.length; i++) roadIdx.add(s.pts[i - 1], s.pts[i], s); }
  const roadY = (x, z) => { let y = H(x, z) + .45; if (river) { const lv = riverLevel(x, z); if (riverIdx.nearest(x, z).d < riverW * 1.6) y = Math.max(y, lv + 2.2); } if (lake && Math.hypot(x - lake.x, z - lake.z) < lake.r * 1.2) y = Math.max(y, lake.level + 1.5); return y; };
  const ribbon = (pts, w, color, off = 0, lift = 0) => {
    const v = [], c = [], col2 = new THREE.Color(color);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)];
      let dx = q.x - o.x, dz = q.z - o.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      for (const sgn of [-1, 1]) { const x = p.x - dz * (off + sgn * w / 2), z = p.z + dx * (off + sgn * w / 2); v.push(x, roadY(x, z) + lift, z); c.push(col2.r, col2.g, col2.b); }
    }
    const ii = []; for (let i = 1; i < pts.length; i++) { const k = i * 2; ii.push(k - 2, k, k - 1, k - 1, k, k + 1); }
    return {v, c, ii};
  };
  const drawStreets = () => {
    const all = {v: [], c: [], ii: []};
    const push = r => { const base0 = all.v.length / 3; all.v.push(...r.v); all.c.push(...r.c); all.ii.push(...r.ii.map(i => i + base0)); };
    for (const s of streets) for (const pts of s.parts || [s.pts]) {
      push(ribbon(pts, s.w, s.carFree ? (winter ? '#e9e4da' : C.paving) : winter ? '#a0adb1' : '#8a9da7'));
      if (!s.carFree && s.kind === 'main') push(ribbon(pts, .25, '#e8e8e0', 0, .05));
      if (plan.streets.bike_paths && s.kind === 'main') push(ribbon(pts, 2, '#d76f56', s.w / 2 + 1.3, .02));
      const d = districts.find(dd => Math.hypot(s.pts[0].x - dd.x, s.pts[0].z - dd.z) < dd.r);
      if (d?.features.includes('water_channels') && s.kind === 'local') push(ribbon(pts, .5, C.water, s.w / 2 + .6, .06));
      if (d?.features.includes('flower_strips')) push(ribbon(pts, 1.4, '#d98bb0', -s.w / 2 - .9, .04));
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(all.v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(all.c, 3)); g.setIndex(all.ii); g.computeVertexNormals();
    const m = new THREE.Mesh(g, roadMaterial());
    m.receiveShadow = true; root.add(m);
  };

  // ---------- tram line ----------
  let tramPath = null; const tramIdx = new SegIndex(60);
  if (plan.streets.tram || plan.places.some(p => p.type === 'tram_stop')) {
    const loop = built.length > 2 ? [centerD, ...ringD] : [centerD, ...districts.filter(d => d !== centerD)].slice(0, 4);
    const pts = [];
    for (let i = 0; i < loop.length; i++) { const p = loop[i], q = loop[(i + 1) % loop.length]; for (const pt of line({x: p.x + 14, z: p.z + 14}, {x: q.x + 14, z: q.z + 14}, .08).slice(0, -1)) pts.push(pt); }
    tramPath = pts; for (let i = 0; i < pts.length; i++) tramIdx.add(pts[i], pts[(i + 1) % pts.length]);
    const rails = {v: [], c: [], ii: []};
    const all = [ribbon([...pts, pts[0]], 2.6, '#8a8f8a', 0, .08), ribbon([...pts, pts[0]], .2, '#555a5e', -.7, .14), ribbon([...pts, pts[0]], .2, '#555a5e', .7, .14)];
    for (const r of all) { const base0 = rails.v.length / 3; rails.v.push(...r.v); rails.c.push(...r.c); rails.ii.push(...r.ii.map(i => i + base0)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(rails.v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(rails.c, 3)); g.setIndex(rails.ii); g.computeVertexNormals();
    root.add(new THREE.Mesh(g, roadMaterial()));
  }
  // ---------- placing the children's places ----------
  const free = (x, z, r, roadPad) => {
    for (const t of taken) if (Math.hypot(t.x - x, t.z - z) < t.r + r) return false;
    if (roadIdx.nearest(x, z).d < roadPad || (roadPad && tramIdx.nearest(x, z).d < r * .8 + 2)) return false;
    if (wet(x, z, r * .7)) return false;
    return true;
  };
  const flatTypes = new Set(['park', 'forest', 'protection_forest', 'orchard', 'vineyard', 'meadow', 'flower_strip', 'solar_field', 'agri_pv', 'water_retention', 'rain_garden', 'shade_trees', 'river_restoration', 'bike_park', 'mudflow_barrier']);
  const steepOK = new Set(['protection_forest', 'mudflow_barrier', 'forest', 'vineyard', 'meadow', 'wind_turbine', 'cable_car', 'custom', 'tree_house']);

  function spot(p, d, foot, copy, placesOut) {
    const r = rng(hash(p.id + ':' + copy));
    const roadPad = flatTypes.has(p.type) ? foot * .35 : foot * .75 + 3;
    const maxSlope = steepOK.has(p.type) ? 38 : flatTypes.has(p.type) ? 20 : 16;
    if (p.type === 'plaza' && copy === 0 && d === centerD && free(d.x, d.z, foot, 0)) return {x: d.x, z: d.z};
    const pick = (cands, score) => { let best = null, bs = -Infinity; for (const c of cands) { const s = score(c); if (s > bs) { bs = s; best = c; } } return best; };
    const ringCands = (r0, r1, n) => Array.from({length: n}, () => { const aa = r() * 6.283, dd = r0 + Math.sqrt(r()) * (r1 - r0); return {x: Math.cos(aa) * dd, z: Math.sin(aa) * dd}; });
    if (p.type === 'wind_turbine') {
      const c = pick(ringCands(R * 1.2, Math.max(2600, R * 3.5), 260).filter(c => free(c.x, c.z, foot * 2.5, 10) && slopeAt(c.x, c.z) < 28),
        c => H(c.x, c.z) - .25 * Math.hypot(c.x, c.z) * (T.real ? .2 : .1) - (H(c.x, c.z) - Math.min(H(c.x + 80, c.z), H(c.x - 80, c.z), H(c.x, c.z + 80), H(c.x, c.z - 80))) * -1);
      if (c) return c;
    }
    if (p.type === 'custom' && ['floating_island', 'bridge'].includes(p.shape) && river) {
      const cands = river.filter(q => Math.hypot(q.x, q.z) < R * 1.4 && !taken.some(t => Math.hypot(t.x - q.x, t.z - q.z) < t.r + foot * .5));
      const c = pick(cands, c => -Math.hypot(c.x - d.x, c.z - d.z) - r() * 40);
      if (c) return c;
    }
    if ((p.type === 'hydro_plant' || p.type === 'river_restoration' || p.type === 'swimming_pond') && (river || lake)) {
      const cands = [];
      if (river) for (const q of river) { const dd = Math.hypot(q.x, q.z); if (dd > R * .3 && dd < R * 2.2) { const s = r() < .5 ? 1 : -1, o = riverW * .5 + foot * .8 + 4; const j = river.indexOf(q), nx = river[Math.min(river.length - 1, j + 1)]; let dx = nx.x - q.x, dz = nx.z - q.z; const L = Math.hypot(dx, dz) || 1; cands.push({x: q.x - dz / L * o * s, z: q.z + dx / L * o * s}); } }
      if (lake) for (let i = 0; i < 24; i++) { const aa = i / 24 * 6.283; cands.push({x: lake.x + Math.cos(aa) * (lake.r + foot + 6), z: lake.z + Math.sin(aa) * (lake.r + foot + 6)}); }
      const c = pick(cands.filter(c => free(c.x, c.z, foot, roadPad * .5) && slopeAt(c.x, c.z) < maxSlope), c => -Math.hypot(c.x - d.x, c.z - d.z) - r() * 60);
      if (c) return c;
    }
    if (p.type === 'protection_forest' || p.type === 'mudflow_barrier') {
      const c = pick(ringCands(R * .9, R * 3.2, 300).filter(c => slopeAt(c.x, c.z) > 13 && H(c.x, c.z) > 40 && free(c.x, c.z, foot, 6)), c => -Math.hypot(c.x - d.x, c.z - d.z) * .5 - Math.hypot(c.x, c.z) * .5);
      if (c) return c;
    }
    if (p.type === 'tram_stop' && tramPath) {
      const k = Math.floor(((copy + .5 + placesOut.filter(q => q.p.type === 'tram_stop').length) / 4 + r() * .1) * tramPath.length) % tramPath.length;
      const q = tramPath[k], nx = tramPath[(k + 1) % tramPath.length]; const L = Math.hypot(nx.x - q.x, nx.z - q.z) || 1;
      return {x: q.x - (nx.z - q.z) / L * 4, z: q.z + (nx.x - q.x) / L * 4, ry: Math.atan2(nx.x - q.x, nx.z - q.z) + Math.PI / 2};
    }
    if (p.type === 'wildlife_bridge') {
      const app = streets.filter(s => s.approach).flatMap(s => s.pts.slice(14, 40));
      const q = app[(r() * app.length) | 0];
      if (q) { const n = roadIdx.nearest(q.x, q.z); const s = n.seg; return {x: q.x, z: q.z, ry: Math.atan2(s.b.x - s.a.x, s.b.z - s.a.z) + Math.PI / 2, onRoad: true}; }
    }
    const nearRoad = ['bus_stop', 'bike_station', 'car_sharing', 'cargo_bike_hub', 'cafe', 'repair_cafe', 'market', 'idea_wall'].includes(p.type);
    for (let grow = 1; grow < 4; grow += .5) {
      const cands = [];
      for (let i = 0; i < 70; i++) { const aa = r() * 6.283, dd = Math.sqrt(r()) * d.r * grow; cands.push({x: d.x + Math.cos(aa) * dd, z: d.z + Math.sin(aa) * dd}); }
      const ok = cands.filter(c => free(c.x, c.z, foot, roadPad) && slopeAt(c.x, c.z) < maxSlope);
      if (ok.length) return pick(ok, c => -Math.hypot(c.x - d.x, c.z - d.z) * (nearRoad ? .2 : .6) - (nearRoad ? roadIdx.nearest(c.x, c.z).d * 2 : 0) - slopeAt(c.x, c.z) * 2);
    }
    return {x: d.x + (r() - .5) * d.r, z: d.z + (r() - .5) * d.r};
  }

  // after the places: filler houses, lamps, background trees and routes
  const out = {H, R, e0: T.e0, real: T.real, slopeAt, wet, districts, centerD, spot, lake, river, roadY, districtMeshes: [], solids: [], lamps: [], trees: [], routes: []};
  out.afterPlaces = () => {
    // streets end where a square begins; traffic keeps to the longest piece
    { const own = taken.filter(t => t.own); for (const s of streets) { s.parts = cutLine(s.pts, own, .93); s.pts = [...s.parts].sort((p, q) => q.length - p.length)[0] || s.pts.slice(-2); } }
    drawStreets();
    // ---------- filler houses along the streets ----------
    const fillerTarget = {village: 150, town: 320, city: 520}[plan.setting.size] || 200;
    const fillKits = new Map();
    let filled = 0;
    const districtAt = (x, z) => { let best = null, bd = Infinity; for (const d of districts) { const dd = Math.hypot(x - d.x, z - d.z) / d.r; if (dd < bd) { bd = dd; best = d; } } return bd < 1.25 ? best : null; };
    for (const s of [...streets].sort((p, q) => (p.kind === 'local') - (q.kind === 'local'))) {
      if (s.approach) continue;
      for (let i = 2; i < s.pts.length - 1 && filled < fillerTarget; i += 2) {
        const p0 = s.pts[i], p1 = s.pts[i + 1];
        let dx = p1.x - p0.x, dz = p1.z - p0.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
        for (const sg of [-1, 1]) {
          const off = s.w / 2 + 9 + rand() * 4, x = p0.x - dz * off * sg, z = p0.z + dx * off * sg;
          const d = districtAt(x, z);
          if (!d || !BUILT.has(d.kind) || (d.kind === 'leisure' && rand() < .6) || (d.kind === 'school' && rand() < .5)) continue;
          if (!free(x, z, 8, s.w / 2 + 5) || slopeAt(x, z) > 20) continue;
          if (rand() < .25) continue;
          const face = Math.atan2(p0.x - x, p0.z - z);
          if (!fillKits.has(d.id)) { const fk = new Kit((lx, lz) => H(lx, lz)); fk.fineMode = 'skip'; fillKits.set(d.id, fk); }
          const kit = fillKits.get(d.id), f = featuresOf(d), r2 = rng(hash(d.id + i + sg));
          const tall = plan.setting.size === 'city' && (d.kind === 'center' || d.kind === 'mixed') && r2() < .6;
          if (tall) {
            const h = 12 + Math.floor(r2() * 4) * 3;
            flatBuilding(kit, {w: 16, d: 12, h, x, z, ry: face, color: ['#efe6d6', '#e7d7bd', '#dfe6e6', '#efdacb'][(r2() * 4) | 0], roof: f.green ? 'green' : f.solar ? 'solar' : 'mixed'});
          } else alpineHouse(kit, r2, {w: 8 + r2() * 3, d: 9 + r2() * 3, floors: d.kind === 'center' ? 3 : 2 + (r2() < .3 ? 1 : 0), x, z, ry: face, solar: f.solar || r2() < .35, green: f.green && r2() < .7, wood: f.wood || r2() < .2});
          taken.push({x, z, r: 8});
          if (d.features.includes('street_trees') || rand() < .3) out.trees.push({x: (x + p0.x) / 2 - dz * sg * 2, z: (z + p0.z) / 2 + dx * sg * 2, kind: 'leaf', s: 1});
          if (d.features.includes('facade_greening') && rand() < .5) kit.box(1.5, 6, 6, C.green2, x, H(x, z), z, face);
          filled++;
        }
      }
    }
    for (const [id, kit] of fillKits) {
      const m = toMesh(kit); if (!m) continue;
      m.userData.district = districts.find(d => d.id === id);
      root.add(m); out.districtMeshes.push(m);
      const w = toWindows(kit); if (w) root.add(w);
      out.solids.push(...kit.solid);
    }
    for (const s of streets) {
      if (s.approach) continue;
      for (let i = 1; i < s.pts.length; i += 3) {
        const p0 = s.pts[i], p1 = s.pts[Math.min(s.pts.length - 1, i + 1)];
        let dx = p1.x - p0.x, dz = p1.z - p0.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
        const sg = i % 2 ? 1 : -1, x = p0.x - dz * (s.w / 2 + .8) * sg, z = p0.z + dx * (s.w / 2 + .8) * sg;
        if (districtAt(x, z) && !wet(x, z, 1)) out.lamps.push({x, z, y: roadY(x, z) - .4});
      }
    }
    const tr = rng(seed + 99);
    for (let i = 0; i < 9000 && out.trees.length < 9000; i++) {
      const aa = tr() * 6.283, dd = R * 1.1 + Math.sqrt(tr()) * 3400, x = Math.cos(aa) * dd, z = Math.sin(aa) * dd;
      const h = H(x, z), sl = slopeAt(x, z);
      if (!forestAt(x, z, h + T.e0, sl) || wet(x, z, 6) || roadIdx.nearest(x, z).d < 8) continue;
      out.trees.push({x, z, kind: h + T.e0 > 1300 || tr() < .6 ? 'pine' : 'leaf', s: 1.2 + tr() * .8});
    }
    for (let i = 0; i < 70; i++) { // small groves between the houses and in the fields
      const aa = tr() * 6.283, dd = R * .3 + Math.sqrt(tr()) * R * 1.3, gx = Math.cos(aa) * dd, gz = Math.sin(aa) * dd, kind = tr() < .3 ? 'pine' : 'leaf';
      for (let j = 0, n = 3 + (tr() * 6 | 0); j < n; j++) {
        const x = gx + (tr() - .5) * 26, z = gz + (tr() - .5) * 26;
        if (free(x, z, 3, 5) && slopeAt(x, z) < 30) out.trees.push({x, z, kind, s: .9 + tr() * .6});
      }
    }
    // who moves where
    const carRoads = streets.filter(s => !s.carFree), main = streets.filter(st => st.kind === 'main'), walkable = streets.filter(st => st.kind === 'local' || st.carFree);
    const nCars = {none: 0, few: 5, some: 14}[plan.streets.car_level] * (plan.setting.size === 'city' ? 2 : 1);
    for (let i = 0; i < nCars && carRoads.length; i++) out.routes.push({pts: carRoads[i % carRoads.length].pts, kind: 'car', speed: 9, side: 1.6});
    if (plan.streets.e_buses) for (let i = 0; i < 2; i++) out.routes.push({pts: (main[i] || streets[0]).pts, kind: 'bus', speed: 7, side: 1.8});
    if (plan.streets.bike_paths || plan.places.some(p => p.theme === 'mobility')) for (let i = 0; i < 16; i++) {
      const s = streets[(i * 7) % streets.length]; out.routes.push({pts: s.pts, kind: 'bike', speed: 4.5, side: plan.streets.bike_paths && s.kind === 'main' ? s.w / 2 + 1.3 : 1.2});
    }
    for (let i = 0; i < 40; i++) { const s = walkable[i % Math.max(1, walkable.length)] || streets[0]; out.routes.push({pts: s.pts, kind: 'ped', speed: 1.3, side: (rand() < .5 ? -1 : 1) * (s.w / 2 + .3)}); }
    if (tramPath) for (let i = 0; i < 2; i++) out.routes.push({pts: [...tramPath, tramPath[0]], kind: 'tram', speed: 8, side: 0, loop: true, t: i * .5});
  };
  return out;
}
