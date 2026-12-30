/** Lam Tsuen River and Yuen Shin Park. All profiles use the same local
 * waterfront datum as the cycleway. Survey references in TOLO.md. */
import { offset, oval } from './ma-on-shan.js';
import { starLookout } from './star-lookout.js';

// Heights above the waterfront in decimetres, 4 m samples, NW first.
export const hillGrid=[
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,5,5,5,6,8,8,8,8,8,8,8,5,5,6,6,4,0,1,4,5,10,11,13,14,15,0,0],
  [0,0,0,0,4,8,10,11,14,15,15,16,18,20,19,16,14,10,8,5,5,1,0,0,4,10,10,11,13,0,0],
  [0,0,0,0,5,8,9,9,13,20,21,21,21,23,22,20,20,19,19,13,6,4,3,0,0,1,6,10,10,0,0],
  [0,0,0,1,7,7,7,9,12,14,17,18,21,23,22,20,20,19,18,17,17,9,4,3,0,0,0,5,10,0,0],
  [0,0,0,4,5,5,9,15,14,14,17,19,26,30,30,28,25,21,18,17,16,15,11,5,3,0,0,0,5,0,0],
  [0,0,0,5,1,1,9,20,20,19,23,27,34,40,41,39,35,31,27,21,16,14,14,14,5,3,0,0,0,0,0],
  [0,0,0,2,0,1,8,19,30,30,34,37,42,50,52,50,46,42,37,30,23,17,14,13,12,5,3,0,0,0,0],
  [0,0,0,0,0,0,11,22,32,41,44,47,52,56,57,59,56,52,46,39,33,25,17,12,12,13,5,1,0,0,0],
  [0,0,0,0,0,5,15,25,35,46,50,50,53,56,63,64,64,61,55,48,41,33,25,17,13,14,10,3,1,0,0],
  [0,0,0,0,1,2,12,23,34,42,49,50,57,65,72,75,74,71,64,57,49,41,33,24,16,14,15,8,3,0,0],
  [0,0,0,0,2,2,11,22,27,38,48,53,63,73,81,87,85,80,73,65,57,49,40,31,21,16,17,13,4,0,0],
  [0,0,0,1,2,6,14,24,26,37,48,54,64,75,87,96,95,89,81,73,65,56,47,37,26,17,17,19,8,0,0],
  [0,0,0,2,9,16,22,26,32,41,48,53,64,75,87,96,96,95,84,75,72,62,51,42,32,22,20,20,11,0,0],
  [0,0,1,1,13,21,30,37,41,45,52,59,68,78,88,96,96,96,85,78,77,67,57,47,37,26,20,21,15,0,0],
  [0,0,2,2,12,23,31,42,45,45,50,61,71,82,92,96,96,95,84,79,79,72,62,51,40,28,25,25,16,0,0],
  [0,0,2,3,9,19,30,40,45,44,46,57,67,77,87,93,95,92,84,81,81,74,64,53,42,31,27,27,16,0,0],
  [0,0,4,4,5,16,26,35,43,44,44,52,62,71,78,83,85,88,87,85,80,72,64,55,44,32,27,28,16,0,0],
  [0,0,7,5,5,11,19,27,34,41,45,47,55,62,69,72,74,77,75,74,70,66,59,52,42,33,31,30,16,0,0],
  [0,0,9,6,6,7,11,19,26,32,38,44,46,53,58,61,63,65,64,63,60,56,50,44,36,35,34,30,16,0,0],
  [0,0,9,10,7,8,9,10,16,22,28,34,40,44,48,50,53,54,53,52,49,45,41,38,36,36,36,29,16,0,0],
  [0,0,0,5,6,8,9,9,10,13,19,25,31,34,37,39,42,43,42,42,41,40,39,39,34,33,33,29,16,0,0],
  [0,0,0,0,0,5,10,10,10,10,10,15,21,23,26,28,31,33,36,38,40,41,40,40,34,29,29,26,16,0,0],
  [0,0,0,0,0,0,0,6,10,10,10,10,10,12,15,17,20,22,25,27,30,34,39,37,34,28,28,26,16,0,0],
  [0,0,0,0,0,0,0,0,1,6,10,10,10,9,9,8,9,11,14,16,19,24,29,32,30,25,25,26,16,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,6,10,9,8,8,7,7,6,6,9,14,18,21,25,23,24,24,16,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,3,5,9,7,7,6,5,5,6,11,13,16,17,20,23,14,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,4,5,6,5,6,6,9,13,16,17,21,20,16,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,5,5,5,4,14,16,18,18,19,15,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,4,3,9,11,14,14,16,13,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,10,11,9,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
];
const sand=0xe5d6bd, chalk=0xf7edd9, stone=0xb8af9d, steel=0x778991;

