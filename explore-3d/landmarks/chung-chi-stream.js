// Little Bridge to the pond beside the Chung Chi Staff Club.
// Cross sections in local east/south metres, full width, and water level
// in the existing campus model. See data/campus-detail.md for the survey.
import { terrainPatch } from '../receiving-hill.js?terrace=1';
import { railTube } from './library-rails.js';
import { SCALE, surveyToScene } from './survey-building.js';

const stream = [
  [196.9,2047.6,2.8,53.35],[198,2049.9,4.1,52.8],[200,2052.4,2.5,52.2],[205.9,2055.8,1.7,51.2],[214.1,2060,1.5,50],
  [219.5,2061.2,3.1,49.1],[225.3,2062.7,3.5,47.8],[232.3,2063.4,3.2,46.5],
  [239.4,2063.3,4,45.6],[242,2063.4,4,44.8],[243,2063.5,4,43.6],
  [246,2063.6,4.1,43.55],[247,2063.7,4.1,42.1],[249.5,2063.9,4,42],
  [251.9,2064.9,3.6,41.9],[254.1,2065.1,3.6,41.8],[258.4,2066.7,5.1,41.3],
  [263.5,2068.9,4,40.9],[270,2073.1,2.9,39.8],[274.8,2077.1,3,38.6],
  [277.2,2080.7,3.1,37.5],[277.7,2085.5,3.9,36.6],[276.7,2089.6,4.1,36.2],
  [275,2094.6,3.7,35.6],[275.4,2098.1,3,34.9],[279,2101.5,3,34.5],
  [286.2,2106.9,5.2,32.8],[291.5,2107.6,4.5,32.3],[295.7,2108,6.5,30.8],
  [300,2109.6,6.7,29.6],[305.6,2109.3,4.7,29.45],[310.6,2109.4,4.5,29.3],
  [318.9,2111.1,4.6,27.8],[323.2,2111.3,5,27.1],[328.1,2111.8,5.9,26],
  [332.5,2111.1,9.1,24.8],[339.6,2111.5,14.4,23.5],[345,2112.7,15.5,22],
];
// Preserve the re-entrant corner and the narrow eastern end of the pond.
const pond = [
  [319,2108.8],[328,2108.8],[337,2104.7],[339.4,2104.2],[350.5,2105.8],
  [361,2105.5],[369.4,2108.1],[371.4,2109.7],[377.9,2124.1],[377,2128.1],
  [371.9,2130.1],[360.2,2130.9],[359.3,2129.2],[359.1,2121.9],[358.7,2121.5],
  [357,2122.3],[354.2,2122.4],[350.1,2121],[342.5,2120.4],[331.2,2115.3],
  [320.8,2113.4],[317.1,2113.4],
];
const poolLevel=21.4;
const clamp=t=>Math.min(1,Math.max(0,t));
const mix=(a,b,t)=>a+(b-a)*clamp(t);
const sceneY=h=>(h-12)*SCALE;
const metres=y=>y/SCALE+12;
const roadDistance=(x,s)=>.8*(x-313.7)+.6*(s-2111);

function section(x,s) {
  if (x<191 || s<2041 || x>388 || s>2139 || (s<2095 && x>301)) return;
  const pool=x>=321;
  const line=pool ? pond : stream;
  let distance=Infinity, level, inside=false;
  for (let i=pool ? 0 : 1;i<line.length;i++) {
    const [a,b,w,h]=line[i ? i-1 : line.length-1], [c,d,v,k]=line[i];
    if (pool && (b>s)!==(d>s) && x<a+(c-a)*(s-b)/(d-b)) inside=!inside;
    const u=c-a, z=d-b;
    const t=clamp(((x-a)*u+(s-b)*z)/(u*u+z*z));
    const offset=Math.sqrt((x-a-u*t)**2+(s-b-z*t)**2);
    const gap=pool ? offset : offset-mix(w,v,t)*.5;
    if (gap<distance) {
      distance=gap;
      level=pool ? Math.max(poolLevel,27.5-.19*(x-321)) : mix(h,k,t);
    }
  }
  if (inside) distance=-distance;
  if (distance>9) return;
  // The road covers the stream. Keep the deck and both pavements at
  // their existing grade. The bridge over the upper reach is open below.
  const road=x>295 && x<330 ? Math.abs(roadDistance(x,s)) : Infinity;
  return {distance,level,road};
}

