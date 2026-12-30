// Models for every kind of place. Each builder draws into a Kit in local metres
// (ground at y = 0, front facing +z); shared parts are in parts.js.
import {U} from './materials.js';
import * as THREE from '../vendor/three.js';
import {C, KIND, Kit, crease} from './kit.js';
import {pal, BLOOM, human, person, bike, cargoBike, car, van, tractor, animal, blooms, inRing, bush, reeds, boulders, scatterTrees, bed, pot, bench, lamp, parasol, table, awning, fence, bulbs, sign, bin, alpineHouse, flatBuilding} from './parts.js';
import {animalKid, kidArm} from './figures.js';
export {C, Kit, bike, car, human, alpineHouse, flatBuilding, animalKid, kidArm};

const TAU = Math.PI * 2, polar = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
const ringOf = (n, r, a0 = 0) => Array.from({length: n}, (_, i) => polar(r, a0 + i / n * TAU));
const paved = (k, f) => k.as(KIND.paving, f);
const plain = (k, f) => k.as(KIND.plain, f), natural = (k, f) => k.as(KIND.natural, f), light = (k, f) => k.as(KIND.light, f), meadow = (k, f) => k.as(KIND.meadow, f);
// posts carrying a flat roof
const posts = (k, list, h, y, t = .2, c = C.wood2) => { for (const [x, z] of list) k.box(t, h, t, c, x, y, z); };
// a jet of water that rises and falls
const jet = (k, x, y, z, a, reach, h, r = .05) => plain(k, () => k.tube([[x, y, z], [x + Math.cos(a) * reach * .4, y + h, z + Math.sin(a) * reach * .4], [x + Math.cos(a) * reach, y + h * .1, z + Math.sin(a) * reach]], r, '#dff3f9', 6, 5));
// a saw-tooth roof: solar cells to the south, glass to the north
const sawtooth = (k, w, d, y, n, h = 1.8) => { const t = d / n; for (let i = 0; i < n; i++) { const z = -d / 2 + i * t; k.sharp(() => k.profile([[z, 0], [z + t, 0], [z, h]], w, '#dfe5e6', 0, y, 0)); k.box(w - .3, h - .3, .08, C.glassLight, 0, y + .15, z - .02); const a = Math.atan2(h, t); k.solarPanel(w * .93, Math.hypot(h, t) * .84, 0, y + h * .5 + .12, z + t * .5 + .06, 0, a); } };

