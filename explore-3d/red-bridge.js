// Hung Kiu Lane and the Red Bridge Bungalows. Coordinates in survey metres.
// Levels are mPD on LandsD 7-NE-22C, tied to the model at Tai Po Road.
// The west end of Lai Ping blends back into the existing upper hillside.
import { paveSlab } from './campus-asphalt.js';

const scale = .55;
const datum = 31.5 - 7.85 / scale;
const y = h => (h - datum) * scale;
const clamp = t => Math.max(0, Math.min(1, t));
const mix = (a,b,t) => a + (b-a)*clamp(t);

// Keep the mapped bends and fork (OSM 157658087 and 1361374672). The
// driveway ends in the lower motor court, just north of the garden wing.
// The span is east of the old centreline. Both wheel tracks need a
// level landing across the turn onto the bridge and the south branch.
const fork = [470.1,2695.6,28.9];
const HUNG_KIU = [
  [438.1,2763.1,40.5], [438.1,2756,39.3], [438.35,2744,37.75],
  [438.65,2731,36.4], [438.5,2721,35.1],
  [438.1,2713,34.53], [437.9,2706,34.53], [439.2,2703.2,34.15],
  [442,2701.5,33.55], [453,2699.1,31.05], [459,2697.8,29.9],
  [463.4,2696.8,29.13], [465.6,2696.45,28.9], [468.1,2696,28.9],
  fork, [470.3,2692,28.9], [470.4,2683,28.9], [471.3,2679.4,28.9],
  [473.6,2677.1,28.97], [476.9,2675.7,29], [484.6,2673.7,29.1],
  [490.1,2674,29.2], [496.9,2675.6,29.6], [508,2680.1,29.8],
  [522.9,2687.2,30.3], [541.9,2696.1,31.4], [549.9,2697.7,31.5],
  [553.9,2697.3,31.5], [561.2,2696.6,31.5],
];
const BUNGALOW_DRIVE = [
  fork, [470.8,2700.6,28.9], [474.8,2703.1,28.82],
  [482.8,2705.5,28.55], [491.4,2708.3,28.54], [499,2717,28.54], [502.2,2721.3,28.54],
];
// Median elevations of the open road in 7-NE-22C-13 to -15 and -18. The
// lower 20 metres blend to the existing level landing at Tai Po Road.
const laiPing = [
  // Blend uphill to the adjoining estate junction on the older mesh.
  [228.8,2721.3,70.9], [248.6,2721.8,68.4], [263.3,2718.4,66.65],
  [277.7,2714.6,65.24], [294.4,2706.6,63.43],
  [299,2702.7,62.3], [304.3,2698.2,62.3], [308.5,2694.7,62.3],
  [317.8,2687,60.3], [340.2,2670.1,57.4], [360.1,2661.6,54.5],
  [379.5,2655.2,52.1], [401.9,2651,49.3], [422.1,2645.9,46.9],
  [443.9,2645,44.2], [454.1,2645.2,43.1], [466.5,2647.8,41.6],
  [478,2652,40.1], [485.8,2654.7,39.0], [513.9,2666.5,35.4],
  [523,2668,33.6], [531,2669,31.5], [535.4,2670.4,31.5],
];
// The service entrance at the upper bend shares the same landing.
// The drive rises under the pool terrace. Use the lower returns on
// LandsD 7-NE-22C-13, including the short transverse drive at its head.
const sideDrive = [
  [234.5,2684.8,71.55], [242.9,2698.2,69.26], [253.9,2704.6,67.33],
  [259.5,2704.6,66.43], [268,2701.05,65.12], [274.22,2697.78,64.32],
  [276.35,2695.48,64.04], [278.3,2691.9,63.65],
  // Round the inner end of the divider before turning uphill. The
  // older centreline ran through the support for the entrance canopy.
  [282.15,2684.58,62.67], [285.24,2680.24,62.25], [287.7,2679.85,62.25],
  [290.7,2682.5,62.25], [294,2686,62.29], [297.4,2691,62.31],
  [298,2691.4,62.3], [301.5,2695.3,62.3], [304.3,2698.2,62.3],
];
const turningHead = [[221.7,2692.4,72.3],sideDrive[0],[250,2675.6,71.2]];
const approach = laiPing.filter(([e])=>e<=466.5);
const common = laiPing.filter(([e])=>e>=485.8 && e<=513.9);
// Follow each arm around the islands. The median itself has no road deck.
export const RED_BRIDGE_PATHS = [
  HUNG_KIU, BUNGALOW_DRIVE,
  [...approach,[470,2647.1],[473.1,2647.1],[478.2,2648.9],[481.7,2650.8],
    ...common,[523.1,2665.4],[529.9,2665],[536.5,2665]],
  [approach.at(-1),[471.4,2651.6],[476.3,2653.7],[479.4,2655],...common,
    [522.4,2672.7],[530.1,2675],[537,2675.5]],
  sideDrive, turningHead,
].map(line => line.map(([e,s]) => [e,s]));

