// The west edge of the campus terrain bisects four hillside settlements.
// Each row holds Lands Department TopHeight minus BaseHeight (metres),
// roof colour class, optional rooftop core [east,south,bearing,radius]
// footprint in survey metres, optional storey count, finish and tower
// BaseHeight (mPD). A tower's height excludes the podium below it. The
// small outbuilding at (-415,1025) has no BaseHeight. Its three-metre
// height uses the neighbouring grade. See data/campus-detail.md.
import * as THREE from 'three';
import { batch, offset, rectangle } from './harbour-mesh.js';
import { universityHill } from './university-hill.js';
import homes from './data/western-homes.json' with { type: 'json' };

export const westernRings=Object.values(homes).flatMap(rows=>rows.map(row=>row[3]));

// Replace the foothill boxes only inside the resurveyed strip. They had
// merged Dragon Fountain and its four houses into one solid podium.
export function replacedWesternBlock(e,s) {
  return e>-900 && e<-482 && s>930 && s<2240;
}

const finishes=[0xe8e0d4,0xeae6e1,0xdad7cb,0xf0dac0,0xddded1,0xf0c5a6,0xd7d1c8,0xeee5dc];
const roofs=[0x908e89,0xbbbcb8,0xc8b49e,0xbb7259,0x7993a7,0xd9d7ce];
const cream=0xeee6d6, limestone=0xd9c9b7, steel=0x74848a, white=0xf9f8f3;

// Draw the profiles once. The Lands Department visualisation photos
// (7-NE-16D and 7-NE-21B) show a mix of tiled lintels, split casements,
// iron rails and external air conditioners in the two villages. At
// Lai Ping Road, Le Cap has white piers and narrow full-height glazing
// while the adjoining St Moritz has bronze frames and smoked balustrades.
function windowBay(style) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  function rect(colour,x,y,w,h) {
    ctx.fillStyle=colour;
    ctx.fillRect(x,y,w,h);
  }
  rect('#fafaf8',0,0,128,128);
  if (style==='silicon') {
    // University Hill. Paired recessed balconies with alternating
    // copper and silver fascias, beside a full-height glazed bay.
    rect('#4e5058',0,0,128,128);
    rect('#20212b',2,0,60,128);
    for (const x of [3,20,47]) rect('#758ea4',x,5,x===20?26:15,118);
    for (const y of [0,64]) {
      rect('#323a46',2,y,60,4);
      rect('#425467',3,y+5,59,9);
      rect('#3c4853',3,y+43,59,2);
      rect('#e6e1d7',76,y,2,64);
      rect('#232429',78,y,48,64);
      for (const x of [80,103]) {
        rect('#524039',x,y+2,21,17);
        rect('#35404d',x,y+19,21,34);
        rect('#7a97a4',x,y+33,21,20);
        rect('#bfd0d3',x,y+31,21,2);
        rect(y?'#c58b6d':'#b9b6ae',x,y+53,21,6);
      }
      rect('#8798a2',65,y+10,8,35);
      rect('#2c343f',65,y+24,8,2);
    }
  } else if (style==='deerhill') {
    // East-facing blue-green glass and salmon stone at Deerhill Bay.
    rect('#c8a393',0,0,128,128);
    rect('#415051',6,5,116,113);
    for (const x of [9,46,85]) {
      rect(x===46?'#598c91':'#609ea3',x,9,34,105);
      rect('#315453',x,35,34,4);
      rect('#447574',x,91,34,3);
    }
    rect('#e4d4c7',0,118,128,4);
  } else if (style==='gallery') {
    // Chek Nai Ping, 7-NE-21B-3 B386673115501063A0. Two storeys
    // of paired arched lights and roundels over a tiled gallery.
    rect('#e8e4de',0,0,128,128);
    const circle=(x,y,r,colour)=>{
      ctx.fillStyle=colour;
      ctx.beginPath();
      ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fill();
    };
    for (const y of [18,58]) {
      for (const [r,c] of [[8,'#895956'],[6,'#303340']]) circle(32,y,r,c);
      for (const x of [59,74]) {
        for (const [r,c] of [[6,'#976b60'],[4.5,'#444452']]) {
          circle(x,y-6,r,c);
          rect(c,x-r,y-6,2*r,17);
        }
      }
      rect('#969795',88,y+3,14,10);
      rect('#e6e3d8',87,y+2,16,3);
    }
    rect('#cdc7ba',0,79,128,49);
    rect('#504d4a',13,89,102,39);
    for (let x=19;x<115;x+=8) rect('#242c2e',x,92,2,36);
    rect('#252929',13,105,102,2);
    rect('#774d3e',0,77,128,8);
    for (let x=1;x<128;x+=6) rect('#c4785a',x,77,4,7);
  } else if (style==='village') {
    for (let y=4;y<128;y+=7) rect('#eeeee9',0,y,128,1);
    rect('#d9d9d2',15,13,90,70);
    rect('#f8f7f2',17,15,86,66);
    for (let x=20;x<102;x+=28) {
      rect(x===48?'#43515d':'#697d84',x,18,25,60);
      rect('#374455',x,18,25,12);
    }
    rect('#ccd1d0',20,30,81,3);
    rect('#8f9392',13,82,94,4);
    rect('#c0c0bd',0,119,128,7);
    rect('#ecebe6',89,79,33,25);
    rect('#989ca0',94,82,20,18);
    for (let y=84;y<100;y+=4) rect('#d9dcd7',94,y,20,2);
  } else {
    const village=style==='balcony', dark=style==='bronze';
    rect(dark?'#5e5049':'#fffefc',0,0,128,128);
    const start=village?13:6, w=(128-2*start)/3;
    for (let i=0;i<3;i++) {
      const x=start+i*w;
      rect(dark?'#202531':'#343d4b',x,10,w-2,105);
      rect(i===1?'#364656':'#536578',x+2,19,w-6,88);
      rect('#32404c',x,38,w-3,3);
    }
    if (style!=='cap') {
      if (dark) rect('#2e3845',0,83,128,38);
      for (let x=4;x<128;x+=village?10:30) rect('#484945',x,80,2,39);
      rect('#3f4143',0,78,128,4);
    }
    rect(dark?'#d1c3af':'#e8e8e2',0,116,128,12);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  return map;
}

