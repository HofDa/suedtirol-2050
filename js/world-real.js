// The real place around the school: terrain from the province's height models,
// buildings, streets, railways, water and land use from OpenStreetMap, and the
// class's 2050 changes applied to them. Two states: "today" (aerial photo,
// streets as they are) and "2050" (the children's ideas). Used by world-build.js.
import * as THREE from '../vendor/three.js';
import {catalog, inRings, ringArea, ringCentroid, bboxOf, heightAt, unpackSite} from './geo.js';
import {streetLights, thinForest, treePosition} from './streetscape.js';
import {CONIFERS} from './entdecken.js';
import {sampleSmooth} from './terrain.js';
import {C, alpineHouse, Kit} from './prefabs.js';
import {KIND, windowGeometry} from './kit.js';
import {hash, rng, smooth, lerp, noise2, fbm, SegIndex, DIR, SIZE_R, F32, I32, tiles, cutLine, makeRingScanner} from './wutil.js';
import {patch, eraMat, roadMaterial} from './materials.js';

const LAND = ['none', 'residential', 'commercial', 'industrial', 'farmland', 'farmyard', 'meadow', 'orchard', 'vineyard', 'forest', 'grass', 'park', 'garden', 'pitch', 'playground', 'pool',
  'parking', 'square', 'cemetery', 'construction', 'brownfield', 'greenhouse', 'religious', 'education', 'railway', 'scrub', 'rock', 'gravel', 'wetland', 'water', 'hospital', 'flowers'];
const L = Object.fromEntries(LAND.map((k, i) => [k, i]));
const LAND_COLOR = {
  none: '#b0cd92', residential: '#c4d6ab', commercial: '#e1d9c7', industrial: '#d1d2c8', farmland: '#e4ce88', farmyard: '#d2bc9e', meadow: '#a9cf88', orchard: '#86bc80', vineyard: '#b5c77a',
  forest: '#558c79', grass: '#a2ce87', park: '#86c990', garden: '#98cf91', pitch: '#66b692', playground: '#e8ca85', pool: '#68c8d1', parking: '#a9b5b7', square: '#ebdac0',
  cemetery: '#99bfa2', construction: '#d3b493', brownfield: '#bfae99', greenhouse: '#bad3b2', religious: '#ddd0b5', education: '#b6d59f', railway: '#ada99e', scrub: '#8eb495',
  rock: '#a4aeb6', gravel: '#d6c9b8', wetland: '#6cad9b', water: '#53b5ba', hospital: '#b2ceb0', flowers: '#c7d57a',
};
const SEASON_COLOR = {
  autumn: {meadow: '#a7b35e', none: '#a7b35e', orchard: '#a99b4c', vineyard: '#c2994a', forest: '#6c7a3a', grass: '#a9b765', park: '#a3b45f', residential: '#b2b98a', farmland: '#c9b77a', flowers: '#c2a75e'},
  spring: {meadow: '#9fd16a', none: '#9fd16a', grass: '#a4d572', orchard: '#9ccb73', park: '#93cc66', flowers: '#cdd27c'},
};
// width, lift above the ground, colour
const ROAD = {
  motorway: [11, .42, '#798a98'], trunk: [9, .4, '#7b8d9a'], primary: [8, .38, '#81929e'], secondary: [7, .36, '#8698a2'], tertiary: [6.5, .34, '#8a9da7'],
  minor: [5, .32, '#94a6ad'], residential: [5, .32, '#94a6ad'], living: [4.5, .32, '#d6c6ad'], service: [3.2, .3, '#a0adb1'], pedestrian: [5, .3, '#ecd9b8'],
  track: [2.6, .28, '#d4b68e'], foot: [1.6, .27, '#efdfbe'], cycle: [2.2, .29, '#d76f56'],
};
const CAR = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'residential', 'living']);
const MAIN = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary']);
const OCC = {building: 1, road: 2, water: 4, rail: 8, minor: 16};
const BUILT_K = new Set(['center', 'housing', 'mixed', 'school', 'work', 'leisure']);
const FLAT_T = new Set(['park', 'forest', 'protection_forest', 'orchard', 'vineyard', 'meadow', 'flower_strip', 'solar_field', 'agri_pv', 'water_retention', 'rain_garden', 'shade_trees', 'river_restoration', 'bike_park', 'mudflow_barrier', 'community_garden', 'sports_field', 'playground', 'plaza', 'pond', 'swimming_pond', 'skate_park', 'council_circle']);
const STEEP_OK = new Set(['protection_forest', 'mudflow_barrier', 'forest', 'vineyard', 'meadow', 'wind_turbine', 'cable_car', 'custom', 'tree_house']);
// a real building can simply "become" these: no new model, the marker sits on it
const UPGRADE = new Set(['landmark', 'voice', 'school', 'kindergarten', 'library', 'train_station', 'health_center', 'community_center', 'youth_center', 'stage', 'market', 'cafe', 'repair_cafe', 'makerspace', 'coworking', 'multigenerational_house', 'neighbour_help', 'digital_lab']);
const NEAR_ROAD = new Set(['bus_stop', 'bike_station', 'car_sharing', 'cargo_bike_hub', 'cafe', 'repair_cafe', 'market', 'tram_stop', 'idea_wall']);
export const CHANGE_ICON = {car_free: 'walk', tram: 'tram', bike_street: 'bike', tree_avenue: 'avenue', depave_park: 'plant', flower_meadow: 'flower', new_housing: 'homes', solar_roofs: 'solar', green_roofs: 'grass', river_restore: 'waterfall', keep: 'heart'};
const WALLS = ['#fff0d6', '#f4c97f', '#f3bb9c', '#d2e6df', '#fef5e1', '#f2dcc2', '#edae91', '#bbd7c6', '#ffdf9a', '#f6ccab', '#c2dbe3', '#f7d2c5', '#f2ebd6'];
const WALLS_HIST = ['#fff0cf', '#efc184', '#fac791', '#ebd4bc', '#ffe8b6', '#eda580', '#f7cab2'];
const WALLS_WORK = ['#d3d9d4', '#b6cdd6', '#dbd8cb', '#c9dada'];
const ROOFS = ['#bb5949', '#d57153', '#546c7b', '#78848a', '#c66a4d', '#a8483b', '#bd6047'];
const ROOFS_HIST = ['#bd5540', '#a84e40', '#d06a4f', '#a05c4c'];

// Each horizontal band shares its vertex attributes across all columns.
// Bands with the same height use exactly the same local triangle indices.
// Adjacent bands overlap by one vertex row, without copying the source data.
export function terrainTiles(pos, cols, nors, n, block = 56, present = cols) {
  const tiles = [], patterns = new Map(), p = new THREE.Vector3();
  for (let z = 0; z < n - 1; z += block) {
    const rows = Math.min(block, n - 1 - z);
    const start = z * n * 3, end = (z + rows + 1) * n * 3;
    const position = new THREE.BufferAttribute(pos.subarray(start, end), 3);
    const color = new THREE.BufferAttribute(cols.subarray(start, end), 3, true);
    const today = present === cols ? color : new THREE.BufferAttribute(present.subarray(start, end), 3, true);
    const normal = new THREE.BufferAttribute(nors.subarray(start, end), 3, true);
    const Index = position.count <= 65535 ? Uint16Array : Uint32Array;
    for (let x = 0; x < n - 1; x += block) {
      const width = Math.min(block, n - 1 - x), key = rows * n + x;
      let index = patterns.get(key);
      if (!index) {
        const ix = new Index(rows * width * 6);
        let k = 0;
        for (let j = 0; j < rows; j++) for (let i = x; i < x + width; i++) {
          const a = j * n + i, c = a + n + 1;
          ix[k++] = a; ix[k++] = c; ix[k++] = a + 1;
          ix[k++] = a; ix[k++] = a + n; ix[k++] = c;
        }
        index = new THREE.BufferAttribute(ix, 1);
        patterns.set(key, index);
      }
      const g = new THREE.BufferGeometry(), box = new THREE.Box3();
      g.setAttribute('position', position); g.setAttribute('color', color); g.setAttribute('aToday', today); g.setAttribute('normal', normal);
      g.setIndex(index);
      for (let j = z; j <= z + rows; j++) for (let i = x; i <= x + width; i++) {
        const v = (j * n + i) * 3;
        box.expandByPoint(p.set(pos[v], pos[v + 1], pos[v + 2]));
      }
      g.boundingBox = box.expandByScalar(12);
      g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      tiles.push(g);
    }
  }
  return tiles;
}

function flatNormals(pos) {
  const len = pos.length, nor = new Int8Array(len);
  for (let i = 0; i < len; i += 9) {
    const ax = pos[i + 3] - pos[i], ay = pos[i + 4] - pos[i + 1], az = pos[i + 5] - pos[i + 2];
    const bx = pos[i + 6] - pos[i], by = pos[i + 7] - pos[i + 1], bz = pos[i + 8] - pos[i + 2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const l = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    const ix = (nx * l) | 0, iy = (ny * l) | 0, iz = (nz * l) | 0;
    nor[i] = nor[i + 3] = nor[i + 6] = ix; nor[i + 1] = nor[i + 4] = nor[i + 7] = iy; nor[i + 2] = nor[i + 5] = nor[i + 8] = iz;
  }
  return nor;
}

// The building writer emits walls and panels as adjacent triangles. Share
// their diagonal only where colour and flat normal also match. Triangle order
// is the picking table's face order. Compact in the writer's reusable buffers.
export function buildingTile(pos, col) {
  const count = pos.length / 3, nor = flatNormals(pos);
  const box = new THREE.Box3(), point = new THREE.Vector3();
  const Index = count <= 65535 ? Uint16Array : Uint32Array;
  const index = new Index(count);
  const same = (a, b) => pos[a] === pos[b] && pos[a + 1] === pos[b + 1] && pos[a + 2] === pos[b + 2]
    && col[a] === col[b] && col[a + 1] === col[b + 1] && col[a + 2] === col[b + 2]
    && nor[a] === nor[b] && nor[a + 1] === nor[b + 1] && nor[a + 2] === nor[b + 2];
  let written = 0;
  const put = i => {
    const o = written * 3;
    box.expandByPoint(point.fromArray(pos, i));
    if (o !== i) {
      pos[o] = pos[i]; pos[o + 1] = pos[i + 1]; pos[o + 2] = pos[i + 2];
      col[o] = col[i]; col[o + 1] = col[i + 1]; col[o + 2] = col[i + 2];
      nor[o] = nor[i]; nor[o + 1] = nor[i + 1]; nor[o + 2] = nor[i + 2];
    }
    return written++;
  };
  for (let k = 0; k < count; k += 3) {
    const i = k * 3;
    if (k && same(i, index[k - 3] * 3)) {
      // Both windings occur, depending on which side faces outside.
      if (same(i + 3, index[k - 1] * 3)) {
        index[k] = index[k - 3]; index[k + 1] = index[k - 1]; index[k + 2] = put(i + 6);
        continue;
      }
      if (same(i + 6, index[k - 2] * 3)) {
        index[k] = index[k - 3]; index[k + 1] = put(i + 3); index[k + 2] = index[k - 2];
        continue;
      }
    }
    index[k] = put(i); index[k + 1] = put(i + 3); index[k + 2] = put(i + 6);
  }
  const g = new THREE.BufferGeometry(), end = written * 3;
  g.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, end), 3));
  g.setAttribute('color', new THREE.BufferAttribute(col.slice(0, end), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor.slice(0, end), 3, true));
  if (written !== count) {
    const compact = written <= 65535 && Index === Uint32Array ? new Uint16Array(index) : index;
    g.setIndex(new THREE.BufferAttribute(compact, 1));
  }
  g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  return g;
}

