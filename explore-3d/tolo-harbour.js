/** Northern Tolo Harbour. All dimensions are in the east/south survey
 * frame until the final group transform. See TOLO.md for source coverage. */
import * as THREE from 'three';
import data from './data/tolo-harbour.json' with { type: 'json' };
import { batch, offset, oval, rectangle, windows } from './ma-on-shan.js';

const { terrain: [points, triangles], relief, cycle, promenade } = data;
const clamp = (n, lo=0, hi=1) => Math.max(lo, Math.min(hi,n));
const distance = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);
const bearing = (a,b) => Math.atan2(b[1]-a[1],b[0]-a[0]);
const cream=0xfff4de, steel=0x526477, paving=0xdfc8ab, clay=0xb35445;
const green=0x72a951, water=0x388e9a, asphalt=0x49535d;
const slopes = new Map();
const cell = (e,s) => Math.floor(e/120)*1024 + Math.floor(s/120);

// Index triangles in survey coordinates. Reading the same triangle as
// the renderer keeps both the map camera and road decks above the hills.
function terrain(parent) {
  const geometry = new THREE.BufferGeometry();
  const pos = new Float32Array(points.length), colors = new Float32Array(points.length);
  const tint = new THREE.Color(), forest = new THREE.Color(0x406641);
  const ridge = new THREE.Color(0x9d995d);
  for (let i=0;i<points.length;i+=3) {
    const x=points[i]/10, z=points[i+1]/10, h=points[i+2]/10;
    pos.set([x,h,z],i);
    const developed = x < -950 && z < -1800 && z > -3020 && x > -2540;
    tint.setHex(developed ? 0x8c9b78 : 0x749b57)
      .lerp(forest,clamp((z-385)/321))
      .lerp(forest,clamp((h-4)/40)).lerp(ridge,clamp((h-120)/440))
      .offsetHSL(0,0,.025*Math.sin(i*7.23)).toArray(colors,i);
  }
  slopes.clear();
  for (let j=0;j<triangles.length;j+=3) {
    const a=triangles[j]*3, b=triangles[j+1]*3, c=triangles[j+2]*3;
    const x=pos[a], z=pos[a+2], dx=pos[b]-x, dz=pos[b+2]-z;
    const ux=pos[c]-x, uz=pos[c+2]-z, det=dx*uz-ux*dz;
    if (!det) continue;
    const plane=[x,z,pos[a+1],uz/det,-ux/det,-dz/det,dx/det,pos[b+1]-pos[a+1],pos[c+1]-pos[a+1]];
    for (let e=Math.floor((x+Math.min(0,dx,ux))/120);e<=Math.floor((x+Math.max(0,dx,ux))/120);e++) {
      for (let s=Math.floor((z+Math.min(0,dz,uz))/120);s<=Math.floor((z+Math.max(0,dz,uz))/120);s++) {
        const key=e*1024+s;
        if (!slopes.has(key)) slopes.set(key,[]);
        slopes.get(key).push(plane);
      }
    }
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({
    side:THREE.DoubleSide,vertexColors:true,toneMapped:false,
  }));
  mesh.material.color.multiplyScalar(1.45);
  mesh.name='tolo-north-terrain';
  mesh.userData.noCast=true;
  parent.add(mesh);
}

function hill(x,z) {
  const bucket=slopes.get(cell(x,z));
  if (bucket) for (const p of bucket) {
    const a=x-p[0], b=z-p[1], u=a*p[3]+b*p[4], v=a*p[5]+b*p[6];
    if (u>=-.0001 && v>=-.0001 && u+v<=1.0001) return p[2]+p[7]*u+p[8]*v;
  }
  return 0;
}

// Local 8 m grid of the raised gardens above the 4 m waterfront platform.
export function harbourHeight(x,z) {
  if (z>-500 && x<-800) return gridHeight(data.bore,x,z,-1594,-424,12);
  return gridHeight(relief,x,z,-2800,-1930,8);
}

function gridHeight(grid,x,z,x0,z0,step) {
  const u=(x-x0)/step, v=(z-z0)/step, i=Math.floor(u), j=Math.floor(v);
  if (i<0 || j<0 || j+1>=grid.length || i+1>=grid[0].length) return hill(x,z);
  const f=u-i, g=v-j, a=grid[j], b=grid[j+1];
  if (!(a[i] || a[i+1] || b[i] || b[i+1])) return hill(x,z);
  return 4.05+(f+g<1 ? a[i]+f*(a[i+1]-a[i])+g*(b[i]-a[i])
    : b[i+1]+(1-f)*(b[i]-b[i+1])+(1-g)*(a[i+1]-b[i+1]))/10;
}

function subdivide(line,step) {
  const result=[line[0]];
  for (let i=1;i<line.length;i++) {
    const a=line[i-1], b=line[i], n=Math.ceil(distance(a,b)/step);
    for (let j=1;j<=n;j++) result.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]);
  }
  return result;
}

function along(line,interval,draw) {
  let next=interval/2;
  for (let i=1;i<line.length;i++) {
    const a=line[i-1], b=line[i], len=distance(a,b);
    for (;next<len;next+=interval) {
      draw(a[0]+(b[0]-a[0])*next/len,a[1]+(b[1]-a[1])*next/len,bearing(a,b));
    }
    next-=len;
  }
}

// The same ground triangles support pointer picking and first-person movement.
const walks = [];
const pavement = new Map();
const buildingsByPath = data.blocks.filter(([,kind])=>kind===3);
const cellKey = (x,z) => Math.floor(x/16)*4096 + Math.floor(z/16);

function indexPath(r, pickable=true) {
  if (pickable) walks.push(r);
  const xs=r.map(p=>p[0]/16), zs=r.map(p=>p[1]/16);
  for (let i=Math.floor(Math.min(...xs));i<=Math.max(...xs);i++) {
    for (let j=Math.floor(Math.min(...zs));j<=Math.max(...zs);j++) {
      const key=i*4096+j;
      if (!pavement.has(key)) pavement.set(key,[]);
      pavement.get(key).push(r);
    }
  }
}

