"""Union On Chun Street in survey metres. Run with Shapely 2.

OpenStreetMap way ids in the town extract, cut at the existing four
On Luk/On Chiu joins and the eastern limit of the coastal strip.
"""
import json
import math
from pathlib import Path

from shapely import get_parts, set_precision, union_all
from shapely.geometry import LineString, Point, Polygon

DATA = Path(__file__).resolve().parents[1] / 'data'
ways = {
    150664419: [[2362.2,1036.1], [2373.3,1018.3], [2414.9,951.9], [2415.4,951.1], [2418.4,946.7], [2422.1,942.8], [2426.4,939.6], [2431.2,937.1], [2436.3,935.4], [2441.7,934.7], [2447.1,934.8], [2452.6,935.8], [2457.9,937.9], [2462.7,940.8], [2497.2,962.2], [2502.4,965.3], [2504.3,966.4], [2510.7,971.6], [2516.4,977.6], [2520.6,984.0], [2524.1,992.1], [2526.2,999.8], [2544.0,1070.8], [2545.3,1075.1], [2547.5,1082.3]],
    150664421: [[2547.5,1082.3], [2563.0,1077.8], [2773.1,1017.6], [2824.3,1002.9], [2881.5,986.5], [2982.2,957.6], [2986.0,956.5], [3008.3,950.1]],
    953464402: [[3008.3,950.1], [3018.1,947.3]],
    524432221: [[3018.1,947.3], [3028.5,944.2], [3061.8,936.4], [3073.9,938.8]],
    524432218: [[3073.9,938.8], [3064.1,943.7], [3040.1,950.7], [3031.0,953.4], [3020.9,956.5]],
    953464401: [[3020.9,956.5], [3011.0,959.6]],
    884311153: [[3011.0,959.6], [2996.3,963.8], [2826.9,1012.0], [2795.8,1020.9]],
    884311150: [[2795.8,1020.9], [2718.8,1042.2]],
    150664423: [[2718.8,1042.2], [2611.8,1073.2], [2574.7,1083.9], [2566.0,1086.5], [2550.3,1091.0]],
    931152479: [[2550.3,1091.0], [2539.9,1093.9]],
    150664422: [[2539.9,1093.9], [2522.1,1098.9], [2471.1,1113.8], [2468.7,1114.5], [2459.8,1117.1], [2450.5,1117.8], [2441.3,1116.7], [2432.5,1113.8], [2424.5,1109.2], [2391.8,1088.8], [2367.4,1072.9]],
    889541234: [[2367.4,1072.9], [2364.1,1070.0], [2361.4,1066.7], [2359.2,1063.0], [2357.8,1059.0], [2356.9,1054.9], [2356.8,1049.9], [2357.7,1045.0], [2359.5,1040.3], [2362.2,1036.1]],
    525996471: [[2547.5,1082.3], [2550.3,1091.0]],
    931152478: [[2539.9,1093.9], [2547.5,1082.3]],
    696355831: [[2550.3,1091.0], [2555.0,1105.2], [2577.4,1171.9], [2580,1179.1]],
    696355833: [[2569,1184], [2546.4,1115.1], [2544.3,1108.2], [2539.9,1093.9]],
    524432216: [[3011.0,959.6], [3008.3,950.1]],
    1016226743: [[3018.1,947.3], [3020.9,956.5]],
    521908078: [[3036.6,1055.1], [3035.6,1051.1], [3017.8,985.1], [3015.8,977.6], [3011.0,959.6]],
    521908093: [[3020.9,956.5], [3023.9,968.2], [3043.3,1042.4], [3045.0,1049.0], [3045.9,1052.2]],
    150664420: [[3073.9,938.8], [3089.3,938.0], [3106.6,938.6], [3144.3,944.4], [3163.0,950.4], [3184.9,957.2], [3205.9,960.6], [3225.1,961.2], [3245.9,959.2], [3265.3,958.1], [3295.3,955.7]],
}

# A one-way loop encloses the two primary schools. The arms towards
# On Chiu Street separate at the western signals and rejoin to its east.
def join(*ids):
    result = []
    for i in ids:
        line = ways[i]
        if result:
            assert result[-1] == line[0]
            line = line[1:]
        result.extend(line)
    return result


loop = join(150664419, 150664421, 953464402, 524432221, 524432218,
            953464401, 884311153, 884311150, 150664423, 931152479,
            150664422, 889541234)
assert loop[0] == loop[-1]
streets = [loop, join(525996471, 696355831), join(696355833, 931152478),
           join(521908078, 524432216), join(1016226743, 521908093), ways[150664420]]
# Signalised crossings. Use the mapped pair of islands for the staggered
# legs. The uncontrolled crossing at 2824,1003 has no stripes.
crossings = [
    [[2561.4,1072.3], [2563,1077.8], [2566,1086.5], [2567.6,1092]],
    [[2560.6,1103.5], [2555,1105.2], [2544.3,1108.2], [2539,1109.7]],
    [[2539.8,1076.5], [2545.3,1075.1], [2550.8,1073.6]],
    [[2520.6,1093.4], [2522.1,1098.9], [2523.7,1104.3]],
    [[2984.4,951], [2986,956.5], [2987.4,961.1], [2995,959.1],
     [2996.3,963.8], [2997.9,969.3]],
    [[3026.9,938.7], [3028.5,944.2], [3031,953.4], [3032.5,958.9]],
    [[3010.3,979.1], [3015.8,977.6], [3020.9,976.3], [3018.8,969.4],
     [3023.9,968.2], [3029.4,966.7]],
]


