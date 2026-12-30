// Supplemental north-bank scenery in survey metres. See TOLO.md for
// coverage, source attribution, simplification and approximate details.
import * as THREE from 'three';
import { batch, offset, oval, rectangle, windows } from './ma-on-shan.js';
import { pondWater } from './tolo-pond-water.js';
import { northPond, northPondPlanting } from './tolo-north-pond.js';
import { southPond, southPondPlanting } from './tolo-south-pond.js';
import { toloShoal } from './tolo-shoal.js';
import { toloGarden, inletPlanting } from './tolo-garden.js';
import { kauWood } from './tolo-kau-wood.js';
import survey from './data/tolo-districts.json' with { type: 'json' };

// The land-use atlas is a palette of 15 m squares, not aerial tiles.
// Pack the colour in the low nibble and a run length in the high nibble.
// A full nibble continues for the count in the following byte.
const width=814, rows=547;
const groundColours=[0x749b57,0x3f6e42,0x557743,0x848d54,0xc7ae87,0x949977,
  0xa19e89,0x73a456,0x527b46,0x60884e,0x387c89,0x9ca052,0x526f47,0x8f885d,0xddbc88,0x9b927f];
export function landCover(geometry) {
  const runs=atob(survey.landcover);
  const pixels=new Uint8Array(width*rows*4);
  let j=0;
  for (let i=0;i<runs.length;i++) {
    const code=runs.charCodeAt(i), kind=code&15;
    let n=1+(code>>4);
    if (n===16) n+=runs.charCodeAt(++i);
    for (;n>0;n--) {
      // The coarse water cells used to extend past the two precise
      // pond outlines. Keep woodland under the separately drawn water.
      let c=groundColours[kind];
      if (kind===10) {
        const x=(j/4%width+.5)*15-5200, z=(Math.floor(j/4/width)+.5)*15-7400;
        if ((x>-1710 && x<-1380 && z>-285 && z<-85) ||
            (x>-1070 && x<-750 && z>-430 && z<-165)) c=groundColours[2];
      }
      pixels[j++]=c>>16;
      pixels[j++]=c>>8;
      pixels[j++]=c;
      pixels[j++]=255;
    }
  }
  const points=geometry.attributes.position;
  const uv=new Float32Array(points.count*2);
  for (let i=0;i<points.count;i++) {
    uv[i*2]=(points.getX(i)+5200)/(width*15);
    uv[i*2+1]=(points.getZ(i)+7400)/(rows*15);
  }
  geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  const texture=new THREE.DataTexture(pixels,width,rows);
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.needsUpdate=true;
  return texture;
}

const chalk=0xf4e6cd, slate=0x53636b, sandstone=0xc4b090, brass=0xd9ae59;
const circle=(x,z,r,n=16)=>oval(x,z,r,r,0,n);
const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const direction=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const point=([x,z],y)=>({ x, y, z });
const clamp=t=>Math.min(1,Math.max(0,t));
const mix=(a,b,v)=>a+(b-a)*clamp(v);

// Delta-coded pairs in metres, or quarter metres for streets and walls.
function line(row,i=0,unit=1) {
  const r=[];
  for (let x=0,z=0;i<row.length;i+=2) {
    x+=row[i]*unit;
    z+=row[i+1]*unit;
    r.push([x,z]);
  }
  return r;
}

// Terrain tiles contain spurious hills in the reservoir. Only lower the
// vertices belonging to faces that intersect its surveyed outline.
// In the western town, roof samples in the coarse elevation grid
// otherwise protrude through East Rail and the adjoining sports ground.
export const terrainBench=new Set([...survey.lakeRim,...survey.trackRim,...survey.sportsRim]);
export const displacedTrees=new Set([
  ...survey.prune,
  // Replace the generic avenue across the garden terrace and western fork.
  629,630,631,632,633,634,4134,
  // Keep the exposed East Rail approaches and tunnel mouths clear.
  2522,2531,2625,3133,7190,7242,7270,7330,7383,7452,7462,7471,7476,7545,
  // Highway, off-ramp and exposed shoreline armour at Tolo Pond.
  2521,3338,2618,
  // Canopies sampled over the three pale roofs above the tunnel.
  7211,7212,7284,7335,7436,
]);
export const outdoorCourts=survey.courts.map(row=>[row[0],line(row,1,.25)]);
const plantRooms=new Map(survey.plant.map(([id,...roof])=>[id,roof]));

function roofDetails(deck,x,z,y,r,yaw,slab) {
  // Keep the plant room, ventilation strips and cooling equipment inside
  // the inscribed circle, even on an L-shaped factory or warehouse.
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const box=(u,v,w,d,a,b,paint,rim)=>
    slab(deck,rectangle(x+r*(u*c-v*s),z+r*(u*s+v*c),w*r,d*r,yaw),y+a,y+b,paint,rim);
  box(-.22,.08,.74,.48,-.05,1.86,0xe0ded1,0x849399);
  box(-.26,.08,.51,.31,1.85,2.06,0x697d86);
  for (let i=-1;i<=1;i++) {
    box(.39,i*.35,.28,.29,-.06,1.23,0xb5bbb7,0x66767b);
    const e=x+r*(.39*c-i*.35*s), f=z+r*(.39*s+i*.35*c);
    deck.face(circle(e,f,.109*r,8),y+1.26,0x4c5a64);
  }
}

const plaster=[0xedd8bf,0xe6d5c7,0xd9e1de,0xebe6d8,0xe1e6d0];
const tiles=[0xd4c9bc,0xc4b7a6,0xc3c5be,0xaf9c84,0xadaba7,0xbab4ad,0xa65c49,0x6792a4];

// Seven halls of Tsz Shan Monastery, each aligned to its own foundation.
function templeHall(deck,r,bottom,top,beam,slab) {
  let [a,b,c,d]=r;
  if (length(a,b)<length(b,c)) [a,b,c,d]=[b,c,d,a];
  const x=(a[0]+c[0])/2,z=(a[1]+c[1])/2;
  const yaw=direction(a,b), u=Math.cos(yaw), v=Math.sin(yaw);
  const at=(t,w)=>[x+u*t-v*w,z+v*t+u*w];
  const width=length(a,b), depth=length(b,c);
  const eave=top-depth*.29;
  slab(deck,r,bottom-.7,eave-.84,0xc3b497,0xe3d6bf);
  for (const side of [-1,1]) {
    const w=side*depth*.5;
    const n=Math.round(width/3.25);
    for (let i=0;i<=n;i++) {
      const [e,s]=at(width*(i/n-.5),w);
      beam([e,bottom,s],[e,eave,s],.56,0x8b4128);
    }
  }
  const corners=rectangle(x,z,width+3.4,depth+3.4,yaw);
  slab(deck,corners,eave-.85,eave,0x596368,0x8f5035);
  const ridge=width*.33;
  const p=at(-ridge,0), q=at(ridge,0);
  for (const side of [-1,1]) {
    const e=(depth/2+1.7)*side, end=width/2+1.7;
    const a=at(-end,e),b=at(end,e);
    deck.quad(point(a,eave),point(b,eave),point(q,top),point(p,top),0x52585e);
    const dx=side*end;
    deck.slope(at(dx,-e),at(dx,e),at(side*ridge,0),eave,top,0x626469);
  }
  beam([p[0],top,p[1]],[q[0],top,q[1]],.63,0x343a42);
}

function building(deck,walls,spec,i,helpers) {
  const {height,beam,slab}=helpers;
  const [h,kind]=spec, r=line(spec,2,.25);
  if (r.some(([x,z])=>x< -1180 && z< -500)) addWall(r,helpers.inside);
  let low=Infinity, high=-Infinity;
  for (const [x,z] of r) {
    const y=height(x,z);
    low=Math.min(low,y);
    high=Math.max(high,y);
  }
  const plant=plantRooms.get(i);
  const bottom=low+(high-low)*.62, top=bottom+h-(plant ? 2.06 : 0);
  if (kind===3) return templeHall(deck,r,low,top,beam,slab);
  const paint=plaster[i%plaster.length];
  if (bottom-low>.3) deck.sides(r,low-.38,bottom,0xa39d8c);
  const sill=bottom-low>.3 ? bottom : low-.32;
  const topColour=kind===1 ? 0xb7c3c6 : kind===2 ? 0xd6d1c5 : tiles[i%tiles.length];
  const parapet=kind===2 ? .84 : 0;
  walls.sides(r,sill,top-parapet,paint,[paint,0xb4a899,0xcbd7d7]);
  if (parapet) deck.sides(r,top-parapet,top,i%2 ? chalk : 0x8babb5);
  deck.face(r,top,topColour);
  if (plant) {
    const [x,z,radius,yaw]=plant;
    if (radius>7) roofDetails(deck,x,z,top,radius,yaw,slab);
    else slab(deck,rectangle(x,z,radius*1.21,radius*.92,yaw),top,top+2.06,0xdddad3,0x968f82);
  } else if (!kind && r.length===4 && h>=6 && i%3===0) {
    // A stair head on some village houses. Use only regular quadrangles.
    const [a,b,c,d]=r;
    const u=length(a,b),v=length(a,d);
    if (Math.min(u,v)<5 || Math.max(u,v)>14 ||
      Math.abs(length(b,c)-v)+Math.abs(length(c,d)-u)>1.1) return;
    const x=.5*a[0]+.25*(b[0]+d[0]), z=.5*a[1]+.25*(b[1]+d[1]);
    slab(deck,rectangle(x,z,2.6,2.15,direction(a,b)),top-.02,top+1.94,0xcac1b2,paint);
  }
}

// Walkable district roads meet mapped footways along the Lam Tsuen
// and Tai Po rivers. Use the same walls as the rendered town blocks.
const walls = new Map();
const key = (x,z)=>Math.floor(x/32)*2048+Math.floor(z/32);
export function districtWall(x,z) {
  return walls.get(key(x,z))?.some(contains=>contains(x,z)) ?? false;
}
function addWall(r,inside) {
  const xx=r.map(p=>p[0]/32),zz=r.map(p=>p[1]/32), test=(x,z)=>inside(x,z,r);
  for(let i=Math.floor(Math.min(...xx));i<=Math.max(...xx);i++) {
    for(let j=Math.floor(Math.min(...zz));j<=Math.max(...zz);j++) {
      const k=i*2048+j;
      if(!walls.has(k)) walls.set(k,[]);
      walls.get(k).push(test);
    }
  }
}

