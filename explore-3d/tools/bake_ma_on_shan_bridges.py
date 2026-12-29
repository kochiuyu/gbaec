"""Build the continuous upper walk and cut doorways in the adjoining facades.

Run with Shapely 2 after baking the town. Coordinates and references are in
MA-ON-SHAN-TOWN.md. A single union keeps internal rails out of junctions.
"""
import json
from pathlib import Path

from shapely import get_parts
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

DATA = Path(__file__).resolve().parents[1] / 'data'
town = json.loads((DATA / 'ma-on-shan-town.json').read_text())
shore = json.loads((DATA / 'ma-on-shan.json').read_text())
bridges = town['bridges']
# Surveyed stair alignments, foot to upper landing. The last short section
# is level so a walker can turn onto the bridge before leaving the stair.
stairs = [
    [[2747.6,1133.8], [2736,1137.2], [2720.5,1137.5]],
    [[4015.1,608.3], [4030.4,604.3]],
]
# Unpaid links and shopping galleries only. Short returns inside the
# building entrances are schematic where no interior way was mapped.
links = [
    [[2784.8,1142.6], [2789.7,1162.8]],
    [[2717.5,1139.6], [2712.8,1121.5], [2749.8,1110.4], [2753.3,1123.8]],
    [[2798.8,1110], [2795,1097.7], [2840.2,1085.2], [2845.1,1102.8]],
    [[2794.7,1184.9], [2803.2,1216], [2872.1,1195.4], [2862.7,1163.7]],
    [[2803.2,1216], [2741.1,1234.9], [2733.9,1203.9]],
    [[2741.1,1234.9], [2665,1258], [2659.8,1230.8]],
    [[2642.2,1165.9], [2640.5,1159]],
    [[4044.3,639.1], [4046.8,649.4], [4054.3,682]],
    [[4027.7,583.3], [4030,576.9]],
    [[3965.4,701.6], [4054.3,682], [4095.3,672.2]],
    [[3967.4,709.6], [3969,716]],
    [[4056.1,689.1], [4057.5,695.3]],
    [[4097.1,679.9], [4098.6,686.2]],
    [stairs[0][-1], [2717.5,1139.6]],
    [stairs[1][-1], [4036.2,602.8]],
]


def coords(g):
    return [[round(x, 3), round(z, 3)] for x,z in g.coords]


def lines(g):
    return [coords(p) for p in get_parts(g) if p.geom_type == 'LineString' and p.length > .01]


def outline(paths, radius):
    return unary_union([LineString(p).buffer(radius, quad_segs=4, join_style='mitre',
                                            mitre_limit=1.5) for p in paths])


def bake():
    routes = bridges + links
    deck = outline(routes, 2)
    entrances = outline(stairs, 1.66)
    # Keep the stairwell open at the high end, with no fascia or guardrail
    # projecting across the last tread.
    openings = outline(routes, 2.12).union(entrances)
    walls = deck.boundary.difference(entrances)
    footprints = []
    cuts = {}
    for group, data in [('shore', shore), ('town', town)]:
        for i, (_, ring, *_) in enumerate(data['blocks']):
            if group == 'shore' and i == 190:
                continue
            poly = Polygon(ring)
            if not poly.intersects(openings):
                continue
            footprints.append(poly)
            if poly.boundary.intersects(openings):
                cuts[f'{group}-{i}'] = lines(poly.boundary.difference(openings))
    inside = unary_union(footprints).buffer(.12)
    # Indoor sections at the station and Ma On Shan Plaza use tiled walls.
    interior = inside.union(outline([links[0], links[7], links[9], bridges[1]], 2.14))
    slabs = [[coords(p.exterior)[:-1], [coords(h)[:-1] for h in p.interiors]]
             for p in get_parts(deck)]
    assert len(slabs) == 2
    return dict(links=links, stairs=stairs, slabs=slabs, cuts=cuts,
                gallery=lines(walls.intersection(interior)),
                rail=lines(walls.difference(interior)))


if __name__ == '__main__':
    data = bake()
    (DATA / 'ma-on-shan-bridges.json').write_text(json.dumps(data, separators=(',', ':'))+'\n')
