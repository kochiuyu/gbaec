// Survey E, S, mPD. A fourth ordinate is the number of rises from
// the previous point. The landings and the approach paths have none.
// See data/lake.md for the photographic evidence and count estimates.
import graph from '../data/cuhk-walks.json' with {type:'json'};
import {yingStair,rampSteps} from './ying-site.js';
import { railTube } from './library-rails.js';

const at=(node,h,n=0)=>[...graph.nodes[node],h,n];
const lerp=(a,b,t)=>a.slice(0,3).map((v,i)=>v+(b[i]-v)*t);
const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);

export const lakeStairs=[
  // Landings on Pond Crescent run into the south pavement.
  {id:218318261, width:1.64, line:[
    at(1467,10.68),[469.53,2081.25,10.68],at(1468,6.99,21),at(1469,6.99),
    [475.94,2089.94,4.77,13],at(1470,4.77),
  ]},
  {id:445173970, width:1.48, line:[
    at(1977,9.99),[515,2075.03,9.99],at(1978,8.01,11),at(1979,8.01),
    at(1980,6.98,6),at(1981,6.98),[514.6,2084.81,4.57,16],at(820,4.57),
  ]},
  // Two independent pairs of flights. The level cross path to the
  // north side of the inlet meets the landing between them.
  {id:475648086, width:1.22, line:[
    at(1997,13.32),[400.45,2137.9,13.32],at(1998,10.25,18),at(1999,10.25),
    [406.9,2143.3,8.21,12],at(1994,8.21),
  ]},
  {id:475648085, width:1.22, line:[
    at(1994,8.21),[413.25,2144.91,8.21],[416,2145.54,6.67,9],at(1995,6.67),
    at(1996,6.67),[419.56,2148.49,4.84,11],at(1989,4.84),
  ]},
  {id:475648084, width:1.32, line:[at(1990,8.2),at(1991,8.18),at(1992,8.14),at(1993,8.14),at(1994,8.21)]},
  {id:475648087, width:1.22, line:[
    at(1990,8.2),[421.5,2119.2,8.2],at(2000,5.77,13),at(807,5.02),
  ]},
  {id:475648083, width:1.52, line:[at(1989,4.84),at(1988,4.84),at(1987,4.84),at(1986,4.84),at(1985,4.86)]},
  {id:475648090, width:1.34, line:[1987,2001,2002,2003,2004,2005,1988].map(i=>at(i,4.84))},
];

export const eastStair=[
  [591.2,2178.1,4.67],[594.5,2188.4,4.95],[595.8,2192.5,5.82],
  [596.5,2194.8,6.61,5],[597.4,2195.8,6.61],[601.8,2197.3,9,14],[603.6,2197.7,9.03],
];

// The 5 m DTM smooths through the descending stairs and short landings.
// Cut just the band under the actual walking surfaces, including the
// uphill edge. Keep the width of the paved through routes at each end.
const runs=[...lakeStairs,yingStair,rampSteps,{width:1.94,line:eastStair}].flatMap(({line,width})=>
  line.slice(1).map(([u,v,k],i)=>{
    const [x,z,h]=line[i],dx=u-x,dz=v-z;
    return {x,z,h,dx,dz,dh:k-h,inv:1/(dx*dx+dz*dz),half:width/2,
      minX:Math.min(x,u)-4,maxX:Math.max(x,u)+4,minZ:Math.min(z,v)-4,maxZ:Math.max(z,v)+4};
  }));
export function cutLakeSteps(e,s,bank) {
  if (s<2070 || s>2202 || (s>2095 && e>480 && e<585)) return bank;
  let shoulder=-Infinity,cut=Infinity;
  for (const r of runs) {
    if(e<r.minX || e>r.maxX || s<r.minZ || s>r.maxZ) continue;
    const x=e-r.x,z=s-r.z;
    const t=Math.min(1,Math.max(0,(x*r.dx+z*r.dz)*r.inv));
    const d=Math.hypot(x-r.dx*t,z-r.dz*t)-r.half;
    const bed=r.h+r.dh*t-.16;
    // Build the grass back up to the sides of the flight on the
    // downhill bank, without covering the turn or the lower treads.
    cut=Math.min(cut,bed+Math.max(0,d-.7)*1.15);
    if (r.dh && e>465 && e<520 && s<2091) {
      shoulder=Math.max(shoulder,bed-.09-Math.max(0,d)*1.05);
    }
  }
  return Math.min(cut,Math.max(bank,shoulder));
}