export function nearChungChiWater(e,s) {
  const bed=section(e,s);
  if (bed && bed.distance<3.6) return true;
  // Preserve a clear walking corridor along the south bank and to the road.
  return (s>=2130 && s<=2148 && Math.abs(e-378)<2.5)
    || (e>=356 && e<=380 && Math.abs(s-2132.33-.22*(e-359.56))<2.2);
}

export function belowChungChiBank(e,s,feet) {
  const bed=section(e,s);
  return bed && bed.distance<.12 && bed.road>5 && feet<sceneY(bed.level+.46);
}

// Use the same one-metre triangles for the bed and its wet edge. Clip
// each face at the waterline, so neither bank can leave a floating lip.
export function chungChiValley(THREE,group,base) {
  const columns=201, rows=101, samples=[];
  const patch=terrainPatch(190,2040,columns-1,rows-1,1,(x,s)=>{
    const y=base(x,s), bed=section(x,s);
    if (!bed) {samples.push(null);return y;}
    const {level,road,distance:d}=bed;
    const depth=d<0 ? Math.max(-.88,d*.61) : Math.min(d*.54,1.4);
    const edge=Math.min((x-190)/5,(2140-s)/4,(road-4.8)/1.1,(8-d)/6);
    const h=mix(y,sceneY(level+depth),edge);
    samples.push([x,s,level,d>0 ? Math.max(0,metres(h)-level) : metres(h)-level]);
    return h;
  });
  const water=[], shades=[];
  const deep=new THREE.Color(0x306a62), shoal=new THREE.Color(0x7ba692);
  const colour=new THREE.Color();
  function vertex([x,s,h,d]) {
    const [e,z]=surveyToScene(x,s);
    water.push(e,sceneY(h),z);
    colour.copy(deep).lerp(shoal,clamp(1+d+.04*Math.sin(x*.54+Math.sin(.7*s))));
    shades.push(colour.r,colour.g,colour.b);
  }
  function wet(a,b,c) {
    if (!a || !b || !c || (a[3]>=0 && b[3]>=0 && c[3]>=0)) return;
    const face=[];
    let p=c;
    for (const q of [a,b,c]) {
      if ((p[3]<0)!==(q[3]<0)) {
        const t=p[3]/(p[3]-q[3]);
        face.push([mix(p[0],q[0],t),mix(p[1],q[1],t),mix(p[2],q[2],t),0]);
      }
      if (q[3]<0) face.push(q);
      p=q;
    }
    for (let i=2;i<face.length;i++) {vertex(face[0]);vertex(face[i-1]);vertex(face[i]);}
  }
  for (let j=0;j<rows-1;j++) for (let i=0;i<columns-1;i++) {
    const n=j*columns+i;
    const a=samples[n], b=samples[n+columns], c=samples[n+1], d=samples[n+columns+1];
    wet(a,b,c);wet(c,b,d);
  }
  batch(THREE,group,'chung-chi-water',water,shades,.33);
  return patch;
}

function batch(THREE,group,name,points,colors,roughness) {
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
    side:THREE.DoubleSide, vertexColors:true, roughness,
  }));
  mesh.name=name;
  mesh.receiveShadow=true;
  group.add(mesh);
}

// Both approaches share their final level with the concrete arch.
// The 10 m span runs south to north in the campus pedestrian graph.
function arch(t) {
  return mix(44.38,45.66,t)+4.16*t*(1-t);
}
export function fitLittleBridge(id,run) {
  if (id===219389533) {
    for (const p of run) p.y=sceneY(arch(p.d/run.at(-1).d));
  } else if (id===1379216535 || id===1379216536) {
    const north=id===1379216535;
    const tip=north ? run[0] : run.at(-1);
    tip.nx=.82*SCALE;
    tip.nz=0;
    // Hold the landing over the cut bank until the path meets dry ground.
    const landing=sceneY(arch(north ? 1 : 0));
    const join=north ? run.find(p=>p.d>7*SCALE) : null;
    for (const p of run) {
      const distance=Math.abs(p.d-tip.d);
      if (north && p.d<=join.d) {
        p.bankApproach=true;
        p.y=mix(landing,join.y,p.d/join.d);
      } else if (!north) p.y=mix(landing,p.y,distance/(8*SCALE));
    }
  }
}

