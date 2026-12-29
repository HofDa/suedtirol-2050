// Local proposals and the #ideen links from older versions share one format.
// The optional tail carries the observation, proposal and location for the figure.
import {THEMES, PLACE_TYPES, SHAPES} from './plan.js';
import {t} from './texts.js';

export const MAX_IDEAS = 40;
const clip = (s, n) => typeof s === 'string' ? s.trim().slice(0, n) : '';
export function localStrategy(id, name, problem, text) {
  return {id, title: clip(name, 100), problem: clip(problem, 160), text: clip(text, 260),
    who: '🦊 ' + t('wsLocal'), contributors: [], place: null, anchor: null, local: true};
}

export function encodeCustom(list) {
  const compact = list.map(i => [i.x, i.z, i.type, i.shape || 'none', i.color || '', i.wild ? 1 : 0, i.theme, i.name, i.why || '',
    ...(i.strategy ? [i.strategy.problem, i.strategy.text, i.strategy.title] : [])]);
  const bytes = new TextEncoder().encode(JSON.stringify(compact));
  let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decodeCustom(str) {
  if (!str || str.length > 200000) return [];
  try {
    const raw = str.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(raw.padEnd(Math.ceil(raw.length / 4) * 4, '='));
    const arr = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
    if (!Array.isArray(arr)) return [];
    return arr.slice(0, MAX_IDEAS).flatMap((a, idx) => {
      if (!Array.isArray(a)) return [];
      const [x, z, type, shape, color, wild, theme] = a;
      if (![x, z].every(n => Number.isFinite(n) && Math.abs(n) < 40000) ||
          !(PLACE_TYPES.includes(type) || type === 'voice') || !THEMES.includes(theme) || !SHAPES.includes(shape)) return [];
      const id = 's' + idx + '_' + Math.abs(Math.round(x * 10)), name = clip(a[7], 80) || t('wYou');
      const strategy = clip(a[10], 260) ? localStrategy(id, a[11] || name, a[9], a[10]) : null;
      if (type === 'voice' && !strategy) return [];
      return [{id, x, z, type, shape, color: /^#[0-9a-f]{6}$/i.test(color) ? color : null, wild: Boolean(wild), theme, name,
        description: name + ' · ' + t('wsLocal'), why: clip(a[8], 260), contributors: [t('wsLocal')], strategy}];
    });
  } catch { return []; }
}
export function mergeIdeas(saved, incoming) {
  const seen = new Set(), ids = new Set(), out = [];
  for (const item of [...saved, ...incoming]) {
    if (out.length === MAX_IDEAS) break;
    if (!item || !THEMES.includes(item.theme) || ![item.x, item.z].every(Number.isFinite)) continue;
    const k = JSON.stringify([item.x, item.z, item.type, item.shape || 'none', item.name, item.why, item.strategy?.problem, item.strategy?.text, item.strategy?.title]);
    if (seen.has(k)) continue;
    seen.add(k);
    let id = String(item.id);
    while (ids.has(id)) id += '_';
    ids.add(id);
    out.push({...item, id, ...(item.strategy ? {strategy: {...item.strategy, id}} : {})});
  }
  return out;
}
