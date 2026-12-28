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
from shapely.ops import polylabel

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


# Housing groups keyed by rounded survey centroids, independent of tile order.
# The first tower carries the roof label. See the MTR street plans for Ma On
# Shan, Heng On and Tai Shui Hang (mos.pdf, heo.pdf and tsh.pdf respectively).
# Each palette approximates the wall, inset bays and glazing in daylight.
ESTATES = [
    ("Bayshore Towers", 1, ['f4f8f8', 'd3e2ee', '52748a'],
     [(2721, 1107), (2677, 1083), (2690, 1112), (2818, 1078), (2842, 1034), (2846, 1066)]),
    ("Vista Paradiso", 1, ['f3c2a0', 'c78872', '37716e'],
     [(2119, 1707), (2019, 1653), (1991, 1780), (2001, 1739), (2054, 1671), (2087, 1689), (2152, 1726), (2183, 1744), (2162, 1807), (2083, 1778), (2027, 1795)]),
    ("Kam Fung Court", 1, ['c0efdc', '9fcfbb', '405966'],
     [(2110, 1426), (2091, 1476), (2147, 1343), (2181, 1275), (2207, 1228), (2235, 1181), (2061, 1562), (2131, 1590), (2194, 1563)]),
    ("Ocean View", 1, ['e5c69e', 'bd9575', '356d78'],
     [(1880, 2315), (1917, 2378), (1871, 2355), (1911, 2290), (1949, 2289)]),
    ("Sunshine City", 1, ['fad5bb', 'c69179', '634e4a'],
     [(2715, 1280), (2641, 1285), (2676, 1292), (2718, 1221), (2753, 1268), (2876, 1229), (2878, 1171), (2936, 1211)]),
    ("Kam Tai Court", 1, ['eee9d9', 'afc4c4', '385364'],
     [(1677, 2982), (1745, 2851), (1702, 2938), (1665, 3079), (1654, 3019), (1726, 2890), (1629, 3055), (1767, 2999), (1740, 3041), (1711, 3079), (1677, 3124), (1639, 3157)]),
    ("Heng On Estate", 1, ['f3f2e8', 'd0d6d9', '747175'],
     [(2422, 1950), (2348, 1911), (2533, 1948), (2505, 2175), (2410, 2140), (2608, 2011), (2571, 2120)]),
    ("Villa Oceania", 2, ['f7e9dd', 'ce978d', '436372'],
     [(2895, 895), (2864, 904), (2929, 892), (2957, 909), (2884, 963), (2873, 933), (2971, 938)]),
    ("Villa Athena", 2, ['efc392', 'ac7663', '514844'],
     [(3311, 998), (3107, 1009), (3140, 1005), (3173, 1002), (3206, 1004), (3344, 990), (3374, 977), (3403, 961), (3429, 942), (3454, 920)]),
    ("Ma On Shan Centre", 2, ['eadac6', 'c7b29e', '585659'],
     [(2944, 1001), (2927, 1065), (2980, 990), (2893, 1075)]),
    ("The Waterside", 2, ['e3d6cf', 'b6afaf', '5d6180'],
     [(2457, 1177), (2410, 1170)]),
    ("Chung On Estate", 2, ['efcdc8', 'dca7a3', '605863'],
     [(2215, 1381), (2210, 1450), (2297, 1231), (2394, 1325), (2361, 1303)]),
    ("Baycrest", 2, ['e9ddd3', 'b2c2c1', '4f656b'],
     [(1998, 1879), (1984, 1938), (1959, 1919), (1969, 1889), (2008, 1849), (1990, 1825)]),
    ("Oceanaire", 2, ['f5f5ec', 'd1e2e4', '476875'],
     [(1961, 2147), (1910, 2211), (1934, 2176), (2002, 2156), (2008, 2201), (2004, 2243)]),
    ("La Costa", 2, ['ecf9f4', '95c8cb', '306779'],
     [(1872, 2421), (1858, 2460)]),
    ("Sausalito", 2, ['eedaca', '9bb7b2', '275b63'],
     [(1836, 2532), (1816, 2605), (1851, 2618), (1890, 2571), (1882, 2602), (1873, 2540)]),
    ("Mountain Shore", 2, ['e2d6c7', 'c5b7ab', '525964'],
     [(1841, 2698), (1844, 2802), (1863, 2758), (1881, 2713), (1806, 2683)]),
    ("Kam On Court", 2, ['ece2d3', 'cdb8a5', '6b766c'],
     [(2220, 2063), (2278, 2093), (2260, 2005)]),
    ("Fok On Garden", 2, ['eee7e1', 'd3b9ac', '575f6b'],
     [(2499, 1134)]),
    ("The Tolo Place", 2, ['f0d9bd', 'd0ae92', '4c5864'],
     [(2648, 1120), (2602, 1096), (2610, 1162)]),
]


def housing_estates(blocks):
    lookup = {}
    for i, (height, ring) in enumerate(blocks):
        if height > 40:
            shape = Polygon(ring)
            lookup[tuple(map(round, shape.centroid.coords[0]))] = (i, shape)
    estates = []
    for name, tier, palette, keys in ESTATES:
        towers = []
        for key in keys:
            index, shape = lookup.pop(key)
            # The arithmetic centre can fall between wings. Fit roof plant
            # inside the outline and keep the label over the same core.
            core = polylabel(shape, tolerance=.4)
            radius = min(7, int(core.distance(shape.boundary) - .2))
            assert radius >= 2
            towers.append([index, round(core.x, 1), round(core.y, 1), radius])
        estates.append({"name": name, "tier": tier, "palette": [int(c, 16) for c in palette],
                        "towers": towers})
    return estates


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
                if edge.distance(ring) < 8:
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
        "estates": housing_estates(blocks),
        "spine": SPINE, "trees": trees, "blocks": blocks,
    }


if __name__ == "__main__":
    data = waterfront(json.loads(Path(sys.argv[1]).read_text()),
                      json.loads((DATA / "tolo-coastline.json").read_text()))
    print(len(data["blocks"]), "waterfront blocks")
    (DATA / "ma-on-shan.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
