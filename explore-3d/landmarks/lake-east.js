// Lake Ad Excellentiam, east bank. The 7NE22A survey identifies a single
// circular structure (B39707306970106011). The trees obscure its facade.
// Follow the 3DS footprint and half-metre surface model for the roof.
import { SCALE, surveyToScene } from './survey-building.js';
import { lakeHeight } from './lake-site.js';

const radius=7.44;
const radial=(a,r)=>[596.86+Math.cos(a)*r,2170.48+Math.sin(a)*r];
const ring=(r,count=64)=>Array.from({length:count},(_,i)=>radial(i*2*Math.PI/count,r));
export const EAST_WALLS=[ring(radius)];

// The 150007104 walk encircles the structure. The north approach through
// the garden is approximate. The measured southern links are 150006935,
// 150006847 and 150007347. Heights fitted to the local terrain in metres.
const loop=ring(8.34,48);
const north=[
  [602.5,2130.6,5.16],[603.8,2133.9,5.12],[605.4,2137.6,5.04],
  [605.1,2140.2,4.98],[602.1,2147,4.88],[598.4,2153.9,4.75],
  [596.6,2158,4.69],[...loop[34],4.67],
];
const south=[
  [...loop[18],4.67],[591.2,2178.1,4.67],[594.5,2188.4,4.95],
  [595.15,2190.45,5.29],[596.55,2194.85,7.19],
  [597.48,2195.83,7.19],[601.8,2197.3,8.96],[603.5,2197.7,9.01],
];
export const EAST_PATHS=[
  north.map(([e,s])=>[e,s]),
  loop.slice(34).concat(loop.slice(0,19)),
  loop.slice(18,35).reverse(),
  south.map(([e,s])=>[e,s]),
];

export function addLakeEast(THREE,group,getGroundY,parts) {
  const {face,post,beam}=parts;
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const raised=([e,s,h],y)=>[e,s,h+y];
  function foot([e,s,h]) {
    const ground=(getGroundY(...surveyToScene(e,s))-lakeHeight(0))/SCALE;
    return [e,s,Math.min(h-.25,ground-.12)];
  }

  // Low concrete drum, parapet and dark roof membrane. Use a few
  // subdued bands where branches obscure the facade.
  const N=64;
  function band(r,h,R,H,col,dst=null) {
    const edge=(i,r,y)=>[...radial(i*2*Math.PI/N,r),y];
    for (let i=0;i<N;i++) {
      const inside=edge(i+1,R,H);
      face(dst,col,edge(i,r,h),edge(i+1,r,h),inside,R ? edge(i,R,H) : inside);
    }
  }
  band(radius,4.12,radius,8.32,0xa29d8e);
  band(radius+.014,4.48,radius+.014,5.06,0x79786c);
  band(radius+.025,6.66,radius+.025,6.84,0x83837a);
  band(7.52,8.24,7.52,8.67,0xb8b5a8);
  band(7.52,8.67,7.31,8.67,0xd0cabb);
  band(7.31,8.67,7.31,8.43,0x8a897e);
  band(7.31,8.43,0,8.43,0x777670);
  band(7.40,4.66,9.23,4.66,0xbab2a2,'path');
  band(9.23,4.66,9.23,4.04,0x898679);

  function path(route,halfWidth,flights={}) {
    const edges=route.map(([x,z,h],i)=>{
      const a=route[i-1]||route[i], b=route[i+1]||route[i];
      const dx=b[0]-a[0], dz=b[1]-a[1], k=halfWidth/Math.hypot(dx,dz);
      return [[x+dz*k,z-dx*k,h],[x-dz*k,z+dx*k,h]];
    });
    const steel=0x37534f;
    for (let i=1;i<edges.length;i++) {
      const [a,b]=edges[i-1], [c,d]=edges[i];
      const count=flights[i]||1;
      for (let j=0;j<count;j++) {
        const l=mix(a,c,j/count),r=mix(b,d,j/count);
        const u=mix(a,c,(j+1)/count),v=mix(b,d,(j+1)/count);
        if (flights[i]) {
          const L=[l[0],l[1],u[2]],R=[r[0],r[1],v[2]];
          face(null,0x898276,l,r,R,L);
          l[2]=u[2];r[2]=v[2];
        }
        face('path',flights[i] ? 0xcebfaa : 0xc2baa9,l,r,v,u);
        for (const [p,q] of [[l,u],[r,v]]) {
          face(null,0x91897b,p,q,foot(q),foot(p));
        }
      }
      if (flights[i] || (flights[i-1] && flights[i+1])) {
        for (const [p,q] of [[a,c],[b,d]]) {
          for (const h of [.5,.96]) beam(raised(p,h),raised(q,h),.057,.057,steel);
          const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/1.65);
          for (let j=0;j<n+Number(!flights[i+2] && !flights[i+1]);j++) {
            post(raised(mix(p,q,j/n),-.05),.065,1.04,steel);
          }
        }
      }
    }
  }
  // Overlap the first section with the Crooked Bridge approach.
  path([[602.38,2130.30,5.145],...north],.9);
  // Individual risers are hidden by trees. Split the 3.67 m climb around
  // the bend with a level landing, using the measured ends of the walk.
  path(south,.87,{4:11,6:10});
}