// Road and path profiles use the same local cross-section. The western
// bank walk runs parallel to the river. Its ground survey is distinct
// from the highway above it and the hillside climb to the south.
export function shanTongGrade(x,z) {
  if(x<-3690 || x>-3350 || z<-895 || z>-630) return 4.2;
  const t=(x+3533.4)*.6035+(z+829.8)*.7974;
  const d=(x+3533.4)*.7974-(z+829.8)*.6035;
  // LandsD structure I35575336640206010, road surface 8.13–9.28 mPD.
  const deck=mix(6.8,7.86,t/40.75);
  if(t<18) {
    // Signal crossings descend across a refuge island beside Nam Wan
    // Road. Hiu Wan Road follows the higher contour to the west.
    const island=mix(6.47,6.02,(d+4)/17);
    const bank=mix(mix(6.48,6.78,(-d-7)/18),6.20,(-d-73)/45);
    const approach=mix(mix(deck,island,-t/9),bank,(-d-7)/13);
    const ramp=mix(clamp((x+3601)/42),1,(z+840)/10);
    const edge=clamp((z+895)/26)*clamp((45-d)/23)*clamp((144+d)/26);
    return mix(4.2,approach,ramp*edge);
  }
  // Preserve the low turn under Tolo Highway before the roads diverge.
  // 160008760 follows the river, 160022750/901 climb Shan Tong Road.
  // The bare-earth profile falls slightly under the trees. Reject the
  // high return on the parallel bank where the route crosses the verge.
  const riverside=mix(mix(8.10,7.83,(-d-5)/38),7.65,(-d-43)/55);
  const climb=mix(7.86,8.58,(t-40.75)/15)+4.05*clamp((t-56)/40);
  const hill=mix(climb,riverside,clamp((-d-5)/13)*clamp((70-t)/18));
  const local=t<=40.75 && d>=-7 ? deck : mix(deck,hill,(t-18)/22.75);
  // Finish the blend before the branch junction with the existing
  // hillside roads, which stay on the town mesh beyond the landing.
  return mix(4.2,local,clamp((166-t)/70)*clamp((65-d)/22));
}

// Exposed CEDD 7NW9D returns on the upper carriageways descend towards
// Tai Po Market. Blend into the existing highway on both sides. The two
// western survey sections meet exactly at the district boundary.
export function shanTongViaduct(x,z) {
  if(x<-3810 || x>-3240 || z<-1000 || z>-480) return 0;
  const run=(x+3497)*.774-(z+775)*.634;
  const level=Math.min(24.55,Math.max(18.6,21.96-.0305*run));
  return (level-1.4-4.46)*clamp((run+335)/249)*clamp((292-run)/197);
}

// South bank near Kwong Fuk Bridge. Hold the low walk beneath the
// bridge, then follow the 1.5 m ascent to the tree-shaded upper landing.
function lamBank(x,z) {
  const low=clamp((-x-4093)/29);
  const upper=clamp((z+1635)/6)*clamp((-x-4083)/14);
  const ramp=Math.max(1.51*low,1.18*upper);
  return 4.12+ramp*clamp((x+4171)/30)*clamp((-1609-z)/15);
}

// The green noise screen follows the river side of Tolo Highway. The
// east and west carriageways stand on separate piers. Keep both rows of
// bearings outside the Shan Tong crossings and the path beside the river.
function shanTongStructures(parent,{beam}) {
  const runs=[
    [[-3575.5,-717.3],[-3452.1,-819],[13,49,85,148]],
    [[-3438,-800.1],[-3559.6,-701.1],[10,50,84,120,151]],
  ];
  for(const [a,b,stations] of runs) {
    const dir=direction(a,b), u=Math.cos(dir), v=Math.sin(dir);
    for(const t of stations) {
      const x=a[0]+t*u,z=a[1]+t*v,y=shanTongViaduct(x,z)+3.26;
      beam([x,3.87,z],[x,y,z],1.54,0xada99d);
      beam([x-4*v,y,z+4*u],[x+4*v,y,z-4*u],1.18,0xc0bcb1);
    }
  }
  const [a,b]=offset(runs[0].slice(0,2),6.65);
  const panels=[],index=[], trim=0x465862;
  let last;
  for(let i=0;i<=52;i++) {
    const x=a[0]+(b[0]-a[0])*i/52, z=a[1]+(b[1]-a[1])*i/52;
    const y=4.46+shanTongViaduct(x,z);
    const p=h=>[x,y+h,z];
    beam(p(-.12),p(5.54),.14,trim);
    if(last) {
      beam(last(.59),p(.59),1.15,0xb7b4af,.3);
      for(const h of [1.15,2.61,4.05,5.5]) beam(last(h),p(h),.085,trim);
      const k=panels.length/3;
      panels.push(...last(1.15),...p(1.15),...p(5.5),...last(5.5));
      index.push(k,k+1,k+2,k,k+2,k+3);
    }
    last=p;
  }
  const glass=new THREE.BufferGeometry();
  glass.setAttribute('position',new THREE.Float32BufferAttribute(panels,3));
  glass.setIndex(index);
  const screen=new THREE.Mesh(glass,new THREE.MeshBasicMaterial({
    color:0x317872,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false,
  }));
  screen.name='tolo-shan-tong-screen';
  screen.userData.noCast=true;
  parent.add(screen);
}

const roadPaint=[0xcab891,0xab5147,0x73787a,0x565f65,0x4d5860,0x475059];
const widths=[.8,1.55,1.98,2.84,3.65,5.7];

// Kwong Fuk Bridge Garden. Four surveyed stair links join these short
// footways at different levels. Fall back to the town grade at each end.
const gardenGrades=new Map([
  [survey.footways[91],[4.15,5.43]], [survey.footways[492],[4.86,4.86]],
  [survey.footways[159],[4.12,4.96]], [survey.footways[494],[4.12,4.97]],
]);

// Each stair joins the last point of a path to the first of the next.
// Align both edges to the flight even where the footway arrives at
// an angle. Separate offsets left a triangular gap near the handrail.
const gardenSteps=[[91,492],[159,493],[494,58]], bankFoot=[-4051.36,-1653.34,4.12];
// Third value is the measured change in height along the LandsD
// pedestrian route. The coarse hill under the village compresses it.
const villageSteps=[[299,298,2.27],[296,297,2.57],[295,294,2.81],
  [292,293,.81],[426,425,1.16],[277,276,2.07]];
// Route 160017601 reaches the top before the sharp west turn.
const villageCrest=[-4463.33,-1422.99];
const villageApproach=line(survey.footways[277],1,.25);
const villageFoot=villageApproach[0].map((v,i)=>mix(v,villageApproach[1][i],3.95/4.5));
const stairEdges=new Map();
function footEnd(i,j) {
  if(i===276 && j===0) return villageCrest;
  if(i===277 && j===-1) return villageFoot;
  return line(survey.footways[i],1,.25).at(j);
}
for(const [from,to] of [...gardenSteps,[492,null],...villageSteps]) {
  const run=[footEnd(from,-1),to==null?bankFoot:footEnd(to,0)];
  const a=offset(run,.8),b=offset(run,-.8);
  for(const [i,end] of [[from,0],[to,1]]) {
    if(i==null) continue;
    const path=survey.footways[i];
    if(!stairEdges.has(path)) stairEdges.set(path,[]);
    stairEdges.get(path).push([end,a[end],b[end]]);
  }
}

// The western links share their deck triangles with Ground view. Keep
// motorways and the outlying hillside trails outside the walking area.
function districtRoad(deck,spec,{height,subdivide,indexPath}) {
  const kind=spec[0], w=widths[kind], drive=kind>=3;
  const route=line(spec,1,.25), garden=gardenGrades.get(spec);
  if(spec===survey.footways[276]) route.unshift(villageCrest);
  if(spec===survey.footways[277]) route[route.length-1]=villageFoot;
  const river=kind<=2 && route.some(([x,z])=>x>-3600 && x<-3415 && z>-888 && z<-705);
  const lam=kind===0 && route.some(([x,z])=>x>-4165 && x<-4092 && z>-1645 && z<-1616);
  if(kind===5) {
    if(length(route[0],[-3621.5,-649.75])<.5) route.unshift([-3616.4,-653.8]);
    if(length(route.at(-1),[-3649.25,-657.75])<.5) route.push([-3644.4,-661.8]);
  }
  const road=subdivide(route,river || lam ? 2 : drive ? 12 : 15);
  const left=offset(road,w),right=offset(road,-w);
  for(const [end,a,b] of stairEdges.get(spec)??[]) {
    const i=end===0 ? road.length-1 : 0;
    left[i]=a;
    right[i]=b;
  }
  let prev,run=0;
  for (let i=0;i<road.length;i++) {
    const [x,z]=road[i];
    const level=height(x,z), lift=.115+kind*.016;
    const rise=kind===5 ? 7.2*clamp((112-Math.hypot(x+4072,z+461))/85) : 0;
    const rim=p=>{
      const [e,s]=p;
      if(garden) return point(p,mix(garden[0],garden[1],i/(road.length-1)));
      if(kind===5 && shanTongViaduct(e,s)>0)
        return point(p,4.46+shanTongViaduct(e,s));
      if(river && shanTongGrade(e,s)>4.2)
        return point(p,shanTongGrade(e,s)+(kind<2 ? .063 : 0));
      if(lam && lamBank(e,s)>4.12) return point(p,lamBank(e,s));
      return point(p,(height(e,s)||level)+lift+rise);
    };
    const edge=[rim(left[i]),rim(right[i])];
    if (prev) {
      const [a,b]=prev, [d,c]=edge;
      deck.quad(a,b,c,d,roadPaint[kind]);
      if (spec===survey.lanes[815] || (kind<5 && x>-4900 && x<-2920 && z>-2620 && z<-645 && level>2)) {
        indexPath([a,b,c,d].map(p=>[p.x,p.z,p.y]));
      }
      if ((river || lam || garden) && Math.max(a.y,b.y,c.y,d.y)>4.18) {
        const foot=p=>({x:p.x,y:3.99,z:p.z});
        deck.quad(a,d,foot(d),foot(a),0xb9afa1);
        deck.quad(b,c,foot(c),foot(b),0xb9afa1);
      }
      if (kind===5 && (rise>.1 || shanTongViaduct(x,z)>0)) {
        const lower=p=>({x:p.x,y:p.y-.87,z:p.z});
        deck.quad(a,d,lower(d),lower(a),0xaaac9e);
        deck.quad(b,c,lower(c),lower(b),0xaaac9e);
        deck.quad(lower(d),lower(c),lower(b),lower(a),0x958b83);
      }
      const span=length(road[i-1],road[i]);
      if (kind>=4 && span>0) {
        const at=(u,v)=>{
          const p=v<0?a:b, q=v<0?d:c;
          const r=Math.abs(v);
          return {
            x:((1-u)*(a.x+b.x)+u*(c.x+d.x))*(1-r)*.5+((1-u)*p.x+u*q.x)*r,
            y:((1-u)*(a.y+b.y)+u*(c.y+d.y))*(1-r)*.5+((1-u)*p.y+u*q.y)*r+.058,
            z:((1-u)*(a.z+b.z)+u*(c.z+d.z))*(1-r)*.5+((1-u)*p.z+u*q.z)*r,
          };
        };
        const mark=(p,q,v)=>deck.quad(at(p,v-.019),at(p,v+.019),at(q,v+.019),at(q,v-.019),chalk);
        for (let t=-(run%10);t<span;t+=10) {
          const p=Math.max(0,t), q=Math.min(span,t+4);
          if (q>p) mark(p/span,q/span,0);
        }
        if (kind===5) for (const v of [-.925,.925]) mark(0,1,v);
      }
      run+=span;
    }
    prev=edge;
  }
}

