// Lands Department block IDs, local to each survey file. Some estates
// straddle the seam between the original seafront and the inland town.
// Keep the same wall, pier and reveal colours on both sides.
const saddle=[0xe5eeed,0xb1c4c5,0x6e95a8];
const harbour=[0xeff0ea,0xb7c5c2,0x507989];
const sunshine=[0xe7b593,0xb98267,0x765454];
const cream=[0xeee2d4,0xd0b7a2,0x806858];
const silver=[0xe4e4df,0xb8997d,0x576875];
const pier=[0xf1e1d0,0xced2c8,0x6c7e86];

// Maximum inscribed circles of the shoreline towers that lack a named
// estate group in the older survey. Radii allow a 14% margin at returns.
export const additionalCores={
  1:[2345.0,1098.0,7],  4:[2467.9,1381.6,5.3],  15:[2721.1,1505.4,4.6],
  18:[2778.0,1381.0,4.6],  19:[2790.8,1422.8,4.4],  20:[2817.0,1440.5,4.4],
  25:[2846.9,1460.2,4.6],  29:[2884.6,1404.6,4.9],  30:[2892.6,1355.1,5.2],
  34:[2941.9,1441.3,7],  38:[2968.0,1150.5,7.0],  51:[2646.5,1807.4,7],
  52:[2671.4,1593.8,4.4],  53:[2680.3,1725.8,7],  54:[2696.8,1549.0,4.4],
  55:[2715.8,1846.5,7],  56:[2776.2,1599.7,7],  57:[2779.7,1778.6,7],
  58:[2808.5,1659.7,7],  59:[2819.8,1547.3,7],  60:[2931.1,1671.6,3.9],
  64:[3008.3,1248.7,4.5],  65:[3012.0,1137.5,7.0],  66:[3239.1,1156.6,5.8],
  67:[3257.6,1244.2,6.3],  68:[3297.0,1210.8,6.1],  69:[3289.3,1142.8,6.5],
  71:[3338.0,1129.4,6.2],  74:[3389.3,1115.8,6.5],  80:[3438.4,1101.6,6.2],
  82:[3488.7,1088.3,6.4],  83:[3503.0,1192.0,6.2],  84:[3551.7,1202.8,6.4],
  98:[2067.5,2051.1,5.8],  122:[2915.6,1632.6,4.0],  123:[2917.5,1567.5,3.7],
  124:[2942.2,1527.3,4.0],  192:[2982.4,1278.6,4.6],  208:[2140.1,2389.6,4.6],
  209:[2190.4,2290.8,5.4],  210:[2170.3,2340.2,5.8],  243:[2445.7,1399.6,5.5],
  244:[3087.9,1162.0,6.3],  245:[3092.8,1115.7,6.3],
};

function groups(assignments) {
  const finishes=new Map();
  for(const [palette,indices] of assignments) {
    for(const id of indices) finishes.set(id,palette);
  }
  return finishes;
}

export const shoreTones=groups([
  [saddle,[66,67,68,69,71,74,80,82,83,84]],
  [sunshine,[18,19,20,25,29,30,64,192]],
  [[0xf0d7bd,0xd39e86,0xa77e73],[51,53,55,56,57,58,59]], // Yiu On
  [[0xe4d7c5,0xb6c8ce,0x628697],[208,209,210]], // Yan On
  [cream,[15,38,52,54,65,98]],
  [harbour,[1,4,60,122,123,124,243,244,245]],
]);

export const inlandTones=groups([
  [saddle,[25,26]],
  [[0xf3eee3,0xb3c8d6,0x7996a9], // Chevalier Garden
    [204,249,250,251,254,256,257,271,328,331,332,335,338,339,340,341,342]],
  [[0xf3e2bc,0xd5b16f,0xa5885c],[14,15,17,18,19,21,24,27,28,30]], // Kam Ying
  [[0xedddd6,0xd7aca3,0x947578],[155,208,229,592,603]], // Lee On
  [[0xf0e4db,0xcca487,0x9f7160],[10,227,233,235]], // Kam Lung
  [silver,[2,4,345,348,354,444,477]], // Lake Silver
  [pier,[12,236,360,536,541,608,648,649,676,687,688,695]], // Monte Vista
  [harbour,[316,317,318,319,573,578,581,582,583,586,589,590,748,
    798,799,800,801,802,803,804,805]], // Double Cove
  [harbour,[253,326,574,612,654,667,540,544,561,571,786,787,788]],
  [cream,[560,569,727,728,729,753,754,755,756,758,759]],
  [pier,[723,740,769,770,771,785]],
]);