function inside(x,z,ring) {
  let hit=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [a,b]=ring[i], [c,d]=ring[j];
    if ((b>z)!==(d>z) && x<a+(c-a)*(z-b)/(d-b)) hit=!hit;
  }
  return hit;
}

function triangleHeight(x,z,a,b,c) {
  const dx=b[0]-a[0], dz=b[1]-a[1], ex=c[0]-a[0], ez=c[1]-a[1];
  const det=dx*ez-dz*ex;
  if (Math.abs(det)<.000001) return;
  const u=((x-a[0])*ez-(z-a[1])*ex)/det, v=((z-a[1])*dx-(x-a[0])*dz)/det;
  if (u>=-1e-6 && v>=-1e-6 && u+v<=1.000001) return a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]);
}

// Only permit the waterfront pavements, cycleway and park paths. A missing
// surface is a hard boundary, including at the open ends of the river banks.
export function harbourFloor(x,z,feet) {
  const nearby=pavement.get(cellKey(x,z));
  if (!nearby || Math.hypot(x+2514,z+1661)<5 || Math.hypot(x+2594,z+1738)<1.55) return;
  if (x<-1180 && z<-1530 && buildingsByPath.some(([, ,r])=>inside(x,z,r))) return;
  let h;
  for (const [a,b,c,d] of nearby) {
    const level=triangleHeight(x,z,a,b,c) ?? triangleHeight(x,z,a,c,d);
    // On the helix the same plan position has several different floors.
    // Choose the nearest landing to the previous step. A new tap starts
    // at ground level and can only enter the ramp from the bridge.
    if (level==null || (feet==null && level>8.2 && Math.hypot(x+2514,z+1661)<17)) continue;
    if (h==null || (feet==null ? level>h : Math.abs(level-feet)<Math.abs(h-feet))) h=level;
  }
  if (h!=null) return Math.max(h,harbourHeight(x,z));
}

// Snap to a clear centreline and face along the segment. Use a bounded
// radius for taps, so a tap out in the harbour never teleports to shore.
export function harbourStart(x,z,limit=45) {
  let best;
  for (const [a,b,c,d] of walks) {
    const u=(a[0]+b[0])/2, v=(a[1]+b[1])/2;
    const dx=(c[0]+d[0])/2-u, dz=(c[1]+d[1])/2-v;
    const len=Math.hypot(dx,dz);
    if (len<.01) continue;
    const k=clamp(((x-u)*dx+(z-v)*dz)/(len*len),.02,.98);
    const e=u+k*dx, s=v+k*dz, dist=Math.hypot(x-e,z-s);
    if (dist>=limit) continue;
    const h=harbourFloor(e,s);
    if (h==null) continue;
    for (const sign of [1,-1]) {
      const de=sign*dx/len, ds=sign*dz/len;
      if (harbourFloor(e+de,s+ds)==null) continue;
      best={e,s,h,de,ds};
      limit=dist;
      break;
    }
  }
  return best;
}

function strip(deck,line,left,right,y,color,walk=false) {
  const a=offset(line,left), b=offset(line,right);
  for (let i=1;i<line.length;i++) {
    const vertices=[a[i-1],b[i-1],b[i],a[i]].map(([x,z])=>[x,z,y(x,z)]);
    deck.face(vertices,0,color);
    if (walk) indexPath(vertices);
  }
}

function quay(deck,line) {
  for (let i=1;i<line.length;i++) {
    const a=line[i-1], b=line[i];
    // Triangulated land covers the top, leaving a sheer face to the water.
    deck.sides([a,b],-3,Math.max(1,hill(...a),hill(...b)),0x8e8979);
  }
}

// Repeated rails, columns, braces, roof joists and light standards share
// a single box instance buffer. Endpoints use conventional [east,up,south].
function steelwork(parent) {
  const parts=[], colors=[], axis=new THREE.Vector3(0,1,0);
  const dir=new THREE.Vector3(), mid=new THREE.Vector3(), size=new THREE.Vector3();
  const rotation=new THREE.Quaternion(), matrix=new THREE.Matrix4();
  function beam(a,b,w,color,d=w) {
    dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const len=dir.length();
    if (len<.001) return;
    mid.set(...a).addScaledVector(dir,.5);
    rotation.setFromUnitVectors(axis,dir.normalize());
    matrix.compose(mid,rotation,size.set(w,len,d)).toArray(parts,parts.length);
    colors.push(color);
  }
  function finish() {
    const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshLambertMaterial({toneMapped:false}),colors.length);
    mesh.instanceMatrix.array.set(parts);
    const tint=new THREE.Color();
    colors.forEach((c,i)=>mesh.setColorAt(i,tint.setHex(c).multiplyScalar(1.7)));
    mesh.name='tai-po-metalwork';
    mesh.userData.noCast=true;
    parent.add(mesh);
  }
  return {beam,finish};
}

function slab(deck,ring,bottom,top,face,rim=face) {
  deck.sides(ring,bottom,top,rim);
  deck.face(ring,top,face);
}
function circle(x,z,r,n=24) { return oval(x,z,r,r,0,n); }

