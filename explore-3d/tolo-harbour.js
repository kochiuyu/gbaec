/** Northern Tolo Harbour. All dimensions are in the east/south survey
 * frame until the final group transform. See TOLO.md for source coverage. */
import * as THREE from 'three';
import data from './data/tolo-harbour.json' with { type: 'json' };
import { yauKingLane } from './yau-king.js';
import { yauKingSports, inSportsGround } from './yau-king-sports.js';
import { pakShekKok } from './pak-shek-kok.js';
import { centreCrossing, centrePavement } from './tai-po-centre.js';
export { centreLift, centreRoof } from './tai-po-centre.js';
import { cutting, tunnelPortals } from './tolo-cutting.js';
import { kauTerrain, inletClearance } from './tolo-garden.js';
import { districtWall, shanTongGrade, shanTongViaduct, districtPlanting, displacedTrees, drawDistricts, landCover, outdoorCourts, terrainBench } from './tolo-districts.js';
import { hillGrid, parkWays, riversideBank, riverEdge, yuenShinPark } from './yuen-shin.js';
import { lookoutWall } from './star-lookout.js';
import { stationWalks } from './station-walks.js';
import { batch, offset, oval, rectangle, ridgeHeight, townWalks, windows } from './ma-on-shan.js';

const { relief, cycle, promenade } = data;
const bore=cutting(data.bore);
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
  const {points,triangles}=kauTerrain(data.terrain);
  const geometry = new THREE.BufferGeometry();
  const pos = new Float32Array(points.length), colors = new Float32Array(points.length);
  const tint = new THREE.Color(), forest = new THREE.Color(0xbbc4af);
  const ridge = new THREE.Color(0xffdc91);
  for (let i=0;i<points.length;i+=3) {
    const x=points[i]/10, z=points[i+1]/10, h=terrainBench.has(i/3) ? 4 : points[i+2]/10;
    // The old terrain cut only accommodated the cycle track. Carry
    // both copies of each bank vertex (trench and rim) out together.
    if (x>-2917 && x<-2779 && z>-1624 && z<-1574)
      pos.set(riverEdge(x,z,h),i);
    else pos.set([x,h,z],i);
    tint.setHex(0xffffff)
      .lerp(forest,clamp((z-385)/321))
      .lerp(forest,clamp((h-4)/98)).lerp(ridge,clamp((h-120)/416))
      .offsetHSL(0,0,.033*Math.sin(i*7.23)).toArray(colors,i);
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
    side:THREE.DoubleSide,vertexColors:true,toneMapped:false,map:landCover(geometry),
  }));
  mesh.material.color.multiplyScalar(1.45);
  mesh.name='tolo-north-terrain';
  mesh.userData.noCast=true;
  parent.add(mesh);
}

function hill(x,z) {
  // Retain the deck datum above the tidal opening under Tolo Highway.
  if (x>-1684 && x<-1621 && z>-465 && z<-408) return 4;
  const bucket=slopes.get(cell(x,z));
  if (bucket) for (const p of bucket) {
    const a=x-p[0], b=z-p[1], u=a*p[3]+b*p[4], v=a*p[5]+b*p[6];
    if (u>=-.0001 && v>=-.0001 && u+v<=1.0001) return p[2]+p[7]*u+p[8]*v;
  }
  return 0;
}

