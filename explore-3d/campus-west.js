/** Le Cap, on the join between the western CUHK mesh and Kau To.
 * Lands Department building outlines and TopHeight minus BaseHeight,
 * checked against Lands Department imagery at zoom 19. The first number
 * is the house number or 100 + tower number. Then the centre, long axis
 * in degrees, height and inset footprint, all in survey metres.
 * Other wings west of this strip belong to the larger foothills grid.
 */
import * as THREE from 'three';
import { batch, offset, rectangle, windows } from './ma-on-shan.js';

const blocks=[
  [3,-492.2,2130.8,118,11.6,[[-498.2,2135.8],[-493.3,2138.5],[-486.2,2125.8],[-491.4,2123.0]]],
  [5,-485.1,2132.7,118,11.6,[[-491.2,2137.6],[-486.2,2140.4],[-479.1,2127.7],[-484.3,2124.9]]],
  [6,-478.0,2134.4,118,11.6,[[-476.2,2137.3],[-472.0,2129.4],[-477.2,2126.6],[-484.0,2139.5],[-479.2,2142.1],[-476.5,2137.1]]],
  [7,-470.7,2136.1,118,11.6,[[-468.8,2139.2],[-464.5,2131.1],[-470.0,2128.1],[-477.0,2141.1],[-471.8,2143.9],[-469.2,2139.0]]],
  [8,-463.4,2138.1,118,11.6,[[-464.4,2146.0],[-457.1,2133.1],[-462.7,2130.1],[-469.6,2143.1]]],
  [9,-456.6,2141.1,118,11.6,[[-462.8,2146.1],[-457.5,2149.0],[-450.3,2136.2],[-455.9,2133.2]]],
  [10,-450.0,2144.6,118,11.6,[[-448.1,2147.7],[-443.8,2139.6],[-449.3,2136.6],[-456.2,2149.6],[-451.0,2152.4],[-448.4,2147.5]]],
  [11,-443.4,2148.0,118,11.6,[[-449.7,2153.1],[-444.5,2155.9],[-437.1,2143.0],[-442.7,2140.0]]],
  [12,-436.8,2151.5,118,11.6,[[-430.5,2146.5],[-436.1,2143.5],[-443.1,2156.6],[-437.8,2159.4]]],
  [15,-431.2,2157.0,118,11.6,[[-425.3,2152.5],[-430.7,2149.6],[-436.5,2160.4],[-432.7,2162.4],[-433.3,2163.5],[-431.7,2164.4]]],
  [16,-427.8,2164.1,118,11.6,[[-427.7,2170.4],[-422.0,2159.6],[-427.2,2156.8],[-433.5,2168.6],[-432.1,2169.4],[-431.5,2168.3]]],
  [17,-445.0,2206.6,108,11.2,[[-445.1,2202.6],[-446.9,2202.1],[-449.7,2210.9],[-443.6,2212.8],[-440.5,2203.3],[-442.4,2202.7],[-442.1,2201.8],[-444.6,2201.0]]],
  [18,-437.4,2212.0,108,11.2,[[-440.3,2217.2],[-435.2,2218.9],[-433.3,2213.1],[-435.8,2212.3],[-434.1,2206.8],[-437.9,2205.6],[-438.9,2208.7],[-440.6,2208.2],[-442.9,2215.3],[-440.0,2216.2]]],
  [19,-444.2,2185.9,18,11.1,[[-448.5,2183.9],[-450.0,2183.4],[-450.9,2186.3],[-439.0,2190.2],[-437.5,2185.6],[-447.9,2182.1]]],
  [20,-442.6,2181.1,18,11.1,[[-437.4,2185.3],[-435.9,2180.8],[-447.8,2176.9],[-448.7,2179.7],[-447.2,2180.2],[-447.8,2181.8]]],
  [21,-441.0,2176.3,18,11.1,[[-435.8,2180.5],[-434.3,2176.1],[-444.8,2172.6],[-445.4,2174.3],[-446.8,2173.9],[-447.7,2176.6]]],
  [22,-439.4,2171.5,18,11.1,[[-432.7,2171.2],[-444.6,2167.2],[-445.5,2170.2],[-444.1,2170.7],[-444.7,2172.3],[-434.2,2175.8]]],
  [23,-458.3,2167.7,108,11.1,[[-457.7,2173.9],[-454.1,2163.0],[-457.0,2162.1],[-457.5,2163.5],[-459.3,2162.9],[-462.4,2172.4]]],
  [25,-463.1,2166.1,108,11.1,[[-467.1,2170.9],[-462.7,2172.3],[-459.6,2162.8],[-461.2,2162.3],[-460.7,2160.9],[-463.5,2159.9]]],
  [26,-467.5,2163.4,108,11.1,[[-471.5,2168.1],[-467.0,2169.6],[-463.4,2158.6],[-466.2,2157.7],[-466.6,2159.1],[-468.3,2158.5]]],
  [27,-472.2,2161.8,108,11.1,[[-476.2,2166.5],[-471.8,2168.0],[-468.6,2158.4],[-470.4,2157.9],[-469.9,2156.5],[-472.7,2155.6]]],
  [28,-477.0,2160.2,108,11.1,[[-481.0,2165.0],[-476.5,2166.4],[-473.0,2155.5],[-475.7,2154.6],[-476.1,2156.0],[-477.9,2155.4]]],
  [29,-481.7,2158.7,108,11.1,[[-485.7,2163.4],[-481.3,2164.9],[-478.2,2155.3],[-479.8,2154.8],[-479.4,2153.4],[-482.1,2152.5]]],
  [30,-486.8,2158.2,108,11.1,[[-490.8,2162.9],[-486.3,2164.4],[-482.8,2153.5],[-485.5,2152.6],[-486.0,2154.1],[-487.7,2153.5]]],
  [31,-491.5,2156.7,108,11.1,[[-495.5,2161.3],[-491.1,2162.8],[-488.0,2153.4],[-489.6,2152.8],[-489.2,2151.4],[-492.0,2150.5]]],
  [103,-485.4,2191.0,18,19.4,[[-479.5,2186.9],[-479.2,2186.0],[-487.5,2183.3],[-489.1,2182.9],[-489.5,2184.1],[-495.8,2182.0],[-499.5,2193.3],[-475.4,2201.4],[-471.6,2190.0],[-477.9,2187.9],[-477.8,2187.5]]],
  [105,-460.8,2199.2,18,19.4,[[-462.9,2191.4],[-463.2,2192.3],[-464.9,2191.8],[-465.0,2192.2],[-471.3,2190.1],[-475.1,2201.5],[-450.8,2209.6],[-447.0,2198.2],[-453.4,2196.1],[-453.0,2194.9]]],
];