export const BUILD = {
  house(k, r, s, p, o) {
    const w = 9 * s, d = 11 * s; alpineHouse(k, r, {w, d, floors: 2 + (r() < .4 ? 1 : 0), solar: o.solar || r() < .5, green: o.green, wood: o.wood});
    bush(k, -w * .5 - .8, d * .5 + .4, .7); bush(k, w * .5 + .9, d * .5 - .4, .6, '#7fa653');
  },
  row_houses(k, r, s, p, o) {
    const tones = ['#f3dcc0', '#e9e4d6', '#f0cfb4', '#dfe4d8'];
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 7.6 * s; alpineHouse(k, r, {w: 7, d: 10, floors: 2, x, solar: true, green: o.green, wood: i % 2 === 0, wall: tones[i]});
      k.path([[x, 5.4], [x, 9.6]], 1.3, C.paving, .28); if (i) k.hedge([[x - 3.8 * s, 5.6], [x - 3.8 * s, 9.6]], .6, 1.0, C.green2, {seed: i});
      bed(k, x + 2.2, 8, 1.8, 1.1, ['flower', 'salad', 'tomato', 'flower'][i]); k.small(() => { if (i % 2) table(k, x - 2.1, 7.8, {r: .45, seats: 2, people: 1}); else bike(k, x - 2, 7.4, pal[i], 1.4); });
    }
  },
  apartment_block(k, r, s, p, o) {
    const W = 22 * s, y = k.ground(0, 0), wood = r() < .6;
    flatBuilding(k, {w: W, d: 13, h: 15, color: wood ? C.wood : '#efe3cf', roof: 'mixed', floors: 5});
    k.box(W + .1, 3, 13.1, '#e9dfcf', 0, y, 0);
    for (let f = 1; f < 5; f++) for (let b = 0; b < 3; b++) k.balcony(W * .26, 1.6, (b - 1) * W * .31 + (f % 2 ? .7 : -.7), y + f * 3 - .05, 7.3, 0, (f + b) % 2 === 0);
    // pergola on the roof, garden and bikes in front
    posts(k, [-W * .42, -W * .06].flatMap(x => [[x, 1.2], [x, 5]]), 2.4, y + 15.3); for (let i = 0; i < 6; i++) k.box(W * .4, .1, .16, C.wood, -W * .24, y + 17.7, .9 + i * .85);
    k.patch(W + 6, 9, C.grass, 0, 11, 0, .26, 5); k.path([[0, 7], [0, 15.5]], 2.6, C.paving, .32); for (const q of [-1, 1]) { k.hedge([[q * 3, 14.6], [q * (W / 2 + 2), 14.6]], .8, .9, C.green2); k.tree(q * W * .36, 11.6, 'leaf', .8); bench(k, q * 3.4, 10.4, q * -1.2, {sitters: q > 0 ? 2 : 1}); }
    for (let i = 0; i < 4; i++) bike(k, -W * .5 + 1 + i * .8, 8.6, pal[i], .2); person(k, 1, 12, C.blue); person(k, -.6, 9.6, C.red);
  },
  multigenerational_house(k, r, s, p, o) {
    const y = k.ground(0, 0);
    flatBuilding(k, {w: 18 * s, d: 10, h: 9, color: C.wood, roof: 'mixed', x: 0, z: -4, floors: 3});
    flatBuilding(k, {w: 9, d: 14 * s, h: 6, color: '#f3e3cd', roof: 'green', x: -10 * s, z: 4, floors: 2, door: false});
    k.balcony(12 * s, 1.8, 3 * s, y + 3, 1.95, 0, true); k.balcony(12 * s, 1.8, 3 * s, y + 6, 1.95, 0, true);
    k.patch(17 * s, 13, C.grass, 4.4, 7.4, 0, .26, 5); k.path([[0, 1.4], [1, 4.4], [8, 4.6], [12, 9]], 2, C.paving);
    // the long table under the vines
    const g = k.ground(4.5, 9.2); posts(k, [[1, 7.4], [8, 7.4], [1, 11], [8, 11]], 2.7, g); for (let i = 0; i < 7; i++) k.box(7.8, .1, .14, C.wood2, 4.5, g + 2.7, 7.3 + i * .62); k.hedge([[1, 7.4], [8, 7.4]], 1.1, .5, '#6f9c48', {lift: 2.6}); k.hedge([[1, 10.8], [8, 10.8]], 1.1, .5, '#7fae54', {lift: 2.6});
    table(k, 4.5, 9.2, {long: 5.4, people: 8}); bed(k, 11, 5, 1.4, 3, 'tomato'); bed(k, 11.4, 12, 1.4, 2.6, 'flower');
    k.tree(-1.5, 11.4, 'leaf', 1.05); person(k, 9.6, 5.4, C.orange, {arms: 'fore', ry: 1.4}); person(k, 9.4, 11.8, C.blue, {kid: true}); lamp(k, -.4, 6);
  },
  tiny_houses(k, r, s, p, o) {
    k.area(14.5 * s, 14.5 * s, C.grass, 0, 0, .26, 2, .1); k.disc(3.4, C.paving, 0, 0, .32);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + .3, [x, z] = polar(9.6 * s, a), ry = Math.atan2(-x, -z), c = ['#c96a52', C.wood, '#5b87a8', C.wood, '#d9a441', '#6f9c62'][i];
      k.path([polar(3.2, a), polar(6.4 * s, a)], 1.1, C.paving, .3);
      k.in(x, z, ry, () => {
        k.box(4.4, .35, 6.6, C.wood2, 0, .05, .6); k.box(3.5, 2.5, 5, c, 0, .4, 0); const t = k.roof(3.5, 1.5, 5, C.roof2, 0, 2.9, 0, {over: .45, end: .5, fill: c}); k.solarPanel(1.5, 3.4, 1.15, 2.9 + .95, 0, 0, 0, -t);
        k.box(2.5, 2.1, .1, C.glass, .2, .5, 2.52); k.box(.1, 2.2, .16, C.wood2, .2, .45, 2.56); k.win1(1, .9, 1.78, 1.9, 0, Math.PI / 2, true); k.win1(1, .9, -1.78, 1.9, -1, -Math.PI / 2, i % 2 > 0); k.pipe(.1, .1, 1, C.dark, -1, 3.4, -1.4, 8);
        pot(k, -1.8, 3.4, .34); k.small(() => { for (const q of [-1, 1]) k.box(.08, 2.3, .08, C.wood2, q * 2.1, .4, 3.7); }); bulbs(k, -2.1, 2.7, 3.7, 2.1, 2.7, 3.7, 7, .3);
        if (i % 2) k.in(1, 3, .4, () => human(k, {shirt: pal[i], h: i * 13, sit: true}), .4);
      }); k.block(x, z, 3.2);
    }
    // the fire in the middle
    plain(k, () => { for (let i = 0; i < 9; i++) { const [x, z] = polar(.75, i / 9 * TAU); k.ball(.2, C.stoneDark, x, k.ground(0, 0) + .4, z, .7, 6); } }); light(k, () => k.cone(.35, .8, '#ffa63d', 0, k.ground(0, 0) + .35, 0, 7));
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .8, [x, z] = polar(2.3, a); bench(k, x, z, Math.atan2(-x, -z), {sitters: 1 + i % 2}); } k.tree(3.6, 5.2, 'leaf', .75); k.tree(-4.6, 2.6, 'fruit', 1);
  },
  tree_house(k, r, s) {
    const y = k.ground(0, 0), bark = (x, yy, z) => Math.sin(Math.atan2(z, x) * 7 + yy * .5) > .1 ? '#8a6a4b' : '#75563b', L = ['#659445', '#77a751', '#8ab85e', '#9bc56b'];
    natural(k, () => {
      k.lathe([[2.5, 0], [1.65, .8], [1.25, 2.4], [1.1, 6], [1.2, 9], [.7, 13]], bark, 0, y - .3, 0, 14);
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3; k.bar(Math.cos(a) * 3, y - .2, Math.sin(a) * 3, Math.cos(a) * .7, y + 2, Math.sin(a) * .7, .3, '#7b5b3f', 7, .5); k.bar(Math.cos(a) * .6, y + 8.6, Math.sin(a) * .6, Math.cos(a) * 4.4, y + 12.6, Math.sin(a) * 4.4, .42, '#7b5b3f', 7, .2); }
    });
    for (let i = 0; i < 11; i++) { const t = i / 10, [x, z] = polar(5 * Math.sqrt(1 - t * .9) * s, i * 2.4); k.lump((3.5 - t * .8) * s, L[Math.min(3, t * 4 | 0)], x, y + 12.4 + t * 5.4, z, .8, i); }
    // deck, cabin, railing, stairs round the trunk, lanterns
    k.cyl(4.6, 4.3, .3, C.wood, 0, y + 6.4, 0, 20); for (let i = 0; i < 8; i++) { const [x, z] = polar(1, i / 8 * TAU); k.bar(x * 1.1, y + 4.4, z * 1.1, x * 4, y + 6.4, z * 4, .12, C.wood2, 5); }
    for (let i = 0; i < 20; i++) if (i !== 4) { const [x, z] = polar(4.4, i / 20 * TAU); k.pipe(.05, .05, 1.05, C.wood2, x, y + 6.7, z, 5); } k.ring(4.4, .06, C.wood2, 0, y + 7.75, 0, 28); k.ring(4.4, .04, C.wood2, 0, y + 7.25, 0, 28);
    k.in(-.4, -.6, .3, () => { k.box(4, 2.7, 3.6, C.wood, 0, 0, 0); k.roof(4, 1.5, 3.6, C.roofRed, 0, 2.7, 0, {over: .5, end: .6}); k.win1(1, 1.05, -1, 1.5, 1.85, 0, true); k.box(.95, 1.9, .1, '#4f7a8a', .8, 0, 1.82); k.win1(1, 1, 2.05, 1.5, 0, Math.PI / 2, true); }, y + 6.7);
    for (let i = 0; i < 22; i++) { const a = i * .33 + 1.4, [x, z] = polar(2.5, a); k.box(1.5, .1, .6, C.woodLight, x, y + .3 + i * .29, z, -a); if (i % 2) k.small(() => k.pipe(.04, .04, 1, C.wood2, ...[polar(3.2, a)].flatMap(q => [q[0], y + .4 + i * .29, q[1]]), 4)); }
    for (let i = 0; i < 6; i++) { const [x, z] = polar(4.1, i * 1.05); light(k, () => k.ball(.2, '#ffd98a', x, y + 9.6 - (i % 2) * .5, z, 1.25, 8)); }
    k.small(() => plain(k, () => { for (const q of [-.25, .25]) k.bar(4.6, y + 6.6, 2 + q, 5, y + .3, 2.2 + q, .03, '#d8c39a', 4); for (let i = 0; i < 12; i++) k.bar(4.62 + i * .03, y + 6.3 - i * .5, 1.75, 4.62 + i * .03, y + 6.3 - i * .5, 2.45, .035, C.wood2, 4); }));
    person(k, 2.4, 2.6, C.yellow, {y: 6.7, kid: true, arms: 'wave', ry: .7}); person(k, 5.5, 4, C.red); k.block(0, 0, 3.5);
  },
  plaza(k, r, s, p, o) {
    const R = 20 * s, y = k.ground(0, 0);
    k.disc(R, o.carFree ? C.paving : C.paving2, 0, 0, .3, 40); k.disc(R * .46, '#c8b48f', 0, 0, .35, 32); paved(k, () => k.disc(R * .42, '#e3d8c3', 0, 0, .39, 32));
    // the fountain: basin, bowl, jets
    k.in(0, 0, 0, () => {
      k.lathe([[0, 0], [4.6, 0], [4.6, .3], [4.1, .34], [4.1, .95], [3.9, 1.05], [3.6, 1.0], [3.55, .7], [0, .7]], C.stone, 0, .3, 0, 24); k.cyl(3.6, 3.6, .1, C.water, 0, 1.08, 0, 24);
      k.lathe([[.8, 0], [.45, .5], [.38, 1.6], [.7, 2.0], [1.75, 2.35], [1.8, 2.5], [1.6, 2.48], [0, 2.4]], C.stone, 0, .9, 0, 18); k.cyl(1.6, 1.6, .06, C.water, 0, 3.32, 0, 18); k.lathe([[.3, 0], [.18, .9], [.32, 1.2], [0, 1.3]], C.stone, 0, 3.3, 0, 12);
      for (let i = 0; i < 8; i++) jet(k, ...[polar(1.7, i / 8 * TAU)].flatMap(q => [q[0], 3.3, q[1]]), i / 8 * TAU, 1.5, .35, .045); jet(k, 0, 4.5, 0, 1, .6, 1.1, .06); jet(k, 0, 4.5, 0, 4, .6, 1.0, .06);
    }, y);
    for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU, [x, z] = polar(R * .8, a); k.tree(x, z, 'leaf', 1.15); plain(k, () => k.ring(1.0, .07, C.metalDark, x, k.ground(x, z) + .36, z, 14)); const [bx, bz] = polar(R * .8 - 1.9, a); bench(k, bx, bz, Math.atan2(-bx, -bz), {sitters: i % 3}); }
    for (let i = 0; i < 6; i++) lamp(k, ...polar(R * .62, i / 6 * TAU)); for (let i = 0; i < 3; i++) { const [x, z] = polar(R * .66, 1.05 * i + 3.4 + .25); parasol(k, x, z, pal[i * 2 % 7], 1.6); table(k, x, z, {people: 2 + i % 2}); }
    for (let i = 0; i < 4; i++) { const [x, z] = polar(R * .5, i / 4 * TAU + .5); pot(k, x, z, .7); }
    for (let i = 0; i < 9; i++) person(k, ...polar(5.4 + r() * R * .42, r() * TAU), pal[i % 7], {stride: i % 2 * .3}); person(k, 4.9, 1.4, C.pink, {kid: true, arms: 'up', ry: -1.8}); person(k, -3.4, 4, C.yellow, {kid: true, arms: 'up', ry: 2.4});
  },
  market(k, r, s) {
    k.disc(15 * s, C.paving, 0, 0, .3, 36); const rows = [[-7.4, -5.2, 0], [0, -5.8, 0], [7.4, -5.2, 0], [-7.4, 5.2, Math.PI], [0, 5.8, Math.PI], [7.4, 5.2, Math.PI]];
    rows.forEach(([x, z, ry], i) => k.in(x, z, ry, () => {
      const c = pal[i % 7], tint = '#f8f1e4';
      k.box(4.6, .85, 1.5, C.wood, 0, .3, 0); k.box(4.9, .08, 1.8, C.woodLight, 0, 1.15, 0); posts(k, [[-2.3, -.9], [2.3, -.9], [-2.3, .9], [2.3, .9]], 2.7, .3, .1);
      // striped cloth, sagging a little towards the front
      plain(k, () => { const n = 9; for (let j = 0; j < n; j++) { const cx = (j + .5) / n * 5.4 - 2.7, q = j % 2 ? tint : c; k.profile([[-1.4, 2.9], [0, 3.55], [1.9, 2.75], [1.9, 2.4], [1.84, 2.4], [1.84, 2.7], [0, 3.47], [-1.4, 2.83]], 5.4 / n, q, cx, 0, 0); } });
      k.small(() => {
        for (let j = 0; j < 5; j++) { const cx = -1.9 + j * .95, fruit = [C.red, '#8fbf4d', C.orange, C.yellow, '#8c5a9c', '#f0e3c8'][(i * 2 + j) % 6]; k.box(.84, .22, .7, C.wood2, cx, 1.23, .42, 0, .22); plain(k, () => { for (let q = 0; q < 9; q++) k.ball(.13, fruit, cx + (q % 3 - 1) * .24, 1.5 - (q / 3 | 0) * .06, .22 + (q / 3 | 0) * .2, .95, 6); }); }
        for (let j = 0; j < 3; j++) { k.box(.7, .4, .5, C.wood2, -1.6 + j * 1.5, .32, 1.15); k.lump(.3, ['#7fb04c', '#d8a53a', '#8a3f5c'][j], -1.6 + j * 1.5, .78, 1.15, .6, j, 1); }
        k.box(1.5, .4, .06, C.wood2, 0, 2.5, 1.98); light(k, () => { for (const q of [-1.4, 1.4]) k.ball(.13, '#ffdf9a', q, 2.6, .6, 1.1, 7); });
        k.in(.4, -.95, 0, () => human(k, {shirt: '#4f7a5a', h: i * 11 + 3, arms: 'fore', hat: i % 2 ? '#d9c08a' : null}), .3); k.in(-.7 + i % 3 * .7, 2.5, Math.PI, () => human(k, {shirt: pal[(i + 3) % 7], h: i * 17 + 5, arms: i % 2 ? 'fore' : 'down'}), .3);
      });
    }));
    for (let i = 0; i < 3; i++) bulbs(k, -9.7 + i * 7.4, k.ground(0, 0) + 3.2, -3.4, -9.7 + i * 7.4, k.ground(0, 0) + 3.2, 3.4, 9, .4);
    table(k, -12, 0, {r: .6, people: 2}); parasol(k, -12, 0, C.green); person(k, 3.6, 0, C.purple, {stride: .3, ry: 1.6}); person(k, -3.8, .6, C.orange, {stride: .3, ry: -1.4}); person(k, -3, .4, C.yellow, {kid: true, ry: -1.4}); cargoBike(k, 11.6, .8, C.green, .4, {rider: false}); k.tree(0, -11.4, 'leaf', 1);
  },
  school(k, r, s, p, o) {
    const w = 34 * s;
    k.patch(w + 16, 42 * s, C.grass, 0, 4, 0, .26, 8); k.patch(w * .72, 8, C.paving, 0, -.2, 0, .32, 6); k.path([[0, 3], [-1.5, 10], [0, 24 * s]], 4, C.paving);
    k.path([[-15 * s, 13 * s], [-7, 14.5 * s], [1, 12.5 * s], [9, 14.5 * s], [16 * s, 12.5 * s]], 1.5, C.water, .38);
    flatBuilding(k, {w, d: 12, h: 10.5, color: '#f4ecdf', roof: 'mixed', z: -10 * s, floors: 3, glass: true, louvers: true});
    flatBuilding(k, {w: 10.5, d: 17 * s, h: 7, color: C.wood, roof: 'green', x: -w / 2 + 5.2, z: 5 * s, floors: 2, ry: Math.PI / 2 * 0, door: false}); flatBuilding(k, {w: 10.5, d: 17 * s, h: 7, color: C.wood, roof: 'solar', x: w / 2 - 5.2, z: 5 * s, floors: 2, door: false});
    // steps to sit on: the open-air classroom
    for (let i = 0; i < 3; i++) k.add(new THREE.CylinderGeometry(6 - i * 1.1, 6 - i * 1.1, .45 * (i + 1), 24, 1, false, Math.PI * .75, Math.PI * .5), i % 2 ? C.woodLight : C.wood, Kit.m(0, k.ground(0, 8) + .26 + .225 * (i + 1), 9.5));
    k.in(0, 9.4, Math.PI, () => { k.small(() => { k.box(2, 1.2, .1, '#3e5a4a', 0, 1.2, 1.2); posts(k, [[-.9, 1.2], [.9, 1.2]], 1.2, 0, .08); }); });
    for (let i = 0; i < 5; i++) person(k, -3 + i * 1.5, 4.6 + (i % 2) * .9, pal[i], {sit: true, kid: true, ry: 0, y: .6 + (i % 2 ? -.05 : .3)}); person(k, .4, 8, C.purple, {arms: 'fore', ry: Math.PI});
    for (let i = 0; i < 6; i++) bed(k, -7.6 + i * 3, 17 * s, 2.4, 1.3, ['salad', 'tomato', 'flower', 'carrot', 'sunflower', 'pumpkin'][i]);
    k.tree(-10, 20.5 * s, 'big', .95); k.tree(9.5, 21 * s, 'leaf', 1.2); k.tree(16 * s, 21 * s, 'fruit', 1.1); for (let i = 0; i < 5; i++) bike(k, 12 + i * .8, -1.6, pal[i], 0); for (let i = 0; i < 6; i++) person(k, (r() - .5) * 18, 11 + r() * 4, pal[i], {kid: true, stride: .3, arms: i % 3 ? 'down' : 'wave'}); lamp(k, -4, 2); lamp(k, 4, 2);
  },
  kindergarten(k, r, s) {
    const y = k.ground(0, -4), W = 16 * s;
    k.patch(W + 5, 13, C.grass, 0, 7.6, 0, .26, 6); flatBuilding(k, {w: W, d: 9, h: 4.4, color: '#f6e2a8', roof: 'green', z: -4, floors: 1, glass: true});
    // round windows and coloured boards like a paintbox
    plain(k, () => { for (let i = 0; i < 9; i++) k.box(.5, 4, .12, pal[i % 7], -W / 2 + .25 + (i < 5 ? i * .52 : W - 2.35 + (i - 5) * .52), y + .3, .72); }); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { plain(k, () => k.ring(.62, .1, pal[i + 2], q * (W / 2 + .06), y + 2.3, -6.6 + i * 2.4, 16, 0, Math.PI / 2)); k.cyl(.58, .58, .1, C.glass, q * (W / 2 + .03), y + 2.25, -6.6 + i * 2.4, 16, 0, 0, Math.PI / 2); }
    k.box(W * .8, .16, 2.8, C.woodLight, 0, y + 3.2, 2.2); plain(k, () => { for (let i = 0; i < 5; i++) k.pipe(.13, .13, 3.2, pal[i], -W * .36 + i * W * .18, y, 3.4, 9); });
    BUILD.playground(k, r, .5, null, {}, 0, 8.4);
    // a fence of giant pencils
    k.small(() => plain(k, () => { for (let i = 0; i < 40; i++) { const t = i / 39, x = -W / 2 - 2.3 + t * (W + 4.6); if (Math.abs(x) < 1.4) continue; const g = k.ground(x, 13.8) + .1, h = 1.05 + (i % 3) * .1; k.cyl(.13, .13, h, pal[i % 7], x, g, 13.8, 8); k.cone(.13, .26, '#f0d9b0', x, g + h, 13.8, 8); k.cone(.05, .1, pal[i % 7], x, g + h + .16, 13.8, 6); } }));
  },
  library(k, r, s) {
    const y = k.ground(0, 0), W = 18 * s, D = 13;
    k.box(W + 4, 1, D + 7, C.stone, 0, y - .6, 1.6); k.box(W + 3.8, .06, D + 6.8, C.paving, 0, y + .4, 1.6); for (let i = 0; i < 2; i++) k.box(9 - i, .2 * (i + 1), 1.2, C.stone, 0, y, D / 2 + 6 - i * .5);
    k.box(W - .4, 7, D - .4, '#e9dcc4', 0, y + .4, 0); k.box(W, 6.4, D * .94, C.glass, 0, y + .7, 0); k.box(W * .94, 6.4, D, C.glass, 0, y + .7, 0);
    const fins = Math.max(10, Math.round(W / 1.2)); for (let i = 0; i <= fins; i++) for (const q of [-1, 1]) k.box(.14, 7, .5, C.wood, -W / 2 + i * W / fins, y + .45, q * (D / 2 + .3)); for (let i = 0; i <= 9; i++) for (const q of [-1, 1]) k.box(.5, 7, .14, C.wood, q * (W / 2 + .3), y + .45, -D / 2 + i * D / 9);
    // book spines behind the glass
    k.small(() => plain(k, () => { for (let i = 0; i < 44; i++) for (const lv of [0, 1]) { const x = -W * .44 + i * W * .02; if (Math.abs(x) < 1.7) continue; k.box(.2, .55 + (i * 7 % 4) * .1, .1, [...pal, '#4b5d73', '#e9dcc0'][(i * 5 + lv * 3) % 9], x, y + 1.1 + lv * 1.05, D / 2 + .03); } }));
    k.box(2.2, 2.7, .3, C.dark, 0, y + .45, D / 2 + .15); for (const q of [-1, 1]) k.box(.98, 2.45, .2, C.glassLight, q * .52, y + .5, D / 2 + .25);
    k.box(W + 3.4, .3, D + 5, C.wood2, 0, y + 7.4, .8); const a = k.roof(D + 3, 3.4, W + 1.6, C.roof2, 0, y + 7.65, .8, {ry: Math.PI / 2, over: 1, end: 1}); for (const q of [-.28, .28]) k.solarPanel(W * .42, 5, q * W * .86, y + 9.8, 4.6, 0, a);
    // an open book as a sculpture, seats and people reading outside
    k.in(-W / 2 + 1.2, D / 2 + 3.3, .5, () => plain(k, () => { k.box(1.6, .5, 1.1, C.stoneDark, 0, 0, 0); for (const q of [-1, 1]) { k.box(1.1, .1, 1.5, '#fbf7ec', q * .52, 1.05, 0, 0, -.5, q * .28); k.box(1.18, .06, 1.6, C.red, q * .55, .96, -.02, 0, -.5, q * .28); for (let i = 0; i < 4; i++) k.box(.8, .02, .05, '#8b8478', q * .52, 1.17 + (1.5 - i) * .14, -.25 + (i - 1.5) * .24 + .25, 0, -.5, q * .28); } }), y + .45);
    k.small(() => plain(k, () => { for (let i = 0; i < 4; i++) k.ball(.5, pal[i + 1], 3 + i * 1.3, y + .7, D / 2 + 3.8 + (i % 2) * .8, .62, 12); })); for (let i = 0; i < 2; i++) person(k, 3 + i * 2.6, D / 2 + 3.85, pal[i], {sit: true, arms: 'fore', y: .6, ry: .2}); bench(k, -3, D / 2 + 3.4, 0, {y: .46, sitters: 2}); parasol(k, 7.4, D / 2 + 3.6, C.orange, 1.6, 2.3, .46); pot(k, -1.9, D / 2 + 1.1, .5); pot(k, 1.9, D / 2 + 1.1, .5);
    k.small(() => { k.in(W / 2 + .4, D / 2 + 3.4, -.5, () => { k.box(1.1, 1.9, .5, C.orange, 0, 0, 0); plain(k, () => { for (let i = 0; i < 12; i++) k.box(.12, .42, .3, pal[i % 7], -.4 + (i % 6) * .16, .4 + (i / 6 | 0) * .7, .14); }); k.gable(1.4, .4, .8, C.dark, 0, 1.9, 0, Math.PI / 2); }, y + .46); }); k.block(0, 0, W * .55);
  },
  youth_center(k, r, s) {
    const W = 15 * s, y = k.ground(0, 0); k.patch(W + 6, 11, '#b9b4aa', 0, 10, 0, .26, 5);
    flatBuilding(k, {w: W, d: 10, h: 6, color: '#8267ad', roof: 'green', floors: 2, glass: true});
    // a mural of waves and dots on the side, a stair with a slide from the roof terrace
    plain(k, () => { for (const q of [-1, 1]) { for (let i = 0; i < 5; i++) k.box(.08, .55, 8.6, pal[i], q * (W / 2 + .08), y + .8 + i * .7, 0, 0, q * (.06 + i * .03)); for (let i = 0; i < 4; i++) k.cyl(.75 - i * .1, .75 - i * .1, .1, ['#fff3d6', pal[i], '#fff3d6', pal[i + 2]][i], q * (W / 2 + .14 + i * .02), y + 4.4, -2.6, 18, 0, 0, Math.PI / 2); } });
    plain(k, () => k.tube([[W * .42, y + 6.6, 4], [W * .42, y + 6.4, 6], [W * .5, y + 4.6, 8.4], [W * .36, y + 2.8, 9.8], [W * .28, y + 1.3, 8.6], [W * .1, y + .7, 9]], .48, C.yellow, 26, 9));
    k.box(W * .5, .16, 3, C.wood2, -W * .2, y + 3.2, 6.6); posts(k, [[-W * .42, 7.9], [0, 7.9]], 3.2, y, .14, C.dark); k.small(() => plain(k, () => { for (let i = 0; i < 3; i++) k.box(1.8, .5, 1.1, pal[i + 2], -W * .38 + i * 2.3, y + .28, 7); }));
    // table tennis, basket, music
    k.in(-W * .3, 12, .2, () => k.small(() => { plain(k, () => { k.box(2.7, .06, 1.5, '#2f6f8f', 0, .76, 0); k.box(.03, .16, 1.6, C.white, 0, .82, 0); k.box(2.74, .065, .05, C.white, 0, .762, 0); }); posts(k, [[-1, -.5], [1, -.5], [-1, .5], [1, .5]], .76, 0, .08, C.dark); for (const q of [-1, 1]) k.in(q * 2.1, 0, -q * Math.PI / 2, () => human(k, {shirt: q > 0 ? C.orange : C.green, h: q * 9 + 20, arms: 'fore'}), 0); }), y + .28);
    k.in(W * .5, 13, -2.2, () => { plain(k, () => { k.pipe(.08, .08, 3.4, C.metalDark, 0, 0, 0, 7); k.box(1.5, 1, .06, C.white, 0, 3, .35); k.ring(.24, .025, C.orange, 0, 3.15, .68, 12); }); }, y + .28); person(k, W * .34, 12, C.blue, {arms: 'up', ry: 1}); person(k, -1, 9.4, C.red, {sit: true, y: .24}); person(k, W * .1, 10.4, C.pink, {arms: 'wave'}); lamp(k, W * .56, 7.4);
  },
  community_center(k, r, s) {
    const y = k.ground(0, 0), W = 22 * s;
    flatBuilding(k, {w: W, d: 13, h: 5.4, color: C.wood, roof: 'none', floors: 2, glass: true, louvers: true, door: false}); const a = k.roof(13, 5, W, C.roofRed, 0, y + 5.4, 0, {ry: Math.PI / 2, over: 1.1, end: 1.3});
    for (const q of [-1, 1]) for (let i = 0; i < 2; i++) k.solarPanel(W * .4, 2.4, q * W * .23, y + 6.4 + i * 2.05 + .3, 5.2 - i * 2.7, 0, a);
    k.box(2.6, 2.6, .3, C.dark, 0, y + .1, 6.6); for (const q of [-1, 1]) k.box(1.15, 2.4, .2, C.glassLight, q * .6, y + .15, 6.7);
    k.patch(20, 10, C.paving, 0, 11.6, 0, .28, 4); k.box(14, .2, 5.6, C.wood2, 0, y + 3.3, 9.6); posts(k, [-6.6, -2.2, 2.2, 6.6].map(x => [x, 12]), 3.3, y); for (let i = 0; i < 3; i++) bulbs(k, -6.6 + i * 4.4, y + 3.2, 12, -2.2 + i * 4.4, y + 3.2, 12, 8, .35);
    table(k, -4, 10, {long: 4.6, people: 6}); table(k, 4, 10, {long: 4.6, people: 5}); person(k, 0, 13.6, C.orange, {arms: 'wave'}); person(k, 1, 14, C.blue, {kid: true}); pot(k, -8, 12.6, .7); pot(k, 8, 12.6, .7); lamp(k, -9, 14.6); lamp(k, 9, 14.6);
  },
  health_center(k, r, s) {
    const W = 19 * s, top = flatBuilding(k, {w: W, d: 12, h: 9.2, color: '#f6f4ee', roof: 'mixed', floors: 3, glass: true}), y = k.ground(0, 0);
    k.patch(W + 4, 9, C.paving, 0, 10.4, 0, .26, 5); k.loaf(8, .5, 4, .22, '#f1f4f2', 0, y + 3.1, 8); posts(k, [[-3.5, 9.6], [3.5, 9.6]], 3.1, y, .18, C.metalDark);
    plain(k, () => k.box(3.6, 3.6, .2, '#f7fbf6', -W * .28, top - 4.8, 6.3)); light(k, () => { k.box(.8, 2.6, .12, '#3fa06a', -W * .28, top - 4.3, 6.42); k.box(2.6, .8, .12, '#3fa06a', -W * .28, top - 3.4, 6.42); });
    van(k, W * .36, 11, '#f5f3ec', Math.PI / 2, {cross: true}); for (let i = 0; i < 3; i++) bed(k, -W * .42 + i * 2.6, 13, 2, 1.1, ['flower', 'carrot', 'salad'][i]); bench(k, -4.4, 9.6, 0, {sitters: 2}); person(k, .4, 11.4, '#e9f2f0', {arms: 'fore'}); person(k, 1.6, 11.8, C.purple); k.tree(-W * .5, 10, 'leaf', .8);
  },
  cafe(k, r, s) {
    alpineHouse(k, r, {w: 8.5, d: 9.5, floors: 1, solar: true, wall: '#f4d9b8'}); const y = k.ground(0, 5.5);
    k.patch(13, 8, C.paving, 0, 8.6, 0, .28, 5); awning(k, 7.6, 2, C.red, 0, y + 3, 4.85);
    for (let i = 0; i < 4; i++) { const x = -4.4 + (i % 2) * 8.6 - (i / 2 | 0) * .6, z = 8 + (i / 2 | 0) * 3; parasol(k, x, z, [C.red, C.yellow, C.blue, C.green][i], 1.75); table(k, x, z, {people: 1 + i % 3}); }
    plain(k, () => { k.cone(.35, 1.1, '#dba65a', 5.4, y + 1.2, 5.6, 10); k.in(5.4, 5.6, 0, () => { k.add(new THREE.ConeGeometry(.36, 1.1, 10), '#dba65a', Kit.m(0, 1.2, 0, 0, Math.PI)); for (const [c, h] of [['#f3a6b8', 1.95], ['#f8efd8', 2.4], ['#8c5a3c', 2.8]]) k.ball(.42 - (h - 1.95) * .12, c, 0, h, 0, .9, 12); }, y); });
    person(k, .2, 7.2, '#f4efe4', {arms: 'fore', h: 12}); person(k, 1.6, 9.8, C.orange, {kid: true}); pot(k, -5.8, 6, .6); pot(k, 6.2, 8, .5); k.small(() => k.in(-1.8, 11.6, .3, () => { k.box(.7, 1, .06, C.wood2, 0, 0, .15, 0, -.2); plain(k, () => k.box(.58, .8, .02, '#33413a', 0, .1, .2, 0, -.2)); }, y + .28)); lamp(k, 6.6, 11.8);
  },
  repair_cafe(k, r, s) {
    alpineHouse(k, r, {w: 9, d: 9.5, floors: 1, wood: true, solar: true}); const y = k.ground(0, 5.8);
    k.patch(12, 7, C.paving, 0, 8, 0, .28, 4); awning(k, 8, 2.2, C.orange, 0, y + 3, 4.85);
    // a big cog wheel over the door
    plain(k, () => { const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, q = i % 4 < 2 ? 1.15 : .88; pts.push([Math.cos(a) * q, Math.sin(a) * q]); } k.plate(pts, .2, '#e0912f', 0, y + 4.4, 5.5, 0, 0, [ringOf(14, .42)]); });
    for (const q of [-1, 1]) k.in(q * 3.2, 7.4, 0, () => { k.box(2.3, .1, .9, C.woodLight, 0, .85, 0); posts(k, [[-1, -.3], [1, -.3], [-1, .3], [1, .3]], .85, 0, .1); k.small(() => plain(k, () => { k.box(.5, .36, .4, q > 0 ? C.blue : '#d9d3c4', -.5, .95, 0); k.cyl(.16, .2, .4, C.red, .3, .95, .1, 10); k.box(.4, .05, .08, C.metalDark, .75, .96, -.1, .5); k.box(.9, .32, .4, C.red, .1, .1, 0); })); k.in(-.1, -.85, 0, () => k.small(() => human(k, {shirt: q > 0 ? '#4d7690' : C.green, h: q * 7 + 30, arms: 'fore'})), 0); k.in(.5, 1.05, Math.PI, () => k.small(() => human(k, {shirt: pal[q + 3], h: q * 5 + 21})), 0); }, y + .28);
    bike(k, 0, 9.4, C.red, 1.4, {y: .75}); k.small(() => plain(k, () => { k.pipe(.05, .05, 1.2, C.metalDark, 0, y + .28, 9.5, 6); k.box(.7, .05, .5, C.metalDark, 0, y + .28, 9.5); })); person(k, 1.4, 9.6, C.yellow, {arms: 'fore', ry: -1.5}); sign(k, -5.6, 9.8, C.orange, .4);
  },
  makerspace(k, r, s) {
    const y = k.ground(0, 0), W = 17 * s; flatBuilding(k, {w: W, d: 12, h: 5.2, color: '#d9dedd', roof: 'none', floors: 1, glass: true}); sawtooth(k, W + .2, 12.2, y + 5.2, 4);
    k.patch(W + 2, 8, '#c4c1b9', 0, 10, 0, .26, 4);
    // the first rocket of the makers, cog wheels, a workbench
    k.in(W * .36, 9.6, 0, () => plain(k, () => { k.cyl(1.2, 1.3, .3, C.metalDark, 0, 0, 0, 14); k.lathe([[.3, .9], [.62, 1.2], [.68, 2.6], [.5, 3.7], [.2, 4.4], [0, 4.7]], '#f4f1e9', 0, 0, 0, 16); k.cone(.4, 1.0, C.red, 0, 3.75, 0, 16); for (let i = 0; i < 3; i++) k.in(0, 0, i * TAU / 3, () => k.profile([[.5, .4], [1.15, .3], [1.1, 1.0], [.6, 1.9]], .1, C.red, 0, 0, 0), 0); k.ring(.26, .06, C.metalDark, 0, 2.9, .62, 14, 0); k.as(KIND.glass, () => k.cyl(.24, .24, .06, C.glassLight, 0, 2.87, .62, 14, 0, Math.PI / 2)); }), y + .28);
    k.in(-W * .2, 9.4, .1, () => { k.box(3, .1, 1.1, C.woodLight, 0, .85, 0); posts(k, [[-1.3, -.4], [1.3, -.4], [-1.3, .4], [1.3, .4]], .85, 0, .1); k.small(() => plain(k, () => { k.box(.7, .7, .7, C.dark, -.9, .95, 0); k.box(.5, .4, .5, C.yellow, -.9, 1.02, .12); k.cyl(.3, .3, .12, C.orange, .3, .95, 0, 8); k.box(.5, .3, .35, C.blue, 1, .95, .1); })); }, y + .28);
    person(k, -W * .2, 8.4, C.yellow, {arms: 'fore', ry: 0}); person(k, -W * .1, 10.6, C.green, {arms: 'fore', ry: 3.1}); person(k, W * .22, 10.4, C.purple, {arms: 'up', ry: 1.4, kid: true}); van(k, -W * .46, 12.4, '#e6e2d6', 1.6);
  },
  stage(k, r, s) {
    const y = k.ground(0, 0);
    k.disc(17 * s, C.grass, 0, 1, .22, 36); k.area(8, 7, C.paving, 0, 2, .3, 0, 0);
    // a wooden shell behind the stage, painted like the evening sky
    k.box(13, 1, 7, C.stoneDark, 0, y, -6.5); k.box(13.2, .12, 7.2, C.wood, 0, y + 1, -6.5); for (let i = 0; i < 3; i++) k.box(2.4, .32 * (3 - i), .35, C.wood2, 5, y, -2.8 + i * .35);
    const bands = ['#5b4a8f', '#8d5aa0', '#d0688c', '#ee9a5c', '#f6cd6a']; for (let i = 0; i < 5; i++) { const R = 6.4 + i * .42, d = 1.5; plain(k, () => { k.add(new THREE.CylinderGeometry(R, R, d, 28, 1, true, 0, Math.PI), bands[i], Kit.m(0, y + 1.05, -9.2 + i * 1.25, 0, 0, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(1, -1, 1))); k.add(new THREE.CylinderGeometry(R + .2, R + .2, d, 28, 1, true, 0, Math.PI), C.wood, Kit.m(0, y + 1.05, -9.2 + i * 1.25).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2))); }); k.ring(R + .1, .14, C.woodLight, 0, y + 1.05, -9.2 + i * 1.25 + d / 2, 28, 0, 0, Math.PI, 5); }
    plain(k, () => k.add(new THREE.CircleGeometry(6.4, 28, 0, Math.PI), '#4a3d78', Kit.m(0, y + 1.05, -9.6))); light(k, () => { for (let i = 0; i < 16; i++) { const a = .3 + i * .17, q = 2.2 + (i * 7 % 5) * .8; k.ball(.09, '#ffe9b0', Math.cos(a) * q, y + 1.2 + Math.sin(a) * q, -9.5, 1, 5); } });
    // spotlights, loudspeakers, band
    k.small(() => { for (const q of [-1, 1]) { plain(k, () => { k.box(1.1, 2.4, .9, '#2c2f33', q * 7.4, y + .3, -4); for (let i = 0; i < 2; i++) k.cyl(.36, .36, .05, '#4d5257', q * 7.4, y + 1 + i * 1.0, -3.54, 12, 0, Math.PI / 2); }); for (let i = 0; i < 3; i++) light(k, () => k.cyl(.2, .14, .3, pal[i], q * (1.6 + i * 1.8), y + 6.6 - i * .9, -3.4, 8, 0, .6)); }
      const on = (x, z, o, f) => k.in(x, z, 0, () => { human(k, o); f && plain(k, f); }, y + 1.12);
      on(0, -5, {shirt: C.red, h: 8, arms: 'fore'}, () => { k.pipe(.02, .02, 1.45, C.dark, 0, 0, .45, 5); k.ball(.07, C.dark, 0, 1.5, .42, 1, 6); }); on(-3, -5.8, {shirt: C.blue, h: 19, arms: 'fore'}, () => { k.ball(.26, '#c9803a', -.1, .95, .25, 1, 9); k.ball(.19, '#c9803a', .16, 1.05, .25, 1, 9); k.box(.9, .06, .05, C.dark, .6, 1.2, .25, 0, 0, .3); }); on(3, -5.6, {shirt: C.yellow, h: 27, arms: 'fore'}, () => { k.box(1.3, .1, .35, '#22262b', 0, .95, .5); k.box(1.2, .03, .2, C.white, 0, 1.05, .55); }); on(.4, -8, {shirt: C.green, h: 33, sit: true, arms: 'fore'}, () => { k.cyl(.45, .45, .5, C.red, 0, .1, .75, 14, 0, Math.PI / 2); for (const q of [-1, 1]) { k.cyl(.24, .24, .25, '#f0eadd', q * .45, .6, .6, 10); k.cyl(.3, .3, .02, C.yellow, q * .75, 1.2, .7, 12); } }); });
    // steps in a half circle, some of them planted
    for (let i = 0; i < 4; i++) { const a0 = -.95, R = 9.5 + i * 1.9, sh = new THREE.Shape(); sh.absarc(0, 0, R + 1.2, a0 + Math.PI / 2, Math.PI / 2 - a0, false); sh.absarc(0, 0, R, Math.PI / 2 - a0, a0 + Math.PI / 2, true); const g = new THREE.ExtrudeGeometry(sh, {depth: .5 + i * .42, bevelEnabled: false, curveSegments: 18}); g.rotateX(Math.PI / 2); g.translate(0, .5 + i * .42, 0); k.add(g, i % 2 ? C.woodLight : C.paving2, Kit.m(0, y + .2, 0)); }
    for (let i = 0; i < 17; i++) { const row = i % 4, a = Math.PI / 2 + ((i * .618) % 1 - .5) * 1.7, R = 10.1 + row * 1.9, x = Math.cos(a) * R, z = Math.sin(a) * R; person(k, x, z, pal[i % 7], {sit: true, ry: Math.atan2(-x, -z - 5), y: .7 + row * .42 - .42 + (y - k.ground(x, z)), arms: i % 5 === 0 ? 'up' : 'down'}); }
    for (const q of [-1, 1]) { k.tree(q * 14.5, -5, 'leaf', 1.1); lamp(k, q * 9.6, 2); } person(k, -2, 2.4, C.pink, {kid: true, arms: 'up', ry: 3.1}); person(k, 1.8, 3, C.orange, {kid: true, arms: 'up', ry: 2.8});
  },
  // where a strategy is told but nothing is built: a small wooden stage with a speech bubble on a post
  voice(k) {
    const y = k.ground(0, 0); k.cyl(2.3, 2.45, .34, C.woodLight, 0, y, 0, 20); k.cyl(2.45, 2.55, .16, C.wood2, 0, y - .04, 0, 20);
    k.pipe(.07, .08, 3.1, C.wood2, -1.35, y + .3, -1.1, 7); k.loaf(2.1, 1.25, .16, .3, '#ffffff', -1.35, y + 2.7, -1.0); k.plate([[-.3, 0], [.28, 0], [.34, -.5]], .1, '#ffffff', -1.0, y + 2.74, -.98);
    for (let i = 0; i < 3; i++) k.ball(.13, C.green, -1.85 + i * .5, y + 3.32, -.88, 1, 10);
  },
  landmark(k, r, s, p) {
    const y = k.ground(0, 0), name = (p?.name || '').toLowerCase();
    if (/burg|schloss|castel|castle|turm|tower|torre|ruin/.test(name)) {
      const merl = (x, z, w, d, h) => { for (let i = 0; i < Math.round(w / 2); i++) for (const q of [-1, 1]) k.box(1, 1.1, .7, C.stone, x - w / 2 + 1 + i * 2, h, z + q * (d / 2 - .35)); for (let i = 0; i < Math.round(d / 2); i++) for (const q of [-1, 1]) k.box(.7, 1.1, 1, C.stone, x + q * (w / 2 - .35), h, z - d / 2 + 1 + i * 2); };
      k.box(9.5, 19, 9.5, C.stone, 0, y - 1, 0); k.box(10.3, 1, 10.3, C.stoneDark, 0, y + 17.6, 0); merl(0, 0, 10.3, 10.3, y + 18.6); k.hip(8, 4.6, 8, C.roofRed, 0, y + 18.6, 0, 0, 3.2);
      for (const [x, z, w, d] of [[0, 11, 24, 1.6], [-11.2, 1.6, 1.6, 19], [11.2, 1.6, 1.6, 19]]) { k.box(w, 7, d, C.stone, x, y - 1, z); } merl(0, 11, 24, 1.6, y + 6); k.box(5, 9, 3, C.stone, 0, y - 1, 11.2); k.gable(5.8, 2.4, 3.8, C.roofRed, 0, y + 8, 11.2, Math.PI / 2); k.box(2.6, 3.8, .3, C.wood2, 0, y, 12.7);
      for (const q of [-1, 1]) { k.cyl(2.5, 2.8, 12, C.stone, q * 11.4, y - 1, 11, 16); k.cyl(2.9, 2.6, .9, C.stoneDark, q * 11.4, y + 11, 11, 16); k.cone(3.2, 5.4, C.roofRed, q * 11.4, y + 11.9, 11, 16); k.win1(.6, 1.5, q * 11.4, y + 7, 13.75, 0, true, false); plain(k, () => { k.pipe(.06, .06, 3, C.dark, q * 11.4, y + 17, 11, 5); k.box(1.6, .9, .04, q > 0 ? C.red : C.white, q * 11.4 + .85, y + 18.8, 11); }); }
      for (let i = 0; i < 3; i++) for (const q of [-1, 1]) k.win1(.9, 1.6, q * 2.2, y + 4 + i * 4.6, 4.8, 0, i > 0); k.block(0, 0, 10); return;
    }
    const wall = '#f5eee0'; // parish church: nave with buttresses, rose window, bell tower with copper spire
    k.box(11, 9.5, 22, wall, 0, y - 1, 2); k.box(11.4, 1.6, 22.4, C.stone, 0, y - 1, 2); k.roof(11, 6.4, 22, C.roof, 0, y + 8.5, 2, {over: .7, end: .3, fill: wall}); k.cyl(4.6, 4.6, 8.4, wall, 0, y - 1, -9, 18); k.cone(5.1, 4.4, C.roof, 0, y + 7.4, -9, 18);
    for (let i = 0; i < 5; i++) for (const q of [-1, 1]) { k.box(.9, 7, .9, C.stone, q * 5.8, y - .5, -6 + i * 4.5); k.sharp(() => k.gable(1, .9, .9, C.stone, q * 5.8, y + 6.5, -6 + i * 4.5)); if (i < 4) { k.win1(1.3, 3.8, q * 5.56, y + 4.4, -3.75 + i * 4.5, q * Math.PI / 2, true, false); } }
    k.plate([[-1.9, 0], [1.9, 0], [1.9, 3], [0, 5], [-1.9, 3]], .5, C.stone, 0, y, 13.05); k.plate([[-1.35, 0], [1.35, 0], [1.35, 2.8], [0, 4.2], [-1.35, 2.8]], .5, C.wood2, 0, y, 13.12); k.ring(1.5, .2, C.stone, 0, y + 7.6, 13.05, 24, 0); k.cyl(1.4, 1.4, .1, C.glass, 0, y + 7.55, 13.05, 20, 0, Math.PI / 2); for (let i = 0; i < 6; i++) k.box(.1, 2.8, .1, C.stone, 0, y + 6.2, 13.12, 0, 0, i * Math.PI / 6);
    k.in(8.2, -7, 0, () => { const t = 6; k.box(t, 24, t, wall, 0, -1, 0); k.box(t + .4, 2, t + .4, C.stone, 0, -1, 0); for (const h of [8, 15.6, 22.6]) k.box(t + .5, .45, t + .5, C.stone, 0, h, 0);
      for (let i = 0; i < 4; i++) k.in(0, 0, i * Math.PI / 2, () => { for (const q of [-1, 1]) { k.plate([[-.7, 0], [.7, 0], [.7, 3], [0, 3.9], [-.7, 3]], .12, C.dark, q * 1.3, 17.2, t / 2 + .02); k.small(() => { for (let j = 0; j < 6; j++) k.box(1.3, .08, .12, C.stone, q * 1.3, 17.5 + j * .5, t / 2 + .06); }); } k.sharp(() => k.gable(t + .5, 4, .5, wall, 0, 23, t / 2)); plain(k, () => { k.cyl(1.35, 1.35, .1, '#f7f1e2', 0, 13.2, t / 2 + .05, 20, 0, Math.PI / 2); k.ring(1.35, .09, '#c79a3a', 0, 13.25, t / 2 + .1, 20, 0); k.box(.1, 1.1, .06, C.dark, 0, 13.2, t / 2 + .14); k.box(.72, .1, .06, C.dark, .34, 13.2, t / 2 + .14); }); }, 0);
      k.sharp(() => k.cone(4.3, 15, C.copper, 0, 23.2, 0, 8, Math.PI / 8)); plain(k, () => { k.ball(.4, '#e3b341', 0, 38.4, 0, 1, 10); k.box(.1, 1.8, .1, '#e3b341', 0, 38.6, 0); k.box(1, .1, .1, '#e3b341', 0, 39.7, 0); }); }, y);
    k.area(9, 5, C.paving, 0, 16.5, .28, 1, .06); person(k, -2, 16.4, C.blue); person(k, -3, 16.2, C.red); bench(k, 4.6, 16, -.3, {sitters: 1}); k.block(0, 0, 12);
  },
  park(k, r, s) {
    const R = 28 * s; k.area(R, R, C.grass, 0, 0, .24, 3, .1, 44);
    const P = R * .62; k.path([[-R * .95, R * .2], [-P, 0], [-P * .4, -P * .5], [P * .3, -P * .2], [P, P * .2], [R * .95, R * .1]], 2.4, C.paving, .32); k.path([[0, R * .96], [-2, P * .7], [P * .1, P * .1], [P * .3, -P * .2]], 2.2, C.paving, .31);
    BUILD.pond(k, r, .42, null, {}, R * .36, -R * .46);
    // pavilion with a round roof
    k.in(-R * .34, R * .36, 0, () => { k.cyl(3.3, 3.5, .35, C.stone, 0, 0, 0, 18); k.cyl(3.1, 3.1, .06, C.wood, 0, .35, 0, 18); for (const [x, z] of ringOf(8, 2.8)) k.pipe(.09, .11, 2.7, C.wood2, x, .35, z, 7); k.lathe([[3.9, 0], [3.5, .5], [1.9, 1.3], [.5, 1.9], [0, 2.6]], C.copper, 0, 3.0, 0, 20); k.cyl(3.9, 3.7, .16, C.wood2, 0, 2.95, 0, 20); light(k, () => k.ball(.2, '#ffe2a6', 0, 2.6, 0, 1, 8)); for (let i = 0; i < 2; i++) k.small(() => k.in(i * 1.6 - .8, .4, i * 1.8 - 1, () => human(k, {shirt: pal[i], h: i * 17 + 2, arms: 'fore'}), .4)); }, k.ground(-R * .34, R * .36) + .2);
    for (let i = 0; i < Math.round(13 * s); i++) { const a = i * 2.4 + .7, d = R * (.62 + (i % 4) * .1), [x, z] = polar(d, a); if (Math.hypot(x - R * .36, z + R * .46) < 9 || Math.hypot(x + R * .34, z - R * .36) < 6) continue; k.tree(x, z, i % 5 === 2 ? 'big' : 'leaf', .85 + r() * .4); }
    // flower beds, picnic, benches, lamps
    for (const [x, z, q] of [[P * .5, P * .55, 3.4], [-P * .65, -P * .62, 2.8]]) { meadow(k, () => k.area(q, q * .7, '#7da653', x, z, .3, q, .2, 18)); blooms(k, 46, inRing(r, x, z, 0, q * .72)); }
    k.small(() => { for (const [x, z, c] of [[P * .15, P * .62, C.red], [-P * .1, -P * .85, C.blue]]) k.in(x, z, x, () => { plain(k, () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) k.box(.5, .03, .5, (i + j) % 2 ? c : '#f7f1e4', (i - 1.5) * .5, 0, (j - 1.5) * .5); }); k.box(.5, .3, .35, C.woodLight, .4, .03, .3); for (let i = 0; i < 3; i++) k.in(...polar(1.15, i * 2.1), 0, () => human(k, {shirt: pal[i + 2], h: i * 23 + x, sit: true, kid: i === 1}), -.42); }, k.ground(x, z) + .28); });
    bench(k, -P * .55, -P * .12, .6, {sitters: 2}); bench(k, P * .55, -P * .3, -.5, {sitters: 1}); bench(k, -1.4, P * .5, 1.6); for (const [x, z] of [[-P * .7, P * .12], [0, -P * .5], [P * .66, P * .14], [1, P * .62]]) lamp(k, x, z);
    for (let i = 0; i < 5; i++) person(k, -P + i * P * .5, [P * .05, -P * .42, -P * .28, 0, P * .2][i], pal[i], {stride: .3, ry: i % 2 ? 1.5 : -1.5}); person(k, P * .75, P * .45, C.orange, {arms: 'up', kid: true}); person(k, P * .9, P * .3, C.green, {arms: 'wave', kid: true}); sign(k, 2, R * .88, C.green);
  },
  forest(k, r, s) {
    k.area(45 * s, 45 * s, '#6b8f4e', 0, 0, .18, 4, .12, 40); scatterTrees(k, r, 60 * s, 47 * s, r() < .5 ? 'pine' : 'mixed', 1.2, 6);
    natural(k, () => { for (let i = 0; i < 9; i++) { const [x, z] = polar(8 + r() * 28, r() * TAU); if (i % 3) k.bar(x, k.ground(x, z) + .4, z, x + 3.4, k.ground(x + 3.4, z + 1) + .4, z + 1, .32, '#7c5c40', 9); else boulders(k, r, 3, () => [x + r() * 2.4, z + r() * 2.4], 1.4); } }); blooms(k, 60, inRing(r, 0, 0, 3, 30), ['#f6f2e8', '#9a6cc2']);
    animal(k, 'deer', 3, 2, .8); animal(k, 'deer', 5, -1.4, 2.2, {s: .75}); animal(k, 'fox', -6, 4, 1.2); bench(k, -2, -4, .4); sign(k, 0, 7, C.green2);
    k.small(() => plain(k, () => { for (let i = 0; i < 14; i++) { const [x, z] = polar(4 + r() * 12, r() * TAU), y = k.ground(x, z) + .15; k.pipe(.05, .06, .22, '#f3ead8', x, y, z, 6); k.half(.15, i % 2 ? '#c8452f' : '#a8794a', x, y + .2, z, .8, 8); } }));
  },
  protection_forest(k, r, s) {
    k.area(55 * s, 55 * s, '#5f8547', 0, 0, .18, 5, .12, 44); scatterTrees(k, r, 58 * s, 58 * s, 'pine', 1.25, 5); scatterTrees(k, r, 22 * s, 56 * s, 'leaf', 1.2, 8); boulders(k, r, 16, inRing(r, 0, 0, 6, 44), 1.8);
    // fences that hold back snow and stones
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 14, z = 16 + (i % 2) * 7, y = k.ground(x, z); for (let q = 0; q < 5; q++) { k.bar(x - 4 + q * 2, y - .3, z, x - 4 + q * 2, y + 2.6, z + .7, .13, C.wood2, 6); k.bar(x - 4 + q * 2, y - .3, z + 2.2, x - 4 + q * 2, y + 2, z + .5, .1, C.wood2, 5); } for (let q = 0; q < 4; q++) k.bar(x - 4.6, y + .4 + q * .6, z + .18 + q * .15, x + 4.6, y + .4 + q * .6, z + .18 + q * .15, .14, C.wood, 6); }
    k.small(() => { for (let i = 0; i < 16; i++) { const [x, z] = polar(4 + r() * 12, r() * TAU), y = k.ground(x, z) + .1; k.lump(.3, '#6fa04a', x, y + .4, z, 1.5, i, 1); k.pipe(.05, .05, .9, C.woodLight, x + .2, y, z, 5); } }); person(k, 1, 3, C.orange, {helmet: C.yellow, arms: 'fore'}); person(k, -2, 4, C.green, {helmet: C.yellow}); animal(k, 'deer', 8, -6, 2);
  },
  orchard(k, r, s) {
    const W = 70 * s, D = 50 * s, nx = Math.floor(10 * s), nz = Math.floor(13 * s), y = k.ground(0, D / 2); k.patch(W, D, '#93c26e', 0, 0, 0, .22, 10);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) k.tree(-W / 2 + 4 + i * 6.5, -D / 2 + 3 + j * 3.6, 'fruit', .8);
    k.small(() => plain(k, () => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -W / 2 + 4 + i * 6.5, z = -D / 2 + 3 + j * 3.6, g = k.ground(x, z); for (let q = 0; q < 4; q++) { const a = q * 1.7 + i + j * 2.1; k.add(new THREE.OctahedronGeometry(.13, 0), (i + j) % 4 ? '#d2412f' : '#e8b53a', Kit.m(x + Math.cos(a) * 1.3, g + 2 + (q % 3) * .42, z + Math.sin(a) * 1.3)); } } }));
    for (let i = 1; i < nx; i += 3) blooms(k, 40, () => [-W / 2 + .75 + i * 6.5 + (r() - .5) * 1.4, (r() - .5) * D * .94]);
    const x0 = -W / 2 + 7.2; for (let i = 0; i < 3; i++) k.small(() => { const z = D / 2 - 5 - i * 1.5, g = k.ground(x0, z) + .25; k.box(1.2, .7, 1.1, C.wood, x0, g, z); plain(k, () => { for (let q = 0; q < 12; q++) k.ball(.14, i % 2 ? '#e8b53a' : '#d2412f', x0 - .4 + (q % 4) * .27, g + .72, z - .32 + (q / 4 | 0) * .3, 1, 6); }); });
    k.small(() => { for (const q of [-.25, .25]) k.bar(x0 + 3.2 + q, k.ground(x0 + 3, 4) + .2, 4.6, x0 + 3.5 + q * .5, k.ground(x0 + 3, 4) + 3, 3.8, .04, C.woodLight, 4); for (let i = 0; i < 6; i++) k.bar(x0 + 2.98 + i * .05, k.ground(x0 + 3, 4) + .6 + i * .4, 4.5 - i * .11, x0 + 3.45 + i * .02, k.ground(x0 + 3, 4) + .6 + i * .4, 4.5 - i * .11, .03, C.woodLight, 4); });
    person(k, x0 + 2, 5, C.red, {arms: 'up', hat: '#d9c08a'}); person(k, x0, D / 2 - 7, C.blue, {arms: 'fore'}); tractor(k, x0 + 13, D / 2 - 6, '#4f8a4a', Math.PI); void y;
  },
  vineyard(k, r, s) {
    const W = 60 * s, D = 46 * s, n = Math.floor(12 * s); k.patch(W, D, '#a3b56c', 0, 0, 0, .22, 10);
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + 3 + i * 4.6, pts = [-.45, -.15, .15, .45].map(t => [x, t * D]); k.hedge(pts, 1.05, 1.25, i % 3 ? '#6b9a41' : '#7da84c', {step: 2.1, lift: .75, seed: i});
      k.small(() => { for (let j = 0; j <= 7; j++) { const z = (j / 7 - .5) * D * .9, g = k.ground(x, z); k.pipe(.06, .07, 2.3, C.wood2, x, g, z, 5); k.bar(x, g + .1, z + 1.6, x + .1, g + 1, z + 1.6, .05, '#5f4630', 5); } plain(k, () => { for (let j = 0; j < 14; j++) { const z = (j / 13 - .5) * D * .86, q = j % 2 ? 1 : -1, g = k.ground(x, z); for (let m = 0; m < 3; m++) k.ball(.13 - m * .03, i % 2 ? '#5a3568' : '#c3c559', x + q * .56, g + 1.15 - m * .15, z, 1, 5); } }); });
    }
    blooms(k, 30, i => [-W / 2 + 3 + (i % n) * 4.6 + .3, D * .47]); const x = -W / 2 + 5.3; person(k, x, 3, C.purple, {arms: 'fore', ry: 1.5, hat: '#d9c08a'}); person(k, x + 4.6, 9, C.orange, {arms: 'fore', ry: -1.5}); k.small(() => { const g = k.ground(x, 5) + .22; k.box(.8, .45, .5, C.red, x, g, 5); plain(k, () => { for (let i = 0; i < 8; i++) k.ball(.12, '#5a3568', x - .28 + (i % 4) * .18, g + .46, 4.9 + (i / 4 | 0) * .2, 1, 5); }); });
  },
  meadow(k, r, s) {
    const R = 36 * s; meadow(k, () => k.area(R, R, '#8dbd62', 0, 0, .22, 6, .14, 44)); blooms(k, 520, inRing(r, 0, 0, 1, R * .8), BLOOM, 1.05); scatterTrees(k, r, 5, R, 'leaf', 1, R * .5);
    // hotel for insects, butterflies, a mown path
    k.path([[-R * .9, 4], [-8, 1], [6, 3], [R * .9, -4]], 1.6, '#a9cd7c', .27);
    k.in(3, -2.4, .2, () => { posts(k, [[-1.3, 0], [1.3, 0]], 2.6, 0, .16); k.box(2.6, 1.9, .5, C.wood, 0, .5, 0); k.roof(2.6, .8, .7, C.roofRed, 0, 2.4, 0, {over: .25, end: .2}); k.small(() => plain(k, () => { for (let i = 0; i < 40; i++) k.cyl(.09, .09, .1, i % 3 ? '#6b4b30' : '#d8b98a', -1.1 + (i % 10) * .245, .75 + (i / 10 | 0) * .42, .26, 7, 0, Math.PI / 2); })); });
    for (let i = 0; i < 16; i++) { const [x, z] = polar(3 + r() * 14, r() * TAU); animal(k, 'butterfly', x, z, r() * 6, {y: 1 + r() * 1.6}); } bench(k, -3, -.6, 0, {sitters: 2}); person(k, 5, 1.6, C.yellow, {kid: true, arms: 'fore', ry: 2.6}); sign(k, -6, 3.2, C.yellow, .2);
  },
  community_garden(k, r, s) {
    k.patch(28 * s, 22 * s, C.grass, 0, 0, 0, .24, 6); k.path([[0, 11 * s], [0, 0], [0, -9]], 1.8, '#cbb98f', .3); k.path([[-12, 0], [12, 0]], 1.6, '#cbb98f', .31); const T = ['tomato', 'salad', 'sunflower', 'carrot', 'pumpkin', 'flower', 'salad', 'tomato', 'flower', 'carrot', 'sunflower', 'pumpkin'];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) bed(k, [-9.4, -4.2, 4.2, 9.4][i], [-6.2, 3.2, 7.4][j], 4, 2.2, T[i * 3 + j]);
    // glass house, shed, scarecrow, rain barrel, fence
    k.in(-9, -2.2, 0, () => { k.box(3.8, 1.9, 2.6, C.glassLight, 0, .1, 0); k.gable(3.8, .9, 2.6, C.glassLight, 0, 2, 0); for (let i = 0; i < 5; i++) for (const q of [-1, 1]) k.box(.07, 1.95, .07, C.white, -1.9 + i * .95, .1, q * 1.32); }); k.in(12.2 * s, -7.4, -.6, () => { k.box(3.6, 2.4, 3, C.wood, 0, 0, 0); k.roof(3.6, 1.2, 3, C.roofRed, 0, 2.4, 0, {over: .4, end: .4}); k.box(.95, 1.9, .1, '#5b87a8', 0, .05, 1.5); }); k.block(12.2 * s, -7.4, 2.6);
    k.small(() => { const g = k.ground(6.8, 0) + .2; k.pipe(.05, .05, 2.2, C.wood2, 6.8, g, -2.4, 5); k.bar(5.9, g + 1.5, -2.4, 7.7, g + 1.5, -2.4, .05, C.wood2, 5); plain(k, () => { k.box(1.1, .75, .25, C.red, 6.8, g + .9, -2.4); k.ball(.24, '#ead0a0', 6.8, g + 1.95, -2.4, 1.1, 10); k.cone(.4, .5, '#c9a25a', 6.8, g + 2.1, -2.4, 10); }); plain(k, () => k.cyl(.5, .45, 1.2, '#4f7fae', 12.4 * s, k.ground(12, -4) + .2, -4.6, 14)); });
    fence(k, [[-14 * s, -11 * s], [14 * s, -11 * s], [14 * s, 11 * s], [1.6, 11 * s]]); fence(k, [[-1.6, 11 * s], [-14 * s, 11 * s], [-14 * s, -11 * s]]); person(k, -4.2, 1.4, C.yellow, {arms: 'fore', ry: 0}); person(k, 4.2, 5.6, C.blue, {arms: 'fore', ry: 0}); person(k, 7, 1.2, C.red, {kid: true, arms: 'fore', ry: .4}); person(k, .4, 4, C.green, {stride: .3}); table(k, 1, -5.6, {people: 3}); parasol(k, 1, -5.6, C.orange); k.tree(-13 * s + 1.6, -8.4, 'fruit', 1.2); animal(k, 'hen', 9.4, -8.6, 1); animal(k, 'hen', 10.2, -9.4, 3);
  },
  farm(k, r, s, p, o) {
    alpineHouse(k, r, {w: 11, d: 13, floors: 2, x: -10, solar: true});
    k.in(9, 0, 0, () => { k.box(14, 3.4, 18, C.stone, 0, -1, 0); k.box(14.4, 4.6, 18.4, C.wood, 0, 2.4, 0); const a = k.roof(14.4, 5.2, 18.4, C.roof, 0, 7, 0, {over: 1.1, end: 1.4}); for (const q of [-1, 1]) k.solarPanel(5.4, 7.4, 4.4, 9.1, q * 4, 0, 0, -a); for (const q of [-1, 1]) k.box(2, 3.6, .16, C.wood2, q * 1.05, .1, 9.28); k.small(() => { for (const q of [-1, 1]) k.box(.16, 4, .08, C.woodLight, q * 1.05, 0, 9.4, 0, 0, q * .46); for (let i = 0; i < 16; i++) k.box(.5, 1.1, .06, C.dark, -6 + i * .8, 4.8, 9.25); }); for (let i = 0; i < 4; i++) k.win1(1.1, .8, 7.05, 1.2, -6.5 + i * 4.3, Math.PI / 2, i % 2 > 0); }); k.block(9, 0, 10.5);
    k.patch(8, 24, '#cdbd98', 0, 6, 0, .24, 6);
    // three fields with rows, a pasture with cows
    [['#8a6a48', '#84b34f', .7], ['#b29a56', '#d8bb4e', 1.1], ['#8a6a48', '#6b9a41', .9]].forEach(([soil, crop, h], i) => { const z0 = 24 + i * 13; natural(k, () => k.patch(27, 11.5, soil, 0, z0, 0, .22, 6)); for (let j = 0; j < 8; j++) k.hedge([[-12.4, z0 - 4.7 + j * 1.35], [0, z0 - 4.7 + j * 1.35], [12.4, z0 - 4.7 + j * 1.35]], .75, h, crop, {step: 2.4, lift: .15, seed: j + i * 3}); });
    k.patch(22, 15, C.grass, 0, -19, 0, .22, 5); fence(k, [[-11, -11.6], [-11, -26.4], [11, -26.4], [11, -11.6], [-11, -11.6]]); for (const [x, z, a] of [[-6, -17, .6], [2, -21, 2.4], [6.5, -16, 4]]) animal(k, 'cow', x, z, a); for (let i = 0; i < 5; i++) animal(k, 'hen', -2 + i * .9, 9 + (i % 2) * 1.2, i * 1.7);
    k.small(() => natural(k, () => { for (let i = 0; i < 4; i++) k.cyl(.75, .75, 1.4, '#d9bd67', 18.2, k.ground(18, 3) + (i > 2 ? 1.4 : .2), 2 + (i % 3) * 1.6 + (i > 2 ? .8 : 0), 14, 0, 0, Math.PI / 2); })); tractor(k, 1, 13, C.red, .3); person(k, -2.4, 11, C.blue, {hat: '#d9c08a', arms: 'fore'}); k.tree(-17, 8, 'big', .9); k.tree(-17.5, -5, 'fruit', 1.1);
  },
  greenhouse(k, r, s) {
    const y = k.ground(0, 0), L = 24 * s, R = 5.2;
    k.box(R * 2 + .4, 1, L + .4, C.stone, 0, y - .4, 0);
    // glass vault: plants shine through below, sky mirrors above
    k.in(0, 0, 0, () => {
      const up = new THREE.Matrix4().makeTranslation(0, .6, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)), Z = [[0, .3, '#8cc474'], [.3, .28, '#a9d79a'], [.58, .3, '#bfe3d2'], [.88, Math.PI - 1.76, C.glassLight], [Math.PI - .88, .3, '#bfe3d2'], [Math.PI - .58, .28, '#a9d79a'], [Math.PI - .3, .3, '#8cc474']];
      k.as(KIND.glass, () => { for (const [t0, tl, c] of Z) k.add(new THREE.CylinderGeometry(R, R, L, tl > 1 ? 12 : 3, 1, true, t0, tl), c, up); });
      for (const q of [-1, 1]) { k.as(KIND.glass, () => k.add(new THREE.CircleGeometry(R, 26, 0, Math.PI), '#c6e6dc', Kit.m(0, .6, q * L / 2, q > 0 ? 0 : Math.PI))); plain(k, () => { k.ring(R, .11, C.white, 0, .6, q * L / 2, 26, 0, 0, Math.PI, 6); for (let i = -2; i <= 2; i++) k.box(.09, Math.sqrt(R * R - (i * 1.75) ** 2), .1, C.white, i * 1.75, .6, q * L / 2); k.box(R * 1.8, .09, .1, C.white, 0, 3, q * L / 2); }); }
      plain(k, () => { const ribs = Math.max(6, Math.round(L / 2.2)); for (let i = 1; i < ribs; i++) k.ring(R + .03, .06, C.white, 0, .6, -L / 2 + i * L / ribs, 26, 0, 0, Math.PI, 5); for (const a of [.35, .8, 1.57, 2.34, 2.79]) k.bar(Math.cos(a) * (R + .03), .6 + Math.sin(a) * R, -L / 2, Math.cos(a) * (R + .03), .6 + Math.sin(a) * R, L / 2, .06, C.white, 5); });
      k.box(2.6, 2.7, .3, C.metalDark, 0, .4, L / 2 + .06); for (const q of [-1, 1]) k.box(1.15, 2.4, .16, C.glassLight, q * .62, .5, L / 2 + .18);
    }, y);
    k.patch(12, 6, C.paving, 0, L / 2 + 3.4, 0, .26, 4); bed(k, -4, L / 2 + 3, 2.6, 1.4, 'tomato'); bed(k, 4, L / 2 + 3, 2.6, 1.4, 'salad'); pot(k, -1.9, L / 2 + 1.2, .5); pot(k, 1.9, L / 2 + 1.2, .5); person(k, 1, L / 2 + 3.4, C.green, {arms: 'fore'}); person(k, -1.6, L / 2 + 4.6, C.orange, {kid: true});
    k.small(() => { for (let i = 0; i < 4; i++) { const x = R + 1.2, z = L / 2 - 2 - i * 1.4, g = k.ground(x, z) + .1; k.box(1, .5, 1.1, C.wood, x, g, z); plain(k, () => { for (let q = 0; q < 8; q++) k.ball(.15, [C.red, '#8fbf4d', C.orange, C.yellow][i], x - .3 + (q % 4) * .2, g + .55, z - .2 + (q / 4 | 0) * .4, .9, 6); }); } }); k.block(0, 0, L * .5);
  },
  vertical_farm(k, r, s) {
    const y = k.ground(0, 0), floors = Math.round(7 * s), fh = 3.3, W = 11.4;
    k.box(W + 1, 1.6, W + 1, C.stone, 0, y - .6, 0); k.box(8, floors * fh, 8, C.glass, 0, y + 1, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(.5, floors * fh + .4, .5, C.wood2, a * 5.1, y + 1, b * 5.1);
    for (let f = 0; f < floors; f++) {
      const fy = y + 1 + f * fh, e = f % 2 ? .5 : 0, a = W / 2 - .1 + e, b = W / 2 - .1 + (.5 - e); k.box(a * 2 + .3, .3, b * 2 + .3, '#efe7d8', 0, fy, 0); const c = ['#7fb04c', '#6b9a41', '#93bd5c', '#5f8f43'][f % 4], c2 = ['#93bd5c', '#a24f74', '#6b9a41', '#c9b04a'][f % 4];
      for (const q of [-1, 1]) { k.box(a * 2, .5, .75, C.wood, 0, fy + .3, q * (b - .3)); k.box(.75, .5, b * 2, C.wood, q * (a - .3), fy + .3, 0); k.in(0, 0, 0, () => { k.hedge([[-a + .3, q * (b - .3)], [a - .3, q * (b - .3)]], .9, .95, q > 0 ? c : c2, {step: 1.5, lift: .7, seed: f + q, level: true}); k.hedge([[q * (a - .3), -b + .6], [q * (a - .3), b - .6]], .9, .95, q > 0 ? c2 : c, {step: 1.5, lift: .7, seed: f * 2 + q, level: true}); }, fy); }
      light(k, () => { for (const q of [-1, 1]) { k.box(7.4, .1, .1, '#ff9ad2', 0, fy + 3.05, q * 4.6); k.box(.1, .1, 7.4, '#ff9ad2', q * 4.6, fy + 3.05, 0); } });
      k.small(() => plain(k, () => { for (let i = 0; i < 9; i++) k.ball(.13, f % 2 ? C.red : C.yellow, (i / 8 - .5) * 9.6, fy + 1.15 + (i % 3) * .22, b + .12, 1, 6); }));
    }
    const t = y + 1 + floors * fh; k.box(W + .9, .4, W + .9, '#efe7d8', 0, t, 0); k.box(9, 2.4, 9, C.glassLight, 0, t + .4, 0); const a = k.roof(9, 2.8, 9, C.glassLight, 0, t + 2.8, 0, {over: .3, end: .3, fill: C.glassLight, thick: .12}); k.solarPanel(4.4, 7.8, 2.5, t + 4.5, 0, 0, 0, -a); k.small(() => { for (let i = 0; i <= 5; i++) for (const q of [-1, 1]) { k.box(.09, 2.4, .09, C.white, -4.5 + i * 1.8, t + .4, q * 4.52); k.box(.09, 2.4, .09, C.white, q * 4.52, t + .4, -4.5 + i * 1.8); } });
    k.box(2.4, 2.8, .4, C.wood2, 0, y + 1, 4.1 + 2); k.box(1.9, 2.4, .2, C.glassLight, 0, y + 1, 6.35); for (let i = 0; i < 3; i++) k.box(3, .3 * (3 - i), .5, C.stone, 0, y + .1, 6.7 + i * .45); person(k, 1.8, 8.4, C.green, {arms: 'fore'}); cargoBike(k, -3, 8.6, C.orange, 1.4); k.small(() => { for (let i = 0; i < 3; i++) { k.box(.9, .5, .7, C.wood, 3.4 + (i % 2), k.ground(3, 8) + .1 + (i > 1 ? .5 : 0), 8); } }); k.block(0, 0, 7.5);
  },
  beehives(k, r, s) {
    meadow(k, () => k.area(10.5, 10.5, '#8dbd62', 0, 0, .24, 8, .14, 30)); blooms(k, 170, inRing(r, 0, 0, 2.6, 9), BLOOM, 1); const y = k.ground(0, 0);
    // hives in all colours on a shelf under one roof
    k.box(9, .16, 1.5, C.wood2, 0, y + .75, 0); posts(k, [[-4.4, -.7], [4.4, -.7], [-4.4, .7], [4.4, .7], [0, -.7], [0, .7]], 3, y, .14); const a = .2; for (const q of [-1, 1]) k.box(9.8, .12, 1.55, q > 0 ? C.roofRed : C.roofRed, 0, y + 3.02, q * .72, 0, q * a);
    for (let i = 0; i < 6; i++) { const x = -3.7 + i * 1.48, c = pal[i]; plain(k, () => { k.box(1.05, .5, .95, c, x, y + .91, 0); k.box(1.05, .48, .95, i % 2 ? '#f6efdf' : c, x, y + 1.43, 0); k.box(1.18, .1, 1.08, C.metal, x, y + 1.91, 0); k.box(.6, .06, .05, C.dark, x, y + 1.0, .49); k.box(.8, .04, .22, C.woodLight, x, y + .92, .58); k.cyl(.17, .17, .02, '#fff7e4', x, y + 1.62, .49, 10, 0, Math.PI / 2); }); }
    k.small(() => { plain(k, () => { for (let i = 0; i < 34; i++) { const [bx, bz] = polar(1 + r() * 5, r() * TAU); k.ball(.055, i % 2 ? '#f0b429' : '#4a3a28', bx, y + .9 + r() * 1.8, bz + 1.4, .8, 5); } });
      for (const [x, z] of [[-6.4, 2.6], [6.2, 3]]) k.in(x, z, 0, () => { k.cyl(.5, .5, .5, C.wood2, 0, 0, 0, 12); natural(k, () => k.lathe([[.55, 0], [.62, .3], [.5, .7], [.25, 1], [0, 1.1]], '#d9b566', 0, .5, 0, 14)); plain(k, () => k.cyl(.12, .12, .06, C.dark, 0, .72, .56, 8, 0, Math.PI / 2)); }, k.ground(x, z) + .2); });
    person(k, -2.4, 2, '#f7f4ea', {arms: 'fore', hat: '#f1e6c8', ry: 3}); person(k, 1.6, 3.4, C.orange, {kid: true, ry: 3.2}); person(k, 2.6, 3.2, C.blue, {kid: true, ry: 3.4}); sign(k, 4.6, 4.4, C.yellow, -.3); k.tree(-8, -4, 'fruit', 1.1); k.tree(7.4, -5, 'fruit', 1.2);
  },
  flower_strip(k, r, s) {
    const L = 60 * s, w = t => Math.sin(t * 7) * 1.6; meadow(k, () => k.path([-.5, -.3, -.1, .1, .3, .5].map(t => [t * L, w(t)]), 5.4, '#86b45c', .26)); blooms(k, Math.round(330 * s), () => { const t = r() - .5; return [t * L * .98, w(t) + (r() - .5) * 4.6]; });
    for (let i = 0; i < 9; i++) animal(k, 'butterfly', (r() - .5) * L * .8, (r() - .5) * 4, r() * 6, {y: 1 + r() * 1.4}); sign(k, L * .2, 3.6, C.pink); bench(k, -L * .1, 4, Math.PI); person(k, 2, 4, C.yellow, {kid: true, ry: 3});
  },
  pond(k, r, s, p, o, x = 0, z = 0) {
    const R = 16 * s, q = 2 + x, at = (a, f, add = 0) => { const e = R * Kit.edge(a, q, .14) * f + add; return [x + Math.cos(a) * e, z + Math.sin(a) * e]; };
    k.area(R + 2, R + 2, '#c9bd97', x, z, .22, q, .14, 40); k.area(R, R, C.water, x, z, .30, q, .14, 40);
    for (let i = 0; i < Math.round(9 + 10 * s); i++) { const a = i * 1.1 + (i % 3) * .2; if (Math.abs(((a % TAU) + TAU) % TAU - 1.57) < .55) continue; reeds(k, ...at(a, .97, (i % 2) * .6), 8, .75 + .3 * s); } boulders(k, r, Math.round(6 + 8 * s), i => at(i * 2.1 + .4, 1, .9), .8 + s * .4);
    // water lilies, ducks, a jetty
    k.small(() => plain(k, () => { for (let i = 0; i < Math.round(6 + 14 * s); i++) { const [lx, lz] = at(2.6 + r() * 2.2, .3 + r() * .5), g = k.ground(x, z) + .36; k.cyl(.36, .36, .03, i % 2 ? '#5f9447' : '#77a953', lx, k.ground(lx, lz) + .33, lz, 9); if (i % 3 === 0) { k.half(.16, '#f7d3de', lx, k.ground(lx, lz) + .36, lz, 1, 7); } void g; } }));
    for (let i = 0; i < 4; i++) { const [dx, dz] = at(i * .5 + .2, .5); animal(k, i ? 'duck' : 'mallard', dx, dz, i * .7 + 1, {y: .32, s: i > 1 ? .6 : 1}); }
    if (s > .6) { const g = k.ground(x, z + R) + .5; k.box(2, .16, 8, C.wood, x, g, z + R - 2.6); posts(k, [[-.9, -6.2], [.9, -6.2], [-.9, -3], [.9, -3], [-.9, 0], [.9, 0]].map(([a, b]) => [x + a, z + R + b]), 1.2, g - .7, .16); person(k, x - .2, z + R - 5.6, C.red, {kid: true, sit: true, ry: Math.PI, y: .2}); person(k, x + .5, z + R - 1.4, C.blue, {y: .65, ry: 3}); k.tree(x - R - 3, z - 3, 'willow', 1.05); k.tree(x + R * .6, z - R - 2, 'willow', .95); bench(k, x + 5, z + R + 2.6, Math.PI, {sitters: 1}); }
  },
  river_restoration(k, r, s) {
    // a smooth meandering side arm: riparian wildflower meadow apron, rounded gravel bars, island & boardwalk
    const arm = [[-9, -33 * s], [-3, -21 * s], [5, -11], [2, 0], [-3, 10], [4, 21 * s], [12, 33 * s]];
    const cv = new THREE.CatmullRomCurve3(arm.map(q => new THREE.Vector3(q[0], 0, q[1])));
    const line = cv.getSpacedPoints(48), smoothArm = cv.getSpacedPoints(28).map(q => [q.x, q.z]);
    const off = (x, z) => Math.min(...line.map(q => Math.hypot(q.x - x, q.z - z)));
    meadow(k, () => k.path(smoothArm, 18.2, '#86b55b', .14));
    natural(k, () => {
      k.path(smoothArm, 13.0, '#c8bfa8', .22);
      for (const [t, sd] of [[.2, 1], [.38, -1], [.62, 1], [.82, -1]]) {
        const q = cv.getPointAt(t);
        k.area(6.6, 5.2, '#d2c9b3', q.x + sd * 6.0, q.z, .26, t * 9, .16, 28);
      }
    });
    k.path(smoothArm, 7.4, C.water, .36);
    natural(k, () => { const q = cv.getPointAt(.68); k.area(1.6, 3.6, '#d8cfba', q.x, q.z, .44, 3, .16, 22); });
    // smooth water-worn river cobbles & riparian bushes softening the gravel-to-meadow transition
    plain(k, () => {
      for (let i = 0; i < 24; i++) {
        const q = cv.getPointAt(r()), sd = r() < .5 ? -1 : 1, rad = (.32 + r() * .48) * 1.35;
        const bx = q.x + sd * (3.5 + r() * 3.4), bz = q.z + (r() - .5) * 1.4;
        k.ball(rad, ['#afa99e', '#9c978d', '#beb7a9'][(r() * 3) | 0], bx, k.ground(bx, bz) + rad * .36, bz, .56, 10);
      }
    });
    for (let i = 0; i < 10; i++) {
      const q = cv.getPointAt((i + .4) / 10), sd = i % 2 ? 1 : -1;
      bush(k, q.x + sd * (6.8 + r() * 2.2), q.z, .65 + r() * .35, i % 3 ? '#6d9d49' : '#7dab54', .14);
    }
    blooms(k, 85, () => { const q = cv.getPointAt(r()), sd = r() < .5 ? -1 : 1; return [q.x + sd * (6.2 + r() * 3.4), q.z + (r() - .5) * 2]; });
    for (let i = 0; i < 16; i++) { const q = cv.getPointAt((i + .5) / 16), sd = i % 2 ? -1 : 1; if (Math.abs(q.z) > 4) reeds(k, q.x + sd * 4.1, q.z, 9, 1.1); }
    scatterTrees(k, r, 13, 34 * s, 'willow', 1, 14); k.trees = k.trees.filter(t => off(t.x, t.z) > 8); natural(k, () => { for (let i = 0; i < 4; i++) { const q = cv.getPointAt(.14 + i * .24), x = q.x + (i % 2 ? 2.6 : -5.6), z = q.z, g = k.ground(x, z) + .4; k.bar(x, g, z, x + 3.4, g + .3, z + 1.2, .3, '#a8937a', 8, .16); k.bar(x + 2, g + .1, z + .7, x + 2.6, g + 1, z + 1.9, .13, '#a8937a', 6, .05); } });
    // a boardwalk to look at the water
    const y = k.ground(0, 0) + 1.1; k.box(14, .16, 2.6, C.wood, 0, y, 0); k.box(5, .16, 5, C.wood, 6.6, y, 0); for (let i = -3; i <= 3; i++) for (const q of [-1.25, 1.25]) k.pipe(.1, .1, 2.4, C.wood2, i * 2.2, y - 2.2, q, 7); for (const q of [-1.25, 1.25]) { k.bar(-7, y + 1.1, q, 4.1, y + 1.1, q, .05, C.wood2, 6); k.bar(-7, y + .6, q, 4.1, y + .6, q, .035, C.wood2, 5); } fence(k, [[4.2, 2.4], [9, 2.4], [9, -2.4], [4.2, -2.4]], {y: 1.2, gap: 1.6}); for (let i = 0; i < 3; i++) k.box(1, .3 * (3 - i), 2.4, C.wood2, -7.4 - i * .8, y - .95, 0);
    person(k, 7.4, 1.4, C.red, {y: 1.28, kid: true, arms: 'wave', ry: .6}); person(k, 7, -.8, C.blue, {y: 1.28}); person(k, -2, .2, C.green, {y: 1.28, stride: .3, ry: 1.5}); animal(k, 'heron', -5.6, 13, .5); animal(k, 'heron', 1, -13.5, 2); for (let i = 0; i < 3; i++) animal(k, 'duck', -1.6 + i * .9, 5.4 + (i % 2) * .7, 1.4, {s: i ? .7 : 1}); person(k, -5, 7.4, C.yellow, {kid: true, arms: 'fore'}); person(k, -6, 8, C.orange, {kid: true, arms: 'fore', ry: 1.4});
  },
  wildlife_bridge(k, r, s) {
    // green arch over the road; the road runs along local x, animals cross along z
    const y = k.ground(0, 0) - .3, R = 15, rise = 8.4, len = 30, t = 1.5, N = 24, deck = z => y + (rise + t) * Math.sqrt(Math.max(0, 1 - (z / (R + t)) ** 2));
    const arc = (a, b) => Array.from({length: N + 1}, (_, i) => { const q = Math.PI * i / N; return [Math.cos(q) * a, Math.sin(q) * b]; });
    k.in(0, 0, Math.PI / 2, () => { // from here on: across the road along x, along the road is z
      const outer = arc(R + t, rise + t), inner = arc(R, rise).reverse(); k.plate([...outer, ...inner], len, (px, py, pz, ny) => ny > .02 ? C.turf : C.stone, 0, 0, 0);
      for (const q of [-1, 1]) { k.plate([...arc(R + t + .5, rise + t + .5), ...inner], .7, C.stone, 0, 0, q * len / 2); k.small(() => { for (let i = 1; i < 26; i++) { const a = Math.PI * i / 26; k.box(1.5, .1, .12, C.stoneDark, Math.cos(a) * (R + .8), Math.sin(a) * (rise + .8), q * (len / 2 + .36), 0, 0, Math.atan2(Math.sin(a) * (rise + .8), Math.cos(a) * (R + .8))); } }); }
    }, y);
    for (const q of [-1, 1]) for (let i = -7; i <= 7; i++) { const z = i * 1.75; k.box(.16, 1.8, 1.76, C.wood, q * (len / 2 - 1), deck(z) - .4, z); if (i % 2) k.box(.3, 2.1, .2, C.wood2, q * (len / 2 - 1), deck(z) - .4, z); }
    for (let i = 0; i < 14; i++) { const x = -11.5 + r() * 23, z = -11 + r() * 22; if (Math.abs(x) < 2.6) continue; k.tree(x, z, r() < .5 ? 'pine' : 'leaf', .62, null, deck(z) - .4 - k.ground(x, z)); } for (let i = 0; i < 16; i++) { const x = -12 + r() * 24, z = -12 + r() * 24; k.lump(.5 + r() * .5, i % 2 ? '#6d9a46' : '#86b05a', x, deck(z) + .1, z, .75, i, 1); }
    const on = (x, z) => deck(z) - k.ground(x, z) + .02; for (const [q, x, z, a, sc] of [['deer', .4, 2.4, 0, 1.15], ['deer', -1.6, -1, .3, 1], ['deer', -.6, 5, -.2, .7], ['fox', 2.2, -4, 3.4, 1.2]]) animal(k, q, x, z, a, {y: on(x, z), s: sc}); k.small(() => { for (let i = 0; i < 60; i++) { const x = -11 + r() * 22, z = -9 + r() * 18, g = deck(z) - .05; natural(k, () => k.cone(.14, .4, '#6fa04a', x, g, z, 3)); plain(k, () => k.cone(.15, .1, BLOOM[i % 6], x, g + .4, z, 5)); } });
  },
  solar_field(k, r, s) {
    const W = 60 * s, D = 40 * s; meadow(k, () => k.patch(W + 6, D + 6, '#93bf6c', 0, 0, 0, .2, 10));
    for (let j = 0; j < Math.round(7 * s); j++) { const z = -D / 2 + 3 + j * 5.6; for (let i = 0; i < 6 * s; i++) { const x = -W / 2 + 5 + i * 9.6, g = k.ground(x, z); k.solarPanel(9.2, 3.2, x, g + 1.55, z, 0, .5); for (const q of [-3, 3]) { k.box(.14, 2.1, .14, C.metalDark, x + q, g, z - .8); k.box(.14, .95, .14, C.metalDark, x + q, g, z + 1); } } }
    for (let i = 0; i < 9; i++) animal(k, 'sheep', (r() - .5) * W * .8, -D / 2 + 5.8 + Math.floor(r() * 6) * 5.6 * .98, r() * 6, {s: i % 4 ? 1 : .65}); blooms(k, 160, () => [(r() - .5) * W * .95, -D / 2 + 5.4 + Math.floor(r() * 6) * 5.6 + r()]); fence(k, [[-W / 2 - 3, D / 2 + 3], [-W / 2 - 3, -D / 2 - 3], [W / 2 + 3, -D / 2 - 3], [W / 2 + 3, D / 2 + 3], [-W / 2 - 3, D / 2 + 3]], {gap: 4});
    k.in(W / 2 - 1, D / 2 + .6, 0, () => { k.box(3, 2.2, 2, '#e4ebe2', 0, 0, 0); k.box(3.3, .16, 2.3, C.metalDark, 0, 2.2, 0); light(k, () => k.box(.5, .5, .06, C.yellow, 0, 1.1, 1.02)); }); person(k, W / 2 - 4, D / 2, C.orange, {helmet: C.yellow, arms: 'fore'}); sign(k, 0, D / 2 + 1.6, C.yellow);
  },
  agri_pv(k, r, s) {
    const W = 56 * s, D = 40 * s, nj = Math.floor(5 * s), ni = Math.floor(5 * s); natural(k, () => k.patch(W, D, '#a08a5c', 0, 0, 0, .2, 10));
    for (let j = 0; j < nj; j++) { const z = -D / 2 + 5 + j * 8; for (let i = 0; i < ni; i++) { const x = -W / 2 + 6 + i * 11, g = k.ground(x, z); for (const q of [-3.4, 3.4]) { k.pipe(.13, .16, 4.7, C.metalDark, x + q, g, z, 7); k.small(() => k.bar(x + q, g + 3.4, z, x + q * .62, g + 4.6, z, .07, C.metalDark, 5)); } k.box(10, .16, .16, C.metalDark, x, g + 4.6, z); k.solarPanel(10, 2.6, x, g + 4.85, z, 0, .32); } }
    const rows = nj * 5, crop = ['#7fb04c', '#94bd58', '#6b9a41', '#a9c35c', '#5f8f43']; for (let i = 0; i < rows; i++) { const z = -D / 2 + 1.6 + i * (D - 3) / rows; k.hedge([[-W / 2 + 1, z], [0, z], [W / 2 - 1, z]], .7, [.45, .8, .6][i % 3], crop[i % 5], {step: 2.8, lift: .15, seed: i}); }
    k.small(() => plain(k, () => { for (let i = 0; i < 120; i++) { const row = Math.floor(r() * rows), x = (r() - .5) * W * .94, z = -D / 2 + 1.6 + row * (D - 3) / rows + .3; k.ball(.12, row % 3 === 1 ? C.red : C.yellow, x, k.ground(x, z) + .5 + r() * .3, z, 1, 5); } })); person(k, -4, D / 2 - 2.4, C.blue, {arms: 'fore', hat: '#d9c08a'}); person(k, 3, D / 2 - 2.4, C.red, {arms: 'fore', ry: 3}); tractor(k, W / 2 - 6, D / 2 + 2, C.green, 1.4); k.small(() => { for (let i = 0; i < 3; i++) k.box(.9, .4, .6, C.wood, -1 + i * 1.1, k.ground(0, D / 2) + .2, D / 2 - .6); });
  },
  wind_turbine(k, r, s, p, o) {
    const y = k.ground(0, 0), H = 72 * s; k.disc(8, '#cbbf9f', 0, 0, .22, 28); k.cyl(3.4, 4.4, 2.2, C.stone, 0, y - 1.6, 0, 24);
    plain(k, () => { k.add(new THREE.CylinderGeometry(1.1, 2.3, H, 24, 1, true), '#f3f5f5', Kit.m(0, y + .4 + H / 2, 0)); k.box(1.1, 2.1, .3, '#5b87a8', 0, y + .7, 2.2); k.loaf(2.9, 3, 7.4, .9, '#eef1f2', 0, y + H - 1.6, -.6, 1.6); for (const h of [.62, .68]) k.cyl(1.5 * (1 - h * .5) + .85, 1.5 * (1 - h * .5) + .88, .9, C.red, 0, y + H * h * 1.35 - 4, 0, 24); }); for (let i = 0; i < 3; i++) k.box(1.6, .25 * (3 - i), .5, C.stone, 0, y + .1, 3.4 + i * .45);
    k.spin.push({x: 0, y: y + H - .1, z: 3.4, r: 34 * s, kind: /blume|flower|fior|girandol/i.test(p?.name || '') ? 'flower' : 'rotor'}); bench(k, 5, 3, -1, {sitters: 2}); sign(k, -4, 4.6, C.blue, .3); k.block(0, 0, 4.5);
  },
  hydro_plant(k, r, s) {
    const y = k.ground(0, 0);
    k.box(13, 2.2, 10, C.stone, 0, y - 1, 0); k.box(12.4, 5, 9.4, '#f1e6d2', 0, y + 1.2, 0); k.roof(9.4, 3.6, 12.4, C.copper, 0, y + 6.2, 0, {ry: Math.PI / 2, over: .8, end: .8, fill: '#f1e6d2'});
    for (let i = 0; i < 4; i++) { const x = -4.5 + i * 3; if (i !== 1 && i !== 2) k.win1(1.7, 3.2, x, y + 3.7, 4.76, 0, true, false); plain(k, () => k.ring(.85, .1, C.stone, x, y + 5.3, 4.8, 14, 0, 0, Math.PI, 5)); k.win1(1.7, 3.2, x, y + 3.7, -4.76, Math.PI, true, false); } k.box(4.4, 3.6, .3, C.dark, 0, y + 1.2, 4.7); for (let i = 0; i < 4; i++) k.box(1, 3.3, .16, C.glassLight, -1.6 + i * 1.07, y + 1.3, 4.86);
    // the channel with a big water screw, turning slowly in the current
    k.box(5, 1, 13, C.stoneDark, 0, y - .55, 11.2); k.box(3.8, .2, 12.8, C.water, 0, y + .32, 11.2); for (const q of [-1, 1]) { k.box(.4, 1.1, 13, C.stone, q * 2.3, y + .2, 11.2); k.small(() => { for (let i = 0; i < 7; i++) k.pipe(.05, .05, 1, C.metalDark, q * 2.3, y + 1.3, 5.2 + i * 2, 5); k.bar(q * 2.3, y + 2.3, 5, q * 2.3, y + 2.3, 17.6, .05, C.metalDark, 5); }); }
    k.in(-9.4, 2, 0, () => { k.box(3.4, 1, 13, C.stoneDark, 0, -.7, 0); k.box(2.6, .16, 12.8, C.water, 0, .24, 0); const a = new THREE.Vector3(0, 3.4, -5), b = new THREE.Vector3(0, .5, 5), L = a.distanceTo(b); plain(k, () => { k.bar(0, 3.4, -5, 0, .5, 5, .28, C.blue, 10); for (let i = 0; i < 44; i++) { const t = i / 43, p0 = a.clone().lerp(b, t), w = i * .62, tilt = Math.atan2(2.9, 10); k.add(new THREE.BoxGeometry(1.05, .07, .42), i % 2 ? '#6ea3d6' : '#5b8fc6', new THREE.Matrix4().makeTranslation(p0.x, p0.y, p0.z).multiply(new THREE.Matrix4().makeRotationX(tilt)).multiply(new THREE.Matrix4().makeRotationZ(w)).multiply(new THREE.Matrix4().makeTranslation(.72, 0, 0))); } void L; }); for (const q of [-1, 1]) k.box(.3, 3.8, .4, C.stone, q * 1.5, -.2, -5); k.box(3.3, .4, .5, C.stone, 0, 3.4, -5.2); }, y);
    // fish ladder: pools like steps, beside the house
    for (let i = 0; i < 7; i++) { const x = 9, z = -7 + i * 2.7, g = k.ground(x, z), up = (6 - i) * .34; k.box(3.4, .9 + up, 2.72, C.stone, x, g - .4, z); k.box(2.5, .1, 2.1, C.water, x, g + .5 + up, z); k.small(() => { k.as(KIND.water, () => k.box(1, .3 + .34, .1, '#cfeaf0', x + (i % 2 ? .7 : -.7), g + .2 + up, z + 1.38)); if (i % 2) boulders(k, r, 2, () => [x + 1.5, z + r()], .6); }); }
    plain(k, () => { k.in(9, 12.8, -.4, () => { k.pipe(.07, .07, 1.7, C.wood2, 0, 0, 0, 6); k.loaf(1.1, .55, .16, .2, C.blue, .1, 1.55, 0, 0, 0); k.sharp(() => k.plate([[0, .28], [-.5, .6], [-.5, 0]], .12, C.blue, -.35, 1.52, 0)); k.ball(.06, C.white, .45, 1.9, .1, 1, 6); }); }); const zb = -13, gb = k.ground(0, zb); k.bar(0, gb + .7, zb, 0, y + 2.6, -4.6, .8, C.metalDark, 14); k.box(3.4, 2.4, 2.4, C.stone, 0, gb - .6, zb); person(k, -5.6, 8, C.orange, {helmet: C.yellow, arms: 'fore'}); person(k, 11.8, 6, C.blue, {kid: true, ry: -1.6}); person(k, 11.8, 7, C.red, {ry: -1.6}); k.block(0, 0, 8);
  },
  biomass_heating(k, r, s) {
    const y = k.ground(0, 0), W = 16 * s; flatBuilding(k, {w: W, d: 12, h: 8, color: C.wood, roof: 'solar', floors: 2, louvers: true}); k.patch(W + 12, 10, '#c4bba6', -4, 11, 0, .24, 5);
    k.cyl(1.3, 1.5, 2, C.stone, W / 2 + 2, y - .4, -3, 18); plain(k, () => { k.add(new THREE.CylinderGeometry(.75, 1.0, 17, 18, 1, true), '#d6dadb', Kit.m(W / 2 + 2, y + 10, -3)); for (const h of [10, 14]) k.cyl(.95, .98, .5, C.green, W / 2 + 2, y + h, -3, 18); k.cyl(.9, .78, .7, C.metalDark, W / 2 + 2, y + 18.3, -3, 18); }); natural(k, () => { for (let i = 0; i < 4; i++) k.lump(.7 + i * .35, '#f6f6f3', W / 2 + 2 + i * .8, y + 20 + i * 1.6, -3 + i * .3, .8, i, 1); });
    // open store: logs, wood chips
    k.in(-W / 2 - 7, 0, 0, () => { k.box(8, .2, 11.4, C.roof2, 0, 4.1, 0, 0, 0, .1); posts(k, [[-3.6, -5.2], [-3.6, 5.2], [3.6, -5.2], [3.6, 5.2]], 4, 0, .24); plain(k, () => { for (let i = 0; i < 30; i++) { const row = i < 11 ? 0 : i < 21 ? 1 : 2, j = i - [0, 11, 21][row]; k.cyl(.42, .42, 4.6, i % 3 ? '#a98056' : '#8f6a46', 1, .05 + row * .74, -4.6 + j * .88 + row * .44, 9, 0, 0, Math.PI / 2); k.small(() => k.cyl(.36, .36, .04, '#e3c391', 3.32, .11 + row * .74 + .38, -4.6 + j * .88 + row * .44, 9, 0, 0, Math.PI / 2)); } }); }); natural(k, () => { k.cone(3.2, 2, '#c99f63', -W * .28, y + .15, 11.5, 14); k.cone(2.2, 1.4, '#b98d52', -W * .28 - 2.6, y + .15, 12.6, 12); });
    plain(k, () => { for (const [q, c] of [[-.35, C.red], [.35, C.blue]]) k.tube([[W / 2 - .2, y + 1.6 + q, 3.4], [W / 2 + 2, y + 1.6 + q, 3.4], [W / 2 + 2.6 + q, y + 1.2, 5], [W / 2 + 2.6 + q, y + .4, 9], [W / 2 + 2.6 + q, y - .6, 10.5]], .24, c, 18, 9); }); van(k, W * .28, 11.4, '#dfe6df', -1.2); person(k, -W * .1, 10.6, C.orange, {helmet: C.yellow, arms: 'fore'}); person(k, 1.4, 8.6, C.blue, {helmet: C.white});
  },
  geothermal(k, r, s) {
    const y = k.ground(0, 0); k.patch(17, 9, '#c4bba6', 0, 8.6, 0, .24, 4); flatBuilding(k, {w: 11, d: 8.5, h: 5.2, color: '#f2ebdf', roof: 'green', floors: 1, glass: true});
    plain(k, () => { // pipes from the warm depths
      for (let i = 0; i < 3; i++) { const x = -5 + i * 2.2, c = [C.red, C.orange, C.blue][i]; k.tube([[x, y - .4, 9.4], [x, y + 1.6, 9.4], [x, y + 2.2, 8.8], [x, y + 2.3, 7], [x, y + 2.2, 4.2]], .3, c, 18, 10); for (const [py, pz, rx] of [[.9, 9.4, 0], [2.0, 6.2, Math.PI / 2]]) k.cyl(.42, .42, .16, C.metalDark, x, y + py + .2, pz, 14, 0, rx); k.in(x, 9.4, 0, () => { k.ring(.34, .05, C.red, 0, 1.6, .55, 12, 0); k.bar(0, 1.6, .2, 0, 1.6, .55, .05, C.metalDark, 5); }, y); }
      k.cyl(1.5, 1.5, 3.6, '#e8ece9', 4.4, y + .2, 8.8, 20); k.half(1.5, '#e8ece9', 4.4, y + 3.8, 8.8, .5, 20); for (const h of [1, 2.6]) k.cyl(1.54, 1.54, .16, C.orange, 4.4, y + h, 8.8, 20); k.cyl(.42, .42, .06, C.white, 4.4, y + 2.0, 10.28, 14, 0, Math.PI / 2); k.box(.05, .34, .04, C.red, 4.5, y + 1.95, 10.34, 0, 0, -.7);
    }); natural(k, () => { for (let i = 0; i < 5; i++) k.lump(.35 + i * .22, '#f8f8f5', -2.8 + i * .35, y + 3 + i * .9, 9.4, .8, i, 1); }); person(k, 1.4, 9.6, C.orange, {helmet: C.yellow, arms: 'fore', ry: -1}); person(k, 2.6, 11.6, C.purple, {kid: true}); sign(k, 7.4, 10.6, C.red, -.3);
  },
  battery_storage(k, r, s) {
    k.patch(32, 17, '#c1bfb6', 0, 0, 0, .22, 5);
    for (let i = 0; i < 6; i++) { const x = -9.5 + (i % 3) * 9.5, z = i < 3 ? -3.8 : 3.6, y = k.ground(x, z) + .28; plain(k, () => { k.loaf(2.9, 3.2, 7.6, .3, i % 2 ? '#eef2ec' : '#dfeadf', x, y, z, 0, Math.PI / 2); k.box(7.4, .5, 2.94, '#5f9f6b', x, y + .3, z); for (let j = 0; j < 4; j++) { k.box(1.1, 1.5, .06, '#c9d4ca', x - 2.4 + j * 1.35, y + 1.1, z + 1.46); k.small(() => { for (let q = 0; q < 5; q++) k.box(1, .05, .04, '#8d9a90', x - 2.4 + j * 1.35, y + 1.25 + q * .27, z + 1.5); }); } }); light(k, () => { for (let j = 0; j < 4; j++) k.box(.16, .24, .05, j < 3 ? '#66e07a' : '#f0c04a', x + 2.7 + j * .24, y + 2, z + 1.48); }); k.solarPanel(6.6, 2.3, x, y + 3.4, z, 0, .12); }
    const y = k.ground(0, 7); plain(k, () => { k.sharp(() => k.plate([[.2, 1.6], [-.7, .1], [0, .1], [-.3, -1.4], [.8, .3], [.1, .3]], .2, C.yellow, 13.6, y + 3.1, 7)); k.pipe(.1, .1, 1.9, C.metalDark, 13.6, y, 6.9, 7); }); fence(k, [[-16, 8.4], [-16, -8.4], [16, -8.4], [16, 8.4], [2.4, 8.4]], {h: 1.7, color: C.metalDark, gap: 2.8, rails: 3}); fence(k, [[-2.4, 8.4], [-16, 8.4]], {h: 1.7, color: C.metalDark, gap: 2.8, rails: 3}); person(k, 0, 6.8, C.orange, {helmet: C.yellow, arms: 'fore', ry: 3}); person(k, 1, 9.4, C.blue, {kid: true, ry: 3}); k.hedge([[-15, 9.6], [-4, 9.6]], 1, 1, C.green2); k.block(0, 0, 12);
  },
  // ---------- living together, deciding, AI ----------
  council_circle(k, r, s) {
    const y = k.ground(0, 0), R = 5.6 * s;
    k.disc(R + 6.4, C.grass, 0, 0, .24, 34); k.disc(R + 3.6, C.paving, 0, 0, .32, 34); k.disc(2.1, '#e3c98f', 0, 0, .4, 24);
    k.path([[0, R + 2], [0, R + 7]], 2.6, C.paving, .34);
    // two rings of benches with an opening to the front, the outer one higher
    const arc = (R0, w, h, c, gap, y0) => { const sh = new THREE.Shape(), a0 = Math.PI / 2 + gap, a1 = Math.PI * 2.5 - gap; sh.absarc(0, 0, R0 + w, a0, a1, false); sh.absarc(0, 0, R0, a1, a0, true); const g = new THREE.ExtrudeGeometry(sh, {depth: h, bevelEnabled: false, curveSegments: 40}); g.rotateX(Math.PI / 2); g.translate(0, h, 0); k.add(g, c, Kit.m(0, y0, 0)); };
    arc(R - .1, .7, .42, C.woodLight, .5, y + .3); arc(R - .02, .54, .3, C.wood2, .5, y + .02);
    arc(R + 1.7, .75, .8, C.woodLight, .42, y + .3); arc(R + 2.45, .5, .26, C.stone, .42, y + .3);
    // a ring of timber on posts: a roof without walls, open to everyone
    const top = y + 4.1, legs = 10, P = R + 2.9;
    for (let i = 0; i < legs; i++) { const a = Math.PI / 2 + (i + .5) / legs * TAU, [x, z] = polar(P, a); k.pipe(.13, .17, 4, C.wood2, x, y + .2, z, 8); const [x1, z1] = polar(P - 1.5, a); k.bar(x, top - 1, z, x1, top + .02, z1, .08, C.wood2, 5); }
    for (const [q, t] of [[P, .19], [P - 1.5, .15]]) k.ring(q, t, C.wood, 0, top, 0, 44, Math.PI / 2, 0, TAU, 6);
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, [x, z] = polar(P - .75, a); k.box(1.9, .07, .16, C.woodLight, x, top + .14, z, -a); }
    k.small(() => { for (let i = 0; i < legs; i++) { const a = Math.PI / 2 + (i + .5) / legs * TAU, b = a + TAU / legs, [x, z] = polar(P - 1.5, a), [x2, z2] = polar(P - 1.5, b); bulbs(k, x, top - .1, z, x2, top - .1, z2, 5, .3); } });
    // everybody sits: old, young, in a wheelchair; one stands and talks
    const seat = (q, i, n, o = {}) => { const a = Math.PI / 2 + .62 + i / (n - 1) * (TAU - 1.24), [x, z] = polar(q, a); person(k, x, z, pal[(i * 3 + n) % 7], {sit: true, ry: Math.atan2(-x, -z), h: i * 7 + n, ...o}); };
    for (let i = 0; i < 9; i++) if (i !== 4) seat(R + .22, i, 9, {y: .38 + (y - k.ground(...polar(R + .22, Math.PI / 2 + .62 + i / 8 * (TAU - 1.24)))), kid: i % 3 === 1, arms: i === 6 ? 'up' : 'down'});
    for (let i = 0; i < 12; i++) if (i % 4 !== 2) seat(R + 2.05, i, 12, {y: .8, kid: i % 5 === 0, arms: i === 5 ? 'up' : i === 9 ? 'fore' : 'down'});
    person(k, .5, .5, C.orange, {kid: true, arms: 'fore', y: .4, ry: .4, h: 5}); person(k, -1.3, -.6, C.blue, {arms: 'wave', y: .4, ry: 1.2, h: 22});
    // the chair for those who cannot speak for themselves: animals and the river
    k.in(0, -R - .2, 0, () => { k.box(1.1, .5, .9, C.green, 0, 0, 0); k.box(1.1, 1.5, .16, C.green, 0, .4, -.42); plain(k, () => { k.ball(.2, '#f7f2e4', 0, 1.35, -.3, 1, 10); for (const q of [-1, 1]) { k.bar(q * .08, 1.5, -.3, q * .24, 1.95, -.3, .025, C.wood2, 4); k.bar(q * .17, 1.72, -.3, q * .36, 1.86, -.3, .02, C.wood2, 4); k.ball(.03, C.dark, q * .08, 1.4, -.12, 1, 5); } k.ball(.05, C.dark, 0, 1.28, -.1, .8, 6); }); }, y + .74);
    // ballot box beside the entrance
    k.in(2.5, R + 2.5, -.4, () => { k.box(.8, .9, .8, C.wood2, 0, 0, 0); plain(k, () => { k.box(.7, .62, .7, '#f4f1e8', 0, .9, 0); k.box(.4, .03, .06, C.dark, 0, 1.52, 0); k.box(.26, .34, .03, C.yellow, .02, 1.45, 0, .1); k.box(.4, .26, .02, '#2f8f8b', 0, 1.08, .36); }); }, y + .32); person(k, 3.3, R + 3.2, C.purple, {arms: 'fore', ry: -2.4, h: 14}); person(k, 4.3, R + 4, C.pink, {kid: true, ry: -2.2, h: 9});
    for (const a of [.55, 2.6, 3.75, 5.6]) { const [x, z] = polar(R + 5.6, a); k.tree(x, z, 'leaf', 1.0); } bush(k, -R - 4.6, 3, .8); bush(k, R + 4.7, 2.6, .7, '#7fa653'); k.block(0, 0, R + 1);
  },
  idea_wall(k, r, s) {
    const y = k.ground(0, 0) + .28; k.patch(15 * s, 8.4, C.paving, 0, 1.4, 0, .26, 5);
    const note = ['#ffe071', '#ff9f8a', '#9fdcc2', '#a9cdf2', '#e3b7e8', '#fff3c4'];
    for (let q = -1; q <= 1; q++) k.in(q * 4.1 * s, -.6 + Math.abs(q) * .9, -q * .34, () => {
      const w = 3.9 * s; for (const e of [-1, 1]) k.box(.2, 3.2, .24, C.wood2, e * w / 2, 0, 0); k.box(w, 2.1, .14, '#c99f6b', 0, .8, 0); k.box(w + .2, .12, .3, C.wood2, 0, .72, 0); k.box(w + .2, .12, .3, C.wood2, 0, 2.9, 0);
      k.box(w + .8, .1, .95, C.roof2, 0, 3.24, .28, 0, .32); k.box(w + .8, .1, .7, C.roof2, 0, 3.2, -.38, 0, -.42);
      k.small(() => plain(k, () => { for (let i = 0; i < 26; i++) { const x = -w * .43 + (i % 9) * w * .108, h = .98 + (i / 9 | 0) * .64 + (i * 7 % 3) * .05; k.box(.3, .3 + (i % 4 === 0 ? .12 : 0), .02, note[(i * 5 + q + 7) % 6], x, h, .09, 0, 0, ((i * 13) % 7 - 3) * .035); k.box(.17, .025, .012, '#6b6355', x, h + .19, .105); k.box(.13, .025, .012, '#6b6355', x - .02, h + .12, .105); if (i % 3 === 0) for (let j = 0; j < 2 + i % 3; j++) k.cyl(.03, .03, .02, '#2f8f8b', x - .09 + j * .08, h + .03, .11, 7, 0, Math.PI / 2); } }));
    }, y);
    // table with paper and pens
    k.in(3.9 * s, 3.3, .1, () => { k.box(1.9, .1, .9, C.woodLight, 0, .72, 0); posts(k, [[-.8, -.3], [.8, -.3], [-.8, .3], [.8, .3]], .72, 0, .09); k.small(() => plain(k, () => { for (let i = 0; i < 5; i++) k.box(.28, .02, .28, note[i], -.7 + i * .34, .83, (i % 2) * .2 - .1, i * .5); k.cyl(.09, .09, .2, C.blue, .78, .82, .1, 9); for (let i = 0; i < 4; i++) k.bar(.75 + i * .02, .85, .1, .7 + i * .05, 1.16, .06 + i * .03, .015, pal[i], 4); })); }, y);
    person(k, -1.1, .9, C.red, {arms: 'up', ry: Math.PI, kid: true, h: 6}); person(k, .6, 1, C.green, {arms: 'fore', ry: Math.PI, h: 17}); person(k, -3.9 * s, 1.9, C.blue, {arms: 'fore', ry: 2.7, h: 25}); person(k, 3.7 * s, 2.3, C.orange, {arms: 'fore', kid: true, h: 12}); person(k, 2.3, 3.9, C.purple, {ry: -2.5, h: 30}); bench(k, -2.6, 4.2, Math.PI, {sitters: 2}); pot(k, 6.9 * s, .2, .5); pot(k, -6.9 * s, .1, .5); lamp(k, 6.9 * s, 4.4);
  },
  neighbour_help(k, r, s) {
    alpineHouse(k, r, {w: 11 * s, d: 9.5, floors: 2, x: -1.6, z: -2.4, wood: true, solar: true, wall: '#f6dfc0'}); const y = k.ground(0, 5) + .28;
    k.patch(18 * s, 10, C.paving, 0, 7, 0, .26, 5); awning(k, 6.4, 2.6, '#5fa9cf', -1.6, y + 2.9, 2.35);
    // two hands holding a heart, seen from the street
    k.in(-1.6, 2.5, 0, () => plain(k, () => { const h = []; for (let i = 0; i < 34; i++) { const t = i / 34 * TAU; h.push([.062 * 16 * Math.sin(t) ** 3, .062 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); } k.plate(h, .16, C.red, 0, 5.15, .1); for (const q of [-1, 1]) { k.tube([[q * 1.9, 3.75, .1], [q * 1.45, 3.7, .16], [q * .95, 3.95, .2], [q * .5, 4.0, .2]], .2, q > 0 ? '#c98a63' : '#f0c6a0', 9, 7); for (let i = 0; i < 3; i++) k.tube([[q * .95, 3.95 + i * .05, .2], [q * (.98 - i * .06), 4.3 + i * .1, .24], [q * (.86 - i * .1), 4.52 + i * .12, .24]], .075, q > 0 ? '#c98a63' : '#f0c6a0', 6, 5); } }), k.ground(-1.6, 2.5));
    // the swap shelf: take one, bring one
    k.in(6.6 * s, 4.4, -.5, () => { for (const q of [-1, 1]) k.box(.12, 2.4, .7, C.wood2, q * 1.5, 0, 0); k.box(3.1, 2.4, .08, C.wood, 0, 0, -.32); for (let i = 0; i < 4; i++) k.box(3, .08, .66, C.woodLight, 0, .15 + i * .62, 0); k.box(3.6, .1, 1.2, C.roof2, 0, 2.45, .05, 0, .12);
      k.small(() => plain(k, () => { for (let i = 0; i < 8; i++) k.box(.12, .42, .34, pal[i % 7], -1.2 + i * .15, 1.47, 0); k.ball(.2, C.orange, .55, 1.62, 0, 1, 10); k.loaf(.6, .4, .4, .08, '#7a9fc4', 1.1, 1.47, 0); k.cyl(.17, .13, .3, '#e9e2d2', -1.1, .85, .05, 10); k.cyl(.17, .13, .3, C.blue, -.7, .85, 0, 10); k.box(.7, .34, .4, C.red, .1, .85, 0); k.ball(.17, '#a8744a', .95, 1.0, 0, 1.1, 9); k.ball(.12, '#a8744a', .95, 1.25, .02, 1, 8); for (const q of [-1, 1]) k.ball(.05, '#a8744a', .95 + q * .09, 1.35, .02, 1, 6); k.box(.9, .3, .45, '#d8c49a', -.9, .23, 0); k.box(.7, .4, .45, C.green, .3, .23, 0); k.box(.6, .3, .45, '#d8c49a', 1.1, .23, 0); })); }, y);
    // water for hot days, a board with slips: who needs help today?
    k.in(-7 * s, 4.6, .5, () => { k.box(.14, 2.1, .14, C.wood2, -.9, 0, 0); k.box(.14, 2.1, .14, C.wood2, .9, 0, 0); k.box(1.9, 1.15, .1, '#c99f6b', 0, .85, 0); k.small(() => plain(k, () => { for (let i = 0; i < 10; i++) k.box(.26, .3, .02, ['#fff7e0', '#ffe071', '#a9cdf2'][i % 3], -.7 + (i % 5) * .35, 1.0 + (i / 5 | 0) * .46, .07, 0, 0, (i % 3 - 1) * .07); })); }, y);
    table(k, -1.8, 7.4, {long: 5, people: 6}); parasol(k, -1.8, 9.6, C.yellow, 1.9, 2.6); parasol(k, -4.8, 8.9, C.blue, 1.6, 2.5);
    k.small(() => k.in(2.4, 5.2, .2, () => plain(k, () => { k.cyl(.3, .3, .8, '#dbe7ec', 0, 0, 0, 12); k.cyl(.24, .3, .5, '#9fd4ea', 0, .8, 0, 12); k.box(.08, .08, .16, C.red, 0, .65, .33); }), y));
    // somebody brings the shopping, somebody is walked home
    cargoBike(k, 4.4, 10.2, C.green, 1.9); person(k, 4.9, 6.9, C.pink, {ry: 1.9, arms: 'fore', h: 11}); person(k, 5.6, 7.5, '#8d8aa0', {ry: 1.9, h: 40}); person(k, -6.2, 6.2, C.blue, {ry: 3.6, arms: 'fore', kid: true, h: 4}); bench(k, 1.8, 3.6, 0, {sitters: 2}); pot(k, -7.6 * s, 9.6, .6); pot(k, 7.4 * s, 8.4, .6); k.tree(-8.4 * s, 1, 'leaf', .95); lamp(k, 7.8 * s, 11.4);
  },
  digital_lab(k, r, s) {
    const W = 15 * s, y0 = k.ground(0, 0), top = flatBuilding(k, {w: W, d: 10, h: 6.4, color: '#e6ecf1', roof: 'mixed', floors: 2, glass: true, z: -2}), y = k.ground(0, 6) + .28; k.patch(W + 5, 10, C.paving, 0, 7.6, 0, .26, 5);
    // a net of points and lines around the corner: what AI is made of
    const N = [[-.44, 1.1], [-.3, 3.1], [-.36, 5.2], [-.15, 1.7], [-.1, 4.2], [.07, 5.5], [.1, 2.7], [.26, 4.5], [.29, 1.3], [.43, 3.1], [.42, 5.5]], cols = ['#f6c445', '#ef7d5b', '#57b7c9', '#8f7ad6', '#7dc36b'];
    plain(k, () => { for (const [a, b] of [[0, 1], [1, 2], [0, 3], [1, 3], [1, 4], [2, 4], [3, 6], [4, 6], [4, 5], [5, 7], [6, 7], [6, 8], [7, 9], [8, 9], [7, 10], [9, 10]]) k.bar(N[a][0] * W, y0 + N[a][1], 3.34, N[b][0] * W, y0 + N[b][1], 3.34, .05, '#4b4fa8', 5); }); light(k, () => N.forEach(([a, b], i) => k.ball(.26 + (i % 3) * .06, cols[i % 5], a * W, y0 + b, 3.36, 1, 12)));
    // the big red switch: people decide when it is off
    k.in(0, 7.2, 0, () => { k.cyl(.95, 1.1, .3, C.stone, 0, 0, 0, 20); k.box(.9, 1, .7, '#f3efe4', 0, .3, 0); k.box(1.15, .16, .95, C.yellow, 0, 1.25, 0, 0, .18); plain(k, () => { k.cyl(.36, .38, .12, C.metalDark, 0, 1.4, .02, 18, 0, .18); k.cyl(.29, .31, .2, '#e0382c', 0, 1.47, .02, 18, 0, .18); k.box(.5, .32, .02, '#4b4fa8', 0, .7, .36); }); }, y);
    person(k, .95, 7.1, C.orange, {kid: true, arms: 'fore', ry: -1.6, h: 6}); person(k, -.8, 8.4, C.green, {ry: 2.7, h: 20});
    // a friendly robot being questioned by children
    k.in(-4.7 * s, 7.6, .35, () => { plain(k, () => { k.loaf(1.15, .5, 1.0, .16, '#5d6b78', 0, 0, 0); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) k.cyl(.19, .19, .16, C.dark, q * .62, .02, -.3 + i * .3, 12, 0, 0, Math.PI / 2); k.loaf(1.1, 1.15, .8, .2, '#f2f4f0', 0, .52, 0); k.pipe(.13, .15, .16, C.metalDark, 0, 1.66, 0, 10); k.loaf(.98, .74, .76, .2, '#57b7c9', 0, 1.8, 0); k.loaf(.76, .46, .1, .08, '#22303a', 0, 1.94, .36); k.bar(0, 2.54, 0, 0, 2.86, 0, .03, C.metalDark, 5); for (const q of [-1, 1]) k.tube([[q * .55, 1.42, 0], [q * .92, 1.2, .1], [q * .9, .95, .45], [q * .62, 1.05, .72]], .09, '#5d6b78', 9, 7); k.box(.9, .56, .05, '#f7f3e6', 0, .98, .74, 0, -.25); }); light(k, () => { for (const q of [-1, 1]) k.ball(.085, '#8ff0ff', q * .18, 2.2, .42, 1, 9); k.box(.26, .04, .03, '#8ff0ff', 0, 2.02, .425); k.ball(.08, C.yellow, 0, 2.9, 0, 1, 9); k.ball(.09, '#7dc36b', -.3, 1.45, .4, 1, 8); k.ball(.09, C.yellow, -.08, 1.45, .41, 1, 8); }); }, y);
    person(k, -6.1 * s, 9.2, C.red, {kid: true, arms: 'fore', ry: 2.4, h: 15}); person(k, -4.4 * s, 9.8, C.yellow, {kid: true, arms: 'up', ry: 3.2, h: 3}); person(k, -3.1 * s, 9.1, C.purple, {arms: 'fore', ry: 3.9, h: 27});
    // working table: paper beside the screen
    k.in(4.7 * s, 7.8, -.15, () => { k.box(3, .1, 1.3, C.woodLight, 0, .74, 0); posts(k, [[-1.3, -.5], [1.3, -.5], [-1.3, .5], [1.3, .5]], .74, 0, .1); k.small(() => plain(k, () => { for (const q of [-1, 1]) { k.box(.7, .46, .04, '#2a3440', q * .75, .92, -.1, 0, -.14); k.box(.62, .38, .02, q > 0 ? '#8fd3e6' : '#f6d98a', q * .75, .96, -.07, 0, -.14); k.box(.7, .03, .4, '#c7ced2', q * .75, .84, .2); } k.box(.4, .015, .5, C.white, 0, .84, .1, .2); k.bar(.05, .87, 0, .2, .87, .3, .02, C.red, 4); })); for (const q of [-1, 1]) k.in(q * .8, 1.15, Math.PI, () => k.small(() => human(k, {shirt: pal[q + 2], h: q * 5 + 13, kid: q > 0, arms: 'fore'})), 0); k.in(0, -1.1, 0, () => k.small(() => human(k, {shirt: C.green, h: 31, arms: 'fore'})), 0); }, y);
    parasol(k, 4.7 * s, 6.1, '#8f7ad6', 1.9, 2.7); k.small(() => plain(k, () => { k.pipe(.05, .06, 1.7, C.metalDark, W * .36, top - .1, -3.4, 6); k.half(.5, C.white, W * .36, top + 1.45, -3.4, .7, 14); })); pot(k, -W * .5 - 1.4, 6, .6); pot(k, W * .5 + 1.4, 6, .6); bench(k, 1.2, 11.4, Math.PI, {sitters: 1}); lamp(k, -W * .5 - 1.6, 11.2); k.tree(W * .5 + 1.8, 10.4, 'leaf', .85);
  },
  data_center(k, r, s) {
    const y = k.ground(0, 0), W = 15 * s, D = 11, X = -5.4 * s; k.patch(32 * s, 19, '#c9c6bc', 0, 1.6, 0, .22, 5);
    // the computer hall: racks of small lights behind glass, wooden fins, sun on the roof
    k.box(W, 1, D, C.stoneDark, X, y - .5, 0); k.box(W, 5.2, D, '#39434d', X, y + .4, 0); k.box(W + .1, 3.7, .12, C.glass, X, y + 1, D / 2 + .02); k.box(W + 1.2, .4, D + 1.2, C.wood2, X, y + 5.6, 0); k.box(W + 1, .12, D + 1, '#cfd6d2', X, y + 6, 0);
    const bays = Math.round(W / 1.5); for (let i = 0; i <= bays; i++) k.box(.14, 4.9, .5, C.wood, X - W / 2 + i * W / bays, y + .55, D / 2 + .3);
    k.small(() => light(k, () => { for (let i = 0; i < bays; i++) for (let q = 0; q < 9; q++) { const c = (i * 5 + q * 3) % 7; if (c < 5) k.box(.16 + (c % 3) * .12, .07, .05, ['#66e0a0', '#7fd6ff', '#66e0a0', '#f3c95a', '#7fd6ff'][c], X - W / 2 + (i + .3 + (q % 3) * .2) * W / bays, y + 1.35 + (q / 3 | 0) * 1.05 + (q % 2) * .28, D / 2 + .12); } }));
    for (let i = 0; i < 3; i++) for (let q = 0; q < 2; q++) k.solarPanel(W * .3, 4.1, X - W * .33 + i * W * .33, y + 6.75, -2.6 + q * 5, 0, .2);
    k.box(2, 2.7, .3, C.metalDark, X - W * .32, y + .4, D / 2 + .46); k.box(1.7, 2.4, .1, C.glassLight, X - W * .32, y + .5, D / 2 + .66);
    // warm air goes through red pipes into a glasshouse full of tomatoes
    const gx = 8.6 * s, R = 4.1, L = 10.5; for (const q of [-1, 1]) plain(k, () => k.tube([[X + W / 2 - .3, y + 3.6, q * 1.6], [X + W / 2 + 1.1, y + 3.6, q * 1.6], [X + W / 2 + 1.7, y + 2.6, q * 1.6], [gx - R + .1, y + 1.7, q * 1.6], [gx - R + 1.6, y + 1.5, q * 1.6]], .34, q > 0 ? '#e0563f' : '#ef8a4f', 16, 9));
    k.box(R * 2 + .3, .9, L + .3, C.stone, gx, y - .3, 0);
    k.in(gx, 0, 0, () => { const up = new THREE.Matrix4().makeTranslation(0, .6, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)); k.as(KIND.glass, () => { for (const [t0, tl, c] of [[0, .4, '#8cc474'], [.4, .35, '#bfe3d2'], [.75, Math.PI - 1.5, C.glassLight], [Math.PI - .75, .35, '#bfe3d2'], [Math.PI - .4, .4, '#8cc474']]) k.add(new THREE.CylinderGeometry(R, R, L, tl > 1 ? 12 : 3, 1, true, t0, tl), c, up); for (const q of [-1, 1]) k.add(new THREE.CircleGeometry(R, 22, 0, Math.PI), '#c6e6dc', Kit.m(0, .6, q * L / 2, q > 0 ? 0 : Math.PI)); });
      plain(k, () => { for (let i = 0; i <= 6; i++) k.ring(R + .03, .07, C.white, 0, .6, -L / 2 + i * L / 6, 24, 0, 0, Math.PI, 5); for (const a of [.4, 1, 1.57, 2.14, 2.74]) k.bar(Math.cos(a) * (R + .03), .6 + Math.sin(a) * R, -L / 2, Math.cos(a) * (R + .03), .6 + Math.sin(a) * R, L / 2, .06, C.white, 5); }); k.box(1.9, 2.4, .2, C.metalDark, 0, .5, L / 2 + .05); k.box(1.5, 2.1, .1, C.glassLight, 0, .55, L / 2 + .17); }, y);
    // on the board: how much power it used today
    k.in(1.4, 8.4, .1, () => { k.pipe(.08, .08, 2.6, C.metalDark, 0, 0, 0, 7); k.box(1.9, 1.3, .14, '#f4f1e6', 0, 1.6, .1); plain(k, () => { k.box(.2, .36, .03, '#66b978', -.6, 1.75, .19); k.box(.2, .62, .03, '#66b978', -.25, 1.75, .19); k.box(.2, .5, .03, '#f2c14e', .1, 1.75, .19); k.box(.2, .8, .03, '#66b978', .45, 1.75, .19); k.box(1.6, .03, .03, C.dark, 0, 1.72, .19); }); }, y + .24);
    bed(k, gx - 2.6, 8.4, 2.4, 1.3, 'tomato'); bed(k, gx + 2.6, 8.4, 2.4, 1.3, 'salad'); person(k, gx, 8.8, C.green, {arms: 'fore', h: 8}); person(k, 2.6, 9.6, C.blue, {ry: 3.6, kid: true, h: 17}); person(k, .3, 10, C.orange, {ry: 2.9, arms: 'fore', h: 29}); bike(k, X - 3, 8.6, C.red, 1.4); bike(k, X - 1.8, 8.6, C.yellow, 1.4); k.hedge([[X - W / 2, 10.4], [X + 1, 10.4]], .9, .9, C.green2); k.tree(X - W / 2 - 1.4, 8, 'leaf', .9); k.block(X, 0, W * .55); k.block(gx, 0, 5.5);
  },
  train_station(k, r, s) {
    const y = k.ground(0, 0); k.box(62, 1.1, 5.6, C.stone, 0, y - .3, 6.2); k.box(61.8, .06, 5.4, C.paving, 0, y + .8, 6.2); plain(k, () => k.box(62, .05, .35, '#f5e9a8', 0, y + .86, 8.3));
    // roof like a wing, on forked columns
    plain(k, () => k.profile([[2.7, 4.7], [4.6, 4.45], [6.4, 4.6], [9.4, 5.4], [9.4, 5.58], [6.4, 4.86], [4.6, 4.72], [2.7, 4.95]], 56, '#e9ecea', 0, y, 0)); for (let i = 0; i < 9; i++) { const x = -25.6 + i * 6.4; k.solarPanel(5.4, 2.4, x, y + 5.1, 7.9, 0, -.26); if (i % 2 === 0) { k.pipe(.16, .2, 2.2, C.metalDark, x, y + .85, 6, 9); k.bar(x, y + 3, 6, x, y + 4.6, 4.3, .12, C.metalDark, 7); k.bar(x, y + 3, 6, x, y + 4.9, 8, .12, C.metalDark, 7); } light(k, () => k.box(2.6, .06, .2, '#fff0cc', x, y + 4.45, 5.6)); }
    alpineHouse(k, r, {w: 15, d: 10, floors: 2, z: -6.5, solar: true, roof: C.roofRed, wall: '#f3dcb8'});
    k.in(-9.4, 6, 0, () => { k.pipe(.07, .09, 3, C.dark, 0, 0, 0, 7); plain(k, () => { for (const q of [-1, 1]) { k.cyl(.55, .55, .1, '#fbf7ec', 0, 2.6, q * .12, 18, 0, Math.PI / 2); k.box(.05, .4, .03, C.dark, 0, 2.66, q * .2); k.box(.28, .05, .03, C.dark, .13, 2.64, q * .2); } k.ring(.56, .06, C.dark, 0, 2.65, 0, 18, 0); }); }, y + .85); light(k, () => k.box(2.6, .8, .12, '#3d6f9e', 6, y + 3.6, 5.2)); k.small(() => plain(k, () => { for (let i = 0; i < 3; i++) k.box(1.9, .09, .02, '#ffe7a6', 6, y + 3.75 + i * .2, 5.28); }));
    for (const [x, n] of [[-15, 2], [-4, 1], [12, 2], [20, 0]]) bench(k, x, 5, 0, {y: .86, sitters: n}); for (let i = 0; i < 8; i++) { const x = -21 + i * 5.6; person(k, x, 6.4 + (i % 3) * .5, pal[i % 7], {y: .86, stride: i % 2 * .28, ry: i % 2 ? 1.5 : 0}); if (i % 3 === 0) k.small(() => plain(k, () => { k.loaf(.42, .62, .28, .06, pal[(i + 2) % 7], x + .55, y + .95, 6.5); k.bar(x + .42, y + 1.5, 6.5, x + .42, y + 1.95, 6.5, .02, C.dark, 4); })); } for (let i = 0; i < 6; i++) bike(k, 11 + i * .8, -2.4, pal[i], 0); pot(k, -3, -.6, .6); pot(k, 3, -.6, .6); bin(k, 8.6, 5, C.green2);
  },
  tram_stop(k, r, s) {
    const y = k.ground(0, 0); k.box(20, .55, 3.6, C.stone, 0, y - .15, 0); k.box(19.8, .05, 3.4, C.paving, 0, y + .4, 0); plain(k, () => { k.box(19.8, .04, .3, '#f5e9a8', 0, y + .44, 1.3); });
    shelter(k, 7.6, 2.6, y + .44, -.35); light(k, () => k.box(1.3, .5, .1, '#f2a93c', 2.6, y + 2.75, .75)); k.small(() => plain(k, () => { for (let i = 0; i < 2; i++) k.box(1, .07, .02, C.dark, 2.6, y + 2.86 + i * .18, .81); }));
    k.in(6.4, -.8, 0, () => { plain(k, () => k.loaf(.8, 2.5, .22, .1, '#2f3740', 0, 0, 0)); light(k, () => k.box(.62, 1, .04, '#9fd0ee', 0, 1.15, .13)); plain(k, () => { k.cyl(.3, .3, .05, C.red, 0, 2.75, 0, 14, 0, Math.PI / 2); }); }, y + .44);
    bench(k, -1.2, -.8, 0, {y: .46, sitters: 2}); person(k, 1.4, .4, C.blue, {y: .46}); person(k, -4.6, .3, C.red, {y: .46, stride: .3, ry: 1.5}); person(k, 4.4, .5, C.yellow, {y: .46, kid: true, arms: 'wave'}); person(k, 5, .3, C.purple, {y: .46}); pot(k, -8.6, -.8, .55); pot(k, 8.8, -.8, .55); bin(k, -5.6, -1, C.blue); bike(k, -7, -1.1, C.green, 1.57);
  },
  bus_stop(k, r, s) {
    const y = k.ground(0, 0); k.box(8, .3, 3, C.stone, 0, y - .06, 0); k.box(7.8, .05, 2.8, C.paving, 0, y + .22, 0); shelter(k, 5.6, 2.2, y + .26, -.3); bench(k, -.4, -.7, 0, {y: .28, sitters: 1});
    k.in(3.4, .4, 0, () => { k.pipe(.05, .05, 2.9, C.metalDark, 0, 0, 0, 6); plain(k, () => { k.cyl(.36, .36, .06, '#4a9a63', 0, 2.55, .04, 16, 0, Math.PI / 2); k.box(.36, .5, .05, C.white, 0, 1.6, .05); k.box(.3, .16, .03, C.white, 0, 2.52, .08); }); }, y + .26); person(k, 1.6, .5, C.orange, {y: .28}); person(k, 2.4, .3, C.blue, {y: .28, kid: true}); bin(k, -3.2, -.7, C.blue); pot(k, -3.3, .6, .4);
  },
  cable_car(k, r, s) {
    const y = k.ground(0, 0); k.patch(16, 7, C.paving, 0, 9.4, 0, .26, 4); flatBuilding(k, {w: 13, d: 10, h: 5.6, color: C.wood, roof: 'none', floors: 1, glass: true, louvers: true});
    plain(k, () => k.profile([[-7, 5.9], [-1, 6.3], [4, 7.6], [9, 9.6], [9, 9.95], [4, 8.05], [-1, 6.8], [-7, 6.35]], 15.4, '#e5e8e6', 0, y, 0)); k.box(15.5, .12, 6, C.solar, 0, y + 6.75, -3.9, 0, -.07); for (const q of [-1, 1]) { k.box(.4, 7.6, .4, C.wood2, q * 6.9, y, 7.2); k.bar(q * 6.9, y + 5, 7.2, q * 4, y + 8, 5.6, .16, C.wood2, 6); }
    // the big wheel that pulls the rope, and a cabin with open door
    k.in(0, 6.2, 0, () => plain(k, () => { k.ring(2.7, .2, C.red, 0, 7.1, 0, 30); k.ring(2.35, .1, '#f3efe4', 0, 7.1, 0, 28); for (let i = 0; i < 6; i++) { const [x, z] = polar(2.5, i * TAU / 6); k.bar(0, 7.1, 0, x, 7.1, z, .1, C.red, 6); } k.cyl(.45, .45, 1.6, C.metalDark, 0, 6.4, 0, 14); for (const q of [-1, 1]) k.bar(q * 2.7, 7.1, 0, q * 2.7, 7.6, 7, .035, C.dark, 5); }), y);
    k.in(2.9, 9.6, 0, () => plain(k, () => { k.loaf(2.4, 2.5, 3, .65, C.yellow, 0, .2, 0, .8); k.as(KIND.glass, () => k.loaf(2.44, 1.1, 2.8, .1, C.glass, 0, 1.25, 0, .75)); k.bar(0, 2.6, 0, 0, 7.1, -.2, .08, C.metalDark, 6); }), y + .1); person(k, .6, 10.4, C.red, {ry: 1.4}); person(k, .4, 11.4, C.blue, {kid: true, arms: 'wave', ry: 1.4}); person(k, -3, 10, C.green, {stride: .3, ry: 1.5}); sign(k, -6, 11, C.red, .3); pot(k, -5.6, 7.2, .55); k.block(0, 0, 7.4);
  },
  bike_station(k, r, s) {
    const y = k.ground(0, 0); k.patch(14, 6.6, C.paving, 0, 0, 0, .26, 4);
    plain(k, () => k.profile([[-2.4, 2.75], [0, 2.55], [2.4, 3.05], [2.4, 3.2], [0, 2.72], [-2.4, 2.92]], 12, '#e8e4d8', 0, y + .2, 0)); k.solarPanel(11, 2.1, 0, y + 3.12, 1.2, 0, -.2); k.as(KIND.meadow, () => k.box(11.6, .12, 2, '#8fb86a', 0, y + 3.02, -1.25, 0, .08)); for (const x of [-5, 0, 5]) { k.pipe(.1, .12, 2.7, C.metalDark, x, y + .2, 0, 8); k.bar(x, y + 2, 0, x, y + 2.9, 1.8, .06, C.metalDark, 5); k.bar(x, y + 2, 0, x, y + 2.8, -1.8, .06, C.metalDark, 5); }
    for (let i = 0; i < 9; i++) { const x = -4.9 + i * 1.2; bike(k, x, 1.3, pal[i % 7], 0, {lite: i % 2 > 0}); k.small(() => plain(k, () => k.ring(.36, .03, C.metal, x + .22, y + .35, 1.85, 10, 0, Math.PI / 2, Math.PI, 5))); } for (let i = 0; i < 5; i++) bike(k, -4 + i * 1.3, -1.6, pal[(i + 3) % 7], Math.PI, {lite: true});
    k.in(6.2, -1.6, -.4, () => { plain(k, () => { k.loaf(.5, 1.5, .32, .12, C.orange, 0, 0, 0); k.box(.5, .06, .3, C.metalDark, 0, 1.6, .1); k.bar(.3, .8, .1, .5, .05, .3, .025, C.dark, 5); }); }, y + .28); person(k, 5, 2.8, C.blue, {arms: 'fore', ry: -2}); person(k, -6.2, 2.4, C.pink, {helmet: C.white}); light(k, () => k.box(9, .05, .1, '#fff0cc', 0, y + 2.68, 0)); pot(k, -6.3, -2.2, .45);
  },
  car_sharing(k, r, s) {
    k.patch(22, 14, '#a7a9a8', 0, 0, 0, .24, 5); const y = k.ground(0, 0); plain(k, () => { for (let i = 0; i <= 5; i++) k.box(.12, .03, 5.2, '#f2efe6', -9 + i * 3.6, y + .28, 1.6); });
    k.box(19.4, .16, 6, C.metalDark, 0, y + 3.5, 1.4, 0, .1); k.solarPanel(18.6, 5.6, 0, y + 3.72, 1.4, 0, .1); for (const x of [-9, -3, 3, 9]) { k.box(.2, 3.6, .2, C.metalDark, x, y, -1.2); k.bar(x, y + 2.2, -1.2, x, y + 3.5, .6, .07, C.metalDark, 5); } light(k, () => { for (let i = 0; i < 3; i++) k.box(3, .06, .12, '#fff0cc', -6 + i * 6, y + 3.38, 1.6); });
    for (let i = 0; i < 5; i++) { const x = -7.2 + i * 3.6; if (i !== 3) car(k, x, 1.7, [C.red, C.yellow, '#eef0ee', 0, C.blue][i], 0, {y: .26}); k.in(x + .9, -1.6, 0, () => { plain(k, () => k.loaf(.5, 1.45, .36, .12, '#f3f1ea', 0, 0, 0)); light(k, () => k.box(.3, .3, .05, '#5fd077', 0, .95, .2)); k.small(() => { if (i !== 3) plain(k, () => k.tube([[0, .8, .2], [-.1, .3, .9], [-.4, .5, 1.3], [-.5, .75, 1.7]], .03, C.dark, 10, 5)); }); }, y + .28); }
    person(k, 3.4, 1.4, C.orange, {ry: -1.4}); person(k, 4.4, 5, C.purple, {arms: 'wave'}); sign(k, -10, 5.6, C.green, .4); k.hedge([[-10.4, -5.6], [10.4, -5.6]], 1.1, 1.1, C.green2); k.tree(10.4, -4, 'leaf', .8);
  },
  cargo_bike_hub(k, r, s) {
    const y = k.ground(0, 0); k.patch(14, 8, C.paving, 0, 7, 0, .26, 4); flatBuilding(k, {w: 10.5, d: 7, h: 4, color: '#e39a52', roof: 'green', floors: 1, glass: true, door: false}); k.box(11, .18, 3.2, C.wood2, 0, y + 3.4, 5.2); posts(k, [[-5, 6.5], [5, 6.5]], 3.4, y, .16);
    k.small(() => plain(k, () => { for (let i = 0; i < 16; i++) k.box(.62, .42 + (i % 3) * .1, .55, ['#d9b27c', '#c99b61', C.blue, '#d9b27c', C.green][i % 5], -4.4 + (i % 6) * .74, y + .3 + (i / 6 | 0) * .56, 4.1); })); k.cyl(1.1, 1.1, .16, '#fdf6e6', 3, y + 4.6, 3.5, 20, 0, Math.PI / 2); plain(k, () => { k.box(1, .7, .08, '#e0912f', 3, y + 4.3, 3.62); k.box(.12, .7, .1, '#fdf6e6', 3, y + 4.3, 3.64); });
    cargoBike(k, -4, 7.8, C.red, .25, {rider: false}); cargoBike(k, -1.4, 8.2, C.blue, .1); cargoBike(k, 1.6, 7.6, C.green, -.15, {rider: false}); cargoBike(k, 5, 9, C.orange, 1.1); person(k, .2, 6, C.orange, {arms: 'fore'}); person(k, 3.4, 6.4, C.purple, {arms: 'fore', ry: 2.4}); pot(k, -6, 4.4, .5);
  },
  water_retention(k, r, s) {
    const R = 26 * s; meadow(k, () => k.area(R + 3, R + 3, '#86b45c', 0, 0, .2, 9, .1, 44));
    const P = [[-R * .3, -R * .1, 9, 6, 1], [R * .32, R * .22, 8, 5, 3], [R * .12, -R * .45, 6, 4.4, 5], [-R * .42, R * .46, 5, 3.6, 7]]; for (const [x, z, a, b, q] of P) { natural(k, () => k.area(a * s + 1.4, b * s + 1.4, '#a99f7c', x, z, .27, q, .18, 26)); k.area(a * s, b * s, C.water, x, z, .33, q, .18, 26); for (let i = 0; i < 7; i++) { const t = i * .9 + q; reeds(k, x + Math.cos(t) * a * s * 1.02, z + Math.sin(t) * b * s * 1.02, 8, 1.05); } }
    k.path([[-R * .95, R * .1], [-R * .45, R * .18], [0, .04 * R], [R * .4, -R * .14], [R * .95, -R * .05]], 1.7, C.wood, .62); fence(k, [[-R * .4, R * .24], [0, .04 * R + 1.1], [R * .4, -R * .14 + 1.1]], {y: .5});
    k.small(() => { const g = k.ground(-3, -3); k.pipe(.1, .1, 3, C.white, -3, g, -3, 8); plain(k, () => { for (let i = 0; i < 6; i++) k.box(.24, .22, .24, i % 2 ? C.blue : C.white, -3, g + .3 + i * .44, -3); }); }); scatterTrees(k, r, 7, R + 3, 'willow', .95, R * .82); boulders(k, r, 12, inRing(r, 0, 0, 5, R * .7)); blooms(k, 170, inRing(r, 0, 0, 5, R * .85), ['#f2c14e', '#9a6cc2', '#f6f2e8']); animal(k, 'heron', -R * .3, -R * .1 + 3.6 * s, 1); for (let i = 0; i < 4; i++) animal(k, i ? 'duck' : 'mallard', R * .3 + i * .9, R * .22, 1.2, {y: .36, s: i > 1 ? .6 : 1}); person(k, .6, .04 * R, C.blue, {y: .66}); person(k, 1.8, .02 * R, C.red, {y: .66, kid: true, arms: 'wave'}); sign(k, -R * .7, R * .22, C.blue);
  },
  rain_garden(k, r, s) {
    const R = 11 * s; k.area(R + 1.2, R * .8 + 1.2, C.stone, 0, 0, .2, 4, .2, 34); natural(k, () => k.area(R, R * .8, '#7d6248', 0, 0, .26, 4, .2, 34)); k.area(R * .4, R * .24, C.water, 1, -.5, .32, 2, .3, 20);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, d = R * (.42 + (i % 4) * .12), [x, z] = polar(d, a); k.lump(.6 + (i % 3) * .22, [C.green2, '#7fa653', '#93b45a'][i % 3], x, k.ground(x, z) + .5, z * .8, .8, i, 1); } blooms(k, 150, i => { const a = i * 2.4, d = R * (.4 + .5 * ((i * .37) % 1)); return [Math.cos(a) * d, Math.sin(a) * d * .8]; }); for (let i = 0; i < 9; i++) reeds(k, 1 + Math.cos(i * .7) * R * .42, -.5 + Math.sin(i * .7) * R * .27, 7, .8);
    k.small(() => { for (let i = 0; i < 7; i++) { const x = -R * .8 + i * 1.5; k.cyl(.5, .5, .14, C.stone, x, k.ground(x, 3) + .26, 2.6 + Math.sin(i) * .4, 10); } }); boulders(k, r, 9, i => { const a = i * .7; return [Math.cos(a) * R * .95, Math.sin(a) * R * .76]; }); bench(k, -3, R * .8 + 2, Math.PI, {sitters: 1}); person(k, 3, R * .8 + 1.6, C.green, {arms: 'fore', ry: 3}); person(k, -4.5, 2.6, C.yellow, {kid: true, y: .4}); sign(k, 6, R * .8 + 1.2, C.blue); k.tree(-R * .5, -R * .45, 'willow', .7);
  },
  shade_trees(k, r, s) {
    const R = 20 * s; k.area(R, R, '#83b05f', 0, 0, .22, 7, .1, 36); k.path([[-R * .9, 2], [-5, 0], [5, 1], [R * .9, -3]], 2.2, C.paving, .3); k.disc(4, C.paving, 0, 0, .31, 28);
    for (let i = 0; i < Math.round(8 * s); i++) { const a = i * TAU / Math.round(8 * s) + .35, [x, z] = polar(R * (.52 + (i % 2) * .22), a); k.tree(x, z, 'big', 1.15 + r() * .3); if (i % 2 === 0) k.small(() => { k.ring(1.5, .16, C.wood, x, k.ground(x, z) + .7, z, 18, Math.PI / 2, 0, TAU, 4); for (const [a1, b1] of ringOf(6, 1.5)) k.pipe(.05, .05, .5, C.dark, x + a1, k.ground(x + a1, z + b1) + .2, z + b1, 5); }); }
    // drinking fountain, hammock, benches
    k.in(0, 0, 0, () => { k.lathe([[.55, 0], [.38, .2], [.3, .8], [.65, 1.05], [.66, 1.15], [.5, 1.1], [0, 1.02]], C.stone, 0, 0, 0, 18); k.cyl(.52, .52, .04, C.water, 0, 1.08, 0, 16); jet(k, 0, 1.1, 0, 0, .3, .4, .035); jet(k, 0, 1.1, 0, 3.1, .3, .4, .035); }, k.ground(0, 0) + .3); k.small(() => { const g = k.ground(-6, 5); for (const q of [-1.6, 1.6]) k.pipe(.08, .1, 1.7, C.wood2, -6 + q, g, 5.4, 6); plain(k, () => { for (let i = 0; i < 8; i++) { const a = i / 8, b = (i + 1) / 8, h = t => g + 1.5 - Math.sin(t * Math.PI) * .75; k.add(new THREE.BoxGeometry(.46, .05, 1), i % 2 ? C.orange : '#f7efdc', Kit.m(-7.6 + (a + b) / 2 * 3.2, (h(a) + h(b)) / 2, 5.4, 0, 0, Math.atan2(h(b) - h(a), .4))); } }); k.in(-6, 5.4, 1.57, () => human(k, {shirt: C.blue, h: 5, sit: true}), g + .32); });
    bench(k, 2.9, -2.6, -.8, {sitters: 2}); bench(k, -2.9, -2.6, .8, {sitters: 1}); bench(k, 3.4, 3.4, -2.2); person(k, .9, .9, C.red, {kid: true, arms: 'fore', ry: -2.4}); person(k, 7, 1.4, C.green, {stride: .3, ry: -1.4}); lamp(k, -4.4, 1.8); lamp(k, 4.6, -1.2);
  },
  cooling_fountain(k, r, s) {
    const y = k.ground(0, 0); k.disc(10, C.paving, 0, 0, .28, 36); k.disc(7.6, '#aebcc2', 0, 0, .32, 36); k.disc(7, C.water, 0, 0, .345, 36);
    for (let q = 0; q < 2; q++) for (let i = 0; i < 9 - q * 3; i++) { const a = i / (9 - q * 3) * TAU + q * .3, [x, z] = polar(5.2 - q * 2.7, a), h = 1.9 + (i % 3) * .55 + q * .7; plain(k, () => { k.add(new THREE.ConeGeometry(.09, h, 7, 1, true), '#cfeaf3', Kit.m(x, y + .35 + h / 2, z)); k.add(new THREE.ConeGeometry(.2, h * .34, 7, 1, true), '#e4f5fa', Kit.m(x, y + .35 + h * .17, z)); k.ring(.26, .05, '#f2fbfd', x, y + .37, z, 12, Math.PI / 2, 0, TAU, 4); for (let j = 0; j < 3; j++) k.ball(.1 - j * .02, '#f2fbfd', x + (j - 1) * .1, y + .32 + h - j * .16, z + (j % 2) * .09, .9, 6); }); k.small(() => plain(k, () => { for (let j = 0; j < 5; j++) k.ball(.05, '#f6fdff', x + Math.cos(j * 2.1) * (.25 + j * .05), y + h * (.5 + j * .1), z + Math.sin(j * 2.1) * (.25 + j * .05), 1, 4); })); }
    for (let i = 0; i < 3; i++) { const x = -3.4 + i * 3.4; plain(k, () => k.ring(3.1, .09, pal[i + 1], x * .5, y + .3, x * 1.2, 26, 0, .5, Math.PI, 7)); k.small(() => plain(k, () => { for (let j = 1; j < 12; j++) { const a = j / 12 * Math.PI, c = Math.cos(a) * 3.0, h = Math.sin(a) * 3.0; k.bar(x * .5 + c * Math.cos(.5), y + .3 + h, x * 1.2 - c * Math.sin(.5), x * .5 + c * .9 * Math.cos(.5), y + .3 + h - .5, x * 1.2 - c * .9 * Math.sin(.5), .015, '#e8f8fc', 3); } })); }
    person(k, 1.2, 1, C.yellow, {kid: true, arms: 'up', y: .35}); person(k, -2.2, .6, C.pink, {kid: true, arms: 'wave', y: .35, stride: .3}); person(k, .6, -3, C.blue, {kid: true, arms: 'up', y: .35}); person(k, 3.6, -1.8, C.orange, {kid: true, stride: .4, y: .35}); for (let i = 0; i < 4; i++) { const [x, z] = polar(9, i * TAU / 4 + .7); bench(k, x, z, Math.atan2(-x, -z), {sitters: i % 3}); const [a, b] = polar(9.1, i * TAU / 4 + .1); pot(k, a, b, .55); }
  },
  mudflow_barrier(k, r, s) {
    natural(k, () => k.path([[1, 10], [-1, -2], [2, -16], [-1, -32], [1, -44]], 10, '#b5ab95', .2, {step: 2.4}));
    for (let i = 0; i < 3; i++) { const z = -i * 16, y = k.ground(0, z);
      k.sharp(() => { for (const q of [-1, 1]) k.profile([[-1.6, -1.4], [1.3, -1.4], [.7, 4], [-.7, 4]], 9.4, C.stone, q * 8.4, y, z); k.profile([[-1.6, -1.4], [1.3, -1.4], [1.0, 1.5], [-1.1, 1.5]], 7.6, C.stone, 0, y, z); }); for (const q of [-1, 1]) k.box(9.8, .35, 1.9, C.stoneDark, q * 8.4, y + 4, z);
      for (let j = 0; j < 6; j++) { k.bar(-3 + j * 1.2, y + 1.3, z + .2, -3 + j * 1.2, y + 4.6, z - .2, .16, '#8a5a40', 8); } for (const h of [2.6, 4]) k.bar(-3.9, y + h, z, 3.9, y + h, z, .14, '#8a5a40', 8); boulders(k, r, 13, () => [(r() - .5) * 11, z - 2.2 - r() * 3.6], 2.1); natural(k, () => { for (let j = 0; j < 3; j++) k.bar(-3 + j * 2, y + .8 + j * .3, z - 1.8, 1 + j * 2.2, y + 1.6 + j * .2, z - 3.2, .26, '#8c6d50', 8, .2); }); k.box(3.2, .16, .5, C.water, 0, y + .32, z + 1.6); }
    scatterTrees(k, r, 26, 40, 'pine', 1.2, 17); scatterTrees(k, r, 8, 34, 'leaf', 1, 15); person(k, 7, 4, C.orange, {helmet: C.yellow, arms: 'fore'}); person(k, 8.4, 4.4, C.blue, {helmet: C.white}); sign(k, -8, 5, C.red, .2);
  },
  playground(k, r, s, p, o, x0 = 0, z0 = 0) {
    k.in(x0, z0, 0, () => {
      const S = .62 + s * .38, big = s > .7; k.area(11 * s + 1.8, 10 * s + 1.8, C.sand, 0, 0, .27, 3, .1, 34); plain(k, () => { k.area(4 * S, 3 * S, '#d98a5e', -5.4 * S, 1 * S, .33, 6, .14, 22); k.area(3.6 * S, 3.4 * S, '#6fa9b8', 4 * S, 3.6 * S, .33, 8, .14, 22); }); const y = .3;
      // climbing castle: two towers, bridge, winding slide, net
      k.in(2.8 * S, -3 * S, 0, () => {
        for (const [x, h, c] of [[-2, 2, C.roofRed], [2.4, 2.8, '#4f8aa8']]) { posts(k, [[x - .85, -.85], [x + .85, -.85], [x - .85, .85], [x + .85, .85]], h + 2, y, .16); k.box(2, .14, 2, C.woodLight, x, y + h, 0); k.box(2, .8, .07, x > 0 ? C.yellow : C.orange, x, y + h + .14, -.9); k.sharp(() => k.cone(1.7, 1.5, c, x, y + h + 2, 0, 4, Math.PI / 4)); }
        for (let i = 0; i < 6; i++) k.box(.36, .08, 1, C.wood, -.85 + i * .44, y + 2.05 + i * .13 - Math.sin(i / 5 * Math.PI) * .2, 0); plain(k, () => { for (const q of [-.5, .5]) k.tube([[-1, y + 2.9, q], [.2, y + 2.85, q], [1.4, y + 3.6, q]], .035, C.dark, 8, 4); });
        plain(k, () => { k.tube([[2.4, y + 3.1, .9], [2.5, y + 2.9, 2.0], [3.9, y + 2.2, 3.1], [5.0, y + 1.6, 1.9], [4.4, y + 1.0, .6], [3.9, y + .55, 1.6], [3.9, y + .4, 2.8]], .45, C.red, 30, 10); k.box(.9, .06, 2.7, C.yellow, -2, y + 1.0, 2.0, 0, .75); for (const q of [-.46, .46]) k.box(.06, .22, 2.7, C.blue, -2 + q, y + 1.0, 2.0, 0, .75); });
        k.small(() => plain(k, () => { for (let i = 0; i < 5; i++) { k.bar(-2.86, y, -.7 + i * .35, -2.9, y + 2.1, -.7 + i * .35, .02, '#c9433a', 3); k.bar(-2.88, y + .3 + i * .4, -.8, -2.88, y + .3 + i * .4, .8, .02, '#c9433a', 3); } })); k.in(-2, 0, .4, () => k.small(() => human(k, {shirt: C.green, h: 11, kid: true, arms: 'wave'})), y + 2.14);
      }, 0);
      // swings
      k.in(-5.4 * S, 1 * S, .2, () => { plain(k, () => { for (const q of [-1, 1]) for (const d of [-1, 1]) k.bar(q * 2, 0, d * .95, q * 1.8, 2.7, 0, .075, C.red, 7); k.bar(-1.85, 2.7, 0, 1.85, 2.7, 0, .08, C.red, 7); }); for (const [q, a] of [[-.85, .45], [.85, -.3]]) k.small(() => { const zz = Math.sin(a) * 2.1, yy = 2.7 - Math.cos(a) * 2.1; plain(k, () => { for (const d of [-.24, .24]) k.bar(q + d, 2.7, 0, q + d, yy, zz, .015, C.dark, 3); k.box(.6, .06, .28, C.yellow, q, yy, zz, 0, -a); }); k.in(q, zz, 0, () => human(k, {shirt: q > 0 ? C.purple : C.blue, h: q * 20 + 30, kid: true, sit: true}), yy - .32); }); }, y);
      // seesaw, sandpit, springy ladybird, net pyramid
      k.in(-1 * S, 5.4 * S, .5, () => k.small(() => { plain(k, () => { k.bar(-1.7, .3, 0, 1.7, .95, 0, .07, C.orange, 6); k.cyl(.16, .3, .6, C.metalDark, 0, 0, 0, 10); for (const q of [-1, 1]) k.box(.4, .05, .3, C.blue, q * 1.6, q > 0 ? .98 : .34, 0); }); k.in(-1.6, 0, Math.PI / 2, () => human(k, {shirt: C.red, h: 4, kid: true, sit: true}), .02); k.in(1.6, 0, -Math.PI / 2, () => human(k, {shirt: C.yellow, h: 15, kid: true, sit: true}), .66); }), y);
      k.in(4.4 * S, 4.4 * S, 0, () => k.small(() => { plain(k, () => { k.cyl(.12, .2, .45, C.metalDark, 0, 0, 0, 8); k.half(.5, C.red, 0, .45, 0, 1, 14); k.ball(.24, C.dark, 0, .62, .45, 1, 9); for (const [a, b] of [[-.2, 0], [.22, .1], [0, -.28]]) k.ball(.1, C.dark, a, .86, b, .6, 6); }); }), y);
      if (big) { k.in(6.6, 4.6 * S, 0, () => plain(k, () => { k.pipe(.08, .1, 4.4, C.metalDark, 0, 0, 0, 7); for (let i = 0; i < 6; i++) { const [a, b] = polar(2.4, i * TAU / 6), [c, d] = polar(2.4, (i + 1) * TAU / 6); k.bar(a, 0, b, 0, 4.3, 0, .025, '#c9433a', 4); for (const t of [.22, .45, .68]) k.bar(a * (1 - t), 4.3 * t, b * (1 - t), c * (1 - t), 4.3 * t, d * (1 - t), .02, '#c9433a', 3); } }), y); k.small(() => k.in(7.6, 4.8, -1.4, () => human(k, {shirt: C.orange, h: 9, kid: true, arms: 'up'}), y + 1.1)); }
      k.small(() => { k.in(-.6, -.4, 0, () => { natural(k, () => { for (let i = 0; i < 3; i++) k.cyl(.22, .3, .5, '#cbb271', i * .55 - .5, 0, 0, 10); k.box(1.2, .3, .3, '#cbb271', .05, 0, 0); }); plain(k, () => { k.cyl(.16, .12, .26, C.blue, .8, 0, .7, 10); }); k.in(.2, 1, Math.PI, () => human(k, {shirt: C.pink, h: 21, kid: true, sit: true, arms: 'fore'}), -.38); }, y); }); if (big) { bench(k, -8.6, -4, .8, {sitters: 2}); bench(k, 9.4, -3.6, -1.2, {sitters: 1}); k.tree(-9.6, -7.6, 'leaf', 1); person(k, -7, -3, C.green, {arms: 'wave', ry: 1}); }
    }, k.ground(x0, z0));
  },
  sports_field(k, r, s) {
    const W = 50 * s, D = 30 * s, line = (x, z, w, d) => plain(k, () => k.patch(w, d, '#f4f2ea', x, z, 0, .37, 8));
    const swept = U.uWhite.value ? plain : natural; // the pitch is cleared of snow
    swept(k, () => k.patch(W + 9, D + 9, '#c4694f', 0, 0, 0, .24, 8)); plain(k, () => { for (let i = 1; i < 3; i++) { const o2 = i * 1.4; for (const q of [-1, 1]) { k.patch(W + 9 - o2 * 2, .12, '#eadfce', 0, q * (D / 2 + 4.5 - o2), 0, .27, 10); k.patch(.12, D + 9 - o2 * 2, '#eadfce', q * (W / 2 + 4.5 - o2), 0, 0, .27, 10); } } });
    swept(k, () => { for (let i = 0; i < 10; i++) k.patch(W / 10 + .02, D, i % 2 ? '#6aa84e' : '#5b9a44', -W / 2 + (i + .5) * W / 10, 0, 0, .3, 4); }); line(0, 0, .16, D); for (const q of [-1, 1]) { line(0, q * D / 2, W, .16); line(q * W / 2, 0, .16, D); line(q * (W / 2 - 6.5), 0, .16, 15); for (const e of [-1, 1]) line(q * (W / 2 - 3.25), e * 7.5, 6.5, .16); } plain(k, () => k.path(ringOf(20, 4.2), .16, '#f4f2ea', .37, {closed: true, step: 1}));
    for (const q of [-1, 1]) k.in(q * W / 2, 0, q > 0 ? -Math.PI / 2 : Math.PI / 2, () => { plain(k, () => { for (const e of [-1, 1]) { k.pipe(.07, .07, 2.4, C.white, e * 3.6, 0, 0, 7); k.bar(e * 3.6, 2.4, 0, e * 3.6, 0, -1.8, .035, C.white, 4); } k.bar(-3.6, 2.4, 0, 3.6, 2.4, 0, .07, C.white, 7); }); k.small(() => plain(k, () => { for (let i = 0; i <= 14; i++) k.bar(-3.6 + i * .514, 2.4, 0, -3.6 + i * .514, .02, -1.8, .012, '#e6e6e0', 3); for (let i = 1; i < 7; i++) k.bar(-3.6, 2.4 - i * .36, -i * .27, 3.6, 2.4 - i * .36, -i * .27, .012, '#e6e6e0', 3); })); });
    // seats under a roof, flood lights, two teams
    const by = k.ground(0, -D / 2 - 7); for (let t = 0; t < 4; t++) { k.box(26, .5 * (t + 1), 1, C.stone, 0, by, -D / 2 - 5.6 - t); plain(k, () => { for (let i = 0; i < 22; i++) if ((i + t) % 11) k.box(.7, .42, .45, [C.blue, '#eef0ec'][Math.floor(i / 4) % 2], -11.5 + i * 1.1, by + .5 * (t + 1), -D / 2 - 5.7 - t); }); } posts(k, [-12, -4, 4, 12].map(x => [x, -D / 2 - 9.6]), 5.4, by, .2, C.metalDark); k.box(27, .16, 6, C.metalDark, 0, by + 5.3, -D / 2 - 7.2, 0, -.14); k.solarPanel(26, 5.2, 0, by + 5.5, -D / 2 - 7.2, 0, -.14);
    for (let i = 0; i < 9; i++) person(k, -10 + (i * 5 % 21) * 1.1, -D / 2 - 5.75 - (i % 4), pal[i % 7], {sit: true, ry: 0, y: .04 + .5 * (i % 4 + 1), arms: i % 3 ? 'down' : 'up'}); for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = a * (W / 2 + 3), z = b * (D / 2 + 5.4), g = k.ground(x, z); plain(k, () => k.pipe(.12, .2, 11, C.metalDark, x, g, z, 8)); light(k, () => { for (let i = 0; i < 4; i++) k.box(.6, .5, .16, '#fff6dc', x + (i - 1.5) * .7, g + 11, z - b * .1, 0, -b * .3); }); }
    for (let i = 0; i < 12; i++) person(k, (i / 11 - .5) * W * .82, Math.sin(i * 2.7) * D * .36, i % 2 ? C.red : '#f4f2ea', {stride: .42, y: .32, kid: false, ry: i * 1.3, arms: i === 5 ? 'up' : 'down'}); k.small(() => plain(k, () => k.ball(.16, C.white, 2, k.ground(2, 3) + .5, 3, 1, 9)));
  },
  swimming_pond(k, r, s) {
    const R = 19 * s, q = 5, y = k.ground(0, 0), at = (a, f = 1, add = 0) => { const e = Kit.edge(a, q, .12); return [Math.cos(a) * (R * 1.35 * e * f + add), Math.sin(a) * (R * e * f + add)]; };
    k.area(R * 1.35 + 3.6, R + 3.6, C.sand, 0, 0, .22, q, .12, 48); k.area(R * 1.35, R, C.water, 0, 0, .3, q, .12, 48); for (let i = 0; i < 16; i++) reeds(k, ...at(.35 + i * .16, .97), 9, 1.15); boulders(k, r, 9, i => at(3.6 + i * .1, 1, .8), 1.1);
    // jetty with a diving tower, a raft
    const jx = -R * 1.2; k.box(12, .18, 2.6, C.wood, jx + 6, y + .62, 2); k.box(5, .18, 6, C.wood, jx + 12.4, y + .62, 2); posts(k, [0, 3, 6, 9, 12].flatMap(i => [[jx + i + 1, .9], [jx + i + 1, 3.1]]), 1.5, y - .5, .16); k.in(jx + 13, 2, Math.PI / 2, () => { posts(k, [[-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]], 4.4, 0, .16); k.box(1.9, .14, 1.9, C.woodLight, 0, 3.2, 0); k.box(.7, .1, 3, C.blue, 0, 3.36, 1.8); k.small(() => { for (let i = 0; i < 9; i++) k.box(.8, .07, .1, C.wood2, 0, .3 + i * .36, -1); for (const e of [-.9, .9]) k.bar(e, 4.3, -.9, e, 4.3, .9, .045, C.wood2, 5); human(k, {shirt: C.red, h: 7}); }); k.small(() => k.in(0, 2.2, 0, () => human(k, {shirt: C.orange, h: 13, arms: 'up', kid: true}), 3.46)); }, y + .78);
    k.in(R * .5, -R * .1, .4, () => { k.box(3.4, .3, 3.4, C.wood, 0, 0, 0); k.small(() => k.in(.6, .4, 1, () => human(k, {shirt: C.yellow, h: 3, sit: true, kid: true}), -.12)); }, y + .32);
    k.small(() => plain(k, () => { for (let i = 0; i < 7; i++) { const [x, z] = at(i * .9 + 2, .35 + (i % 3) * .14); k.ball(.17, ['#f2cda9', '#c78f63', '#e6b48a'][i % 3], x, y + .55, z, 1.1, 9); k.half(.18, [C.red, '#3b2a20', C.blue, '#6b4a2c'][i % 4], x, y + .58, z, 1, 9); for (const e of [-1, 1]) k.bar(x + e * .12, y + .34, z, x + e * .5, y + .42, z + .2, .05, '#e6b48a', 5); if (i % 3 === 0) k.ring(.42, .12, C.orange, x, y + .38, z, 14); } }));
    // beach
    for (let i = 0; i < 5; i++) { const [x, z] = at(2.2 + i * .28, 1, 1.9); if (i % 2) parasol(k, x, z, pal[i], 1.6); k.small(() => plain(k, () => k.box(.9, .04, 1.9, pal[i + 1], x + 1.4, k.ground(x, z) + .27, z, .5))); if (i % 2 === 0) person(k, x + .4, z, pal[i + 2], {sit: true, y: -.12, ry: 5}); } k.in(-R * 1.35 - 4.6, -5, 1.2, () => { k.box(6, 2.7, 3.4, C.wood, 0, 0, 0); k.roof(3.4, 1.3, 6, C.roof2, 0, 2.7, 0, {ry: Math.PI / 2, over: .6, end: .6}); plain(k, () => { for (let i = 0; i < 4; i++) k.box(1.1, 2, .1, pal[i], -2.1 + i * 1.4, .1, 1.72); }); }); k.in(...at(3.3, 1, 1.6), 1.6, () => plain(k, () => { for (const a of [-.5, .5]) for (const b of [-.5, .5]) k.bar(a * 1.4, 0, b * 1.4, a * .8, 2, b * .8, .05, C.white, 5); k.box(1, .1, 1, C.red, 0, 2, 0); k.box(1, .8, .1, C.red, 0, 2, -.45); })); k.tree(-R * 1.35 - 3, 6, 'willow', 1.1); k.tree(R * 1.1, -R - 2, 'willow', 1);
  },
  skate_park(k, r, s) {
    const y = k.ground(0, 0) + .3, W = 25 * s, D = 17; k.box(W, 1.2, D, '#c3c2bd', 0, y - 1.2, 0); plain(k, () => { k.box(W * .4, .02, 3, '#e2935f', -W * .12, y, 5); k.box(3, .02, D * .6, '#6fa9b8', W * .22, y, -1); });
    const quarter = (x, z, ry, h, w) => k.in(x, z, ry, () => { const P = [[-h * 1.2 - 1, 0], [-h * 1.2 - 1, h], [-h * 1.2, h]]; for (let i = 1; i <= 9; i++) { const a = i / 9 * Math.PI / 2; P.push([-h * 1.2 + (1 - Math.cos(a)) * h * 1.5, h * (1 - Math.sin(a))]); } plain(k, () => k.profile(P, w, '#aeb2b2', 0, 0, 0, 0, 0, 30)); plain(k, () => k.bar(-w / 2, h, -h * 1.2, w / 2, h, -h * 1.2, .06, C.orange, 7)); k.small(() => { for (let i = 0; i < 4; i++) k.pipe(.04, .04, 1, C.metalDark, -w / 2 + .1 + i * (w - .2) / 3, h, -h * 1.2 - .9, 5); k.bar(-w / 2, h + 1, -h * 1.2 - .9, w / 2, h + 1, -h * 1.2 - .9, .04, C.metalDark, 5); }); }, y);
    quarter(-W / 2 + 3.6, 0, Math.PI / 2, 2.3, D * .72); quarter(W / 2 - 3, -1.4, -Math.PI / 2, 1.8, D * .5);
    // funbox with rail, stairs, a banked wall with colours
    k.sharp(() => { const g = new THREE.CylinderGeometry(2.1, 4.1, .95, 4, 1); g.rotateY(Math.PI / 4); g.scale(1.25, 1, .8); plain(k, () => k.add(g, '#b9b7b0', Kit.m(.4, y + .475, -1))); }); plain(k, () => { k.bar(-1.6, y + 1.35, -1, 2.6, y + 1.35, -1, .05, C.orange, 7); for (const q of [-1.2, 2.2]) k.pipe(.04, .04, .5, C.orange, q, y + .9, -1, 5); }); for (let i = 0; i < 4; i++) k.box(4, .24 * (4 - i), .5, C.stone, 2, y, 4.4 + i * .5); plain(k, () => { k.bar(2, y + 1.5, 4.2, 2, y + .55, 6.5, .045, C.yellow, 6); for (const [z, h] of [[4.3, .55], [6.4, .5]]) k.pipe(.035, .035, h, C.yellow, 2, y + (z < 5 ? .96 : .05), z, 5); });
    k.in(0, -D / 2 + .4, 0, () => { k.box(W * .62, 2.6, .3, '#d9d5cb', 0, 0, 0); plain(k, () => { for (let i = 0; i < 9; i++) k.box(1.5 + (i % 3) * .6, 1.2 + (i % 2) * .7, .06, pal[i % 7], -W * .27 + i * W * .067, .4 + (i % 3) * .3, .16, 0, 0, (i % 3 - 1) * .18); for (let i = 0; i < 4; i++) k.cyl(.55, .55, .08, '#fdf3da', -W * .22 + i * W * .15, 1.0 + (i % 2) * .5, .2, 16, 0, Math.PI / 2); }); }, y);
    const rider = (x, z, ry, h, o2, up = 0) => k.small(() => k.in(x, z, ry, () => { plain(k, () => { k.box(.24, .05, .86, pal[h % 7], 0, .12, 0); for (const a of [-.28, .28]) for (const b of [-.09, .09]) k.ball(.05, '#efe9da', b, .06, a, 1, 5); }); k.in(0, 0, .9, () => human(k, {h, helmet: pal[(h + 2) % 7], stride: .3, ...o2}), .15); }, y + up)); rider(-2.4, 2.6, 1.3, 8, {shirt: C.orange, arms: 'fore'}); rider(4.6, 1.4, -1.2, 17, {shirt: C.blue, kid: true}); rider(.4, -1, 1.57, 24, {shirt: C.green, arms: 'up'}, 1.36); rider(-W / 2 + 1.9, 2, 1.57, 33, {shirt: C.red}, 2.3); bench(k, -3, D / 2 + 1.4, Math.PI, {sitters: 2}); k.tree(W / 2 - 2, D / 2 + 1.6, 'leaf', .85); lamp(k, -W / 2 + 1, D / 2 + .6); lamp(k, W / 2 - .6, -D / 2 - .4);
  },
  climbing_wall(k, r, s) {
    const y = k.ground(0, 0); k.disc(9, C.sand, 0, 2, .24, 30); plain(k, () => { k.box(12, .35, 5, '#4f86a8', 0, y + .2, 4); k.box(12.1, .1, .1, C.white, 0, y + .5, 5); });
    // folded wall like a rock face: three planes that lean differently
    const Y = [0, 2.6, 5.4, 8.6, 12], Z = [0, .7, .2, 1.6, .9], zAt = h => { for (let i = 1; i < 5; i++) if (h <= Y[i]) { const t = (h - Y[i - 1]) / (Y[i] - Y[i - 1]); return Z[i - 1] + (Z[i] - Z[i - 1]) * t; } return Z[4]; };
    for (const [x, w, c, d] of [[-3.7, 3.7, '#e0b98a', 0], [0, 3.7, '#efe3cf', .5], [3.7, 3.7, '#86a9a4', -.2]]) k.sharp(() => plain(k, () => k.profile([...Y.map((h, i) => [Z[i] + d, h]), [-1.6, 12], [-1.6, 0]], w, c, x, y, 0))); k.box(12.4, .22, 5, C.wood2, 0, y + 12.5, .8, 0, -.12); k.solarPanel(11.8, 4.4, 0, y + 12.74, .8, 0, -.12); for (const q of [-5, 0, 5]) k.bar(q, y + 11.9, -1.2, q, y + 12.6, .8, .1, C.wood2, 6);
    plain(k, () => { for (let i = 0; i < 74; i++) { const h = .8 + r() * 10.8, x = -5.2 + (i % 10 + r()) * 1.04, d = x < -1.85 ? 0 : x > 1.85 ? -.2 : .5; k.ball(.17 + (i % 4) * .035, pal[Math.floor((x + 5.2) / 1.5) % 7], x, y + h, zAt(h) + d + .06, .8, 7); } });
    k.small(() => { for (const [x, h, c, q, d] of [[-3.6, 6.4, C.red, 4, 0], [.6, 9.0, C.yellow, 13, .5], [3.8, 3.4, C.blue, 25, -.2]]) { k.in(x, zAt(h + .8) + d + .42, Math.PI, () => human(k, {shirt: c, h: q, arms: 'up', helmet: C.white, kid: q > 20, stride: .1}), y + h); plain(k, () => { k.bar(x, y + h + 1, zAt(h) + d + .5, x, y + 12.2, zAt(11.8) + d + .3, .025, C.dark, 4); k.bar(x, y + 12.2, zAt(11.8) + d + .3, x + .7, y + 1.4, 5.4, .02, C.orange, 4); }); person(k, x + .7, 5.7, pal[q % 7], {arms: 'fore', ry: Math.PI, y: .3}); } }); bench(k, 7, 5, -1.2, {sitters: 1}); k.tree(-8, -2, 'leaf', 1); lamp(k, 6.6, 1.6); k.block(0, 0, 6);
  },
  bike_park(k, r, s) {
    const R = 25 * s; k.area(R, R, '#93bd6a', 0, 0, .2, 4, .1, 44);
    // one long pump track with rollers and banked bends
    const n = 20, P = Array.from({length: n}, (_, i) => { const a = i / n * TAU, q = R * (.56 + .22 * Math.sin(a * 3)); return [Math.cos(a) * q, Math.sin(a) * q]; }); natural(k, () => k.path(P, 3.4, '#b58d62', .32, {closed: true, step: 1.1, rise: (t, side) => .55 + .45 * Math.sin(t * TAU * 17) + Math.max(0, Math.sin(t * TAU * 3 + 1.2)) * .9 * Math.max(0, side)}));
    for (let i = 0; i < 3; i++) k.in(-5 + i * 5, 0, 0, () => natural(k, () => { k.profile([[-3.2, 0], [-.9, 1.25], [-.6, 1.3], [-.6, 0]], 2.4, '#a87f56', 0, .1, 0); k.profile([[1.4, 0], [1.4, 1.3], [1.8, 1.25], [4.4, 0]], 2.4, '#a87f56', 0, .1, 0); }));
    const rider = (i, h, kid) => { const [x, z] = P[i], [x2, z2] = P[(i + 1) % n], ry = Math.atan2(x2 - x, z2 - z); bike(k, x, z, pal[h % 7], ry, {y: 1.15}); k.small(() => k.in(x, z, ry, () => k.in(0, -.2, 0, () => human(k, {shirt: pal[(h + 3) % 7], h, kid, sit: true, arms: 'fore', helmet: pal[(h + 1) % 7]}), 1.45), k.ground(x, z))); }; rider(2, 5, false); rider(8, 16, true); rider(14, 27, false); bike(k, 0, .2, C.red, 0, {y: 2.4}); k.small(() => k.in(0, 0, 0, () => human(k, {shirt: C.yellow, h: 11, sit: true, arms: 'fore', helmet: C.red}), k.ground(0, 0) + 2.7));
    for (let i = 0; i < 5; i++) { const [x, z] = polar(R * .9, i * 1.25 + .5); k.tree(x, z, 'leaf', .9); } k.box(4, .2, 3, C.wood, R * .8, k.ground(R * .8, 4) + .8, 4); posts(k, [[R * .8 - 1.8, 2.6], [R * .8 + 1.8, 2.6], [R * .8 - 1.8, 5.4], [R * .8 + 1.8, 5.4]], 3, k.ground(R * .8, 4)); k.box(4.6, .14, 3.6, C.roofRed, R * .8, k.ground(R * .8, 4) + 3, 4, 0, .1); person(k, R * .8, 4, C.green, {y: 1, arms: 'wave', ry: -1.5}); for (const [x, z] of P.filter((_, i) => i % 5 === 1)) k.small(() => plain(k, () => { const q = 1.14; k.pipe(.03, .03, 1.7, C.white, x * q, k.ground(x * q, z * q), z * q, 5); k.box(.6, .34, .03, C.orange, x * q + .3, k.ground(x * q, z * q) + 1.35, z * q); }));
  },
  workshop(k, r, s) {
    alpineHouse(k, r, {w: 14, d: 12, floors: 1, wood: true, solar: true}); k.patch(18, 8, '#cfc0a0', 0, 9.6, 0, .24, 4); const y = k.ground(9.5, 0);
    k.in(10.2, -.5, 0, () => { k.box(5.4, 3, 6, C.wood, 0, 0, 0); k.box(6, .2, 6.8, C.roof2, 0, 3, 0, 0, 0, -.08); k.box(3.4, 2.6, .16, C.dark, 0, .1, 3); }, y); k.block(10.2, -.5, 3.6);
    // boards drying, trestles, a chair just finished
    k.small(() => { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) k.box(3.6, .1, .32, [C.woodLight, C.wood][(i + j) % 2], -6.4, k.ground(-6, 9) + .5 + i * .18, 8.6 + j * .4); for (const q of [-1.2, 1.2]) k.box(.16, .5, 1.8, C.wood2, -6.4 + q, k.ground(-6, 9), 9.2); });
    k.in(1, 9.4, .1, () => { k.box(3.2, .12, .9, C.woodLight, 0, .9, 0); k.small(() => { for (const q of [-1.1, 1.1]) for (const e of [-1, 1]) k.bar(q, .9, 0, q, 0, e * .5, .05, C.wood2, 5); plain(k, () => { k.box(.6, .16, .2, C.blue, .4, 1.02, 0); k.box(.7, .03, .2, C.metal, -.7, 1.03, .1, .4); }); k.in(0, -.95, 0, () => human(k, {shirt: '#5b7fa3', h: 14, arms: 'fore'}), 0); }); }, k.ground(1, 9.4) + .26); k.small(() => { for (let i = 0; i < 3; i++) k.in(5 + i * 1.3, 10 + (i % 2), .3 + i, () => { k.box(.5, .06, .5, C.wood, 0, .45, 0); posts(k, [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]], .45, 0, .06); k.box(.5, .5, .05, C.wood, 0, .5, -.22); }, k.ground(5, 10) + .26); }); person(k, 4, 8.8, C.red, {arms: 'fore', ry: 1}); van(k, 10.4, 7, '#7fa38a', -.3); k.tree(-9.6, 5.6, 'leaf', .9);
  },
  coworking(k, r, s) {
    const W = 17 * s; flatBuilding(k, {w: W, d: 11.5, h: 7.4, color: C.wood, roof: 'mixed', floors: 2, glass: true, louvers: true}); k.patch(W + 1, 7, C.wood, 0, 9.6, 0, .3, 4); k.balcony(W * .4, 2, -W * .24, k.ground(0, 0) + 3.7, 6.9, 0, true);
    for (let i = 0; i < 3; i++) { const x = -W * .34 + i * W * .34, z = 10; parasol(k, x, z, [C.blue, C.yellow, C.green][i], 1.7); table(k, x, z, {people: 2, r: .65}); k.small(() => plain(k, () => { k.box(.36, .02, .26, C.metal, x, k.ground(x, z) + 1.08, z + .1, i); k.box(.36, .26, .02, '#3d4a57', x + Math.sin(i) * -.13, k.ground(x, z) + 1.09, z + .1 - Math.cos(i) * .13, i, -.2); })); }
    k.hedge([[-W / 2, 13.2], [-2, 13.2]], .8, .8, C.green2); k.hedge([[2, 13.2], [W / 2, 13.2]], .8, .8, C.green2); person(k, .6, 12.4, C.purple, {stride: .3}); for (let i = 0; i < 4; i++) bike(k, W * .5 - .4 - i * .7, 7.4, pal[i + 1], 0); pot(k, -W * .5, 8, .6);
  },
  factory(k, r, s) {
    const y = k.ground(0, 0), W = 40 * s, D = 24; flatBuilding(k, {w: W, d: D, h: 7.6, color: '#e3e4de', roof: 'none', floors: 2}); sawtooth(k, W + .2, D + .2, y + 7.6, 6, 2.4); k.box(W + .3, .5, D + .3, '#5f9f8f', 0, y + 3.4, 0);
    k.patch(W + 4, 13, '#b7b5ac', 0, D / 2 + 6.6, 0, .24, 6); for (let i = 0; i < 4; i++) { const x = -W * .38 + i * W * .13; k.box(3.8, 3.8, .4, C.dark, x, y + .1, D / 2 + .1); plain(k, () => { k.box(3.3, 3.4, .2, i === 1 ? '#4a4f54' : '#eceee9', x, y + .15, D / 2 + .3); if (i !== 1) k.small(() => { for (let j = 0; j < 7; j++) k.box(3.3, .04, .03, '#b9beb9', x, y + .6 + j * .45, D / 2 + .42); }); }); }
    van(k, -W * .25, D / 2 + 5, '#5f9f8f', Math.PI, {y: .28}); van(k, -W * .38, D / 2 + 5.4, '#f1efe6', Math.PI, {y: .28}); const cx = W / 2 - 4; plain(k, () => { for (let i = 0; i < 2; i++) { k.cyl(1.5, 1.5, 6.5, '#e9edeb', cx + 6.2, y, -6 + i * 4.4, 20); k.half(1.5, '#e9edeb', cx + 6.2, y + 6.5, -6 + i * 4.4, .55, 20); k.cyl(1.54, 1.54, .5, [C.green, C.blue][i], cx + 6.2, y + 4.4, -6 + i * 4.4, 20); } }); k.hedge([[W / 2 - 14, D / 2 + .9], [W / 2 - 1, D / 2 + .9]], 1.2, 1.3, C.green2);
    // green wall beside the entrance, people on their break
    natural(k, () => { for (let i = 0; i < 26; i++) k.lump(.75, [C.green, C.green2, '#8fb45c'][i % 3], W * .3 + (i % 7) * 1.05, y + .9 + (i / 7 | 0) * 1.35, D / 2 + .15, 1, i, 1); }); table(k, W * .24, D / 2 + 7, {long: 3, people: 4}); parasol(k, W * .24, D / 2 + 9, C.orange); person(k, 0, D / 2 + 4, C.orange, {helmet: C.yellow}); person(k, 1.2, D / 2 + 4.4, C.blue, {helmet: C.white}); for (let i = 0; i < 3; i++) k.tree(W * .1 + i * 7, D / 2 + 12, 'leaf', .9);
  },
  custom(k, r, s, p) { const f = SHAPES[p.shape] || (/turm|tower|torre|leucht/i.test(p.name || '') ? SHAPES.tower : SHAPES.tower); f(k, r, s * (p.size === 'large' ? 1.3 : 1), p, p.color || C.purple, k.ground(0, 0)); },
};

