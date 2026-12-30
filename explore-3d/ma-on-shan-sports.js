// Ma On Shan Sports Ground. Metres parallel to the home straight, with
// the origin at the midpoint of the track (HK1980 local survey frame).
const bearing = Math.atan(.342);
const c = Math.cos(bearing), s = Math.sin(bearing);
const at = ([u,v]) => [2453.05 + u*c - v*s, 1594.7 + u*s + v*c];
const chalk = 0xfff5db, concrete = 0xd8d3c3, steel = 0x526270;

export function stadiumClear(x,z) {
  const u = (x-2453.05)*c + (z-1594.7)*s;
  const v = (z-1594.7)*c - (x-2453.05)*s;
  // Include the warm-up apron, stands, floodlight pylons and car park.
  return Math.hypot(u,Math.max(0,Math.abs(v)-42)) > 57 &&
    !(u >= -92 && u <= -32 && Math.abs(v)<79) &&
    !(u >= 46 && u <= 60 && Math.abs(v)<80) &&
    !(u >= 66 && u <= 113 && v > -52 && v < 38);
}

// The surveyed block is the canopy, not a solid apartment building.
// Retain the actual notches in its roof and carry the rear supports down
// to a two-tier bank of seats above a recessed concourse.
export function grandstand(deck,ring,roof,rectangle) {
  const box = (u,v,w,d,low,high,tint) => {
    const footprint = rectangle(u,v,w,d,0).map(at);
    deck.sides(footprint,low,high,tint);
    deck.face(footprint,high,tint);
  };
  deck.face(ring,roof,0xf4f1e6);
  deck.sides(ring,roof-.48,roof,concrete);
  deck.face(ring,roof-.48,0x958e7d);
  box(-78,2.8,9.1,112,4,8.2,steel);
  box(-76.3,2.8,12.8,112,8.2,8.65,concrete);
  for (let row=0;row<11;row++) {
    const x=-70.5-row-.9*(row>=4), y=8.65+row*.51;
    box(x,2.8,1.05,109,8.6,y+.33,0xc1c9cf);
    // Keep the stair aisles clear through both banks.
    for (let n=-3;n<=3;n++) {
      box(x+.1,2.8+15.5*n,.68,13.8,y+.33,y+.73,row%2 ? 0x4479b9 : 0x548fd0);
    }
  }
  // Lattice beams under the cantilevered canopy.
  for (let i=-6;i<=6;i++) {
    const z=2.8+i*9;
    box(-82.45,z,1.3,1.32,4,roof-.48,concrete);
    box(-71.5,z,.65,.65,4,8.3,concrete);
    box(-76,z,13.1,.27,18.6,18.88,steel);
    for (let j=0;j<8;j++) {
      const x=-82.25+j*1.55;
      const p=[...at([x,z]),j%2 ? 0 : 1.64], q=[...at([x+1.55,z]),j%2 ? 1.64 : 0];
      deck.panel(p,q,18.72,18.98,steel);
    }
  }
}

