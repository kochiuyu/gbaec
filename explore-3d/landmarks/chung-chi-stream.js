import { chapelBank } from './chapel-site.js';
// Little Bridge to the pond beside the Chung Chi Staff Club.
// Cross sections in local east/south metres, full width, and water level
// in the existing campus model. See data/campus-detail.md for the survey.
import { terrainPatch } from '../receiving-hill.js?terrace=1';
import { poolLevel, pondLawn } from './pond-walk.js';
import { railTube } from './library-rails.js';
import { SCALE, surveyToScene, sceneToSurvey } from './survey-building.js';

const stream = [
  [196.9,2047.6,2.8,46.52],[198,2049.9,4.1,46.35],[200,2052.4,2.5,46.04],[205.9,2055.8,1.7,45.93],[214.1,2060,1.5,45.4],
  [219.5,2061.2,3.1,45.37],[225.3,2062.7,3.5,45.32],[231,2063.4,3.2,44.97],[232.3,2063.4,3.2,44.21],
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
  [328,24.7],[332,23.26],[339.6,21.33],
  [344,19.86],[350,17.34],[351,poolLevel],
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
  return (s>=2142 && s<=2153 && e>=345 && e<=380)
    || (s>=2130 && s<=2148 && Math.abs(e-378)<2.5)
    || (e>=356 && e<=380 && Math.abs(s-2132.33-.22*(e-359.56))<2.2);
}

export function belowChungChiBank(e,s,feet) {
  const bed=section(e,s);
  return bed && bed.distance<.12 && bed.road>5 && feet<sceneY(bed.level+.46);
}

