// The south wall spans two CEDD sheets. Keep both sides of the join on
// the same grid, including the foot of the stairs on Central Avenue.
import heights from '../data/mong-hillside.json' with {type:'json'};
import { triangleHeight } from '../receiving-hill.js?terrace=1';

const read = k => heights[Math.floor(k/37)][k%37] / 10;

// Local +Z faces New Asia Circle. The measured bottom handrail post
// (E477.9 S1637.42) anchors the two flights and the porch behind them.
export const MMW_NORTH = { e:473.77, s:1639.69, level:134.35 };
export function mongNorthPoint(x,z) {
  return [MMW_NORTH.e-(6*x+z)/Math.sqrt(37), MMW_NORTH.s+(x-6*z)/Math.sqrt(37)];
}

// The side stair is skewed relative to the glazed porch. The midpoint
// between the two LandsD toe picks is the local origin, uphill is -Z.
// Keep the gap between the two centre rails walkable on the landing.
export const MMW_STAIR = {
  e:478.05, s:1637.82, angle:Math.PI/12,
  flights: [
    {count:10, tread:.28, start:0, railStart:.40, railEnd:-2.59},
    {count:11, tread:.25, start:-4.18, railStart:-3.79, railEnd:-6.77},
  ],
};
// The two-post blue rails occupy only the middle of the sloping apron.
export const MMW_RAMP = {
  x:-9.47, width:1.54, start:4.48, end:1.50,
  rails:[-8.91,-10.03], railStart:3.60, railEnd:2.20,
};
export function mongStairPoint(x,z) {
  const {e,s,angle} = MMW_STAIR, c = Math.cos(angle), t = Math.sin(angle);
  return [e-c*x-t*z, s+t*x-c*z];
}

export function mongBank(e,s,original) {
  if (e<=290 || e>=570 || s<=1610 || s>=1770) return original;
  let grade = original;
  if (e>390) {
    const t=Math.min(1,(e-390)/36,(570-e)/43,(s-1610)/17,(1770-s)/29);
    let h=triangleHeight((e-390)/5,(s-1610)/5,37,33,read)-.24;
    // The LiDAR interpolates across the wall at the north door and over
    // the narrow kerb below the west stairs. Leave the walking faces clear.
    if (s>=1625 && s<=1640 && e>=455 && e<=490)
      h=Math.min(h,133.76+.045*Math.max(0,e-481));
    if (e>=435 && e<=500 && s>=1712 && s<=1729) {
      const limit=97.34-.092*(e-445);
      h=Math.min(h,limit+Math.max(0,1716-s)*.42);
    }
    grade = original + t*t*(3-2*t)*(h-original);
  }
  // Central Avenue cuts across a steep bank. Interpolating the 5 m
  // returns from above the wall onto the kerb raised the entire bend
  // about 8 m. Bench the street before fitting its pavement and stairs.
  if (e<485 && s>1660 && s<1740) {
    const bend = Math.max(0, Math.min(16, e-426));
    const edge = 1697.4 + .93*bend + .24*Math.max(0,e-442);
    const level = 98.64 - .022*(e-426) - .055*bend - .07*Math.max(0,e-442);
    const rise = Math.max(0, Math.abs(s-edge) - (e<416 ? 7 : 10.5));
    grade = Math.min(grade, level + rise*1.25 + Math.max(0,397-e)*.155);
  }
  // The bare-earth raster interpolates across the hillside building.
  // Clear the G/F vestibule and lift under the upper corridor.
  if (e>=482 && e<=491 && s>=1705 && s<=1715) grade = Math.min(grade,94.08);
  return grade;
}