// Separate direct children for shorelineCulling. Small groups are built
// cooperatively, so the phone can paint between districts during startup.
function* neighbourhoods(parent,helpers) {
  const groups=new Map(), grid=windows();
  function group(spec,i) {
    const key=Math.floor(spec[i]/6000)*32+Math.floor(spec[i+1]/6000);
    if (!groups.has(key)) groups.set(key,{houses:[],roads:[]});
    return groups.get(key);
  }
  survey.blocks.forEach((row,i)=>group(row,2).houses.push(i));
  for (const row of survey.lanes) group(row,1).roads.push(row);
  for (const row of survey.footways) group(row,1).roads.push(row);
  let remaining=180;
  for (const [key,{houses,roads}] of groups) {
    const deck=batch(parent,'tolo-streets-'+key);
    if (houses.length) {
      const walls=batch(parent,'tolo-houses-'+key,grid);
      for (const i of houses) {
        if (lakeBuildings.includes(i)) continue;
        building(deck,walls,survey.blocks[i],i,helpers);
        if (!--remaining) { remaining=180; yield; }
      }
      walls.finish();
    }
    for (const spec of roads) {
      districtRoad(deck,spec,helpers);
      remaining-=Math.ceil(spec.length/10);
      if (remaining<=0) { remaining=180; yield; }
    }
    deck.finish();
  }
}

// Profiles are ordered in height. Each pair of rings forms a frustum.
function loft(deck,x,z,profile,n=16) {
  let previous,y;
  for (const [level,r,tint,dx=0,dz=0,rz=r] of profile) {
    const rim=oval(x+dx,z+dz,r,rz,0,n);
    if (previous) for (let i=0;i<n;i++) {
      const j=(i+1)%n;
      deck.quad(point(previous[i],y),point(previous[j],y),point(rim[j],level),point(rim[i],level),tint);
    }
    previous=rim;
    y=level;
  }
  deck.face(previous,y,profile.at(-1)[2]);
}

function waterworks(deck,{slab,beam}) {
  // The three large gas holders by Dai Hei Street, digester tanks,
  // circular clarifiers and rectangular aeration basins are different
  // structures. The positions and diameters are from the OSM outlines.
  for (const row of survey.yards) deck.face(line(row),4.064,0xb1ad9e);
  for (const [x,z,r] of survey.tanks) {
    const large=r>20, top=large ? 24.5 : 6+r*.94;
    const paint=large ? 0xeeeae1 : 0xb7c1ba;
    loft(deck,x,z,[[3.6,r],[top,r,paint],[top+2,r*.54,0xe0e4da],[top+2.2,r*.21,paint]],large?24:14);
    for (const f of [.18,.68,.99]) {
      const y=4+(top-4)*f;
      deck.sides(circle(x,z,r+.12,large?24:14),y-.26,y+.15,0x75868c);
    }
    const steps=large?16:8;
    for (const [a,b] of circle(x,z,r+.14,steps)) beam([a,4,b],[a,top+.35,b],.26,slate);
  }
  survey.basins.forEach(([a,b,c,d],i)=>{
    const w=c-a, h=d-b, x=(a+c)/2,z=(b+d)/2;
    const round=Math.abs(w-h)<2;
    const outline=inset=>round ? circle(x,z,w/2-inset,20) : rectangle(x,z,w-2*inset,h-2*inset,0);
    slab(deck,outline(0),3.83,5.24,0xcfcbbb,0x8e9995);
    deck.face(outline(.84),5.26,i%2 ? 0x374e4d : 0x455d5b);
    if (round) {
      slab(deck,circle(x,z,1.45,8),5.24,6.23,0xd4d4c7);
      const yaw=i*1.4;
      const tip=[x+w*.48*Math.cos(yaw),z+w*.48*Math.sin(yaw)];
      beam([x,5.84,z],[tip[0],5.84,tip[1]],.82,0xd6d0bc);
    } else {
      for (const f of [.25,.5,.75]) beam([a+f*w,5.4,b],[a+f*w,5.4,d],.62,0x9caba6);
    }
  });
}

function embankment(deck,route,major,helpers) {
  const {height,beam,along,strip,subdivide}=helpers;
  const crest=subdivide(route,22), half=major ? 4.65 : 3.22;
  const grade=(x,z)=>{
    const end=Math.min(length(route[0],[x,z]),length(route.at(-1),[x,z]));
    const u=clamp(end/(major?86:42));
    return (height(x,z)+.2)*(1-u)+(major?17.5:15)*u;
  };
  strip(deck,crest,-half,half,grade,0x737b7c);
  for (const side of [-1,1]) {
    const w=side*half;
    strip(deck,crest,w-side*.56,w,(x,z)=>grade(x,z)+.06,0xe2dbce);
    const edge=offset(crest,w-side*.19);
    const apron=offset(crest,side*(major ? 34 : 17));
    for (let j=1;j<crest.length;j++) {
      const a=edge[j-1],b=edge[j],c=apron[j],d=apron[j-1];
      deck.quad(point(a,grade(...a)),point(b,grade(...b)),point(c,-1.2),point(d,-1.2),
        side<0 ? 0xa7937b : 0xb8b1a3);
      beam([a[0],grade(...a)+1.16,a[1]],[b[0],grade(...b)+1.16,b[1]],.24,chalk);
    }
    along(edge,7.5,(x,z)=>beam([x,grade(x,z),z],[x,grade(x,z)+1.2,z],.23,chalk));
    if (major) {
      const toe=offset(crest,side*(half+7));
      for (let j=1;j<toe.length;j++) {
        const [a,b]=toe[j-1],[c,d]=toe[j];
        beam([a,grade(...edge[j-1])-4,b],[c,grade(...edge[j])-4,d],.71,0xd1bd9e);
      }
    }
  }
  along(crest,8,(x,z,a)=>deck.face(rectangle(x,z,3.9,.16,a),grade(x,z)+.07,chalk));
}

function reservoir(deck,helpers) {
  const shore=line(survey.lake);

  // Keep an earth lip around the inlets. At the east survey boundary
  // the water continues beyond the map instead of gaining a false dam.
  for (let i=0;i<shore.length;i++) {
    const a=shore[i], b=shore[(i+1)%shore.length];
    if (a[0]===7000 && b[0]===7000) continue;
    helpers.strip(deck,[a,b],-2.2,2.2,()=>4.28,0xa89573);
  }
  survey.dams.forEach((r,i)=>embankment(deck,line(r),i===0,helpers));
  embankment(deck,[[5245,-2397],[5452,-2393],[5579,-2391],[5622,-2404]],false,helpers);
}

// Stone tiers, the lotus pedestal, tapering drapery, cowl and the crown
// of the white Avalokiteśvara monument. Set the summit from the survey
// (130 mPD) instead of adding its full height to a smoothed hillside.
function monastery(deck,{beam,height,slab,strip,subdivide,along}) {
  const x=146,z=-4448, y=58.4;
  const white=0xfbf8ed, shade=0xe0e1db;
  const axis=[[146,-4448],[158,-4417],[178,-4352]];
  const paving=subdivide(axis,5);
  const grade=(e,s)=>Math.max(height(e,s)+.65,y-3.9-.12*Math.max(0,s+4427));
  strip(deck,paving,-7,7,grade,0xdbc9ad);
  for (const side of [-1,1]) {
    const rim=offset(paving,side*6.7);
    along(rim,5,(e,s)=>beam([e,height(e,s)-.3,s],[e,grade(e,s)+.96,s],.62,chalk));
    for (let i=1;i<rim.length;i++) {
      const a=rim[i-1], b=rim[i];
      beam([a[0],grade(...a)+.88,a[1]],[b[0],grade(...b)+.88,b[1]],.38,chalk);
      deck.panel([...a,grade(...a)],[...b,grade(...b)],-12,0,0xab9f8e);
    }
  }
  // The tilted central court connects the main hall and the smaller
  // gateways. Terraced surfaces follow the slope below the processional
  // path, avoiding one elevated platform across the entire compound.
  for (const [a,b,w] of [
    [[110,-4314],[179,-4256],14], [[125,-4240],[183,-4340],7],
    [[-34,-4220],[63,-4255],3], [[163,-4351],[210,-4222],3],
  ]) {
    const r=subdivide([a,b],5);
    strip(deck,r,-w,w,(e,s)=>height(e,s)+.44,0xe7d7be);
  }
  for (const v of [-1,1]) {
    const edge=offset([[154,-4429],[174,-4366]],v*12.8);
    along(edge,6.1,(e,s)=>{
      const base=height(e,s);
      beam([e,base-.4,s],[e,base+4.5,s],.55,0x775f46);
      loft(deck,e,s,[[base+1.2,1.1],[base+2.2,2.36,0x365c36],
        [base+5.3,2.11,0x496733],[base+7.1,.85,0x5e7949]],8);
    });
  }
  slab(deck,circle(x,z,23,24),y-28,y-4,0xdfcfb8,0xa99b8a);
  slab(deck,circle(x,z,18,24),y-4,y-2,0xdbd1be,0xafa69a);
  slab(deck,circle(x,z,15.7,24),y-2,y,0xd4bb94,0x9f8d73);
  loft(deck,x,z,[[y,12],[y+4,14,0xc7a575],[y+7,12,0xf3ddae]],24);
  for (const [e,s] of circle(x,z,11.3,20)) {
    loft(deck,e,s,[[y+.95,1.3],[y+4,3.1,chalk],[y+6.4,.19,0xefe2cb]],7);
  }
  loft(deck,x,z,[[y+6,11.9],[y+9,11,white],[y+25,7.2,shade],[y+40,8.6,white],
    [y+49,7.4,white],[y+55,4.9,shade],[y+57,3.8,white]],18);
  for (const side of [-1,1]) {
    loft(deck,x,z,[[y+8,1.1,white,side*8.6],[y+24,3.3,white,side*7.8,0,4.7],
      [y+41,4.65,white,side*6,2,6.6],[y+50,2.7,white,side*5.6,1.25,4.3],
      [y+54,.8,white,side*3]],10);
  }
  loft(deck,x,z,[[y+51,4],[y+57,6.1,white,0,0,6.6],[y+63,5.7,white,0,0,6.1],
    [y+66,3.3,white],[y+69,2.2,white],[128.6,.84,white]],16);
  loft(deck,x+1.7,z+4.4,[[y+51,1.7],[y+55,4.5,shade],[y+61,3.7,white],[y+63,.7,white]],12);
  // Folded robe and the offering vessel face the approach.
  beam([x+9,y+40,z+2],[x+3,y+35,z+9],3.2,white);
  beam([x-7,y+42,z+2],[x+2,y+46,z+8],3.5,shade);
  loft(deck,x+4,z+8,[[y+31,1.2],[y+34,2.8,white],[y+37,1.2,white],[y+39,1.8,white]],10);
}

