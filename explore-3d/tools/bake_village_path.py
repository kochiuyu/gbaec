"""Resample the Village Path cut and canopy from the CEDD 2020 GeoTIFFs.

Pass DTM7NE17C, DTM7NE22A, DSM7NE17C and DSM7NE22A, in that order.
Heights are in decimetres above HKPD. Only derived samples ship with the map.
"""
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image
from shapely.geometry import Point, Polygon

from bake_new_asia_terrain import ORIGIN

DATA = Path(__file__).resolve().parents[1] / 'data'
WEST, NORTH, EAST, SOUTH = 492, 1620, 612, 1734


def mosaic(paths):
    out = np.full(((SOUTH - NORTH) * 2 + 1, (EAST - WEST) * 2 + 1), np.nan)
    for path in paths:
        with Image.open(path) as im:
            _, _, _, x0, y0, _ = im.tag_v2[33922]
            if im.tag_v2[33550][:2] != (.5, .5):
                raise ValueError('Expected half-metre LiDAR data')
            i = round((ORIGIN[0] + WEST - x0) * 2 - .5)
            j = round((y0 - ORIGIN[1] + NORTH) * 2 - .5)
            a, b = max(0, -j), min(len(out), im.height - j)
            out[a:b] = np.asarray(im)[j+a:j+b, i:i+out.shape[1]]
    if not np.all((out > 40) & (out < 170)):
        raise ValueError('Check the map sheets and coverage')
    return out


def vegetation(cover):
    # The adjacent wing and the row of houses also return high surfaces.
    # Exclude them and the bottom ledge, where the street photos show rock.
    ring = next(r for key, _, r in json.loads((DATA / 'cuhk-slopes.json').read_text())
                if key == '7NE-C/C147')
    extent = Polygon(ring).intersection(Polygon([
        (495,1644), (523,1644), (534,1624), (585,1624), (580,1655),
        (562,1677), (548,1684), (538,1683), (522,1685), (505,1690)
    ]))
    sites = []
    for j in range(6, 143, 5):
        for i in range(6, 188, 5):
            # Stagger the samples and favour local high returns. Reject
            # isolated pixels from wires, railings and the edges of roofs.
            x = i + (j // 5 % 2) * 2
            patch = cover[j-3:j+4, x-3:x+4]
            y, u = np.unravel_index(patch.argmax(), patch.shape)
            e, s = WEST + (x + u - 3) / 2, NORTH + (j + y - 3) / 2
            h = float(np.percentile(patch, 80))
            if h >= 1 and extent.contains(Point(e, s)):
                sites.append((round(min(h, 15), 1), e, s))
    trees = []
    for h, e, s in sorted(sites, reverse=True):
        radius = round(min(4.8, .98 + .36 * h), 1)
        if all((e-x)**2 + (s-y)**2 > (.63 * (radius+r))**2 for x,y,r,_ in trees):
            trees.append([e,s,radius,h])
    return trees


if __name__ == '__main__':
    if len(sys.argv) != 5:
        raise SystemExit(__doc__)
    dtm, dsm = mosaic(sys.argv[1:3]), mosaic(sys.argv[3:])
    grid = np.rint(dtm[::4, ::4] * 10).astype(int).tolist()
    site = dict(ground=grid, canopy=vegetation(dsm - dtm))
    (DATA / 'village-path.json').write_text(json.dumps(site, separators=(',', ':')) + '\n')
