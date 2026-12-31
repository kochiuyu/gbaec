// Upper University Avenue and the wooded slope above Alumni Trail.
// LandsD pedestrian alignments, CEDD 7-NE-22A bare earth in mPD.
// Last column is the cumulative number of risers, including the
// intermediate landing at the junction with the west path.
import grid from '../data/museum-terrain.json' with {type:'json'};
import { triangleHeight } from '../receiving-hill.js?terrace=1';

export const descent = [
  [148.52,1840.37,89,0],[150.15,1842.55,87.83,7],[151.63,1842.87,87.83,7],
  [153.38,1845.3,86.16,17],[155.33,1845.97,85.5,21],[157.05,1848.74,83.85,31],
  [163.96,1851.44,81.86,43],[166.13,1855.31,79.69,56],[168.88,1856.63,78.54,63],
  [170.68,1858.72,77.53,69],[172.35,1859.09,77.36,70],[174.07,1861.15,76.05,78],
  [175.77,1861.93,75.46,82],[178.88,1862.29,75.3,83],[179.13,1863.94,75.3,83],
  [180.29,1870.03,72.27,97],[181.45,1876.12,69.25,111],[182.61,1882.2,66.45,124],
  [183.77,1888.29,63.64,137],[184.93,1894.38,61.05,149],[185.59,1897.16,60.19,153],
  [186.98,1899.47,59.76,155],[189.89,1902.32,58.9,159],[191.42,1903.18,58.9,159],
  [194.27,1903.92,57.3,168],
];
// A separate short descent beside Benjamin Franklin Centre. The
// under-canopy count is estimated from the two terraces, not surveyed.
export const poolStair = [
  [127.48,1858.4,90.04,0],[127.48,1864.8,90.04,0],[127.48,1870.28,87.1,17],
  [127.48,1871.92,87.1,17],[127.48,1873.67,86.27,22],[127.48,1879.03,86.27,22],
];
const avenue = [[80,1821.9,91.12],[100,1821.9,90.5],[111.8,1823.8,90.07],
  [130,1828.6,89.53],[150,1832.4,88.64],[165,1836.2,88.09],[180,1838,87.23],
  [190,1839,86.49],[208.3,1840.1,84.99],[225,1842,83.11],[240,1843.5,81.27]];
const drive = [[209.5,1798,90.1],[208.9,1815,88.4],[208.3,1840.1,84.99]];
const mix = (a,b,t) => a+(b-a)*Math.max(0,Math.min(1,t));

export function museumGround(e,s,old,section) {
  const edge=Math.min((e-90)/21,(270-e)/39,(s-1800)/20,(1980-s)/57,
    Math.max((e-132)/22,(1884-s)/22,(s-1920)/26));
  if (edge<=0) return old;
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
  const pool=section(poolStair,e,s);
  return mix(stairBed,pool.level-.4,(4.6-pool.d)/2);
}
