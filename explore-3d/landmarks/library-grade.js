// Library Boulevard and the two terraces south of University Library.
// Heights in mPD. Five-metre medians from CEDD 7-NE-22A, with the
// actual paving held level where the bare earth falls below a deck.
import grid from '../data/library-terrain.json' with {type:'json'};
import { triangleHeight } from '../receiving-hill.js?terrace=1';

export const MALL_LEVEL = 99.94;
export const COURT_LEVEL = 97.50;
const clamp = t => Math.max(0, Math.min(1,t));
const mix = (a,b,t) => a + (b-a)*clamp(t);

const controls = [[1700,103.88],[1710,103.56],[1724,102.2],[1740,100.63],
  [1754.7,99.15],[1765,98.16],[1775,97.16],[1790,95.65],[1805,94.52],[1821,94.16]];

export function boulevardLevel(s) {
  for (let i=1; i<controls.length; i++) {
    const [t,h] = controls[i], [a,b] = controls[i-1];
    if (s<=t) return mix(b,h,(s-a)/(t-a));
  }
  return controls.at(-1)[1];
}

export function libraryCourtLevel(e,s) {
  return mix(boulevardLevel(s),COURT_LEVEL,(e+14)/15);
}

export function libraryGround(e,s,old) {
  if (s<=1701 || s>=1860 || e<=-100 || e>=240) return old;
  const raw = triangleHeight((e+100)/5,(s-1700)/5,grid[0].length,grid.length,
    k=>grid[Math.floor(k/grid[0].length)][k%grid[0].length]);
  // Keep the Lee Shau Kee indoor passage and bridge landing on their
  // existing floor. Fade to the surrounding hill outside the entrances.
  const edge = Math.min((e+100)/46,(240-e)/28,(s-1701)/11,(1860-s)/36,
    Math.max((e+45)/12,(s-1715)/20));
  let h = mix(old,raw-.17,edge);
  const corridor = Math.min((e+43)/8,(-3-e)/7,(s-1703)/9,(1820-s)/22);
  h = mix(h,boulevardLevel(s)-.19,corridor);
  // The bottom tread of the six-step flight sits below the smooth
  // road profile. Cut the coarse ground back beneath the whole landing.
  const recess=Math.min((e+17)/2,(-6-e)/2,(s-1729)/2,(1739-s)/2);
  h=mix(h,h-.24,recess);
  // Level surfaces must extend slightly beyond a stair edge on this
  // 2 m terrain grid. A diagonal through a cell cannot bury a nosing.
  const court = Math.min((e+18)/4,(s-1750)/6,(1792-s)/7,(66-e)/7);
  h = mix(h,libraryCourtLevel(e,s)-.23,court);
  const terrace = Math.min((e-48)/13,(219-e)/11,(s-1701)/12,(1765-s)/6);
  h = mix(h,MALL_LEVEL-.32,terrace);
  if (s>=1754 && e>=48) {
    const top = mix(COURT_LEVEL-.29,MALL_LEVEL-.3,(e-55.5)/6.3);
    const end = Math.min((e-48)/6,(128-e)/10,(1792-s)/10);
    h = mix(h,top,end);
  }
  return h;
}