function slab(deck,ring,low,high,sides,top) {
  deck.sides(ring,low,high,sides);
  deck.face(ring,high,top);
}

// Keep the building upright while letting the uphill side tuck into
// the slope. Sample the long edges too. A terraced masonry foundation
// replaces the full-height blank strip on the downhill side.
function foundation(deck,grade,ring,height) {
  let low=Infinity, high=-Infinity;
  for (let i=0;i<ring.length;i++) {
    const [x,z]=ring[i], [u,v]=ring[(i+1)%ring.length];
    const count=Math.max(1,Math.ceil(Math.hypot(x-u,z-v)/4));
    for (let k=0;k<count;k++) {
      const y=grade(x+(u-x)*k/count,z+(v-z)*k/count);
      low=Math.min(low,y);
      high=Math.max(high,y);
    }
  }
  const base=high-Math.min((high-low)*.48,height*.37)+.12;
  let y=base;
  while (y-low>1.5) {
    deck.sides(ring,y-.19,y,0x93897d);
    deck.sides(ring,y-1.4,y-.19,0xc3b7a5);
    y-=1.4;
  }
  deck.sides(ring,low-.95,y,0xb0a493);
  return base;
}

// The north gardens step individually, but share a continuous stone
// boundary beside Lai Ping Road. Use the planted side of the wall for
// the offset so both faces stay clear of the turning head.
function gardenWall(deck,grade) {
  const edge=[[-502,2119],[-499,2111],[-494,2109],[-484,2110],[-475,2111],
    [-465,2113],[-455,2117],[-444,2123],[-434,2129],[-424,2135],
    [-417,2140],[-415,2144],[-417,2150]];
  const rim=offset(edge,-.38), back=offset(edge,-2.65);
  const height=edge.map(([e,s],i)=>Math.max(grade(e,s),grade(...back[i]))+1.35);
  const run=(outer,inner,from,to,tint,cap)=>{
    for(let i=1;i<edge.length;i++) {
      const a=[...outer[i-1],height[i-1]], b=[...outer[i],height[i]];
      const c=[...inner[i],height[i]], d=[...inner[i-1],height[i-1]];
      deck.panel(a,b,from,to,tint);
      deck.panel(c,d,from,to,tint);
      deck.face([a,b,c,d],to,cap);
      if (i===1) deck.panel(d,a,from,to,tint);
      if (i===edge.length-1) deck.panel(b,c,from,to,tint);
    }
  };
  run(edge,rim,-5,-.22,0xada89e,white);
  run(edge,rim,-.22,0,0xd6d5cb,white);
  run(rim,back,-5,-.18,0x9b9485,0x72854d);
  run(offset(edge,-.52),offset(edge,-1.58),-.18,.54,0x496338,0x647e42);
  // Pale piers break up the long roadside face.
  edge.forEach(([e,s],i)=>{
    const pier=rectangle(e,s,.48,.48,0);
    slab(deck,pier,height[i]-3.8,height[i]+.32,0xe4e1d7,white);
  });
}

