"""Reproduce the Leung Kau Kui and Lee Shau Kee landing and roof levels in campus-detail.md.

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


def estimate_covered_steps():
    """Check how much the obscured upper count depends on landing length."""
    # Daylight panorama Lt0giZrn1Iy0KvxZ62RAxg, 864 x 620 view at 277°
    # yaw, 4° up, assumed 21.2° horizontal field of view. Pixel rows
    # measured from the top at columns 575–645, then 370–474.
    lower = np.array([471, 451, 431, 412, 394, 377, 361, 344,
                      330, 316, 302, 288, 276, 263, 251])
    upper = np.array([234, 226, 217, 207, 198, 191, 183, 176, 168, 162, 154, 147])
    # Fit projected row = (a + b*n)/(1 + c*n) for equal tread spacing.
    # Approximate the extra horizontal run between flights by shifting
    # toward the horizon, keeping the rise and going on both flights.
    n = np.arange(1, len(lower) + 1)
    matrix = np.column_stack((np.ones_like(n), n, -n*lower))
    a, b, c = np.linalg.lstsq(matrix, lower, rcond=None)[0]
    horizon = 310 + 432 * np.tan(np.deg2rad(4)) / np.tan(np.deg2rad(10.6))
    print(f'Covered steps visible in photo: {len(lower)} lower, {len(upper)} upper')
    for length in (1.3, 1.5, 1.9):
        extra = c * (length/.29 - 1)
        row = upper[-1]
        count = (a + extra*horizon - row*(1 + extra)) / (row*c - b) - len(lower)
        print(f'Assumed landing {length:.2f} m, estimated upper count {count:.2f}')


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
        # Four adjacent half-metre columns across the exposed treads.
        *((f'South stair column {i+1}', -43+i*.5, -42.5+i*.5, 1771.3, 1776.6)
          for i in range(4)),
        ('North cap', -58, -53, 1723, 1738),
        ('Recess clear of fans', -58, -53, 1740, 1743),
        ('North fan', -55.5, -53.2, 1744.5, 1747.8),
        ('South fan', -55.5, -53.2, 1751.4, 1754.8),
        ('West return', -75, -60, 1752, 1759),
        ('Lower podium', -73, -60, 1761, 1762.4),
    ])
    estimate_covered_steps()