function fishing(deck,{beam,slab}) {
  // The two fields of floating pens sit on opposite sides of Sam Mun
  // Tsai. Frame the open water in timber rather than filling every pen.
  survey.rafts.forEach((rows,field)=>rows.forEach(([x,z,r],i)=>{
    const yaw=(field ? -.21 : -.37)+.09*Math.sin(i*9);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const at=(u,v)=>[x+r*(u*c-v*s),z+r*(u*s+v*c)];
    const bar=(a,b,w,tint)=>deck.face(rectangle(
      (a[0]+b[0])/2,(a[1]+b[1])/2,length(a,b),w,direction(a,b)),-.18,tint);
    for (const u of [-1.38,-.69,0,.69,1.38]) bar(at(u,-.83),at(u,.83),.64,0xb3976a);
    for (const v of [-.83,0,.83]) bar(at(-1.38,v),at(1.38,v),.73,0xd2b98c);
    if (i%5) {
      const pos=at(i%2 ? .97 : -1.02,.47);
      slab(deck,rectangle(...pos,.76*r,.83*r,yaw),-.74,1.9,0xb4a27f,0xcfc7a9);
      slab(deck,rectangle(...pos,.86*r,.93*r,yaw),1.88,2.17,[0x588794,0xb17052,0xd4d3c3][i%3]);
    }
    for (const v of [-1,1]) {
      const a=at(-1.36,v*.83),b=at(1.36,v*.83);
      beam([a[0],-1.08,a[1]],[b[0],-1.08,b[1]],.84,0x246997);
    }
  }));
  survey.moor.forEach((points,anchorage)=>points.forEach(([x,z],i)=>{
    const yaw=anchorage*.83+1.3*Math.sin(i*2.71),size=.79+.24*Math.cos(i*1.7);
    const at=(u,v)=>[x+size*(u*Math.cos(yaw)-v*Math.sin(yaw)),z+size*(u*Math.sin(yaw)+v*Math.cos(yaw))];
    const hull=[[7,0],[3,2.25],[-5,2],[-5,-2],[3,-2]].map(([u,v])=>at(u,v));
    slab(deck,hull,-1.38,.48,chalk,i%2 ? 0x2d525f : 0x994132);
    const p=at(-1.4,0);
    slab(deck,rectangle(...p,4.5*size,3.2*size,yaw),.46,1.85,chalk,0x45808d);
    if (i%3===0) beam([x,1.65,z],[x,11.2*size,z],.16,chalk);
    else slab(deck,rectangle(...p,5.3*size,3.6*size,yaw),1.84,2.15,i%4 ? chalk : brass);
  }));
}

// Small craft visible on the river, kept clear of the two deck spans.
// The shapes, orientation and mooring positions change over time.
function sampans(deck,{slab,beam}) {
  const anchors=[[-4131.7,-1642.3,-.55],[-4111.5,-1645.1,-.38],[-4069.2,-1686.6,-.28],
    [-4073.4,-1661.4,-1.82],[-4068.1,-1664.7,-2.09],[-4061.2,-1666.4,-1.87],
    [-4056.8,-1667.5,-1.79],[-4048.2,-1667.8,-1.94],[-4044.6,-1679.9,-1.04],
    [-4027.2,-1679.9,-.36],[-4008.2,-1686.3,-.09],[-3967.3,-1701.7,.27]];
  anchors.forEach(([x,z,angle],i)=>{
    const c=Math.cos(angle),s=Math.sin(angle), scale=.85+.11*(i%4);
    const at=(u,v)=>[x+scale*(u*c-v*s),z+scale*(u*s+v*c)];
    const rim=[[2.7,0],[1.8,.85],[-2.18,.82],[-2.42,.59],[-2.42,-.59],[-2.18,-.82],[1.8,-.85]];
    const color=[0xe3d9ca,0x7794a2,0x43697d,0x6b8984][i%4];
    slab(deck,rim.map(p=>at(...p)),-1.16,.17,0xe5dfc9,color);
    deck.face(rim.map(([u,v])=>at(.89*u,.75*v)),.19,0x4b5b60);
    for(const u of [-1.5,-.5,.5,1.5]) {
      const [e,a]=at(u,-.72),[f,b]=at(u,.72);
      beam([e,.23,a],[f,.23,b],.14,color,.28);
    }
    if (i%3!==2) return;
    const top=rectangle(...at(-.86,0),2.17*scale,1.64*scale,angle);
    for(const [e,a] of top) beam([e,.16,a],[e,1.62,a],.066,chalk);
    slab(deck,top,1.57,1.67,i%2?0x598893:0xb6b9a9);
  });
}

