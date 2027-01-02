#!/usr/bin/env python3
"""Compare University Station platform and track strips in two CEDD surface grids.

Requires NumPy, Pillow, pyproj and Shapely >=2. Use the University Station unit.geojson
from LandsD's 3D Indoor Map, the 2010 e839n830 DSM and 2020 DSM sheets 7NE22A–D.
Use unzipped files. See data/university-station.md for sources and limitations.
"""
import argparse
import json
from pathlib import Path

import numpy as np
import shapely as geo
from PIL import Image
from pyproj import Transformer


def station_units(path):
    project = Transformer.from_crs(4326, 2326, always_xy=True)
    wanted = ['U3970730477T20090929100001000' + n for n in ('149', '150', '201', '153')]
    units = {}
    for feature in json.loads(path.read_text(encoding='utf-8-sig'))['features']:
        key = feature['properties']['UnitPolyID']
        if key in wanted:
            # Discard storey Z. The geometry supplies the horizontal mask only.
            polygon = geo.geometry.shape(feature['geometry'])
            units[key] = geo.transform(polygon, lambda xy: np.column_stack(project.transform(*xy.T)))
    return [units[key] for key in wanted]


def heights(paths, x, y):
    z = np.full(len(x), np.nan)
    for path in paths:
        with Image.open(path) as image:
            scale = image.tag_v2[33550]
            west, north = image.tag_v2[33922][3:5]
            if not np.allclose(scale[:2], .5):
                raise ValueError(f'{path} is not a half-metre grid')
            i = np.floor(2 * (north - y)).astype(int)
            j = np.floor(2 * (x - west)).astype(int)
            inside = (i >= 0) & (i < image.height) & (j >= 0) & (j < image.width)
            if np.isfinite(z[inside]).any():
                raise ValueError(f'Overlapping station cells in {path}')
            z[inside] = np.asarray(image)[i[inside], j[inside]]
    if not np.isfinite(z).all() or np.min(z) < 0:
        raise ValueError('Missing station cells. Check the DSM sheets.')
    return z


def fit(pairs):
    # Theil–Sen slope and joint intercept. Each 10 m bin gets one vote.
    if len(pairs) < 2:
        raise ValueError("Insufficient supported bins to estimate a slope")
    x, y = np.array(pairs).T
    i, j = np.triu_indices(len(x), 1)
    slope = np.median((y[j] - y[i]) / (x[j] - x[i]))
    return slope, np.median(y - slope * x)


def measure(args):
    west, east, p1, p2 = station_units(args.units)
    axis = geo.line_merge(west.intersection(east))
    if axis.coords[0][1] < axis.coords[-1][1]:
        axis = geo.reverse(axis)
    print(f'Shared boundary {axis.length:.3f} m, north end HK1980 {axis.coords[0]}')
    # Select each HK1980 cell centre exactly once, then project it onto the bend.
    outline = geo.union_all([west, east, p1, p2])
    x0, y0, x1, y1 = outline.bounds
    x, y = np.meshgrid(np.arange(np.floor(x0) + .25, x1, .5),
                       np.arange(np.floor(y0) + .25, y1, .5))
    inside = geo.contains_xy(outline, x, y)
    x, y = x[inside], y[inside]
    points = geo.points(x, y)
    distance = geo.line_locate_point(axis, points)
    terrain = heights([args.dtm2010], x, y) if args.dtm2010 else None
    for year, paths in [(2010, [args.dsm2010]), (2020, args.dsm2020)]:
        z = heights(paths, x, y)
        for label, track, platform in [('P1', west, p1), ('P2', east, p2)]:
            edge = track.intersection(platform)
            offset = geo.distance(points, edge)
            deck = geo.contains(platform, points) & (offset < 1.5)
            good = deck & (z > 10.70) & (z < 11.30)
            pairs = []
            for start in range(0, 330, 10):
                band = (distance >= start) & (distance < start + 10)
                keep = band & good
                if keep.sum() >= max(5, .15 * (band & deck).sum()):
                    pairs.append((np.median(distance[keep]), np.median(z[keep])))
            slope, intercept = fit(pairs)
            print(f'{year} {label} edge {len(pairs)} bins, {100*slope:+.5f}%, '
                  f'fit at 140 m {intercept + 140*slope:.3f} mPD')
            for start, end in [(0, 30), (30, 60), (120, 150), (250, 290)]:
                band = deck & (distance >= start) & (distance < end)
                keep = good & band
                if keep.any():
                    print(f'  {start}–{end} m, {keep.sum()}/{band.sum()} cells, '
                          f'raw {np.median(z[band]):.3f}, retained {np.median(z[keep]):.3f} mPD')

            # Central 150 m. Low cells can be ballast or interpolated pixels.
            core = geo.contains(track, points) & (offset > .5) & (geo.distance(axis, points) > .5)
            core &= (distance >= 100) & (distance < 250)
            low = core & (z > 9.2) & (z < 10.3)
            print(f'  Track 100–250 m, {low.sum()}/{core.sum()} low cells')
            medians, percentiles, ground = [], [], []
            for start in range(100, 250, 10):
                band = core & (distance >= start) & (distance < start + 10)
                keep = band & low
                if year == 2010 and terrain is not None and band.any():
                    ground.append((start + 5, np.median(terrain[band])))
                if band.any() and keep.sum() >= .30 * band.sum():
                    medians.append((start + 5, np.median(z[keep])))
                    percentiles.append((start + 5, np.percentile(z[band], 10)))
            if ground:
                print(f'  DTM median {100*fit(ground)[0]:+.5f}% '
                      f'({ground[0][1]:.3f} to {ground[-1][1]:.3f} mPD)')
            if len(medians) == 15:
                print(f'  15 supported bins, low median {100*fit(medians)[0]:+.5f}%, '
                      f'raw p10 {100*fit(percentiles)[0]:+.5f}% '
                      f'({percentiles[0][1]:.3f} to {percentiles[-1][1]:.3f} mPD)')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('units', type=Path)
    parser.add_argument('dsm2010', type=Path)
    parser.add_argument('dsm2020', type=Path, nargs=4)
    parser.add_argument('--dtm2010', type=Path, help='Optional e839n830 terrain grid')
    measure(parser.parse_args())
