// Marine Square and the amphitheatre in Ma On Shan Park. The paved
// arcs share a centre at the seawall, 3.15 degrees off the north axis.
import garden from './data/ma-on-shan-park.json' with {type:'json'};

const white=0xf6f3e9, stone=0xc8cac4, terra=0xac5947, teal=0x5b9cae;
const rail=0x48545d, grass=0x779846, blue=0x55a6d9, sky=0x95ccec;
const low=4.44, high=8.34;
const at=(t,r,h=0)=>[2756.8+Math.sin(t-.055)*r,785.5+Math.cos(t-.055)*r,h];
const walk=(a,b,h,k=h)=>[[a.slice(0,2),b.slice(0,2)],h,k];
const stairFoot=[2753.5,844.7];
const crest=at(0,48.4);
const middle=at(0,29.7);

// The four curved ramps alternate direction around two short flights.
// Both choices at each landing meet the next at the same height.
function climb(side,start,base) {
  const line=[];
  for(let i=0;i<=18;i++) {
    const t=side*.32*Math.min(i,18-i,8)/8;
    const radius=start+1.25*Math.min(2,Math.max(0,i-8));
    line.push(at(t,radius,base+i/18));
  }
  return line;
}
const paths=[-1,1].flatMap(side=>[climb(side,35.75,4.94),climb(side,40.75,6.84)]);
const stairs=[
  [stairFoot,crest,low,high,24,1.56],
  [at(0,33.2),at(0,35.75),low,4.94,3,1.12],
  [at(0,38.25),at(0,40.75),5.94,6.84,6,1.12],
  [at(0,43.25),at(0,45.6),7.84,high,3,1.12],
];
export const terraceWalks=[
  ...stairs.map(([a,b,h,k])=>walk(a,b,h,k)),
  ...paths.flatMap(line=>line.slice(1).map((b,i)=>walk(line[i],b,line[i][2],b[2]))),
  walk(middle,at(0,33.2),low),walk(at(0,45.6),crest,high),
  walk(middle,at(0,22.4),low),
];

function builders({deck,walks,oval,rectangle,offset}) {
  function slab(r,y,h,c,cap=c) {
    deck.sides(r,y,y+h,c);
    deck.face(r,y+h,cap);
  }
  const cylinder=(x,z,r,y,h,c)=>slab(oval(x,z,r,r,0,12),y,h,c);
  const box=(x,z,w,d,y,h,c,a=0)=>slab(rectangle(x,z,w,d,a),y,h,c);
  function strip(a,b,half,visible,paint=terra) {
    const a0=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const point=([x,z,h],v)=>[x-v*Math.sin(a0),z+v*Math.cos(a0),h];
    const ring=[point(a,-half),point(a,half),point(b,half),point(b,-half)];
    if(visible) deck.face(ring,0,paint);
    walks.push(ring);
  }
  // Concentric wedges, with independent risers at the two ends.
  function arc(t,u,r,s,y,h,c,cap=c,n=16) {
    for(let i=0;i<n;i++) {
      const a=t+(u-t)*i/n,b=t+(u-t)*(i+1)/n;
      const p=[at(a,r),at(a,s),at(b,s),at(b,r)];
      if(h>y) deck.sides(p,y,h,c);
      deck.face(p,h,cap);
    }
  }
  return {deck,slab,cylinder,box,strip,arc,oval,offset,walks};
}

