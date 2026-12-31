// Elevations are metres above Hong Kong Principal Datum. See
// data/new-asia-terrain.md for the two CEDD sheets and LandsD checks.
import grid from '../data/new-asia-terrain.json' with { type: 'json' };
import { terrainPatch } from '../receiving-hill.js?terrace=1';
import { SCALE } from './survey-building.js';

export const HARMONY_MPD = 140.8;
export const HARMONY_Y = (HARMONY_MPD - 12) * SCALE;

const west = 450, north = 1440, step = 5;
const width = (grid[0].length - 1) * step, depth = (grid.length - 1) * step;

// Cut the interpolated bank just beneath the treads and landings of
// LandsD pedestrian link 150001297. Keep the unmodified samples on disk.
const stairCuts = new Map([
  [580,1520,138.5], [580,1525,138.6], [585,1515,136.6], [585,1520,134.8],
  [590,1515,132.7], [590,1520,133], [590,1525,132.8], [595,1520,130.3],
  [595,1525,129.8], [595,1530,130.1], [600,1525,126.4], [600,1530,127.3],
].map(([e,s,h]) => [e * 10000 + s, h]));

// Retain the original 20 m triangles along the boundary. The same finer
// triangles support roads, building foundations, the visible bank and feet.
export function newAsiaTerrain(base, datum) {
  return terrainPatch(west, north, width, depth, step, (e, s) => {
    const u = e - west, v = s - north;
    const t = Math.min(1, u / 40, (width - u) / 35, v / 55, (depth - v) / 45);
    const y = base(e,s);
    if (t === 0) return y;
    let h = grid[v / step][u / step] / 10;
    // The finished paving and water have their own walk and collision
    // surfaces. Keep the interpolated ground under the retaining slab.
    if (e >= 545 && e <= 580 && s >= 1505 && s <= 1535) {
      h = Math.min(h, HARMONY_MPD - .18);
    }
    h = Math.min(h, stairCuts.get(e * 10000 + s) ?? Infinity);
    return y + ((h - datum) * SCALE - y) * t*t*(3-2*t);
  });
}
