"""Resample the CEDD 2020 bare-earth sheets for the New Asia hillside.

Pass 7NE17C and 7NE17D, optionally followed by 7NE22A for the
Mong Man Wai hillside south of New Asia Circle.
Source and coordinate system are documented in data/new-asia-terrain.md.
"""
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image

ORIGIN = 839111.8957, 832867.4188  # HK1980 grid, same origin as campus.js


def bake(files, bounds, name):
    WEST, NORTH, EAST, SOUTH, STEP = bounds
    samples = np.full(((SOUTH-NORTH)//STEP + 1, (EAST-WEST)//STEP + 1), np.nan)
    for path in files:
        with Image.open(path) as im:
            _, _, _, west, north, _ = im.tag_v2[33922]
            dx, dy, _ = im.tag_v2[33550]
            heights = np.asarray(im)
        for row, south in enumerate(range(NORTH, SOUTH + 1, STEP)):
            j = round((north - ORIGIN[1] + south) / dy - .5)
            for col, east in enumerate(range(WEST, EAST + 1, STEP)):
                i = round((ORIGIN[0] + east - west) / dx - .5)
                if 0 < i < im.width - 1 and 0 < j < im.height - 1:
                    # Keep narrow landings while rejecting single-pixel spikes.
                    samples[row, col] = np.median(heights[j-1:j+2, i-1:i+2])
    if not np.all((samples > 45) & (samples < 170)):
        raise ValueError('Incomplete or unexpected New Asia terrain')
    lines = [json.dumps(row, separators=(',', ':')) for row in np.rint(samples * 10).astype(int).tolist()]
    output = Path(__file__).resolve().parents[1] / 'data' / name
    output.write_text('[\n' + ',\n'.join(lines) + '\n]\n')


if __name__ == '__main__':
    bake(sys.argv[1:3], (290, 1440, 690, 1640, 5), 'new-asia-terrain.json')
    if len(sys.argv) == 4:
        bake([sys.argv[1], sys.argv[3]], (390, 1610, 570, 1770, 5), 'mong-hillside.json')
