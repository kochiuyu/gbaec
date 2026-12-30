// Lake Egret, Tai Po Kau. Lands Department aerial imagery (z19,
// 428441–447 / 228596–601), OSM 157735360, 157735347 and 448480833.
// 2024 and earlier lake views show the white arcades, red tile roofs
// and western gazebo. Moorings and the number of craft vary over time.
import { rectangle, oval } from './ma-on-shan.js';

const ivory=0xfff6e0, trim=0xe6dac3, stone=0xc7b997, timber=0xae8359, dark=0x493d36;
const water=4.21;
const point=([x,z],y)=>({x,y,z});
const gap=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]);

// The lower openings are deep loggias. Set the glazing behind the pale
// piers and turn each arch soffit back to its own wall, even on the drum.
function arcade(deck,p,q,n,base,top,depth=.28) {
  const dx=q[0]-p[0], dz=q[1]-p[1], length=gap(p,q);
  const at=(u,v)=>[p[0]+(dx*u-dz*v)/length,p[1]+(dz*u+dx*v)/length];
  const pitch=length/n, r=Math.min(pitch*(depth>.5 ? .42 : .31),(top-base)*.41);
  const spring=top-.33-r, back=depth>.4 ? .31 : .055, glass=depth>.5?0x353338:0x586871;
  deck.panel(at(0,back),at(length,back),base,top,glass);
  for(let i=0;i<n;i++) {
    const m=(i+.5)*pitch;
    for(const s of [-1,1]) {
      const foot=at(m+s*r,depth), end=at(m+s*pitch*.5,depth);
      deck.panel(end,foot,base,top,ivory);
      deck.panel(foot,at(m+s*r,back),base,spring,trim);
      if((i===0&&s<0) || (i===n-1&&s>0)) deck.panel(end,at(m+s*pitch*.5,0),base,top,ivory);
    }
    for(let j=0;j<8;j++) {
      const a=Math.PI*j/8,b=Math.PI*(j+1)/8;
      const l=m+r*Math.cos(a),h=m+r*Math.cos(b);
      const y=spring+r*Math.sin(a),z=spring+r*Math.sin(b);
      const left=point(at(l,depth),y),right=point(at(h,depth),z);
      deck.quad(left,right,point(at(h,depth),top),point(at(l,depth),top),ivory);
      deck.quad(left,right,point(at(h,back),z),point(at(l,back),y),stone);
    }
    deck.panel(at(m-.045,back+.035),at(m+.045,back+.035),base,spring,0x302c2a);
    deck.panel(at(m-r,back+.035),at(m+r,back+.035),spring,spring+.085,0x302c2a);
  }
  deck.face([at(0,0),at(length,0),at(length,depth),at(0,depth)],top,ivory);
  deck.face([at(0,0),at(length,0),at(length,depth),at(0,depth)],base,trim);
}

