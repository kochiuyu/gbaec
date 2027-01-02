// Station west forecourt. Survey metres and mPD, on both sides of the
// lake terrain tile boundary. See data/university-station.md for sources.
import { stationDrop } from './station-datum.js';
import { roadSection } from './ying-site.js';

const clamp = t => Math.max(0, Math.min(1,t));
const mix = (a,b,t) => a+(b-a)*clamp(t);

// The parent scene is displaced once, after the drives, approaches and
// terrain have been fitted. Cancel that displacement at each control.
function localY(e,s,h) {
  return (h-12)*.55 + stationDrop((e-636)*.55,50+(s-2529)*.55);
}

const bend = [
  [427,2316,15.3],[450.6,2334.6,12.7],[458.7,2343.2,11.4],
  [465.4,2353.2,10.1],[474.5,2361.7,8.7],[485.9,2366.6,7.3],
  [498.1,2367.4,6.20],[506.6,2364.6,5.77],[519,2358.2,5.42],
  [532,2351.8,5.20],[543.7,2345.8,5.2],
];

export function stationBendY(e,s,original) {
  const [d,h] = roadSection(e,s,bend);
  return mix(original,localY(e,s,h),Math.min((e-428)/24,(546-e)/14,(5-d)/3));
}

// The west service drive rises to the entrance. The parking aisles turn
// off at different heights but share a shallow crossfall on the east.
function forecourt(e,s) {
  const x = 504.5 + (s-2405.2)*.16;
  const drive = 5.86 + .34*clamp((2389-s)/21.6)
    + 1.12*clamp((s-2410)/12) + 2.25*clamp((s-2422)/20);
  // Meet Exit A at the 5.6 m plaza before descending to the north
  // parking aisle. Otherwise the last edge of the slab acts as a step.
  const low = 5.22 + .17*clamp((s-2405)/20) + .36*clamp((2398-s)/11);
  return mix(drive,low,(e-x-2.2)/mix(32,10,(s-2419)/12));
}

// Shared edge of the rail-side parking bays and the station paving.
export const INNOPORT_KERB = 550.7;

export function innoPortY(e,s) {
  return localY(e,s,forecourt(e,s));
}

export function innoPortBank(e,s,original) {
  if (e<=430 || e>=560 || s<=2320 || s>=2500) return original;
  // Fit the inside verge to the stadium approach, including the full
  // width of the one-way turn. Keep the open walkway below the shelter.
  const [d,h] = roadSection(e,s,bend);
  let y = mix(original,localY(e,s,h-.23),Math.min((e-430)/22,(550-e)/14,(s-2320)/10,(15-d)/8));
  if (s<2358 || e<454) return y;
  const dx=e-480, ds=s-2390;
  const u=.99*dx-.14142*ds, v=.14142*dx+.99*ds;
  const lane=504.5+.16*(s-2405.2);
  let level=forecourt(e,s)-.14;
  // The excavation is cut into the hillside. Follow the shoring under
  // the two benches, then ease the bank back into the wooded slope.
  const site=Math.min(u,18-u,v,44-v);
  const bench=5.47+3.35*clamp(Math.max(7.8-u,v-21.2)/3.4);
  level=mix(level,bench,Math.min((site+2)/2,(lane-e-1.9)/1.25));
  // The fall is across the building, leaving level landings at both
  // ends of the exterior stair, clear of the foot of the east facade.
  const cross=(e-521.5)*.96-(s-2464.8)*.28;
  const along=(s-2464.8)*.96+(e-521.5)*.28;
  const plinth=9.07-3.76*clamp((cross-.35)/8.45);
  level=mix(level,plinth,Math.min((along+39)/6,(cross+2.5)/2.1,(14-cross)/3));
  if (Math.abs(e-lane)<3.2) level=Math.min(level,forecourt(e,s)-.14);
  const west=Math.max((site+21)/20, (e-lane+24)/20);
  const south=Math.max((2469-s)/16,Math.min((2482-s)/13,(e-492)/20));
  const edge=Math.min((e-454)/18,(560-e)/9,(s-2358)/14,west,south);
  return mix(y,localY(e,s,level),edge);
}
