// The covered crossing at Tai Po Centre spans Tai Po Tai Wo Road and
// Lam Tsuen River. Positions are in survey metres. See TOLO.md.
// Hold the local deck datum. LandsD's three lift rises differ by up to
// 1.35 m. Do not use the flat town mesh as a landing inside the shafts.
const top=10.3;
const clamp=t=>Math.max(0,Math.min(1,t));
const lifts=[
  [-3594.6,-1779.4,-1,6,15.6],
  // Set the shaft against the south edge of the riverside pavement.
  [-3595.1,-1736.8,1,4.65,15.6],
  [-3595.7,-1674.1,-1,5.12,16.3],
].map(([e,s,out,lower,cap])=>{
  const stops=[{name:'Street level',h:lower},{name:'Footbridge',h:top}];
  for (const stop of stops) {
    stop.title='Footbridge lift';
    stop.arrival={e,s,h:stop.h,de:stop.h===top ? -1 : out,ds:0,pitch:-.12};
    stop.targets=stops.filter(other=>other!==stop);
  }
  return {e,s,out,lower,cap,stops};
});

// Tie the lift doors and stair feet into their respective bank walks,
// tapering onto the town mesh outside the measured landings.
export function centrePavement(e,s) {
  const i=s<-1760?0:s<-1700?1:2;
  const fade=(d,r,run)=>clamp(1-(Math.abs(d)-r)/run);
  const weight=i===0 ? fade(e+3599.25,6.45,12)
    : i===1 ? fade(e+3595.1,5,8)
    : fade(e+3592,5.5,11)*fade(s+1669.3,7.5,4.8);
  return 4.12+(lifts[i].lower-4.12)*weight;
}

// Exposed roof profile in CEDD 7NW9B. The visible canopy and the
// selection ray must agree even when the camera looks along the roof.
export function centreRoof(s) {
  return 13.84+.61*clamp((s+1787)/65)-.18*clamp((s+1687)/23);
}

export function centreLift(e,s,h) {
  if (e < -3597 || e > -3593) return;
  for (const lift of lifts) {
    if (Math.hypot(e-lift.e,s-lift.s)<1.04) return lift.stops.find(stop=>Math.abs(stop.h-h)<.18);
  }
}

// A returning flight descends on the opposite side of a level landing.
// Keep the full tread width at each turn, with openings in the main rails.
const stairs=[
  [[-3599.5,-1775.1],[-3616,-1775],[-3616,-1779.6],[-3603.9,-1779.7]],
  [[-3599.9,-1742.4],[-3615.7,-1742.2],[-3615.7,-1736.6],[-3597.9,-1736.6]],
  [[-3601,-1670.3],[-3589,-1670.3],[-3584.8,-1666],[-3588.3,-1662.2]],
];
const north=[-3599.4,-1789.1], south=[-3601.1,-1664.4];
const axis=z=>north[0]+(south[0]-north[0])*(z-north[1])/(south[1]-north[1]);
const cream=0xf4eddd, stone=0xd9cbb0, edge=0xafa695, steel=0x303c42, windowBlue=0x69929c;

