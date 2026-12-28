"""Builds the base data for North Tyrol: uv run tools/tirol.py (from the project root).

  data/tirol-grid.json, data/tirol-dem.bin, data/tirol-inside.bin   200 m elevation grid
  data/gemeinden-tirol.json                                         the 244 municipalities
  js/grenze-tirol.js                                                the outline, simplified

Downloads about 60 MB into a cache folder in the system's temporary directory:
  * terrain: Land Tirol, 5 m model through the WCS (CC BY 4.0), scaled to 100 m by the server
  * Copernicus DEM GLO-90 for the neighbours (© DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH
    2014–2018, provided under COPERNICUS by the European Union and ESA)
  * border, municipalities and their centres: OpenStreetMap (ODbL); population: Wikidata (CC0)
"""
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "rasterio", "requests", "shapely", "pyproj"]
# ///
import email, json, re, tempfile, unicodedata
from pathlib import Path
import numpy as np, rasterio as rio, requests
from pyproj import Transformer
from rasterio.features import rasterize
from rasterio.io import MemoryFile
from rasterio.warp import reproject, Resampling
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import polygonize, unary_union

root = Path(__file__).parent.parent
cache = Path(tempfile.gettempdir())/'tirol-2050'; cache.mkdir(exist_ok=True)
STEP, MARGIN = 200, 10000
to = Transformer.from_crs(4326, 25832, always_xy=True)
UA = {'User-Agent': 'generic-client'}

def get(name, url, **kw):
    path = cache/name
    if not path.exists():
        r = requests.post(url, timeout=300, headers=UA, **kw) if 'data' in kw else requests.get(url, timeout=300, headers=UA, **kw)
        r.raise_for_status(); path.write_bytes(r.content)
    return path
osm = lambda name, q: json.loads(get(name, 'https://overpass-api.de/api/interpreter', data={'data': q}).read_text())['elements']

# ---------- the outline: North Tyrol and its exclave Jungholz, without East Tyrol ----------
state = osm('border.json', '[out:json][timeout:80];rel["ISO3166-2"="AT-7"]["boundary"="administrative"];out geom;')[0]
lines = [LineString([to.transform(p['lon'], p['lat']) for p in m['geometry']]) for m in state['members'] if m['role'] == 'outer']
parts = sorted(polygonize(unary_union(lines)), key=lambda p: -p.area)
north = unary_union([parts[0], parts[2]])
print('parts of Tyrol, km²:', [round(p.area/1e6) for p in parts[:3]])
outline = north.simplify(200)
rings = [g.exterior.coords[:-1] for g in getattr(outline, 'geoms', [outline])]
print('outline', [len(r) for r in rings], 'points, differs by', round(outline.symmetric_difference(north).area/1e6, 1), 'km²')
(root/'js/grenze-tirol.js').write_text('// North Tyrol, simplified to about 200 m (ETRS89 / UTM 32N, rings of E, N, E, N, ...). © OpenStreetMap contributors, ODbL.\n'
    '// Made by tools/tirol.py.\nexport const NORDTIROL = [' + ', '.join('['+','.join(str(round(v)) for xy in r for v in xy)+']' for r in rings) + '];\n')