// Main wall, recessed bays and roof plant. See TOLO.md for the dated
// photo references. The shared canvas repeats once per residential floor.
const finishes = {
  'fu-shin':       [0xe5e1d7,0x879aab,0xeae7dc],
  'ming-nga':      [0xe5e8e5,0x726a9d,0xd9dadb],
  'yee-nga':       [0xebe4d4,0x61a89e,0xe0d7c6],
  'sun-hing':      [0xe6e4dc,0x759594,0xe3e3da],
  'kwong-fuk':     [0xeee7da,0x75bebe,0xf2eeea],
  'wang-fuk':      [0xd1b7a2,0xa78166,0x9d6653],
  'tai-po-centre': [0xebe5d8,0xaebbc0,0xe0c9a7],
  'tai-po-plaza':  [0xe7dfc6,0x93a29a,0xeaeadb],
  'plover-cove':   [0xe0d9c9,0x95aaa4,0xddccb2],
  'tai-yuen':      [0xe5e4dd,0xa8bdcc,0xeae6dc],
  'fu-heng':       [0xe5e0d8,0xbd8b84,0xd8ad9c],
  'chung-nga':     [0xeae7dd,0x9db4a0,0xe1dacb],
  'fu-tip':        [0xf1ede3,0xefa725,0xe8e9e3],
  'uptown-plaza':  [0xe5ddc9,0xb49980,0xccbca8],
  'elegance':      [0xd4b183,0x927c73,0xb18d68],
  'wan-tau-tong':  [0xe2dfd7,0x9caeae,0xe6dec8],
  'yat-nga':       [0xe4e5e3,0x90ab9e,0xe4e2db],
  'fortune-plaza': [0xeadfce,0xaaa590,0xc6b09a],
  'jade-plaza':    [0xdddeda,0x96b4a9,0xcad1c6],
  'ting-nga':      [0xe3dfce,0xa5b3bc,0xd4d4cd],
  'paragon':       [0xe7d6c0,0xbd9f86,0xb48668],
};

function estateBlock(walls,deck,ring,ground,height,profile) {
  const [id,floors,top,x,z,radius,yaw,holes=[]]=profile;
  const [paint,accent,cap]=finishes[id];
  const lobby=Math.max(ground,top-height);
  // TopHeight includes the lift house. Keep retail podiums clear of
  // residential windows, including the high deck at Tai Po Market.
  const roof=top-Math.min(height*.07,3.6);
  const sill=lobby+1.35;
  // The Ban Tip House photograph shows green lower bays transitioning
  // to yellow above. Keep the colour changes aligned with storeys.
  const bay=(a,b,n)=>{
    if (id==='fu-tip' && top<110) {
      const y=f=>sill+(roof-sill)*f/floors;
      walls.panel(a,b,sill,y(10),0x98bc69,n,10);
      walls.panel(a,b,y(10),y(21),paint,n,11);
      walls.panel(a,b,y(21),roof,accent,n,floors-21);
    } else {
      walls.panel(a,b,sill,roof,accent,n,floors);
    }
  };
  for (const loop of [ring,...holes]) {
    deck.sides(loop,ground-.4,sill,0xada99f);
    for (let i=0;i<loop.length;i++) {
      const a=loop[i], b=loop[(i+1)%loop.length], span=distance(a,b);
      if (span<2.2) {
        deck.panel(a,b,sill,roof,paint);
        continue;
      }
      // Separate the banks of flats on the long wings of the Y blocks.
      const bays=Math.max(1,Math.round(span/3.05));
      const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      if (bays>=4) {
        const edge=Math.floor(bays/3);
        const p=at(edge/bays), q=at(1-edge/bays);
        walls.panel(a,p,sill,roof,paint,edge,floors);
        bay(p,q,bays-2*edge);
        walls.panel(q,b,sill,roof,paint,edge,floors);
      } else if (span<4.4) {
        bay(a,b,bays);
      } else {
        walls.panel(a,b,sill,roof,paint,bays,floors);
      }
    }
    deck.sides(loop,roof,roof+.65,paint);
  }
  // The paired light wells are actual voids in the LandsD footprint.
  deck.face(ring,roof+.65,0xb9b7b1,holes);
  const plant=rectangle(x,z,radius*1.55,radius*1.13,yaw);
  slab(deck,plant,roof+.63,top-.23,cap);
  slab(deck,rectangle(x,z,radius*1.63,radius*1.22,yaw),top-.23,top,paint);
}

function buildings(parent,deck) {
  const walls=batch(parent,'tai-po-facades',windows());
  const palettes=[
    [0xe8dbbf,0xdce0d6,0xc0ced1,0xe8d6c8],
    [0xdae3df,0xdce4eb,0xf0dcc5,0xd3d3cc],
    [0xe9e3cf,0xe0e8e1,0xb2ced6,0xf5d9bd],
    [0xf6deb9,0xe1c5ac],
  ];
  data.blocks.forEach(([height,kind,r,profile,roof],i)=>{
    const levels=r.map(([x,z])=>harbourHeight(x,z));
    const base=Math.min(...levels), top=roof ?? base+height;
    if (profile) return estateBlock(walls,deck,r,base,height,profile);
    const palette=palettes[kind], tint=palette[i%palette.length];
    const sill=roof ? Math.max(base,top-height) : base;
    if (sill>base) deck.sides(r,base-.45,sill,0xb3a795);
    walls.sides(r,sill-.45,top-.83,tint,[tint,kind===1?0xb1bdc0:0xaaa498,0xb2c4c7]);
    slab(deck,r,top-.83,top,kind===1?0xc0cbd1:0xdedbd0,tint);
    if (height<30) return;
    const x=r.reduce((n,p)=>n+p[0],0)/r.length;
    const z=r.reduce((n,p)=>n+p[1],0)/r.length;
    const inset=r.map(([a,b])=>[x+(a-x)*.94,z+(b-z)*.94]);
    slab(deck,inset,top,top+1.25,0xc4c4b9,0x8695a1);
  });
  walls.finish();
}