// Le Cap's north-facing row. Measure along the short façade so the walls
// turn with the staggered lots. The two blue plunge pools are visible
// at the west end of the row in the 2023 oblique. Sizes are estimates.
function villaGarden(deck,grade,ring,base) {
  let start, end;
  for (let i=0;i<ring.length;i++) {
    const p=ring[i], q=ring[(i+1)%ring.length];
    if (Math.abs(q[0]-p[0])<4 || Math.abs(q[1]-p[1])>4) continue;
    if (!start || p[1]+q[1]<start[1]+end[1]) [start,end]=p[0]<q[0]?[p,q]:[q,p];
  }
  if (!start) return;
  const [x,z]=start, span=Math.hypot(end[0]-x,end[1]-z);
  const u=(end[0]-x)/span, v=(end[1]-z)/span;
  const pt=(i,j)=>[x+i*u+j*v,z+i*v-j*u];
  const rect=(a,b,c,d)=>[pt(a,b),pt(c,b),pt(c,d),pt(a,d)];
  const length=x<-480 ? 7.2 : 8.6;
  const garden=rect(.02,0,span-.02,length);
  const y=Math.max(base+.12,...garden.map(p=>grade(...p)+.09));
  slab(deck,garden,Math.min(base,...garden.map(p=>grade(...p)))-.6,y,0xbfbcb0,0xcfc6b4);
  for (const side of [0,span-.18]) {
    slab(deck,rect(side,0,side+.18,length),y,y+1.5,white,white);
  }
  const pool=x<-480 && x>-493;
  const edge=rect(.38,1.1,span-.38,length-1.32);
  deck.face(edge,y+.05,pool ? 0x489eb1 : 0x719252);
  if (pool) deck.face(rect(.38,1.1,span-.38,1.72),y+.08,0x81c2c4);
  slab(deck,rect(.18,length-1.02,span-.18,length),y,y+.38,0xacaa95,0x608144);
  slab(deck,rect(.18,length-.21,span-.18,length),y+.38,y+.83,0x475f38,0x6f8d4d);
}

