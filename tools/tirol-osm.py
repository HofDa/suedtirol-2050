#!/usr/bin/env -S uv run
# /// script
# dependencies = ["osmium", "numpy"]
# ///
"""One OpenStreetMap download for all of North Tyrol instead of 244 questions to the
free Overpass servers. Writes what js/geo.js would have asked for (overpassQuery),
per municipality, for tools/tirol-karten.mjs:

  uv run tools/tirol-osm.py [austria.osm.pbf]

Without a file it downloads Geofabrik's extract of Austria (780 MB) to ~/.cache/suedtirol-2050/.
"""
import json, math, os, re, sys, urllib.request
from pathlib import Path
import numpy as np
import osmium
from osmium import osm
from osmium.filter import KeyFilter

ROOT = Path(__file__).resolve().parent.parent
CACHE = Path(os.environ.get('XDG_CACHE_HOME', Path.home() / '.cache')) / 'suedtirol-2050'
HALF = 1600
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else CACHE / 'austria.osm.pbf'
if not SRC.exists():
    print('downloading', SRC); SRC.parent.mkdir(parents=True, exist_ok=True)
    urllib.request.urlretrieve('https://download.geofabrik.de/europe/austria/austria-latest.osm.pbf', SRC)

# ETRS89 / UTM 32N -> latitude, longitude
def to_latlon(E, N):
    a, f, k0 = 6378137., 1 / 298.257222101, .9996
    e2 = f * (2 - f); ep = e2 / (1 - e2); e1 = (1 - math.sqrt(1 - e2)) / (1 + math.sqrt(1 - e2))
    m = N / k0; mu = m / (a * (1 - e2 / 4 - 3 * e2**2 / 64 - 5 * e2**3 / 256))
    p = mu + (3 * e1 / 2 - 27 * e1**3 / 32) * math.sin(2 * mu) + (21 * e1**2 / 16 - 55 * e1**4 / 32) * math.sin(4 * mu) + 151 * e1**3 / 96 * math.sin(6 * mu)
    c, t = ep * math.cos(p)**2, math.tan(p)**2
    n = a / math.sqrt(1 - e2 * math.sin(p)**2); r = a * (1 - e2) / (1 - e2 * math.sin(p)**2)**1.5; d = (E - 500000) / (n * k0)
    lat = p - n * math.tan(p) / r * (d**2 / 2 - (5 + 3 * t + 10 * c - 4 * c**2 - 9 * ep) * d**4 / 24)
    lon = (d - (1 + 2 * t + c) * d**3 / 6 + (5 - 2 * c + 28 * t - 3 * c**2 + 8 * ep + 24 * t**2) * d**5 / 120) / math.cos(p)
    return math.degrees(lat), math.degrees(lon) + 9

towns = json.load(open(ROOT / 'data/gemeinden-tirol.json'))
box = []
for m in towns:
    c = [to_latlon(m['E'] + i * HALF, m['N'] + j * HALF) for i in (-1, 1) for j in (-1, 1)]
    box.append([min(p[0] for p in c), min(p[1] for p in c), max(p[0] for p in c), max(p[1] for p in c)])
box = np.array(box); S, W, N, E = box.T
ALL = (S.min(), W.min(), N.max(), E.max())
hits = lambda s, w, n, e: np.nonzero((s <= N) & (n >= S) & (w <= E) & (e >= W))[0]

# the same choice as overpassQuery in js/geo.js
NATURAL = re.compile('^(water|wood|scrub|grassland|heath|bare_rock|scree|wetland|shingle)$')
AMENITY = re.compile('^(school|kindergarten|place_of_worship|townhall|library|marketplace|cinema|theatre|hospital|university|college|community_centre|arts_centre|fountain|youth_centre)$')
PLACE = re.compile('^(town|village|suburb|quarter|neighbourhood|hamlet)$')
HISTORIC = re.compile('^(castle|monument|memorial|ruins|tower|city_gate|church)$')
def want_node(t):
    g = t.get
    return bool(AMENITY.match(g('amenity', '')) or PLACE.match(g('place', '')) or g('natural') == 'tree' or g('tourism') in ('museum', 'attraction', 'viewpoint')
                or HISTORIC.match(g('historic', '')) or g('railway') in ('station', 'halt', 'tram_stop') or g('aerialway') == 'station')
