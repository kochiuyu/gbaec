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
            for p in sh.get_parts(sh.set_precision(obj,.01).simplify(.04))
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


if __name__=='__main__':
    path=Path(__file__).resolve().parents[1]/'data'/'sai-sha.json'
    path.write_text(json.dumps(bake(),separators=(',',':'))+'\n')
