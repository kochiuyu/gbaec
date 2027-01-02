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

    bakery = points('6872ec00-a46a-4b26-9068-8b5c68d11b31')
    unit = points('ea5c9b8b-fdaa-4a2b-b9e1-25dd95f9c90d')
    print('Mapped bakery opening v and end wall', bakery[[0, -1], 1].round(3), unit[:, 1].min().round(3))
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


def orientation(courses):
    # In centred pixels a level course y = mx + b must satisfy m = r - kb,
    # for a common vanishing direction [1,r,fk]. Keep well-separated pairs.
    x, y, u, v = (courses - [2016, 1512]*2).T
    m = (v-y)/(u-x)
    b = y-m*x
    i, j = np.where(np.triu(np.abs(b[:, None]-b) > 250, 1))
    k = np.median((m[i]-m[j])/(b[j]-b[i]))
    return np.median(m+k*b), k


def axes(f, horizon, fit):
    # Right along the facade, down and into the passage.
    r, k = fit
    t = (1512-horizon)/f
    x, y = np.array([[1, r, f*k], [-r-f*k*t, 1, t]])
    x /= np.linalg.norm(x)
    y /= np.linalg.norm(y)
    return x, y, np.cross(x, y)


def projection(f, horizon, fit):
    x, y, z = axes(f, horizon, fit)

    def ray(a, b):
        p = np.array([a-2016, b-1512, f])
        return np.array([p@x, p@y])/(p@z)
    return ray


FOCALS = (1555, 1630, 1720)
HORIZONS = (1501, 1524, 1548)


def report(label, samples, units='m, '):
    print(label, f'({units}min/median/max)')
    print(np.percentile(samples, [0, 50, 100], axis=0).round(3))


def clearance(width, fit):
    # Back-project the feet onto level paving first. This checks whether
    # the jambs and the return can share one scale at the front plane.
    controls, fittings, depths, sign, sensitivity = [], [], [], [], []
    for f, horizon, top in product(FOCALS, HORIZONS, (1365, 1367, 1369)):
        ray = projection(f, horizon, fit)
        corner = ray(2354, 1968)

        def floor(u, v):
            p = ray(u, v)
            q = corner[1]/p[1]
            return np.array([q*p[0]-corner[0], q-1])

        left = floor(1444, 1983)
        z = width/-left[0]
        eye = z*corner[1]
        near, far = floor(2089, 1865)*z, floor(2184, 1863)*z
        # Project the bakery frame and end wall onto the same front plane
        # as opening 7. Compare to opening 0 and the edge of unit 32.
        bakery = [-34.133-z*(ray(px, 1500)[0]-corner[0]) for px in (51, 1061, 1338)]
        controls.append([z*left[1], *(floor(2312, 1914)*z), *bakery])
        lip = eye-z*ray(1860, 1363)[1]
        sign.append([z*(ray(2175, 1232)[0]-ray(1537, 1232)[0]),
                     z*(ray(1856, 1296)[1]-ray(1856, 1168)[1]),
                     eye-z*ray(1856, 1232)[1]])
        # If the dome collar touches the white soffit, its projection
        # sets its depth. The rectangular fitting is inside a dark track.
        d = (eye-lip)/ray(1998, 1386)[1]
        fittings.append([*(near+far)/2, far[0]-near[0], lip, d-z,
                         eye-d*ray(1998, 1415)[1],
                         (z+1.08)*(ray(1880, 1380)[0]-ray(1850, 1380)[0]),
                         z*(ray(1890, 1363)[0]-ray(1788, 1363)[0])])
        # Test the visible face against three possible mounting recesses,
        # then vary the assumed setback by 24 cm in either direction.
        row = []
        for recess in (0, .05, .10):
            d = (eye-lip-recess)/ray(1860, top)[1]
            row.extend([d-z, eye-d*ray(1860, 1400)[1]])
        row.extend(eye-(z+offset)*ray(1864, 1400)[1] for offset in (.84, 1.08, 1.32))
        depths.append(row)
        # At the model centre a 2 cm change can be only a few pixels.
        # Vary the floor line and overhead marks at fixed plan scale.
        # The white lip also sets the collar's depth.
        for step, edge, collar, bottom in product((-3, 3), repeat=4):
            foot = z*ray(2354, 1968+step)[1]
            ceiling = foot-z*ray(1860, 1363+edge)[1]
            dome = (foot-ceiling)/ray(1998, 1386+collar)[1]
            sensitivity.append([ceiling, foot-(z+1.08)*ray(1864, 1400+bottom)[1],
                                foot-dome*ray(1998, 1415+bottom)[1]])
    report('Jamb depth difference, return sideways/depth, projected bakery v', controls)
    report('Pier sideways/depth/width, white lip, dome depth/height, box/track widths', fittings)
    report('Box setback/clearance at 0/50/100 mm recess, clearance at .84/1.08/1.32 m', depths)
    report('Sign width, height, centre height', sign)
    report('±3 px sensitivity, lip, box at model centre, dome', sensitivity)


