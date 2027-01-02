import { stationDrop } from './station-datum.js';

// Heights in mPD, distance in metres south along the rails from the D gates.
// LandsD 150008050 ends at 10.50. Five fitted 140 mm rises reach P1, whose
// walking surface is 800 mm above the formation in campus-railway.js.
export const D_COURT = 10.5;
export const D_RISE = .70;
const north = D_COURT + D_RISE - .8;
const atC = north - .10;
const end = atC - .14;
const clamp = x => Math.max(0, Math.min(1, x));

// Short parabolic transitions into a constant gradient, level at both ends.
function grade(length, easing, distance) {
  const t = Math.min(length, Math.max(0, distance));
  const end = Math.min(t, length-t);
  const rise = end < easing ? end*end/(2*easing) : end-easing/2;
  return t < length/2 ? rise/(length-easing) : 1-rise/(length-easing);
}

export function universityRailLevel(d, existing) {
  if (d <= -395 || d >= 525) return existing;
  if (d < 0) {
    const y = north + (17.55-north)*grade(374,30,-d-7);
    return y + (existing-y)*clamp((-d-365)/30);
  }
  // The visible P1 edge in the 2020 CEDD grid falls from ~11.18 near
  // D to ~11.10 near C, then ~11.01 at the south end. Keep both gate
  // sills level. The two tracks share this fit beneath the canopies.
  if (d <= 141) return north+(atC-north)*grade(117,18,d-4);
  if (d <= 330) return atC+(end-atC)*grade(189,18,d-141);
  // Ease out of the platform across the cutting. Match the district
  // model at S2735 (11.46 mPD and 2.15%) with a cubic Hermite curve.
  // This is a model transition, independent of the ground under it.
  const t = (d-330)/(525-330);
  return end + (11.46-end)*t*t*(3-2*t) - .0215*(525-d)*t*t;
}

// Simplified samples of the same curve [east, south, distance]. The
// coarse surface picks up the ridge on the far side of the tracks. Cut
// only the formation and the footprint of the two staggered platforms.
const axis = [
  [890.7,1917.7,-403.6],[878.8,1956.3,-363.3],[863,1993.3,-322.9],
  [843.4,2028.6,-282.5],[821.2,2062.3,-242.2],[795,2093,-201.8],
  [751.4,2135,-141.3],[707.8,2177,-80.7],[678.7,2205,-40.4],
  [664.7,2219.5,-20.2],[651.4,2234.7,0],[640.5,2251.6,20.2],
  [632.1,2270,40.4],[625.6,2289,60.5],[619.6,2308.3,80.7],
];

export function universityRailBank(e,s,ground) {
  if (s<=1920 || s>=2310 || e<600 || e>925) return ground;
  // Carry the terrace below the court and the end of service drive
  // 923320389. A strip of the old ridge used to lift the asphalt here.
  const x = e-651.44, z = s-2234.7;
  const along = -.621*x+.784*z, across = .784*x+.621*z;
  const edge = Math.max(-31-across,across+11,-24-along,along-14);
  ground = Math.min(ground,D_COURT-.16+Math.max(0,edge)*.7);
  let nearest = 35, d = 0, west = false;
  for (let i=1; i<axis.length; i++) {
    const [x,z,a]=axis[i-1], [u,v,b]=axis[i];
    if (s<z-35 || s>v+35 || e<u-35 || e>x+35) continue;
    const dx=u-x, dz=v-z;
    const t=clamp(((e-x)*dx+(s-z)*dz)/(dx*dx+dz*dz));
    const r=Math.hypot(e-x-t*dx,s-z-t*dz);
    if (r >= nearest) continue;
    nearest=r;
    d=a+t*(b-a);
    west=(e-x)*dz < (s-z)*dx;
  }
  if (nearest===35) return ground;
  const width = west ? 12+11*clamp((22-Math.abs(d-4))/9) : 10+2*clamp((d-14)/10);
  // The lake and road builders still use the local frame. Put the
  // formation back into that frame until the outdoor layers are joined.
  const bed = universityRailLevel(d,17.55)-.75+stationDrop((e-636)*.55,50+(s-2529)*.55)/.55;
  const cut = Math.min(ground,bed+Math.max(0,nearest-width)*.68);
  return ground+(cut-ground)*clamp(Math.min((s-1920)/22,(2310-s)/15));
}
