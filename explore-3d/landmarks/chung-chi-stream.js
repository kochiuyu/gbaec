// Little Bridge to the pond beside the Chung Chi Staff Club.
// Cross sections in local east/south metres, full width, and water level
// in the existing campus model. See data/campus-detail.md for the survey.
import { terrainPatch } from '../receiving-hill.js?terrace=1';
import { railTube } from './library-rails.js';
import { SCALE, surveyToScene } from './survey-building.js';

const stream = [
  [196.9,2047.6,2.8,53.35],[198,2049.9,4.1,52.8],[200,2052.4,2.5,52.2],[205.9,2055.8,1.7,51.2],[214.1,2060,1.5,50],
  [219.5,2061.2,3.1,49.1],[225.3,2062.7,3.5,47.8],[232.3,2063.4,3.2,45.24],
  [239.4,2063.3,4,44.15],[242,2063.4,4,44.1],[243,2063.5,4,43.37],
  [246,2063.6,4.1,43.34],[247,2063.7,4.1,42.22],[249.5,2063.9,4,42.08],
  [251.9,2064.9,3.6,42.04],[254.1,2065.1,3.6,42],[258.4,2066.7,5.1,41.3],
  [263.5,2068.9,4,40.9],[270,2073.1,2.9,39.8],[274.8,2077.1,3,38.6],
  [277.2,2080.7,3.1,37.5],[277.7,2085.5,3.9,36.6],[276.7,2089.6,4.1,36.2],
  [275,2094.6,3.7,35.6],[275.4,2098.1,3,34.9],[279,2101.5,3,34.5],
  [286.2,2106.9,5.2,32.8],[291.5,2107.6,4.5,32.3],[295.7,2108,6.5,30.8],
  [300,2109.6,6.7,29.6],[305.6,2109.3,4.7,29.45],[310.6,2109.4,4.5,29.3],
  [318.9,2111.1,4.6,27.8],[321,2111.2,5,27.5],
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

// On the straight reaches, take the grade perpendicular to the flow.
// Nearest *bank* switches between wide and narrow sections midstream
// and would give two different water levels at the same cross section.
const ledges=stream.filter(([x])=>x>=232 && x<=255).map(([x,,,h])=>[x,h]);
const shallows=stream.filter(([x])=>x>=286).map(([x,,,h])=>[x,h]).concat([
  [328,26],[332,24.8],[339.6,23.64],
  [344,23.3],[350,21.53],[351,poolLevel],
]);
function grade(profile,x) {
  for (let i=1;i<profile.length;i++) {
    const a=profile[i-1],b=profile[i];
    if (x<=b[0]) return mix(a[1],b[1],(x-a[0])/(b[0]-a[0]));
  }
  return profile.at(-1)[1];
}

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
      if (!pool) level=mix(h,k,t);
    }
  }
  if (inside) distance=-distance;
  if (distance>9) return;
  if (x>=232.3 && x<=254.1) level=grade(ledges,x);
  if (pool || (x>286.2 && s>2100)) level=grade(shallows,x);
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
  const shaded=new THREE.Color(0x384439), rim=new THREE.Color(0x797e5b);
  const colour=new THREE.Color(), edge=new THREE.Color();
  function vertex([x,s,h,d]) {
    const [e,z]=surveyToScene(x,s);
    water.push(e,sceneY(h),z);
    const shade=clamp((274-x)/18);
    colour.copy(deep).lerp(shaded,shade);
    colour.lerp(edge.copy(shoal).lerp(rim,shade),clamp(1+d+.04*Math.sin(x*.54+Math.sin(.7*s))));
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
  return 44.38+.91*t+2.30*t*(1-t);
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
      // Retain the whole first leg over the rocky bank, including the
      // section just past the end of the landing blend.
      if (north && p.d<13.1*SCALE) p.bankApproach=true;
      if (north && p.d<=join.d) {
        p.y=mix(landing,join.y,p.d/join.d);
      } else if (!north) p.y=mix(landing,p.y,distance/(8*SCALE));
    }
  }
}

