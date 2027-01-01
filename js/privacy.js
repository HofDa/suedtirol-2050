// Named, prebuilt public maps only. Never derive shareable coordinates from
// grid indices, a school name or an arbitrary point on the lesson map.
import {DEMOS, demoFor} from './orte.js';

export function publicCentre(p) {
  if (!p?.realMap || !Number.isFinite(p.E) || !Number.isFinite(p.N)) return null;
  const towns = Object.values(DEMOS);
  const known = towns.find(d => d.E === p.E && d.N === p.N);
  if (known) return known;
  const distance = d => Math.hypot(d.E - p.E, d.N - p.N);
  const named = demoFor(p.name);
  if (named && distance(named) < 15000) return named;
  return towns.reduce((a, b) => distance(a) <= distance(b) ? a : b);
}

export function publicPlace(p = {}) {
  const town = publicCentre(p);
  const text = v => typeof v === 'string' ? v.slice(0, 80) : '';
  return {name: text(p.name), region: text(p.region), terrain: text(p.terrain) || null, realMap: Boolean(town),
    ...(town ? {E: town.E, N: town.N} : {})};
}

export function isPublicPlace(p) {
  if (!p || p.school || p.terrainHint || [p.col, p.row, p.elevation].some(v => v != null)) return false;
  const safe = publicPlace(p);
  return Boolean(p.realMap) === safe.realMap && (safe.realMap
    ? p.E === safe.E && p.N === safe.N : p.E == null && p.N == null);
}

// A pupil pin is relative to the map the pupil used. Keep the same physical
// point when moving between that public map and the teacher's private one.
export function movePins(spots, from, to) {
  if (!from?.realMap || !to?.realMap) return {};
  const out = {};
  for (const [q,s] of Object.entries(spots || {})) {
    const x = Math.round(s.x + from.E - to.E), z = Math.round(s.z - from.N + to.N);
    if (Math.abs(x) <= 1600 && Math.abs(z) <= 1600) out[q] = {x, z};
  }
  return out;
}