const shift=([e,s,h],d)=>[e,s,h+d];
function bridgeRails({tube,guard,face,ground,surfaces}) {
  const red=0xa5273d;
  for (const x of [251.19,252.61]) {
    const at=(t,h)=>[x,2072.5-10*t,arch(t)+h];
    for (const h of [.4,.94]) {
      tube(Array.from({length:25},(_,i)=>at(i/24,h)),h>.5 ? .052 : .039,red);
    }
    for (const i of [0,1,1.94,2.06,3,3.94,4.06,5,6]) {
      tube([at(i/6,-.08),at(i/6,.96)],.048,red);
    }
    guard(at(.014,0),at(.986,0));
  }
  // Short cable return above the cut bank. Use the same mitres as
  // the path rather than sending a straight railing across the turn.
  const cable=[[251.19,2062.5,arch(1)]];
  for (let i=1;i<=4;i++) {
    const x=251.9-9.3*i/9,s=2062.5-9.2*i/9;
    const y=surfaces.height(...surveyToScene(x,s),Infinity,'path');
    if (Number.isFinite(y)) cable.push([x-.56,s+.57,metres(y)]);
  }
  if (cable.length>1) {
    for (const h of [.29,.6,.92]) tube(cable.map(p=>shift(p,h)),.014,0x898981);
    for (let i=1;i<cable.length;i++) {
      guard(cable[i-1],cable[i]);
      tube([shift(cable[i],-.06),shift(cable[i],.98)],.041,0x594438);
    }
  }
  const lamp=[252.96,2061.47,ground(252.96,2061.47)];
  tube([shift(lamp,-.35),shift(lamp,3.06)],.042,0x343d36);
  tube([shift(lamp,2.93),shift(lamp,3.19)],.17,0xe1dfc8);
  tube([shift(lamp,3.19),shift(lamp,3.25)],.19,0x343d36);
  for (const s of [2062.5,2072.5]) {
    const top=arch(s===2062.5 ? 1 : 0)-.3;
    const ring=[[251.08,s-.17],[252.72,s-.17],[252.72,s+.17],[251.08,s+.17]];
    for (const [i,a] of ring.entries()) {
      const b=ring[(i+1)%4];
      face(0x948b7d,[...a,top],[...b,top],[...b,ground(...b)-.5],[...a,ground(...a)-.5]);
    }
  }
}

// Follow the outside edge of the actual paving, including its turn at
// the culvert. A straight line here would cut across both footways.
function roadGuards({surfaces,tube,face,guard}) {
  const steel=0xb1b9b9;
  for (const side of [-1,1]) {
    const line=[];
    // The stream crosses at an angle. On the pond side the drop
    // extends three bays farther along the curved pavement.
    const bays=side<0 ? 5 : 8;
    for (let i=0;i<=bays;i++) {
      const d=i*2.1-(side<0 ? 6.25 : 5);
      let last;
      for (let w=3.3;w<=7;w+=.06) {
        const x=313.7+d*.6+side*.8*w,s=2111-d*.8+side*.6*w;
        const y=surfaces.height(...surveyToScene(x,s),Infinity,'campus-sidewalks');
        if (Number.isFinite(y)) last=[x,s,metres(y)];
      }
      if (last) line.push(last);
    }
    if (line.length<2) continue;
    for (const h of [.12,.55,1.07]) tube(line.map(p=>shift(p,h)),.03,steel);
    for (const [i,a] of line.entries()) {
      tube([shift(a,-.12),shift(a,1.07)],.042,steel);
      if (!i) continue;
      const b=line[i-1];
      guard(a,b);
      // Fine mesh retained as thin strips between the round members.
      for (let k=1;k<17;k++) {
        const p=a.map((v,j)=>mix(v,b[j],k/17));
        const q=a.map((v,j)=>mix(v,b[j],k/17+.006));
        face(0x8e9899,shift(p,.12),shift(q,.12),shift(q,1.07),shift(p,1.07));
      }
      for (let k=0;k<7;k++) {
        const h=.24+k*.115;
        face(0x8e9899,shift(a,h),shift(b,h),shift(b,h+.011),shift(a,h+.011));
      }
    }
  }
}