# Join the civic square, park stair, ramp and stop. These are extensions
# of ways 1216068716–17, 1194667418 and 258612439, with short returns to
# the lowered kerbs. The bus stop has two mapped boarding points.
footways = [
    [[2641.3,1048.8], [2560.7,1071.1], crossings[0][0]],
    [crossings[0][0], crossings[2][-1]],
    [crossings[0][-1], crossings[1][0]],
    [crossings[1][-1], [2536.7,1104.3], [2533,1103], crossings[3][-1]],
    [crossings[3][0], crossings[2][0]],
    [[2755.9,1012.3],[2777.8,1006.2],[2782.4,1004.9],[2786,1003.8],
     [2805.3,1000],[2822.2,995.1],[2862.8,983.4],[2871.9,981.2],
     [2879.3,979.1],[2936,963.6],[2974.8,950.8],[2983.3,948.4],crossings[4][0]],
    [[2755.9,1012.3],[2763,1014.3],[2771.6,1011.8],[2779.4,1009.6],[2782.4,1004.9]],
    [crossings[4][0],[2983.3,948.4],[3018.4,939],crossings[5][0]],
    [crossings[5][-1],[3027,961],crossings[6][-1]],
    [crossings[6][0],[3001,969],crossings[4][-1]],
]


def points(r):
    return [[round(x, 3), round(z, 3)] for x,z in r.coords]


def rings(geom):
    geom = set_precision(geom, .01).simplify(.02)
    return [[points(p.exterior)[:-1], [points(h)[:-1] for h in p.interiors if Polygon(h).area>.02]]
            for p in get_parts(geom) if p.geom_type=='Polygon' and p.area>.02]


def bake():
    lanes = [LineString(r) for r in streets]
    asphalt = union_all([r.buffer(3.25, quad_segs=6, cap_style='flat') for r in lanes])
    # Close the tiny square between intersecting carriageways.
    patches = [Polygon([ways[i][0] for i in ids]) for ids in [
        [525996471, 931152479, 931152478],
        [953464402, 1016226743, 953464401, 524432216]]]
    road = asphalt.union(union_all(patches)).buffer(.52, quad_segs=4).buffer(-.52, quad_segs=4)
    assert road.geom_type == 'Polygon' and road.is_valid
    # Cut the kerbs at the road joins. The asphalt and paving terminate
    # on the original road centreline, with no transverse end cap.
    joins = []
    for i,j in [(1,-1),(2,0),(3,0),(4,-1),(5,-1)]:
        r = streets[i]
        p,q = (r[-1],r[-2]) if j==-1 else (r[0],r[1])
        seam = LineString([p, LineString([p,q]).interpolate(.6)])
        joins.append(LineString([p, (2*p[0]-seam.coords[-1][0],2*p[1]-seam.coords[-1][1])])
                     .buffer(5.5, cap_style='flat'))
    ends = union_all(joins)
    pavement = road.buffer(2.55, quad_segs=4).difference(road).difference(ends)
    curb = road.buffer(.19, quad_segs=3).difference(road).difference(ends)
    # Interrupt the white lane dividers before crossings and street mouths.
    keep_clear = union_all([LineString(line).buffer(3) for line in crossings] + [
        LineString([a,b]).buffer(7) for a,b in [
            ([2539.9,1093.9],[2547.5,1082.3]), ([2547.5,1082.3],[2550.3,1091]),
            ([3011,959.6],[3018.1,947.3]), ([3008.3,950.1],[3020.9,956.5]),
            ([3068,937],[3076,939]), ([2718.8,1042.2],[2719.5,1044.3]),
            ([2979,957],[2980,954])]])
    dash = [points(p) for r in lanes for p in get_parts(r.difference(keep_clear))
            if p.geom_type=='LineString' and p.length>2]
    stripes = [points(p) for r in crossings
               for p in get_parts(LineString(r).intersection(road.buffer(-.25)))
               if p.geom_type=='LineString' and p.length>4]
    walks = [LineString(line) for line in footways]
    assert all(not p.intersects(road) for p in walks)
    assert all(not road.contains(Point(p)) for r in crossings for p in (r[0],r[-1]))
    # Keep planting out of the refuges and both projected access paths.
    refuges = [LineString(r).buffer(3.8) for r in crossings]
    hedge = pavement.buffer(-.69).difference(union_all(refuges))
    # Narrow, long inner islands only. The outer pavement stays clear.
    median = union_all([Polygon(h) for h in road.interiors if Polygon(h).area<1800])
    beds = hedge.intersection(median)
    def signals():
        paths = union_all(walks + [LineString(w) for w in crossings])
        for line in crossings:
            for a,b in [(line[0],line[1]), (line[-1],line[-2])]:
                yaw = math.atan2(b[1]-a[1],b[0]-a[0])
                candidates = [Point(a[0]-k*math.sin(yaw), a[1]+k*math.cos(yaw))
                              for k in (2.24,-2.24)]
                base = max(candidates, key=paths.distance)
                assert paths.distance(base)>1.25 and road.distance(base)>1.85
                yield [round(base.x,2), round(base.y,2), round(yaw,4)]

    assert len(stripes) == 12
    return dict(road=rings(road), pavement=rings(pavement), curb=rings(curb),
                streets=streets, markings=dash, stripes=stripes, crossings=crossings,
                walks=footways, beds=rings(beds), signals=list(signals()))


if __name__=='__main__':
    (DATA/'on-chun.json').write_text(json.dumps(bake(),separators=(',',':'))+'\n')