export function centreCrossing(deck,{beam,slab,strip,indexPath,rectangle,landing,approach,guard}) {
  const box=(x,z,w,d,base,h,c)=>slab(deck,rectangle(x,z,w,d,0),base,base+h,c);
  const tube=(a,b,y,w,c)=>beam([a[0],y,a[1]],[b[0],y,b[1]],w,c);
  const post=(x,z,base,h,w,c)=>beam([x,base,z],[x,base+h,z],w,c);
  const link=(line,r,y)=>y==null ? approach(line,r,centrePavement,stone)
    : strip(deck,line,-r,r,()=>y,stone,true);
  const r=1.13;
  // Use the same foot line for pickets, cap and Ground view. Cap each
  // section separately so it can follow a change of pitch on the pad.
  function balustrade(a,b) {
    const [x,z,h]=a, [e,s,k]=b, n=Math.ceil(Math.hypot(e-x,s-z)/.22);
    guard(a,b);
    for(const y of [.13,1.08]) beam([x,h+y,z],[e,k+y,s],.082,steel);
    for(let j=0;j<n;j++) {
      const t=j/n;
      post(x+(e-x)*t,z+(s-z)*t,h+(k-h)*t,1.08,.037,steel);
    }
  }
  // Trim the two flights to the common inside corner. The landing is
  // level all the way to the outer corner, even on the oblique return.
  function turn(a,b,c,h) {
    const unit=(p,q)=>{
      const x=q[0]-p[0], z=q[1]-p[1], len=Math.hypot(x,z);
      return [x/len,z/len];
    };
    const [u,v]=unit(a,b), [x,z]=unit(b,c);
    const cross=u*z-v*x, d=r*Math.abs(cross)/(1+u*x+v*z), side=Math.sign(cross)*r;
    const entry=[b[0]-d*u,b[1]-d*v], exit=[b[0]+d*x,b[1]+d*z];
    const inner=[entry[0]-v*side,entry[1]+u*side,h];
    const left=[entry[0]+v*side,entry[1]-u*side,h];
    const outer=[2*b[0]-inner[0],2*b[1]-inner[1],h];
    const right=[exit[0]+z*side,exit[1]-x*side,h];
    const pad=[inner,left,outer,right];
    slab(deck,pad,-.35,0,stone,edge);
    indexPath(pad,false);
    slab(deck,pad,3.04,3.27,cream,edge);
    deck.face(pad,3.025,cream);
    balustrade(left,outer);
    balustrade(outer,right);
    post(outer[0],outer[1],h,3.08,.11,0xb04c37);
    post(...b,3.92,h-4.19,.48,edge);
    return {entry,exit};
  }
  function run(a,b,y1,y2) {
    const steps=Math.ceil((y1-y2)/.166);
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    const p=(t,u,h)=>[a[0]+dx*t-u*dz/len,a[1]+dz*t+u*dx/len,h];
    const span=(t,u,w,h,k)=>[p(t,-w,h),p(t,w,h),p(u,w,k),p(u,-w,k)];
    const girder=(side,y,w,c,t=0,u=1)=> {
      const [x,z,h]=p(t,side,y1+(y2-y1)*t+y),[e,s,k]=p(u,side,y1+(y2-y1)*u+y);
      beam([x,h,z],[e,k,s],w,c);
    };
    const n=steps||1;
    for(let i=0;i<n;i++) {
      const h=y1+(y2-y1)*i/n, t=i/n, u=(i+1)/n;
      const tile=span(t,u,r,h,h);
      slab(deck,tile,-.31,0,stone,edge);
      indexPath(tile,true,steps>0);
      if(steps) deck.face(span(u-.055/len,u,r,h,h),.012,cream);
    }
    const roof=span(0,1,r+.21,y1,y2);
    slab(deck,roof,3.04,3.27,cream,edge);
    deck.face(roof,3.025,cream);
    for(const side of [-r,r]) {
      balustrade(p(0,side,y1),p(1,side,y2));
      girder(side,3.03,.18,cream);
      const count=Math.ceil(len/2.7);
      for(let j=0;j<=count;j++) {
        const t=j/count;
        const [x,z,h]=p(t,side,y1+(y2-y1)*t);
        post(x,z,h,3.08,.11,0xb04c37);
      }
    }
  }
  // Main deck and portals. Keep the roof continuous at every stair fork.
  const mid=(north[1]+south[1])/2;
  const rect=rectangle(axis(mid),mid,south[1]-north[1],5.2,Math.atan2(south[1]-north[1],south[0]-north[0]));
  slab(deck,rect,top-.68,top,stone,edge);
  link([north,south],2.36,top);
  const joints=[north[1]-.2,-1787,-1722,-1687,south[1]+.2];
  for(let i=1;i<joints.length;i++) {
    const a=joints[i-1],b=joints[i];
    const p=(s,d,h=0)=>[axis(s)+d,s,centreRoof(s)+h];
    const roof=[p(a,-2.9),p(a,2.9),p(b,2.9),p(b,-2.9)];
    slab(deck,roof,-.49,0,cream,edge);
    deck.face(roof,-.49,cream);
    for(const d of [-2.49,2.49]) {
      beam([axis(a)+d,centreRoof(a)-.51,a],[axis(b)+d,centreRoof(b)-.51,b],.23,cream);
    }
  }
  for(let s=north[1]+3;s<south[1];s+=4.6) {
    tube([axis(s)-1.6,s],[axis(s)-.23,s],centreRoof(s)-.56,.1,0xfff9ef);
  }
  for(const side of [-1,1]) {
    const exits=side===-1?[-1775.1,-1742.4]:[...lifts.map(l=>l.s),-1670.3];
    const portal=z=>[axis(z)+side*2.49,z];
    let start=north[1];
    for(const end of [...exits.map(z=>z-1.31),south[1]]) {
      if(end>start) {
        const n=Math.ceil((end-start)/4.6);
        for(let i=0;i<=n;i++) {
          const s=start+(end-start)*i/n;
          post(...portal(s),top,centreRoof(s)-top-.43,.17,0xb04c37);
        }
        for(let s=start+.28;s<end-.15;s+=.28) post(...portal(s),top,1.1,.034,steel);
        guard([...portal(start),top],[...portal(end),top]);
        for(const y of [.14,1.1]) tube(portal(start),portal(end),top+y,.1,steel);
      }
      start=end+2.62;
    }
  }
  for(const z of [-1787,-1747,-1667]) post(axis(z),z,-.3,top-.37,1.32,edge);
  for(const z of [-1722,-1697]) {
    for(const d of [-2.7,2.7]) post(axis(z)+d,z,-.3,centreRoof(z)-.5,.66,cream);
    box(axis(z),z,6.42,1.18,top-1.31,.66,cream);
    box(axis(z),z,6.42,.77,centreRoof(z)-.85,.46,cream);
  }
  tube([axis(south[1])-2.49,south[1]],[axis(south[1])+2.49,south[1]],top+1.1,.11,steel);

  for(const [e,s] of [stairs[0][3],stairs[1][3]]) {
    link([[e,s],[e,s<-1750?-1784.5:-1739.3]],1.17);
  }
  link([[-3588.3,-1662.2],[-3591,-1661],[-3599,-1661],[-3601.1,-1657.2]],1.07);
  link([[-3591,-1661],[-3584.3,-1660.3]],1.06);
  // Three exits. The inner stair on the south bank turns through 45
  // degrees midway down. A level pad covers each change in direction.
  stairs.forEach(([a,b,c,d],i)=>{
    const h=[8.28,8.01,8.44][i], side=i===2?1:-1;
    const pavement=lifts[i].lower;
    const start=[axis(a[1])+side*2.5,a[1]];
    link([a,start],1.16,top);
    const bend=i===2?6.75:h;
    const first=turn(start,b,c,h), second=turn(b,c,d,bend);
    run(start,first.entry,top,h);
    run(first.exit,second.entry,h,bend);
    // Set the last riser back from the street so the walker can
    // turn onto the bank without having to cross a post or side rail.
    const len=Math.hypot(c[0]-d[0],c[1]-d[1]);
    const end=d.map((x,j)=>x+(c[j]-x)*1.06/len);
    if(i===1) {
      const foot=[-3604.83,-1736.6];
      run(second.exit,foot,bend,6);
      run(foot,end,6,pavement);
    } else run(second.exit,end,bend,pavement);
    const square=rectangle(...d,2.26,2.26,Math.atan2(d[1]-c[1],d[0]-c[0]));
    slab(deck,square,pavement-.35,pavement-.01,stone,edge);
    landing(square,pavement);
  });
  for(const {e,s,out,lower,cap} of lifts) {
    // Recess the cabin walls beyond the standing area. The middle
    // ground-floor door faces east, the other doors face west.
    link([[axis(s),s],[e,s]],1.03,top);
    const door=[e+out*2.4,s];
    link([[e,s],door],1.03);
    link([door,[e+out*3.6,s],out===1?[-3588.9,-1739.3]:[e+out*4,s]],1.03);
    for(const sign of [-1,1]) {
      box(e,s+sign*1.25,2.74,.17,4,cap-4.2,windowBlue);
      for(const end of [-1,1]) post(e+end*1.27,s+sign*1.23,4,cap-4.16,.2,cream);
    }
    box(e-out*1.29,s,.12,2.5,lower,2.73,steel);
    box(e+1.29,s,.12,2.5,top,2.83,steel);
    box(e,s,2.68,2.62,lower+2.73,top-lower-2.76,windowBlue);
    box(e,s,3,2.95,top+2.8,cap-top-3,cream);
    box(e,s,2.81,2.74,cap-.2,.2,edge);
    for(const y of [lower,top]) {
      box(e,s,2.54,2.47,y-.14,.13,edge);
      landing(rectangle(e,s,2.22,2.24,0),y);
    }
  }
}