// Lam Tsuen River. Keep the lower towpaths walkable underneath both
// bridges. A single list drives the paving, railings, panels and floor
// triangles, including ascending and descending grades at path joins.
function riverSpans(deck,{beam,along,indexPath,slab,subdivide,height,guard:barrier}) {
  sampans(deck,{slab,beam});
  const at=([x,z,h],dy=0)=>[x,h+dy,z];
  const between=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t));
  // Use identical rail extents for the mesh and the walking boundary.
  function handrail(a,b,{bridge=false,metal=slate,startPost=true,endPost=true}={}) {
    barrier(a,b);
    for(const h of bridge?[.36,.68,1.1]:[.51,1.03])
      beam(at(a,h),at(b,h),h===1.1 ? .12 : .074,bridge?chalk:metal);
    const n=Math.max(1,Math.ceil(length(a,b)/2.5));
    for(let j=startPost?0:1;j<n+(endPost?1:0);j++) {
      const post=between(a,b,j/n);
      beam(at(post),at(post,bridge?1.14:1.06),.091,metal);
    }
  }
  // Each slab top is also a Ground view tread. Keep the nosing inside
  // its tread so walking uphill never selects a suspended bottom face.
  function flight(head,foot,w=.92,hillside=false,{risers,rails=true}={}) {
    const n=risers??Math.ceil((head[2]-foot[2])/.16), r=[head,foot];
    const left=offset(r,-w),right=offset(r,w);
    const metal=hillside?0x9ca6a9:slate;
    if(rails) for(const [a,b] of [left,right]) handrail([...a,head[2]],[...b,foot[2]],{metal});
    const cross=t=>[between(...left,t),between(...right,t)];
    for(let i=0;i<n;i++) {
      // For counted runs the top tread is flush with the next landing.
      const level=mix(head[2],foot[2],(risers?i:i+.5)/n);
      const [a,b]=cross(i/n),[d,c]=cross((i+1)/n);
      const tread=[a,b,c,d];
      // The hillside also slopes across the flight. Clear every corner
      // so that turf cannot obscure one side of a tread.
      const y=hillside?Math.max(level,...tread.map(p=>height(...p)+.035)):level;
      slab(deck,tread,hillside?y-.68:3.99,y,hillside?0xaaa59e:0xd2cabc,hillside?0x827d74:0xa89d8b);
      deck.face([...cross((i+.85)/n),c,d],y+.008,chalk);
      indexPath(tread.map(p=>[...p,y]),true,true);
    }
  }
  function deckLine(r,half,colour,{guard=false,walls=false,edge=half-.22,opening,openSide=0,
      depth=.30,before,after}={}) {
    // Landings meet the end faces of adjoining stairs. Using the
    // landing tangent instead leaves a wedge missing off the centreline.
    const side=w=>{
      const path=offset(r,w);
      if(before) path[0]=offset([before,r[0]],w)[1];
      if(after) path[path.length-1]=offset([r.at(-1),after],w)[0];
      return path;
    };
    const curve=side(-half),other=side(half);
    for(let i=1;i<r.length;i++) {
      const q=[[...curve[i-1],r[i-1][2]],[...other[i-1],r[i-1][2]],
        [...other[i],r[i][2]],[...curve[i],r[i][2]]];
      deck.face(q,0,colour);
      if (edge===half) indexPath(q);
      else {
        const inset=1-edge/half;
        indexPath(q.map(([x,z,h],j)=>{
          const p=r[j<2?i-1:i];
          return [x+(p[0]-x)*inset,z+(p[1]-z)*inset,h];
        }));
      }
      for(const [a,b] of [[q[0],q[3]],[q[1],q[2]]]) {
        const upper=point(a,a[2]), end=point(b,b[2]);
        deck.quad(upper,end,point(b,walls?3.87:b[2]-depth),
          point(a,walls?3.87:a[2]-depth),0xb5a88e);
        if (!guard || (a===q[0]?-1:1)===openSide) continue;
        // Leave an opening on both sides of the Po Yick Lane landing.
        const cut=1.16/length(a,b), stair=guard==='stair';
        // The flights already supply both end posts of a stair landing.
        handrail(i-1===opening?between(a,b,cut):a,i===opening?between(b,a,cut):b,
          {bridge:!stair,startPost:!stair || i>1,endPost:!stair && (i===opening || i===r.length-1)});
      }
      if (!walls) deck.face(q.map(([x,z,y])=>[x,z,y-depth]),0,0xaca395);
    }
  }

  // Kwong Fuk Bridge has three parallel passages. The blue-green
  // canopy covers the middle one, between the open walk and cycle lane.
  // Keep the transverse landings outside the rows of red columns.
  const origin=[-4093.5,-1693], end=[-4074.875,-1637.5];
  const len=length(origin,end), yaw=direction(origin,end);
  const local=(t,d,h)=>[origin[0]+t*Math.cos(yaw)+d*Math.sin(yaw),
    origin[1]+t*Math.sin(yaw)-d*Math.cos(yaw),h];
  const floor=t=>6.76+.025*clamp(t/12)-.36*clamp((t-37)/(len-37));
  const rect=(a,b,left,right,h)=>[local(a,left,h),local(a,right,h),local(b,right,h),local(b,left,h)];
  const roof=0x347768, cinnabar=0xaa3729, white=0xe7e0d5;
  deckLine([0,12,37,len].map(t=>local(t,0,floor(t))),2.18,0xcfc7b6,{edge:1.5});
  for(const t of [0,len]) {
    const landing=rect(t-.36,t+.36,-3.55,3.55,floor(t)+.016);
    slab(deck,landing,-.32,0,0xdcd6c7);
    indexPath(landing,false);
  }
  // The taller middle section has hipped ends. Short lower roofs and
  // a continuous soffit keep rain off both ends of the corridor.
  const shape=(a,b,high)=>{
    const side=high?10.05:9.78, peak=high?10.60:10.08;
    const ridge=local(a+1.95,0,peak), tail=local(b-1.95,0,peak);
    for(const d of [-2.43,2.43]) {
      deck.face([local(a,d,side),local(b,d,side),tail,ridge],0,roof);
      beam(at(local(a,d,side)),at(local(b,d,side)),.12,0x478878);
    }
    deck.face([local(a,-2.43,side),local(a,2.43,side),ridge],0,roof);
    deck.face([local(b,-2.43,side),local(b,2.43,side),tail],0,roof);
    slab(deck,rect(a,b,-2.4,2.4,side),9.57-side,0,white);
    deck.face(rect(a,b,-2.4,2.4,9.57),0,white);
  };
  shape(2,12.8,false);
  shape(12.8,43.5,true);
  shape(43.5,54.8,false);
  for(let i=0;i<14;i++) {
    const a=2.4+i*3.98, b=a+3.98;
    beam(at(local(a,-1.63,9.47)),at(local(a,1.63,9.47)),.24,cinnabar);
    for(const d of [-1.57,1.57]) {
      beam(at(local(a,d,floor(a))),at(local(a,d,9.5)),.23,cinnabar);
      if(i===13) continue;
      const bench=[local(a,d-.21,floor(a)),local(a,d+.21,floor(a)),
        local(b,d+.21,floor(b)),local(b,d-.21,floor(b))];
      slab(deck,bench,0,.45,0x8f7460,white);
    }
    if(i!==13) beam(at(local(a+1.99,-.59,9.52)),at(local(a+1.99,.59,9.52)),.09,0xfffbf4);
  }

  // The northern footway comes down from Ting Kok Road. The paired
  // cycleway has its own approach west of the pedestrian deck.
  const north=[[-4034.9,-1771.3,4.17],[-4045.8,-1769.3,4.17],[-4050.4,-1765.8,4.18],
    [-4065.3,-1744.9,5.03],[-4082.2,-1719.9,5.34],[-4089.8,-1710.5,6.03],
    [-4094,-1705.6,6.29],[-4093,-1701.3,6.51],[-4090.5,-1694,6.79]];
  const south=[[-4071.5,-1638.5,6.47],[-4070.5,-1636.3,6.28],[-4069,-1633.1,6.09],
    [-4062.5,-1613.6,4.16],[-4061,-1607.4,4.18]];
  const west=[[-4129.9,-1685.2,4.16],[-4128.6,-1682.9,4.16],[-4104,-1700.6,6.29],
    [-4100.9,-1701.3,6.32],[-4096.2,-1701,6.56],[-4093,-1701.3,6.51],[-4087.82,-1702.1,6.52]];
  const cycleN=[[-4047.1,-1770.2,4.15],[-4059.8,-1756.5,4.16],[-4083.5,-1721.8,5.25],
    [-4089,-1714.8,5.66],[-4097.1,-1706.6,6.17],[-4098.9,-1704.2,6.24],
    [-4097.8,-1696.3,6.53],[-4096.5,-1692,6.72]];
  const cycleS=[[-4078.25,-1636.5,6.38],[-4077.4,-1634.2,6.12],
    [-4071.9,-1616.2,4.62],[-4072.8,-1612.5,4.42],[-4080.2,-1606.2,4.17]];
  for(const way of [north,south,west]) deckLine(way,1.33,0xe3d5be,{walls:true,edge:1.33});
  for(const way of [cycleN,cycleS]) deckLine(way,1.5,0xad5341,{walls:true,edge:1.5});
  deckLine([south[1],cycleS[1],[-4096.9,-1628.9,lamBank(-4096.9,-1628.9)],
    [-4119.4,-1623.7,lamBank(-4119.4,-1623.7)]],1.06,0xdccdad,{walls:true});
  deckLine([south[2],[-4058.7,-1636.6,5.57],[-4045.4,-1634,4.15],
    [-4039.7,-1626.1,4.16]],1.06,0xdccdad,{walls:true});
  deckLine([cycleN.at(-2),[-4108.5,-1691.7,5.68],[-4127,-1680.5,4.17]],1.5,0xad5341,{walls:true});
  // The lead-in rails stop at side paths, before the stair landing.
  for (const run of [north.slice(3,7),west.slice(1,4),south.slice(2,4),cycleS.slice(1,4)]) {
    const width=run[0]===cycleS[1]?1.47:1.28;
    for (const side of [-1,1]) {
      const rail=offset(run,side*width);
      for (let i=1;i<rail.length;i++) {
        const a=[...rail[i-1],run[i-1][2]], b=[...rail[i],run[i][2]];
        // The short cycle link meets the west ramp diagonally.
        handrail(run[0]===west[1] && i===1 ? between(a,b,1.25/length(a,b)):a,b,
          {endPost:i===rail.length-1});
      }
    }
  }
  const grade=[[6.79,6.81,6.81,6.74,6.6,6.47],[6.72,6.76,6.76,6.38]];
  survey.spans.forEach((row,i)=>{
    const half=i===1?1.66:1.41, way=line(row,0,.25);
    if(i===1) way.splice(1,0,[-4091.4,-1676.5],[-4083.8,-1653.4]);
    if(i>=2) way.splice(1,0,...[1,2,3].map(t=>[way[0][0]+t*(way[1][0]-way[0][0])/4,
      way[0][1]+t*(way[1][1]-way[0][1])/4]));
    const deckY=way.map(([x,z],j)=>[x,z,i<2?grade[i][j]:shanTongGrade(x,z)+.063]);
    deckLine(deckY,half,i===1?0x616468:0xd8cbb4,{guard:true,edge:half-.29,
      openSide:i===0?-1:i===1?1:0,opening:i===0?4:undefined});
    if (!i) {
      const lamps=offset(way,half-.05);
      for (const j of [1,2,3]) {
        const [x,z]=lamps[j], h=deckY[j][2];
        beam([x,h,z],[x,h+4.38,z],.14,slate);
        beam([x,h+4.3,z],[x-.7,h+4.5,z+.24],.11,slate);
        slab(deck,rectangle(x-.84,z+.29,.85,.36,-.34),h+4.36,h+4.56,slate,chalk);
      }
    }
    // Keep both lower bank paths clear of piers.
    for(const t of [.31,.69]) {
      const [x,z]=[0,1].map(j=>way[0][j]+(way.at(-1)[j]-way[0][j])*t);
      const h=i<2?6.5:shanTongGrade(x,z)-.28;
      beam([x,-1.4,z],[x,h,z],1.04,0xaeac9f);
      slab(deck,rectangle(x,z,2,2,0),h-.36,h+.17,0xa6a598,0xb8ada1);
    }
  });

  // Ting Kok Road (160017476). Match the shallow middle section and
  // the flat return to the lower path on the bare-earth profile.
  const mid=[-4086.68,-1698.71,5.32], tail=[-4086.24,-1697.38,5.32];
  const foot=[-4085.36,-1694.77,4.14];
  const head=[-4087.46,-1701.04,6.52];
  deckLine([west.at(-1),head],.92,0xd2cabc,{walls:true,after:mid});
  flight(head,mid);
  deckLine([mid,tail],.92,0xd2cabc,{guard:'stair',walls:true,before:head,after:foot});
  flight(tail,foot);
  deckLine([foot,[-4084.76,-1692.87,4.13],[-4083.75,-1691.25,4.12]],.92,0xd2cabc,{walls:true,before:tail});

  // Po Yick Lane (160017405) turns a right angle before the steeper
  // lower flight. Keep the inner corner clear for walking in both directions.
  const turn=[-4063.36,-1643.81,6.09], upper=[-4069.67,-1641.72,6.6];
  const base=[-4065.13,-1648.96,4.12];
  const start=between(turn,upper,.16), finish=between(turn,base,.19);
  start[2]=finish[2]=turn[2];
  const high=[-4067.75,-1642.36,6.09];
  deckLine([[-4072.25,-1640.75,6.6],upper],.92,0xd2cabc,{walls:true,after:high});
  flight(upper,high);
  deckLine([high,start,turn,finish],.92,0xd2cabc,{walls:true,guard:'stair',before:upper,after:base});
  flight(finish,base);
  deckLine([base,[-4065.5,-1649.75,4.12]],.92,0xd2cabc,{walls:true,before:finish});

  // Four short flights between the garden paths and the lower bank.
  const gardenEnd=(i,j)=>[...footEnd(i,j),
    gardenGrades.get(survey.footways[i])?.at(j)??4.12];
  for(const [from,to] of gardenSteps) flight(gardenEnd(from,-1),gardenEnd(to,0),.8);
  flight(gardenEnd(492,-1),bankFoot,.8);
  deckLine([bankFoot,[-4051.87,-1654.46,4.12]],.8,0xd2cabc,{walls:true,before:gardenEnd(492,-1)});

  // Short outdoor flights above Kam Shan Road. Snap to the hillside
  // footways on either side so the steps follow the local terrain mesh.
  const hillEnd=(i,j)=>{
    const p=footEnd(i,j);
    return [...p,height(...p)+.115];
  };
  for(const [low,high,rise] of villageSteps) {
    flight(hillEnd(high,0),hillEnd(low,-1),.8,true,{risers:Math.round(rise/.16)});
  }

  // Kam Shan village shops (160017158–9). The original shopfront photo
  // resolves five runs, with a shallow lip at the pavement. Carry the
  // right-hand guard and left cheek wall across the intermediate landings.
  const lower=[-4621.22,-1486.94], middle=[-4619.46,-1478.06], top=[-4617.25,-1467.89];
  const villageLevel=([x,z])=>[x,z,height(x,z)+.16];
  const villagePath=(r,before,after)=>deckLine(r,.8,0xaaa59e,{edge:.79,depth:.68,before,after});
  const climb=[villageLevel(lower)];
  villagePath([villageLevel([-4621.5,-1488.16]),climb[0]],null,middle);
  // Keep each landing level above the uphill corner of the terrain.
  // Spacing and the last shaded run are estimates. The second landing
  // contains the surveyed bend at the 10 mPD sample.
  function run(count,end,landing=[]) {
    const head=villageLevel(landing.at(-1)??end);
    const level=[end,...landing].map(([x,z])=>[x,z,head[2]]);
    flight(level[0],climb.at(-1),.8,true,{risers:count,rails:false});
    if(landing.length) villagePath(level);
    climb.push(...level);
  }
  const low=t=>between(lower,middle,t), highPoint=t=>between(middle,top,t);
  run(9,low(.38),[low(.49)]);
  run(11,low(.94),[middle,highPoint(.06)]);
  run(7,highPoint(.29),[highPoint(.4)]);
  run(5,highPoint(.56),[highPoint(.64)]);
  run(10,top);
  villagePath([climb.at(-1),hillEnd(391,-1)],middle);

  const edgeAt=side=>offset(climb,side).map((p,i)=>[...p,climb[i][2]]);
  const right=edgeAt(-.8), left=edgeAt(.8);
  for(let i=1;i<climb.length;i++) {
    handrail(right[i-1],right[i],{metal:0x48877b,endPost:i===climb.length-1});
    const a=left[i-1],b=left[i];
    barrier(a,b);
    deck.quad(point(a,a[2]-.2),point(b,b[2]-.2),point(b,b[2]+.42),point(a,a[2]+.42),0x958c7f);
    beam(at(a,.42),at(b,.42),.14,0xb9ae9d);
  }

  // Shan Tong. Guard the river side of both raised paths, leaving
  // clear gaps at the Hiu Wan turn and the southern crossing.
  for(const i of [98,768]) {
    const route=line(survey.footways[i],1,.25);
    const r=subdivide(i===98?route:route.slice(-3,-1),2);
    const rail=offset(r,-.8).map(([x,z])=>[x,z,shanTongGrade(x,z)+.063]);
    for(let j=2;j<rail.length-1;j++) handrail(rail[j-1],rail[j],{endPost:j===rail.length-2});
  }
  // North landing. The traffic island is between the two signal
  // crossings. Join the shaded return on Hiu Wan Road at its bend.
  const landing=(line,w=.96,tint=0xd9cdbb)=>deckLine(
    subdivide(line,1.6).map(([x,z])=>[x,z,shanTongGrade(x,z)+.063]),w,tint,{walls:true,edge:w-.09});
  landing([[-3554,-846],[-3556.29,-841.92],[-3554.3,-836.23],
    [-3553.64,-830.68],[-3554.13,-827.82],[-3554.85,-823.63],[-3556,-815.5]]);
  landing([[-3554.85,-823.63],[-3554.3,-824.33],[-3543.7,-832.6],[-3542.11,-833.85]]);
  landing([[-3554,-846],[-3551.53,-847.06],[-3547.75,-840.5]]);
  landing([[-3545.56,-852.25],[-3542.59,-852.66],[-3542.06,-848.76],[-3540.35,-848.79]],1.34);
  // South landing. The two cautionary crossings (160022641 and
  // 160022671) have no zebra stripes. Keep the turning pads level with
  // the low street below the highway and join both the uphill paths.
  landing([[-3510.25,-791.25],[-3508.91,-793.33],[-3507.38,-794.51],
    [-3500.78,-799.59],[-3499.39,-800.66]]);
  landing([[-3502,-801],[-3500,-798.5],[-3495.2,-789.4]],1.12);
  landing([[-3499.39,-800.66],[-3498.26,-798.93],[-3496.94,-796.91],
    [-3493.49,-791.48],[-3492.61,-790.2]]);
  landing([[-3499.39,-800.66],[-3495.17,-803.66],[-3481,-813.76],[-3476.11,-813.76]]);
  landing([[-3492.61,-790.2],[-3489.43,-794.87],[-3483.12,-800],[-3478.88,-802.64],
    [-3476.5,-802.12],[-3475.37,-800.83],[-3467.7,-801.1]]);
  landing([[-3504,-783],[-3500.93,-781.21],[-3494.98,-767.33],[-3490.4,-756.66],[-3485.3,-744.76]]);
  landing([[-3492.61,-790.2],[-3485.5,-775.18],[-3480.96,-764.48],[-3476.3,-753.49],
    [-3471.74,-742.72],[-3469.61,-741.14],[-3465.93,-741.44],[-3462.43,-735.1],[-3472.9,-729.1]]);
}

