"""Refine the 22 residential towers around Ma On Shan Station.

After the waterfront and town bakes, pass block2400_800 (LandsD
Building FeatureServer layer 0, HK1980 JSON) and rebake bridges.
"""
import json
import sys
from pathlib import Path

from pyproj import Transformer
from shapely import Polygon, maximum_inscribed_circle

DATA = Path(__file__).resolve().parents[1] / 'data'
E,N = Transformer.from_crs(4326,2326,always_xy=True).transform(114.2045,22.4352)

# Local ground in mPD at each retail podium. Blocks use waterfront
# indices except the first Tolo Place tower from the town supplement.
ESTATES = {
    'Bayshore Towers': (5.9, dict(zip('123456',[23,24,21,16,12,11]))),
    'Ma On Shan Centre': (6.1, dict(zip('1234',[171,32,36,39]))),
    'The Tolo Place': (5.4, dict(zip('1234',['town-272',7,9,218]))),
    'Sunshine City': (5.5, dict(zip('EFGHJKLM',[28,27,35,17,13,10,8,14]))),
}


def update(shore,town,tile):
    active = {f['attributes']['BuildingNameEN']:f for f in tile['features']
              if f['attributes']['Status']=='Active'}
    details = {}
    for estate,(ground,lookup) in ESTATES.items():
        towers = next(a['towers'] for a in shore['estates'] if a['name']==estate)
        for letter,index in lookup.items():
            name = estate+' Block '+letter
            source = active[name]
            attrs = source['attributes']
            poly = Polygon([(x-E,N-y) for x,y in source['geometry']['rings'][0]])
            block = town['blocks'][272] if index=='town-272' else shore['blocks'][index]
            old = Polygon(block[1])
            overlap = poly.intersection(old).area / poly.union(old).area
            assert overlap>.55, (name,overlap)
            # Two low legacy extrusions also have offset returns.
            if index in (171,218):
                ring = [[round(x,1),round(y,1)] for x,y in list(poly.simplify(.42).exterior.coords)[:-1]]
                assert Polygon(ring).is_valid
                block[1] = ring
                pole = maximum_inscribed_circle(Polygon(ring),tolerance=.15)
                tower = next(t for t in towers if t[0]==index)
                tower[1:] = [round(v,1) for v in pole.coords[0]]+[int(pole.length-.2)]
            # The four-metre lift screen is already part of TopHeight.
            block[0] = round(attrs['TopHeight']-ground-4,1)
            details[str(index)] = [attrs['Storeys'],attrs['OBJECTID']]
    shore['stationTowers'] = details


if __name__=='__main__':
    paths = [DATA/'ma-on-shan.json',DATA/'ma-on-shan-town.json']
    layers = [json.loads(p.read_text()) for p in paths]
    update(*layers,json.loads(Path(sys.argv[1]).read_text()))
    for path,data in zip(paths,layers):
        path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
