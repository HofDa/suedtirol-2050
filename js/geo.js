// The real place around the school. Fetches open data in the browser (or in
// Node for the demo), turns it into a compact "site" and lists its named
// features for Claude. Works without the DOM.
//
//   OpenStreetMap (Overpass API): buildings, streets, railways, water, land use,
//     named places. © OpenStreetMap contributors, ODbL.
//   Autonome Provinz Bozen – Südtirol (geoservices, open data): 2.5 m terrain and
//     surface models (WCS) and aerial photos (WMS).
//
// Local coordinates: metres from the school, x to the east, z to the south
// (three.js: y is up). Projection: ETRS89 / UTM 32N (EPSG:25832).

import {packHeights, goodHeights} from './hoehen.js';

export const SITE_HALF = 1600;   // the detailed square reaches this far from the school
export const WCS = 'https://geoservices9.civis.bz.it/geoserver/ows';
export const WMS = 'https://geoservices.buergernetz.bz.it/mapproxy/ows';
export const ORTHO_LAYER = 'p_bz-Orthoimagery:Aerial-2023-RGB';
export const ORTHO_YEAR = 2023;
const OVERPASS = ['https://overpass.openstreetmap.fr/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass-api.de/api/interpreter'];
// what the province's services cover (EPSG:25832), a little generous
export const PROVINCE = {E0: 600000, E1: 775000, N0: 5113000, N1: 5226000}; // the province plus a margin (same extent as data/grid.json)
export const inProvince = (E, N) => E > PROVINCE.E0 && E < PROVINCE.E1 && N > PROVINCE.N0 && N < PROVINCE.N1;

// ---------- UTM 32N ----------
const A = 6378137, F = 1 / 298.257223563, E2 = F * (2 - F), EP2 = E2 / (1 - E2), K0 = .9996, LON0 = 9 * Math.PI / 180;
export function toUtm(lat, lon) {
  const p = lat * Math.PI / 180, l = lon * Math.PI / 180, s = Math.sin(p), c = Math.cos(p), t = Math.tan(p);
  const N = A / Math.sqrt(1 - E2 * s * s), T = t * t, C = EP2 * c * c, a = c * (l - LON0);
  const e4 = E2 * E2, e6 = e4 * E2;
  const M = A * ((1 - E2 / 4 - 3 * e4 / 64 - 5 * e6 / 256) * p - (3 * E2 / 8 + 3 * e4 / 32 + 45 * e6 / 1024) * Math.sin(2 * p) + (15 * e4 / 256 + 45 * e6 / 1024) * Math.sin(4 * p) - (35 * e6 / 3072) * Math.sin(6 * p));
  return {
    E: 500000 + K0 * N * (a + (1 - T + C) * a ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * EP2) * a ** 5 / 120),
    N: K0 * (M + N * t * (a * a / 2 + (5 - T + 9 * C + 4 * C * C) * a ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * EP2) * a ** 6 / 720)),
  };
}
export function toLatLon(E, N) {
  const e4 = E2 * E2, e6 = e4 * E2, e1 = (1 - Math.sqrt(1 - E2)) / (1 + Math.sqrt(1 - E2));
  const mu = N / K0 / (A * (1 - E2 / 4 - 3 * e4 / 64 - 5 * e6 / 256));
  const p1 = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + (151 * e1 ** 3 / 96) * Math.sin(6 * mu) + (1097 * e1 ** 4 / 512) * Math.sin(8 * mu);
  const s = Math.sin(p1), c = Math.cos(p1), t = Math.tan(p1);
  const N1 = A / Math.sqrt(1 - E2 * s * s), T1 = t * t, C1 = EP2 * c * c, R1 = A * (1 - E2) / (1 - E2 * s * s) ** 1.5, D = (E - 500000) / (N1 * K0);
  const lat = p1 - N1 * t / R1 * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * EP2) * D ** 4 / 24 + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * EP2 - 3 * C1 * C1) * D ** 6 / 720);
  const lon = LON0 + (D - (1 + 2 * T1 + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * EP2 + 24 * T1 * T1) * D ** 5 / 120) / c;
  return {lat: lat * 180 / Math.PI, lon: lon * 180 / Math.PI};
}

// ---------- GeoTIFF (uncompressed or Deflate float32, as the province's WCS sends it) ----------
async function inflateTiffChunk(buf, off, len) {
  const ds = new DecompressionStream('deflate');
  const stream = new Blob([new Uint8Array(buf, off, len)]).stream().pipeThrough(ds);
  return new Response(stream).arrayBuffer();
}
function parseTiffHeader(buf) {
  const v = new DataView(buf), le = v.getUint16(0) === 0x4949;
  const u16 = o => v.getUint16(o, le), u32 = o => v.getUint32(o, le);
  if (u16(2) !== 42) throw new Error('not a TIFF');
  const ifd = u32(4), n = u16(ifd), tags = {};
  const size = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 11: 4, 12: 8, 16: 8};
  for (let i = 0; i < n; i++) {
    const e = ifd + 2 + i * 12, tag = u16(e), type = u16(e + 2), count = u32(e + 4);
    const bytes = (size[type] || 1) * count, at = bytes <= 4 ? e + 8 : u32(e + 8);
    const read = k => type === 3 ? u16(at + k * 2) : type === 4 || type === 16 ? u32(at + k * (type === 16 ? 8 : 4)) : type === 12 ? v.getFloat64(at + k * 8, le) : type === 11 ? v.getFloat32(at + k * 4, le) : v.getUint8(at + k);
    tags[tag] = type === 2 ? new TextDecoder().decode(new Uint8Array(buf, at, Math.max(0, count - 1))) : Array.from({length: count}, (_, k) => read(k));
  }
  const W = tags[256][0], H = tags[257][0], comp = tags[259]?.[0] ?? 1;
  if (comp !== 1 && comp !== 8 && comp !== 32946) throw new Error('unsupported TIFF compression ' + comp);
  if (tags[258][0] !== 32) throw new Error('expected 32-bit samples');
  return {v, le, tags, W, H, comp};
}
function finishTiff({tags, W, H, le}, views) {
  const fmt = tags[339]?.[0] ?? 1, data = new Float32Array(W * H);
  const readVal = (dv, o) => fmt === 3 ? dv.getFloat32(o, le) : fmt === 2 ? dv.getInt32(o, le) : dv.getUint32(o, le);
  if (tags[324]) { // tiles
    const tw = tags[322][0], th = tags[323][0], across = Math.ceil(W / tw);
    views.forEach(({dv, base}, k) => {
      const tx = (k % across) * tw, ty = Math.floor(k / across) * th;
      for (let y = 0; y < th && ty + y < H; y++) for (let x = 0; x < tw && tx + x < W; x++) data[(ty + y) * W + tx + x] = readVal(dv, base + (y * tw + x) * 4);
    });
  } else { // strips
    const rps = tags[278]?.[0] ?? H;
    views.forEach(({dv, base}, k) => { for (let i = 0; i < rps * W && k * rps * W + i < W * H; i++) data[k * rps * W + i] = readVal(dv, base + i * 4); });
  }
  const nodata = tags[42113] ? parseFloat(tags[42113]) : null;
  if (nodata !== null) for (let i = 0; i < data.length; i++) if (data[i] === nodata || data[i] < -1000) data[i] = NaN;
  return {w: W, h: H, data};
}
export function readTiff(buf) {
  const hdr = parseTiffHeader(buf);
  const offs = hdr.tags[324] || hdr.tags[273], lens = hdr.tags[325] || hdr.tags[279];
  if (hdr.comp === 1) return finishTiff(hdr, offs.map(base => ({dv: hdr.v, base})));
  return Promise.all(offs.map((off, k) => inflateTiffChunk(buf, off, lens[k]).then(ab => ({dv: new DataView(ab), base: 0}))))
    .then(views => finishTiff(hdr, views));
}

