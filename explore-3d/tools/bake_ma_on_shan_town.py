"""Bake the inland town in survey metres. Run with a Hong Kong OSM PBF
and a directory of LandsD Building *FeatureServer/0* JSON queries (block*,
outSR=2326, geometryPrecision=1, including OBJECTID, TopHeight, BaseHeight,
BuildingNameEN and Status). See MA-ON-SHAN-TOWN.md. Requires pyosmium,
pyproj and Shapely 2. No network requests are made at runtime.
"""
import json
import sys
from pathlib import Path
from random import Random

import osmium
import pyproj
from shapely import STRtree, get_parts, maximum_inscribed_circle, prepare
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import linemerge, unary_union

DATA = Path(__file__).resolve().parents[1] / 'data'
xf = pyproj.Transformer.from_crs(4326, 2326, always_xy=True)
E, N = xf.transform(114.2045, 22.4352)
shore = json.loads((DATA / 'tolo-coastline.json').read_text())
bank = shore['oppositeShore'] + [p for p in shore['southShore'] if p[0] >= 1440 and p[1] > 2560]
waterfront = json.loads((DATA / 'ma-on-shan.json').read_text())
area = Polygon(bank + [(1330, 3500), (1740, 3790), (2380, 3750), (2520, 3200),
                       (2700, 2390), (3040, 1900), (3610, 1570), (4200, 1170),
                       (4620, 830), (4620, 509), (4250, 507), (4080, 300), (4130, -25)])
assert area.is_valid
prepare(area)


def line(g):
    return [[round(x, 1), round(y, 1)] for x, y in g.coords]


def ring(g):
    return line(g.exterior)[:-1]


