// Collects the map symbols the pages use into js/zeichen-pfade.js.
// npm pack @mapbox/maki @rapideditor/temaki (both CC0 1.0), unpack them, then
//   node tools/zeichen.mjs <maki>/icons <temaki>/icons
// Every symbol is one filled path on a 15 x 15 grid.
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const [maki, temaki] = process.argv.slice(2);
const MAKI = {
  info: 'information', camera: 'attraction', pin: 'marker', tower: 'observation-tower', home: 'home', building: 'building', homes: 'residential-community',
  market: 'grocery', school: 'school', library: 'library', music: 'music', health: 'doctor', cafe: 'cafe', stage: 'theatre', landmark: 'monument', tree: 'park',
  farm: 'farm', flower: 'florist', waterfall: 'waterfall', bridge: 'bridge', watermill: 'watermill', rail: 'rail', bus: 'bus', bike: 'bicycle', bikeshare: 'bicycle-share',
  car: 'car', water: 'water', playground: 'playground', ball: 'soccer', swim: 'swimming', skate: 'skateboard', bikepark: 'racetrack-cycling', factory: 'industry',
  star: 'star', church: 'religious-christian', worship: 'place-of-worship', castle: 'castle', manor: 'landmark-JP', inn: 'restaurant', hall: 'town-hall', garden: 'garden',
  monument: 'monument', museum: 'museum', view: 'viewpoint', heart: 'heart',
};
const TEMAKI = {
  rows: 'row_houses', cabin: 'cabin', playhouse: 'playhouse', fountain: 'fountain', climb: 'play_structure', together: 'social_facility', tools: 'tools', toolbox: 'toolbox',
  conifer: 'tree_needleleaved', broadleaf: 'tree_broadleaved', grapes: 'grapes', grass: 'grass', bed: 'garden_bed', plant: 'plant', reeds: 'swamp', turbine: 'wind_turbine',
  fire: 'campfire', geyser: 'geyser_from_ground', tram: 'tram', gondola: 'gondola_lift', shrub: 'shrub', shade: 'tree_and_bench', rocks: 'cliff_falling_rocks', wall: 'climbing_wall',
  lamp: 'desk_lamp', board: 'bulletin_board', hand: 'hand', chip: 'app_terminal', boulder: 'boulder2', gate: 'tall_gate', barn: 'barn', avenue: 'tree_row', islet: 'islet_tree',
  power: 'power', walk: 'pedestrian', glide: 'hang_gliding', compass: 'compass', snow: 'snow', ranges: 'mountain_range',
};
const rays = (() => { let d = 'M10.6 7.5a3.1 3.1 0 1 1-6.2 0 3.1 3.1 0 0 1 6.2 0z'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, p = (r, b) => `${(7.5 + Math.cos(a + b) * r).toFixed(2)} ${(7.5 + Math.sin(a + b) * r).toFixed(2)}`; d += `M${p(4.5, -.14)}L${p(6.9, -.1)}L${p(6.9, .1)}L${p(4.5, .14)}z`; } return d; })();
const CLOUD = 'M4 11.5a3 3 0 0 1-.4-5.97A4.2 4.2 0 0 1 11.6 6 2.8 2.8 0 0 1 11.3 11.5z';
// drawn for this project
const OWN = {
  fit: 'M1 1h5v2H3v3H1zM9 1h5v5h-2V3H9zM1 9h2v3h3v2H1zM12 9h2v5H9v-2h3z',
  more: 'M1 6h3v3H1zM6 6h3v3H6zM11 6h3v3h-3z',
  close: 'M3.1 1.9 7.5 6.3l4.4-4.4 1.2 1.2-4.4 4.4 4.4 4.4-1.2 1.2-4.4-4.4-4.4 4.4-1.2-1.2 4.4-4.4L1.9 3.1z',
  map: 'M1 3l4-1.7v10.9L1 13.9zM6 1.3l3.4 1.6v11L6 12.2zM10.4 2.9 14 1.2v10.9l-3.6 1.8z',
  video: 'M1 4h8.5v7H1zM10.5 6.4 14 4.2v6.6l-3.5-2.2z',
  sun: rays, cloud: CLOUD, moon: 'M12.8 9.6A6 6 0 1 1 6.1 2a4.9 4.9 0 0 0 6.7 7.6z',
  rain: 'M4 8.5a2.7 2.7 0 0 1-.4-5.4A4 4 0 0 1 11.4 3.6 2.5 2.5 0 0 1 11.2 8.5zM4.3 9.8h1.4l-.9 3.7H3.4zM7.2 9.8h1.4l-.9 3.7H6.3zM10.1 9.8h1.4l-.9 3.7H9.2z',
  sound: 'M1 5h2.8L8 1.5v12L3.8 10H1zM9.6 4.4a4 4 0 0 1 0 6.2l-.9-1a2.7 2.7 0 0 0 0-4.2zM11.6 2.3a6.8 6.8 0 0 1 0 10.4l-.9-1a5.4 5.4 0 0 0 0-8.4z',
  mute: 'M1 5h2.8L8 1.5v12L3.8 10H1zM9.4 6.1l1-1 1.5 1.5 1.5-1.5 1 1-1.5 1.4 1.5 1.5-1 1-1.5-1.5-1.5 1.5-1-1 1.5-1.5z',
  play: 'M3 1.5 13 7.5 3 13.5z', pause: 'M3 2h3.4v11H3zM8.6 2H12v11H8.6z',
  search: 'M6 1a5 5 0 0 1 4 8l4 4-1.3 1.2-4-4A5 5 0 1 1 6 1zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z',
  print: 'M4 1h7v3H4zM1 5h13v6h-2V8.5H3V11H1zM4 9.5h7V14H4z',
  speech: 'M1 2h13v8.6H7.4L4 14v-3.4H1z', flag: 'M3 1h1.6v.8H13L10.8 5 13 8.2H4.6V14H3z',
  solar: 'M3.4 2h3.6v2.6H2.8zM8 2h3.6l.6 2.6H8zM2.6 5.6H7v2.6H2zM8 5.6h4.4l.6 2.6H8zM6.6 9.2h1.8v2.4h2.4V13H4.2v-1.4h2.4z',
  battery: 'M1 4h11v2h2v3h-2v2H1zM2.6 5.6v3.8h2V5.6zM5.6 5.6v3.8h2V5.6z',
  tick: 'M2.6 6.6 6 10l6.4-7 1.5 1.3L6.1 12.9 1.2 8z',
};
// two decimals are plenty; a symbol on another grid keeps its size in front of a bar
const short = d => {
  let out = '';
  for (const [, c, args] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const n = [], arc = c.toLowerCase() === 'a';
    // the two flags of an arc are single digits, often without a space after them
    for (let rest = args; (rest = rest.replace(/^[\s,]+/, ''));) {
      const m = arc && [3, 4].includes(n.length % 7) ? /^[01]/.exec(rest) : /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/.exec(rest);
      n.push(+(+m[0]).toFixed(2)); rest = rest.slice(m[0].length);
    }
    out += c + n.map((v, i) => (i && v >= 0 ? ' ' : '') + String(v).replace(/^(-?)0\./, '$1.')).join('');
  }
  return out;
};
const read = (dir, file) => {
  const s = readFileSync(join(dir, file + '.svg'), 'utf8').replace(/&#x[A9];/gi, ' ');
  const d = [...s.matchAll(/\sd="([^"]+)"/g)].map(m => short(m[1])); if (!d.length) throw new Error(file);
  const box = +/viewBox="0 0 ([\d.]+)/.exec(s)[1];
  return (box === 15 ? '' : box + '|') + d.join('');
};
const out = {};
for (const [k, f] of Object.entries(MAKI)) out[k] = read(maki, f);
for (const [k, f] of Object.entries(TEMAKI)) out[k] = read(temaki, f);
Object.assign(out, OWN);
writeFileSync(new URL('../js/zeichen-pfade.js', import.meta.url), `// Made by tools/zeichen.mjs. Symbols from Maki and Temaki (CC0 1.0), the rest drawn for this project.\nexport const PATHS = {\n${Object.entries(out).map(([k, d]) => `  ${k}: '${d}',`).join('\n')}\n};\n`);
console.log(Object.keys(out).length, 'symbols');