function pavilion(deck,ring,box,slab) {
  const [outline,wing]=ring;
  // LandsD Buildings 301478 (Lake House) and 59892 (Nature Centre).
  // The half-metre CEDD 2020 surface (7NW15D, 7NE11C) resolves two
  // different radii: the arcade projects 4.2 m beyond the upper wall.
  const yaw=.25, at=(u,v)=>[-1631+u*Math.cos(yaw)-v*Math.sin(yaw),
    -107.25+u*Math.sin(yaw)+v*Math.cos(yaw)];
  const arc=Array.from({length:17},(_,i)=>{
    const a=(i+2)*Math.PI/20;
    return at(27.5+13.7*Math.cos(a),4.2-13.7*Math.sin(a));
  });
  const east=at(72.9,0);
  const hall=[...outline.slice(3,6),[-1622.8,-79.48],...outline.slice(6,11),east,...arc,outline[2]];
  // The Lake House base is 3.3 mPD on local 4 m ground. Use the
  // distinct laser levels above the LandsD record's single 14.3 m top.
  const gallery=10.3+.7, terrace=14.7+.7;
  slab(deck,hall,3.55,6.14,stone);
  slab(deck,hall,6.14,gallery,trim,ivory);
  function loggia(p,q,n) {
    arcade(deck,p,q,n,6.14,gallery,.79);
    deck.panel(p,q,gallery,gallery+.84,0x91a9ac);
    deck.panel(p,q,gallery+.84,gallery+.94,ivory);
  }
  loggia(east,arc[0],7);
  for(let i=0;i<16;i+=2) loggia(arc[i],arc[i+2],1);
  loggia(arc[16],outline[2],1);
  loggia(outline[2],outline[3],2);
  // The upper drum follows the unsimplified survey curve. The green
  // roof stops short of the lower terrace at the east end.
  const drum=[outline[12],[-1596,-95.78],[-1596.2,-97.48],[-1596.6,-99.18],
    [-1597.3,-100.68],[-1598.3,-102.08],[-1599.5,-103.28],[-1601,-104.28],
    [-1602.5,-104.98],[-1604.2,-105.38],[-1605.9,-105.48],[-1607.5,-105.28],
    [-1609.1,-104.78],[-1610.6,-103.98],[-1611.9,-102.98],[-1613,-101.78],
    [-1613.9,-100.38],outline[0]];
  const back=[at(.38,9.8),at(.38,22.3),at(54.7,22.3),at(54.7,13.8),
    at(63.6,13.8),at(63.6,4.2),at(54,4.2),at(54,5.9),at(46,5.9),at(46,4.2),drum[0]];
  const upper=[...back.slice(0,-1),...drum,at(9.8,4.2),at(9.8,9.8)];
  slab(deck,upper,gallery,terrace,0x798557,ivory);
  deck.sides(upper,terrace,terrace+.45,ivory);
  for(let i=1;i<back.length;i++) {
    const a=back[i-1],b=back[i];
    if(gap(a,b)>2) arcade(deck,a,b,Math.round(gap(a,b)/2.9),11.93,14.64);
  }
  arcade(deck,drum.at(-1),at(9.8,4.2),3,11.93,14.64);
  for(let i=0;i<16;i+=2) arcade(deck,drum[i],drum[i===14?17:i+2],1,11.93,14.64,.46);
  function roof(u,v,w,d,base,peak) {
    const r=rectangle(...at(u,v),w,d,yaw);
    deck.sides(r,base-.24,base,ivory);
    deck.face(r,base-.24,trim);
    const end=Math.max(.04,(w-d)*.5), l=at(u-end,v), t=at(u+end,v);
    for (const i of [0,2]) {
      const a=i ? t:l, b=i ? l:t;
      deck.quad(point(r[i],base),point(r[i+1],base),point(b,peak),point(a,peak),
        i?0xb45237:0xc7664a);
      deck.slope(r[i+1],r[(i+2)%4],b,base,peak,0x9d432e);
    }
  }
  // Paired upper openings, then the three bays of the roof lantern.
  const eave=19.2+.7;
  box(...at(4.9,4.9),9.8,9.8,gallery,eave,ivory,yaw);
  for (const [p,q] of [[[9.8,0],[0,0]],[[0,0],[0,9.8]],[[9.8,9.8],[9.8,0]]]) {
    arcade(deck,at(...p),at(...q),2,11.25,15.33,.54);
    arcade(deck,at(...p),at(...q),3,15.61,19.59,.47);
  }
  roof(4.9,4.9,10.85,10.85,eave,21.8+.7);
  box(...at(27.7,25.1),18.3,8.2,gallery,20.05,ivory,yaw);
  // The white hall above the rotunda has a recessed row of windows,
  // projecting cornice and pale square piers visible from the lake.
  for(const u of [19,22.5,26,29.5,33,36.5]) {
    box(...at(u,20.91),.36,.39,terrace,19.84,trim,yaw);
    if(u<36) {
      deck.panel(at(u+.24,20.96),at(u+3.26,20.96),15.93,18.14,0x607277);
      deck.panel(at(u+1.69,20.9),at(u+1.81,20.9),15.93,18.14,ivory);
    }
  }
  box(...at(27.7,20.77),18.85,.57,18.21,18.4,trim,yaw);
  box(...at(27.7,20.77),18.85,.57,19.5,19.76,ivory,yaw);
  roof(27.7,25.1,19.6,9.15,20.05,21.9+.7);
  // Higher service bays break the flat rear edge of the terrace.
  for(const [u,w,top] of [[5.8,5.4,18.2],[13.8,5.5,18.3],[53,3.5,17.4]]) {
    box(...at(u,19.9),w,3.25,terrace,top,trim,yaw);
    box(...at(u,19.9),w+.2,3.45,top,top+.16,ivory,yaw);
  }
  // The low connecting gallery follows the water side of both wings.
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const link=[mix(wing[3],wing[4],.43),wing[3],mix(outline[3],outline[4],.19),outline[3]];
  slab(deck,link,3.84,6.14,stone);
  slab(deck,link,6.14,gallery,0x788255,0x627379);
  const front=t=>mix(link[3],link[0],t).map((v,j)=>j?v-.075:v);
  for(let i=1;i<6;i++) {
    deck.panel(front(i/6),front(i/6+.024),6.14,gallery,ivory);
  }
  const walls=[hall,link,wing];
  slab(deck,wing,3.58,11,0x788255,ivory);
  deck.sides(wing,11,11.32,ivory);
  for(let i=0;i<wing.length;i++) {
    const a=wing[i],b=wing[(i+1)%wing.length],n=Math.round(gap(a,b)/3.35);
    if(n) arcade(deck,a,b,n,5.1,10.21);
  }
  // The two small buildings between the boat jetty and the upper pond
  // are LandsD 184460 and 184676. Both begin at 3.2 mPD in the survey.
  for(const [shed,top] of [
    [[[-1463.4,-101.08],[-1465.8,-93.58],[-1468.1,-94.28],[-1465.7,-101.78]],9.3],
    [[[-1466.6,-102.28],[-1469.2,-94.78],[-1474.6,-96.28],[-1472,-104.08]],10.2],
  ]) {
    slab(deck,shed,3.78,top-.34,stone,0xcab89b);
    slab(deck,shed,top-.34,top,0xafa69b,trim);
    walls.push(shed);
    const [a,b]=shed;
    deck.panel([a[0]+.06,a[1]],[b[0]+.06,b[1]],5.5,top-1.18,0x4a5558);
  }
  return walls;
}

