#!/usr/bin/env python3
"""Check Exit B and the adjacent turn against the LandsD University Station IMDF.

Use the Indoor Map ZIP and the marks from University_Station_aisle_2025_04_part1.jpg
listed below. Requires pyproj and NumPy. See data/university-station.md.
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


def photo(width, run):
    # Pixel coordinates on the 1453 x 1090 whole image, no cropping.
    # Treat the lintel, sign and jambs as being on one frontal plane.
    sizes = []
    for left, right, floor, soffit in product((517, 520), (832, 837), (708, 714), (490, 496)):
        scale = width/(right-left)
        sizes.append(scale*np.array([floor-soffit, 230, 46, floor-444]))
    print('Front clearance, sign width, height and centre above paving (m)')
    print(np.percentile(sizes, [0, 50, 100], axis=0).round(3))

    # Three parallel rails at x = 960 and 1250. Rectify the roughly
    # front-facing plane with a range of depth vanishing points and focal
    # lengths around 14 mm equivalent. Assume the camera is level in roll.
    grades = []
    for f, vx, vy in product((560, 588, 620), (675, 690, 705), (541, 549, 558)):
        yaw = (726.5-vx)/f
        x = np.array([960, 1250])-726.5
        depth = 1-x*yaw/f
        along = x*np.hypot(1, yaw)/depth
        for y in [(624, 596), (647, 619), (667, 637)]:
            h = (vy-np.array(y))/depth
            grades.append((h[1]-h[0])/(along[1]-along[0]))
    estimates = np.percentile(grades, [0, 50, 100])
    print('Ramp grade (%)', (100*estimates).round(2), 'rise (m)', (run*estimates).round(3))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive')
    photo(*plan(parser.parse_args().archive))
