// Library Boulevard, Lee Shau Kee side. LandsD paths 150007261 and
// 150007891 meet different floors. Coordinates in local survey metres.
import { LEE_EAST_MPD, LEE_PORCH } from '../bridge-levels.js';
import { railTube } from './library-rails.js';

export function addLibraryWest(THREE,{face,footway,kerb,hedge,barriers,westEdge,westGrade,passage}) {
  const brick=0xb98872, granite=0x7c8284, silver=0xc0c9cc;
  const plane=(north,south,w,e,h,tint,nosing=false)=>footway(north,south,s=>[[w,s,h],[e,s,h]],tint,2.2,nosing);
  // The nosing strip is part of the actual walking face.
  function tread(n,s,w,e,h) {
    plane(n,s,w,e-.035,h,granite);
    plane(n,s,e-.035,e,h,0xbfc0b9,true);
  }
  function guard(s,first,last,top,bottom) {
    const rail=(line,r)=>railTube(THREE,face,line,r,silver);
    const x0=first-.24, x1=last+.21;
    const line=[[x0,top],[first,top],[last,bottom],[x1,bottom]];
    for (let i=1;i<line.length;i++) {
      const [a,h]=line[i-1], [b,k]=line[i];
      hedge([a,s,h-2.2],[b,s,k-2.2],.17,2.36,0x727677);
      hedge([a,s,h+.16],[b,s,k+.16],.19,.04,0xadaeaa);
    }
    for (const y of [.74,.97]) rail(line.map(([x,h])=>[x,s,h+y]),.0225);
    const post=(x,h)=>rail([[x,s,h+.19],[x,s,h+.97]],.024);
    post(x0,top);
    post(x1,bottom);
    const count=Math.ceil((last-first)/1.45);
    for (let i=1;i<count;i++)
      post(first+(last-first)*i/count,top+(bottom-top)*i/count);
    barriers.push([[x0,s-.095],[x1,s-.095],[x1,s+.095],[x0,s+.095]]);
  }

  // East doors. Extend the upper landing into the opening cut by the
  // bridge passage and keep the oblique route from the crossing clear.
  const upper=LEE_EAST_MPD-12, lower=104.15-12;
  const n=1708.16, s=1712.15, pitch=.267, first=-41.78, last=first+9*pitch;
  plane(n,s,-44.05,first-pitch,upper,0xb5aa9b);
  for (let i=0;i<10;i++) {
    const x=first+i*pitch;
    tread(n,s,x-pitch,x,upper-i*(upper-lower)/10);
  }
  for (const t of [n+.055,s-.055]) guard(t,first,last,upper,lower+.13);
  hedge([-42.3,1707.45,lower-.6],[-39.53,1707.45,lower-.6],1.28,1.04,0x727677);
  hedge([-42.25,1707.45,lower+.44],[-39.6,1707.45,lower+.44],1.14,.34,0x94a541);
  barriers.push([[-42.3,1706.81],[-39.53,1706.81],[-39.53,1708.09],[-42.3,1708.09]]);
  footway(n,s,t=>[[last,t,lower],[westEdge(t),t,kerb(-28,t,-1,.088)[2]]],brick);

  // Southern apron. It slopes down along the road while the tread tops
  // stay level. Clip each slab at its meeting with the sloping pavers.
  const {north,south,divide,level,front,back,high,low}=LEE_PORCH;
  const top=level-12, x0=-42.73;
  const apron=t=>Math.max(97.05,98.25-.15*(t-1768.17))-12;
  const verge=t=>-33.46-.29*(t-1766);
  const paving=(x,t)=>[x,t,apron(t)];
  // Connect to both paths around the trees without a step across either.
  for (const [w,e] of [[-44,-42],[-42,-40],[-40,-38],[-38,-36],[-36,-33.46]]) {
    const y=kerb(-28,1766,-1,.088)[2];
    const point=(x,t)=>[x===-33.46 ? verge(t) : x,t,
      THREE.MathUtils.lerp(westGrade(x,1766,y),apron(north),(t-1766)/(north-1766))];
    footway(1766,north,t=>[point(w,t),point(e,t)],brick);
  }
  footway(north,south,t=>[paving(x0,t),paving(verge(t),t)],brick);
  plane(north,south,front,x0,top,0xa8a79f);
  for (let i=0;i<13;i++) {
    const x=x0+i*.29;
    const start=Math.max(north,1768.17+(i-5));
    tread(start,south,x,x+.29,top-i*.15);
  }
  guard(north+.07,x0+.29,x0+5*.29,top,top-.60);
  guard(south-.07,x0+.29,x0+13*.29,top,top-1.80);

  // The aerial surface here is the roof. The street photo shows a
  // broad stair left of the low bay, with a break near mid-height.
  // Approximate the shaded portion as two groups of twelve.
  const toe=-45.37, run=.30, mid=toe-11*run, upperToe=mid-1.31, crest=upperToe-11*run;
  passage(()=>{
    plane(north,south,toe,front,top,0x929494);
    plane(north,divide,back,toe,top,0x656566);
    for (const [base,y] of [[toe,top],[upperToe,top+1.8]]) {
      for (let i=0;i<12;i++) {
        const edge=base-i*run;
        const w=i<11 ? edge-run : base===toe ? upperToe : back;
        tread(divide,south,w,edge,y+.15*(i+1));
      }
      for (const t of [divide+.12,south-.12])
        guard(t,base-11*run,base,y+1.8,y+.15);
    }
  });
  // Close the recess against the cut façade. Leave the entrance and
  // intermediate stair landing completely clear.
  function panel(w,e,n,s,y,h,colour) {
    hedge([w,(n+s)/2,top+y],[e,(n+s)/2,top+y],s-n,h,colour);
  }
  function wall(w,e,n,s,h,colour) {
    panel(w,e,n,s,0,h,colour);
    barriers.push([[w,n],[e,n],[e,s],[w,s]]);
  }
  for (const [n,s,h] of [[north,divide,low],[divide,south,high]]) {
    face(0x797975,[back,n,top+h],[front,n,top+h],[front,s,top+h],[back,s,top+h]);
    wall(back,back+.08,n,s,h,0xa3a5a0);
  }
  wall(back,front,north,north+.09,low,0xababaa);
  wall(back,front,south-.09,south,high,0xcdceca);
  wall(back,toe-.1,divide-.12,divide,high,0x828688);
  panel(toe-.1,front,divide-.12,divide,low,high-low,0x828688);
  // Metal screens, glazed upper doors and the shadowed lower entrance.
  for (const [n,s,y] of [[north+.13,divide-.16,0],[divide+.33,south-.33,3.6]]) {
    panel(back+.08,back+.14,n,s,y,2.65,0x24383f);
    for (let i=0;i<=4;i++) {
      const z=n+(s-n)*i/4;
      panel(back+.14,back+.19,z-.028,z+.028,y,2.65,0x9ea5a5);
    }
    panel(back+.14,back+.19,n,s,y+2.17,.05,0xa2a4a0);
  }
  panel(front-.62,front,north,divide,low,.38,0x404957);
  for (let i=0;i<9;i++)
    panel(front-.54,front-.17,north,divide,low+.62+.25*i,.07,0x8c979d);
  for (let i=0;i<4;i++) {
    const x=upperToe-.6+i*1.97, n=north+1.6, h=top+low-.04;
    face(0xfdf2cd,[x,n,h],[x+.67,n,h],[x+.67,n+.25,h],[x,n+.25,h]);
  }
}
