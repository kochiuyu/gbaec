// Lake Ad Excellentiam. Coordinates in horizontal survey metres and mPD.
// Keep all measured relative levels together when tying the basin into
// the higher legacy road surface on Pond Crescent. See data/lake.md.
import site from '../data/lake-site.json' with {type:'json'};
import { terrainPatch, triangleHeight } from '../receiving-hill.js?terrace=1';
import { SCALE } from './survey-building.js';

export const LAKE_OFFSET = 8.5;
export const lakeHeight = h => (h + LAKE_OFFSET - 12) * SCALE;
export const WATER = 3.40;
export const shore = site.shore;
const edges = shore.map(([a,b],i) => {
  const [u,v]=shore[(i+shore.length-1)%shore.length];
  const dx=a-u, dz=b-v;
  return {u,v,b,dx,dz,inv:1/(dx*dx+dz*dz)};
}).filter(edge=>Number.isFinite(edge.inv));
const mix = (a,b,t) => a+(b-a)*Math.min(1,Math.max(0,t));
const sample = i => site.terrain[Math.floor(i/49)][i%49]/10;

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
  return terrainPatch(390,2060,240,300,1.25,(e,s) => {
    const original=base(e,s);
    const blend=Math.min((e-398)/25,(625-e)/19,(s-2072)/13,(2354-s)/18);
    if (blend<=0) return original;
    let h=triangleHeight((e-390)/5,(s-2060)/5,49,61,sample);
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
        h=mix(h,4.96,inside(e,s,track)?1:(4-r)/3);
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
    return mix(original,lakeHeight(h),blend);
  });
}
