#!/usr/bin/env python3
"""Check Exit B dimensions from fixed correspondences in two Wikimedia Commons photos.

See data/university-station.md for sources. Coordinates use the crop origins below.
Requires NumPy. Pillow is needed only to refit the nosings from an original image.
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


def strip(vp=(3783,257), f=1630):
    # University_Station_2021_04_part6.jpg 4032×3024 crop origin (830,1220)
    # 14 mm equivalent, local VP from fascia (111,84)–(2165,181) and
    # feet (121,806)–(2157,501). LandsD opening 2 width 16.24 m.
    q = camera([1186,292], f, vp)
    a, b = [q(pt, 0, -1) for pt in [(121,806),(2157,501)]]
    z = (a[2]+b[2])*.5 * 16.24/abs(a[1]-b[1])
    # First and last visible portions of yellow apron strip
    pts = [(362,1017),(383,1103),(1902,689),(1902,741)]
    xl,xr,yl,yr = [q(pt,2,z)[0] for pt in pts]
    return np.abs([xl-xr,yl-yr])


def rise(vp=(3177,-124), f=5592, roll=.006, width=.60, faces=None):
    # MTR_University_Station_concourse_14-04-2025.jpg 8064×6048 crop origin (1820,3800)
    # 24 mm equivalent. Raking view. Vertical stone faces and flatter treads.
    q = camera([2212,-776], f, vp, roll)
    a,b = [q(pt, 2, -1) for pt in [(1566,752),(1801,754)]]
    floor = -width/np.linalg.norm(a-b)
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
    args = parser.parse_args()
    fitted = nosing_intersection(args.concourse) if args.concourse else (3177, -124)
    for vp in [(3783,257),(3899,258)]:
        print("Opening", vp, "widths:", np.round(strip(vp),3))
    for vp in [(3000,-70),tuple(fitted),(3250,-157),(3400,-200)]:
        print("Concourse", vp, {k:round(float(v),3) for k,v in rise(vp).items()})
    for delta in [-5,5]:
        faces = [(a,b+delta) for a,b in [(801,870),(684,755),(587,643),(500,555)]]
        print("Base shifts",delta, "px", round(rise(vp=fitted, faces=faces)["total"],3))