// Heights at the vertices of the existing paths. Preserve the flat
// lookout rim and interpolate through tree crowns along the spiral.
const loops=new Map([
  [1351,[4.12,4.19,4.5,4.78,4.9]],
  [1352,[4.12,4.22,4.41,4.8,5,5.2,5.5,5.7,6,6.4,6.6,6.3,6,5.7,5.5,5.7,6,6.3,7,7.4,7.8,7.9]],
  [1359,[4.9,5.2,5.3,4.8,4.9]],
  [1382,[7.9,8.2,8.4,8.5,8.7,8.7,8.8,8.7,8.8,8.8]],
  [1383,[8.8,9.3,9.9,10.2,10.9,11.3,11.5,11.7,12.2,12.4,13,13.72,13.82]],
  [1444,[7.9,7.2,6.8,6.3,6,4.9]],
  [1445,[4.9,4.6]],
]);
// 1483, 1487, 1494 and 1497 now form one continuous sidewalk on the
// east side of the cycle deck. 1486 branches off to the south steps.
export const parkWays=new Set([...loops.keys(),1349,1421,1483,1486,1487,1494,1497]);

// One cross-section for both rendering and collision. A flight uses
// horizontal treads with solid risers. Sloping paths use linked quads.
function walk(deck,index,line,w,colour=sand) {
  const left=offset(line,w), right=offset(line,-w);
  for(let i=1;i<line.length;i++) {
    const [,,a]=line[i-1], [,,b]=line[i];
    const at=(side,t,h)=>[...side[i-1].map((x,j)=>x+(side[i][j]-x)*t),h];
    const steps=line[i][3], n=steps||1;
    for(let j=1;j<=n;j++) {
      const h=a+(b-a)*j/n, prev=a+(b-a)*(j-1)/n;
      const l=at(left,(j-1)/n,steps?h:prev), r=at(right,(j-1)/n,steps?h:prev);
      const quad=[l,r,at(right,j/n,h),at(left,j/n,h)];
      index(quad,true,!!steps);
      deck.face(quad,0,steps && j%2?chalk:colour);
      if(steps) deck.panel(l,r,prev-h,0,stone);
      const low=Math.min(3.9,h-.2)-Math.max(prev,h);
      deck.panel(l,quad[3],low,0,stone);
      deck.panel(r,quad[2],low,0,stone);
    }
  }
}

// Make room for the pedestrian half of the lower riverside passage.
// Shift only the existing matched cut edges, never the shoreline.
const southEdge=[[-2916,-1617.2],[-2888.4,-1605.7],[-2880.9,-1602.5],[-2876,-1601],
  [-2873.3,-1600.1],[-2859.9,-1596],[-2832.4,-1588.3],[-2822,-1585.3],
  [-2812,-1583.3],[-2800,-1581],[-2798.6,-1580.7],[-2792.9,-1579.8],[-2783.5,-1578.2],[-2781.4,-1577.8]];
export function riverEdge(x,z,h) {
  if(southEdge.some(([e,s])=>e===x && s===z)) return [x,h,z+1.67];
  if(x===-2879.1 && z===-1607.5 && h===4) return [x,2.39,z];
  return [x,h,z];
}