function section(line,e,s) {
  let best = Infinity, level;
  for (let i=1; i<line.length; i++) {
    const [a,b,h] = line[i-1], [c,d,k] = line[i];
    const u=c-a, v=d-b;
    const t=clamp(((e-a)*u+(s-b)*v)/(u*u+v*v));
    const dist=(e-a-t*u)**2+(s-b-t*v)**2;
    if (dist<best) { best=dist; level=mix(h,k,t); }
  }
  return {dist:Math.sqrt(best),level};
}

// Feed the same cross sections to the road builder and the terrain cut.
// Banked approaches follow the rendered triangles rather than the coarse
// valley DEM, which put the fork roughly 24 m above the actual driveway.
export function redBridgeRoad(e,s,way,current) {
  if (way==='157658087') return y(section(HUNG_KIU,e,s).level);
  if (way==='1361374672') return y(section(BUNGALOW_DRIVE,e,s).level);
  if (way==='1185438246') return y(section(sideDrive,e,s).level);
  if (way==='1185438245') return y(section(turningHead,e,s).level);
  if (e<=220 || e>=535) return current;
  const height=y(section(laiPing,e,s).level);
  // Preserve the upper kerb until the entire cross section lies on the cut.
  return mix(current,height,(e-220)/17);
}

export function redBridgeBank(e,s,base) {
  if (e<=210 || e>=550 || s<=2620 || s>=2840) return base;
  const lane=section(HUNG_KIU,e,s), drive=section(BUNGALOW_DRIVE,e,s);
  const slope=section(laiPing,e,s);
  let h=base/scale+datum;
  // The valley has three benches. Leave a backing slope between the court,
  // the upper house and the neighbouring properties above the tree line.
  const terrace = e<433 ? 39.1 + 6*clamp((401-e)/4)*clamp((s-2737)/5) + 4*clamp((s-2758)/6)
    : e<469 ? 35.1 + 3.8*clamp((s-2743)/9) : 28.15;
  const west=Math.min((e-335)/24,(s-2680)/39,(551-e)/25,(2834-s)/37);
  h=mix(h,terrace,west);
  // No. 6 and its pool rise above the gate at the end of the lane.
  h=mix(h,49.35,Math.min((e-364)/14,(433-e)/10,(s-2758)/7,(2812-s)/16));
  // Cut down to the sloping parking aisle below the upper terrace.
  const apron=Math.min((e-368)/22,(438-e)/5,(s-2681)/14,(2736-s)/12);
  h=mix(h,34.0,apron);
  h=mix(h,Math.min(39,h),Math.min((e-354)/8,(406-e)/4,(s-2700)/12,(2740-s)/3));
  h=mix(h,28.05,Math.min((e-458)/12,(540-e)/13,(s-2680)/16,(2765-s)/25));
  h=mix(h,slope.level-.68,Math.min((29-slope.dist)/19,(e-220)/20,(s-2620)/12));
  if (e<320) {
    // Keep the car-park approach below the pool and behind its
    // retaining walls. Only the lower service aisle meets the ramp.
    h=mix(h,Math.min(h,61.3),Math.min((e-262)/12,(319-e)/12,(s-2634)/12,(2693-s)/6));
    const head=section(turningHead,e,s);
    h=mix(h,head.level-.82,(19-head.dist)/12);
    const spur=section(sideDrive,e,s);
    h=mix(h,Math.min(h,spur.level-.82),(20-spur.dist)/12);
  }
  h=mix(h,lane.level-.52,(19-lane.dist)/14);
  h=mix(h,drive.level-.52,(13-drive.dist)/8);
  // 2020 bare-earth samples put the gully about four metres below
  // the deck. Cut the bank only between the two abutments.
  if (s>2677 && s<2698) h=mix(h,24.4,Math.min((482-e)/7,(e-458)/7,(s-2677)/6,(2698-s)/7));
  return mix(base,y(h),Math.min((e-210)/7,(550-e)/12,(s-2620)/10,(2840-s)/16));
}

