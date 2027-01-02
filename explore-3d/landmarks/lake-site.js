import { innoPortBank } from './innoport-grade.js';
import { stationDrop } from './station-datum.js';
// Lake Ad Excellentiam. Coordinates in horizontal survey metres and mPD.
// Use the same datum as the campus buildings and roads. See data/lake.md.
import { universityRailBank } from './university-grade.js';
import {yingGround} from './ying-site.js';
import { cutLibrary } from './moore-library.js';
import { cutCourt } from './moore-site.js';
import { cutLakeSteps } from './lake-steps.js';
import site from '../data/lake-site.json' with {type:'json'};
import { terrainPatch, triangleHeight } from '../receiving-hill.js?terrace=1';
import { SCALE } from './survey-building.js';

export const lakeHeight = h => (h - 12) * SCALE;
export const WATER = 3.40;
export const shore = site.shore;
const edges = shore.map(([a,b],i) => {
  const [u,v]=shore[(i+shore.length-1)%shore.length];
  const dx=a-u, dz=b-v;
  return {u,v,b,dx,dz,inv:1/(dx*dx+dz*dz)};
}).filter(edge=>Number.isFinite(edge.inv));
const mix = (a,b,t) => a+(b-a)*Math.min(1,Math.max(0,t));
const cols=site.terrain[0].length;
const sample=i=>site.terrain[Math.floor(i/cols)][i%cols]/10;

// Centrelines of the road cut, set just below the measured pavement.
// The five metre grid alone picks up the bank outside the carriageway.
const cut=[[384,2162,15],[388.5,2149,13.98],[394.3,2136.7,13.03],
  [401.5,2125.2,12.36],[410,2114.5,11.92],[419.2,2104.8,11.75],
  [441,2088.5,11.38],[465.7,2077.3,10.36],[478.8,2073.7,10.04],
  [492,2072,9.76],[515,2069.7,9.56],[545,2072.2,9.77],[566,2075.3,9.82],
  [596,2087.5,9.99],[620.4,2102.5,10.1]];
// LandsD 150007239, 150007983 and 150007984 follow the downhill edge.
// Share the centreline with the asphalt. These are road levels in mPD,
// just below the 15.30 m footbridge landing, not the adjacent hillside.
export const pondBend = [
  [482,1994,18.6],[484,2003,17.4],[489,2011.2,16.6],[495.2,2016,16.04],
  [501,2017,15.76],[511,2017.9,15.53],[519,2019.6,15.38],[525,2021.9,15.30],
  [531,2023,15.24],[536.2,2023.4,15.23],[541,2022.4,15.25],[546,2018.1,15.44],
  [552,2011,15.72],[560,2003,16.18],[567,1999.2,16.34],[575,1997.2,16.58],
  [584,1996.4,16.83],[594,1996.8,16.92],[605,1999.4,16.66],[612,2002.8,16.42],
  [615.5,2008.2,16.11],[616,2014,15.92],[614.8,2022.8,15.57],
];
function roadCut(e,s,bank,line,radius,lower) {
  for(let i=1;i<line.length;i++) {
    const [x,z,h]=line[i-1],[u,v,k]=line[i];
    if(e<x-11 || e>u+11 || s<Math.min(z,v)-11 || s>Math.max(z,v)+11) continue;
    const dx=u-x,dz=v-z;
    const t=mix(0,1,((e-x)*dx+(s-z)*dz)/(dx*dx+dz*dz));
    const d=Math.hypot(e-x-t*dx,s-z-t*dz);
    bank=Math.min(bank,mix(h,k,t)-lower+Math.max(0,d-radius)*1.6);
  }
  return bank;
}

// Signed distance from the same wall used by the water, stonework,
// vegetation and walk boundary. Positive on land, negative in water.
export function lakeDistance(x,z) {
  let d=Infinity, wet=false;
  for (const {u,v,b,dx,dz,inv} of edges) {
    if ((z>v)!==(z>b) && x<u+(z-v)*dx/dz) wet=!wet;
    const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)*inv));
    d=Math.min(d,(x-u-dx*t)**2+(z-v-dz*t)**2);
  }
  return (wet?-1:1)*Math.sqrt(d);
}

export function inLake(x,z,feet) {
  return x>417 && x<602 && z>2093 && z<2265 && feet<lakeHeight(WATER+.48) && lakeDistance(x,z)<0;
}

