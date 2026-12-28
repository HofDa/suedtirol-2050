// Heights for North Tyrol from the open data of Land Tirol (CC BY 4.0). The
// service speaks MGI / Austria GK (EPSG:31254 in the west, 31255 in the east),
// everything here speaks ETRS89 / UTM 32N, so each grid is resampled.
const WCS = 'https://gis.tirol.gv.at/arcgis/services/Service_Public/terrain/MapServer/WCSServer';
const RAD = Math.PI / 180, WEST = 10 + 1 / 3, EAST = 13 + 1 / 3; // central meridians
// the 50 cm models: each covers a part of the land (extents from DescribeCoverage, a little inside)
const FINE = [{lon0: WEST, terrain: 7, surface: 8, box: [-18600, 180020, 109990, 274000]}, {lon0: EAST, terrain: 9, surface: 10, box: [-119990, 167010, -27510, 290990]}];
const COARSE = {lon0: WEST, terrain: 1, surface: 2, box: [-18600, 167810, 202150, 293560]}; // 5 m, all of Tyrol

// WGS84 to MGI: seven-parameter shift (BEV), then the Gauss-Krüger projection on Bessel's ellipsoid. Good to about a metre.
export function toGK(lat, lon, lon0 = WEST) {
  const a = 6378137, f = 1 / 298.257223563, e2 = f * (2 - f), s = Math.sin(lat * RAD), c = Math.cos(lat * RAD), n = a / Math.sqrt(1 - e2 * s * s);
  const x = n * c * Math.cos(lon * RAD) - 577.326, y = n * c * Math.sin(lon * RAD) - 90.129, z = n * (1 - e2) * s - 463.919;
  const k = 1 - 2.4232e-6, r = RAD / 3600, rx = -5.137 * r, ry = -1.474 * r, rz = -5.297 * r;
  const U = k * (x - rz * y + ry * z), V = k * (rz * x + y - rx * z), Q = k * (-ry * x + rx * y + z);
  const A = 6377397.155, F = 1 / 299.1528128, E2 = F * (2 - F), p = Math.hypot(U, V);
  let la = Math.atan2(Q, p * (1 - E2)); for (let i = 0; i < 5; i++) la = Math.atan2(Q + E2 * A / Math.sqrt(1 - E2 * Math.sin(la) ** 2) * Math.sin(la), p);
  const m = F / (2 - F), R = A / (1 + m) * (1 + m ** 2 / 4 + m ** 4 / 64), al = [m / 2 - 2 * m ** 2 / 3 + 5 * m ** 3 / 16, 13 * m ** 2 / 48 - 3 * m ** 3 / 5, 61 * m ** 3 / 240], e = Math.sqrt(E2);
  const t = Math.sinh(Math.atanh(Math.sin(la)) - e * Math.atanh(e * Math.sin(la))), L = Math.atan2(V, U) - lon0 * RAD;
  const xi = Math.atan2(t, Math.cos(L)), et = Math.asinh(Math.sin(L) / Math.hypot(t, Math.cos(L)));
  let N = xi, E = et; al.forEach((q, i) => { const w = 2 * (i + 1); N += q * Math.sin(w * xi) * Math.cosh(w * et); E += q * Math.cos(w * xi) * Math.sinh(w * et); });
  return {E: R * E, N: R * N - 5e6};
}

// The answer is a multipart message; the picture is the part that starts like a TIFF.
function tiffIn(buf) {
  const b = new Uint8Array(buf);
  for (let i = 0; i < b.length - 4; i++) if (b[i] === 0x49 && b[i + 1] === 0x49 && b[i + 2] === 42 && b[i + 3] === 0) return buf.slice(i);
  throw new Error('no height data in the answer');
}

/** Like fetchHeights in geo.js: box in UTM 32N, res in metres, values at cell centres, row 0 in the north. */
export async function tirolHeights({E0, N0, E1, N1}, res, surface, signal, {readTiff, toLatLon}) {
  const cE = (E0 + E1) / 2, cN = (N0 + N1) / 2;
  const gk = (lon0, E, N) => { const l = toLatLon(E, N); return toGK(l.lat, l.lon, lon0); };
  const reach = lon0 => { const q = [[E0, N0], [E1, N0], [E1, N1], [E0, N1]].map(([E, N]) => gk(lon0, E, N)), x = q.map(p => p.E), y = q.map(p => p.N), m = 3 * res; return [Math.min(...x) - m, Math.min(...y) - m, Math.max(...x) + m, Math.max(...y) + m]; };
  const inside = (a, b) => a[0] >= b[0] && a[1] >= b[1] && a[2] <= b[2] && a[3] <= b[3];
  const model = res < 5 && FINE.find(m => inside(reach(m.lon0), m.box)) || COARSE;
  const want = reach(model.lon0), b = [Math.max(want[0], model.box[0]), Math.max(want[1], model.box[1]), Math.min(want[2], model.box[2]), Math.min(want[3], model.box[3])];
  // SCALESIZE, not SCALEFACTOR: this server reads the factor the other way round
  const size = [Math.round((b[2] - b[0]) / res), Math.round((b[3] - b[1]) / res)];
  const r = await fetch(`${WCS}?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID=Coverage${surface ? model.surface : model.terrain}&FORMAT=image/tiff`
    + `&SUBSET=x(${b[0].toFixed(2)},${b[2].toFixed(2)})&SUBSET=y(${b[1].toFixed(2)},${b[3].toFixed(2)})&SCALESIZE=x(${size[0]}),y(${size[1]})`, {signal});
  if (!r.ok) throw new Error(`WCS Tirol ${r.status}`);
  const g = await readTiff(tiffIn(await r.arrayBuffer())), W = g.w, H = g.h, qx = (b[2] - b[0]) / W, qy = (b[3] - b[1]) / H;
  // outside the land the service answers 0, and mixes that into the last cells
  const raw = g.data, ok = new Uint8Array(W * H);
  for (let i = 0; i < raw.length; i++) ok[i] = raw[i] > 430 && raw[i] < 4200 ? 1 : 0;
  const good = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H && !ok[Y * W + X]) return false; } return true; };
  const holes = ok.includes(0), src = holes ? raw.map((v, i) => good(i % W, i / W | 0) ? v : NaN) : raw;
  // both projections differ by a turn and a shift; over a few kilometres that is exact to centimetres
  const c = gk(model.lon0, cE, cN), e = gk(model.lon0, cE + 1000, cN), n = gk(model.lon0, cE, cN + 1000);
  const ax = (e.E - c.E) / 1000, ay = (e.N - c.N) / 1000, bx = (n.E - c.E) / 1000, by = (n.N - c.N) / 1000;
  const w = Math.round((E1 - E0) / res), h = Math.round((N1 - N0) / res), sx = (E1 - E0) / w, sy = (N1 - N0) / h, data = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    const dn = N1 - (j + .5) * sy - cN;
    for (let i = 0; i < w; i++) {
      const de = E0 + (i + .5) * sx - cE, X = (c.E + ax * de + bx * dn - b[0]) / qx - .5, Y = (b[3] - c.N - ay * de - by * dn) / qy - .5, x = Math.floor(X), y = Math.floor(Y);
      if (x < 0 || y < 0 || x >= W - 1 || y >= H - 1) { data[j * w + i] = NaN; continue; }
      const u = X - x, v = Y - y, k = y * W + x;
      data[j * w + i] = (src[k] * (1 - u) + src[k + 1] * u) * (1 - v) + (src[k + W] * (1 - u) + src[k + W + 1] * u) * v;
    }
  }
  return {w, h, data, E0, N1, res: sx};
}
