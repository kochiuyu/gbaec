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
const HUNG_KIU = [
  [436.1,2763.1,40.5], [436.7,2744,37.9], [437.3,2727,35.8],
  [437.7,2713,34.7], [437.9,2706,34.7], [439.2,2703.2,34.3],
  [442,2701.5,33.9], [456,2698.4,30.9], [463.4,2696.8,29],
  [466.4,2696.1,28.9], [467,2685,28.9], [468.9,2681.3,28.8],
  [471.4,2678.3,28.9], [476.9,2675.7,29], [484.6,2673.7,29.1],
  [490.1,2674,29.2], [496.9,2675.6,29.6], [508,2680.1,29.8],
  [522.9,2687.2,30.3], [541.9,2696.1,31.4], [549.9,2697.7,31.5],
  [553.9,2697.3,31.5], [561.2,2696.6,31.5],
];
const BUNGALOW_DRIVE = [
  HUNG_KIU[9], [470.8,2700.6,28.9], [474.8,2703.1,28.9],
  [482.8,2705.5,28.7], [491.4,2708.3,28.6], [499,2717,28.6], [502.2,2721.3,28.6],
];
const laiPing = [
  [317.8,2687,80], [340.2,2670.1,74.6], [360.1,2661.6,69.8],
  [379.5,2655.2,65.2], [401.9,2651,60.1], [422.1,2645.9,55.5],
  [443.9,2645,50.6], [454.1,2645.2,48.3], [466.5,2647.8,45.4],
  [478,2652,42.8], [485.8,2654.7,41.1], [513.9,2666.5,34.3],
  [530,2669,31.5], [535.4,2670.4,31.5],
];
// Follow each arm around the islands. The median itself has no road deck.
export const RED_BRIDGE_PATHS = [
  HUNG_KIU, BUNGALOW_DRIVE,
  [...laiPing.slice(0,9),[470,2647.1],[473.1,2647.1],[478.2,2648.9],[481.7,2650.8],
    laiPing[10],laiPing[11],[523.1,2665.4],[529.9,2665],[536.5,2665]],
  [laiPing[8],[471.4,2651.6],[476.3,2653.7],[479.4,2655],laiPing[10],laiPing[11],
    [522.4,2672.7],[530.1,2675],[537,2675.5]],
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
  if (e<=330 || e>=535) return current;
  const height=y(section(laiPing,e,s).level);
  // Preserve the upper kerb until the entire cross section lies on the cut.
  return mix(current, Math.max(height, current - Math.max(0,e-349)), (e-330)/24);
}

export function redBridgeBank(e,s,base) {
  if (e<=330 || e>=550 || s<=2620 || s>=2840) return base;
  const lane=section(HUNG_KIU,e,s), drive=section(BUNGALOW_DRIVE,e,s);
  const approach=section(laiPing,e,s);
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
  h=mix(h,approach.level-.68,Math.min((29-approach.dist)/19,(e-330)/24,(s-2620)/12));
  h=mix(h,lane.level-.52,(19-lane.dist)/14);
  h=mix(h,drive.level-.52,(13-drive.dist)/8);
  return mix(base,y(h),Math.min((e-330)/15,(550-e)/12,(s-2620)/10,(2840-s)/16));
}

export function redBridgeClearance(e,s,pad=0) {
  if (e<335-pad || e>565+pad || s<2620-pad || s>2802+pad) return false;
  const within=(a,b,c,d)=>e>=a-pad && e<=c+pad && s>=b-pad && s<=d+pad;
  return within(358,2720,435,2765) || within(379,2757,425,2796) ||
    within(388,2710,436,2722) || within(440,2705,490,2755) ||
    within(485,2706,528,2738) || section(HUNG_KIU,e,s).dist<3.7+pad ||
    section(BUNGALOW_DRIVE,e,s).dist<3+pad || section(laiPing,e,s).dist<7.5+pad;
}