// A height grid from the WCS: box in EPSG:25832, res in metres (2.5 × 1/scale).
// Returned grid: values at cell centres, row 0 in the north.
export async function fetchHeights({E0, N0, E1, N1}, res = 5, coverage = 'DigitalTerrainModel-2.5m', signal) {
  const base = `${WCS}?service=WCS&version=2.0.1&request=GetCoverage&coverageId=p_bz-Elevation__${coverage}&format=image/tiff`
    + `&subset=E(${E0},${E1})&subset=N(${N0},${N1})` + (res !== 2.5 ? `&SCALEFACTOR=${2.5 / res}` : '');
  let r = await fetch(base + '&geotiff:compression=Deflate', {signal});
  if (!r.ok) r = await fetch(base, {signal});
  if (!r.ok) throw new Error(`WCS ${r.status}`);
  const t = await readTiff(await r.arrayBuffer());
  return {...t, E0, N1, res: (E1 - E0) / t.w};
}
export function heightAt(g, E, N) {
  const fx = (E - g.E0) / g.res - .5, fy = (g.N1 - N) / g.res - .5;
  if (fx < 0 || fy < 0 || fx > g.w - 1 || fy > g.h - 1) return NaN;
  const x = Math.min(g.w - 2, Math.floor(fx)), y = Math.min(g.h - 2, Math.floor(fy)), u = fx - x, w = fy - y, d = g.data, W = g.w;
  return (d[y * W + x] * (1 - u) + d[y * W + x + 1] * u) * (1 - w) + (d[(y + 1) * W + x] * (1 - u) + d[(y + 1) * W + x + 1] * u) * w;
}

export const orthoUrl = ({E0, N0, E1, N1}, px, layer = ORTHO_LAYER) =>
  `${WMS}?service=WMS&version=1.3.0&request=GetMap&styles=&crs=EPSG:25832&format=image/jpeg&layers=${layer}&bbox=${E0},${N0},${E1},${N1}&width=${px}&height=${px}`;

// ---------- OpenStreetMap ----------
export function overpassQuery(E, N, half = SITE_HALF) {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => toLatLon(E + a * half, N + b * half));
  const s = Math.min(...corners.map(c => c.lat)), n = Math.max(...corners.map(c => c.lat)), w = Math.min(...corners.map(c => c.lon)), e = Math.max(...corners.map(c => c.lon));
  const B = `(${s.toFixed(5)},${w.toFixed(5)},${n.toFixed(5)},${e.toFixed(5)})`;
  return `[out:json][timeout:120];(
way[building]${B};relation[building]${B};
way[highway]${B};way[railway]${B};way[aerialway]${B};
way[waterway]${B};way[natural~"^(water|wood|scrub|grassland|heath|bare_rock|scree|wetland|shingle)$"]${B};relation[natural~"^(water|wood|scrub|grassland)$"]${B};
way[landuse]${B};relation[landuse]${B};way[leisure]${B};relation[leisure]${B};
way[amenity]${B};relation[amenity]${B};way[place=square]${B};relation[place=square]${B};relation[highway=pedestrian][area=yes]${B};way[tourism]${B};way[historic]${B};
node[amenity~"^(school|kindergarten|place_of_worship|townhall|library|marketplace|cinema|theatre|hospital|university|college|community_centre|arts_centre|fountain|youth_centre)$"]${B};
node[place~"^(town|village|suburb|quarter|neighbourhood|hamlet)$"]${B};node[natural=tree]${B};
node[tourism~"^(museum|attraction|viewpoint)$"]${B};node[historic~"^(castle|monument|memorial|ruins|tower|city_gate|church)$"]${B};
node[railway~"^(station|halt|tram_stop)$"]${B};node[aerialway=station]${B};
);out geom qt;`;
}

const bboxOf4 = (E, N, half) => {
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => toLatLon(E + a * half, N + b * half));
  return `(${Math.min(...c.map(p => p.lat)).toFixed(5)},${Math.min(...c.map(p => p.lon)).toFixed(5)},${Math.max(...c.map(p => p.lat)).toFixed(5)},${Math.max(...c.map(p => p.lon)).toFixed(5)})`;
};
// schools near a point, for picking the exact spot: [{name, E, N, d}]
export async function fetchSchools(E, N, half = 900, signal) {
  const osm = await fetchOsm(E, N, {half, signal, query: `[out:json][timeout:25];nwr[amenity~"^(school|kindergarten|college)$"]${bboxOf4(E, N, half)};out center tags;`});
  return osm.elements.map(e => { const c = e.center || e; const u = toUtm(c.lat, c.lon); return {name: shortName(e.tags?.name) || null, kind: e.tags?.amenity, E: u.E, N: u.N, d: Math.hypot(u.E - E, u.N - N)}; })
    .filter(s => s.name && Math.abs(s.E - E) < half && Math.abs(s.N - N) < half).sort((a, b) => a.d - b.d).slice(0, 14);
}

export async function fetchOsm(E, N, {half = SITE_HALF, signal, onWait, query} = {}) {
  const body = 'data=' + encodeURIComponent(query || overpassQuery(E, N, half));
  let last;
  for (let round = 0; round < 3; round++) {
    for (const url of OVERPASS) {
      try {
        const r = await fetch(url, {method: 'POST', body, headers: {'content-type': 'application/x-www-form-urlencoded'}, signal});
        const text = await r.text();
        if (r.ok && text.trimStart().startsWith('{')) {
          const j = JSON.parse(text);
          if (!j.remark && (query || (j.elements && j.elements.length > 0))) return j;
          last = new Error(j.remark || 'Overpass empty');
        } else {
          last = new Error(`Overpass ${r.status}`);
        }
      } catch (e) { if (e.name === 'AbortError') throw e; last = e; }
    }
    onWait?.(round + 1);
    await new Promise(r => setTimeout(r, 4000 * (round + 1)));
  }
  throw last || new Error('Overpass');
}