// OSM ways 157658057/8 and 214589614 close the gap in Lai Ping Road.
// Keep the private drive (599554536/41/42) outside the walls of houses
// 19 and 23. These short stretches are scenery, outside campus routing.
const roads=[
  [[-492,2093.4],[-458,2109.7],[-410.5,2137.4]],
  [[-492,2103.4],[-482.1,2103.7],[-458,2109.7]],
  [[-475.8,2178.9],[-460.0,2183.2]],
  [[-431.3,2198.8],[-436,2198.2],[-440.8,2197],[-444.7,2194.8],[-449.3,2192.2],
    [-456,2189.7],[-459.4,2186.9],[-460,2183.2],[-456,2177.7],[-451.6,2168.1],
    [-450.7,2163.9],[-451.6,2160.4],[-455,2157.4],[-459.5,2155],[-464,2153],
    [-467,2152],[-473.3,2150.3],[-489.2,2145.8],[-492,2145.2],[-496.8,2144.2]],
];

const distance=([x,z],[e,s])=>Math.hypot(e-x,s-z);
const cream=0xeee6d6, stone=0xb7a493;

// Sample both margins over the same triangles as the two terrain meshes.
// The end sections touch the 5 m and 4 m strips on the foothills grid.
function drive(deck,line,half,grade) {
  const centre=[line[0]];
  for (let i=1;i<line.length;i++) {
    const a=line[i-1], b=line[i], n=Math.ceil(distance(a,b)/2.5);
    for (let j=1;j<=n;j++) centre.push([
      a[0]+(b[0]-a[0])*j/n, a[1]+(b[1]-a[1])*j/n,
    ]);
  }
  const left=offset(centre,-half),right=offset(centre,half);
  // The two arms of Lai Ping Road meet above a depression in the
  // coarse terrain. Carry the grade from the western deck across it.
  // On the service lane, ease the short step at the campus mesh edge.
  const rim=([x,z])=>{
    const level=grade(x,z)+.47;
    const ramp=half>2 ? 202.85-.176*(x+492)
      : x<-485 ? grade(-490,z)+.47-.19*Math.abs(x+490) : 0;
    return [x,z,Math.max(level,ramp)];
  };
  for (let i=1;i<centre.length;i++) {
    const a=rim(left[i-1]), b=rim(right[i-1]), c=rim(right[i]), d=rim(left[i]);
    deck.face([a,b,c,d],0,half>2 ? 0x50575d : 0x767979);
    deck.panel(a,d,-7,0,stone);
    deck.panel(b,c,-7,0,stone);
  }
}

