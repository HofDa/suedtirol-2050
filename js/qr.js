// Minimal zero-dependency ISO/IEC 18004 QR code generator (byte mode, ECC level L, versions 1-40, up to 2953 UTF-8 bytes).
const ECC = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30];
const BLOCKS = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25];
function version(v) {
  const n = v * 4 + 17, k = v > 1 ? Math.floor(v / 7) + 2 : 0; // k alignment patterns per side
  let bits = (16 * v + 128) * v + 64;
  if (k) { bits -= (25 * k - 10) * k - 55; if (v >= 7) bits -= 36; }
  const total = bits >> 3, step = v === 32 ? 26 : k > 1 ? Math.ceil((v * 4 + 4) / (k * 2 - 2)) * 2 : 0;
  const align = k ? [6, ...Array.from({length: k - 1}, (_, i) => n - 7 - (k - 2 - i) * step)] : [];
  return {n, total, ecc: ECC[v], blocks: BLOCKS[v], data: total - ECC[v] * BLOCKS[v], align};
}

const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const mul = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;

function rsGen(deg) {
  let g = [1];
  for (let i = 0; i < deg; i++) {
    const next = new Array(g.length + 1).fill(0);
    for (let j = 0; j < g.length; j++) { next[j] ^= g[j]; next[j + 1] ^= mul(g[j], EXP[i]); }
    g = next;
  }
  return g;
}
function rsEcc(data, deg) {
  const g = rsGen(deg), rem = new Uint8Array(deg);
  for (const b of data) {
    const f = b ^ rem[0];
    rem.copyWithin(0, 1); rem[deg - 1] = 0;
    for (let j = 0; j < deg; j++) rem[j] ^= mul(g[j + 1], f);
  }
  return rem;
}

function bchFormat(fmt5) {
  let d = fmt5 << 10;
  for (let i = 4; i >= 0; i--) if (d & (1 << (i + 10))) d ^= 0x537 << i;
  return ((fmt5 << 10) | d) ^ 0x5412;
}

function bchVersion(v) {
  let d = v << 12;
  for (let i = 5; i >= 0; i--) if (d & (1 << (i + 12))) d ^= 0x1f25 << i;
  return (v << 12) | d;
}

const MASKS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

