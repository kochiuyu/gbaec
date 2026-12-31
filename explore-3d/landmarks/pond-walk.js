// LandsD 150007559 → 150007498 → 150007229 → 150007307 → 150006813
// → 150006789. East, south and mPD. Fit the landings to the two CEDD
// terrain strips and the platform, as the link Z reverses the lawn rise.
import { SCALE, surveyToScene } from './survey-building.js';
import { railTube } from './library-rails.js';

const datum=10.25;
export const poolLevel=datum+6.9;
const deck=datum+8.2;

// Along the Orchid Lodge stair, measured from the west foot. Two flat
// breaks and a run-out at the top are visible across the catchpit.
const lawnPoint=(d,h,w=0)=>[352.09+.920*d+.392*w,2150.29-.392*d+.920*w,h];
// Each optional fourth entry counts risers ending at this vertex.
const walkLine=[
  [347.29,2147.29,11.48],[350.88,2150.89,11.59],lawnPoint(0,11.72),
  [...lawnPoint(1.80,12.53),6],lawnPoint(2.66,12.53),
  [...lawnPoint(5.06,13.61),8],lawnPoint(5.92,13.61),
  [...lawnPoint(8.32,14.69),8],[360.33,2146.78,14.69],
  [362.51,2146.67,14.62],[364.29,2145.36,14.58],[367.03,2144.57,14.51],
  [369.17,2144.57,14.48],[372.90,2145.16,14.46],[375.92,2146.27,14.44],
  [377.31,2146.64,14.44],[377.39,2146.01,14.44],
  // The first 0.8 m are level. Keep a full corner clear of the last riser.
  [377.47,2145.21,14.44],[378.265,2137.16,9.69,30],[378.34,2136.30,9.69],
  [375.40,2135.68,9.17],[372.47,2135.06,8.81],[359.56,2132.33,8.80],
  [358.24,2129.64,8.21],[357.01,2127.14,8.2],[356.18,2125.75,8.2],
  [355.22,2122.04,8.2],[353.195,2119.355,8.2],
];
const westFoot=2, westTop=8, bend=15, eastHead=17, eastFoot=18;
const interpolate=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

// The last steep flight from Chung Chi Road, LandsD 150007544. Project
// the relief onto the existing graph chord so the two adjoining paths
// keep their original mitres. Numbers are run (m) and cumulative risers.
const flight=[[.78,0],[6.47,20],[7.61,20],[11.35,31],[13.26,31],[17.16,44]];
const lowerLength=Math.hypot(12.3,14.3);
const lowerHeight=n=>21.59-7.09*n/44;
const eastLine=flight.map(([d,n])=>[363.5+12.3*d/lowerLength,2080.1+14.3*d/lowerLength,lowerHeight(n)]);
eastLine.push([375.8,2094.4,14.17],[380.8,2095.3,14.18]);

// Keep the ground beneath both edges, blending out before the water.
export function pondLawn(e,s,bank,shore) {
  const north=s<2102;
  if (north ? e<357 || s<2074 : e<341 || e>384 || s<2121 || s>2157 || shore<=0) return bank;
  const path=north ? eastLine : walkLine;
  let distance=6, target=bank;
  for (let i=1;i<path.length;i++) {
    const [x,z,h]=path[i-1], [u,v,k]=path[i];
    const dx=u-x,dz=v-z;
    const t=Math.max(0,Math.min(1,((e-x)*dx+(s-z)*dz)/(dx*dx+dz*dz)));
    const d=Math.hypot(e-x-t*dx,s-z-t*dz);
    if (d<distance) {
      const recess=north ? .46 : i===1 ? .06+.19*t : .25;
      target=datum+h+(k-h)*t-recess;
      distance=d;
    }
  }
  const blend=Math.min(1,(6-distance)/4,north ? (390-e)/4 : Math.min(shore/1.3,(s-2121)/2));
  return bank+(target-bank)*blend;
}

