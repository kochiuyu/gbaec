"""Estimate hillside tree cover from local Lands Department z19 aerial tiles.

Run after prepare_slopes.py. See data/cuhk-slopes.md for the source grid.
Requires NumPy, Pillow, pyproj and Shapely. No aerial pixels are exported.
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from pyproj import Transformer
from shapely.geometry import Point, Polygon
from shapely.prepared import prep

from prepare_slopes import EAST, NORTH

DATA = Path(__file__).resolve().parents[1] / 'data'
TO_WGS = Transformer.from_crs(2326, 4326, always_xy=True)
ZOOM = 19
TILE = 256
STEP = 9


def pixel(e, s):
    lon, lat = TO_WGS.transform(EAST + e, NORTH - s)
    x = (lon + 180) / 360
    y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2
    return tuple(round(v * TILE * 2 ** ZOOM) for v in (x, y))


def aerial(folder):
    x, y = pixel(-445, 805)
    right, bottom = pixel(925, 2725)
    left, top = x // TILE, y // TILE
    cols, rows = right // TILE - left + 1, bottom // TILE - top + 1
    mosaic = np.empty((rows*TILE, cols*TILE, 3), dtype=np.uint8)
    for j in range(rows):
        for i in range(cols):
            with Image.open(folder / f'{ZOOM}-{left+i}-{top+j}.png') as tile:
                mosaic[j*TILE:(j+1)*TILE, i*TILE:(i+1)*TILE] = tile.convert('RGB')
    return mosaic, left*TILE, top*TILE


def canopy(patch):
    # Test a neighbourhood, rather than one green pixel. Dark, textured
    # stands on north-facing slopes have a stronger blue cast in shadow.
    r, g, b = patch.astype(np.int16).reshape(-1, 3).T
    green = (g > r + 5) & (b < g + 14)
    return green.mean() > .51 and g.std() > 3 and g.mean() < 132


def sample(folder):
    mosaic, left, top = aerial(folder)
    seen = set()
    for name, _, ring in json.loads((DATA / 'cuhk-slopes.json').read_text()):
        polygon = Polygon(ring)
        area = prep(polygon)
        e0, s0, e1, s1 = map(int, polygon.bounds)
        for i in range(e0//STEP, e1//STEP+1):
            for j in range(s0//STEP, s1//STEP+1):
                # Stable offsets prevent regular rows and run-to-run changes.
                k = (i*73856093 ^ j*19349663) & 0xffffffff
                e, s = i*STEP + k%7+1, j*STEP + (k//256)%7+1
                if (e, s) in seen or not area.contains(Point(e, s)):
                    continue
                x, y = pixel(e, s)
                u, v = x-left, y-top
                if canopy(mosaic[v-12:v+12, u-12:u+12]):
                    seen.add((e, s))
                    yield name, e, s


if __name__ == '__main__':
    sites = {}
    for key, east, south in sample(Path(sys.argv[1])):
        sites.setdefault(key, []).append([east, south])
    lines = [json.dumps(k) + ':' + json.dumps(v, separators=(',', ':')) for k,v in sites.items()]
    (DATA / 'cuhk-slope-cover.json').write_text('{\n' + ',\n'.join(lines) + '\n}\n')
