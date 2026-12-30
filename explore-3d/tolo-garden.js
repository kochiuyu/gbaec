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
function channel(deck,{beam,slab}) {
  // The tidal bed continues under both highway spans. Run the toe of the
  // muddy banks down to the basin, keeping the throat open to the sea.
  const toe=offset(bank,5.1);
  deck.face(toe,-.83,0x447977);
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
  const eaves=shelter.map(([x,z])=>[x+(x-centre[0])*.18,z+(z-centre[1])*.18]);
  deck.sides(eaves,7.18,7.39,pale);
  for(let i=0;i<6;i++) {
    const [x,z]=shelter[i],a=eaves[i],b=eaves[(i+1)%6];
    slab(deck,rectangle(x,z,.34,.34,0),h,4.73,concrete);
    beam([x,4.68,z],[x,7.34,z],.22,pale);
    guard([x-.06,z,h],[x+.06,z,h],.24);
    deck.slope(a,b,centre,7.38,8.84,i%2?0x904e42:0x995945);
    beam([a[0],7.4,a[1]],[centre[0],8.87,centre[1]],.138,pale);
  }
}

export function inletPlanting(plants,beam) {
  const colours=[0x476e36,0x42704b,0x37643b,0x608243,0x365e34];
  function crown(x,z,r,y) {
    plants.push([x,y,z,r,r*.83,colours[plants.length%5]]);
  }
  // Dense fringe around the inland reed bed, with a lower belt of
  // shrubs on the narrow bank between the outlet and the railway.
  for(let i=3;i<bank.length-3;i++) {
    const [x,z]=bank[i], [a,b]=bank[i+1], len=Math.hypot(a-x,b-z);
    for(let d=1.1;d<len;d+=3.6) {
      const t=d/len,s=Math.sin(x+d*17), e=x+t*(a-x), u=z+t*(b-z);
      crown(e,u,2.34+.62*s,4.64);
      const k=(7.1+1.52*s)/len, w=e-(b-z)*k, v=u+(a-x)*k;
      if (v>-400 && v<-280 && (v<-356 || w>-1633)) crown(w,v,5.62+1.25*s,6.42);
    }
  }
  for(const [x,z,r] of [[-1718,-487,2.5],[-1712,-494,3.2],[-1698,-494.7,3.4],[-1691,-489.9,3],
    [-1681.4,-482.5,2.7],[-1679.2,-475.2,2.6],[-1730.5,-482.8,2.62]]) {
    beam([x,3.8,z],[x,8.65,z],.29,0x735438);
    crown(x,z,r,8.3);
  }
}