// Continue the four clipped road ends at the existing survey boundary.
// Pok Yin Road is on the upper deck where it crosses Tolo Highway.
function approaches(deck,beam) {
  data.approaches.forEach((points,i)=>{
    const line=subdivide(points,6);
    const bridge=i===1, half=i<2 ? 3.6 : 3.2;
    const surface=(x,z)=>{
      const ramp=bridge ? 10.3*clamp((z-512)/78)*clamp((720-z)/82) : 0;
      return harbourHeight(x,z)+.2+ramp;
    };
    strip(deck,line,-half,half,surface,asphalt);
    for (const side of [-1,1]) {
      const kerb=side*half;
      strip(deck,line,kerb,kerb+side*.65,(x,z)=>surface(x,z)+.05,0xcfcac1);
      if (!bridge) continue;
      const edge=offset(line,kerb);
      for (let j=1;j<edge.length;j++) {
        const [x,z]=edge[j-1],[e,s]=edge[j];
        if (z>710) break;
        const a=surface(x,z), b=surface(e,s);
        beam([x,a-.33,z],[e,b-.33,s],.7,0x91877d);
        beam([x,a+.45,z],[e,b+.45,s],.28,cream);
        beam([x,a,z],[x,a+.45,z],.17,steel);
      }
    }
    along(line,8,(x,z,a)=>deck.face(rectangle(x,z,3.5,.15,a),surface(x,z)+.058,cream));
    if (bridge) {
      strip(deck,line,-half,half,(x,z)=>surface(x,z)-.61,0x958a81);
      for (const [x,z] of [[-160,561],[-226,648],[-245.2,679.2]]) {
        beam([x,0,z],[x,surface(x,z)-.5,z],1.9,0xbdb5a6);
      }
    }
  });
}

function marketStation(deck,beam) {
  // The approach to Tai Po Market crosses above Nam Wan Road. The
  // station building itself is part of the Lands Department block data.
  const station=[[-3644,-1055],[-3520,-1046],[-3400,-1042],[-3344,-1041]];
  strip(deck,station,-14,14,()=>10.65,0xb9b8af);
  for (const side of [-1,1]) {
    const platform=offset(station,side*8);
    strip(deck,platform,-3,3,()=>12.18,0xb6b1a7);
    strip(deck,platform,-4.4,4.4,()=>16.82,0xe8d3b4);
    along(platform,12,(x,z)=>beam([x,10.6,z],[x,16.9,z],.42,steel));
  }
  for (let x=-3490;x>=-3580;x-=17) beam([x,4,-1046],[x,10.6,-1046],3,0xaaa397);
  slab(deck,rectangle(-3532,-1047,60,27,.04),16.86,18.1,0xd6d5c9);
}

// Ground-level town detail is scenery. Keep these paths out of the
// first-person network until the building entrances and levels are known.
function townscape(deck,beam) {
  const finishes={estate:0xc4bfa8,park:0x70a24f,pool:0x4db9c3,play:0xc78863,
    basketball:0x468784,tennis:0x487f68,soccer:0x669f55};
  for (const [kind,r] of data.grounds) {
    const y=kind==='estate' ? 4.032 : kind==='park' ? 4.055 : 4.096;
    deck.face(r,y,finishes[kind] || 0xc27755);
    if (r.length!==4 || !['soccer','basketball','tennis'].includes(kind)) continue;
    const [a,b,c,d]=distance(r[0],r[1])>distance(r[1],r[2]) ? r : [r[1],r[2],r[3],r[0]];
    const mix=(p,q,t)=>[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])];
    const at=(u,v)=>mix(mix(a,b,u),mix(d,c,u),v);
    const paint=line=>strip(deck,line,-.085,.085,()=>y+.027,cream);
    const line=(u,v,s,t)=>paint([at(u,v),at(s,t)]);
    for (const i of [.04,.96]) {
      line(i,.04,i,.96);
      line(.04,i,.96,i);
    }
    line(.5,.04,.5,.96);
    if (kind==='tennis') {
      for (const v of [.16,.84]) line(.04,v,.96,v);
      for (const u of [.26,.74]) line(u,.16,u,.84);
      line(.26,.5,.74,.5);
    } else {
      const centre=circle(...at(.5,.5),Math.min(distance(a,d)*.12,9.15));
      paint([...centre,centre[0]]);
      for (const i of [.04,.96]) {
        const inset=i<.5 ? .21 : .79;
        line(i,.31,inset,.31);
        line(inset,.31,inset,.69);
        line(inset,.69,i,.69);
      }
    }
  }
  for (const [cycleway,r] of data.townPaths) {
    const w=cycleway ? 1.58 : 1.14;
    strip(deck,r,-w,w,()=>cycleway ? 4.16 : 4.12,cycleway ? 0xad5143 : 0xe4d5bc);
  }
  // Tai Po Centre's covered link runs over the road to the mall.
  // The two open bridges east of Nam Wan Road land on the embankments.
  for (const [a,b,w,covered] of [
    [[-3599.4,-1790],[-3601.1,-1657.9],5.2,true],
    [[-3292.9,-1648.2],[-3237.8,-1609.8],3.5,false],
    [[-2999.3,-1667.9],[-3042.9,-1606.0],6.1,false],
  ]) {
    const length=distance(a,b), yaw=bearing(a,b);
    const centre=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const h=covered ? 10.3 : 4.26;
    slab(deck,rectangle(...centre,length,w,yaw),h-.68,h,0xdfd4bc,0xa8a08f);
    if (covered) slab(deck,rectangle(...centre,length,w+.6,yaw),h+3.1,h+3.42,cream);
    for (const side of [-1,1]) {
      const rail=offset([a,b],side*(w/2-.12));
      const [[x,z],[u,v]]=rail;
      beam([x,h+1.13,z],[u,h+1.13,v],.125,steel);
      along(rail,2.5,(e,s)=>beam([e,h,s],[e,h+(covered?3.12:1.13),s],.12,cream));
    }
    along([a,b],length/(covered?5:3),(x,z)=>beam([x,-.3,z],[x,h-.6,z],1.32,0xb4ac99));
  }
}