// Use the same one-metre triangles for the bed and its wet edge. Clip
// each face at the waterline, so neither bank can leave a floating lip.
export function chungChiValley(THREE,group,base) {
  const columns=201, rows=121, samples=[];
  const patch=terrainPatch(190,2040,columns-1,rows-1,1,(x,s)=>{
    const y=sceneY(chapelBank(x,s,metres(base(x,s)))), bed=section(x,s);
    if (!bed) {
      samples.push(null);
      return sceneY(pondLawn(x,s,metres(y),Infinity));
    }
    const {level,road,distance:d}=bed;
    // The two LiDAR epochs pick up a deeper eastern bed, and a steep
    // north bank that flattens out towards the east of the pond.
    const hollow=clamp((x-365)/5)*clamp((s-2112)/4);
    const bank=clamp((2106-s)/2)*clamp((x-338)/6)*clamp((360-x)/8);
    const depth=d<0 ? Math.max(-.88-.58*hollow,d*.61)
      : Math.min(d*(.54+.26*bank),1.4+1.3*bank);
    const edge=Math.min((x-190)/5,(road-4.8)/1.1,(8-d)/6);
    let terrain=mix(metres(y),level+depth,edge);
    // Fill the uphill side of the north landing, on the far side of
    // the chains. Carry the grass up to the path and the lamp base.
    const along=-.711*(x-251.9)-.703*(s-2062.5);
    const across=.703*(x-251.9)-.711*(s-2062.5);
    if (d>0 && across>0 && across<6 && along>-3 && along<13) {
      const blend=Math.min(1,across*1.5,(6-across)/3,(along+3)/3,(13-along)/4,d/.85);
      terrain=mix(terrain,Math.max(terrain,45.14+.235*along),blend);
    }
    const h=sceneY(pondLawn(x,s,terrain,d));
    samples.push([x,s,level,d>0 ? Math.max(0,metres(h)-level) : metres(h)-level]);
    return h;
  });
  const water=[], shades=[];
  const deep=new THREE.Color(0x306a62), shoal=new THREE.Color(0x7ba692);
  const shaded=new THREE.Color(0x304134), rim=new THREE.Color(0x626746);
  const colour=new THREE.Color(), edge=new THREE.Color();
  function vertex([x,s,h,d]) {
    const [e,z]=surveyToScene(x,s);
    water.push(e,sceneY(h),z);
    const shade=clamp((274-x)/18);
    colour.copy(deep).lerp(shaded,shade);
    colour.lerp(edge.copy(shoal).lerp(rim,shade),clamp(.81+d+.07*Math.sin(x*.54+Math.sin(.7*s))));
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
    // Both red pipes project past the end posts. Their apparent
    // diameters are similar when seen against the same upright.
    for (const [h,r] of [[.45,.036],[.97,.04]]) {
      const rail=Array.from({length:25},(_,i)=>at(i/24,h));
      tube([...rail,at(1.019,h)],r,red);
    }
    for (const i of [.108,1,1.94,2.06,3,3.94,4.06,5,6]) {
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
    // The west end meets the diagonal chain at the turn.
    guard(at(.005,0),at(x>252 ? 1.019 : 1,0));
  }
  // Short cable return above the cut bank. Use the same mitres as
  // the path rather than sending a straight railing across the turn.
  const cable=[[251.19,2062.5,arch(1)]];
  for (let i=1;i<=7;i++) {
    const x=251.9-9.3*i/9,s=2062.5-9.2*i/9;
    const y=surfaces.height(...surveyToScene(x,s),Infinity,'path');
    if (Number.isFinite(y)) cable.push([x-.56,s+.57,metres(y)]);
  }
  chainReturn(cable,tube,guard);
  for (const b of cable.slice(1))
    tube([shift(b,-.06),shift(b,.98)],.035,0xacafaa);
  const lamp=[252.96,2061.47,arch(1)];
  tube([[lamp[0],lamp[1],ground(lamp[0],lamp[1])-.15],shift(lamp,3.06)],.042,0x343d36);
  tube([shift(lamp,2.87),shift(lamp,2.96)],.14,0x343d36);
  for (let i=0;i<7;i++)
    tube([shift(lamp,2.96+i*.055),shift(lamp,3.015+i*.055)],
      .195-.009*(i-3)**2,i%2 ? 0xe2e2d5 : 0xf5f2df);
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
function roadGuards({surfaces,tube,face,guard},stairRails) {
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
  // The mesh returns across the whole south cheek to the first stair
  // post. The last two metres sit beyond the pavement, on the landing.
  for (const foot of [[346.52,2086.79],[347.52,2086.44],[348.50,2086.12]]) {
    const y=surfaces.height(...surveyToScene(...foot),Infinity,'steps');
    if (Number.isFinite(y)) line.push([...foot,metres(y)]);
  }
  // Continue the last panel to the actual stair rail, even when the
  // curved pavement moves its first post a fraction of a metre.
  const end=stairRails[1]?.[0];
  if (end) line.push([...sceneToSurvey(end[0],end[2]),metres(end[1])]);
  fence(line,true);
  fence(Array.from({length:8},(_,i)=>edge(43.2+i*1.72,1)),false);
  // Three open bays along the roadside kerb opposite the bin. Both
  // ends round down into the pavement without the forest-side sill.
  const bays=[42.6,43.8,45,46.2].map(d=>{
    const bank=edge(d,1);
    if (!bank) return;
    const x=bank[0]-.8*1.50,s=bank[1]-.6*1.50;
    const y=surfaces.height(...surveyToScene(x,s),Infinity,'campus-sidewalks');
    if (Number.isFinite(y)) return [x,s,metres(y)];
  });
  if (bays.every(Boolean)) {
    const bend=(a,b,h)=>a.map((v,i)=>mix(v,b[i],h));
    const [a,b,c,d]=bays;
    const rounded=(p,q)=>[p,shift(p,.82),shift(bend(p,q,.025),.89),shift(bend(p,q,.085),.92)];
    tube([...rounded(a,b),shift(b,.92),shift(c,.92),...rounded(d,c).reverse()],.026,steel);
    tube(bays.map(p=>shift(p,.46)),.023,steel);
    for (const p of [b,c]) tube([p,shift(p,.92)],.028,steel);
    for (let i=1;i<bays.length;i++) guard(bays[i-1],bays[i]);
  }
  // Two open pipes follow the stair nosings. Both the post positions
  // and the Ground view barriers come from the edges used for paving.
  for (const strip of stairRails) {
    const points=strip.map(([x,y,z])=>[...sceneToSurvey(x,z),metres(y)]);
    if (points.length<2) continue;
    for (const h of [.49,.93]) tube(points.map(p=>shift(p,h)),.025,steel);
    let since=0;
    for (const [i,p] of points.entries()) {
      if (i) {
        const q=points[i-1];
        guard(p,q);
        const length=Math.hypot(p[0]-q[0],p[1]-q[1]);
        // Interpolate intermediate uprights on the sloping through-path.
        const spans=Math.ceil(length/1.65);
        for (let j=1;j<spans;j++) {
          const foot=q.map((v,k)=>mix(v,p[k],j/spans));
          tube([shift(foot,-.05),shift(foot,.93)],.03,steel);
        }
        since+=length;
      }
      if (!i || since>=1.65 || i===points.length-1) {
        tube([shift(p,-.05),shift(p,.93)],.03,steel);
        since=0;
      }
    }
  }
  const bin=edge(43.9,1);
  if (bin) {
    const p=[bin[0]-.24,bin[1]-.24,bin[2]];
    guard([p[0]-.16,p[1]],[p[0]+.16,p[1]],.16);
    tube([p,shift(p,.88)],.2,0x397b9b);
    tube([shift(p,.88),shift(p,.9)],.16,0x213d49);
  }
}

function chainReturn(posts,tube,guard) {
  for (let i=1;i<posts.length;i++) {
    const a=posts[i-1],b=posts[i];
    guard(a,b);
    for (const h of [.46,.91]) {
      const chain=Array.from({length:9},(_,j)=>{
        const t=j/8;
        return shift(a.map((v,k)=>mix(v,b[k],t)),h-.55*t*(1-t));
      });
      tube(chain,.012,0x727977);
    }
  }
}

// Behind the main sill, the stone return crosses a small drain on
// the north bank. The opening and edge stones are photographic fits.
function stoneBanks({ground,face,tube,guard},random) {
  const stone=[0x615d50,0x827763,0x636552,0x706654,0x555747,0x8c826b];
  const pale=0xcccdb8;
  // Broken courses of fieldstone in the long chapel-side retaining wall.
  const wall=[[227,2065.1,48.2],[236,2065.7,47.51],[242,2066.1,47.13],
    [246,2066.6,46.74],[249,2067.48,46.38],[250.45,2067.9,46.13]];
  const between=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t));
  for (let i=1;i<wall.length;i++) {
    const a=wall[i-1],b=wall[i],span=b[0]-a[0];
    guard(a,b);
    const row=(t,d,back=0)=>{
      const [x,s,h]=between(a,b,t);
      return [x,s+back,h-d];
    };
    face(0x4f4a42,a,b,shift(b,-4.6),shift(a,-4.6));
    face(0x918779,a,b,row(1,0,.46),row(0,0,.46));
    face(0x615c50,row(0,0,.46),row(1,0,.46),row(1,4,.46),row(0,4,.46));
    for (const t of [0,1]) face(0x595545,row(t,0),row(t,0,.46),row(t,4,.46),row(t,4));
    for (let j=0;j<10;j++) {
      for (let u=0,v;u<.999;u=v) {
        v=Math.min(1,u+(.33+.63*random())/span);
        const d=.38*j+.02;
        if (row(u,d)[2]<ground(...row(u,d))-.25) continue;
        const p=row(u,d+.08*random(),-.023),q=row(v,d+.05*random(),-.021);
        const r=row(v,d+.35,-.032),s=row(u,d+.35,-.028);
        const c=row((u+v)/2,d+.19,-.045-.07*random());
        const shade=stone[Math.floor(random()*stone.length)];
        face(shade,p,q,c);
        face(shade,q,r,c);
        face(0x504e44,r,s,c);
        face(shade,s,p,c);
      }
    }
  }
  const at=(u,v,h)=>[244.24+u*.94+v*.34,2061.86-u*.34+v*.94,43.33+h];
  const rim=(u,h)=>at(u,0,h);
  const top=.98;
  const width=1.63;
  const left=rim(-width,top),right=rim(width,top);
  face(0x988f77,left,right,at(width,-1.55,top),at(-width,-1.55,top));
  for (const side of [-1,1]) {
    const u=width*side;
    face(0x655e50,rim(u,top),rim(u,-.33),rim(.61*side,-.33),rim(.61*side,top));
    face(0x555047,rim(u,top),rim(u,-.33),at(u,-1.55,-.33),at(u,-1.55,top));
  }
  for (const side of [-1,1]) {
    for (let i=0;i<4;i++) {
      for (let j=0;j<3;j++) {
        const u=side*(.64+j*.33),v=u+side*.31,h=-.06+i*.25;
        face(stone[(i+2*j)%6],at(u,.02,h),at(v,.02,h-.02),at(v,.02,h+.23),at(u,.025,h+.21));
      }
    }
  }
  const archPoint=(i,r,v=0)=>at(r*Math.cos(i*Math.PI/10),v,-.04+r*.96*Math.sin(i*Math.PI/10));
  for (let i=0;i<10;i++) {
    const p=archPoint(i,.61),q=archPoint(i+1,.61);
    face(0x756b57,p,q,rim(.61*Math.cos((i+1)*Math.PI/10),top),rim(.61*Math.cos(i*Math.PI/10),top));
    face(stone[i%stone.length],archPoint(i,.61,.015),archPoint(i+1,.61,.015),
      archPoint(i+1,.82,.02),archPoint(i,.82,.02));
    face(0x332f26,p,q,archPoint(i+1,.61,-.35),archPoint(i,.61,-.35));
    face(0x171e17,archPoint(i,.61,-.35),archPoint(i+1,.61,-.35),at(0,-.35,-.31));
  }
  face(0x1b211c,rim(-.61,-.04),rim(.61,-.04),rim(.61,-.25),rim(-.61,-.25));
  for (const v of [-.09,-1.46]) {
    const posts=[-1.5,0,1.5].map(u=>at(u,v,top));
    for (const p of posts) tube([p,shift(p,.92)],.029,0x858473);
    chainReturn(posts,tube,guard);
  }
  // Pale parallel tubes above the narrow stone shelf south of the fall.
  const shelf=[[246.55,2065.72,43.66],[248.02,2065.95,43.05],[249.47,2066.28,42.89],
    [250.42,2066.57,42.85]];
  for (const h of [.43,.91]) tube(shelf.map(p=>shift(p,h)),.024,pale);
  const foot=([x,s])=>[x,s,ground(x,s)-.18];
  const close=(a,b,c)=>face(c,a,b,foot(b),foot(a));
  const back=([x,s,h])=>[x,s+.57,h];
  for (const [i,a] of shelf.entries()) {
    tube([foot(a),shift(a,.93)],.03,0xc1c5bb);
    if (!i || i===shelf.length-1) close(a,back(a),0x655e4e);
    if (!i) continue;
    const b=shelf[i-1];
    guard(a,b);
    face(0x928e77,a,b,back(b),back(a));
    close(a,b,0x56534c);
    close(back(b),back(a),0x685f4b);
  }
}

