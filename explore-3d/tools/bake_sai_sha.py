"""Build the station portion of Sai Sha Road in the local station frame.
Run in explore-3d with Shapely 2. The centre lines are selected points
from OSM, the frontage and the boarding islands are modelled offsets.
"""
from pathlib import Path
import math
import json
import shapely as sh
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union

# North side ways 150664460, 884322531. South side 150664465,
# 1205511538, 1200851140, 254039873 and 1016226745. Split the
# two existing road strips at -142 and +146 in this frame.
NORTH=[[-142,-20.03],[-132.6,-19.8],[-71.2,-19.4],[-20.6,-19.5],
       [-5.5,-19.5],[21.4,-19.6],[118.8,-16.3],[146,-14.84]]
SOUTH=[[-142,19.05],[-55.8,21],[-28.5,20.6],[1.8,20.1],[30.3,20],
       [56.9,19.7],[113.3,18.8],[128.3,17.3],[146,16.56]]
# The private drive under the platform (286396360) joins at either end.
DRIVE=[[-132.6,-19.8],[-114.8,-4.1],[-113.4,-3.3],[-112.2,-3],
       [116.5,-2.1],[124.9,-.3],[130,3.1],[134.3,8.1],[134.9,10.9],
       [132.8,13.6],[128.3,17.3]]
# Ma On Shan Town Centre PTI below MOSTown (1258961127). The
# three aisles follow 1258961124–25 and 1258961132/1277840981.
LOOP=[[-55.8,21],[-50,26.8],[-47.4,32.3],[-47.3,38.5],[-47.8,54.7],
      [-48,62.4],[-47.3,67.5],[-45.6,71],[-42.9,73.4],[-40.2,74.3],
      [-26.1,74.7],[19.1,75.2],[37.3,75.1],[41.2,73.8],[43.8,71],
      [44.7,67.8],[44.9,59.7],[45,50.3],[45.3,33.1],[45.5,32],
      [49.8,25.3],[56.9,19.7]]
AISLES=[[[-47.7,49.7],[-45.1,46.8],[-41.7,44.7],[-38.5,44.2],
         [37.5,44.3],[40.5,45.2],[43.5,47.5],[45,50.3]],
        [[-47.8,54.7],[-45.1,57.6],[-42,59.5],[-38.4,60.3],
         [37.4,60.4],[40.6,59.2],[43.1,57],[44.9,54.6]]]


def rings(obj):
    def points(loop):
        return [[round(x,3),round(z,3)] for x,z in list(loop.coords)[:-1]]
    return [[points(p.exterior),[points(h) for h in p.interiors if Polygon(h).area>.05]]
            for p in sh.get_parts(sh.set_precision(obj,.01))
            if p.geom_type=='Polygon' and p.area>.05]


def street(line,half):
    return LineString(line).buffer(half,cap_style='flat',join_style='mitre')


def bake():
    # Taper the existing width into three running lanes. The extra
    # westbound lane to the east feeds the entrance to the interchange.
    def road(line):
        left,right=[],[]
        for i,(x,z) in enumerate(line):
            width=4 if i in [0,len(line)-1] else 4.96
            left.append((x,z-width))
            right.append((x,z+width))
        return Polygon(left+right[::-1])

    bays=[Polygon([(-43,-23.5),(-29,-27.2),(32,-27.2),(49,-23),(49,-22),(-43,-22)]),
          Polygon([(-47,24),(-34,27.72),(32,27.72),(45,24.5),(45,23),(-47,23)])]
    fourth=Polygon([(42,22),(65,20),(122,21),(135,21.4),(117,24.75),
                    (58,26.15),(49,29.1),(45,30.2)])
    asphalt=unary_union([road(NORTH),road(SOUTH),street(DRIVE,2.25),
                        street(LOOP,3.28),*(street(line,3.34) for line in AISLES),fourth,*bays])
    # Keep pavements out of all four entrances, even around the corners.
    plaza=box(-61,32,58,84)
    paving=unary_union([plaza,box(-64,-32,55,-24),box(-111,-29.6,104,-21),box(-112,24,127,33.14),
                       asphalt.buffer(1.18,quad_segs=2)]).intersection(box(-142,-40,146,85))
    apron=paving.difference(asphalt)
    kerb=apron.intersection(asphalt.buffer(.23,quad_segs=2))
    dashes=[]
    for line in [NORTH,SOUTH]:
        for bias in [-1.65,1.65]:
            way=LineString(line).offset_curve(bias,join_style='mitre')
            for i in range(4,int(way.length)-3,9):
                a,b=way.interpolate(i-1.85),way.interpolate(i+1.85)
                dashes.append([[round(p.x,3),round(p.y,3)]for p in (a,b)])
    for i in range(54,117,9):
        z=22.99-(i-57)*.018
        dashes.append([[i,round(z,3)],[i+3.7,round(z-.067,3)]])
    return dict(asphalt=rings(asphalt),pavement=rings(apron),kerb=rings(kerb),markings=dashes)


