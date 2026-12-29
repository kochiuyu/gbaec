// Survey metres from © OpenStreetMap contributors (ODbL), matched
// against the road and footway splines in ma-on-shan-town.json.
// Only signed crossing types with an actual footway intersection.
// x, z, walking direction, half span, shear of road edge, pole mask.
// A negative mask denotes an unsignalled zebra crossing.
const crossings=[
  [2385.7,1382.8,-2.727,4.07,-0.191,3],
  [2629.4,1861.7,2.049,3.6,-0.024,3],
  [2572.4,1688.3,-2.721,3.63,0.131,3],
  [3587.8,982.6,-0.521,3.62,0.107,2],
  [3582.7,942.7,0.826,4.08,-0.196,1],
  [2354.3,1405.0,-1.266,3.17,-0.213,1],
  [1824.4,3192.3,-2.651,4.0,-0.034,3],
  [1585.0,3164.6,-0.825,3.6,0.025,3],
  [2382.9,1440.7,-2.688,4.0,0.046,3],
  [1984.2,3266.0,1.008,2.26,-0.115,-1],
  [2610.8,1874.9,0.498,2.25,-0.005,3],
  [2754.5,1296.0,1.268,3.3,-0.002,0],
  [2752.2,1288.6,1.268,3.3,-0.006,0],
  [1836.3,3147.6,-2.593,4.0,-0.005,0],
  [1746.0,3079.8,-2.515,3.6,-0.006,3],
  [2860.4,1680.0,0.029,4.0,-0.036,3],
  [2872.6,1675.9,0.067,4.0,0.014,3],
  [2907.8,1479.2,1.964,3.62,0.104,1],
  [1747.3,3107.9,2.202,3.6,-0.018,3],
  [2632.4,1877.6,2.038,3.6,-0.03,3],
  [3658.4,1108.3,-0.146,3.6,0.045,2],
  [3593.6,954.5,0.819,4.01,-0.056,3],
  [2274.0,2343.2,-1.229,2.55,0.046,3],
  [2257.4,2350.6,0.375,3.3,-0.018,3],
  [2599.2,1875.7,0.52,2.25,0.002,3],
  [2361.8,1425.6,-2.855,4.01,-0.08,3],
  [2372.4,1428.8,-2.855,3.21,-0.561,2],
  [2023.1,2548.6,1.169,3.61,-0.071,3],
  [2559.7,1689.9,-2.838,3.6,-0.023,3],
  [3570.6,987.2,-1.464,2.82,0.114,2],
  [3549.2,930.6,2.496,3.3,0.008,3],
  [3627.1,1095.2,1.222,2.26,-0.087,3],
  [3648.7,1076.8,-0.342,3.6,-0.041,3],
  [3672.6,1083.1,1.369,2.25,0.06,3],
  [3240.7,1322.3,2.383,2.25,-0.061,3],
  [3259.3,1320.0,-2.38,3.6,-0.052,3],
  [2904.5,1487.0,1.964,3.63,0.138,2],
  [2402.4,1404.5,-2.586,4.0,0.005,3],
  [2390.1,1398.7,-2.697,2.85,-0.198,0],
  [1723.4,3109.6,-2.495,3.6,-0.022,3],
  [1844.8,3157.1,-2.612,4.0,0.005,1],
  [1815.6,3181.0,-2.678,4.0,-0.044,2],
  [1852.8,3189.0,-0.877,3.3,0.017,2],
  [4012.7,798.2,1.052,2.62,-0.235,3],
  [4017.4,806.2,1.052,3.63,-0.122,3],
  [3460.6,1249.3,-1.501,3.62,-0.097,1],
];

