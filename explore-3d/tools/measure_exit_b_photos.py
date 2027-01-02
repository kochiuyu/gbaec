#!/usr/bin/env python3
"""Check Exit B dimensions from fixed correspondences in three Wikimedia Commons photos.

See data/university-station.md for sources. Coordinates use the crop origins below.
Requires NumPy. Pillow is needed only to refit the nosings and ramp lines from original images.
No calibration targets. These are sensitivity checks, not engineering measurements.
"""
import argparse

import numpy as np


def unit(a):
    return a / np.linalg.norm(a)


def camera(centre, f, vp, roll=0):
    """Local coordinates perpendicular to station, along nosings, then up."""
    def ray(pixel):
        return np.r_[np.array(pixel) - centre, f]

    along = unit(ray(vp))
    up = unit([roll, -1, (along[1] - roll * along[0]) / along[2]])
    rotation = np.array([np.cross(along, up), along, up])

    def project(pixel, axis, distance):
        direction = rotation @ ray(pixel)
        return direction * (distance / direction[axis])

    return project


def nosing_intersection(path):
    """Fit the four yellow edges in the unobstructed part of the inside photo."""
    from PIL import Image

    with Image.open(path) as image:
        if image.size != (8064, 6048):
            raise ValueError("Expected the original April 2025 interior at 8064×6048")
        pixels = np.asarray(image.crop((1820, 3800, 3950, 5050)).convert('RGB'), dtype=float)
    lines = []
    x = np.arange(230, 713)
    for slope, intercept in [(-.23, 605), (-.26, 705), (-.299, 822), (-.34, 950)]:
        y = np.int32(slope * x + intercept) + np.arange(-12, 13)[:, None]
        yellow = pixels[y, x, 0] - pixels[y, x, 2]
        weight = np.maximum(yellow - 25, 0)
        centre = (weight * y).sum(axis=0) / np.maximum(weight.sum(axis=0), .1)
        keep = yellow.max(axis=0) > 31
        if keep.sum() < 100:
            raise ValueError("Cannot identify the yellow nosings in this image")
        m, b = np.polyfit(x[keep], centre[keep], 1)
        lines.append([m, -1, b])
    lines = np.array(lines)
    return np.linalg.lstsq(lines[:, :2], -lines[:, 2], rcond=None)[0]


def exterior(vp, f):
    # University_Station_2021_04_part6.jpg 4032×3024 crop origin (830,1220)
    # 14 mm equivalent, local VP from fascia (111,84)–(2165,181) and
    # feet (121,806)–(2157,501). LandsD opening 2 width 16.24 m.
    q = camera([1186,292], f, vp)
    a, b = [q(pt, 0, -1) for pt in [(121,806),(2157,501)]]
    z = (a[2]+b[2])*.5 * 16.24/abs(a[1]-b[1])
    return q, z


def strip(vp=(3783,257), f=1630):
    q, z = exterior(vp, f)
    # First and last visible portions of yellow apron strip
    pts = [(362,1017),(383,1103),(1902,689),(1902,741)]
    xl,xr,yl,yr = [q(pt,2,z)[0] for pt in pts]
    return np.abs([xl-xr,yl-yr])


def planter(vp=(3783,257), f=1630, curb=.10):
    # 2021 part 6. Same opening and crop as strip(). The blue planter
    # bounds all four yellow ends. Its side is assumed square to the nosings.
    q, floor = exterior(vp, f)
    tips = [(1903,1018),(2008,1006),(2139,991),(2293,994)]
    # Project into a common vertical plane, initially at unit distance.
    p = np.array([q(pt, 1, 1) for pt in tips])
    # First to last spans three rises. Extend by one mean rise down to
    # the floor before solving for distance. No assumed stair dimensions.
    dh = (p[-1,2]-p[0,2])/3
    scale = floor/(p[0,2]-dh)
    run = scale*(p[-1,0]-p[0,0])/3
    pitch = scale*dh/run
    # Posts on the two raised black kerbs. Check the vertical interval
    # between grips. Both centres are read near each post in the same image.
    gaps = []
    for x,base,upper,lower in [(-269,1377,980,1104),(-131,1035,783,874)]:
        foot = q((x,base),2,floor+curb)
        hi,lo = [q((x,y),0,foot[0]) for y in [upper,lower]]
        gaps.append(hi[2]-lo[2])
    return dict(rise=4*scale*dh, run=run, pitch=pitch,
                rise_at_315=4*.315*pitch, outer_gap=gaps[0], inner_gap=gaps[1])


