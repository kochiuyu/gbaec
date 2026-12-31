// LandsD orthophotos 7-NE-16B, 7-NE-16D and 7-NE-21B. Each cross section gives
// the two margins of a surfaced yard, in east / south survey metres.
// These are local apron surfaces, not new public streets or bus routes.
import { batch } from './harbour-mesh.js';

const yards=[
  // Chek Nai Ping. The pale aggregate widens beyond the asphalt cap
  // of way 299581824, then turns between the houses at its eastern tip.
  [[-364,1687,-360,1691.4],[-361,1684,-356,1689],[-353,1677,-345,1685],
   [-344.3,1671,-337.8,1679.2],[-333,1663,-335.2,1675]],
  [[-380,1697,-375,1691],[-372.8,1679,-369,1680.3],[-371,1675,-367.6,1677.2]],
  [[-309,1740,-305,1749],[-298,1735,-293,1742],[-288,1733,-279,1734],
   [-279,1712,-271,1716]],
  [[-457.9,1678.5,-460.1,1680.3],[-452.1,1682.5,-453.9,1684.3],[-443.9,1685.9,-445.3,1688.1]],
  // Tai Po Mei, lanes between the two rows of houses, the clearing
  // above Po Min Path, and the small apron beside Cheung Tai Road.
  [[-525.7,1266.4,-525.4,1268.2],[-510.6,1271.7,-511.4,1273.5],[-483,1281.1,-483.5,1282.5]],
  [[-614.6,1494.1,-615.2,1495.7],[-599.9,1497.9,-600.5,1499.6]],
  [[-620,1513,-611,1510],[-621,1523,-601,1530],[-618,1529,-603,1532]],
  [[-560.2,1485.8,-554.6,1486.7],[-561.1,1469.6,-553.7,1470.6],[-555.6,1460.2,-551.6,1462.9]],
  [[-547.9,1435.9,-548.9,1439.7],[-538.4,1439.7,-539.4,1443.5],[-522.3,1445.4,-523.2,1448.2]],
];

// Cheung Shue Tan Road and the bend of its eastern branch. Orthophoto
// 7-NE-16B and LandsD imagery tiles 856919–25 / 457229–34 show cars
// using the two wider aprons, but no clear painted stalls. Follow the
// margins of the hardstanding up to the rendered pavement edges.
const villageAprons=[
  [[-410.4,1032.5,-410.4,1048.8],[-404.7,1032.9,-404.7,1049.5],
   [-401.3,1033.6,-401.3,1056],[-398.5,1033.6,-398.5,1057.97],
   [-393,1029.6,-393,1054.41],[-391,1034,-391,1053.07],
   [-388.5,1039.4,-388.5,1051.4],[-380.5,1039.4,-380.5,1046.07],[-379,1040,-379,1045.07]],
  [[-307,981.5,-311.4,987.6],[-304,985.74,-313.8,995.4],
   [-300.75,990.36,-311.4,1000.1],[-299.39,993.7,-308.2,1001.5]],
  [[-318,970.3,-315.8,975.8],[-309.7,964.7,-310.3,975.9],
   [-305.5,963.8,-307,977.7],[-302,967.3,-300,973],[-299,968,-297.6,971.2],[-290,968.9,-291,971.5]],
  [[-373,1034.1,-374.1,1040.4],[-366.7,1032.3,-367.7,1036.1],[-351,1024.7,-353.2,1026.4]],
];

const carPark=[
  [-524.7,1180.6],[-510,1177.9],[-510,1165],[-504,1161],[-499,1162],
  [-494,1168],[-476.5,1164.5],[-472,1197],[-483,1207],[-511,1209.9],
  [-526.7,1204],[-525,1190],
];
const outline=rows=>[...rows.map(p=>p.slice(0,2)),...rows.map(p=>p.slice(2)).reverse()];
const sites=[...yards,...villageAprons];

// Clearance over the ground and finish colour in each neighbourhood.
// The steep Tai Po Mei yards cross several terrain diagonals.
function yardFinish(i) {
  if (i>=yards.length) return [.12,0x998f82];
  if (i<4) return [.1,i===0 ? 0xb89b7f : 0xa89581];
  return [.2,0xb5aea1];
}

