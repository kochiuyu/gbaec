// Paving in local east / south metres and heights in mPD. Both buildings
// straddle a slope. The road, terrace and thresholds have distinct levels.
import { railTube } from './library-rails.js';
import { surveyToScene, SCALE } from './survey-building.js';

export function addCentralEntrances(THREE, {face, slab, block, wall, surfaces, barriers}) {
  const stone=0xbfb8ab, granite=0x99948b, brick=0xb98972, steel=0x9aa9ad;
  const tube=(line,r=.024)=>railTube(THREE,(...args)=>face('detail',...args),line,r,steel);
  const street=(e,s)=>surfaces.height(...surveyToScene(e,s),Infinity,'campus-roads')/SCALE+12;
  function bed(w,n,e,s,h,colour) {
    block(0x827d72,w,n,e,s,h,2.5);
    block(0xd8d1c1,w-.035,n-.035,e+.035,s+.035,h+.06,.07);
    block(colour,w+.1,n+.09,e-.1,s-.09,h+.45,.4);
    barriers.push([[w,n],[e,n],[e,s],[w,s]]);
  }

  // Some previews only include the roads on Library Boulevard.
  if (!Number.isFinite(street(-159,1696))) return;

  // Lee Shau Kee. Carry the Fung King Hey approach through the covered
  // gallery. Keep the north/south path open all the way to the next stair.
  // Close the short gap between the service drive and the footpath.
  slab('path',stone,-83.3,1724.74,-80.6,1726.66,x=>112.22-.088*(x+83.3));
  const floor=111;
  slab('path',0xd8cabc,-74.55,1729.9,-68,1733.7,floor);
  for (let e=-74;e<-68;e+=.75)
    slab('inlay',stone,e,1729.9,e+.019,1733.7,floor+.004);
  for (let s=1730.3;s<1733.7;s+=.75)
    slab('inlay',stone,-74.55,s,-68,s+.019,floor+.004);
  for (const s of [1729.9,1733.7]) {
    wall(granite,[-74.55,s,floor],[-68,s,floor],2.55);
    bed(-72.5,s<1731?s-1.15:s,-68.15,s<1731?s:s+1.15,floor+.39,0x678032);
  }
  // Planters line the transverse paths to the north and south wings.
  for (let i=0;i<4;i++) {
    const x=-104.5+5.3*i, h=114.95-.39*i;
    bed(x,1721.02,x+2.6,1722.83,h,0x55753a);
    bed(x,1728.12,x+2.6,1729.38,h-.71,0x658344);
  }

  // Leung Kau Kui, lower lane. The slope runs away from this entrance
  // towards the southern return, so keep the apron on the road bench.
  slab('path',stone,-185.2,1689.17,-181,1691.83,x=>112+.035*(x+181));
  slab('path',stone,-181,1689.17,-180,1691.83,112);
  for (const z of [1689.17,1691.83]) {
    wall(granite,[-185.2,z,111.853],[-181,z,112],3.75);
    wall(granite,[-181,z,112],[-180,z,112],3.75);
    for (const x of [-184.1,-182.1,-180.4]) tube([[x,z,111.76],[x,z,112.97]]);
    for (const h of [112.45,112.97]) tube([[-184.1,z,h],[-180.35,z,h]]);
    barriers.push([[-184.1,z-.04],[-180.35,z-.04],[-180.35,z+.04],[-184.1,z+.04]]);
  }

  // The short northern flight rises along the oblique wall. Its upper
  // pad also meets the uphill pavement at the high end of the portico.
  const point=(u,v,h)=>[-157.72+.935*u-.354*v,1654.2+.354*u+.935*v,h];
  function pad(n,s,y,z,kind) {
    const a=point(0,n,y), b=point(0,s,z), c=point(2.98,s,z), d=point(2.98,n,y);
    face(kind,stone,a,b,c,d);
    wall(granite,c,d,4.2);
  }
  pad(-1.48,1,118.95,118.95,'path');
  for (let i=0;i<3;i++) {
    const s=1+i*.31,h=118.95-i*.125;
    wall(granite,point(0,s,h),point(2.98,s,h),.125);
    pad(s,s+.31,h-.125,h-.125,'steps');
  }
  for (const [v,y] of [[-1.48,118.95],[1.93,118.575]])
    wall(granite,point(0,v,y),point(2.98,v,y),4.2);

  // CUHK 37 shows a raised forecourt with a silver guard below the
  // recessed doors. Fit the two flights to the three facade/road levels.
  const n=1693.44,s=1697.56;
  const low=115.16,mid=115.9,top=116.6;
  function flight(x,base,end) {
    const rise=(end-base)/5;
    for (let i=0;i<5;i++) {
      const a=x-.31*i, h=base+(i+1)*rise;
      slab('steps',stone,a-.31,n,a,s,h);
      slab('inlay',0xf2ebd8,a-.053,n,a,s,h+.005);
      wall(0x827f76,[a,n,h],[a,s,h],rise+.005);
    }
  }
  flight(-162.81,low,mid);
  slab('steps',stone,-165.52,n,-164.36,s,mid);
  flight(-165.52,mid,top);
  slab('steps',0xcfcabe,-169,n,-167.07,s,top);
  for (const side of [-1,1]) {
    const z=1695.5+side*2.06;
    const edge=z+side*.13;
    const rail=[[-162.53,low],[-162.81,low+.148],[-164.05,mid],[-165.21,mid],
      [-165.52,mid+.14],[-166.76,top],[-168.46,top]];
    for (const [x,h] of rail) tube([[x,edge,h+.05],[x,edge,h+.96]],.027);
    for (const y of [.55,.96]) tube(rail.map(([x,h])=>[x,edge,h+y]));
    for (let i=1;i<rail.length;i++) {
      const [a,h]=rail[i-1],[b,k]=rail[i];
      const at=(x)=>h+.13+(k-h)*(x-a)/(b-a);
      slab('detail',stone,b,edge-.15,a,edge+.15,at);
      for (const v of [edge-.15,edge+.15]) wall(granite,[a,v,at(a)],[b,v,at(b)],6.1);
    }
    barriers.push([[-168.46,edge-.15],[-162.53,edge-.15],[-162.53,edge+.15],[-168.46,edge+.15]]);
    const [a,b]=side<0 ? [1689.95,n] : [s,1701.05];
    slab('path',stone,-169,a,-164.36,b,mid);
    wall(granite,[-164.36,a,mid],[-164.36,b,mid],5);
    for (const y of [.4,.68,.96]) tube([[-164.43,a,mid+y],[-164.43,b,mid+y]]);
    for (let i=0;i<=3;i++) {
      const t=a+(b-a)*i/3;
      tube([[-164.43,t,mid],[-164.43,t,mid+.96]],.03);
    }
    barriers.push([[-164.5,a],[-164.34,a],[-164.34,b],[-164.5,b]]);
    bed(-168.88,a+.13,-167.45,b-.13,mid+.34,0x637e34);
  }

  // Join the west edge of the bend without spanning it with a generic
  // path. Sample the actual asphalt as both arms share this junction.
  const p=z=>[-161.04,z,street(-159,z)+.026];
  // Follow the street on the outer edge only. A full crossfall at the
  // first nosing would bury its north end beneath the sloping pavement.
  for (const [start,end,w] of [[1689.95,n,-164.36],[n,s,-162.81],[s,1701.05,-164.36]]) {
    const at=z=>low+.11*Math.max(0,n-z)-.1*Math.max(0,z-s);
    for (let i=0;i<9;i++) {
      const a=start+(end-start)*i/9,b=start+(end-start)*(i+1)/9;
      face('path',brick,[w,a,at(a)],[w,b,at(b)],p(b),p(a));
    }
    for (const z of [start,end]) if (z!==n && z!==s) {
      wall(granite,[-169,z,mid],[w,z,mid],5.7);
      wall(granite,[w,z,at(z)],p(z),5.7);
    }
  }
}