// ---------- geometry helpers ----------
export const ringArea = r => { let s = 0; for (let i = 0, n = r.length / 2; i < n; i++) { const j = (i + 1) % n; s += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; } return s / 2; };
export function ringCentroid(r) {
  let cx = 0, cz = 0, a = 0;
  for (let i = 0, n = r.length / 2; i < n; i++) { const j = (i + 1) % n, f = r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; a += f; cx += (r[i * 2] + r[j * 2]) * f; cz += (r[i * 2 + 1] + r[j * 2 + 1]) * f; }
  if (Math.abs(a) < 1e-6) { let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; } return {x: x / (r.length / 2), z: z / (r.length / 2)}; }
  return {x: cx / (3 * a), z: cz / (3 * a)};
}
export function inRings(rings, x, z) { // even-odd over all rings (outer and holes)
  let inside = false;
  for (const r of rings) for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) {
    const xi = r[i * 2], zi = r[i * 2 + 1], xj = r[j * 2], zj = r[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
export function bboxOf(arr) { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < arr.length; i += 2) { x0 = Math.min(x0, arr[i]); x1 = Math.max(x1, arr[i]); z0 = Math.min(z0, arr[i + 1]); z1 = Math.max(z1, arr[i + 1]); } return {x0, z0, x1, z1}; }
export const lineLength = p => { let s = 0; for (let i = 2; i < p.length; i += 2) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return s; };
// clip a closed ring to a square (Sutherland–Hodgman)
function clipRing(r, h) {
  let pts = [];
  for (let i = 0; i < r.length; i += 2) pts.push([r[i], r[i + 1]]);
  for (const [axis, sign] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
    const inside = p => p[axis] * sign <= h, out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if (inside(a)) out.push(a);
      if (inside(a) !== inside(b)) { const t = (h * sign - a[axis]) / (b[axis] - a[axis]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    pts = out; if (!pts.length) return null;
  }
  return pts.length >= 3 ? pts.flat() : null;
}
// split a line into the parts inside the square
function clipLine(p, h) {
  const parts = []; let cur = [];
  for (let i = 0; i < p.length; i += 2) {
    const ok = Math.abs(p[i]) <= h && Math.abs(p[i + 1]) <= h;
    if (ok) { if (!cur.length && i) cur.push(p[i - 2], p[i - 1]); cur.push(p[i], p[i + 1]); }
    else if (cur.length) { cur.push(p[i], p[i + 1]); parts.push(cur); cur = []; }
  }
  if (cur.length >= 4) parts.push(cur);
  return parts.filter(q => q.length >= 4);
}

// ---------- OSM → site ----------
const AREA_CLASS = {
  landuse: {residential: 'residential', commercial: 'commercial', retail: 'commercial', industrial: 'industrial', farmland: 'farmland', farmyard: 'farmyard', meadow: 'meadow', orchard: 'orchard',
    vineyard: 'vineyard', forest: 'forest', grass: 'grass', village_green: 'grass', flowerbed: 'grass', cemetery: 'cemetery', construction: 'construction', brownfield: 'brownfield',
    greenfield: 'meadow', greenhouse_horticulture: 'greenhouse', recreation_ground: 'park', religious: 'religious', education: 'education', railway: 'railway', allotments: 'garden', plant_nursery: 'farmland', reservoir: 'water', basin: 'water', garages: 'parking', quarry: 'rock'},
  natural: {wood: 'forest', scrub: 'scrub', grassland: 'meadow', heath: 'meadow', bare_rock: 'rock', scree: 'rock', shingle: 'gravel', wetland: 'wetland', water: 'water'},
  leisure: {park: 'park', garden: 'garden', pitch: 'pitch', playground: 'playground', sports_centre: 'pitch', stadium: 'pitch', track: 'pitch', swimming_pool: 'pool', golf_course: 'grass', dog_park: 'park', schoolyard: 'education', water_park: 'pool'},
  amenity: {parking: 'parking', school: 'education', kindergarten: 'education', college: 'education', university: 'education', grave_yard: 'cemetery', marketplace: 'square', hospital: 'hospital'},
  place: {square: 'square'},
  highway: {pedestrian: 'square'},
};
const POI_KIND = t => t.amenity === 'place_of_worship' ? 'church' : ['school', 'kindergarten', 'townhall', 'library', 'marketplace', 'cinema', 'theatre', 'hospital', 'university', 'college', 'community_centre', 'arts_centre', 'fountain', 'youth_centre'].includes(t.amenity) ? t.amenity
  : t.railway === 'station' || t.railway === 'halt' || t.public_transport === 'station' ? 'station' : t.aerialway === 'station' ? 'cable_car_station' : t.tourism === 'museum' ? 'museum' : t.tourism === 'viewpoint' ? 'viewpoint' : t.tourism === 'attraction' ? 'attraction'
  : t.historic ? (['castle', 'church', 'tower', 'city_gate', 'ruins'].includes(t.historic) ? t.historic : 'monument') : null;
const ROAD_CLASS = {motorway: 'motorway', motorway_link: 'motorway', trunk: 'trunk', trunk_link: 'trunk', primary: 'primary', primary_link: 'primary', secondary: 'secondary', secondary_link: 'secondary',
  tertiary: 'tertiary', tertiary_link: 'tertiary', unclassified: 'minor', residential: 'residential', living_street: 'living', service: 'service', pedestrian: 'pedestrian', track: 'track',
  footway: 'foot', path: 'foot', steps: 'foot', bridleway: 'foot', cycleway: 'cycle', road: 'minor'};
const shortName = n => n ? String(n).split(/\s+[-–]\s+/)[0].trim().slice(0, 60) : undefined; // "Brixen - Bressanone" → "Brixen"

function joinRings(ways) { // ways: arrays of [lon,lat] points → closed rings
  const open = ways.map(w => w.slice()), rings = [];
  const key = p => p[0].toFixed(7) + ',' + p[1].toFixed(7);
  while (open.length) {
    let ring = open.shift();
    let guard = 0;
    while (key(ring[0]) !== key(ring.at(-1)) && guard++ < 500) {
      const i = open.findIndex(w => key(w[0]) === key(ring.at(-1)) || key(w.at(-1)) === key(ring.at(-1)));
      if (i < 0) break;
      const w = open.splice(i, 1)[0];
      ring = ring.concat(key(w[0]) === key(ring.at(-1)) ? w.slice(1) : w.slice(0, -1).reverse());
    }
    if (ring.length >= 4) rings.push(ring);
  }
  return rings;
}

// Builds the compact site from Overpass JSON and (optionally) the terrain and
// surface models, which give each building its real height.
export function buildSite({E, N, osm, dtm, dsm, half = SITE_HALF, school = null}) {
  const r1 = v => Math.round(v * 10) / 10;
  const loc = (lat, lon) => { const u = toUtm(lat, lon); return [r1(u.E - E), r1(N - u.N)]; };
  const flat = pts => pts.flatMap(p => loc(p.lat, p.lon));
  const lim = half + 150;
  const site = {v: 1, E: Math.round(E * 10) / 10, N: Math.round(N * 10) / 10, half, made: new Date().toISOString(), e0: null, school: null,
    buildings: [], roads: [], rails: [], waterways: [], water: [], areas: [], pois: [], quarters: [], trees: [], aerialways: []};
  const els = osm.elements || [];
  // {outer: [ring], inner: [ring]}, clipped to the square
  const geomRings = el => {
    const clip = list => list.map(r => clipRing(r, lim)).filter(Boolean);
    if (el.type === 'way') { const p = flat(el.geometry || []); return {outer: p.length >= 6 ? clip([p]) : [], inner: []}; }
    const outer = [], inner = [];
    for (const m of el.members || []) if (m.type === 'way' && m.geometry) (m.role === 'inner' ? inner : outer).push(m.geometry.map(g => [g.lon, g.lat]));
    const conv = rs => joinRings(rs).map(r => r.flatMap(([lon, lat]) => loc(lat, lon)));
    return {outer: clip(conv(outer)), inner: clip(conv(inner))};
  };
  const closed = el => el.type === 'relation' || (el.geometry?.length > 3 && el.geometry[0].lat === el.geometry.at(-1).lat && el.geometry[0].lon === el.geometry.at(-1).lon);
  const nodePos = el => el.type === 'node' ? loc(el.lat, el.lon) : el.center ? loc(el.center.lat, el.center.lon) : null;

  for (const el of els) {
    const t = el.tags || {};
    if (el.type === 'node') {
      const [x, z] = loc(el.lat, el.lon);
      if (Math.abs(x) > lim || Math.abs(z) > lim) continue;
      if (t.natural === 'tree') { site.trees.push(x, z); continue; }
      if (t.place && t.name) { site.quarters.push({k: t.place, n: shortName(t.name), x, z}); continue; }
      const k = POI_KIND(t);
      if (k && (t.name || ['school', 'church', 'station', 'fountain', 'kindergarten'].includes(k))) site.pois.push({k, n: shortName(t.name), x, z});
      continue;
    }
    if (t.building && t.building !== 'no' && !(+t.layer < 0) && t.location !== 'underground') {
      const g = geomRings(el);
      for (const outer of g.outer) {
        if (Math.abs(ringArea(outer)) < 6) continue;
        const lv = parseFloat(t['building:levels']), ht = parseFloat(t.height);
        const b = {p: outer, k: t.building};
        const holes = g.inner.filter(h => inRings([outer], h[0], h[1]));
        if (holes.length) b.holes = holes;
        if (t.name) b.n = shortName(t.name);
        if (Number.isFinite(ht)) b.ht = ht; else if (Number.isFinite(lv)) b.lv = lv;
        const k = POI_KIND(t) || (t.building === 'church' || t.building === 'cathedral' || t.building === 'chapel' ? 'church' : null);
        if (k && t.name && outer === g.outer[0]) { const c = ringCentroid(outer); site.pois.push({k, n: shortName(t.name), x: r1(c.x), z: r1(c.z), b: site.buildings.length}); }
        site.buildings.push(b);
      }
      continue;
    }
    if (t.highway && el.type === 'way' && !(t.area === 'yes' && t.highway === 'pedestrian')) {
      const c = ROAD_CLASS[t.highway];
      if (!c || t.tunnel === 'yes' || t.tunnel === 'building_passage' && c === 'foot') continue;
      for (const p of clipLine(flat(el.geometry), lim)) {
        const r = {p, c};
        if (t.name) r.n = shortName(t.name); else if (t.ref && (c === 'motorway' || c === 'trunk')) r.n = t.ref;
        if (t.bridge && t.bridge !== 'no') r.b = 1;
        if (t.highway === 'steps') r.s = 1;
        if (t.layer) r.l = +t.layer || 0;
        site.roads.push(r);
      }
      continue;
    }
    if (t.railway && el.type === 'way' && ['rail', 'light_rail', 'narrow_gauge', 'tram', 'funicular'].includes(t.railway)) {
      if (t.tunnel === 'yes') continue;
      for (const p of clipLine(flat(el.geometry), lim)) site.rails.push({p, k: t.railway === 'tram' ? 'tram' : 'rail', ...(t.bridge && t.bridge !== 'no' ? {b: 1} : {}), ...(t.service ? {s: 1} : {})});
      continue;
    }
    if (t.aerialway && el.type === 'way') { site.aerialways.push({p: flat(el.geometry), k: t.aerialway, n: shortName(t.name)}); continue; }
    if (t.waterway && el.type === 'way' && !closed(el) && ['river', 'stream', 'canal', 'ditch', 'drain', 'brook'].includes(t.waterway)) {
      if (t.tunnel === 'culvert' || t.tunnel === 'yes') continue;
      for (const p of clipLine(flat(el.geometry), lim)) site.waterways.push({p, k: t.waterway === 'river' || t.waterway === 'canal' ? t.waterway : 'stream', ...(t.name ? {n: shortName(t.name)} : {})});
      continue;
    }
    // areas
    let k = null;
    if (t.natural === 'water' || t.waterway === 'riverbank' || t.landuse === 'reservoir' || t.landuse === 'basin') k = 'water';
    else for (const key of ['amenity', 'leisure', 'landuse', 'natural', 'place', 'highway']) { const c = AREA_CLASS[key][t[key]]; if (c) { k = c; break; } }
    if (!k || !closed(el)) continue;
    if (k === 'parking' && (t.parking === 'underground' || t.parking === 'multi-storey' || t.parking === 'rooftop')) continue;
    const g = geomRings(el);
    if (!g.outer.length) continue;
    const area = g.outer.reduce((s, r) => s + Math.abs(ringArea(r)), 0) - g.inner.reduce((s, r) => s + Math.abs(ringArea(r)), 0);
    if (area < 20) continue;
    const rings = [...g.outer, ...g.inner];
    const a = {rings, k, m2: Math.round(area)};
    if (t.name) a.n = shortName(t.name);
    if (k === 'water') { site.water.push(a); continue; }
    if (k === 'pitch' && t.sport) a.sport = t.sport.split(';')[0];
    site.areas.push(a);
  }
  // the biggest areas first, so smaller ones are drawn over them
  site.areas.sort((a, b) => b.m2 - a.m2);

  // the ground, for walks that avoid climbs
  if (dtm) { const hm = packHeights((x, z) => heightAt(dtm, E + x, N - z), half); if (hm) site.hm = hm; }
  // real heights from surface minus terrain
  if (dtm && dsm) {
    site.e0 = r1(heightAt(dtm, E, N));
    for (const b of site.buildings) {
      const bb = bboxOf(b.p), rings = [b.p, ...(b.holes || [])], diffs = [];
      const step = Math.max(1.25, Math.min(4, Math.sqrt((bb.x1 - bb.x0) * (bb.z1 - bb.z0)) / 8));
      for (let x = bb.x0 + step / 2; x < bb.x1; x += step) for (let z = bb.z0 + step / 2; z < bb.z1; z += step) {
        if (!inRings(rings, x, z)) continue;
        const s = heightAt(dsm, E + x, N - z), g = heightAt(dtm, E + x, N - z);
        if (Number.isFinite(s) && Number.isFinite(g)) diffs.push(s - g);
      }
      if (diffs.length >= 3) {
        diffs.sort((p, q) => p - q);
        const q = f => diffs[Math.min(diffs.length - 1, Math.floor(diffs.length * f))];
        const eave = q(.2), top = q(.95);
        if (top > 2) { b.h = r1(Math.max(2.4, Math.min(80, eave))); b.r = r1(Math.max(0, Math.min(25, top - Math.max(2.4, eave)))); }
      }
    }
  }
  if (school) {
    site.school = {n: school.name || null, x: 0, z: 0};
  } else {
    const near = site.pois.filter(p => p.k === 'school').sort((p, q) => Math.hypot(p.x, p.z) - Math.hypot(q.x, q.z))[0];
    if (near && Math.hypot(near.x, near.z) < 60) site.school = {n: near.n || null, x: 0, z: 0};
  }
  return site;
}

// All in one: OSM plus the two height models (when the province covers the place).
export async function fetchSite(E, N, {schoolName, onStep, signal} = {}) {
  const half = SITE_HALF, box = {E0: E - half - 100, N0: N - half - 100, E1: E + half + 100, N1: N + half + 100};
  onStep?.('osm');
  const osmP = fetchOsm(E, N, {signal, onWait: n => onStep?.('wait', n)});
  let dtm = null, dsm = null;
  if (inProvince(E, N)) {
    onStep?.('heights');
    for (let attempt = 0; attempt < 3 && !dsm; attempt++) {
      try {
        dtm = await fetchHeights(box, 2.5, 'DigitalTerrainModel-2.5m', signal);
        dsm = await fetchHeights(box, 2.5, 'DigitalElevationModel-2.5m', signal);
      } catch (e) { if (e.name === 'AbortError') throw e; console.warn('heights', e.message); dtm = dsm = null; }
    }
  }
  const osm = await osmP;
  onStep?.('build');
  return buildSite({E, N, osm, dtm, dsm, half, school: schoolName ? {name: schoolName} : null});
}

// ---------- named features, for Claude and for anchoring ----------
const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const direction = (x, z) => DIRS[Math.round(((Math.atan2(x, -z) * 180 / Math.PI) + 360) % 360 / 45) % 8];
const ROAD_RANK = {motorway: 6, trunk: 5, primary: 5, secondary: 4, tertiary: 3, pedestrian: 3, living: 2, minor: 2, residential: 2, service: 0, track: 0, foot: 0, cycle: 1};
const AREA_LABEL = {parking: 'car park', park: 'park', pitch: 'sports field', playground: 'playground', square: 'square', meadow: 'meadow', orchard: 'apple orchard', vineyard: 'vineyard',
  farmland: 'field', cemetery: 'cemetery', construction: 'building site', brownfield: 'unused land', education: 'school grounds', garden: 'gardens', grass: 'lawn', pool: 'swimming pool', industrial: 'industrial area', commercial: 'shops and businesses', forest: 'forest', greenhouse: 'greenhouses', hospital: 'hospital grounds', railway: 'railway land', scrub: 'bushes', wetland: 'wetland'};
const POI_LABEL = {church: 'church', school: 'school', kindergarten: 'kindergarten', townhall: 'town hall', library: 'library', marketplace: 'market place', cinema: 'cinema', theatre: 'theatre', hospital: 'hospital',
  university: 'university', college: 'college', community_centre: 'community centre', arts_centre: 'arts centre', fountain: 'fountain', youth_centre: 'youth centre', station: 'railway station', cable_car_station: 'cable car station',
  museum: 'museum', viewpoint: 'viewpoint', attraction: 'sight', castle: 'castle', tower: 'tower', city_gate: 'town gate', ruins: 'ruins', monument: 'monument'};

// ---------- compact delta packing for site JSON (supports dm:1 legacy and dm:2 columnar) ----------
function dpSimplifyRing(p, tol) {
  const n = p.length / 2;
  if (n <= 6 || tol <= 0) return p;
  const keep = new Uint8Array(n);
  keep[0] = 1; keep[n - 1] = 1;
  const tol2 = tol * tol, stack = [0, n - 1];
  while (stack.length) {
    const b = stack.pop(), a = stack.pop();
    let maxD = 0, idx = -1;
    const ax = p[a * 2], az = p[a * 2 + 1], dx = p[b * 2] - ax, dz = p[b * 2 + 1] - az, L2 = dx * dx + dz * dz;
    for (let i = a + 1; i < b; i++) {
      const px = p[i * 2] - ax, pz = p[i * 2 + 1] - az;
      let d2;
      if (L2 < 1e-6) d2 = px * px + pz * pz;
      else {
        const t = Math.max(0, Math.min(1, (px * dx + pz * dz) / L2));
        const ex = px - dx * t, ez = pz - dz * t;
        d2 = ex * ex + ez * ez;
      }
      if (d2 > maxD) { maxD = d2; idx = i; }
    }
    if (maxD > tol2 && idx > a) { keep[idx] = 1; stack.push(a, idx, idx, b); }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(p[i * 2], p[i * 2 + 1]);
  return out.length >= 6 ? out : p;
}
function encDelta(p, closed = false, sc = 10) {
  let len = p.length;
  if (closed && len >= 8 && Math.round(p[0] * sc) === Math.round(p[len - 2] * sc) && Math.round(p[1] * sc) === Math.round(p[len - 1] * sc)) len -= 2;
  const out = new Array(len);
  let px = 0, pz = 0;
  for (let i = 0; i < len; i += 2) {
    const x = Math.round(p[i] * sc), z = Math.round(p[i + 1] * sc);
    out[i] = x - px; out[i + 1] = z - pz; px = x; pz = z;
  }
  return out;
}
function decDelta(d, sc = 10) {
  const out = new Array(d.length), inv = 1 / sc;
  let x = 0, z = 0;
  for (let i = 0; i < d.length; i += 2) {
    x += d[i]; z += d[i + 1];
    out[i] = x * inv; out[i + 1] = z * inv;
  }
  return out;
}
export function packSite(raw, {sc = 4, areaTol = 1.0} = {}) {
  if (!raw || raw.dm === 2) return raw;
  const site = raw.dm ? unpackSite(raw) : raw;
  const dict = [], dmap = new Map();
  const intern = s => {
    if (!s) return 0;
    let i = dmap.get(s);
    if (i === undefined) { i = dict.length + 1; dict.push(s); dmap.set(s, i); }
    return i;
  };
  const trim = (row, min) => { while (row.length > min && !row[row.length - 1]) row.pop(); return row; };
  return {
    ...site,
    dm: 2,
    sc,
    dict,
    buildings: site.buildings.map(b => trim([
      encDelta(b.p, true, sc), intern(b.k),
      b.h ? Math.round(b.h * 10) : 0, b.r ? Math.round(b.r * 10) : 0,
      b.lv || 0, b.ht ? Math.round(b.ht * 10) : 0,
      b.n || 0, b.holes ? b.holes.map(h => encDelta(h, true, sc)) : 0,
    ], 2)),
    roads: site.roads.map(r => trim([encDelta(r.p, false, sc), intern(r.c), intern(r.n), r.b ? 1 : 0, r.s ? 1 : 0], 2)),
    rails: (site.rails || []).map(r => trim([encDelta(r.p, false, sc), intern(r.k), r.b ? 1 : 0], 2)),
    waterways: (site.waterways || []).map(w => trim([encDelta(w.p, false, sc), intern(w.k), intern(w.n)], 2)),
    water: (site.water || []).map(w => trim([w.rings.map(r => encDelta(r, true, sc)), intern(w.n)], 1)),
    areas: (site.areas || []).map(a => trim([
      a.rings.map(r => encDelta(areaTol ? dpSimplifyRing(r, areaTol) : r, true, sc)),
      intern(a.k), a.m2 || 0, intern(a.n), a.sport ? intern(a.sport) : 0,
    ], 3)),
    aerialways: (site.aerialways || []).map(a => trim([encDelta(a.p, false, sc), intern(a.k), intern(a.n)], 2)),
    trees: encDelta(site.trees || [], false, sc),
  };
}
export function unpackSite(site) {
  if (!site || !site.dm) return site;
  if (site.dm === 2) {
    const sc = site.sc || 10, dict = site.dict || [];
    const str = i => (i ? dict[i - 1] : undefined);
    const out = {
      ...site,
      dm: 0,
      buildings: site.buildings.map(r => {
        const o = {p: decDelta(r[0], sc), k: str(r[1]) || 'yes'};
        if (r[2]) o.h = r[2] / 10;
        if (r[3]) o.r = r[3] / 10;
        if (r[4]) o.lv = r[4];
        if (r[5]) o.ht = r[5] / 10;
        if (r[6]) o.n = r[6];
        if (r[7]) o.holes = r[7].map(h => decDelta(h, sc));
        return o;
      }),
      roads: site.roads.map(r => {
        const o = {p: decDelta(r[0], sc), c: str(r[1]) || 'minor'};
        if (r[2]) o.n = str(r[2]);
        if (r[3]) o.b = 1;
        if (r[4]) o.s = 1;
        return o;
      }),
      rails: (site.rails || []).map(r => {
        const o = {p: decDelta(r[0], sc), k: str(r[1]) || 'rail'};
        if (r[2]) o.b = 1;
        return o;
      }),
      waterways: (site.waterways || []).map(w => {
        const o = {p: decDelta(w[0], sc), k: str(w[1]) || 'stream'};
        if (w[2]) o.n = str(w[2]);
        return o;
      }),
      water: (site.water || []).map(w => {
        const o = {rings: w[0].map(r => decDelta(r, sc))};
        if (w[1]) o.n = str(w[1]);
        return o;
      }),
      areas: (site.areas || []).map(a => {
        const o = {rings: a[0].map(r => decDelta(r, sc)), k: str(a[1]) || 'meadow', m2: a[2] || 0};
        if (a[3]) o.n = str(a[3]);
        if (a[4]) o.sport = str(a[4]);
        return o;
      }),
      aerialways: (site.aerialways || []).map(a => {
        const o = {p: decDelta(a[0], sc), k: str(a[1]) || 'gondola'};
        if (a[2]) o.n = str(a[2]);
        return o;
      }),
      trees: decDelta(site.trees || [], sc),
    };
    delete out.sc; delete out.dict;
    return out;
  }
  return {
    ...site,
    dm: 0,
    buildings: site.buildings.map(b => ({...b, p: decDelta(b.p), ...(b.holes ? {holes: b.holes.map(h => decDelta(h))} : {})})),
    roads: site.roads.map(r => ({...r, p: decDelta(r.p)})),
    rails: (site.rails || []).map(r => ({...r, p: decDelta(r.p)})),
    waterways: (site.waterways || []).map(w => ({...w, p: decDelta(w.p)})),
    water: (site.water || []).map(w => ({...w, rings: w.rings.map(r => decDelta(r))})),
    areas: (site.areas || []).map(a => ({...a, rings: a.rings.map(r => decDelta(r))})),
    aerialways: (site.aerialways || []).map(a => ({...a, p: decDelta(a.p)})),
    trees: decDelta(site.trees || []),
  };
}

// The same map with another middle: (E, N) becomes 0,0. Whatever then lies
// outside the square is cut off, and what the old map did not cover stays empty.
export function moveSite(raw, E, N, school = null) {
  const site = unpackSite(raw), dx = site.E - E, dz = N - site.N, lim = site.half + 150;
  const near = o => Math.abs(o.x) <= lim && Math.abs(o.z) <= lim;
  const line = p => { const out = new Array(p.length); for (let i = 0; i < p.length; i += 2) { out[i] = p[i] + dx; out[i + 1] = p[i + 1] + dz; } return out; };
  const lines = list => (list || []).flatMap(o => clipLine(line(o.p), lim).map(p => ({...o, p})));
  const areas = list => (list || []).map(a => ({...a, rings: a.rings.map(r => clipRing(line(r), lim)).filter(Boolean)})).filter(a => a.rings.length);
  const spots = list => (list || []).map(o => ({...o, x: o.x + dx, z: o.z + dz})).filter(near);
  const index = new Map(), buildings = [];
  site.buildings.forEach((b, i) => { const p = line(b.p); if (!near({x: p[0], z: p[1]})) return; index.set(i, buildings.length); buildings.push({...b, p, ...(b.holes ? {holes: b.holes.map(line)} : {})}); });
  const trees = []; { const t = line(site.trees || []); for (let i = 0; i < t.length; i += 2) if (near({x: t[i], z: t[i + 1]})) trees.push(t[i], t[i + 1]); }
  return {...site, E, N, buildings, trees, roads: lines(site.roads), rails: lines(site.rails), waterways: lines(site.waterways), aerialways: lines(site.aerialways),
    water: areas(site.water), areas: areas(site.areas), quarters: spots(site.quarters),
    pois: spots(site.pois).map(({b, ...p}) => index.has(b) ? {...p, b: index.get(b)} : p),
    ...(site.spots ? {spots: spots(site.spots)} : {}),
    ...(site.hm ? {hm: {...site.hm, x: site.hm.x + dx, z: site.hm.z + dz}} : {}),
    school: school || Math.hypot(dx, dz) >= 1 ? {n: school, x: 0, z: 0} : site.school};
}

// Deterministic list of the features Claude may refer to. Same site → same ids.
const NATURAL = new Set(['hot', 'cool', 'tree', 'grove', 'water', 'wet', 'rock', 'viewpoint', 'fountain', 'bridge']);
const SPOT_LABEL = {hot: 'probably hot place, compared by the class', cool: 'probably cool place, compared by the class', tree: 'protected tree', grove: 'protected nature', water: 'protected water', wet: 'protected wetland', rock: 'protected rock', church: 'church', chapel: 'chapel', monastery: 'monastery', castle: 'castle', fort: 'historic gate, tower or wall', manor: 'historic manor house', house: 'historic house', inn: 'historic inn', public: 'historic public building', garden: 'historic garden',
  sight: 'sight', farm: 'historic farm', mill: 'old mill, workshop or factory', wayside: 'wayside shrine', memorial: 'memorial', fountain: 'fountain', bridge: 'historic bridge', station: 'station', museum: 'museum', viewpoint: 'viewpoint'};
// the building at a point, or the closest one a few steps away (the lists and the map differ a little)
export function buildingAt(site, x, z, reach = 9) {
  let best = null, bd = reach;
  site.buildings.forEach((b, i) => {
    const p = b.p; if (Math.abs(p[0] - x) > 90 || Math.abs(p[1] - z) > 90) return;
    if (inRings([p], x, z)) { best = i; bd = -1; return; }
    if (bd > 0) for (let j = 0, n = p.length; j < n; j += 2) { const ax = p[j], az = p[j + 1], dx = p[(j + 2) % n] - ax, dz = p[(j + 3) % n] - az, f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * f - x, az + dz * f - z); if (d < bd) { bd = d; best = i; } }
  });
  return best;
}
export function catalog(rawSite) {
  const site = unpackSite(rawSite);
  if (!site) return [];
  const out = [], dist = (x, z) => Math.hypot(x, z);
  // where the town or village centre is
  const towns = site.quarters.filter(q => q.k === 'city' || q.k === 'town' || q.k === 'village').sort((a, b) => (dist(a.x, a.z) + (a.k === 'village' ? 1200 : 0)) - (dist(b.x, b.z) + (b.k === 'village' ? 1200 : 0)));
  const qs = site.quarters.filter(q => dist(q.x, q.z) < site.half).sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z)).slice(0, 16);
  qs.forEach((q, i) => out.push({id: 'q' + (i + 1), kind: 'quarter', label: {town: 'town centre', village: 'village', suburb: 'part of town', quarter: 'quarter', neighbourhood: 'neighbourhood', hamlet: 'hamlet'}[q.k] || 'place', name: q.n, x: q.x, z: q.z, r: q.k === 'town' ? 350 : q.k === 'village' ? 250 : 180}));
  // landmarks
  const seen = new Set();
  const pois = site.pois.filter(p => dist(p.x, p.z) < site.half && (p.n || p.k === 'church' || p.k === 'station'))
    .filter(p => { const k = p.k + (p.n || Math.round(p.x / 50) + ',' + Math.round(p.z / 50)); if (seen.has(k)) return false; seen.add(k); return true; })
    .map(p => ({...p, score: dist(p.x, p.z) * ({monument: 3, memorial: 3, attraction: 1.5, fountain: 1.5, viewpoint: 1.3, school: 1.3, kindergarten: 1.6, church: .7, castle: .75, townhall: .7, station: .6, museum: .85, library: .9}[p.k] || 1)}))
    .sort((a, b) => a.score - b.score).slice(0, 30);
  pois.forEach((p, i) => out.push({id: 'l' + (i + 1), kind: 'landmark', label: POI_LABEL[p.k] || p.k, poi: p.k, name: p.n || null, x: p.x, z: p.z, b: p.b ?? null, r: 40}));
  // streets, grouped by name
  const byName = new Map();
  site.roads.forEach((r, i) => { if (!r.n || (ROAD_RANK[r.c] ?? 0) < 1) return; const g = byName.get(r.n) || {n: r.n, ways: [], len: 0, rank: 0, sx: 0, sz: 0}; const L = lineLength(r.p); g.ways.push(i); g.len += L; g.rank = Math.max(g.rank, ROAD_RANK[r.c]); g.c = ROAD_RANK[r.c] >= ROAD_RANK[g.c || 'foot'] ? r.c : g.c; const m = r.p.length / 2 | 0; g.sx += r.p[m - m % 2] * L; g.sz += r.p[m - m % 2 + 1] * L; byName.set(r.n, g); });
  const streets = [...byName.values()].map(g => ({...g, x: g.sx / g.len, z: g.sz / g.len})).filter(g => dist(g.x, g.z) < site.half)
    .map(g => ({...g, score: g.len * (1 + g.rank) * (g.c === 'pedestrian' ? 4 : g.c === 'living' ? 2 : 1) / (1 + dist(g.x, g.z) / 500)})).sort((a, b) => b.score - a.score).slice(0, 36);
  streets.forEach((g, i) => out.push({id: 's' + (i + 1), kind: 'street', label: {motorway: 'motorway', trunk: 'main road', primary: 'main road', secondary: 'main road', tertiary: 'street', pedestrian: 'pedestrian street', living: 'quiet street', minor: 'street', residential: 'street', cycle: 'cycle path'}[g.c] || 'street', name: g.n, x: Math.round(g.x), z: Math.round(g.z), ways: g.ways, len: Math.round(g.len)}));
  // waters
  const wn = new Map();
  site.waterways.forEach((w, i) => { const key = w.n || null; if (!key) return; const g = wn.get(key) || {n: key, k: w.k, ways: [], len: 0, x: 0, z: 0}; const L = lineLength(w.p); g.ways.push(i); g.len += L; g.x += w.p[0] * L; g.z += w.p[1] * L; wn.set(key, g); });
  [...wn.values()].filter(g => g.len > 150).sort((a, b) => b.len - a.len).slice(0, 6).forEach((g, i) => {
    // the point of the river closest to the school
    let bx = 0, bz = 0, bd = Infinity;
    for (const wi of g.ways) { const p = site.waterways[wi].p; for (let j = 0; j < p.length; j += 2) { const d = dist(p[j], p[j + 1]); if (d < bd) { bd = d; bx = p[j]; bz = p[j + 1]; } } }
    out.push({id: 'w' + (i + 1), kind: 'water', label: g.k === 'river' ? 'river' : g.k === 'canal' ? 'canal' : 'stream', name: g.n, x: bx, z: bz, ways: g.ways, len: Math.round(g.len)});
  });
  // areas: named ones and big open ones near the school
  const want = new Set(['parking', 'park', 'pitch', 'playground', 'square', 'meadow', 'orchard', 'vineyard', 'farmland', 'cemetery', 'construction', 'brownfield', 'education', 'garden', 'grass', 'pool', 'industrial', 'greenhouse', 'forest', 'wetland']);
  const areas = site.areas.map((a, i) => ({a, i, c: ringCentroid(a.rings[0])})).filter(({a, c}) => want.has(a.k) && dist(c.x, c.z) < site.half * .95)
    .map(o => ({...o, score: (o.a.n ? 3 : 1) * Math.sqrt(o.a.m2) * ({parking: 2.2, square: 2.5, park: 2, pitch: 1.6, playground: 1.6, brownfield: 2.5, construction: 2, meadow: 1, orchard: .9, vineyard: .9, farmland: .9, forest: .5, industrial: 1.2, education: 1.4}[o.a.k] || 1) / (1 + dist(o.c.x, o.c.z) / 400)}))
    .filter(o => o.a.m2 > (o.a.k === 'playground' || o.a.k === 'square' ? 150 : o.a.k === 'parking' ? 700 : 2500) || o.a.n)
    .sort((p, q) => q.score - p.score).slice(0, 36);
  areas.forEach(({a, i, c}, j) => out.push({id: 'a' + (j + 1), kind: 'area', label: AREA_LABEL[a.k] || a.k, area: a.k, name: a.n || null, x: Math.round(c.x), z: Math.round(c.z), ai: i, m2: a.m2}));
  // what there is to discover today (entdecken.js), with numbers of its own so that all others stay as they were
  (site.spots || []).forEach((s, i) => { if (Math.max(Math.abs(s.x), Math.abs(s.z)) <= site.half) out.push({id: 'h' + (i + 1), kind: 'landmark', label: SPOT_LABEL[s.k] || 'sight', poi: 'monument', spot: i, ...(s.k === 'hot' || s.k === 'cool' ? {compare: true} : {}), name: s.n, x: s.x, z: s.z, b: NATURAL.has(s.k) ? null : buildingAt(site, s.x, s.z), r: 40}); });
  // a "next to" hint for unnamed things: nearest named street
  const named = out.filter(o => o.kind === 'street');
  for (const o of out) if (!o.name && named.length) {
    let best = null, bd = Infinity;
    for (const s of named) for (const wi of s.ways) { const p = site.roads[wi].p; for (let j = 0; j < p.length; j += 2) { const d = Math.hypot(p[j] - o.x, p[j + 1] - o.z); if (d < bd) { bd = d; best = s; } } }
    if (best && bd < 150) o.near = best.name;
  }
  out.centre = towns[0] && dist(towns[0].x, towns[0].z) < site.half ? {x: towns[0].x, z: towns[0].z, name: towns[0].n} : {x: 0, z: 0, name: null};
  return out;
}

// The text that goes into Claude's request.
// What a pupil pointed at on the map: the nearest thing from the catalogue
// that the spot is in, on or right beside; null when nothing is close.
export function whatIsAt(rawSite, cat, x, z) {
  const site = unpackSite(rawSite);
  if (!site) return null;
  // A selected discovery can share a building with a more general OSM entry.
  // Pupil marks are rounded to the closest metre when stored.
  const selected = cat.find(o => o.spot !== undefined && Math.round(o.x) === Math.round(x) && Math.round(o.z) === Math.round(z));
  if (selected) return selected;
  let best = null, bd = Infinity;
  const offer = (o, d, reach, weight = 1) => { if (d <= reach && d * weight < bd) { bd = d * weight; best = o; } };
  const toLine = p => { let m = Infinity; for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], dx = p[i] - ax, dz = p[i + 1] - az, l = dx * dx + dz * dz || 1, f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)); m = Math.min(m, Math.hypot(ax + dx * f - x, az + dz * f - z)); } return m; };
  for (const o of cat) {
    if (o.kind === 'landmark') { const b = o.b === null || o.b === undefined ? null : site.buildings[o.b]; offer(o, b && inRings([b.p, ...(b.holes || [])], x, z) ? 0 : Math.hypot(o.x - x, o.z - z), o.compare ? 12 : 45, .6); }
    else if (o.kind === 'street') offer(o, Math.min(...o.ways.map(w => toLine(site.roads[w].p))) + 3, 30);
    else if (o.kind === 'water') offer(o, Math.min(...o.ways.map(w => toLine(site.waterways[w].p))) + 2, 45);
    else if (o.kind === 'area' && inRings(site.areas[o.ai].rings, x, z)) offer(o, o.m2 > 60000 ? 12 : 4, 99);
  }
  if (best) return best;
  // among houses: say what is close by, but do not claim the spot is that thing
  for (const o of cat) if (o.name && o.kind === 'landmark') offer(o, Math.hypot(o.x - x, o.z - z), 160);
    else if (o.name && o.kind === 'street') offer(o, Math.min(...o.ways.map(w => toLine(site.roads[w].p))), 160);
  if (best) return {id: null, name: null, label: 'spot', near: best.name};
  for (const o of cat) if (o.kind === 'quarter') offer(o, Math.hypot(o.x - x, o.z - z), o.r * 1.4);
  return best;
}
// The same for every spot in the answers: adds `at` ({id, name, label, near}) to each.
export function nameSpots(answers, rawSite) {
  if (!rawSite || !answers.some(a => a.spots && Object.keys(a.spots).length)) return answers;
  const site = unpackSite(rawSite), cat = catalog(site);
  return answers.map(a => !a.spots ? a : {...a, spots: Object.fromEntries(Object.entries(a.spots).map(([q, s]) => { const o = whatIsAt(site, cat, s.x, s.z); return [q, {...s, at: o && {id: o.id, name: o.name, label: o.label, near: o.near || null}}]; }))});
}
export function describeSite(rawSite) {
  const site = unpackSite(rawSite);
  const cat = catalog(site);
  if (!cat.length) return '';
  const where = o => { const d = Math.hypot(o.x, o.z); return d < 60 ? 'at the centre' : `${d < 1000 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1) + ' km'} ${direction(o.x, o.z)}`; };
  // the zone is mostly yards and car parks: say how much of it is roof, or its whole area gets quoted as solar roofs
  const roofs = o => { const r = site.areas[o.ai].rings, m2 = site.buildings.reduce((s, b) => { const c = ringCentroid(b.p); return s + (inRings(r, c.x, c.z) ? Math.abs(ringArea(b.p)) : 0); }, 0); return m2 >= 10000 ? (m2 / 10000).toFixed(1) + ' ha' : (Math.round(m2 / 100) * 100).toLocaleString('en') + ' m²'; };
  const line = o => `- ${o.id}: ${o.name ? `"${o.name}" (${o.label})` : o.label}${o.m2 ? `, ${o.m2 >= 10000 ? (o.m2 / 10000).toFixed(1) + ' ha' : o.m2.toLocaleString('en') + ' m²'}` : ''}${o.area === 'industrial' ? ` of land, ${roofs(o)} of it roofs` : ''}${o.len ? `, ${o.len} m long here` : ''}, ${where(o)}${o.near ? `, by ${o.near}` : ''}`;
  const count = k => site.areas.filter(a => a.k === k).reduce((s, a) => s + a.m2, 0);
  const lines = [];
  lines.push(`Real map of the ${site.half * 2 / 1000} × ${site.half * 2 / 1000} km around the centre of the municipality (OpenStreetMap${site.e0 ? ', heights from the province of South Tyrol' : ''}). Distances and directions are measured from this centre. It is not known which school the class goes to.`);
  lines.push(`Today: ${site.buildings.length} buildings, ${Math.round(site.roads.filter(r => ROAD_RANK[r.c] >= 2).reduce((s, r) => s + lineLength(r.p), 0) / 1000)} km of streets, ${Math.round(count('parking') / 1000) / 10} ha of car parks, ${Math.round(count('orchard') / 10000)} ha orchards, ${Math.round(count('vineyard') / 10000)} ha vineyards, ${Math.round(count('forest') / 10000)} ha forest.`);
  if (cat.centre.name) lines.push(`Town or village centre: "${cat.centre.name}", ${where(cat.centre)}.`);
  for (const [kind, title] of [['quarter', 'Parts of the place'], ['landmark', 'Landmarks'], ['spot', 'Protected nature and historic places (the class may have visited them on a walk)'], ['compare', 'Two places the class may have compared on the walk (the map only suggests which is hot and which is cool; trust what the class measured)'], ['street', 'Streets'], ['water', 'Rivers and streams'], ['area', 'Open spaces and land']]) {
    const list = cat.filter(o => (o.compare ? 'compare' : 'spot' in o ? 'spot' : o.kind) === kind);
    if (list.length) { lines.push(''); lines.push(`${title}:`); lines.push(...list.map(line)); }
  }
  return lines.join('\n');
}