export function redBridgeClearance(e,s,pad=0) {
  if (e<220-pad || e>565+pad || s<2620-pad || s>2802+pad) return false;
  const within=(a,b,c,d)=>e>=a-pad && e<=c+pad && s>=b-pad && s<=d+pad;
  return EL_FUTURO.covers(e,s,pad) || within(458,2676,478,2700) || within(358,2720,435,2765) || within(379,2757,425,2796) ||
    within(393,2698,440,2725) || within(440,2705,490,2755) ||
    within(485,2706,528,2738) || section(HUNG_KIU,e,s).dist<3.7+pad ||
    section(BUNGALOW_DRIVE,e,s).dist<3+pad || section(laiPing,e,s).dist<7.5+pad;
}

const ivory=0xede9df, sand=0xb7a891, slate=0x425763, green=0x507338;
const stone=0x938777, iron=0x343135, cream=0xe0cbae;
const rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
function oval(e,s,w,r) {
  return Array.from({length:24},(_,i)=>[e+w*Math.cos(i*Math.PI/12),s+r*Math.sin(i*Math.PI/12)]);
}

// Roof plate, eaves and number of visible levels. The three addresses
// step up the valley. No. 3 has a long, planted roof over the lower drive.
// No. 6 follows the LandsD roof, east of the OSM 584589627 outline.
const wings = [
  [[[446.4,2708.7],[466.7,2709.5],[466.3,2719.7],[449.5,2719.1],
    [449.4,2721.6],[445.9,2721.5]],43.73,3,ivory],
  [[[445.9,2721.5],[449.4,2721.6],[449.5,2719.1],[466.3,2719.7],
    [465.7,2734.4],[443.55,2733.73],[443.65,2728.46],[444.83,2728.5],
    [445.1,2721.47]],40.99,1,green],
  [[[441.9,2733.7],[465.7,2734.4],[465.6,2736.6],[469.8,2736.8],[469.6,2744.5],
    [462.2,2744.3],[462,2748.8],[441.5,2748.4]],43.21,2,ivory],
  [[[448.4,2748.55],[462,2748.8],[461.1,2753.2],[454.3,2759.3],
    [449.7,2753.6],[448.6,2750.5]],44.57,1,green],
  [[[466.7,2709.5],[474.2,2709.9],[474.1,2711.4],[483.2,2712],[482.2,2732.9],[482.1,2735.2],
    [465.7,2734.4],[466.3,2719.7]],35.06,2,green],
  [[[482.6,2709.9],[488.5,2710.4],[488.5,2717.1],[492,2717.1],
    [491.6,2724.8],[516.7,2726],[516.3,2734],[486.5,2732.3],
    [486.5,2733.1],[482.2,2732.9],[483.2,2712],[482.2,2711.9]],31.41,1,green],
  [[[516.7,2726],[526,2726],[525.6,2734.5],[516.3,2734]],35.39,2,ivory],
  [[[400.8,2741.4],[405.5,2735.6],[407.5,2735.6],[407.5,2758.5],
    [402,2758.2]],45.68,2,0xaaa397],
  [[[407.5,2735.6],[415.6,2735.6],[415.6,2744],[418,2744],[418,2759],
    [407.5,2758.5]],48.96,3,ivory],
  [[[415.6,2742.5],[426.9,2742.5],[429.1,2740.7],[434.9,2741],
    [434.3,2759.8],[418,2759],[418,2744],[415.6,2744]],42.56,1,0xa59e8d],
  [[[407.7,2765.5],[420.3,2766],[420,2773.4],[421.3,2773.4],[420.9,2784.9],
    [419.5,2784.9],[419.3,2792.4],[407.4,2792],[406.9,2783.1],[408,2783.2],
    [408.3,2774.2],[407.4,2774.1]],57.96,2,ivory],
];
const longPool=[[365.5,2734.5],[371.3,2729.7],[397.6,2717.1],[400.5,2726],[395.3,2734.5]];
const tennis=rect(364.2,2736,397.6,2757.2);
const poolDeck=rect(379.6,2764.6,407.3,2782.4);
const gardenPool=[[470.2,2735.2],[484,2735.55],[484,2740],[478.5,2745.3],[469.9,2745.3]];
const westRail=[[465.2,2679],[465.5,2683.4],[463.2,2690.8],[461.6,2693.1]];
const eastRail=[[476.3,2679],[475.6,2683.4],[475,2688],[476.9,2693.2],[478.4,2696.3]];
const pv=(u,v)=>[404+.914*u+.406*v,2715.24-.406*u+.914*v];
const piers=Array.from({length:6},(_,j)=>{
  const [e,s]=pv(5*j,.34);
  return rect(e-.1,s-.1,e+.1,s+.1);
});
function strip(a,b,w) {
  const d=Math.hypot(b[0]-a[0],b[1]-a[1]), u=(b[1]-a[1])*w/(2*d), v=(a[0]-b[0])*w/(2*d);
  return [[a[0]-u,a[1]-v],[b[0]-u,b[1]-v],[b[0]+u,b[1]+v],[a[0]+u,a[1]+v]];
}
const parapets=[westRail,eastRail].flatMap(bank=>bank.slice(1).map((b,i)=>strip(bank[i],b,.29)));
// EL FUTURO at the upper bend of Lai Ping Road. The middle pier
// separates the two portal openings. Keep the exit to the ramp open.
// The two blocks share a podium above B2. The campus file has
// only the eastern shell, with its base on the hillside. Keep the
// indices of all other campus buildings stable when adding Tower 2.
export const EL_FUTURO = {
  covers:(e,s,pad=0)=>e>=245-pad && e<=305+pad && s>=2645-pad && s<=2708+pad,
  index:737, base:y(71.26), height:(146.73-71.26)*scale,
  west:[[245.1,2702],[251,2705.2],[251.4,2707.8],[258,2711.5],[260,2708.2],
    [258.4,2707.3],[263,2698.7],[267.7,2701.1],[272,2695.4],[267.7,2691.5],
    [269.4,2686.5],[267.8,2684.1],[271.3,2679.5],[260,2674],[257.5,2678.2],
    [254.2,2679.6],[249,2687.7],[250.2,2692.7]],
};
const portalWalls=[
  strip([301.1,2688.07],[298.45,2684.1],.95),
  strip([292.6,2693.8],[286.3,2684.4],.85),
  strip([287.37,2696.69],[285,2693.1],.74),
  strip([259.61,2711.08],[287.37,2696.69],.65),
  strip([305.28,2685.03],[305.5,2675.98],.7),
  strip([305.5,2675.98],[298.91,2662.72],.7),
  strip([298.91,2662.72],[293.57,2656.43],.7),
  strip([293.57,2656.43],[278,2648],.7),
  strip([277,2656],[283,2674],.65),
  strip([301.1,2688.07],[305.28,2685.03],.85),
  strip([283,2674],[282,2678],.62),
  strip([278,2648],[277,2656],.65),
];
export const RED_BRIDGE_WALLS = [...wings.map(([ring])=>ring),tennis,longPool,poolDeck,gardenPool,
  ...portalWalls,...piers,...parapets,rect(443.22,2728.51,443.85,2733.48)];

