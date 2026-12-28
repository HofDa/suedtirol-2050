// The two lands this website covers, and where their data comes from.
// A place in neither of them gets an invented landscape.
import {NORDTIROL} from './grenze-tirol.js';

export const REGIONS = {
  suedtirol: {
    id: 'suedtirol', page: 'suedtirol.html', prompt: 'South Tyrol (Alps)', heights: 'the Province of South Tyrol',
    name: {de: 'Südtirol', it: 'Alto Adige', en: 'South Tyrol'},
    credit: {de: 'Land Südtirol', it: 'Provincia di Bolzano', en: 'Province of South Tyrol'}, creditUrl: 'https://geoservices.buergernetz.bz.it',
    grid: 'data/grid.json', dem: 'data/dem.bin', inside: 'data/inside.bin', towns: 'data/gemeinden.json',
    wms: 'https://geoservices.buergernetz.bz.it/mapproxy/ows', photo: 'p_bz-Orthoimagery:Aerial-2023-RGB', photoYear: '2023',
  },
  tirol: {
    id: 'tirol', page: 'tirol.html', prompt: 'Tyrol, Austria (Alps)', heights: 'Land Tirol',
    name: {de: 'Nordtirol', it: 'Tirolo del Nord', en: 'North Tyrol'},
    credit: {de: 'Land Tirol – data.tirol.gv.at', it: 'Land Tirol – data.tirol.gv.at', en: 'Land Tirol – data.tirol.gv.at'}, creditUrl: 'https://www.tirol.gv.at/data/',
    grid: 'data/tirol-grid.json', dem: 'data/tirol-dem.bin', inside: 'data/tirol-inside.bin', towns: 'data/gemeinden-tirol.json',
    wms: 'https://gis.tirol.gv.at/arcgis/services/Service_Public/orthofoto/MapServer/WMSServer', photo: 'Image_Aktuell_RGB', photoYear: '2023–2025',
  },
};

// South Tyrol plus a margin, the extent of data/grid.json (EPSG:25832)
const SOUTH = {E0: 600000, E1: 775000, N0: 5113000, N1: 5226000};
const box = NORDTIROL.flat().reduce((b, v, i) => i % 2 ? [b[0], Math.min(b[1], v), b[2], Math.max(b[3], v)] : [Math.min(b[0], v), b[1], Math.max(b[2], v), b[3]], [Infinity, Infinity, -Infinity, -Infinity]);
function inNorthTyrol(E, N) {
  if (E < box[0] || E > box[2] || N < box[1] || N > box[3]) return false;
  let odd = false;
  for (const p of NORDTIROL) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if ((p[i + 1] > N) !== (p[j + 1] > N) && E < (p[j] - p[i]) * (N - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) odd = !odd;
  return odd;
}
/** 'tirol', 'suedtirol' or null, for a spot in ETRS89 / UTM 32N. */
export const regionOf = (E, N) => inNorthTyrol(E, N) ? 'tirol' : E > SOUTH.E0 && E < SOUTH.E1 && N > SOUTH.N0 && N < SOUTH.N1 ? 'suedtirol' : null;
/** Is there a height model and an aerial photo for this spot? */
export const covered = (E, N) => regionOf(E, N) !== null;
export const regionAt = (E, N) => REGIONS[regionOf(E, N) || 'suedtirol'];

/** The land of a class. Old classes know only a grid position, always in South Tyrol. */
export function regionOfPlace(place) {
  if (!place) return null;
  if (Number.isFinite(place.E) && Number.isFinite(place.N)) return regionOf(place.E, place.N);
  if (Number.isFinite(place.col) || /south tyrol/i.test(place.region || '')) return 'suedtirol';
  return place.region === REGIONS.tirol.prompt ? 'tirol' : null;
}
