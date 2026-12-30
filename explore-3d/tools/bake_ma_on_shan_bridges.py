"""Build the continuous upper walk and cut doorways in the adjoining facades.

Run with Shapely 2 after baking the town. Coordinates and references are in
MA-ON-SHAN-TOWN.md. A single union keeps internal rails out of junctions.
"""
import json
import math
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
    [[2730,1017], [2742.5,1013.4]],
    [[2827.6,1295.6], [2837.93,1293.382]],
]
# Two long flights with a level turn beside the park. All three branches
# meet the same covered crossing over On Chun Street.
park_ramp = [[2739.7,1005.2], [2699.6,1016.265], [2697.3,1016.9],
             [2698.8,1021.7], [2701.1,1021.038], [2740.5,1009.7]]
park_lift = [[2745.8,1008.2], [2750.4,1006.8]]
# The exposed west return follows the embankment of way 169271435
# before crossing the garden on 620136041. Keep the shelter junction
# at ground level and end the climb just short of the clock pavilion.
garden_ramp = [[2778.7,1316.8], [2778,1320.1], [2778.1,1325.8], [2779.9,1331.5],
               [2783.7,1338], [2788.3,1341.2], [2793.8,1343.7], [2801.1,1344.1],
               [2807.6,1343], [2833.65,1337.438]]
assert town['walks'][818][::-1] == [p for p in garden_ramp if p in town['walks'][818]]
garden_lifts = [[[2823.1,1288.9], [2828.9,1287.4]], [[2846.6,1377], [2848.6,1384.5]]]
garden_link = [[2803.2,1216], [2815.6,1261], garden_lifts[0][0], [2824.403,1293.22],
               [2824.7,1294.3], [2835.7,1337], garden_lifts[1][0]]
garden_doors = [[2833.78,1381.77], [2836.8,1380.7], [2839.9,1379.6], garden_link[-1],
                [2858,1372.5], [2860.98,1371.325]]
garden_turn = [garden_link[3], [2838.867,1289.245], [2839.858,1292.852], stairs[3][-1]]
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
    [bridges[0][0], [2768.8,1086.4], [2756.1,1042.3], [2747,1012.1],
     park_lift[0], park_ramp[-1]],
    [stairs[2][-1], [2747,1012.1]],
    park_lift,
    [[2749.8,1110.4], [2795,1097.7]],
    # Sunshine City Phase 4 to the shared Phase 3 and Phase 1 landing.
    # Extend both surveyed doors 3.2 m into the podiums as short lobbies.
    garden_link, garden_doors,
    # Allow a level turn at the top of the stair without narrowing the
    # return flight below the overhead gallery.
    garden_turn,
    [garden_link[5], garden_ramp[-1]],
    *garden_lifts,
]


def coords(g):
    return [[round(x, 3), round(z, 3)] for x,z in g.coords]


def lines(g):
    return [coords(p) for p in get_parts(g) if p.geom_type == 'LineString' and p.length > .01]


def outline(paths, radius):
    return unary_union([LineString(p).buffer(radius, quad_segs=4, join_style='mitre',
                                            mitre_limit=1.5) for p in paths])