# Station approaches. Keep the split from the On Chun Street bake at
# the north ends. A pair of existing OSM centre lines continues beyond
# each outside seam in ma-on-shan-town.json.
WEST_N=[[-313.60,10.81],[-274,-2.4],[-251.4,-9.7],[-237.8,-13.1],
        [-221.9,-16.5],[-210.2,-18.4],[-188,-20.1],[-163.6,-20.3],NORTH[0]]
WEST_S=[[-298.9,30.24],[-279,24.2],[-268.6,21.7],[-219.9,17.8],
        [-209.3,17.5],[-193.7,17.6],[-174,18.4],[-148.3,18.8],SOUTH[0]]
LUK_W=[[-222.76,-34.6],[-221.9,-16.5],[-220.4,3.4],[-219.9,17.8],
       [-219.5,34.6],[-219.2,62.5],[-218.79,78.78]]
LUK_E=[[-210.8,-36.02],[-210.2,-18.4],[-209.3,-3.2],[-209.3,17.5],
       [-209,35],[-208.9,52.9],[-209.3,75.1],[-208.42,83.15]]
SLIPS=[
    [[-274,-2.4],[-250.1,-5.6],[-238.6,-4.4],[-230.8,-2.4],[-220.4,3.4],
     [-213.8,9.5],[-209.3,17.5]],
    [[-219.2,62.5],[-224.4,45.4],[-226.9,40.9],[-229.6,36],[-240.3,28.6],
     [-251,24.6],[-268.6,21.7]],
    [[-148.3,18.8],[-172.6,11.7],[-197.3,2.5],[-209.3,-3.2],[-216.3,-9.1],[-221.9,-16.5]],
    [[-174,18.4],[-189.9,30],[-193.2,32.6],[-198.7,37],[-204.4,43.6],[-208.9,52.9]]]
EAST_N=[NORTH[-1],[183.52,-13.39],[236.1,-10.1],[261.3,-7.2],
        [271.4,-5.9],[303.4,-1.6],[333.5,3.2],[381.11,10.88]]
EAST_S=[SOUTH[-1],[173.67,14.65],[196.8,14.3],[217.5,14.5],[240.5,15],
        [259.3,16.1],[270.6,17.1],[283.1,18.4],[320.80,22]]
CHIU_W=[[262.03,-19.07],[261.3,-7.2],[259.3,16.1],[257.3,37.4],[253.71,62.74]]
CHIU_E=[[271.78,-19.08],[271.4,-5.9],[270.6,17.1],[268.8,37.1],[267.47,50.78]]

# Two-stage crossings across On Luk and On Chiu, plus all four arms
# across On Luk south of the rail line. The east-west cycle connection
# under Ma On Shan Road is a subway and has no surface stripes.
CROSSINGS=[
    [[-229.4,-34.9],[-222.8,-34.9],[-210.8,-35.5],[-200.8,-35.3]],
    [[-233.15,39.03],[-229.61,36.05],[-226.47,34.72],[-219.5,34.6],
     [-209,35],[-200.85,35.13],[-198.72,37.05],[-195.46,40.37]],
    [[254.5,-23.9],[262.3,-23.2],[271.9,-22.4],[281.9,-21.5]]]
LINKS=[
    [[-230.44,-32.79],CROSSINGS[0][0],[-229.8,-45.4]],
    [CROSSINGS[0][-1],[-201.3,-69.8]],
    [CROSSINGS[0][-1],[-198.56,-29.91],[-197.69,-29.01],[-187.42,-26.66]],
    [[-244.05,53.55],[-232.82,41.65],CROSSINGS[1][0]],
    [CROSSINGS[1][-1],[-194.07,41.64],[-191.29,39.77]],
    [[251.76,-19.02],[254.2,-20.6],CROSSINGS[2][0],[255.8,-100.1]],
    [[281.93,-19.07],CROSSINGS[2][-1],[281.3,-83.5]]]


