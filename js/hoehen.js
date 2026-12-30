// The height of the ground around a place, small enough to travel with the map: a
// grid of 25 m in steps of half a metre. The walk needs it to avoid climbs.
//   hm: {x, z: the first point in metres from the centre, s: step, n: points per side, b: first height in half metres, h: text}
// Each letter is what a point differs from a plane through its neighbours.
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-', FAR = '_', BASE = 64, CODE = LETTERS + FAR;
const VALUE = new Map([...CODE].map((c, i) => [c, i]));

// at: (x, z) => metres above the sea. Beyond the border of the province the model has
// no heights; there the ground goes on level from the nearest known point.
export function packHeights(at, half, s = 25) {
  const n = Math.round(half * 2 / s) + 1, v = new Int32Array(n * n); let h = '';
  const gaps = []; let near = [];
  for (let r = 0, i = 0; r < n; r++) for (let c = 0; c < n; c++, i++) { const m = at(-half + c * s, -half + r * s); if (Number.isFinite(m)) { v[i] = Math.round(m * 2); near.push(i); } else gaps.push(i); }
  if (gaps.length > near.length) return null;
  for (let open = new Set(gaps); open.size;) { // from the edge of the known ground outwards
    const next = [];
    for (const i of near) { const c = i % n; for (const j of [c ? i - 1 : -1, c < n - 1 ? i + 1 : -1, i - n, i + n]) if (open.has(j)) { open.delete(j); v[j] = v[i]; next.push(j); } }
    near = next;
  }
  for (let r = 0, i = 0; r < n; r++) for (let c = 0; c < n; c++, i++) {
    const d = v[i] - guess(v, r, c, n, v[0]), q = d < 0 ? -d * 2 - 1 : d * 2;
    h += q < LETTERS.length ? LETTERS[q] : FAR + CODE[q >> 12 & 63] + CODE[q >> 6 & 63] + CODE[q & 63];
  }
  return {x: -half, z: -half, s, n, b: v[0], h};
}
const guess = (v, r, c, n, b) => { const i = r * n + c; return r && c ? v[i - 1] + v[i - n] - v[i - n - 1] : c ? v[i - 1] : r ? v[i - n] : b; };
function unpack({n, b, h}) {
  const v = new Int32Array(n * n); let k = 0;
  for (let r = 0, i = 0; r < n; r++) for (let c = 0; c < n; c++, i++) {
    let q = VALUE.get(h[k++]); if (q === BASE - 1) { q = VALUE.get(h[k]) * 4096 + VALUE.get(h[k + 1]) * 64 + VALUE.get(h[k + 2]); k += 3; }
    if (!(q >= 0)) return null; v[i] = guess(v, r, c, n, b) + (q & 1 ? -(q + 1) / 2 : q / 2);
  }
  return k === h.length ? v : null;
}
export const goodHeights = m => m && [m.x, m.z, m.s, m.b].every(Number.isFinite) && m.s >= 5 && Number.isInteger(m.n) && m.n > 1 && m.n <= 400 && typeof m.h === 'string' && m.h.length <= m.n * m.n * 4;

// (x, z) => metres above the sea, NaN beyond the grid; null for a map without heights
const known = new WeakMap();
export function heightsOf(site) {
  const m = site?.hm; if (!goodHeights(m)) return null; if (known.has(m)) return known.get(m);
  const v = unpack(m), {x: x0, z: z0, s, n} = m;
  const at = v && ((x, z) => {
    const c = (x - x0) / s, r = (z - z0) / s; if (!(c >= 0 && r >= 0 && c <= n - 1 && r <= n - 1)) return NaN;
    const a = Math.min(n - 2, Math.floor(c)), b = Math.min(n - 2, Math.floor(r)), u = c - a, w = r - b, i = b * n + a;
    return ((v[i] * (1 - u) + v[i + 1] * u) * (1 - w) + (v[i + n] * (1 - u) + v[i + n + 1] * u) * w) / 2;
  });
  known.set(m, at); return at;
}