export function realGround({plan, site: rawSite, terrain, coarse, seed, root, toMesh, matMain, matWater, matWin, matWinShut, taken, lite}) {
  const site = unpackSite(rawSite);
  const rand = rng(seed + 5);
  const season = plan.setting.season, winter = season === 'winter';
  const R = SIZE_R[plan.setting.size] || 520;
  const cat = catalog(site), byId = new Map(cat.map(o => [o.id, o]));
  const today = new THREE.Group(), future = new THREE.Group();
  today.name = 'today'; future.name = 'future'; today.visible = false;
  root.add(today, future);

  // ---------- heights: 5 m core, 25 m surroundings, 200 m beyond ----------
  const {core, wide} = terrain || {};
  const absAt = (x, z) => {
    const E = site.E + x, N = site.N - z;
    let h = core ? heightAt(core, E, N) : NaN;
    if (Number.isFinite(h)) {
      const m = Math.max(Math.abs(x), Math.abs(z)), k = smooth(site.half - 60, site.half + 80, m);
      if (k > 0 && wide) { const hw = heightAt(wide, E, N); if (Number.isFinite(hw)) h = lerp(h, hw, k); }
      return h;
    }
    h = wide ? heightAt(wide, E, N) : NaN;
    if (Number.isFinite(h)) return h;
    if (coarse) return sampleSmooth(coarse, (E - coarse.west) / coarse.step, (coarse.north - N) / coarse.step);
    return site.e0 || 0;
  };
  const e0 = absAt(0, 0);
  // grid lines: even spacing in the detailed square, growing towards the horizon
  const CH = site.half - 40, ST = lite ? 12 : 10;
  const inner = []; for (let x = -CH; x <= CH + 1e-6; x += ST) inner.push(x);
  const outer = []; for (let s = ST, x = CH; x < 9000;) { s *= 1.12; x = Math.min(9000, x + s); outer.push(x); }
  const AX = [...outer.slice().reverse().map(v => -v), ...inner, ...outer], NX = AX.length;
  const o0Idx = outer.length, invST = 1 / ST, innerMaxIdx = o0Idx + inner.length - 2;
  const G = new Float32Array(NX * NX);
  {
    const cData = core?.data, cW = core?.w || 0, cH = core?.h || 0, cE0 = core?.E0 || 0, cN1 = core?.N1 || 0, cInv = core ? 1 / core.res : 0;
    const wData = wide?.data, wW = wide?.w || 0, wH = wide?.h || 0, wE0 = wide?.E0 || 0, wN1 = wide?.N1 || 0, wInv = wide ? 1 / wide.res : 0;
    const sE = site.E, sN = site.N, hA = site.half - 60, hB = site.half + 80, hInv = 1 / (hB - hA), eFallback = site.e0 || 0;
    const sampleGrid = (data, w, h, E0, N1, inv, E, N) => {
      const fx = (E - E0) * inv, fy = (N1 - N) * inv;
      const i = fx | 0, j = fy | 0;
      if (fx < 0 || fy < 0 || i >= w - 1 || j >= h - 1) return NaN;
      const a = j * w + i, h00 = data[a], h10 = data[a + 1], h01 = data[a + w], h11 = data[a + w + 1];
      if (!(h00 === h00 && h10 === h10 && h01 === h01 && h11 === h11)) return NaN;
      const tx = fx - i, ty = fy - j;
      return (h00 + (h10 - h00) * tx) * (1 - ty) + (h01 + (h11 - h01) * tx) * ty;
    };
    for (let j = 0; j < NX; j++) {
      const z = AX[j], az = z < 0 ? -z : z, N = sN - z, row = j * NX;
      for (let i = 0; i < NX; i++) {
        const x = AX[i], ax = x < 0 ? -x : x, E = sE + x;
        let h = cData ? sampleGrid(cData, cW, cH, cE0, cN1, cInv, E, N) : NaN;
        if (h === h) {
          const m = ax > az ? ax : az;
          if (m > hA && wData) {
            const t = m >= hB ? 1 : (m - hA) * hInv, k = t * t * (3 - 2 * t);
            const hw = sampleGrid(wData, wW, wH, wE0, wN1, wInv, E, N);
            if (hw === hw) h += (hw - h) * k;
          }
        } else {
          h = wData ? sampleGrid(wData, wW, wH, wE0, wN1, wInv, E, N) : NaN;
          if (h !== h) h = coarse ? sampleSmooth(coarse, (E - coarse.west) / coarse.step, (coarse.north - N) / coarse.step) : eFallback;
        }
        G[row + i] = h - e0;
      }
    }
  }
  // O(1) lookup inside the uniform detailed square [-CH, CH], binary search only in outer mountain ring
  const find = v => {
    if (v >= -CH && v < CH) { const k = o0Idx + ((v + CH) * invST | 0); return k <= innerMaxIdx ? k : innerMaxIdx; }
    let lo = 0, hi = NX - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (AX[m] <= v) lo = m; else hi = m; }
    return lo;
  };
  // heights exactly as the terrain mesh shows them, so everything sits on it
  const H = (x, z) => {
    if (x <= AX[0] || z <= AX[0] || x >= AX[NX - 1] || z >= AX[NX - 1]) return absAt(x, z) - e0;
    const i = find(x), j = find(z), fx = (x - AX[i]) / (AX[i + 1] - AX[i]), fz = (z - AX[j]) / (AX[j + 1] - AX[j]);
    const a = j * NX + i, h00 = G[a], h10 = G[a + 1], h01 = G[a + NX], h11 = G[a + NX + 1];
    return fx >= fz ? h00 + (h10 - h00) * fx + (h11 - h10) * fz : h00 + (h11 - h01) * fx + (h01 - h00) * fz;
  };
  const slopeAt = (x, z) => Math.atan(Math.hypot(H(x + 4, z) - H(x - 4, z), H(x, z + 4) - H(x, z - 4)) / 8) * 180 / Math.PI;

  // ---------- rasters: land use and what is occupied ----------
  const RC = 4, RH = site.half, RN = Math.round(2 * RH / RC);
  const land = new Uint8Array(RN * RN), occ = new Uint8Array(RN * RN), bid = new Uint16Array(RN * RN);
  const cellOf = (x, z) => { const i = Math.floor((x + RH) / RC), j = Math.floor((z + RH) / RC); return i < 0 || j < 0 || i >= RN || j >= RN ? -1 : j * RN + i; };
  const scanRings = makeRingScanner(RN, RH, RC);
  const fillRings = (rings, fn) => scanRings(rings, (s, e) => { for (let c = s; c <= e; c++) fn(c); });
  const fillRingsVal = (rings, arr, val) => scanRings(rings, (s, e) => { arr.fill(val, s, e + 1); });
  function stamp(p, half, fn) { // p: flat [x, z, ...] — precompute disk cell offsets once per call
    const rr = Math.ceil(half / RC), lim2 = (half + RC * .35) ** 2, disk = [];
    for (let dj = -rr; dj <= rr; dj++) for (let di = -rr; di <= rr; di++) {
      if ((di * RC) ** 2 + (dj * RC) ** 2 <= lim2) disk.push(di, dj);
    }
    const dLen = disk.length;
    for (let s = 2; s < p.length; s += 2) {
      const ax = p[s - 2], az = p[s - 1], bx = p[s], bz = p[s + 1], Ls = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(Ls / (RC * .75)));
      for (let k = 0; k <= n; k++) {
        const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        const ci = Math.floor((x + RH) / RC), cj = Math.floor((z + RH) / RC);
        for (let q = 0; q < dLen; q += 2) {
          const i = ci + disk[q], j = cj + disk[q + 1];
          if (i >= 0 && j >= 0 && i < RN && j < RN) fn(j * RN + i);
        }
      }
    }
  }
  for (const a of site.areas) fillRingsVal(a.rings, land, L[a.k] ?? 0);
  for (const w of site.water) scanRings(w.rings, (s, e) => { land.fill(L.water, s, e + 1); for (let c = s; c <= e; c++) occ[c] |= OCC.water; });
  const waterAreaCovers = (x, z) => { const c = cellOf(x, z); return c >= 0 && land[c] === L.water; };
  // rivers that are already mapped as an area; asked before the lines below mark themselves as water
  const mappedAsArea = new Set(site.waterways.filter(w => w.k !== 'stream' && resample(w.p, 5).every(p => waterAreaCovers(p.x, p.z))));
  for (const w of site.waterways) {
    const half = w.k === 'river' ? 9 : w.k === 'canal' ? 4 : 1.6;
    stamp(w.p, half, c => { occ[c] |= OCC.water; if (w.k !== 'stream') land[c] = L.water; });
  }
  site.buildings.forEach((b, i) => {
    const id = i + 1;
    scanRings([b.p, ...(b.holes || [])], (s, e) => { bid.fill(id, s, e + 1); for (let c = s; c <= e; c++) occ[c] |= OCC.building; });
  });
  for (const r of site.roads) { const [w] = ROAD[r.c]; const car = CAR.has(r.c); stamp(r.p, w / 2 + (car ? .8 : 0), c => { occ[c] |= car ? OCC.road : OCC.minor; }); }
  for (const r of site.rails) stamp(r.p, 2.6, c => { occ[c] |= OCC.rail; });
  // Historic pedestrian plazas (e.g. Bolzano's Piazza Walther) whose polygon is a multipolygon or network of pedestrian paths:
  // give unmapped/commercial ground beside pedestrian ways warm porphyry square paving instead of meadow grass
  for (const r of site.roads) if (r.c === 'pedestrian') stamp(r.p, 11, c => {
    if ((land[c] === L.none || land[c] === L.commercial || land[c] === L.residential) && !(occ[c] & (OCC.building | OCC.water | OCC.rail))) land[c] = L.square;
  });
  const landAt = (x, z) => { const c = cellOf(x, z); return c < 0 ? -1 : land[c]; };
  const wet = (x, z, pad = 0) => {
    for (const [dx, dz] of [[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad]]) { const c = cellOf(x + dx, z + dz); if (c >= 0 && occ[c] & OCC.water) return true; if (!pad) break; }
    return false;
  };
  // how built-up a place is (precomputed O(1) lookup grid instead of repeated 3x3 scans)
  const BC = 25, BN = Math.ceil(2 * RH / BC), bcount = new Uint16Array(BN * BN), builtMask = new Uint8Array(BN * BN);
  for (let c = 0; c < occ.length; c++) if (occ[c] & OCC.building) { const i = c % RN, j = (c / RN) | 0; bcount[Math.floor(j * RC / BC) * BN + Math.floor(i * RC / BC)]++; }
  for (let j = 0; j < BN; j++) for (let i = 0; i < BN; i++) {
    let n = 0;
    for (let dj = -1; dj <= 1; dj++) { const b = j + dj; if (b < 0 || b >= BN) continue; const row = b * BN; for (let di = -1; di <= 1; di++) { const a = i + di; if (a >= 0 && a < BN) n += bcount[row + a]; } }
    if (n > 5) builtMask[j * BN + i] = 1;
  }
  const invBC = 1 / BC;
  const builtUp = (x, z) => {
    const i = Math.floor((x + RH) * invBC), j = Math.floor((z + RH) * invBC);
    return i >= 0 && j >= 0 && i < BN && j < BN && builtMask[j * BN + i] === 1;
  };

  // ---------- buildings ----------
  const poiByB = new Map();
  for (const p of site.pois || []) {
    let bi = p.b;
    if (bi == null) { const c = cellOf(p.x, p.z); if (c >= 0 && bid[c]) bi = bid[c] - 1; }
    if (bi != null && (!poiByB.has(bi) || ['church', 'castle', 'tower', 'townhall'].includes(p.k))) poiByB.set(bi, p);
  }
  const bld = site.buildings.map((b, i) => {
    const c = ringCentroid(b.p), area = Math.abs(ringArea(b.p));
    let g0 = Infinity; for (let k = 0; k < b.p.length; k += 2) { const h = H(b.p[k], b.p[k + 1]); if (h < g0) g0 = h; }
    const gc = H(c.x, c.z);
    const poi = poiByB.get(i) || null, small = area < 220;
    let isChurch = false, isModernLandmark = false, isHistoric = false, isGreenhouse = false, isCanopy = false, isCivic = false, work = false, cat = 'residential';
    if (b.k !== 'yes' || b.n || poi) {
      const nm = (b.n || poi?.n || '').toLowerCase();
      isChurch = /church|cathedral|chapel/.test(b.k) || poi?.k === 'church' || /\b(dom|kirche|kapelle|chiesa|duomo)\b/.test(nm);
      isModernLandmark = /\b(museion|monumento alla vittoria|siegesdenkmal)\b/.test(nm);
      isHistoric = !isChurch && !isModernLandmark && (/castle|tower|gatehouse/.test(b.k) || ['castle', 'tower', 'city_gate', 'townhall', 'museum'].includes(poi?.k) || /\b(schloss|burg|hofburg|ansitz|rathaus|tor|turm|castel)\b/.test(nm));
      isGreenhouse = b.k === 'greenhouse';
      isCanopy = b.k === 'roof' || b.k === 'carport';
      isCivic = !isChurch && !isHistoric && (isModernLandmark || /school|kindergarten|university|college|hospital|public|civic|train_station/.test(b.k) || ['school', 'kindergarten', 'library', 'station', 'hospital', 'university', 'college'].includes(poi?.k));
      work = !isChurch && !isHistoric && !isCivic && !isGreenhouse && !isCanopy && /industrial|warehouse|commercial|retail|garage|garages|service|hangar|barn|farm_auxiliary/.test(b.k);
      cat = isChurch ? 'church' : isHistoric ? 'historic' : isGreenhouse ? 'greenhouse' : isCanopy ? 'canopy' : isCivic ? 'civic' : work ? 'work' : 'residential';
    }
    let eave, ridge;
    if (b.h) { eave = b.h; ridge = b.r || 0; }
    else if (b.ht) { eave = b.ht * .8; ridge = b.ht * .2; }
    else if (b.lv) { eave = b.lv * 3 + .6; ridge = small ? 2.6 : 1.5; }
    else if (area < 40 || (b.k !== 'yes' && /garage|shed|carport|roof|hut|kiosk|toilets/.test(b.k))) { eave = 3; ridge = .8; }
    else if (isChurch) { eave = 13; ridge = 7; }
    else if (isModernLandmark) { eave = 18; ridge = 0; }
    else if (work) { eave = 8; ridge = 1; }
    else if (area > 400 || b.k === 'apartments' || b.k === 'residential') { eave = 12; ridge = 3; }
    else { eave = 7.5; ridge = 3; }
    if (isModernLandmark) { eave = Math.max(eave, 15); ridge = 0; }
    if (isCanopy) eave = Math.min(eave, 4.2);
    if (isChurch && eave < 7 && area > 120) eave = Math.max(eave, 8.5);
    const noSolar = isChurch || isHistoric || isModernLandmark || isGreenhouse || isCanopy;
    return {i, b, poi, cat, noSolar, cx: c.x, cz: c.z, area, g0, gc, eave: Math.max(2.4, eave), ridge: Math.max(0, ridge), work, top: gc + eave + ridge + (isChurch ? (area > 800 ? 18 : 14) : 0), roof: null};
  });

  // ---------- catalog features ----------
  const roadsAll = site.roads.map((r, i) => {
    const [w, lift] = ROAD[r.c];
    const pts = resample(r.p, 10);
    if (r.b) {
      const y0 = H(pts[0].x, pts[0].z), y1 = H(pts.at(-1).x, pts.at(-1).z); let tot = 0; const cum = [0];
      for (let k = 1; k < pts.length; k++) { tot += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].z - pts[k - 1].z); cum.push(tot); }
      pts.forEach((p, k) => { p.y = Math.max(lerp(y0, y1, tot ? cum[k] / tot : 0), H(p.x, p.z)) + lift + .25; });
    } else pts.forEach(p => { p.y = H(p.x, p.z) + lift; });
    const mid = pts[pts.length >> 1];
    return {i, c: r.c, n: r.n, w, lift, pts, bridge: Boolean(r.b), car: CAR.has(r.c), mx: mid.x, mz: mid.z, f: {}};
  });
  const segOf = new Map(); // per catalog street/water: index for "how far from this street"
  const nearItem = (o, x, z) => {
    if (!segOf.has(o.id)) {
      const idx = new SegIndex(60);
      const lines = o.kind === 'street' ? o.ways.map(i => site.roads[i].p) : o.ways.map(i => site.waterways[i].p);
      for (const p of lines) for (let k = 2; k < p.length; k += 2) idx.add({x: p[k - 2], z: p[k - 1]}, {x: p[k], z: p[k + 1]});
      segOf.set(o.id, idx);
    }
    return segOf.get(o.id).nearest(x, z).d;
  };
  const itemRadius = o => o.kind === 'area' ? Math.min(450, Math.max(25, Math.sqrt(o.m2 / Math.PI))) : o.kind === 'quarter' ? o.r : o.kind === 'landmark' ? 50 : 35;
  const insideItem = (o, x, z, pad = 0) => {
    if (o.kind === 'area') return inRings(site.areas[o.ai].rings, x, z) || (pad > 0 && Math.hypot(x - o.x, z - o.z) < pad);
    if (o.kind === 'street') return nearItem(o, x, z) < 25 + pad;
    if (o.kind === 'water') return nearItem(o, x, z) < 45 + pad;
    return Math.hypot(x - o.x, z - o.z) < itemRadius(o) + pad;
  };
  const roadsIn = o => o.kind === 'street' ? o.ways.map(i => roadsAll[i]) : roadsAll.filter(r => insideItem(o, r.mx, r.mz));
  const buildingsIn = o => o.kind === 'landmark' && o.b != null ? [bld[o.b]] : bld.filter(b => insideItem(o, b.cx, b.cz, o.kind === 'street' ? 15 : 0));
  // a point on the item close to where people would look for it
  const itemPoint = o => {
    if (o.kind === 'street' || o.kind === 'water') {
      const lines = o.kind === 'street' ? o.ways.map(i => site.roads[i].p) : o.ways.map(i => site.waterways[i].p);
      let best = null, bd = Infinity;
      for (const p of lines) for (let k = 0; k < p.length; k += 2) { const d = Math.hypot(p[k] - o.x, p[k + 1] - o.z); if (d < bd) { bd = d; best = {x: p[k], z: p[k + 1]}; } }
      return best || {x: o.x, z: o.z};
    }
    return {x: o.x, z: o.z};
  };

  // ---------- districts ----------
  const centre = cat.centre;
  const districts = plan.districts.map(d => ({...d}));
  const used = {};
  for (const d of districts) {
    const a = d.anchor ? byId.get(d.anchor) : null;
    d.r = Math.max(90, R * {small: .22, medium: .3, large: .4}[d.size] * 1.1);
    if (a) {
      const p = itemPoint(a); d.x = p.x; d.z = p.z; d.item = a;
      if (a.kind === 'area') d.r = Math.max(70, Math.min(500, Math.sqrt(a.m2 / Math.PI) * 1.1));
      if (a.kind === 'quarter') d.r = Math.max(d.r, a.r);
    } else if (d.direction === 'center') { d.x = centre.x; d.z = centre.z; d.r = Math.max(d.r, R * .32); }
    else {
      const v = DIR[d.direction] || [0, 0];
      used[d.direction] = (used[d.direction] || 0) + 1;
      const n = used[d.direction] - 1, rot = n ? (n % 2 ? 1 : -1) * Math.ceil(n / 2) * .5 : 0, ang = Math.atan2(v[1], v[0]) + rot;
      const far = (BUILT_K.has(d.kind) ? .62 : 1.05) * 1.25;
      d.x = centre.x + Math.cos(ang) * R * far; d.z = centre.z + Math.sin(ang) * R * far;
    }
  }
  const centerD = districts.find(d => d.direction === 'center') || districts[0];
  const inDistrict = (d, x, z) => Math.hypot(x - d.x, z - d.z) < d.r;

  // ---------- indexes for placing ----------
  const carIdx = new SegIndex(60);
  for (const r of roadsAll) if (r.car && r.c !== 'motorway') for (let k = 1; k < r.pts.length; k++) carIdx.add(r.pts[k - 1], r.pts[k], r);
  const rivers = site.waterways.filter(w => w.k === 'river' || w.k === 'canal');
  const riverPts = rivers.flatMap(w => resample(w.p, 30));
  function faceRoad(x, z) {
    const n = carIdx.nearest(x, z);
    if (!n.seg || n.d > 80) return Math.atan2(centerD.x - x, centerD.z - z);
    const s = n.seg, px = lerp(s.a.x, s.b.x, n.t), pz = lerp(s.a.z, s.b.z, n.t);
    return Math.atan2(px - x, pz - z);
  }
  // ---------- what changes by 2050 ----------
  const futureTrees = [], futureKit = new Kit((x, z) => H(x, z)); futureKit.fineMode = 'skip';
  const landFuture = land.slice();
  // district features
  for (const d of districts) {
    const has = f => d.features.includes(f);
    for (const r of roadsAll) {
      if (!inDistrict(d, r.mx, r.mz)) continue;
      if (has('car_free') && r.car && !MAIN.has(r.c)) r.f.carFree = 1;
      if (has('bike_lanes') && MAIN.has(r.c) && r.c !== 'motorway') r.f.bike = 1;
      if (has('street_trees') && ['residential', 'tertiary', 'secondary', 'living', 'minor'].includes(r.c)) r.f.trees = 1;
      if (has('flower_strips') && (r.car || r.c === 'pedestrian') && r.c !== 'motorway') r.f.flowers = 1;
      if (has('water_channels') && ['pedestrian', 'living', 'residential'].includes(r.c)) r.f.water = 1;
      if (has('benches') && (r.c === 'pedestrian' || r.c === 'living')) r.f.benches = 1;
    }
    if (has('solar_roofs') || has('green_roofs')) for (const b of bld) if (!b.noSolar && inDistrict(d, b.cx, b.cz) && !b.roof) b.roof = has('green_roofs') && (!has('solar_roofs') || hash(b.i) % 2) ? 'green' : 'solar';
  }
  if (plan.streets.car_free_center) for (const r of roadsAll) if (r.car && !MAIN.has(r.c) && Math.hypot(r.mx - centerD.x, r.mz - centerD.z) < centerD.r * 1.1) r.f.carFree = 1;
  if (plan.streets.bike_paths) for (const r of roadsAll) if ((r.c === 'secondary' || r.c === 'tertiary' || r.c === 'primary') && Math.hypot(r.mx, r.mz) < site.half) r.f.bike = 1;
  // a baseline of solar roofs from the energy mix
  const solarShare = (plan.energy.find(e => e.source === 'solar')?.share || 0) / 100;
  for (const b of bld) if (!b.noSolar && !b.roof && b.area > 60 && rng(hash('sol' + b.i))() < solarShare * .55) b.roof = 'solar';

  // the class's changes to real streets and areas
  const changeOut = [];
  for (const ch of plan.changes || []) {
    const o = byId.get(ch.feature);
    if (!o) continue;
    const roads = roadsIn(o);
    switch (ch.change) {
      case 'car_free': for (const r of roads) if (r.car && (r.c !== 'motorway')) r.f.carFree = 1; break;
      case 'tram': for (const r of roads) if (r.car) r.f.tram = 1; break;
      case 'bike_street': for (const r of roads) if (r.car || r.c === 'pedestrian') r.f.bike = 1; break;
      case 'tree_avenue': for (const r of roads) r.f.trees = 2; break;
      case 'solar_roofs': for (const b of buildingsIn(o)) if (!b.noSolar) b.roof = 'solar'; break;
      case 'green_roofs': for (const b of buildingsIn(o)) if (!b.noSolar) b.roof = b.ridge > 2.5 ? 'solar' : 'green'; break;
      case 'depave_park': case 'flower_meadow': {
        const k = ch.change === 'depave_park' ? L.park : L.flowers, r0 = rng(hash(ch.id));
        if (o.kind === 'area') {
          fillRings(site.areas[o.ai].rings, c => { if (!(occ[c] & OCC.building)) landFuture[c] = k; });
          if (ch.change === 'depave_park') for (const r of roadsAll) if ((r.c === 'service' || r.c === 'track') && inRings(site.areas[o.ai].rings, r.mx, r.mz)) r.f.gone = 1;
        }
        else { const rr = itemRadius(o); for (let c = 0; c < RN * RN; c++) { const x = -RH + (c % RN + .5) * RC, z = -RH + ((c / RN | 0) + .5) * RC; if (Math.abs(x - o.x) < rr && Math.abs(z - o.z) < rr && insideItem(o, x, z) && !(occ[c] & (OCC.building | OCC.road | OCC.water))) landFuture[c] = k; } }
        if (ch.change === 'depave_park') {
          const bb = o.kind === 'area' ? bboxOf(site.areas[o.ai].rings[0]) : {x0: o.x - 60, x1: o.x + 60, z0: o.z - 60, z1: o.z + 60};
          const n = Math.min(160, Math.max(4, ((bb.x1 - bb.x0) * (bb.z1 - bb.z0)) / 180 | 0));
          for (let i = 0; i < n * 3 && futureTrees.length < 4000; i++) {
            const x = lerp(bb.x0, bb.x1, r0()), z = lerp(bb.z0, bb.z1, r0()), c = cellOf(x, z);
            if (c >= 0 && landFuture[c] === L.park && !(occ[c] & (OCC.building | OCC.road)) && r0() < .35) futureTrees.push({x, z, kind: r0() < .2 ? 'big' : 'leaf', s: .8 + r0() * .5});
            else if (c >= 0 && landFuture[c] === L.park && r0() < .04) futureKit.box(1.8, .45, .5, C.wood, x, H(x, z), z, r0() * 3);
          }
        }
        break;
      }
      case 'river_restore': {
        const r0 = rng(hash(ch.id));
        const lines = o.kind === 'water' ? o.ways.map(i => site.waterways[i].p) : site.waterways.filter(w => w.k === 'river' && insideItem(o, w.p[0], w.p[1], 300)).map(w => w.p);
        for (const p of lines) {
          const natural = c => { if (!(occ[c] & (OCC.building | OCC.road | OCC.rail | OCC.water)) && landFuture[c] !== L.water) landFuture[c] = (c * 7) % 5 ? L.gravel : L.wetland; };
          stamp(p, 22, natural);
          const pts = resample(p, 14), bank = {'-1': [], 1: []}; // a wide river: measured from its banks
          for (let k = 1; k < pts.length; k++) {
            const a = pts[k - 1], b = pts[k], dx = b.x - a.x, dz = b.z - a.z, Ls = Math.hypot(dx, dz) || 1;
            for (const sg of [-1, 1]) {
              let e = 4; while (e < 75 && wet(b.x - dz / Ls * e * sg, b.z + dx / Ls * e * sg)) e += 3;
              if (e > 14 && e < 75) bank[sg].push(b.x - dz / Ls * (e + 4) * sg, b.z + dx / Ls * (e + 4) * sg);
              else { if (bank[sg].length > 2) stamp(bank[sg], 16, natural); bank[sg] = []; }
              const off = Math.max(14, e + 3) + r0() * 10, x = b.x - dz / Ls * off * sg, z = b.z + dx / Ls * off * sg, c = cellOf(x, z);
              if (c >= 0 && !(occ[c] & (OCC.building | OCC.road | OCC.rail | OCC.water)) && r0() < .7) futureTrees.push({x, z, kind: 'willow', s: .8 + r0() * .4});
            }
          }
          for (const sg of [-1, 1]) if (bank[sg].length > 2) stamp(bank[sg], 16, natural);
        }
        break;
      }
      case 'new_housing': {
        const r0 = rng(hash(ch.id)), center = itemPoint(o), rad = itemRadius(o);
        let built = 0;
        for (let i = 0; i < 160 && built < 8; i++) {
          const aa = r0() * 6.283, dd = Math.sqrt(r0()) * rad, x = center.x + Math.cos(aa) * dd, z = center.z + Math.sin(aa) * dd;
          if (!insideItem(o, x, z, 20) || !free(x, z, 9, {road: false}) || slopeAt(x, z) > 18) continue;
          alpineHouse(futureKit, r0, {w: 9 + r0() * 3, d: 10 + r0() * 3, floors: 2 + (r0() < .5 ? 1 : 0), x, z, ry: faceRoad(x, z), solar: true, wood: true, green: r0() < .3});
          taken.push({x, z, r: 9}); built++;
        }
        break;
      }
      default: break;
    }
    const p = itemPoint(o);
    changeOut.push({ch, o, x: p.x, z: p.z});
  }
  // a tram on the main streets if wanted but not drawn on a street
  if ((plan.streets.tram || plan.places.some(p => p.type === 'tram_stop')) && !roadsAll.some(r => r.f.tram)) {
    const mains = roadsAll.filter(r => ['primary', 'secondary', 'tertiary'].includes(r.c) && Math.hypot(r.mx - centerD.x, r.mz - centerD.z) < R * 1.6);
    const longest = chainsOf(mains).sort((a, b) => b.len - a.len)[0];
    if (longest) for (const r of longest.roads) r.f.tram = 1;
  }
  for (const r of roadsAll) if (r.f.tram) r.f.carFree = r.f.carFree || 0;

  // is a disc free of buildings, water, rails (and streets)?
  function free(x, z, r, {road = false, minor = true, water = false} = {}) {
    for (const t of taken) if (Math.hypot(t.x - x, t.z - z) < t.r + r) return false;
    if (Math.abs(x) > RH || Math.abs(z) > RH) return true;
    const rr = r * .85, stp = Math.max(RC, rr / 10);
    for (let dz = -rr; dz <= rr; dz += stp) for (let dx = -rr; dx <= rr; dx += stp) {
      if (dx * dx + dz * dz > rr * rr) continue;
      const c = cellOf(x + dx, z + dz); if (c < 0) continue;
      const o = occ[c];
      if (o & (OCC.building | OCC.rail)) return false;
      if (!water && (o & OCC.water)) return false;
      if (!road && (o & OCC.road)) return false;
      if (!minor && (o & OCC.minor)) return false;
    }
    return true;
  }
  const PREFER = {parking: 18, brownfield: 25, construction: 16, meadow: 10, farmland: 9, grass: 10, square: 5, industrial: 6, commercial: 3, residential: 5, park: 2, garden: 0, education: 6, pitch: -6,
    orchard: 1, vineyard: -8, forest: -14, cemetery: -40, religious: -20, water: -99, none: 3, playground: -10, pool: -30, railway: 4, farmyard: 4, scrub: 2, rock: -10, gravel: 0, wetland: -20, greenhouse: 4, hospital: -5, flowers: 0};
  const landScore = (p, x, z) => {
    const k = LAND[landAt(x, z)] || 'none';
    let s = PREFER[k] ?? 0;
    if ((p.type === 'solar_field' || p.type === 'agri_pv') && (k === 'farmland' || k === 'orchard' || k === 'meadow')) s += 12;
    if ((p.type === 'orchard' || p.type === 'vineyard' || p.type === 'farm') && (k === 'orchard' || k === 'vineyard' || k === 'farmland' || k === 'meadow')) s += 20;
    if ((p.type === 'forest' || p.type === 'protection_forest') && k === 'forest') s += 20;
    if ((p.type === 'sports_field' || p.type === 'playground' || p.type === 'skate_park') && (k === 'pitch' || k === 'playground')) s += 14;
    return s;
  };
  const roadDist = (x, z) => carIdx.nearest(x, z).d;
  const pickBest = (cands, score) => { let best = null, bs = -Infinity; for (const c of cands) { const s = score(c); if (s > bs) { bs = s; best = c; } } return best; };
  const onItem = (o, r) => { // a random point on a street or river of the item
    const lines = o.kind === 'street' ? o.ways.map(i => site.roads[i].p) : o.ways.map(i => site.waterways[i].p);
    const p = lines[(r() * lines.length) | 0], k = ((r() * (p.length / 2 - 1)) | 0) * 2;
    const ax = p[k], az = p[k + 1], bx = p[k + 2] ?? ax, bz = p[k + 3] ?? az, t = r(), dx = bx - ax, dz = bz - az, Ls = Math.hypot(dx, dz) || 1;
    return {x: lerp(ax, bx, t), z: lerp(az, bz, t), nx: -dz / Ls, nz: dx / Ls};
  };
  const tramStops = [];

  function spot(p, d, foot, copy) {
    const r = rng(hash(p.id + ':' + copy));
    const flat = FLAT_T.has(p.type);
    const maxSlope = STEEP_OK.has(p.type) ? 38 : flat ? 20 : 16;
    const a = p.anchor ? byId.get(p.anchor) : null;
    // flat things on a pedestrian street or square may cover it; floating things may hover over the river
    const onStreet = a?.kind === 'street' && flat, overWater = a?.kind === 'water' && p.type === 'custom' && ['floating_island', 'bridge', 'sphere'].includes(p.shape);
    const ok = (x, z, f = foot) => slopeAt(x, z) < maxSlope && free(x, z, f, {road: p.type === 'wildlife_bridge' || onStreet, minor: true, water: overWater});
    if (a && copy === 0 && a.kind === 'landmark') {
      const b = a.b != null ? bld[a.b] : null;
      if (UPGRADE.has(p.type)) return {x: b ? b.cx : a.x, z: b ? b.cz : a.z, upgrade: true, top: b ? b.top : H(a.x, a.z) + 6, foot: b ? Math.sqrt(b.area) * .7 : p.type === 'voice' ? 3 : 15, tree: a.label === 'protected tree'};
      if (b && !flat && !['church', 'castle', 'townhall', 'museum', 'tower', 'city_gate', 'monument', 'ruins', 'station'].includes(a.poi)) return {x: b.cx, z: b.cz, ry: faceRoad(b.cx, b.cz), replace: [b.i]};
    }
    if (p.type === 'wind_turbine') {
      const cands = [];
      for (let i = 0; i < 300; i++) { const aa = r() * 6.283, dd = R * 1.4 + Math.sqrt(r()) * 3600, x = centerD.x + Math.cos(aa) * dd, z = centerD.z + Math.sin(aa) * dd; cands.push({x, z}); }
      const c = pickBest(cands.filter(c => slopeAt(c.x, c.z) < 26 && free(c.x, c.z, foot * 2.5) && !builtUp(c.x, c.z)), c => H(c.x, c.z) - Math.hypot(c.x - centerD.x, c.z - centerD.z) * .08 + (H(c.x, c.z) - Math.min(H(c.x + 80, c.z), H(c.x - 80, c.z), H(c.x, c.z + 80), H(c.x, c.z - 80))) * 1.5);
      if (c) return c;
    }
    if ((p.type === 'hydro_plant' || p.type === 'river_restoration' || p.type === 'swimming_pond') && (riverPts.length || a?.kind === 'water')) {
      const pts = a?.kind === 'water' ? a.ways.flatMap(i => resample(site.waterways[i].p, 25)) : riverPts;
      const cands = [];
      for (let k = 1; k < pts.length; k++) {
        const q = pts[k], o = pts[k - 1], dx = q.x - o.x, dz = q.z - o.z, Ls = Math.hypot(dx, dz) || 1;
        // beside the water, measured from the bank and not from the middle of the river
        for (const sg of [-1, 1]) { let e = 4; while (e < 60 && wet(q.x - dz / Ls * e * sg, q.z + dx / Ls * e * sg)) e += 3; const off = p.type === 'swimming_pond' ? e + foot * 1.02 + 3 : 12 + foot * .9; cands.push({x: q.x - dz / Ls * off * sg, z: q.z + dx / Ls * off * sg}); }
      }
      const ref = a ? itemPoint(a) : d;
      const c = pickBest(cands.filter(c => ok(c.x, c.z)), c => -Math.hypot(c.x - ref.x, c.z - ref.z) - r() * 40 - slopeAt(c.x, c.z) * 6);
      if (c) return {...c, ry: faceRoad(c.x, c.z)};
    }
    if ((p.type === 'protection_forest' || p.type === 'mudflow_barrier') && !a) {
      const cands = [];
      for (let i = 0; i < 300; i++) { const aa = r() * 6.283, dd = R * .8 + Math.sqrt(r()) * R * 3, x = centerD.x + Math.cos(aa) * dd, z = centerD.z + Math.sin(aa) * dd; cands.push({x, z}); }
      const c = pickBest(cands.filter(c => slopeAt(c.x, c.z) > 14 && free(c.x, c.z, foot) && !builtUp(c.x, c.z)), c => -Math.hypot(c.x - d.x, c.z - d.z) * .6 - (landAt(c.x, c.z) === L.forest ? 0 : 60));
      if (c) return c;
    }
    if (p.type === 'tram_stop') {
      const tramRoads = roadsAll.filter(q => q.f.tram);
      if (tramRoads.length) {
        const cands = tramRoads.flatMap(q => q.pts.filter((_, k) => k % 3 === 1).map((pt, k) => { const nx = q.pts[Math.min(q.pts.length - 1, k * 3 + 2)]; return {x: pt.x, z: pt.z, q, nx}; }));
        const c = pickBest(cands, c => -Math.hypot(c.x - d.x, c.z - d.z) + Math.min(200, ...tramStops.map(s => Math.hypot(s.x - c.x, s.z - c.z)), 200) * 2);
        if (c) {
          const dx = c.nx.x - c.x, dz = c.nx.z - c.z, Ls = Math.hypot(dx, dz) || 1, off = c.q.w / 2 + 2.5;
          const at = {x: c.x - dz / Ls * off, z: c.z + dx / Ls * off, ry: Math.atan2(dx, dz) + Math.PI / 2};
          tramStops.push(at); return at;
        }
      }
    }
    if (p.type === 'wildlife_bridge') {
      // a straight stretch of a fast road, away from junctions and houses
      const own = a?.kind === 'street' ? new Set(a.ways) : null;
      let fast = roadsAll.filter(q => (q.c === 'motorway' || q.c === 'trunk' || q.c === 'primary') && !q.bridge);
      if (own && fast.some(q => own.has(q.i))) fast = fast.filter(q => own.has(q.i));
      else if (own) fast = roadsAll.filter(q => own.has(q.i) && !q.bridge);
      const busy = (x, z) => { const c = cellOf(x, z); return c >= 0 && (occ[c] & (OCC.building | OCC.rail | OCC.road | OCC.minor | OCC.water)); };
      const cands = [];
      for (const q of fast) for (let k = 4; k < q.pts.length - 4; k++) {
        const pt = q.pts[k], nx = q.pts[k + 3], pv = q.pts[k - 3], dx = nx.x - pv.x, dz = nx.z - pv.z, L = Math.hypot(dx, dz) || 1;
        const ux = dx / L, uz = dz / L; let hits = 0;
        for (const off of [20, 28, 36, 44]) for (const sg of [-1, 1]) for (const al of [-14, 0, 14]) if (busy(pt.x - uz * off * sg + ux * al, pt.z + ux * off * sg + uz * al)) hits++;
        const bend = Math.abs(Math.atan2(nx.x - pt.x, nx.z - pt.z) - Math.atan2(pt.x - pv.x, pt.z - pv.z)) % 6.283;
        if (!taken.some(t => Math.hypot(t.x - pt.x, t.z - pt.z) < t.r + 25)) cands.push({pt, ux, uz, hits, bend: Math.min(bend, 6.283 - bend)});
      }
      const c = pickBest(cands, c => -c.hits * 60 - c.bend * 300 - (builtUp(c.pt.x, c.pt.z) ? 300 : 0) - Math.hypot(c.pt.x - d.x, c.pt.z - d.z) * .15 + (landAt(c.pt.x, c.pt.z) === L.forest ? 80 : 0) + r() * 20);
      if (c) {
        // centre the arch on the whole road band (both carriageways)
        const nx = -c.uz, nz = c.ux, road = o => { const cc = cellOf(c.pt.x + nx * o, c.pt.z + nz * o); return cc >= 0 && occ[cc] & OCC.road; };
        let lo = 0, hi = 0, gap = 0;
        for (let o = 2.5; o <= 30; o += 2.5) { if (road(o)) { hi = o; gap = 0; } else if ((gap += 2.5) > 10) break; }
        gap = 0;
        for (let o = -2.5; o >= -30; o -= 2.5) { if (road(o)) { lo = o; gap = 0; } else if ((gap += 2.5) > 10) break; }
        const m = (lo + hi) / 2;
        return {x: c.pt.x + nx * m, z: c.pt.z + nz * m, ry: Math.atan2(c.ux, c.uz) + Math.PI / 2, onRoad: true};
      }
    }
    // anchored: inside the area or along the street, else around the point; otherwise in the district
    const ref = a ? itemPoint(a) : {x: d.x, z: d.z}, rad = a ? itemRadius(a) : d.r;
    const area = a?.kind === 'area' ? site.areas[a.ai] : null, bb = area ? bboxOf(area.rings[0]) : null;
    const nearRoad = NEAR_ROAD.has(p.type);
    for (let grow = 1; grow <= 4.01; grow += .75) {
      const cands = [];
      for (let i = 0; i < 110; i++) {
        if (area && grow === 1) { const x = lerp(bb.x0, bb.x1, r()), z = lerp(bb.z0, bb.z1, r()); if (inRings(area.rings, x, z)) cands.push({x, z}); continue; }
        if ((a?.kind === 'street' || a?.kind === 'water') && grow < 3) {
          const q = onItem(a, r), sg = r() < .5 ? 1 : -1, off = overWater ? r() * 4 : onStreet ? r() * foot * .3 * grow : (a.kind === 'water' ? 14 : 6) + foot * (.6 + r() * grow * .6);
          cands.push({x: q.x + q.nx * off * sg, z: q.z + q.nz * off * sg, across: Math.atan2(-q.nz, q.nx)}); continue;
        }
        const aa = r() * 6.283, dd = Math.sqrt(r()) * rad * grow; cands.push({x: ref.x + Math.cos(aa) * dd, z: ref.z + Math.sin(aa) * dd});
      }
      const good = cands.filter(c => ok(c.x, c.z));
      if (good.length) {
        const c = pickBest(good, c => -Math.hypot(c.x - ref.x, c.z - ref.z) / rad * (a ? 40 : 18) + landScore(p, c.x, c.z) - slopeAt(c.x, c.z) * 1.5 - (nearRoad ? Math.min(60, roadDist(c.x, c.z)) * 1.5 : 0) + r() * 3);
        return {...c, ry: overWater && p.shape === 'bridge' && c.across !== undefined ? c.across : faceRoad(c.x, c.z)}; // an invented bridge spans the river
      }
    }
    // nothing free: replace the fewest, smallest buildings
    if (!flat || foot < 25) {
      let best = null, bs = Infinity;
      for (let i = 0; i < 80; i++) {
        const aa = r() * 6.283, dd = Math.sqrt(r()) * rad * 1.5, x = ref.x + Math.cos(aa) * dd, z = ref.z + Math.sin(aa) * dd;
        if (wet(x, z, foot * .5) || slopeAt(x, z) > maxSlope) continue;
        const ids = new Set(), rr = foot * .8;
        for (let dz = -rr; dz <= rr; dz += RC) for (let dx = -rr; dx <= rr; dx += RC) { if (dx * dx + dz * dz > rr * rr) continue; const c = cellOf(x + dx, z + dz); if (c >= 0 && bid[c]) ids.add(bid[c] - 1); }
        let cost = 0; for (const k of ids) cost += bld[k].area * (bld[k].b.n ? 20 : 1) + (bld[k].eave > 14 ? 3000 : 0);
        if ([...ids].some(k => replacedSoFar.has(k))) cost *= .3;
        for (const t of taken) if (Math.hypot(t.x - x, t.z - z) < t.r + foot) cost += 1e6;
        if (cost < bs) { bs = cost; best = {x, z, replace: [...ids]}; }
      }
      if (best) { best.ry = faceRoad(best.x, best.z); return best; }
    }
    return {x: ref.x + (r() - .5) * rad, z: ref.z + (r() - .5) * rad, ry: faceRoad(ref.x, ref.z)};
  }
  const replacedSoFar = new Set();

  // first view: between the school and the real town centre, whatever the plan's districts say.
  // If hardly any idea is there and another part of the village has more than twice as many, start in that part.
  function firstView() {
    const v = cat.centre.name && Math.hypot(cat.centre.x, cat.centre.z) < 1500 ? {x: cat.centre.x * .6, z: cat.centre.z * .6} : {x: 0, z: 0};
    const at = [...plan.places.map(p => p.anchor), ...(plan.changes || []).map(c => c.feature)].map(id => byId.get(id)).filter(Boolean).map(itemPoint);
    const around = q => at.filter(p => Math.hypot(p.x - q.x, p.z - q.z) < 600), here = around(v).length;
    if (at.length < 6 || here > at.length * .3) return v;
    const best = at.map(around).reduce((a, b) => b.length > a.length ? b : a), mean = k => best.reduce((n, p) => n + p[k], 0) / best.length;
    return best.length > here * 2 ? {x: mean('x'), z: mean('z')} : v;
  }

  // ---------- after the places are set: build everything ----------
  const out = {
    H, R, e0, real: true, slopeAt, wet, districts, centerD, spot, today, future, lake: null, river: riverPts.length ? riverPts : null,
    roadY: (x, z) => H(x, z) + .35, districtMeshes: [], solids: [], lamps: [], trees: [], futureTrees, bushes: [], routes: [],
    school: {x: 0, z: 0, name: site.school?.n || null}, changes: changeOut, catalog: cat,
    view: firstView(),
    // the height of the ridge over this point, for a clear line of sight
    roofAt: (x, z) => { const c = cellOf(x, z), i = c >= 0 ? bid[c] - 1 : -1; return i >= 0 && (occ[c] & OCC.building) && !replacedSoFar.has(i) ? bld[i].g0 + bld[i].eave + bld[i].ridge : -Infinity; },
    solidAt: (x, z) => { const c = cellOf(x, z); return c >= 0 && (occ[c] & OCC.building) && !replacedSoFar.has(bid[c] - 1); },
  };
  // makes the ground level under a place (a pond, a pitch), with soft edges; rivers keep their bed
  out.flatten = (x, z, r) => {
    const i0 = find(x - r - 14), i1 = find(x + r + 14) + 1, j0 = find(z - r - 14), j1 = find(z + r + 14) + 1; let s = 0, n = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot(AX[i] - x, AX[j] - z) < r) { s += G[j * NX + i]; n++; }
    if (!n) return; const y = s / n;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(AX[i] - x, AX[j] - z), c = cellOf(AX[i], AX[j]); if (d > r + 14 || (c >= 0 && land[c] === L.water)) continue; const k = 1 - Math.max(0, Math.min(1, (d - r - 2) / 12)); G[j * NX + i] = lerp(G[j * NX + i], y, k * k * (3 - 2 * k)); }
    for (const B of bld) if (Math.hypot(B.cx - x, B.cz - z) < r + 60) for (let k = 0; k < B.b.p.length; k += 2) B.g0 = Math.min(B.g0, H(B.b.p[k], B.b.p[k + 1]));
  };
  out.onTrack = (x, z) => { const c = cellOf(x, z); return c >= 0 && (occ[c] & (OCC.rail | OCC.road)) !== 0; };
  out.noteReplaced = ids => ids.forEach(i => replacedSoFar.add(i));
  // height of a bridge deck you could be standing on, or -Infinity
  const deck = new SegIndex(40);
  for (const r of roadsAll) if (r.bridge) for (let i = 1; i < r.pts.length; i++) if (r.pts[i].y !== undefined) deck.add(r.pts[i - 1], r.pts[i], r.w);
  out.deckAt = (x, z) => { const n = deck.nearest(x, z); return n.seg && n.d < n.seg.data / 2 + .3 ? lerp(n.seg.a.y ?? -1e9, n.seg.b.y ?? -1e9, n.t) + .05 : -Infinity; };
  // where a change's marker goes: on its street or area, away from other markers
  out.changePoint = (c, avoid) => {
    const o = c.o, r0 = rng(hash(c.ch.id + 'm')), cands = [{x: c.x, z: c.z}];
    for (let i = 0; i < 40; i++) {
      if (o.kind === 'area') { const bb = bboxOf(site.areas[o.ai].rings[0]), x = lerp(bb.x0, bb.x1, r0()), z = lerp(bb.z0, bb.z1, r0()); if (inRings(site.areas[o.ai].rings, x, z)) cands.push({x, z}); }
      else if (o.kind === 'street' || o.kind === 'water') { const q = onItem(o, r0); if (Math.hypot(q.x - c.x, q.z - c.z) < 300) cands.push({x: q.x, z: q.z}); }
    }
    return pickBest(cands, p => Math.min(60, ...avoid.map(a => Math.hypot(a.x - p.x, a.z - p.z))) - Math.hypot(p.x - c.x, p.z - c.z) * .08);
  };

  out.afterPlaces = () => {
    const replaced = replacedSoFar;
    // --- terrain mesh (analytic heightfield normals + Uint8 RGB / Int8 normal packed buffers: ~2x smaller GPU upload) ---
    const pos = new Float32Array(NX * NX * 3), cols = new Uint8Array(NX * NX * 3), nors = new Int8Array(NX * NX * 3), cc = new THREE.Color(), bankC = new THREE.Color('#c6beaa');
    // Never paint a proposed park over today's parking area, even offline.
    const present = new Uint8Array(cols.length);
    const nz = noise2(seed + 3), forestN = noise2(seed + 11);
    const colorOf = k => (SEASON_COLOR[season]?.[k]) || LAND_COLOR[k] || LAND_COLOR.none;
    const landRgb = new Float32Array(LAND.length * 3), landBankable = new Uint8Array(LAND.length), landWinterKeep = new Uint8Array(LAND.length);
    for (let li = 0; li < LAND.length; li++) {
      const k = LAND[li];
      cc.set(colorOf(k));
      landRgb[li * 3] = cc.r; landRgb[li * 3 + 1] = cc.g; landRgb[li * 3 + 2] = cc.b;
      landBankable[li] = !['parking', 'square', 'industrial', 'commercial'].includes(k) ? 1 : 0;
      landWinterKeep[li] = ['water', 'pool', 'parking', 'square'].includes(k) ? 1 : 0;
    }
    const rgbOf = hex => { cc.set(hex); return [cc.r, cc.g, cc.b]; };
    const C_SNOW_IN = rgbOf('#eef2f5'), C_SNOW_OUT = rgbOf('#f4f7fa'), C_PEAK = rgbOf('#f2f4f6'), C_ROCK_STEEP = rgbOf('#8397ac'), C_ROCK_HI = rgbOf('#acb9c3'), C_ALP = rgbOf('#b8c5a3'), C_FOR_AUT = rgbOf('#bf9a58'), C_FOR = rgbOf('#558979');
    const C_MEAD = rgbOf(colorOf('meadow')), C_GRASS = rgbOf(colorOf('grass')), C_ROCK_IN = rgbOf(colorOf('rock'));
    const br = bankC.r, bg = bankC.g, bb = bankC.b;
    const bankProximity = (ci, cj) => {
      if (ci < 2 || cj < 2 || ci >= RN - 2 || cj >= RN - 2) return 0;
      const o0 = cj * RN + ci;
      if ((occ[o0 - 1] | occ[o0 + 1] | occ[o0 - RN] | occ[o0 + RN]) & OCC.water) return 1;
      if ((occ[o0 - 2] | occ[o0 + 2] | occ[o0 - RN * 2] | occ[o0 + RN * 2] | occ[o0 - RN - 1] | occ[o0 - RN + 1] | occ[o0 + RN - 1] | occ[o0 + RN + 1]) & OCC.water) return .55;
      return 0;
    };
    const invRC = 1 / RC, snowLine = 2750 - (season === 'spring' ? 250 : 0);
    // Squared tan thresholds avoid 230k Math.atan + Math.hypot calls in terrain loop
    const TAN8_2 = 0.0197517, TAN38_2 = 0.610408, TAN42_2 = 0.810727, TAN50_2 = 1.420277;
    for (let j = 0; j < NX; j++) {
      const z = AX[j], j0 = j > 0 ? j - 1 : 0, j1 = j < NX - 1 ? j + 1 : NX - 1, dz = AX[j1] - AX[j0] || 1;
      const cj = Math.floor((z + RH) * invRC), jOk = cj >= 0 && cj < RN, row = j * NX, row0 = j0 * NX, row1 = j1 * NX;
      for (let i = 0; i < NX; i++) {
        const v = row + i, v3 = v * 3, x = AX[i], h = G[v], abs = h + e0;
        pos[v3] = x; pos[v3 + 1] = h; pos[v3 + 2] = z;
        const i0 = i > 0 ? i - 1 : 0, i1 = i < NX - 1 ? i + 1 : NX - 1, dx = AX[i1] - AX[i0] || 1;
        const gx = (G[row + i1] - G[row + i0]) / dx, gz = (G[row1 + i] - G[row0 + i]) / dz;
        const sl2 = gx * gx + gz * gz, nl = 127 / Math.sqrt(sl2 + 1);
        nors[v3] = (-gx * nl) | 0; nors[v3 + 1] = nl | 0; nors[v3 + 2] = (-gz * nl) | 0;
        const nn = fbm(nz, x * .00625, z * .00625, 2);
        let r, g, b, bank = 0, previous = -1;
        const ci = jOk ? Math.floor((x + RH) * invRC) : -1;
        if (ci >= 0 && ci < RN) {
          const c = cj * RN + ci, li = landFuture[c];
          if (land[c] !== li) previous = land[c];
          if (winter && !landWinterKeep[li]) { r = C_SNOW_IN[0]; g = C_SNOW_IN[1]; b = C_SNOW_IN[2]; }
          else if (li === 0 && sl2 > TAN38_2) { r = C_ROCK_IN[0]; g = C_ROCK_IN[1]; b = C_ROCK_IN[2]; }
          else { r = landRgb[li * 3]; g = landRgb[li * 3 + 1]; b = landRgb[li * 3 + 2]; }
          if (!winter && landBankable[li] && !(occ[c] & (OCC.building | OCC.road))) bank = bankProximity(ci, cj);
        } else if (winter && abs > e0 - 200) { r = C_SNOW_OUT[0]; g = C_SNOW_OUT[1]; b = C_SNOW_OUT[2]; }
        else if (abs > snowLine && sl2 < TAN50_2) { r = C_PEAK[0]; g = C_PEAK[1]; b = C_PEAK[2]; }
        else if (abs > 2200 || sl2 > TAN42_2) { const C0 = sl2 > TAN50_2 ? C_ROCK_STEEP : C_ROCK_HI; r = C0[0]; g = C0[1]; b = C0[2]; }
        else if (abs > 2000) { r = C_ALP[0]; g = C_ALP[1]; b = C_ALP[2]; }
        else if (abs > 750 && sl2 > TAN8_2 && fbm(forestN, x * .0025, z * .0025, 3) > -.15) { const C0 = season === 'autumn' && nn > .2 ? C_FOR_AUT : C_FOR; r = C0[0]; g = C0[1]; b = C0[2]; }
        else { const C0 = nn > .25 ? C_MEAD : C_GRASS; r = C0[0]; g = C0[1]; b = C0[2]; }
        if (bank > 0) { const bk = bank * .68; r += (br - r) * bk; g += (bg - g) * bk; b += (bb - b) * bk; }
        cols[v3] = Math.round(r * 255); cols[v3 + 1] = Math.round(g * 255); cols[v3 + 2] = Math.round(b * 255);
        if (previous < 0) {
          present[v3] = cols[v3]; present[v3 + 1] = cols[v3 + 1]; present[v3 + 2] = cols[v3 + 2];
        } else {
          const snow = winter && !landWinterKeep[previous];
          const rock = previous === L.none && sl2 > TAN38_2;
          for (let k = 0; k < 3; k++) {
            const value = snow ? C_SNOW_IN[k] : rock ? C_ROCK_IN[k] : landRgb[previous * 3 + k];
            present[v3 + k] = Math.round(value * 255);
          }
        }
      }
    }
    const tmat = photoMaterial(), terrainG = new THREE.Group(); terrainG.name = 'terrain'; root.add(terrainG);
    for (const g of terrainTiles(pos, cols, nors, NX, 56, present)) {
      const q = new THREE.Mesh(g, tmat); q.receiveShadow = true; terrainG.add(q);
    }
    out.setOrtho = o => { const u = tmat.userData.u; out.hasPhoto = true; if (o.core) { u.uCore.value = o.core.tex; u.uCoreBox.value.set(...o.core.box); u.uHasCore.value = 1; } if (o.wide) { u.uWide.value = o.wide.tex; u.uWideBox.value.set(...o.wide.box); u.uHasWide.value = 1; } };

    // --- water ---
    const waterMat = matWater;
    {
      const v = [];
      for (const w of site.water) for (const tri of triangulate(w.rings)) for (let [a, b, c] of subdivide(tri, 28)) {
        if ((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x) > 0) [b, c] = [c, b];
        for (const q of [a, b, c]) v.push(q.x, H(q.x, q.z) + .35, q.z);
      }
      const rib = {v: [], c: [], ii: []};
      for (const w of site.waterways) {
        const width = w.k === 'river' ? 18 : w.k === 'canal' ? 7 : 2.6;
        if (mappedAsArea.has(w)) continue;
        const pts = resample(w.p, 5);
        addRibbon(rib, pts, width, '#3f97c2', 0, .3, false);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.concat(faceUp(rib)), 3)); g.computeVertexNormals();
      root.add(new THREE.Mesh(g, waterMat));
    }

    // --- buildings: emit one 400 m tile at a time, starting in the centre
    // so the historic district gets windows first in dense cities. ---
    const setTileBounds = (g, T) => {
      const b = new THREE.Box3(new THREE.Vector3(T.x0, T.y0, T.z0), new THREE.Vector3(T.x1, T.y1, T.z1));
      g.boundingBox = b;
      g.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
    };
    const winFar = [];
    const solidTiles = (A, parent, mat, size = 400, shadow = true) => {
      for (const T of tiles(A, size)) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(T.pos, 3));
        g.setAttribute('color', new THREE.BufferAttribute(T.col, 3));
        g.setAttribute('normal', new THREE.BufferAttribute(flatNormals(T.pos), 3, true));
        setTileBounds(g, T);
        const m = new THREE.Mesh(g, mat);
        m.castShadow = shadow; m.receiveShadow = true;
        parent.add(m);
      }
    };
    const addWindows = (pos, parent, mat) => {
      const m = new THREE.Mesh(windowGeometry(pos), mat);
      parent.add(m); winFar.push(m);
    };
    out.buildingMesh = new THREE.Group(); out.buildingMesh.name = 'buildings'; root.add(out.buildingMesh);
    {
      const TSIZE = 400, invT = 1 / TSIZE, buckets = new Map();
      for (let i = 0; i < bld.length; i++) {
        const B = bld[i], gx = Math.floor(B.cx * invT), gz = Math.floor(B.cz * invT), key = (gx << 12) + gz;
        let bk = buckets.get(key);
        if (!bk) buckets.set(key, bk = {d2: (gx + .5) * (gx + .5) + (gz + .5) * (gz + .5), list: []});
        bk.list.push(B);
      }
      const sortedBuckets = [...buckets.values()].sort((a, b) => a.d2 - b.d2);
      const kept = {pos: new F32(262144), col: new F32(262144), tri: new I32(32768)};
      const gone = {pos: new F32(16384), col: new F32(16384)}, roofs = {pos: new F32(32768), col: new F32(32768)};
      const wPlain = new F32(65536), wShut = new F32(65536), goneWin = new F32(8192);
      const lim = lite ? 700 : 950, maxWin = lite ? 18000 : 48000;
      const matGone = eraMat(matMain, 'today', 90), matRoofs = eraMat(matMain, 'future', 90), matGoneWin = eraMat(matWin, 'today', 90);
      let totalWins = 0;
      const emitSolid = (A, parent, mat, shadow) => {
        if (!A.pos.length) return;
        const g = buildingTile(A.pos.a.subarray(0, A.pos.length), A.col.a.subarray(0, A.col.length));
        const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true;
        if (A.tri?.length) m.userData.buildings = A.tri.a.slice(0, A.tri.length);
        parent.add(m);
      };
      const emitWin = (buf, parent, mat) => {
        if (buf.length) addWindows(buf.a.slice(0, buf.length), parent, mat);
      };
      for (const bk of sortedBuckets) {
        kept.pos.length = kept.col.length = kept.tri.length = 0;
        gone.pos.length = gone.col.length = roofs.pos.length = roofs.col.length = 0;
        wPlain.length = wShut.length = goneWin.length = 0;
        for (const B of bk.list) {
          const isGone = replaced.has(B.i), A = isGone ? gone : kept, before = A.pos.length, dist = Math.hypot(B.cx, B.cz);
          const wantWin = dist < lim && totalWins < maxWin;
          const wBefore = wPlain.length + wShut.length;
          buildingGeometry(A, B, wantWin ? (isGone ? goneWin : wPlain) : null, wantWin ? (isGone ? goneWin : wShut) : null, isGone ? null : roofs, dist);
          if (!isGone) {
            kept.tri.fillCount(B.i, (A.pos.length - before) / 9);
            totalWins += (wPlain.length + wShut.length - wBefore) / 12;
          }
        }
        emitSolid(kept, out.buildingMesh, matMain, true);
        emitSolid(gone, today, matGone, true);
        emitSolid(roofs, future, matRoofs, false);
        emitWin(wPlain, root, matWin);
        emitWin(wShut, root, matWinShut);
        emitWin(goneWin, today, matGoneWin);
      }
    }
    out.lod = (cam, detail) => { for (const m of winFar) { const b = m.geometry.boundingSphere; m.visible = cam.distanceTo(b.center) - b.radius < 1300 * detail; } };
    out.pickBuilding = hit => { const i = hit.object.userData.buildings?.[hit.faceIndex]; if (i == null) return null; const B = bld[i]; return {name: B.b.n || null, kind: B.b.k, x: B.cx, z: B.cz, district: districts.find(d => inDistrict(d, B.cx, B.cz)) || null}; };

    // --- streets, railways & 3D bridges: unchanged ones shared, changed ones per era ---
    const mkRib = cap => ({v: new F32(cap), c: new F32(cap), ii: new I32(cap)});
    const shared = mkRib(131072), now = mkRib(32768), then = mkRib(32768);
    const bridges = {pos: new F32(8192), col: new F32(8192)}, brook = mkRib(4096), own = taken.filter(t => t.own);
    const order = r => ROAD[r.c][1];
    for (const r of [...roadsAll].sort((a, b) => order(a) - order(b))) {
      const col = winter && r.car ? '#8b9096' : ROAD[r.c][2];
      const minor = !MAIN.has(r.c) && !r.f.tram && !r.bridge, parts = minor ? cutLine(r.pts, own, .86) : [r.pts], cut = parts.length !== 1 || parts[0] !== r.pts;
      if (cut) r.f.cut = own.some(t => t.wet && r.pts.some(p => Math.hypot(p.x - t.x, p.z - t.z) < t.r * .8)) ? 2 : 1;
      const changed = r.f.carFree || r.f.tram || r.f.bike || r.f.flowers || r.f.water || r.f.gone || cut;
      const edged = r.c !== 'track' && r.c !== 'motorway' && r.c !== 'trunk';
      addRibbon(changed ? now : shared, r.pts, r.w, col, 0, 0, r.bridge, 0, edged);
      if (r.bridge && r.pts.length >= 2) addBridge(bridges, r.pts, r.w, r.c === 'foot' || r.c === 'cycle' ? 'wood' : 'stone');
      if (r.f.gone) continue;
      if (MAIN.has(r.c) && r.c !== 'motorway' && !r.bridge) addRibbon(changed ? now : shared, r.pts, .22, '#e8e8e0', 0, .04, r.bridge, r.w);
      if (!changed) continue;
      for (const q of parts) addRibbon(then, q, r.w, r.f.carFree ? (winter ? '#e9e4da' : C.paving) : col, 0, 0, r.bridge, 0, edged);
      if (r.f.tram) { addRibbon(then, r.pts, 2.8, '#8a8f8a', 0, .05, r.bridge, r.w); addRibbon(then, r.pts, .2, '#555a5e', -.72, .1, r.bridge, r.w); addRibbon(then, r.pts, .2, '#555a5e', .72, .1, r.bridge, r.w); }
      if (r.f.bike) for (const q of parts) addRibbon(then, q, 1.8, '#d76f56', r.w / 2 - 1.1, .05, r.bridge, r.w, true);
      if (r.f.flowers) for (const q of parts) addRibbon(then, q, 1.2, '#d98bb0', -r.w / 2 + .7, .05, r.bridge, r.w);
      // a narrow brook in a stone bed along the edge, as in many old Alpine towns; not across squares
      if (r.f.water && !r.bridge && r.w > 2.4) for (const q of cutLine(r.pts, taken, .9)) {
        let run = []; const flush = () => { if (run.length > 2) { addRibbon(then, run, 1.0, '#a39c90', r.w / 2 - .62, .05, false, r.w); addRibbon(brook, run, .46, C.water, r.w / 2 - .62, .13, false, r.w); } run = []; };
        for (const p of q) { const c = cellOf(p.x, p.z); if (c >= 0 && (land[c] === L.square || occ[c] & OCC.building)) flush(); else run.push(p); } flush();
      }
    }
    for (const r of site.rails) {
      const pts = resample(r.p, 10);
      if (r.b) { const y0 = H(pts[0].x, pts[0].z), y1 = H(pts.at(-1).x, pts.at(-1).z); pts.forEach((p, k) => { p.y = Math.max(lerp(y0, y1, k / (pts.length - 1)), H(p.x, p.z)) + .7; }); addBridge(bridges, pts, 4.2, 'steel'); }
      addRibbon(shared, pts, 3.4, '#948d80', 0, .3, r.b);
      addRibbon(shared, pts, .18, '#555a5e', -.72, .42, r.b); addRibbon(shared, pts, .18, '#555a5e', .72, .42, r.b);
    }
    solidTiles(bridges, root, matMain, 400);
    const ribMat = roadMaterial();
    // Expand the indexed strips straight into their final tiles. Each triangle
    // still gets its own normal, including on slopes and at bridge approaches.
    const ribMesh = (rib, parent, mat) => {
      if (rib.ii.length) solidTiles({pos: rib.v, col: rib.c, index: rib.ii}, parent, mat, 400, false);
    };
    { const bc = brook.c.a || brook.c; for (let i = 2; i < brook.c.length; i += 3) bc[i] += 8; } ribMesh(brook, future, eraMat(matMain, 'future', 90)); // + 8: water, see KIND
    ribMesh(shared, root, ribMat); ribMesh(now, today, eraMat(ribMat, 'today', 4)); ribMesh(then, future, eraMat(ribMat, 'future', 4));

    // street trees, benches along changed streets
    for (const r of roadsAll) {
      if (!r.f.trees && !r.f.benches) continue;
      const r0 = rng(hash('t' + r.i));
      for (let k = 1; k < r.pts.length; k++) {
        const a = r.pts[k - 1], b = r.pts[k], dx = b.x - a.x, dz = b.z - a.z, Ls = Math.sqrt(dx * dx + dz * dz) || 1;
        const pts2 = r.f.trees === 2 && Ls > 7 ? [{x: (a.x + b.x) * .5, z: (a.z + b.z) * .5}, b] : [b];
        for (const pt of pts2) for (const sg of [-1, 1]) {
          const off = r.w / 2 + 1.8, x = pt.x - dz / Ls * off * sg, z = pt.z + dx / Ls * off * sg, c = cellOf(x, z);
          if (c >= 0 && occ[c] & (OCC.building | OCC.water | OCC.rail)) continue;
          if (r.f.trees && r0() < .8) futureTrees.push({x, z, kind: 'leaf', s: .75 + r0() * .3});
          else if (r.f.benches && r0() < .3) futureKit.box(1.8, .45, .5, C.wood, x, H(x, z), z, Math.atan2(dx, dz));
        }
      }
    }
    solidTiles(futureKit, future, eraMat(matMain, 'future', 90), 400);
    for (const tile of tiles({pos: futureKit.win.concat(futureKit.winDark)}, 400, 4)) {
      addWindows(tile.pos, future, eraMat(matWin, 'future', 90));
    }

    // --- trees that are there today (single combined scan + orchard pass + fast 2-sample mountain slope) ---
    const trees = out.trees, tr = rng(seed + 99), maxT = lite ? 14000 : 32000;
    for (let i = 0; i < site.trees.length; i += 2) trees.push({x: site.trees[i], z: site.trees[i + 1], kind: 'leaf', s: .9 + tr() * .4});
    const noPlant = OCC.building | OCC.water | OCC.rail;
    const occTreeMask = noPlant | OCC.road | OCC.minor;
    function openVerge(x, z, clearance) {
      const c = cellOf(x, z);
      if (c < 0 || occ[c] & noPlant) return false;
      // Use exact widths where the detailed street index exists. Beyond it
      // the four-metre raster covers minor paths as well as motor traffic.
      if (Math.max(Math.abs(x), Math.abs(z)) < doorLim - 12) return allIdx.nearest(x, z, true).d >= clearance;
      return !(occ[c] & (OCC.road | OCC.minor)) && carIdx.nearest(x, z, true).d >= clearance;
    }
    // the protected trees stand out: large, with room around them (a list may put one a few steps off, onto a roof)
    const grand = [];
    for (const s of site.spots || []) if (s.k === 'tree') {
      const at = treePosition(s, (x, z) => openVerge(x, z, 1.65) && !grand.some(g => Math.hypot(g.x - x, g.z - z) < 3));
      if (at) grand.push({...at, kind: CONIFERS.has(s.sp) ? 'pine' : 'big', species: s.sp, s: 1.75, grand: true});
    }
    const roomy = (x, z) => !grand.some(g => Math.abs(g.x - x) < 9 && Math.abs(g.z - z) < 9);
    if (grand.length) { const keep = trees.filter(q => roomy(q.x, q.z)); trees.length = 0; for (const q of keep) trees.push(q); trees.push(...grand); }
    const stepF = lite ? 13 : 9.5, woods = [];
    for (let z = -RH + stepF / 2; z < RH && trees.length < maxT; z += stepF) for (let x = -RH + stepF / 2; x < RH && trees.length < maxT; x += stepF) {
      const px = x + (tr() - .5) * stepF * .8, pz = z + (tr() - .5) * stepF * .8, c = cellOf(px, pz);
      if (c < 0 || (occ[c] & occTreeMask) || (grand.length && !roomy(px, pz))) continue;
      const k = land[c];
      if (k === L.forest) woods.push({x: px, z: pz, kind: H(px, pz) + e0 > 1100 || tr() < .45 ? 'pine' : 'leaf', s: 1.1 + tr() * .7});
      else if ((k === L.park || k === L.cemetery || k === L.garden) && tr() < .24) trees.push({x: px, z: pz, kind: tr() < .3 ? 'big' : 'leaf', s: .8 + tr() * .5});
      else if ((k === L.residential || k === L.none) && tr() < .085 && builtUp(px, pz)) trees.push({x: px, z: pz, kind: tr() < .25 ? 'pine' : 'leaf', s: .7 + tr() * .4});
      else if (k === L.scrub && tr() < .18) trees.push({x: px, z: pz, kind: 'leaf', s: .6 + tr() * .3});
    }
    const oLim = lite ? 600 : 900, oStep = lite ? 9 : 6;
    for (let z = -oLim + oStep / 2; z < oLim && trees.length < maxT; z += oStep) for (let x = -oLim + oStep / 2; x < oLim && trees.length < maxT; x += oStep) {
      if (x * x + z * z > oLim * oLim) continue;
      const px = x + (tr() - .5) * oStep * .8, pz = z + (tr() - .5) * oStep * .8, c = cellOf(px, pz);
      if (c >= 0 && !(occ[c] & occTreeMask) && land[c] === L.orchard) trees.push({x: px, z: pz, kind: 'fruit', s: .8 + tr() * .2});
    }
    for (const t of thinForest(woods, maxT - trees.length)) trees.push(t);
    // the mountains around (2-sample gradient + 2-octave treeline noise)
    const TAN8_2M = 0.01975, TAN42_2M = 0.8107;
    for (let i = 0; i < (lite ? 4000 : 9000); i++) {
      const aa = tr() * 6.283, dd = RH * 1.02 + Math.sqrt(tr()) * 4200, x = Math.cos(aa) * dd, z = Math.sin(aa) * dd, h = H(x, z), abs = h + e0;
      if (abs <= 750 || abs >= 2050) continue;
      const gx = (H(x + 6, z) - h) / 6, gz = (H(x, z + 6) - h) / 6, sl2 = gx * gx + gz * gz;
      if (sl2 <= TAN8_2M || sl2 >= TAN42_2M || fbm(forestN, x * .0025, z * .0025, 2) <= -.15) continue;
      trees.push({x, z, kind: abs > 1300 || tr() < .6 ? 'pine' : 'leaf', s: 1.2 + tr() * .8});
    }
    // no trees where a 2050 idea stands (flat typed arrays reused for bushes too)
    const tn = taken.length, tx = new Float32Array(tn), tz = new Float32Array(tn), tr1 = new Float32Array(tn), tr2 = new Float32Array(tn), trB = new Float32Array(tn);
    for (let i = 0; i < tn; i++) { tx[i] = taken[i].x; tz[i] = taken[i].z; const r = taken[i].r * .9, rb = taken[i].r * .75; tr1[i] = r; tr2[i] = r * r; trB[i] = rb * rb; }
    {
      const keep = futureTrees.filter(t => !taken.some(q => q.own && Math.hypot(q.x - t.x, q.z - t.z) < q.r * .9));
      futureTrees.length = 0; futureTrees.push(...keep);
      const keptTrees = [];
      for (let i = 0; i < trees.length; i++) {
        const t = trees[i], x = t.x, z = t.z; let blocked = false;
        if (!t.grand) for (let j = 0; j < tn; j++) { const dx = tx[j] - x; if (dx > tr1[j] || dx < -tr1[j]) continue; const dz = tz[j] - z; if (dz > tr1[j] || dz < -tr1[j]) continue; if (dx * dx + dz * dz < tr2[j]) { blocked = true; break; } }
        if (!blocked) keptTrees.push(t);
      }
      out.trees = keptTrees;
    }

    // --- lush bushes & flowering shrubs along parks, gardens, riverbanks & plazas ---
    const maxB = lite ? 1200 : 2800, bLim = lite ? 900 : 1200, bLim2 = bLim * bLim;
    for (let z = -bLim + 8; z < bLim && out.bushes.length < maxB; z += 11) {
      for (let x = -bLim + 8; x < bLim && out.bushes.length < maxB; x += 11) {
        if (x * x + z * z > bLim2) continue;
        const px = x + (tr() - .5) * 9, pz = z + (tr() - .5) * 9, c = cellOf(px, pz);
        if (c < 0 || occ[c] & occTreeMask) continue;
        const k = landFuture[c], thick = nz(px / 38, pz / 38);
        const ok = ((k === L.park || k === L.garden || k === L.flowers) && thick > .22 && tr() < .8)
          || ((k === L.residential || k === L.education) && builtUp(px, pz) && tr() < (thick > .1 ? .3 : .08))
          || (k === L.wetland && tr() < .45);
        if (!ok) continue;
        let blocked = false;
        for (let j = 0; j < tn; j++) { const dx = tx[j] - px; if (dx > tr1[j] || dx < -tr1[j]) continue; const dz = tz[j] - pz; if (dz > tr1[j] || dz < -tr1[j]) continue; if (dx * dx + dz * dz < trB[j]) { blocked = true; break; } }
        if (!blocked) out.bushes.push({x: px, z: pz, s: .7 + tr() * .85, flower: (k === L.flowers || k === L.park || k === L.garden) && tr() < .32});
      }
    }

    // --- lazy close-up grass builder: only allocates the 422k mask + 64k height texture when camera descends < 42 m ---
    out.grass = () => {
      const grassKind = new Uint8Array(LAND.length);
      for (const k of ['none', 'residential', 'grass', 'park', 'garden', 'orchard', 'cemetery', 'education', 'hospital', 'religious', 'scrub']) grassKind[L[k]] = 1;
      for (const k of ['meadow', 'flowers', 'wetland']) grassKind[L[k]] = 2;
      const mask = new Uint8Array(RN * RN);
      for (let c = 0; c < mask.length; c++) if (!occ[c]) {
        const kf = grassKind[landFuture[c]];
        if (kf) mask[c] = grassKind[land[c]] ? kf + 4 : kf;
      }
      for (const t of taken) if (!t.soft) { const q = Math.ceil(t.r / RC), ci = Math.floor((t.x + RH) / RC), cj = Math.floor((t.z + RH) / RC); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (i * i + j * j <= q * q && ci + i >= 0 && cj + j >= 0 && ci + i < RN && cj + j < RN) mask[(cj + j) * RN + ci + i] = 0; }
      const N = inner.length, o0 = outer.length, hs = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) hs[j * N + i] = G[(j + o0) * NX + i + o0];
      return {heights: hs, n: N, step: ST, half: CH, mask, maskN: RN, maskHalf: RH, season};
    };

    out.lamps = streetLights(roadsAll, (x, z) =>
      builtUp(x, z) && roomy(x, z) && openVerge(x, z, .6), H, lite ? 900 : 2200);

    // --- who moves where ---
    const chains = list => chainsOf(list).filter(c => c.len > 80);
    const R_ = out.routes;
    const carsToday = chains(roadsAll.filter(r => r.car && r.c !== 'living'));
    const carsFuture = chains(roadsAll.filter(r => r.car && r.c !== 'living' && !r.f.carFree && !r.f.tram));
    const peds = chains(roadsAll.filter(r => r.f.cut !== 2 && (!r.car && r.c !== 'track' && r.c !== 'service' || r.f.carFree || r.c === 'living')));
    const bikes = chains(roadsAll.filter(r => r.f.cut !== 2 && (r.c === 'cycle' || r.f.bike || r.c === 'residential')));
    const near = c => Math.hypot(c.pts[c.pts.length >> 1].x, c.pts[c.pts.length >> 1].z);
    const pickN = (list, n, r0) => { const s = [...list].sort((a, b) => near(a) - near(b)).slice(0, Math.max(n * 2, 30)); return Array.from({length: Math.min(n, s.length ? n : 0)}, (_, i) => s[(i * 7 + (r0() * 3 | 0)) % s.length]); };
    const r0 = rng(seed + 7);
    for (const c of pickN(carsToday, lite ? 35 : 70, r0)) R_.push({pts: c.pts, kind: 'car', era: 'today', speed: c.main ? 11 : 8, side: c.w / 4 + .3});
    const nCars = ({none: 0, few: 14, some: 34}[plan.streets.car_level] || 0) * (lite ? .5 : 1);
    for (const c of pickN(carsFuture, nCars, r0)) R_.push({pts: c.pts, kind: 'car', era: 'future', speed: 8, side: c.w / 4 + .3});
    for (const c of pickN(peds, lite ? 40 : 80, r0)) R_.push({pts: c.pts, kind: 'ped', era: 'both', speed: 1.3, side: (r0() < .5 ? -1 : 1) * Math.min(2, c.w / 2)});
    const nB = plan.streets.bike_paths || plan.places.some(p => p.theme === 'mobility') ? 26 : 8;
    for (const c of pickN(bikes, nB, r0)) R_.push({pts: c.pts, kind: 'bike', era: 'future', speed: 4.5, side: c.w / 2 - 1});
    if (plan.streets.e_buses) for (const c of pickN(carsFuture.filter(c => c.main && c.len > 300), 3, r0)) R_.push({pts: c.pts, kind: 'bus', era: 'future', speed: 7, side: c.w / 4 + .3});
    for (const c of chains(roadsAll.filter(r => r.f.tram)).filter(c => c.len > 150).slice(0, 4)) for (let i = 0; i < 2; i++) R_.push({pts: c.pts, kind: 'tram', era: 'future', speed: 8, side: 0, t: i * .5});
  };

  // the ground: land-use colours with meadow stripes, flowers and rock in 2050,
  // the aerial photo today, and a bright edge where one turns into the other
  function photoMaterial() {
    const m = groundMaterial(winter, site.half);
    out.setEra = era => { const t = era === 'today'; today.visible = t; future.visible = !t; };
    out.showBoth = () => { today.visible = future.visible = true; };
    return m;
  }

  // helper primitives writing directly into {pos, col} (supports fast F32 buffers and plain Arrays)
  const tri = (T, p, q, s, c) => {
    if (T.pos.p9) { T.pos.p9(p[0], p[1], p[2], q[0], q[1], q[2], s[0], s[1], s[2]); T.col.p9(c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b); }
    else { T.pos.push(p[0], p[1], p[2], q[0], q[1], q[2], s[0], s[1], s[2]); T.col.push(c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b); }
  };
  const triV = (T, p, q, s, cp, cq, cs) => {
    if (T.pos.p9) { T.pos.p9(p[0], p[1], p[2], q[0], q[1], q[2], s[0], s[1], s[2]); T.col.p9(cp.r, cp.g, cp.b, cq.r, cq.g, cq.b, cs.r, cs.g, cs.b); }
    else { T.pos.push(p[0], p[1], p[2], q[0], q[1], q[2], s[0], s[1], s[2]); T.col.push(cp.r, cp.g, cp.b, cq.r, cq.g, cq.b, cs.r, cs.g, cs.b); }
  };
  const wallBand = (T, x1, z1, x2, z2, ya, yb, cBot, cTop) => {
    if (T.pos.p18) {
      T.pos.p18(x1, ya, z1, x2, ya, z2, x2, yb, z2, x1, ya, z1, x2, yb, z2, x1, yb, z1);
      T.col.p18(cBot.r, cBot.g, cBot.b, cBot.r, cBot.g, cBot.b, cTop.r, cTop.g, cTop.b, cBot.r, cBot.g, cBot.b, cTop.r, cTop.g, cTop.b, cTop.r, cTop.g, cTop.b);
    } else {
      T.pos.push(x1, ya, z1, x2, ya, z2, x2, yb, z2, x1, ya, z1, x2, yb, z2, x1, yb, z1);
      T.col.push(cBot.r, cBot.g, cBot.b, cBot.r, cBot.g, cBot.b, cTop.r, cTop.g, cTop.b, cBot.r, cBot.g, cBot.b, cTop.r, cTop.g, cTop.b, cTop.r, cTop.g, cTop.b);
    }
  };
  const up = (T, p, q, s, c) => { const cr = (q[0] - p[0]) * (s[2] - p[2]) - (q[2] - p[2]) * (s[0] - p[0]); if (cr > 0) tri(T, p, s, q, c); else tri(T, p, q, s, c); };
  const out3 = (T, p, q, s, c, cx, cy, cz) => {
    const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = s[0] - p[0], vy = s[1] - p[1], vz = s[2] - p[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz2 = ux * vy - uy * vx;
    const mx = (p[0] + q[0] + s[0]) / 3 - cx, my = (p[1] + q[1] + s[1]) / 3 - cy, mz = (p[2] + q[2] + s[2]) / 3 - cz;
    if (nx * mx + ny * my + nz2 * mz < 0) tri(T, p, s, q, c); else tri(T, p, q, s, c);
  };
  const quadOut = (T, a, b, c, d, col, cx, cy, cz) => { out3(T, a, b, c, col, cx, cy, cz); out3(T, a, c, d, col, cx, cy, cz); };
  // oriented box centered at (cx, y0..y0+h, cz) with unit axis (ux, uz)
  function addOBox(T, cx, y0, cz, ux, uz, hw, h, hd, col) {
    const vx = -uz, vz = ux, P = (s, t, y) => [cx + ux * s * hw + vx * t * hd, y, cz + uz * s * hw + vz * t * hd];
    const b1 = P(-1, -1, y0), b2 = P(1, -1, y0), b3 = P(1, 1, y0), b4 = P(-1, 1, y0);
    const t1 = P(-1, -1, y0 + h), t2 = P(1, -1, y0 + h), t3 = P(1, 1, y0 + h), t4 = P(-1, 1, y0 + h);
    const my = y0 + h * .5;
    quadOut(T, b1, b2, t2, t1, col, cx, my, cz); quadOut(T, b2, b3, t3, t2, col, cx, my, cz);
    quadOut(T, b3, b4, t4, t3, col, cx, my, cz); quadOut(T, b4, b1, t1, t4, col, cx, my, cz);
    quadOut(T, t1, t2, t3, t4, col, cx, my, cz);
  }
  // tapered n-sided frustum/spire centered at (cx, y0..y0+h, cz)
  function addFrustum(T, cx, y0, cz, r0, r1, h, seg, col, ang0 = 0) {
    const my = y0 + h * .5;
    for (let i = 0; i < seg; i++) {
      const a0 = ang0 + i / seg * Math.PI * 2, a1 = ang0 + (i + 1) / seg * Math.PI * 2;
      const p0 = [cx + Math.cos(a0) * r0, y0, cz + Math.sin(a0) * r0], p1 = [cx + Math.cos(a1) * r0, y0, cz + Math.sin(a1) * r0];
      if (r1 < .02) {
        out3(T, p0, p1, [cx, y0 + h, cz], col, cx, my, cz);
      } else {
        const q0 = [cx + Math.cos(a0) * r1, y0 + h, cz + Math.sin(a0) * r1], q1 = [cx + Math.cos(a1) * r1, y0 + h, cz + Math.sin(a1) * r1];
        quadOut(T, p0, p1, q1, q0, col, cx, my, cz);
      }
    }
  }
  // South Tyrolean bell tower (baroque onion dome or steep alpine octagonal spire)
  function addChurchTower(T, tx, base, cz, ux, uz, w, shaftH, style, wallCol, trimCol, domeCol, goldCol, darkCol) {
    const hw = w * .5;
    addOBox(T, tx, base, cz, ux, uz, hw, shaftH, hw, wallCol);
    // cornice bands along the shaft
    addOBox(T, tx, base + shaftH * .68, cz, ux, uz, hw + .22, .35, hw + .22, trimCol);
    addOBox(T, tx, base + shaftH - .3, cz, ux, uz, hw + .35, .5, hw + .35, trimCol);
    // arched belfry openings on all 4 sides
    const by = base + shaftH - 3.6, vx = -uz, vz = ux;
    for (const [ax, az] of [[ux, uz], [-ux, -uz], [vx, vz], [-vx, -vz]]) {
      const px = tx + ax * (hw + .04), pz = cz + az * (hw + .04);
      addOBox(T, px, by, pz, ax, az, .12, 2.3, Math.min(.75, hw * .36), darkCol);
    }
    const ty = base + shaftH + .2;
    if (style === 'onion') {
      // baroque South Tyrolean Zwiebelturm (e.g. Brixen Dom)
      addFrustum(T, tx, ty, cz, hw * 1.15, hw * 1.28, 1.5, 8, domeCol, Math.PI / 8);
      addFrustum(T, tx, ty + 1.5, cz, hw * 1.28, hw * .55, 2.6, 8, domeCol, Math.PI / 8);
      addFrustum(T, tx, ty + 4.1, cz, hw * .55, hw * .72, 1.8, 8, trimCol, Math.PI / 8); // lantern
      addFrustum(T, tx, ty + 5.9, cz, hw * .76, hw * .48, 1.2, 8, domeCol, Math.PI / 8);
      addFrustum(T, tx, ty + 7.1, cz, hw * .48, 0, 2.8, 8, domeCol, Math.PI / 8);
      addFrustum(T, tx, ty + 9.7, cz, .22, .08, 1.2, 6, goldCol);
    } else if (style === 'gothic') {
      // late-Gothic South Tyrolean pierced sandstone spire (e.g. Bozen Dom Maria Himmelfahrt)
      const spireH = Math.max(20, w * 3.1);
      addOBox(T, tx, ty - .3, cz, ux, uz, hw + .45, .7, hw + .45, trimCol);
      for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) {
        const px = tx + (ux * s1 + vx * s2) * hw * .92, pz = cz + (uz * s1 + vz * s2) * hw * .92;
        addFrustum(T, px, ty + .2, pz, .68, .48, 4.6, 6, trimCol);
        addFrustum(T, px, ty + 4.8, pz, .55, 0, 3.8, 6, domeCol);
      }
      addFrustum(T, tx, ty + .2, cz, hw * .96, hw * .82, 4.5, 8, trimCol, Math.PI / 8);
      addFrustum(T, tx, ty + 4.7, cz, hw * .84, 0, spireH, 8, domeCol, Math.PI / 8);
      addFrustum(T, tx, ty + 4.5 + spireH, cz, .26, .07, 1.8, 6, goldCol);
    } else {
      // tall pointed South Tyrolean octagonal spire (Spitzhelm)
      addFrustum(T, tx, ty, cz, hw * 1.18, hw * .88, 1.6, 8, domeCol, Math.PI / 8);
      addFrustum(T, tx, ty + 1.6, cz, hw * .88, 0, Math.max(8, w * 2.4), 8, domeCol, Math.PI / 8);
      addFrustum(T, tx, ty + 1.6 + Math.max(8, w * 2.4) - .3, cz, .2, .06, 1.1, 6, goldCol);
    }
  }

  // a free-standing bell tower, like Brixen's White Tower
  function bellTower(A, B) {
    const q = minRect(B.b.p), white = new THREE.Color('#f7f3ea'), trim = new THREE.Color('#d9d0bf'), slate = new THREE.Color('#5d6a6c'), gold = new THREE.Color('#e6bd4e'), dark = new THREE.Color('#2b3036');
    const w = Math.min(9, (q.a + q.b)), base = B.g0 - 1.2, shaft = Math.max(24, (B.b.h || 16) + (B.b.r || 14)) + 1.2;
    addChurchTower(A, q.cx, base, q.cz, q.ux, q.uz, w, shaft, 'spire', white, trim, slate, gold, dark);
    const vx = -q.uz, vz = q.ux; // four corner turrets around the spire
    for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) { const x = q.cx + (q.ux * s1 + vx * s2) * w * .46, z = q.cz + (q.uz * s1 + vz * s2) * w * .46; addFrustum(A, x, base + shaft - 1.6, z, .85, .85, 2.6, 6, white); addFrustum(A, x, base + shaft + 1, z, 1.05, 0, 4.2, 6, slate); }
  }
  // the show side of a cathedral between its towers: steps, portal, pilasters, big window, gable
  function frontage(A, x, z, nx, nz, hw, g, top, ridge, {trimCol, wall, doorCol, glassCol, goldCol}) {
    const tx = -nz, tz = nx, h = top - g, at = (t, n) => [x + tx * t + nx * n, z + tz * t + nz * n], box = (t, n, y, w, hh, d, c) => { const [px, pz] = at(t, n); addOBox(A, px, y, pz, tx, tz, w, hh, d, c); };
    box(0, .1, g - 1, hw, h + 1, .6, wall);
    for (let i = 0; i < 3; i++) box(0, 2.4 - i * .7, g - .4, hw * .72 - i * .5, .6 + i * .22, 1.6 - i * .2, trimCol);
    for (const t of [-1, -.42, .42, 1]) { box(t * (hw - .5), .8, g, .5, h - 1, .35, trimCol); box(t * (hw - .5), .85, top - 1.6, .75, .5, .5, trimCol); }
    box(0, .85, g + h * .56, hw, .5, .5, trimCol); box(0, .95, top - 1.1, hw + .3, .9, .7, trimCol);
    box(0, .9, g + .5, 2.5, 6.4, .5, trimCol); box(0, 1.2, g + .6, 1.7, 5.2, .4, doorCol); box(0, 1.5, g + .6, .08, 5.2, .2, trimCol); box(0, 1.1, g + 6.9, 3, .5, .8, trimCol);
    for (const sg of [-1, 1]) { box(sg * hw * .7, .85, g + .5, 1.2, 4.2, .4, trimCol); box(sg * hw * .7, 1.05, g + .6, .85, 3.6, .35, doorCol); }
    box(0, .85, g + h * .60, 1.9, h * .27, .4, trimCol); box(0, 1.05, g + h * .615, 1.5, h * .24, .35, glassCol); box(0, 1.3, g + h * .615, .09, h * .24, .2, trimCol); box(0, 1.3, g + h * .72, 1.5, .16, .2, trimCol);
    const P = (t, y, n) => { const [px, pz] = at(t, n); return [px, y, pz]; }, y1 = top + Math.min(ridge + 1.2, hw * 1.05);
    tri(A, P(-hw, top - .3, 1), P(hw, top - .3, 1), P(0, y1, 1), wall); tri(A, P(hw, top - .3, 1), P(-hw, top - .3, 1), P(0, y1, 1), wall);
    for (const sg of [-1, 1]) for (let i = 0; i < 6; i++) { const k = i / 6, k2 = (i + 1) / 6; box(sg * hw * (1 - (k + k2) / 2), 1, lerp(top, y1, (k + k2) / 2) - .6, hw / 11, .7, .6, trimCol); }
    box(0, 1, y1, .12, 2.6, .12, goldCol); box(0, 1, y1 + 1.6, .7, .22, .12, goldCol);
  }

  // walls, roof and windows of one real building
  // one window quad, corners in the order the window shader expects
  const pane = (T, ax, az, bx, bz, y0, y1) => {
    T.p9(ax, y1, az, ax, y0, az, bx, y1, bz);
    T.p3(bx, y0, bz);
  };
  // the same with room for the painted surround around it (drawn by the shader, see windowMaterial)
  const pane2 = (T, ax, az, bx, bz, y0, y1) => { const dx = (bx - ax) * .0952, dz = (bz - az) * .0952, h = y1 - y0; pane(T, ax - dx, az - dz, bx + dx, bz + dz, y0 - h * .0682, y1 + h * .0682); };
  const colorCache = new Map();
  const cachedCol = c => { let q = colorCache.get(c); if (!q) colorCache.set(c, q = new THREE.Color(c)); return q; };
  const plainCol = c => { const k = c + '|2'; let q = colorCache.get(k); if (!q) { q = new THREE.Color(c); q.b += 2; colorCache.set(k, q); } return q; };
  const kindCol = (c, kd) => { const k = c + '|' + kd; let q = colorCache.get(k); if (!q) { q = new THREE.Color(c); q.b += kd; colorCache.set(k, q); } return q; };
  const DOORS = ['#6b4327', '#3f5a48', '#7c5230', '#4a5a68', '#8a3d2f'], AWN = ['#c9543f', '#d99a3a', '#4f8a72', '#4f79a8', '#b0587a'];
  // a front door: stone frame, leaf with a lit pane above, a step and a small roof
  function entrance(A, B, px, pz, ox, oz, g, hc, wide) {
    const ux = oz, uz = -ox, at = (n, y, hw, h, hd, c) => addOBox(A, px + ox * n, y, pz + oz * n, ux, uz, hw, h, hd, c), w = wide ? 1.25 : .56, stone = plainCol('#ddd6c8'), leaf = kindCol(DOORS[(hc >>> 6) % DOORS.length], wide ? 6 : 10);
    at(.05, g - .3, w + .17, 2.86, .08, stone); at(.1, g + .05, w, 2.02, .07, leaf); at(.1, g + 2.12, w, .30, .07, kindCol('#ffdf9c', 12)); at(.42, g - .5, w + .35, .62, .48, stone);
    if (Math.hypot(px, pz) < 225) {
      at(.11, g + 2.49, w + .24, .12, .14, stone);
      const trim = plainCol('#493832');
      for (const h of [.26, 1, 1.91]) at(.17, g + h, w - .045, .078, .026, trim);
      const u = wide ? .19 : w - .15;
      addOBox(A, px + .23 * ox + u * ux, g + .93, pz + .23 * oz + u * uz, ux, uz, .027, .29, .047, plainCol('#dbad5a'));
    }
    if (wide || (hc >>> 9) % 3) { at(.55, g + 2.66, w + .45, .1, .62, plainCol(wide ? '#8b9298' : '#7a5236')); } if (wide) at(.17, g + .05, .04, 2.02, .04, stone);
  }
  // a cloth awning over a shop window, with a valance
  function awning(A, px, pz, ux, uz, ox, oz, y, hw, col) {
    const c = plainCol(col), c2 = plainCol('#f4ecdc'), P = (s, n, h) => [px + ux * s * hw + ox * n, h, pz + uz * s * hw + oz * n], n = 4;
    for (let i = 0; i < n; i++) { const a = -1 + i / n * 2, b2 = -1 + (i + 1) / n * 2, q = i % 2 ? c2 : c, p1 = P(a, .06, y), p2 = P(b2, .06, y), p3 = P(b2, 1.15, y - .5), p4 = P(a, 1.15, y - .5), v3 = P(b2, 1.15, y - .72), v4 = P(a, 1.15, y - .72), my = y - 3, cx = px, cz = pz;
      quadOut(A, p1, p2, p3, p4, q, cx, my, cz); quadOut(A, p4, p3, v3, v4, q, cx - ox * 4, y - .6, cz - oz * 4); }
  }
  // Index only central non-bridge roads within 540 m (anyRoad is exclusively used for door orientation <= 460 m)
  const allIdx = new SegIndex(60), doorLim = lite ? 320 : 540;
  for (const r of roadsAll) {
    if (r.bridge) continue;
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i];
      if ((Math.abs(a.x) < doorLim && Math.abs(a.z) < doorLim) || (Math.abs(b.x) < doorLim && Math.abs(b.z) < doorLim)) allIdx.add(a, b, r);
    }
  }
  const anyRoad = (x, z) => allIdx.nearest(x, z).d;
  function buildingGeometry(A, B, winsLit, winsShut, roofs, dist = 0) {
    const bNm = (B.b.n || B.poi?.n || '');
    if ((B.b.k === 'bell_tower' && B.area < 200) || /\b(zwölferturm|torre delle dodici)\b/i.test(bNm)) return bellTower(A, B);
    const b = B.b, base = B.g0 - 1.2, cat = B.cat;
    const hc = hash(B.i);
    const rect = minRect(b.p), ratio = B.area / Math.max(1, rect.a * rect.b * 4);
    // big buildings of many parts get a flat roof between the measured eaves and ridge: their walls, with windows, go up to it
    const rg = Math.min(B.ridge, rect.b * 1.4), flatLift = rg > 1 && (cat === 'work' || cat === 'civic') && !(ratio > .72 && !b.holes && rect.b > 1.8 && (cat !== 'work' || rg > 2.2)) ? rg * .32 : 0;
    const top = B.gc + B.eave + flatLift;
    const near = dist < (lite ? 280 : 420);

    // --- open canopy / carport: thin slab on corner posts ---
    if (cat === 'canopy') {
      const deckCol = new THREE.Color('#6a6d70'), postCol = new THREE.Color('#7a654f');
      const tris = triangulate([b.p, ...(b.holes || [])]);
      for (const [p, q, s] of tris) {
        up(A, [p.x, top + .3, p.z], [q.x, top + .3, q.z], [s.x, top + .3, s.z], deckCol);
        up(A, [p.x, top, p.z], [s.x, top, s.z], [q.x, top, q.z], deckCol);
      }
      const n = b.p.length / 2, step = Math.max(1, Math.floor(n / 6));
      for (let k = 0; k < n; k += step) addOBox(A, b.p[k * 2], base, b.p[k * 2 + 1], 1, 0, .18, top - base, .18, postCol);
      return;
    }

    // --- greenhouse: low knee wall + bright glass walls & pitched glass roof ---
    if (cat === 'greenhouse') {
      const knee = Math.min(top - .4, B.gc + .85);
      const kneeCol = new THREE.Color('#b6b1a6'), glassWall = new THREE.Color('#c3e0e8'), glassRoof = new THREE.Color('#d6eef4'), frameCol = new THREE.Color('#edf2f4');
      const ring = b.p, n = ring.length / 2, rev = ringArea(ring) > 0;
      for (let k = 0; k < n; k++) {
        let i1 = k, i2 = (k + 1) % n; if (rev) [i1, i2] = [n - 1 - k, (2 * n - 2 - k) % n];
        const x1 = ring[i1 * 2], z1 = ring[i1 * 2 + 1], x2 = ring[i2 * 2], z2 = ring[i2 * 2 + 1];
        tri(A, [x1, base, z1], [x2, base, z2], [x2, knee, z2], kneeCol); tri(A, [x1, base, z1], [x2, knee, z2], [x1, knee, z1], kneeCol);
        tri(A, [x1, knee, z1], [x2, knee, z2], [x2, top, z2], glassWall); tri(A, [x1, knee, z1], [x2, top, z2], [x1, top, z1], glassWall);
      }
      const {cx, cz, ux, uz, a, b: bb} = rect, vx = -uz, vz = ux, rh = Math.min(3.2, Math.max(1.2, bb * .45));
      if (ratio > .7 && !b.holes && bb > 1.5) {
        const P = (s, t, y) => [cx + ux * s * a + vx * t * bb, y, cz + uz * s * a + vz * t * bb];
        const e1 = P(-1, -1, top), e2 = P(1, -1, top), e3 = P(1, 1, top), e4 = P(-1, 1, top), r1 = P(-1, 0, top + rh), r2 = P(1, 0, top + rh);
        const mid = [cx, top - 2, cz];
        quadOut(A, e1, e2, r2, r1, glassRoof, ...mid); quadOut(A, e3, e4, r1, r2, glassRoof, ...mid);
        out3(A, e1, r1, e4, glassWall, ...mid); out3(A, e2, e3, r2, glassWall, ...mid);
        addOBox(A, cx, top + rh - .05, cz, ux, uz, a, .16, .16, frameCol);
      } else {
        for (const [p, q, s] of triangulate([b.p])) up(A, [p.x, top, p.z], [q.x, top, q.z], [s.x, top, s.z], glassRoof);
      }
      return;
    }

    // --- colours by architectural category ---
    const wallPalette = cat === 'church' ? ['#f5efe2', '#f1e7d2', '#f6f2e8']
      : cat === 'historic' ? WALLS_HIST
      : cat === 'work' ? WALLS_WORK
      : cat === 'civic' ? ['#ece7dc', '#e5e0d4', '#efe9dc', '#dfe3e2']
      : WALLS;
    const wallHex = wallPalette[hc % wallPalette.length];
    const wall = cachedCol(wallHex);
    const scaleCol = (hex, k) => { const key = hex + '*' + k; let q = colorCache.get(key); if (!q) colorCache.set(key, q = cachedCol(hex).clone().multiplyScalar(k)); return q; };
    const plinthBase = cat === 'work' ? '#9e9d98' : cat === 'church' || cat === 'historic' ? '#b8afa0' : '#c3bab0';
    const plinthKey = plinthBase + '>' + wallHex;
    let plinthCol = colorCache.get(plinthKey);
    if (!plinthCol) {
      plinthCol = cachedCol(plinthBase).clone().lerp(wall, .28);
      plinthCol.b += KIND.masonry; // stone courses
      colorCache.set(plinthKey, plinthCol);
    }
    const corniceCol = scaleCol(wallHex, .86);
    const timberUpper = cat === 'residential' && near && B.area < 240 && B.eave >= 5.2 && B.eave < 12 && B.ridge > 1.2 && (hc % 5 === 0);
    const timberHex = (hc >>> 3) & 1 ? '#9a6d45' : '#855b38';
    const timberCol = kindCol(timberHex, KIND.wood);
    const roofCol = cachedCol(cat === 'church' || cat === 'historic' ? ROOFS_HIST[(hc >>> 4) % ROOFS_HIST.length] : ROOFS[(hc >>> 4) % ROOFS.length]);
    const flatCol = cachedCol(cat === 'work' ? '#969692' : '#a4a098');
    const parapetCol = scaleCol(wallHex, .92);
    const copingCol = cachedCol('#c2beb6');
    const eaveUnderCol = cachedCol('#664c38');

    const wallAO = scaleCol(wallHex, .85);
    const wallTopAO = scaleCol(wallHex, .92);
    // Shade the pigment only, preserving the material tag in blue.
    const shade = (name, color, tag, amount) => {
      const key = name + '|' + tag + '*' + amount;
      let q = colorCache.get(key);
      if (!q) {
        q = color.clone().multiplyScalar(amount);
        q.b += tag * (1 - amount);
        colorCache.set(key, q);
      }
      return q;
    };
    const plinthAO = shade(plinthKey, plinthCol, KIND.masonry, .80), timberAO = shade(timberHex, timberCol, KIND.wood, .90);
    const sillCol = cachedCol('#dbd4c7');
    const balWood = kindCol('#8c5f38', 10), balFlower = plainCol(hc & 16 ? '#da5041' : '#c93759'), balLeaf = kindCol('#54813a', 4);
    const close = dist < (lite ? 320 : 460);
    // the front door goes on the side that faces the nearest street
    let door = -1;
    if (dist < (lite ? 240 : 460) && B.eave > 2.8 && (cat === 'residential' || cat === 'historic' || cat === 'civic')) {
      const n = b.p.length / 2, rv = ringArea(b.p) > 0; let bs = -Infinity;
      for (let k = 0; k < n; k++) {
        let i1 = k, i2 = (k + 1) % n; if (rv) [i1, i2] = [n - 1 - k, (2 * n - 2 - k) % n];
        const x1 = b.p[i1 * 2], z1 = b.p[i1 * 2 + 1], x2 = b.p[i2 * 2], z2 = b.p[i2 * 2 + 1], Ls = Math.hypot(x2 - x1, z2 - z1); if (Ls < 3.6) continue;
        const mx = (x1 + x2) / 2 - (z2 - z1) / Ls * 2.5, mz = (z1 + z2) / 2 + (x2 - x1) / Ls * 2.5, c = cellOf(mx, mz), s = Math.min(12, Ls) - Math.min(60, anyRoad(mx, mz)) - (c >= 0 && occ[c] & OCC.building ? 100 : 0) - Math.max(0, H(mx, mz) - B.g0) * 3;
        if (s > bs) { bs = s; door = k; }
      }
    }
    const awnings = dist < 550 && cat === 'residential' && hc % 5 < 3 && builtUp(B.cx, B.cz) ? AWN[(hc >>> 5) % AWN.length] : null;

    const ringsOut = [[b.p, false], ...(b.holes || []).map(h => [h, true])];
    const plinthY = near && B.eave > 3.6 ? Math.min(top - 1.2, B.gc + (cat === 'historic' || cat === 'church' ? 1.8 : dist < 500 && B.eave > 6.5 && cat === 'residential' ? 2.6 : 1.15)) : base;
    const upperY = timberUpper ? top - Math.min(3.0, B.eave * .38) : top;
    const corniceY = near && B.eave > 4.2 ? top - .32 : top;

    for (const [ring, hole] of ringsOut) {
      const n = ring.length / 2, rev = (ringArea(ring) > 0) !== hole;
      for (let k = 0; k < n; k++) {
        let i1 = k, i2 = (k + 1) % n; if (rev) [i1, i2] = [n - 1 - k, (2 * n - 2 - k) % n];
        const x1 = ring[i1 * 2], z1 = ring[i1 * 2 + 1], x2 = ring[i2 * 2], z2 = ring[i2 * 2 + 1];
        const dx = x2 - x1, dz = z2 - z1, Ls = Math.sqrt(dx * dx + dz * dz);
        if (Ls < .04) continue;
        // zero-cost baked contact & eave ambient occlusion via interpolated vertex colors
        if (plinthY > base + .1) {
          wallBand(A, x1, z1, x2, z2, base, plinthY, plinthAO, plinthCol);
          if (timberUpper && upperY > plinthY + .5) {
            wallBand(A, x1, z1, x2, z2, plinthY, upperY, wall, wall);
            wallBand(A, x1, z1, x2, z2, upperY, corniceY, timberCol, timberAO);
          } else {
            wallBand(A, x1, z1, x2, z2, plinthY, corniceY, wall, wallTopAO);
          }
          if (corniceY < top - .05) wallBand(A, x1, z1, x2, z2, corniceY, top, corniceCol, corniceCol);
        } else {
          wallBand(A, x1, z1, x2, z2, base, top, wallAO, wallTopAO);
        }

        // --- windows, sills, arcades & South Tyrol flower balconies ---
        if (!winsLit || hole) continue;
        if (Ls < (cat === 'church' ? 2.0 : 3.0) || B.eave < 2.8) continue;
        const nx = -dz / Ls * .08, nzz = dx / Ls * .08;
        if (cat === 'church') {
          // tall narrow lancet church windows (works on buttressed cathedral walls too)
          const cnt = Math.max(1, Math.floor(Ls / 4.2));
          for (let w = 0; w < cnt; w++) {
            const t = (w + .5) / cnt, px = x1 + dx * t, pz = z1 + dz * t, g = H(px, pz);
            const hw = Math.min(.52, Ls / cnt * .24), ux = dx / Ls * hw, uz = dz / Ls * hw;
            const y0 = Math.max(g, B.g0) + 2.4, wh = Math.min(4.6, top - y0 - 1.2);
            if (wh < 1.3) continue;
            const ax = px - ux + nx, az = pz - uz + nzz, bx = px + ux + nx, bz = pz + uz + nzz;
            if (dist < 440) {
              // Round-headed windows with a radial stone surround and a projecting sill.
              const u = dx / Ls, v = dz / Ls, spring = y0 + wh - hw;
              const stone = plainCol('#c8b79c'), glass = plainCol('#354856');
              const point = (s, y, d) => [px + u * s - v * d, y, pz + v * s + u * d];
              const inside = point(0, spring, -1), center = point(0, spring, .085);
              const arc = (i, r) => point(Math.cos(i * Math.PI / 10) * r, spring + Math.sin(i * Math.PI / 10) * r, .085);
              for (let i = 0; i < 10; i++) {
                out3(A, center, arc(i, hw), arc(i + 1, hw), glass, ...inside);
                quadOut(A, arc(i, hw), arc(i, hw + .16), arc(i + 1, hw + .16), arc(i + 1, hw), i === 4 || i === 5 ? sillCol : stone, ...inside);
              }
              for (const s of [-1, 1]) addOBox(A, px + s * u * (hw + .08), y0, pz + s * v * (hw + .08), u, v, .08, spring - y0, .11, stone);
              addOBox(A, px + nx, y0 - .17, pz + nzz, u, v, hw + .23, .17, .2, stone);
              pane(winsLit, ax, az, bx, bz, y0 + .06 * (spring - y0), spring - .06 * (spring - y0));
            } else pane2(winsLit, ax, az, bx, bz, y0, y0 + wh);
          }
        } else if (cat === 'work') {
          // horizontal ribbon / clerestory industrial windows
          const cnt = Math.floor(Ls / 5.4), floors = 9;
          for (let w = 0; w < cnt; w++) {
            const t = (w + .5) / cnt, px = x1 + dx * t, pz = z1 + dz * t, g = H(px, pz);
            const ux = dx / Ls * 1.15, uz = dz / Ls * 1.15;
            for (let f = 0; f < floors; f++) {
              const y0 = Math.max(g, B.g0) + 2.2 + f * 3.8; if (y0 + 1.0 > top - .5) break;
              const ax = px - ux + nx, az = pz - uz + nzz, bx = px + ux + nx, bz = pz + uz + nzz;
              pane2(winsLit, ax, az, bx, bz, y0, y0 + 1.0);
            }
          }
        } else {
          // residential / historic / civic: portrait windows + close-up sills & flower-box balconies
          const spacing = cat === 'civic' ? 2.9 : 3.25;
          const cnt = Math.floor(Ls / spacing), floors = Math.max(1, Math.floor((B.eave - .6) / 3.05)), civ = cat === 'civic', doorAt = k === door ? cnt >> 1 : -1;
          const ux1 = dx / Ls, uz1 = dz / Ls, ox = -uz1, oz = ux1;
          // South Tyrolean wooden balcony with red geraniums on select close-up residential facades
          const addBalc = close && cat === 'residential' && floors >= 2 && Ls > 6.2 && Ls < 24 && (((hc + k) & 7) === 0);
          if (addBalc) {
            const mx = (x1 + x2) * .5 + ox * .55, mz = (z1 + z2) * .5 + oz * .55;
            const by = Math.max(H(mx, mz), B.g0) + 3.05, bw = Math.min(3.8, Ls * .36);
            const part = (u, n, y, w, h, d, col) => addOBox(A, mx + ox * n + ux1 * u, by + y, mz + oz * n + uz1 * u, ux1, uz1, w, h, d, col);
            const rail = plainCol('#573926');
            part(0, 0, 0, bw * .5, .18, .58, balWood);
            part(0, .48, .18, bw * .5, .72, .07, balWood);
            part(0, .48, .90, bw * .5 + .06, .09, .11, rail);
            for (const s of [-1, 1]) part(s * (bw * .5 - .06), -.04, .18, .06, .79, .5, balWood);
            if (!winter) {
              part(0, .68, .59, bw * .37, .25, .16, plainCol('#a95537'));
              part(0, .69, .81, bw * .39, .17, .18, balLeaf);
              for (let i = -2; i <= 2; i++) part(bw * i * .15, .81, .89 + .047 * (i & 1), bw * .059, .16, .12, balFlower);
            }
          }
          for (let w = 0; w < cnt; w++) {
            const t = (w + .5) / cnt, px = x1 + dx * t, pz = z1 + dz * t, g = H(px, pz);
            const hw = civ ? .98 : .55, ux = ux1 * hw, uz = uz1 * hw;
            if (w === doorAt) entrance(A, B, px, pz, ox, oz, Math.max(g, B.g0), hc, civ);
            for (let f = w === doorAt ? 1 : 0; f < 14; f++) { // as many storeys as this side of the house shows
              const isShop = f === 0 && dist < 550 && cat === 'residential' && B.eave > 6.5 && (hc % 3 !== 0);
              const y0 = Math.max(g, B.g0) + (isShop ? .45 : 1.05) + f * 3.05;
              const wh = isShop ? 2.05 : civ ? 1.75 : 1.5;
              if (y0 + wh > top - .35) break;
              const ax = px - ux + nx, az = pz - uz + nzz, bx = px + ux + nx, bz = pz + uz + nzz;
              if (isShop || civ || (hc >>> 7) % 4 === 0) pane2(winsLit, ax, az, bx, bz, y0, y0 + wh);
              else pane(winsShut, px - ux / .54 + nx, pz - uz / .54 + nzz, px + ux / .54 + nx, pz + uz / .54 + nzz, y0, y0 + wh); // the quad carries the shutters too
              if (isShop && awnings && w !== doorAt && Ls > 5) awning(A, px, pz, ux1, uz1, ox, oz, y0 + wh + .12, Math.min(spacing * .47, hw + .8), awnings);
              // crisp light-stone window sill on close-up facades
              if (dist < 160 && !isShop && f < 3) {
                addOBox(A, px + ox * .09, y0 - .14, pz + oz * .09, ux1, uz1, hw + .1, .12, .11, sillCol);
                if (!winter && !addBalc && f === 1 && cat === 'residential' && ((hc + k + w) & 3) === 0) {
                  addOBox(A, px + ox * .24, y0 - .08, pz + oz * .24, ux1, uz1, .54, .19, .14, plainCol('#9c533b'));
                  addOBox(A, px + ox * .24, y0 + .11, pz + oz * .24, ux1, uz1, .57, .11, .16, balLeaf);
                  for (const s of [-1, 0, 1]) {
                    const x = px + ox * .33 + ux1 * s * .36, z = pz + oz * .33 + uz1 * s * .36;
                    addFrustum(A, x, y0 + .19, z, .14, .05, s ? .15 : .22, 5, balFlower);
                  }
                }
              }
            }
          }
        }
      }
    }

    // --- churches & cathedrals: pitched nave roof + South Tyrolean bell tower(s) ---
    if (cat === 'church') {
      const {cx, cz, ux, uz, a, b: bb} = rect, vx = -uz, vz = ux;
      const isBolzanoDom = b.k === 'cathedral' && /bolzano|bozen/i.test(b.n || '');
      const twinBaroque = b.k === 'cathedral' && /^dom$|brixen|bressanone/i.test(b.n || '');
      const domeCol = new THREE.Color(isBolzanoDom ? '#d8c8ae' : (hc & 1) || B.area > 800 ? '#4d7c6b' : '#585c60'); // sandstone gothic, verdigris copper, or alpine slate
      const trimCol = new THREE.Color('#dcd4c4'), goldCol = new THREE.Color('#e6bd4e'), darkCol = new THREE.Color('#2b3036');
      const naveRoofCol = isBolzanoDom ? new THREE.Color('#477554') : roofCol; // Bolzano Dom's iconic green-and-gold glazed roof
      const naveGoldCol = new THREE.Color('#b88e42');
      const churchRidge = Math.max(3.5, Math.min(B.ridge || 6, bb * 1.15));
      // sloped terracotta/slate/glazed roof over actual footprint via inset, or pitched gable
      const inset = insetRing(b.p, Math.min(4.8, bb * .55), false);
      if (ratio > .94 && !b.holes && bb > 2) {
        const A1 = a + .55, B1 = bb + .55;
        const P = (s, t, y) => [cx + ux * s * A1 + vx * t * B1, y, cz + uz * s * A1 + vz * t * B1];
        const e1 = P(-1, -1, top), e2 = P(1, -1, top), e3 = P(1, 1, top), e4 = P(-1, 1, top), r1 = P(-1, 0, top + churchRidge), r2 = P(1, 0, top + churchRidge);
        const mid = [cx, top - 2, cz];
        quadOut(A, e1, e2, r2, r1, naveRoofCol, ...mid); quadOut(A, e3, e4, r1, r2, naveRoofCol, ...mid);
        out3(A, e1, r1, e4, wall, ...mid); out3(A, e2, e3, r2, wall, ...mid);
      } else {
        // lower side-aisle cap (sloped inset when polygon is simple, flat cap when heavily buttressed like Bozen Dom)
        let rh = 0;
        if (inset) {
          rh = Math.min(churchRidge * .75, inset.dist * .85);
          addSlopedRoof(A, b.p, inset.ring, top, top + rh, naveRoofCol, eaveUnderCol, false);
          for (const [p, q, s] of triangulate([inset.ring])) up(A, [p.x, top + rh, p.z], [q.x, top + rh, q.z], [s.x, top + rh, s.z], naveRoofCol);
        } else {
          for (const [p, q, s] of triangulate([b.p, ...(b.holes || [])])) up(A, [p.x, top, p.z], [q.x, top, q.z], [s.x, top, s.z], isBolzanoDom ? new THREE.Color('#426b4d') : naveRoofCol);
        }
        // A narrower central nave rises from the roof over the actual footprint.
        if (bb > 3) {
          const nA = a * (isBolzanoDom ? .84 : .74), nB = bb * (isBolzanoDom ? .66 : .52);
          const nH = isBolzanoDom ? Math.max(12.5, Math.min(16, churchRidge * 1.12)) : Math.min(churchRidge, nB * 1.1);
          const baseY = top + rh + .12;
          const P = (s, t, y) => [cx + ux * s * nA + vx * t * nB, y, cz + uz * s * nA + vz * t * nB];
          const mid = [cx, top - 1, cz];
          for (const s of [-1, 1]) {
            quadOut(A, P(s, -1, top), P(s, 1, top), P(s, 1, baseY), P(s, -1, baseY), wall, ...mid);
            quadOut(A, P(-1, s, top), P(1, s, top), P(1, s, baseY), P(-1, s, baseY), naveRoofCol, ...mid); // only a hand's breadth shows: no pale line across the roof
          }
          if (isBolzanoDom) {
            // Bolzano Dom's unmistakable steep glazed emerald-green & warm gold-ochre patterned tile roof
            const segs = 22, rows = 6, darkGreen = new THREE.Color('#335e3e'), brightGreen = new THREE.Color('#477853'), goldTile = new THREE.Color('#bd9140');
            for (let si = 0; si < segs; si++) {
              const s0 = -1 + (si / segs) * 2, s1 = -1 + ((si + 1) / segs) * 2;
              for (let ti = 0; ti < rows; ti++) {
                const f0 = ti / rows, f1 = (ti + 1) / rows;
                const y0 = baseY + nH * f0, y1 = baseY + nH * f1;
                const rc = ((si + ti) % 4 === 0 || (si - ti + 40) % 4 === 0) ? goldTile : ((si + ti) % 2 === 0 ? brightGreen : darkGreen);
                quadOut(A, P(s0, -(1 - f0), y0), P(s1, -(1 - f0), y0), P(s1, -(1 - f1), y1), P(s0, -(1 - f1), y1), rc, ...mid);
                quadOut(A, P(s1, (1 - f0), y0), P(s0, (1 - f0), y0), P(s0, (1 - f1), y1), P(s1, (1 - f1), y1), rc, ...mid);
              }
            }
            // warm pale sandstone gables closing both ends of the steep nave roof
            const sand = new THREE.Color('#e2d4be');
            out3(A, P(-1, -1, baseY), P(-1, 0, baseY + nH), P(-1, 1, baseY), sand, ...mid);
            out3(A, P(1, -1, baseY), P(1, 1, baseY), P(1, 0, baseY + nH), sand, ...mid);
          } else {
            const e1 = P(-1, -1, baseY), e2 = P(1, -1, baseY), e3 = P(1, 1, baseY), e4 = P(-1, 1, baseY);
            const r1 = P(-1, 0, baseY + nH * .82), r2 = P(1, 0, baseY + nH * .82);
            quadOut(A, e1, e2, r2, r1, naveRoofCol, ...mid); quadOut(A, e3, e4, r1, r2, naveRoofCol, ...mid);
            out3(A, e1, r1, e4, wall, ...mid); out3(A, e2, e3, r2, wall, ...mid);
          }
        }
      }
      const rings = [b.p], wallAt = (dir, v) => { for (let u = a + 1; u > 0; u -= .5) if (inRings(rings, cx + ux * u * dir + vx * v, cz + uz * u * dir + vz * v)) return u; return a; };
      if (b.k === 'cathedral' && twinBaroque) {
        // Brixen Dom: twin baroque onion towers flanking the show facade toward Domplatz
        const open = dir => { let n = 0; for (let u = 6; u < 60; u += 4) for (const v of [-8, 0, 8]) { const c = cellOf(cx + ux * (a + u) * dir + vx * v, cz + uz * (a + u) * dir + vz * v); if (c >= 0) n += occ[c] & OCC.building ? -1 : land[c] === L.square ? 2 : 1; } return n; };
        const dir = open(1) > open(-1) ? 1 : -1, w = 7.4, fu = wallAt(dir, 0);
        let side = Math.min(bb - w * .5, 11.5); while (side > 6 && !inRings(rings, cx + ux * (wallAt(dir, 0) - 5) * dir + vx * side, cz + uz * (fu - 5) * dir + vz * side)) side -= .5;
        for (const sg of [-1, 1]) addChurchTower(A, cx + ux * (fu - w * .5 + .4) * dir + vx * side * sg, base, cz + uz * (fu - w * .5 + .4) * dir + vz * side * sg, ux, uz, w, (top - base) + 21, 'onion', wall, trimCol, domeCol, goldCol, darkCol);
        frontage(A, cx + ux * (fu + .15) * dir, cz + uz * (fu + .15) * dir, ux * dir, uz * dir, side - w * .5, B.gc, top, churchRidge, {trimCol, wall, doorCol: new THREE.Color('#5d3a22'), glassCol: kindCol('#7fa3c4', 6), goldCol});
      } else if (b.k === 'cathedral') {
        // Gothic South Tyrolean cathedral (e.g. Bozen Dom Maria Himmelfahrt): West facade portal + soaring NE choir spire overlooking Waltherplatz
        const open = dir => { let n = 0; for (let u = 6; u < 60; u += 4) for (const v of [-8, 0, 8]) { const c = cellOf(cx + ux * (a + u) * dir + vx * v, cz + uz * (a + u) * dir + vz * v); if (c >= 0) n += occ[c] & OCC.building ? -1 : land[c] === L.square ? 2 : 1; } return n; };
        const dir = isBolzanoDom ? (ux < 0 ? 1 : -1) : (open(1) > open(-1) ? 1 : -1), fu = wallAt(dir, 0), w = 7.4;
        const northV = vz < 0 ? 1 : -1;
        let tx = cx, tz = cz;
        for (let k = 0; k <= 14; k++) {
          const u = (a - 6 - k * 2.2) * -dir, v = (bb - 5 - k * .6) * northV;
          const px = cx + ux * u + vx * v, pz = cz + uz * u + vz * v;
          if (inRings(rings, px, pz)) { tx = px; tz = pz; break; }
        }
        const towerWall = isBolzanoDom ? new THREE.Color('#e2d4be') : wall;
        addChurchTower(A, tx, base, tz, ux, uz, w, (top - base) + 24, 'gothic', towerWall, trimCol, domeCol, goldCol, darkCol);
        frontage(A, cx + ux * (fu + .15) * dir, cz + uz * (fu + .15) * dir, ux * dir, uz * dir, Math.min(10.5, bb * .64), B.gc, top, churchRidge, {trimCol, wall: towerWall, doorCol: new THREE.Color('#5d3a22'), glassCol: kindCol('#7fa3c4', 6), goldCol});
      } else if (B.area > 120 && b.k !== 'chapel' && !site.buildings.some((q, i) => (q.k === 'bell_tower' && Math.hypot(bld[i].cx - cx, bld[i].cz - cz) < 70) || (q.k === 'cathedral' && Math.hypot(bld[i].cx - cx, bld[i].cz - cz) < 60))) {
        // single South Tyrolean bell tower (tall slender Gothic spires for iconic South Tyrol parish churches like Schlanders 97 m & Meran St. Nikolaus 83 m)
        let tx = cx - ux * Math.max(0, a - 4.2), tz = cz - uz * Math.max(0, a - 4.2);
        if (!inRings([b.p], tx, tz)) { tx = cx; tz = cz; }
        const tw = Math.min(5.6, Math.max(3.4, bb * .55));
        const tallSpire = /\b(pfarrkirche schlanders|st\.?\s*nikolaus|san nicol[òo]|san durich)\b/i.test(b.n || B.poi?.n || '');
        const extraH = /\bschlanders\b/i.test(b.n || B.poi?.n || '') ? 42 : tallSpire ? 30 : 13.5;
        addChurchTower(A, tx, base, tz, ux, uz, tw, (top - base) + extraH, tallSpire ? 'spire' : (hc >>> 2) % 3 === 0 ? 'onion' : 'spire', wall, trimCol, domeCol, goldCol, darkCol);
      } else if (B.area > 120 && b.k !== 'chapel') {
        // its tower stands beside it (or it leans against the cathedral)
      } else {
        // small chapel ridge turret (Dachreiter)
        const ty = top + churchRidge * .6;
        addOBox(A, cx, ty, cz, ux, uz, .85, 2.4, .85, trimCol);
        addFrustum(A, cx, ty + 2.4, cz, 1.05, 0, 3.8, 6, domeCol);
      }
      return;
    }

    // --- rectangular pitched roof: gable (Satteldach) or hipped (Walmdach) ---
    const ridge = Math.min(B.ridge, rect.b * 1.4);
    const pitchedOk = ridge > .95 && ratio > .86 && !b.holes && rect.b > 1.8 && (cat !== 'work' || ridge > 2.2);
    if (pitchedOk) {
      const {cx, cz, ux, uz, a, b: bb} = rect, o = .55, A1 = a + o, B1 = bb + o, vx = -uz, vz = ux;
      const P = (s, t, y) => [cx + ux * s * A1 + vx * t * B1, y, cz + uz * s * A1 + vz * t * B1];
      const e1 = P(-1, -1, top), e2 = P(1, -1, top), e3 = P(1, 1, top), e4 = P(-1, 1, top);
      const isHip = (cat === 'historic' || (a / bb < 1.55 && (hc % 3 !== 0)) || (hc % 4 === 0)) && a > bb * 1.05;
      const hipIn = isHip ? Math.min(bb * .78, a * .48) / A1 : 0;
      const r1 = P(-(1 - hipIn), 0, top + ridge), r2 = P(1 - hipIn, 0, top + ridge);
      const mid = [cx, top - 2, cz];
      quadOut(A, e1, e2, r2, r1, roofCol, ...mid);
      quadOut(A, e3, e4, r1, r2, roofCol, ...mid);
      if (isHip) {
        out3(A, e1, r1, e4, roofCol, ...mid); out3(A, e2, e3, r2, roofCol, ...mid);
      } else {
        const gabCol = timberUpper ? timberCol : wall;
        out3(A, e1, r1, e4, gabCol, ...mid); out3(A, e2, e3, r2, gabCol, ...mid);
        // windows under the gable: one, or a pair on wide houses
        if (winsLit && dist < 1100 && cat !== 'work' && ridge > 2.3 && bb > 2.6) for (const s of [-1, 1]) {
          const ex = cx + ux * s * (A1 + .07), ez = cz + uz * s * (A1 + .07), wh = Math.min(1.35, ridge * .34), y0 = top + ridge * .16, tx = -uz * s, tz = ux * s; // to the right, seen from outside
          for (const o2 of bb > 4.2 ? [-.95, .95] : [0]) pane2(winsLit, ex - tx * (.45 - o2), ez - tz * (.45 - o2), ex + tx * (.45 + o2), ez + tz * (.45 + o2), y0, y0 + wh);
        }
      }
      // dark timber eave underside
      quadOut(A, e1, e4, e3, e2, eaveUnderCol, cx, top + 5, cz);
      if (dist < 240 && cat !== 'work') {
        addOBox(A, cx, top + ridge - .072, cz, ux, uz, A1 * (1 - hipIn), .16, .14, plainCol('#995341'));
        for (const s of [-1, 1]) {
          const e = P(0, s, top);
          addOBox(A, e[0], top - .19, e[2], ux, uz, A1, .2, .073, plainCol('#654739'));
        }
      }
      // chimney on residential / historic pitched roofs near center
      if (near && (cat === 'residential' || cat === 'historic') && B.area > 65 && (hc % 2 === 0)) {
        const cs = ((hc >>> 5) & 1) ? .32 : -.32, ct = ((hc >>> 6) & 1) ? .25 : -.25;
        const cp = P(cs, ct, 0), cy = top + ridge * (1 - Math.abs(ct)) - .2;
        addOBox(A, cp[0], cy, cp[2], ux, uz, .38, 1.55, .38, new THREE.Color('#9f7c6c'));
        addOBox(A, cp[0], cy + 1.55, cp[2], ux, uz, .48, .18, .48, new THREE.Color('#5a5552'));
      }
      if (B.roof === 'solar' && roofs) {
        // segmented framed solar arrays on the sunniest slope
        const s = vz >= 0 ? 1 : -1, lift = .22, frameC = new THREE.Color('#8e9aa6'), sol = new THREE.Color(C.solar);
        const span = Math.max(.2, 1 - hipIn - .12), rows = Math.min(3, Math.max(1, Math.floor((A1 * 2 * span) / 6)));
        const Q = (ss, tt, dy = 0) => { const p = P(ss, tt, 0); return [p[0], top + ridge * (1 - Math.abs(tt)) + lift + dy, p[2]]; };
        for (let ri = 0; ri < rows; ri++) {
          const u0 = -span + (ri / rows) * (span * 2) + .04, u1 = -span + ((ri + 1) / rows) * (span * 2) - .04;
          if (u1 - u0 < .12) continue;
          quadOut(roofs, Q(u0, s * .14, -.04), Q(u1, s * .14, -.04), Q(u1, s * .86, -.04), Q(u0, s * .86, -.04), frameC, cx, top - 4, cz);
          quadOut(roofs, Q(u0 + .025, s * .18), Q(u1 - .025, s * .18), Q(u1 - .025, s * .82), Q(u0 + .025, s * .82), sol, cx, top - 4, cz);
        }
      }
      return;
    }

    // --- irregular / L-shaped / courtyard buildings with pitched LiDAR ridge: safe sloped inset roof! ---
    const wantSloped = (cat === 'historic' || (cat === 'residential' && ridge > 1.35)) && B.area > 45;
    const insetOuter = wantSloped ? insetRing(b.p, Math.min(3.8, Math.max(1.4, rect.b * .42)), false) : null;
    if (insetOuter) {
      const rh = Math.min(Math.max(1.6, ridge * .72), insetOuter.dist * .75);
      const innerHoles = [];
      let holesOk = true;
      for (const hRing of b.holes || []) {
        const ih = insetRing(hRing, Math.min(2.6, insetOuter.dist * .8), true);
        if (!ih) { holesOk = false; break; }
        innerHoles.push({orig: hRing, inset: ih.ring});
      }
      if (holesOk) {
        addSlopedRoof(A, b.p, insetOuter.ring, top, top + rh, roofCol, eaveUnderCol, false);
        for (const ih of innerHoles) addSlopedRoof(A, ih.orig, ih.inset, top, top + rh, roofCol, eaveUnderCol, true);
        const capRings = [insetOuter.ring, ...innerHoles.map(ih => ih.inset)];
        const capCol = roofCol.clone().offsetHSL(0, -.04, .05);
        for (const [p, q, s] of triangulate(capRings)) up(A, [p.x, top + rh, p.z], [q.x, top + rh, q.z], [s.x, top + rh, s.z], capCol);
        // castle / historic tower battlements or corner turret
        if (cat === 'historic' && (b.k === 'castle' || b.k === 'tower' || B.poi?.k === 'castle' || B.poi?.k === 'tower')) {
          const tx = rect.cx + rect.ux * (rect.a * .5), tz = rect.cz + rect.uz * (rect.a * .5);
          if (inRings([b.p], tx, tz)) addFrustum(A, tx, top + rh - .3, tz, 2.3, 0, 5.2, 8, roofCol);
        }
        if (B.roof === 'green' && roofs) {
          const gc2 = new THREE.Color('#669b43');
          for (const [p, q, s] of triangulate(capRings)) up(roofs, [p.x, top + rh + .22, p.z], [q.x, top + rh + .22, q.z], [s.x, top + rh + .22, s.z], gc2);
        }
        if (B.roof === 'solar' && roofs) addFlatSolar(roofs, insetOuter.ring, top + rh, rect);
        return;
      }
    }

    // --- architectural flat roof with raised parapet (Attika) ---
    const h = top + (ridge > 1 && !flatLift ? ridge * .32 : 0);
    if (h > top + .05) {
      for (const [ring, hole] of ringsOut) {
        const n = ring.length / 2, rev = (ringArea(ring) > 0) !== hole;
        for (let k = 0; k < n; k++) {
          let i1 = k, i2 = (k + 1) % n; if (rev) [i1, i2] = [n - 1 - k, (2 * n - 2 - k) % n];
          const x1 = ring[i1 * 2], z1 = ring[i1 * 2 + 1], x2 = ring[i2 * 2], z2 = ring[i2 * 2 + 1];
          tri(A, [x1, top, z1], [x2, top, z2], [x2, h, z2], wall); tri(A, [x1, top, z1], [x2, h, z2], [x1, h, z1], wall);
        }
      }
    }
    const tris = triangulate([b.p, ...(b.holes || [])]);
    for (const [p, q, s] of tris) up(A, [p.x, h, p.z], [q.x, h, q.z], [s.x, h, s.z], flatCol);

    // raised parapet wall around outer perimeter (and historic crenellations if tower/castle)
    const parH = cat === 'historic' ? .9 : .52;
    if (near && B.area > 35) {
      const ring = b.p, inPar = insetRing(ring, .42, false);
      let n = ring.length / 2;
      if (n > 3 && Math.hypot(ring[0] - ring[(n - 1) * 2], ring[1] - ring[(n - 1) * 2 + 1]) < 1e-3) n--;
      const rev = ringArea(ring) > 0;
      for (let k = 0; k < n; k++) {
        let i1 = k, i2 = (k + 1) % n; if (rev) [i1, i2] = [n - 1 - k, (2 * n - 2 - k) % n];
        const x1 = ring[i1 * 2], z1 = ring[i1 * 2 + 1], x2 = ring[i2 * 2], z2 = ring[i2 * 2 + 1];
        tri(A, [x1, h, z1], [x2, h, z2], [x2, h + parH, z2], parapetCol); tri(A, [x1, h, z1], [x2, h + parH, z2], [x1, h + parH, z1], parapetCol);
        if (inPar && inPar.ring.length === n * 2) {
          const ix1 = inPar.ring[i1 * 2], iz1 = inPar.ring[i1 * 2 + 1], ix2 = inPar.ring[i2 * 2], iz2 = inPar.ring[i2 * 2 + 1];
          up(A, [x1, h + parH, z1], [x2, h + parH, z2], [ix2, h + parH, iz2], copingCol);
          up(A, [x1, h + parH, z1], [ix2, h + parH, iz2], [ix1, h + parH, iz1], copingCol);
          tri(A, [ix2, h, iz2], [ix1, h, iz1], [ix1, h + parH, iz1], copingCol); tri(A, [ix2, h, iz2], [ix1, h + parH, iz1], [ix2, h + parH, iz2], copingCol);
        }
      }
      // architectural skylight strips & mechanical penthouses on large flat roofs (works on L-shapes too!)
      if (B.area > 280 && !B.roof && (cat === 'work' || cat === 'civic' || cat === 'residential')) {
        const unitCol = new THREE.Color('#c7c9c5'), skyCol = new THREE.Color('#9ec4d6'), trimC = new THREE.Color('#8e9397');
        const vx = -rect.uz, vz = rect.ux, rings = [b.p, ...(b.holes || [])];
        let placed = 0;
        const nu = Math.min(3, Math.max(1, Math.floor(rect.a / 14))), nv = Math.min(2, Math.max(1, Math.floor(rect.b / 14)));
        for (let iu = -nu; iu <= nu && placed < 5; iu++) for (let iv = -nv; iv <= nv && placed < 5; iv++) {
          const su = (iu / (nu + .6)) * rect.a, sv = (iv / (nv + .6)) * rect.b;
          const mx = rect.cx + rect.ux * su + vx * sv, mz = rect.cz + rect.uz * su + vz * sv;
          if (!inRings(rings, mx, mz) || !inRings(rings, mx + rect.ux * 3, mz + rect.uz * 3) || !inRings(rings, mx - rect.ux * 3, mz - rect.uz * 3)) continue;
          if ((placed & 1) === 0) {
            // pitched glass skylight lantern
            addOBox(A, mx, h, mz, rect.ux, rect.uz, 3.2, .55, 1.7, trimC);
            addOBox(A, mx, h + .55, mz, rect.ux, rect.uz, 2.9, .45, 1.4, skyCol);
          } else {
            addOBox(A, mx, h, mz, rect.ux, rect.uz, 2.1, 1.15, 1.8, unitCol);
            addOBox(A, mx, h + 1.15, mz, rect.ux, rect.uz, 2.2, .14, 1.9, trimC);
          }
          placed++;
        }
      }
    }

    if (B.roof === 'green' && roofs) {
      const c1 = new THREE.Color('#649841'), c2 = new THREE.Color('#77ab4e'), woodC = new THREE.Color(C.wood), bushC = new THREE.Color('#467c33');
      for (let ti = 0; ti < tris.length; ti++) {
        const [p, q, s] = tris[ti];
        up(roofs, [p.x, h + .22, p.z], [q.x, h + .22, q.z], [s.x, h + .22, s.z], (ti & 1) ? c1 : c2);
      }
      // rooftop garden planter boxes on medium/large green roofs
      if (near && B.area > 110) {
        const nP = Math.min(4, Math.max(1, Math.floor(B.area / 180)));
        for (let k = 0; k < nP; k++) {
          const sOff = (k - (nP - 1) * .5) * Math.min(7, rect.a * .85 / nP);
          const px = rect.cx + rect.ux * sOff, pz = rect.cz + rect.uz * sOff;
          if (!inRings([b.p, ...(b.holes || [])], px, pz)) continue;
          addOBox(roofs, px, h + .22, pz, rect.ux, rect.uz, 1.6, .42, .95, woodC);
          addOBox(roofs, px, h + .64, pz, rect.ux, rect.uz, 1.35, .55, .75, bushC);
        }
      }
    }
    if (B.roof === 'solar' && roofs) addFlatSolar(roofs, b.p, h, rect);
  }

  function addSlopedRoof(A, outerRing, innerRing, y0, y1, roofCol, underCol, isHole) {
    const n = innerRing.length / 2, rev = (ringArea(innerRing) > 0) !== isHole;
    const eaveC = roofCol.clone().multiplyScalar(.92), ridgeC = roofCol.clone().multiplyScalar(1.05);
    for (let k = 0; k < n; k++) {
      let i1 = k, i2 = (k + 1) % n; if (rev) [i1, i2] = [n - 1 - k, (2 * n - 2 - k) % n];
      const ox1 = outerRing[i1 * 2], oz1 = outerRing[i1 * 2 + 1], ox2 = outerRing[i2 * 2], oz2 = outerRing[i2 * 2 + 1];
      const ix1 = innerRing[i1 * 2], iz1 = innerRing[i1 * 2 + 1], ix2 = innerRing[i2 * 2], iz2 = innerRing[i2 * 2 + 1];
      const d1 = Math.hypot(ox1 - ix1, oz1 - iz1) || 1, d2 = Math.hypot(ox2 - ix2, oz2 - iz2) || 1;
      const ov = isHole ? .18 : .35;
      const ex1 = ox1 + (ox1 - ix1) / d1 * ov, ez1 = oz1 + (oz1 - iz1) / d1 * ov;
      const ex2 = ox2 + (ox2 - ix2) / d2 * ov, ez2 = oz2 + (oz2 - iz2) / d2 * ov;
      const e1 = [ex1, y0 - .08, ez1], e2 = [ex2, y0 - .08, ez2], r1 = [ix1, y1, iz1], r2 = [ix2, y1, iz2];
      triV(A, e1, e2, r2, eaveC, eaveC, ridgeC); triV(A, e1, r2, r1, eaveC, ridgeC, ridgeC);
      tri(A, [ox1, y0, oz1], e2, e1, underCol); tri(A, [ox1, y0, oz1], [ox2, y0, oz2], e2, underCol);
    }
  }

  function addFlatSolar(roofs, ring, h, rect) {
    const sol = new THREE.Color(C.solar), rack = new THREE.Color('#9aa3ab');
    const {ux, uz} = rect, vx = -uz, vz = ux, n = ring.length / 2;
    // tilt so panels ALWAYS face SOUTH (+z in local coords) toward the sun
    const sg = vz >= 0 ? -1 : 1;
    let v0 = Infinity, v1 = -Infinity;
    for (let k = 0; k < n; k++) { const v = ring[k * 2] * vx + ring[k * 2 + 1] * vz; v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const chord = vc => {
      const us = [];
      for (let k = 0; k < n; k++) {
        const ax = ring[k * 2], az = ring[k * 2 + 1], bx = ring[((k + 1) % n) * 2], bz = ring[((k + 1) % n) * 2 + 1];
        const va = ax * vx + az * vz, vb = bx * vx + bz * vz;
        if ((va > vc) !== (vb > vc)) { const t = (vc - va) / (vb - va); us.push((ax + (bx - ax) * t) * ux + (az + (bz - az) * t) * uz); }
      }
      return us.sort((a, b2) => a - b2);
    };
    for (let vc = v0 + 1.9; vc < v1 - 1.6; vc += 3.1) {
      const us = chord(vc), lo = chord(vc - 1), hi = chord(vc + 1); if (lo.length !== us.length || hi.length !== us.length) continue;
      for (let k = 0; k + 1 < us.length; k += 2) {
        const ua = Math.ceil((Math.max(us[k], lo[k], hi[k]) + 1.1) / 1.05) * 1.05, ub = Math.floor((Math.min(us[k + 1], lo[k + 1], hi[k + 1]) - 1.1) / 1.05) * 1.05; if (ub - ua < 2) continue;
        const P = (u, v, y) => [u * ux + v * vx, y, u * uz + v * vz];
        const vLow = vc - .68 * sg, vHigh = vc + .68 * sg;
        const p1 = P(ua, vLow, h + .28), p2 = P(ub, vLow, h + .28), p3 = P(ub, vHigh, h + .82), p4 = P(ua, vHigh, h + .82);
        up(roofs, p1, p2, p3, sol); up(roofs, p1, p3, p4, sol);
        const b3 = P(ub, vHigh, h + .20), b4 = P(ua, vHigh, h + .20);
        tri(roofs, b4, b3, p3, rack); tri(roofs, b4, p3, p4, rack);
      }
    }
  }

  // 3D bridge structure: solid side beams, parapet barriers, and support piers down to the riverbed/ground
  function addBridge(T, pts, w, style = 'stone') {
    const beamC = new THREE.Color(style === 'wood' ? C.wood2 : style === 'steel' ? '#5e666e' : '#a9a49a');
    const railC = new THREE.Color(style === 'wood' ? C.wood : style === 'steel' ? '#707982' : '#c6c0b4');
    const pierC = new THREE.Color('#8f8b82');
    const deckD = style === 'wood' ? .5 : .95, railH = style === 'wood' ? 1.05 : .92, railT = .28, hw = w * .5 + .22;
    let cum = 0, nextPier = 16;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dz = b.z - a.z, Ls = Math.hypot(dx, dz);
      if (Ls < .2) continue;
      const nx = -dz / Ls, nz = dx / Ls, mx = (a.x + b.x) * .5, mz = (a.z + b.z) * .5;
      const ya = (a.y ?? H(a.x, a.z) + .5) - .05, yb = (b.y ?? H(b.x, b.z) + .5) - .05;
      for (const sg of [-1, 1]) {
        const ox = nx * hw * sg, oz = nz * hw * sg;
        const ix = nx * (hw - railT) * sg, iz = nz * (hw - railT) * sg;
        // side deck fascia
        quadOut(T, [a.x + ox, ya - deckD, a.z + oz], [b.x + ox, yb - deckD, b.z + oz], [b.x + ox, yb, b.z + oz], [a.x + ox, ya, a.z + oz], beamC, mx, ya - deckD * .5, mz);
        // side parapet / railing (outer, top, inner)
        quadOut(T, [a.x + ox, ya, a.z + oz], [b.x + ox, yb, b.z + oz], [b.x + ox, yb + railH, b.z + oz], [a.x + ox, ya + railH, a.z + oz], railC, mx, ya + railH * .5, mz);
        up(T, [a.x + ox, ya + railH, a.z + oz], [b.x + ox, yb + railH, b.z + oz], [b.x + ix, yb + railH, b.z + iz], railC);
        up(T, [a.x + ox, ya + railH, a.z + oz], [b.x + ix, yb + railH, b.z + iz], [a.x + ix, ya + railH, a.z + iz], railC);
      }
      // bridge underside soffit
      const aL = [a.x - nx * hw, ya - deckD, a.z - nz * hw], aR = [a.x + nx * hw, ya - deckD, a.z + nz * hw];
      const bL = [b.x - nx * hw, yb - deckD, b.z - nz * hw], bR = [b.x + nx * hw, yb - deckD, b.z + nz * hw];
      quadOut(T, aL, bL, bR, aR, pierC, mx, ya + 2, mz);
      // piers spaced along longer spans
      cum += Ls;
      if (cum >= nextPier && i < pts.length - 1) {
        nextPier = cum + 20;
        const g = H(b.x, b.z) - 2.2, ph = (yb - deckD) - g;
        if (ph > 1.2) addOBox(T, b.x, g, b.z, dx / Ls, dz / Ls, .65, ph, Math.max(1.2, hw - .4), pierC);
      }
    }
  }

  // a flat ribbon along points (with y when given), into an indexed buffer
  // `on` = width of the street this ribbon lies on: it then follows the street's surface, not the ground below
  function addRibbon(rib, pts, w, color, off = 0, lift = 0, bridge = false, on = 0, edged = false) {
    const c = cachedCol(color), base = rib.v.length / 3, n = pts.length, hw = w * .5;
    const rv = rib.v, rc = rib.c, rii = rib.ii, cr = c.r, cg = c.g, cb = c.b;
    // Signed strip width in decimetres, packed above the blue pigment.
    // The road vertex shader unpacks this before interpolation. No extra mesh
    // or vertex buffer for kerbs, gutters and bike lane edges.
    const tag = edged ? 2 * Math.round(w * 10) : 0;
    const useF = Boolean(rv.p3), useI = Boolean(rii.p6);
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[i + 1 < n ? i + 1 : n - 1], o = pts[i > 0 ? i - 1 : 0];
      let dx = q.x - o.x, dz = q.z - o.z; const Ls = Math.sqrt(dx * dx + dz * dz) || 1; dx /= Ls; dz /= Ls;
      const hasY = p.y !== undefined, useBridge = bridge && hasY;
      let yOnA = 0, yOnB = 0, dyP = .3;
      if (!useBridge) {
        const hp = H(p.x, p.z);
        dyP = hasY ? Math.max(p.y - hp, .2) : .3;
        if (on) {
          const hon = on * .5;
          yOnA = H(p.x + dz * hon, p.z - dx * hon) + dyP;
          yOnB = H(p.x - dz * hon, p.z + dx * hon) + dyP;
        }
      }
      const eL = off - hw, xL = p.x - dz * eL, zL = p.z + dx * eL;
      const yL = useBridge ? p.y + lift : on ? (yOnA + (yOnB - yOnA) * (eL / on + .5) + lift) : (H(xL, zL) + dyP + lift);
      const eR = off + hw, xR = p.x - dz * eR, zR = p.z + dx * eR;
      const yR = useBridge ? p.y + lift : on ? (yOnA + (yOnB - yOnA) * (eR / on + .5) + lift) : (H(xR, zR) + dyP + lift);
      if (useF) { rv.p3(xL, yL, zL); rv.p3(xR, yR, zR); rc.p3(cr, cg, cb - tag); rc.p3(cr, cg, cb + tag); }
      else { rv.push(xL, yL, zL, xR, yR, zR); rc.push(cr, cg, cb - tag, cr, cg, cb + tag); }
      if (i) { const k = base + i * 2; if (useI) rii.p6(k - 2, k, k - 1, k - 1, k, k + 1); else rii.push(k - 2, k, k - 1, k - 1, k, k + 1); }
    }
  }

  return out;
}