export function sportsGround({deck,rectangle,ribbon}) {
  const stripe=(u,v,w,d,y,tint=chalk) => deck.face(rectangle(u,v,w,d,0).map(at),y,tint);
  const box=(u,v,w,d,low,high,tint)=>{
    const ring=rectangle(u,v,w,d,0).map(at);
    deck.sides(ring,low,high,tint);
    deck.face(ring,high,tint);
  };
  // 400 m circuit. 36.5 m kerb radius, measured 30 cm out in lane 1.
  const half=100-Math.PI*36.8/2;
  const circuit=radius=>{
    const ends=[];
    for(const sign of [1,-1]) {
      for(let i=0;i<=28;i++) {
        const angle=Math.PI*i/28;
        ends.push(at([Math.cos(angle)*radius*sign,(half+Math.sin(angle)*radius)*sign]));
      }
    }
    return ends;
  };
  deck.face(circuit(55),4.16,concrete);
  stripe(-59,1.5,32,152,4.17,concrete);
  deck.face(circuit(48.2),4.21,0xb75b4d);
  // Sprint apron extending past the infield at both ends.
  stripe(-51.15,1.5,34.3,143,4.22,0xb75b4d);
  deck.face(circuit(46.26),4.23,0xa84840);
  deck.face(circuit(36.5),4.25,0xc8755f);
  for(let i=0;i<=8;i++) {
    const points=circuit(36.5+i*1.22);
    ribbon(deck,[...points,points[0]],-.083,.083,.30,chalk);
  }
  for (const z of [-half,half]) {
    for(const side of [-1,1]) stripe(side*41.38,z,9.76,.21,4.31);
  }
  for(let i=1;i<8;i++) {
    const r=37.11+i*1.22, theta=2*Math.PI*(r-.41-36.8)/r;
    deck.face(rectangle(r*Math.cos(theta),half+r*Math.sin(theta),1.13,.2,theta).map(at),4.31,chalk);
  }
  for(const v of [-55,55]) {
    stripe(-58,v,6,10,4.3,0xad8b62);
    stripe(-58,v,5.45,9.45,4.33,0xe3c48d);
  }
  for (const [u,v] of [[-53,-66],[51,-69],[-54,74],[51,76]]) {
    box(u,v,2.15,2.15,4,6,concrete);
    box(u,v,.87,.87,6,33,0x999ea3);
    box(u,v,.9,7.7,30.3,33.7,steel);
    for(let j=-3;j<=3;j++) for(let i=0;i<3;i++) {
      box(u-Math.sign(u)*.53,v+j,.18,.82,30.5+i,31.25+i,0xeee1bd);
    }
  }
  // The access drive occupies the east side of the surveyed lot.
  deck.face([[86.3,-49.6],[69.2,-49.6],[69.3,34.1],[99.2,34],
    [99.2,16.3],[111,16.3],[111,-12.9]].map(at),4.16,0x797e80);
  for(const x of [72.5,83.1]) {
    for(let i=0;i<=30;i++) stripe(x,-48+i*2.65,5.1,.14,4.21);
    stripe(x+Math.sign(76-x)*2.5,-8.25,.14,79.5,4.21);
  }
}

