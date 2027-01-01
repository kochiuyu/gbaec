// The south wall spans two CEDD sheets. Keep both sides of the join on
// the same grid, including the foot of the stairs on Central Avenue.
import heights from '../data/mong-hillside.json' with {type:'json'};
import village from '../data/village-path.json' with {type:'json'};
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

// Village Path crosses the map-sheet boundary at the bend by Panacea
// Lodge. The old blend back to a 20 m grid carried the road up the rock
// face. CEDD 7-NE-22A and 17C place the lane on a shelf near 92 mPD.
export const VILLAGE_LANE = [
  [507.5,1711.9,91.94], [513.3,1705.4,91.77], [518,1702,91.76],
  [524,1699,91.82], [533,1695.6,91.94], [543,1691.8,92.07],
  [552,1687.5,92.22], [558,1683.9,92.32], [562.2,1679.9,92.44],
  [566.6,1673.4,92.58], [572,1665.2,92.69], [578.7,1654.2,92.85],
  [582.9,1646.8,92.93], [585.5,1641,92.88], [586.4,1636.5,92.78],
];

// Compare the two surface models. At the pipe crossing and
// along the lower guards the textured mesh shows scrub and clear strips,
// with three distinct trees at the road edge. Preserve the original LiDAR
// candidates for the upper wood and check trunk clearance below the crowns.
function* villagePlanting(candidates) {
  for (const [e,s,r,h] of candidates) {
    // Leave the rising utility pipes, the stepped drain and the guard
    // returns uncovered. Refit the lower crowns below.
    if (s>=1671 && s<1685 && Math.abs(e-536-.4*(s-1672))<2) continue;
    if (s>=1679 && s<=1686 && e>=543 && e<555) continue;
    if (s>1656 && s<1666 && e>532 && e<544 && Math.abs(s-1659.8+.47*(e-531))<1.4) continue;
    if (s>=1669 && s<=1683 && e>=513 && e<=518 && h>4) continue;
    if (Math.hypot(e-558,s-1680)<3 || Math.hypot(e-573,s-1658.5)<3.7) continue;
    if (s>1669 && e>=530 && e<557 && h>=3.4) {
      yield [e,s,Math.min(r,1.5),1.45];
    } else if (s>1660 && s<=1666 && e>=552 && e<566 && h>=3.4) {
      yield [e,s,1.7,1.6];
    } else {
      yield [e,s,r,h];
    }
  }
  yield [515,1679,2.9,5.7];
  yield [517,1676,2.45,5.4];
  // Check trunk clearance for the three overhanging roadside crowns.
  // The last tree leans over the road at E576. Keep its base at the kerb.
  yield [531,1688,2.45,5.8,.65];
  yield [558,1680,2.2,7.8,.65];
  yield [573,1658.5,2.9,8.5,.65];
}
export const VILLAGE_CANOPY = [...villagePlanting(village.canopy)];
const readCut = k => village.ground[Math.floor(k/61)][k%61] / 10;

function villageBank(e,s,old) {
  if (e<=492 || e>=612 || s<=1620 || s>=1734) return old;
  const blend=Math.min(1,(e-492)/14,(612-e)/12,(s-1620)/10,(1734-s)/10);
  let h=triangleHeight((e-492)/2,(s-1620)/2,61,58,readCut)-.22;
  // Bench the lane across the full width, including the parallel bays.
  // Leave the narrow drain and maintenance stair on the uphill verge.
  let nearest=Infinity, level;
  for (let i=1; i<VILLAGE_LANE.length; i++) {
    const [a,b,y]=VILLAGE_LANE[i-1], [c,d,z]=VILLAGE_LANE[i];
    const u=c-a, v=d-b, x=e-a, w=s-b;
    const t=Math.max(0,Math.min(1,(x*u+w*v)/(u*u+v*v)));
    const distance=(x-u*t)**2+(w-v*t)**2;
    if (distance>=nearest) continue;
    nearest=distance;
    level=y+(z-y)*t;
  }
  const shoulder = s<1642 ? 6.6 : e>=521 && e<=560 && s>1676 ? 5.15 : 3.12;
  const weight=Math.min(1,Math.max(0,(shoulder+1.05-Math.sqrt(nearest))/1.05));
  h+=weight*(level-.20-h);
  return old+blend*blend*(3-2*blend)*(h-old);
}

export function mongBank(e,s,original) {
  if (e>=570) return villageBank(e,s,original);
  if (e<=290 || s<=1610 || s>=1770) return original;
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
  return villageBank(e,s,grade);
}