function streets(deck) {
  for (const [width,bridge,line] of data.roads) {
    const r=width/2, highway=width>=12;
    const road=subdivide(line,highway ? 16 : 24);
    if (highway && road[0][1]>800) {
      road[0]=[road[0][0]+.9,road[0][1]+.6];
    } else if (highway && road.at(-1)[1]>800) {
      road[road.length-1]=[road.at(-1)[0]+.9,road.at(-1)[1]+.6];
    }
    // Tolo Highway and Tat Wan Road pass above the East Rail corridor.
    // Apply the same grade to both parts of each split way at the joint.
    const y=(x,z)=>{
      // Keep the Lam Tsuen and Kwong Fuk crossings level over open water.
      if (bridge && x<-2800 && z<-1400 && z>-1770) return 4.2;
      const rail=highway ? clamp((159-Math.hypot(x+3162,z+1032))/107)
        : width===8 ? clamp((98-Math.hypot(x+2900,z+981))/75) : 0;
      const overpass=rail>0 ? rail*10 : bridge ? .95 : 0;
      return Math.max(1,harbourHeight(x,z))+(highway ? .46 : .2)+overpass;
    };
    strip(deck,road,-r-.6,r+.6,(x,z)=>y(x,z)-.06,0xb6b3a5);
    strip(deck,road,-r,r,y,asphalt);
    if (bridge || (line.some(([x,z])=>x<-2810 && Math.abs(z+1010)<135) && width>=8)) {
      strip(deck,road,-r,r,(x,z)=>y(x,z)-.64,0xb9ac9c);
      for (const side of [-1,1]) {
        const edge=offset(road,side*r);
        for (let i=1;i<edge.length;i++) {
          const a=edge[i-1],b=edge[i];
          const base=y(...a);
          if (base>harbourHeight(...a)+1) deck.sides([[...a,base],[...b,y(...b)]],-.65,0,0xab9a8c);
        }
      }
    }
    if (highway || width>=8) {
      for (const edge of [-r+.24,r-.24]) strip(deck,road,edge-.09,edge+.09,(x,z)=>y(x,z)+.046,cream);
      for (const shift of highway?[-r/3,r/3]:[0]) {
        along(offset(road,shift),9,(x,z,a)=>deck.face(rectangle(x,z,4,.16,a),y(x,z)+.055,cream));
      }
    }
  }
  for (const r of data.piers) {
    if (distance(r[0],r[r.length-1])<.1) slab(deck,r.slice(0,-1),0,3.8,0xd6c6ac);
    else strip(deck,r,-1.5,1.5,()=>3.8,0xd6c6ac);
  }
}

// Level match to the existing campus cycle track, then rise to the
// reclaimed waterfront. The last campus section sits at scene y=.42.
function coastalGrade(x) {
  return 1 + 3*clamp((-x-35)/390) - .55*clamp(x/38);
}

function shoreline(deck,beam) {
  // On the two banks the direction of travel is opposite but the land
  // stays on the same side of each polyline.
  // The rock revetment is visible between the waterline and the rail.
  const riprap=[...promenade,...data.rail.slice().reverse()];
  deck.face(riprap,4.06,0xb3aa95);
  for (const edge of [data.pak,data.rail]) {
    const park=edge===data.rail;
    const line=subdivide(edge,8);
    const surface=(x,z)=>park ? 4.19 : Math.max(harbourHeight(x,z),coastalGrade(x))+.16;
    strip(deck,line,0,park?4.55:4,surface,park?0xb95d52:paving,true);
    strip(deck,line,.05,.57,(x,z)=>surface(x,z)+.16,cream);
    const rail=offset(line,.3);
    for (let i=1;i<rail.length;i++) {
      const [x,z]=rail[i-1], [a,b]=rail[i];
      for (const h of [.54,1.17]) {
        beam([x,surface(x,z)+h,z],[a,surface(a,b)+h,b],.093,park ? 0xe7b8a7 : cream);
      }
    }
    along(rail,3,(x,z)=>{
      const y=surface(x,z);
      beam([x,y,z],[x,y+1.2,z],.135,cream);
    });
    along(offset(line,.8),28,(x,z,a)=>{
      const y=surface(x,z), color=park?0xb85957:steel;
      const tip=[x+.98*Math.sin(a),y+4.42,z-.98*Math.cos(a)];
      beam([x,y,z],[x,y+4.6,z],.14,color);
      beam([x,y+4.42,z],tip,.11,color);
      beam(tip,[x,y+3.8,z],.065,color);
      slab(deck,circle(tip[0],tip[2],.24,8),y+3.98,y+4.37,cream);
    });
  }
  // Ride across the river on a level bridge rather than dipping to sea level.
  const line=subdivide(cycle,8);
  const track=(x,z)=>x>=34 ? .42/.55 : Math.max(harbourHeight(x,z),coastalGrade(x))+.31;
  strip(deck,line,-2.44,2.44,(x,z)=>track(x,z)-.08,cream);
  strip(deck,line,-2.12,2.12,track,0xa84633,true);
  along(line,6,(x,z,a)=>deck.face(rectangle(x,z,2.8,.115,a),track(x,z)+.042,cream));
  const crossing=[[-2837.3,-1504.1],[-2824.7,-1613.9]];
  for (const side of [-1,1]) {
    const [[x,z],[a,b]]=offset(crossing,side*2.32);
    beam([x,3.87,z],[a,3.87,b],.69,0x9f998e);
    for (const y of [4.75,5.42]) beam([x,y,z],[a,y,b],.11,cream);
    along([[x,z],[a,b]],2.75,(e,s)=>beam([e,4.3,s],[e,5.43,s],.095,steel));
  }
  along(crossing,27,(e,s)=>beam([e,-1,s],[e,4.17,s],1.8,0xb0a99a));
}