// Safe polygon inset for irregular/L-shaped/courtyard sloped roofs and parapets.
// Returns {ring, dist} or null if the polygon is too thin/complex to inset cleanly.
function insetRing(raw, targetDist, isHole = false) {
  let n = raw.length / 2;
  if (n > 3 && Math.hypot(raw[0] - raw[(n - 1) * 2], raw[1] - raw[(n - 1) * 2 + 1]) < 1e-3) n--;
  if (n < 3 || n > 64) return null;
  const r = raw.slice(0, n * 2);
  const area = ringArea(r);
  if (Math.abs(area) < 12) return null;
  const sign = (area > 0 ? 1 : -1) * (isHole ? -1 : 1);
  const ex = new Float64Array(n), ez = new Float64Array(n), el = new Float64Array(n), nx = new Float64Array(n), nz = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, dx = r[j * 2] - r[i * 2], dz = r[j * 2 + 1] - r[i * 2 + 1], L = Math.hypot(dx, dz);
    if (L < .2) return null;
    ex[i] = dx; ez[i] = dz; el[i] = L; nx[i] = -dz / L * sign; nz[i] = dx / L * sign;
  }
  const segX = (ax, az, bx, bz, cx, cz, dx, dz) => {
    const r1x = bx - ax, r1z = bz - az, r2x = dx - cx, r2z = dz - cz, den = r1x * r2z - r1z * r2x;
    if (Math.abs(den) < 1e-8) return false;
    const t = ((cx - ax) * r2z - (cz - az) * r2x) / den, u = ((cx - ax) * r1z - (cz - az) * r1x) / den;
    return t > 1e-3 && t < 1 - 1e-3 && u > 1e-3 && u < 1 - 1e-3;
  };
  for (const factor of [1, .55]) {
    const d = targetDist * factor, out = new Array(n * 2);
    let ok = true;
    for (let i = 0; i < n; i++) {
      const p = (i - 1 + n) % n;
      let bx = nx[p] + nx[i], bz = nz[p] + nz[i], bl = Math.hypot(bx, bz);
      if (bl < 1e-4) { bx = nx[i]; bz = nz[i]; bl = 1; }
      const mx = bx / bl, mz = bz / bl, cosH = mx * nx[i] + mz * nz[i];
      if (cosH < .35) { ok = false; break; }
      const miter = Math.min(1.8, 1 / cosH);
      const px = r[i * 2] + mx * d * miter, pz = r[i * 2 + 1] + mz * d * miter;
      if (!isHole && !inRings([r], px, pz)) { ok = false; break; }
      out[i * 2] = px; out[i * 2 + 1] = pz;
    }
    if (!ok) continue;
    for (let i = 0; i < n && ok; i++) {
      const j = (i + 1) % n, dx = out[j * 2] - out[i * 2], dz = out[j * 2 + 1] - out[i * 2 + 1];
      if (dx * ex[i] + dz * ez[i] <= 0 || Math.hypot(dx, dz) < .25) { ok = false; break; }
      for (let k = i + 2; k < n; k++) {
        if (i === 0 && k === n - 1) continue;
        const l = (k + 1) % n;
        if (segX(out[i * 2], out[i * 2 + 1], out[j * 2], out[j * 2 + 1], out[k * 2], out[k * 2 + 1], out[l * 2], out[l * 2 + 1])) { ok = false; break; }
      }
    }
    if (ok && Math.abs(ringArea(out)) > 4) return {ring: out, dist: d};
  }
  return null;
}