def ramp_posts(width, run, fit):
    # Inverse-project post feet onto the estimated slope. Keep the two
    # opening scales separate to show the effect of using the return.
    # The hydrant hides the first post foot. Each tuple gives x, foot y,
    # and the y coordinates where the horizontal bars cross the post.
    front = [(2651, None, 1733, 1796, 1854), (3075, 1858, 1693, 1754, 1811),
             (3488, 1817, 1652, 1713, 1769)]
    rear = [(2808, 1814, 1657), (3202, 1776, 1616)]
    for right in (2354, 2308):
        samples = []
        for f, horizon, kerb, delta in product(FOCALS, HORIZONS, (.08, .10, .12), (-2, 2)):
            ray = projection(f, horizon, fit)
            z = width/(ray(right, 1500)[0]-ray(1444, 1500)[0])
            # The ramp begins 22 cm beyond opening 7.
            x0 = z*ray(right, 1500)[0]+.22
            eye = z*ray(2354, 1967)[1]
            m = .37/run

            def depth(x, y, offset):
                a, b = ray(x, y+delta)
                return (eye+m*x0-offset)/(b+m*a)

            row = []
            for offset, posts in [(kerb, front), (0, rear)]:
                d = np.mean([depth(x, y, offset) for x, y, *_ in posts if y])
                row.append(.17+z-d)
                heights = []
                for x, _, *bars in posts:
                    s = d*ray(x, bars[0])[0]-x0
                    row.append(-34.353-s)
                    heights.append([eye-d*ray(x, y)[1]-m*s for y in bars])
                row.extend(np.mean(heights, axis=0))
            samples.append(row)
        report(f'Right jamb {right}, front u, three v, heights, rear u, two v, height', samples)


def read_aisle(image):
    if image is None:
        return None
    from PIL import Image
    with Image.open(image) as im:
        if im.size != (4032, 3024):
            raise ValueError('Expected the uncropped 4032 × 3024 aisle photograph')
        return np.asarray(im.convert('L'), dtype=float)


def photo_lines(pixels):
    # Full-size marks on University_Station_aisle_2025_04_part1.jpg.
    # Level references first, then the ramp kerb and three rails.
    if pixels is None:
        return np.array([
            [975,886.0,2294,895.3], [2620,1152.9,3461,1154.6],
            [2620,1180.9,3461,1182.3], [2620,1265.1,3461,1265.0],
            [2620,1348.9,3461,1345.8], [2620,1365.6,3461,1362.1],
            [2357,1820.2,2585,1816.0], [2357,1967.6,2585,1963.7],
            [2753,1900.8,3549,1822.5], [2650,1791.4,3494,1708.1],
            [2650,1847.3,3494,1762.6], [2644,1662.7,3185,1612.4],
        ])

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
    fits = [orientation(np.delete(courses, omit, axis=0)) for omit in range(len(courses))]
    print('Apparent roll (degrees)', np.degrees(np.arctan(np.median(fits, axis=0)[0])).round(2))
    # Also check two pairs of post feet. Their separation is shorter
    # than the fitted rail edges, and these hand marks are less precise.
    marks = [*lines[8:], (2651, 1733, 3486, 1652),
             (2808, 1814, 3202, 1776), (3075, 1858, 3488, 1817)]
    labels = ['Kerb', 'Middle rail', 'Lower rail', 'Rear handrail',
              'Top bar', 'Rear feet', 'Front feet']
    for label, (x, y, u, v) in zip(labels, marks):
        rises = []
        errors = (-2, 2) if label.endswith('feet') else (-1, 1)
        for fit, f, vy, a, b in product(fits, FOCALS, HORIZONS, errors, errors):
            h, down, _ = axes(f, vy, fit)
            # The ramp direction lies on the plane through both image rays.
            n = np.cross([x-2016, y+a-1512, f], [u-2016, v+b-1512, f])
            rises.append(run*(n @ h)/(n @ down))
        print(label, 'rise (m)', np.percentile(rises, [0, 50, 100]).round(3))