def junctions():
    def lane(line, widths, axis):
        edges=[[(x+(0 if axis else d*w),z+(d*w if axis else 0))
                for (x,z),w in zip(line,widths,strict=True)] for d in (-1,1)]
        return Polygon(edges[0]+edges[1][::-1])

    # Lane counts change on the far side of each junction. Widen the
    # southern arm of Chiu for the turning lane and keep the islands.
    arms=[(WEST_N,[4]+[4.94]*7+[4],True),(WEST_S,[4]+[4.94]*7+[4],True),
          (EAST_N,[4,4.94,4.94,4.94,3.35,3.35,3.35,4],True),
          (EAST_S,[4]+[4.94]*5+[6.35,6.35,4],True),
          (LUK_W,[3.25]*6+[3.3],False),(LUK_E,[3.25]*7+[3.3],False),
          (CHIU_W,[3.25,3.25,4.86,4.86,4],False),(CHIU_E,[3.25]*4+[4],False)]
    road=unary_union([*(lane(*a) for a in arms),*(street(r,2.38) for r in SLIPS),
                      Polygon([WEST_N[4],WEST_N[5],WEST_S[4],WEST_S[3]]),
                      Polygon([EAST_N[3],EAST_N[4],EAST_S[6],EAST_S[5]])])
    road=road.buffer(1.37,quad_segs=5).buffer(-1.37,quad_segs=5)
    road=sh.set_precision(road,.01).simplify(.04)
    # Suppress end caps where the adjacent bake or existing road resumes.
    ends=[]
    for path,_,horizontal in arms:
        for i,d in [(0,-1),(-1,1)]:
            x,z=path[i]
            q=[x+(4*d if horizontal else 0),z+(0 if horizontal else 4*d)]
            ends.append(street([[x,z],q],7.5))
    paving=road.buffer(1.68,quad_segs=4).difference(road).difference(unary_union(ends))
    kerb=paving.intersection(road.buffer(.22,quad_segs=3))
    # Add the older network north of the seams when clipping paint.
    north=unary_union([street([[x,z+.45],[x+dx,z-12]],3.25)
                       for (x,z),dx in [(LUK_W[0],-.2),(LUK_E[0],-.5),
                                        (CHIU_W[0],.55),(CHIU_E[0],.46)]])
    full=road.union(north)
    stripes=[]
    def rounded(p):
        return [round(p.x,3),round(p.y,3)]
    for r in CROSSINGS:
        path=LineString(r)
        assert all(full.distance(sh.Point(p))>.3 for p in (r[0],r[-1]))
        # A bend in the footway at a refuge must not split a crossing.
        for segment in sh.get_parts(path.intersection(full.buffer(-.2))):
            if segment.length<2:
                continue
            n=round(segment.length/.86)
            for i in range(n):
                mid=segment.interpolate((i+.5)/n,normalized=True)
                a,b=[segment.interpolate((i+k)/n,normalized=True) for k in (.45,.55)]
                angle=round(math.atan2(b.y-a.y,b.x-a.x),4)
                stripes.append([*rounded(mid),angle])

    dashes=[]
    def dash(points,bias):
        way=LineString(points).offset_curve(bias,join_style='mitre')
        for i in range(3,int(way.length)-2,9):
            a,b=[way.interpolate(i+d) for d in (-1.85,1.85)]
            assert road.contains(LineString([a,b]))
            dashes.append([rounded(a),rounded(b)])
    for line in (WEST_N,WEST_S,EAST_N,EAST_S):
        for bias in (-1.65,1.65):
            dash(line[:3] if line is EAST_N else line[:4] if line is WEST_N else
                 line[:3] if line is WEST_S else line[:5],bias)
            if line is not EAST_N:
                dash(line[6:] if line is WEST_N else line[7:] if line is EAST_S else line[6:],bias)
    dash(EAST_N[5:],0)
    dash(CHIU_W[3:],0)
    dash(CHIU_E[3:],0)
    for r in [LUK_W,LUK_E]:
        dash(r[5:],0)
    for r in LINKS:
        assert not full.intersects(LineString(r)),r
    return dict(asphalt=rings(road),pavement=rings(paving),kerb=rings(kerb),
                markings=dashes,crossings=CROSSINGS,links=LINKS,stripes=stripes)


if __name__=='__main__':
    path=Path(__file__).resolve().parents[1]/'data'/'sai-sha.json'
    path.write_text(json.dumps(dict(bake(),junctions=junctions()),separators=(',',':'))+'\n')
