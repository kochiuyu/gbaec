// Lake Egret, Tai Po Kau. Lands Department aerial imagery (z19,
// 428441–447 / 228596–601), OSM 157735360, 157735347 and 448480833.
// 2024 and earlier lake views show the white arcades, red tile roofs
// and western gazebo. Moorings and the number of craft vary over time.
import { rectangle, oval } from './ma-on-shan.js';

const ivory=0xfff6e0, trim=0xe6dac3, stone=0xc7b997, timber=0xae8359, dark=0x493d36;
const water=4.21;
const point=([x,z],y)=>({x,y,z});
const gap=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]);

// A dark arch against the pale piers. Project each curved head on its
// own wall, including the angled returns of the central rotunda.
function arcade(deck,p,q,n,base,span,rise,tint) {
  const dx=q[0]-p[0], dz=q[1]-p[1], length=gap(p,q);
  const at=u=>[p[0]+(dx*u-dz*.066)/length,p[1]+(dz*u+dx*.066)/length];
  const r=Math.min(length/n*.415,span*.5);
  for(let i=0;i<n;i++) {
    const mid=(i+.5)*length/n, spring=base+rise-r;
    deck.panel(at(mid-r),at(mid+r),base,spring,tint);
    for(let j=0;j<8;j++) {
      const a=Math.PI*j/8,b=Math.PI*(j+1)/8;
      if (j===0 || j===7) {
        const l=at(mid+r*Math.cos(a)), h=at(mid+r*Math.cos(b));
        deck.slope(l,h,j===0?h:l,spring,spring+r*Math.sin(Math.PI/8),tint);
        continue;
      }
      deck.quad(point(at(mid+r*Math.cos(a)),spring+r*Math.sin(a)),
        point(at(mid+r*Math.cos(b)),spring+r*Math.sin(b)),
        point(at(mid+r*Math.cos(b)),spring),point(at(mid+r*Math.cos(a)),spring),tint);
    }
  }
}

function pavilion(deck,ring,box,slab) {
  const [hall,wing]=ring;
  slab(deck,hall,3.55,5.22,stone,stone);
  slab(deck,hall,5.22,10.74,trim,ivory);
  slab(deck,hall,10.74,11.05,ivory);
  // Lower loggia faces the water. Survey rings run counterclockwise
  // in the east/south plane, so the outer normal points to the left.
  for (const i of [0,2,11,12,13,14,15]) {
    const a=hall[i], b=hall[(i+1)%hall.length];
    arcade(deck,a,b,Math.round(gap(a,b)/4.65),5.52,3.9,4.42,0x343338);
  }
  const yaw=.25, at=(u,v)=>[-1631+u*Math.cos(yaw)-v*Math.sin(yaw),
    -107.25+u*Math.sin(yaw)+v*Math.cos(yaw)];
  // Set the upper storey behind the balcony at the water's edge.
  const upper=[[9.48,8.5],[9.48,19],[71.2,19],[71.2,8.5],[36.9,8.5],
    [36.9,4.3],[34.3,-1.9],[28.2,-4.8],[19.6,-.4],[18.2,4.4],[18.2,8.5]]
    .map(([u,v])=>at(u,v));
  slab(deck,upper,11.05,14.8,0xc6bfae,ivory);
  deck.sides(upper,14.66,15.12,ivory);
  for (let i=0;i<upper.length;i++) {
    const a=upper[i],b=upper[(i+1)%upper.length];
    const n=Math.round(gap(a,b)/3.2);
    if(n) arcade(deck,a,b,n,11.35,1.6,2.52,0x495661);
  }
  function roof(u,v,w,d,base,h) {
    const r=rectangle(...at(u,v),w,d,yaw);
    deck.sides(r,base-.24,base,ivory);
    const end=Math.max(.04,(w-d)*.5), l=at(u-end,v), t=at(u+end,v);
    for (const i of [0,2]) {
      const a=i ? t:l, b=i ? l:t;
      deck.quad(point(r[i],base),point(r[i+1],base),point(b,base+h),point(a,base+h),
        i?0xb45237:0xc7664a);
      deck.slope(r[i+1],r[(i+2)%4],b,base,base+h,0x9d432e);
    }
  }
  // Low balustrade and handrail at the terrace edge.
  for(const i of [0,11,12,13,14,15]) {
    const a=hall[i], b=hall[(i+1)%hall.length];
    deck.panel(a,b,11.05,11.83,0x9caeb4);
    deck.panel(a,b,11.83,11.98,ivory);
  }
  box(...at(4.9,4.9),9.8,9.8,10.96,15.7,ivory,yaw);
  for (const [p,q] of [[[9.8,0],[0,0]],[[0,0],[0,9.8]],[[9.8,9.8],[9.8,0]]]) {
    arcade(deck,at(...p),at(...q),3,11.36,2.12,3.48,0x455057);
  }
  roof(4.9,4.9,10.7,10.7,15.75,2.36);
  box(...at(27.7,22.7),18.3,12.2,10.94,14.5,ivory,yaw);
  roof(27.7,22.7,19.8,13.1,14.61,2.7);
  // Short glazed link between the two surveyed footprints.
  const link=[at(-16,6.5),at(.25,6.5),at(.25,11.25),at(-16,11.25)];
  slab(deck,link,3.8,9.75,0xaeb59e,0x667577);
  deck.sides(link,9.44,9.97,ivory);
  for(const j of [-15,-12,-9,-6,-3]) {
    deck.panel(at(j,6.45),at(j+.44,6.45),4.3,9.53,ivory);
  }
  slab(deck,wing,3.58,10.75,0xc6bdaa,ivory);
  deck.sides(wing,10.64,11.01,ivory);
  for(let i=0;i<wing.length;i++) {
    const a=wing[i], b=wing[(i+1)%wing.length], n=Math.round(gap(a,b)/3.35);
    if (n) arcade(deck,a,b,n,5.1,2.56,4.87,0x57676a);
  }
}

