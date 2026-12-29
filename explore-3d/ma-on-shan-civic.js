// Sports centre and library, 14 On Chun Street. Local east/south metres
// along Sai Sha Road, shared with the neighbouring station podiums.
import { at, local } from './ma-on-shan-centre.js';

const stone=0xb8a892, light=0xe0d1b9, granite=0x928d90;
const glass=0x3a515b, shadow=0x26313d, steel=0x566067, silver=0xd4d6d4;
const cream=0xe8dfcb, paving=0xd5ccbb;

export const civicShore=new Set([6,45]);
export const civicTown=new Set([551,557]);

function details({deck,rectangle,oval}) {
  const point=([x,z,h=0])=>at([x,z,h]);
  const face=(poly,h,tint)=>deck.face(poly.map(point),h,tint);
  const vertical=(a,b,c,d,tint)=>{
    const vec=p=>{const [x,z,y]=point(p);return {x,y,z};};
    deck.quad(vec(a),vec(b),vec(c),vec(d),tint);
  };
  const wall=(a,b,lo,hi,tint)=>deck.panel(point(a),point(b),lo,hi,tint);
  function slab(poly,lo,hi,tint,cap=tint) {
    deck.sides(poly.map(point),lo,hi,tint);
    face(poly,hi,cap);
  }
  const box=(x,z,w,d,lo,hi,tint,cap=tint,yaw=0)=>slab(rectangle(x,z,w,d,yaw),lo,hi,tint,cap);
  const disc=(x,z,r,lo,hi,tint,cap=tint)=>slab(oval(x,z,r,r,0,48),lo,hi,tint,cap);
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  function edge(poly,draw) {
    poly.forEach((a,i)=>{
      const b=poly[(i+1)%poly.length];
      draw(a,b,Math.hypot(b[0]-a[0],b[1]-a[1]),i);
    });
  }
  function glazing(a,b,lo,hi,bay=1.8) {
    const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/bay);
    for (let i=0;i<count;i++) {
      const p=mix(a,b,i/count), q=mix(a,b,(i+.94)/count), end=mix(a,b,(i+1)/count);
      wall(p,q,lo,hi-.32,i%4===0 ? 0x475763 : glass);
      wall(p,q,hi-.32,hi,shadow);
      wall(q,end,lo,hi,steel);
    }
  }
  // Doors stay closed at the limit of the exterior walking model.
  function entrance(at) {
    const part=(d,u,width,lo,hi,tint)=>wall(at(d,u-width/2),at(d,u+width/2),lo,hi,tint);
    part(.04,0,3.48,4.3,7.64,shadow);
    part(.055,0,3.48,7.25,7.62,0x82898c);
    for (const side of [-1,1]) {
      part(.065,side*.8,1.52,4.49,7.19,0x52727d);
      part(.075,side*.8,1.52,4.49,4.69,silver);
      part(.078,side*.8,1.52,5.45,5.53,cream);
      part(.078,side*1.63,.16,4.35,7.26,silver);
      part(.09,side*.045,.08,4.45,7.2,steel);
      part(.13,side*.16,.044,5.14,5.97,shadow);
      part(.15,side*.156,.032,5.16,5.96,cream);
    }
    face([at(0,-1.72),at(0,1.72),at(1.68,1.72),at(1.68,-1.72)],4.475,steel);
  }
  return {edge,slab,box,disc,face,wall,vertical,mix,glazing,oval,rectangle,entrance};
}

