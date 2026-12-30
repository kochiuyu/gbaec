// The covered crossing at Tai Po Centre spans Tai Po Tai Wo Road and
// Lam Tsuen River. Positions are in survey metres. See TOLO.md.
const top=10.3, pavement=4.12;
const lifts=[
  [-3594.6,-1779.4,-1],
  // Set the shaft against the south edge of the riverside pavement.
  [-3595.1,-1736.8,1],
  [-3595.7,-1674.1,-1],
].map(([e,s,out])=>{
  const stops=[{name:'Street level',h:pavement},{name:'Footbridge',h:top}];
  for (const stop of stops) {
    stop.title='Footbridge lift';
    stop.arrival={e,s,h:stop.h,de:stop.h===top ? -1 : out,ds:0,pitch:-.12};
    stop.targets=stops.filter(other=>other!==stop);
  }
  return {e,s,out,stops};
});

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
const cream=0xf4eddd, stone=0xd9cbb0, edge=0xafa695, steel=0x47606c, windowBlue=0x69929c;

export function centreCrossing(deck,{beam,slab,strip,indexPath,rectangle,landing}) {
  const box=(x,z,w,d,base,h,c)=>slab(deck,rectangle(x,z,w,d,0),base,base+h,c);
  const tube=(a,b,y,w,c)=>beam([a[0],y,a[1]],[b[0],y,b[1]],w,c);
  const post=(x,z,base,h,w,c)=>beam([x,base,z],[x,base+h,z],w,c);
  const link=(line,r,y)=>strip(deck,line,-r,r,()=>y,stone,true);
  function run(a,b,y1,y2,r,steps,enter,leave) {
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
      // Stop the inner handrail and its posts at the edge of the next
      // flight. A post at the corner itself would cross the walking line.
      const start=enter*side>0 ? (r+.12)/len : 0;
      const end=leave*side>0 ? 1-(r+.12)/len : 1;
      for(const y of [.5,1.06]) girder(side,y,.085,steel,start,end);
      girder(side,3.03,.18,cream);
      const count=Math.max(1,Math.ceil(len*(end-start)/2.7));
      for(let j=0;j<=count;j++) {
        const t=start+(end-start)*j/count;
        const [x,z,h]=p(t,side,y1+(y2-y1)*t);
        post(x,z,h,3.08,.11,cream);
      }
    }
  }
  // Main deck and portals. Keep the roof continuous at every stair fork.
  const mid=(north[1]+south[1])/2;
  const rect=rectangle(axis(mid),mid,south[1]-north[1],5.2,Math.atan2(south[1]-north[1],south[0]-north[0]));
  slab(deck,rect,top-.68,top,stone,edge);
  link([north,south],2.36,top);
  const roof=rectangle(axis(mid),mid,125.1,5.8,Math.atan2(south[1]-north[1],south[0]-north[0]));
  slab(deck,roof,top+3.1,top+3.42,cream);
  deck.face(roof,top+3.08,cream);
  for(const side of [-1,1]) {
    const exits=side===-1?[-1775.1,-1742.4]:[...lifts.map(l=>l.s),-1670.3];
    const portal=z=>[axis(z)+side*2.49,z];
    let start=north[1];
    for(const end of [...exits.map(z=>z-1.31),south[1]]) {
      if(end>start) {
        const n=Math.ceil((end-start)/2.7);
        for(let i=0;i<=n;i++) post(...portal(start+(end-start)*i/n),top,3.12,.13,cream);
        for(const y of [.5,1.1]) tube(portal(start),portal(end),top+y,.1,steel);
      }
      start=end+2.62;
    }
    tube(portal(north[1]),portal(south[1]),top+3.03,.25,cream);
  }
  for(const z of [-1787,-1747,-1722,-1697,-1667]) post(axis(z),z,-.3,top-.37,1.32,edge);
  tube([axis(south[1])-2.49,south[1]],[axis(south[1])+2.49,south[1]],top+1.1,.11,steel);

  for(const [e,s] of [stairs[0][3],stairs[1][3]]) {
    link([[e,s],[e,s<-1750?-1784.5:-1739.3]],1.17,pavement);
  }
  link([[-3588.3,-1662.2],[-3591,-1661],[-3599,-1661],[-3601.1,-1657.2]],1.07,pavement);
  link([[-3591,-1661],[-3584.3,-1660.3]],1.06,pavement);
  // Three exits. The inner stair on the south bank turns through 45
  // degrees midway down. A level pad covers each change in direction.
  stairs.forEach(([a,b,c,d],i)=>{
    const h=(top+pavement)/2, side=i===2?1:-1;
    const start=[axis(a[1])+side*2.5,a[1]];
    link([a,start],1.16,top);
    const bend=i===2?h-1.42:h;
    const turn=i===1?-1:1;
    run(start,b,top,h,1.13,18,0,turn);
    run(b,c,h,bend,1.13,i===2?9:0,turn,turn);
    run(c,d,bend,pavement,1.13,i===2?10:18,turn,-1);
    for(const [p,y] of [[b,h],[c,bend],[d,pavement]]) {
      const square=rectangle(...p,2.25,2.25,0);
      slab(deck,square,y-.35,y-.01,stone,edge);
      landing(square,y);
      if(p!==d) {
        box(...p,2.55,2.55,y+3,.24,cream);
        post(...p,3.92,y-4.19,.48,edge);
      }
    }
  });
  for(const {e,s,out} of lifts) {
    // Recess the cabin walls beyond the standing area. The middle
    // ground-floor door faces east, the other doors face west.
    link([[axis(s),s],[e,s]],1.03,top);
    const door=[e+out*2.4,s];
    link([[e,s],door],1.03,pavement);
    link([door,[e+out*3.6,s],out===1?[-3588.9,-1739.3]:[e+out*4,s]],1.03,pavement);
    for(const sign of [-1,1]) {
      box(e,s+sign*1.25,2.74,.17,4,10.5,windowBlue);
      for(const end of [-1,1]) post(e+end*1.27,s+sign*1.23,4,10.52,.2,cream);
    }
    box(e-out*1.29,s,.12,2.5,4,2.73,steel);
    box(e+1.29,s,.12,2.5,top,2.83,steel);
    box(e,s,2.68,2.62,6.76,top-6.78,windowBlue);
    box(e,s,3,2.95,top+2.8,1.45,cream);
    box(e,s,2.81,2.74,top+3.96,.36,edge);
    for(const y of [pavement,top]) {
      box(e,s,2.54,2.47,y-.14,.13,edge);
      landing(rectangle(e,s,2.22,2.24,0),y);
    }
  }
}