function drawGrid(deck,grid,x0,z0,step,tint) {
  const pt=(x,z)=>[x*step+x0,z*step+z0,grid[z][x]/10];
  for (let j=1;j<grid.length;j++) for (let i=1;i<grid[j].length;i++) {
    const a=pt(i-1,j-1), b=pt(i,j-1), c=pt(i-1,j), d=pt(i,j);
    if (!(a[2] || b[2] || c[2] || d[2])) continue;
    deck.face([a,c,b],4.05,tint);
    deck.face([b,c,d],4.05,tint);
  }
}

function garden(deck,beam) {
  drawGrid(deck,relief,-2800,-1930,8,green);
  for (const [kind,r] of data.parks) {
    if (kind==='park') continue;
    const [x,z]=r[0];
    if (kind==='water') {
      const pond=distance([x,z],[-2514,-1661])<48;
      const h=pond ? 7.29 : Math.max(...r.map(([a,b])=>harbourHeight(a,b)))+.08;
      slab(deck,r,h-1.7,h,water,0x968976);
      const closed=[...r,r[0]];
      strip(deck,closed,-.25,.25,()=>h+.09,cream);
    } else {
      const tint=kind==='pitch'?0x539347:kind==='playground'?0x488998:0x588036;
      deck.face(r.map(([e,s])=>[e,s,harbourHeight(e,s)]),.12,tint);
      if (kind==='pitch') {
        strip(deck,[...r,r[0]],-.32,.32,(e,s)=>harbourHeight(e,s)+.2,cream);
      }
    }
  }
  for (const [bridge,r] of data.paths) {
    const line=subdivide(r,3.5), half=bridge?1.65:1.38;
    const tower=bridge && distance(r[0],[-2513,-1661])<19;
    const surface=(x,z)=>tower?Math.max(7.63-3.37*clamp((Math.hypot(x+2514,z+1661)-37)/21),harbourHeight(x,z)+.22)
      :harbourHeight(x,z)+(bridge ? .52 : .21);
    strip(deck,line,-half,half,surface,bridge?0xb88d60:paving,true);
    if (bridge) for (const side of [-1,1]) {
      const rail=offset(line,side*half);
      for (let i=1;i<rail.length;i++) {
        const [x,z]=rail[i-1], [a,b]=rail[i];
        beam([x,surface(x,z)+1,z],[a,surface(a,b)+1,b],.095,cream);
        beam([x,surface(x,z)-.15,z],[a,surface(a,b)-.15,b],.32,steel);
      }
      along(rail,2.6,(e,s)=>beam([e,surface(e,s)-.17,s],[e,surface(e,s)+1,s],.09,cream));
    }
  }
  // Roofed viewing terrace, the pair of red shelters at Dai King Street,
  // and the little stepped waterside pavilions.
  const yaw=.26;
  for (const side of [-1,1]) {
    const [x,z]=[-1753+side*24*Math.cos(yaw),-1914+side*24*Math.sin(yaw)];
    slab(deck,rectangle(x,z,48,10.4,yaw),3.8,4.16,0xbf7862);
    slab(deck,rectangle(x,z,46.5,7.6,yaw),10.12,10.62,cream);
    const ridge=rectangle(x,z,46.5,7.6,yaw);
    for (let i=0;i<4;i++) deck.slope(ridge[i],ridge[(i+1)%4],[x,z],10.62,11.5,cream);
    for (let i=-21;i<=21;i+=7) for (const v of [-3,3]) {
      const a=x+i*Math.cos(yaw)-v*Math.sin(yaw), b=z+i*Math.sin(yaw)+v*Math.cos(yaw);
      beam([a,4,b],[a,10.14,b],.29,cream);
    }
  }
  for (let j=-41;j<=41;j+=9) {
    const x=-1753+j*Math.cos(yaw), z=-1914+j*Math.sin(yaw);
    for (const side of [-1,1]) {
      const a=x-side*1.9*Math.sin(yaw), b=z+side*1.9*Math.cos(yaw);
      slab(deck,rectangle(a,b,3,.55,yaw),4.48,4.65,0xa66943);
      for (const k of [-1,1]) {
        const u=a+k*Math.cos(yaw),v=b+k*Math.sin(yaw);
        beam([u,4,v],[u,4.5,v],.21,steel);
      }
    }
  }
  for (const [x,z,size] of [[-1335,-1810,7],[-1343,-1813,7],[-1611,-1936,5],
    [-2499,-1600,5],[-2572,-1592,5],[-2638,-1588,5],[-2712,-1590,5]]) {
    const y=harbourHeight(x,z);
    const r=rectangle(x,z,size,size,yaw);
    for (let i=0;i<4;i++) {
      const [e,s]=r[i];
      deck.slope(r[i],r[(i+1)%4],[x,z],y+3.1,y+4.6,0xb05d46);
      const a=x+(e-x)*.77,b=z+(s-z)*.77;
      beam([a,harbourHeight(a,b)-.25,b],[a,y+3.3,b],.25,cream);
    }
  }
  // White tensile canopy over the fan of seats, open to the east.
  const cx=-2649, cz=-1794;
  for (let i=0;i<6;i++) {
    const r=6+i*1.6;
    const arc=Array.from({length:23},(_,j)=>[cx+r*Math.cos(2+j*.104),cz+r*Math.sin(2+j*.104)]);
    strip(deck,arc,-.74,.74,()=>13.65+i*.35,i%2?0xe98441:0xb84b35);
  }
  slab(deck,circle(cx+5,cz,6),11.8,13.35,0xe2d5ba);
  const canopy=[[-2670,-1796],[-2654,-1814],[-2639,-1801],[-2651,-1775]];
  canopy.forEach(([e,s],i)=>{
    deck.slope([e,s],canopy[(i+1)%4],[cx-3,cz],18.7,24.7,cream);
    beam([e,harbourHeight(e,s)-.5,s],[e,19.2,s],.26,steel);
  });
  // Central water feature, bronze obelisk with a gold sphere.
  for (let i=0;i<16;i++) {
    const ring=circle(-2594,-1738,1.14,16);
    deck.slope(ring[i],ring[(i+1)%16],[-2594,-1738],12.4,20.7,0xb06a35);
  }
  const orb = new THREE.IcosahedronGeometry(.94,1).getAttribute('position');
  for (let i=0;i<orb.count;i+=3) {
    deck.face([i,i+1,i+2].map(j=>[-2594+orb.getX(j),-1738+orb.getZ(j),orb.getY(j)]),21.13,0xe7aa4a);
  }
  // The anniversary sculpture sits where the Formal Garden meets the sea.
  const sx=-1836, sz=-1937;
  for (const dir of [-1,1]) {
    beam([sx+dir*1.25,4,sz],[sx+dir*.39,9.6,sz],.53,0xb88442);
    const loop=a=>[sx+Math.cos(a)*1.52,10.28+Math.sin(a)*1.52,sz+dir*.4*Math.cos(a)];
    for (let i=0;i<24;i++) beam(loop(i*Math.PI/12),loop((i+1)*Math.PI/12),.25,dir>0?0xe4b760:0x8a4737);
  }
}