// Build in survey space. Keep the private terraces out of the walking
// index while allowing Ground view to reach both arrival courts.
export function createRedBridge(THREE, surfaces, surveyToScene) {
  const group=new THREE.Group();
  group.name='red-bridge-bungalows';
  const batch={walls:[],drive:[]};
  const point=([e,s],h)=>{
    const [x,z]=surveyToScene(e,s);
    return [x,y(h),z];
  };
  function top(ring,h,color,layer=batch.walls) {
    const coords=ring.map(p=>point(p,h));
    for (const [a,b,c] of THREE.ShapeUtils.triangulateShape(ring.map(p=>new THREE.Vector2(...p)),[])) {
      layer.push([coords[a],coords[c],coords[b],color]);
    }
  }
  function panel(a,b,lo,hi,color) {
    const A=point(a,lo),B=point(b,lo),C=point(b,hi),D=point(a,hi);
    batch.walls.push([A,C,B,color],[A,D,C,color]);
  }
  function slab(ring,low,high,color,roof=color,layer=batch.walls) {
    for(let i=0;i<ring.length;i++) panel(ring[i],ring[(i+1)%ring.length],low,high,color);
    top(ring,high,roof,layer);
  }
  function rail(a,b,h,w,high,color=ivory) {
    slab(strip(a,b,w),h,h+high,color);
  }
  function rim(ring,h,w,high,color) {
    for(let i=0;i<ring.length;i++) rail(ring[i],ring[(i+1)%ring.length],h,w,high,color);
  }
  // LandsD B393863018802062A0 and the developer's B2 plan. The
  // approach forks below a setback pool terrace. Keep the upper slabs
  // out of the floor index so walkers stay at the level of the ramp.
  const garage=[[280,2680],[287,2696.7],[302,2687.45],[305.28,2685.03],
    [305.5,2675.98],[298.91,2662.72],[293.57,2656.43],[278,2648],[274,2655]];
  const canopy=[[259.61,2711.08],[288.43,2696.61],[293.03,2696.39],
    [303.78,2688.21],[302.86,2686.93],[296.5,2683.45],[283.78,2688.99],[259,2706]];
  const terrace=[[278.6,2699.06],[295.59,2690.55],[303.44,2683.04],
    [303.44,2678.72],[302.53,2671.04],[298.89,2665.48],[293.57,2656.43],
    [278,2648],[267.83,2665],[273.54,2692.88]];
  const basin=[[287.65,2692.9],[293.5,2679],[296.7,2673],[293.5,2667],
    [298.7,2667],[301.8,2673],[301.7,2679],[298.2,2687],[293.8,2691],[289,2693]];
  slab(garage,53,62.18,stone,stone,batch.drive);
  // The flared entry apron meets the footway at the outer edge.
  slab([[287,2696.7],[292.8,2699.5],[298,2697.6],[305.2,2690.4],
    [302,2687.45],[299,2686.2],[290,2691]],55,62.21,stone,stone,batch.drive);
  // Side cheeks and back of the podium. Keep both openings free
  // beneath the overhang and close the return beside the refuse bay.
  slab([[260,2665.5],[271.4,2679.6],[282.5,2674.8],[293.6,2656.45],
    [277.2,2644.7],[270.5,2654.1],[266,2654.1]],66.68,71.26,stone,cream);
  slab([[245,2702.2],[257.3,2712.86],[268.1,2700.2],[272,2695.5],
    [268.3,2684.8],[271.3,2679.4],[260,2674],[253.1,2680]],70.93,71.26,stone,cream);
  // The loading court is enclosed on its north and east sides.
  for(const [i,wall] of portalWalls.entries()) {
    slab(wall,54,i<4 || i===9?67.75:66.7,i===1?slate:stone);
    if(i<3) for(let j=0;j<7;j++) rail(wall[0],wall[3],62.7+j*.63,.09,.052,sand);
  }
  // Loading spaces LP1, LP2 and the refuse vehicle bay. Their
  // dimensions are printed on the plan. Positions are registered
  // against the east portal to about a metre.
  for(const [e,s,u,v,len,width] of [
    [296.75,2669.42,.268,.963,11,3.5],[285.24,2653.65,.875,.484,11,3.5],
    [296.91,2680.15,.875,.484,12,5],
  ]) rim(strip([e-u*len/2,s-v*len/2],[e+u*len/2,s+v*len/2],width),62.2,.12,.018,ivory);
  // Warm pale stone over the entrances with a folded bronze fascia.
  slab(canopy,67.74,68.5,ivory,cream);
  top(canopy,67.74,0xb8ada0);
  slab(terrace,66.68,71.26,0xc9c0ad,cream);
  top(terrace,66.68,0xabaaa4);
  // The terrace steps back from the B2 perimeter. Carry the ceiling
  // over the narrow return to the wall above the loading spaces.
  top(garage,66.7,0xabaaa4);
  rim(terrace,71.26,.23,.88,ivory);
  top(basin,71.3,0x62acbc);
  rim(basin,71.3,.37,.09,ivory);
  for(let i=0;i<3;i++) {
    const a=canopy[i],b=canopy[i+1];
    rail(a,b,67.76,.28,.09,slate);
    rail(a,b,68.38,.26,.12,sand);
    if (i===2) for(let j=0;j<18;j++) {
      const t=j/18, wave=67.96+.12*Math.cos(4*Math.PI*t);
      const along=k=>[mix(a[0],b[0],k),mix(a[1],b[1],k)];
      rail(along(t),along(t+1/18),wave,.18,.18,0xb59a68);
    }
  }
  // Retaining wall along the rising service ramp and flush ceiling
  // strips visible when approaching the loading area in Ground view.
  const retaining=[[246.1,2695.2],[254.9,2700],[259.1,2700.1],[267,2696.85],
    [272.3,2693.8],[278.4,2682.4],[282,2678]];
  for(let i=1;i<retaining.length;i++) rail(retaining[i-1],retaining[i],56,.48,15.26,stone);
  for(const [e,s] of [[247,2696],[254,2699],[260,2699],[264,2697.8],[268,2696]]) {
    slab(rect(e-.47,s-.47,e+.47,s+.47),56,71.26,sand);
  }
  for(const s of [2660,2666,2672,2678,2684]) {
    rail([284,s],[291,s],66.54,.19,.15,ivory);
  }
  for(const [e,s] of [[290,2671],[286.3,2678.4],[283.2,2686],[280.2,2692]]) {
    top(oval(e,s,1.45,2.7),71.33,green);
    palm(e,s,75.2,1.85);
  }

  // The photo textures attached to LandsD B395263008901062A0 show
  // two storeys of round-headed windows and a taller central pair.
  function arch(along,t,w,lo,hi,r) {
    const centre=point(along(t),hi-r);
    panel(along(t-w),along(t+w),lo,hi-r,0x35404d);
    let last=point(along(t+w),hi-r);
    for(let i=1;i<=8;i++) {
      const a=i*Math.PI/8;
      const next=point(along(t+w*Math.cos(a)),hi-r+r*Math.sin(a));
      batch.walls.push([centre,last,next,0x35404d]);
      last=next;
    }
    rail(along(t-w),along(t+w),lo-.12,.35,.12,cream);
  }
  for (const [id,[ring,h,n,roof]] of wings.entries()) {
    const upper=id===10, step=upper?3.94:3;
    slab(ring,12,h-step*n,stone);
    slab(ring,h-step*n,h,upper?cream:ivory,roof);
    rim(ring,h,.24,upper ? .62 : .38,ivory);
    for(let i=0;i<ring.length;i++) {
      const [a,b]=ring[i], [c,d]=ring[(i+1)%ring.length];
      const len=Math.hypot(c-a,d-b);
      if(len<4) continue;
      const along=(t,setback=.055)=>[mix(a,c,t)+(d-b)*setback/len,mix(b,d,t)-(c-a)*setback/len];
      // The facades facing the lane are compound walls with a stone
      // plinth and coping. Avoid running windows across the garage gate.
      if(id===1 || id===9 || (id===2 && i===7)) {
        panel(along(0),along(1),h-7,h-1.34,stone);
        rail([a,b],[c,d],h-1.4,.34,.12);
        continue;
      }
      if(upper) {
        const full=i===3, count=full?2:Math.round(len/3.3);
        for(let k=0;k<count;k++) {
          const t=(k+.5)/count;
          if(full) arch(along,t,1.26/len,50.42,57.27,1.23);
          else for(const base of [50.08,54.02]) arch(along,t,.29/count,base+.54,base+3.37,.82);
        }
        continue;
      }
      const bays=Math.floor(len/3.15);
      for(let j=1;j<=n;j++) {
        const base=h-j*step;
        rail([a,b],[c,d],base,.42,.18,sand);
        for(let k=0;k<bays;k++) {
          const l=along((k+.17)/bays),r=along((k+.83)/bays);
          panel(l,r,base+.72,base+2.46,slate);
          panel(along((k+.488)/bays,.072),along((k+.512)/bays,.072),base+.72,base+2.46,0x8ba09a);
          rail(l,r,base+.62,.34,.1);
        }
      }
    }
  }

  // Palm court and iron double gate in the western return of No. 3
  // (B395693014501062A0). The sill steps up from Hung Kiu Lane.
  // Ramp from the actual sloping kerb to a level threshold. A single
  // horizontal doorstep made a half-metre ledge at the downhill jamb.
  const sill = rect(441.22,2728.51,443.71,2733.48);
  const lip = [36.06,36.53,36.53,36.64];
  const [a,b,c,d] = sill.map((p,i)=>point(p,lip[i]));
  batch.drive.push([a,c,b,sand],[a,d,c,sand]);
  for (const [l,r] of [[a,b],[c,d]]) {
    const foot = ([x,,z])=>[x,y(34.5),z];
    batch.walls.push([l,r,foot(l),stone],[foot(l),r,foot(r),stone]);
  }
  for(const s of [2728.71,2733.41]) slab(rect(443.11,s-.27,443.85,s+.27),36.53,40.75,stone);
  panel([443.43,2728.94],[443.34,2733.18],36.54,40.42,iron);
  for(let i=0;i<14;i++) {
    const s=2729.07+i*.305;
    slab(rect(443.24,s-.028,443.48,s+.028),36.78,40.31,i===7?sand:0x635850);
  }
  for(const h of [36.9,39.8,40.36]) rail([443.29,2728.94],[443.22,2733.21],h,.12,.086,sand);
  rail([442.92,2728.39],[442.82,2733.69],40.55,1.7,.45,ivory);
  rail([444.92,2721.58],[444.66,2728.4],39.99,.16,.08,iron);
  for(let j=0;j<=18;j++) {
    const e=444.88-j*.013,s=2721.65+j*.37;
    panel([e,s],[e,s+.047],39.56,40.17,iron);
  }

  // Alternating grass and paving strips, pergola and skylights visible
  // on the ortho. The circular roof has a rectangular lantern.
  top(rect(453.3,2709.65,460.3,2718.7),43.79,green);
  for(let i=0;i<4;i++) top(rect(451.65,2710+i*2,461.7,2710.94+i*2),43.82,green);
  slab(oval(449.85,2713.22,1.47,1.65),43.76,44.5,0x58718a,0x6f9fc1);
  top([[449.6,2719.44],[462.8,2719.9],[462.4,2733.94],[448.75,2733.38]],41.02,0xd7c6ad);
  for(let i=0;i<4;i++) top(rect(449.2,2720+i*3.1,450.65,2721.41+i*3.1),41.04,green);
  slab(oval(467.1,2726.9,4.7,5.25),35.04,41.78,ivory);
  slab(rect(464.6,2723.6,469.6,2729.9),41.78,42,stone,slate);
  for(let i=0;i<6;i++) rail([464.4,2724+i],[469.8,2724+i],42,.1,.1);
  for(const e of [465,467.1,469.2]) rail([e,2723.7],[e,2729.9],42.01,.1,.12);
  slab(rect(456.1,2735.36,468.9,2743.5),43.21,43.3,ivory,green);
  for(let i=0;i<9;i++) rail([443+i*.55,2736.8],[443+i*.55,2747.1],43.22,.25,.42,sand);
  for(const s of [2716.2,2721.2,2726.2]) slab(oval(479.86,s,.8,.8),35.08,35.4,stone,slate);
  slab(rect(402.3,2744.7,406.7,2754.4),45.68,50.1,ivory);
  slab(rect(403.2,2745.6,406.2,2750.4),50.1,52.74,0xd8d3c8,ivory);
  slab(rect(408,2785.5,419.1,2791.4),57.96,58.42,sand,0xa5b2ab);

  // The north-west parking strip and turning head face the retaining
  // walls. Keep the asphalt continuous at both estate gates.
  const parking=[[403,2714.9],[434.9,2700.7],[436.5,2703.65],
    [436.5,2713.44],[434.7,2714.68],[408.1,2724.5]];
  const arrival=[[494,2703.7],[510.4,2713.4],[510,2724.9],[492,2724.1],
    [492,2716.9],[489.2,2716.9],[489.2,2708.6]];
  slab(parking,22,34.55,sand,sand,batch.drive);
  slab(arrival,20,28.53,sand,sand,batch.drive);
  for(const [e,s] of [[434.8,2762.8],[441.2,2762.9],[473.65,2705.86],[475.86,2700.26]]) {
    const h=s>2750 ? 40.5 : 28.9;
    slab(rect(e-.26,s-.26,e+.26,s+.26),h-3,h+1.8,sand,ivory);
  }

  // Panel surface 36.8–37.0 mPD, parking floor about 34.5 mPD.
  // Use a common frame for the estimated stalls, posts and panel grid.
  for(let j=0;j<=10;j++) rail(pv(2.5*j,.2),pv(2.5*j,5.15),34.565,.095,.022);
  for(let j=0;j<=5;j++) {
    slab(piers[j],34.54,36.8,slate);
    rail(pv(5*j,.14),pv(5*j,4.87),36.68,.14,.12,slate);
  }
  const array=[pv(0,.12),pv(25,.12),pv(25,4.9),pv(0,4.9)];
  slab(array,36.79,36.94,slate,0x394e60);
  rim(array,36.94,.13,.08,sand);
  for(let j=1;j<20;j++) rail(pv(j*1.25,.14),pv(j*1.25,4.88),36.94,.058,.05,0xa5b3bc);
  for(let j=1;j<4;j++) rail(pv(0,j*1.24),pv(25,j*1.24),36.94,.058,.05,0xa5b3bc);

  // The flared bridge over the gully is a single unmarked deck.
  // 7-NE-22C shows light parapets returning along both approaches.
  const span=[...westRail,[463,2695.7],[466.4,2696.45],[470,2698.6],[472.5,2699.9],
    [475,2698.7],...eastRail.slice().reverse(),[475,2676],[471,2676.5],[467,2677.4]];
  slab(span,28.22,28.915,stone,stone,batch.drive);
  for (const s of [2679.4,2692.65]) slab(rect(465.5,s-.38,475.5,s+.38),22,28.23,stone);
  for (const bank of [westRail,eastRail]) {
    for(let i=1;i<bank.length;i++) {
      const a=bank[i-1],b=bank[i], n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.8);
      rail(a,b,28.87,.29,.17,stone);
      for(const h of [29.32,29.86]) rail(a,b,h,.08,.08,ivory);
      for(let j=0;j<n;j++) {
        const e=mix(a[0],b[0],j/n), s=mix(a[1],b[1],j/n);
        slab(rect(e-.06,s-.06,e+.06,s+.06),29,29.94,ivory);
      }
    }
    const [e,s]=bank.at(-1);
    slab(rect(e-.11,s-.11,e+.11,s+.11),28.88,29.94,ivory);
  }

  // Palm crowns visible behind the road-facing ironwork. Vary the
  // frond tips and use one folded plane per leaflet in the same batch.
  function palm(e,s,h,r) {
    slab(rect(e-.14,s-.14,e+.14,s+.14),h-8,h,0x725839);
    const hub=point([e,s],h);
    for(let i=0;i<11;i++) {
      const a=i*2.4,l=r*(1-.09*(i%4)),dx=Math.cos(a)*l,dz=Math.sin(a)*l;
      const side=k=>point([e+dx*.46+dz*k,s+dz*.46-dx*k],h+.28);
      const end=point([e+dx,s+dz],h-.64+.24*(i%5));
      const spine=point([e+dx*.5,s+dz*.5],h+.59);
      for(const k of [-.14,.14]) {
        const color=k>0?0x416532:0x628642;
        batch.walls.push([hub,side(k),spine,color],[end,spine,side(k),color]);
      }
    }
  }
  for(const [e,s,h,r] of [
    [442.36,2723.58,42.8,2.6],[442.4,2727.3,41,2.15],[442.05,2716,42.2,2.25],
    [443.6,2709.6,39.5,2.8],[431,2717.8,39.2,2.7],[427.3,2720.65,40.6,2.25],
    [482.25,2742.7,40.9,2.4],[486.5,2737.3,39.6,2.6],[400.9,2778,55.5,2.6],
  ]) palm(e,s,h,r);
  for(const [a,b,h] of [
    [[441.89,2711],[442.08,2722],35.48],[[442.08,2722],[442.18,2727.7],36.22],
    [[414.7,2723.1],[432,2716.4],34.73],[[435,2717],[434.3,2727.6],35.72],
  ]) {
    rail(a,b,h-3,.86,3.43,stone);
    rail(a,b,h+.42,.92,.66,0x486e39);
  }

  // On the upper bench the court and the two blue pools are on
  // different levels, with the northern pool below the retaining wall.
  slab(tennis,21,46.24,0xb4a58e,0x60906d);
  const box=rect(369,2741.1,392.8,2752.1);
  rim(box,46.25,.103,.04);
  for(const s of [2742.5,2750.7]) rail([369,s],[392.8,s],46.25,.1,.04);
  for(const e of [374.5,387.3]) rail([e,2742.5],[e,2750.7],46.25,.1,.04);
  rail([374.5,2746.6],[387.3,2746.6],46.25,.1,.04);
  rail([380.9,2740.4],[380.9,2752.8],46.25,.09,.95,0x436268);
  rail([380.9,2740.4],[380.9,2752.8],47.2,.1,.06);
  rim(tennis,49.2,.08,.1,0x47605b);
  for(const [a,b,c,d] of [[364.2,2736,397.6,2736],[364.2,2757.2,397.6,2757.2],
    [364.2,2736,364.2,2757.2],[397.6,2736,397.6,2757.2]]) {
    const n=Math.ceil(Math.hypot(c-a,d-b)/4);
    for(let j=0;j<n;j++) {
      const e=mix(a,c,j/n),s=mix(b,d,j/n);
      slab(rect(e-.05,s-.05,e+.05,s+.05),46.24,49.25,0x47605b);
    }
  }
  const aqua=0x438d9b;
  slab(longPool,21,39.7,sand,aqua);
  rim(longPool,39.7,.46,.14);
  slab(poolDeck,29,49.65,sand,0x739258);
  top(oval(388.6,2772.1,6.3,7.8),49.67,0xd4c5a9);
  top(rect(394,2769.3,407.3,2774.3),49.68,0xd4c5a9);
  const roundPool=oval(388.6,2772.1,5.1,6.6);
  top(roundPool,49.69,aqua);
  rim(roundPool,49.69,.36,.12);
  slab(gardenPool,20,35.48,sand,aqua);
  rim(gardenPool,35.48,.38,.15);

  // Planted screens along the upper garden and the roadside pool.
  for(const [a,b,h] of [
    [[381,2781.9],[406.8,2781.9],49.65], [[380,2765],[380,2781.9],49.65],
    [[380,2765],[406.8,2765],49.65], [[470.5,2745],[478.5,2745],35.6],
    [[478.5,2745],[483.7,2739.8],35.6],
  ]) rail(a,b,h,.65,.85,0x446438);

  const material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.86});
  for(const [name,faces] of Object.entries(batch)) {
    if(!faces.length) continue;
    const positions=[],colors=[],color=new THREE.Color();
    for (const [a,b,c,tint] of faces) {
      positions.push(...a,...b,...c);
      color.setHex(tint);
      for(let k=0;k<3;k++) colors.push(color.r,color.g,color.b);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    const drive=name==='drive';
    const mesh=new THREE.Mesh(geometry,drive?paveSlab(THREE,geometry):material);
    mesh.name='red-bridge-'+name;
    mesh.receiveShadow=true;
    mesh.castShadow=!drive;
    if(drive) surfaces.add(geometry,'terrace');
    group.add(mesh);
  }
  return group;
}
