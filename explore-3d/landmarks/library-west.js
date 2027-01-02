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
  const rail=(line,r)=>railTube(THREE,face,line,r,silver);
  function guard(s,first,last,top,bottom) {
    const x0=first-.24, x1=last+.21;
    const line=[[x0,top],[first,top],[last,bottom],[x1,bottom]];
    for (let i=1;i<line.length;i++) {
      const [a,h]=line[i-1], [b,k]=line[i];
      hedge([a,s,h-2.2],[b,s,k-2.2],.17,2.36,0x727677);
      hedge([a,s,h+.16],[b,s,k+.16],.19,.04,0xadaeaa);
    }
    // Return the paired handrails into one another over the cheeks.
    rail([[x0,s,top+.74],[x0-.04,s,top+.78],[x0-.04,s,top+.93],
      ...line.map(([x,h])=>[x,s,h+.97]),
      [x1+.04,s,bottom+.93],[x1+.04,s,bottom+.78],
      ...line.slice().reverse().map(([x,h])=>[x,s,h+.74])],.0225);
    function post(x,h) {
      rail([[x,s,h+.19],[x,s,h+.97]],.024);
      rail([[x,s,h+.195],[x,s,h+.235]],.061);
    }
    post(x0,top);
    post(x1,bottom);
    const count=Math.ceil((last-first)/1.45);
    for (let i=1;i<count;i++)
      post(first+(last-first)*i/count,top+(bottom-top)*i/count);
    barriers.push([[x0,s-.095],[x1,s-.095],[x1,s+.095],[x0,s+.095]]);
  }

  // The street views show two slender parallel grips above the centre
  // treads. Fit their projected height to the nosings. Tube sizes and
  // mount positions are estimates. Each flight ends before the landing.
  function divider(s,first,going,top,rise,count,height) {
    const last=first+(count-1)*going, bottom=top-(count-1)*rise;
    const w=first-.13, e=last-.08;
    const line=[[w,s,top+.03],[w,s,top+height-.05],[w+.05,s,top+height],
      [first,s,top+height],[e-.04,s,bottom+height+.12*rise/going],
      [e,s,bottom+height-.02],[e,s,bottom+.03]];
    rail(line,.021);
    const post=(x,h)=>rail([[x,s,h-.006],[x,s,h+.036]],.061);
    post(w,top);
    post(e,bottom);
    const bays=Math.ceil((last-first)/1.35);
    for (let i=1;i<bays;i++) {
      const j=Math.round(i*(count-1)/bays), x=first+j*going-.09, h=top-j*rise;
      post(x,h);
      rail([[x,s,h+.025],[x,s,h+height+.09*rise/going]],.021);
    }
    barriers.push([[w-.025,s-.04],[e+.025,s-.04],[e+.025,s+.04],[w-.025,s+.04]]);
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
  for (const t of [1709.56,1710.86]) divider(t,first,pitch,upper,.13,10,.74);
  // A low planted return follows the south cheek and turns along
  // the windows. Keep the path to the next crossing clear at S1716.
  function bed(w,e,a,b,h) {
    const t=(a+b)/2;
    hedge([w,t,lower-.62],[e,t,lower-.62],b-a,h+.62,0x949592);
    hedge([w+.05,t,lower+h],[e-.05,t,lower+h],b-a-.09,.43,0x9da835);
    barriers.push([[w,a],[e,a],[e,b],[w,b]]);
  }
  bed(-43.1,-39.03,1712.22,1712.89,.22);
  bed(-43.1,-41.86,1712.89,1714.35,.31);
  hedge([-42.3,1707.45,lower-.6],[-39.53,1707.45,lower-.6],1.28,1.04,0x727677);
  hedge([-42.25,1707.45,lower+.44],[-39.6,1707.45,lower+.44],1.14,.34,0x94a541);
  barriers.push([[-42.3,1706.81],[-39.53,1706.81],[-39.53,1708.09],[-42.3,1708.09]]);
  footway(n,s,t=>[[last,t,lower],[westEdge(t),t,kerb(-28,t,-1,.088)[2]]],brick);

  // Southern apron. It slopes down along the road while the tread tops
  // stay level. Clip each slab at its meeting with the sloping pavers.
  const {north,south,divide,level,front,back,high,low}=LEE_PORCH;
  // Half-metre CEDD profiles put the mid-height of the first
  // exposed riser at E -42.82. x0 is the back edge of its tread.
  const top=level-12, x0=-43.11;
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

  // The brick apron cuts across the flight diagonally. The three
  // internal grips shorten as the number of exposed treads falls.
  for (const [t,count] of [[1770.11,7],[1771.58,8],[1774.18,11]])
    divider(t,x0+.29,.29,top,.15,count,.8);

  // The daylight street view shows 15 edges up to the first landing.
  // Twelve more are clear above it. Allow one obscured by the landing.
  // The roof hides these flights from the surface grid.
  const toe=-44.72, run=.29, rise=.15, firstCount=15, secondCount=13;
  const mid=toe-(firstCount-1)*run, upperToe=mid-1.50;
  const crestHeight=(firstCount+secondCount)*rise;
  passage(()=>{
    plane(north,south,toe,front,top,0x929494);
    plane(north,divide,back,toe,top,0x656566);
    for (const [base,y,count,landing] of [[toe,top,firstCount,upperToe],
      [upperToe,top+firstCount*rise,secondCount,back]]) {
      const last=base-(count-1)*run, height=y+count*rise;
      for (let i=0;i<count;i++) {
        const edge=base-i*run;
        tread(divide,south,i===count-1 ? landing : edge-run,edge,y+rise*(i+1));
      }
      for (const t of [divide+.12,south-.12])
        guard(t,last,base,height,y+rise);
      for (const t of [1772.94,1774.83])
        divider(t,last,run,height,rise,count,.8);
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
  for (const [n,s,y] of [[north+.13,divide-.16,0],[divide+.33,south-.33,crestHeight]]) {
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