function lookout(deck,beam) {
  // LandsD aerial centre, CEDD surface heights and LCSD photos. A tapered
  // helical deck wraps the central shaft, starting at the diagonal bridge.
  const x=-2514, z=-1661, foot=7.63;
  const at=(r,a,h)=>[x+r*Math.cos(a),h,z+r*Math.sin(a)];
  const plan=([e,y,s])=>[e,s,y];
  slab(deck,circle(x,z,6.1),5,foot,0xccb79c);
  slab(deck,rectangle(x,z,4,4,0),foot,27,0x869ba6);
  const steps=144, turns=2.75;
  const edge=(i,inner=0,lift=0)=>{
    const f=i/steps;
    return at(16.6-6.9*f-inner,.8+turns*2*Math.PI*f,foot+14.8*f+lift);
  };
  for (let i=0;i<steps;i++) {
    const a=edge(i), b=edge(i+1), c=edge(i+1,3.25), d=edge(i,3.25);
    const turn=[a,b,c,d].map(plan);
    slab(deck,turn,-.43,0,0xe7daae,0x9d7043);
    indexPath(turn,false);
    for (const r of [0,3.25]) {
      beam(edge(i,r,1.08),edge(i+1,r,1.08),.1,cream);
      beam(edge(i,r),edge(i,r,1.08),.072,steel);
      beam(edge(i,r,-.45),edge(i+1,r,-.45),.19,cream);
    }
    if (i>0 && i%6===0) {
      const [e,h,s]=edge(i,2.25);
      beam([x,h-2.25,z],[e,h-.4,s],.34,cream);
      beam([x,h-.4,z],[e,h-.4,s],.18,steel);
    }
  }
  for (let i=0;i<8;i++) {
    const angle=i*Math.PI/4;
    beam(at(6,angle,foot),at(5,angle+Math.PI/2,22.5),.32,cream);
    beam(at(6,angle,foot),at(5,angle-Math.PI/2,22.5),.32,cream);
    beam(at(5,angle,22.5),at(.75,angle,29.2),.24,cream);
  }
  slab(deck,circle(x,z,8.1),21.88,22.43,cream,steel);
  for (let i=0;i<24;i++) {
    const a=i*Math.PI/12, b=(i+1)*Math.PI/12;
    indexPath([at(5,a,22.43),at(8,a,22.43),at(8,b,22.43),at(5,b,22.43)].map(plan),false);
  }
  slab(deck,circle(x,z,1,12),25,33.8,cream);
  // White tapered fin and beacon. The LiDAR peak is 39.8 mPD.
  beam([x,33.7,z],[x+.27,38.4,z],.36,cream);
  for (const dir of [-1,1]) {
    const blade=[[x-1.6,z+dir*.27,29],[x+2.1,z+dir*.27,30],[x+.27,z+dir*.12,38.25]];
    deck.face(blade,0,cream);
    beam([x+2.1,30,z+dir*.27],[x+.27,38.25,z+dir*.27],.14,steel);
  }
  for (const t of [.54,.81]) {
    const e=-2510+36*t,s=-1655+37*t;
    for (const side of [-1,1]) {
      const a=e+side*2.14,b=s-side*2.14;
      beam([a,5.5,b],[a,14,b],.19,cream);
      for (const d of [-7,7]) beam([a,13.9,b],[a+d,7.68,b+d],.08,cream);
    }
  }
}