export const yardEdges=[carPark,...sites.map(outline)];

// Parking rows in the oblique grid of the one-way aisles. The aerial
// resolves the rows, but individual line spacings are approximate.
function bays(deck,level) {
  const at=(u,v)=>[-503.8+.982*u+.19*v,1179-.19*u+.982*v];
  function paint(x,z,w,h,tint) {
    deck.face([at(x,z),at(x+w,z),at(x+w,z+h),at(x,z+h)],level+.045,tint);
  }
  for (const [u,v,count] of [[-15.4,3.1,5],[-7.7,3.5,6],[3.1,3.5,6],[10.2,3.5,6],[22.6,1,7]]) {
    const depth=4.86;
    for (let i=0;i<=count;i++) paint(u,v+i*2.43,depth,.11,0xe3dfce);
    paint(u+(u===-7.7 || u===10.2 ? 0 : depth),v,.11,count*2.43,0xe3dfce);
  }
  for (const [u,v] of [[-9.4,3.2],[8.84,3.2]]) {
    const island=[at(u,v),at(u+1.3,v),at(u+1.3,v+15),at(u,v+15)];
    deck.sides(island,level-.02,level+.13,0xb8b3a4);
    deck.face(island,level+.13,0x7c8061);
  }
}

export function villageYards(site,grade,project,scale,surfaces) {
  const paved=batch(site,'village-yards');
  const trim=batch(site,'village-yard-edges');
  // A single concrete surface covers the parking aisles, including
  // the narrow asphalt kerbs used on the connecting streets.
  const level=5.77; // square at 5.40, aisle beds at 5.66, lips at 5.715
  paved.face(carPark,level,0x797b79);
  trim.sides(carPark,4.1,level,0x97917f);
  bays(trim,level);

  const mix=(a,b,t)=>a+(b-a)*t;
  const [ex,ez]=project(-361.9,1688.7);
  const crown=surfaces?.height(ex,ez,Infinity,'campus-roads')/scale;
  for (const [i,rows] of sites.entries()) {
    const [base,tint]=yardFinish(i);
    const columns=Math.max(...rows.map(([x,z,u,v])=>Math.ceil(Math.hypot(x-u,z-v)/1.6)));
    let last;
    for(let j=1;j<rows.length;j++) {
      const a=rows[j-1], b=rows[j];
      const count=Math.ceil(Math.max(...a.map((v,k)=>Math.abs(v-b[k])))/1.25);
      for(let k=j===1?0:1;k<=count;k++) {
        const [x,z,u,v]=a.map((n,l)=>mix(n,b[l],k/count));
        const row=[];
        for(let m=0;m<=columns;m++) {
          const e=mix(x,u,m/columns), s=mix(z,v,m/columns);
          let y=grade(e,s)+base;
          if (i===0 && Number.isFinite(crown)) {
            const d=(e+361.9)*.782-(s-1688.7)*.624;
            y=mix(crown-.02,y,Math.min(1,Math.max(0,d/7)));
          }
          row.push([e,s,y]);
          if (last && m) paved.face([last[m-1],last[m],row[m],row[m-1]],0,tint);
        }
        if (last) for (const m of [0,columns]) trim.panel(last[m],row[m],-1,0,0x948472);
        if (!last || (j===rows.length-1 && k===count)) {
          for(let m=1;m<=columns;m++) trim.panel(row[m-1],row[m],-1,0,0x948472);
        }
        last=row;
      }
    }
  }
  paved.finish();
  trim.finish();
  if (!surfaces) return;
  // Only the horizontal surfaces are walkable. Keep walls and paint
  // out of Ground view's height lookup, including the parking islands.
  const g=site.getObjectByName('village-yards').geometry;
  const position=g.attributes.position.clone();
  for(let i=0;i<position.count;i++) {
    const [x,z]=project(position.getX(i),position.getZ(i));
    position.setXYZ(i,x,scale*position.getY(i),z);
  }
  surfaces.add({attributes:{position},index:g.index},'path');
}
