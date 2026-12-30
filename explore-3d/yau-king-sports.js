// EdUHK Pak Shek Kok Sports Centre, east of Yau King Lane.
// OSM 157735352, 174307348–358 and 1058569057–59. Lands Department
// 7-NE-16B, HK Map Service imagery and 3D Visualisation Map tile 16B-3.
// These are private playing surfaces. None is indexed as a public walk.
import { rectangle, oval } from './ma-on-shan.js';

const white=0xf4f1db, red=0xa55246, slate=0x667e7e, concrete=0xb9b5a7;
const box=(x,z,w,d)=>rectangle(x,z,w,d,0);
const courts=[
  // Fence quadrilaterals clockwise from the northwest corner.
  [[-490.2,620.6],[-472,620.9],[-472.6,658.9],[-490.8,658.6]],
  [[-468.1,648],[-435.8,648.5],[-436.4,686.5],[-468.8,686]],
  [[-449.9,686.3],[-417.5,686.8],[-418.1,723.4],[-450.5,722.8]]
];
const pitch=[[-432.6,638],[-334.3,583.8],[-301.2,643.2],[-399.5,697.4]];
const mix=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
const surface=([a,b,c,d])=>(u,v)=>mix(mix(a,b,u),mix(d,c,u),v);

// Replace the generic canopy on the playing fields, leaving the narrow
// wooded strips beside the railway and on the outside of the road.
export function inSportsGround(x,z) {
  if (x < -512 || x > -294 || z<439 || z>730) return false;
  if (z<621 && x < -366) return true;
  if (x < -413 && (z<663 || x > -474 && (z<690 || x > -456))) return true;
  const u=.876*(x+432.6)-.483*(z-638), v=.483*(x+432.6)+.876*(z-638);
  return u>=-5 && u<=117 && v>=-5 && v<=73;
}

// The inside and outside edges of each lane share the straightaways.
// Circular ends avoid stretching the end markings into an ellipse.
function circuit(radius) {
  const edge=[];
  for (let end=0;end<2;end++) for (let i=0;i<=24;i++) {
    const a=Math.PI*(end+i/24);
    edge.push([-440.2+radius*Math.cos(a),(end ? 490.2 : 574.6)+radius*Math.sin(a)]);
  }
  return edge;
}

function grandstand(deck,beam,slab,y) {
  // BIT00 B38614323330106012 rises from 6.1 to 21.1 mPD. Texture
  // sheets 27, 37, 39 and 70 show the coral canopy, pale green rows
  // with stair breaks and the cream lower storey. Seats are schematic.
  const block=(x,z,w,d,b,t,top,side=top)=>slab(deck,box(x,z,w,d),y+b,y+t,top,side);
  block(-499,530.3,15,82.1,-1,3.6,concrete,white);
  block(-499,481.2,15.2,15.9,-1,4.1,0x8f9590,white);
  block(-495,582,7.2,21.2,-1,3.4,concrete,white);
  block(-500.5,615.3,6.9,5.8,-1,3.8,0x818e86,white);
  for (let i=0;i<9;i++) {
    const z=498+8.25*i;
    block(-491.49,z,.3,3.8,.85,2.8,i%2 ? 0x679794 : 0x455b61);
    block(-506.49,z,.28,4.5,1,2.65,0x698c89);
    block(-504.8,z,.49,.49,3.6,14.6,white);
    beam([-505,14.35+y,z],[-492,14.35+y,z],.27,white);
    beam([-505,12.55+y,z],[-494,14.35+y,z],.19,slate);
  }
  for (let j=0;j<12;j++) {
    const x=-492.1-.95*j, h=3.6+.43*j;
    block(x,530.8,.96,69,3.59,h+.32,concrete,white);
    for (let k=0;k<4;k++) block(x,506.05+16.5*k,.7,14.9,h+.32,h+.65,0x99d7c4,0x75b8af);
  }
  block(-499,530.7,16,68.4,14.52,14.91,0xd47869,0xb85950);
  for (let i=0;i<9;i++) {
    const z=498+8.25*i;
    beam([-504,14.96+y,z+1.2],[-500.3,14.96+y,z-.95],.13,0x9d4d46);
    beam([-500.3,14.96+y,z-.95],[-493,14.96+y,z+1.2],.13,0x9d4d46);
  }
}