// From the Chung Chi Road pavement, the OSM stair spans two separate
// flights (290023029 and 150007544) and the ordinary path 150006779.
export function fitPondSteps(run,path,surfaces) {
  const y=mpd=>(mpd+datum-12)*SCALE;
  // The model pavement extends past the mapped stair head. Keep a
  // full-width landing until both edges have cleared the curved kerb.
  let first=0;
  const corner=run.find(p=>p.node===1665);
  for (const [i,p] of run.entries()) {
    if (p===corner) break;
    const h=Math.max(...[-1,0,1].map(side=>surfaces.height(
      p.x+side*p.nx,p.z+side*p.nz,Infinity,'campus-sidewalks')));
    p.landing=true;
    p.pavement=true;
    if (Number.isFinite(h)) {
      p.y=Math.max(p.y,h+.014);
      first=i+1;
    }
  }
  const head=run[first],foot=run.at(-1);
  const result=run.slice(0,first);
  if (result.length) head.y=result.at(-1).y;
  // Interpolate both edges between mitres. Uniform treads on a straight
  // flight need not inherit the spacing of the terrain samples.
  function section(a,b,t,height,landing) {
    const p={y:height,landing};
    for (const k of ['x','z','d','bed','nx','nz']) p[k]=a[k]+(b[k]-a[k])*t;
    // Use the mitres only at the turns, keeping the last twelve treads
    // square to the rails. The exposed edges are about 1.3 m apart.
    if ((t>0 || a===head) && t<1) {
      const w=SCALE*(a===head && (p.d-head.d)<3*SCALE ? .79 : .72);
      p.nx=w*(a.z-b.z)/(b.d-a.d);
      p.nz=w*(b.x-a.x)/(b.d-a.d);
    } else if ((a===corner && t===0) || (b===corner && t===1)) {
      p.nx*=.71;
      p.nz*=.71;
    }
    result.push(p);
  }
  const span=(corner.d-head.d)/SCALE;
  for (let i=0;i<=8;i++) section(head,corner,i*.32/span,head.y-i*.15*SCALE,i===8);
  // Ease the remaining change of local datum over the ordinary path.
  section(head,corner,2.95/span,head.y-1.2*SCALE,true);
  section(head,corner,(span-3.4)/span,y(21.74),true);
  section(head,corner,1,y(21.59),true);
  const length=(foot.d-corner.d)/SCALE;
  for (const [i,[d,n]] of flight.entries()) {
    const [next,count]=flight[i+1] || [d,n];
    const steps=count-n;
    for (let j=0;j<Math.max(1,steps);j++) {
      const t=steps ? j/steps : 0;
      section(corner,foot,(d+(next-d)*t)/length,y(lowerHeight(n+j)),!steps);
    }
  }
  // Carry a smooth apron through the shared foot of 150006834.
  section(corner,foot,1,y(14.17),true);
  for (const p of path) {
    const d=p.d/SCALE;
    if (d>=11) break;
    const t=Math.max(0,(d-5)/6);
    p.y=y(14.17+Math.min(1,d/5)*.01)*(1-t)+p.y*t;
  }
  return result;
}

// Local axes on the slightly skew platform in LandsD 3D-BIT00 7-NE-22A.
// Use the south edge for both the walk flare and the guard opening.
function at(u,v,h=0) {
  const t=u/2.8+.5, k=-v/2.2;
  return [351.79+2.81*t+k*(.31-.06*t),2119.17+.37*t+k*(-2.19+.01*t),deck+h];
}

