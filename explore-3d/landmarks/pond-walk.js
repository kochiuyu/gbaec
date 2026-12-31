// LandsD 150007559 → 150007498 → 150007229 → 150007307 → 150006813
// → 150006789. Local east, south and mPD. A constant offset ties the
// whole profile, including the water, into the Staff Club lawn.
import { SCALE, surveyToScene } from './survey-building.js';
import { railTube } from './library-rails.js';

const datum=10.25;
export const poolLevel=datum+6.9;
const deck=datum+8.2;
const walkLine=[
  [347.29,2147.29,13.89],[350.88,2150.89,14.06],[352.09,2150.29,13.90],
  [360.33,2146.78,13],[362.51,2146.67,12.96],[364.29,2145.36,12.78],
  [367.03,2144.57,12.65],[369.17,2144.57,12.63],[372.9,2145.16,12.67],
  [375.92,2146.27,12.68],[377.31,2146.64,12.31],[377.39,2146.01,12.29],
  [378.31,2136.71,10.42],[378.34,2136.3,10.26],[359.56,2132.33,10.23],
  [357.01,2127.14,9.45],[356.18,2125.75,9.26],[355.22,2122.04,8.63],
  [353.195,2119.355,8.2],
].map(([x,s,h])=>[x,s,datum+h]);

// Keep the ground under both edges of the paving. Blend back to the
// existing lawn inland, and stop at the surveyed waterline on the bank.
export function pondLawn(e,s,bank,shore) {
  if (e<341 || e>384 || s<2121 || s>2157 || shore<=0) return bank;
  let distance=6, target=bank;
  for (let i=1;i<walkLine.length;i++) {
    const [x,z,h]=walkLine[i-1], [u,v,k]=walkLine[i];
    const dx=u-x,dz=v-z;
    const t=Math.max(0,Math.min(1,((e-x)*dx+(s-z)*dz)/(dx*dx+dz*dz)));
    const d=Math.hypot(e-x-t*dx,s-z-t*dz);
    if (d<distance) {
      target=h+(k-h)*t-.32;
      distance=d;
    }
  }
  const blend=Math.min(1,(6-distance)/4,shore/1.3,(s-2121)/2);
  return bank+(target-bank)*blend;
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

  // The two staircase links have measured rises, but no tread counts.
  // Leave the last path down to the water as a continuous slope.
  const line=[walkLine[0]], steps=new Set(), turns=[0];
  for (let i=1;i<walkLine.length;i++) {
    const count=i===3 ? 6 : i===12 ? 12 : 1;
    const a=walkLine[i-1], b=walkLine[i];
    // The measured final 0.16 m drop is only 0.41 m from the turn.
    // Set the last nosing back to keep a level, full-width corner.
    const fraction=i===12 ? .94 : 1;
    for (let j=1;j<=count;j++) {
      if (count>1) steps.add(line.length-1);
      line.push(a.map((v,n)=>v+(b[n]-v)*j/count*(n===2 ? 1 : fraction)));
    }
    if (i===12) {
      steps.add(line.length-1);
      line.push([b[0]-.02,b[1]+.38,walkLine[13][2]]);
    }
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
    if (i===turns[10] && w<0) {
      const [u,v]=edge(turns[11],w);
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
    const tint=step ? (i%2 ? 0xc9bca6 : 0xd7c9b6) : 0xc8bda9;
    if (i===turns[9] || i===turns[10]) face(tint,b,c,d,a);
    else face(tint,a,b,c,d);
    if (step) side(c,d,dh);
    const depth=i>=turns[17] ? .23 : 1.18;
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
  function guard(path,endPost=false) {
    for (const h of [.38,.72,1.02]) tube(path.map(p=>lift(p,h)),h===1.02 ? .028 : .016,0x677871);
    for (let i=1;i<path.length;i++) {
      const a=path[i-1], b=path[i], dx=b[0]-a[0], ds=b[1]-a[1];
      const len=Math.hypot(dx,ds);
      const offset=(p,w)=>[p[0]-ds*w/len,p[1]+dx*w/len];
      barriers.push([offset(a,.04),offset(a,-.04),offset(b,-.04),offset(b,.04)]);
      const n=Math.ceil(len/1.65);
      for (let j=0;j<n;j++) {
        const p=a.map((v,k)=>v+(b[k]-v)*j/n);
        tube([p,lift(p,1.02)],.029,0x445753);
      }
    }
    if (endPost) tube([path.at(-1),lift(path.at(-1),1.02)],.029,0x445753);
  }
  for (const w of [-.64,.64]) {
    const rail=(indices)=>guard(indices.map(i=>edge(turns[i],w)),true);
    rail([1,2,3,4]);
    // Leave the bend at the foot of the flight open to the path west.
    const start=turns[11]+(w<0 ? 1 : 0);
    guard([start,...turns.slice(12)].map(i=>edge(i,w)),true);
    tube([at(1.5*w,-.02,-2.4),at(1.5*w,-.02,-.18)],.081,0x908374);
  }
  guard([at(-.96,0), ...corners, at(.96,0)],true);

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
