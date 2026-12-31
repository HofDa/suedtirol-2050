// The gallery of class worlds: what the public list says about a world, and how
// one looks as a card. Only classes that ticked the box on the teacher page are
// in the list (tools/klasse.mjs writes welten/index.json).
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

// Three ideas that show the class best: its own inventions first, then what a
// strategy built, then the stops of the guided tour.
export function bestIdeas(plan, n = 3) {
  const built = new Set(plan.strategies.map(s => s.place)), stops = plan.tour.map(s => s.place);
  const own = plan.places.filter(p => p.type !== 'landmark' && p.contributors.length);
  const rank = p => (p.parts?.length ? 0 : p.type === 'custom' ? 1 : built.has(p.id) ? 2 : stops.includes(p.id) ? 3 : 4);
  return [...new Set([...own].sort((a, b) => rank(a) - rank(b)).map(p => p.name))].slice(0, n);
}

// What the exhibition of a class shows, in this order: its inventions, what its
// strategies built, the stops of the tour, the rest. Every child finds an own
// idea on the walls as long as there is room.
export function stations(plan, n = 8) {
  const built = new Set(plan.strategies.map(s => s.place)), stops = plan.tour.map(s => s.place), seen = new Set();
  const rank = p => (p.parts?.length ? 0 : p.type === 'custom' ? 1 : built.has(p.id) ? 2 : stops.includes(p.id) ? 3 : 4);
  const all = [...plan.places.filter(p => !['landmark', 'voice'].includes(p.type)), ...plan.changes].filter(p => p.contributors.length).sort((a, b) => rank(a) - rank(b));
  const pick = all.filter(p => { const fresh = rank(p) < 2 || p.contributors.some(c => !seen.has(c)); if (fresh) p.contributors.forEach(c => seen.add(c)); return fresh; }).slice(0, n);
  for (const p of all) if (pick.length < n && !pick.includes(p)) pick.push(p);
  return {rooms: pick.sort((a, b) => rank(a) - rank(b)), rest: all.filter(p => !pick.includes(p))};
}

// The position is rounded to 100 metres, more than enough for a map of the province.
export function galleryEntry(id, cls, plan, {image = false, date}) {
  const {name, E, N} = cls.place, near = v => Math.round(v / 100) * 100;
  return {id, name: cls.title ? `${name}: ${cls.title}` : name, town: name, group: cls.title || '', lang: cls.lang, title: plan.title, tagline: plan.tagline,
    ...(Number.isFinite(E) && Number.isFinite(N) ? {E: near(E), N: near(N)} : {}),
    children: cls.answers.length, ideas: plan.places.length + plan.changes.length + plan.strategies.length, best: bestIdeas(plan), date, ...(image ? {image: true} : {})};
}

// Classes from the same place share a number on the map, like in a map's legend.
export function byPlace(list) {
  const groups = [];
  for (const w of [...list].sort((a, b) => (a.town || a.name).localeCompare(b.town || b.name, 'de') || (b.date || '').localeCompare(a.date || ''))) {
    const g = groups.find(q => Number.isFinite(w.E) ? Math.hypot(q.E - w.E, q.N - w.N) < 1500 : q.town === (w.town || w.name));
    if (g) g.worlds.push(w); else groups.push({town: w.town || w.name, E: w.E, N: w.N, worlds: [w]});
  }
  return groups;
}

// Neighbouring places move apart until their numbers can be read and tapped.
// Points {x, y} in pixels; returns new points in the same order.
export function apart(points, gap, w = Infinity, h = Infinity) {
  const out = points.map(p => ({...p})), edge = gap / 2;
  for (let round = 0; round < 60; round++) {
    let busy = false;
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const a = out[i], b = out[j]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= gap - .01) continue;
      if (d < .01) { dx = Math.cos(i + j); dy = Math.sin(i + j); d = 1; }
      const push = (gap - Math.hypot(b.x - a.x, b.y - a.y)) / 2 + .02;
      a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push; busy = true;
    }
    for (const p of out) { p.x = Math.max(edge, Math.min(w - edge, p.x)); p.y = Math.max(edge, Math.min(h - edge, p.y)); }
    if (!busy) break;
  }
  return out;
}

// `t` is the translator of the page. The class wrote its texts in its own language.
export function worldCard(w, t, {level = 3} = {}) {
  const facts = [w.group, w.children && t('gChildren', {n: w.children}), w.ideas && t('gIdeas', {n: w.ideas})].filter(Boolean).join(', ');
  return `<article class="cw" data-id="${esc(w.id)}">
    <a href="welt.html?klasse=${encodeURIComponent(w.id)}">${w.image ? `<img src="welten/${encodeURIComponent(w.id)}.webp?v=${encodeURIComponent((w.date || '').slice(0, 19))}" alt="" width="960" height="540" loading="lazy">` : ''}
    <h${level} lang="${esc(w.lang || 'de')}">${esc(w.title || w.name)}</h${level}></a>
    ${facts ? `<p class="muted small">${esc(facts)}</p>` : ''}
    ${w.tagline ? `<p lang="${esc(w.lang || 'de')}">${esc(w.tagline)}</p>` : ''}
    ${w.best?.length ? `<p class="small">${esc(t('gBest'))} <span lang="${esc(w.lang || 'de')}">${esc(w.best.join(', '))}</span></p>` : ''}
    <p class="small"><a href="ausstellung.html?klasse=${encodeURIComponent(w.id)}">${esc(t('wExhibition'))}</a></p>
  </article>`;
}

export const loadWorlds = () => fetch('welten/index.json').then(r => r.ok ? r.json() : Promise.reject(Error('list ' + r.status)));
