#!/usr/bin/env python3
"""Estimate Exit B awning supports and slope from two unscaled Commons JPEGs.

python tools/measure_exit_b_awning.py University_Station_Exit_B_2025_04_part1.jpg \
    University_Station_2021_04_part6.jpg

https://commons.wikimedia.org/wiki/File:University_Station_Exit_B_2025_04_part1.jpg
https://commons.wikimedia.org/wiki/File:University_Station_2021_04_part6.jpg

Requires NumPy and Pillow. See data/university-station.md for the survey axes.
Both phones report 14 mm equivalent. Intrinsics, roll and the partially hidden
jamb feet are approximate. The brackets and tube obscure the exact pane edge.
"""
import argparse
from itertools import product

import numpy as np
from PIL import Image

from measure_exit_b_photos import camera, frontage_lines


# Original 4032 x 3024 pixels, left to right in each picture. LandsD opening 2
# spans 16.24 m with its midpoint at approximately (u, v) = (-2.20, 2.48).
# The 2025 south foot is hidden by the planter and inferred at floor level.
FEET = np.array([[(1445, 1680), (3066, 1796)], [(951, 2026), (2987, 1721)]])
# Each row identifies a feature in 2025 then 2021. Tube centres at the
# northern two trusses, then the attachment pins at the lower ends of the ties.
PAIRS = np.array([[(3324, 786), (3817, 1070)], [(1679, 1044), (3260, 797)],
                  [(3308, 734), (3800, 1048)], [(1696, 1013), (3228, 760)]])
SOUTH = [(937, 1166), (503, 1235)]  # Further tube centres visible in 2025 only
# Approximate line segments along the lower flanges, (x0,y0,x1,y1).
FLANGES = [[(1700, 1080, 2030, 1267), (951, 1177, 1365, 1304), (527, 1252, 910, 1332)],
           [(3000, 1279, 3800, 1094), (2390, 1185, 3240, 841)]]


def fit_flange(pixels, segment):
    """Follow the bright lower edge against its darker background."""
    x0, y0, x1, y1 = segment
    x = np.arange(x0, x1)
    y = np.rint(y0 + (y1-y0)*(x-x0)/(x1-x0)).astype(int) + np.arange(-10, 11)[:, None]
    strip = pixels[y, x]
    contrast = strip[:-2] - strip[2:]
    edge = y[contrast.argmax(axis=0) + 1, np.arange(len(x))]
    good = contrast.max(axis=0) > 28
    for limit in (6, 4, 3, 2, 2):
        if good.sum() < len(x) / 4:
            raise ValueError(f'Insufficient edge contrast at {segment}. Check photo order and size.')
        m, b = np.polyfit(x[good], edge[good], 1)
        good &= np.abs(m*x + b - edge) < limit
    return [(x0, m*x0 + b), (x1, m*x1 + b)]


def measure(vps, edges, focal=(1630, 1630), roll=(0, 0), feet=FEET, pairs=PAIRS):
    origins, directions, grades = [], [], []
    for i, sign in enumerate((1, -1)):
        project = camera((2016, 1512), focal[i], vps[i], roll[i])

        # Inward rays with du = -1. The vanishing point lies on opposite
        # sides of the two frames, so the two local camera bases differ.
        def ray(p):
            return project(p, 0, 1) * [-1, 1, sign]

        a, b = map(ray, feet[i])
        depth = 16.24 / (a[1] - b[1])
        origins.append(np.array([-2.20, 2.48, 0]) - depth*(a+b)/2)
        directions.append([ray(p) for p in pairs[:, i]])
        # Each flange lies in a constant-v plane. Its distance cancels
        # when taking the ratio of the vertical and outward changes.
        for segment in edges[i]:
            a, b = map(ray, segment)
            du, _, dh = b/b[1] - a/a[1]
            grades.append(100*dh/du)
        if i == 0:
            south = np.array([ray(p) for p in SOUTH])

    # Midpoints of the shortest segments between corresponding sight lines.
    left, right = origins
    points, gaps = [], []
    for a, b in zip(*directions):
        s, t = np.linalg.lstsq(np.column_stack((a, -b)), right-left, rcond=None)[0]
        x, y = left + s*a, right + t*b
        points.append((x+y)/2)
        gaps.append(np.linalg.norm(x-y))
    tube, pins = np.split(np.array(points), 2)
    u = tube[:, 0].mean()
    # Assume the front tube stays parallel to the frontage for the last two
    # trusses. These locations depend on the inferred depth of the first two.
    extra = left + (left[0]-u)*south
    result = np.r_[u, pins[:, 0].mean(), np.median(grades), tube[:, 1], extra[:, 1]]
    return result, points, gaps, grades


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('april2025')
    parser.add_argument('april2021')
    args = parser.parse_args()
    edges = []
    for path, segments in zip([args.april2025, args.april2021], FLANGES):
        with Image.open(path) as image:
            if image.size != (4032, 3024):
                parser.error('Expected original 4032 x 3024 photos')
            pixels = np.asarray(image.convert('L'), dtype=np.int16)
        edges.append([fit_flange(pixels, line) for line in segments])

    # Refit the 2025 wall joints. The 2021 estimate comes from the fascia and
    # jambs used by measure_exit_b_photos.exterior, translated to full pixels.
    wall, _ = frontage_lines(args.april2025)
    vp = np.linalg.lstsq(wall[:, :2], -wall[:, 2], rcond=None)[0] + [0, 1150]
    vps = np.array([vp, (3783 + 830, 257 + 1220)])
    result, points, gaps, grades = measure(vps, edges)
    print('Vanishing points (px)', vps.round(1).tolist())
    print('Feature      u, v, height above sill (m)   ray separation (m)')
    for name, xyz, gap in zip(['tube 1', 'tube 2', 'pin 1', 'pin 2'], points, gaps):
        print(f'{name:10}', *(f'{v:7.2f}' for v in xyz), f'{gap:12.2f}')
    print('Outward grades (%) in photo order', np.round(grades, 2))

    print(f'Mean tube and pin offsets from u = 2.85 m: {result[0]-2.85:+.2f}, {result[1]-2.85:+.2f} m')
    print('The pane edge itself is obscured. Positive offsets point outwards.')
    print('\nSensitivity, one factor at a time. Each column gives its own extrema.')
    print('                     tube u   pin u  grade %     v1      v2      v3      v4')

    def row(label, values):
        print(f'{label:20}', *(f'{v:7.2f}' for v in values))

    row('Baseline', result)
    def bounds(label, trials):
        values = [trial[0] for trial in trials]
        row(label + ' min', np.min(values, axis=0))
        row(label + ' max', np.max(values, axis=0))

    bounds('f 1550–1750 px', (measure(vps, edges, focal=f)
                              for f in product((1550, 1750), repeat=2)))
    bounds('VP x ±150 px', (measure(vps + [[a, 0], [b, 0]], edges)
                            for a, b in product((-150, 150), repeat=2)))
    bounds('Roll ±0.01 rad', (measure(vps, edges, roll=r)
                              for r in product((-.01, .01), repeat=2)))

    # Move one hand-picked coordinate at a time. The numerical spread
    # does not include lens distortion or systematic landmark errors.
    def shifted(marks):
        for index in np.ndindex(marks.shape):
            for offset in (-8, 8):
                moved = marks.copy()
                moved[index] += offset
                yield moved

    bounds('One foot ±8 px', (measure(vps, edges, feet=p) for p in shifted(FEET)))
    bounds('One mark ±8 px', (measure(vps, edges, pairs=p) for p in shifted(PAIRS)))


if __name__ == '__main__':
    main()
