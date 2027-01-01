// Upper University Avenue and the wooded slope above Alumni Trail.
// LandsD pedestrian alignments, CEDD 7-NE-22A bare earth in mPD.
// Last column is the cumulative number of risers, including the
// intermediate landing at the junction with the west path.
import { museumSideBank } from './museum-side.js';
import grid from '../data/museum-terrain.json' with {type:'json'};
import { triangleHeight } from '../receiving-hill.js?terrace=1';

// Fit the breaks in the slope to the 0.5 m ground grid. Equal counts
// delimit level landings. The two counts come from OSM, not the grid.
const upper = [
  [148.52,1840.37,89,0],[149.08,1841.12,89,0],[150.15,1842.55,87.83,7],[151.63,1842.87,87.83,7],
  [153.38,1845.3,86.16,17],[155.33,1845.97,85.34,22],[157.05,1848.74,83.7,32],
  [158.96,1849.49,82.71,38],[159.96,1849.88,82.71,38],
  [162.79,1850.98,81.88,43],[163.96,1851.44,81.88,43],
  [166.13,1855.31,79.6,57],[168.88,1856.63,78.6,63],
  [170.68,1858.72,77.45,70],[172.35,1859.09,77.45,70],
  [174.07,1861.15,76.13,78],[175.77,1861.93,75.3,83],
];
// LandsD 150007233 and 150007302 are ordinary paths either side of
// 150007168. Keep the turn clear of both steps and the inside handrail.
export const trailFork = [178.88,1862.29,75.3,83];
const lower = [
  [179.13,1863.94,75.3,83],
  // Short level breaks on the straight. The rail flattens at each
  // landing in the hillside photo. The per-flight splits are estimates.
  [180.13,1869.19,72.28,97],[180.31,1870.13,72.28,97],
  [181.1,1874.29,69.34,111],[181.34,1875.53,69.34,111],
  [182.29,1880.53,66.53,124],[182.48,1881.52,66.53,124],
  [183.24,1885.51,64,136],[183.48,1886.75,64,136],
  [184.61,1892.67,61.8,146],[184.81,1893.76,61.8,146],
  [185.41,1896.4,60.59,152],[185.59,1897.16,60.59,152],
  [185.93,1897.72,60.59,152],[186.98,1899.47,59.76,156],
  [187.52,1900.13,59.54,157],[187.91,1900.6,59.54,157],
  [188.55,1901.16,59.54,157],[189.89,1902.32,58.9,160],[191.42,1903.18,58.9,160],
  [193.07,1903.71,58.1,164],[194.27,1903.92,57.3,168],
];
export const descent = [...upper,trailFork,...lower];
// A separate short descent beside Benjamin Franklin Centre. The
// under-canopy count is estimated from the two terraces, not surveyed.
export const poolStair = [
  [127.48,1858.4,90.04,0],[127.48,1870.28,90.04,0],[127.48,1873.5,88.32,10],
  [127.48,1874.5,88.32,10],[127.48,1879.03,86.27,22],
];
// The bare earth drops away under the last part of the pool approach.
// The surface scan sees the deck and landing above this bank.
const poolBed = [[127.48,1858.4,89.9],[127.48,1868,89.9],[127.48,1870.9,86.15],[127.48,1879.03,86.15]];
const avenue = [[80,1821.9,91.12],[100,1821.9,90.5],[111.8,1823.8,90.07],
  [130,1828.6,89.53],[150,1832.4,88.64],[165,1836.2,88.09],[180,1838,87.23],
  [190,1839,86.49],[208.3,1840.1,84.99],[225,1842,83.11],[240,1843.5,81.27]];
const drive = [[209.5,1798,90.1],[208.9,1815,88.4],[208.3,1840.1,84.99]];
const mix = (a,b,t) => a+(b-a)*Math.max(0,Math.min(1,t));

export function museumGround(e,s,old,section) {
  const edge=Math.min((e-90)/21,(270-e)/39,(s-1800)/20,(1980-s)/57,
    Math.max((e-132)/22,(1884-s)/22,(s-1920)/26));
  if (edge<=0) return museumSideBank(e,s,old,section);
  let h=triangleHeight((e-90)/5,(s-1800)/5,grid[0].length,grid.length,
    k=>grid[Math.floor(k/grid[0].length)][k%grid[0].length])-.16;
  // The grid predates construction of the new gallery. Grade the bank
  // down from the recessed glazing, without lifting the lane to its east.
  const bed=Math.min((e-168)/8,(206-e)/4,(s-1814)/8,(1835-s)/4);
  const bank=mix(93.45,87.14-(e-180)*.071,(s-1822)/11.8);
  h=mix(h,bank,bed);
  const lane=section(drive,e,s);
  h=mix(h,lane.level-.24,(6.6-lane.d)/2.8);
  const road=section(avenue,e,s);
  h=mix(h,road.level-.23,(8-road.d)/2);
  // The Benjamin Franklin Centre forecourt is level behind the kerb.
  h=mix(h,89.75,Math.min((e-103)/5,(137-e)/5,(s-1832)/5,(1864-s)/6));
  // Keep both edges of a tread clear on the two-metre terrain mesh.
  const stair=section(descent,e,s);
  h=mix(h,stair.level-.6,(4.6-stair.d)/2.2);
  const stairBed=mix(old,h,edge);
  const pool=section(poolBed,e,s);
  return museumSideBank(e,s,mix(stairBed,pool.level-.24,(4.6-pool.d)/2),section);
}