function library({edge,box,disc,slab,wall,glazing,oval,rectangle,entrance}) {
  // The larger of the two rings is the cantilever above the recessed
  // reading room. The glazed band wraps around between the stone courses.
  const x=-85.4, z=-194.65;
  edge(oval(x,z,14.4,14.4,0,48),(a,b)=>glazing(a,b,4,8.24,2.3));
  disc(x,z,16,8.24,8.62,steel);
  // Vary the individual tile courses without layering coincident faces.
  const band=(base,top,n)=>{
    edge(oval(x,z,16,16,0,48),(a,b,len,i)=>{
      for (let k=0;k<n;k++) {
        const h=base+(top-base)*k/n, high=h+(top-base)/n;
        for (let j=0;j<3;j++) {
          const p=a.map((v,t)=>v+(b[t]-v)*j/3);
          const q=a.map((v,t)=>v+(b[t]-v)*(j+1)/3);
          wall(p,q,h,high,[0xbfb097,0xc7b89f,0xc3b49c,0xcabb9f,0xc5b798][(i*17+k*k+3*j+k*i)%5]);
        }
      }
    });
  };
  band(8.62,11.91,3);
  disc(x,z,16,11.91,11.96,steel);
  disc(x,z,15.37,11.96,13.21,0x5c7178);
  for (let i=1;i<5;i++) disc(x,z,15.45,11.96+i*.25,12+i*.25,silver);
  disc(x,z,16,13.21,13.28,stone);
  band(13.28,18.62,5);
  disc(x,z,16,18.62,18.73,stone,light);
  disc(x,z,15.72,18.73,18.86,steel);
  disc(x,z,12.27,18.86,19,0x88837d);
  disc(x,z,9.28,19,19.27,0xa8998c);
  for (let i=0;i<48;i++) {
    const a=i*Math.PI/24, dx=Math.cos(a), dz=Math.sin(a);
    box(x+15.43*dx,z+15.43*dz,.1,.1,12,13.21,steel);
    if (i%4===0) box(x+14.45*dx,z+14.45*dz,.45,.45,4,8.24,granite);
  }
  const wing=rectangle(-86.35,-162.9,30.45,36.35,0);
  edge(wing,(a,b)=>{
    glazing(a,b,4,8.3);
    wall(a,b,8.3,9,steel);
    wall(a,b,9,13.5,stone);
    wall(a,b,13.5,14.41,shadow);
    wall(a,b,14.41,16.8,stone);
  });
  slab(wing,16.8,17.14,light,0xa6a299);
  box(-86.35,-170.39,28.15,12.12,17.14,20,granite,light);
  for (let j=0;j<4;j++) box(-96+j*6.44,-170.71,2.18,6.02,20,20.12,steel);
  box(-91.35,-181.6,6.44,1.39,4,16.8,granite);
  entrance((d,u)=>[-101.575-d,-155.6+u]);
  // Stone bookends along the west-facing entrance.
  for (const v of [-179,-161.5,-148]) box(-101.6,v,1.17,2.21,4.24,16.8,stone);
  box(-102.85,-163.4,3.4,26,8,8.32,steel,light);
  for (const v of [-183,-177,-171,-165]) {
    box(-105.05,v,2.84,4.86,4.31,4.85,0x665448);
    box(-104.56,v,.75,4.86,4.85,7.32,0x624e42);
    for (let i=-2;i<=2;i++) box(-105.12,v+i,2.34,.22,7.14,7.41,cream);
    box(-105.1,v,2.46,4.84,7.39,7.53,light);
  }
}

// Intersect the raised barrel with the measured perimeter, rather than
// extending a rectangular roof past the chamfered ends of the hall.
function cut(ring,x,side) {
  const result=[];
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length];
    if ((a[0]-x)*side>=0) result.push(a);
    if ((a[0]-x)*(b[0]-x)<0) result.push([x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])]);
  }
  return result;
}

function sportHall({edge,face,wall,vertical,glazing,slab,mix,rectangle,entrance},survey) {
  const c=Math.cos(.272), s=Math.sin(.272);
  const toAxis=([x,z])=>[(x+163)*c-(z+192)*s,(x+163)*s+(z+192)*c];
  const pt=([x,z],h=0)=>[-163+x*c+z*s,-192-x*s+z*c,h];
  const poly=cut(survey.map(local).map(toAxis),30,-1);
  const height=x=>25.2-.0045*x*x;
  const skin=(x,z)=>pt([x,z],height(x));
  edge(poly,(a,b,len)=>{
    const n=Math.ceil(len/2.5);
    for (let j=0;j<n;j++) {
      const p=mix(a,b,j/n), q=mix(a,b,(j+1)/n);
      const u=pt(p), v=pt(q);
      wall(u,v,4,5.3,steel);
      for (let k=0;k<6;k++) {
        const h=5.3+2*k;
        wall(u,v,h,h+1.955,(j+k)%3 ? granite : 0x908a8f);
        wall(u,v,h+1.955,h+2,0x6f6b73);
      }
      wall(u,v,17.3,18.1,steel);
      const left=skin(...p), right=skin(...q);
      const drop=([x,z,h])=>[x,z,h-.63];
      const post=mix(p,q,.06);
      const corner=drop(skin(...post));
      vertical(drop(left),corner,pt(post,18.1),pt(p,18.1),steel);
      vertical(corner,drop(right),pt(q,18.1),pt(post,18.1),shadow);
      wall(left,right,-.63,0,silver);
    }
  });
  for (let i=-11;i<13;i++) {
    const a=i*3.1, b=a+3.1;
    const strip=cut(cut(poly,a,1),b,-1);
    if (strip.length>2) face(strip.map(p=>skin(...p)),0,i%2 ? 0xc5c6c2 : 0xcbcece);
  }
  for (let i=-15;i<=15;i++) {
    const a=i*2, b=a+.07;
    const rib=cut(cut(poly,a,1),b,-1);
    if (rib.length>2) face(rib.map(p=>skin(...p)),.1,silver);
  }
  // Raised central monitor with a strip of dark glazing below the lip.
  const spine=cut(cut(poly,-8.1,1),8.1,-1);
  slab(spine.map(p=>pt(p)),24.84,25.79,glass);
  slab(spine.map(p=>pt(p)),25.79,26,silver,0xe1e0db);
  // Projecting entrance volume and glazed corners facing the library.
  const foyer=rectangle(33.55,-1.18,8.55,18.46,0).map(p=>pt(p));
  edge(foyer,(a,b)=>{
    glazing(a,b,4,8.36);
    wall(a,b,8.36,19.53,0x857f81);
  });
  entrance((d,u)=>pt([37.825+d,-2.3+u]));
  slab(foyer,19.53,19.98,steel,granite);
  for (let i=0;i<7;i++) {
    const a=i*2.64-10.42, b=a+2.64;
    for (let j=0;j<6;j++) {
      wall(pt([37.87,a]),pt([37.87,b-.04]),8.38+j*1.85,10.18+j*1.85,
        i===0||i===6 ? glass : 0x9e9899);
    }
  }
  slab(rectangle(39.1,-2.3,3.74,10.4,0).map(p=>pt(p)),8.02,8.26,steel,silver);
}