def fixture_profiles(width, fit, pixels):
    # The lower left corner of the box is silhouetted against a light.
    # The crossbar behind the dome cuts across its upper half. Only fit
    # the arc below the bar, bracketing the dark-to-light boundary.
    x, y, collar = 1850.5, 1400.5, 1384.5
    arcs = [(2000., 1416.9, 20.)]
    if pixels is not None:
        edges = 1843.5+np.argmax(-np.diff(pixels[1394:1401, 1843:1861], axis=1), axis=1)
        base = 1396.5+np.argmax(np.diff(pixels[1396:1406, 1851:1869], axis=0), axis=0)
        x, y = np.median(edges), np.median(base)
        collar = np.median(1384.5+np.argmax(-np.diff(pixels[1384:1389, 1989:2011], axis=0), axis=0))
        print('Box corner and collar (px)', x, y, collar, 'left and bottom spans', np.ptp(edges), np.ptp(base))
        arcs = []
        for threshold in (28, 34, 40):
            dark = pixels[1405:1419, 1980:2021] < threshold
            crossing = dark[:-1] & ~dark[1:]
            columns = np.flatnonzero(crossing.any(axis=0))
            if len(columns) < 25:
                raise ValueError('Too few samples on lower dome arc')
            a, b = columns-20, 5.5 + crossing[:, columns].argmax(axis=0)
            # Least squares circle in pixels relative to (2000, 1400).
            m = np.column_stack((2*a, 2*b, np.ones_like(a)))
            cx, cy, k = np.linalg.lstsq(m, a*a+b*b, rcond=None)[0]
            radius = np.sqrt(k+cx*cx+cy*cy)
            arcs.append((2000+cx, 1400+cy+radius, radius))
            print('Dome threshold, samples, centre x, bottom y, radius (px)',
                  threshold, len(a), np.round(arcs[-1], 2))

    offsets, shape, tiles, returns = [], [], [], []
    for f, horizon in product(FOCALS, HORIZONS):
        ray = projection(f, horizon, fit)
        right, left = ray(2354, 1968), ray(1444, 1983)
        z = width/(right[0]-left[0]*right[1]/left[1])
        eye = z*right[1]
        tiles.append([eye-z*ray(2580, row)[1] for row in (1817, 1670, 1523, 1376, 1229)])
        # The end of the inner grip is just past the last post.
        # Its centre line is 1.73 m behind the opening in the model.
        corner = ray(3252, 1615)
        returns.append((z+1.73)*np.array([corner[0]-ray(3202, 1615)[0],
                                          ray(3252, 1659)[1]-corner[1]]))
        if f == 1630 and horizon == 1524:
            print('Photo eye u, v, height', np.round([.17+z, -34.133+z*right[0], eye], 5))
            for px, py in [(1866,1356), (1866,1383), (1853,1396), (1845,1396), (1863,1406), (1999,1410)]:
                print('Sightline', px, py, 'dy,dv for du=-1', -ray(px, py)[::-1].round(6))
        normal = axes(f, horizon, fit)[2]
        vp = np.array([2016, 1512])+f*normal[:2]/normal[2]
        # A straight, level lower edge parallel to the aisle projects
        # toward vp. Compare the offsets for two visible thicknesses.
        d = z+1.08
        depth = d/(np.array([(x-2016)/f, (y-1512)/f, 1])@normal)/normal[2]
        offsets.append([*(vp-[x, y])*.48/(depth+.48), *(vp-[x, y])*.06/(depth+.06),
                        d*(ray(1880, y)[0]-ray(x, y)[0]), eye-d*ray(x, y)[1]])
        # The collar's top edge nearest the camera is one radius closer
        # than the centre. Assume it touches the white lip. The arc is
        # small enough to use its centre depth for both tangents.
        lip = eye-z*ray(1860, 1363)[1]
        for cx, cy, radius in arcs:
            centre = (eye-lip)/ray(cx, collar)[1]+.105
            size = centre*(ray(cx+radius, cy)[0]-ray(cx-radius, cy)[0])/2
            shape.append([centre-z, size, eye-centre*ray(cx, cy)[1]])
    report('Rear grip extension and drop', returns)
    report('Tile course heights on the right jamb', tiles)
    report('Box edge motion dx/dy (px) at 48 and 6 cm, width and clearance (m)', offsets, units='')
    report('Dome setback, radius and clearance from the lower arc', shape)