export function northPond(deck,{height,slab,beam,strip},ring,buildings) {
  const box=(x,z,w,d,b,t,c,yaw=0)=>slab(deck,rectangle(x,z,w,d,yaw),b,t,c);
  const bar=([x,z],[u,v],a,b,w,paint)=>beam([x,a,z],[u,b,v],w,paint);
  const walk=(a,b,width,y,c)=>box((a[0]+b[0])/2,(a[1]+b[1])/2,gap(a,b),width,
    y-.37,y,c,Math.atan2(b[1]-a[1],b[0]-a[0]));
  // Keep the surveyed rock bank on the east. The simplified lake mask
  // extends onto land behind the floating sheds and over the shallows.
  const edge=[...ring.slice(0,13),[-1526,-116],[-1510,-118],[-1496,-116],
    [-1485,-120],[-1479,-128],[-1457,-137],[-1448,-149],[-1444,-164],
    [-1437,-182],[-1431,-190],[-1457,-217],...ring.slice(34)];
  deck.face(edge,water,0x306b65);
  const reedPool=[[-1511,-61.6],[-1494,-84],[-1484,-93],[-1463,-82],
    [-1465,-76],[-1459,-66],[-1461,-55],[-1482,-61],[-1503,-62]];
  // The smaller, higher basin sits on the uphill side of the path.
  // Bed its sides in the relief and keep its surface level.
  slab(deck,reedPool,3.68,5.64,0x386b5e,0x756d50);
  strip(deck,[...reedPool,reedPool[0]],-1.42,.86,()=>5.75,0x88904a);
  for (const side of [edge.slice(5,13),edge.slice(13,20),edge.slice(23,31)]) {
    strip(deck,side,-1.8,1.1,(x,z)=>Math.max(height(x,z)+.11,4.32),0xa39376);
  }
  pavilion(deck,buildings,box,slab);
  // A timber pontoon at the end of the mapped pier and the adjacent
  // narrow boat jetty. These lakeside facilities have no public walk index.
  const a=[-1541.2,-108.4], b=[-1556.9,-134.4], c=[-1567,-150.7];
  walk(a,b,3.9,4.88,timber);
  walk(b,c,9.35,4.88,timber);
  for(const [p,q] of [[a,b],[b,c]]) {
    const w=q===b?1.85:4.56;
    for(const d of [-w,w]) {
      const post=t=>[p[0]+t*(q[0]-p[0])+d*.866,p[1]+t*(q[1]-p[1])-d*.5];
      for(let i=0;i<=4;i++) bar(post(i/4),post(i/4),3.68,5.4,.28,dark);
      bar(post(0),post(1),5.42,5.42,.13,trim);
    }
  }
  walk([-1512.7,-116],[-1511,-150],3.17,4.72,ivory);
  for (let i=0;i<8;i++) {
    const x=-1512.5+(i%2?4.1:-3.1)+i*.13,z=-119.6-i*3.21;
    const hull=oval(x,z,2.29,1.12,i%2?.22:-.48,10);
    deck.sides(hull,4.13,4.77,[0xad6346,0x568299,0x577464][i%3]);
    deck.face(hull,4.77,ivory);
    deck.face(oval(x,z,1.15,.58,i%2?.22:-.48,8),4.85,0x688084);
  }
  // Two pale rows and a gangway at the railway end of the lake.
  walk([-1478,-222],[-1465,-206],1.32,4.72,trim);
  for (const [x,z,len] of [[-1445,-204,45],[-1451,-201,35]]) {
    const angle=.83;
    box(x,z,len,4.4,4.13,4.85,stone,angle);
    box(x,z,len,4.5,6.85,7.2,ivory,angle);
    for(let j=0;j<=8;j++) for(const d of [-1,1]) {
      const p=[x+Math.cos(angle)*len*(j/8-.5)-d*1.35,z+Math.sin(angle)*len*(j/8-.5)+d*1.26];
      bar(p,p,4.8,6.86,.18,stone);
    }
  }
  // West-side landing and its white pyramidal roof.
  const hut=[-1669,-174];
  walk([-1682,-170],hut,2.5,4.76,timber);
  box(...hut,8.1,6.6,3.7,4.82,stone,.48);
  const rim=rectangle(...hut,8.7,7.5,.48);
  rim.forEach((p,i)=>{
    bar(p,p,3.68,7.86,.32,ivory);
    deck.slope(p,rim[(i+1)%4],hut,7.84,10.36,i%2?ivory:trim);
  });
  // Pair of pale tents and the curving retaining wall below the arcade.
  for(const [x,z] of [[-1525,-97],[-1518,-96]]) {
    const tent=rectangle(x,z,6.4,6.4,.35);
    const h=height(x,z);
    tent.forEach((p,i)=>{
      bar(p,p,h-.33,h+2.8,.14,ivory);
      deck.slope(p,tent[(i+1)%4],[x,z],h+2.75,h+5.46,i%2?ivory:trim);
    });
  }
  const wall=[[-1667,-131],[-1620,-112],[-1606,-115],[-1597,-114],
    [-1585,-105],[-1569,-99],[-1559,-99]];
  for (let i=1;i<wall.length;i++) {
    deck.panel(wall[i-1],wall[i],3.85,5.05,stone);
    bar(wall[i-1],wall[i],5.07,5.07,.36,ivory);
  }
}