// Roadside public_transport shelter footprints outside the station model.
// The long axis follows the roof. Orient the back away from the road.
// Last two dimensions locate the posts and the edge of the paving.
const shelters=[
  [1790.21,3221.73,7.38,1.79,2.034,0.5,1.24],
  [1889.65,3092.63,7.56,1.83,-1.024,0,1.65],
  [1896.8,3082.48,7.63,1.89,-0.983,0.5,1.56],
  [1904.13,3072.7,7.57,1.97,-0.983,0,1.49],
  [1742.01,2711.0,7.44,1.84,1.914,0.81,3.13],
  [1842.85,2309.25,7.51,1.84,1.8,0.81,1.74],
  [2254.14,1849.2,7.46,1.8,-1.27,0.79,5],
  [2261.84,1827.25,7.5,1.8,-1.3,0.79,5],
  [2264.54,1818.6,7.54,1.78,-1.3,0.78,5],
  [2270.82,1800.38,7.5,1.87,-1.3,0.82,5],
  [2324.21,1635.95,9.8,1.87,-1.249,0.82,5],
  [2329.59,1620.66,9.71,1.9,-1.246,0.83,5],
  [2507.05,1474.15,9.37,1.5,-2.455,0.66,4.93],
  [2494.9,1464.95,9.66,1.64,-2.519,0.72,5],
  [2485.75,1458.25,5.34,1.58,-2.543,0,5],
  [2486.7,1494.9,8.34,2.06,0.675,0.5,4.14],
  [2477.12,1487.47,7.98,2.08,0.661,0.91,3.68],
  [2729.7,1907.05,10.27,2.06,-2.643,-0.5,4.91],
  [2720.25,1902.05,10.36,2.06,-2.648,-0.5,4.74],
  [2710.65,1897.05,10.36,2.06,-2.648,0,4.51],
  [2698.3,1891.05,10.27,2.06,-2.643,0.5,3.82],
  [2688.6,1885.95,10.27,2.06,-2.643,0.91,3.62],
  [2676.65,1910.85,10.36,2.06,0.494,0.91,4.5],
  [2699.99,1923.36,10.34,2.06,0.494,0.91,4.36],
  [2875.1,1771.15,8.62,2.0,-1.524,0,3.84],
  [2851.4,1755.15,10.22,2.1,1.62,0.93,2.13],
  [2949.15,1390.08,10.26,2.14,-0.91,0.94,3.12],
  [2957.2,1379.2,10.28,2.14,-0.91,0.94,2.69],
  [3501.07,1249.75,10.32,2.06,-2.937,0.5,3.79],
  [3490.53,1247.55,10.32,2.06,-2.937,0.5,3.9],
  [3515.07,1268.85,10.32,2.06,0.205,0.91,5],
  [3531.43,1271.45,10.3,2.0,0.01,0.88,4.38],
  [3601.45,1016.85,10.27,2.08,0.945,0.92,5],
  [3614.18,1034.58,10.32,2.02,0.951,0.79,5],
  [3692.5,837.12,10.29,2.13,2.446,0.94,5],
  [2447.99,1286.84,6.58,2.48,2.367,-0.97,4.28],
  [2022.09,2585.74,12.13,2.16,1.838,0.95,4.1],
  [2294.83,2437.64,9.67,1.75,-0.519,0.77,4.73],
  [2305.02,2431.51,9.23,1.61,-0.522,0.71,4.72],
  [3286.27,1026.9,9.84,1.91,3.05,0.5,2.01],
  // Concrete island canopies at Chevalier Garden (1318431777/78).
  [1994.25,3293.35,23.7,1.85,-.611,0,.95],
  [2001.5,3296.6,15.6,2.03,-.599,0,1.04],
  // Yiu On's long central boarding island, between service lanes 54/55.
  [2593.9,1749.7,29.4,2.28,1.617,0,1.34],
];

const termini=[
  [[1987.7,3261.3],[1931.9,3299],[1934.1,3302.8],[1992.4,3307.4],[2001.4,3305.5],
    [2023.4,3289.5],[2027.2,3283.6],[2027.3,3280.5],[2022.2,3269.6],[2017.6,3265.4],
    [2011,3261.5],[2004.8,3259.5],[1992.7,3259.3]],
  [[2598.9,1716.2],[2590.9,1710.2],[2586.4,1715.3],[2583.2,1722.4],[2579.7,1735.4],
    [2579.1,1750.3],[2580,1761.5],[2590.3,1791],[2597.4,1801.7],[2601.9,1802.8],
    [2605.3,1801],[2606.9,1796],[2606.2,1774.9],[2607.2,1745],[2606.2,1737.9],[2599.6,1725.2]],
];