function amphitheatre({deck,box,arc,strip,offset,walks}) {
  // Lands Department returns 262487 and 130427 flank the raised walk.
  for(const [side,y] of [[-1,9.34],[1,9.74]]) {
    const a=side*.345,b=side*.63;
    arc(a,b,34,48.35,4.02,y,white,terra,9);
    arc(a,b,34,34.27,y,y+.85,white,stone,9);
    arc(a,b,47.98,48.35,y,y+.85,white,stone,9);
    arc(a,side*.354,34,48,y,y+.72,white,stone,1);
    for(let i=0;i<5;i++) {
      const [x,z]=at(a-side*.001,35.5+i*1.58);
      box(x,z,.12,.68,7.19,.42,rail,.055-a);
    }
    const t=side*.515,[x,z]=at(t,43.4);
    box(x,z,2.3,3.5,y,.36,white,.055-t);
    box(x,z,1.87,3.1,y+.36,.035,rail,.055-t);
    arc(side*.043,a,44.42,48.38,4.04,high,white,terra,12);
    for(const r of [44.56,48.22]) {
      arc(side*.043,a,r-.15,r+.15,high,high+.18,white,stone);
      arc(side*.043,a,r-.17,r+.17,high+.86,high+1.06,white);
      for(let i=0;i<35;i++) {
        const [e,s]=at(side*(.044+i*.00879),r);
        box(e,s,.15,.15,high+.18,.68,white);
      }
    }
    // Narrow planting between the curved walks. Interrupt the wall
    // at the outside U-turns and leave all centre landings clear.
    for(const [radius,end,y,color] of [[34.47,.344,5.89,grass],[37,.287,6.68,0x813c32],
        [39.5,.344,7.46,0x72913c],[42,.287,8.46,0x853f34]]) {
      arc(side*.036,side*end,radius-.48,radius+.48,4.38,y,white,stone);
      arc(side*.038,side*(end-.002),radius-.36,radius+.36,y,y+.29,color);
    }
  }
  arc(-.044,.044,45.6,48.4,4.02,high,white,terra,3);
  strip([...middle.slice(0,2),low],at(0,33.2,low),1.12,false);
  strip(at(0,45.6,high),at(0,48.4,high),1.12,false);
  for(const path of paths) {
    const edge=d=>offset(path,d).map(([x,z],i)=>[x,z,path[i][2]]);
    const left=edge(-.83),right=edge(.83);
    for(let j=1;j<path.length;j++) {
      const ring=[left[j-1],left[j],right[j],right[j-1]];
      deck.face(ring,0,terra);
      walks.push(ring);
      for(const r of [left,right])deck.panel(r[j-1],r[j],-4,0,white);
    }
  }
  for(const [p,q,y,h,n,w] of stairs) {
    const yaw=Math.atan2(q[1]-p[1],q[0]-p[0]);
    const len=Math.hypot(q[1]-p[1],q[0]-p[0]);
    const point=(t,v)=>[p[0]+t*(q[0]-p[0])-v*Math.sin(yaw),p[1]+t*(q[1]-p[1])+v*Math.cos(yaw)];
    for(let i=1;i<=n;i++) {
      const k=y+(h-y)*i/n;
      box(...point((i-.5)/n,0),len/n+.01,w*2,4.3,k-4.3,terra,yaw);
      box(...point((i-.91)/n,0),.065,w*2,k,.012,stone,yaw);
    }
    strip([...p.slice(0,2),y],[...q.slice(0,2),h],w,false);
    if(n>8) for(const v of [w,-w]) {
      const a=[...point(0,v),y],b=[...point(1,v),h];
      deck.panel(a,b,-.23,.83,white);
      deck.panel(a,b,.83,.91,rail);
    }
  }
}

// The open colonnade follows covered way 554493919. Keep clear
// sightlines through the centre doorway to the lawn stairs.
function gallery({cylinder,box,arc}) {
  arc(-.815,.815,26.4,33.18,4.2,4.431,terra,terra,46);
  arc(-.815,.815,26.4,33.18,8.57,8.95,white,0xa3aaa7,46);
  for(const r of [26.56,29.7,33.02]) arc(-.815,.815,r-.11,r+.11,8.95,9,white,stone,46);
  for(let i=-8;i<=8;i++) {
    const t=i*.095;
    arc(t-.004,t+.004,26.4,33.18,8.95,9.02,white,stone,1);
    if(!i) continue;
    for(const r of [26.99,32.48]) {
      const [e,s]=at(t,r);
      cylinder(e,s,.39,4.44,.36,stone);
      cylinder(e,s,.29,4.8,3.42,white);
      cylinder(e,s,.42,8.22,.35,white);
    }
    if(i%2 && Math.abs(i)<7) {
      const [x,z]=at(t,31.67),a=.055-t;
      box(x,z,1.87,.49,4.85,.12,rail,a);
      const pt=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)];
      for(const d of [-.71,.71]) {
        box(...pt(d,0),.12,.41,4.43,.42,rail,a);
        box(...pt(d,.21),.08,.08,4.96,.49,rail,a);
      }
      for(let j=0;j<3;j++) box(...pt(0,.24),1.87,.06,5.06+j*.13,.089,0x765542,a);
    }
  }
  for(const side of [-1,1]) {
    const t=side*.78,a=Math.PI/2+.055-t;
    const [x,z]=at(t,38.72);
    box(x,z,11.7,4.1,8.56,.37,white,a);
    box(x,z,11.7,3.7,8.93,.05,0xbfc2bb,a);
    for(const u of [35,39,43.5])for(const v of [-1.66,1.66]) {
      const [x,z]=at(t,u);
      cylinder(x-v*Math.sin(a),z+v*Math.cos(a),.25,4.33,4.23,white);
    }
  }
}