// waiting shelter: glass on three sides under a planted, curved roof
function shelter(k, w, d, y, z = 0) {
  k.box(w, 2.3, .08, C.glassLight, 0, y + .15, z - d / 2 + .1); for (const q of [-1, 1]) k.box(.08, 2.3, d * .7, C.glassLight, q * w / 2, y + .15, z - d * .12); for (const q of [-1, 0, 1]) { k.pipe(.07, .07, 2.7, C.metalDark, q * (w / 2 - .02), y, z - d / 2 + .1, 7); }
  k.sharp(() => {}); k.profile([[z - d / 2 - .4, 2.66], [z + d / 2 + .3, 2.95], [z + d / 2 + .3, 3.1], [z, 3.06], [z - d / 2 - .4, 2.82]], w + .6, C.wood2, 0, y, 0); k.as(KIND.meadow, () => k.profile([[z - d / 2 - .25, 2.84], [z + d / 2 + .15, 3.12], [z + d * .1, 3.32], [z - d * .3, 3.12]], w + .3, '#8fb86a', 0, y, 0)); light(k, () => k.box(w * .8, .05, .1, '#fff0cc', 0, y + 2.72, z)); blooms(k, 12, i => [(i / 11 - .5) * w * .9, z + (i % 3 - 1) * .5], BLOOM, .8, y - k.ground(0, 0) + 3.0);
}