def frontage_lines(path):
    """Refit horizontal joints and both grips in the April 2025 exterior."""
    from PIL import Image

    with Image.open(path) as image:
        if image.size != (4032, 3024):
            raise ValueError("Expected the original April 2025 exterior at 4032×3024")
        pixels = np.asarray(image.crop((0, 1150, 1300, 1700)).convert("L"), dtype=float)

    def line(x1, y1, x2, y2, skip=(), feature="seam"):
        # Search a ±6 px strip around each hand-picked segment, omitting
        # obstructions. Follow the bright metal or dark joint by column.
        x = np.arange(x1, x2)
        for start, end in skip:
            x = x[(x < start) | (x > end)]
        predicted = y1 + (y2 - y1) * (x - x1) / (x2 - x1)
        y = np.rint(predicted).astype(int) + np.arange(-6, 7)[:, None]
        response = pixels[y, x]
        if feature == "seam":
            response = -response
        if feature == "header":
            response = np.diff(response, axis=0)
            y = y[:-1] + .5
        weight = np.maximum(response - response.max(axis=0) + 30, 0)
        centre = (weight * y).sum(axis=0) / weight.sum(axis=0)
        good = np.ptp(response, axis=0) > 20
        for _ in range(5):
            if good.sum() < 60:
                raise ValueError(f"Insufficient image contrast near ({x1}, {y1})")
            m, b = np.polyfit(x[good], centre[good], 1)
            good &= np.abs(centre - (m * x + b)) < 2
        return m, -1, b

    wall = [line(710, 196, 1250, 151, [(737, 765)], "header"),
            line(710, 224, 1240, 187, [(737, 765), (1158, 1240)]),
            line(710, 308, 1160, 299, [(737, 765)]),
            line(710, 392, 1160, 404, [(731, 810), (895, 935), (977, 995)])]
    rails = [line(758, 386, 1190, 466, feature="grip"),
             line(758, 404, 1190, 490, feature="grip")]
    return np.array(wall), rails


def mural(f=1630, lines=None):
    # University_Station_Exit_B_2025_04_part1.jpg, crop origin (0,1150).
    # Stored y=m*x+b fits allow the checks to run without the JPEG.
    wall, rails = lines if lines is not None else (
        np.array([[-.083093,-1,255.773],[-.067470,-1,270.940],
                  [-.019430,-1,321.388],[.026137,-1,373.713]]),
        [(.185444,-1,245.397),(.195942,-1,257.548)])
    vp = np.linalg.lstsq(wall[:, :2], -wall[:, 2], rcond=None)[0]
    q = camera([2016, 362], f, vp)
    grades = []
    for m, _, b in rails:
        # Each rail lies in a vertical plane parallel to the wall.
        # The ratio is independent of that plane's distance from the camera.
        a, c = [q((x, m*x+b), 0, 1) for x in (758, 1190)]
        grades.append((c[2]-a[2]) / (c[1]-a[1]))
    return np.array(grades)


def interior(vp, f, roll, width):
    # MTR_University_Station_concourse_14-04-2025.jpg 8064×6048 crop origin (1820,3800)
    # 24 mm equivalent. Raking view. Vertical stone faces and flatter treads.
    q = camera([2212,-776], f, vp, roll)
    a,b = [q(pt, 2, -1) for pt in [(1566,752),(1801,754)]]
    floor = -width/np.linalg.norm(a-b)
    return q, floor