// Nature Park's two connected wings share a custom exterior.
const lakeBuildings=[949,3875];
function seascape(deck,helpers) {
  const {height,beam,slab,piers}=helpers;
  for (const row of survey.breakwaters) slab(deck,line(row),-2,1.05,0xa09482,0x786d5d);
  for (const row of survey.shoals) {
    if (row===survey.shoals[16]) {
      toloShoal(deck);
      continue;
    }
    const kind=row[0], r=line(row,1);
    if (kind===2) {
      // Sand extends across the waterline. Clip its rise at the inland
      // edge so dry beaches do not climb the sides of the islands.
      deck.face(r.map(([x,z])=>[x,z,Math.min(4.1,height(x,z)+.1)]),0,0xd9bd8c);
    } else deck.face(r,kind===0 ? -.68 : -.54,kind===0 ? 0x4e9087 : 0x547962);
  }
  for (const row of survey.ponds) {
    const r=line(row);
    if (row===survey.ponds[2]) {
      const buildings=lakeBuildings.map(i=>line(survey.blocks[i],2,.25));
      for (const wall of northPond(deck,helpers,r,buildings)) addWall(wall,helpers.inside);
    } else if (row===survey.ponds[3]) southPond(deck,helpers,r);
    else deck.face(r,4.21,0x437f76);
  }
  // Open pier spans need support below the tan decks. Avoid duplicating
  // the solid landing platforms and the custom structures at the park.
  for (const path of piers) {
    if (path===piers[5]) continue; // Lake Egret pontoons
    if (length(path[0],path.at(-1))<.1 || path[0][0]<-2000) continue;
    for (const v of [-1.16,1.16]) {
      const rail=offset(path,v);
      for (let j=1;j<rail.length;j++) {
        const [x,z]=rail[j-1], [e,s]=rail[j];
        beam([x,3.61,z],[e,3.61,s],.42,0x917f6a);
        const count=Math.ceil(length(rail[j-1],rail[j])/6.5);
        for (let i=j===1 ? 0 : 1;i<=count;i++) {
          const u=x+(e-x)*i/count,w=z+(s-z)*i/count;
          beam([u,-1.86,w],[u,4.27,w],.45,0x776858);
        }
      }
    }
  }
  // The breakwater at Shuen Wan and the isolated navigation light to
  // the east have different heights and footprints.
  const axis=[[475,-2380],[721,-2018]];
  slab(deck,rectangle(598,-2199,437,4.3,direction(...axis)),-1.3,2.68,0xbda886,0x91836d);
  const x=5477.7,z=-1288.4,y=height(x,z);
  slab(deck,rectangle(x,z,5.5,5.5,.29),y-4,y+.76,0xc7c1aa);
  loft(deck,x,z,[[y+.7,1.64],[y+5,1.24,chalk],[y+5.6,1.72,chalk],
    [y+6.2,1.63,slate],[y+6.5,.8,chalk],[y+7.9,.79,0xe9d57a],[y+8.24,.28,slate]],10);
}

// Continue the centreline at the first East Rail sample. The animated
// consist still terminates beneath Tai Po Market's canopies. Match its
// gauge, bed and rail-head heights as the fixed line leaves the station.
function westRail(deck,{beam,along,strip,subdivide}) {
  const bed=11.31, top=11.78;
  const track=subdivide(line(survey.tracks,0,.1),15);
  const edge=5.46;
  strip(deck,track,-edge,edge,()=>bed+.07,0x777773);
  strip(deck,track,-edge,edge,()=>bed-1.27,0xa9a696);
  for (const side of [-1,1]) {
    const rail=offset(track,side*2.64);
    for (const v of [-.76,.76]) {
      strip(deck,rail,v-.081,v+.081,()=>top,0xd4d9df);
    }
    const face=offset(track,side*edge);
    for (let i=1;i<face.length;i++) {
      deck.panel(face[i-1],face[i],bed-1.27,bed+.22,0xb7af9d);
    }
    along(rail,2.15,(x,z,yaw)=>{
      deck.face(rectangle(x,z,.34,3.1,yaw),bed+.21,0xb2ad9d);
    });
  }
  for (const [x,z] of line(survey.supports,0,.25)) {
    beam([x,-1.37,z],[x,bed-1.27,z],3.6,0xaaa494);
  }
  let run=0;
  const station=[];
  for (let i=1;i<track.length;i++) {
    run+=length(track[i-1],track[i]);
    if (run>=1114 && run<=1402) station.push(track[i]);
  }
  // Tai Wo's two outside platforms bracket the central track pair.
  strip(deck,station,-4.21,4.21,()=>17.96,0xe3e3d7);
  along(station,9,(x,z,a)=>{
    const u=4.28*Math.sin(a),v=-4.28*Math.cos(a);
    beam([x-u,18.02,z-v],[x+u,18.02,z+v],.15,0xc8c3b5);
  });
  for (const side of [-1,1]) {
    const way=offset(station,side*6.24);
    strip(deck,way,-1.89,1.89,()=>12.24,0xd5cabb);
    strip(deck,way,-side*1.84,-side*1.52,()=>12.31,0xe4bf5b);
    strip(deck,way,-2.1,2.1,()=>17.9,0xc9d3bf);
    const edge=offset(way,side*1.85);
    for (let i=1;i<edge.length;i++) {
      deck.panel(edge[i-1],edge[i],10.08,12.24,0xb2ada3);
      deck.panel(edge[i-1],edge[i],12.24,13.64,0x7c9698);
      deck.panel(edge[i-1],edge[i],17.29,17.9,0x687a75);
    }
    along(way,7,(x,z,a)=>{
      beam([x,12,z],[x,17.9,z],.32,slate);
      const dx=2.1*Math.sin(a),dz=-2.1*Math.cos(a);
      beam([x-dx,17.94,z-dz],[x+dx,17.94,z+dz],.16,chalk);
    });
  }
  // Portal frames, contact wires and an open ballast strip. Leave the
  // existing roof above the join and the Tai Wo platform edges clear.
  const outside=track.filter(([x])=>x<-3646);
  along(outside,34,(x,z,a)=>{
    if (x<-4365 && x>-4585) return;
    const e=4.93*Math.sin(a),s=-4.93*Math.cos(a);
    for (const v of [-1,1]) beam([x+v*e,bed,z+v*s],[x+v*e,19.18,z+v*s],.21,slate);
    beam([x-e,19.1,z-s],[x+e,19.1,z+s],.21,slate);
  });
  for (const v of [-2.64,2.64]) {
    const wire=offset(outside,v);
    for (let i=1;i<wire.length;i++) {
      const [x,z]=wire[i-1], [e,s]=wire[i];
      beam([x,17.72,z],[e,17.72,s],.078,slate);
    }
  }
}