export function lakeTerrain(base,track,distance,inside) {
  return terrainPatch(390,1980,340,400,1.25,(e,s) => innoPortBank(e,s,lakeBed(e,s)));
  function lakeBed(e,s) {
    const original=base(e,s);
    // Return to the coarse grid beyond the approach roads, keeping the
    // whole stadium and the dining hall inside the surveyed area.
    const eastMargin=Math.min(26,10+Math.max(0,Math.abs(s-2175)-10)*.25);
    // Keep the established Esther Lee entrance and the footpaths
    // behind it on their common terrace west of the running track.
    const west=mix((e-390)/18,(e-418)/37,(s-2200)/72);
    const blend=Math.min(west,(650-e)/eastMargin,(s-1980)/55,(2380-s)/40);
    if (blend<=0) return lakeHeight(universityRailBank(e,s,yingGround(e,s,original/SCALE+12)));
    let h=triangleHeight((e-390)/5,(s-1980)/5,cols,site.terrain.length,sample);
    // One lawn carries the motto. The lower path skirts its foot.
    if (s<2094 && e>505 && e<563) {
      const slope=2080.8+.12*(e-519)-s;
      const grade=mix(4.48,7.35,(slope+2.55)/4.8);
      h=mix(h,grade,Math.min((e-505)/10,(563-e)/9, (2094-s)/3, (s-2073)/5));
    }
    const d=lakeDistance(e,s);
    if (d<-.35) h=2.84;
    else {
      // Underlap the wall below water, then return to the grass just
      // behind the granite coping. Never stretch a cap across a reentrant.
      const island=e>458 && e<512 && s>=2106 && s<2135;
      if (island) h=4.60;
      if (s>2145 && e>=468 && e<548 && s<2174) h=4.77;
      if (s>=2174 && s<2270 && e>551 && e<563) h=4.98;
      if (s<2106 && e>471 && e<502 && s>2088) h=4.60;
      if (s>2126 && s<2139 && e>=596 && e<605) h=4.99;
      if (e>443 && e<461 && s>2120 && s<2133) h=4.78;
      h=mix(2.84,Math.max(4.35,h),(d+.35)/1.48);
      if (s>2147 && s<2341 && e>=450 && e<=558) {
        const r=distance(e,s,track);
        // Bring the south gate verge up to the edge of the red apron.
        // The CEDD bare earth cells here are around 5.2–5.3 mPD.
        const bed=mix(4.96,5.17,(s-2285)/22);
        h=mix(h,bed,inside(e,s,track)?1:(4-r)/3);
      }
    }
    // Ease into the eastern approach without a terrain spike under the span.
    if (e>595 && e<606 && s>2126 && s<2137) {
      const dz=s-2132.4+(e-597.7)*.37;
      h=Math.min(h,3.65+Math.max(0,e-597.9)*.247+Math.max(0,Math.abs(dz)-1.2)*.85);
    }
    if (e>586 && e<610 && s>=2128 && s<2182 && d>.6) {
      const centre= Math.hypot(e-596.86,s-2170.48);
      const path=s<2138 ? 602.5+.40*(s-2130.6) : 605.5-.43*(s-2138);
      const garden=4.56+.49*Math.max(0,(2158-s)/27.4);
      h=mix(h,garden,Math.max((11.8-centre)/1.7,(4-Math.abs(e-path))/2));
    }
    // The lake DEM is already in mPD. Convert only the measured part
    // into the local frame before blending into the station terrain.
    h+=stationDrop((e-636)*SCALE,50+(s-2529)*SCALE)/SCALE;
    let level=mix(original/SCALE+12,h,blend);
    if(s>2050 && s<2175) level=roadCut(e,s,level,cut,6.3,0);
    if(s<2037 && e>470 && e<628) {
      const bench=roadCut(e,s,level,pondBend,4.65,.24);
      level=mix(level,bench,(s-1980)/12);
    }
    // Keep the recessed south entry at Chung Chi Tang open to the pavement.
    if(e>529 && e<539 && s>2061 && s<2071) {
      const rise=2067.3-s+.102*(e-534);
      level=Math.min(level,9.95+.42*Math.max(0,rise)+Math.max(0,Math.abs(e-534)-3,-rise-1));
    }
    // The lake tile fades out here. Hold the grass below the southern
    // fence at the CEDD level instead of raising the stone plinth ~0.8 m
    // on the transition to Station Road. Keep the pitch at its own level.
    if (s>2335 && s<2362 && e>475 && e<543) {
      const lawn=5.12+stationDrop((e-636)*SCALE,50+(s-2529)*SCALE)/SCALE;
      level=mix(level,lawn,Math.min((e-475)/12,(543-e)/12,(s-2335)/8,(2362-s)/9));
    }
    if (s<2105 && e<565) level=cutLibrary(e,s,cutCourt(e,s,level));
    return lakeHeight(universityRailBank(e,s,cutLakeSteps(e,s,yingGround(e,s,level))));
  }
}