// Open parking surfaces with a mapped drive. Individual stalls use
// representative spacing along the unobstructed sides of each lot.
const lots=[
  [[[3567.0,766.4],[3573.0,772.8],[3594.6,756.7],[3617.7,736.6],[3610.2,725.3]],[[3613.86,735.42,2.381,6,-1]]],
  [[[1522.3,3299.7],[1565.4,3253.9],[1556.0,3246.3],[1550.0,3243.1],[1518.9,3235.9],[1510.2,3229.9],[1473.7,3266.8]],[[1480.96,3264.19,-0.816,10,-1],[1519.8,3297.24,-0.816,8,1],[1546.02,3269.39,-0.816,9,1]]],
  [[[3798.6,539.1],[3765.4,560.9],[3775.4,575.4],[3811.4,553.6]],[[3808.0,551.65,2.561,8,-1]]],
  [[[3118.8,1154.8],[3153.4,1151.6],[3152.5,1141.4],[3117.9,1144.5]],[[3151.34,1148.37,3.052,12,-1]]],
];

const exclusions=[...termini,...lots.map(([ring])=>ring)].map(r=>{
  const x=r.map(p=>p[0]),z=r.map(p=>p[1]);
  return [Math.min(...x)-2,Math.max(...x)+2,Math.min(...z)-2,Math.max(...z)+2];
});
export function streetClear(x,z) {
  return !exclusions.some(([a,b,c,d])=>x>a && x<b && z>c && z<d) &&
    !shelters.some(([e,s,length])=>Math.abs(e-x)<length/2+4 && Math.abs(s-z)<length/2+4);
}

function frame(x,z,angle) {
  const c=Math.cos(angle),s=Math.sin(angle);
  return (u,v)=>[x+u*c-v*s,z+u*s+v*c];
}

export function streetDetails(district,rectangle) {
  const paint=0xf4f0dc, steel=0x4a5359;
  for(const [x,z,angle,w,skew,signals] of crossings) {
    const deck=district(z), p=frame(x,z,angle);
    // Cover only the width of the street. The walking surface stays
    // continuous across both kerbs and the original route is unchanged.
    const edge=(s,v)=>p(w*s+v*skew,v);
    deck.face([edge(-1,-1.76),edge(-1,1.76),edge(1,1.76),edge(1,-1.76)],4.456,0x4a515a);
    const outer=w-1.5*Math.abs(skew)-.25;
    const n=Math.max(2,Math.floor(2*outer/(signals<0 ? 1.05 : .92)));
    for(let i=0;i<=n;i++) {
      const u=outer*(2*i/n-1);
      deck.face(rectangle(...p(u,0),signals<0 ? .49 : .29,3,angle),4.48,signals<0 ? paint : 0xf3c252);
    }
    if(signals<0) continue;
    for(const side of [-1,1]) {
      if(!(signals & (side<0 ? 1 : 2))) continue;
      const pole=p(side*(w+1+2*skew),side*2);
      deck.sides(rectangle(...pole,.15,.15,angle),4,6.75,steel);
      const head=rectangle(...pole,.29,.4,angle);
      deck.sides(head,6.37,7.19,0x2d353d);
      deck.face(head,7.19,steel);
      const v=frame(...pole,angle);
      for(const [h,tint] of [[6.45,0x5d9884],[6.86,0xb65c4e]]) {
        deck.panel(v(-side*.15,-.12),v(-side*.15,.12),h,h+.24,tint);
      }
    }
  }
  for(const ring of termini) district(ring[0][1]).face(ring,4.22,0x8d9090);
  for(const [x,z,l,w,a,post,pad] of shelters) {
    const deck=district(z), p=frame(x,z,a);
    const floor=rectangle(...p(0,w/4-pad/2),l+.3,pad+w/2,a);
    deck.sides(floor,4,4.405,0xadaaa1);
    deck.face(floor,4.405,0xd4c8b8);
    const n=Math.max(2,Math.round(l/4));
    for(let i=0;i<=n;i++) {
      const pole=rectangle(...p(.8*l*(i/n-.5),post),.17,.2,a);
      deck.sides(pole,4.39,7.18,steel);
    }
    const outline=rectangle(x,z,l,w,a);
    deck.face(outline,7.15,0xd9d9d3);
    deck.sides(outline,7.15,7.37,l>12 ? 0xb6b9b8 : 0x985443);
    deck.face(outline,7.37,0xe2e1da);
    for(let i=1;i<n;i++) deck.face(rectangle(...p(l*(i/n-.5),0),.12,w,a),7.39,0x919a9e);
  }
  for(const [ring,banks] of lots) {
    const deck=district(ring[0][1]);
    deck.face(ring,4.18,0x64696e);
    for(const [x,z,yaw,count,side] of banks) {
      const p=frame(x,z,yaw);
      for(let i=0;i<=count;i++) deck.face(rectangle(...p(i*2.55,0),.13,5,yaw),4.21,paint);
      deck.face(rectangle(...p(count*1.275,side*2.44),count*2.55,.12,yaw),4.21,paint);
    }
  }
}

