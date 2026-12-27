// The same two WCS requests for the classroom server and standalone viewer.
import {fetchHeights} from './geo.js';

export function terrainRequests(site, lite, signal) {
  function request(half, resolution) {
    const {E, N} = site;
    return fetchHeights({E0: E-half, N0: N-half, E1: E+half, N1: N+half}, resolution, undefined, signal);
  }
  return [request(site.half + 100, lite ? 11 : 8.5), request(9100, lite ? 65 : 55)];
}

// ZH1: two grids. Predict each integer centimetre sample from the previous
// row and column. Zigzag + separate byte planes keep high bytes compressible.
// A distinct no-data value preserves holes along the provincial boundary.
const missing = -1000000;
function predict(cm, i, w) {
  if (i < w) return i ? cm[i-1] : 0;
  return i % w ? cm[i-1] + cm[i-w] - cm[i-w-1] : cm[i-w];
}

// A few WCS cells can have sub-centimetre values. ZH2 keeps the same
// predictor and appends the original Float32 samples at those offsets.
// Only opt in for viewers that understand the extension.
export function encodeTerrain(grids, {allowFloat32 = false} = {}) {
  const size = grids.reduce((n, g) => n + 28 + 3*g.w*g.h, 4);
  const bytes = new Uint8Array(size), view = new DataView(bytes.buffer);
  bytes.set([90, 72, 49, 0]);
  const corrections = [];
  let offset = 4, base = 0;
  for (const {w, h, E0, N1, res, data} of grids) {
    view.setUint16(offset, w);
    view.setUint16(offset+2, h);
    view.setFloat64(offset+4, E0);
    view.setFloat64(offset+12, N1);
    view.setFloat64(offset+20, res);
    offset += 28;
    const n = w*h, cm = new Int32Array(n);
    for (let i=0; i<n; i++) {
      const value = Number.isFinite(data[i]) ? Math.round(data[i]*100) : missing;
      if (Number.isFinite(data[i]) && (value === missing || Math.fround(value/100) !== data[i])) {
        if (!allowFloat32 || Math.fround(data[i]) !== data[i]) throw Error('Unsupported WCS precision');
        corrections.push(base + i, data[i]);
      }
      cm[i] = value;
      const delta = value - predict(cm, i, w);
      if (Math.abs(delta) >= 0x800000) throw Error('Terrain delta overflow');
      const code = (delta << 1) ^ (delta >> 31);
      bytes[offset+i] = code;
      bytes[offset+n+i] = code >> 8;
      bytes[offset+2*n+i] = code >> 16;
    }
    offset += 3*n;
    base += n;
  }
  if (!corrections.length) return bytes;
  const out = new Uint8Array(size + 4 + corrections.length * 4);
  out.set(bytes);
  out[2] = 50; // ZH2
  const tail = new DataView(out.buffer, size);
  tail.setUint32(0, corrections.length / 2);
  for (let i = 0; i < corrections.length; i += 2) {
    tail.setUint32(4 + 4*i, corrections[i]);
    tail.setFloat32(8 + 4*i, corrections[i + 1]);
  }
  return out;
}

export function decodeTerrain(buffer) {
  const bytes = new Uint8Array(buffer), view = new DataView(buffer);
  const format = view.getUint32(0);
  if (format !== 0x5a483100 && format !== 0x5a483200) throw Error('Unknown terrain format');
  let offset = 4;
  function grid() {
    const w = view.getUint16(offset), h = view.getUint16(offset+2);
    const E0 = view.getFloat64(offset+4), N1 = view.getFloat64(offset+12), res = view.getFloat64(offset+20);
    offset += 28;
    const n = w*h;
    if (!n || n > 1024*1024 || offset+3*n > bytes.length) throw Error('Invalid terrain size');
    const cm = new Int32Array(n), data = new Float32Array(n);
    for (let i=0; i<n; i++) {
      const code = bytes[offset+i] | bytes[offset+n+i] << 8 | bytes[offset+2*n+i] << 16;
      cm[i] = predict(cm, i, w) + ((code >>> 1) ^ -(code & 1));
      data[i] = cm[i] === missing ? NaN : cm[i]/100;
    }
    offset += 3*n;
    return {w, h, E0, N1, res, data};
  }
  const core = grid(), wide = grid();
  if (format === 0x5a483200) {
    const count = view.getUint32(offset);
    offset += 4;
    if (offset + 8*count !== bytes.length) throw Error('Invalid terrain corrections');
    let last = -1;
    for (let i = 0; i < count; i++, offset += 8) {
      const index = view.getUint32(offset), value = view.getFloat32(offset + 4);
      if (index <= last || index >= core.data.length + wide.data.length || !Number.isFinite(value)) {
        throw Error('Invalid terrain correction');
      }
      if (index < core.data.length) core.data[index] = value;
      else wide.data[index - core.data.length] = value;
      last = index;
    }
  }
  if (offset !== bytes.length) throw Error('Trailing terrain data');
  return {core, wide};
}