// Use the long axis of each building, rather than a single rotation for
// the whole estate. Every corner stays inside its own inscribed circle.
export function liftHouse(deck,rectangle,ring,x,z,r,roof,height,[wall,accent]) {
  let length=0, yaw=0;
  for(let i=0;i<ring.length;i++) {
    const [a,b]=ring[i], [u,v]=ring[(i+1)%ring.length];
    const d=Math.hypot(u-a,v-b);
    if(d>length) {
      length=d;
      yaw=Math.atan2(v-b,u-a);
    }
  }
  const co=Math.cos(yaw),si=Math.sin(yaw);
  const pad=(w,d)=>rectangle(x,z,r*w,r*d,yaw);
  const cap=pad(1.48,1.2), recess=pad(1.39,1.12), core=pad(.88,.9);
  const ledge=roof+height*.64;
  deck.sides(recess,roof,ledge,accent);
  deck.sides(cap,ledge-.24,ledge,wall);
  deck.face(cap,ledge,0xb0b3b1);
  deck.sides(core,ledge,roof+height,wall);
  deck.face(core,roof+height,0xe8e5db);
  // Recessed vents along the broad faces and louvres over both wings.
  for (const sign of [-1,1]) {
    const p=u=>[x+r*(u*co-sign*.575*si),z+r*(u*si+sign*.575*co)];
    deck.panel(p(-.47),p(.47),roof+.36,ledge-.42,0x59676b);
    deck.panel(p(-.47),p(.47),roof+.69,roof+.77,wall);
    const vent=(offset,d)=>rectangle(x+sign*r*.57*co-offset*r*si,
      z+sign*r*.57*si+offset*r*co,r*.19,d,yaw);
    deck.face(vent(0,r*.76),ledge+.07,0x50595e);
    for(const v of [-.13,.13]) deck.face(vent(v,.16),ledge+.10,0xcbd0cf);
  }
}

// The compact three-storey houses at Tai Shui Hang and Wu Kai Sha
// have flat roofs. Fit a stair head and a shaded terrace to each roof
// without extending a square template across a neighbouring property.
export function villageRoof(deck,ring,roof,id) {
  const length=([x,z],[u,v])=>Math.hypot(u-x,v-z);
  let [a,b,c,d]=ring;
  if(length(a,b)<length(b,c)) [a,b,c,d]=[b,c,d,a];
  if(length(a,b)>16 || length(b,c)<5 || length(a,d)<5) return;
  const p=(u,v)=>[0,1].map(i=>(a[i]*(1-u)+b[i]*u)*(1-v)+(d[i]*(1-u)+c[i]*u)*v);
  const tone=[0xe2d7be,0x94a8b0,0xc4c6bf,0xa7806e][id%4];
  const stairs=[p(.06,.08),p(.36,.08),p(.36,.43),p(.06,.43)];
  deck.sides(stairs,roof,roof+1.92,0xe4e1d8);
  deck.face(stairs,roof+1.92,tone);
  const side=id%3===1 ? .5 : .68;
  const rooflet=[p(side,.08),p(.95,.08),p(.95,.94),p(side,.94)];
  deck.sides(rooflet,roof,roof+.7,0x858c8f);
  deck.face(rooflet,roof+.7,id%3 ? 0xd6d5cd : tone);
}

