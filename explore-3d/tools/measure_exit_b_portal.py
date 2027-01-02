#!/usr/bin/env python3
"""Check Exit B and the adjacent turn against the LandsD University Station IMDF.

Use the Indoor Map ZIP and the marks from University_Station_aisle_2025_04_part1.jpg
listed below. Requires pyproj and NumPy. Optional --aisle needs Pillow. See data/university-station.md.
"""
import argparse
from itertools import product
import json
from zipfile import ZipFile

import numpy as np
from pyproj import Transformer


def plan(archive):
    # Use IMDF IDs so the checks are independent of GeoJSON feature order.
    hk = Transformer.from_crs(4326, 2326, always_xy=True)
    c, s = .97133047, .23773331
    with ZipFile(archive) as data:
        features = {f['id']: f['geometry']['coordinates']
                    for layer in ('opening', 'unit')
                    for f in json.loads(data.read(f'University Station/{layer}.geojson'))['features']}

    def points(key):
        coords = np.array(features[key])
        if coords.ndim == 3:
            coords = coords[0]  # Outer ring of a unit
        lon, lat, height = coords.T
        east, north = hk.transform(lon, lat)
        a, b = east-839715.0281, 830450.8666-north
        return np.column_stack((c*a+s*b, c*b-s*a, height))

    def length(xy):
        return np.linalg.norm(np.diff(xy[:, :2], axis=0), axis=1).sum()

    gate = points('cf84f1c9-28df-4c65-b6c8-aea7de61bf71')
    mouth = points('a486dd82-98ae-4801-8265-940f5a896c22')
    side = points('806223b5-e06a-4146-85e5-63e644434aef')
    ramp = points('8dfb7342-20d9-4b57-a49b-892593d97b77')
    landing = points('7bbbe8cd-75ee-45bc-af68-4fd60ccbae13')
    print('Opening                    u       v   level   width (m)')
    for name, line in [('Opening 2 (Exit B)', gate), ('Opening 7 (passage)', mouth),
                       ('Opening 49 (turn)', side)]:
        mid = (line[0]+line[-1])/2
        print(f'{name:20}', *(f'{v:7.3f}' for v in mid), f'{length(line):7.3f}')
    # Project onto the normal to the turn. The ramp polygon sits on one
    # storey reference throughout, even though the photo shows a slope.
    axis = side[-1, :2]-side[0, :2]
    normal = np.array([-axis[1], axis[0]])/np.linalg.norm(axis)
    for name, ring in [('Unit 50 ramp', ramp), ('Unit 51 landing', landing)]:
        print(name, f'length {np.ptp(ring[:, :2] @ normal):.3f} m',
              'mapped elevations', np.unique(ring[:, 2]))
    return length(mouth), np.ptp(ramp[:, :2] @ normal)


def entrance_vp():
    # Centre marks on the top and bottom grips, then the right jamb foot.
    # Short lines and possible slope make this an indicative estimate only.
    legs = [[(1570,1735),(1590,1721),(1620,1699),(1648,1680),(1656,1675)],
            [(1560,1872),(1580,1853),(1590,1843),(1600,1831),(1640,1790)],
            [(2322,1927),(2330,1939),(2338,1948),(2346,1957),(2354,1967)]]
    slope, intercept = np.array([np.polyfit(*np.array(leg).T, 1) for leg in legs]).T
    return np.linalg.lstsq(np.column_stack((-slope, np.ones(3))), intercept, rcond=None)[0]


def clearance(width):
    # Assume level paving from outside corner to first pier.
    print('Depth vanishing point from short lines', entrance_vp().round(1))
    # Camera facing along the passage, with vanishing point (vx,vy).
    # x spans the shopfront, y points downward, z points into passage.
    # Vary the mark at the right jamb. x=2354 is its outside corner.
    # x=2308 is the inside return projected onto the same opening plane.
    for right in (2354, 2308):
        rows, signs = [], []
        for f, vx, vy, floor, foot, soffit in product(
            (1550, 1630, 1720), (1870, 1910, 1950), (1470, 1510, 1550),
            (1968, 1982), (1860, 1870), (1404, 1418)
        ):
            z = np.array([vx-2016, vy-1512, f])
            z = z/np.linalg.norm(z)
            x = np.cross([0, 1, 0], z)
            x /= np.linalg.norm(x)
            y = np.cross(z, x)

            def ray(a, b):
                r = np.array([a-2016, b-1512, f])
                return np.array([r@x, r@y])/(r@z)

            # Z is the perpendicular distance to the opening plane.
            Z = width/(ray(right, 1500)[0] - ray(1444, 1500)[0])
            eye = Z*ray(1860, floor)[1]
            rear = eye/ray(2130, foot)[1]
            front_clear = eye-Z*ray(1860, 1363)[1]
            rear_clear = eye-rear*ray(2130, soffit)[1]
            # Lower end of the centre fitting at three possible depths.
            fixture = eye-np.array([Z, (Z+rear)/2, rear])*ray(1860, 1400)[1]
            # Independent depth for a level soffit, if its back seam at
            # y=1404..1418 is the same height as its front edge at 1363.
            depth = (eye-front_clear)/ray(1860, soffit)[1]-Z
            rows.append([Z, eye, rear-Z, front_clear, rear_clear, *fixture, depth])
            # The Platform 1 sign lies just in front of the entrance plane.
            # Approximate it on that plane for comparison with the fascia.
            sw = Z*(ray(2175, 1232)[0] - ray(1537, 1232)[0])
            sh = Z*(ray(1856, 1296)[1] - ray(1856, 1168)[1])
            signs.append([sw, sh, eye-Z*ray(1856, 1232)[1]])
        print('Right edge', right, 'distance, eye, recess, lintel, rear, fitting front/mid/rear, level depth')
        print(np.percentile(rows, [0, 50, 100], axis=0).round(3))
        print('Median sign width, height and centre above floor (m)', np.median(signs, axis=0).round(3))


