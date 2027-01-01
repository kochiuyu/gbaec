// Elevations are metres above Hong Kong Principal Datum. See
// data/new-asia-terrain.md for the two CEDD sheets and LandsD checks.
import grid from '../data/new-asia-terrain.json' with { type: 'json' };
import { terrainPatch } from '../receiving-hill.js?terrace=1';
import { mongBank } from './mong-hillside.js';
import { SCALE } from './survey-building.js';

export const HARMONY_MPD = 140.8;
export const HARMONY_Y = (HARMONY_MPD - 12) * SCALE;

const west = 290, north = 1440, step = 5;
const width = (grid[0].length - 1) * step, depth = (grid.length - 1) * step;

// Cut the interpolated bank just beneath the treads and landings at
// the forecourt, amphitheatre and eastern path (150001297). Keep the unmodified samples on disk.
const stairCuts = new Map([
  // Hold the bank under the straight aisles and the curved rows.
  [380,1555,140.1],
  [385,1550,141.3], [385,1555,139.7], [385,1560,140.5], [385,1565,140.5],
  [385,1570,140.5],
  [390,1545,143.3], [390,1550,141.5], [390,1555,139.7], [390,1565,140.5],
  [390,1570,140.4], [390,1575,140.5],
  [395,1545,143.3], [395,1550,141.5], [395,1555,139.9], [395,1560,140.3],
  [395,1565,140.5], [395,1570,140.4], [395,1575,140.5],
  [400,1550,142.3], [400,1555,140.5], [400,1560,139.9], [400,1565,139.7],
  [400,1570,139.7], [400,1575,140.0],
  [405,1545,143.4], [405,1550,143.4], [405,1555,142.3], [405,1560,141.4],
  [405,1565,141.5], [405,1570,141.4],
  [410,1545,143.6], [410,1550,143.4], [410,1560,143.3], [410,1565,143.3],
  [410,1570,143.4],
  [415,1565,143.5], [415,1570,143.6],
  // Western stairs, the Cheng Ming revetment and the tower approach.
  [315,1515,140.03], [315,1520,140.03], [315,1525,140.03], [315,1530,140.03],
  [320,1515,142.1], [320,1520,142.1], [320,1525,142.1], [320,1530,142.4],
  [410,1590,143.1], [415,1590,143.1], [415,1595,144], [420,1595,145],
  [415,1600,145.6], [420,1600,146.7], [425,1600,147.1], [420,1605,147.1],
  [580,1520,138.5], [580,1525,138.6], [585,1515,136.6], [585,1520,134.8],
  [590,1515,132.7], [590,1520,132.7], [590,1525,132.8], [595,1520,130.3],
  [595,1525,129.8], [595,1530,130.1], [600,1525,126.4], [600,1530,127.3],
].map(([e,s,h]) => [e * 10000 + s, h]));

// New Asia Circle straddles the common edge of the two 5 m patches.
// CEDD 7-NE-17C puts the two bus lanes on the same bench. Support the
// parking strip, then blend down to the existing United Road approach.
export function newAsiaLoopBank(e,s,y,datum) {
  if (e<=275 || e>=305 || s<=1490 || s>=1570) return y;
  const profile = [138.54,138.78,139.03,139.22,139.49,139.62,139.74,139.76,
    139.79,139.8,139.02,138.22,137.54,137.49,137.3];
  const h = profile[(s-1495)/5];
  const w = Math.min(1,(e-275)/10,(305-e)/5,(s-1490)/12,(1570-s)/12);
  return y + w*Math.max(0,(h-datum)*SCALE-y);
}

