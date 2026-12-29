// A walk from the school past the places of today and back, along the streets
// and paths of the map. The same map always gives the same walk, so the one on
// paper is the one in the 3D world. No heights: slopes have to be checked on site.
import {unpackSite} from './geo.js';
import {FAMILY} from './entdecken.js';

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
function join(g, x, z, ok) { // puts a point onto the nearest way
  let best = null, bd = Infinity;
  for (const [a, b, c] of g.segs) {
    if (!ok(a)) continue;
    const ax = g.X[a], az = g.Z[a], dx = g.X[b] - ax, dz = g.Z[b] - az, f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * f - x, az + dz * f - z);
    if (d < bd) { bd = d; best = {a, b, c, x: ax + dx * f, z: az + dz * f}; }
  }
  if (!best) return null;
  const i = g.X.length; g.X.push(best.x); g.Z.push(best.z); g.edges.push([]);
  for (const o of [best.a, best.b]) { const m = Math.hypot(g.X[o] - best.x, g.Z[o] - best.z); g.edges[i].push([o, m, best.c]); g.edges[o].push([i, m, best.c]); }
  g.segs.push([best.a, i, best.c], [i, best.b, best.c]);
  return {i, off: bd};
}
function pathsFrom(g, from, reach) { // Dijkstra
  const n = g.X.length, cost = new Float64Array(n).fill(Infinity), len = new Float64Array(n), prev = new Int32Array(n).fill(-1), heap = [[0, from]]; cost[from] = 0;
  const push = e => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p; } heap[i] = e; };
  const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
  while (heap.length) { const [c, a] = pop(); if (c > cost[a]) continue; if (len[a] > reach) continue; for (const [b, m, w] of g.edges[a]) { const k = c + m * w; if (k < cost[b]) { cost[b] = k; len[b] = len[a] + m; prev[b] = a; push([k, b]); } } }
  return {len, prev, cost};
}

// → {stops: [index in site.spots], line: [x, z, …], legs: [metres to each stop, and back], length, minutes} or null
export function walkFor(raw, {longest = 3400, most = 8} = {}) {
  const site = unpackSite(raw), spots = site?.spots || [];
  if (spots.length < 2) return null;
  const g = graphOf(site); if (!g.segs.length) return null;
  const {part, size} = parts(g);
  // the network around the school: a large piece within reach, not a lonely garden path
  let home = -1, hb = Infinity; for (const [a] of g.segs) { const d = Math.hypot(g.X[a], g.Z[a]); if (size[part[a]] >= Math.min(150, Math.max(...size)) && d < hb) { hb = d; home = part[a]; } }
  if (home < 0) return null;
  const n0 = part.length, ok = i => i >= n0 || part[i] === home, start = join(g, 0, 0, ok); if (!start) return null;
  const pts = [{i: start.i, s: -1, w: 0}];
  // the places come best first
  spots.forEach((s, k) => { if (Math.hypot(s.x, s.z) > 1500) return; const j = join(g, s.x, s.z, ok); if (j && j.off < 90) pts.push({i: j.i, s: k, w: (1.7 - k / spots.length) * (j.off > 45 ? .7 : 1)}); });
  if (pts.length < 3) return null;
  const P = pts.map(p => pathsFrom(g, p.i, 3000)), D = pts.map((_, a) => pts.map((q, b) => a === b ? 0 : P[a].cost[q.i] === Infinity ? Infinity : P[a].len[q.i]));
  const total = t => t.reduce((s, a, i) => s + D[a][t[(i + 1) % t.length]], 0);
  // turning round pieces of the walk, or moving one stop, as long as it gets shorter
  const better = t => {
    for (let go = true; go;) {
      go = false;
      for (let i = 1; i < t.length; i++) for (let j = i; j < t.length; j++) { const u = [...t.slice(0, i), ...t.slice(i, j + 1).reverse(), ...t.slice(j + 1)]; if (total(u) < total(t) - 1) { t = u; go = true; } }
      for (let i = 1; i < t.length; i++) for (let j = 1; j < t.length; j++) { const u = t.filter((_, k) => k !== i); u.splice(j, 0, t[i]); if (total(u) < total(t) - 1) { t = u; go = true; } }
    }
    return t;
  };
  const build = (limit, most) => {
    let t = [0];
    while (t.length <= most) {
      let best = null, bv = 0;
      for (let k = 1; k < pts.length; k++) if (!t.includes(k)) for (let i = 1; i <= t.length; i++) {
        const more = D[t[i - 1]][k] + D[k][t[i % t.length]] - (t.length > 1 ? D[t[i - 1]][t[i % t.length]] : 0);
        if (!(total(t) + more <= limit)) continue;
        const twins = t.filter(a => a && FAMILY[spots[pts[a].s].k] === FAMILY[spots[pts[k].s].k]).length, v = pts[k].w ** 2 * .6 ** twins / (Math.max(0, more) + 260); if (v > bv) { bv = v; best = [k, i]; }
      }
      if (!best) break;
      t.splice(best[1], 0, best[0]); t = better(t);
    }
    return t;
  };
  let t = build(longest, most); if (t.length < 5) { const u = build(longest * 1.5, 5); if (u.length > t.length) t = u; }
  if (t.length < 3) return null;
  // the direction that starts with the nearer stop
  if (D[0][t[1]] > D[0][t.at(-1)]) t = [0, ...t.slice(1).reverse()];
  const line = [], legs = [];
  t.forEach((a, i) => {
    const b = t[(i + 1) % t.length], way = []; for (let q = pts[b].i; q >= 0; q = P[a].prev[q]) way.push(q);
    legs.push(Math.round(D[a][b])); way.reverse(); for (const q of i ? way.slice(1) : way) line.push(Math.round(g.X[q] * 10) / 10, Math.round(g.Z[q] * 10) / 10);
  });
  const length = Math.round(total(t) / 50) * 50;
  return {stops: t.slice(1).map(k => pts[k].s), line, legs, length, minutes: Math.round((length / 1000 * 17 + (t.length - 1) * 8) / 5) * 5};
}