// The lower cascade has one split slab, then broken wedges in the
// current. Keep their silhouettes and the open throat independent of
// the scattered stones on the surrounding banks.
function fallRocks({face,ground}) {
  // Faceted slabs, local offsets left/right across the lip and downstream.
  function slab(e,s,base,height,outline,moss) {
    const cap=outline.map(([x,z,h])=>[e+x,s+z,base+h*height]);
    const tip=[e,s,base+height];
    const feet=cap.map(([x,z])=>[x,z,Math.min(base-.15,ground(x,z)-.1)]);
    for (const [i,p] of cap.entries()) {
      const j=(i+1)%cap.length, q=cap[j];
      const colour=moss && (i===1 || i===4) ? 0x627637 : i%2 ? 0x3b433e : 0x55554b;
      const split=p.map((v,k)=>.41*v+.44*q[k]+.15*tip[k]);
      split[2]-=.085*height;
      face(colour,tip,p,split);
      face(i%2 ? 0x475040 : colour,tip,split,q);
      face(moss && !i ? 0x45562a : 0x333930,p,q,split);
      face(i%2 ? 0x313733 : 0x292e29,p,q,feet[j],feet[i]);
    }
  }
  const wedge=[[-.46,-.33,.85],[.32,-.23,.41],[.56,.11,.29],[.03,.34,.73],[-.34,.25,.62]];
  slab(246.93,2064.89,42.14,1.17,[[-.74,-.19,.94],[.18,-.53,.59],[.63,-.24,.35],
    [.77,.34,.22],[.12,.62,.78],[-.41,.32,.92]],true);
  face(0x262c27,[246.93,2064.89,43.32],[247.56,2064.65,42.56],[247.21,2064.97,43.03]);
  // Layered, fractured face of the triangular slab left of the flow.
  const a=[247.20,2065.36,43.10],b=[247.69,2064.61,42.78],c=[247.59,2064.96,42.29];
  const split=[247.52,2064.98,42.81];
  face(0x67675e,a,b,split);
  face(0x363934,b,c,split);
  face(0x46483f,c,a,split);
  face(0x23281f,b,[247.53,2064.96,42.85],[247.44,2065.13,42.65]);
  slab(247.48,2063.93,42.14,.69,wedge,false);
  slab(247.93,2063.26,42.08,.38,wedge,false);
  slab(248.48,2064.05,42.03,.32,wedge,false);
  slab(249.08,2062.91,42,.44,wedge,true);
  slab(246.94,2062.31,42.14,.89,wedge,true);
  // The foreground has a broad green block on the right and smaller
  // angular stones around the open tongue of water between the banks.
  const block=[[-.42,-.49,.55],[.18,-.52,.83],[.58,-.1,.57],[.46,.34,.75],[-.28,.49,.63],[-.55,.11,.68]];
  slab(249.06,2062.69,42.04,.69,block,true);
  slab(247.47,2062.17,42.16,.74,block,true);
  slab(247.89,2064.78,42.12,.38,block,false);
  slab(248.58,2065.35,42.06,.49,block,true);
  slab(248.9,2064.67,42.05,.29,wedge,false);
  // Key the masonry arch into both banks. Keep the mouth and the
  // chain-lined deck open. The west boulder projects into the pool.
  slab(243.12,2062.56,43.30,.98,block,true);
  slab(243.56,2062.58,43.28,.62,wedge,true);
  slab(242.76,2061.94,43.31,1.08,block,true);
  slab(245.54,2061.66,43.26,.84,block,true);
  slab(245.18,2061.98,43.26,.54,wedge,true);
  slab(245.83,2061.33,43.28,1.03,block,true);
}