// Same treatment on either side of the campus data boundary. The
// oblique view of Kau To Shan (August 2023) shows recessed roof terraces
// above the three-storey garden villas and broad white stair risers on
// the rear six-storey blocks.
function leCapBlock(deck,walls,grade,ring,h,[e,s,angle,r],bronze=false) {
  const tower=h>16, floors=tower?6:3, a=angle*Math.PI/180;
  const base=foundation(deck,grade,ring,h), roof=base+h-(tower?1.6:1.08);
  if (!bronze && !tower && angle===118) villaGarden(deck,grade,ring,base);
  const stone=bronze?0xd3c8ba:white, trim=bronze?0x695951:0xdce1e2;
  deck.sides(ring,base,base+.23,trim);
  for (let i=0;i<ring.length;i++) {
    const p=ring[i], q=ring[(i+1)%ring.length];
    const dx=q[0]-p[0], dz=q[1]-p[1], length=Math.hypot(dx,dz);
    const along=Math.abs(dx*Math.cos(a)+dz*Math.sin(a));
    const at=t=>[p[0]+dx*t,p[1]+dz*t];
    const bay=(u,v,count)=>{
      walls.panel(at(u),at(v),base+.23,roof,white,count,floors);
    };
    if (length<2.25) {
      deck.panel(p,q,base+.23,roof,stone);
    } else if (bronze) {
      bay(0,1,Math.max(1,Math.round(length/3.6)));
    } else if (tower && along>7) {
      // Central solid shaft, with a thin recessed pair of vertical reveals.
      const start=length>16 ? .36 : .19, end=1-start;
      bay(0,start,Math.max(1,Math.round(length*start/3.5)));
      bay(end,1,Math.max(1,Math.round(length*start/3.5)));
      const lip=.23/length;
      deck.panel(at(start),at(start+lip),base+.23,roof,trim);
      deck.panel(at(start+lip),at(end-lip),base+.23,roof,stone);
      deck.panel(at(end-lip),at(end),base+.23,roof,trim);
    } else if (!tower && along>4) {
      // Shared walls between the narrow houses have solid returns.
      deck.panel(p,at(.35),base+.23,roof,stone);
      bay(.35,.58,1);
      deck.panel(at(.58),q,base+.23,roof,stone);
    } else if (tower) {
      bay(0,1,Math.max(1,Math.round(length/3.5)));
    } else {
      // Ground floor folding doors, then two narrower sets of casements.
      // Divide the face itself to avoid overlapping coplanar panels.
      const step=(roof-base-.23)/3;
      const y=base+.23+step;
      const count=Math.max(1,Math.round(length/3.5));
      walls.panel(p,q,base+.23,y,white,count,1);
      deck.panel(p,q,y,y+.83,stone);
      walls.panel(p,at(.29),y+.83,y+step,white,1,1);
      deck.panel(at(.29),at(.71),y+.83,y+step,stone);
      walls.panel(at(.71),q,y+.83,y+step,white,1,1);
      deck.panel(p,q,y+step,y+step+.23,stone);
      walls.panel(p,q,y+step+.23,roof,white,count,1);
    }
  }
  deck.face(ring,roof,bronze?0x96918a:0xdad8cf);
  deck.sides(ring,roof,roof+.42,stone);
  const core=rectangle(e,s,Math.min(r*1.47,tower?8:3.45),Math.min(r*.97,tower?5:2.1),a);
  slab(deck,core,roof,base+h-(tower ? .32 : 0),stone,0xc4c4be);
  if (tower) {
    const vent=rectangle(e,s,4.6,2.6,a);
    slab(deck,vent,base+h-.32,base+h,trim,steel);
  }
}

// At the west end of Lai Ping Road the curved low building is turf
// topped, with a pale rim and a dark recess below the roof edge.
function turfRoof(deck,grade,ring,h) {
  const base=foundation(deck,grade,ring,h), top=base+h;
  deck.sides(ring,base,top-1.1,0xc8c5b7);
  deck.sides(ring,top-1.1,top-.65,0x707274);
  slab(deck,ring,top-.65,top,white,0x889348);
  deck.sides(ring,top,top+.26,cream);
}

// A maximum inscribed circle precomputed within each roof keeps lift
// heads and stair enclosures clear of the notches in the tower plans.
function plantRoom(deck,[e,s,angle,r],y,tower) {
  const a=angle*Math.PI/180;
  const w=Math.min(r*1.41,tower?9:3.3), d=Math.min(.88*r,tower?6:2.2);
  const room=rectangle(e,s,w,d,a), top=y+(tower?2.1:1.15);
  deck.sides(room,y,top,cream);
  deck.face(room,top,0xb0afab);
  if (!tower) return;
  const vents=rectangle(e,s,w*.69,d*.62,a);
  deck.sides(vents,top,top+.45,limestone);
  deck.face(vents,top+.45,steel);
}

