// Which walk a class takes: the long or the short one the computer suggests, or
// one past the places the teacher ticked. The choice stays on this device and
// travels in the address, as places on the map: runde=kurz, runde=lang or
// runde=22.183_-40.120 (metres east and south of the start).
import {planner} from './runde.js';
import {spotName, kindOf, walkInfo, x} from './aufgaben.js';
import {pick} from './texts.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const NEAR = 5; // metres; the same place on a map that was saved with another start
const KINDS = ['short', 'long', 'own'];

export const packStops = (spots, stops) => stops.map(i => `${Math.round(spots[i].x)}.${Math.round(spots[i].z)}`).join('_');
// {stops: [index in spots], lost: places that this map does not have} or null
export function readStops(spots, text) {
  if (!/^-?\d{1,5}\.-?\d{1,5}(_-?\d{1,5}\.-?\d{1,5}){0,39}$/.test(text || '')) return null;
  const stops = []; let lost = 0;
  for (const p of text.split('_')) {
    const [px, pz] = p.split('.').map(Number); let best = -1, bd = NEAR;
    spots.forEach((s, i) => { const d = Math.hypot(s.x - px, s.z - pz); if (d < bd) { bd = d; best = i; } });
    if (best < 0) lost++; else if (!stops.includes(best)) stops.push(best);
  }
  return {stops, lost};
}

export class Walks {
  // wish: what the address says after runde=
  constructor(site, wish = '') {
    this.spots = site?.spots || []; this.key = `zk-runde:${Math.round(site?.E)},${Math.round(site?.N)}`; this.plan = planner(site); this.lost = 0; this.own = null;
    Object.assign(this, this.plan ? this.plan.suggest() : {long: null, short: null});
    let kept = ''; try { kept = localStorage.getItem(this.key) || ''; } catch { /* private mode */ }
    const linked = readStops(this.spots, wish), mine = linked || readStops(this.spots, kept);
    if (mine && this.plan) { this.own = this.plan.own(mine.stops); if (linked) this.lost = linked.lost; }
    this.use(wish === 'kurz' ? 'short' : wish === 'lang' || !this.own ? 'long' : 'own');
  }
  use(kind) { this.kind = this[kind] ? kind : this.long ? 'long' : this.own ? 'own' : 'long'; }
  get route() { return this[this.kind] || null; }
  // for the address of the viewer and the worksheet
  get wish() { return this.kind === 'short' ? 'kurz' : this.kind === 'own' ? packStops(this.spots, this.own.stops) : this.own ? 'lang' : ''; }
  // the last place stays, a walk needs one
  can(i) { return Boolean(this.plan?.reaches(i)) && !(this.route?.stops.length === 1 && this.route.stops[0] === i); }
  toggle(i) {
    if (!this.can(i)) return; const now = this.route?.stops || [], next = now.includes(i) ? now.filter(k => k !== i) : [...now, i], same = w => w && w.stops.length === next.length && next.every(k => w.stops.includes(k));
    this.lost = 0; const back = ['long', 'short'].find(k => same(this[k])); if (back) { this.reset(back); return; } // what the computer suggested anyway
    const w = this.plan.own(next); if (!w) return; this.own = w; this.kind = 'own';
    try { localStorage.setItem(this.key, packStops(this.spots, w.stops)); } catch { /* it still travels in the address */ }
  }
  reset(kind = 'long') { this.own = null; this.lost = 0; this.use(kind); try { localStorage.removeItem(this.key); } catch { /* nothing was kept */ } }

  // ---------- what the viewer and the worksheet show ----------
  // short, long or own, where there is a choice
  choice(more = '') {
    const list = KINDS.filter(k => this[k]); if (list.length < 2) return '';
    return `<div class="seg lengths ${more}" role="group" aria-label="${esc(x('which'))}">${list.map(k => `<button type="button" data-walk-kind="${k}" aria-pressed="${this.kind === k}">${esc(x(k, {m: this[k].minutes}))}</button>`).join('')}</div>`;
  }
  // the places to tick, for the teacher
  editor(more = '') {
    if (!this.plan || !this.spots.some((_, i) => this.plan.reaches(i))) return ''; const stops = this.route?.stops || [];
    return `<details class="stops ${more}"><summary>${esc(x('stopsEdit'))}</summary>
      <p>${esc(x('stopsHow'))}</p>${this.lost ? `<p class="note">${esc(x('stopsLost', {n: this.lost}))}</p>` : ''}
      <ul>${this.spots.map((s, i) => { const n = stops.indexOf(i), there = this.plan.reaches(i), d = Math.round(Math.hypot(s.x, s.z) / 10) * 10;
        return `<li><label><input type="checkbox" value="${i}"${n < 0 ? '' : ' checked'}${this.can(i) ? '' : ' disabled'}><span>${esc(spotName(s))} <small>${esc(pick(kindOf(s).name))}, ${there ? `${d} m` : esc(x('stopsNoWay'))}${n < 0 ? '' : `, ${esc(x('stopNo', {i: n + 1}))}`}</small></span></label></li>`; }).join('')}</ul>
      <p class="now" role="status">${this.route ? esc(walkInfo(this.route)) : ''}</p>
      <p class="row"><button type="button" class="btn small" data-stops-link>${esc(x('stopsLink'))}</button>${this.own ? `<button type="button" class="link" data-stops-reset>${esc(x('stopsReset'))}</button>` : ''} <span class="ok said" role="status"></span></p>
      <p class="muted small">${esc(x('stopsKept'))}</p></details>`;
  }
}

// one click or tick in the choice or the list; true if the walk is another one now
export function handle(walks, e) {
  if (!walks) return false;
  const kind = e.type === 'click' && e.target.closest('[data-walk-kind]'), tick = e.type === 'change' && e.target.closest('.stops input'), reset = e.type === 'click' && e.target.closest('[data-stops-reset]');
  if (kind) walks.use(kind.dataset.walkKind); else if (tick) walks.toggle(+tick.value); else if (reset) walks.reset(); else return false;
  return true;
}
// draws again and leaves the list open, with the focus where it was
export function redraw(root, draw) {
  const at = document.activeElement, open = root().querySelector('.stops')?.open, tick = at?.closest?.('.stops input')?.value, kind = at?.closest?.('[data-walk-kind]'), reset = at?.closest?.('[data-stops-reset]');
  draw(); const el = root(), list = el.querySelector('.stops'); if (list && open) list.open = true;
  (tick !== undefined ? el.querySelector(`.stops input[value="${tick}"]`) : kind ? el.querySelector('[data-walk-kind][aria-pressed="true"]') : reset ? list?.querySelector('summary') : null)?.focus({preventScroll: true});
}
export function toAddress(wish) { const u = new URL(location.href); wish ? u.searchParams.set('runde', wish) : u.searchParams.delete('runde'); history.replaceState(history.state, '', u); }
export const withWish = (href, wish) => wish ? href + (href.includes('?') ? '&' : '?') + 'runde=' + wish : href;
// the link for the pupils' devices
export async function copyLink(href, status) {
  const text = new URL(href, location.href).href;
  try { await navigator.clipboard.writeText(text); status.textContent = x('stopsCopied'); setTimeout(() => { status.textContent = ''; }, 4000); } catch { prompt(x('stopsLink'), text); }
}
