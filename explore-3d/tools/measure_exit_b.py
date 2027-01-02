#!/usr/bin/env python3
"""Check Exit B paving, roofs, the public passage and stair links against CEDD grids.

Requires NumPy and Pillow. Extract the DSM and DTM 7NE22C TIFFs into separate
directories (both files have the same name). See data/university-station.md.
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image


# Include the passage beneath the railway and the shelter south of the steps.
WEST, NORTH = 839650, 830500


def station_crop(image, sheet_north):
    left, top = 2 * (WEST - 839000), 2 * (sheet_north - NORTH)
    return np.asarray(image.crop((left, top, left + 180, top + 180)), dtype=float)


def heights(path):
    # The two HK1980 rasters must sample exactly the same half-metre cells.
    with Image.open(path) as image:
        if (image.size != (1500, 1200) or image.mode != 'F'
                or image.tag_v2.get(33550, ())[:2] != (.5, .5)
                or image.tag_v2.get(33922, ())[:5] != (0, 0, 0, 839000, 830600)):
            raise ValueError(f'Expected a 2020 7NE22C GeoTIFF, got {path}')
        return station_crop(image, 830600)


def median(values):
    return f'{np.median(values):.3f}' if values.size else '    —'


def terrain2010(path):
    # e839n830 has the same cells and extends 400 m farther north.
    with Image.open(path) as image:
        if (image.size != (2000, 2000) or image.mode != 'F'
                or not np.allclose(image.tag_v2.get(33550, (0, 0))[:2], (.5, .5), rtol=0, atol=1e-8)
                or not np.allclose(image.tag_v2.get(33922, (0,) * 5)[:5],
                                   (0, 0, 0, 839000, 831000), rtol=0, atol=1e-5)):
            raise ValueError(f'Expected a 2010 e839n830 GeoTIFF, got {path}')
        return station_crop(image, 831000)


def local_frame(east, north):
    # LandsD 150039765 junction and outward direction of 150008809
    # in HK1980 metres, as in scene/university-exit-b.js.
    a, b = east - 839715.0281, 830450.8666 - north
    c, s = .97133047, .23773331
    return c*a + s*b, c*b - s*a


def canopy_models(paths):
    """Extract corresponding front and rear corners of the simplified canopy."""
    def vertices():
        for path in paths:
            with path.open(encoding='utf-8-sig') as obj:
                for line in obj:
                    if line.startswith('v '):
                        x, y, h = map(float, line.split()[1:4])
                        u, v = local_frame(x + 800000, y + 800000)
                        # Include a margin past both photographed end
                        # trusses so the filter cannot truncate the rim.
                        if -.2 < u < 4.5 and -8 < v < 22 and h > 8.5:
                            yield u, v, h

    # Joining the two tiles introduces duplicate positions and extra edges
    # on the cut. Keep vertical edges near the outer envelope with a matching
    # rear vertex at the same height and along-frontage station.
    points = np.unique(np.round(list(vertices()), 3), axis=0)
    if not points.size:
        raise ValueError('No Exit B vertices. Check the two 7-NE-22C OBJ files.')
    u, v, h = points.T
    rows = []
    for a, b, bottom in points[u > u.max() - .15]:
        above = h[(abs(u-a) < .003) & (abs(v-b) < .003) & (h > bottom+.1)]
        back = u[(abs(u) < .15) & (abs(v-b) < .02) & (abs(h-bottom) < .003)]
        if above.size and back.size:
            rows.append((a, b, a - np.median(back), bottom, above.max()))
    if len(rows) < 2:
        raise ValueError('Could not pair the canopy corners across the frontage')
    edge = np.array(rows)
    gradient, intercept = np.polyfit(edge[:, 1], edge[:, 0], 1)
    print(f'LandsD canopy, {len(rows)} pairs, u = {intercept:.3f} + {gradient:.4f}v')
    print('Min/median/max for u, v, projection, bottom and top (m)')
    print(np.percentile(edge, [0, 50, 100], axis=0).round(3))


def compare(surface, terrain, dtm2010=None):
    grids = [grid for grid in (surface, terrain, dtm2010) if grid is not None]
    if not all(np.all(np.isfinite(grid) & (grid >= 0)) for grid in grids):
        raise ValueError('Missing cells in the station crop')
    rows, columns = np.indices(surface.shape)
    u, v = local_frame(WEST + .5 * (columns + .5), NORTH - .5 * (rows + .5))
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

    # Use every surface cell here. The ground filter below would discard roofs.
    print('Surface only (mPD)     min  median    max  cells   <7   >8.5')
    for name, a, b, lo, hi in [
        ('Shop walk', 1, 6, -29, -9),
        ('Exit B apron', 3, 6, -6, 15),
        ('South shelter', 3.5, 5, 17.5, 30),
        ('Passage west', -47, -23, -33, -31),
        ('Passage east', -23, -1, -33, -31),
        ('Behind lintel', -5, -.5, -34.13, -31.09),
        ('Outside portal', .5, 1, -34.13, -31.09),
    ]:
        z = surface[strip(a, b, lo, hi)]
        print(f'{name:18} {z.min():6.3f} {median(z):>7} {z.max():6.3f} '
              f'{z.size:5} {(z < 7).sum():4} {(z > 8.5).sum():6}')

    roof = strip(-8, -1, -5.5, 10)
    design = np.column_stack((np.ones(roof.sum()), u[roof], v[roof]))
    fit = np.linalg.lstsq(design, surface[roof], rcond=None)[0]
    error = np.abs(design @ fit - surface[roof])
    print(f'Roof ({error.size} cells) {fit[0]:.3f} {fit[1]:+.4f}u {fit[2]:+.4f}v mPD, '
          f'median absolute residual {median(error)} m')
    # The glass can transmit the laser. Sparse high cells may be its supports.
    for name, band, threshold in [
        ('Roof front', strip(-1, 1, -6, 15), 12.3),
        ('Glass awning', strip(2.25, 3, -5, 15), 7.5),
    ]:
        outer = u[band & (surface > threshold)]
        edge = f'{outer.max():.2f} m' if outer.size else 'unknown'
        print(f'{name}: {outer.size}/{band.sum()} cells above {threshold} mPD, outermost u={edge}')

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
        ('South including turn approach', 7, 16.7, (1.5, 2.25), (3.5, 5)),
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

        # Pair each foot cell with the nearest band directly opposite.
        # Some upper samples contribute to more than one profile.
        if bank in ('Main', 'South', 'South including turn approach'):
            for window in (.25, .50):
                rises = []
                for along, height in zip(v[low & (delta < .10)], surface[low & (delta < .10)]):
                    opposite = surface[high & (delta < .10) & (np.abs(v - along) < window)]
                    if opposite.size:
                        rises.append(np.median(opposite) - height)
                if rises:
                    print(f'  ±{window:.2f} m, {len(rises)} profiles, quartiles',
                          np.round(np.percentile(rises, [25, 50, 75]), 3))

    # Compare the ramp to the lane immediately beside it. These cells
    # are separate from the east-facing landing strips above.
    print('Ramp and adjacent lane (mPD), difference (m)')
    for lo, hi in [(16, 17), (15.75, 17), (15.5, 17.5)]:
        ramp = strip(-.26, 1.42, lo, hi)
        lane = strip(1.42, 2.25, lo, hi)
        upper, lower = [surface[m & (delta < .10)] for m in (ramp, lane)]
        diff = np.median(upper) - np.median(lower) if upper.size and lower.size else np.nan
        print(f'  v={lo:g}–{hi:g}: {median(upper)} ({upper.size}/{ramp.sum()}) '
              f'{median(lower)} ({lower.size}/{lane.sum()}) {diff:.3f}')

    print('Ramp grade from median of all pairwise slopes along the frontage')
    for a, b in [(-.26, 1.42), (0, 1.2)]:
        band = strip(a, b, 11.24, 18.08)
        keep = band & (delta < .10)
        x, y = v[keep], surface[keep]
        i, j = np.triu_indices(x.size, 1)
        grade = np.median((y[j] - y[i]) / (x[j] - x[i])) if i.size else np.nan
        print(f'  u={a:g}–{b:g}: {grade:.2%} ({keep.sum()}/{band.sum()})')

        # Use the same footprint to compare the two fitted ramp runs.
        # The end of the revised run leaves level paving beside the booth.
        for bottom, top in [(11.24, 18.08), (10.60, 17.04)]:
            model = 5.12 + .55 * np.clip((x - bottom) / (top - bottom), 0, 1)
            if x.size:
                print(f'    v={bottom:.2f}–{top:.2f} MAE {np.mean(np.abs(model-y)):.3f} m')

    # Fit the turn with the same four rises and treads as the scene.
    # The DTM can interpolate across the covered end. Test sensitivity
    # to the survey year, and treat the resulting location as approximate.
    lane = strip(1.42, 2.25, 14.6, 19.35)
    starts = np.arange(1460, 1780, 5) / 100
    count = 1 + np.floor((v[lane] - starts[:, None]) / .35)
    steps = 5.12 + .1375 * np.clip(count, 0, 4)
    for year, grid in [(2020, terrain), (2010, dtm2010)]:
        if grid is None:
            continue
        errors = np.mean(np.abs(grid[lane] - steps), axis=1)
        first = errors.argmin()
        print(f'{year} turn, mean absolute error on {lane.sum()} DTM cells '
              f'at v=14.60 / 16.70: {errors[0]:.3f} / {errors[starts == 16.7].item():.3f} m, '
              f'first minimum {errors[first]:.3f} at v={starts[first]:.2f}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dsm', type=Path)
    parser.add_argument('dtm', type=Path)
    parser.add_argument('--dtm2010', type=Path)
    parser.add_argument('--models', type=Path, nargs=2, metavar=('TILE5', 'TILE10'),
                        help='LandsD 3D Visualisation Map OBJ files covering Exit B')
    args = parser.parse_args()
    if args.models:
        canopy_models(args.models)
    compare(heights(args.dsm), heights(args.dtm), terrain2010(args.dtm2010) if args.dtm2010 else None)
