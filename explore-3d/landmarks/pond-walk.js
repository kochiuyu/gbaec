// LandsD pedestrian links 150006813 and 150006789. Local survey east /
// south, then fitted campus model height. The existing road is below the
// model pond, so grade the lawn approach to that road locally. The short
// descent at the water, guard heights and finishes are approximations.
import { SCALE, surveyToScene } from './survey-building.js';
import { railTube } from './library-rails.js';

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

  const deck=22.16;
  const entry=surfaces.terrain(...surveyToScene(377.39,2146.01))/SCALE+12+.13;
  const line=[
    [377.39,2146.01,entry],[377.88,2141,20.79],[378.34,2136.3,21.34],
    [373.65,2135.31,22.17],[369.89,2134.51,22.63],[366.13,2133.72,22.86],
    [359.56,2132.33,22.86],[357.01,2127.14,23.04],[356.18,2125.75,23.28],
    [355.94,2124.82,23.28],
  ];
  const first=line.length-1;
  const risers=7;
  for (let i=1;i<=risers;i++) {
    const t=i/risers;
    line.push([355.94-.58*t,2124.82-2.24*t,23.28+(deck-23.28)*t]);
  }
  line.push([355.22,2122.04,deck],[353.17,2119.32,deck]);
  // Mitre the paving and the parallel guard lines at each bend.
  const normals=line.slice(1).map(([x,s],i)=>{
    const u=x-line[i][0], v=s-line[i][1], d=Math.hypot(u,v);
    return [-v/d,u/d];
  });
  const edge=(i,w)=>{
    const [x,s,h]=line[i];
    // Flare the diagonal approach at the southern edge of the shelter.
    if (i===line.length-1) return [x+1.5*w*.997,s+1.5*w*.076,h];
    const [a,b]=normals[i], [c,d]=normals[Math.max(i-1,0)];
    const t=w/(1+a*c+b*d);
    return [x+t*(a+c),s+t*(b+d),h];
  };

  const trim=[];
  function side(p,q,height) {
    trim.push([0xa59987,p,q,lift(q,-height),lift(p,-height)]);
  }
  for(let i=0;i<line.length-1;i++) {
    const step=i>=first && i<first+risers;
    const dh=step ? line[i][2]-line[i+1][2] : 0;
    const a=edge(i,-.7), b=edge(i,.7), c=lift(edge(i+1,.7),dh), d=lift(edge(i+1,-.7),dh);
    face(step ? (i%2 ? 0xc9bca6 : 0xd7c9b6) : 0xc8bda9,a,b,c,d);
    if (step) side(c,d,dh);
    const depth=i>=first+risers ? .23 : 1.21;
    side(a,d,depth);
    side(b,c,depth);
  }
  // The south edge leaves a 2.1 m opening on the same level as the walk.
  const at=(u,v,h=0)=>[353.17+u*.997-v*.076,2119.32+u*.076+v*.997,deck+h];
  const corners=[at(-1.5,0),at(-1.5,-2.12),at(1.5,-2.12),at(1.5,0)];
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
    const run=[first-2,first-1,first,first+risers,first+risers+1,line.length-1];
    if (w>0) run.unshift(5,6); // exposed pond side of the bank
    guard(run.map(i=>edge(i,w)));
    tube([at(1.5*w,-.02,-2),at(1.5*w,-.02,-.18)],.081,0x908374);
  }
  guard([at(-.96,0), ...corners, at(.96,0)],true);

  // Small hip roof over the mapped platform. Only the four uprights
  // support it, keeping the sightline across the water unobstructed.
  for (const u of [-1.36,1.36]) for (const v of [-.14,-1.98]) {
    tube([at(u,v,-2),at(u,v,2.2)],.085,0x816e58);
    const [x,s]=at(u,v);
    barriers.push([[x-.085,s-.085],[x+.085,s-.085],[x+.085,s+.085],[x-.085,s+.085]]);
  }
  const eaves=[at(-1.62,.12,2.17),at(-1.62,-2.24,2.17),at(1.62,-2.24,2.17),at(1.62,.12,2.17)];
  const left=at(-.44,-1.06,2.68),right=at(.44,-1.06,2.68);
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