def photo_lines(image):
    # Full-size marks on University_Station_aisle_2025_04_part1.jpg.
    # Level references first, then the ramp kerb and three rails.
    if image is None:
        return np.array([
            [975,886.0,2294,895.3], [2620,1152.9,3461,1154.6],
            [2620,1180.9,3461,1182.3], [2620,1265.1,3461,1265.0],
            [2620,1348.9,3461,1345.8], [2620,1365.6,3461,1362.1],
            [2357,1820.2,2585,1816.0], [2357,1967.6,2585,1963.7],
            [2753,1900.8,3549,1822.5], [2650,1791.4,3494,1708.1],
            [2650,1847.3,3494,1762.6], [2644,1662.7,3185,1612.4],
        ])

    from PIL import Image
    with Image.open(image) as im:
        if im.size != (4032, 3024):
            raise ValueError('Expected the uncropped 4032 × 3024 aisle photograph')
        pixels = np.asarray(im.convert('L'), dtype=float)

    def fit(x0, y0, x1, y1, sign, span=1, threshold=5, margin=4):
        # Seek the strongest edge near the marked line in each column.
        # Reject occlusions such as the vertical posts before refitting.
        x = np.arange(x0, x1)
        base = np.rint(np.interp(x, [x0, x1], [y0, y1])).astype(int)
        yy = base[:, None] + np.arange(-margin, margin+1)
        gradient = sign*(pixels[yy+span, x[:, None]] - pixels[yy-span, x[:, None]])
        y = yy[np.arange(len(x)), gradient.argmax(axis=1)]
        keep = gradient.max(axis=1) > threshold
        for _ in range(4):
            if keep.sum() < len(x)/2:
                raise ValueError(f'Too few usable columns near {x0}, {y0}')
            line = np.polyfit(x[keep], y[keep], 1)
            residual = y - np.polyval(line, x)
            keep &= abs(residual) < max(2.2, 1.8*np.std(residual[keep]))
        a, b = np.polyval(line, [x0, x1-1])
        print(f'{x0},{a:.1f} to {x1-1},{b:.1f}: {keep.sum()}/{len(x)} columns')
        return x0, a, x1-1, b

    return np.array([
        fit(975,886,2295,898,1),
        fit(2620,1154,3462,1157,-1,1,9), fit(2620,1179,3462,1181,1,1,9),
        fit(2620,1265,3462,1265,-1,1,9), fit(2620,1350,3462,1345,1,1,9),
        fit(2620,1367,3462,1363,-1,1,9),
        fit(2357,1821,2586,1817,-1), fit(2357,1968,2586,1964,-1),
        fit(2753,1899,3550,1819,1), fit(2650,1795,3495,1714,1,2,5,8),
        fit(2650,1854,3495,1768,1,2,5,8), fit(2644,1662,3186,1611,1,1,5,6),
    ])


def kerb_photo(run, lines):
    # Parapet, two fascia courses, three transom edges and two joints
    # on the pier left of the ramp. Leave out each reference in turn.
    courses = lines[:8]
    # In centred pixels a level course y = mx + b must satisfy m = r - kb,
    # for a common vanishing direction [1,r,fk]. Keep well-separated pairs.
    fits = []
    for omit in range(len(courses)):
        x, y, u, v = (np.delete(courses, omit, axis=0)-[2016,1512]*2).T
        m = (v-y)/(u-x)
        b = y-m*x
        i,j = np.where(np.triu(np.abs(b[:,None]-b)>250, 1))
        k = np.median((m[i]-m[j])/(b[j]-b[i]))
        fits.append((np.median(m+k*b), k))
    print('Apparent roll (degrees)', np.degrees(np.arctan(np.median(fits, axis=0)[0])).round(2))
    # The utility box obscures the far end. Extrapolate the pitch over
    # the IMDF ramp run. Perturb the endpoint heights by one pixel.
    labels = ['Kerb', 'Middle rail', 'Lower rail', 'Rear handrail']
    for label, (x, y, u, v) in zip(labels, lines[8:]):
        rises = []
        for (r,k), f, vy, a, b in product(fits, (1555,1630,1720), (1501,1524,1548), (-1,1), (-1,1)):
            # Vary the roll fit, 14 mm equivalent focal length and horizon.
            h = np.array([1,r,f*k])
            t = (1512-vy)/f
            down = np.array([-r-f*k*t,1,t])
            # The ramp direction lies on the plane through both image rays.
            n = np.cross([x-2016,y+a-1512,f], [u-2016,v+b-1512,f])
            rises.append(run*(n @ h)*np.linalg.norm(down)/((n @ down)*np.linalg.norm(h)))
        print(label, 'rise (m)', np.percentile(rises,[0,50,100]).round(3))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive')
    parser.add_argument('--aisle', help='refit the ramp lines using the original April 2025 photo')
    args = parser.parse_args()
    width, run = plan(args.archive)
    clearance(width)
    kerb_photo(run, photo_lines(args.aisle))
