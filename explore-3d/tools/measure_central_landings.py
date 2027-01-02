"""Reproduce the Leung Kau Kui and Lee Shau Kee landing levels in campus-detail.md.

Supply the three unzipped CEDD 2020 surface grids in the order below.
The samples describe exposed surfaces only. Individual treads and rails
cannot be resolved from the half-metre raster.
"""
import argparse

import numpy as np
from PIL import Image

from bake_new_asia_terrain import ORIGIN


def measure(path, areas, portico=False):
    with Image.open(path) as image:
        _, _, _, west, north, _ = image.tag_v2[33922]
        dx, dy, _ = image.tag_v2[33550]
        grid = np.asarray(image)
    # HK1980 pixel centres in the east/south frame used by campus.js.
    x = west - ORIGIN[0] + (np.arange(grid.shape[1]) + .5) * dx
    y = ORIGIN[1] - north + (np.arange(grid.shape[0])[:, None] + .5) * dy
    if portico:
        # Rotate only the small cutout under the angled north wing.
        cols = (x > -162) & (x < -149)
        rows = ((y > 1649) & (y < 1662)).ravel()
        grid = grid[np.ix_(rows, cols)]
        x, y = x[cols] + 157.72, y[rows] - 1654.2
        x, y = .935*x + .354*y, -.354*x + .935*y
    for name, left, right, start, end in areas:
        cells = grid[(x >= left) & (x < right) & (y >= start) & (y < end)]
        if not cells.size or not np.all((cells > 0) & (cells < 200)):
            raise ValueError(f'Check coverage and tile order for {name} in {path}')
        print(f'{name:26} {np.median(cells):6.2f} mPD   {cells.size:2} cells')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('leung', metavar='DSM7NE21B.tif')
    parser.add_argument('north', metavar='DSM7NE16D.tif')
    parser.add_argument('lee', metavar='DSM7NE22A.tif')
    args = parser.parse_args()
    measure(args.leung, [
        ('Leung crossing', -166.9, -165, 1689.5, 1692),
        ('Raised walk', -166.9, -165.3, 1692.5, 1702),
        ('Brick pavement', -164.9, -163, 1695, 1696),
        ('First south landing', -166.9, -165.3, 1705, 1707),
        ('Second south landing', -165.9, -165.4, 1709, 1711.4),
        ('Parking approach', -165.9, -165, 1713.5, 1715),
        ('West lane', -184.6, -180.6, 1689.2, 1691.8),
    ])
    measure(args.north, [
        ('Leung north walk', 2.1, 3.4, -1.5, 1.7),
        ('North side approach', 2.1, 3.4, 2.9, 3.4),
    ], portico=True)
    measure(args.lee, [
        ('Lee lift landing', -43, -41.6, 1708.5, 1712),
        ('Foot of east stairs', -39.2, -38.5, 1708.5, 1712),
        ('South landing', -43.5, -43, 1768, 1777),
    ])