export function westHills(root,project,scale,ground,relief) {
  const site=new THREE.Group();
  site.name='kau-to-le-cap';
  site.userData.noBatch=true;
  const [x,z]=project(0,0);
  site.position.set(x,0,z);
  site.scale.setScalar(scale);
  const deck=batch(site,'le-cap-terraces');
  const walls=batch(site,'le-cap-villas',windows());
  function grade(e,s) {
    const campus=e>=-490 ? ground(...project(e,s))/scale : 0;
    return Math.max(campus,relief.height(e,s));
  }
  function slab(r,y,top,paint,side) {
    deck.sides(r,y,top,side);
    deck.face(r,top,paint);
  }
  for (const [id,e,s,angle,h,ring] of blocks) {
    const levels=ring.map(p=>grade(...p)), tower=id>100;
    const base=Math.max(...levels)+.1, roof=base+h-.95;
    slab(ring,Math.min(...levels)-.75,base+.46,cream,stone);
    walls.sides(ring,base+.45,roof,id%2 ? 0xe7d7c8 : 0xefe2d5,[cream,stone,cream]);
    slab(ring,roof,roof+.32,id<=16 ? 0xbda998 : 0xada69d,cream);
    const a=angle*Math.PI/180;
    const cap=rectangle(e,s,tower?8.7:3.65,tower?4.65:2.5,a);
    slab(cap,roof+.3,roof+.95,cream,0xd4bdac);
    if (tower) {
      for (const side of [-1,1]) {
        const plant=rectangle(e+side*8*Math.cos(a),s+side*8*Math.sin(a),3.8,3.1,a);
        slab(plant,roof+.3,roof+.89,0x899599,cream);
      }
    }
  }
  roads.forEach((road,i)=>drive(deck,road,i<2?2.5:2,grade));

  // Pool 599554534 sits on a level terrace between the stepped houses
  // and Tower 3. Keep the coping outside the water.
  const pool=[[-493,2170],[-478.8,2174],[-480.7,2180.5],[-494.9,2176.5]];
  const rim=pool.map(([e,s])=>[-486.85+1.08*(e+486.85),2175.25+1.16*(s-2175.25)]);
  const y=rim.map(p=>grade(...p)), top=Math.max(...y)+.25;
  slab(rim,Math.min(...y)-1,top,cream,stone);
  deck.face(pool,top+.06,0x3998a5);
  walls.finish();
  deck.finish();
  root.add(site);
}