export function addLakeSteps(THREE,parts,walls,ground) {
  const {face,beam}=parts;
  const tube=(line,r)=>railTube(THREE,(t,a,b,c,d=c)=>face(null,t,a,b,c,d),line,r,0xd2d5d2);
  const raise=([e,s,h],y)=>[e,s,h+y];
  function flight({id,line,width}) {
    const dirs=line.slice(1).map((p,i)=>{
      const q=line[i],d=length(q,p);
      return [(p[1]-q[1])/d,(q[0]-p[0])/d];
    });
    const sections=line.map(([x,z,h],i)=>{
      const a=dirs[i-1]||dirs[i],b=dirs[i]||a;
      const k=1+a[0]*b[0]+a[1]*b[1];
      return w=>[x+(a[0]+b[0])*w/k,z+(a[1]+b[1])*w/k,h];
    });
    const first=line.findIndex(p=>p[3]),last=line.findLastIndex(p=>p[3]);
    // The lower west-bank rails return along the landing, stopping
    // short of the through path. The uphill flight is offset from it.
    const endRail=id===475648085 ? last+1 : last;
    // Reference the rail to the leading edge of each tread. A line
    // through the landing heights alone sits one rise too low.
    const nose=line.map((p,i)=>{
      const before=line[i-1],after=line[i+1];
      return Math.max(p[2], p[3] ? p[2]+(before[2]-p[2])/p[3] : p[2],
        after?.[3] ? p[2]+(after[2]-p[2])/after[3] : p[2]);
    });
    for(let i=1;i<line.length;i++) {
      const n=line[i][3]||0,half=width/2;
      const pt=(w,t)=>lerp(sections[i-1](w),sections[i](w),t);
      const count=n||Math.ceil(length(line[i-1],line[i])/1.4);
      for(let j=0;j<count;j++) {
        const a=pt(-half,j/count),b=pt(half,j/count);
        const c=pt(half,(j+1)/count),d=pt(-half,(j+1)/count);
        if(n) {
          const high=Math.max(a[2],c[2]);
          const [l,r]=a[2]>c[2] ? [d,c] : [a,b];
          const rise=high-l[2];
          face(null,0x898782,l,r,raise(r,rise),raise(l,rise));
          l[2]=r[2]=high;
          beam(raise(l,.003),raise(r,.003),.035,.009,0xafa998);
        }
        face(n?'steps':'path',n?0xccc8bd:0xbeb6a9,a,b,c,d);
        const foot=([x,z,h])=>[x,z,Math.min(h-.3,ground(x,z)-.1)];
        for(const [l,r] of [[a,d],[b,c]]) face(null,0xa19788,l,r,foot(r),foot(l));
      }
      if(first<0 || i<first || i>endRail) continue;
      for(const side of [-1,1]) {
        // The sloping brick walk enters the level landing from the west.
        if(id===rampSteps.id && side===1 && i===2)continue;
        const w=side*(half-.068),extent=i>last ? .47 : 1;
        const a=pt(w,0),b=pt(w,extent);
        const spans=(id===475648087 || (id===445173970 && i===last)) ? 2 : Math.ceil(length(a,b)/2.32);
        // Ying Lin Tang's two rails run level over the rest platforms.
        // Project the next flight's nosing line one going back onto the
        // landing. Measure each side separately at the turns.
        const next=line[i+1]?.[3];
        const lead=id===yingStair.id && !n && next
          ? Math.min(1,length(b,sections[i+1](w))/next/length(a,b)) : 0;
        const rail=t=>{
          const p=lerp(a,b,t);
          if(n) p[2]=Math.min(Math.max(a[2],b[2]),p[2]+Math.abs(a[2]-b[2])/n);
          else if(lead) p[2]+=Math.max(0,1-(1-t)/lead)*(nose[i]-b[2]);
          else p[2]=nose[i-1]+t*(nose[i]-nose[i-1]);
          return p;
        };
        const profile=n ? [0,a[2]>b[2] ? 1/n : 1-1/n,1] :
          lead>0 && lead<1 ? [0,1-lead,1] : [0,1];
        for(const h of [.45,.90]) tube(profile.map(t=>raise(rail(t),h)),h===.90?.024:.019);
        const hill=id===yingStair.id;
        if(hill && i===first) {
          // The July 2023 LandsD panorama shows the two tubes turning
          // back into each other just downhill of the first upright.
          const turn=(d,h)=>{
            const [x,z]=pt(w,-d/length(a,b));
            return [x,z,rail(0)[2]+h];
          };
          tube([[0,.9],[.16,.82],[.215,.775],[.24,.71],[.24,.44],
            [.222,.396],[.18,.373],[.13,.385],[0,.45]].map(p=>turn(...p)),.023);
          const t=-.24/length(a,b);
          walls.push([pt(w-.024,t),pt(w-.024,0),pt(w+.024,0),pt(w+.024,t)].map(p=>p.slice(0,2)));
        }
        // The posts on the hillside bracket each sloping run, with a
        // post midway between the first and last nosings. Keep the
        // intermediate post at the bend on split landings.
        const lastPost=i===endRail || (id===rampSteps.id && i===1 && side===1);
        const posts=hill ? (n ? spans+1 : Number(!line[i-1][3])) : spans+Number(lastPost);
        for(let j=0;j<posts;j++) {
          const t=hill && n ? j/spans*(1-1/n) : j/spans;
          tube([raise(lerp(a,b,t),-.06),raise(rail(t),.90)],.025);
        }
        walls.push([pt(w-.024,0),pt(w-.024,extent),pt(w+.024,extent),pt(w+.024,0)].map(p=>p.slice(0,2)));
      }
    }
  }
  for(const route of lakeStairs) flight(route);
  flight(yingStair);
  flight(rampSteps);
  flight({width:1.94,line:eastStair});
}