export function yauKingSports(deck,{beam,slab,strip,harbourHeight,sportsEquipment,plants}) {
  const paint=(line,y,w=.14)=>strip(deck,line,-w/2,w/2,()=>y+.028,white);
  const stadium=4.36;
  slab(deck,circuit(46.4),-.7,stadium,red,concrete);
  for (let i=0;i<=8;i++) {
    const r=36.5+1.22*i;
    deck.face(circuit(r+.062),stadium+.021,white,[circuit(r-.062)]);
  }
  // Extension for the sprint lanes and field events east of the oval.
  slab(deck,box(-384.2,537.8,18.7,104),-.6,stadium-.025,red,concrete);
  for (const z of [506,574]) deck.face(box(-380.7,z,6.8,10),stadium+.01,0x819691);
  for (const z of [490.2,574.6]) paint([[-403.6,z],[-394,z]],stadium);
  grandstand(deck,beam,slab,stadium);

  function football(ring,y,colour) {
    slab(deck,ring,-.6,y,colour,0x9c9b84);
    const at=surface(ring);
    const length=Math.hypot(ring[1][0]-ring[0][0],ring[1][1]-ring[0][1]);
    const width=Math.hypot(ring[3][0]-ring[0][0],ring[3][1]-ring[0][1]);
    const line=(u,v,s,t)=>paint([at(u,v),at(s,t)],y);
    for (const i of [.04,.96]) {
      line(.04,i,.96,i);
      line(i,.04,i,.96);
      const sign=i<.5 ? 1 : -1;
      for (const [depth,span] of [[16.5,20.16],[5.5,9.16]]) {
        const j=i+sign*depth/length, v=.5-span/width;
        paint([at(i,v),at(j,v),at(j,1-v),at(i,1-v)],y);
      }
      const p=(v,h,rear=0)=>{
        const [x,z]=at(i-sign*rear/length,.5+v/width);
        return [x,y+h,z];
      };
      for (const v of [-3.66,3.66]) {
        beam(p(v,0),p(v,2.44),.13,white);
        beam(p(v,2.44),p(v,0,1.65),.09,white);
      }
      beam(p(-3.66,2.44),p(3.66,2.44),.13,white);
    }
    line(.5,.04,.5,.96);
    const circle=oval(...at(.5,.5),9.15,9.15,0,28);
    paint([...circle,circle[0]],y);
  }
  football([[-473.3,480.3],[-473.3,584.6],[-407.1,584.5],[-407.1,480.3]],stadium+.04,0x819157);
  football(pitch,3.74,0x688b58);

  for (const [i,ring] of courts.entries()) {
    // Three stepped terraces hold a single court and two pairs.
    const y=[3.94,3.25,1.89][i];
    slab(deck,ring,-.7,y,0xb97359,concrete);
    for (const [x,z] of ring) beam([x,y,z],[x,y+3.42,z],.13,slate);
    for (let k=0;k<4;k++) {
      const a=ring[k], b=ring[(k+1)%4];
      for (let j=1;j<5;j++) {
        const [x,z]=mix(a,b,j/5);
        beam([x,y,z],[x,y+3.42,z],.085,slate);
      }
      for (const h of [1.2,3.4]) beam([a[0],y+h,a[1]],[b[0],y+h,b[1]],.092,slate);
    }
    const court=surface(ring);
    for (const mid of i ? [.282,.718] : [.5]) {
      const at=(u,v)=>court(mid+(v-.5)*(i ? .344 : .612),.5+(u-.5)*(i===2 ? .658 : .634));
      deck.face([at(0,0),at(1,0),at(1,1),at(0,1)],y+.01,0x537e61);
      const line=(u,v,s,t)=>paint([at(u,v),at(s,t)],y,.095);
      for (const k of [0,1]) {
        line(k,0,k,1);
        line(0,k,1,k);
      }
      for (const v of [.125,.875]) line(0,v,1,v);
      for (const u of [.231,.769]) line(u,.125,u,.875);
      line(.231,.5,.769,.5);
      sportsEquipment(deck,beam,'tennis',at,y);
    }
  }
  // Four stadium floodlights and the three visible around the lower pitch.
  const lights=[[-487,457,stadium],[-387,479,stadium],[-390,601,stadium],
    [-485,598,stadium],[-447,633,3.74],[-288,638,3.74],[-406,713,3.74]];
  for (const [x,z,y] of lights) {
    beam([x,-.2,z],[x,y+21,z],.46,slate);
    for (const h of [20.4,21.3]) beam([x-1.65,y+h,z],[x+1.65,y+h,z],.76,white,.48);
  }

  const rows=[
    [[-511,468],[-516,542],[-513,585],[-495,629]],
    [[-408,449],[-389,474],[-376,485],[-365,523],[-365,554],[-348,579]],
    [[-493,658],[-478,675],[-467,695],[-456,712]],
    [[-409,713],[-365,689],[-306,656]]
  ];
  for (const row of rows) for (let k=1;k<row.length;k++) {
    const a=row[k-1], b=row[k], n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/7);
    for (let j=0;j<n;j++) {
      const [x,z]=mix(a,b,j/n), r=3.5+.4*((j+k)%4), y=harbourHeight(x,z)+r*1.57;
      if (lights.some(([a,b])=>Math.hypot(x-a,z-b)<r+.45)) continue;
      beam([x,-.32,z],[x,y,z],.38,0x79513a);
      plants.push([x,y,z,r,r*.9,[0x376b46,0x567b48,0x48733c][j%3]]);
    }
  }
}
