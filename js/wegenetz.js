// The streets and paths of the map as a network to walk on, for the walk
// (runde.js) and for the two places to compare (heisskuehl.js).

// quiet ways first; along big roads only when there is nothing else, never on motorways and trunk roads
const COST = {pedestrian: .9, foot: .95, living: 1, residential: 1, track: 1, cycle: 1.05, service: 1.1, minor: 1.15, tertiary: 1.5, secondary: 2.2, primary: 3};

function graphOf(site) {
  const X = [], Z = [], edges = [], ids = new Map(), segs = [];
  const node = (x, z) => { const key = `${Math.round(x * 2)},${Math.round(z * 2)}`; let i = ids.get(key); if (i === undefined) { i = X.length; ids.set(key, i); X.push(x); Z.push(z); edges.push([]); } return i; };
  for (const r of site.roads) {
    const c = COST[r.c]; if (!c) continue;
    for (let i = 2, a = node(r.p[0], r.p[1]); i < r.p.length; i += 2) { const b = node(r.p[i], r.p[i + 1]); if (a !== b) { const m = Math.hypot(X[a] - X[b], Z[a] - Z[b]); edges[a].push([b, m, c]); edges[b].push([a, m, c]); segs.push([a, b, c]); } a = b; }
  }
  return {X, Z, edges, segs};
}
// the pieces of the network that hang together; the walk stays on the one the school is on
function parts(g) {
  const part = new Int32Array(g.X.length).fill(-1), size = []; let n = 0;
  for (let i = 0; i < part.length; i++) if (part[i] < 0) { const todo = [i]; part[i] = n; let s = 0; while (todo.length) { const a = todo.pop(); s++; for (const [b] of g.edges[a]) if (part[b] < 0) { part[b] = n; todo.push(b); } } size[n++] = s; }
  return {part, size};
}
export function join(g, x, z, ok) { // puts a point onto the nearest way
  let best = null, bd = Infinity;
  for (const q of g.segs) {
    const a = q[0], b = q[1], ax = g.X[a], az = g.Z[a], bx = g.X[b], bz = g.Z[b];
    if (ax - x > bd && bx - x > bd || x - ax > bd && x - bx > bd || az - z > bd && bz - z > bd || z - az > bd && z - bz > bd || !ok(a)) continue; // too far to be the nearest
    const c = q[2], dx = bx - ax, dz = bz - az, f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * f - x, az + dz * f - z);
    if (d < bd) { bd = d; best = {a, b, c, x: ax + dx * f, z: az + dz * f}; }
  }
  if (!best) return null;
  const i = g.X.length; g.X.push(best.x); g.Z.push(best.z); g.edges.push([]);
  for (const o of [best.a, best.b]) { const m = Math.hypot(g.X[o] - best.x, g.Z[o] - best.z); g.edges[i].push([o, m, best.c]); g.edges[o].push([i, m, best.c]); }
  g.segs.push([best.a, i, best.c], [i, best.b, best.c]);
  return {i, off: bd};
}
export function pathsFrom(g, from, reach) { // Dijkstra
  const n = g.X.length, cost = new Float64Array(n).fill(Infinity), len = new Float64Array(n), prev = new Int32Array(n).fill(-1), heap = [[0, from]]; cost[from] = 0;
  const push = e => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p; } heap[i] = e; };
  const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
  while (heap.length) { const [c, a] = pop(); if (c > cost[a]) continue; if (len[a] > reach) continue; for (const [b, m, w] of g.edges[a]) { const k = c + m * w; if (k < cost[b]) { cost[b] = k; len[b] = len[a] + m; prev[b] = a; push([k, b]); } } }
  return {len, prev, cost};
}

// the network around the school, and where the walk starts on it
export function network(site) {
  const g = graphOf(site); if (!g.segs.length) return null;
  const {part, size} = parts(g);
  // a large piece within reach, not a lonely garden path
  let home = -1, hb = Infinity; for (const [a] of g.segs) { const d = Math.hypot(g.X[a], g.Z[a]); if (size[part[a]] >= Math.min(150, Math.max(...size)) && d < hb) { hb = d; home = part[a]; } }
  if (home < 0) return null;
  const n0 = part.length, ok = i => i >= n0 || part[i] === home, start = join(g, 0, 0, ok);
  return start && {g, ok, start};
}