// Fit painted fields to each surveyed quadrilateral. Use its actual
// orientation and irregular corners, inset competition lines where the
// surveyed surface includes a run-off area.
export function sportCourt(deck,ring,sport,y,finish) {
  const tint=finish?.surface ?? ({pool:0x4dafa9, tennis:0x458786, soccer:0x6b984c, basketball:0xb87058,
    volleyball:0xbb795f, badminton:0x48857d, skateboard:0xb3b1a3})[sport] ?? 0xbd7360;
  deck.face(ring,y,tint);
  if (ring.length!==4) return;
  const size=({soccer:[105,68],tennis:[23.77,10.97],basketball:[28,15],
    volleyball:[18,9],badminton:[13.4,6.1],hockey:[30,18]})[sport];
  if (!size) return;
  const length=([a,b],[x,z])=>Math.hypot(x-a,z-b);
  let [a,b,c,d]=ring;
  if(length(a,b)<length(b,c)) [a,b,c,d]=[b,c,d,a];
  const run=(length(a,b)+length(c,d))/2, span=(length(b,c)+length(a,d))/2;
  const l=Math.min(run*.985,size[0])/2, w=Math.min(span*.985,size[1])/2;
  function point(u,v) {
    const p=.5+u/run, q=.5+v/span;
    return [0,1].map(i=>(a[i]*(1-p)+b[i]*p)*(1-q)+(d[i]*(1-p)+c[i]*p)*q);
  }
  const area=(x,z,width,height,h=y+.052,t=chalk)=> {
    const u=width/2,v=height/2;
    deck.face([point(x-u,z-v),point(x+u,z-v),point(x+u,z+v),point(x-u,z+v)],h,t);
  };
  const arc=(x,r,side=0,angle=Math.PI)=>{
    const steps=side ? 9 : 20;
    const p=i=>{
      const a=(side ? (i/steps-.5) : 2*i/steps)*angle;
      return [Math.cos(a)*(side || 1),Math.sin(a)];
    };
    const edge=([u,v],d)=>point(x+u*d,v*d);
    for(let i=0;i<steps;i++) {
      const m=p(i),n=p(i+1);
      deck.face([edge(m,r-.08),edge(n,r-.08),edge(n,r+.08),edge(m,r+.08)],y+.067,chalk);
    }
  };
  const goal=sport==='soccer';
  const hoops=sport==='basketball';
  const net=['tennis','badminton','volleyball'].includes(sport);
  if(hoops || net) area(0,0,l*2,w*2,y+.022,finish?.play ?? (hoops ? 0x658261 : 0x357773));
  // The recreation ground's smaller pitch is a green hard court
  // with blue insets, not a scaled copy of the neighbouring grass field.
  if(finish?.seven) {
    const disc=Array.from({length:20},(_,i)=>point(4*Math.cos(i*Math.PI/10),4*Math.sin(i*Math.PI/10)));
    deck.face(disc,y+.023,finish.play);
    for(const sign of [-1,1]) area(sign*(l-5),0,10,22,y+.023,finish.play);
    arc(0,4);
  } else if(goal || hoops) arc(0,finish && goal ? 9.15 : Math.min(w*.25,goal ? 9.15 : 1.8));
  area(0,0,.15,w*2);
  for (const sign of [-1,1]) {
    area(sign*l,0,.15,w*2);
    area(0,sign*w,l*2,.15);
    const box=(inset,halfWidth)=>{
      area(sign*(l-inset),0,.15,2*halfWidth);
      for(const side of [-1,1]) area(sign*(l-inset/2),side*halfWidth,inset,.15);
    };
    if (net) {
      const singles=w*(sport==='tennis' ? .75 : .85);
      const serve=l*(sport==='tennis' ? .539 : .30);
      if(sport!=='volleyball') {
        area(0,sign*singles,2*l,.14);
        area(sign*serve/2,0,serve,.14);
      }
      area(sign*serve,0,.14,2*(sport==='volleyball' ? w : singles));
    }
    if (goal) {
      if(finish?.seven) box(10,11);
      else if(finish) {
        box(16.5,20.16);
        box(5.5,9.16);
        arc(sign*(l-11),9.15,-sign,2*Math.acos(5.5/9.15));
        area(sign*(l-11),0,.32,.32);
      } else {
        box(l*.31,w*.593);
        box(l*.105,w*.27);
      }
      const half=finish?.seven ? 2.5 : Math.min(w*.18,3.66),h=finish ? 2.44 : Math.min(half*.67,2.44);
      const left=point(sign*l,-half),right=point(sign*l,half);
      for(const side of [-1,1]) {
        deck.panel(point(sign*l,side*half),point(sign*(l-.14),side*half),y,y+h,chalk);
      }
      deck.panel(left,right,y+h-.14,y+h,chalk);
      if(finish) {
        for(const side of [-1,1]) {
          deck.panel(point(sign*l,side*half),point(sign*(l+1.7),side*half),y,y+.13,chalk);
          deck.panel([...point(sign*l,side*half),h],point(sign*(l+1.7),side*half),y,y+.1,chalk);
        }
        deck.panel(point(sign*(l+1.7),-half),point(sign*(l+1.7),half),y,y+.13,chalk);
      }
    }
    if (hoops) {
      const key=l*.42;
      area(sign*(l-key/2),0,key,w*.65,y+.03,tint);
      box(key,w*.325);
      arc(sign*(l-key),w*.24,-sign);
      arc(sign*(l-.97),w*.9,-sign);
      if(finish) {
        const across=(u,v,low,high,t)=>deck.panel(point(sign*u,-v),point(sign*u,v),y+low,y+high,t);
        across(l+1.2,.13,0,3.35,steel);
        deck.panel(point(sign*(l+1.2),0),point(sign*(l-1.2),0),y+3.22,y+3.45,steel);
        across(l-1.2,.92,2.92,4.05,chalk);
        across(l-1.21,.31,3.1,3.54,steel);
        across(l-1.22,.26,3.15,3.49,chalk);
        for(let i=0;i<8;i++) {
          const rim=j=>point(sign*(l-1.55)+.24*Math.cos(j*Math.PI/4),.24*Math.sin(j*Math.PI/4));
          deck.panel(rim(i),rim(i+1),y+3,y+3.08,0xba4528);
        }
      }
    }
  }
  if (net) {
    const h=sport==='volleyball' ? 2.34 : sport==='tennis' ? 1 : 1.55;
    const a=point(0,-w), b=point(0,w);
    deck.panel(a,b,y+h-.1,y+h,chalk);
    for(let i=1;i<=3;i++) deck.panel(a,b,y+h-i*.2-.06,y+h-i*.2,steel);
    for(const side of [-1,1]) deck.panel(point(0,side*w),point(.16,side*w),y,y+h,steel);
  }
}
