// Tin Ka Ping Building, east side of Library Boulevard. Southings in local
// metres. Top and bottom are landing levels in mPD. See campus-detail.md
// for the aerial, street photos and uncertainty under the hedge.
import { railTube } from './library-rails.js';

// First descending edge, risers, going, upper and lower level.
const flights = [
  [1718.04, 2, .35, 103.19, 102.87],
  [1722.64, 4, .35, 102.83, 102.11],
  [1731.31, 6, .34, 101.94, 101.04],
  [1745.44, 3, .36, 100.85, 100.37],
  [1750.14, 4, .36, 100.34,  99.78],
  [1752.92, 4, .34,  99.77,  99.21],
];
const interpolate = (a,b,t) => a + (b-a)*t;
const silver = 0xbac5cb;
const cap = 0xd3bdaa;

export function addLibraryFootway(THREE, { face, footway, kerb, hedge, trunk, leaves, barriers }) {
  // Draw and walk the same treads. The rail follows the line through the
  // *upper* edges. Starting the slope one going early loses a full rise
  // of hand clearance at each step.
  const edge = s => kerb(-17,s,1,.086);
  const levels = [];
  function section(s,h) {
    levels.push([s,h]);
  }
  function paving(from,to,a,b,stone=false) {
    // Leave the central part of the landing level under the canopy.
    // Only the outer strip descends to meet the sloping carriageway.
    const door = s => 1-THREE.MathUtils.smoothstep(Math.abs(s-1740),1.42,2.95);
    const level = s => interpolate(a,b,(s-from)/(to-from));
    const split = s => [-13.12,s,level(s)];
    footway(from,to,s => {
      const lip=edge(s);
      lip[2]=interpolate(level(s),lip[2],door(s));
      return [lip,split(s)];
    },stone ? 0xd7d1c7 : 0xb77d67);
    footway(from,to,s => {
      const width=Math.max(1.7*door(s),2-.4*(s-1708));
      return [split(s),[-10.69+width,s,level(s)]];
    },stone ? 0xd7d1c7 : 0xb77d67);
  }
  let start=1708, height=edge(start)[2];
  section(start,height);
  function landing(s,h) {
    paving(start,s,height,h);
    section(s,h);
    start=s;
    height=h;
  }
  landing(1709.5,edge(1709.5)[2]);
  for (const [first,count,going,upper,lower] of flights) {
    if (start < 1736 && first > 1740) {
      landing(1735.8,100.91-12);
      landing(1743.3,100.88-12);
    }
    const top=upper-12, bottom=lower-12;
    landing(first,top);
    for (let i=1;i<count;i++) {
      const h=interpolate(top,bottom,i/count);
      paving(first+(i-1)*going,first+i*going,h,h,true);
    }
    start=first+(count-1)*going;
    height=bottom;
    section(first+count*going,bottom);
  }
  landing(1754.7,edge(1754.7)[2]);
  landing(1758,edge(1758)[2]);

  function frontage(e,s,h=0) {
    const i=levels.findIndex(([t])=>t>=s);
    const [n,a]=levels[i-1], [m,b]=levels[i];
    return [e,s,interpolate(a,b,(s-n)/(m-n))+h];
  }
  function stations(n,s) {
    return [n,...levels.map(p=>p[0]).filter(t=>t>n && t<s),s];
  }
  const e=-10.96;
  function band(n,s,x,w,base,h,color) {
    const line=stations(n,s);
    for (let i=1;i<line.length;i++)
      hedge(frontage(x,line[i-1],base),frontage(x,line[i],base),w,h,color);
  }
  // North of the entrance the two tubes run across the entire landing.
  // South of it they meet the raised wall, with a single grip over the
  // fifth flight and plain capped masonry at the crossing.
  function rail(n,s,heights,sharedStart=false) {
    const points=stations(n,s);
    const tube=(line,r)=>railTube(THREE,face,line,r,silver);
    for (const h of heights) tube(points.map(t=>frontage(e,t,h)),.0225);
    const base=heights.length===2 ? .18 : .69;
    for (let j=0;j<points.length;j++) {
      const a=points[j], b=points[j+1] ?? a;
      const spans=Math.max(1,Math.ceil((b-a)/1.65));
      for (let k=sharedStart && !j ? 1 : 0;k<spans;k++) {
        const t=interpolate(a,b,k/spans);
        tube([frontage(e,t,base),frontage(e,t,heights.at(-1))],.024);
      }
    }
  }
  for (const [n,s,top] of [[1717.4,1734.65,.23],[1743.58,1748.4,.23],[1748.4,1754.3,.75]]) {
    barriers.push([[e-.14,n],[e+.14,n],[e+.14,s],[e-.14,s]]);
    band(n,s,e,.26,-.38,top+.32,0xebe3d9);
    band(n,s,e,.30,top-.06,.06,cap);
  }
  rail(1717.4,1734.65,[.74,.97]);
  rail(1743.58,1748.4,[.74,.97]);
  rail(1748.4,1751.92,[.97],true);

  // The small louvred lamps stand inside the rounded ends of the beds.
  function lamp(x,s) {
    const at=h=>frontage(x,s,h);
    trunk(at(.38),.055,.44,0x35383a,0);
    for (let i=0;i<3;i++) {
      trunk(at(.82+i*.065),.125,.065,0xffdf95,0);
      trunk(at(.863+i*.065),.15,.022,0x454442,0);
    }
    trunk(at(1.01),.15,.052,0x373938,0);
  }
  function planter(w,r,n,s,colour,light=false) {
    const mid=(w+r)/2;
    barriers.push([[w,n],[r,n],[r,s],[w,s]]);
    band(n+.19,s-.19,mid,r-w-.17,.402,.21,colour);
    // Round all four corners in plan. Split the long faces at the same
    // changes in slope as the adjacent stair rail.
    const outline=[];
    for (const [x,t,angle] of [[r-.19,s-.19,0],[w+.19,s-.19,1],[w+.19,n+.19,2],[r-.19,n+.19,3]]) {
      for (let i=0;i<=4;i++) {
        const a=(angle+i/4)*Math.PI/2;
        outline.push([x+.19*Math.cos(a),t+.19*Math.sin(a)]);
      }
      if (angle===1 || angle===3) {
        const inner=stations(n+.19,s-.19).slice(1,-1);
        for (const at of angle===1 ? inner.reverse() : inner) outline.push([angle===1 ? w : r,at]);
      }
    }
    for (let i=0;i<outline.length;i++) {
      const [x,t]=outline[i], [y,u]=outline[(i+1)%outline.length];
      const a=h=>frontage(x,t,h), b=h=>frontage(y,u,h);
      face(0xe6e2d6,a(-1.04),b(-1.04),b(.34),a(.34));
      face(cap,a(.34),b(.34),b(.415),a(.415));
      face(cap,a(.415),b(.415),frontage(mid,u,.415),frontage(mid,t,.415));
    }
    if (light) lamp(mid,s-.39);
  }
  for (const [n,s] of [[1713.3,1718],[1718.52,1722.6],[1723.78,1731.24],
    [1733.18,1738.35],[1742,1745.39],[1746.31,1750.06]]) {
    planter(-14.31,-13.28,n,s,0x486e32,true);
  }
  planter(-11.2,-10.4,1713.4,1717.32,0x5f7f37);
  // The narrow crowns behind the paired rails end at the entrance
  // canopy. Beyond S1735 the DSM picks up the canopy and façade.
  planter(-10.62,-9.18,1725.1,1735.35,0x425e32);
  for (const [s,top] of [[1726.2,4.2],[1729.1,3.9],[1731.5,3.6],[1734.1,4.1]]) {
    const [e,,y]=frontage(-9.9,s,0);
    trunk([e,s,y],.1,1.55,0x6b5940);
    for (const side of [-1,1]) {
      const r=(top-.84)*.42;
      const p=i=>[e+.49*leaves.getX(i),s+side*.24+.69*leaves.getZ(i),
        y+top-r-(side<0 ? .33 : 0)+r*leaves.getY(i)];
      for (let i=0;i<leaves.count;i+=3)
        face(side<0 ? 0x294931 : 0x386038,p(i),p(i+1),p(i+2));
    }
  }
}