// Local 8 m grid of the raised gardens above the 4 m waterfront platform.
export function harbourHeight(x,z) {
  if (z>2780 && x<=1280 && southernHeight) return southernHeight(x,z);
  if (x>1280 && z>235) return Math.max(0,ridgeHeight(x,z));
  if (z>-500 && x<-800) return gridHeight(bore,x,z,-1594,-424,12);
  if (x<-2850 && z<-1610) return gridHeight(hillGrid,x,z,-2970,-1742,4);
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
const walks = new Set();
const pavement = new Map();
const nosings = new WeakSet();
// Upper-floor outlines span public passages. Split the street storey
// at both edges of Plover Cove Road and recess the return by the station
// forecourt. Share these walls with Ground view. Keep the surveyed roof.
function ploverFrontages(ring) {
  const side=([x,z])=>.726*(x+3106.45)-.687*(z+1522.5);
  return [-1,1].map(dir=>{
    const outline=[];
    let a=ring.at(-1), prev=dir*side(a)-20.2;
    for (const b of ring) {
      const d=dir*side(b)-20.2;
      if ((d>0)!==(prev>0)) {
        const t=prev/(prev-d);
        outline.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
      }
      if (d>0) outline.push(b);
      a=b;
      prev=d;
    }
    return outline;
  });
}
const lowerWalls=new Map([
  [177,ploverFrontages(data.blocks[177][2])],
  [499,ploverFrontages(data.blocks[499][2])],
  [289,[
    [...data.blocks[289][2].slice(1,11),[-3555.8,-978.8],[-3571.2,-984.3],
      [-3594.5,-1003.5],[-3676.5,-1024.7],[-3689.3,-1023.9]],
    [...data.blocks[289][2].slice(11,14),[-3578.6,-999.4],[-3567.8,-990.3],[-3554,-985.5]],
  ]],
]);

// Test only nearby walls, including the holes inside the Kwong Fuk
// courtyards. Most city blocks never share a cell with the walker.
const facades = new Map();
for (const [id,[,,roof,profile]] of data.blocks.entries()) {
  for (const ring of lowerWalls.get(id) || [roof]) indexWalls(ring,profile?.[7]);
}
function indexWalls(ring,holes) {
  const east=ring.map(p=>Math.floor(p[0]/64)), south=ring.map(p=>Math.floor(p[1]/64));
  for (let i=Math.min(...east);i<=Math.max(...east);i++) {
    for (let j=Math.min(...south);j<=Math.max(...south);j++) {
      const key=i*4096+j;
      if (!facades.has(key)) facades.set(key,[]);
      facades.get(key).push([ring,holes]);
    }
  }
}
function inBlock(x,z) {
  const nearby=facades.get(Math.floor(x/64)*4096+Math.floor(z/64));
  return nearby?.some(([ring,holes])=>inside(x,z,ring) && !holes?.some(hole=>inside(x,z,hole)));
}
const cellKey = (x,z) => Math.floor(x/16)*4096 + Math.floor(z/16);

// The Sha Tin relief arrives after the northern meshes. Add its rendered
// decks to this same index so a walk can continue onto the Ma On Shan bank.
let southernHeight;
export function registerSouthernWalks(quads,height,belowGround,guards) {
  for (const segment of guards) guard(...segment);
  southernHeight=height;
  for (const quad of quads) indexPath(quad,!belowGround?.has(quad));
}

// Rails are thin enough to step across between frames. Index a narrow
// buffer at walking height, using the same endpoints as the visible rail.
// The pavement beneath an overpass must stay open.
const barriers=new Map();
function guard([x,z,h],[e,s,k],radius=.18) {
  const dx=e-x, dz=s-z, length2=dx*dx+dz*dz;
  if (!length2) return;
  const rail={x,z,h,dx,dz,dh:k-h,length2,r2:radius*radius};
  for(let i=Math.floor((Math.min(x,e)-radius)/16);i<=Math.floor((Math.max(x,e)+radius)/16);i++) {
    for(let j=Math.floor((Math.min(z,s)-radius)/16);j<=Math.floor((Math.max(z,s)+radius)/16);j++) {
      const key=i*4096+j;
      if(!barriers.has(key)) barriers.set(key,[]);
      barriers.get(key).push(rail);
    }
  }
}

function clearFloor(x,z,height) {
  const rails=barriers.get(cellKey(x,z));
  if(rails) for(const r of rails) {
    const u=x-r.x, v=z-r.z, t=clamp((u*r.dx+v*r.dz)/r.length2,0,1);
    if(Math.abs(height-r.h-t*r.dh)<1 && (u-t*r.dx)**2+(v-t*r.dz)**2<r.r2) return;
  }
  return height;
}

function indexPath(r, pickable=true, tread=false) {
  if (tread) nosings.add(r);
  if (pickable) walks.add(r);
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

// Only permit indexed paths, local streets and bridge decks. A missing
// surface is a hard boundary, including at the open ends of the river banks.
export function harbourFloor(x,z,feet) {
  const nearby=pavement.get(cellKey(x,z));
  if (!nearby || Math.hypot(x+2514,z+1661)<5 || Math.hypot(x+2594,z+1738)<1.55) return;
  if (x>-2920 && x<-2898 && z<-1670 && z>-1690 && lookoutWall(x,z)) return;
  if (x<-1180 && (inBlock(x,z) || districtWall(x,z))) return;
  // The semicircular terrace is solid. Always stand on the highest
  // tread over the paving, including on approach from below.
  const terrace=Math.hypot(x+1208.2,z+1775.1)<14;
  let h;
  for (const quad of nearby) {
    const [a,b,c,d]=quad;
    const level=triangleHeight(x,z,a,b,c) ?? triangleHeight(x,z,a,c,d);
    // On the helix the same plan position has several different floors.
    // Choose the nearest landing to the previous step. A new tap starts
    // at ground level and can only enter the ramp from the bridge.
    if (level==null || (feet==null && level>8.2 && Math.hypot(x+2514,z+1661)<17)) continue;
    // The first flight at Ma On Shan Plaza runs over the pavement.
    // Step up at its foot, then follow the nosings instead of the path
    // beneath. Keep a walker under the upper deck on the lower level.
    if (feet!=null && Math.abs(level-feet)<.3 && (nosings.has(quad) || (x>2500 && a[2]!==d[2]))) return clearFloor(x,z,level);
    if (h==null || (feet==null || terrace ? level>h : Math.abs(level-feet)<Math.abs(h-feet))) h=level;
  }
  if (h!=null) return clearFloor(x,z,z>3000 && x<1550 ? h : Math.max(h,harbourHeight(x,z)));
}

// Pick the uppermost visible deck along the pointer ray, before the
// terrain fallback. A point on an elevated crossing can project into the
// river several metres away in an oblique view. Follow the ray through
// the same 16 m cells used by Ground view, including sloping approaches.
export function pickCrossing(e,s,height,dx,dz) {
  const start=Math.min(25,height);
  const count=Math.ceil(Math.hypot(dx,dz)*start/7) || 1;
  const ray=new THREE.Ray(new THREE.Vector3(e,height,s),new THREE.Vector3(dx,-1,dz).normalize());
  const verts=Array.from({length:4},()=>new THREE.Vector3());
  const hit=new THREE.Vector3();
  let best=0,result;
  for (let i=0;i<=count;i++) {
    const y=start*(1-i/count);
    if (best>y+7) break;
    const x=e+(height-y)*dx, z=s+(height-y)*dz;
    if (!(x < -2750 || z>3000 && x<1550)) continue;
    for (const a of [-4,4]) for (const b of [-4,4]) {
      const cell=pavement.get(cellKey(x+a,z+b));
      if (!cell) continue;
      for(const q of cell) {
        if (!walks.has(q) || !q.some(v=>v[2]>best)) continue;
        for (let j=0;j<4;j++) verts[j].set(q[j][0],q[j][2],q[j][1]);
        const [u,v,w,t]=verts;
        if (!ray.intersectTriangle(u,v,w,false,hit) && !ray.intersectTriangle(u,w,t,false,hit)) continue;
        if (hit.y<=best) continue;
        const pose=harbourStart(hit.x,hit.z,5,hit.y);
        if (pose) {
          best=hit.y;
          result=pose;
        }
      }
    }
  }
  return result;
}

// Snap to a clear centreline and face along the segment. Use a bounded
// radius for taps, so a tap out in the harbour never teleports to shore.
export function harbourStart(x,z,limit=45,storey) {
  let best;
  // Search local cells only. A long ramp can span several cells.
  const nearby=new Set();
  for (let i=Math.floor((x-limit)/16);i<=Math.floor((x+limit)/16);i++) {
    for (let j=Math.floor((z-limit)/16);j<=Math.floor((z+limit)/16);j++) {
      const cell=pavement.get(i*4096+j);
      if (cell) for (const quad of cell) if (walks.has(quad)) nearby.add(quad);
    }
  }
  for (const [a,b,c,d] of nearby) {
    const u=(a[0]+b[0])/2, v=(a[1]+b[1])/2;
    const dx=(c[0]+d[0])/2-u, dz=(c[1]+d[1])/2-v;
    const len=Math.hypot(dx,dz);
    if (len<.01) continue;
    const k=clamp(((x-u)*dx+(z-v)*dz)/(len*len),.02,.98);
    const e=u+k*dx, s=v+k*dz, dist=Math.hypot(x-e,z-s);
    if (dist>=limit) continue;
    // A road and a covered footbridge can share the same plan position.
    // Snap to the actual candidate surface, preserving its facing direction.
    const height = a[2]+k*(c[2]-a[2]);
    if (storey!=null && Math.abs(height-storey)>.45) continue;
    const h=harbourFloor(e,s,storey!=null || x>1280 ? height : undefined);
    if (h==null || (storey!=null && Math.abs(h-storey)>.45)) continue;
    for (const sign of [1,-1]) {
      const de=sign*dx/len, ds=sign*dz/len;
      const next=harbourFloor(e+de,s+ds,h);
      if (next==null || Math.abs(next-h)>.7) continue;
      best={e,s,h,de,ds,descent:a[2]>=4 && c[2]<1 && next<h ? next-h : 0};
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
    if (line===data.coast[0] && a[0]===-1626.6 && b[0]===-1674.4) continue;
    // Triangulated land covers the top, leaving a sheer face to the water.
    deck.sides([a,b],-3,Math.max(1,hill(...a),hill(...b)),0x8e8979);
  }
}

// Keep geometry and material shared, but give each patch a local bound.
// A single district-wide instance buffer used to submit every tree and
// beam between Tai Po and the islands for even a close park view.
function instances(parent,name,geometry,detailRange) {
  const groups=new Map();
  const key=(x,z)=>Math.floor(x/1120)*32+Math.floor(z/1120);
  const park=key(-2514,-1661);
  const put=(matrix,color,fine=false)=>{
    const position=matrix.elements;
    const x=position[12], z=position[14];
    // Most instances in the park are the small revetment stones,
    // balusters and shrubs. Cull those on a finer grid than tree crowns.
    const close=fine && x>-2900 && x<-1050 && z>-2130 && z<-1420;
    const id=close ? 'near-'+key(3*x,3*z) : key(x,z);
    if (!groups.has(id)) groups.set(id,{parts:[],colors:[],range:close ? 525 : detailRange});
    const {parts,colors}=groups.get(id);
    matrix.toArray(parts,parts.length);
    colors.push(color);
  };
  const finish=()=>{
    const material=new THREE.MeshLambertMaterial({toneMapped:false});
    const tint=new THREE.Color();
    for (const [id,{parts,colors,range}] of groups) {
      const mesh=new THREE.InstancedMesh(geometry,material,colors.length);
      mesh.instanceMatrix.array.set(parts);
      colors.forEach((c,i)=>mesh.setColorAt(i,tint.setHex(c).multiplyScalar(1.7)));
      mesh.name=id===park ? name : name+'-'+id;
      mesh.userData.noCast=true;
      mesh.userData.detailRange=range;
      parent.add(mesh);
    }
    groups.clear();
  };
  return {put,finish};
}

// Endpoints use conventional [east,up,south].
function steelwork(parent) {
  const {put,finish}=instances(parent,'tai-po-metalwork',new THREE.BoxGeometry(),1350);
  const axis=new THREE.Vector3(0,1,0);
  const dir=new THREE.Vector3(), mid=new THREE.Vector3(), size=new THREE.Vector3();
  const rotation=new THREE.Quaternion(), matrix=new THREE.Matrix4();
  function beam(a,b,w,color,d=w) {
    dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const len=dir.length();
    if (len<.001) return;
    mid.set(...a).addScaledVector(dir,.5);
    rotation.setFromUnitVectors(axis,dir.normalize());
    put(matrix.compose(mid,rotation,size.set(w,len,d)),color,w<.24 && len<5);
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
    const arcade=lowerWalls.get(i);
    const floor=arcade ? 8.85 : sill-.45;
    if (arcade) {
      for (const wall of arcade) deck.sides(wall,base-.45,floor,0xb3a795);
      deck.face(r,floor,0xdcd4c6);
    } else if (sill>base) deck.sides(r,base-.45,sill,0xb3a795);
    walls.sides(r,floor,top-.83,tint,[tint,kind===1?0xb1bdc0:0xaaa498,0xb2c4c7]);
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
    if (!i) return yauKingLane(deck,points,{harbourHeight,indexPath,subdivide});
    const line=subdivide(points,6);
    const bridge=i===1, half=i<2 ? 3.6 : 3.2;
    const surface=(x,z)=>{
      const ramp=bridge ? 10.3*clamp((z-512)/78)*clamp((720-z)/82) : 0;
      return harbourHeight(x,z)+.2+ramp;
    };
    strip(deck,line,-half,half,surface,asphalt,true);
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

// Fixtures stay inside the mapped playing surfaces, including the courts
// next to the riverside walk and the short school courts by the station.
function sportsEquipment(deck,beam,kind,at,y,paint) {
  const len=distance(at(0,0),at(1,0)), w=distance(at(0,0),at(0,1));
  const p=(u,v,h)=>{
    const [x,z]=at(u,v);
    return [x,y+h,z];
  };
  const yaw=bearing(at(0,0),at(1,0));
  if (kind==='tennis') {
    for (const v of [.025,.975]) beam(p(.5,v,0),p(.5,v,1.12),.092,steel);
    for (const h of [.19,.38,.57,.76,.98]) {
      beam(p(.5,.025,h),p(.5,.975,h),h>.9 ? .08 : .037,h>.9 ? cream : 0x315462);
    }
    return;
  }
  for (const sign of [1,-1]) {
    const line=sign>0 ? .04 : .96;
    const fromGoal=m=>line+sign*m/len;
    if (kind==='basketball') {
      const post=fromGoal(-.39), back=fromGoal(.93);
      beam(p(post,.5,0),p(post,.5,3.57),.18,steel);
      beam(p(post,.5,3.48),p(back,.5,3.48),.18,steel);
      slab(deck,rectangle(...at(back,.5),.125,1.8,yaw),y+2.92,y+4.02,cream);
      const hoop=circle(...at(fromGoal(1.24),.5),.27,9);
      deck.sides(hoop,y+2.96,y+3.08,0xdf6134);
      const key=fromGoal(Math.min(5.6,len*.17));
      deck.face([at(line,.31),at(key,.31),at(key,.69),at(line,.69)],y+.012,0xaa6154);
      const ring=circle(...at(key,.5),Math.min(1.8,w*.16),16);
      paint([...ring,ring[0]]);
    } else {
      const tall=len>66 ? 2.44 : 2;
      const span=(len>66 ? 3.66 : 1.85)/w;
      const net=fromGoal(-Math.min(1.64,len*.035));
      for (const v of [.5-span,.5+span]) {
        beam(p(line,v,0),p(line,v,tall),.13,cream);
        beam(p(line,v,tall),p(net,v,0),.079,steel);
      }
      beam(p(line,.5-span,tall),p(line,.5+span,tall),.13,cream);
      for (let j=1;j<6;j++) {
        const h=tall*j/6, u=net+(line-net)*j/6;
        beam(p(u,.5-span,h),p(u,.5+span,h),.045,cream);
      }
      if (len<40) continue;
      const box=fromGoal(Math.min(5.5,len*.075));
      paint([at(line,.4),at(box,.4),at(box,.6),at(line,.6)]);
      for (const v of [.023,.977]) {
        const u=fromGoal(len*.07);
        beam(p(u,v,0),p(u,v,11),.245,steel);
        const bar=(v<.5?1:-1)*1.3/w;
        beam(p(u,v,11),p(u,v+bar,11),.22,steel);
        slab(deck,rectangle(...at(u,v+bar),1.8,.46,yaw),y+10.76,y+11.35,cream);
      }
    }
  }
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
    // Twin apricot canopies with thin roof ribs and white fascia.
    for (const v of [-4.36,4.36]) {
      const edge=offset(platform,v);
      for (let j=1;j<edge.length;j++) deck.panel(edge[j-1],edge[j],16.42,16.83,cream);
    }
    strip(deck,platform,-1.1,1.1,()=>16.91,0xcba88c);
    strip(deck,platform,-3*side,-2.72*side,()=>12.24,0xf1c464);
    along(platform,6,(x,z,a)=>{
      const u=4.36*Math.sin(a),v=-4.36*Math.cos(a);
      beam([x-u,16.96,z-v],[x+u,16.96,z+v],.11,cream);
      beam([x-u*.86,16.38,z-v*.86],[x+u*.86,16.38,z+v*.86],.18,steel);
    });
    const edge=offset(platform,side*2.86);
    for (let j=1;j<edge.length;j++) {
      deck.panel(edge[j-1],edge[j],10.52,12.17,0xcfcabb);
      deck.panel(edge[j-1],edge[j],12.17,13.3,0x8caaac);
    }
    along(edge,3.3,(x,z)=>beam([x,12,z],[x,13.42,z],.087,steel));
    along(platform,12,(x,z)=>beam([x,10.6,z],[x,16.9,z],.42,steel));
  }
  for (let x=-3490;x>=-3580;x-=17) beam([x,4,-1046],[x,10.6,-1046],3,0xaaa397);
  slab(deck,rectangle(-3532,-1047,60,27,.04),16.86,18.1,0xd6d5c9);
}

// Two open Lam Tsuen spans. Parameterise both the deck and its paths
// from the same cross-sections, including the painted cycle surface.
// See TOLO.md for which parts of the profiles are interpolated.
const openSpans=[
  {a:[-3292.9,-1648.2],b:[-3237.8,-1609.8],width:3.5,profile:[6.52,6.16]},
  {a:[-2999.3,-1667.9],b:[-3042.9,-1606.0],width:6.1,profile:[6.58,7.13,7.27,7.31,7.26,7.11,6.69]},
].map(({a,b,width,profile})=>{
  const dx=b[0]-a[0], dz=b[1]-a[1], length=distance(a,b);
  const point=t=>[a[0]+dx*t,a[1]+dz*t];
  const level=(x,z)=>{
    const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(length*length));
    const j=t*(profile.length-1), i=Math.min(profile.length-2,Math.floor(j));
    const h=profile[i]+(profile[i+1]-profile[i])*(j-i);
    // Roll the bank paths back onto the existing town level. The
    // lower towpath at Kwong Fuk stays beneath the southern abutment.
    const run=width>5?22:26;
    return 4.12+(h-4.12)*clamp(1-(distance(point(t),[x,z])-width/2)/run);
  };
  return {level,width,point,line:profile.map((h,i)=>point(i/(profile.length-1)))};
});

// Retain the raised portions of the town and cycle approaches. Stop
// at the underside of the border and leave the walking surface clear.
function bankSides(deck,path,w,level,lip=0) {
  for(const d of [-w,w]) {
    const side=offset(path,d).map(([x,z])=>[x,z,level(x,z)]);
    for(let i=1;i<side.length;i++) {
      const a=side[i-1], b=side[i];
      const high=Math.max(a[2],b[2]);
      if(high>(lip?4.37:4.17)) deck.panel(a,b,3.98-high,-lip,0xb9afa1);
    }
  }
}

function townscape(deck,beam) {
  const finishes={estate:0xc4bfa8,park:0x70a24f,pool:0x4db9c3,play:0xc78863,
    basketball:0x468784,tennis:0x487f68,soccer:0x669f55};
  for (const [kind,r] of data.grounds.concat(outdoorCourts)) {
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
    sportsEquipment(deck,beam,kind,at,y,paint);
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
  // Raised approaches need both a solid edge and a matching walk mesh.
  // Densify only the affected ways, leaving flat town paths batched.
  function approach(line,w,level,color) {
    const path=subdivide(line,1.5);
    strip(deck,path,-w,w,level,color,true);
    bankSides(deck,path,w,level);
  }
  const centreWays=new Set([508,533,535,536,537,540,550,551,564,573,581]);
  const westWays=new Set([849,855,925,930,941,943,944]);
  const eastWays=new Set([1207,1280,1646,1647]);
  for (const [id,[cycleway,r]] of data.townPaths.entries()) {
    if (parkWays.has(id)) continue; // profiled walks and stairs below
    // The same northern fork at Yuen Shin Road is already built with its
    // full grade in cycleways(). A flat duplicate traps the uphill walker
    // on a lower surface until the clipped end of the town survey.
    const fork=data.cycleLinks[1];
    if (cycleway && distance(r.at(-1),fork.at(-1))<.1 && distance(r[0],fork[0])<4) continue;
    const w=cycleway ? 1.58 : 1.14;
    // These cycle approaches already have their own graded decks.
    if(id===1640 || id===1643 || id===1645) continue;
    const level=centreWays.has(id)?centrePavement : westWays.has(id)?openSpans[0].level
      : eastWays.has(id)?openSpans[1].level : [367,546,654,1591,1592].includes(id)?shanTongGrade:null;
    if(level) {
      // The south edge of 535 used to run inside the last returning
      // flight. Keep its full width beside the stringer and taper back
      // to the surveyed join with 573 beyond the lift approach.
      const line=id===535 ? [[r[0][0],-1739.96],[-3597.9,-1739.96],r[1]] : r;
      approach(line,w,level,cycleway?0xad5143:0xe4d5bc);
      continue;
    }
    // Four clipped ways continue up the raised west garden. Keep their
    // edges above the 8 m grid there, including the short hairpin.
    const rise=r.some(([e,z])=>e>-2804 && z<-1580);
    const grade=(e,z)=>(cycleway ? .16 : .12)+(rise ? Math.max(4,harbourHeight(e,z)) : 4);
    strip(deck,rise ? subdivide(r,2) : r,-w,w,grade,cycleway ? 0xad5143 : 0xe4d5bc,true);
  }
  drawGrid(deck,hillGrid,-2970,-1742,4,0x659952);
  yuenShinPark(deck,beam,data.townPaths,indexPath,guard);
  // The Plover Cove Road through lanes and both pedestrian passages
  // continue under the podium between the previously clipped road ends.
  for(const line of [
    [[-3104.3,-1524.9],[-3097,-1517.1],[-3050.7,-1473.3],[-3049.2,-1472]],
    [[-3108.6,-1520.2],[-3101.2,-1512.4],[-3056,-1467.5],[-3055,-1466.6]],
  ]) {
    strip(deck,line,-2.64,2.64,()=>4.16,0xbdb5a6);
    strip(deck,line,-2.25,2.25,()=>4.2,asphalt,true);
    along(line,8,(x,z,a)=>deck.face(rectangle(x,z,3.3,.13,a),4.241,cream));
    along(line,9,(x,z)=>beam([x,8.61,z],[x+1,8.61,z],.12,cream));
  }
  for(const line of [
    [[-3105.5,-1534.1],[-3100.3,-1529.2],[-3091.2,-1520.3],[-3082.2,-1519.6],
      [-3050.5,-1489.6],[-3042.6,-1482.1],[-3039.4,-1479.4]],
    [[-3119.8,-1519.9],[-3115.4,-1515.8],[-3106.6,-1508.1],[-3102.1,-1492.9],
      [-3073.7,-1464.6],[-3062.8,-1461.8],[-3059.5,-1458.7]],
  ]) strip(deck,line,-1.39,1.39,()=>4.14,paving,true);
  for(let j=0;j<6;j++) {
    const x=-3102.8+8.5*j,z=-1518.8+8.3*j;
    beam([x,3.95,z],[x,8.85,z],.57,0xbdb5a6);
  }
  const landing=(ring,y)=>indexPath(ring.map(([x,z])=>[x,z,y]),false);
  centreCrossing(deck,{beam,slab,strip,indexPath,rectangle,landing,approach,guard});
  approach([[-3602.2,-1784.3],[-3601.1,-1784.3]],1.2,centrePavement,paving);
  // The west span extends beyond the clipped bank paths at both ends.
  for (const line of [
    [[-3297,-1647.9],[-3292.9,-1648.2]],
    [[-3297,-1647.9],[-3295.4,-1654.3],[-3295.8,-1658],[-3298.6,-1663.8]],
    [[-3237.8,-1609.8],[-3233.1,-1603.9],[-3230.6,-1597.6]],
  ]) approach(line,1.2,openSpans[0].level,paving);
  for(const {line,point,level,width} of openSpans) {
    const rim=width/2, half=rim-.22, dual=width>5;
    const left=offset(line,-rim), right=offset(line,rim);
    for(let i=1;i<line.length;i++) {
      const tile=[left[i-1],right[i-1],right[i],left[i]].map(([e,s])=>[e,s,level(e,s)]);
      slab(deck,tile,-.44,0,0xdfd4bc,0xa8a08f);
      deck.face(tile,-.44,0xa8a08f);
    }
    strip(deck,line,-half,half,(x,z)=>level(x,z)+.01,0xdfd4bc,true);
    if(dual) {
      strip(deck,line,.05,half,(x,z)=>level(x,z)+.026,0xb76051);
      strip(deck,line,-.07,.07,(x,z)=>level(x,z)+.044,cream);
    }
    for(const side of [-1,1]) {
      // The older cycle path crosses the northern end of the paired
      // deck. Leave the width of that junction free of kerbs and bars.
      const railLine=dual ? [point(3.6/distance(line[0],line.at(-1))),...line.slice(1)] : line;
      const rail=offset(railLine,side*(rim-.12));
      for(let i=1;i<rail.length;i++) {
        const [x,z]=rail[i-1], [u,v]=rail[i];
        for(const h of [.14,1.13]) beam([x,level(x,z)+h,z],[u,level(u,v)+h,v],.125,
          dual && h<1 ? 0xa9423a:steel);
      }
      along(rail,dual ? .27 : 1.6,(x,z)=>{
        const h=level(x,z);
        beam([x,h,z],[x,h+1.13,z],dual ? .048 : .11,cream);
      });
    }
    for(const t of [.31,.69]) {
      const [x,z]=point(t);
      beam([x,-.3,z],[x,level(x,z)-.35,z],1.32,0x918e83);
    }
  }
}

// The divided roads near the park share a paved junction surface.
// Interior rings preserve medians. Paint ends before each turning mouth.
function parkRoads(deck) {
  const {surface,paving,edge,mark}=data.streets;
  for (const [r,...holes] of data.streets.yards) deck.face(r,4.11,0xb5afa1,holes);
  // Respect the traffic islands. Picking a surface here uses the same
  // triangulation as the visible paving, including the interior rings.
  for (const [areas,y,tint] of [[paving,4.17,0xcfc3ad],[surface,4.215,asphalt]]) {
    for (const [r,...holes] of areas) {
      deck.face(r,y,tint,holes);
      const point=ring=>ring.map(([x,z])=>new THREE.Vector2(x,z));
      const vertices=[...r,...holes.flat()].map(([x,z])=>[x,z,y]);
      for (const [a,b,c] of THREE.ShapeUtils.triangulateShape(point(r),holes.map(point))) {
        indexPath([vertices[a],vertices[b],vertices[c],vertices[c]]);
      }
    }
  }
  for (const line of edge) strip(deck,line,-.078,.078,()=>4.25,0xf6da80);
  for (const [centre,line] of mark) {
    if (centre) {
      for (const a of [-.14,.14]) strip(deck,line,a-.07,a+.07,()=>4.264,cream);
    } else {
      along(line,7.5,(x,z,a)=>deck.face(rectangle(x,z,3.2,.16,a),4.26,cream));
    }
  }
}

// CEDD approach levels are close to 8.6 mPD. The north-bank path
// passes underneath at about 3.4 mPD. Interpolate across the river.
// Do not follow the riverbed heights of the draped pedestrian link.
// The southern embankment continues well past the last bridge pier.
const bridgeRise=z=>Math.min(clamp((z+1680)/84),clamp((-z-1346)/153));

function yuenShin(deck,beam,line,width) {
  const road=subdivide(line,7), r=width/2;
  const grade=(x,z)=>4.22+3.03*bridgeRise(z);
  strip(deck,road,-r-.22,r+.22,(x,z)=>grade(x,z)-.08,0xb0a99f);
  strip(deck,road,-r,r,grade,asphalt);
  if (width>6) along(road,7.5,(x,z,a)=>deck.face(rectangle(x,z,3.2,.15,a),grade(x,z)+.09,cream));
  for (const side of [-1,1]) {
    const edge=offset(road,side*r);
    strip(deck,road,side*r-.34*side,side*r-.19*side,(x,z)=>grade(x,z)+.04,cream);
    for (let j=1;j<edge.length;j++) {
      const [x,z]=edge[j-1], [e,s]=edge[j];
      if (z>-1420 && s>-1420) continue;
      const a=grade(x,z), b=grade(e,s);
      const raised=(s+z)/2>-1603 && (s+z)/2<-1500;
      deck.panel([x,z,a],[e,s,b],-.58,0,0xb2ac9e);
      if (!raised) deck.panel([x,z,a],[e,s,b],-3.55,-.58,0x948e83);
      beam([x,a+.72,z],[e,b+.72,s],.14,steel);
      beam([x,a-.04,z],[e,b-.04,s],.36,0xcccbbe);
    }
    along(edge,3.4,(x,z)=>{
      if (z<=-1420) beam([x,grade(x,z),z],[x,grade(x,z)+.76,z],.12,steel);
    });
  }
  if (line[0][1]<-1490 && line.at(-1)[1]<-1490 && Math.abs(line[0][1]-line.at(-1)[1])>85) {
    along(road,30,(x,z)=>beam([x,-1,z],[x,grade(x,z)-.15,z],1.7,0xbab3a3,2.9));
  }
}

// Median lamps and edge protection along the existing Tolo Highway
// carriageways. Both runs remain at least 7 m from the walking network.
function highwayFixtures(road,r,grade,beam) {
  for (const side of [-1,1]) {
    const edge=offset(road,side*(r+.21));
    for (let j=1;j<edge.length;j++) {
      const [x,z]=edge[j-1],[e,s]=edge[j];
      if (Math.max(z,s)>710) continue;
      beam([x,grade(x,z)+.67,z],[e,grade(e,s)+.67,s],.22,0xbbc1bd);
    }
    along(edge,7,(x,z)=>{
      if (z<710) beam([x,grade(x,z)-.12,z],[x,grade(x,z)+.75,z],.145,0x77818a);
    });
    if (side<0) along(edge,41,(x,z,a)=>{
      if (z>707) return;
      const y=grade(x,z);
      const u=Math.sin(a),v=-Math.cos(a);
      const arm=[x+2.37*u,y+10.93,z+2.37*v];
      beam([x,y-.18,z],[x,y+10.14,z],.22,0x8c9396);
      beam([x,y+10,z],arm,.149,0x8c9396);
      beam(arm,[x+3.57*u,y+10.93,z+3.57*v],.32,cream);
    });
  }
}

function streets(deck,beam) {
  parkRoads(deck);
  // The narrower Yuen Shin Road flyovers and slips are motorway links
  // too. Their width alone cannot distinguish them from a town street.
  const slips=new Set([235,239,242,243,245,246,251,253,254,255,258,259,296,298,300,301]);
  for (const [id,[width,bridge,line,profile]] of data.roads.entries()) {
    if (profile==='yuen') {
      yuenShin(deck,beam,line,width);
      continue;
    }
    const r=width/2, highway=width>=12;
    const shanApproach=[9,18,102,218,219,329].includes(id);
    const road=subdivide(line,shanApproach ? 3 : bridge ? 6 : highway ? 16 : 24);
    if (highway && road[0][1]>800) {
      road[0]=[road[0][0]+.9,road[0][1]+.6];
    } else if (highway && road.at(-1)[1]>800) {
      road[road.length-1]=[road.at(-1)[0]+.9,road.at(-1)[1]+.6];
    }
    // Project along the centreline so the taper also reaches zero at
    // both edges of the join, including on the wide carriageways.
    const inset=(x,z,a,b)=>((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/(distance(a,b)||1);
    // Tolo Highway and Tat Wan Road pass above the East Rail corridor.
    // Apply the same grade to both parts of each split way at the joint.
    const y=(x,z)=>{
      if (shanApproach && shanTongGrade(x,z)>4.2) return shanTongGrade(x,z);
      // Keep the Lam Tsuen and Kwong Fuk crossings level over open water.
      if (bridge && x<-2800 && z<-1400 && z>-1770) return 4.2;
      // Parallel road decks across Tai Po River must not sample the
      // river bed. Both banks are on the same four-metre datum.
      if (id===287 || id===288) return 4.2;
      const rail=highway ? clamp((159-Math.hypot(x+3162,z+1032))/107)
        : width===8 ? clamp((98-Math.hypot(x+2900,z+981))/75) : 0;
      // Taper short bridge decks to both adjoining carriageways.
      const taper=bridge ? clamp(Math.min(
        inset(x,z,road[0],road[1]),inset(x,z,road.at(-1),road.at(-2)))/20) : 1;
      // The parallel Shan Tong Road footbridges emerge under both
      // carriageways. Taper the viaduct to the adjoining road sections.
      const shanTong=highway ? shanTongViaduct(x,z) : 0;
      const overpass=Math.max(shanTong,rail*10,bridge ? .95*taper : 0);
      return Math.max(1,harbourHeight(x,z))+(highway ? .46 : .2)+overpass;
    };
    strip(deck,road,-r-.6,r+.6,(x,z)=>y(x,z)-.06,0xb6b3a5);
    strip(deck,road,-r,r,y,asphalt,!highway && !slips.has(id));
    if (shanApproach || bridge || (highway && line.some(p=>shanTongViaduct(...p)>0)) || (line.some(([x,z])=>x<-2810 && Math.abs(z+1010)<135) && width>=8)) {
      strip(deck,road,-r,r,(x,z)=>y(x,z)-.64,0xb9ac9c);
      for (const side of [-1,1]) {
        const edge=offset(road,side*r);
        for (let i=1;i<edge.length;i++) {
          const a=edge[i-1],b=edge[i];
          const base=y(...a);
          if (shanApproach && !bridge && base>4.3) deck.panel([...a,base],[...b,y(...b)],3.94-Math.max(base,y(...b)),0,0xb9afa1);
          else if (base>harbourHeight(...a)+1) deck.sides([[...a,base],[...b,y(...b)]],-.65,0,0xab9a8c);
        }
      }
    }
    if (highway) highwayFixtures(road,r,y,beam);
    if (highway || width>=8) {
      for (const edge of [-r+.24,r-.24]) strip(deck,road,edge-.09,edge+.09,(x,z)=>y(x,z)+.046,cream);
      for (const shift of highway?[-r/3,r/3]:[0]) {
        along(offset(road,shift),9,(x,z,a)=>deck.face(rectangle(x,z,4,.16,a),y(x,z)+.055,cream));
      }
    }
  }
  for (const r of data.piers) {
    if (r===data.piers[5]) continue; // Custom floating pier at Lake Egret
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
  // Matched crest/toe stations for the sloping granite armour. The
  // triangulated land stops at the railing, not at the distant waterline.
  for (let i=1;i<data.rail.length;i++) {
    deck.face([[...data.rail[i-1],4.1],[...data.rail[i],4.1],
      [...promenade[i],-.35],[...promenade[i-1],-.35]],0,0x908779);
  }
  for (const edge of [data.pak,data.rail]) {
    const park=edge===data.rail;
    const line=subdivide(edge,8);
    const surface=(x,z)=>park ? 4.19 : Math.max(harbourHeight(x,z),coastalGrade(x))+.16;
    if (park) {
      // At the western lawn the footpath runs inland of the cycleway.
      // The narrow kerb widens into the red promenade past the lookout.
      const inside=offset(line,1).map(([x,z],i)=>{
        const [a,b]=line[i];
        const w=1.06+1.86*clamp((-z-1664)/19)+1.68*clamp((x+2360)/22);
        return [a+(x-a)*w,b+(z-b)*w];
      });
      for (let i=1;i<line.length;i++) {
        const quad=[line[i-1],inside[i-1],inside[i],line[i]].map(p=>[...p,4.19]);
        deck.face(quad,0,line[i][1]<-1675?0xb85b4e:0xd9c6ad);
        indexPath(quad);
      }
    } else strip(deck,line,0,4,surface,paving,true);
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
    if (park) {
      // LCSD promenade photo. Pink balusters, square piers, red triangular
      // arms and suspended spherical luminaires.
      along(rail,.48,(x,z)=>beam([x,4.32,z],[x,5.27,z],.078,0xe9a597));
      along(rail,6,(x,z,a)=>{
        slab(deck,rectangle(x,z,.52,.52,a),4.24,5.44,0xeab6aa);
        slab(deck,rectangle(x,z,.66,.66,a),5.44,5.54,0xffdfcd);
      });
    }
    along(offset(line,.54),28,(x,z,a)=>{
      const y=surface(x,z), color=park?0xba484f:steel;
      const tip=[x+1.32*Math.sin(a),y+4.6,z-1.32*Math.cos(a)];
      beam([x,y,z],[x,y+5.37,z],.14,color);
      beam([x,y+4.6,z],tip,.12,color);
      beam(tip,[x,y+5.33,z],.075,color);
      beam(tip,[tip[0],y+4.22,tip[2]],.068,color);
      slab(deck,circle(tip[0],tip[2],.28,8),y+4.17,y+4.28,color);
      slab(deck,circle(tip[0],tip[2],.235,8),y+3.86,y+4.17,cream);
      slab(deck,circle(tip[0],tip[2],.145,8),y+3.77,y+3.87,cream);
    });
  }
  cycleways(deck,beam);
}

function cycleways(deck,beam) {
  // Turn down towards the park as the two northern approaches diverge.
  const rise=(x,z)=>2.88*Math.min(bridgeRise(z),clamp((-2778-x)/47));
  const track=(x,z)=>x>=34 ? .42/.55 : Math.max(harbourHeight(x,z),coastalGrade(x))+.31+rise(x,z);
  // The park track has a grey riding surface beside the red footway.
  // Break the centre paint where the pavilion links cross the lanes.
  const crossings=[[-2470,-1615],[-2182,-1944],[-2098,-1944],[-2014,-1944],
    [-1745,-1947],[-1467,-1877],[-1383,-1832],[-1337,-1819]];
  function lane(line,half,border,y,parkStart,bankEdge=false) {
    strip(deck,line,-border,border,(x,z)=>y(x,z)-.07,cream);
    if(bankEdge) bankSides(deck,line,border,y,.07);
    const park=parkStart ? line.findIndex(p=>distance(p,parkStart)<.01) : -1;
    const left=offset(line,-half), right=offset(line,half);
    for (let i=1;i<line.length;i++) {
      const quad=[left[i-1],right[i-1],right[i],left[i]].map(([x,z])=>[x,z,y(x,z)]);
      deck.face(quad,0,park>=0 && i>park ? 0x62656a : 0xa84633);
      indexPath(quad);
    }
    along(line,6,(x,z,a)=>{
      if (crossings.some(p=>distance(p,[x,z])<3.4)) return;
      const dash=rectangle(x,z,2.8,.12,a).map(([e,s])=>[e,s,y(e,s)]);
      deck.face(dash,.048,cream);
    });
  }
  const line=subdivide(cycle,5);
  lane(line,2.12,2.44,track,data.cycleLinks[0].at(-1));
  // Paint short left-hand lane arrows on the long straight approaches.
  // Project onto the riding surface and keep crossing mouths clear.
  along(line,85,(x,z,a)=>{
    if (x<-2750 || x>-1220 || z>-1550 || crossings.some(p=>distance(p,[x,z])<8)) return;
    for (const dir of [-1,1]) {
      const at=localFrame(x,z,dir===1?a:a+Math.PI);
      const arrow=[[1,0],[.18,-.33],[.18,-.09],[-1,-.09],[-1,.09],[.18,.09],[.18,.33]];
      deck.face(arrow.map(([u,v])=>{
        const [e,s]=at(u,v-1.06);
        return [e,s,track(e,s)];
      }),.056,cream);
    }
  });
  // The gate at Dai King Street interrupts the paint for a short shared
  // strip. The eastern section continues on to Tolo Corner.
  const gate=[[-1342.8,-1820.2],[-1331.8,-1817.1]];
  strip(deck,gate,-2.5,2.5,()=>4.38,paving);
  const lower=x=>4.34-2.34*clamp(Math.min((x+2915)/39,(-2781-x)/31));
  const [river,fork,kwongFuk]=data.cycleLinks;
  const bank=(x,z)=>x<-2950 ? Math.max(4.34,openSpans[1].level(x,z)+.03) : lower(x);
  lane(subdivide(river,3),1.65,1.89,bank,null,true);
  const spur=subdivide(fork,4);
  lane(spur,1.65,1.89,(x,z)=>4.34+rise(x,z));
  // The bridge has its own cycle deck. Only the approach is separate.
  lane(subdivide(kwongFuk.slice(1),2),1.65,1.89,bank,null,true);
  riversideBank(deck,data.underpass,river,bank,indexPath,beam,guard);
  // Leave the branch mouth open. Continue the outside barrier along the
  // spur, turning the inside barrier back onto the park approach.
  const crossing=line.filter(([x,z])=>x<-2768 && z<-1341);
  // Continuous footway alongside the cycle bridge. Pull the outer
  // parapet back to the edge, leaving a gap at the south stair landing.
  const split=crossing.findIndex(p=>distance(p,fork[0])<.01);
  const span=crossing.slice(0,crossing.findIndex(([x])=>x>-2769)+1);
  const foot=offset(span,-4.38), kerb=offset(span,-2.12);
  // The inside of the turn by the fork widens towards the surveyed
  // park path (way 1497). Ease out the parapet along the same curve.
  for(let j=split-2;j<=split+2;j++) {
    const t=1-Math.abs(j-split)/3;
    foot[j][0]-=.38*t;
    foot[j][1]+=2.45*t;
  }
  for(let j=1;j<span.length;j++) {
    const quad=[foot[j-1],kerb[j-1],kerb[j],foot[j]].map(([x,z])=>[x,z,track(x,z)+.045]);
    deck.face(quad,0,0xe3d5be);
    indexPath(quad);
  }
  // Split only the two parapet spans at the landing. Dropping whole
  // 5 m panels on either side left the adjacent deck unguarded.
  const stairMouth=(x,z)=>x<-2820 && Math.abs(z+1461.9)<1.39;
  for(const s of [-1463.3,-1460.5]) {
    const i=foot.findIndex(([x,z],j)=>j && x<-2820 && (z-s)*(foot[j-1][1]-s)<0);
    if(i<1) continue;
    const [x,z]=foot[i-1], [e,t]=foot[i];
    const a=x+(e-x)*(s-z)/(t-z), h=track(a,s);
    foot.splice(i,0,[a,s]);
    beam([a,h-.09,s],[a,h+1.12,s],.095,steel);
  }
  const west=offset(crossing,2.32), outer=offset(spur,1.8), inner=offset(spur,-1.8);
  const edges=[
    foot,
    west.slice(0,split).concat(outer),
    inner.slice(1).reverse().concat(west.slice(split+1)),
  ];
  // Leave the lower river path open at its junction with the track.
  const mouth=river.at(-1);
  const atMouth=(x,z)=>x<mouth[0] && distance([x,z],mouth)<3.5;
  for (const edge of edges) {
    for (let i=1;i<edge.length;i++) {
      const [x,z]=edge[i-1], [e,s]=edge[i];
      if(edge===foot && stairMouth((x+e)/2,(z+s)/2)) continue;
      if(atMouth(x,z) || atMouth(e,s) || atMouth((x+e)/2,(z+s)/2)) continue;
      const a=track(x,z), b=track(e,s);
      if (Math.max(a,b)<4.36) continue;
      if(edge===foot && Math.abs((s+z)/2+1462)<20) guard([x,z,a],[e,s,b]);
      if ((s+z)/2<-1603 || (s+z)/2>-1500)
        deck.panel([x,z,a],[e,s,b],-3.4,-.15,0xa49d93);
      beam([x,a-.38,z],[e,b-.38,s],.62,0x9f998e);
      for (const y of [.44,1.11]) beam([x,a+y,z],[e,b+y,s],.11,cream);
    }
    along(edge,2.75,(e,s)=>{
      const h=track(e,s);
      if (h>4.34 && !atMouth(e,s) && !(edge===foot && stairMouth(e,s))) beam([e,h-.09,s],[e,h+1.12,s],.095,steel);
    });
  }
  along([[-2836,-1504.1],[-2823.4,-1613.9]],27,(e,s)=>
    beam([e,-1,s],[e,track(e,s)-.1,s],1.8,0xb0a99a));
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

// LCSD terrace photograph and LandsD roof plan. Local u runs along
// the gallery and positive v faces the harbour.
function terrace(deck,beam) {
  const yaw=.266, c=Math.cos(yaw), s=Math.sin(yaw);
  const at=(u,v)=>[-1753+c*u-s*v,-1914+s*u+c*v];
  const box=(u,v,w,d,lo,hi,col)=>slab(deck,rectangle(...at(u,v),w,d,yaw),lo,hi,col);
  const post=(u,v,lo,hi,w,col)=>{
    const [x,z]=at(u,v);
    beam([x,lo,z],[x,hi,z],w,col);
  };
  const peach=0xe7bb9b;
  box(0,0,96,8.2,3.94,4.29,0xd1ab8c);
  for (const dir of [-1,1]) {
    const u=dir*26;
    box(u,0,44,8,9.93,10.5,cream);
    const ends=rectangle(...at(u,0),44,8,yaw);
    for (let i=0;i<4;i++) deck.slope(ends[i],ends[(i+1)%4],at(u,0),10.5,11.28,0xfff3df);
    for (const v of [-3.46,3.46]) {
      box(u,v,44.2,.5,9.1,10.04,peach);
      for (let j=4;j<=48;j+=5.5) {
        post(dir*j,v,4.26,10,.42,peach);
        post(dir*j,v,4.24,5.23,.67,cream);
        post(dir*j,v,8.76,9.37,.71,cream);
      }
      for (let j=7;j<47;j+=5.5) {
        box(j*dir,v*.55,3.5,.52,4.73,4.9,0xb07551);
        for (const k of [-1,1]) post(j*dir+k*1.32,v*.55,4.28,4.76,.2,steel);
      }
    }
  }
  // Skylight, glazing bars, raised portal and semicircular landings.
  const corners=rectangle(...at(0,0),8,8,yaw);
  for (let i=0;i<4;i++) {
    const a=corners[i],b=corners[(i+1)%4];
    deck.slope(a,b,at(0,0),10.22,12.14,0x94b9ba);
    beam([a[0],10.28,a[1]],[-1753,12.2,-1914],.19,cream);
  }
  for (const dir of [-1,1]) {
    box(0,dir*3.82,9,.42,9.5,11.18,cream);
    box(0,dir*3.82,2.4,.43,11.16,12.23,cream);
    for (let i=0;i<3;i++) {
      const r=4.88-.42*i;
      const arc=Array.from({length:19},(_,j)=>at(r*Math.cos(j*Math.PI/18),dir*(3.65+r*.53*Math.sin(j*Math.PI/18))));
      slab(deck,arc,4.01,4.23+i*.033,cream,peach);
    }
  }
  // The gallery aisle connects the central steps to both ends.
  strip(deck,[at(-48,0),at(48,0)],-1.27,1.27,()=>4.31,0xead5b6,true);
  strip(deck,[at(0,-6.8),at(0,7)],-1.34,1.34,()=>4.335,0xead5b6,true);
}

// Place pieces in the local frame of a path or a building façade.
function localFrame(x,z,a) {
  const c=Math.cos(a), s=Math.sin(a);
  return (u,v)=>[x+c*u-s*v,z+s*u+c*v];
}

// Side-on wheels and a small diamond frame. The parked bicycles are
// scenic examples, independent of the campus vehicle simulation.
function parkedBike(beam,x,z,a,y,color) {
  const at=localFrame(x,z,a);
  const pt=(u,h,v=0)=>{
    const [e,s]=at(u,v);
    return [e,y+h,s];
  };
  for (const u of [-.53,.53]) {
    const rim=t=>pt(u+.307*Math.cos(t),.32+.307*Math.sin(t));
    for (let i=0;i<12;i++) beam(rim(i*Math.PI/6),rim((i+1)*Math.PI/6),.046,0x292b2e);
    for (const t of [0,Math.PI/2]) beam(rim(t),rim(t+Math.PI),.018,steel);
  }
  const rear=pt(-.53,.32), seat=pt(-.21,.75), crank=pt(-.09,.28), stem=pt(.37,.74);
  for (const [p,q] of [[rear,seat],[seat,crank],[crank,rear],[seat,stem],[stem,crank],[pt(.53,.32),pt(.3,.97)]])
    beam(p,q,.055,color);
  beam(seat,pt(-.24,.88),.047,steel);
  beam(pt(-.37,.88),pt(-.12,.88),.083,0x363235);
  beam(pt(.3,.97,-.22),pt(.3,.97,.22),.044,steel);
}

function streetFurniture(deck,beam) {
  const metal=0x466257;
  function bench(x,z,a,y) {
    const at=localFrame(x,z,a);
    for (const u of [-.66,.66]) {
      for (const v of [-.23,.21]) {
        const [e,s]=at(u,v);
        beam([e,y-.32,s],[e,y+.45,s],.086,metal);
      }
      const [e,s]=at(u,-.25);
      beam([e,y+.4,s],[e,y+.97,s],.068,metal);
    }
    for (const [v,h] of [[-.17,.46],[0,.46],[.17,.46],[-.25,.7],[-.25,.9]])
      slab(deck,rectangle(...at(0,v),1.84,h>.5?.075:.15,a),y+h-.04,y+h+(h>.5?.11:.035),0xac6742);
  }
  for (const [kind,x,z,a,colour] of data.furniture) {
    const y=Math.max(harbourHeight(x,z),4)+.12;
    if (kind==='seat') bench(x,z,a,y);
    if (kind==='bin') {
      const body=colour==='yellow' ? 0xeeba42 : colour==='orange' ? 0xdf762b : 0x376458;
      slab(deck,circle(x,z,.31,8),y-.19,y+.73,body);
      slab(deck,circle(x,z,.33,8),y+.73,y+.8,steel);
      slab(deck,circle(x,z,.205,8),y+.8,y+.83,0x222f30);
    }
    if (kind==='water') {
      slab(deck,rectangle(x,z,.37,.39,a),y-.24,y+.84,metal);
      slab(deck,circle(x,z,.32,10),y+.81,y+.95,0xcbd1ce);
      slab(deck,circle(x,z,.25,10),y+.95,y+.97,steel);
      beam([x,y+.97,z],[x,y+1.1,z],.065,cream);
    }
    if (kind==='lamp') {
      beam([x,y-.25,z],[x,y+4.26,z],.103,steel);
      slab(deck,circle(x,z,.23,8),y+4.19,y+4.46,cream);
      slab(deck,circle(x,z,.31,8),y+4.46,y+4.55,metal);
    }
  }
  for (const [x,z,a] of data.cycleRacks) {
    const at=localFrame(x,z,a);
    slab(deck,rectangle(x,z,7.4,2.25,a),3.9,4.16,0xcebba0);
    for (let i=-5;i<=5;i++) {
      if (!i) continue; // Leave the approach through the middle open.
      const [u,v]=at(.51*i+.62*Math.sign(i),-.6);
      const [e,s]=at(.51*i+.62*Math.sign(i),.6);
      beam([u,4.12,v],[u,4.94,v],.058,steel);
      beam([e,4.12,s],[e,4.94,s],.058,steel);
      beam([u,4.94,v],[e,4.94,s],.058,0xa3afa9);
      if (i===-4 || i===2)
        parkedBike(beam,...at(.51*i+.62*Math.sign(i)+.24,0),a+Math.PI/2,4.16,i<0?0x278598:0xbf5436);
    }
  }

  // The tower-side bike kiosk and the neighbouring canopy have the
  // same low roof line in the CEDD surface model (roughly 8.4 mPD).
  for (const [x,z,a] of [[-2485.5,-1615.8,-.71],[-2499,-1600,-.694]]) {
    const at=localFrame(x,z,a);
    const base=rectangle(x,z,5.4,5,a);
    slab(deck,rectangle(x,z,6.8,5.6,a),3.98,4.22,0xc79781);
    for (let j=0;j<4;j++) {
      const p=base[j],q=base[(j+1)%4];
      deck.slope(p,q,[x,z],6.55,7.22,0xc46375);
      deck.panel(p,q,6.38,6.56,0x9b4d61);
      const [e,s]=at(j===0||j===3?-2.45:2.45,j<2?-2.25:2.25);
      beam([e,4.19,s],[e,6.55,s],.091,steel);
    }
    for (let j=-3;j<=3;j++)
      parkedBike(beam,...at(j*.58,.26),a+Math.PI/2,4.23,j%2?0x3178ad:0xe49329);
    for (const u of [-2.4,2.4]) {
      const [e,s]=at(u,0);
      for (let j=-5;j<=5;j++) {
        const [b,c]=at(u,.42*j);
        beam([b,4.18,c],[b,5.26,c],.054,steel);
      }
      slab(deck,rectangle(e,s,.075,4.3,a),5.22,5.29,0xa1afa6);
    }
  }
  // Three pairs of seats face across the open landing by the fishing area.
  for (const [x,z] of [[-1193.35,-1742.25],[-1186.2,-1738.25],[-1182,-1733.2]]) {
    for (const sign of [-1,1]) bench(x+.33*sign,z-.29*sign,.855+(sign>0?Math.PI:0),4.17);
  }
}

// Open colonnade and round steps at Tolo Corner, facing the landing.
function toloCorner(deck,beam,plants) {
  const a=-.696, at=localFrame(-1208.2,-1775.1,a);
  const tile=0xbc6956;
  const pad=(u,v,w,d,lo,hi,col)=>slab(deck,rectangle(...at(u,v),w,d,a),lo,hi,col);
  slab(deck,data.landing,-.5,4.16,0xb4b2aa,0x87857c);
  pad(0,-3,33,7.4,3.95,4.236,tile);
  // Give Ground view a centreline from the landing through the pergola.
  strip(deck,[at(0,15.2),at(0,-6)],-1.45,1.45,()=>4.227,tile,true);
  for (let j=0;j<4;j++) {
    const radius=[13.35,7.8,7.33,6.86][j], top=4.247+j*.134;
    const fan=Array.from({length:33},(_,i)=>at(radius*Math.cos(i*Math.PI/32),radius*Math.sin(i*Math.PI/32)));
    slab(deck,fan,4,top,tile,0x925043);
    const origin=[...at(0,0),top];
    for (let i=1;i<fan.length;i++)
      indexPath([origin,[...fan[i-1],top],[...fan[i],top],origin],false);
    if (j>0) strip(deck,fan,-.073,.073,()=>top+.013,0xffce6e);
    else for (let i=2;i<32;i+=2) strip(deck,[at(0,0),fan[i]],-.095,.095,()=>top+.012,0xe9c29c);
  }
  for (let i=0;i<3;i++) {
    const step=rectangle(...at(0,-.74+i*.22),13,1.56-i*.44,a);
    const y=4.649-(2-i)*.134;
    slab(deck,step,4.14,y,tile);
    indexPath(step.map(p=>[...p,y]),false);
  }
  for (const sign of [-1,1]) {
    for (const u of [2.48,3.38,6,6.84]) {
      guard([...at(sign*u,-.21),4.45],[...at(sign*u,.21),4.45],.36);
      pad(sign*u,0,.36,.42,4.15,7.67,0xffd0b3);
      pad(sign*u,0,.56,.6,4.18,4.85,cream);
    }
    pad(sign*4.68,0,5.42,.59,7.6,7.83,cream);
    const [x,z]=at(sign*3.22,0);
    beam([x,7.78,z],[-1208.2,9.12,-1775.1],.19,cream);
    const [e,s]=at(sign*4.1,2.1);
    plants.push([e,5.51,s,.68,1.21,0x275139]);
    for (let j=0;j<5;j++) {
      const [b,c]=at(sign*(7.7+j*.92),-.36);
      plants.push([b,4.79,c,1.07,.71,0x43732f]);
    }
  }
  pad(0,0,6.52,.34,7.61,7.83,cream);
  // Open the end of the railing at the access point. The edge on the
  // other side of the gate follows the concrete landing, out to the steps.
  const rim=[[-1208.2,-1752.7],[-1182.3,-1723.1],[-1170.1,-1733.6]];
  along(rim,2.1,(x,z)=>beam([x,4.16,z],[x,5.3,z],.11,steel));
  for (let i=1;i<rim.length;i++) {
    const [x,z]=rim[i-1], [e,s]=rim[i];
    guard([x,z,4.16],[e,s,4.16]);
    for (const y of [4.64,5.24]) beam([x,y,z],[e,y,s],.076,steel);
  }
  for (const [x,z] of [[-1199.8,-1748.8],[-1191.5,-1738.3],[-1184.4,-1729.1]]) {
    beam([x,4.16,z],[x,5.59,z],.082,steel);
    for (let j=0;j<12;j++) {
      const atAngle=t=>[x+.25*Math.cos(t),5.17+.38*Math.sin(t),z+.29*Math.cos(t)];
      beam(atAngle(j*Math.PI/6),atAngle((j+1)*Math.PI/6),.108,j%3?0xf26024:cream);
    }
  }
}


function parkDetails(deck,beam) {
  terrace(deck,beam);
  for (const [x,z,size,yaw] of data.pavilions) {
    const y=harbourHeight(x,z), ring=rectangle(x,z,size,size,yaw);
    slab(deck,rectangle(x,z,size+.58,size+.58,yaw),y-.38,y+.16,paving);
    for (let i=0;i<4;i++) {
      const [e,s]=ring[i];
      deck.slope(ring[i],ring[(i+1)%4],[x,z],y+3.26,y+4.7,cream);
      const a=x+(e-x)*.81,b=z+(s-z)*.81;
      beam([a,harbourHeight(a,b)-.27,b],[a,y+3.67,b],.22,0xd89e7f);
      beam([e,y+3.29,s],[x,y+4.73,z],.09,0xd8b595);
    }
  }
  for (const r of data.fitness) {
    const x=r.reduce((n,p)=>n+p[0],0)/r.length, z=r.reduce((n,p)=>n+p[1],0)/r.length;
    deck.face(r.map(([e,s])=>[e,s,harbourHeight(e,s)]),.13,0xc88866);
    for (const dx of [-1.64,0,1.64]) {
      const e=x+dx, h=harbourHeight(e,z)+1.7+dx*.24;
      for (const b of [z-.68,z+.68]) beam([e,harbourHeight(e,b),b],[e,h,b],.11,steel);
      beam([e,h,z-.68],[e,h,z+.68],.11,0xe7b653);
    }
  }
  // Formal Garden, red paving with inset cream bands and paired beds.
  const red=0xaf4b49;
  deck.face(rectangle(-1835,-2019,21.2,116,0),4.09,red);
  for (const dir of [-1,1]) {
    const x=-1835+4.64*dir;
    for (const [z,depth] of [[-2052.7,24],[-2031,10],[-2000.7,42]]) {
      slab(deck,rectangle(x,z,5.72,depth,0),4.08,4.42,0x609040,cream);
    }
    for (const delta of [-.22,.22]) {
      deck.face(rectangle(-1835+dir*2.16+delta,-2019,.19,116,0),4.13,cream);
    }
  }
  for (let j=0;j<9;j++) deck.face(rectangle(-1835,-2066+12*j,21,.37,0),4.12,cream);
  for (const [x,z,r] of [[-1835,-1968,10],[-1836,-1937,13],[-1665,-1939,6.7]]) {
    deck.face(circle(x,z,r),4.13,red);
    const border=circle(x,z,r-.52);
    strip(deck,[...border,border[0]],-.2,.2,()=>4.15,cream);
  }
  streetFurniture(deck,beam);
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
    if(bridge && distance(r[0],[-2513,-1661])<19) continue; // lookoutBridge
    const formal=r[0][0]>-1850 && r[0][0]<-1785 && r[0][1]<-1940;
    const surface=(x,z)=>Math.max(x>-1205 ? 4 : 0,harbourHeight(x,z))+(bridge ? .52 : .21);
    strip(deck,line,-half,half,surface,bridge?0xb88d60:formal?0xbb5750:paving,true);
    if (bridge) for (const side of [-1,1]) {
      const rail=offset(line,side*half);
      for (let i=1;i<rail.length;i++) {
        const [x,z]=rail[i-1], [a,b]=rail[i], h=surface(x,z), k=surface(a,b);
        beam([x,h-.15,z],[a,k-.15,b],.32,steel);
        beam([x,h+1,z],[a,k+1,b],.095,cream);
        guard([x,z,h],[a,b,k]);
      }
      along(rail,2.6,(e,s)=>beam([e,surface(e,s)-.17,s],[e,surface(e,s)+1,s],.09,cream));
    }
  }
  for (const r of data.jog) {
    const run=subdivide(r,1.8);
    strip(deck,run,-1.52,1.52,(x,z)=>harbourHeight(x,z)+.24,cream);
    strip(deck,run,-1.37,1.37,(x,z)=>harbourHeight(x,z)+.29,0x378db8,true);
  }
  parkDetails(deck,beam);
  const yaw=.26;
  for (const [x,z,size] of [[-1611,-1936,5],
    [-2572,-1592,5],[-2638,-1588,5],[-2712,-1590,5]]) {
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
    const f=Math.min(1,i/steps);
    return at(16.6-6.9*f-inner,.8+turns*2*Math.PI*i/steps,foot+14.8*f+lift);
  };
  const cap=(a,b)=>{
    guard(plan(a),plan(b));
    const up=([e,h,s],dy)=>[e,h+dy,s];
    beam(up(a,1.08),up(b,1.08),.1,0xbec8c9);
    beam(a,up(a,1.08),.072,steel);
    for(const y of [.19,.47,.75]) beam(up(a,y),up(b,y),.041,steel);
  };
  // Add a level bay beyond the last sloping segment for the turn in.
  for (let i=0;i<=steps;i++) {
    const a=edge(i), b=edge(i+1), c=edge(i+1,3.25), d=edge(i,3.25);
    const turn=[a,b,c,d].map(plan);
    slab(deck,turn,-.43,0,0xe7daae,0x805737);
    indexPath(turn,false);
    for (const r of [0,3.25]) {
      for(const h of [-.45,-.78]) beam(edge(i,r,h),edge(i+1,r,h),.36,0x855e3e);
      if((i<2 && r===0) || (i>=steps-2 && r>0)) continue;
      cap(edge(i,r),edge(i+1,r));
    }
    if(i===steps) cap(b,c);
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
  // Stop the summit at the inside of the ramp. A larger solid disc
  // cuts through the last ascending turn at head height.
  const summit=[];
  for(let i=0;i<52;i++) {
    const a=.8+turns*2*Math.PI*(steps+1)/steps+i*2*Math.PI/52;
    const b=a+2*Math.PI/52;
    const p=at(6.45,a,22.43), q=at(6.45,b,22.43);
    summit.push(plan(p));
    indexPath([at(4.95,a,22.43),p,q,at(4.95,b,22.43)].map(plan),false);
    if(i<49) cap(p,q);
    else indexPath([p,q,at(6.65,b,22.43),at(6.65,a,22.43)].map(plan),false);
  }
  slab(deck,summit,-.55,0,cream,steel);
  slab(deck,circle(x,z,1,12),25,33.8,cream);
  // White tapered fin and beacon. The LiDAR peak is 39.8 mPD.
  beam([x,33.7,z],[x+.27,38.4,z],.36,cream);
  for (const dir of [-1,1]) {
    const blade=[[x-1.6,z+dir*.27,29],[x+2.1,z+dir*.27,30],[x+.27,z+dir*.12,38.25]];
    deck.face(blade,0,cream);
    beam([x+2.1,30,z+dir*.27],[x+.27,38.25,z+dir*.27],.14,steel);
  }
  lookoutBridge(deck,beam);
}

// Local u goes seaward along the timber bridge, v across it to the
// southwest. LandsD 160007302 and 160006528 share the same upper deck.
// The pedestrian route doubles back twice, passing under the top flight.
function lookoutBridge(deck,beam) {
  const angle=Math.atan2(27.73,27.9);
  const at=localFrame(-2479.27,-1623.41,angle);
  const point=(u,v,y)=>[...at(u,v),y];
  const bar=(u,v,y)=>{const [x,z]=at(u,v);return [x,y,z]};
  const timber=0xb88d60, brown=0x765039, silver=0xaebbc0, top=7.63;
  function floor(u,w,v,d,h,step=false) {
    const quad=[point(u,v,h),point(w,v,h),point(w,d,h),point(u,d,h)];
    slab(deck,quad,step?-.2:-.14,0,timber,brown);
    indexPath(quad,true,step);
  }
  function rail(u,v,w,d,h,k=h) {
    guard(point(u,v,h),point(w,d,k));
    const n=Math.ceil(Math.hypot(u-w,v-d)/.136);
    const p=(i,dy)=>bar(u+(w-u)*i/n,v+(d-v)*i/n,h+(k-h)*i/n+dy);
    for(const y of [.1,1.04]) beam(p(0,y),p(n,y),y===.1?.061:.086,silver);
    for(let i=0;i<=n;i++) beam(p(i,-.11),p(i,1.04),i%10 && i<n?.021:.07,silver);
  }
  // End just inside the first opening of the helix. A level bridge
  // leaves clearance for the lower walk all the way to the staircase.
  floor(-38.3,-.76,-1.65,1.65,top);
  // The last bay flares north to meet the radial end of the spiral.
  floor(-38.3,-30,-2.65,-1.65,top);
  rail(-38.3,-2.65,-30,-2.65,top);
  rail(-30,-2.65,-30,-1.65,top);
  rail(-38.3,-2.65,-38.3,-1.55,top);
  for(let u=-38;u<-.8;u+=.44) beam(bar(u,-1.65,top),bar(u,1.65,top),.018,brown);
  rail(-34.55,1.65,-.76,1.65,top);
  rail(-30,-1.65,-.76,-1.65,top);
  for(const u of [-25,-10]) {
    beam(bar(u,-2,13),bar(u,2,13),.34,cream);
    for(const v of [-2,2]) {
      beam(bar(u,v,4),bar(u,v,14),.29,brown);
      for(const delta of [-7,7]) beam(bar(u,v,13.9),bar(u+delta,v,7.5),.08,cream);
    }
  }
  // Keep the turns flat and break the long middle run at the landing.
  // The three rises are measured. Tread divisions are estimates.
  function flight(u,w,v,d,h,k,n) {
    for(let i=1;i<=n;i++) {
      const a=v+(d-v)*(i-1)/n, b=v+(d-v)*i/n, y=h+(k-h)*i/n;
      floor(u,w,a,b,y,true);
      // Put the light strip on the exposed edge. On the back edge
      // the preceding riser hides it from anyone descending the stairs.
      const lip=b+(a-b)*.1;
      deck.face([point(u,lip,y),point(w,lip,y),point(w,b,y),point(u,b,y)],.009,cream);
    }
    for(const x of [u,w]) rail(x,v,x,d,h,k);
  }
  floor(-.76,.76,-1.65,2.64,top);
  rail(-.76,-1.65,.76,-1.65,top);
  rail(-.76,1.65,-.76,2.64,top);
  rail(.76,1.65,.76,2.64,top);
  // The bridge continues beyond the side stair onto the sheltered
  // viewing platform. The returning middle flight passes below it.
  floor(.76,4.42,-1.65,1.65,top);
  floor(4.42,8.34,-4.64,4.64,top);
  for(const side of [-1,1]) {
    rail(.76,side*1.65,4.42,side*1.65,top);
    rail(4.42,side*1.65,4.42,side*4.64,top);
    rail(4.42,side*4.64,8.34,side*4.64,top);
  }
  rail(8.34,-4.64,8.34,4.64,top);
  for(let u=.94;u<8.3;u+=.44) {
    const v=u<4.42?1.65:4.64;
    beam(bar(u,-v,top),bar(u,v,top),.018,brown);
  }
  flight(-.76,.76,2.64,4.84,top,6.37,8);
  for(const side of [-1,1]) {
    const a=side*4.84, b=side*6.41, h=side>0?6.37:4.85;
    floor(-.76,2.28,a,b,h);
    rail(-.76,a,-.76,b,h);
    rail(-.76,b,2.28,b,h);
    rail(2.28,b,2.28,a,h);
  }
  // Each surveyed return has staggered ends. The first turn reaches
  // v=4.84 on its outside flight and v=4.42 on the inside.
  function landing(u,w,v,d,h) {
    floor(u,w,v,d,h);
    for(const x of [u,w]) rail(x,v,x,d,h);
  }
  landing(.76,2.28,4.84,4.41,6.37);
  flight(.76,2.28,4.41,2.41,6.37,5.61,5);
  landing(.76,2.28,2.41,-2.65,5.61);
  flight(.76,2.28,-2.65,-4.65,5.61,4.85,5);
  landing(-.76,2.28,-4.65,-4.84,4.85);
  flight(-.76,.76,-4.65,-2.13,4.85,4.21,4);
  // The park path crosses below the deck (160006925, 160007294).
  // Leave the bottom stair mouth open towards both the park and sea.
  strip(deck,[at(-2,-10),at(-2,7.6)],-1.2,1.2,()=>4.21,paving,true);
  strip(deck,[at(-2,0),at(-2,2.65),at(.05,2.65),at(.05,-2.14)],-.78,.78,()=>4.21,paving,true);
  strip(deck,[at(-2,-8.2),at(8.42,-8.2)],-1.17,1.17,()=>4.21,paving,true);
  // Crosswise pale canopy above the seaward end, clear of the cycleway.
  for(const v of [-3.65,3.65]) {
    beam(bar(5.6,v,4),bar(5.6,v,14),.31,brown);
    beam(bar(4.5,v,12.65),bar(8.5,v,12.65),.24,cream);
    for(const y of [4.21,top]) guard(point(5.6,v-.14,y),point(5.6,v+.14,y),.24);
  }
  for(let i=0;i<=15;i++) {
    const u=4.5+i*.27;
    beam(bar(u,-5.35,12.89),bar(u,5.35,12.89),.22,cream);
  }
}

function* landscaping(parent,deck,beam) {
  const plants=[];
  // Crown heights come from local DSM peaks. Keep low branches above
  // head height and use an asymmetric crown along the cycling corridor.
  for (const [i,[x,z,r,h]] of data.shade.entries()) {
    // The bright return above the switchback is the landing canopy.
    if(x===-2474 && z===-1622.5) continue;
    const y=harbourHeight(x,z);
    if (y<3) continue;
    const top=y+h, depth=Math.min(r*1.12,(h-3.6)/2);
    const tint=[0x3b733c,0x528245,0x34633b,0x649244,0x427043][i%5];
    beam([x,y-.3,z],[x,top-depth,z],.21+r*.047,0x795740);
    plants.push([x,top-depth,z,r*.88,depth,tint]);
    const a=2.4*i, e=x+r*.55*Math.cos(a), s=z+r*.55*Math.sin(a);
    beam([x,y+(h-depth)*.66,z],[e,top-depth*1.24,s],.165,0x775139);
    plants.push([e,top-1.24*depth,s,r*.62,depth*.71,i%2?0x46723a:0x689047]);
  }
  for (const [x,z,r,h] of data.branches) {
    const y=harbourHeight(x,z);
    if (y<3) continue;
    if(x===-2473 && z===-1620) continue;
    const depth=Math.min(r*.73,(h-3.65)/2);
    plants.push([x,y+h-depth,z,r,depth,0x45703c]);
  }
  for (const [i,[x,z]] of data.understory.entries()) {
    const y=harbourHeight(x,z);
    if(x===-2472.8 && z===-1621.8) continue;
    if (y>=3) plants.push([x,y+.49,z,.92,.55+.08*(i%4),[0x6e8c35,0x447135,0x375f38][i%3]]);
  }
  toloCorner(deck,beam,plants);
  yauKingSports(deck,{beam,slab,strip,harbourHeight,sportsEquipment,plants});
  yield;

  // The canopy reaches over raised decks. Keep the trunks rooted on
  // the slope and provide headroom from the deck, not the lower bank.
  const crowns=new Map([[11805,2.35],[2259,2.55], // Kwong Fuk and Shan Tong
    [9740,2.1],[10316,2.5],[11395,2.75]]); // Yuen Shin and the park bend
  for (const [index,[x,z,r]] of data.trees.entries()) {
    if (displacedTrees.has(index) || inSportsGround(x,z) || inletClearance(x,z)) continue;
    // The palm avenue and lookout have their own foreground planting.
    if (x>-2961 && x<-2898 && z<-1670 && z>-1704 &&
        (Math.hypot(x+2909.8,z+1679.6)<11 || Math.abs(z+1696.7-(x+2959.7)*.35)<6)) continue;
    if (x<-2775 && z<-820 && harbourFloor(x,z)!=null) continue;
    const y=harbourHeight(x,z);
    if (!y || (x>500 && y<3)) continue;
    const base=y+(crowns.get(index) || 0);
    beam([x,y-.55,z],[x,base+r*1.7,z],.37,0x79513a);
    plants.push([x,base+1.73*r,z,r,r*.89,[0x2f693d,0x578346,0x426f35,0x3a7244][plants.length%4]]);
  }
  yield;
  // Paired rows of tapered evergreens framing the Formal Garden axis.
  for (const dir of [-1,1]) for (const z of [-2060,-2053,-2046,-2031,-2018,-2011,-2004,-1997,-1990,-1983]) {
    const x=-1835+4.64*dir;
    beam([x,4.4,z],[x,9,z],.29,0x79513a);
    plants.push([x,9.1,z,2.18,4.45,0x295837],[x,11.8,z,1.36,3.83,0x37663d]);
    for (const dx of [-1.78,1.78]) for (let j=-2;j<=2;j++)
      plants.push([x+dx,4.78,z+j,.76,.59,j%3 ? 0x719340 : 0xb94950]);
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
  const palms=[[-2505,-1607],[-2498,-1615],[-1221,-1775],[-1205,-1788]];
  for (const deg of [20,30,39,56,65,74,82]) {
    const a=deg*Math.PI/180;
    const x=-2514+42*Math.cos(a), z=-1661+42*Math.sin(a);
    palms.push([x,z]);
  }
  for (const [x,z] of palms) {
    const y=harbourHeight(x,z), crown=y+7.4+.74*Math.sin(x);
    beam([x,y-.48,z],[x,crown,z],.36,0x937358);
    for (let i=0;i<11;i++) {
      const yaw=i*2.4+z;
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
    plants.push([x,y+.57,z,.73,.37,Math.round(x)%2?0xe57591:0xe9ac37]);
  }
  // Stagger the courses down the sloping sea wall. Follow each surveyed
  // normal so the toe stays in the water even on the tight western curve.
  for (let row=0;row<7;row++) {
    const t=(row+.5)/7;
    const course=data.rail.map(([x,z],i)=>[x+(promenade[i][0]-x)*t,z+(promenade[i][1]-z)*t]);
    along(course,1.48+.08*Math.sin(row*3.7),(x,z,a)=>{
      const noise=Math.sin(x*42+z*17+row);
      const e=x+.36*noise*Math.cos(a), s=z+.36*noise*Math.sin(a);
      plants.push([e,4.02-t*4.45,s,.96+noise*.19,.57+noise*.14,
        [0x968c81,0xb5a18b,0x948d83,0xd2bfac,0x857d76][plants.length%5]]);
    });
  }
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
  // Lower-poly distant scrub and rock clusters have their own bounds,
  // keeping all extra woodland off the close waterfront draw list.
  const distant=[];
  yield;
  districtPlanting(distant,data.coast,harbourHeight,along,beam);
  yield;
  const m=new THREE.Matrix4(), size=new THREE.Vector3();
  function plantBatch(name,geometry,rows,range) {
    const trees=instances(parent,name,geometry,range);
    rows.forEach(([x,y,z,r,h,tint],i)=>{
      m.makeRotationY(i*2.37).scale(size.set(r,h,r)).setPosition(x,y,z);
      trees.put(m,tint,r<1.36);
    });
    trees.finish();
  }
  plantBatch('tai-po-gardens',new THREE.DodecahedronGeometry(1),plants,1600);
  yield;
  plantBatch('tolo-woodland',new THREE.IcosahedronGeometry(1),distant,2180);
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

export function* northHarbourSteps(parent,project,scale) {
  walks.clear();
  pavement.clear();
  barriers.clear();
  // Underground floors support walking but are hidden from aerial picking.
  for (const quad of townWalks) indexPath(quad,quad[0][2]>=4);
  for (const quad of stationWalks) indexPath(quad,false);
  const district=new THREE.Group();
  district.name='tolo-north-bank';
  // These are already district-wide material batches. Do not copy them
  // into the campus grid or fuse them with the Ma On Shan shoreline.
  district.userData.noBatch=true;
  const [x,z]=project(0,0);
  district.position.set(x,0,z);
  district.scale.setScalar(scale);
  parent.add(district);
  yield;
  terrain(district);
  const landscape=batch(district,'tai-po-shore');
  data.coast.forEach(line=>quay(landscape,line));
  yield;
  buildings(district,landscape);
  const {beam,finish}=steelwork(district);
  yield;
  streets(landscape,beam);
  yield;
  pakShekKok(district,landscape,{beam,slab,strip,along,indexPath,subdivide,harbourHeight});
  yield;
  townscape(landscape,beam);
  yield;
  approaches(landscape,beam);
  marketStation(landscape,beam);
  drawGrid(landscape,bore,-1594,-424,12,0x3e693e);
  tunnelPortals(landscape,{height:harbourHeight,slab,beam});
  yield;
  shoreline(landscape,beam);
  garden(landscape,beam);
  lookout(landscape,beam);
  yield;
  yield* drawDistricts(district,{
    height:harbourHeight, beam, slab, along, subdivide, strip, inside, indexPath, guard,
    blocks:data.blocks, piers:data.piers,
  });
  yield* landscaping(district,landscape,beam);
  for (const spec of [[-1580,-1380,.4,1.2],[-2130,-1280,1,1],[-980,-1040,2,.85],
    [-230,-1240,2.7,1],[1050,-830,2,1.5],[1340,-1020,.5,.86],[180,-635,1.3,1.1]]) {
    sail(landscape,beam,...spec);
  }
  yield;
  landscape.finish();
  finish();
  return data.coast.map(line=>line.map(p=>project(...p)));
}
