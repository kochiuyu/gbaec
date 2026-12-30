// Tai Po Kau outlet and Tolo Harbour Garden, Zone 3. Plan coordinates in
// east/south metres from the Lands Department aerial, z18–20, and OSM.
// Levels below the decks and under the tree canopy are illustrative.
import * as THREE from 'three';
import { offset, oval, rectangle } from './ma-on-shan.js';

const bank=[[-1674.4,-464.7],[-1678,-423],[-1683,-403],[-1680,-391],
  [-1686,-371],[-1678,-354],[-1663,-360],[-1653,-362],[-1640,-357],[-1613,-342],
  [-1585,-332],[-1568,-330],[-1527,-309],[-1496,-308],[-1464,-298],[-1450,-300],
  [-1445,-314],[-1457,-329],[-1461,-359],[-1456,-386],[-1460,-397],[-1486,-394],
  [-1514,-388],[-1564,-385],[-1614,-381],[-1638,-384],[-1644,-401],[-1640,-424],[-1626.6,-462.1]];

// Cut the inlet into the four-metre platform behind the seawall. Reuse
// the complete boundary of the 14 affected triangles, including the two
// vertices at the mouth, so the new shore has no T-junctions.
export function kauTerrain([xyz,faces]) {
  const rim=[6397,6381,6448,6495,6496,6497,6498,6451,6402,6399,6385,6396];
  const patch=new Set([...rim,6449,6450]);
  const triangles=[];
  for(let i=0;i<faces.length;i+=3) {
    const a=faces[i],b=faces[i+1],c=faces[i+2];
    if(!(patch.has(a)&&patch.has(b)&&patch.has(c))) triangles.push(a,b,c);
  }
  const points=xyz.slice();
  for(const [x,z] of bank.slice(1,-1).reverse()) {
    rim.push(points.length/3);
    points.push(x*10,z*10,40);
  }
  const edge=rim.map(i=>new THREE.Vector2(points[i*3],points[i*3+1]));
  for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(edge,[])) triangles.push(rim[a],rim[c],rim[b]);
  return {points,triangles};
}

export function inletClearance(x,z) {
  return x>-1684 && x<-1621 && z<-398 && z>-476;
}

const concrete=0xbfb6a5, pale=0xfff1d6, metal=0x516661;
function channel(deck,{pond,beam,slab}) {
  // The tidal bed continues under both highway spans. Run the toe of the
  // muddy banks down to the basin, keeping the throat open to the sea.
  const toe=offset(bank,5.1);
  pond(toe,-.83,'inlet');
  for(let i=1;i<bank.length;i++) {
    const a=bank[i-1], b=bank[i], c=toe[i], d=toe[i-1];
    const bridge=i<3 || i>bank.length-3;
    deck.panel(a,b,2.64,4,bridge?concrete:0x676847);
    deck.face([[...a,2.64],[...b,2.64],[...c,-.85],[...d,-.85]],0,
      bridge?0x958979:i%3?0x918467:0x867a60);
  }
  // Pak Shek Kok path, cycle track and two separate carriageways.
  const deckRing=[[-1675,-464.8],[-1626.6,-462.1],[-1623,-447],[-1678,-452]];
  slab(deck,deckRing,3.02,4.01,0xb6aa96,concrete);
  deck.face(deckRing,3.02,0x736c62);
  for(const x of [-1664,-1651,-1638]) {
    const z=-463.4+(x+1651)*.055;
    for(const t of [2.1,10]) slab(deck,oval(x,z+t,.67,.78,0,10),-2,3.12,0xa49c91);
    beam([x,2.84,z+.65],[x,2.84,z+11.4],.68,concrete);
  }
  for(const [x,z] of [[-1666,-439.7],[-1650,-438.4],[-1668,-420.7],[-1652,-419.1]]) {
    beam([x,3.86,z-6],[x,3.86,z+6],1.12,concrete);
    for(const t of [-3.8,3.8]) slab(deck,oval(x,z+t,.92,1,0,12),-2,3.88,0x9c9484);
  }
}

// Mapped outer loop (200965619) and onward path (56061358). The two
// links onto the red cycle track are kept clear of the garden railings.
const loop=[[-1726.8,-464.7],[-1725.9,-469.1],[-1722.2,-478.7],[-1715.2,-486.5],
  [-1707.2,-489.8],[-1696.4,-488.8],[-1685.6,-480.5],[-1683,-472.5],[-1682.9,-458.6]];
const path=[[-1667,-462.1],[-1688.9,-462.5],[-1725.9,-469.1],[-1741,-472.6],
  [-1765.7,-484.9],[-1782.5,-490.8],[-1824.6,-508],[-1845.3,-517.9],[-1868.9,-530.2],
  [-1896.1,-545.4],[-1923.2,-561.9],[-1932.7,-567.1],[-1943,-571.5],[-1958.8,-579.2],
  [-1967.2,-584.5],[-1971.6,-586.3],[-1985.2,-596.8],[-1986.5,-593.9]];
const shelter=[[-1701.8,-479.1],[-1704.7,-478],[-1705.1,-474.9],
  [-1702.7,-473],[-1699.8,-474.1],[-1699.4,-477.2]];
const terrace=[[-1721.4,-470],[-1713.1,-483.7],[-1707,-487.6],[-1696,-486.2],
  [-1690.2,-481],[-1688,-473.6],[-1687.2,-463.5],[-1710,-465.2]];