// Private recreation decks visible from the elevated railway. Keep
// these separate from public ground paths and the Double Cove bridge.
export const lakeClubhouses=[355,356,662];
export function podiumGardens(deck,blocks,sportCourt) {
  const lake=4+blocks[358][0], cove=4+blocks[587][0], monte=4+blocks[559][0];
  function pool(ring,y) {
    deck.face(ring,y+.13,0x48aeba);
    for(let i=0;i<ring.length;i++) {
      const a=ring[i], b=ring[(i+1)%ring.length];
      const d=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const u=(b[1]-a[1])*.42/d,v=(a[0]-b[0])*.42/d;
      const left=([x,z])=>[x-u,z-v],right=([x,z])=>[x+u,z+v];
      deck.face([left(a),right(a),right(b),left(b)],y+.17,0xf2e8d2);
    }
  }
  // Lake Silver's two pools flank a rectangular clubhouse. The three
  // short structures in the source layer were hidden inside the podium.
  pool([[4001,744.8],[4018.1,740.9],[4020.3,738.7],[4036.4,735.4],[4043,730.5],
    [4048,732.1],[4051.3,738.2],[4053.5,744.8],[4049.1,750.2],[4038.6,753],
    [4032.5,750.8],[4028.6,751.9],[4024.8,749.7],[4015.4,755.7],[4008.2,754.6]],lake);
  pool([[4077.9,726.7],[4104.9,720.6],[4109.4,716.2],[4123.2,713.5],[4139.2,713.5],
    [4144.2,719.5],[4144.2,726.7],[4138.7,729.4],[4129.8,728.8],[4124.3,727.2],
    [4101.1,731],[4087.8,739.3],[4083.9,749.7],[4078.4,748]],lake);
  for(const id of lakeClubhouses) {
    const [,ring]=blocks[id];
    deck.sides(ring,lake,lake+2.85,0x5f777d);
    deck.sides(ring,lake+2.85,lake+3.32,0xe7ddd1);
    deck.face(ring,lake+3.32,id===356 ? 0x987b6d : 0xad826b);
  }
  // Double Cove clubhouse pool (OSM 493866607).
  pool([[3843.5,347.9],[3833.3,355.2],[3835.1,359],[3842.5,357.3],[3854.8,361.3],
    [3861.6,366.3],[3864.4,365.1],[3866.7,368.6],[3880,376.6],[3889.7,391.9],
    [3896.4,392.5],[3901.9,387.6],[3906.5,392.5],[3910.6,391],[3910.8,387.7],
    [3907.7,385.5],[3908.8,381],[3906.3,380],[3903.8,384.3],[3900.7,384.5],
    [3895.8,379],[3897,375.6],[3893.4,377.4],[3890.3,371.1],[3882.8,367],
    [3884.1,363.8],[3880.1,365.7],[3880.1,362.1],[3876.8,358.6],[3872.6,359.7],
    [3868,356.5],[3864.3,359.4],[3857.4,360.3],[3851.6,356],[3847.4,356.3],[3847.4,350.9]],cove);
  // OSM tennis grounds 493480020, 1189061520 and 169669568.
  sportCourt(deck,[[3746.1,320],[3757.8,354.7],[3774.6,349],[3762.9,314.4]],'tennis',cove+.11);
  sportCourt(deck,[[3762.9,314.4],[3774.6,349],[3791.4,343.4],[3779.7,308.8]],'tennis',cove+.11);
  sportCourt(deck,[[3980.2,766.2],[3982.3,776.8],[4004.3,773],[4002.1,762.1]],'tennis',lake+.11);
  sportCourt(deck,[[4037,816.3],[4040,832],[4073,824.3],[4069.6,808.8]],'tennis',monte+.11);
  // Strips of planting on the high side of Double Cove Place.
  for(const r of [
    [[3991,538.3],[4023.1,553.6],[4050.7,567.4],[4046.3,572.3],[3985.5,544.9]],
    [[3987.7,549.2],[4041.9,574.5],[4038,578.9],[3983.3,555.3]],
    [[3981.1,559.1],[4027.3,579.4],[4022.3,584.6],[3977.8,564.1]],
    [[3981.1,571.7],[4009,583.3],[4005,588.5],[3980.5,579.4]],
  ]) {
    deck.sides(r,16.1,16.64,0x8d735f);
    deck.face(r,16.64,0x668249);
  }
}
