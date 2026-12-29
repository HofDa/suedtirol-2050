// The same search and links on the home page, in the atlas and at school.
// Only town names and coordinates travel between pages, never a pupil's answer.
import {DEMOS, DISTRICTS, townLabel} from './orte.js';
import {lang, pick, t} from './texts.js';

const key = s => String(s || '').toLowerCase().normalize('NFD')
  .replace(/\p{M}/gu, '').replace(/ß/g, 'ss').replace(/[^\p{L}\d]+/gu, ' ').trim();
const names = new WeakMap();
function searchable(m) {
  if (!names.has(m)) {
    const d = DEMOS[m.demo];
    const raw = [m.de, m.it, m.lld, m.id, ...d?.aliases || []].filter(Boolean);
    const variants = raw.map(v => v.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue'));
    names.set(m, [...new Set([...raw, ...variants].map(key))]);
  }
  return names.get(m);
}
export function findTowns(towns, query, district = '', districts = true) {
  const q = key(query), group = district ? towns.filter(m => m.g === district) : towns;
  if (!q) return group;
  const rank = m => {
    const a = searchable(m);
    if (a.includes(q)) return 0;
    if (a.some(n => n.startsWith(q))) return 1;
    if (a.some(n => n.includes(q))) return 2;
    return districts && Object.values(DISTRICTS[m.g] || {}).some(n => key(n).includes(q)) ? 3 : 4;
  };
  return group.map(m => [m, rank(m)]).filter(([, n]) => n < 4)
    .sort((a, b) => a[1] - b[1]).map(([m]) => m);
}

export function placeParams({E, N, name, school}) {
  const q = new URLSearchParams({E: String(Math.round(E)), N: String(Math.round(N)), name: name || ''});
  if (school) q.set('school', school);
  return q;
}
export function placeLinks(place, preset) {
  const q = placeParams(place), demo = DEMOS[preset];
  // A point chosen on the aerial photo is always kept, even within a town.
  const town = demo && Math.hypot(demo.E - place.E, demo.N - place.N) < 1 && !place.school;
  const base = town ? 'ort=' + demo.id : q.toString();
  return {
    today: 'welt.html?' + base + '&heute=1',
    walk: 'unterricht.html?' + q + '&blatt=runde',
    strategy: 'unterricht.html?' + q + '&blatt=strategie',
    project: 'lehrer.html?' + q,
    example: 'welt.html?' + base + (town ? '&zukunft=1' : '&auto=1'),
  };
}

// A native input with a short, keyboard-accessible suggestion list. Free text
// is still possible when a teacher sets up a class outside the mapped area.
export function townPicker(input, box, list, select, {browse = false, submit} = {}) {
  let matches = [], active = -1;
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', box.id);
  box.setAttribute('role', 'listbox');
  const close = () => {
    box.hidden = true; active = -1;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  };
  const highlight = n => {
    active = n;
    [...box.children].forEach((el, i) => el.setAttribute('aria-selected', String(i === active)));
    const chosen = box.children[n]; if (!chosen) return;
    input.setAttribute('aria-activedescendant', chosen.id);
    chosen.scrollIntoView({block: 'nearest'});
  };
  const show = () => {
    const q = input.value.trim(), towns = list();
    close(); box.replaceChildren();
    if (!towns.length || !q && !browse) return;
    matches = findTowns(towns, q, '', false).slice(0, 7);
    for (const [i, m] of matches.entries()) {
      const row = document.createElement('button');
      row.type = 'button'; row.tabIndex = -1; row.id = box.id + '-' + i;
      row.setAttribute('role', 'option'); row.dataset.id = m.id;
      const name = document.createElement('b'), sub = document.createElement('span');
      name.textContent = townLabel(m, lang);
      sub.textContent = pick(DISTRICTS[m.g]) + ' · ' + m.el + ' m';
      row.append(name, sub);
      row.onclick = () => choose(m);
      box.append(row);
    }
    if (!matches.length) {
      if (!browse) return;
      const none = document.createElement('p'); none.textContent = t('noTown');
      none.setAttribute('role', 'option'); none.setAttribute('aria-disabled', 'true');
      box.append(none);
    }
    input.setAttribute('aria-expanded', 'true'); box.hidden = false;
  };
  function choose(m) { close(); select(m); }
  input.addEventListener('input', show);
  input.addEventListener('focus', show);
  input.addEventListener('click', show);
  input.addEventListener('blur', close);
  // Keep the text field focused until a pointer click has been handled.
  box.addEventListener('mousedown', e => e.preventDefault());
  input.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'Escape' && !box.hidden) { e.preventDefault(); close(); return; }
    if (e.key === 'Enter' && !box.hidden && matches.length) {
      e.preventDefault(); choose(matches[Math.max(active, 0)]); return;
    }
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    if (box.hidden) show();
    if (!box.hidden && matches.length) highlight(e.key === 'ArrowDown' ? (active + 1) % matches.length : active < 1 ? matches.length - 1 : active - 1);
  });
  submit?.addEventListener('submit', e => {
    e.preventDefault(); input.focus(); show();
    if (input.value.trim() && !box.hidden && matches.length) choose(matches[0]);
  });
  close();
  return () => { if (document.activeElement === input) show(); };
}

// Paper activities stay with the selected class or public map. Never
// propagate draft data, teacher keys, or unrelated query parameters.
export function sheetLink(params, id) {
  const q = new URLSearchParams();
  if (params.get('k')) q.set('k', params.get('k'));
  else if (params.has('lokal')) q.set('lokal', '1');
  else if (params.has('E') && params.has('N')) {
    for (const key of ['E', 'N', 'name', 'school']) if (params.has(key)) q.set(key, params.get(key));
  }
  if (id) q.set('blatt', id);
  return 'unterricht.html' + (q.size ? '?' + q : '');
}

// Link to a discovery by its coordinates within the same map, never by pupil
// name or answer. A different edition of the map may lack that point.
export function focusedSpot(spots, params) {
  const match = /^(-?\d+),(-?\d+)$/.exec(params.get('blick'));
  return match ? (spots || []).findIndex(s => Math.round(s.x) === +match[1] && Math.round(s.z) === +match[2]) : -1;
}

// Plain town links begin with fieldwork. Deliberate previews and a finished
// class project open their result. A teacher can still link explicitly to Today.
export function startsToday(params, hash = '') {
  if (/(?:#|&)ideen=[^&]+/.test(hash)) return false;
  if (params.has('heute')) return true;
  return !['zukunft', 'auto', 'intro', 'k', 'lokal', 'klasse', 'datei'].some(k => params.has(k))
    && !hash.startsWith('#plan=');
}