// ---------- shapes for ideas that fit no other type ----------
const isPlainTone = c => c === C.purple;
const SHAPES = {
  tower(k, r, S, p, c, y) {
    const H = 34 * S; k.disc(9 * S, C.paving, 0, 0, .28, 30);
    k.lathe([[7.2, 0], [7.2, .8], [6.4, 1.1], [5.2, H * .3], [4.6, H * .7], [4.9, H]], '#f3ecdf', 0, y, 0, 28); plain(k, () => { for (let i = 0; i < 3; i++) { const h = H * (.16 + i * .27), q = 6.2 - i * .68; k.lathe([[q * S ** 0 + .06, 0], [q - .28 + .06, 4.2]], c, 0, y + h, 0, 28); } });
    for (let i = 0; i < 26; i++) { const a = i * .62, h = 3 + i * (H - 6) / 26, q = (6.7 - h / H * 2.1) + .06, [x, z] = polar(q, a); k.win1(1.1, 1.7, x, y + h, z, Math.PI / 2 - a, i % 3 > 0, false); }
    // glass crown with a gallery
    k.cyl(7.4, 5.2, 1.1, C.wood2, 0, y + H, 0, 28); k.cyl(7.4, 7.4, .2, C.wood, 0, y + H + 1.1, 0, 28); k.as(KIND.glass, () => k.add(new THREE.CylinderGeometry(5.6, 5.2, 3.6, 28, 1, true), C.glassLight, Kit.m(0, y + H + 3.1, 0))); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, [x, z] = polar(5.45, a), [u, v] = polar(7.2, a); k.pipe(.09, .09, 3.6, C.white, x, y + H + 1.3, z, 5); k.small(() => k.pipe(.05, .05, 1.1, C.metalDark, u, y + H + 1.3, v, 5)); } plain(k, () => { k.ring(7.2, .07, C.metalDark, 0, y + H + 2.4, 0, 32); }); k.lathe([[6.4, 0], [5.6, .5], [2.6, 2.6], [.5, 5.2], [0, 6.8]], C.copper, 0, y + H + 4.8, 0, 28); light(k, () => k.ball(1.1, '#ffe08a', 0, y + H + 5, 0, 1, 14)); plain(k, () => { k.pipe(.07, .07, 3.4, C.dark, 0, y + H + 11.2, 0, 5); k.box(2.2, 1.2, .05, c, 1.15, y + H + 13.2, 0); });
    k.in(0, 6.9, 0, () => { k.box(3.2, 3.6, 1.2, C.wood2, 0, 0, 0); for (const q of [-1, 1]) k.box(1.1, 2.9, .2, C.glassLight, q * .62, .2, .6); }, y); k.block(0, 0, 7 * S); person(k, 2.8, 9, C.red, {arms: 'wave'}); person(k, -2.4, 9.2, C.blue); person(k, 6.2, 2.4, C.yellow, {y: H + 1.3, ry: 1.2, arms: 'wave'}); pot(k, -3, 7.8, .6); pot(k, 3, 7.8, .6); bench(k, 6, 7, -.8, {sitters: 1});
  },
  dome(k, r, S, p, c, y) {
    if (/stad|arena|sport|campo|calcio|fussball|fußball/i.test(p?.name || '')) return SHAPES.stadium(k, r, S, p, c, y);
    const R = 15 * S; k.disc(R + 4, C.paving, 0, 0, .26, 40); k.cyl(R + .5, R + .9, 1.4, C.stone, 0, y - .4, 0, 40);
    // glass over a garden: green shines through below, sky above
    k.as(KIND.glass, () => { for (const [e, l, c2] of [[0, .22, '#8cc474'], [.22, .2, '#a9d79a'], [.42, .22, '#bfe3d2'], [.64, Math.PI / 2 - .64, C.glassLight]]) k.add(new THREE.SphereGeometry(R, 44, l > .5 ? 8 : 2, 0, TAU, Math.PI / 2 - e - l, l), c2, Kit.m(0, y + .9, 0)); });
    const at = (a, e) => [Math.cos(a) * Math.cos(e) * (R + .05), y + .9 + Math.sin(e) * (R + .05), Math.sin(a) * Math.cos(e) * (R + .05)]; plain(k, () => { const n = 16, E = [0, .3, .6, .9, 1.2]; for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const o = j % 2 * .5, a = (i + o) / n * TAU, b = (i + o + .5) / n * TAU, b2 = (i + o - .5) / n * TAU; for (const e of [b, b2]) { const mid = at((a + e) / 2, (E[j] + E[j + 1]) / 2); k.bar(...at(a, E[j]), ...mid, .11, C.white, 4); k.bar(...mid, ...at(e, E[j + 1]), .11, C.white, 4); } } for (const e of [.3, .6, .9]) k.ring(Math.cos(e) * (R + .05), .08, C.white, 0, y + .9 + Math.sin(e) * (R + .05), 0, 32, Math.PI / 2, 0, TAU, 4); k.cyl(4.7 * S, 5.6 * S, .9 * S, c, 0, y + .9 + Math.sin(1.2) * R, 0, 28); });
    k.in(0, R + .6, 0, () => { plain(k, () => { k.add(new THREE.CylinderGeometry(3.2, 3.2, 5, 24, 1, true, 0, Math.PI), c, new THREE.Matrix4().makeTranslation(0, .5, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2))); k.ring(3.2, .22, C.white, 0, .5, 2.5, 24, 0, 0, Math.PI, 6); }); k.as(KIND.glass, () => k.add(new THREE.CircleGeometry(3.1, 24, 0, Math.PI), '#bfe6d6', Kit.m(0, .5, 2.2))); k.box(2.4, 2.4, .2, C.glassLight, 0, .4, 2.3); }, y);
    k.block(0, 0, R); person(k, 3, R + 5, C.orange); person(k, -2.4, R + 5.6, C.green, {kid: true}); for (let i = 0; i < 6; i++) { const [x, z] = polar(R + 2.6, i * 1.05 + 2.1); bush(k, x, z, 1, i % 2 ? C.green2 : '#86ad55', .2); } k.tree(R * .85, R * .85, 'leaf', 1);
  },
  // bowl with green pitch and a ring of solar cells as its roof
  stadium(k, r, S, p, c, y) {
    const A = 19 * S, B = 15 * S, seg = 56, oval = (f, g = f) => (a => [Math.cos(a) * (A - 6.5 * (1 - f) * S * 1.35), Math.sin(a) * (B - 6.5 * (1 - g) * S * 1.35)]);
    const strip = (q0, h0, q1, h1, color, a0 = 0) => { const pos = [], idx = []; for (let i = 0; i <= seg; i++) { const a = a0 + i / seg * TAU, [x, z] = oval(q0)(a), [u, v] = oval(q1)(a); pos.push(x, y + h0, z, u, y + h1, v); if (i) { const n = i * 2; idx.push(n - 2, n - 1, n, n, n - 1, n + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); k.add(g, color, Kit.m()); };
    natural(k, () => { for (let i = 0; i < 6; i++) k.patch(A * .20, B * .84, i % 2 ? '#6aa84e' : '#5b9a44', (i - 2.5) * A * .20, 0, 0, .34, 3); }); plain(k, () => { for (const [x, z, w, d] of [[0, 0, .16, B * .84], [0, B * .42, A * 1.2, .16], [0, -B * .42, A * 1.2, .16], [A * .6, 0, .16, B * .84], [-A * .6, 0, .16, B * .84]]) k.patch(w, d, '#f4f2ea', x, z, 0, .4, 3); k.path(ringOf(16, 2.6 * S), .14, '#f4f2ea', .4, {closed: true, step: 1}); });
    k.area(A - 6.4 * S, B - 6.4 * S, '#c4694f', 0, 0, .28, 0, 0, 44);
    // terraces of seats, outer wall with arches, roof ring
    for (let i = 0; i < 7; i++) { const q = .30 + i * .1, h = .9 + i * .85; plain(k, () => { strip(q + .1, h, q, h, i % 2 ? '#e9e4d8' : [C.blue, c, C.red, C.yellow][i >> 1]); strip(q, h, q, h - .87, '#cfc8b8'); }); } plain(k, () => strip(1.06, 7.4, 1.0, 7.4, C.stone)); strip(1.06, -.6, 1.06, 7.4, '#efe5d3'); for (let i = 0; i < 28; i++) { const a = (i + .5) / 28 * TAU, [x, z] = oval(1.07)(a), ry = Math.atan2(x / A / A, z / B / B); k.in(x, z, ry, () => { if (i % 7) k.plate([[-1, 0], [1, 0], [1, 2.6], [.7, 3.3], [0, 3.6], [-.7, 3.3], [-1, 2.6]], .16, C.glass, 0, .3, 0); else { k.box(2.8, 4, .5, C.wood2, 0, 0, .1); k.box(2.2, 3.2, .3, C.glassLight, 0, .2, .3); } k.box(.35, 9.6, .5, C.wood, 1.9, 0, .25); }, y); }
    strip(1.16, 9.9, .56, 11.4, C.solar); k.as(KIND.wood, () => strip(.56, 11.2, 1.16, 9.7, C.woodLight)); plain(k, () => { const ring = (q, h, t, col2) => { const P = Array.from({length: 40}, (_, i) => { const [x, z] = oval(q)(i / 40 * TAU); return [x, y + h, z]; }); k.tube(P, t, col2, 80, 6, true); }; ring(1.16, 9.8, .2, C.white); ring(.56, 11.4, .16, C.white); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, [x, z] = oval(1.16)(a), [u, v] = oval(.56)(a); k.bar(x, y + 9.92, z, u, y + 11.42, v, .09, C.white, 4); } });
    k.small(() => { for (let i = 0; i < 26; i++) { const row = i % 6, a = i * 2.4 + .3, q = .36 + row * .1, [x, z] = oval(q)(a); k.in(x, z, Math.atan2(-x, -z), () => human(k, {shirt: pal[i % 7], h: i * 13, sit: true, arms: i % 4 ? 'down' : 'up'}), y + 1.4 + row * .85 - .5); } for (let i = 0; i < 8; i++) k.in((i / 7 - .5) * A, Math.sin(i * 2.3) * B * .28, i, () => human(k, {shirt: i % 2 ? C.red : C.white, h: i * 31, stride: .42}), y + .36); }); light(k, () => { for (let i = 0; i < 28; i++) { const [x, z] = oval(.6)(i / 28 * TAU); k.box(.7, .14, .7, '#fff3d2', x, y + 11.0, z); } }); k.block(0, 0, B * 1.05); for (let i = 0; i < 4; i++) { const [x, z] = oval(1.35)(i * 1.57 + .8); k.tree(x, z, 'leaf', 1); } person(k, 2, B + 3.4, C.orange); person(k, -1, B + 4, C.blue, {kid: true, arms: 'up'});
  },
  sphere(k, r, S, p, c, y) {
    const robot = /robot/i.test(p?.name || '') || /robot/i.test(p?.description || ''), lift = p?.wild && !robot ? 8 : 0, R = (robot ? 8 : 10.5) * S, cy = y + R + (robot ? 5.4 * S : 2.6 * S + lift); k.disc(9.5 * S, C.paving, 0, 0, .28, 32);
    if (robot) { // a round friend that sorts what others throw away
      const dark = '#2f3a45'; plain(k, () => {
        k.ball(R, c, 0, cy, 0, .94, 40); k.ring(R * .90, .34 * S, C.white, 0, cy - R * .40, 0, 48, Math.PI / 2, 0, TAU, 8); k.add(new THREE.SphereGeometry(R * 1.012, 40, 6, 0, TAU, 0, .62), C.white, Kit.m(0, cy, 0, 0, 0, 0, 1, .94, 1)); k.ring(R * .59, .16 * S, C.metal, 0, cy + R * .775, 0, 40, Math.PI / 2, 0, TAU, 6);
        for (const q of [-1, 1]) { k.cyl(1.35 * S, 1.6 * S, 5.6 * S, dark, q * 3.2 * S, y + .2, 0, 18); k.lathe([[2.5 * S, 0], [2.5 * S, .7 * S], [1.5 * S, 1.5 * S], [0, 1.6 * S]], c, q * 3.2 * S, y + .2, .5 * S, 20); for (let i = 0; i < 3; i++) k.ring(1.5 * S, .16 * S, C.metal, q * 3.2 * S, y + (2.1 + i * 1.1) * S, 0, 20, Math.PI / 2, 0, TAU, 6);
          // arms with grippers holding bins
          k.tube([[q * R * .93, cy - R * .05, 0], [q * R * 1.28, cy - R * .22, R * .12], [q * R * 1.34, cy - R * .6, R * .42], [q * R * 1.2, cy - R * .78, R * .72]], .62 * S, dark, 14, 10); k.ball(1.1 * S, C.white, q * R * .95, cy - R * .04, 0, 1, 16); k.ball(.95 * S, C.metal, q * R * 1.2, cy - R * .8, R * .75, 1, 14); }
        k.pipe(.13 * S, .16 * S, 2.6 * S, dark, 0, cy + R * .92, 0, 8); k.ball(.4 * S, C.yellow, 0, cy + R * .92 + 2.8 * S, 0, 1, 14);
      }); k.in(0, 0, 0, () => { const f = R * .93; plain(k, () => { k.add(new THREE.SphereGeometry(R * 1.012, 28, 10, Math.PI * .22, Math.PI * .56, Math.PI * .33, Math.PI * .24), '#16222d', Kit.m(0, 0, 0)); }); light(k, () => { for (const q of [-1, 1]) k.ball(1.25 * S, '#8fe3ff', q * R * .33, R * .20, f * .945, 1.1, 18); k.tube([[-R * .2, -R * .10, f * 1.05], [0, -R * .16, f * 1.075], [R * .2, -R * .10, f * 1.05]], .16 * S, '#8fe3ff', 10, 6); }); plain(k, () => { for (const q of [-1, 1]) k.ball(.5 * S, '#103040', q * R * .33, R * .20, f * .945 + 1.0 * S, 1.1, 12); }); }, cy);
      const B = [['#3f78b8', -3.2], ['#e3b52f', -1.05], ['#4f9d5b', 1.05], ['#8a5a3a', 3.2]]; plain(k, () => { B.forEach(([col2, x]) => { const a = x * .13; k.in(Math.sin(a) * R * .93 * 1.0, Math.cos(a) * R * .83, a, () => { k.box(1.55 * S, 1.3 * S, .5, col2, 0, 0, 0); k.box(1.1 * S, .28 * S, .1, '#16222d', 0, .75 * S, .28); }, cy - R * .62); }); for (const q of [-1, 1]) { k.box(1.9, 2.1, 1.7, q > 0 ? '#4f9d5b' : '#3f78b8', q * R * 1.2, y + .3, R * .95); k.box(2.05, .22, 1.85, dark, q * R * 1.2, y + 2.4, R * .95); } });
      person(k, R * .5, R * 1.35, C.yellow, {kid: true, arms: 'up', ry: 3.4}); person(k, -R * .3, R * 1.5, C.red, {kid: true, arms: 'fore', ry: 3}); person(k, 1, R * 1.6, C.blue, {ry: 3.1}); k.block(0, 0, 5 * S); return;
    }
    // a planet of its own: windows round the belly, a ring to walk on
    plain(k, () => { for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5; k.bar(Math.cos(a) * 7 * S, y, Math.sin(a) * 7 * S, Math.cos(a) * 4 * S, cy - R * .72, Math.sin(a) * 4 * S, .7 * S, C.white, 12, .45 * S); } k.ball(R, c, 0, cy, 0, 1, 44); k.half(R * 1.004, C.white, 0, cy, 0, 1, 44); }); light(k, () => { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; k.in(Math.cos(a) * R * .955, Math.sin(a) * R * .955, Math.PI / 2 - a, () => k.cyl(.7 * S, .7 * S, .2, '#ffe6b0', 0, -.1, 0, 14, 0, Math.PI / 2 - .28), cy + R * .3); } });
    k.lathe([[R * 1.02, 0], [R * 1.32, 0], [R * 1.34, .25], [R * 1.02, .4]], C.wood, 0, cy - .3, 0, 48); plain(k, () => { k.ring(R * 1.32, .06, C.metalDark, 0, cy + 1.05, 0, 48, Math.PI / 2, 0, TAU, 5); }); k.small(() => { for (let i = 0; i < 24; i++) { const [x, z] = polar(R * 1.32, i / 24 * TAU); k.pipe(.05, .05, 1.1, C.metalDark, x, cy, z, 5); } }); k.cyl(1.6 * S, 1.6 * S, cy - R * .9 - y, C.glassLight, 0, y, 0, 20); for (let i = 0; i < 5; i++) k.small(() => k.in(...polar(R * 1.18, i * 1.3), Math.PI / 2 - i * 1.3, () => human(k, {shirt: pal[i], h: i * 9, arms: i % 2 ? 'wave' : 'down'}), cy)); person(k, 3, 7.6 * S, C.orange, {arms: 'wave'}); person(k, -2, 8 * S, C.blue, {kid: true}); k.block(0, 0, 4 * S);
  },
  arch(k, r, S, p, c, y) {
    // a rainbow to walk through
    const R = 16 * S, bands = isPlainTone(c) ? ['#d2493f', '#ec8a3a', '#f2c84e', '#5fa85a', '#4a83c4', '#8a5fb8'] : [c, C.white, c, C.white, c, C.white]; bands.forEach((b, i) => { const q = R - i * 1.02 * S; plain(k, () => k.plate([...Array.from({length: 41}, (_, j) => polar(q, j / 40 * Math.PI)), ...Array.from({length: 41}, (_, j) => polar(q - 1.02 * S, (40 - j) / 40 * Math.PI))], (3.4 - i * .14) * S, b, 0, y + .3, 0)); });
    light(k, () => { for (const q of [-1, 1]) k.add(new THREE.TorusGeometry(R + .06, .12, 5, 48, Math.PI), '#fff0c4', Kit.m(0, y + .3, q * 1.5 * S)); }); for (const q of [-1, 1]) { const x = q * (R - 3 * S); natural(k, () => { for (let i = 0; i < 9; i++) { const a = i * .7; k.lump((1.5 + (i % 3) * .5) * S, '#fbfaf4', x + Math.cos(a) * 3.6 * S, y + (.9 + (i % 2) * .5) * S, Math.sin(a) * 2.6 * S, .8, i, 2); } }); }
    k.path([[0, -13 * S], [-1, 0], [0, 13 * S]], 4.4, C.paving, .28); blooms(k, 120, () => { const x = (r() - .5) * 2 * R * .55; return [x + Math.sign(x) * 2.6, (r() - .5) * 7]; }); person(k, .8, 3, C.red, {arms: 'wave'}); person(k, -1, 1.4, C.yellow, {kid: true, stride: .3}); person(k, .4, -4, C.blue, {stride: .3, ry: 3}); k.block(-R + 3 * S, 0, 4 * S); k.block(R - 3 * S, 0, 4 * S);
  },
  floating_island(k, r, S, p, c, y) {
    // a piece of mountain in the air: meadow on top, banded rock below, a thin waterfall
    const h = y + 30 * S, R = 15 * S, seed = 1.7;
    const bump = (x, z) => 1.1 * Math.sin(x * .28 / S + seed) * Math.cos(z * .24 / S) * S, old = k.kind; k.kind = 4;
    {
      const g = new THREE.IcosahedronGeometry(1, 5), q = g.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < q.count; i++) {
        v.fromBufferAttribute(q, i).normalize(); const a = Math.atan2(v.z, v.x), rim = R * (1 + .13 * Math.sin(a * 3 + 1) + .07 * Math.sin(a * 5 + 2.2) + .04 * Math.sin(a * 11));
        const rr = Math.min(1, Math.hypot(v.x, v.z)), dn = Math.max(0, -v.y);
        let px, py, pz;
        if (v.y >= 0) { const k2 = Math.sin(rr * Math.PI / 2); px = Math.cos(a) * rim * k2; pz = Math.sin(a) * rim * k2; py = bump(px, pz) * (1 - k2 ** 6) + (1 - k2 * k2) * 1.6 * S; }
        else { // hanging rock: steps inwards, with spurs of different length
          const spur = .72 + .30 * Math.sin(a * 2 + .6) * Math.sin(rr * 5) + .16 * Math.sin(a * 5 + rr * 9), st = dn * 6, band = (Math.floor(st) + Math.min(1, (st % 1) * 2.2)) / 6;
          const k2 = Math.cos(band * Math.PI / 2) ** .8 * (1 - .06 * Math.sin(a * 9 + dn * 14)); px = Math.cos(a) * rim * k2; pz = Math.sin(a) * rim * k2; py = -dn * 21 * S * spur - (rr < .2 ? 2 * S : 0);
        }
        q.setXYZ(i, px, py, pz);
      }
      k.add(crease(g, 42), (x, yy, z, ny) => { const d = h - yy; return ny > .55 && d < 3.2 * S ? (Math.sin(x * .7) * Math.sin(z * .6) > .2 ? '#94c069' : '#86b45c') : d < 2.4 * S ? '#7d9a57' : Math.sin(yy * 1.05 / S) > .25 ? '#cdbb9f' : Math.sin(yy * 1.05 / S) > -.5 ? '#bba688' : '#a18d72'; }, Kit.m(0, h, 0));
    }
    k.kind = 2;
    for (const [x, z, d, sc] of [[-2, 1, 19, 1.5], [1.5, 3, 16.5, 1], [-4.5, -2.5, 15, .8]]) k.add(new THREE.OctahedronGeometry(1.5 * S * sc, 0), sc > 1.2 ? '#8fe6f0' : '#b8f2f4', Kit.m(x * S, h - d * S, z * S, .3 + x, 0, .12, 1, 2.1, 1));
    // pond, waterfall, foam on the river
    k.as(KIND.natural, () => k.lathe([[4.3, 0], [4.2, .6], [3.6, .75], [3.4, .45]].map(q => [q[0] * S, q[1] * S]), '#c9b99d', 3 * S, h + 1.2 * S, 7.6 * S, 20));
      k.as(KIND.water, () => {
        k.cyl(3.5 * S, 3.5 * S, .2, '#7cc3cf', 3 * S, h + 1.62 * S, 7.6 * S, 20); k.box(2.2 * S, .2, 3.4 * S, '#7cc3cf', 3 * S, h + 1.5 * S, 12.2 * S);
        const fall = (w, x, o, col2) => k.profile([[13.4 * S, h + 1.75 * S], [14.6 * S + o, h + 1.2 * S], [15.3 * S + o, h - 1.6 * S], [15.7 * S + o, h - 9 * S], [15.9 * S + o, y + .2], [15.6 * S + o, y + .2], [15.4 * S + o, h - 9 * S], [15 * S + o, h - 1.7 * S], [14.3 * S + o, h + .8 * S], [13.4 * S, h + 1.3 * S]], w * S, col2, x * S, 0, 0, 0, 0, 60);
        fall(2.3, 3, 0, '#a9dbe6'); fall(1.3, 2.7, .25 * S, '#c4e9f0'); fall(.7, 3.6, .4 * S, '#d8f1f5');
      });
      k.kind = old;
    for (let i = 0; i < 7; i++) { const a = i * .9; k.lump((.9 + (i % 3) * .3) * S, '#f2fbfd', (3 + Math.cos(a) * 2.2) * S, y + .3, (15.8 + Math.sin(a) * 1.6) * S, .45, i, 1); }
    // the glass house of the bees, hives and round trees
    k.add(new THREE.SphereGeometry(4 * S, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), C.glassLight, Kit.m(6 * S, h + 1.2 * S, -3 * S)); k.add(new THREE.TorusGeometry(4.02 * S, .16 * S, 5, 20), c, Kit.m(6 * S, h + 1.4 * S, -3 * S, 0, Math.PI / 2));
    for (let i = 0; i < 4; i++) { const x = (-6.5 + i * 1.7) * S; k.box(1.1, 1.1, 1, pal[i], x, h + 1.6 * S, 5 * S); k.box(1.3, .18, 1.2, C.white, x, h + 1.6 * S + 1.1, 5 * S); }
    for (const [x, z, t, r2] of [[-5, -4, 5.6, 3.6], [-9.2, 1.4, 3.8, 2.5], [-.5, -8.2, 4.2, 2.8], [9.5, 4, 3.2, 2]]) {
      const g0 = h + bump(x * S, z * S) + .8 * S; k.cyl(.24 * S, .5 * S, t * S, C.wood2, x * S, g0, z * S, 7);
      k.lump(r2 * S, '#7fae54', x * S, g0 + (t + r2 * .6) * S, z * S, .9, x); k.lump(r2 * .66 * S, '#8fbb5f', (x + r2 * .66) * S, g0 + (t + r2 * .15) * S, (z + .7) * S, .85, z); k.lump(r2 * .62 * S, '#729f4d', (x - r2 * .6) * S, g0 + (t + r2 * .2) * S, (z - .6) * S, .85, x + z);
    }
    for (let i = 0; i < 11; i++) { const a = i * .571 + .2, rr = R * .97; k.kind = 2; k.cyl(.07, .16, (4 + (i * 7 % 5) * 1.3) * S, i % 2 ? '#6f9a4c' : '#83ad58', Math.cos(a) * rr, h - (4.4 + (i * 7 % 5) * 1.3) * S, Math.sin(a) * rr, 5); k.kind = old; }
    k.bob = 1.4;
  },
  giant_tree(k, r, S, p, c, y) {
    const H = 34 * S, old = k.kind, cc = c === C.purple ? '#7fbf6c' : '#' + new THREE.Color(c).lerp(new THREE.Color('#74b974'), .5).getHexString(); k.kind = 4;
    const bark = (x, yy, z) => Math.sin(Math.atan2(z, x) * 9 + yy * .12) > .1 ? '#8a6848' : '#735439';
    k.add(new THREE.CylinderGeometry(2.5 * S, 4.6 * S, H, 18, 8, true), bark, Kit.m(0, y + H / 2, 0));
    for (let i = 0; i < 7; i++) { const a = i * .898; k.add(new THREE.CylinderGeometry(.5 * S, 1.9 * S, 11 * S, 7), bark, Kit.m(Math.cos(a) * 5.2 * S, y + 3.2 * S, Math.sin(a) * 5.2 * S, -a, 0, .62)); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + .4; k.add(new THREE.CylinderGeometry(.6 * S, 1.3 * S, 15 * S, 7), bark, Kit.m(Math.cos(a) * 5.4 * S, y + H * .98, Math.sin(a) * 5.4 * S, -a, 0, -.85)); }
    k.kind = old;
    // a stair winds up to the platform between the branches
    for (let i = 0; i < 46; i++) { const a = i * .3, rr = (6.3 - i * .035) * S; k.box(2.7 * S, .22, 1.15 * S, i % 2 ? C.wood : '#c08f5f', Math.cos(a) * rr, y + .4 + i * H * .0148, Math.sin(a) * rr, -a); if (!(i % 3)) k.cyl(.06, .06, 1.15, C.wood2, Math.cos(a) * (rr + 1.25 * S), y + .6 + i * H * .0148, Math.sin(a) * (rr + 1.25 * S), 4); }
    k.cyl(9 * S, 8.4 * S, .6, C.wood, 0, y + H * .69, 0, 20); k.cyl(9.3 * S, 9.3 * S, .16, C.wood2, 0, y + H * .69 + 1.15, 0, 20); k.cyl(8.9 * S, 8.9 * S, .1, C.wood, 0, y + H * .69 + 1.22, 0, 20);
    for (let i = 0; i < 20; i++) { const a = i * .314; k.cyl(.07, .07, 1.2, C.wood2, Math.cos(a) * 9.1 * S, y + H * .69 + .5, Math.sin(a) * 9.1 * S, 4); }
    // a crown of many round clouds, lighter towards the top, with lanterns
    const L = ['#4c9e73', '#5dab74', '#74b974', '#90c874'];
    for (let i = 0; i < 17; i++) { const a = i * 2.4, t = i / 16, rr = (17.5 * Math.sqrt(1 - t * .93)) * S, r2 = (9.6 - t * 2.4) * S; const q = i % 4 === 3 ? cc : L[Math.min(3, t * 4 | 0)], X = Math.cos(a) * rr, Z = Math.sin(a) * rr, Y = y + H + (3 + t * 17) * S; k.lump(r2 * .74, q, X, Y, Z, .8, i, 1); k.tree(X, Z, 'cloud', r2 / 3, q, Y - k.ground(X, Z)); }
    k.lump(11 * S, L[1], 0, y + H + 11 * S, 0, .85, 40, 1);
    for (let i = 0; i < 14; i++) { const a = i * 2.2, rr = (10 + (i % 4) * 4) * S, ly = y + H - (3 + (i % 3) * 2) * S; k.cyl(.04, .04, 5 * S, C.dark, Math.cos(a) * rr, ly, Math.sin(a) * rr, 3); k.kind = 2; k.ball(.75 * S, ['#ffd978', '#ffb1a0', '#a9dcf2'][i % 3], Math.cos(a) * rr, ly, Math.sin(a) * rr, 1.15, 8); k.kind = old; }
    k.block(0, 0, 6.5 * S);
  },
  pyramid(k, r, S, p, c, y) {
    // terraces with hanging gardens round a glass heart
    const lv = 5, W = 27 * S, h = 4.6 * S; for (let t = 0; t < lv; t++) {
      const w = W - t * 5 * S, fy = y + t * h; k.box(w, h, w, t % 2 ? '#f3ecdf' : '#eadfca', 0, fy, 0); for (const q of [0, 1, 2, 3]) k.in(0, 0, q * Math.PI / 2, () => { k.box(w * .84, h * .68, .16, C.glass, 0, h * .1, w / 2); for (let i = 0; i <= 8 - t; i++) k.box(.16, h * .74, .3, C.wood2, -w * .42 + i * w * .84 / (8 - t), h * .08, w / 2 + .08); k.box(w + .5, .5, .5, c, 0, h - .3, w / 2 + .1); k.hedge([[-w / 2 + .5, w / 2 - .7], [w / 2 - .5, w / 2 - .7]], 1.4, 1.2, ['#6b9a41', '#7fb04c', '#93b85a'][(t + q) % 3], {lift: h + .1, seed: t * 4 + q, step: 1.8, level: true});
        natural(k, () => { for (let i = 0; i < 7 - t; i++) { const x = (i + .5) / (7 - t) * w - w / 2 + (i % 2) * .6; k.bar(x, h + .5, w / 2 + .3, x, h - 1.1 - (i * 3 % 4) * .5, w / 2 + .42, .32, i % 2 ? '#7fae54' : '#649440', 5, .1); } }); k.small(() => plain(k, () => { for (let i = 0; i < 16 - t * 2; i++) k.ball(.16, BLOOM[(i + t) % 6], (i / (15 - t * 2) - .5) * w * .95, h + 1.35 + (i % 2) * .15, w / 2 - .35, .9, 5); })); }, fy); }
    const top = y + lv * h, w = W - lv * 5 * S + 2; k.as(KIND.glass, () => k.sharp(() => k.cone(w * .9, 6.4 * S, C.glassLight, 0, top, 0, 4, Math.PI / 4))); light(k, () => k.ball(.7 * S, '#ffe08a', 0, top + 6.6 * S, 0, 1, 14));
    // grand stair and little waterfall
    for (let i = 0; i < 18; i++) k.box(4 * S, h * lv / 18 + .1, 1.0 * S * 2.5 / 2.5, C.stone, 0, y + i * h * lv * .56 / 18, W / 2 + 4.4 * S - i * .92 * S); for (const q of [-1, 1]) { k.box(.7 * S, 1, 9 * S, c, q * 2.3 * S, y - .2, W / 2 + .4 * S); } k.block(0, 0, 14.5 * S); person(k, 0, W / 2 + 7 * S, C.orange, {arms: 'wave'}); person(k, 1.6, W / 2 + 8 * S, C.blue, {kid: true}); pot(k, -4 * S, W / 2 + 5 * S, .8); pot(k, 4 * S, W / 2 + 5 * S, .8);
  },
  spiral(k, r, S, p, c, y) {
    // tower with stairs inside and a slide that winds round it
    const H = 34 * S, turns = 3.2, R = 6.4 * S; k.disc(11 * S, C.paving, 0, 0, .27, 36); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.bar(Math.cos(a) * 3.4 * S, y, Math.sin(a) * 3.4 * S, Math.cos(a) * 2.7 * S, y + H, Math.sin(a) * 2.7 * S, .34 * S, C.wood2, 8, .28 * S); } k.cyl(1.7 * S, 1.8 * S, H, C.glassLight, 0, y, 0, 20);
    for (let j = 1; j < 9; j++) { const q = (3.4 - .7 * j / 9) * S; plain(k, () => k.ring(q, .14 * S, C.woodLight, 0, y + H * j / 9, 0, 24, Math.PI / 2, 0, TAU, 5)); } for (let i = 0; i < 60; i++) { const a = i * .42, q = 2.45 * S; k.box(1.4 * S, .1, .55 * S, i % 2 ? C.wood : C.woodLight, Math.cos(a) * q, y + .3 + i * H / 60, Math.sin(a) * q, -a); }
    const at = t => { const a = t * turns * TAU + .6, out = R + Math.max(0, t - .86) * 26 * S; return [Math.cos(a) * out, y + .9 + (1 - t) ** 1.04 * (H - .6), Math.sin(a) * out]; }, P = Array.from({length: 46}, (_, i) => at(i / 45)); const e = at(1), e0 = at(.985), d = [e[0] - e0[0], e[2] - e0[2]], l = Math.hypot(...d); P.push([e[0] + d[0] / l * 3, y + .62, e[2] + d[1] / l * 3]); P.unshift([Math.cos(.35) * 3.6 * S, y + H + 1.0, Math.sin(.35) * 3.6 * S]);
    plain(k, () => { k.tube(P, 1.0 * S, c, 190, 12); }); light(k, () => { for (let i = 0; i < 40; i++) { const q = P[2 + i]; k.ball(.13 * S, '#fff0c4', q[0] * 1.16, q[1] + .4, q[2] * 1.16, 1, 6); } }); k.small(() => plain(k, () => { for (let i = 3; i < 44; i += 3) { const q = P[i], a = Math.atan2(q[2], q[0]); k.bar(q[0], q[1] - .6, q[2], Math.cos(a) * 2.9 * S, q[1] - 1.6, Math.sin(a) * 2.9 * S, .1 * S, C.metalDark, 5); } }));
    k.cyl(5.2 * S, 4.4 * S, .5, C.wood, 0, y + H, 0, 28); plain(k, () => { for (const h of [.65, 1.2]) k.ring(5.1 * S, .06, C.metalDark, 0, y + H + .5 + h, 0, 32, Math.PI / 2, 0, TAU, 5); }); k.small(() => { for (let i = 0; i < 18; i++) if (i > 1) { const [x, z] = polar(5.1 * S, i / 18 * TAU); k.pipe(.05, .05, 1.2, C.metalDark, x, y + H + .5, z, 5); } }); for (const [x, z] of ringOf(6, 3.6 * S)) k.pipe(.1, .1, 3.2 * S, C.wood2, x, y + H + .5, z, 6); k.lathe([[5.4 * S, 0], [4.6 * S, .5 * S], [1.8 * S, 2.2 * S], [0, 4.6 * S]], isPlainTone(c) ? C.orange : C.copper, 0, y + H + .4 + 3.2 * S, 0, 28);
    for (let i = 0; i < 4; i++) k.small(() => k.in(...polar(4.3 * S, 1.2 + i * 1.2), Math.PI / 2 - 1.2 - i * 1.2, () => human(k, {shirt: pal[i], h: i * 19, kid: i % 2 > 0, arms: i % 2 ? 'wave' : 'down'}), y + H + .5)); const q = P.at(-1); person(k, q[0] + d[0] / l * 2.4, q[2] + d[1] / l * 2.4, C.yellow, {kid: true, arms: 'up', sit: true, ry: Math.atan2(d[0], d[1]), y: -.1}); person(k, q[0] + 2.8, q[2] + 1, C.red, {arms: 'wave'}); k.block(0, 0, 4 * S);
  },
  bridge(k, r, S, p, c, y) {
    if (!p.wild) { // a timber bridge for people and bicycles, as it could be built
      const L = 44 * S, h = 3.6, up = x => y + h - (Math.abs(x) / (L / 2)) ** 2 * 1.1, n = 22;
      for (let i = 0; i < n; i++) { const x0 = (i / n - .5) * L, x1 = x0 + L / n, xm = (x0 + x1) / 2, a = Math.atan2(up(x1) - up(x0), x1 - x0); k.box(L / n + .06, .22, 4.4, C.wood, xm, up(xm), 0, 0, 0, a); for (const q of [-1, 1]) { k.box(L / n + .06, .75, .4, C.wood2, xm, up(xm) - .8, q * 1.9, 0, 0, a); k.box(L / n + .06, .12, .2, C.wood2, xm, up(xm) + 1.25, q * 2.15, 0, 0, a); k.box(L / n + .06, .08, .08, C.wood2, xm, up(xm) + .75, q * 2.15, 0, 0, a); k.box(.16, 1.15, .16, C.wood2, x0, up(x0) + .2, q * 2.15); } }
      for (const q of [-1, 1]) { const x = q * L * .46; k.box(2.6, h + 1.4, 5.2, C.stone, x, y - 2.2, 0); const len = 13, dy = h - 1.1, ang = Math.atan2(dy, len); k.box(Math.hypot(len, dy) + .2, .3, 4.4, C.stone, q * (L / 2 + len / 2), y + dy / 2, 0, 0, 0, -q * ang); }
      for (let i = 0; i < 4; i++) { const x = (i / 3 - .5) * L * .6; k.small(() => k.in(x, i % 2 ? 1 : -1, i % 2 ? 1.57 : -1.57, () => human(k, {shirt: pal[i], h: i * 29, stride: .3, kid: i % 3 === 0}), up(x) + .22)); }
      return;
    }
    const L = 48 * S, h = 8.5 * S, up = x => h - (Math.abs(x) / (L / 2)) ** 2 * 3.2 * S, g = x => y + up(x); // a gently curved deck with trees on it
    for (let i = 0; i < 24; i++) { const x0 = (i / 24 - .5) * L, x1 = x0 + L / 24, xm = (x0 + x1) / 2, a = Math.atan2(up(x1) - up(x0), x1 - x0); k.box(L / 24 + .1, .3, 5.6, C.wood, xm, g(xm), 0, 0, 0, a); k.box(L / 24 + .1, .5, 4.6, C.stone, xm, g(xm) - .5, 0, 0, 0, a); for (const q of [-1, 1]) { k.box(L / 24 + .08, .1, .12, C.wood2, xm, g(xm) + 1.4, q * 2.75, 0, 0, a); k.small(() => k.box(.1, 1.2, .1, C.wood2, x0, g(x0) + .3, q * 2.75)); } }
    plain(k, () => { for (const q of [-1, 1]) { const P = Array.from({length: 33}, (_, i) => { const t = i / 32 * Math.PI; return [Math.cos(t) * L * .44, y + 2.4 * S + Math.sin(t) * 17 * S, q * (3.4 + Math.sin(t) * -1.6)]; }); k.tube(P, .55 * S, c, 56, 10); for (let i = 3; i < 30; i += 2) { const [x, py, z] = P[i]; if (py > g(x) + 1) k.bar(x, py, z, x, g(x) + .2, q * 2.75, .06, C.white, 5); } } for (let i = 11; i < 23; i += 3) { const t = i / 32 * Math.PI; k.bar(Math.cos(t) * L * .44, y + 2.4 * S + Math.sin(t) * 17 * S, 3.4 - Math.sin(t) * 1.6, Math.cos(t) * L * .44, y + 2.4 * S + Math.sin(t) * 17 * S, -3.4 + Math.sin(t) * 1.6, .28 * S, c, 8); } });
    for (const q of [-1, 1]) { const x = q * L * .44; k.box(5 * S, 5 * S, 7.4, C.stone, x, y - 1, 0); const n = 16; for (let i = 0; i < n; i++) k.box(.75, (h - 3.2 * S) * (1 - i / n) + .1, 4.4, C.stone, q * (L / 2 + .3 + i * .7), y, 0); }
    for (let i = 0; i < 6; i++) { const x = (i / 5 - .5) * L * .62, z = i % 2 ? 1.7 : -1.7; k.in(x, z, 0, () => { k.box(1.5, .6, 1.3, C.wood2, 0, .3, 0); k.lump(.7, i % 2 ? '#7fae54' : '#6b9a41', 0, 1.3, 0, 1, i, 2); }, g(x)); k.small(() => k.in(x + 2.2, -z * .5, i % 2 ? 1.57 : -1.57, () => human(k, {shirt: pal[i], h: i * 29, stride: .3, kid: i % 3 === 0}), g(x + 2.2) + .3)); } light(k, () => { for (let i = 0; i < 13; i++) for (const q of [-1, 1]) { const x = (i / 12 - .5) * L * .96; k.ball(.13, '#ffe2a6', x, g(x) + 1.55, q * 2.75, 1, 7); } }); k.block(-L * .44, 0, 3.4 * S); k.block(L * .44, 0, 3.4 * S);
  },
};

