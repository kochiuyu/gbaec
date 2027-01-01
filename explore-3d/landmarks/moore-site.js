// Forecourt and approaches in survey metres, heights in mPD. The lower
// garden path at the back follows the edge of the library terrace.
import { cutPommerenke } from './pommerenke.js';

export const plaza = s => 11.15 - .037*Math.max(0,s-2043);
export const drive = s => 480.4 + .397*(s-2048.4);
export const ramp = s => 7.62 + .154*Math.max(0,s-2048.4);
export const forecourt = [[433.57,2081.92,12.04],[458.8,2069.2,10.92],[461.3,2067.9,10.88],
  [465.7,2071.9,10.7],[467.4,2072.8,10.65]];
export const garden = [[410.15,2088.68,14.24],[399.8,2068.3,14.27],[412,2062.3,14.29],
  [437,2050.3,14.26],[446.2,2045.5,14.14],[459.6,2039.1,11.15]];
export const hillside = [[437,2050.3,14.26],[438.1,2044.9,13.94],[439,2039.6,15.16],
  [434,2035.4,15.85],[433.5,2031.8,17.05],[431.8,2027.2,18.66]];

// The stair up from the carriageway starts beyond the north kerb.
// Blend the high end to the existing hostel drive.
export const hostelSteps = [[540.2,2020.7,15.27],[546,2009.2,20.68],
  [549,2003.2,24.45],[556.1,1995,29.8],[557.7,1989,33.08]];
export const hostelBranch = [hostelSteps[1],[536.6,2010,22.55],[533,2003.2,26.17]];

function trim(line,e,s,h) {
  for(let i=1;i<line.length;i++) {
    const [a,b,y]=line[i-1],[c,d,k]=line[i];
    const u=c-a, v=d-b;
    const t=Math.max(0,Math.min(1,((e-a)*u+(s-b)*v)/(u*u+v*v)));
    const distance=Math.hypot(e-a-u*t,s-b-v*t);
    h=Math.min(h,y+(k-y)*t-.24+Math.max(0,distance-1.85)*1.24);
  }
  return h;
}

export function cutCourt(e,s,h) {
  if (e>525 && e<565 && s>1983 && s<2025) {
    return trim(hostelSteps,e,s,trim(hostelBranch,e,s,h));
  }
  if (s<1980 || e>516) return h;
  // The coarse mesh includes parts of the roofs above the bank.
  // Follow the stairwell in the building frame, tapering into the
  // unchanged rear drive at the northern edge of the patch.
  if (e>408 && e<496 && s<2043) {
    const x=(e-s+1571)*Math.SQRT1_2, u=(e+s-2429)*Math.SQRT1_2;
    const rise=Math.max(0,43-u)*.34;
    const wall=Math.max(0,-7-x,x-22,12-u,u-43);
    const fitted=Math.min(h,13.8+rise+wall*.65);
    h+=(fitted-h)*Math.min(1,(s-1980)/7,(2043-s)/7,(e-408)/10);
  }
  h=cutPommerenke(e,s,h);
  if (s>2023 && e<473) {
    h=trim(garden,e,s,trim(hillside,e,s,trim(forecourt,e,s,h)));
  }
  if (s>2016 && s<2070 && e>442) {
    // Underlap the paving at the wing, the diagonal stair and the
    // drive margins. Preserve the rise west of the grove.
    const west=451+Math.max(0,s-2034)*.56;
    const gap=Math.max(0,west-e,e-505,2019-s,2477-e-s,e-s+1546,s-2067);
    h=Math.min(h,plaza(s)-.17+gap*.91);
    const cut=Math.max(0,Math.abs(e-drive(s))-4.14,2042-s,s-2066.4);
    h=Math.min(h,ramp(s)-.24+cut*1.85);
  }
  return h;
}
