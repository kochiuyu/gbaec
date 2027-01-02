#!/usr/bin/env python3
"""Compare Lands Department stair links with the CEDD 2020 Exit B grid strips.

Requires NumPy and Pillow. Extract the DSM and DTM 7NE22C TIFFs into separate
directories (both files have the same name). See data/university-station.md.
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image


def heights(path):
    # The two HK1980 rasters must sample exactly the same half-metre cells.
    with Image.open(path) as image:
        if (image.size != (1500, 1200) or image.mode != 'F'
                or image.tag_v2.get(33550, ())[:2] != (.5, .5)
                or image.tag_v2.get(33922, ())[:5] != (0, 0, 0, 839000, 830600)):
            raise ValueError(f'Expected a 2020 7NE22C GeoTIFF, got {path}')
        return np.asarray(image.crop((1380, 250, 1480, 350)), dtype=float)


def median(values):
    return f'{np.median(values):.3f}' if values.size else '    —'


def compare(surface, terrain):
    # Crop origin (839690, 830475). Exit B frame from node on link 150039765
    # and outward direction of link 150008809, as in scene/university-exit-b.js.
    if not all(np.all(np.isfinite(grid) & (grid >= 0)) for grid in (surface, terrain)):
        raise ValueError('Missing cells in the station crop')
    rows, columns = np.indices(surface.shape)
    east = 839690 + .5 * (columns + .5) - 839715.0281
    south = 830450.8666 - (830475 - .5 * (rows + .5))
    c, s = .97133047, .23773331
    u, v = east * c + south * s, south * c - east * s
    delta = np.abs(surface - terrain)

    # Near-exact linear triples suggest interpolated areas. A level or
    # planar surface can produce the same result, so this is diagnostic only.
    d2x = np.diff(terrain, n=2, axis=1)[1:-1, :]
    d2y = np.diff(terrain, n=2, axis=0)[:, 1:-1]
    linear = np.minimum(np.abs(d2x), np.abs(d2y)) < .0001

    def report(name, mask):
        # A large difference can indicate a roof, vegetation or a fixture.
        # The grids come from one survey. Agreement can include interpolation.
        keep = mask & (delta < .10)
        print(f'{name:20} {median(terrain[mask])} {median(surface[mask])} '
              f'{median(surface[keep])} {keep.sum():3}/{mask.sum():<3} {linear[mask[1:-1, 1:-1]].sum():4}')

    def strip(a, b, lo, hi):
        return (a <= u) & (u < b) & (lo <= v) & (v < hi)

    print('Median mPD             DTM   DSM  kept DSM count linear')
    # One-metre neighbourhoods at the mapped landing endpoints, independent
    # of the horizontal stair runs used in the scene.
    for name, x, z in [('Main foot', 1.950, .011), ('Main top', 3.656, .011),
                       ('South foot', 2.092, 14.423), ('South top', 3.717, 17.456)]:
        report(name, (u - x)**2 + (v - z)**2 < 1)

    for name, a, b, lo, hi in [
        ('Gate line', -5.5, -4.5, -4, 7),
        ('Opening', -2.7, -1.7, -5.65, 10.6),
        ('Shop threshold', -.25, .75, -14.64, -9.1),
        ('North planter', 2.25, 3.5, -9.1, -5.7),
        ('South planter', 2.25, 3.5, 3.8, 7),
        ('Ramp', -.2, 1.4, 11.72, 16),
        ('Top past ramp', -.2, 1.4, 16, 18),
    ]:
        report(name, strip(a, b, lo, hi))

    for bank, lo, hi, foot, top in [
        ('Shop', -14.64, -9.1, (1, 2), (2.7, 4.2)),
        ('Main', -5, 3.8, (1.5, 2.25), (3.5, 5)),
        ('South', 7, 14.6, (1.5, 2.25), (3.5, 5)),
        ('South before ramp', 7, 11.72, (1.5, 2.25), (3.5, 5)),
        ('South beside ramp', 11.72, 14.6, (1.5, 2.25), (3.5, 5)),
    ]:
        low, high = [strip(a, b, lo, hi) for a, b in (foot, top)]
        report(bank + ' in', low)
        report(bank + ' out', high)
        # Sensitivity to the agreement threshold and a 0.5 m outward shift
        # of the upper strip and inward shift of the lower strip.
        print('  DSM differences (m) at 5 / 10 / 15 cm agreement and shifted at 10 cm')
        for shift, limit in [(0, .05), (0, .10), (0, .15), (.5, .10)]:
            lower = surface[strip(foot[0] - shift, foot[1] - shift, lo, hi) & (delta < limit)]
            upper = surface[strip(top[0] + shift, top[1] + shift, lo, hi) & (delta < limit)]
            rise = np.median(upper) - np.median(lower) if lower.size and upper.size else np.nan
            print(f'  {rise:.3f} ({lower.size}/{upper.size})', end='')
        print()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dsm', type=Path)
    parser.add_argument('dtm', type=Path)
    args = parser.parse_args()
    compare(heights(args.dsm), heights(args.dtm))