// Yuen Shin Park Staircase (160006127), west of the road underpass.
// The two flights have a level return in the side rails. The river
// parapet hides the lowest nosing, so ten lower risers is an estimate.
function westGardenSteps(deck,river,level,index,beam,guard) {
  const path=[[-2954.2,-1662.2,4.9],[-2955.61,-1661.67,4.99],
    [-2963.37,-1658.76,6.9],
    [-2967.04,-1657.53,5.65,10],[-2968.87,-1656.92,5.65],
    [-2972.54,-1655.69,4.4,10],[-2975.84,-1655.08,4.35],
    [-2976.98,-1653.38,4.35]];
  walk(deck,index,path,1.14);
  for(const side of [-1,1]) {
    const rim=r=>offset(path,side*r).map(([x,z],i)=>[x,z,path[i][2]]);
    const inner=rim(1.14), outer=rim(1.35), hand=rim(1.05);
    // The mapped stairs are cut into a slope. Taper both cheeks down
    // to the coarse park terrain without raising the adjacent paths.
    const verge=offset(path,side*5.3).map(p=>[...p,3.94]);
    for(let i=2;i<=5;i++) {
      deck.face([inner[i-1],inner[i],verge[i],verge[i-1]],0,0x659952);
    }
    for(let i=3;i<=5;i++) {
      const panel=[inner[i-1],outer[i-1],outer[i],inner[i]];
      deck.sides(panel,-.18,.79,chalk);
      deck.face(panel,.79,chalk);
      rail(beam,guard,hand[i-1],hand[i],.065,0x687274);
    }
  }
  // Cross on the existing cycle surface (160007100), then turn onto
  // the waterside footway (160006331). Keep the cycle markings exposed.
  const j=river.findIndex(([x])=>x===-2880);
  const shelf=offset(river.slice(j-2,j+2),-2.74);
  // Follow the surveyed bank until the walkway narrows into the cut.
  const bank=[[-2981.3,-1649.26],[-2973.76,-1644.59],[-2957.68,-1635.72],
    [-2941.61,-1627.32],[-2933.8,-1623.35],shelf[1],[-2915,-1616.68],shelf[2]]
    .map(([x,z])=>[x,z,level(x,z)+.04]);
  // The cycle centreline and the survey points diverge by up to 4.5 m.
  // Match the inner edge to the painted lane, including at each bend.
  const track=offset(river.slice(j-4,j+2),-1.61);
  const match=(i,t)=>track[i].map((v,k)=>v+t*(track[i+1][k]-v));
  const paving=[match(0,.93),match(1,.276),track[2],match(2,.432),
    match(2,.652),track[3],match(3,.14),track[4]]
    .map(([x,z])=>[x,z,level(x,z)+.01]);
  const edge=r=>offset(bank,r).map(([x,z],i)=>[x,z,bank[i][2]]);
  const kerb=edge(-.98), cap=edge(-1.23);
  for(let i=1;i<bank.length;i++) {
    const tile=[paving[i-1],paving[i],kerb[i],kerb[i-1]];
    deck.face(tile,0,sand);
    index(tile,true);
    deck.panel(paving[i-1],paving[i],-.08,0,stone);
    const wall=[kerb[i-1],kerb[i],cap[i],cap[i-1]];
    deck.sides(wall,-.5,.7,stone);
    deck.face(wall,.7,chalk);
    guard(kerb[i-1],kerb[i]);
  }
}