function planting({deck,oval,slab,cylinder}) {
  // Evergreen tiers on the lawn between the stays. Leave the
  // seaward walk beneath the colonnade and the plaza landing open.
  const e=2753.1,z=798.2;
  slab(oval(e,z,7.2,6.3,.14,28),4.44,.13,grass);
  cylinder(e,z,.24,4.57,5.76,0x70503c);
  for(let layer=0;layer<8;layer++) {
    const r=2-layer*.207, y=5.61+layer*.635;
    const skirt=oval(e,z,r,r,layer*.87,10);
    for(let j=0;j<skirt.length;j++) {
      deck.slope(skirt[j],skirt[(j+1)%skirt.length],[e,z],y,y+1.44,
        [0x284c3b,0x36614a,0x426a4a][(layer+j)%3]);
    }
  }
  // Trimmed beds around each mast, based on the LCSD ground photos.
  for(const [x,s,r,t] of [[2745,799,4.87,3.62],[2756,791,4.42,2.94],[2764,801,4.95,3.42]]) {
    slab(oval(x,s,r,t,.08,20),4.44,.17,grass);
    for(let i=0;i<18;i++) {
      const a=Math.PI*i/9,b=x+(r-1)*Math.cos(a),c=s+(t-.8)*Math.sin(a);
      const tint=[0x648636,0x577836,0x4a703c,0x5e8231][i%4];
      const rad=.88+.093*Math.sin(2*i);
      slab(oval(b,c,rad,rad*.91,a,8),4.61,.59,tint);
      slab(oval(b,c,rad*.84,rad*.79,a,8),5.2,.17+.09*Math.sin(i),tint,0x729743);
    }
  }
  for(const side of [-1,1]) {
    const x=2755+side*17,s=798+side*2;
    cylinder(x,s,.19,4.43,4.14,0x856744);
    for(const [dx,dz,y,r] of [[0,0,7.96,2.27],[1.04,-.5,7.55,1.72],[-.7,.89,7.3,1.94]]) {
      const loop=oval(x+dx,s+dz,r,r,.54*y,9);
      for(let i=0;i<loop.length;i++) {
        const a=loop[i],b=loop[(i+1)%loop.length];
        deck.slope(a,b,[x+dx,s+dz],y,y+2.38,i%2?0x497734:0x598b45);
        deck.slope(a,b,[x+dx,s+dz],y,y-1.59,0x3a672e);
      }
    }
  }
}

function rigging({deck,oval,strip}) {
  const plaza=garden.areas['554493917'];
  deck.face(plaza,4.43,0x82c0dc);
  strip(at(0,29.7,low),at(0,22.4,low),1.2,true,0x80b7ca);
  // Circular collars, tapered bases and suspended steel cables.
  const poles=[[2745,799,-3.4,1.6,8.6],[2756,791,0,0,12.4],[2764,801,3.3,1.6,8.6]];
  const knots=[];
  for(const [e,s,u,v,h] of poles) {
    function pole(t,r) {
      return oval(e+t*u,s+t*v,r,r,0,14).map(([x,z])=>[x,z,4.57+t*h]);
    }
    function piece(t,b,r,R,color) {
      const p=pole(t,r),q=pole(b,R);
      for(let j=0;j<p.length;j++) {
        const k=(j+1)%p.length;
        deck.quad(...[p[j],p[k],q[k],q[j]].map(([x,z,y])=>({x,y,z})),color);
      }
      deck.face(q,0,color);
    }
    piece(0,.09,.88,.61,white);
    piece(.09,.78,.39,.28,blue);
    piece(.765,.794,1.03,.98,sky);
    piece(.794,1,.235,.16,blue);
    knots.push([e+.74*u,s+.74*v,4.57+.74*h]);
  }
  for(const k of [0,2])for(const sag of [1.26,2.89]) {
    const point=t=>knots[k].map((x,i)=>x*(1-t)+t*knots[1][i]-(i===2?4*sag*t*(1-t):0));
    for(let i=0;i<16;i++) deck.panel(point(i/16),point((i+1)/16),0,.067,rail);
  }
}

export function marineSquare(api) {
  const parts=builders(api);
  amphitheatre(parts);
  gallery(parts);
  planting(parts);
  rigging(parts);
}