def stair_grip(vp, landing=.55, width=.60):
    # Fix the *estimated* landing difference to check the near rail and
    # its curled tip in their own vertical plane. This is a dimension
    # check conditional on that rise, not another independent height.
    q, floor = interior(vp, 5592, .006, width)
    base = q((338,510), 2, floor+landing)
    low, high, elbow, bend, tip, bottom = [
        q(pt, 1, base[1]) for pt in
        [(738,680),(352,184),(246,191),(428,176),(296,268),(747,344)]
    ]
    # Assume all three upper posts share a setback from the last nosing.
    # Longitudinal spacing is much more sensitive to the vanishing point.
    first, second, third = [q(pt, 0, base[0]) for pt in [(352,184),(909,130),(1225,96)]]
    ramp = q((1380,700), 2, floor)
    return dict(upper=high[2]-base[2], lower=bottom[2]-low[2], span=low[0]-base[0],
                reach=base[0]-elbow[0], bend=bend[0]-base[0], drop=elbow[2]-tip[2],
                tip=tip[0]-elbow[0], before_ramp=ramp[1]-base[1],
                gap1=second[1]-first[1], gap2=third[1]-second[1])


def rise(vp=(3177,-124), f=5592, roll=.006, width=.60, faces=None):
    q, floor = interior(vp, f, roll, width)
    # Each stone face is vertical, parallel to the yellow edge. Start at the floor,
    # then use the height of the preceding nosing when projecting the next foot.
    if faces is None:
        faces = [(801,870),(684,755),(587,643),(500,555)]
    x = 450
    cur = floor
    offsets, heights = [], []
    for top, base in faces:
        lateral = q((x,base), 2, cur)[0]
        z = q((x,top), 0, lateral)[2]
        offsets.append(lateral)
        heights.append(z-cur)
        cur = z
    # Compare the feet of both posts on the same rail using the same scale.
    foot = q((338,510), 2, cur)
    upper, lower = [q(pt,1,foot[1]) for pt in [(352,184),(738,680)]]
    grip = upper[2]-foot[2]
    # Upper post on landing, lower on first tread, a difference of three rises.
    from_posts = (foot[2]-lower[2])*4/3
    # Ramp, approximately parallel to nosings. Far return partially hidden.
    left,right = [q(pt,2,floor) for pt in [(1380,700),(1967,703)]]
    top, bottom, start, end = [q(pt,0,left[0]) for pt in
        [(1395,390),(1395,490),(1425,382),(1980,45)]]
    return dict(total=sum(heights), posts=from_posts, grip=grip,
        post_90cm=from_posts*.9/grip, total_90cm=sum(heights)*.9/grip,
        mean_run=-np.mean(np.diff(offsets)), ramp_width=right[0]-left[0],
        ramp_grip=top[2]-floor, ramp_lower=bottom[2]-floor,
        ramp_run=end[1]-start[1], ramp_rise=end[2]-start[2])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--concourse', help='Optional original April 2025 interior JPEG')
    parser.add_argument('--frontage', help='Optional original April 2025 exterior JPEG')
    args = parser.parse_args()
    lines = frontage_lines(args.frontage) if args.frontage else None
    fitted = nosing_intersection(args.concourse) if args.concourse else (3177, -124)
    for vp in [(3783,257),(3899,258)]:
        print("Opening", vp, "widths:", np.round(strip(vp),3))
    for f in (1550, 1630, 1750):
        for vp in [(3783,257),(3899,258)]:
            print("Planter", vp, f, {k:round(float(v),3) for k,v in planter(vp,f).items()})
        print("Mural grades (%)", f, np.round(mural(f, lines)*100,2))
    for vp in [(3000,-70),tuple(fitted),(3250,-157),(3400,-200)]:
        print("Stair grip", vp, {k:round(float(v),3) for k,v in stair_grip(vp).items()})
        print("Concourse", vp, {k:round(float(v),3) for k,v in rise(vp).items()})
    for delta in [-5,5]:
        faces = [(a,b+delta) for a,b in [(801,870),(684,755),(587,643),(500,555)]]
        print("Base shifts",delta, "px", round(rise(vp=fitted, faces=faces)["total"],3))
