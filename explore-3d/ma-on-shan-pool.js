// LCSD Ma On Shan Swimming Pool. All dimensions are metres in the town
// survey frame. The spectator roof runs parallel to the competition pool.
import { CatmullRomCurve3, Vector3 } from 'three';

export const poolTown=new Set([261,296,333,443,555]);
export const poolShore=44;
const ivory=0xf1ebdc, plaster=0xd6ccc1, stone=0xb4b3ac, tile=0xb28b81;
const blue=0x186294, sea=0x4199b0, glass=0x375464, trim=0x7e9398;
const yellow=0xe8bb52, green=0x449f80, red=0xc14656, water=0x39bce5;
const axis=Math.PI/6;

// The ticket plaza is outside the paid enclosure. The walk ends short
// of the turnstiles. No public connection through the changing rooms.
export const poolWalks=[
  [[2643.6,972],[2612.6,954.2],[2609.2,958.8],[2605.9,961.6],[2602.1,963.5],
   [2598,964.5],[2593.7,964.4],[2589.5,963.4],[2587.7,962.45]],
  [[2587.7,962.45],[2596.4,947.38]],
];
export const enclosure=[
  [2661,910.7],[2643.8,940.3],[2648.8,956.2],[2641.6,968.7],[2611.6,951.3],
  [2585.6,936.2],[2565.6,924.6],[2567.5,921.4],[2540.7,905.5],[2537.3,916],
  [2532.2,918.4],[2512,908.5],[2500.6,907.9],[2495.6,902.7],[2496.2,896.3],
  [2491.7,894],[2484.5,906.6],[2462.4,894.1],[2471.1,878.9],[2457.6,871.4],
  [2484.1,831.8],[2597.2,812.3],[2612.6,833],[2626.1,868],[2631.8,877.2],
  [2639.6,884.8],[2660.8,896],[2663.4,903.3],
];
function frame(x,z,yaw) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return (u,v)=>[x+u*c-v*s,z+u*s+v*c];
}

function kit({deck,oval,rectangle}) {
  function slab(r,low,high,c,cap=c) {
    deck.sides(r,low,high,c);
    deck.face(r,high,cap);
  }
  const box=(x,z,w,d,y,h,c,yaw=0)=>slab(rectangle(x,z,w,d,yaw),y,y+h,c);
  const post=(x,z,r,y,h,c)=>slab(oval(x,z,r,r,0,8),y,y+h,c);
  function canopy(x,z,r,y,c,n=8) {
    const ring=oval(x,z,r,r,0,n);
    ring.forEach((p,i)=>deck.slope(p,ring[(i+1)%n],[x,z],y,y+r*.37,i%2 ? c : ivory));
  }
  return {deck,oval,rectangle,slab,box,post,canopy};
}

function spectatorStand({deck,slab,box,post,oval},roof) {
  const at=frame(2598.5,943.7,axis);
  const bay=(u,v,w,d,lo,hi,c)=>box(...at(u,v),w,d,lo,hi-lo,c,axis);
  // Concrete rake, five seat blocks and aisles below a yellow canopy.
  bay(0,-7.2,67.7,14.05,4,7.93,plaster);
  bay(0,-1.2,67.65,2.1,7.93,14.6,tile);
  bay(0,-1.2,67.7,2.18,14.6,16.8,stone);
  for (let i=0;i<10;i++) {
    const v=-12.85+1.02*i, y=8.12+i*.48;
    bay(0,v,67.4,1.02,7.92,y,stone);
    for (let k=-2;k<=2;k++) {
      const c=[0x915868,0x578f71,blue][2-Math.abs(k)];
      bay(k*13.24,v,11.96,.52,y,y+.33,c);
      bay(k*13.24,v+.21,11.96,.12,y+.33,y+.67,c);
    }
  }
  for (let i=-5;i<=5;i++) {
    const u=i*6.46;
    post(...at(u,-.52),.34,4.3,16.32,blue);
    post(...at(u,-.52),.19,20.62,.95,blue);
    bay(u,-7.8,.22,14.2,17.8,17.99,ivory);
    deck.panel(at(u,-.55),[...at(u,-12.9),-2.75],20.51,20.6,trim);
    if (Math.abs(i)%2===0) bay(u,-14.41,1.4,.32,17.8,18.22,glass);
  }
  slab(roof,17.22,17.8,blue,0xf1ce70);
  // Glass blocks and ticket windows behind the curved blue and gold roof.
  bay(0,.05,16,.45,4.42,7.56,glass);
  bay(0,.28,19,.34,7.56,8.48,tile);
  for (const sign of [-1,1]) {
    bay(10.25*sign,.11,4.2,.5,4.42,7.55,0x9fbabb);
    for(let i=0;i<10;i++) bay(sign*(8.22+i*.44),.38,.055,.045,4.43,7.54,ivory);
    for(let i=0;i<7;i++) bay(10.25*sign,.38,4.2,.05,4.82+i*.42,4.87+i*.42,ivory);
    for(let i=0;i<5;i++) {
      bay(sign*(2+i*1.04),.36,.13,.22,4.42,7.56,plaster);
      bay(sign*(2+i*1.04),1,.38,1.62,4.42,5.32,trim);
    }
  }
  const arc=Array.from({length:33},(_,i)=>at(15*Math.cos(Math.PI*i/32),15*Math.sin(Math.PI*i/32)));
  deck.face(arc,8.58,0x7dbfc8);
  deck.face(arc,8.47,0x82c6d4);
  for(let i=1;i<arc.length;i++) {
    deck.panel(arc[i-1],arc[i],8.28,8.8,yellow);
    if(i%2===0) deck.panel(at(0,0),arc[i],8.21,8.48,blue);
  }
  for(const u of [-10,-5.4,5.4,10]) {
    const v=Math.sqrt(218-u*u);
    post(...at(u,v),.2,4.35,4.07,sea);
    bay(u,v/2,.17,v,8.06,8.25,blue);
  }
  deck.face(oval(2598.5,943.7,21,21),4.38,plaster);
}

