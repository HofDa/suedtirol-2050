// A walk from the school past the places of today and back, along the streets
// and paths of the map. The same map always gives the same walk, so the one on
// paper is the one in the 3D world. It keeps away from climbs, stairs and big roads
// where there is another way; whether it is safe has to be checked on site.
import {unpackSite} from './geo.js';
import {FAMILY} from './entdecken.js';
import {network, join, pathsFrom, effort, trouble} from './wegenetz.js';
import {heightsOf} from './hoehen.js';

// what a stop takes: at the two places to compare a thermometer needs its time
const STAY = 8, MEASURE = 10, PACE = 17, CLIMB = .1; // minutes, minutes, minutes for a kilometre, and for a metre up
const HIGH = 130; // metres uphill on one walk; more only where there would be fewer than four stops
const ALIKE = 3; // no more than three churches on one walk
const FAR = 9000; // metres to a place that a teacher chose

// The walk for a morning, and a short one that fits into a lesson: the hot place, the
// cool place and one more. Each is
// {stops: [index in site.spots], line: [x, z, …], legs: [metres to each stop, and back], length, minutes,
//  up: metres uphill or null, stairs: metres on stairs, big: metres along larger roads} or null
export function walkFor(raw, {short = false} = {}) { const w = walksFor(raw); return short && w.short || w.long; }
// metres uphill along a line; a rise counts from two metres on, so that rough ground is no hill
export function climb(line, height) {
  if (!height) return null; let up = 0, low = NaN, high = NaN;
  for (let i = 0; i < line.length; i += 2) {
    const n = i ? Math.max(1, Math.round(Math.hypot(line[i] - line[i - 2], line[i + 1] - line[i - 1]) / 25)) : 1;
    for (let k = 1; k <= n; k++) {
      const h = i ? height(line[i - 2] + (line[i] - line[i - 2]) * k / n, line[i - 1] + (line[i + 1] - line[i - 1]) * k / n) : height(line[0], line[1]); if (!Number.isFinite(h)) continue;
      if (!Number.isFinite(low)) low = high = h; else if (h > high) high = h; else if (high - h > 2) { if (high - low > 2) up += high - low; low = high = h; } else if (h < low) low = high = h;
    }
  }
  if (high - low > 2) up += high - low; return Math.round(up / 5) * 5;
}
export const walksFor = raw => { const p = planner(raw); return p ? p.suggest() : {long: null, short: null}; };
// Plans walks on one map: the two suggested ones, or one past the places a teacher chose.
export function planner(raw) {
  const site = unpackSite(raw), spots = site?.spots || [], net = spots.length ? network(site) : null; if (!net) return null;
  const {g, ok, start} = net, joined = new Map();
  const at = k => { if (!joined.has(k)) { const j = join(g, spots[k].x, spots[k].z, ok); joined.set(k, j && j.off < 90 ? j : null); } return joined.get(k); };
  const isPair = k => spots[k].k === 'hot' || spots[k].k === 'cool';
  return {
    suggest: () => suggest(site, g, start, at),
    // whether a way leads there at all
    reaches: k => Boolean(spots[k] && at(k)),
    // the best way past exactly these places, whatever order they come in; one alone is there and back
    own(stops) {
      const list = [...new Set(stops)].filter(k => spots[k] && at(k)).sort((a, b) => a - b); if (!list.length) return null;
      const T = tours(site, g, [{i: start.i, s: -1}, ...list.map(k => ({i: at(k).i, s: k}))], FAR);
      // put in one by one where it costs least; three beginnings, because one can end in a detour
      const add = order => { const t = [0]; for (const k of order) { let best = 1, least = Infinity; for (let i = 1; i <= t.length; i++) { const m = T.total([...t.slice(0, i), k, ...t.slice(i)]); if (m < least) { least = m; best = i; } } t.splice(best, 0, k); } return t; };
      const all = list.map((_, i) => i + 1), far = [...all].sort((a, b) => T.D[0][b] - T.D[0][a]);
      const t = [all, [...all].reverse(), far].map(add).filter(q => Number.isFinite(T.total(q))).map(T.better).sort((a, b) => T.total(a) - T.total(b))[0];
      return t ? T.finish(t, isPair) : null;
    },
  };
}
// distances between places, the first one is the start, and what makes a walk of them
function tours(site, g, pts, reach) {
  const P = pts.map(p => pathsFrom(g, p.i, reach)), W = pts.map((_, a) => pts.map((q, b) => a === b ? 0 : effort(P[a], q.i)));
  const R = pts.map((_, a) => pts.map((q, b) => a === b ? 0 : P[a].rise[q.i] / 2)); // half of up and down is up
  const D = pts.map((_, a) => pts.map((q, b) => a === b ? 0 : trouble(P[a], q.i)));
  const total = (t, M = D) => t.reduce((s, a, i) => s + M[a][t[(i + 1) % t.length]], 0);
  // turning round pieces of the walk, or moving one stop, as long as it gets shorter
  const better = t => {
    for (let go = true; go;) {
      go = false;
      for (let i = 1; i < t.length; i++) for (let j = i; j < t.length; j++) { const u = [...t.slice(0, i), ...t.slice(i, j + 1).reverse(), ...t.slice(j + 1)]; if (total(u) < total(t) - 1) { t = u; go = true; } }
      for (let i = 1; i < t.length; i++) for (let j = 1; j < t.length; j++) { const u = t.filter((_, k) => k !== i); u.splice(j, 0, t[i]); if (total(u) < total(t) - 1) { t = u; go = true; } }
    }
    return t;
  };
  const finish = (t, measured) => {
    // the direction that starts with the nearer stop
    if (D[0][t[1]] > D[0][t.at(-1)]) t = [0, ...t.slice(1).reverse()];
    const line = [], legs = []; let length = 0, stairs = 0, big = 0;
    t.forEach((a, i) => {
      const b = t[(i + 1) % t.length], way = []; for (let q = pts[b].i; q >= 0; q = P[a].prev[q]) way.push(q);
      for (let k = 1; k < way.length; k++) { const [, m, q] = g.edges[way[k]].filter(e => e[0] === way[k - 1]).sort((u, v) => u[1] * u[2].c - v[1] * v[2].c)[0]; length += m; if (q.s) stairs += m; if (q.big) big += m; }
      legs.push(Math.round(P[a].len[pts[b].i])); way.reverse(); for (const q of i ? way.slice(1) : way) line.push(Math.round(g.X[q] * 10) / 10, Math.round(g.Z[q] * 10) / 10);
    });
    const rest = t.slice(1).reduce((s, k) => s + (measured(pts[k].s) ? MEASURE : STAY), 0);
    const up = climb(line, heightsOf(site)); length = Math.round(length / 50) * 50;
    return {stops: t.slice(1).map(k => pts[k].s), line, legs, length, minutes: Math.round((length / 1000 * PACE + (up || 0) * CLIMB + rest) / 5) * 5, up, stairs: Math.round(stairs), big: Math.round(big)};
  };
  return {W, D, R, total, better, finish};
}
function suggest(site, g, start, at) {
  const none = {long: null, short: null}, spots = site.spots; if (spots.length < 2) return none;
  const pts = [{i: start.i, s: -1, w: 0}];
  // the places come best first, the two to compare last
  const pair = [], old = spots.filter(s => s.k !== 'hot' && s.k !== 'cool').length;
  spots.forEach((s, k) => { if (Math.hypot(s.x, s.z) > 1500) return; const j = at(k); if (!j) return; if (k >= old) pair.push(pts.length); pts.push({i: j.i, s: k, w: (k < old ? 1.7 - k / old : 1) * (j.off > 45 ? .7 : 1)}); });
  if (pts.length < 3) return none;
  const {W, D, R, total, better, finish: done} = tours(site, g, pts, 3000), finish = t => t.length < 3 ? null : done(t, k => pair.some(a => pts[a].s === k));
  const build = (limit, most, first = []) => {
    let t = better([0, ...first]);
    while (t.length <= most) {
      let best = null, bv = 0;
      for (let k = 1; k < pts.length; k++) if (!t.includes(k)) for (let i = 1; i <= t.length; i++) {
        const more = D[t[i - 1]][k] + D[k][t[i % t.length]] - (t.length > 1 ? D[t[i - 1]][t[i % t.length]] : 0);
        const u = [...t.slice(0, i), k, ...t.slice(i)]; if (!(total(u, W) <= limit) || t.length > 4 && total(u, R) > HIGH) continue;
        const twins = t.filter(a => a && FAMILY[spots[pts[a].s].k] === FAMILY[spots[pts[k].s].k]).length; if (twins >= ALIKE) continue; const v = pts[k].w ** 2 * .6 ** twins / (Math.max(0, more) + 260); if (v > bv) { bv = v; best = [k, i]; }
      }
      if (!best) break;
      t.splice(best[1], 0, best[0]); t = better(t);
    }
    return t;
  };
  // the two places to compare come first, if they do not take up most of the way
  const tour = pair.length === 2 ? total(better([0, ...pair]), W) : Infinity;
  let long = build(3400, 8, tour <= 2300 ? pair : []); if (long.length < 5) { const u = build(5100, 5, tour <= 2900 ? pair : []); if (u.length > long.length) long = u; }
  // 45 minutes: rather only the two to compare than three others
  let short = tour <= 1450 ? build(1100, 3, pair) : build(1350, 3);
  long = finish(long); short = finish(short);
  // a second walk only where it saves time
  return {long, short: long && short && long.minutes - short.minutes >= 15 ? short : null};
}
