"""Bake the opposite bank from harbour-dispatch/dist/terrain-data.json.

Run with Python 3 and Shapely 2. Coordinates are east/south metres from
the same HK1980 origin as tolo-coastline.json. Only the result ships at runtime.
"""
import json
import sys
from random import Random
from pathlib import Path

from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon

from bake_cuhk_campus import Terrain, decode_blocks

DATA = Path(__file__).resolve().parents[1] / "data"


# Road/rail corridor traced from Lands Department WGS84 imagery at z16.
SPINE = [
    [1839, 3093], [1922, 2935], [1970, 2823], [2007, 2715], [2023, 2639], [2026, 2564],
    [2030, 2476], [2048, 2388], [2100, 2191], [2147, 2015], [2160, 1950], [2186, 1885],
    [2210, 1830], [2250, 1721], [2330, 1494], [2395, 1370], [2436, 1310], [2477, 1265],
    [2545, 1221], [2610, 1192], [2734, 1150], [2935, 1112], [3063, 1072], [3247, 1060],
    [3381, 1047], [3463, 1015]
]


def waterfront(source, coast):
    # The CSDI tiles straddle the Pak Shek Kok cut. The southern estates
    # live in the original harbour layer. Exclude the inland motorway,
    # covered rail and buildings beyond the foothills.
    shore = coast["oppositeShore"] + coast["southShore"][1:9]
    edge = LineString(shore)
    front = Polygon(shore + [(1920, 3188), (2080, 2550), (2580, 2220),
                             (3040, 1550), (3600, 1220), (3600, -31)])
    tiles = source["maOnShan"] + source["pakShekKok"] + [{"buildings": source["buildings"]}]
    blocks = []
    towers = []
    for tile in tiles:
        for key in ("skyline", "detail", "buildings"):
            for b in decode_blocks(tile.get(key)):
                if b["h"] < 12:
                    continue
                p = Polygon(b["ring"]).buffer(0)
                if not front.contains(p) or p.area < 130 or p.geom_type != "Polygon":
                    continue
                # A legacy block at Heng On overlaps a newer survey tower.
                if b["h"] > 40:
                    if any(p.intersection(t).area > 0.5 * p.area for t in towers if p.intersects(t)):
                        continue
                    towers.append(p)
                ring = p.simplify(1.5)
                if edge.distance(ring) < 8 or ring.length > 780:
                    continue
                points = [[round(x), round(y)] for x, y in list(ring.exterior.coords)[:-1]]
                assert Polygon(points).is_valid and front.contains(Polygon(points))
                blocks.append([b["h"], points])

    # Stylised landscape at the bases of the towers. Keep the crowns
    # off the water, the transport corridor and the building footprints.
    buildings = STRtree([Polygon(r) for _, r in blocks])
    transport = LineString(SPINE)
    rng = Random(283)
    trees = []
    for x in range(1480, 3560, 19):
        for y in range(890, 3188, 19):
            pt = Point(x + rng.randint(-5, 5), y + rng.randint(-5, 5))
            if not front.contains(pt) or edge.distance(pt) < 28 or transport.distance(pt) < 23:
                continue
            if (2310 < pt.x < 2540 and 1470 < pt.y < 1720) or (pt.x < 2800 and pt.y < 965):
                continue
            d = pt.distance(buildings.geometries[buildings.nearest(pt)])
            if 7 < d < 35 and rng.random() < .42:
                trees.append([int(pt.x), int(pt.y)])

    # Match the terrain's native 100 m spacing. Keep reclamation flat
    # through the last row of buildings, rising beyond the town.
    terrain = Terrain(source)
    heights = []
    for s in range(0, 4701, 100):
        row = []
        for e in range(1200, 6601, 100):
            h = terrain.sample(e, s)[0]
            fade = min(1, s / 400, (4700 - s) / 500, (6600 - e) / 500,
                       (e - 1200) / 500, max(0, (front.distance(Point(e, s)) - 90) / 300),
                       max(0, (e + s - 4500) / 200))
            row.append(round(h * fade))
        heights.append(row)
    return {
        "source": "https://github.com/kochiuyu/harbour-dispatch/blob/6595c2f31d90dae17a52b3a98cde83a510a8b786/dist/terrain-data.json",
        "credit": source["toloShores"]["maOnShanSource"],
        "terrain": "Harbour terrain grid, shore and edges tapered for the map",
        "origin": [1200, 0], "step": 100, "heights": heights,
        "spine": SPINE, "trees": trees, "blocks": blocks,
    }


if __name__ == "__main__":
    data = waterfront(json.loads(Path(sys.argv[1]).read_text()),
                      json.loads((DATA / "tolo-coastline.json").read_text()))
    print(len(data["blocks"]), "waterfront blocks")
    (DATA / "ma-on-shan.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