function basins({deck,rectangle,post,box,canopy,oval}) {
  // The long dark stripes are lane guides on the pool floor.
  function basin(x,z,w,d,yaw,n) {
    const at=frame(x,z,yaw);
    const tile=(u,v,l,t,h,c)=>deck.face(rectangle(...at(u,v),l,t,yaw),h,c);
    tile(0,0,w+1.6,d+1.6,4.47,ivory);
    tile(0,0,w+.64,d+.64,4.5,0x42616c);
    tile(0,0,w,d,4.53,water);
    for(let i=0;i<n;i++) {
      const v=d*((i+.5)/n-.5);
      tile(0,v,w-2.4,.24,4.555,blue);
      for(const dir of [-1,1]) {
        tile((w/2-1.2)*dir,v,.24,1.4,4.555,blue);
        if(w===50) box(...at(dir*25.56,v),.65,.74,4.47,.49,ivory,yaw);
      }
    }
  }
  basin(2617.35,911.8,50,25,.52,8);
  basin(2589.2,847.7,20,12,-.261,0);
  basin(2593.7,863.9,20,12,-.261,0);
  const play=[
    [2551.7,891.1],[2556.2,889.9],[2559.6,891.3],[2561.5,891.1],[2564.7,889.2],
    [2565.8,887.7],[2562.2,860.5],[2559.2,861.2],[2556,860],[2554.2,860.1],
    [2553.8,857.6],[2552.7,855.3],[2551.1,853.4],[2548.9,852],[2546.5,851.2],
    [2544,851.1],[2541.5,851.6],[2539.3,852.9],[2537.5,854.6],[2536.2,856.8],
    [2535.5,859.2],[2535.5,861.8],[2536.3,864.2],[2533.8,866],[2533.2,867.3],
    [2530.4,867.7],[2527.7,868.8],[2525.6,870.2],[2523.9,872.1],[2522.6,874.2],
    [2521.8,876.6],[2521.5,879.7],[2522.1,882.7],[2523.2,885.2],[2524.9,887.3],
    [2526.8,888.9],[2529.1,890.1],[2531.6,890.8],[2534.2,890.9],[2536.7,890.4],
    [2539.4,892.6],[2541.2,892.6],[2544.1,894.9],[2546,895.3],[2549.6,894.1],
  ];
  deck.face(play,4.5,0x66cce5);
  for(let i=0;i<play.length;i++) deck.panel(play[i],play[(i+1)%play.length],4.34,4.62,ivory);
  deck.face(oval(2544.8,860.4,8.75,8.75),4.54,water);
  basin(2570.86,872.36,25,11,1.313,4);
  for(const [x,z,r] of [[2543,877,1.5],[2548,884,2],[2556,872,1.6],[2545,865,.82]]) {
    post(x,z,.18,4.5,2.34,green);
    canopy(x,z,r,6.84,yellow);
  }
  for(const [x,z] of [[2617,892],[2607,923],[2575,852],[2581,870],[2576,888]]) {
    post(x,z,.1,4.38,2.95,blue);
    canopy(x,z,1.54,7.33,red);
  }
}