export function toloGarden(deck,helpers) {
  const {beam,slab,strip,guard,indexPath,along}=helpers;
  channel(deck,helpers);
  strip(deck,path,-1.56,1.56,()=>4.17,0xdfc8ab,true);
  strip(deck,loop,-1.18,1.18,()=>4.205,0xc5ad90,true);
  const fence=line=>{
    along(line,2.8,(x,z)=>beam([x,4,z],[x,5.33,z],.118,metal));
    for(let i=1;i<line.length;i++) {
      const [x,z]=line[i-1],[e,s]=line[i];
      for(const y of [4.72,5.28]) beam([x,y,z],[e,y,s],.092,metal);
      guard([x,z,4.19],[e,s,4.19]);
    }
  };
  const outer=offset(loop,1.09).slice(1,-1);
  outer[0]=[-1726.25,-471.5]; // Leave the junction with the main path open.
  fence(outer);
  fence(offset(path,-1.48).slice(2,-2));
  fence([[-1669,-463.9],[-1681.6,-464.05]]);

  // Open terracotta forecourt. The paved fan and walking deck use the
  // same edges. Keep a through line under the six-sided canopy (617550503).
  const centre=[-1702.26,-476.05], h=4.225;
  slab(deck,terrace,3.98,h,0xc78263,0xcfb999);
  for(let i=0;i<terrace.length;i++) {
    const a=terrace[i],b=terrace[(i+1)%terrace.length];
    const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    indexPath([a,mid,b,centre].map(p=>[...p,h]));
  }
  const wall=terrace.slice(1,6);
  strip(deck,wall,-.24,.24,()=>4.72,pale);
  for(const edge of [-.24,.24]) {
    const r=offset(wall,edge);
    for(let i=1;i<r.length;i++) {
      deck.panel(r[i-1],r[i],4,4.72,0xcab69a);
      guard([...r[i-1],h],[...r[i],h]);
    }
  }
  for(const [x,z,yaw] of [[-1709,-485.3,-.57],[-1699,-485.45,.13],[-1690.6,-476.4,1.27]]) {
    for(const t of [-.68,.68]) slab(deck,rectangle(x+t*Math.cos(yaw),z+t*Math.sin(yaw),.18,.44,yaw),h,4.65,concrete);
    slab(deck,rectangle(x,z,1.94,.51,yaw),4.61,4.73,0x945e3f);
    guard([x-Math.cos(yaw),z-Math.sin(yaw),h],[x+Math.cos(yaw),z+Math.sin(yaw),h],.35);
  }
  // The Lands Department 3D Visualisation Map (7-NW-15B, tile +249/+222)
  // puts the peak at 10.48 mPD and paving at ~7.07 mPD. Carry the relief
  // onto our continuous promenade datum. The hexagon maps the roof edge,
  // not the posts. Centre inferred posts on each fascia to keep the central bays open.
  const eave=h+2.39, peak=h+3.41;
  deck.sides(shelter,eave-.14,eave,pale);
  for(let i=0;i<shelter.length;i++) {
    const a=shelter[i],b=shelter[(i+1)%shelter.length];
    const x=(a[0]+b[0])*.5, z=(a[1]+b[1])*.5;
    slab(deck,rectangle(x,z,.36,.36,0),h,h+.42,concrete);
    beam([x,h+.4,z],[x,eave,z],.22,pale);
    guard([x-.05,z,h],[x+.05,z,h],.24);
    deck.slope(a,b,centre,eave,peak,i%2?0x77534a:0x876252);
    beam([a[0],eave,a[1]],[centre[0],peak,centre[1]],.14,pale);
  }
}

export function inletPlanting(plants,beam) {
  // Approximate crown heights above the bank at successive bends. The
  // 7-NE-11A DSM minus DTM rises from ~3 m in the east to 10–11 m in
  // the north. The 7-NW-15B mesh shows low cover along the rail side.
  const heights=[2.8,4,6,5,6,7,8,6,2,10,11,8]; // bank[15] to bank[26]
  const colours=[0x476e36,0x42704b,0x37643b,0x608243,0x365e34];
  for(let i=3;i<bank.length-3;i++) {
    const [x,z]=bank[i], [a,b]=bank[i+1], len=Math.hypot(a-x,b-z);
    for(let d=1.1;d<len;d+=3.6) {
      const t=d/len,s=Math.sin(x+d*17), e=x+t*(a-x), u=z+t*(b-z);
      const tint=colours[plants.length%5];
      if(i<15) {
        // Low, interrupted reed margins with open mud between clumps.
        if(s<-.7) continue;
        plants.push([e,4.07,u,1.72+.46*s,.64+.31*s,s<0?0x928948:0x738640]);
        continue;
      }
      plants.push([e,4.4,u,1.86+.42*s,1.31+.46*s,tint]);
      const k=(7.1+1.52*s)/len, w=e-(b-z)*k, v=u+(a-x)*k;
      if(v<-400) continue; // Tolo Highway
      const rise=(heights[i-15]*(1-t)+heights[i-14]*t)*(1+.13*s);
      plants.push([w,4+rise*.46,v,Math.min(5.7,rise*.68),rise*.54,colours[(plants.length+2)%5]]);
    }
  }

  // Distinct clusters flanking the loop in the aerial and +249/+222
  // mesh. Leave the north-facing riprap and both path entrances open.
  for(const [x,z,r,top] of [[-1727.6,-475,2.36,5.38],[-1724.3,-482.2,1.85,3.67],
    [-1716.7,-480.9,1.22,3.24],[-1712,-492.3,1.44,1.93],[-1690.7,-491,2.48,3.03],
    [-1686.1,-471,1.32,3.17],[-1686.1,-468.7,1.25,2.93]]) {
    const y=4+top*.67;
    beam([x,3.8,z],[x,y,z],.22,0x735438);
    plants.push([x,y,z,r,top*.33,colours[plants.length%5]]);
  }
}
