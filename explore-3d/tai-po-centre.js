// The covered crossing at Tai Po Centre spans Tai Po Tai Wo Road and
// Lam Tsuen River. Positions are in survey metres. See TOLO.md.
// Hold the local deck datum. LandsD's three lift rises differ by up to
// 1.35 m. Do not use the flat town mesh as a landing inside the shafts.
const top=10.3;
const clamp=t=>Math.max(0,Math.min(1,t));
const lifts=[
  [-3594.6,-1779.4,6,15.6],
  // Set the shaft against the south edge of the riverside pavement.
  [-3595.1,-1736.8,4.65,15.6],
  [-3595.7,-1674.1,5.12,16.3],
].map(([e,s,lower,cap])=>{
  const stops=[{name:'Street level',h:lower},{name:'Footbridge',h:top}];
  for (const stop of stops) {
    stop.title='Footbridge lift';
    stop.arrival={e,s,h:stop.h,de:-1,ds:0,pitch:-.12};
    stop.targets=stops.filter(other=>other!==stop);
  }
  return {e,s,lower,cap,stops};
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
  [[-3599.5,-1775.26],[-3615.77,-1775.26],[-3615.77,-1779.41],[-3603.9,-1779.41]],
  [[-3599.9,-1741.7],[-3615.77,-1741.7],[-3615.77,-1737.25],[-3597.9,-1737.25]],
  [[-3601,-1670.3],[-3590,-1670.3],[-3584.8,-1666],[-3588.3,-1662.2]],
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
  const silver=0xbdc5c6, westWidth=1.48, southWidth=1.27;
  // Use the same foot line for pickets, cap and Ground view. Cap each
  // section separately so it can follow a change of pitch on the pad.
  function balustrade(a,b,insetA,insetB) {
    const [x,z,h]=a, [e,s,k]=b, bays=Math.ceil(Math.hypot(e-x,s-z)/1.68);
    guard(insetA,insetB);
    for(const y of [.12,1.12]) beam([x,h+y,z],[e,k+y,s],.074,steel);
    const tube=p=>[p[0],p[2]+.89,p[1]];
    beam(tube(insetA),tube(insetB),.056,silver);
    for(let j=0;j<=bays*11;j++) {
      const t=j/(bays*11), support=j%11===0;
      const p=[x+(e-x)*t,z+(s-z)*t,h+(k-h)*t];
      post(...p,1.12,support?.073:.026,steel);
      if(support) beam(tube(p),tube(insetA.map((v,i)=>v+t*(insetB[i]-v))),.04,silver);
    }
  }
  // Trim the two flights to the common inside corner. The landing is
  // level all the way to the outer corner, even on the oblique return.
  function turn(a,b,c,h,r) {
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
    // Offset the handhold towards the walker, mitring the outside
    // corner and closing the small joint between the two inside tubes.
    const f=.115/r, move=(p,q)=>[p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1]),h];
    const l=move(left,entry), t=move(outer,b), end=move(right,exit);
    balustrade(left,outer,l,t);
    balustrade(outer,right,t,end);
    tube(move(inner,entry),move(inner,exit),h+.89,.057,silver);
    if(r===westWidth) {
      // The pier stands against the end fascia, clear of the turning pad.
      box(outer[0]-.2,outer[1],.48,.55,3.9,h-.63,cream);
      guard(outer,t,.31);
    } else {
      post(outer[0],outer[1],h,3.08,.18,cream);
      post(...b,3.92,h-4.19,.48,edge);
    }
    return {entry,exit};
  }
  function run(a,b,y1,y2,r,risers=12) {
    const steps=y1===y2?0:risers;
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    const p=(t,u,h)=>[a[0]+dx*t-u*dz/len,a[1]+dz*t+u*dx/len,h];
    const span=(t,u,w,h,k)=>[p(t,-w,h),p(t,w,h),p(u,w,k),p(u,-w,k)];
    const girder=(side,y,w,c)=> {
      const [x,z,h]=p(0,side,y1+y),[e,s,k]=p(1,side,y2+y);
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
      const inside=side-Math.sign(side)*.115;
      balustrade(p(0,side,y1),p(1,side,y2),p(0,inside,y1),p(1,inside,y2));
      girder(side,-.12,.28,cream);
      girder(side,3.03,.18,cream);
      // The western roofs cantilever from the portal and deck. Keep
      // intermediate supports off the pickets and the handhold.
      if(r===southWidth) {
        const spans=Math.ceil(len/2.7);
        for(let j=0;j<=spans;j++) {
          const [x,z,h]=p(j/spans,side,y1+(y2-y1)*j/spans);
          post(x,z,h,3.08,.18,cream);
        }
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
    const exits=side===-1 ? stairs.slice(0,2).map(([a])=>[a[1],westWidth+.08])
      : [...lifts.map(l=>[l.s,1.31]),[stairs[2][0][1],southWidth+.08]];
    const portal=z=>[axis(z)+side*2.49,z];
    let start=north[1];
    for(const [z,r] of [...exits,[south[1],0]]) {
      const end=z-r;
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
      start=z+r;
    }
  }
  for(const z of [-1787,-1747,-1667]) post(axis(z),z,-.3,top-.37,1.32,edge);
  for(const z of [-1722,-1697]) {
    for(const d of [-2.7,2.7]) post(axis(z)+d,z,-.3,centreRoof(z)-.5,.66,cream);
    box(axis(z),z,6.42,1.18,top-1.31,.66,cream);
    box(axis(z),z,6.42,.77,centreRoof(z)-.85,.46,cream);
  }
  tube([axis(south[1])-2.49,south[1]],[axis(south[1])+2.49,south[1]],top+1.1,.11,steel);

  link([stairs[0][3],[-3603.9,-1784.5]],1.17);
  link([stairs[1][3],[-3597.9,-1739.96]],1.02);
  link([[-3588.3,-1662.2],[-3591,-1661],[-3599,-1661],[-3601.1,-1657.2]],1.07);
  link([[-3591,-1661],[-3584.3,-1660.3]],1.06);
  // Three exits. The inner stair on the south bank turns through 45
  // degrees midway down. A level pad covers each change in direction.
  stairs.forEach(([a,b,c,d],i)=>{
    const h=[8.28,8.01,8.44][i], side=i===2?1:-1;
    const pavement=lifts[i].lower;
    const start=[axis(a[1])+side*2.5,a[1]];
    const r=i===2?southWidth:westWidth;
    link([a,start],r,top);
    const bend=i===2?6.75:h;
    const first=turn(start,b,c,h,r), second=turn(b,c,d,bend,r);
    const len=Math.hypot(c[0]-d[0],c[1]-d[1]);
    const end=d.map((x,j)=>x+(c[j]-x)*1.06/len);
    // 7-NW-9B-7 resolves repeated groups of twelve treads. Use their
    // horizontal breaks with the local pedestrian-network landing levels.
    if(i===2) {
      run(start,[-3596.88,a[1]],top,top,r);
      run([-3596.88,a[1]],[-3592.93,a[1]],top,h,r);
      run([-3592.93,a[1]],first.entry,h,h,r);
      run(first.exit,second.entry,h,bend,r);
      run(second.exit,end,bend,pavement,r);
    } else {
      const upper=(top+h)/2, foot=i===0?pavement:6, lower=(h+foot)/2;
      const high=x=>[x,b[1]], low=x=>[x,c[1]];
      run(start,high(-3606.37),top,top,r);
      run(high(-3606.37),high(-3609.42),top,upper,r);
      run(high(-3609.42),high(-3611.45),upper,upper,r);
      run(high(-3611.45),first.entry,upper,h,r);
      run(first.exit,second.entry,h,h,r);
      const left=low(i===0?-3611.03:-3610.35), right=low(i===0?-3609.13:-3608.44);
      run(second.exit,left,h,lower,r);
      run(left,right,lower,lower,r);
      const bottom=low(i===0?-3606.7:-3604.27);
      run(right,bottom,lower,foot,r);
      // Route 160023754 continues beneath the main deck, beyond
      // the last exposed tread. Its riser count remains estimated.
      run(bottom,end,foot,pavement,r,9);
    }
    const square=rectangle(...d,2.26,2*r,Math.atan2(d[1]-c[1],d[0]-c[0]));
    slab(deck,square,pavement-.35,pavement-.01,stone,edge);
    landing(square,pavement);
  });
  for(const {e,s,lower,cap} of lifts) {
    // Route 160023757 reaches the middle lift from the stair foot
    // to its west. Keep the parallel riverbank path outside the rail.
    link([[axis(s),s],[e,s]],1.03,top);
    link([[e,s],s===lifts[1].s?stairs[1][3]:[e-4,s]],1.03);
    for(const sign of [-1,1]) {
      box(e,s+sign*1.25,2.74,.17,4,cap-4.2,windowBlue);
      for(const end of [-1,1]) post(e+end*1.27,s+sign*1.23,4,cap-4.16,.2,cream);
    }
    box(e+1.29,s,.12,2.5,lower,2.73,steel);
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
