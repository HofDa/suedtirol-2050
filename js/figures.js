// The pupils: small figures with the head of the animal from their nickname.
import * as THREE from '../vendor/three.js';
import {Kit} from './kit.js';

const FUR = {
  '🦫': ['#9b6b41', '#d9b48a', 'round'], '🐐': ['#8f7a62', '#d8c8b0', 'horns'], '🦅': ['#5e4430', '#f4efe4', 'beak'], '🦊': ['#e0782f', '#fbf3e6', 'point'],
  '🐿️': ['#b5602c', '#f3dcc0', 'tuft'], '🐱': ['#c79a62', '#f6ead6', 'tuft'], '🦌': ['#a8733f', '#ecd8b8', 'antlers'], '🦉': ['#7d6248', '#e6d3b2', 'owl'],
  '🦎': ['#2f3336', '#f2c530', 'none'], '🐻': ['#7a4f30', '#cfa57a', 'round'], '🐝': ['#f2c33c', '#4a3a28', 'feelers'], '🐟': ['#7f9fb0', '#e9d9d2', 'fin'],
  '🦔': ['#6e5a48', '#ecd9bc', 'spikes'], '🦡': ['#4b4d50', '#f3f1ea', 'round'], '🐦': ['#343a40', '#d8453a', 'beak'], '🦋': ['#f1efe6', '#d8453a', 'feelers'],
};
export function animalKid(k, emoji, shirt) {
  const [fur, light, kind] = FUR[emoji] || ['#c9a27a', '#f3e2c8', 'round'];
  for (const sx of [-1, 1]) { k.cyl(.11, .1, .46, '#3d4f6b', sx * .13, .06, 0, 10); k.ball(.125, '#f2efe6', sx * .13, .07, .06, .62, 10); k.box(.2, .04, .3, '#c9543f', sx * .13, 0, .06); }
  k.lathe([[0, .44], [.29, .46], [.315, .56], [.29, .82], [.24, 1.04], [.15, 1.2], [0, 1.24]], shirt, 0, 0, 0, 16);
  k.bar(-.22, 1.06, 0, -.36, .66, .03, .085, shirt, 9, .075); k.ball(.09, fur, -.375, .61, .04, 1, 9);
  if (kind === 'tuft' && emoji === '🐿️') { k.ball(.2, fur, 0, .72, -.5, 1.5, 11); k.ball(.18, light, 0, 1.1, -.58, 1.2, 11); }
  if (emoji === '🦊') { k.tube([[0, .5, -.22], [0, .45, -.5], [0, .7, -.72], [0, .98, -.7]], .1, fur, 8, 9); k.ball(.125, light, 0, 1.0, -.7, 1.3, 9); }
  // the backpack every pupil has
  k.loaf(.38, .48, .2, .09, '#e8b23a', 0, .58, -.31); k.loaf(.27, .2, .08, .05, '#c98f20', 0, .63, -.43); for (const sx of [-1, 1]) k.bar(sx * .15, 1.12, -.2, sx * .17, .7, .27, .022, '#c98f20', 5);
  const y = 1.5;
  k.ball(.4, fur, 0, y, 0, .95, 20);
  if (kind !== 'beak' && kind !== 'owl') { k.ball(.21, light, 0, y - .12, .26, .78, 14); k.ball(.062, '#2a2320', 0, y - .04, .465, .8, 9); k.ring(.075, .013, '#5a3a30', 0, y - .125, .458, 8, Math.PI + .25, 0, Math.PI, 4); }
  for (const sx of [-1, 1]) {
    if (kind === 'owl') { k.ball(.165, light, sx * .155, y + .06, .27, 1, 14); k.ball(.088, '#e8a52c', sx * .155, y + .06, .385, 1, 10); }
    k.ball(kind === 'owl' ? .055 : .062, '#1d1a18', sx * .15, y + .07, kind === 'owl' ? .45 : .345, 1.15, 10);
    k.ball(.02, '#ffffff', sx * .15 + .02, y + .1, kind === 'owl' ? .5 : .4, 1, 5); if (kind !== 'owl' && kind !== 'beak') k.ball(.055, '#f0a59a', sx * .25, y - .05, .285, .7, 7);
    if (kind === 'round') { k.ball(.135, fur, sx * .29, y + .31, -.02, 1, 12); k.ball(.085, light, sx * .285, y + .31, .06, 1, 9); }
    if (kind === 'point' || kind === 'tuft') { k.add(new THREE.ConeGeometry(.15, .34, 10), fur, Kit.m(sx * .23, y + .43, 0, 0, 0, -sx * .22)); k.add(new THREE.ConeGeometry(.09, .24, 8), light, Kit.m(sx * .23, y + .4, .06, 0, 0, -sx * .22)); if (kind === 'tuft') k.add(new THREE.ConeGeometry(.03, .16, 4), '#2a2320', Kit.m(sx * .27, y + .65, 0, 0, 0, -sx * .22)); }
    if (kind === 'owl') k.add(new THREE.ConeGeometry(.09, .24, 5), fur, Kit.m(sx * .24, y + .42, .02, 0, 0, -sx * .4));
    if (kind === 'horns') { for (let i = 0; i < 4; i++) k.ball(.085 - i * .013, '#6e5a48', sx * (.14 + i * .05), y + .36 + i * .1, -.04 - i * i * .035, 1, 6); k.ball(.09, fur, sx * .4, y + .08, -.02, .6, 6); }
    if (kind === 'antlers') { k.cyl(.022, .035, .5, '#cdb38c', sx * .22, y + .32, 0, 5, 0, 0, -sx * .45); k.cyl(.016, .024, .26, '#cdb38c', sx * .36, y + .5, 0, 5, 0, 0, sx * .5); k.cyl(.016, .024, .22, '#cdb38c', sx * .26, y + .48, .03, 5, 0, .7); k.ball(.1, fur, sx * .4, y + .14, -.03, .6, 6); }
    if (kind === 'feelers') { k.cyl(.012, .016, .34, '#2a2320', sx * .12, y + .34, .06, 4, 0, .25, -sx * .3); k.ball(.045, '#2a2320', sx * .19, y + .7, .13, 1, 6);
      k.add(new THREE.CircleGeometry(.4, 10).scale(1, 1.35, 1), emoji === '🐝' ? '#dfeef5' : '#fbfaf4', Kit.m(sx * .42, 1.08, -.42, sx * .4, 0, -sx * .5)); k.add(new THREE.CircleGeometry(.4, 10).scale(1, 1.35, 1), emoji === '🐝' ? '#dfeef5' : '#fbfaf4', Kit.m(sx * .42, 1.08, -.43, Math.PI + sx * .4, 0, sx * .5)); if (emoji === '🦋') k.ball(.07, '#d8453a', sx * .46, 1.2, -.4, 1, 6); }
    if (kind === 'fin') k.add(new THREE.ConeGeometry(.14, .3, 4), fur, Kit.m(sx * .43, y, -.05, 0, 0, sx * 1.9));
  }
  if (kind === 'beak') { k.ball(.3, emoji === '🦅' ? light : light, 0, y + (emoji === '🦅' ? .06 : .2), emoji === '🦅' ? .06 : -.05, .9, 9); k.add(new THREE.ConeGeometry(.085, .3, 6), '#e9a92f', Kit.m(0, y - .02, .48, 0, Math.PI / 2 + .25)); }
  if (kind === 'owl') k.add(new THREE.ConeGeometry(.06, .15, 5), '#e9a92f', Kit.m(0, y - .06, .43, 0, 2.4));
  if (kind === 'fin') k.add(new THREE.ConeGeometry(.16, .34, 4), fur, Kit.m(0, y + .46, -.06, 0, -.3));
  if (kind === 'spikes') for (let i = 0; i < 16; i++) { const a = i * 2.4, e = .25 + (i / 16) * 1.1; k.add(new THREE.ConeGeometry(.055, .24, 4).translate(0, .46, 0), i % 2 ? '#574536' : '#7d6853', Kit.m(0, y, -.04, a, -e)); }
  if (emoji === '🦡') k.box(.1, .3, .05, fur, 0, y + .02, .37, 0, -.35);
  if (emoji === '🦎') for (const [sx, sy] of [[-.25, .24], [.2, .3], [.02, .38]]) k.ball(.07, light, sx, y + sy - .02, .12, .7, 6);
  if (emoji === '🐝') { k.cyl(.32, .325, .09, '#3a2f22', 0, .6, 0, 16); k.cyl(.295, .31, .08, '#3a2f22', 0, .8, 0, 16); };
}
export function kidArm(k, emoji, shirt) { k.cyl(.075, .088, .44, shirt, 0, 0, 0, 10); k.ball(.095, (FUR[emoji] || ['#c9a27a'])[0], 0, .5, 0, 1, 10); }