function streamGarden(detail) {
  const {ground,face,tube,surfaces,guard}=detail;
  const onShelf=(e,s,r)=>e+r>246.5 && e-r<250.48 && s+r>2065.6+.21*(e-246.5) && s-r<2066.36+.21*(e-246.5);
  const opening=(e,s,r)=>e+r>242.6 && e-r<245.95 && s+r>2059.7 && s-r<2062.5;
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
    if (onShelf(x,s,r) || opening(x,s,r)
      || (x+r>245.9 && x-r<249 && s+r>2062.3 && s-r<2065.18)) return;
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
    [243,2065.4,1.25],[246.5,2061.63,.76],[247,2065.1,.61],[249,2065.5,.8],
    [256,2063.8,1.15],[260,2069,1.3],[270,2071.4,1.1],[276,2084,1.4],
    [277.8,2093,1.05],[275.5,2100,.9],[287,2105,1.2],[295,2110,1.3],
    [301,2107,1.4],[325,2113.7,1.15],[333,2109,1.2],[339,2117,1.28],
    [343.4,2110.7,1],[348.4,2107.2,1.12],[350.9,2110.7,.72],[360.9,2105.61,.78]]) {
    rock(e,s,r);
    for (let k=0;k<7;k++) {
      const a=random()*6.28,d=(.8+random()*1.38)*r;
      rock(e+Math.cos(a)*d,s+Math.sin(a)*d,r*(.23+.48*random()));
    }
  }
  // The nearer lip is almost straight in the upstream photograph.
  // Dark split stone covers the sloping part of the terrain mesh, with
  // individual threads of water breaking over the edge into the pool.
  for (const [x,centre,half] of [[231,2063.4,.54],[242,2063.45,.63],[246,2063.59,1.24]]) {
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
    const throat=x===246 ? .58 : .26;
    for (let i=0;i<half*65;i++) {
      // The split rock divides the main fall into two ribbons. Retain a
      // few much thinner rivulets across the rest of the wet crest.
      const u=2*random()-1,thin=i%6===0;
      const spread=x===246 ? (u<.25 ? .62*u-.05 : .44*u+.11) : u*throat;
      const s=centre+(thin ? half*u : spread),w=(.018+.061*random())*(thin ? .32 : 1);
      const tint=choose(sheen),end=x+1.22+random()*.42;
      const a=[x+.6+.11*Math.sin(i*15),s,high+.052],b=[lip,s,high+.047];
      const c=[lip+.073,s,high-.036],d=[end,s+.13*random()-.065,low];
      const side=([e,z,h],r)=>[e,z+r*w,h];
      face(tint,a,b,side(b,.86));
      face(tint,b,c,side(c,.62),side(b,.86));
      const knee=[lip+.19,s+.04*random(),mix(high,low,.41+random()*.2)];
      face(tint,c,knee,side(knee,.88),side(c,.62));
      face(tint,knee,d,side(d,1.34),side(knee,.88));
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
    if (onShelf(x,s,r) || opening(x,s,r)) return;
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
      if (onShelf(e,z,r) || opening(e,z,r)) continue;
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
    if (onShelf(x,s,.47) || opening(x,s,.47)) continue;
    if (!b || b.distance<.05 || b.distance>2.1 || b.road<6 || Math.abs(x-252)<2) continue;
    const y=ground(x,s);
    if (metres(surfaces.height(...surveyToScene(x,s)))>y+.1) continue;
    for (let k=0;k<11;k++) {
      const a=random()*6.28,l=.24+.51*random(),u=Math.sin(a),v=Math.cos(a);
      face(choose([0x657b36,0x839947,0x426540]),[x+v*.1,s-u*.1,y-.14],
        [x-v*.1,s+u*.1,y-.14],[x+l*u,s+l*v,y+l*(.6+random()*.6)]);
    }
  }
  const pads=[];
  for (const [e,z] of [[355,2111],[360,2119],[368,2111],[371,2127],[363,2127],[374,2120]]) {
    for (let n=0;n<27;n++) {
      const x=e+4*(random()-.5),s=z+4*(random()-.5),r=.14+.23*random();
      if (x<353.3 || section(x,s)?.distance>-.55) continue;
      if (pads.some(([a,b,w])=>Math.hypot(a-x,b-s)<.91*(r+w))) continue;
      pads.push([x,s,r]);
      const h=poolLevel+.024+n*.0006,colour=choose([0x49844b,0x79994d,0x77a060]),a=random()*6.28;
      const rim=k=>[x+r*Math.cos(a+k*.75),s+r*Math.sin(a+k*.75),h];
      for (let j=0;j<7;j++) face(colour,[x,s,h],rim(j),rim(j+1));
      if (n%8===0) for (let j=0;j<6;j++) {
        const petal=t=>[x+.11*Math.cos(t),s+.11*Math.sin(t),h+.092];
        face(0xffdcd9,[x,s,h+.01],petal(j),petal(j+.95));
      }
    }
  }
  stoneBanks(detail,random);
  fallRocks(detail);
  // Short broken ripples on the downstream faces, draped on the same
  // gradient as the bed mesh. Keep the pools between the sills still.
  for (const [x,s,w] of [[243.65,2063.38,.44],[247.78,2063.57,.86],[248.4,2063.74,.57]]) {
    for (let i=0;i<16;i++) {
      const t=i*2.40, r=w*(1+i/11);
      const p=(a,k)=> {
        const e=x+.78*k*Math.cos(a);
        return [e,s+.72*k*Math.sin(a),grade(ledges,e)+.012];
      };
      face(i%2 ? 0x7e9984 : 0x98aba0,p(t,r),p(t+.18,r+.02),p(t+.39,r),p(t+.18,r-.014));
    }
  }
  // Tree groups fitted to the shaded margins in 7-NE-22A. The mesh
  // resolves canopy, not individual trunks. Leave the southern deck
  // and the water over the east end of the sill open to the sky.
  function overhang(x,s,dx,dz,height,r) {
    const y=ground(x,s);
    const start=[x,s,y-.32],fork=[x+dx*.33,s+dz*.33,y+height*.35];
    tube([start,fork],r*.054,0x504534);
    guard([x-.12,s],[x+.12,s],.14);
    for (let i=0;i<4;i++) {
      const t=i*1.65+random()*.42;
      const u=Math.cos(t), v=Math.sin(t);
      const end=[x+dx+r*u*.69,s+dz+r*v*.69,y+height*(.62+.23*random())];
      const knee=[fork[0]+u*.85,fork[1]+v*.8,fork[2]+height*.16];
      tube([fork,knee,end],r*.026,0x564838);
      shrub(...end,r*(.77+.31*random()),choose([0x234c30,0x34582b,0x31552f,0x224632]));
      for (const side of [-1,1]) {
        const twig=[end[0]+r*u*.56+side*v,end[1]+r*v*.56-side*u,end[2]-r*.38];
        shrub(...twig,r*.62,choose([0x386238,0x477537,0x40672c]));
      }
    }
    shrub(x,s,y+.47,1.05,0x305431);
  }
  for (const tree of [
    [238,2061,1,2,21,4.2],[243,2059.48,2,2,19,4],[248,2062,1,1,14,2.7],
    [253.92,2062.2,-1,.5,13,3.1],[254.64,2069.8,1,-1,17,3.4],
    [349.34,2122,2,-2,15,3.6],[353.5,2124,2,-3,14,3.3],
    [358.17,2124,1,-3,10.4,2.5],[345.5,2103.76,1,-1,15,3.4],
    [375.1,2115.8,-2,2,9,2.75],
  ]) overhang(...tree);
  // Ground-cover wraps around the masonry, leaving a dark opening
  // and clear tops to both falls. Small fronds break up the bank line.
  for (const [x,s,r,count] of [
    [244.7,2065.49,.63,8],[242.5,2065.46,.85,10],[238.7,2065.38,.56,11],
    [242.11,2061.92,.78,13],[246.19,2061.48,.82,10],[248.05,2061.41,1.14,16],
    [249.66,2061.95,.85,12],[249.92,2062.63,.69,8],[245.95,2065.24,.48,8],
    [241.86,2059.5,1.06,16],[237.5,2061.38,.84,16],[233.03,2061.36,1.25,12],
    [254.02,2061.25,1.07,14],[254.2,2064.04,1.1,12],[254.18,2068.9,1.11,12],
    [347.72,2120.68,.88,10],[351.1,2121.65,.84,8],[358.54,2122.6,.74,7],
    [354.2,2125.9,.75,9],[374.8,2116.06,1.24,14],[368.2,2107.9,.99,10],
  ]) {
    for (let i=0;i<count;i++) {
      const e=x+random()*1.7-.85, z=s+random()*1.08-.54;
      const y=ground(e,z),size=r*(.31+random()*.53);
      const bed=section(e,z);
      if (!bed || bed.distance<-.28 || onShelf(e,z,size)
        || metres(surfaces.height(...surveyToScene(e,z)))>y+.03) continue;
      const shade=choose([0x2d582c,0x1d4523,0x496827,0x2c532a,0x346335]);
      shrub(e,z,y+.39*size,size,shade);
      if (i%3) continue;
      for (let j=0;j<9;j++) {
        const theta=.7*j+.3*random(),w=size*(.69+.51*random());
        const dx=Math.cos(theta)*w,dz=Math.sin(theta)*w;
        const mid=[e+dx*.54,z+dz*.54,y+size*1.52];
        const tip=[e+dx,z+dz,y+size*(.63+.61*random())];
        for (const side of [-1,1]) {
          const p=[mid[0]-.08*dz*side,mid[1]+.08*dx*side,mid[2]-.066];
          face(side<0 ? 0x4d7d37 : 0x789243,[e,z,y+.75*size],p,tip,mid);
        }
      }
    }
  }
  // A persistent low return within the pond. Its material is unclear
  // under the canopy, so keep a small irregular vegetated mass here.
  rock(363.38,2112.89,1);
  rock(363.68,2113.4,.58);
  shrub(363.36,2112.89,poolLevel+.54,.7,0x4d692f);
  for (let i=0;i<60;i++) {
    const x=338+random()*22,s=2104.3-random()*3.1;
    const bed=section(x,s);
    if (!bed || bed.distance<.23) continue;
    shrub(x,s,ground(x,s)+.22,.44+random()*.87,choose([0x41602f,0x697a34,0x3c6631]));
  }
  // Keep a grassy opening on the lawn side of the gully. The hedge
  // and tree crowns obscure the eastern stair from the high path.
  for (const tree of [[352,2146.82,1,1,10.8,2.7],[358.1,2144.6,1.7,.4,11.4,3.5],
    [375.6,2140.3,1.4,-.3,10,3.1],[380.25,2143.85,-.6,1,9.2,2.8]]) overhang(...tree);
  for (let i=0;i<21;i++) {
    const e=379.25+i*.051,s=2146.1-.47*i;
    shrub(e,s,ground(e,s)+.18,.53+.25*random(),choose([0x436738,0x526e36,0x385c30]));
  }
  // Ivy on the abutments and the low wet stones downstream. Small
  // overlapping leaves follow the rock, leaving the arch throat open.
  for (const [x,s,h] of [[243.12,2062.56,44.28],[245.54,2061.66,44.10],
    [245.83,2061.33,44.32],[247.47,2062.17,42.9],[249.06,2062.69,42.73]]) {
    for (let i=0;i<27;i++) {
      const t=i*2.4,r=.13+.4*random(),dx=Math.cos(t),dz=Math.sin(t);
      const p=[x+r*dx,s+r*dz,h+.17-.68*r*r];
      const tip=[p[0]+.17*dx,p[1]+.17*dz,p[2]-.14];
      for (const w of [-.095,.095])
        face(w<0 ? 0x486734 : 0x71923d,[x,s,h-.14],[p[0]-w*dz,p[1]+w*dx,p[2]-.06],tip,p);
    }
  }
}

export function addStreamDetails(THREE,group,surfaces,barriers,stairRails=[]) {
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
  function guard(a,b,width=.046) {
    const k=width/Math.hypot(b[0]-a[0],b[1]-a[1]);
    const at=([x,s],sign)=>[x+sign*k*(a[1]-b[1]),s+sign*k*(b[0]-a[0])];
    barriers.push([at(a,-1),at(a,1),at(b,1),at(b,-1)]);
  }
  const ground=(x,s)=>metres(surfaces.terrain(...surveyToScene(x,s)));
  const detail={ground,face,tube,guard,surfaces};
  bridgeRails(detail);
  roadGuards(detail,stairRails);
  streamGarden(detail);
  batch(THREE,group,'chung-chi-stream-details',points,colors,.86);
}