# Unpaid passages. First point of each approach is the street landing.
# End the slope before the junction so that the full turn is level.
subways = [
    [[2180.9,1860.5], [2184.5,1864.5], [2183.7,1866.7], [2179.9,1890.1],
     [2177.3,1903.1], [2175,1910.8], [2182.7,1913.3], [2193.7,1917.2],
     [2210.6,1923.1], [2230.5,1929.8]],
    [[1784.7,3013.6], [1785.9,3012], [1789.6,3014.6], [1806.6,3025],
     [1815.7,3030], [1827.7,3036.6], [1838.6,3042.6], [1847,3047.4],
     [1874.8,3064], [1902.5,3086], [1907.8,3086.1], [1911.3,3081.4]],
    [[1807.8,3023.1], [1806.6,3025]],
    [[1873,3067], [1874.8,3064]],
    [[1889,3106], [1895.4,3098], [1900.1,3090.7], [1902.5,3086]],
    [[1788.5,3008.1], [1785.9,3012]],
]
approaches = [
    ('steps', [2222.9,1954.8], subways[0][-1]),
    ('steps', [2169,1856.2], subways[0][0]),
    ('ramp', [2249.1,1870.3], subways[0][-1]),
    ('steps', [1862.8,3083.6], subways[3][0]),
    ('steps', [1814.8,3012.1], subways[2][0]),
    ('steps', [1773.4,3030.6], subways[1][0]),
    ('steps', [1917,3072.4], subways[1][-1]),
    ('ramp', [1861.4,3147.3], subways[4][0]),
    ('ramp', [1816.7,2954.5], subways[5][0]),
]
# Cross-passage axes, half-width and side of the fare line. The public
# route passes beside the barrier, never through the paid platform core.
halls = [
    [links[0][0], links[0][1], 6, -1],
    [links[7][1], links[7][2], 6, 1],
    [subways[0][7], subways[0][8], 5, -1],
    [subways[1][5], subways[1][7], 5, -1],
]


def hall_area(entries):
    return unary_union([LineString([a,b]).buffer(width, cap_style='flat')
                        for a,b,width,_ in entries])


# Platform axes follow the space between the two surveyed tracks, ordered
# with the halls above. Distances are measured from the station roof centre.
# MTR plans supply the relative lift positions, not shaft survey coordinates.
def station(key, hall, x, z, yaw, offset, extent, shaft, floor, platform):
    c, s = math.cos(yaw), math.sin(yaw)
    def at(u):
        return [round(x+c*u-s*offset,3), round(z+s*u+c*offset,3)]
    ends = [at(-extent), at(extent)]
    gate = LineString([at(-130), at(130)]).intersection(LineString(hall[:2]))
    assert gate.geom_type == 'Point'
    return dict(id=key+'-station', gate=coords(gate)[0], lift=at(shaft),
                ends=ends, floor=floor, platform=platform)


stations = [
    station('ma-on-shan', halls[0], 2792,1151,-.301,.15,87,13,10.5,19.15),
    station('wu-kai-sha', halls[1], 4054,668,-.227,.6,77,-26,10.5,19.15),
    station('heng-on', halls[2], 2188,1959,-1.232,.6,86,58,.38,14.75),
    station('tai-shui-hang', halls[3], 1885,2947,-1.121,1.35,90,-9,.38,14.75),
]


def paid(entries):
    return unary_union([LineString([r['gate'],r['lift']]).buffer(3.4, cap_style='square')
                        for r in entries])


def lower_level():
    stairs = []
    openings = []
    routes = list(subways)
    for kind,a,b in approaches:
        p = coords(LineString([a, LineString([a,b]).interpolate(-2.6)]))[-1]
        stairs.append([kind,a,p])
        openings.append(LineString([a,p]).buffer(1.8, cap_style='flat'))
        routes.append([p,b])
    # The open end of each roof is flush with its stairwell. Subtract
    # the same footprints from the land and the subway ceiling.
    holes = unary_union(openings)
    assert len(get_parts(holes)) == len(stairs)
    floor = outline(routes, 2).union(hall_area(halls[2:])).union(paid(stations[2:])).difference(holes)
    assert len(get_parts(floor)) == 2 and all(not p.interiors for p in get_parts(floor))
    return dict(routes=routes, approaches=stairs,
                holes=[coords(p.exterior)[:-1] for p in openings],
                floors=[coords(p.exterior)[:-1] for p in get_parts(floor)],
                walls=lines(floor.boundary.difference(holes.buffer(.02))))