class Survey(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.ways = []

    def way(self, way):
        if not any(114.217 < p.lon < 114.25 and 22.40 < p.lat < 22.436
                   for p in way.nodes if p.location.valid()):
            return
        pts = [xf.transform(p.lon, p.lat) for p in way.nodes if p.location.valid()]
        if len(pts) > 1:
            self.ways.append((way.id, dict(way.tags), [(round(x-E, 1), round(N-y, 1)) for x, y in pts]))


def build(stations, source):
    old = [(h, Polygon(r)) for h, r in waterfront['blocks']]
    index = STRtree([g for h, g in old])
    records = {}
    for e in range(1600, 4800, 800):
        for s in range(0, 4000, 800):
            if not 2400 < e+s < 6650:
                continue
            tile = source / f'block{e}_{s}'
            result = json.loads(tile.read_text())
            if result.get('exceededTransferLimit'):
                raise ValueError(f'Incomplete building tile {tile}')
            for feature in result['features']:
                records[feature['attributes']['OBJECTID']] = feature
    blocks = []
    for _, f in sorted(records.items()):
        a = f['attributes']
        if a['Status'] != 'Active' or not a['TopHeight'] or a['BaseHeight'] is None:
            continue
        height = round(a['TopHeight'] - a['BaseHeight'], 1)
        if height < 3 or a['BuildingNameEN'] == 'MTR WU KAI SHA STATION':
            continue
        g = Polygon([(x-E, N-y) for x, y in f['geometry']['rings'][0]]).buffer(0)
        if g.area < 55 or not area.contains(g.centroid) or g.geom_type != 'Polygon':
            continue
        # A tower and its podium can legitimately share the same footprint.
        # Keep tall towers over old podiums, reject repeat outlines and roof plant.
        if any(g.intersection(old[j][1]).area > g.area*.36 and (old[j][0]>40 or height<40)
               for j in index.query(g)):
            continue
        if g.intersects(stations) and g.intersection(stations).area > g.area*.25:
            continue
        g = g.simplify(.82 if height > 40 else 1.25)
        if g.area < 55:
            continue
        core = []
        if height > 42:
            pole = maximum_inscribed_circle(g, tolerance=.45)
            core = [*line(pole)[0], round(min(7, pole.length*.86),1)]
        blocks.append([height, ring(g), *core])
    shapes = [Polygon(r).buffer(0) for _,r,*_ in blocks]
    tree = STRtree(shapes)
    return [b for i,b in enumerate(blocks) if not any(
        j < i and abs(b[0]-blocks[j][0]) < 5 and
        shapes[i].intersection(shapes[j]).area > .6*min(shapes[i].area,shapes[j].area)
        for j in tree.query(shapes[i]))]


def spans(paths, mask, tolerance, minimum):
    if not paths:
        return []
    merged = unary_union(paths).intersection(mask)
    if merged.geom_type == 'MultiLineString':
        merged = linemerge(merged)
    return [line(p.simplify(tolerance)) for p in get_parts(merged)
            if p.geom_type == 'LineString' and p.length > minimum]


def bake(ways, source):
    stations = unary_union([Polygon(r) for i,t,r in ways if t.get('railway') == 'station'])
    blocks = build(stations, source)
    buildings = unary_union([Polygon(r).buffer(.3) for h,r,*_ in blocks+waterfront['blocks']])
    roads, rails, paths, cycle, parks, courts = {}, [], [], [], [], []
    bridges = []
    # The previous east shelf ran straight across the bay at Whitehead.
    # Follow the coast south from the edge of the Tolo terrain tile.
    coast = linemerge([r for i,t,r in ways if i == 667134515] +
                      [r for i,t,r in ways if t.get('natural')=='coastline'
                       and 4350 < r[0][0] < 4700 and r[0][1]>100])
    inlet = line(coast.simplify(5))
    if inlet[0][0]<inlet[-1][0]:
        inlet.reverse()
    inlet = [p for p in inlet if p[1]>=235] + [[4082.9,235],[4100,0]]
    widths = dict(motorway=5.5,primary=4.7,secondary=4,tertiary=3.6,
                  unclassified=3.3,residential=3.1,service=2.25)
    for i,t,r in ways:
        h = t.get('highway','')
        g = LineString(r)
        if not area.intersects(g) or t.get('tunnel') or t.get('indoor')=='yes':
            continue
        if i in (150664504,150664623,218817220,256670647,256670648,256670650,
                 256538248,263063575,263063578,263063579):
            bridges.append(line(g))
        if t.get('railway')=='rail' and not t.get('service'):
            rails.append(g)
        if h in widths or h.endswith('_link'):
            if h=='service' and (g.length<28 or t.get('service')=='parking_aisle'):
                continue
            width = widths.get(h,2.8)
            if t.get('lanes')=='1':
                width = min(width,2.55)
            roads.setdefault(width,[]).append(g)
        if (h in ('path','footway','pedestrian','cycleway') and not t.get('bridge')
                and t.get('area')!='yes' and t.get('layer','0')=='0'):
            (cycle if h=='cycleway' else paths).append(g)
        if not g.is_ring or not area.contains(g.centroid):
            continue
        if t.get('leisure') in ('park','garden','recreation_ground') or t.get('amenity')=='school':
            parks.append([int(t.get('amenity')=='school'),ring(Polygon(r).simplify(2))])
        if t.get('leisure') in ('pitch','swimming_pool'):
            p = Polygon(r)
            if p.area<80 or buildings.intersection(p).area>p.area*.1:
                continue
            sport = 'pool' if t['leisure']=='swimming_pool' else t.get('sport','')
            courts.append([sport,ring(p.simplify(.55))])
    # Keep the hand-traced seafront (including its cycle track and roundabout).
    limit = Polygon([*bank,(1410,3330),(1520,3200),(1870,2970),(1980,2650),(1960,2350),
                     (2120,2140),(2205,1850),(2260,1670),(2410,1330),(2580,1205),
                     (3000,1090),(3270,1040),(3360,740),(3460,590),(3610,330),(3600,-31)])
    inland = area.difference(limit.buffer(0)).union(LineString(waterfront['spine']).buffer(24))
    streets = [[w,g] for w,lines in sorted(roads.items()) for g in spans(lines,inland,1.1,4)]
    tracks = spans(rails,area,.44,5)
    lanes = unary_union([LineString(g).buffer(w+1.45,quad_segs=2) for w,g in streets])
    trails = inland.difference(buildings.buffer(2,quad_segs=2))
    cycles = spans(cycle,trails,.75,.5)
    walks = spans(paths,trails,.85,.5)
    avoid = unary_union([buildings,lanes,stations,*[Polygon(g).buffer(0) for _,g in courts],
                         *[LineString(g).buffer(2,quad_segs=2) for g in tracks+cycles+walks]])
    plantable = inland.difference(avoid.buffer(4,quad_segs=2))
    prepare(plantable)
    rng = Random(452)
    # Keep existing seafront landscaping except where a new road or
    # path would intersect an old crown. Space avenue planting separately.
    blocked = avoid.buffer(4,quad_segs=2)
    prepare(blocked)
    prune = [i for i,p in enumerate(waterfront['trees']) if blocked.contains(Point(p))]
    trees = []
    for width,coords in streets:
        if width<3:
            continue
        for side in (-1,1):
            edge = LineString(coords).offset_curve(side*(width+7),quad_segs=2)
            for step in range(9,int(edge.length),22):
                pt = edge.interpolate(step)
                if plantable.contains(pt):
                    trees.append([round(pt.x),round(pt.y)])
    for _ in range(12500):
        x,z = rng.randrange(1400,4580),rng.randrange(0,3750)
        if plantable.contains(Point(x,z)):
            trees.append([x,z])
    # Dense groves along the undeveloped slopes, behind the estates.
    grove = plantable.intersection(area.exterior.buffer(180))
    prepare(grove)
    for _ in range(23000):
        x,z = rng.randrange(1820,4450),rng.randrange(90,3650)
        if grove.contains(Point(x,z)) and x+z>4400:
            trees.append([x,z])
    # Ease the old low-resolution massif into the extended urban shelf.
    origin = waterfront['origin']
    ridge = []
    for j,row in enumerate(waterfront['heights']):
        for i,h in enumerate(row):
            pt = Point(origin[0]+i*waterfront['step'],origin[1]+j*waterfront['step'])
            if h and area.distance(pt)<380:
                ridge.append([i,j,round(h*max(0,(area.distance(pt)-145)/235))])
    return dict(credit='Lands Department, HKSAR Government (Building) / © OpenStreetMap contributors, ODbL',
                blocks=blocks,streets=streets,tracks=tracks,cycles=cycles,walks=walks,
                parks=parks,courts=courts,trees=trees,prune=prune,ridge=ridge,
                bridges=bridges,inlet=inlet)


if __name__ == '__main__':
    survey = Survey()
    survey.apply_file(sys.argv[1],locations=True)
    data = bake(survey.ways,Path(sys.argv[2]))
    for key, values in data.items():
        print(key,len(values))
    (DATA / 'ma-on-shan-town.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