function landscaping(parent,deck,beam) {
  const plants=[];
  for (const [x,z,r] of data.trees) {
    const y=harbourHeight(x,z);
    if (!y || (x>500 && y<3)) continue;
    beam([x,y-.55,z],[x,y+r*1.7,z],.37,0x79513a);
    plants.push([x,y+1.73*r,z,r,r*.89,[0x2f693d,0x578346,0x426f35,0x3a7244][plants.length%4]]);
  }
  // The planted courts and pools at Tai Po Centre are on the shopping
  // podiums. Their survey heights differ even across adjacent phases.
  for (const [y,r] of data.pools) {
    slab(deck,r,y-.05,y+.14,0x44b9c7,cream);
    strip(deck,[...r,r[0]],-.34,.34,()=>y+.19,cream);
  }
  for (const [x,z,y] of data.roofTrees) {
    slab(deck,circle(x,z,2.3,10),y-.04,y+.43,0x749a55,cream);
    beam([x,y,z],[x,y+3.34,z],.26,0x875e40);
    plants.push([x,y+3.74,z,2.1,2.26,0x508244]);
  }
  // Red promenade, clipped hedges and palms on the seaward side of
  // the lookout pools. Leave the radial footbridges and cycleway open.
  for (const r of data.hedges) {
    along(r,1.42,(x,z)=>plants.push([x,harbourHeight(x,z)+.56,z,1.15,.84,
      plants.length%3 ? 0x44732d : 0x658c33]));
  }
  for (const deg of [20,30,39,56,65,74,82]) {
    const a=deg*Math.PI/180;
    const x=-2514+42*Math.cos(a), z=-1661+42*Math.sin(a);
    const y=harbourHeight(x,z), crown=y+6.6+.6*Math.sin(deg);
    beam([x,y-.48,z],[x,crown,z],.36,0x937358);
    for (let i=0;i<11;i++) {
      const yaw=i*2.4+a;
      const leaf=(r,v,h)=>[x+r*Math.cos(yaw)-v*Math.sin(yaw),z+r*Math.sin(yaw)+v*Math.cos(yaw),h];
      const up=i%3*.68, mid=leaf(1.72,0,up+.22);
      const root=leaf(0,0,0), end=leaf(3.5,0,up-1.34);
      for (const side of [-1,1]) {
        const rim=leaf(1.8,side*.51,up-.18);
        deck.face([root,mid,rim],crown,side>0?0x397237:0x598d39);
        deck.face([rim,mid,end],crown,side>0?0x548c38:0x73a040);
      }
    }
    slab(deck,circle(x,z,.77,12),y-.3,y+.51,0xe3ccb2);
    plants.push([x,y+.57,z,.73,.37,deg%2?0xe57591:0xe9ac37]);
  }
  // Granite armour along the upper edge of the revetment.
  along(offset(data.rail,-1.7),1.35,(e,s,a)=>{
    const wave=Math.sin(e*42+s)*.45;
    const x=e+wave*Math.sin(a), z=s-wave*Math.cos(a);
    if (hill(x,z)) plants.push([x,4.05,z,.88+wave*.18,.38+wave*.24,
      [0xada896,0xa19586,0xbfb6ad][plants.length%3]]);
  });
  // Banded flower beds along the two paths between the water features.
  const axis=[[-2583,-1728.5],[-2542,-1686.5]];
  for (const side of [-1,1]) {
    const border=offset(axis,side*7.5);
    strip(deck,subdivide(border,2),-1.7,1.7,(e,s)=>harbourHeight(e,s)+.28,0x59822c);
    along(border,1.3,(e,s,a)=>{
      for (const k of [-1,0,1]) {
        const x=e+k*Math.sin(a), z=s-k*Math.cos(a);
        plants.push([x,harbourHeight(x,z)+.59,z,.79,.48,[0xc82853,0xffb42b,0xf3eac4][k+1]]);
      }
    });
  }
  const trees=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1),
    new THREE.MeshLambertMaterial({toneMapped:false}),plants.length);
  const m=new THREE.Matrix4(),c=new THREE.Color();
  plants.forEach(([x,y,z,r,h,tint],i)=>{
    m.makeRotationY(i*2.37).scale(new THREE.Vector3(r,h,r)).setPosition(x,y,z);
    trees.setMatrixAt(i,m);
    trees.setColorAt(i,c.setHex(tint).multiplyScalar(1.7));
  });
  trees.name='tai-po-gardens';
  trees.userData.noCast=true;
  parent.add(trees);
}

function sail(deck,beam,x,z,yaw,size) {
  const pt=(u,v)=>[x+size*(u*Math.cos(yaw)-v*Math.sin(yaw)),z+size*(u*Math.sin(yaw)+v*Math.cos(yaw))];
  const hull=[[6,0],[2,1.7],[-4,1.5],[-5,0],[-4,-1.5],[2,-1.7]].map(([u,v])=>pt(u,v));
  slab(deck,hull,-1.6,.31*size,cream,0x244861);
  slab(deck,rectangle(x,z,4*size,2*size,yaw),.3*size,.93*size,cream);
  beam([x,.5,z],[x,13*size,z],.13,cream);
  deck.slope(pt(-4.8,0),pt(-.12,0),pt(-.15,0),1.43*size,12.5*size,cream);
  deck.slope(pt(.28,0),pt(5.1,0),pt(.3,0),1.2*size,10.65*size,0xffcc72);
}

export function addNorthHarbour(parent,project,scale) {
  walks.length=0;
  pavement.clear();
  const district=new THREE.Group();
  district.name='tolo-north-bank';
  // These are already district-wide material batches. Do not copy them
  // into the campus grid or fuse them with the Ma On Shan shoreline.
  district.userData.noBatch=true;
  const [x,z]=project(0,0);
  district.position.set(x,0,z);
  district.scale.setScalar(scale);
  parent.add(district);
  terrain(district);
  const landscape=batch(district,'tai-po-shore');
  data.coast.forEach(line=>quay(landscape,line));
  buildings(district,landscape);
  streets(landscape);
  const {beam,finish}=steelwork(district);
  townscape(landscape,beam);
  approaches(landscape,beam);
  marketStation(landscape,beam);
  drawGrid(landscape,data.bore,-1594,-424,12,0x3e693e);
  for (const [x,z] of [[-1320,-225],[-1025,-187]]) {
    const yaw=.123;
    slab(landscape,rectangle(x,z,11,17,yaw),12.45,13.6,0xa9a69a);
    for (const d of [-7.5,7.5]) {
      slab(landscape,rectangle(x-d*Math.sin(yaw),z+d*Math.cos(yaw),11,1.8,yaw),3.9,12.5,0xa29e8f);
    }
  }
  shoreline(landscape,beam);
  garden(landscape,beam);
  lookout(landscape,beam);
  landscaping(district,landscape,beam);
  for (const spec of [[-1580,-1380,.4,1.2],[-2130,-1280,1,1],[-980,-1040,2,.85],
    [-230,-1240,2.7,1],[1050,-830,2,1.5],[1340,-1020,.5,.86],[180,-635,1.3,1.1]]) {
    sail(landscape,beam,...spec);
  }
  landscape.finish();
  finish();
  return data.coast.map(line=>line.map(p=>project(...p)));
}