// Tai Wo Plaza's two wings and the enclosed link above the station.
// The track and platform canopies continue underneath the walkway.
function taiWoPlaza(deck,{beam,slab,along}) {
  for (const [top,footprint] of survey.plaza) {
    const r=line(footprint,0,.25);
    deck.sides(r,3.6,7.3,0xbca494);
    deck.sides(r,7.3,8.1,0x886652);
    deck.sides(r,8.1,top-4.3,0xd7bfac);
    deck.sides(r,top-4.3,top-1.24,0x70878b);
    slab(deck,r,top-1.24,top,0xc1b6a4,0xeed4b8);
    along([...r,r[0]],5.3,(x,z)=>beam([x,7.2,z],[x,top-.91,z],.67,sandstone));
  }
  const [a,b]=line(survey.link,0,.25);
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
  const yaw=direction(a,b);
  slab(deck,rectangle(x,z,64,7.8,yaw),19.68,20.4,0xe6d9c5,0xa2927c);
  slab(deck,rectangle(x,z,64,7.8,yaw),20.4,23.39,0xd9cebd,0x829d9c);
  slab(deck,rectangle(x,z,64.6,8.4,yaw),23.39,23.94,0xd3b19b,0xf4e6cd);
}

function parking(deck,strip,inside) {
  for (const row of survey.lots) {
    const r=line(row,0,.25);
    deck.face(r,4.092,0x707778);
    let longest=0, axis=0;
    for (let i=0;i<r.length;i++) {
      const a=r[i],b=r[(i+1)%r.length];
      if (length(a,b)>longest) {
        longest=length(a,b);
        axis=direction(a,b);
      }
    }
    for (let i=0;i<r.length;i++) {
      const a=r[i], b=r[(i+1)%r.length], l=length(a,b);
      if (l<16 || Math.abs(Math.sin(direction(a,b)-axis))>.34) continue;
      const yaw=direction(a,b), c=Math.cos(yaw),s=Math.sin(yaw);
      const at=(u,v)=>[a[0]+c*u-s*v,a[1]+s*u+c*v];
      const sign=inside(...at(l/2,1),r) ? 1 : -1;
      for (let j=3;j<l-2.4;j+=2.56) {
        const p=at(j,sign*.57),q=at(j,sign*5.26);
        if (inside(...p,r) && inside(...q,r) && inside(...at(j,sign*11.5),r))
          strip(deck,[p,q],-.059,.059,()=>4.14,chalk);
      }
    }
  }
}

// Tai Po Sports Ground and Swimming Pool. The two sites have different
// axes. Keep dimensions in metres, including around the northern bend.
function sportsComplex(deck,{beam,slab,strip,indexPath}) {
  const frame=(x,z,a)=>(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)];
  const pitch=frame(-4345.6,-2224.1,.018), pool=frame(-4188.4,-2218,-.505);
  const box=(at,u,v,w,d)=>rectangle(...at(u,v),w,d,direction(at(0,0),at(1,0)));
  const paint=(line,y=4.26,w=.087)=>strip(deck,line,-w,w,()=>y,0xfffae8);
  const loop=r=>[...r,r[0]];
  const pole=(p,y,t,r=.28,c=chalk)=>beam([p[0],y,p[1]],[p[0],t,p[1]],r,c);

  // The main and curved stands both have folded roofs about 12.5 m
  // above the concourse. The pool has a shorter blue and white stand.
  function stand(at,bays,roof,poolside=false) {
    const base=poolside ? 4.6 : 7.2;
    const colours=poolside ? [0x54aabc,0xf1e2ce,0x70b2c2] : [0xe1b95a,0x4a8d58,0xb54e3a];
    for (let i=0;i<bays;i++) {
      const a=i/bays,b=(i+1)/bays;
      const panel=(l,r,t,u)=>[at(l,t),at(r,t),at(r,u),at(l,u)];
      slab(deck,panel(a,b,.09,.96),4,base,0xd2c5ae,0xb0a28c);
      const rise=poolside ? .39 : .57;
      for (let j=0;j<9;j++) {
        const d=.09+j*.08, y=base+j*rise;
        deck.face(panel(a,b,d,d+.08),y+rise,colours[Math.floor(j/3)]);
        deck.panel(at(a,d),at(b,d),y,y+rise,0xb7ab92);
        if (i===0) deck.panel(at(a,d),at(a,d+.08),base,y+rise,chalk);
        if (i===bays-1) deck.panel(at(b,d),at(b,d+.08),base,y+rise,chalk);
        deck.face(panel(a,a+.016,d,d+.08),y+rise+.036,chalk);
      }
      deck.panel(at(a,.81),at(b,.81),base,base+9*rise,sandstone);
      for (const f of i ? [b] : [a,b]) pole(at(f,.9),base,roof,.55);
      slab(deck,panel(a,b,0,1),roof-.5,roof,0xe3e6e5,0xb9c6c7);
      for (let j=0;j<5;j++) {
        const s=a+(b-a)*j/5;
        slab(deck,panel(s,s+(b-a)*.061,0,1),roof,roof+.36,chalk,0x92a0a6);
      }
    }
  }

  // The six full courts use townscape's court markings and nets. Two
  // short practice courts face a shared rebound wall beside them.
  deck.face([[-4583,-2271],[-4553,-2270],[-4553,-2294],[-4470,-2296],
    [-4469,-2259],[-4512,-2260],[-4513,-2232],[-4583,-2234]],4.046,0x417e94);
  for (const x of [-4539.6,-4527.5]) {
    const r=rectangle(x,-2281.7,11.2,11.1,.016);
    deck.face(r,4.106,0x569085);
    paint(loop(r),4.18);
    paint([[x,-2287],[x,-2276.2]],4.18);
  }
  slab(deck,rectangle(-4533.7,-2288,25,.36,.016),4,7.62,0x417480);
  for (const x of [-4580,-4563,-4548,-4534,-4515,-4495,-4472]) {
    const z=x<-4515 ? -2271 : -2289;
    pole([x,z],4,13.9,.2,slate);
    slab(deck,rectangle(x,z,1.75,.51,0),13.7,14.33,chalk,slate);
  }
  // Tai Po Tau Road sitting-out area. Leave gaps at the two footways.
  deck.face([[-4486,-2251],[-4439,-2252],[-4440,-2241],[-4451,-2225],
    [-4461,-2221],[-4476,-2230]],4.053,0x85a96d);
  deck.face(rectangle(-4471,-2234,10,11,-.72),4.11,0xc58b64);
  for (const [x,z,r,a] of [[-4470.5,-2251.5,5,-.73],[-4538,-2220,7.5,.08]]) {
    const shade=rectangle(x,z,r,r,a);
    for (let i=0;i<4;i++) {
      pole(shade[i],4,7.1,.18);
      deck.slope(shade[i],shade[(i+1)%4],[x,z],7,8.45,0xb27951);
    }
  }

  // The 400 m lane is measured 30 cm outside the inner kerb.
  const arc=(r,t)=>pitch(r*Math.sin(t),-42.195-r*Math.cos(t));
  const track=[];
  for (const sign of [-1,1]) for (let i=0;i<=28;i++) {
    const a=i*Math.PI/28;
    track.push(pitch(sign*46.26*Math.cos(a),sign*(42.195+46.26*Math.sin(a))));
  }
  deck.face([[-4422,-2176],[-4424,-2299],[-4403,-2309],[-4387,-2323],[-4363,-2337],
    [-4345,-2340],[-4324,-2336],[-4301,-2325],[-4281,-2302],[-4274,-2283],[-4279,-2172],
    [-4315,-2138],[-4344,-2129],[-4370,-2134],[-4395,-2150]],4.065,0xc3bcae,[track]);
  // Cut out the turf and track so the large coplanar surfaces do not
  // flicker into one another in a distant oblique view.
  deck.face(track,4.14,0xac5040,[box(pitch,0,0,11*6.36,105)]);
  deck.face(box(pitch,48.85,-3,5.5,78),4.15,0xb35d4b);
  for (let lane=0;lane<=8;lane++) {
    const line=offset([track.at(-1),...track,track[0]],1.22*(lane-8)).slice(1,-1);
    paint(loop(line),4.214,.084);
  }
  // Athletic lanes run between the painted oval and the inner kerb.
  // Follow the same sampled curves, with entrances from the service
  // road between the stands and the north curve, and by the east apron.
  const inner=offset([track.at(-1),...track,track[0]],-1.22*8).slice(1,-1);
  const lane=(a,b,c,d,y)=>indexPath([a,b,c,d].map(([x,z])=>[x,z,y]));
  for(let i=0;i<track.length;i++) {
    const j=(i+1)%track.length;
    lane(track[i],track[j],inner[j],inner[i],4.14);
  }
  for(const [[x,z],u,v] of [[[-4342.5,-2315.75],.65,-87],[[-4287.5,-2200],45,23]]) {
    const path=[[x,z],pitch(u,v)];
    const a=offset(path,1.52),b=offset(path,-1.52);
    lane(a[0],b[0],b[1],a[1],4.1);
  }
  for (let i=0;i<11;i++) {
    deck.face(box(pitch,(i-5)*6.36,0,6.36,105),4.18,i%2 ? 0x63974e : 0x6c9f55);
  }
  paint(loop(box(pitch,0,0,64,100)));
  paint([pitch(-32,0),pitch(32,0)]);
  paint(loop(circle(...pitch(0,0),9.15,24)));
  for (const side of [-1,1]) {
    for (const [w,d] of [[20.16,16.5],[9.16,5.5]]) {
      const z=50*side;
      paint([pitch(-w,z),pitch(-w,z-d*side),pitch(w,z-d*side),pitch(w,z)]);
    }
    const [a,b]=[-3.66,3.66].map(x=>{
      const p=pitch(x,side*50),q=pitch(x,side*51.7);
      pole(p,4.18,6.62,.14);
      const head=[p[0],6.62,p[1]];
      beam(head,[q[0],4.18,q[1]],.09,slate);
      return head;
    });
    beam(a,b,.14,chalk);
    slab(deck,box(pitch,side*8,-side*69,6,4),4.14,4.96,0x5383b0,slate);
  }
  stand((s,d)=>pitch(-52-20*d,96*s-49),9,16.45);
  stand((s,d)=>arc(52.7+19*d,1.26*(s-.5)),8,16.45);
  // The masts on the west stand pass through its roof. The shorter
  // bank faces them from between the finishing straight and car park.
  for (const [u,zs,top] of [[-65.4,[-47,-17,15,45],28.4],[53.35,[-36,-16,15,33],24.8]]) {
    for (const z of zs) {
      pole(pitch(u,z),4,top,.36,slate);
      slab(deck,box(pitch,u,z,.51,4.5),top-2.1,top,slate);
      for (const v of [-1.6,-.53,.53,1.6]) {
        const p=pitch(u-Math.sign(u)*.29,z+v);
        pole(p,top-1.79,top-.26,.73,chalk);
      }
    }
  }
  // The score display is unlettered. Keep parking behind the east masts.
  const screen=rectangle(-4310,-2140,15,2.7,-.71);
  slab(deck,screen,4,14.2,0xc5c8c5);
  deck.panel(...rectangle(-4310,-2140,13.5,2.85,-.71).slice(0,2),8.3,13.6,0x334555);
  deck.face(box(pitch,61,-11,9.7,88),4.105,0x797a79);
  for (let i=0;i<=31;i++) {
    const v=-53+2.56*i;
    paint([pitch(61,v),pitch(65.9,v)],4.17,.072);
  }

  // The village car parks adjoin the access lane north of the pool.
  // Their paved areas are visible but shadows obscure individual bays.
  deck.face([[-4238,-2375],[-4195,-2335],[-4198,-2328],[-4207,-2332],
    [-4246,-2367]],4.077,0x807f79);
  deck.face([[-4249,-2343],[-4229,-2324],[-4261,-2292],[-4280,-2312]],4.08,0x787979);
  const poolDeck=[[-4263,-2171],[-4261,-2282],[-4232,-2314],[-4213,-2317],[-4196,-2313],
    [-4177,-2294],[-4164,-2277],[-4136,-2259],[-4118,-2206],[-4219,-2150],[-4248,-2155]];
  const water=[];
  stand((s,d)=>pool(-30+45*s,19.4+10*d),5,13.4,true);
  // LCSD basin sizes and OSM outlines. The main pool is rotated by
  // about 29 degrees and the diving well sits behind the teaching pools.
  function basin(r,colour) {
    water.push(r);
    deck.face(r,4.16,colour);
    strip(deck,loop(r),-.19,.48,()=>4.21,0xf2efdb);
  }
  basin(box(pool,0,0,50,25),0x3aa9be);
  for (const v of [-6.2,9.6]) basin(box(pool,50.1,v,20,12),0x56bac3);
  basin(box(pool,42.4,-25.1,11,12),0x288aaf);
  for (let i=-4;i<=4;i++) {
    const v=i*2.5;
    deck.face(box(pool,0,v,46,.27),4.213,0x287f9e);
    for (const u of [-23,23]) deck.face(box(pool,u,v,.24,1.75),4.215,0x287f9e);
  }
  basin([[-4246,-2235],[-4250,-2226],[-4239,-2222],[-4235,-2224],[-4234,-2228],
    [-4236,-2231]],0x77cfc4);
  basin([[-4237,-2268],[-4237,-2275],[-4231,-2284],[-4222,-2286],[-4212,-2282],
    [-4216,-2278],[-4226,-2278],[-4232,-2272],[-4232,-2269]],0x54b9ca);
  basin([[-4235,-2263],[-4227,-2265],[-4222,-2273],[-4218,-2271],[-4210,-2278],
    [-4200,-2271],[-4194,-2262],[-4197,-2253],[-4203,-2247],[-4213,-2242],[-4224,-2240],
    [-4231,-2241],[-4236,-2253]],0x5bc8c7);
  deck.face(poolDeck,4.075,0xe0cfb4,water);
  for (const [x,z] of [[-4241,-2241],[-4235,-2237],[-4229,-2234],[-4222,-2236],
    [-4215,-2237],[-4206,-2240],[-4195,-2249],[-4189,-2256],[-4187,-2263]]) {
    pole([x,z],4,6.6,.15);
    const shade=circle(x,z,1.95,8);
    for (let i=0;i<8;i++) deck.slope(shade[i],shade[(i+1)%8],[x,z],6.29,6.93,
      i%2 ? chalk : x%2 ? 0xdd7354 : 0x379bac);
  }
  // Two banks of flumes. Follow the aerial bends and approximate the
  // drops between the platforms and the narrow receiving pool.
  function flume(path,upper,tint) {
    // Stagger the drops and supports so the chutes pass over one
    // another without sending a support through the lower flume.
    const supports=upper ? [3,7,11,14,18,22] : [3,6,10,14,18,22];
    const curve=new THREE.CatmullRomCurve3(path.map(([x,z])=>new THREE.Vector3(x,0,z)));
    const mid=curve.getSpacedPoints(24).map(p=>[p.x,p.z]);
    const rim=[offset(mid,-.63),offset(mid,.63)];
    for (let i=0;i<=24;i++) {
      const y=14.4-10.09*(i/24)**(upper ? 1.3 : .8);
      if (supports.includes(i)) pole(mid[i],4,y,.24);
      for (const edge of rim) edge[i].push(y);
      if (!i) continue;
      const [l,r]=rim;
      deck.face([l[i-1],l[i],r[i],r[i-1]],0,tint);
      for (const edge of rim) deck.panel(edge[i-1],edge[i],-.1,.45,tint);
    }
  }
  for (const [x,z] of [[-4251,-2262],[-4192,-2287]]) {
    const r=rectangle(x,z,5,4,-.45);
    slab(deck,r,14,14.4,chalk,slate);
    for (const p of r) pole(p,4,14);
  }
  flume([[-4252,-2263],[-4252,-2282],[-4242,-2296],[-4230,-2283]],true,0xe57238);
  flume([[-4250,-2263],[-4243,-2285],[-4258,-2278],[-4253,-2273],[-4235,-2278]],false,0x277da8);
  flume([[-4193,-2288],[-4198,-2296],[-4214,-2309],[-4224,-2303],[-4217,-2299],
    [-4204,-2306],[-4190,-2302],[-4194,-2295],[-4212,-2292],[-4217,-2282]],true,0x267caa);
  flume([[-4191,-2286],[-4184,-2298],[-4194,-2306],[-4207,-2285],
    [-4212,-2290],[-4205,-2303],[-4220,-2312],[-4228,-2306],[-4226,-2283]],false,0x749c3f);
}

