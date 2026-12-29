// Supplemental north-bank scenery in survey metres. See TOLO.md for
// coverage, source attribution, simplification and approximate details.
import * as THREE from 'three';
import { batch, offset, oval, rectangle, windows } from './ma-on-shan.js';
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
    const code=runs.charCodeAt(i), c=groundColours[code&15];
    let n=1+(code>>4);
    if (n===16) n+=runs.charCodeAt(++i);
    for (;n>0;n--) {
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
// otherwise protrude through the East Rail deck and the platforms.
export const terrainBench=new Set([...survey.lakeRim,...survey.trackRim]);
export const displacedTrees=new Set(survey.prune);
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

const roadPaint=[0xcab891,0xab5147,0x73787a,0x565f65,0x4d5860,0x475059];
const widths=[.8,1.55,1.98,2.84,3.65,5.7];

// Small roads and hillside tracks are scenery. Triangulate both sides
// against the same hills as the camera and derive paint from that deck.
function districtRoad(deck,spec,{height,subdivide}) {
  const kind=spec[0], w=widths[kind], drive=kind>=3;
  const road=subdivide(line(spec,1,.25),drive ? 12 : 15);
  const left=offset(road,w),right=offset(road,-w);
  let prev,run=0;
  for (let i=0;i<road.length;i++) {
    const [x,z]=road[i];
    const level=height(x,z), lift=.115+kind*.016;
    const rise=kind===5 ? 7.2*clamp((112-Math.hypot(x+4072,z+461))/85) : 0;
    const rim=p=>point(p,(height(...p)||level)+lift+rise);
    const edge=[rim(left[i]),rim(right[i])];
    if (prev) {
      const [a,b]=prev, [d,c]=edge;
      deck.quad(a,b,c,d,roadPaint[kind]);
      if (kind===5 && rise>.1) {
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
  let remaining=180;
  for (const [key,{houses,roads}] of groups) {
    const deck=batch(parent,'tolo-streets-'+key);
    if (houses.length) {
      const walls=batch(parent,'tolo-houses-'+key,grid);
      for (const i of houses) {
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

// Paired walking and cycle bridges at the west end of the Lam Tsuen
// River, and two smaller spans by the railway. Leave their decks out
// of routing until both approaches and their grades have been checked.
function riverSpans(deck,{beam,along,strip}) {
  survey.spans.forEach((row,index)=>{
    const way=line(row,0,.25);
    const half=index===1 ? 1.55 : 1.16;
    strip(deck,way,-half,half,()=>4.43,index===1 ? 0xb35948 : 0xd7cfb8);
    for (const side of [-1,1]) {
      const rail=offset(way,side*(half-.06));
      for (let i=1;i<rail.length;i++) {
        const a=rail[i-1],b=rail[i];
        deck.panel(a,b,3.7,4.42,0xb59e82);
        beam([a[0],5.52,a[1]],[b[0],5.52,b[1]],.124,chalk);
      }
      along(rail,2.87,(x,z)=>beam([x,4.36,z],[x,5.56,z],.12,slate));
    }
    along(way,21,(x,z)=>beam([x,-1.3,z],[x,4.4,z],1.38,0xb6aba0));
  });
}

function seascape(deck,{height,beam,slab,piers}) {
  for (const row of survey.breakwaters) slab(deck,line(row),-2,1.05,0xa09482,0x786d5d);
  for (const row of survey.shoals) {
    const kind=row[0], r=line(row,1);
    if (kind===2) {
      // Sand extends across the waterline. Clip its rise at the inland
      // edge so dry beaches do not climb the sides of the islands.
      deck.face(r.map(([x,z])=>[x,z,Math.min(4.1,height(x,z)+.1)]),0,0xd9bd8c);
    } else deck.face(r,kind===0 ? -.68 : -.54,kind===0 ? 0x4e9087 : 0x547962);
  }
  for (const row of survey.ponds) {
    const r=line(row);
    deck.face(r,4.21,0x437f76);
  }
  // Open pier spans need support below the tan decks. Avoid duplicating
  // the solid landing platforms and the custom structures at the park.
  for (const path of piers) {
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

export function* drawDistricts(parent,helpers) {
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
  seascape(coast,helpers);
  riverSpans(coast,helpers);
  coast.finish();
  const temple=batch(parent,'tolo-monastery');
  monastery(temple,helpers);
  temple.finish();
  yield;
  yield* neighbourhoods(parent,helpers);
}

export function districtPlanting(plants,coast,height,along,beam) {
  const leaves=[0x3e6739,0x3a603c,0x52723e,0x355c38,0x47663a];
  for (const [x,z] of line(survey.avenues)) {
    const y=height(x,z);
    if (!y) continue;
    const i=plants.length;
    const r=2.53+Math.cos(i*1.6)*.63;
    beam([x,y-.46,z],[x,y+r*1.74,z],.31,0x705138);
    plants.push([x,y+r*1.82,z,r,r*.95,leaves[(i+2)%5]]);
  }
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
      if (i===0 && (x<-2660 || z<-990)) return;
      const n=plants.length, r=spacing*(.51+.12*Math.sin(n*1.79));
      const d=r*(.24+.34*Math.sin(n*.89));
      const e=x-Math.sin(a)*d, s=z+Math.cos(a)*d;
      // The rocks meet the water at the foot of the retaining face.
      plants.push([e,.13,s,r,Math.min(r,2.22+.52*Math.sin(e)),rock[n%5]]);
    });
  }
}