export function addPondWalk(THREE,group,surfaces,barriers) {
  const xyz=[], rgb=[], colour=new THREE.Color();
  const lift=([x,z,h],d)=>[x,z,h+d];
  function face(tint,a,b,c,d) {
    colour.setHex(tint);
    for (const [e,s,h] of d ? [a,b,c,a,c,d] : [a,b,c]) {
      const [x,z]=surveyToScene(e,s);
      xyz.push(x,(h-12)*SCALE,z);
      rgb.push(colour.r,colour.g,colour.b);
    }
  }

  const line=[], steps=new Set(), turns=[];
  for (const [x,s,h,count] of walkLine) {
    const a=line.at(-1), b=[x,s,datum+h];
    for (let j=1;j<=(count ?? 0);j++) {
      steps.add(line.length-1);
      line.push(interpolate(a,b,j/count));
    }
    if (!count) line.push(b);
    turns.push(line.length-1);
  }
  // Mitre the paving and the parallel guard lines at each bend.
  const normals=line.slice(1).map(([x,s],i)=>{
    const u=x-line[i][0], v=s-line[i][1], d=Math.hypot(u,v);
    return [-v/d,u/d];
  });
  const edge=(i,w)=>{
    const [x,s,h]=line[i];
    // Flare the diagonal approach at the southern edge of the shelter.
    if (i===line.length-1) return at(1.5*w,0);
    // The inside of the upper turn is shorter than a half-width.
    // Trim its mitre so that it cannot fold back across the first step.
    if (i===turns[bend] && w<0) {
      const [u,v]=edge(turns[bend+1],w);
      return [u-.06,v+.06,h];
    }
    const [a,b]=normals[i], [c,d]=normals[Math.max(i-1,0)];
    const t=w/(1+a*c+b*d);
    return [x+t*(a+c),s+t*(b+d),h];
  };

  const trim=[];
  function side(p,q,height) {
    trim.push([0xa59987,p,q,lift(q,-height),lift(p,-height)]);
  }
  for(let i=0;i<line.length-1;i++) {
    const step=steps.has(i);
    const dh=step ? line[i][2]-line[i+1][2] : 0;
    const a=edge(i,-.7), b=edge(i,.7), c=lift(edge(i+1,.7),dh), d=lift(edge(i+1,-.7),dh);
    // Triangulate across the short diagonal on the angled upper landing.
    // The other diagonal concentrates the slope into a narrow sliver.
    const tint=i<turns[westTop] ? (step ? 0x98816b : 0x8d755e) : step ? (i%2 ? 0xc9bca6 : 0xd7c9b6) : 0xc8bda9;
    if (i===turns[bend-1] || i===turns[bend]) face(tint,b,c,d,a);
    else face(tint,a,b,c,d);
    if (step) {
      // Split the riser at the nosing. Keep both vertical strips out of
      // the walking mesh and avoid coplanar faces on the shaded front.
      const p=dh>0 ? d : edge(i+1,-.7), q=dh>0 ? c : edge(i+1,.7);
      const r=lift(p,-.027), t=lift(q,-.027);
      trim.push([i<turns[westTop] ? 0x544536 : 0x928370,p,q,t,r],
        [i<turns[westTop] ? 0x7b6859 : 0xa59987,r,t,lift(q,-Math.abs(dh)),lift(p,-Math.abs(dh))]);
    }
    const depth=i>=turns.at(-2) ? .23 : 1.18;
    side(a,d,depth);
    side(b,c,depth);
  }
  // The south edge leaves a 2.1 m opening on the same level as the walk.
  const corners=[at(-1.4,0),at(-1.4,-2.2),at(1.4,-2.2),at(1.4,0)];
  face(0xd8cbb6,...corners);
  const walk=new THREE.BufferGeometry();
  walk.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  surfaces.add(walk,'path');

  for (let i=0;i<3;i++) side(corners[i],corners[i+1],.23);
  side(corners[3],at(1.05,0),.23);
  side(corners[0],at(-1.05,0),.23);
  side(edge(0,-.7),edge(0,.7),.2);
  for (const p of trim) face(...p);
  const tube=(path,r,tint)=>railTube(THREE,face,path,r,tint);
  function guard(path,landing=false,rounded=false) {
    const top=landing ? 1.02 : .93, tint=landing ? 0x677871 : 0xb7bcb3;
    for (const h of landing ? [.38,.72,top] : [.49,top]) {
      const pipe=path.map(p=>lift(p,h));
      if (rounded && h===top) {
        const cap=(a,b)=>[lift(a,-.105),lift(interpolate(a,b,.04),-.037),interpolate(a,b,.16)];
        pipe.splice(0,1,...cap(pipe[0],pipe[1]));
        pipe.splice(-1,1,...cap(pipe.at(-1),pipe.at(-2)).reverse());
      }
      tube(pipe,landing ? (h===top ? .028 : .016) : .025,tint);
    }
    for (let i=1;i<path.length;i++) {
      const a=path[i-1], b=path[i], dx=b[0]-a[0], ds=b[1]-a[1];
      const len=Math.hypot(dx,ds);
      const offset=(p,w)=>[p[0]-ds*w/len,p[1]+dx*w/len];
      barriers.push([offset(a,.04),offset(a,-.04),offset(b,-.04),offset(b,.04)]);
      const n=Math.ceil(len/(rounded ? 1.9 : 1.65));
      for (let j=0;j<n;j++) {
        const p=interpolate(a,b,j/n);
        tube([lift(p,-.035),lift(p,rounded && i===1 && !j ? top-.1 : top)],.029,landing ? 0x445753 : tint);
      }
    }
    const end=path.at(-1);
    tube([lift(end,-.035),lift(end,rounded ? top-.1 : top)],.029,tint);
  }
  for (const w of [-.64,.64]) {
    const rail=i=>edge(turns[i],w);
    // Double pipe on both sides, level over the two breaks. On the
    // descent measure above the upper corner of each tread.
    guard([interpolate(rail(westFoot-1),rail(westFoot),.68),
      ...turns.slice(westFoot,westTop+1).map(i=>edge(i,w))],false,true);
    const low=rail(eastFoot), rise=line[turns[eastFoot]-1][2]-low[2];
    guard([interpolate(rail(eastHead-1),rail(eastHead),.4),edge(turns[eastHead]+1,w),lift(low,rise),
      interpolate(low,rail(eastFoot+1),w<0 ? .85 : .21),
      ...turns.slice(eastFoot+1).map(i=>edge(i,w))]);
    tube([at(1.5*w,-.02,-2.4),at(1.5*w,-.02,-.18)],.081,0x908374);
  }
  guard([at(-.96,0), ...corners, at(.96,0)],true);

  // Open concrete drain down the grass bank beside the west flight.
  const channel=(t,w,h)=>lawnPoint(t,datum+11.72+2.97*t/8.32+h,1.69+w);
  for (const d of [.12,8.32]) {
    const ring=[[-.37,-.37],[.37,-.37],[.37,.37],[-.37,.37]];
    const corner=([u,v],scale)=>lawnPoint(d+u*scale,datum+(d<1 ? 11.72 : 14.69)+.16,1.69+v*scale);
    const inner=ring.map(p=>corner(p,.73)), outer=ring.map(p=>corner(p,1));
    for (let i=0;i<4;i++) {
      const j=(i+1)%4, a=outer[i], b=outer[j];
      face(0x756d5e,a,b,inner[j],inner[i]);
      face(0x514d43,a,b,lift(b,-.95),lift(a,-.95));
      face(0x35372f,inner[i],inner[j],lift(inner[j],-.16),lift(inner[i],-.16));
    }
    face(0x23271f,...inner.map(p=>lift(p,-.16)));
    barriers.push(outer.map(([x,s])=>[x,s]));
  }
  for (const w of [-.11,.11]) {
    const a=channel(.44,w,0),b=channel(8,w,0);
    face(0x847e70,a,b,lift(b,-.82),lift(a,-.82));
  }
  face(0x544f43,channel(.44,-.11,-.035),channel(8,-.11,-.035),channel(8,.11,-.035),channel(.44,.11,-.035));

  // Bamboo on the shaded side of the Orchid Lodge steps. Keep the
  // culms together in clumps, clear of the rail and the grass bank.
  for (let i=0;i<12;i++) {
    const [x,z]=lawnPoint(i*.88-.38,0,-1.7-.52*Math.sin(i*2.41)**2);
    const h=surfaces.terrain(...surveyToScene(x,z))/SCALE+12;
    for (let j=0;j<4;j++) {
      const a=i+j*1.61, u=Math.cos(a),v=Math.sin(a),length=3.4+2*Math.sin(i+j)**2;
      const base=[x+u*.16,z+v*.16,h-.45];
      const tip=[x+u*.74,z+v*.68,h+length];
      tube([base,tip],.023+j*.004,j%2 ? 0x5f6735 : 0x444d31);
      for (let k=0;k<4;k++) {
        const p=interpolate(base,tip,.45+k*.17);
        const angle=a+k*2.9,dx=.66*Math.cos(angle),dz=.66*Math.sin(angle);
        const end=[p[0]+dx,p[1]+dz,p[2]+.36];
        face(0x455331,p,lift(p,.035),end);
        for (let l=0;l<8;l++) {
          const root=interpolate(p,end,.24+.105*l);
          const w=l%2 ? -.47 : .47;
          const mid=[root[0]+dx*.22+dz*w,root[1]+dz*.22-dx*w,root[2]-.09];
          const leaf=[mid[0]+dx*.26,mid[1]+dz*.26,mid[2]-.24];
          face((i+j+l)%3 ? 0x456232 : 0x6e873c,root,mid,leaf,lift(mid,.098));
        }
      }
    }
  }

  // Small hip roof over the mapped platform. Only the four uprights
  // support it, keeping the sightline across the water unobstructed.
  for (const u of [-1.29,1.29]) for (const v of [-.14,-2.06]) {
    tube([at(u,v,-2.4),at(u,v,2.04)],.085,0x816e58);
    const [x,s]=at(u,v);
    barriers.push([[x-.085,s-.085],[x+.085,s-.085],[x+.085,s+.085],[x-.085,s+.085]]);
  }
  const eaves=[at(-1.57,.17,2.01),at(-1.57,-2.37,2.01),at(1.57,-2.37,2.01),at(1.57,.17,2.01)];
  const left=at(-.44,-1.10,2.48),right=at(.44,-1.10,2.48);
  const [a,b,c,d]=eaves;
  face(0xb19b7e,a,b,left);
  face(0xcab496,b,c,right,left);
  face(0xbba487,c,d,right);
  face(0xd2ba9b,d,a,left,right);
  tube([left,right],.04,0x9b8466);
  for(let i=0;i<4;i++) {
    const p=eaves[i],q=eaves[(i+1)%4];
    face(0x92765d,p,q,lift(q,-.1),lift(p,-.1));
    tube([eaves[i],i<2 ? left : right],.028,0x9b8466);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({side:THREE.DoubleSide,vertexColors:true}));
  mesh.name='chung-chi-pond-walk';
  mesh.receiveShadow=true;
  group.add(mesh);
}