# ---------- the elevation grid ----------
w, s, e, n = north.bounds
WEST, NORTH = int((w-MARGIN)//1000*1000), int(-(-(n+MARGIN)//1000)*1000)
W, H = int(-(-(e+MARGIN-WEST)//STEP)), int(-(-(NORTH-(s-MARGIN))//STEP))
transform, crs = rio.Affine(STEP, 0, WEST, 0, -STEP, NORTH), 'EPSG:25832'
def warp(src, data, resampling):
    out = np.full((H, W), np.nan, 'float32')
    reproject(data, out, src_transform=src.transform, src_crs=src.crs, src_nodata=np.nan, dst_transform=transform, dst_crs=crs, dst_nodata=np.nan, resampling=resampling)
    return out
box = (-18700, 180000, 170000, 293500) # EPSG:31254
raw = get('dgm100.bin', 'https://gis.tirol.gv.at/arcgis/services/Service_Public/terrain/MapServer/WCSServer?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage'
    f'&COVERAGEID=Coverage1&FORMAT=image/tiff&SUBSET=x({box[0]},{box[2]})&SUBSET=y({box[1]},{box[3]})&SCALESIZE=x({(box[2]-box[0])//100}),y({(box[3]-box[1])//100})').read_bytes()
with MemoryFile(raw[raw.index(b'II*\x00'):]) as f, f.open() as src:
    a = src.read(1).astype('float32'); a[~((a > 430) & (a < 3800))] = np.nan # outside Tyrol the service answers 0
    class At: transform = src.transform; crs = rio.crs.CRS.from_epsg(31254)
    land = warp(At, a, Resampling.average)
glo = np.full((H, W), np.nan, 'float32')
for lat in (46, 47):
    for lon in (9, 10, 11, 12, 13):
        name = f'Copernicus_DSM_COG_30_N{lat}_00_E{lon:03d}_00_DEM'
        with rio.open(get(name+'.tif', f'https://copernicus-dem-90m.s3.amazonaws.com/{name}/{name}.tif')) as src:
            part = warp(src, src.read(1).astype('float32'), Resampling.average)
        glo = np.where(np.isnan(glo), part, glo)
inside = rasterize([north], out_shape=(H, W), transform=transform, dtype='uint8').astype(bool)
core = rasterize([north.buffer(-300)], out_shape=(H, W), transform=transform, dtype='uint8').astype(bool) # cells at the border mix with zeros
dem = np.where(core & np.isfinite(land), land, glo)
assert np.isfinite(dem).all(), 'terrain gap'
d = (land-glo)[core & np.isfinite(land)]
print(f'grid {W} x {H} from {WEST}, {NORTH}; Land Tirol minus GLO-90: median {np.median(d):.1f} m, P5 {np.percentile(d, 5):.1f}, P95 {np.percentile(d, 95):.1f}; missing inside {np.isnan(land[core]).sum()}')
h = np.round(dem).astype(int)
# DEM2: difference to the prediction from left and above, zigzag, low bytes then high bytes (js/terrain.js)
pred = np.zeros_like(h); pred[1:, 1:] = h[1:, :-1]+h[:-1, 1:]-h[:-1, :-1]; pred[0, 1:] = h[0, :-1]; pred[1:, 0] = h[:-1, 0]
diff = h-pred; zz = np.where(diff >= 0, diff*2, -diff*2-1).ravel().astype('uint16')
(root/'data/tirol-dem.bin').write_bytes(b'DEM2'+(zz & 255).astype('uint8').tobytes()+(zz >> 8).astype('uint8').tobytes())
(root/'data/tirol-inside.bin').write_bytes(b'INS2'+np.packbits(inside.ravel(), bitorder='little').tobytes())

# ---------- the municipalities ----------
KREIS = {'701': 'innsbruck', '702': 'imst', '703': 'innsbruck_land', '704': 'kitzbuehel', '705': 'kufstein', '706': 'landeck', '708': 'reutte', '709': 'schwaz'}
towns = osm('gemeinden.json', '[out:json][timeout:80];area["ISO3166-2"="AT-7"]->.a;rel(area.a)["boundary"="administrative"]["ref:at:gkz"];out geom;')
places = osm('orte.json', '[out:json][timeout:80];area["ISO3166-2"="AT-7"]->.a;node(area.a)["place"~"^(city|town|village|hamlet|suburb)$"]["name"];out;')
node = {p['id']: p for p in places}
def slug(x):
    x = x.lower().replace('ä', 'ae').replace('ö', 'oe').replace('ü', 'ue').replace('ß', 'ss')
    return re.sub(r'[^a-z0-9]+', '_', unicodedata.normalize('NFKD', x).encode('ascii', 'ignore').decode()).strip('_')
q = 'SELECT ?gkz (MAX(?p) AS ?pop) WHERE { ?t wdt:P964 ?gkz; wdt:P1082 ?p. FILTER(STRSTARTS(?gkz, "7")) } GROUP BY ?gkz'
pop = {b['gkz']['value']: int(float(b['pop']['value'])) for b in json.loads(get('einwohner.json', 'https://query.wikidata.org/sparql', params={'query': q, 'format': 'json'}).read_text())['results']['bindings']}
plain = lambda x: slug(re.sub(r'^Sankt ', 'St. ', x))
out, seen = [], set()
for r in towns:
    gkz = r['tags']['ref:at:gkz'].split(';')[0]
    if gkz[:3] not in KREIS or len(gkz) != 5 or gkz in seen: continue
    seen.add(gkz)
    name = r['tags']['name'].replace('Sankt ', 'St. ')
    ring = unary_union(list(polygonize(unary_union([LineString([to.transform(p['lon'], p['lat']) for p in m['geometry']]) for m in r['members'] if m['type'] == 'way' and m['role'] in ('outer', '')]))))
    where = [m for m in r['members'] if m['type'] == 'node' and m['role'] in ('admin_centre', 'label')]
    where.sort(key=lambda m: m['role'])
    c, how = None, ''
    if where: c, how = (where[0]['lon'], where[0]['lat']), where[0]['role']
    if not c or where[0]['role'] == 'label':
        hit = [p for p in places if ring.contains(Point(*to.transform(p['lon'], p['lat']))) and (plain(p['tags']['name']) == plain(name) or plain(name).startswith(plain(p['tags']['name'])+'_'))]
        hit.sort(key=lambda p: ['city', 'town', 'village', 'suburb', 'hamlet'].index(p['tags']['place']))
        if hit: c, how = (hit[0]['lon'], hit[0]['lat']), 'place'
    if not c:
        hit = [p for p in places if p['tags']['place'] in ('town', 'village', 'hamlet') and ring.contains(Point(*to.transform(p['lon'], p['lat'])))]
        hit.sort(key=lambda p: (p['tags']['place'] != 'village', -int(p['tags'].get('population', 0) or 0)))
        c, how = (hit[0]['lon'], hit[0]['lat']), 'CHECK '+', '.join(p['tags']['name'] for p in hit[:5])
    E, N = map(round, to.transform(*c))
    if how.startswith('CHECK') or not ring.buffer(300).contains(Point(E, N)): print('  ', name, '→', how, E, N, 'inside' if ring.contains(Point(E, N)) else 'OUTSIDE')
    col, row = (E-WEST)/STEP, (NORTH-N)/STEP
    out.append({'id': slug(name), 'de': name, 'it': name, 'g': KREIS[gkz[:3]], 'E': E, 'N': N, 'el': int(h[int(row), int(col)]), 'pop': pop.get(gkz, 0)})
out.sort(key=lambda m: -m['pop'])
south = {m['id'] for m in json.loads((root/'data/gemeinden.json').read_text())}
twice = [m['id'] for m in out if m['id'] in south or sum(x['id'] == m['id'] for x in out) > 1]
print(len(out), 'municipalities; ids used twice:', twice, '; without population:', [m['de'] for m in out if not m['pop']])
print('people:', sum(m['pop'] for m in out), out[:4])
(root/'data/gemeinden-tirol.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))

# ---------- labels: towns and well-known peaks (peaks snap to the highest cell within 600 m) ----------
labels = []
for name in ('Innsbruck', 'Kufstein', 'Kitzbühel', 'Schwaz', 'Wörgl', 'Hall in Tirol', 'Telfs', 'Imst', 'Landeck', 'Reutte', 'Mayrhofen', 'Sölden', 'St. Johann in Tirol'):
    m = next(m for m in out if m['de'] == name)
    labels.append({'name': name, 'col': round((m['E']-WEST)/STEP, 1), 'row': round((NORTH-m['N'])/STEP, 1), 'kind': 'town'})
for name, lat, lon in (('Wildspitze', 46.8853, 10.8672), ('Zugspitze', 47.4211, 10.9863), ('Olperer', 47.0533, 11.6592), ('Hochfeiler', 46.9722, 11.7275), ('Hafelekar', 47.3125, 11.3856), ('Serles', 47.1242, 11.3806),
        ('Zuckerhütl', 46.9644, 11.1536), ('Parseierspitze', 47.1744, 10.4781), ('Großer Bettelwurf', 47.3450, 11.5200), ('Kitzbüheler Horn', 47.4764, 12.4306), ('Ellmauer Halt', 47.5619, 12.3025), ('Hohe Munde', 47.3483, 11.0906), ('Wilder Kaiser', 47.565, 12.33)):
    if name == 'Wilder Kaiser': continue
    x, y = to.transform(lon, lat); c0, r0 = int((x-WEST)/STEP), int((NORTH-y)/STEP)
    win = h[r0-3:r0+4, c0-3:c0+4]; j, i = np.unravel_index(win.argmax(), win.shape)
    labels.append({'name': name, 'col': c0-3+int(i)+.5, 'row': r0-3+int(j)+.5, 'kind': 'peak'}); print('  ', name, win.max(), 'm')
(root/'data/tirol-grid.json').write_text(json.dumps({'width': W, 'height': H, 'step': STEP, 'west': WEST, 'north': NORTH, 'crs': crs, 'labels': labels}, ensure_ascii=False))