export function qrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text));
  let v = 1;
  while (v <= 40 && bytes.length + (v < 10 ? 2 : 3) > version(v).data) v++;
  if (v > 40) return null;
  const spec = version(v), N = spec.n;

  // Build data bitstream: 0100 (byte mode) + length (8 or 16 bit) + bytes + terminator + pad bytes
  const bits = [];
  const push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  push(0b0100, 4); push(bytes.length, v < 10 ? 8 : 16);
  for (const b of bytes) push(b, 8);
  const cap = spec.data * 8;
  for (let i = 0; i < 4 && bits.length < cap; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const dc = new Uint8Array(spec.data);
  for (let i = 0; i < bits.length / 8; i++) {
    let b = 0; for (let k = 0; k < 8; k++) b = (b << 1) | bits[i * 8 + k]; dc[i] = b;
  }
  for (let i = bits.length / 8, p = 0; i < spec.data; i++, p++) dc[i] = p % 2 ? 0x11 : 0xec;

  // Split blocks, compute RS ECC, interleave
  const bLen = Math.floor(spec.data / spec.blocks), short = spec.blocks - spec.data % spec.blocks; // the last blocks hold one byte more
  const dBlocks = [], eBlocks = [];
  for (let b = 0, at = 0; b < spec.blocks; b++) {
    const slice = dc.subarray(at, at += bLen + (b >= short ? 1 : 0));
    dBlocks.push(slice); eBlocks.push(rsEcc(slice, spec.ecc));
  }
  const code = [];
  for (let i = 0; i <= bLen; i++) for (const bl of dBlocks) if (i < bl.length) code.push(bl[i]);
  for (let i = 0; i < spec.ecc; i++) for (const bl of eBlocks) code.push(bl[i]);

  // Lay out fixed function patterns
  const M = Array.from({length: N}, () => new Uint8Array(N));
  const F = Array.from({length: N}, () => new Uint8Array(N));
  const set = (r, c, val) => { if (r >= 0 && r < N && c >= 0 && c < N) { M[r][c] = val ? 1 : 0; F[r][c] = 1; } };
  const finder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) for (let dc2 = -1; dc2 <= 7; dc2++) {
      const inside = dr >= 0 && dr <= 6 && dc2 >= 0 && dc2 <= 6;
      const on = inside && (dr === 0 || dr === 6 || dc2 === 0 || dc2 === 6 || (dr >= 2 && dr <= 4 && dc2 >= 2 && dc2 <= 4));
      set(r0 + dr, c0 + dc2, on);
    }
  };
  finder(0, 0); finder(0, N - 7); finder(N - 7, 0);
  if (N >= 45) { // versions 7 and up carry their number next to two finders
    const info = bchVersion((N - 17) / 4);
    for (let i = 0; i < 18; i++) { const a = N - 11 + i % 3, b = Math.floor(i / 3), bit = (info >> i) & 1; set(a, b, bit); set(b, a, bit); }
  }
  for (const ar of spec.align) for (const ac of spec.align) {
    if (F[ar][ac]) continue;
    for (let dr = -2; dr <= 2; dr++) for (let dc2 = -2; dc2 <= 2; dc2++) set(ar + dr, ac + dc2, Math.max(Math.abs(dr), Math.abs(dc2)) !== 1);
  }
  for (let i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  set(N - 8, 8, 1); // dark module
  // Reserve format info cells
  for (let i = 0; i < 9; i++) { if (!F[8][i]) F[8][i] = 1; if (!F[i][8]) F[i][8] = 1; }
  for (let i = 0; i < 8; i++) { F[8][N - 1 - i] = 1; F[N - 1 - i][8] = 1; }

  // Place data bits in upward/downward 2-column zig-zag
  let bitIdx = 0;
  for (let c = N - 1; c > 0; c -= 2) {
    if (c === 6) c--;
    const up = ((N - 1 - c) >> 1) % 2 === 0;
    for (let i = 0; i < N; i++) {
      const r = up ? N - 1 - i : i;
      for (const cc of [c, c - 1]) {
        if (F[r][cc]) continue;
        const byte = code[bitIdx >> 3] || 0;
        M[r][cc] = (byte >> (7 - (bitIdx & 7))) & 1;
        bitIdx++;
      }
    }
  }

  // Evaluate 8 masks (penalty on runs & balance) and pick cleanest
  const writeFmt = (mat, m) => {
    const bits15 = bchFormat((0b01 << 3) | m); // Level L = 01
    for (let i = 0; i < 6; i++) mat[8][i] = (bits15 >> (14 - i)) & 1;
    mat[8][7] = (bits15 >> 8) & 1; mat[8][8] = (bits15 >> 7) & 1; mat[7][8] = (bits15 >> 6) & 1;
    for (let i = 0; i < 6; i++) mat[5 - i][8] = (bits15 >> (5 - i)) & 1;
    for (let i = 0; i < 7; i++) mat[N - 1 - i][8] = (bits15 >> (14 - i)) & 1;
    for (let i = 0; i < 8; i++) mat[8][N - 8 + i] = (bits15 >> (7 - i)) & 1;
  };
  let best = null, bestScore = Infinity;
  for (let m = 0; m < 8; m++) {
    const mat = M.map((row, r) => row.map((v2, c) => F[r][c] ? v2 : v2 ^ (MASKS[m](r, c) ? 1 : 0)));
    writeFmt(mat, m);
    let pen = 0, dark = 0;
    for (let r = 0; r < N; r++) {
      let run = 1;
      for (let c = 0; c < N; c++) {
        dark += mat[r][c];
        if (c > 0 && mat[r][c] === mat[r][c - 1]) { if (++run === 5) pen += 3; else if (run > 5) pen++; } else run = 1;
      }
    }
    for (let c = 0; c < N; c++) {
      let run = 1;
      for (let r = 0; r < N; r++) {
        if (r > 0 && mat[r][c] === mat[r - 1][c]) { if (++run === 5) pen += 3; else if (run > 5) pen++; } else run = 1;
      }
    }
    pen += Math.abs(dark * 20 / (N * N) - 10) * 10;
    if (pen < bestScore) { bestScore = pen; best = mat; }
  }
  return best;
}

export function qrSvg(text, size = 148) {
  const mat = qrMatrix(text);
  if (!mat) return '';
  const N = mat.length, pad = 4, V = N + pad * 2;
  let d = '';
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (mat[r][c]) d += `M${c + pad},${r + pad}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${V} ${V}" width="${size}" height="${size}" class="qr-svg" role="img" aria-label="QR-Code"><rect width="${V}" height="${V}" fill="#fff" rx="2"/><path d="${d}" fill="#1d3b30"/></svg>`;
}