// ---------- geometry helpers ----------
/** Triangles of a ribbon facing up. Ribbons are wound for the double-sided street material, water is only drawn from above. */
export function faceUp(rib) {
  const o = [];
  for (let k = rib.ii.length - 1; k >= 0; k--) { const i = rib.ii[k] * 3; o.push(rib.v[i], rib.v[i + 1], rib.v[i + 2]); }
  return o;
}
export function resample(flat, step) {
  const out = [];
  for (let i = 0; i < flat.length; i += 2) {
    if (i) {
      const ax = flat[i - 2], az = flat[i - 1], bx = flat[i], bz = flat[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / step);
      for (let k = 1; k < n; k++) out.push({x: lerp(ax, bx, k / n), z: lerp(az, bz, k / n)});
    }
    out.push({x: flat[i], z: flat[i + 1]});
  }
  return out;
}
// triangles of a polygon with holes ([outer, ...holes], flat rings); outer rings after the first are separate polygons
function triangulate(rings) {
  const toV = r => { const v = []; for (let i = 0; i < r.length; i += 2) v.push(new THREE.Vector2(r[i], r[i + 1])); if (v.length > 2 && v[0].equals(v.at(-1))) v.pop(); return v; };
  const outer = toV(rings[0]), holes = rings.slice(1).map(toV).filter(h => h.length > 2 && inRings([rings[0]], h[0].x, h[0].y));
  const others = rings.slice(1).filter((h, i) => !inRings([rings[0]], h[0], h[1]));
  const res = [];
  try {
    const all = [outer, ...holes].flat(), faces = THREE.ShapeUtils.triangulateShape(outer, holes);
    for (const f of faces) res.push(f.map(i => ({x: all[i].x, z: all[i].y})));
  } catch { /* broken outline: skip */ }
  for (const o of others) res.push(...triangulate([o]));
  return res;
}
// split long triangle edges so draped surfaces follow the ground
function subdivide(tri, max) {
  const out = [], stack = [tri];
  while (stack.length) {
    const [a, b, c] = stack.pop(), ab = Math.hypot(a.x - b.x, a.z - b.z), bc = Math.hypot(b.x - c.x, b.z - c.z), ca = Math.hypot(c.x - a.x, c.z - a.z), m = Math.max(ab, bc, ca);
    if (m <= max || out.length > 20000) { out.push([a, b, c]); continue; }
    const mid = (p, q) => ({x: (p.x + q.x) / 2, z: (p.z + q.z) / 2});
    if (m === ab) { const d = mid(a, b); stack.push([a, d, c], [d, b, c]); }
    else if (m === bc) { const d = mid(b, c); stack.push([a, b, d], [a, d, c]); }
    else { const d = mid(c, a); stack.push([a, b, d], [d, b, c]); }
  }
  return out;
}
// smallest rectangle around a ring: centre, unit long axis, half sides a ≥ b
function minRect(r) {
  let bestArea = Infinity, bux = 1, buz = 0, bu0 = 0, bu1 = 0, bv0 = 0, bv1 = 0;
  const n = r.length >> 1, lim = n === 4 ? 2 : n;
  for (let k = 0; k < lim; k++) {
    const k2 = k << 1, n2 = (k + 1 < n ? k + 1 : 0) << 1;
    const dx = r[n2] - r[k2], dz = r[n2 + 1] - r[k2 + 1], Ls = Math.sqrt(dx * dx + dz * dz);
    if (Ls < .5) continue;
    const ux = dx / Ls, uz = dz / Ls;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let i = 0; i < r.length; i += 2) {
      const rx = r[i], rz = r[i + 1], u = rx * ux + rz * uz, v = -rx * uz + rz * ux;
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    const area = (u1 - u0) * (v1 - v0);
    if (area < bestArea) { bestArea = area; bux = ux; buz = uz; bu0 = u0; bu1 = u1; bv0 = v0; bv1 = v1; }
  }
  if (bestArea === Infinity) return {cx: r[0], cz: r[1], ux: 1, uz: 0, a: 1, b: 1};
  const cu = (bu0 + bu1) * .5, cv = (bv0 + bv1) * .5, cx = cu * bux - cv * buz, cz = cu * buz + cv * bux;
  let a = (bu1 - bu0) * .5, b = (bv1 - bv0) * .5;
  if (b > a) { const t = a; a = b; b = t; const tx = bux; bux = -buz; buz = tx; }
  return {cx, cz, ux: bux, uz: buz, a, b};
}
// join ways that meet end to end (same name, or same class when unnamed) into longer lines
function chainsOf(list) {
  const key = p => Math.round(p.x * 2) + ',' + Math.round(p.z * 2);
  const ends = new Map();
  for (const r of list) for (const e of [r.pts[0], r.pts.at(-1)]) { const k = key(e); if (!ends.has(k)) ends.set(k, []); ends.get(k).push(r); }
  const used = new Set(), out = [];
  const same = (a, b) => a.n === b.n && (a.n || a.c === b.c);
  for (const r of list) {
    if (used.has(r)) continue;
    used.add(r);
    let pts = r.pts.slice(); const roads = [r];
    for (let dir = 0; dir < 2; dir++) {
      for (let guard = 0; guard < 200; guard++) {
        const end = dir ? pts[0] : pts.at(-1), k = key(end);
        const nx = (ends.get(k) || []).find(q => !used.has(q) && same(q, r));
        if (!nx) break;
        used.add(nx); roads.push(nx);
        const fwd = key(nx.pts[0]) === k;
        if (!dir) pts = pts.concat((fwd ? nx.pts : nx.pts.slice().reverse()).slice(1));
        else pts = (fwd ? nx.pts.slice().reverse() : nx.pts).slice(0, -1).concat(pts);
      }
    }
    let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    out.push({pts, roads, len, w: r.w, main: MAIN.has(r.c), c: r.c});
  }
  return out;
}