// The survey tile seam cut two roads by Tai Shui Hang station and split
// four of the viaducts. OSM 406755617, 739045954/55, 755452770,
// 24285413, 87304054, 41856611 and 41887981 supply the missing spans.
const stationRoad=[[1849.1,2983.7],[1869.7,2938.7],[1883.6,2908.5],
  [1888.6,2899],[1900.5,2874.7],[1909.5,2855]];
const southLinks=[
  [3.6,[[1786,3025.2],[1802.8,3002.2],[1813.8,2979.3],[1830.5,2938.8],
    [1853.1,2876.6],[1875,2820]]],
  [3.35,[[1553.2,3178.2],[1557.7,3173.2],[1574.3,3155],[1580.3,3160.4]]],
  [3.35,[[1566,3158],[1574.3,3155]]],
  [3.6,[[1757.4,3115.6],[1805.2,3150.7]]], // Hang Shun Street underpass
  [2.25,[[1913.1,3302.2],[1914,3310.1],[1908.6,3318.4]]],
  [2.25,[[1472.2,3264.6],[1446.8,3302.6],[1397,3357.6]]],
];
export const flyoverStreets=new Set([182,184,185,255,368,369,370,371,372,373,374]);

export function approachClear(x,z,nearLine) {
  if(x>4150 && z<955) return !portals.some(([a,b])=>Math.hypot(a-x,b-z)<11);
  if(x>1920 || z<2790) return true;
  return !nearLine(x,z,stationRoad,10) && !southLinks.some(([w,l])=>nearLine(x,z,l,w+4.5));
}