// Open flumes with supported bends. Heights between the shared launch
// platform and outlets are interpolated from the overview photograph.
function slides({deck,post,box}) {
  function trough(points,tint,count,posts) {
    const path=new CatmullRomCurve3(points.map(([e,s,h])=>new Vector3(e,h,s)));
    // Space columns around the lower flumes where the upper pair crosses.
    let last;
    for(let i=0;i<=count;i++) {
      const a=path.getPointAt(i/count), tangent=path.getTangentAt(i/count);
      const yaw=Math.atan2(tangent.z,tangent.x), at=frame(a.x,a.z,yaw);
      const section=Array.from({length:7},(_,j)=>{
        const phi=(j-3)*Math.PI/6, [x,z]=at(0,.85*Math.sin(phi));
        return {x,z,y:a.y+.85*(1-Math.cos(phi))};
      });
      if(last) for(let j=1;j<section.length;j++) {
        deck.quad(last[j-1],last[j],section[j],section[j-1],tint);
      }
      if(posts.includes(i)) {
        post(a.x,a.z,.17,4.3,a.y-4.33,ivory);
        box(a.x,a.z,.24,1.42,a.y-.25,.27,stone,yaw);
      }
      last=section;
    }
  }
  for(const x of [2506,2512]) for(const z of [865,871]) post(x,z,.26,4.3,8.55,ivory);
  for(const h of [8.55,12.85]) box(2509,868,7,7,h-.32,.32,stone);
  // Two landings on the inside of the return stair.
  for(let i=0;i<4;i++) {
    const y=4.42+2.1*i, x=2503.2+(i%2)*1.44, d=i%2?-1:1;
    deck.face([[x-.7,868-2*d],[x+.7,868-2*d],[x+.7,868+2*d,2.1],
      [x-.7,868+2*d,2.1]],y,plaster);
    box(2504,868+2.65*d,3,1.3,y+1.92,.18,stone);
  }
  trough([[2509,864.5,12.86],[2514,859,11.9],[2512,851,11],[2515,848,10.5],
    [2519,850,10.02],[2522,863,9.25],[2519,866,7.7],[2514,868,6.7],
    [2515,873,5.9],[2524,876,4.8]],blue,54,[5,10,15,20,25,28,34,40,45]);
  trough([[2511,871.5,12.86],[2519,880,11.9],[2521,875,10.92],[2516,873,10.32],
    [2510,882,9.36],[2512,889,8.25],[2520,891,7.2],[2526,887,4.76]],yellow,49,[6,13,22,28,34,40,45]);
  trough([[2507.7,871.5,8.55],[2510,876,7.95],[2518,881,6.8],[2526,883,4.74]],red,20,[5,10,15]);
  trough([[2512.5,867.4,8.55],[2517.5,862.8,7.32],[2522,861.2,6.52],[2526,863,5.96],[2530,869,4.77]],green,20,[5,10,15]);
}

function poolside({deck,post,box,slab,oval,canopy},town) {
  for(const id of [261,296,443]) {
    const [h,r]=town[id];
    slab(r,4,4+h,plaster,ivory);
    deck.sides(r,4+h,4.31+h,trim);
  }
  // Circular pavilion next to the teaching pools and the parasol court.
  const pavilion=town[333][1];
  slab(pavilion,4,7.3,glass,ivory);
  for(const [x,z] of pavilion) post(x,z,.16,4.31,6.55,ivory);
  canopy(2571,832,6.2,10.68,0x85ad9c);
  for(const x of [2549,2556,2563]) for(const z of [824,831]) {
    post(x,z,.11,4.34,2.45,trim);
    canopy(x,z,2.6,6.79,0xd78c9d);
    post(x,z,.97,5.05,.1,ivory);
  }
  // Triangular shade at the diving end of the grandstand.
  const shade=[[2541,905],[2559,900],[2571,912]];
  for(const p of shade) post(...p,.26,4.34,6.6,trim);
  slab(shade,10.55,10.98,green,stone);
  box(2565,905.94,12,.38,7.18,3.38,glass,.79);
  for(const [x,z] of [[2574,901],[2594,882],[2622,894],[2646,905],[2635,943],
                      [2501,897],[2536,840],[2564,845],[2609,860],[2584,890]]) {
    post(x,z,.108,4.3,10.5,trim);
    box(x,z,1.65,.56,14.62,.55,glass,axis);
  }
}

export function swimmingComplex(api,shore,town) {
  const pieces=kit(api);
  pieces.slab(enclosure,4.02,4.34,stone,0xe2d4bc);
  spectatorStand(pieces,shore[poolShore][1]);
  basins(pieces);
  slides(pieces);
  poolside(pieces,town);
}
