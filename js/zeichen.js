// Map symbols for buttons, markers and lists, and the nicknames of the pupils.
import {PATHS} from './zeichen-pfade.js';

const part = name => { const d = PATHS[name] || PATHS.star, m = /^([\d.]+)\|/.exec(d); return m ? [+m[1], d.slice(m[0].length)] : [15, d]; };
// an inline drawing in the colour of the text around it
export const sign = name => { const [box, d] = part(name); return `<svg class="sg" viewBox="0 0 ${box} ${box}" aria-hidden="true"><path d="${d}"/></svg>`; };
// the same symbol on a canvas, centred on x and y
export function drawSign(g, name, x, y, size) {
  const [box, d] = part(name); g.save(); g.translate(x - size / 2, y - size / 2); g.scale(size / box, size / box); g.fill(new Path2D(d)); g.restore();
}

// Nicknames are stored with an emoji in front ("🦊 Fuchs 3"): it says which figure
// stands for the pupil. Pages show the figure itself and the plain name.
const FACES = ['🦫', '🐐', '🦅', '🦊', '🐿️', '🐱', '🦌', '🦉', '🦎', '🐻', '🐝', '🐟', '🦔', '🦡', '🐦', '🦋'];
export const plainName = s => String(s ?? '').replace(/^[^\p{L}\p{N}]+/u, '');
export function face(name) {
  const i = FACES.findIndex(e => String(name ?? '').startsWith(e));
  return i < 0 ? '' : `<i class="face" style="--fx:${i % 4};--fy:${i >> 2}"></i>`;
}

// static markup names its symbol in data-sg
export function putSign(el, name) { el.dataset.sg = name; el.querySelector(':scope > .sg')?.remove(); el.insertAdjacentHTML('afterbegin', sign(name)); }
export const placeSigns = (root = document) => root.querySelectorAll('[data-sg]').forEach(el => putSign(el, el.dataset.sg));