export function riversideBank(deck,ring,river,level,index,beam,guard) {
  // Open the north wall at the foot of the staircase. Leave the sloping
  // verge behind it intact. Only the southern edge needs a wider shelf.
  const wall=ring.map(([x,z])=>{
    const [e,h,s]=riverEdge(x,z,4);
    return [e,s,h+.04];
  });
  for(let j=1;j<wall.length;j++) {
    const a=wall[j-1], b=wall[j];
    if(a[2]<3 || b[2]<3) {
      // Match the intermediate terrain vertices on the sloping rim.
      // Stop either side of the entrance instead of spanning the steps.
      const lo=a[2]<3?a:b, hi=lo===a?b:a;
      const mid=hi[0]<lo[0]?[-2897,-1615,4.04]:[-2866.8,-1603.7,4.04];
      const mouth=lo.map((v,k)=>v+(mid[k]-v)*1.32/Math.hypot(mid[0]-lo[0],mid[1]-lo[1]));
      deck.panel(hi,mid,-2.48,0,stone);
      deck.panel(mid,mouth,-2.48,0,stone);
      continue;
    }
    deck.panel(a,b,-2.48,0,stone);
  }
  const start=river.findIndex(([x])=>x===-2880);
  const shelf=offset(river.slice(start-1,-1),-2.74).slice(1,-2);
  const riverside=shelf.map(([x,z])=>[x,z,level(x,z)+.04]);
  riverside.push([-2779.77,-1581.79,4.28]);
  // Miter the bottom turn together so there is no hairline crack
  // between the foot of the descent and the riverside pavement.
  walk(deck,index,[[-2880,-1605,level(-2880)],...riverside],.98);
  westGardenSteps(deck,river,level,index,beam,guard);
  // The two breaks in slope are above the bend (160006413).
  // The bend itself is a footway into crossing 160007094.
  const descent=[[-2883.8,-1620.6,4.6],[-2883.28,-1619.5,4.57],
    [-2882.1,-1617,3.73,6],[-2881.27,-1615.25,3.69],[-2880,-1612.58,2.85,6],
    [-2878.63,-1610.05,2.67],[-2879.1,-1607.5,2.54],
    [-2880,-1605,level(-2880)],[-2880.2,-1604.35,level(-2880.2)]];
  walk(deck,index,descent,1.19);
  bankRails(beam,guard,descent,1.05,6);
  // Continue around the inside of the north bend and cross to the park.
  walk(deck,index,[[-2770.4,-1601,4.47],[-2769.4,-1599.1,4.4],
    [-2774.8,-1589.18,4.24],[-2779.77,-1581.79,4.28]],1.18);
  walk(deck,index,[[-2774.8,-1589.18,4.24],[-2769.9,-1586.2,4.21]],1.16);
  // Link the bridge to the existing lower pavement beyond the trees on
  // the south bank. The steps must meet the balcony outside the railing.
  const south=[[-2833,-1461.7,6.55],[-2831.5,-1461.89,6.54],[-2827.65,-1462.39,6.51],
    [-2824.8,-1469.27,6.16],[-2822.18,-1475.64,5.14,7],
    [-2821.8,-1476.55,5.1],[-2819.18,-1482.92,4.12,7],[-2818.6,-1483.8,4.12]];
  walk(deck,index,south,1.02);
  bankRails(beam,guard,south.slice(1),.93,5);
  beam([-2825.7,3.96,-1476.2],[-2825.7,8.33,-1476.2],.12,steel);
  beam([-2825.7,8.33,-1476.2],[-2825.1,8.33,-1476],.28,chalk);
}

function rail(beam,guard,a,b,width=.06,colour=steel) {
  guard(a,b);
  const at=(t,h)=>[a[0]+t*(b[0]-a[0]),a[2]+t*(b[2]-a[2])+h,a[1]+t*(b[1]-a[1])];
  beam(at(0,1.04),at(1,1.04),width,colour);
  const count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/1.65);
  for(let i=0;i<=count;i++) beam(at(i/count,-.14),at(i/count,1.04),width,colour);
}

function bankRails(beam,guard,line,r=1.05,end=line.length-1) {
  for(const side of [-1,1]) {
    const edge=offset(line,side*r).map(([x,z],i)=>[x,z,line[i][2]]);
    for(let i=1;i<=end;i++) rail(beam,guard,edge[i-1],edge[i]);
  }
}