// footprint radius (m) of each type at size "medium"; used for spacing
export const FOOT = {
  house: 9, row_houses: 17, apartment_block: 16, multigenerational_house: 18, tiny_houses: 15, tree_house: 9,
  plaza: 22, market: 17, school: 32, kindergarten: 15, library: 13, youth_center: 13, community_center: 16, health_center: 13,
  cafe: 10, repair_cafe: 10, makerspace: 12, stage: 18, landmark: 16,
  park: 30, forest: 50, protection_forest: 60, orchard: 44, vineyard: 38, meadow: 38, community_garden: 18, farm: 30,
  greenhouse: 14, vertical_farm: 9, beehives: 10, flower_strip: 30, pond: 19, river_restoration: 32, wildlife_bridge: 18,
  solar_field: 38, agri_pv: 36, wind_turbine: 34, hydro_plant: 14, biomass_heating: 16, geothermal: 12, battery_storage: 14,
  train_station: 32, tram_stop: 10, bus_stop: 5, cable_car: 10, bike_station: 7, car_sharing: 12, cargo_bike_hub: 9,
  water_retention: 30, rain_garden: 12, shade_trees: 20, cooling_fountain: 9, mudflow_barrier: 30,
  playground: 12, sports_field: 32, swimming_pond: 28, skate_park: 14, climbing_wall: 9, bike_park: 28,
  workshop: 12, coworking: 12, factory: 26, custom: 18,
  council_circle: 13, idea_wall: 9, neighbour_help: 13, digital_lab: 13, data_center: 17, voice: 4,
};