// The rail island is elevated. The earlier clipped road stopped at
// the canopy, leaving a 142 m gap on the west side of the viaduct.
export function taiShuiHang({deck,offset,along,rectangle,ribbon,nearLine},data) {
  const road=i=>data.streets[i][1];
  const asphalt=0x4a515a, paint=0xf4f1df, edge=0xc6c3bb, beam=0x989993;
  for(const [w,line] of southLinks) {
    ribbon(deck,line,-w-1.21,w+1.21,.24,0xbeb9aa);
    ribbon(deck,line,-w,w,.32,asphalt);
    if(w>3 && line.length>2) along(line,11,(x,z,a)=>deck.face(rectangle(x,z,4,.23,a),4.41,paint));
  }
  const clamp=x=>Math.max(0,Math.min(1,x));
  // Lift both carriageways over Hang Shun Street and the two lower
  // cycle/foot passages. Keep a shared grade where the slip road joins.
  const grade=(x,z)=>6.35*clamp((344-Math.abs(x-z+1496))/150);
  const walkways=[...data.walks,...data.cycles,...data.tracks,...southLinks.map(([,r])=>r)]
    .filter(r=>r.some(([x,z])=>z>2780 && x<2010));
  // At either end of the flyovers, the carriageways merge into the
  // hillside routes. Leave the inner edges open along each merge.
  const north=[[1114.9,3616.9],[1130.4,3598.9],[1154.4,3578.5],[1181.9,3557.4],
    [1261.7,3508.9],[1300.3,3491],...road(368),...road(373).slice(1),...stationRoad.slice(1)];
  const south=[...road(371),[1298,3553.9],[1211.4,3599.3],[1192.3,3609.6],[1188.6,3611.7],[1154,3628.8]];
  const ramps=[...flyoverStreets].map(i=>data.streets[i]);
  function viaduct(line,width,lift,lanes,abutment,joins=[]) {
    const length=[0],samples=[line[0]];
    for(let i=1;i<line.length;i++) {
      const [x,z]=line[i-1],dx=line[i][0]-x,dz=line[i][1]-z;
      const len=Math.hypot(dx,dz),n=Math.ceil(len/11);
      for(let j=1;j<=n;j++) {
        samples.push([x+dx*j/n,z+dz*j/n]);
        length.push(length.at(-1)+len/n);
      }
    }
    const left=offset(samples,-width),right=offset(samples,width);
    if(abutment) {
      left[0]=abutment[1];
      right[0]=abutment[0];
    }
    const y=samples.map(([x,z],i)=>4.32+lift(x,z,length[i]));
    let pier=18;
    for(let i=1;i<samples.length;i++) {
      const k=i-1,len=length[i]-length[k];
      const point=(j,t)=>[left[j][0]+t*(right[j][0]-left[j][0]),
        left[j][1]+t*(right[j][1]-left[j][1]),y[j]];
      const band=(a,b,h,tint)=>deck.face([point(k,a),point(k,b),point(i,b),point(i,a)],h,tint);
      band(0,1,0,asphalt);
      if(y[i]>5.2 || y[k]>5.2) band(0,1,-.82,beam);
      const u=.19/(2*width);
      for(const side of [0,1]) {
        const d=side ? -u : u;
        const a=point(k,side),b=point(i,side);
        if(joins.some(([r,w])=>nearLine(a[0],a[1],r,w) || nearLine(b[0],b[1],r,w))) continue;
        band(side+1.6*d,side+2.6*d,.046,paint);
        deck.panel(a,b,-.82,.62,beam);
        band(side,side+d,.62,edge);
      }
      if(lanes>1) {
        // Continuous pitch through bends, without spanning a curve or
        // changing the elevation of the road paint at a grade break.
        for(let start=Math.floor(length[k]/10)*10;start<length[i];start+=10) {
          if(start+4<=length[k]) continue;
          const p=(s,t)=>point(k,t).map((v,j)=>v+(point(i,t)[j]-v)*clamp((s-length[k])/len));
          const a=.5-u/2,b=.5+u/2;
          deck.face([p(start,a),p(start,b),p(start+4,b),p(start+4,a)],.044,paint);
        }
      }
      if(y[i]<6 || length[i]<pier) continue;
      const [x,z]=samples[i];
      if(walkways.some(r=>nearLine(x,z,r,5)) ||
        (y[i]>6 && ((nearLine(x,z,north,8) || nearLine(x,z,south,8)) && y[i]>grade(x,z)+5.2)) ||
        ramps.filter(([w,r])=>nearLine(x,z,r,w+2)).length>1 ||
        data.streets.some(([w,r],id)=>!flyoverStreets.has(id) && nearLine(x,z,r,w+2))) continue;
      const yaw=Math.atan2(z-samples[k][1],x-samples[k][0]);
      deck.sides(rectangle(x,z,1.55,2.08,yaw),4,y[i]-.5,0xb3afa6);
      deck.sides(rectangle(x,z,1.97,width*1.62,yaw),y[i]-1.2,y[i]-.48,beam);
      pier=length[i]+29;
    }
  }
  const westA=[[1339.6,3472.7],[1303.4,3500.6],[1216.3,3552.1],[1142,3601.6],[1114.9,3616.9]];
  const westB=[[1342.5,3508.8],[1259.3,3556.2],[1187.1,3600.3],[1154,3628.8]];
  const down=x=>6.68*clamp((x-1201)/103);
  viaduct(north,5.5,grade,2,null,[[road(185).slice(-2),3],[westA.slice(-2),6]]);
  viaduct(south,5.5,grade,2,null,[[road(255),3],[westB.slice(-2),6]]);

  // Split each 16 m east abutment of Tate’s Cairn Highway in
  // campus-foothills.js into the two-lane viaduct and the slip road.
  const split=(x,z,e,v)=>t=>[e-(v-z)*t/Math.hypot(e-x,v-z),v+(e-x)*t/Math.hypot(e-x,v-z)];
  const a=split(1176,3054,1314.5,3180.2), b=split(1184,3041,1334.2,3179.6);
  const inbound=[b(2.5),[1378.8,3223.7],[1385.7,3231.5],...road(374),[1423.7,3299.3],
    ...road(372),...road(370).slice(1),...westB.slice(1)];
  const outbound=[a(-2.5),[1351.6,3216.6],[1354.9,3220.7],[1378.8,3256.7],
    ...road(369).slice().reverse(),...westA.slice(1)];
  viaduct(inbound,5.5,down,2,[b(-3),b(8)],[[south.slice(-3),6]]);
  viaduct(outbound,5.5,down,2,[a(-8),a(3)],[[north.slice(0,3),6]]);

  const approach=[b(-5.5),[1385.8,3217.2],[1392.6,3222.2],...road(184),[1432.7,3249.8],
    [1463,3264.7],...road(185)];
  const returnRamp=[a(5.5),[1344.2,3223.6],[1359.7,3254.4],[1369.8,3283.8],
    ...road(182).slice().reverse(),...road(255).slice(0,-1).reverse()];
  // The upper sweep clears the train viaduct as well as the lower ramps.
  viaduct(approach,2.5,(x,z)=>Math.max(grade(x,z),6.68*clamp((1670-x)/64)),1,
    [b(-8),b(-3)],[[north.filter(([x])=>x>1660),6]]);
  viaduct(returnRamp,2.5,(x,z)=>Math.max(grade(x,z),Math.min(15.8,
    6.68+Math.max(0,z-3254)*.065,6.35+Math.max(0,1735-x)*.052)),1,
    [a(3),a(8)],[[south.filter(([x])=>x>1670),6]]);
}