// the ground of a real place, see realGround
export function groundMaterial(winter, half) {
  const u = {uCore: {value: null}, uWide: {value: null}, uCoreBox: {value: new THREE.Vector4()}, uWideBox: {value: new THREE.Vector4()}, uHasCore: {value: 0}, uHasWide: {value: 0}, uSnow: {value: winter ? 1 : 0}};
  const m = patch(new THREE.MeshLambertMaterial({vertexColors: true}), 'ground', {uniforms: u,
    vHead: 'attribute vec3 aToday; varying vec3 vToday; varying float vNy;',
    vBegin: 'vNy = normal.y; vToday = aToday;',
    fHead: 'varying vec3 vToday; varying float vNy; uniform float uHasCore, uHasWide, uSnow; uniform sampler2D uCore, uWide; uniform vec4 uCoreBox, uWideBox;',
    fColor: `
      vec2 p = vWPos.xz;
      float future = futureAt(p);
      vec3 c = mix(vToday, diffuseColor.rgb, future);
      float outskirts = smoothstep(${(half * .84).toFixed(1)}, ${(half * 1.18).toFixed(1)}, max(abs(p.x), abs(p.y)));
      // Use broad land-cover colours from the orthophoto. Mip levels suppress
      // baked roof shadows and fine detail under the modelled streets.
      vec2 uc = (p - uCoreBox.xy) / max(uCoreBox.zw - uCoreBox.xy, vec2(1.));
      vec2 uw = (p - uWideBox.xy) / max(uWideBox.zw - uWideBox.xy, vec2(1.));
      vec3 photo = vec3(1.);
      if (uHasWide > .5 && all(greaterThan(uw, vec2(0.))) && all(lessThan(uw, vec2(1.))))
        photo = texture2D(uWide, vec2(uw.x, 1. - uw.y), 1.6).rgb;
      if (uHasCore > .5 && all(greaterThan(uc, vec2(0.))) && all(lessThan(uc, vec2(1.))))
        photo = texture2D(uCore, vec2(uc.x, 1. - uc.y), 2.).rgb;
      if (min(photo.r, min(photo.g, photo.b)) < .98 && uSnow < .5) {
        float green = smoothstep(.015, .062, photo.g - max(photo.r, photo.b));
        float bright = dot(photo, vec3(.3, .6, .1));
        vec3 fields = mix(vec3(.115, .29, .21), vec3(.42, .62, .31), smoothstep(.23, .42, bright));
        vec3 rock = mix(vec3(.29, .37, .42), vec3(.65, .67, .62), smoothstep(.31, .54, bright));
        vec3 tint = mix(rock, fields, green);
        c = mix(c, tint, mix(.16 * (1. - future), .54, outskirts));
      }
      float high = smoothstep(25., 300., vWPos.y);
      float cliff = (1. - smoothstep(.63, .82, vNy)) * high;
      vec3 stone = mix(vec3(.32, .40, .49), vec3(.54, .62, .68), smoothstep(600., 720., vWPos.y));
      c = mix(c, stone, .76 * cliff);
      c = mix(c, vec3(.38, .56, .64), outskirts * (.12 + .20 * high));
      if (uWhite > 0.) c = mix(c, vec3(.87, .93, .97), smoothstep(.42, .69, vNy) * uWhite);
      diffuseColor.rgb = atlasTint(c, future);`});
  m.userData.u = u; return m;
}