export function northPond(deck,{pond,height,slab,beam,strip},ring,buildings) {
  const box=(x,z,w,d,b,t,c,yaw=0)=>slab(deck,rectangle(x,z,w,d,yaw),b,t,c);
  const bar=([x,z],[u,v],a,b,w,paint)=>beam([x,a,z],[u,b,v],w,paint);
  const walk=(a,b,width,y,c)=>box((a[0]+b[0])/2,(a[1]+b[1])/2,gap(a,b),width,
    y-.37,y,c,Math.atan2(b[1]-a[1],b[0]-a[0]));
  // Keep the surveyed rock bank on the east. The simplified lake mask
  // extends onto land behind the floating sheds and over the shallows.
  const edge=[...ring.slice(0,13),[-1526,-116],[-1510,-118],[-1496,-116],
    [-1485,-120],[-1479,-128],[-1457,-137],[-1448,-149],[-1444,-164],
    [-1437,-182],[-1431,-190],[-1457,-217],...ring.slice(34)];
  pond(edge,water,'egret');
  const reedPool=[[-1511,-61.6],[-1494,-84],[-1484,-93],[-1463,-82],
    [-1465,-76],[-1459,-66],[-1461,-55],[-1482,-61],[-1503,-62]];
  // The smaller, higher basin sits on the uphill side of the path.
  // Bed its sides in the relief and keep its surface level.
  deck.sides(reedPool,3.68,5.64,0x756d50);
  pond(reedPool,5.64,'reeds');
  strip(deck,[...reedPool,reedPool[0]],-1.42,.86,()=>5.75,0x88904a);
  for (const side of [edge.slice(5,13),edge.slice(13,20),edge.slice(23,31)]) {
    strip(deck,side,-1.8,1.1,(x,z)=>Math.max(height(x,z)+.11,4.32),0xa39376);
  }
  const walls=pavilion(deck,buildings,box,slab);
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
  return walls;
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
  // Fill the wooded flanks visible in the orthophoto. Keep the open
  // eastern lawn and boat approaches clear. Crown sizes are estimates.
  for(const [x,z,r] of [
    [-1686,-270,6.1],[-1555,-91,4.6],[-1420,-162,5.5],[-1523,-102,5.5],
    [-1674,-249,3.9],[-1700,-99,5.8],[-1415,-146,5],[-1691,-80,3.8],
    [-1677,-263,6.1],[-1525,-60,4.6],[-1688,-98,5.2],[-1456,-108,6.1],
    [-1414,-135,3.7],[-1432,-212,4.1],[-1617,-55,3.8],[-1651,-62,5.4],
    [-1456,-91,3.7],[-1695,-211,3.5],[-1503,-108,5.7],[-1697,-109,4.1],
    [-1426,-149,5.3],[-1518,-110,3.7],[-1510,-85,5.2],[-1437,-134,3.9],
    [-1446,-104,4.1],[-1580,-56,4],[-1517,-89,3.6],[-1668,-265,3.9],
    [-1697,-121,4.5],[-1532,-102,3.6],[-1704,-152,4.6],[-1499,-91,5],
    [-1701,-191,4.6],[-1444,-113,4],[-1513,-97,4.7],[-1413,-155,3.6],
    [-1685,-223,4.1],[-1541,-99,3.8],[-1559,-70,4.7],[-1491,-109,4.7],
    [-1683,-235,5.8],[-1494,-98,4.3],[-1529,-69,4.9],
  ]) {
    const y=height(x,z), top=y+r*(1.39+.26*Math.sin(z));
    beam([x,y-.45,z],[x,top,z],.37,0x59432d);
    plants.push([x,top,z,r,r*.88,leaves[Math.abs(x)%5]],
      [x+r*.36,top-r*.58,z+r*.27,r*.62,r*.66,leaves[Math.abs(z)%5]]);
  }
  // Mixed low cover along the shaded western inlet, thinning into
  // rough grass under the southern arcade. Leave the landing open.
  for(const [a,b,n] of [[[-1655,-251],[-1667,-194],21],
    [[-1673,-167],[-1683,-145],9],[[-1659,-124],[-1628,-110],12],
    [[-1592,-105],[-1562,-97],12],[[-1490,-115],[-1466,-129],10]]) {
    for(let j=0;j<n;j++) {
      const t=(j+.5)/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t+.64*Math.sin(j*3.54);
      const r=1.9+.49*Math.cos(x-z);
      plants.push([x,height(x,z)+.51,z,r,r*.49,[0x627636,0x798a48,0x486530][j%3]]);
    }
  }
}
