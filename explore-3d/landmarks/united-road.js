// United Road, the Lady Tower bank and the crest of cutting C45.
// Five-metre median samples of CEDD 7-NE-17C/22A in mPD. Survey
// coordinates increase east and south. See data/campus-detail.md.
import { museumGround } from './museum-grade.js';
import { libraryGround } from './library-grade.js';
import grid from '../data/united-road-terrain.json?grade=2' with { type: 'json' };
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
const steps = [[63.9,1650.2,138.2],[62.58,1655,138.2],[61.2,1660,135.88],
  [56.5,1659.1,134.12],[55.2,1666,132.04],[45.2,1662.4,129.64],
  [41.7,1672.2,125.8],[33.6,1670.3,124.8],[18.6,1669.4,124.28],
  [-1.2,1674.1,122],[-2.5,1673.4,122],[-13.5,1679.1,117.2],[-25.3,1679.7,116],
  [-27.5,1683.5,114.56],[-30.73,1683.66,113.28],[-30.7,1689.7,110.88],[-42.8,1689.9,105.93]];

// Control the grade independently of the grid on the steep cutting.
// The DTM at a five-metre grid point can be several metres above the
// road just a metre or two away. Keep the kerbs on the same bench.
const avenue = [
  [-113,1697,119.3],[-100,1696.7,116.8],[-65,1695.9,109.1],[-54,1695.7,106.8],
  [-43,1696.4,105.75],[-32.2,1697.6,104.8],[-25,1697.5,104.3],[-15.1,1697.3,103.75],
  [-5,1697.3,103.3],[5,1697.2,103.1],[26.5,1697.1,102.7],[76,1696.4,101.91],
  [105,1696.05,101.5],[121,1695.85,101.26],[149,1695.8,100.79],[172.2,1696.2,100.5],
  [181,1696.1,100.6],[211,1696,105.4],[244,1696.2,105.6],
];
const boulevard = [[-32.2,1697.6,104.8],[-25.5,1709.9,103.93],[-25.5,1735,103],
  [-25.8,1759,103.1],[-29,1774,103.4]];
const eastLane = [[-15.1,1697.3,103.75],[-15,1709.5,103.45],[-15,1735,102.6],
  [-15,1759,102.8],[-15,1774,103.3]];
const asia = [[172.2,1696.2,100.5],[172.1,1682,100.7],[172,1669.2,101.4],
  [173.7,1663.4,101.8],[178.5,1657.1,102.8],[185.6,1652.4,104],[198,1645.8,106.6],
  [234,1626,115.1],[262,1610.4,122.0],[278,1598,125.8]];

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

function survey(e,s) {
  return triangleHeight((Math.max(e,-110)+110)/5,(s-1560)/5,grid[0].length,grid.length,
    k=>grid[Math.floor(k/grid[0].length)][k%grid[0].length]);
}

// A continuous cut from the stair landings down to the avenue. Blend
// the outlying streets back before their next junctions, and stop short
// of the University Mall deck and the United College bridge abutment.
function lowerBank(e,s,old) {
  const across = Math.min((e+114)/35,(246-e)/31,(s-(e<10 ? 1657 : 1670))/12,(1721-s)/15);
  const library = Math.min((e+73)/22,(24-e)/26,(s-1690)/10,(1780-s)/42);
  let h=blend(old,survey(e,s),Math.max(across,library));
  const cut=section(steps,e,s);
  if (e<22) h=blend(h,Math.min(h,cut.level-.8),(5-cut.d)/2.4);
  // The last landing runs along the toe of the wall. Leave the outer
  // edge of its treads intact beside the lower north pavement.
  const west=section(boulevard,e,s), east=section(eastLane,e,s);
  if (s>=1698) {
    for (const lane of [west,east])
      h=blend(h,lane.level-.24,Math.min((10.5-lane.d)/4,(1780-s)/16));
  }
  const climb=section(asia,e,s);
  if (e>=150) h=blend(h,climb.level-.25,Math.min((14-climb.d)/6,(s-1600)/15,(270-e)/13));
  const main=section(avenue,e,s);
  const width=6.6+1.65*clamp((e+22)/27);
  h=blend(h,main.level-.17,Math.min((width+3-main.d)/3,(e+130)/22,(248-e)/17));
  // Keep the Lee Shau Kee LG pedestrian passage clear beneath the bridge.
  if (e<-39 && s>1705) h=blend(h,Math.min(h,104.7),
    Math.min((e+68)/9,(-39-e)/3,(s-1705)/4,(1726-s)/10));
  return h;
}

export function unitedTerrain(base, scale, datum) {
  function level(e,s) {
    const old = base(e,s);
    // Feather before the existing building thresholds, receiving
    // station and lower cutting, which has its own controls.
    const edge = Math.min((e-10)/8,(191-e)/31,(s-1564)/20,(1689-s)/8,
      Math.max((170-e)/16,(s-1600)/13), Math.max((e-41)/10,(s-1635)/13));
    if (edge<=0) return old;
    let h=survey(e,s);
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
  const south=terrainPatch(-130,1600,400,260,2,(e,s)=>{
    const upper = level(e,s);
    if (s<=1600 || e<=-130 || e>=270 || s>1860) return upper;
    const old = upper/scale + datum;
    const bank = s < 1780 ? lowerBank(e,s,old) : old;
    return (museumGround(e,s,libraryGround(e,s,bank),section)-datum)*scale;
  });
  const toe=terrainPatch(90,1860,180,120,2,(e,s)=>{
    const old=base(e,s);
    return (museumGround(e,s,old/scale+datum,section)-datum)*scale;
  });
  // The 2 m United / Central Avenue mesh ends at east 270. East of that
  // seam the 20 m triangles sag across Sir Run Run Shaw Hall, so the
  // carriageway and north sidewalk pick up a sharp dip. Carry a 2 m
  // patch through the hall frontage and bilinear the 20 m posts.
  function bilinear20(e,s) {
    const e0=Math.floor(e/20)*20, s0=Math.floor(s/20)*20;
    const tx=(e-e0)/20, tz=(s-s0)/20;
    return blend(blend(base(e0,s0),base(e0+20,s0),tx), blend(base(e0,s0+20),base(e0+20,s0+20),tx), tz);
  }
  const shaw=terrainPatch(270,1680,52,40,2,(e,s)=>{
    if (e<=270) return south.height(e,s) ?? base(e,s);
    const smooth=bilinear20(e,s);
    const hold=Math.min((e-270)/2,(318-e)/8,(s-1686)/3,(1714-s)/6);
    return blend(base(e,s),smooth,hold);
  });
  return {
    height:(e,s)=>shaw.height(e,s) ?? north.height(e,s) ?? south.height(e,s) ?? toe.height(e,s),
    add(...args) { shaw.add(...args); north.add(...args); south.add(...args); toe.add(...args); },
  };
}