// At Wu Kai Sha the eastbound noise enclosure continues past the
// junction. Both carriageways rise over the two slips and path 1368.
// Split mid-span to match the tangent on the adjoining surface ribbon.
function startOfBridge(line) {
  const [x,z]=line[0], [a,b]=line[1];
  return [x+(a-x)*.65,z+(b-z)*.65];
}

export function surfaceStreet(i,line) {
  if(i===366) return [...line.slice(0,-6),startOfBridge(line.slice(-7))];
  if(i===367) return [startOfBridge([line[5],line[4]]),...line.slice(5)];
  return line;
}

const portals=[
  [4227,865.4,1.26], [4168,945.4,-.325], [4357.4,872.7,2.18], [4375.3,887.1,2.23],
];

export function wuKaiShaBypass({deck,offset,rectangle,nearLine},data) {
  const road=i=>data.streets[i][1];
  const start=surfaceStreet(366,road(366)).at(-1);
  const back=surfaceStreet(367,road(367))[0];
  const grey=0xb0b0ab, paint=0xf1eacf;
  const keepClear=[road(265),road(248),data.walks[1368],data.walks[1386]];
  const grade=x=>4.32+6.35*Math.min(1,Math.max(0,(x-4241)/52),Math.max(0,(4509-x)/89));
  function strip(line,w,raised,roof) {
    const pts=[line[0]];
    for(let i=1;i<line.length;i++) {
      const [x,z]=line[i-1],dx=line[i][0]-x,dz=line[i][1]-z;
      const n=Math.ceil(Math.hypot(dx,dz)/9);
      for(let k=1;k<=n;k++) pts.push([x+k*dx/n,z+k*dz/n]);
    }
    const left=offset(pts,-w),right=offset(pts,w);
    const point=(i,t,h=0)=>[left[i][0]*(1-t)+right[i][0]*t,
      left[i][1]*(1-t)+right[i][1]*t,(raised ? grade(pts[i][0]) : 4.32)+h];
    for(let i=1;i<pts.length;i++) {
      const [x,z]=pts[i];
      const band=(a,b,h,tint)=>deck.face([point(i-1,a),point(i-1,b),point(i,b),point(i,a)],h,tint);
      if(raised) {
        band(0,1,0,0x4a515a);
        band(0,1,-.73,grey);
        band(.03,.05,.06,paint);
        band(.95,.97,.06,paint);
        if(i%2) band(.487,.513,.05,paint);
        for(const side of [0,1]) deck.panel(point(i-1,side),point(i,side),-.74,.62,grey);
        if(i%4===1 && grade(x)>6 && !keepClear.some(r=>nearLine(x,z,r,6))) {
          const yaw=Math.atan2(z-pts[i-1][1],x-pts[i-1][0]);
          deck.sides(rectangle(x,z,1.6,2.2,yaw),4,grade(x)-.63,grey);
        }
      }
      if(!roof || x>4310) continue;
      band(0,1,6.48,0xd4d5cf);
      band(0,1,6.26,0xa7afb3);
      const yaw=Math.atan2(z-pts[i-1][1],x-pts[i-1][0]);
      for(const side of [0,1]) {
        const [u,v,y]=point(i,side);
        deck.sides(rectangle(u,v,.24,.24,yaw),y,y+6.47,0x797f81);
        deck.panel(point(i-1,side),point(i,side),5.91,6.51,0xc1c6c5);
      }
      const [, ,y]=point(i,.5);
      deck.face(rectangle(x,z,.21,w*2,yaw),y+6.52,grey);
    }
  }
  strip([...road(366).slice(-10,-6),start],4.7,false,true);
  strip(road(262),2.8,false,true);
  strip([start,...road(366).slice(-6)],4.7,true,true);
  strip([...road(367).slice(0,5),back],4.7,true,false);

  // OSM tunnels 41888392 and 41888399. Recess the openings behind
  // the concrete headwalls. The land and hillside trails continue above.
  for(const [x,z,a] of portals) {
    const p=frame(x,z,a);
    const box=(u,v,l,w,y,h,t)=>{
      const r=rectangle(...p(u,v),l,w,a);
      deck.sides(r,y,h,t);
      deck.face(r,h,t);
    };
    box(1.8,0,6.3,6.38,4.1,4.34,0x434851);
    box(4.6,0,.7,6.54,4.2,9.84,0x20252a);
    for(const side of [-1,1]) {
      box(2.1,side*3.60,5.65,.76,4,9.81,grey);
      deck.panel(p(-.7,side*3.2),p(4.4,side*3.2),4.34,9.75,0x616664);
      box(.15,side*2.43,3.4,.18,4.34,4.39,paint);
    }
    box(1.8,0,7.2,8,9.68,10.41,0xc2c0b6);
    box(2.2,0,5.8,7,10.41,10.59,0x668452);
    const crest=[p(5.37,-3.95),p(5.37,3.95)];
    for(const side of [-1,1]) {
      const v=side*3.95;
      deck.slope(p(5.36,v),p(9,v),p(5.36,v),4,10.42,grey);
      const bank=[p(-.71,v),p(5.36,v),p(8.2,v*1.73),p(1.3,v*1.73)];
      deck.face(bank.map(([x,z],i)=>[x,z,i<2 ? 6.22 : 0]),4,0x638542);
      for(const i of [0,1]) deck.slope(bank[i],bank[3-i],bank[i],4,10.23,grey);
    }
    const pt=([x,z],y)=>({x,z,y});
    deck.quad(pt(crest[0],10.42),pt(crest[1],10.42),pt(p(9,3.95),4),pt(p(9,-3.95),4),0x668452);
  }
}