export function* drawDistricts(parent,helpers) {
  walls.clear();
  for(const [,row] of survey.plaza) addWall(line(row,0,.25),helpers.inside);
  const water=batch(parent,'plover-cove-reservoir');
  water.face(line(survey.lake),4.22,0x387c89);
  water.finish();
  // On distant oblique views the water and floor can round to the
  // same depth value. Bias only the reservoir, leaving the crest above.
  const paint=parent.children.at(-1).material;
  paint.polygonOffset=true;
  paint.polygonOffsetUnits=-2;
  const lake=batch(parent,'tolo-plover-cove');
  reservoir(lake,helpers);
  lake.finish();
  yield;
  const railway=batch(parent,'tai-wo-east-rail');
  westRail(railway,helpers);
  taiWoPlaza(railway,helpers);
  railway.finish();
  const lots=batch(parent,'tolo-car-parks');
  parking(lots,helpers.strip,helpers.inside);
  lots.finish();
  yield;
  const sports=batch(parent,'tai-po-sports-complex');
  sportsComplex(sports,helpers);
  sports.finish();
  yield;
  const works=batch(parent,'tolo-innopark');
  waterworks(works,helpers);
  for (const [id,x,z,r,yaw] of survey.roofs) {
    const [h,,path,,roof]=helpers.blocks[id];
    const bottom=Math.min(...path.map(p=>helpers.height(...p)));
    roofDetails(works,x,z,(roof ?? bottom+h)+(h>=30?1.25:0),r,yaw,helpers.slab);
  }
  works.finish();
  yield;
  const boats=batch(parent,'tolo-fishing');
  fishing(boats,helpers);
  boats.finish();
  const coast=batch(parent,'tolo-beaches');
  const ponds=pondWater(parent);
  const waterfront={...helpers,pond:ponds.surface};
  seascape(coast,waterfront);
  toloGarden(coast,waterfront);
  ponds.finish();
  riverSpans(coast,helpers);
  shanTongStructures(parent,helpers);
  coast.finish();
  const temple=batch(parent,'tolo-monastery');
  monastery(temple,helpers);
  temple.finish();
  yield;
  yield* neighbourhoods(parent,helpers);
}

export function districtPlanting(plants,coast,height,along,beam) {
  const leaves=[0x3e6739,0x3a603c,0x52723e,0x355c38,0x47663a];
  function treesAlong(rows) {
    for (let [x,z] of line(rows)) {
      // The sampling points here are crowns above the Hiu Wan turn.
      // Set their trunks on the verge, keeping the shade over the path.
      if(x===-3554 && z===-824) x-=4;
      if(x===-3555 && z===-832) x-=2;
      if(x===-3548 && z===-831) z-=2;
      // Clear the turning landing of the Po Yick Lane staircase.
      if(x===-4063 && z===-1642) x+=2;
      const y=height(x,z);
      if (!y) continue;
      const i=plants.length;
      const r=2.53+Math.cos(i*1.6)*.63;
      const base=x>-3566 && x<-3543 && z>-840 && z<-815 ? shanTongGrade(x,z)+1.2 : y;
      beam([x,y-.46,z],[x,base+r*1.74,z],.31,0x705138);
      plants.push([x,base+r*1.82,z,r,r*.95,leaves[(i+2)%5]]);
    }
  }
  treesAlong(survey.avenues);
  for (const [x,z] of line(survey.wood)) {
    const y=height(x,z);
    if (y<1) continue;
    const i=plants.length, r=7.46+Math.sin(i*1.9)*2.61;
    plants.push([x,y+r*.49,z,r,r*.77,leaves[i%5]]);
    if (y<70) {
      const a=i*2.4;
      plants.push([x+4.6*Math.sin(a),y+r*.54,z+4.6*Math.cos(a),r*.57,r*.73,leaves[(i+2)%5]]);
    }
  }
  for (const [x,z] of line(survey.mangrove)) {
    const i=plants.length, r=4.9+Math.sin(i*1.97);
    plants.push([x,height(x,z)+.81,z,r,r*.55,[0x447333,0x476e3d,0x59823c][i%3]]);
  }
  // Survey rings consistently have water on their right in east/south.
  // Keep the park's seven existing armour courses and town quays intact.
  const rock=[0xa69883,0xc2ad8f,0x857a6c,0xc1ad9b,0x8a7862];
  for (let i=0;i<coast.length;i++) {
    if (i===2 || i===9 || i===10 || i===11) continue;
    const spacing=i===8 || i===7 ? 3.9 : i===12 ? 7.3 : 5.9;
    along(coast[i],spacing,(x,z,a)=>{
      if (i===0 && (x<-2660 || z<-990 || (x>-1870 && x<-1626))) return;
      const n=plants.length, r=spacing*(.51+.12*Math.sin(n*1.79));
      const d=r*(.24+.34*Math.sin(n*.89));
      const e=x-Math.sin(a)*d, s=z+Math.cos(a)*d;
      // The rocks meet the water at the foot of the retaining face.
      plants.push([e,.13,s,r,Math.min(r,2.22+.52*Math.sin(e)),rock[n%5]]);
    });
  }
  // Append the sports ground and hillside trees after the existing
  // scenery so their number never changes the shapes of other woods or coastal rocks.
  treesAlong(survey.verges);
  for (const [x,z] of line(survey.groves)) {
    const i=plants.length, r=11.65+1.93*Math.sin(2.78*i);
    plants.push([x,height(x,z)+r*.39,z,r,r*.72,leaves[i%5]]);
  }
  northPondPlanting(plants,height,beam);
  southPondPlanting(plants,height,beam);
  inletPlanting(plants,beam);
  kauWood(plants,height);
}
