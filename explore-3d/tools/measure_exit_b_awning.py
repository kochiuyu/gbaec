#!/usr/bin/env python3
"""Estimate Exit B awning supports and slope from two original Commons JPEGs.

python tools/measure_exit_b_awning.py University_Station_Exit_B_2025_04_part1.jpg \
    University_Station_2021_04_part6.jpg

https://commons.wikimedia.org/wiki/File:University_Station_Exit_B_2025_04_part1.jpg
https://commons.wikimedia.org/wiki/File:University_Station_2021_04_part6.jpg

Requires NumPy and Pillow. See data/university-station.md for the survey axes.
Both phones report 14 mm equivalent. Intrinsics, roll and the partially hidden
jamb feet are approximate. The rim check also uses stored pixel
marks from three additional views, so no further downloads are needed.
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


def calibrated_views(vps, focal=(1630, 1630), roll=(0, 0), feet=FEET):
    def view(i, sign):
        project = camera((2016, 1512), focal[i], vps[i], roll[i])

        # Inward rays with du = -1. The vanishing point lies on opposite
        # sides of the two frames, so the two local camera bases differ.
        def ray(p):
            return project(p, 0, 1) * [-1, 1, sign]

        a, b = map(ray, feet[i])
        depth = 16.24 / (a[1] - b[1])
        return np.array([-2.20, 2.48, 0]) - depth*(a+b)/2, ray

    return view(0, 1), view(1, -1)


def triangulate(views, pairs):
    """Midpoints and separations of corresponding sight lines."""
    (left, ray_a), (right, ray_b) = views
    points, gaps = [], []
    for p, q in pairs:
        a, b = ray_a(p), ray_b(q)
        s, t = np.linalg.lstsq(np.column_stack((a, -b)), right-left, rcond=None)[0]
        x, y = left + s*a, right + t*b
        points.append((x+y)/2)
        gaps.append(np.linalg.norm(x-y))
    return np.array(points), np.array(gaps)


def measure(vps, edges, focal=(1630, 1630), roll=(0, 0), feet=FEET, pairs=PAIRS):
    views = calibrated_views(vps, focal, roll, feet)
    points, gaps = triangulate(views, pairs)
    grades = []
    for (_, ray), segments in zip(views, edges):
        # Each flange lies in a constant-v plane. Its distance cancels
        # when taking the ratio of the vertical and outward changes.
        for segment in segments:
            a, b = map(ray, segment)
            du, _, dh = b/b[1] - a/a[1]
            grades.append(100*dh/du)
    tube, pins = np.split(points, 2)
    u = tube[:, 0].mean()
    # Assume the front tube stays parallel to the frontage for the last two
    # trusses. These locations depend on the inferred depth of the first two.
    left, ray = views[0]
    extra = left + (left[0]-u)*np.array([ray(p) for p in SOUTH])
    result = np.r_[u, pins[:, 0].mean(), np.median(grades), tube[:, 1], extra[:, 1]]
    return result, points, gaps, grades


# Hand-picked from the two Commons originals above, 2025 then 2021.
# Glazing clips grouped by rail, street to wall. The tube partly hides
# the front row and only two rear clips are clear enough to pair.
CLIPS = [
    [((2618, 879), (3525, 975)), ((2352, 922), (3436, 942)), ((2125, 961), (3335, 891)),
     ((1923, 993), (3215, 838)), ((1749, 1025), (3064, 778)), ((1592, 1050), (2881, 700))],
    [((3210, 885), (3440, 1095)), ((2912, 927), (3360, 1072)), ((2643, 965), (3280, 1046)),
     ((2413, 1002), (3180, 1017)), ((2201, 1030), (3075, 982)), ((2019, 1059), (2950, 944)),
     ((1852, 1082), (2790, 890))],
    [((2905, 1005), (3153, 1121)), ((2668, 1035), (3065, 1100)), ((2454, 1063), (2973, 1080)),
     ((2268, 1088), (2851, 1050)), ((2090, 1110), (2731, 1020)), ((1944, 1129), (2573, 982))],
    [((2490, 1125), (2798, 1137)), ((2315, 1143), (2687, 1119))],
]
LAMPS = [((2905, 1145), (3160, 1211)), ((2454, 1185), (2973, 1178)),
         ((2090, 1217), (2731, 1132)), ((1800, 1242), (2404, 1074))]
# Remaining lamp bottoms and (rim, front clip) seam pairs in 2025 only.
MORE_LAMPS = [(1557, 1264), (1352, 1281), (1058, 1272), (904, 1288), (772, 1300)]
SEAMS = [((2610, 852), (2618, 879)), ((2110, 938), (2125, 961)), ((1731, 1007), (1749, 1025)),
         ((1434, 1059), (1454, 1072)), ((1194, 1099), (1216, 1113))]


def check_fittings(vps):
    views = calibrated_views(vps)
    origin, ray = views[0]
    rails = []
    print('\nPaired clips by rail, street to wall (m)')
    print('Count   mean u   max ray gap   v positions')
    for marks in CLIPS:
        clips, gaps = triangulate(views, marks)
        rails.append(clips[:, 0].mean())
        print(f'{len(marks):5} {rails[-1]:8.3f} {max(gaps):13.3f}  ', clips[:, 1].round(2))

    # Project each clip onto the measured front rail. Intersect the rim
    # ray with the same v plane. Small marking errors matter most when
    # the seam is nearly in line with the camera.
    overhang = []
    for edge, clip in SEAMS:
        a, b = ray(edge), ray(clip)
        overhang.append((origin[0]-rails[0]) * (1 - b[1]/a[1]))
    print('Glass beyond front rail (m)', np.round(overhang, 3))
    print(f'Mean overhang {np.mean(overhang):.3f} m, inferred rim u {rails[0]+np.mean(overhang):.3f} m')

    lamps, gaps = triangulate(views, LAMPS)
    print('Paired lamp bottoms, u, v, height above sill and ray gap (m)')
    print(np.column_stack((lamps, gaps)).round(3))
    # Check all nine against the rails visible above their hangers. The
    # southern three hang one rail further out and have only one view.
    marks = [p for p, _ in LAMPS] + MORE_LAMPS
    positions = [origin + (origin[0]-u)*ray(p)
                 for p, u in zip(marks, [rails[2]]*6 + [rails[1]]*3)]
    print('Lamp bottoms from 2025 assuming rail alignment, u, v, height above sill (m)')
    print(np.round(positions, 2))


# Four views of the front rim. First the April 2025 close-up, then
# https://commons.wikimedia.org/wiki/File:University_Station_2020_06_part6.jpg
# https://commons.wikimedia.org/wiki/File:HK_MTR_University_Station_2010.jpg
# https://commons.wikimedia.org/wiki/File:University_Station_exterior_2025_04_part1.jpg
# Original-image centre x, y and estimated focal length (pixels). The Canon
# photos use 15 mm on a 22.3 mm sensor and 6.1 mm on ~7.6 mm respectively.
RIM_CAMERAS = np.array([(2016, 1512, 1630), (3000, 2000, 4036),
                        (1136, 852, 1824), (2016, 1512, 1630)])
# Four tube centres north to south, then the two green pane corners in
# that same order. The north corner blends into the fascia in some views.
RIM_MARKS = np.array([
    [*PAIRS[:2, 0], *SOUTH, (3384, 718), (550, 1210)],
    [(5267, 2593), (5100, 2577), (4890, 2551), (4604, 2519), (5226, 2564), (4531, 2477)],
    [(1504, 810), (1311, 791), (1032, 762), (605, 721), (1485, 793), (565, 691)],
    [(3665, 1394), (3352, 1387), (2981, 1376), (2533, 1364), (3628, 1376), (2489, 1344)],
])


def rim_systems(stations, marks=RIM_MARKS, zoom=(1,)*4, roll=(0,)*4, omit=None):
    """Camera equations at each end, plus approximate pixels per metre."""
    v = stations - np.mean(stations)
    systems = [[], []]
    for i, (cx, cy, focal) in enumerate(RIM_CAMERAS):
        if i == omit:
            continue
        xy = (marks[i] - [cx, cy]) / (focal * zoom[i])
        # A pixel gives two equations X - xZ = Y - yZ = 0 in camera space.
        rays = np.zeros((6, 2, 3))
        rays[:, :, :2] = np.eye(2)
        rays[:, :, 2] = -xy
        # Project the straight tube O + vD. First fix O_z = 1 to remove
        # scale ambiguity, then recover metres by enforcing |D| = 1.
        fit = np.concatenate((rays[:4], v[:, None, None] * rays[:4]), axis=2).reshape(-1, 6)
        params = np.linalg.lstsq(np.delete(fit, 2, axis=1), -fit[:, 2], rcond=None)[0]
        origin, along = np.insert(params, 2, 1.).reshape(2, 3) / np.linalg.norm(params[2:])
        up = np.array([roll[i], -1, (along[1] - roll[i]*along[0])/along[2]])
        up /= np.linalg.norm(up)
        basis = np.column_stack((np.cross(up, along), along, up))
        # Keep the measured centre pixel at each end to avoid propagating
        # a line-fit residual into the short tube-to-corner offset.
        for end, j in enumerate((0, 3)):
            tube = np.r_[xy[j], 1] * (origin[2] + v[j]*along[2])
            ray = rays[4 + end]
            systems[end].append((ray @ basis, -ray @ tube, focal*zoom[i]/tube[2]))
    return systems


def rim_offsets(stations, **options):
    """Triangulate each corner relative to its end tube centre in metres."""
    offsets = []
    for equations in rim_systems(stations, **options):
        a, b, _ = zip(*equations)
        offsets.append(np.linalg.lstsq(np.vstack(a), np.concatenate(b), rcond=None)[0])
    return np.array(offsets)


def symmetric_rim(systems, pixels=False, inset=None):
    """Assume a straight level edge extending equally beyond both end trusses."""
    rows = []
    for sign, equations in zip((-1, 1), systems):
        for a, b, scale in equations:
            # Positive inset points inward. Extension runs north at the
            # first end and south at the last. Pixel weights approximate
            # the corner depth by the adjacent tube depth.
            rows.append(np.column_stack((a * [-1, sign, 1], b)) * (scale if pixels else 1))
    matrix = np.vstack(rows)
    a, b = matrix[:, :3], matrix[:, 3]
    if inset is None:
        return np.linalg.lstsq(a, b, rcond=None)[0]
    return np.r_[inset, np.linalg.lstsq(a[:, 1:], b-inset*a[:, 0], rcond=None)[0]]


def shifted(marks, amount=8):
    for index in np.ndindex(marks.shape):
        for offset in (-amount, amount):
            moved = marks.copy()
            moved[index] += offset
            yield moved


def check_rim(tube_u, stations):
    print('\nRim corners relative to end tube centres (m). Negative du is inboard.')
    print('                 du      dv      dh    rim u')
    for name, (du, dv, dh) in zip(('North', 'South'), rim_offsets(stations)):
        print(f'{name:12} {du:7.2f} {dv:7.2f} {dh:7.2f} {tube_u+du:7.2f}')
    print('Rim du sensitivity (m) with tube stations fixed. Absolute u also inherits tube error.')
    print('                     north min/max   south min/max')

    def ranges(label, trials):
        du = np.array([offsets[:, 0] for offsets in trials])
        print(f'{label:20}', *(f'{x:7.2f}' for x in np.stack((du.min(0), du.max(0)), axis=1).flat))

    ranges('Omit one camera', (rim_offsets(stations, omit=i) for i in range(4)))
    ranges('f ±5%', (rim_offsets(stations, zoom=z) for z in product((.95, 1.05), repeat=4)))
    ranges('Roll ±0.02 rad', (rim_offsets(stations, roll=r) for r in product((-.02, .02), repeat=4)))
    ranges('One mark ±5 px', (rim_offsets(stations, marks=m) for m in shifted(RIM_MARKS, 5)))

    # Compare the free fit with the model offsets u=3.06 and 2.60 m.
    # Omitting one view checks sensitivity, excluding systematic marking errors.
    print('\nSymmetric rim (m)   inset  extension    rise    rise omitting one camera')
    systems = rim_systems(stations)
    subsets = [rim_systems(stations, omit=i) for i in range(len(RIM_CAMERAS))]
    for inset in (None, 3.06-2.60):
        for pixels, label in [(False, 'Metric'), (True, 'Pixel')]:
            fit = symmetric_rim(systems, pixels, inset)
            heights = [symmetric_rim(s, pixels, inset)[2] for s in subsets]
            label += ' fixed' if inset is not None else ' free'
            print(f'{label:17} {fit[0]:6.3f} {fit[1]:10.3f} {fit[2]:8.3f}'
                  f'    {min(heights):.3f} to {max(heights):.3f}')


def check_profile(pixels, vps):
    """Trace the bright rim and the upper tube silhouette in April 2025."""
    origin, ray = calibrated_views(vps)[0]
    x = np.arange(590, 3250)

    def trace(y0, y1):
        # Search near each hand-picked line. Reject weak or displaced
        # edges from ties, reflections and the darker ends of the glass.
        line = y0 + (x-590)*(y1-y0)/(3250-590)
        y = np.rint(line).astype(int) + np.arange(-8, 8)[:, None]
        strip = pixels[y, x]
        contrast = strip[2:] - strip[:-2]
        edge = y[contrast.argmax(axis=0)+1, np.arange(len(x))]
        return edge, (contrast.max(axis=0) > 88) & (abs(edge-line) < 5)

    rim, rim_ok = trace(1204, 741)
    tube, tube_ok = trace(1222, 783)
    rises = []
    for j in np.flatnonzero(rim_ok & tube_ok):
        a, b = ray((x[j], rim[j])), ray((x[j], tube[j]))
        # Rays have du = -1. At the tube axis the upper tangent stands
        # radius * sqrt(1 + slope²) above the centre in cross-section.
        edge = (origin[0]-2.60)*a[2]
        centre = (origin[0]-3.06)*b[2] - .076*np.hypot(1, b[2])
        rises.append(edge-centre)
    if not rises:
        raise ValueError('Could not trace the rim and tube together')
    # Adjacent columns share the same calibration and optical errors.
    print(f'2025 rim rise at u=2.60 m above tube at u=3.06 m, radius 0.076 m ({len(rises)} columns)')
    print('Profile 5th, 50th and 95th percentiles (m)', np.percentile(rises, [5, 50, 95]).round(3))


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
        if not edges:
            april2025 = pixels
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

    print(f'Mean tube and pin offsets from u = 2.60 m: {result[0]-2.60:+.2f}, {result[1]-2.60:+.2f} m')
    print('Positive offsets point outwards. The pane edge is checked separately below.')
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
    bounds('One foot ±8 px', (measure(vps, edges, feet=p) for p in shifted(FEET)))
    bounds('One mark ±8 px', (measure(vps, edges, pairs=p) for p in shifted(PAIRS)))
    check_fittings(vps)
    check_rim(result[0], result[3:])
    check_profile(april2025, vps)
    # Vary the original perspective calibration, including its effect on
    # the truss spacing used for the four-view scale.
    rim_u = []
    for a, b in product((-150, 150), repeat=2):
        trial = measure(vps + [[a, 0], [b, 0]], edges)[0]
        rim_u.append(trial[0] + rim_offsets(trial[3:])[:, 0])
    print('Rim u with VP x ±150 px and refitted tube stations (m)')
    for name, values in zip(('North', 'South'), np.array(rim_u).T):
        print(f'{name:12} {values.min():7.2f} {values.max():7.2f}')


if __name__ == '__main__':
    main()