// Retain the original 20 m triangles along the boundary. The same finer
// triangles support roads, building foundations, the visible bank and feet.
export function newAsiaTerrain(base, datum) {
  return terrainPatch(west, north, width, depth, step, (e, s) => {
    const u = e - west, v = s - north;
    let t = Math.min(1, u / 20, (width - u) / 35, v / 55, (depth - v) / (e < 445 ? 32 : 45));
    const y = base(e,s);
    if (t === 0 && s<1640) return newAsiaLoopBank(e,s,y,datum);
    let h = grid[v / step][u / step] / 10;
    // New Asia Circle runs along a narrow bench above the wooded bank.
    // Keep the real drop under the lodge bridge and the lower level
    // under Humanities, including the exposed wall at the west end.
    if (e>=320 && e<=445 && s>=1475 && s<=1510) {
      const bench = e>=340 && e<=420 && s<=1495;
      if (e<=330 && (s===1490 || s===1495)) h=Math.min(h,s===1495 ? 137.73 : 137.9);
      if ((e===325 || e===330) && s===1485) h=Math.min(h,137.7);
      if (e===335 && s>=1485 && s<=1495) h=Math.min(h,137.66);
      if (bench) h = s<1480 ? Math.min(h,137.52) : 137.57;
      if (e>=425 && s>=1480 && s<=1500) h=Math.min(h,137.73);
      if (e<=330 && s>=1500) h=Math.min(h,s===1500 ? 138.45 : s===1505 ? 140.95 : 142.66);
      if (bench || (e>=320 && s>=1485)) t = 1;
    }
    if (e>=440 && e<=455 && (s===1505 || s===1510)) {
      h=Math.min(h,[138.12,138.30,138.56,139.10][(e-440)/5]);
    }
    // The finished paving and water have their own walk and collision
    // surfaces. Keep the interpolated ground under the retaining slab.
    if (e >= 545 && e <= 580 && s >= 1505 && s <= 1535) {
      h = Math.min(h, HARMONY_MPD - .18);
    }
    // Preserve the low level under the Humanities link. Do not let
    // coarse interpolation bury the steps or lift the bus-stop pavement.
    if (e >= 320 && e <= 405 && s >= 1510 && s <= 1545) h = Math.min(h,143.44);
    if (e === 315 && s >= 1530 && s <= 1545) h = Math.min(h,140.34);
    if (e === 310 && s >= 1515 && s <= 1540) h = Math.min(h,139.94);
    if (e >= 320 && e <= 335 && s >= 1540 && s <= 1555) {
      h = Math.min(h, s <= 1540 ? 143.4 : s === 1545 ? 142.45 : s === 1550 ? 141.10 : 139.70);
    }
    if (e >= 335 && e <= 380 && s >= 1545 && s <= 1555) {
      h = Math.min(h, s === 1545 ? 142.95 : s === 1550 ? 141.37 : 139.90);
    }
    if (e >= 405 && e <= 415 && s >= 1565 && s <= 1590) h = Math.min(h,143.41);
    // The bare-earth raster fills the lower path with the top of the
    // bridge. Cut the bank down to the lower path, retaining the higher
    // walkway on its own slab. Keep the lawn level up to the terrace.
    if (e>=415 && e<=470 && (s===1550 || s===1555)) h=Math.min(h,e===470 ? 142.72 : 143.39);
    if (e>=475 && e<=525 && s===1530) h=Math.min(h,e===475 ? 139.94 : e===480 ? 139.8 : 139.60);
    if (e>=475 && e<=525 && s>=1535 && s<=1545) {
      h = e===475 ? (s===1545 ? 139.86 : 140.16) : 140.33;
    }
    if (e===475 && s>=1550 && s<=1565) h=s<=1555 ? 139.38 : 139.77;
    if (e===480 && s>=1550 && s<=1565) h=Math.min(h,140.21);
    if (e>=485 && e<=500 && s===1550) h=Math.min(h,140.6);
    if (e>=485 && e<=500 && s===1555) h=Math.min(h,141.57);
    if (e===530 && (s===1540 || s===1545)) h=Math.min(h,139.63);
    h = Math.min(h, stairCuts.get(e * 10000 + s) ?? Infinity);
    const original = y + ((h - datum) * SCALE - y) * t*t*(3-2*t);
    if (s>1610 && e>390 && e<612) {
      let h = mongBank(e,s,original/SCALE+datum);
      // Keep the 5 m triangles just beneath the two turns on 150001074.
      if (e>=475 && e<=485 && s===1620) h=Math.min(h,135.95);
      if (e>=475 && e<=485 && s===1615) h=Math.min(h,138.10);
      return (h-datum)*SCALE;
    }
    return newAsiaLoopBank(e,s,original,datum);
  });
}