function streamGarden({ground,face,surfaces}) {
  let seed=219389533;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const choose=list=>list[Math.floor(random()*list.length)];
  // Low asymmetrical masses with darker wet feet and broken upper faces.
  function rock(x,s,r) {
    const bed=section(x,s);
    if (!bed || bed.road<6+r || Math.abs(x-251.9)<1.1+r) return;
    const y=ground(x,s);
    if (metres(surfaces.height(...surveyToScene(x,s)))>y+.05) return;
    const h=Math.max(y,bed.level-.14)+r*(.36+.5*random());
    const shade=choose([0x94877a,0x827e73,0xa99e8b,0x737875,0x8b8776]);
    const colour=choose([shade,shade,0x677448,0x898575]);
    const turn=random()*6.28, w=.57+.32*random();
    const ring=Array.from({length:6},(_,i)=>{
      const a=turn+i*Math.PI/3,l=r*(.76+random()*.41);
      const dx=Math.cos(a)*l,dz=Math.sin(a)*l*w;
      return [[x+dx,s+dz,Math.min(y,ground(x+dx,s+dz))-.41],
        [x+dx,s+dz,h-r*(.23+.32*random())],
        [x+.64*dx+.06*r,s+.67*dz,h-r*.23*random()]];
    });
    for (const [i,a] of ring.entries()) {
      const b=ring[(i+1)%ring.length];
      face(0x535654,a[0],b[0],b[1],a[1]);
      face(shade,a[1],b[1],b[2],a[2]);
      face(colour,a[2],b[2],[x,s,h]);
    }
  }
  // Two short rock shelves upstream of Little Bridge, then the broad
  // inside bend, the shallows at the road and the head of the pond.
  for (const [e,s,r] of [[219,2060,1],[232,2064.8,.85],[241,2061.5,1.45],
    [243,2065.4,1.25],[246,2061.8,1.6],[247,2065.1,1.3],[249,2065.5,.8],
    [256,2063.8,1.15],[260,2069,1.3],[270,2071.4,1.1],[276,2084,1.4],
    [277.8,2093,1.05],[275.5,2100,.9],[287,2105,1.2],[295,2110,1.3],
    [301,2107,1.4],[325,2113.7,1.15],[333,2109,1.2],[339,2117,1.28],
    [343.4,2110.7,1],[348.4,2107.2,1.12],[350.9,2110.7,.72],[363.4,2107.7,.83]]) {
    rock(e,s,r);
    for (let k=0;k<7;k++) {
      const a=random()*6.28,d=(.8+random()*1.38)*r;
      rock(e+Math.cos(a)*d,s+Math.sin(a)*d,r*(.23+.48*random()));
    }
  }
  // Broken foam across the two shallow drops. Use the same diagonal as
  // the wet triangles when laying a tapered ripple over a change in grade.
  function skim(x,s) {
    const a=Math.floor(x),b=Math.floor(s),u=x-a,v=s-b;
    const level=(i,j)=>section(a+i,b+j).level;
    const h=u+v<=1 ? level(0,0)*(1-u-v)+level(1,0)*u+level(0,1)*v
      : level(1,1)*(u+v-1)+level(1,0)*(1-v)+level(0,1)*(1-u);
    return [x,s,h+.022];
  }
  for (const x of [242,246]) {
    for (let i=0;i<68;i++) {
      const s=2062.3+2.37*random(),w=.018+.05*random(),t=random();
      const a=x+t,b=Math.min(x+1,a+.13+random()*.56);
      const colour=choose([0xb8dbcc,0x81b3ab,0xc6ddd7,0x8dbbad]);
      face(colour,skim(a,s),skim((a+b)/2,s+w),skim(b,s+.4*w),skim(b-.065,s-.1*w));
      const r=x+1+.42*random();
      face(colour,skim(r,s),skim(r+.12,s+2*w),skim(r+random()*.39,s+.08));
    }
    for (const s of [2062.1,2064.8]) {
      rock(x+.55,s,.76);
      for (let i=0;i<9;i++) rock(x+.55+random()*1.5,s+random()-.5,.2+.44*random());
    }
  }

  // Understorey on the steep sides, low at the water and taller behind.
  // The same faceted crowns form the hedge behind the edge of the lawn.
  function shrub(x,s,y,r,c) {
    const ring=Array.from({length:6},(_,j)=>{
      const a=j*Math.PI/3,w=r*(.83+.27*random());
      return [x+w*Math.cos(a),s+w*Math.sin(a),y+r*(random()*.42+.17)];
    });
    for (let i=0;i<6;i++) {
      const p=ring[i],q=ring[(i+1)%6];
      face(c,p,q,[x,s,y-r]);
      face(c,p,q,[x-.17*r,s,y+r*.95]);
    }
  }
  for (const [x,s] of [[205,2054],[218,2062],[234,2063],[244,2063.5],[248,2064],
    [257,2066],[267,2071],[277,2087],[276,2098],[297,2108],[333,2111],[347,2113]]) {
    for (let i=0;i<55;i++) {
      const e=x+random()*14-7,z=s+random()*14-7;
      const bed=section(e,z);
      if (!bed || bed.distance<.15 || bed.distance>4.2 || bed.road<6) continue;
      const y=ground(e,z),r=.3+random()*.74;
      if (metres(surfaces.height(...surveyToScene(e,z)))>y+.08) continue;
      shrub(e,z,y,r,choose([0x40683b,0x3d6229,0x628136,0x4f7439,0x306343]));
    }
  }
  for (let i=0;i<25;i++) {
    const e=379.8+.33*i,z=2131-.64*i;
    shrub(e,z,ground(e,z)+.18,.62,i%3 ? 0x476930 : 0x4b7131);
  }
  // Sparse sedges in damp soil, with clusters of pads on still water.
  for (let i=0;i<1250;i++) {
    const x=201+random()*176,s=2052+random()*80;
    const b=section(x,s);
    if (!b || b.distance<.05 || b.distance>2.1 || b.road<6 || Math.abs(x-252)<2) continue;
    const y=ground(x,s);
    if (metres(surfaces.height(...surveyToScene(x,s)))>y+.1) continue;
    for (let k=0;k<11;k++) {
      const a=random()*6.28,l=.24+.51*random(),u=Math.sin(a),v=Math.cos(a);
      face(choose([0x657b36,0x839947,0x426540]),[x+v*.1,s-u*.1,y-.14],
        [x-v*.1,s+u*.1,y-.14],[x+l*u,s+l*v,y+l*(.6+random()*.6)]);
    }
  }
  for (const [e,z] of [[355,2111],[360,2119],[368,2111],[371,2127],[363,2127],[374,2120]]) {
    for (let n=0;n<27;n++) {
      const x=e+4*(random()-.5),s=z+4*(random()-.5),r=.14+.23*random();
      if (x<353.3 || section(x,s)?.distance>-.55) continue;
      const h=poolLevel+.024+n*.0006,colour=choose([0x49844b,0x79994d,0x77a060]),a=random()*6.28;
      const rim=k=>[x+r*Math.cos(a+k*.75),s+r*Math.sin(a+k*.75),h];
      for (let j=0;j<7;j++) face(colour,[x,s,h],rim(j),rim(j+1));
      if (n%8===0) for (let j=0;j<6;j++) {
        const petal=t=>[x+.11*Math.cos(t),s+.11*Math.sin(t),h+.092];
        face(0xffdcd9,[x,s,h+.01],petal(j),petal(j+.95));
      }
    }
  }
}

export function addStreamDetails(THREE,group,surfaces,barriers) {
  const points=[],colors=[],palette=new Map();
  function face(c,a,b,d,f) {
    if (!palette.has(c)) palette.set(c,new THREE.Color(c));
    const color=palette.get(c);
    for (const [x,s,h] of f ? [a,b,d,a,d,f] : [a,b,d]) {
      const [e,z]=surveyToScene(x,s);
      points.push(e,sceneY(h),z);
      colors.push(color.r,color.g,color.b);
    }
  }
  const tube=(line,r,c)=>railTube(THREE,face,line,r,c);
  function guard(a,b) {
    const k=.046/Math.hypot(b[0]-a[0],b[1]-a[1]);
    const at=([x,s],sign)=>[x+sign*k*(a[1]-b[1]),s+sign*k*(b[0]-a[0])];
    barriers.push([at(a,-1),at(a,1),at(b,1),at(b,-1)]);
  }
  const ground=(x,s)=>metres(surfaces.terrain(...surveyToScene(x,s)));
  const detail={ground,face,tube,guard,surfaces};
  bridgeRails(detail);
  roadGuards(detail);
  streamGarden(detail);
  batch(THREE,group,'chung-chi-stream-details',points,colors,.86);
}