WAY_KEYS = ('building', 'highway', 'railway', 'aerialway', 'waterway', 'landuse', 'leisure', 'amenity', 'tourism', 'historic')
want_way = lambda t: any(k in t for k in WAY_KEYS) or bool(NATURAL.match(t.get('natural', ''))) or t.get('place') == 'square'
want_rel = lambda t: any(k in t for k in ('building', 'landuse', 'leisure', 'amenity')) or t.get('natural') in ('water', 'wood', 'scrub', 'grassland') or t.get('place') == 'square' or (t.get('highway') == 'pedestrian' and t.get('area') == 'yes')

rels, parts = [], set()
for r in osmium.FileProcessor(str(SRC), osm.RELATION):
    t = dict(r.tags)
    if not want_rel(t): continue
    mem = [(m.ref, m.role) for m in r.members if m.type == 'w']
    rels.append((r.id, t, mem)); parts.update(ref for ref, _ in mem)
print(len(rels), 'areas made of several lines,', len(parts), 'lines', flush=True)

out = [[] for _ in towns]
def line(w):
    g = [(round(n.location.lat, 7), round(n.location.lon, 7)) for n in w.nodes if n.location.valid()]
    if not g: return None, None
    la, lo = [p[0] for p in g], [p[1] for p in g]
    return g, (min(la), min(lo), max(la), max(lo))
far = lambda b: b[0] > ALL[2] or b[2] < ALL[0] or b[1] > ALL[3] or b[3] < ALL[1]
geom = lambda g: [{'lat': a, 'lon': o} for a, o in g]

store = osmium.index.create_map('sparse_mem_array')
where = osmium.NodeLocationsForWays(store); where.ignore_errors()
for o in osmium.FileProcessor(str(SRC), osm.NODE).with_filter(KeyFilter('amenity', 'place', 'natural', 'tourism', 'historic', 'railway', 'aerialway')):
    la, lo = o.lat, o.lon
    if la < ALL[0] or la > ALL[2] or lo < ALL[1] or lo > ALL[3]: continue
    t = dict(o.tags)
    if want_node(t):
        for i in hits(la, lo, la, lo): out[i].append({'type': 'node', 'id': o.id, 'lat': la, 'lon': lo, 'tags': t})
print(sum(map(len, out)), 'points', flush=True)

lines = {}
class Read(osmium.SimpleHandler):
    def way(self, o):
        if not len(o.nodes): return
        p = o.nodes[0].location # far away from Tyrol: most of Austria
        if p.valid() and (p.lat > ALL[2] + .3 or p.lat < ALL[0] - .3 or p.lon > ALL[3] + .5 or p.lon < ALL[1] - .5): return
        part = o.id in parts
        if not part and not o.tags: return
        t = dict(o.tags); want = want_way(t)
        if not part and not want: return
        g, b = line(o)
        if g is None or far(b): return
        if part: lines[o.id] = (g, b)
        if want:
            for i in hits(*b): out[i].append({'type': 'way', 'id': o.id, 'tags': t, 'geometry': geom(g)})
osmium.apply(str(SRC), where, Read())
print(sum(map(len, out)), 'things', flush=True)

for id_, t, mem in rels:
    known = [(role, *lines[ref]) for ref, role in mem if ref in lines]
    if not known: continue
    b = [k[2] for k in known]; b = (min(x[0] for x in b), min(x[1] for x in b), max(x[2] for x in b), max(x[3] for x in b))
    for i in hits(*b): out[i].append({'type': 'relation', 'id': id_, 'tags': t, 'members': [{'type': 'way', 'role': r, 'geometry': geom(g)} for r, g, _ in known]})

(CACHE / 'tirol').mkdir(exist_ok=True)
order = {'node': 0, 'way': 1, 'relation': 2}
for m, els in zip(towns, out):
    els.sort(key=lambda e: (order[e['type']], e['id']))
    (CACHE / 'tirol' / f"{m['id']}.json").write_text(json.dumps({'elements': els}, ensure_ascii=False, separators=(',', ':')))
print('done:', CACHE / 'tirol')
