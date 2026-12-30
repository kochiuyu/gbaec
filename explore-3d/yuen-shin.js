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
export const parkWays=new Set([...loops.keys(),1421,1483,1486,1487,1494,1497]);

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
      if(w>2) {
        // Centreline snapping on these wide flights otherwise puts
        // Ground view directly on the handrail.
        const mid=(u,v)=>u.map((x,k)=>(x+v[k])/2);
        const m=mid(l,r), end=mid(quad[2],quad[3]);
        index([l,m,end,quad[3]],true,!!steps);
        index([m,r,quad[2],end],true,!!steps);
      } else index(quad,true,!!steps);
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

export function riversideBank(deck,ring,river,level,index) {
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
  walk(deck,index,[[-2883.8,-1620.6,4.6],[-2880,-1612.58,4.06,5]],1.25);
  walk(deck,index,[[-2880,-1612.58,4.06],[-2878.63,-1610.05,3.49,4],
    [-2879.1,-1607.5,2.54,6],[-2880,-1605,level(-2880)],[-2880.2,-1604.35,level(-2880.2)]],1.19);
  // Continue around the inside of the north bend and cross to the park.
  walk(deck,index,[[-2770.4,-1601,4.47],[-2769.4,-1599.1,4.4],
    [-2774.8,-1589.18,4.24],[-2779.77,-1581.79,4.28]],1.18);
  walk(deck,index,[[-2774.8,-1589.18,4.24],[-2769.9,-1586.2,4.21]],1.16);
  // Link the bridge to the existing lower pavement beyond the trees on
  // the south bank. The steps must meet the balcony outside the railing.
  walk(deck,index,[[-2833,-1461.7,6.55],[-2827.7,-1462.3,6.51],[-2824.7,-1469.3,6.3]],1.16);
  walk(deck,index,[[-2824.7,-1469.3,6.3],[-2818.6,-1483.8,4.12,15]],1.16);
}

// The four successive flights share a landing with the spiral halfway up.
// Leave both landings open to crossing walkers and the arched entry clear.
const stair=[
  [-2962.5,-1697.4,4.12],[-2954,-1695.05,4.44],[-2948.06,-1693.1,6.32,12],
  [-2943.5,-1691.54,6.66],[-2938.55,-1689.84,8.59,12],[-2935.9,-1689.5,8.8],
  [-2932.72,-1687.88,9.03],[-2927.87,-1686.08,11.14,13],[-2924.27,-1684.79,11.49],
  [-2919.42,-1682.79,13.69,14],[-2917.84,-1682.15,13.82],
];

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

export function yuenShinPark(deck,beam,paths,index) {
  for(const [id,profile] of loops) {
    const line=paths[id][1].map(([x,z],i)=>[x,z,profile[i]]);
    walk(deck,index,line,1.14,id===1382 || id===1383 ? 0x91ad85 : sand);
  }
  walk(deck,index,stair,2.1);
  for(let i=1;i<stair.length;i++) {
    const a=stair[i-1], b=stair[i], count=b[3];
    if(!count) continue;
    for(const shift of [-2.09,0,2.09]) {
      const [p,q]=offset([a,b],shift);
      const at=(t,h)=>[p[0]+t*(q[0]-p[0]),a[2]+t*(b[2]-a[2])+h,p[1]+t*(q[1]-p[1])];
      if(shift) {
        // Step the masonry in short runs with level caps. Extend each
        // return down into the cut bank, including the two top flights.
        const [dx,dz]=[(q[1]-p[1])*.19/Math.hypot(q[0]-p[0],q[1]-p[1]),
          (p[0]-q[0])*.19/Math.hypot(q[0]-p[0],q[1]-p[1])];
        for(let j=0;j<count;j+=2) {
          const t=Math.min(j+2,count)/count;
          const [x,,z]=at(j/count,0), [e,y,s]=at(t,.34);
          const ring=[[x+dx,z+dz],[x-dx,z-dz],[e-dx,s-dz],[e+dx,s+dz]];
          deck.sides(ring,3.9,y,0xe2d5bb);
          deck.face(ring,y,chalk);
        }
      }
      beam(at(0,1.06),at(1,1.06),.073,steel);
      for(const t of [0,.33,.66,1]) beam(at(t,.03),at(t,1.06),.074,steel);
    }
    for(const shift of [-4.35,4.35]) palm(deck,beam,...offset([a,b],shift)[0],a[2]);
  }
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
    beam([x,13.81,z],[x,14.92,z],.068,steel);
    for(const y of [14.03,14.9]) beam([x,y,z],[e,y,s],.074,steel);
    for(let j=1;j<=4;j++) {
      const a=x+(e-x)*j/4, b=z+(s-z)*j/4;
      beam([a,14,b],[a,14.92,b],.043,steel);
    }
  }
  starLookout(deck,beam);
}