// A light check of a site that comes from a browser, before the server keeps it.
export function checkSite(raw) {
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return 'keine Karte';
  let s = raw;
  try { s = unpackSite(raw); } catch { return 'Karte: Format kaputt'; }
  if (![s.E, s.N, s.half].every(Number.isFinite) || s.half > 5000) return 'Karte: Koordinaten fehlen';
  const lists = ['buildings', 'roads', 'rails', 'waterways', 'water', 'areas', 'pois', 'quarters', 'trees'];
  for (const k of lists) if (!Array.isArray(s[k])) return `Karte: ${k} fehlt`;
  const nums = a => Array.isArray(a) && a.every(Number.isFinite);
  if (!s.buildings.every(b => nums(b.p))) return 'Karte: Gebäude kaputt';
  if (!s.roads.every(r => nums(r.p) && typeof r.c === 'string')) return 'Karte: Straßen kaputt';
  if (s.hm !== undefined && !goodHeights(s.hm)) return 'Karte: Höhen kaputt';
  if (!s.areas.every(a => Array.isArray(a.rings) && a.rings.every(nums))) return 'Karte: Flächen kaputt';
  if (s.spots !== undefined && !(Array.isArray(s.spots) && s.spots.length <= 40 && s.spots.every(o => o && ['s', 'o'].includes(o.l) && nums([o.x, o.z]) && [o.k, o.n, o.it ?? '', o.sp ?? '', o.d ?? '', o.l ?? ''].every(v => typeof v === 'string' && v.length <= 80) && [o.y ?? 0, o.u ?? 0].every(Number.isFinite)))) return 'Karte: besondere Orte kaputt';
  for (const k of lists) for (const o of s[k]) if (o && typeof o === 'object' && 'n' in o && (typeof o.n !== 'string' || o.n.length > 80)) return 'Karte: Name zu lang';
  return null;
}