const ivory=0xf4efe2, sand=0xd7c6ac, slate=0x55707b, green=0x758f55;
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
    [465.7,2734.4],[445.4,2733.8]],41.4,2,green],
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
  [[[400.8,2741.4],[405.5,2735.6],[407.5,2735.6],[407.5,2756],
    [400.8,2756]],46.2,2,green],
  [[[407.5,2735.6],[415.6,2735.6],[415.6,2744],[418,2744],[418,2756],
    [407.5,2756]],49.3,3,ivory],
  [[[415.6,2742.5],[426.9,2742.5],[429.1,2740],[433,2740],
    [433,2756],[418,2756],[418,2744],[415.6,2744]],43.1,1,green],
  [[[407.7,2765.5],[420.3,2766],[420,2773.4],[421.3,2773.4],[420.9,2784.9],
    [419.5,2784.9],[419.3,2792.4],[407.4,2792],[406.9,2783.1],[408,2783.2],
    [408.3,2774.2],[407.4,2774.1]],57.96,2,ivory],
];
const longPool=[[365.5,2734.5],[371.3,2729.7],[397.6,2717.1],[400.5,2726],[395.3,2734.5]];
const tennis=rect(364.2,2736,397.6,2757.2);
const poolDeck=rect(379.6,2764.6,407.3,2782.4);
const gardenPool=[[470.2,2735.2],[484,2735.55],[484,2740],[478.5,2745.3],[469.9,2745.3]];
export const RED_BRIDGE_WALLS = [...wings.map(([ring])=>ring),tennis,longPool,poolDeck,gardenPool];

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
    const d=Math.hypot(b[0]-a[0],b[1]-a[1]), u=(b[1]-a[1])*w/(2*d), v=(a[0]-b[0])*w/(2*d);
    slab([[a[0]-u,a[1]-v],[b[0]-u,b[1]-v],[b[0]+u,b[1]+v],[a[0]+u,a[1]+v]],h,h+high,color);
  }
  function rim(ring,h,w,high,color) {
    for(let i=0;i<ring.length;i++) rail(ring[i],ring[(i+1)%ring.length],h,w,high,color);
  }
  for (const [ring,h,n,roof] of wings) {
    slab(ring,12,h-3*n,sand);
    slab(ring,h-3*n,h,ivory,roof);
    rim(ring,h,.24,.38,ivory);
    for(let i=0;i<ring.length;i++) {
      const [a,b]=ring[i], [c,d]=ring[(i+1)%ring.length];
      const len=Math.hypot(c-a,d-b);
      if(len<4) continue;
      const along=t=>[mix(a,c,t)+(d-b)*.055/len,mix(b,d,t)-(c-a)*.055/len];
      const bays=Math.floor(len/2.8);
      for(let j=1;j<=n;j++) {
        const base=h-j*3;
        rail([a,b],[c,d],base,.54,.24,sand);
        for(let k=0;k<bays;k++) {
          const l=along((k+.1)/bays),r=along((k+.9)/bays);
          panel(l,r,base+.64,base+2.52,slate);
          rail(l,r,base+.55,.34,.1);
        }
      }
    }
  }
  top(rect(452.2,2709.65,460.1,2718.7),43.79,green);
  slab(oval(467.1,2726.9,4.7,5.25),35.04,41.78,ivory);
  top(rect(464.6,2723.6,469.6,2729.9),41.84,slate);
  for(let i=0;i<6;i++) rail([464.4,2724+i],[469.8,2724+i],41.88,.15,.12);
  slab(rect(402,2742.7,406.6,2748.8),46.2,51.5,ivory);
  slab(rect(408,2785.5,419.1,2791.4),57.96,58.42,sand,0xa5b2ab);

  // The north-west parking strip and turning head face the retaining
  // walls. Keep the asphalt continuous at both estate gates.
  const parking=[[403,2714.9],[435,2700.7],[437.9,2706],[437.7,2712.4],[408.1,2724.5]];
  const arrival=[[494,2703.7],[510.4,2713.4],[510,2724.9],[492,2724.1],
    [492,2716.9],[489.2,2716.9],[489.2,2708.6]];
  slab(parking,22,34.64,sand,sand,batch.drive);
  slab(arrival,20,28.53,sand,sand,batch.drive);
  for(let i=0;i<=10;i++) {
    const a=403.8+2.3*i,b=2715.2-i*1.02;
    rail([a,b],[a+2.04,b+4.59],34.68,.095,.035);
  }
  for(const [e,s] of [[433.2,2762.8],[439,2762.9],[474.1,2705.2],[475.65,2701]]) {
    const h=s>2750 ? 40.5 : 28.9;
    slab(rect(e-.26,s-.26,e+.26,s+.26),h-3,h+1.8,sand,ivory);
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