// East, south, tread level, risers, half width, bow of the nosing.
// Four groups of seven below the spiral crossing, including the
// flared flight. Above it, fit the partially obscured groups to the
// pedestrian route and the surveyed crest. See TOLO.md.
const crossing=[-2935.9,-1689.5,8.8,0,2.95];
const stair=[
  [-2962.5,-1697.4,4.12,0,3.8],[-2960.9,-1696.96,4.12,0,3.8],
  [-2960.36,-1696.81,4.24,1,3.8],[-2958.1,-1696.18,4.24,0,3.8,.36],
  [-2954.86,-1695.29,5.33,7,2.25,.18],[-2953.25,-1694.8,5.33,0,2.1],
  [-2949.8,-1693.67,6.42,7,2.1],[-2948.06,-1693.1,6.42,0,2.1],
  [-2945.07,-1692.08,7.51,7,2.1],[-2943.5,-1691.54,7.51,0,2.1],
  [-2938.55,-1689.84,8.6,7,2.1],crossing,[-2932.72,-1687.88,9.03,0,2.1],
  [-2930.54,-1687.07,10.2,7,2.1],[-2929.51,-1686.69,10.2,0,2.1],
  [-2927.3,-1685.88,11.36,7,2.1],[-2925.05,-1685.07,11.36,0,2.1],
  [-2922.76,-1684.17,12.52,7,2.1],[-2921.72,-1683.74,12.52,0,2.1],
  [-2919.42,-1682.79,13.69,7,2.1],[-2917.84,-1682.15,13.82,0,2.1],
];

function mainStairs(deck,beam,index,guard) {
  const silver=0xbcc6c6, dark=0x5f625a;
  const normals=offset(stair,1).map(([x,z],i)=>[x-stair[i][0],z-stair[i][1]]);
  function point(i,u) {
    const [x,z,h,,w,bow=0]=stair[i], [nx,nz]=normals[i];
    const inset=bow*(1-u*u);
    return [x+nx*w*u+nz*inset,z+nz*w*u-nx*inset,h];
  }
  for(let i=1;i<stair.length;i++) {
    const a=stair[i-1], b=stair[i], n=b[3]||1;
    const at=(t,u,h)=>{
      const p=point(i-1,u),q=point(i,u);
      return [p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]),h??(a[2]+t*(b[2]-a[2]))];
    };
    const segments=a[5]||b[5] ? 10 : 2;
    for(let j=0;j<n;j++) {
      const t=j/n, v=(j+1)/n, base=at(t,0)[2], h=at(v,0)[2];
      for(let k=0;k<segments;k++) {
        const u=2*k/segments-1, w=2*(k+1)/segments-1;
        const front=b[3]?h:base, l=at(t,u,front), r=at(t,w,front);
        const tile=[l,r,at(v,w),at(v,u)];
        deck.face(tile,0,i===1?0x60b59d:j%2?0xe6dbc3:0xede3ce);
        // Snap to either half of the stair, clear of the divider.
        index(tile,true,!!b[3]);
        if(b[3]) {
          deck.panel(l,r,base-h,0,stone);
          if(i>=6 && w<=0) deck.face([l,r,at(t+.14/n,w,h),at(t+.14/n,u,h)],.009,0xdca03b);
        }
        if(k===0) deck.panel(l,tile[3],3.85-h,0,stone);
        if(k===segments-1) deck.panel(r,tile[2],3.85-h,0,stone);
      }
    }
    // Short contrasting ribs on the two stone landings follow the
    // curve of the next riser. They sit flush with the walking surface.
    if(i===3 || i===5) {
      for(let j=0;j<64;j++) {
        const t=.88, u=(j-32)/35;
        deck.face([at(t,u),at(t,u+.012),at(.98,u+.012),at(.98,u)],.012,0x918672);
      }
    }
    if(i===1 || a===crossing || b===crossing || i===stair.length-1) continue;
    // A single spine carries both handholds. The rails return across
    // the ends, leaving the apron and spiral crossing open to both lanes.
    if(i>=4) {
      const t0=i===4?1/n:0, start=at(t0,0), end=at(1,0);
      const tube=(t,side,y)=>{
        const [x,z,h]=at(t,0);
        const [nx,nz]=normals[i-1].map((v,j)=>v+t*(normals[i][j]-v));
        return [x+.085*nx*side,h+y,z+.085*nz*side];
      };
      guard(start,end,.255);
      for(const side of [-1,1]) beam(tube(t0,side,1.06),tube(1,side,1.06),.055,silver);
      const spacing=Math.ceil(Math.hypot(end[0]-start[0],end[1]-start[1])/1.85);
      const last=stair[i+1]===crossing || i===stair.length-2;
      for(let j=0;j<spacing+(last?1:0);j++) {
        const t=t0+(1-t0)*j/spacing;
        beam(tube(t,0,0),tube(t,0,1.06),.073,silver);
        beam(tube(t,-1,1.06),tube(t,1,1.06),.055,silver);
      }
    }
    for(const side of [-1,1]) {
      // Ivory cheeks step down with the flights. Both sides return
      // across the intermediate landings, clear of the garden junction.
      // Path 1352 crosses the north corner of the apron. Set back
      // both the wall and its collision edge beyond the diagonal walk.
      if(side===1 && i===2) continue;
      const start=side===1 && i===3 ? .7 : 0;
      const count=Math.ceil(n/2);
      for(let j=0;j<count;j++) {
        const t=start+(1-start)*j/count, v=start+(1-start)*(j+1)/count, h=at(v,side)[2]+(i<5?.68:.36);
        const ring=[at(t,side*.96),at(t,side*1.1),at(v,side*1.1),at(v,side*.96)].map(p=>p.slice(0,2));
        deck.sides(ring,3.87,h,chalk);
        deck.face(ring,h,0xf2edd9);
        beam([ring[0][0],h+.01,ring[0][1]],[ring[1][0],h+.01,ring[1][1]],.036,dark);
      }
      if(i>=4) rail(beam,guard,at(0,side*.93),at(1,side*.93),.066,silver);
      else guard(at(start,side*.96),at(1,side*.96));
      if(i===6 || i===10 || i===13 || i===17) palm(deck,beam,...offset([a,b],side*4.35)[0],a[2]);
    }
  }
}