function square({box,slab,face,glazing,edge,wall,rectangle},town) {
  // The square extends behind the library towards the pool forecourt.
  const plaza=[[-146,-211],[-134,-222],[-117,-229],[-92,-216],
    [-83,-188],[-79,-145],[-142,-145],[-149,-171]];
  face(plaza,4.26,paving);
  for (let i=0;i<8;i++) box(-120,-210+i*8,34,.43,4.26,4.32,0x928779);
  for (let i=0;i<4;i++) box(-129+i*8,-180,.43,64,4.26,4.31,0xb19870);
  // The low annexes follow the clipped returns of the main arena.
  for (const id of civicTown) {
    const [height,ring]=town[id];
    const top=4+height;
    const poly=ring.map(local);
    edge(poly,(a,b)=>{
      wall(a,b,4,4.84,steel);
      glazing(a,b,4.84,8.16);
      wall(a,b,8.16,top-.46,granite);
    });
    slab(poly,top-.46,top,silver,0xa8a799);
  }
  const span=rectangle(-113.1,-176.49,24.3,2.72,.021);
  edge(span,(a,b)=>{
    wall(a,b,9.59,10.04,steel);
    wall(a,b,10.04,12.48,light);
    wall(a,b,12.48,12.7,granite);
  });
  face(span,9.59,shadow);
  face(span,12.7,silver);
  for (const x of [-124.1,-102.9]) {
    box(x,-176.5,1.18,2.7,4.26,9.59,0x786960);
    box(x,-176.5,1.8,2.85,9.31,9.59,cream);
  }
  // Rows of square stone seats leave the main approach open.
  for (const [x,z] of [[-116,-203],[-116,-196],[-115,-188],[-116,-163],[-116,-151]]) {
    box(x,z,1.04,3.2,4.26,4.71,0x8b7b6e);
    box(x,z,1.2,3.42,4.71,4.82,light);
  }
}

// Routes end outside the glass entrance walls. The upper connector is
// shown from the public square only. No unverified interior is implied.
export const squareRoutes=[
  [[-22.69,-143.79],[-51.55,-144.14],[-79.2,-140.5],[-113.6,-142.3]],
  [[-113.6,-142.3],[-111.3,-176.3],[-108.7,-215.4]],
  [[-111.3,-176.3],[-117,-181.5],[-121,-190.2],[-121,-201],[-124.5,-204.6]],
  [[-112.69,-155.6],[-103,-155.6]],
  [[-108.7,-215.4],[-101.5,-215.3],[-88.7,-214.9],[-53.1,-214.2],[-43.7,-212.3]],
].map(line=>line.map(p=>at(p).slice(0,2)));

export function civicSquare(api,shore,town) {
  const pieces=details(api);
  // Follow the original surveyed foundation around the recessed glazing.
  for (const id of civicShore) pieces.slab(shore[id][1].map(local),4,4.28,steel,granite);
  library(pieces);
  sportHall(pieces,shore[6][1]);
  square(pieces,town);
}
