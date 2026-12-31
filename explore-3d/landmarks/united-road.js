// United Road, the Lady Tower bank and the crest of cutting C45.
// Five-metre median samples of CEDD 7-NE-17C/22A in mPD. Survey
// coordinates increase east and south. See data/campus-detail.md.
import grid from '../data/united-road-terrain.json' with { type: 'json' };
import { terrainPatch, triangleHeight } from '../receiving-hill.js?terrace=1';

const clamp = t => Math.max(0, Math.min(1, t));
const blend = (a, b, t) => a + (b-a) * clamp(t);

// Do not smooth across the crest. The near-level walk is above Central
// Avenue, which has a separate grade at the foot of the cutting.
const road = [
  [10,1652.7,132.5],[30,1649.5,134.6],[46,1647,136.9],[55,1645.6,137.8],
  [64,1644.4,137.94],[80,1643.5,138.41],[93,1643.2,138.7],
  [115.7,1643.2,139.04],[123.4,1641.6,139.15],[130.5,1636.5,139.22],
  [141,1627.1,139.29],[151.4,1617.9,139.42],[157.3,1614.4,139.55],
  [172.3,1608.1,139.7],[195.1,1598.5,139.8],
];
const crescent = [[57.2,1561,139.95],[57.2,1590,139.3],[57.3,1614,138.95],
  [57.3,1630.3,138.48],[60.1,1644.8,137.87]];
const terrace = [[63.9,1650.2,138.2],[71.8,1663,138.38],[92,1667.8,138.53],
  [97.5,1668.3,138.58],[128,1666.3,138.66],[131.4,1665,138.65],
  [139.4,1658.4,138.66],[141.5,1654.7,138.7],[155.3,1619.9,139.63]];
const steps = [[63.9,1650.2,138.2],[63,1653.5,138.2],[61.2,1660,135.95],
  [56.5,1659.1,134.47],[55.2,1666,132.08],[45.2,1662.4,129.84],
  [41.7,1672.2,126],[33.6,1670.3,125.05],[18.6,1669.4,124.7]];

function section(line,e,s) {
  let d = Infinity, level;
  for (let i=1; i<line.length; i++) {
    const [a,b,h]=line[i-1], [c,f,k]=line[i];
    const u=c-a, v=f-b;
    const t=clamp(((e-a)*u+(s-b)*v)/(u*u+v*v));
    const r=(e-a-t*u)**2+(s-b-t*v)**2;
    if (r<d) { d=r; level=blend(h,k,t); }
  }
  return {d:Math.sqrt(d),level};
}

export function unitedTerrain(base, scale, datum) {
  function level(e,s) {
    const old = base(e,s);
    // Feather before the existing building thresholds, receiving
    // station and Central Avenue. Do not move the lower road.
    const edge = Math.min((e-10)/8,(191-e)/31,(s-1564)/20,(1689-s)/8,
      Math.max((170-e)/16,(s-1600)/13), Math.max((e-41)/10,(s-1635)/13));
    if (edge<=0) return old;
    let h=triangleHeight((e-10)/5,(s-1560)/5,grid[0].length,grid.length,
      k=>grid[Math.floor(k/grid[0].length)][k%grid[0].length]);
    // Conservatively cap returns under dense tree cover. Preserve the
    // open tower platform and the basin of The Cascade on its west.
    if (s<1640 && e>=64 && e<146) h=Math.min(h,157);
    if (e>=69 && e<=85 && s>=1586 && s<=1598) h=147.2;
    if (e>=63 && e<70 && s>=1594 && s<=1602) h=e<=66 ? 139.22 : 145;
    const walk=section(terrace,e,s);
    h=blend(h,walk.level-.16,(5.6-walk.d)/2.6);
    const lane=section(road,e,s);
    h=blend(h,lane.level-.24,(9.4-lane.d)/2.4);
    const cross=section(crescent,e,s);
    h=blend(h,cross.level-.24,(8.2-cross.d)/1.5);
    const stair=section(steps,e,s);
    h=blend(h,Math.min(h,stair.level-.8),(4.1-stair.d)/1.6);
    // A level landing connects the first flight to the paved apron.
    if (s<=1654 && e>=61 && e<=67) h=blend(h,137.87,(4-Math.abs(s-1652))/2);
    return blend(old,(h-datum)*scale,edge);
  }
  // Follow parent cell edges. The receiving station occupies the
  // north-east corner, so split this patch at its southern edge.
  const north=terrainPatch(10,1560,160,40,2,level);
  const south=terrainPatch(10,1600,200,100,2,level);
  return {
    height:(e,s)=>north.height(e,s) ?? south.height(e,s),
    add(...args) { north.add(...args); south.add(...args); },
  };
}