function villageRoof(deck,core,ring,top,tint,kind) {
  const [e,s,angle,r]=core, a=angle*Math.PI/180;
  const width=Math.min(1.46*r,5.7), depth=Math.min(.96*r,3.55);
  if (kind==='solar') {
    // Tai Po Mei 7-NE-16D-12 and -13. The rooftop cell grids are visible
    // on B3848831380, B3850331377 and B3856031377.
    const rack=rectangle(e,s,width,depth,a);
    slab(deck,rack,top,top+.31,0xbfc3c5,0xd3d9db);
    for (let i=-2;i<=2;i++) {
      const dx=i*width*.19;
      deck.face(rectangle(e+Math.cos(a)*dx,s+Math.sin(a)*dx,width*.17,depth*.93,a),top+.34,0x556888);
    }
    return;
  }
  if (kind==='canopy' || tint===3 || tint===4) {
    const sheet=rectangle(e,s,width,depth,a);
    // The shallow corrugated cover rests on the roof. Third coordinates
    // are relative to top, shared by all four edges of the top face.
    const edge=sheet.map((p,i)=>[...p,i<2 ? .66 : .16]);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      const corner=([x,z,y=0])=>({x,z,y:top+y});
      deck.quad(corner(sheet[i]),corner(sheet[j]),corner(edge[j]),corner(edge[i]),cream);
    }
    deck.face(edge,top,roofs[tint]);
    return;
  }
  deck.sides(ring,top,top+.32,cream);
  plantRoom(deck,core,top,false);
}

// The rooflines of University Hill's Scenic and Marina rows meet at
// about 50 mPD despite the 8.5 m difference in their lower levels.
// Carry the support down inside each footprint. The full podium rings
// from the same survey would roof over the drives and the courtyard.
function hillsideTower(deck,walls,grade,ring,base,height,floors,core,deerhill) {
  const low=Math.min(base,...ring.map(p=>grade(...p)))-1;
  const stone=deerhill?0xd1b4a5:0xbdb9b4;
  const frame=deerhill?0xc2a393:0x57565a;
  const reveal=deerhill?0x625759:0x434750;
  const roof=base+height-2.55;
  // Recessed ventilation strips on the downhill podium face.
  let y=base-.32;
  deck.sides(ring,y,base,stone);
  while (y-low>2.9) {
    deck.sides(ring,y-.53,y,reveal);
    deck.sides(ring,y-2.9,y-.53,stone);
    y-=2.9;
  }
  deck.sides(ring,low,y,stone);
  deck.sides(ring,base,base+.38,reveal);
  for (let i=0;i<ring.length;i++) {
    const p=ring[i], q=ring[(i+1)%ring.length];
    const span=Math.hypot(q[0]-p[0],q[1]-p[1]);
    if (span<.01) continue;
    if (span<2.3) {
      deck.panel(p,q,base+.38,roof,span<1.4?stone:frame);
      continue;
    }
    const bays=Math.max(1,Math.round(span/(deerhill?3.4:7.1)));
    // Limit the short returns to the glazed part of the bay.
    const width=!deerhill && span<4.45 ? .49 : bays;
    walls.panel(p,q,base+.38,roof,white,width,deerhill?floors:floors/2);
  }
  deck.face(ring,roof,deerhill?0xb9a79a:0xd8cfc1);
  deck.sides(ring,roof,roof+.31,stone);
  plantRoom(deck,core,roof,true);
}

// Five narrow Cheung Shue Tan houses in tile 7-NE-16D-2. The white
// end walls have sparse square lights. Their long party walls are solid.
// The end parapets enclose a small stair head at the northwest end.
function terraceHouse(deck,grade,ring,height,floors) {
  const base=foundation(deck,grade,ring,height), roof=base+height-2.23;
  const floor=(roof-base)/floors;
  const west=ring.some(([x])=>x<-597), east=ring.some(([x])=>x>-572);
  const glass=0x53626a;
  for (let i=0;i<ring.length;i++) {
    const p=ring[i], q=ring[(i+1)%ring.length];
    const dx=q[0]-p[0], dz=q[1]-p[1], length=Math.hypot(dx,dz);
    const side=length>8, outer=(west && dz<0) || (east && dz>0);
    if (length<2.5 || (side && !outer)) {
      deck.panel(p,q,base,roof,white);
      continue;
    }
    const at=t=>[p[0]+dx*t,p[1]+dz*t];
    const columns=side?4:2;
    for (let j=0;j<floors;j++) {
      const y=base+floor*j;
      const sill=y+floor*(side ? .42 : .27), head=y+floor*.81;
      deck.panel(p,q,y,sill,white);
      deck.panel(p,q,head,y+floor,white);
      for (let k=0;k<columns;k++) {
        const left=at((k+.21)/columns), right=at((k+.79)/columns);
        deck.panel(at(k/columns),left,sill,head,white);
        deck.panel(left,right,sill,head,glass);
        deck.panel(right,at((k+1)/columns),sill,head,white);
      }
    }
  }
  deck.face(ring,roof,0xaaa39a);
  deck.sides(ring,roof,roof+.67,white);
  const [a,b]=[...ring].sort((p,q)=>p[1]-q[1]);
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const room=rectangle((a[0]+b[0])/2+.63,(a[1]+b[1])/2+1.25,4.28,2.47,angle);
  slab(deck,room,roof,base+height,white,0x958f8a);
}