function palm(deck,beam,x,z,h) {
  const top=h+9.8+.8*Math.sin(x*4);
  beam([x,3.9,z],[x,top,z],.34,0x998269);
  beam([x,top-1.45,z],[x,top+.15,z],.44,0x688446);
  for(let k=0;k<11;k++) {
    const a=k*2.4+z, u=Math.cos(a), v=Math.sin(a), len=k%2?2.75:2.18;
    const point=(s,t,y)=>[x+u*s-v*t,z+v*s+u*t,top+y];
    const p=point(0,0,0), mid=point(len*.53,0,k%2?.56:1.12), end=point(len,0,k%2?-.9:.32);
    for(const side of [-1,1]) {
      const edge=point(len*.53,.44*side,mid[2]-top-.26);
      const tint=side===1 ? 0x487139 : 0x628c41;
      deck.face([p,mid,edge],0,tint);
      deck.face([mid,end,edge],0,tint);
    }
  }
}

export function yuenShinPark(deck,beam,paths,index,guard) {
  for(const [id,profile] of loops) {
    const line=paths[id][1].map(([x,z],i)=>[x,z,profile[i]]);
    walk(deck,index,line,1.14,id===1382 || id===1383 ? 0x91ad85 : sand);
  }
  mainStairs(deck,beam,index,guard);
  const centre=[-2909.8,-1679.6], rim=oval(...centre,9.76,9.76);
  deck.face(rim,13.82,0xe7dfd1);
  deck.sides(rim,10,13.82,stone);
  for(let i=0;i<rim.length;i++) {
    const a=rim[i], b=rim[(i+1)%rim.length];
    index([centre,a,b,centre].map(p=>[...p,13.82]),false);
  }
  // Leave the spiral approach and the two sides of the main stair open.
  for(let i=0;i<rim.length;i++) {
    const deg=(i+.5)*360/rim.length;
    if((deg>52 && deg<98) || (deg>177 && deg<215)) continue;
    const [x,z]=rim[i], [e,s]=rim[(i+1)%rim.length];
    guard([x,z,13.82],[e,s,13.82]);
    beam([x,13.81,z],[x,14.92,z],.068,steel);
    for(const y of [14.03,14.9]) beam([x,y,z],[e,y,s],.074,steel);
    for(let j=1;j<=4;j++) {
      const a=x+(e-x)*j/4, b=z+(s-z)*j/4;
      beam([a,14,b],[a,14.92,b],.043,steel);
    }
  }
  starLookout(deck,beam);
}