// the map symbol of each kind of place (zeichen.js)
/** sign of an idea; ideas without a type of their own are known by their shape */
export const signOf = p => ({bridge: 'bridge', floating_island: 'islet', giant_tree: 'tree'})[p.type === 'custom' && p.shape] || ICON[p.type] || 'star';
export const ICON = {
  house: 'home', row_houses: 'rows', apartment_block: 'building', multigenerational_house: 'homes', tiny_houses: 'cabin', tree_house: 'playhouse',
  plaza: 'fountain', market: 'market', school: 'school', kindergarten: 'climb', library: 'library', youth_center: 'music', community_center: 'together', health_center: 'health',
  cafe: 'cafe', repair_cafe: 'tools', makerspace: 'toolbox', stage: 'stage', landmark: 'landmark',
  park: 'tree', forest: 'conifer', protection_forest: 'conifer', orchard: 'broadleaf', vineyard: 'grapes', meadow: 'flower', community_garden: 'bed', farm: 'farm',
  greenhouse: 'plant', vertical_farm: 'plant', beehives: 'flower', flower_strip: 'flower', pond: 'reeds', river_restoration: 'waterfall', wildlife_bridge: 'bridge',
  solar_field: 'solar', agri_pv: 'solar', wind_turbine: 'turbine', hydro_plant: 'watermill', biomass_heating: 'fire', geothermal: 'geyser', battery_storage: 'battery',
  train_station: 'rail', tram_stop: 'tram', bus_stop: 'bus', cable_car: 'gondola', bike_station: 'bike', car_sharing: 'car', cargo_bike_hub: 'bikeshare',
  water_retention: 'water', rain_garden: 'shrub', shade_trees: 'shade', cooling_fountain: 'fountain', mudflow_barrier: 'rocks',
  playground: 'playground', sports_field: 'ball', swimming_pond: 'swim', skate_park: 'skate', climbing_wall: 'wall', bike_park: 'bikepark',
  workshop: 'tools', coworking: 'lamp', factory: 'factory', custom: 'star',
  council_circle: 'hall', idea_wall: 'board', neighbour_help: 'hand', digital_lab: 'chip', data_center: 'chip', voice: 'speech',
};