def bake():
    routes = bridges + links
    upper_halls = hall_area(halls[:2]).union(paid(stations[:2]))
    # Bayshore podium skylight in the Sai Sha Road frame. The galleries
    # on either side of the atrium are open to the covered walkway.
    def ellipse(rx, rz):
        def at(t):
            x = -5 + rx * math.cos(t)
            z = -51 + rz * math.sin(t)
            c, s = math.cos(.301), math.sin(.301)
            return (2792+c*x+s*z, 1151-s*x+c*z)
        return Polygon([at(i*math.pi/32) for i in range(64)])

    atrium = ellipse(21.5, 10.7)
    opening = ellipse(17, 8.2)
    assert Polygon(shore['blocks'][194][1]).contains(atrium)
    deck = outline(routes, 2).union(upper_halls).union(atrium)
    # The wider eaves cover the return flight. The west ramp stays open.
    cover = outline([garden_link[1:], garden_doors, garden_turn, stairs[3], *garden_lifts], 2.64)
    assert cover.geom_type == 'Polygon' and not cover.interiors
    # No round cap across the top tread. The opening ends at the
    # landing and leaves the main deck beside the lower flight intact.
    entrances = outline(stairs[:3] + [park_ramp[-2:]], 1.66)
    for flight in [stairs[3], garden_ramp[-2:]]:
        well = LineString(flight).buffer(1.56, cap_style='flat')
        deck = deck.difference(well)
        # Only open the landing edge. Most of the stair runs parallel
        # to a bridge that still needs a guardrail along its full length.
        entrances = entrances.union(LineString([LineString(flight).interpolate(-.12),
                                                flight[-1]]).buffer(1.6, cap_style='flat').buffer(.03))
    # Keep the stairwell open at the high end, with no fascia or guardrail
    # projecting across the last tread.
    openings = deck.buffer(.12).union(entrances)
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
    interior = inside.union(upper_halls.buffer(.1)).union(outline([links[0], links[7], links[9]], 2.14))
    slabs = [[coords(p.exterior)[:-1], [coords(h)[:-1] for h in p.interiors]]
             for p in get_parts(deck)]
    assert len(slabs) == 2
    # These two podium roofs would only leave 1.8–1.9 m above the
    # walkway. Trim just the two lobby outlines under the higher cover.
    podium_tops = {}
    for i in (547, 556):
        podium = Polygon(town['blocks'][i][1])
        rim = podium.difference(deck)
        assert rim.geom_type == 'Polygon' and 15 < podium.area-rim.area < 26
        podium_tops[i] = coords(rim.exterior)[:-1]
    # Short street landings omitted by the original coastal clipping mask.
    landings = [
        [[2173,1854.8], [2167.4,1853], [2166.2,1855.3], approaches[1][1]],
        [approaches[5][1], [1770.3,3034], [1767.7,3031.8], [1780.9,3012.3],
         [1814.5,2948.9], [1816.5,2945.9], [1819.6,2947.6], approaches[8][1]],
        [park_ramp[0], [2743.5,1004.3], [2745,1009.7], [2746.3,1015]],
        [[2745,1009.7], park_lift[-1]],
        [stairs[2][0], [2727.7,1020.4], [2746.3,1015], [2755.9,1012.3]],
        [[2743.5,1004.3], [2747,975]],
    ]
    hall = dict(floor=coords(atrium.exterior)[:-1], voidRing=coords(opening.exterior)[:-1])
    return dict(atrium=hall, parkRamp=park_ramp, parkLift=park_lift, lower=lower_level(), halls=halls, landings=landings, stations=stations,
                exitC=[[2226.7,1852.5], [2217.6,1878]],
                gardenRamp=garden_ramp, gardenLifts=garden_lifts,
                gardenCover=coords(cover.exterior)[:-1], podiumTops=podium_tops,
                links=links, stairs=stairs, slabs=slabs, cuts=cuts,
                gallery=lines(walls.intersection(interior)),
                rail=lines(walls.difference(interior)))


if __name__ == '__main__':
    data = bake()
    (DATA / 'ma-on-shan-bridges.json').write_text(json.dumps(data, separators=(',', ':'))+'\n')
