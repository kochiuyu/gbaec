"""Rebuild the campus rock layer from two CEDD ArcGIS query exports.

Pass the Slopes and Boulder FeatureSets in HK1980 Grid (EPSG:2326).
See data/cuhk-slopes.md for queries, field meanings and limitations.
"""
import json
import sys
from pathlib import Path

from shapely.geometry import Polygon, box

WINDOW = box(-420, 840, 900, 2690)
EAST, NORTH = 839111.8957254101, 832867.4188259763


def features(path):
    data = json.loads(Path(path).read_text())
    assert data['spatialReference']['wkid'] in (2326, 102140)
    assert not data.get('exceededTransferLimit')
    for feature in data['features']:
        rings = [[(x - EAST, NORTH - y) for x, y in ring]
                 for ring in feature['geometry']['rings']]
        shape = Polygon(rings[0], rings[1:]).intersection(WINDOW)
        for part in getattr(shape, 'geoms', [shape]):
            if part.area >= 90:
                assert not part.interiors
                yield feature['attributes'], part


def ring(shape, tolerance):
    points = shape.simplify(tolerance).exterior.coords[:-1]
    for precision in (None, 1, 2):
        ring = [[round(e, precision), round(s, precision)] for e, s in points]
        if Polygon(ring).is_valid:
            return ring
    raise ValueError('Rounding broke a slope outline')


def rows(slopes, boulders):
    for a, shape in features(slopes):
        name = a['SLOPE_NO'].replace(' ', '')
        angle = a['SLOPE1_ANG'] or 0
        if (name.startswith('7NE-C/C') and angle >= 30 and
                (a['SLOPE1_HT'] or 0) >= 3):
            yield [name, round(angle), ring(shape, 1.1)]
    for a, shape in features(boulders):
        # Exclude unclassified land and zones without size observations.
        if (a['BOULD_5M'] or '').isdigit():
            yield [a['BOULDER_ID'], None, ring(shape, 4)]


if __name__ == '__main__':
    output = Path(__file__).resolve().parents[1] / 'data' / 'cuhk-slopes.json'
    entries = sorted(rows(*sys.argv[1:]))
    lines = [json.dumps(row, separators=(',', ':')) for row in entries]
    output.write_text('[\n' + ',\n'.join(lines) + '\n]\n')