const shift=([e,s,h],d)=>[e,s,h+d];
function bridgeRails({tube,guard,face,ground,surfaces}) {
  const red=0x9e233c;
  for (const x of [251.19,252.61]) {
    const at=(t,h,dx=0)=>[x+dx,2072.5-10*t,arch(t)+h];
    // Red pipe fixed to a narrow upstand on the arch. The pipes
    // overrun the end posts slightly on the north landing.
    for (const [h,r] of [[.51,.03],[.97,.045]]) {
      const rail=Array.from({length:25},(_,i)=>at(i/24,h));
      tube([...rail,at(1.014,h)],r,red);
    }
    for (const i of [0,1,1.94,2.06,3,3.94,4.06,5,6]) {
      tube([at(i/6,.09),at(i/6,.98)],.043,red);
    }
    for (let i=0;i<24;i++) {
      const a=i/24,b=(i+1)/24;
      face(0xaaa89e,at(a,.1,-.1),at(a,.1,.1),at(b,.1,.1),at(b,.1,-.1));
      for (const w of [-.1,.1])
        face(0x777874,at(a,.1,w),at(b,.1,w),at(b,-.02,w),at(a,-.02,w));
    }
    for (const t of [0,1])
      face(0x777874,at(t,.1,-.1),at(t,.1,.1),at(t,0,.1),at(t,0,-.1));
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
  for (let i=1;i<cable.length;i++) {
    const a=cable[i-1], b=cable[i];
    guard(a,b);
    tube([shift(b,-.06),shift(b,.98)],.035,0xacafaa);
    for (const h of [.46,.91]) {
      const chain=Array.from({length:9},(_,j)=>{
        const t=j/8;
        return shift(a.map((v,k)=>mix(v,b[k],t)),h-.55*t*(1-t));
      });
      tube(chain,.012,0x727977);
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
  // Sample the actual outer kerb along the bend. d runs uphill, w towards
  // the pond. Keep the concrete sill just inside the outside paving edge.
  function edge(d,side) {
    for (let w=side<0 ? 7 : 15;w>3;w-=.04) {
      const x=313.7+.6*d+side*.8*w,s=2111-.8*d+side*.6*w;
      const y=surfaces.height(...surveyToScene(x,s),Infinity,'campus-sidewalks');
      if (Number.isFinite(y)) return [x-side*.08,s-side*.06,metres(y)];
    }
  }
  function fence(line,mesh) {
    if (line.length<2 || line.some(p=>!p)) return;
    for (const h of mesh ? [.18,.59,1.14] : [.59,1.14]) tube(line.map(p=>shift(p,h)),.029,steel);
    for (const [i,a] of line.entries()) {
      tube([shift(a,.12),shift(a,1.14)],.037,steel);
      if (!i) continue;
      const b=line[i-1];
      guard(a,b);
      const k=.105/Math.hypot(b[0]-a[0],b[1]-a[1]);
      const lip=(p,t)=>[p[0]+t*(a[1]-b[1])*k,p[1]+t*(b[0]-a[0])*k,p[2]+.15];
      const rim=[lip(a,-1),lip(a,1),lip(b,1),lip(b,-1)];
      face(0xbeb9ae,...rim);
      for (let j=0;j<4;j++) {
        const p=rim[j],q=rim[(j+1)%4];
        face(0x99968e,p,q,shift(q,-.21),shift(p,-.21));
      }
      if (!mesh) continue;
      // Galvanised square grid between the tubes, drawn as thin strips.
      const along=t=>a.map((v,j)=>mix(v,b[j],t));
      for (let j=1;j<30;j++) {
        const p=along(j/30),q=along(j/30+.004);
        face(0x929e9f,shift(p,.18),shift(q,.18),shift(q,1.14),shift(p,1.14));
      }
      for (let j=1;j<18;j++) {
        const h=.18+j*.96/18;
        face(0x929e9f,shift(a,h),shift(b,h),shift(b,h+.007),shift(a,h+.007));
      }
    }
  }
  fence(Array.from({length:6},(_,i)=>edge(i*2.1-6.25,-1)),true);
  // Staff Club to the stair landing (230397276). Turn down its south
  // cheek, leaving the full stair mouth open before the plain pipe rail.
  const line=Array.from({length:23},(_,i)=>edge(i*1.8-1.8,1));
  const corner=line.at(-1);
  if (corner) {
    const h=surfaces.height(...surveyToScene(...corner),Infinity,'steps');
    if (Number.isFinite(h)) corner[2]=metres(h);
  }
  const foot=[346.52,2086.79];
  const y=surfaces.height(...surveyToScene(...foot),Infinity,'steps');
  if (Number.isFinite(y)) line.push([...foot,metres(y)]);
  fence(line,true);
  fence(Array.from({length:8},(_,i)=>edge(43.2+i*1.72,1)),false);
  const bin=edge(43.9,1);
  if (bin) {
    const p=[bin[0]-.24,bin[1]-.24,bin[2]];
    tube([p,shift(p,.88)],.2,0x397b9b);
    tube([shift(p,.88),shift(p,.9)],.16,0x213d49);
  }
}

function streamGarden({ground,face,tube,surfaces}) {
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
    const shade=x<251 ? choose([0x645f54,0x6f695e,0x525956,0x786c63])
      : choose([0x94877a,0x827e73,0xa99e8b,0x737875,0x8b8776]);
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
  // The nearer lip is almost straight in the upstream photograph.
  // Dark split stone covers the sloping part of the terrain mesh, with
  // individual threads of water breaking over the edge into the pool.
  for (const [x,centre,half] of [[242,2063.45,.62],[246,2063.59,1.24]]) {
    const high=grade(ledges,x)+.015,low=grade(ledges,x+1);
    const lip=x+.84;
    const stone=[0x464842,0x524e44,0x575746,0x3e423d];
    const count=Math.ceil(half*4);
    for (let i=0;i<count;i++) {
      const s=centre+half*(2*i/count-1), t=s+2*half/count;
      const e=lip-random()*.075, h=high+.025*random();
      const a=[e,s,h],b=[e,t,h];
      face(choose(stone),[x,s,high],[x,t,high],b,a);
      face(choose(stone),a,b,[e,t,low-.08],[e,s,low-.08]);
      for (const z of [s,t]) face(0x44453d,[x,z,high],[e,z,h],[e,z,low-.08]);
      rock(x+1.13,s,.22+random()*.31);
    }
    const sheen=[0xcadbd5,0x94b8b3,0xe9f0ef,0x779d97];
    for (let i=0;i<half*50;i++) {
      const s=centre+half*(2*random()-1),w=.012+.054*random();
      const tint=choose(sheen),end=x+1.05+random()*.27;
      const a=[x+.6,s,high+.052],b=[lip,s,high+.047];
      const c=[lip+.073,s,high-.036],d=[end,s+.13*random()-.065,low];
      const side=([e,z,h],r)=>[e,z+r*w,h];
      face(tint,a,b,side(b,.86));
      face(tint,b,c,side(c,.62),side(b,.86));
      face(tint,c,d,side(d,1.2),side(c,.62));
      for (let j=0;j<3;j++) {
        const e=end+random()*.51,z=s+.22*random()-.11;
        const h=grade(ledges,e)+.026;
        face(choose(sheen),[e-.06,z,h],[e,z+.078,h+.13*random()],[e+.29*random(),z+.046,h]);
      }
    }
    for (const side of [-1,1]) {
      const s=centre+half*side;
      rock(x+.5,s+.22*side,.81);
      for (let i=0;i<8;i++) rock(x+.46+random()*1.67,s+side*random()*.5,.21+.46*random());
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
      // Keep the full crown clear at the inside of tight footpath turns.
      if ([[e,z],[e+r,z],[e-r,z],[e,z+r],[e,z-r]].some(([u,v])=>
        metres(surfaces.height(...surveyToScene(u,v)))>ground(u,v)+.025)) continue;
      shrub(e,z,y,r,choose([0x40683b,0x3d6229,0x628136,0x4f7439,0x306343]));
    }
  }
  for (let i=0;i<25;i++) {
    const e=379.8+.33*i,z=2131-.64*i;
    shrub(e,z,ground(e,z)+.18,.62,i%3 ? 0x476930 : 0x4b7131);
  }

  // A pale pipe guard follows the low stone shelf beside the cascade,
  // below the red bridge. Keep the high end clear of the chapel path.
  const shelf=[[246.55,2065.72,43.66],[248.02,2065.95,43.05],[249.47,2066.28,42.89],
    [250.42,2066.57,42.85]];
  for (const h of [.43,.91]) tube(shelf.map(p=>shift(p,h)),.024,0xd2d2bd);
  for (const [i,a] of shelf.entries()) {
    tube([shift(a,-.83),shift(a,.93)],.03,0xc1c5bb);
    if (!i) continue;
    const b=shelf[i-1];
    const back=([x,s,h])=>[x,s+.57,h];
    face(0x928e77,a,b,back(b),back(a));
    face(0x56534c,a,b,shift(b,-.94),shift(a,-.94));
  }
  // Short layered outcrops and ferns on the shaded faces. Keep a clear
  // sightline through the middle of both pools from the deck.
  for (const [x,s,n] of [[236.8,2064.9,12],[241.8,2061.58,9],[244.1,2065.58,13],
    [244.1,2061.5,9],[248.5,2061.7,11],[249,2066.89,9],[253.73,2062.6,8]]) {
    for (let j=0;j<n;j++) {
      const e=x+random()*3-1.5,z=s+.85*random()-.45;
      if (j%3===0) rock(e,z,.5+.41*random());
      const y=ground(e,z);
      if (metres(surfaces.height(...surveyToScene(e,z)))>y+.02) continue;
      const r=.4+.49*random();
      shrub(e,z,y,r,choose([0x30512c,0x43582b,0x284c2e]));
      for (let k=0;k<9;k++) {
        const t=k*.7+random()*.52,u=Math.cos(t),v=Math.sin(t);
        const height=y+r*(.82+.36*random()),w=.077*r;
        const mid=[e+.47*r*u,z+.47*r*v,height];
        const tip=[e+r*u,z+r*v,height-r*(.12+.42*random())];
        for (const side of [-1,1]) {
          const edge=[mid[0]-v*w*side,mid[1]+u*w*side,height-.054];
          face(side>0 ? 0x638337 : 0x477039,[e,z,y+.21*r],edge,tip,mid);
        }
      }
    }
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