def ramp_seams(width, run, fit):
    # Cuts across the dark floor joints in the 2025 aisle image.
    # Successive rows shift up by 5 pixels. Zero marks a hidden
    # intersection. The two rightmost joints are much fainter.
    marks = [
        [2689,2761,2835,2904,2977,3048,3118,3190,3264,3336],
        [2681,2752,2824,2894,2967,3036,3105,3178,3245,3320],
        [2673,2744,2814,2884,2956,3024,3095,3165,3233,3307],
        [0,2735,2804,2872,2943,3014,0,3149,3218,3288],
        [0,2725,2795,2863,2930,2998,0,3135,3204,3274],
        [0,2718,2786,2855,2922,2987,3053,3122,3192,3258],
        [0,2709,2776,2841,2908,2974,3043,3108,3175,3241],
    ]
    samples = {8: [], 10: []}
    rises = np.arange(601)/1000  # integer millimetres of rise
    model = 370
    for f, horizon in product(FOCALS, HORIZONS):
        ray = projection(f, horizon, fit)
        z = width/(ray(2354, 1500)[0]-ray(1444, 1500)[0])
        x0 = z*ray(2354, 1500)[0]+.22
        eye = z*ray(2354, 1967)[1]
        # For transverse joints at station s the along/down ratio
        # (x0+s)/(eye-s*rise/run) is independent of camera depth.
        def ratios(dx):
            return np.array([np.median([np.divide(*ray(x+dx, 1888-(x+dx-2688)/10-5*j))
                                        for j, x in enumerate(xs) if x]) for xs in zip(*marks)])

        def spacing(r):
            s = (eye*r-x0)/(1+r*rises[:, None]/run)
            j = np.arange(len(r))-(len(r)-1)/2
            pitch = s@j/(j@j)
            error = np.std(s-pitch[:, None]*j, axis=1)
            return [rises[error.argmin()], pitch[model], error[model], error[0],
                    s[model, 0], s[model, -1]]

        r = ratios(0)
        for count, rows in samples.items():
            rows.append(spacing(r[:count]))
        # Move each joint by one pixel, keeping all seven marks on it
        # together. Enumerate the signs instead of assuming random noise.
        if f == 1630 and horizon == 1524:
            low, high = ratios(-1), ratios(1)
            for count in samples:
                trials = [spacing(np.where(signs, high[:count], low[:count]))[0]
                          for signs in product((False, True), repeat=count)]
                print(count, 'joints, ±1 px envelope (m)', min(trials), max(trials))
    for count, rows in samples.items():
        report(f'{count} floor joints, best rise, pitch at .37, RMS .37, RMS flat, first and last s', rows)


def network(path):
    # LandsD Indoor Network FeatureServer query in HK1980 with returnZ=true.
    with open(path) as stream:
        features = json.load(stream)['features']
    links = {row['attributes']['PedestrianRouteID']: row for row in features}
    c, s = .97133047, .23773331
    for route in [1000518049, 1000518060, 1000517979, 1000518052, 1000517969]:
        link = links[route]
        x, y, z = np.asarray(link['geometry']['paths'][0]).T
        a, b = x-839715.0281, 830450.8666-y
        print(route, 'gradient', link['attributes']['Gradient'], 'u, v, storey (m)')
        print(np.column_stack((c*a+s*b, c*b-s*a, z)).round(3))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive')
    parser.add_argument('--aisle', help='refit the ramp lines using the original April 2025 photo')
    parser.add_argument('--network', help='check the walk against the LandsD indoor route JSON')
    args = parser.parse_args()
    width, run = plan(args.archive)
    pixels = read_aisle(args.aisle)
    lines = photo_lines(pixels)
    fit = orientation(lines[:8])
    clearance(width, fit)
    fixture_profiles(width, fit, pixels)
    kerb_photo(run, lines)
    ramp_seams(width, run, fit)
    ramp_posts(width, run, fit)
    if args.network:
        network(args.network)