export function westernHomes(site,grade,blocks=[]) {
  const village=windowBay('village'), balcony=windowBay('balcony');
  // Each settlement remains a separate culling cell. Add the apartment
  // terrace mesh once at Lai Ping Road, including the 27 blocks
  // from the original campus survey.
  for (const [area,rows] of Object.entries(homes)) {
    const towers=area==='silicon' || area==='deerhill';
    const walls=batch(site,area+'-facades',towers?windowBay(area):village);
    const deck=batch(site,area+'-roofs');
    if (area==='silicon') universityHill(deck,grade);
    const balconies=towers || area==='lai' ? null : batch(site,area+'-balconies',balcony);
    const gallery=area==='ping' ? batch(site,'chek-nai-gallery',windowBay('gallery')) : null;
    const bronze=area==='lai' ? batch(site,'st-moritz-frontage',windowBay('bronze')) : null;
    const cap=area==='lai' ? batch(site,'le-cap-villas',windowBay('cap')) : null;
    if (cap) gardenWall(deck,grade);
    if (cap) for (const [id,e,s,angle,h,ring] of blocks) {
      const radius=id>100?6.5:id===18?1.6:2.2;
      leCapBlock(deck,cap,grade,ring,h,[e,s,angle,radius]);
    }
    for (const [h,tint,core,ring,storeys,kind,level] of rows) {
      if (towers) {
        // The clamped site at University Hill places the 5.8 mPD
        // forecourt at zero. Deerhill lies on the outer relief, in mPD.
        const base=area==='silicon'?level-5.8:level;
        hillsideTower(deck,walls,grade,ring,base,h,storeys,core,area==='deerhill');
        continue;
      }
      if (kind==='court') {
        terraceHouse(deck,grade,ring,h,storeys);
        continue;
      }
      if (kind==='turf') {
        turfRoof(deck,grade,ring,h);
        continue;
      }
      if (kind==='cap' || kind==='bronze') {
        leCapBlock(deck,kind==='bronze'?bronze:cap,grade,ring,h,core,kind==='bronze');
        continue;
      }
      const base=foundation(deck,grade,ring,h);
      const [e,s]=ring[0], seed=Math.floor(Math.abs(e+3*s)*10);
      const paint=kind==='solar'?0xcfcac4:finishes[seed%finishes.length];
      const roof=base+h-(kind==='gallery'?1.15:0), sill=base+.23;
      deck.sides(ring,base,sill,0xc5b7a7);
      const floors=storeys ?? Math.max(1,Math.round((roof-base)/2.95));
      for (let i=0;i<ring.length;i++) {
        const a=ring[i], b=ring[(i+1)%ring.length];
        const span=Math.hypot(b[0]-a[0],b[1]-a[1]);
        if (kind==='gallery' && i===3) {
          // The west face is inferred from the clear side of the plot.
          gallery.panel(a,b,sill,roof-.28,white,1,1);
          continue;
        }
        if (span<2.3) {
          deck.panel(a,b,sill,roof-.28,limestone);
          continue;
        }
        const rail=balconies && span>4.5 && floors>1 &&
          (kind==='rail' || (kind==='gallery' && i===1) || (!kind && (i+seed)%5===0));
        const bays=Math.max(1,Math.round(span/(rail?4.8:3.5)));
        (rail?balconies:walls).panel(a,b,sill,roof-.28,paint,bays,floors);
      }
      slab(deck,ring,roof-.28,roof,cream,roofs[tint]);
      if (core.length) villageRoof(deck,core,ring,roof,tint,kind);
    }
    walls.finish();
    balconies?.finish();
    gallery?.finish();
    cap?.finish();
    bronze?.finish();
    deck.finish();
  }
}