export function northPondPlanting(plants,height,beam) {
  const leaves=[0x456d3d,0x467643,0x315d40,0x63833f,0x365b38];
  // Place the shorter frontage trees separately to preserve the two
  // access ramps and the open view toward the centre of the building.
  function row(path,radius,stone=false) {
    for(let i=1;i<path.length;i++) {
      const a=path[i-1], b=path[i], count=Math.ceil(gap(a,b)/(radius*1.51));
      for(let j=0;j<count;j++) {
        const t=(j+.5)/count;
        const x=a[0]+(b[0]-a[0])*t, z=a[1]+(b[1]-a[1])*t;
        const r=radius*(1+.19*Math.sin(3*x+1.4*z));
        const y=height(x,z);
        if(stone) {
          plants.push([x,Math.max(4.19,y+.09),z,r,.53*r,[0x837565,0x958878,0xb1a38d][j%3]]);
        } else {
          const top=y+1.46*r;
          beam([x,y-.45,z],[x,top,z],.29,0x644c37);
          plants.push([x,top,z,r,r*.88,leaves[(i+j)%5]]);
        }
      }
    }
  }
  row([[-1663,-131],[-1624,-114]],1.7,true);
  row([[-1579,-247],[-1553,-235],[-1510,-217],[-1496,-215]],1.35,true);
  row([[-1526,-116],[-1519,-117]],1.15,true);
  row([[-1484,-121],[-1477,-128],[-1459,-136]],1.36,true);
  row([[-1647,-278],[-1641,-270],[-1619,-273]],5.3);
  row([[-1641,-270],[-1653,-239],[-1660,-207],[-1667,-185]],3.72);
  row([[-1678,-161],[-1680,-140],[-1671,-127]],4.67);
  row([[-1683,-207],[-1692,-187],[-1704,-161]],4.35);
  row([[-1672,-128],[-1663,-134]],3.31);
  row([[-1651,-117],[-1626,-109]],2.11);
  row([[-1594,-107],[-1576,-97],[-1561,-94]],2.07);
  row([[-1674,-94],[-1684,-111],[-1687,-122]],3.14);
  row([[-1449,-130],[-1438,-157],[-1425,-180],[-1416,-204]],5.82);
  row([[-1450,-79],[-1436,-106],[-1422,-133]],6.11);
  row([[-1569,-251],[-1523,-231],[-1490,-222]],4.35);
  row([[-1544,-91],[-1550,-71],[-1538,-62]],5.81);
  row([[-1535,-94],[-1528,-78],[-1512,-70]],4.41);
  row([[-1486,-113],[-1471,-125],[-1458,-129]],4.33);
}
