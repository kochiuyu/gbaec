import { batch } from '../harbour-mesh.js';
import { SCALE } from './survey-building.js';

// Lands Department basemap and orthophoto, 7-NE-22A and 7-NE-22C. Breaks are
// intentional. Leave both flanks of the west stand open and preserve the
// gates facing Station Road, the bridge and the northern lakeside path.
const runs = {
  stand: [[447.7,2267.2],[448.6,2294.9],[442.5,2295.1]],
  bank: [[448.6,2294.9],[453.8,2306.9],[459.1,2316.4],[466.7,2326.7],
    [470.4,2336.9],[472.5,2345.1]],
  south: [[472.5,2345.1],[480.0,2344.64],[533.0,2341.4]],
  bend: [[535.1,2341.3],[537.6,2341.1],[542.6,2337.1],[546.0,2332.1]],
  east: [[548.8,2326.8],[556.0,2309.2],[555.8,2290.0],[554.3,2243.0],
    [552.6,2192.6],[550.9,2183.1],[549.8,2179.4]],
  north: [[548.3,2177.2],[543.9,2171.1],[540.4,2167.0],[532.0,2161.1],
    [524.5,2156.5],[515.0,2153.2],[501.6,2152.1],[489.5,2153.1],[477.9,2158.1]],
  corner: [[472.6,2160.6],[470.1,2167.4],[458.2,2167.8],[457.8,2162.4],[455.1,2162.4]],
  west: [[452.8,2162.5],[450.0,2162.7],[443.9,2162.9],[446.1,2227.0]],
  service: [[440.4,2295.1],[433.6,2295.3]],
};

// Keep the chain link legible close up. At distance the mipmaps average
// the two diagonal wires, avoiding aliasing and individual wire geometry.
function wireMap(THREE) {
  const n = 32, pixels = new Uint8Array(n*n*4).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.min(Math.abs(x-y), n-Math.abs(x-y), Math.abs((x+y)%n - n/2));
    pixels[4*(y*n+x)+3] = d === 0 ? 235 : d === 1 ? 148 : 0;
  }
  const texture = new THREE.DataTexture(pixels, n, n);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function addLingnanFences(THREE, stadium, toScene, getGroundY) {
  const group = new THREE.Group();
  group.name = 'lingnan-perimeter';
  group.scale.setScalar(SCALE);
  stadium.add(group);
  const frame = batch(group, 'lingnan-posts-and-floodlights');
  const wire = batch(group, 'lingnan-chain-link', wireMap(THREE));
  const silver = 0x91a29f, cable = 0x4d6261, gate = 0x2e4543;
  const up = new THREE.Vector3(0,1,0), east = new THREE.Vector3(1,0,0);
  const lift = (point,h) => point.clone().addScaledVector(up,h);
  // Seat the posts on the actual banks. The west fence is uphill from
  // the pitch, whereas the east fence follows the lower lakeside verge.
  function foot(e,s) {
    const [x,z] = toScene(e,s);
    return new THREE.Vector3(x,getGroundY(x,z),z).sub(stadium.position).divideScalar(SCALE);
  }
  function bar(a,b,width,tint,depth=width) {
    const axis = b.clone().sub(a).normalize();
    const u = axis.clone().cross(Math.abs(axis.y)>.99 ? east : up).normalize();
    const v = axis.clone().cross(u).multiplyScalar(depth/2);
    u.multiplyScalar(width/2);
    const corners = p => [[1,1],[-1,1],[-1,-1],[1,-1]].map(([m,n]) =>
      p.clone().addScaledVector(u,m).addScaledVector(v,n));
    const lo = corners(a), hi = corners(b);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      frame.quad(lo[i],lo[j],hi[j],hi[i],tint);
    }
    // Only cap exposed ends. The cables terminate within each post.
    if (width>=.077) {
      frame.quad(...lo.reverse(),tint);
      frame.quad(...hi,tint);
    }
  }

  // Chung_Chi_Signature_201602.jpg and CUStadium.jpg on Wikimedia Commons:
  // capped metal uprights, paired diagonal stays, darker gate frames.
  // Heights and bay spacing are estimates. The upper edge projects
  // above the 2.5 m stone lettering in the 24 mm equivalent view even
  // though it stands about 5 m behind it. Use taller nets at the ends.
  const height = 2.35, endHeight = 3.25;
  function panel(a,b,low,high) {
    const spans = Math.hypot(b.x-a.x,b.z-a.z)/.12;
    wire.panel([a.x,a.z,0],[b.x,b.z,b.y-a.y],a.y+low,a.y+high,0x203634,spans,(high-low)/.12);
  }
  function post(p,end,h) {
    bar(lift(p,-.17),lift(p,h+.08),end ? .125 : .087,end ? gate : silver);
  }
  for (const run of Object.values(runs)) {
    const h = run===runs.south || run===runs.north ? endHeight : height;
    let a = foot(...run[0]);
    // Both ends of the bank share the adjoining corner post.
    if (run!==runs.bank) post(a,true,h);
    for (let i=1;i<run.length;i++) {
      const [e,s] = run[i-1], [u,v] = run[i];
      // Shorten the bays across the steep western bank. Anchor the
      // diagonal stays at ground level between posts, following the slope.
      const bank = run===runs.bank || (run===runs.south && i===1);
      const spacing = bank ? 1.25 : h===endHeight ? 2.55 : 2.15;
      const bays = Math.ceil(Math.hypot(u-e,v-s)/spacing);
      const seat = k => foot(e+(u-e)*k/bays,s+(v-s)*k/bays);
      for (let j=1;j<=bays;j++) {
        const b = seat(j);
        const last = j===bays && i===run.length-1;
        if (!last || run!==runs.bank) post(b,last,h);
        panel(a,b,.045,h);
        bar(lift(a,h),lift(b,h),.041,cable);
        bar(lift(a,.07),lift(b,.07),.026,cable);
        if ((j-1)%7===0) bar(lift(a,h*.52),lift(seat(j-.47),-.06),.065,silver);
        if (j===bays || j%7===0) bar(lift(b,h*.52),lift(seat(j-.53),-.06),.065,silver);
        a = b;
      }
    }
  }

  // The two wide openings have mesh leaves folded back into the field.
  // Keep the centre clear in Ground view, including the collision mesh.
  for (const [start,end] of [[runs.bend,runs.east],[runs.north,runs.corner]]) {
    const a = foot(...start.at(-1)), b = foot(...end[0]);
    const along = b.clone().sub(a).setY(0);
    const inward = along.clone().cross(up).negate().normalize();
    for (const [p,side] of [[a,-1],[b,1]]) {
      const q = p.clone().addScaledVector(inward,1.55).addScaledVector(along,side*.41);
      bar(lift(q,.12),lift(q,height),.077,gate);
      for (const h of [.13,.89,1.64,height]) bar(lift(p,h),lift(q,h),.065,gate);
      panel(p,q,.13,height);
    }
  }

  // Four masts per touchline in the aerial. The two tiers of twin lamps
  // and slender crossarms are visible in CUHK_LingnanStadium.JPG.
  for (const [e,s] of [
    [456.2,2197.8],[457.7,2229.5],[459.4,2276.1],[460.1,2298.7],
    [549.5,2191.0],[551.7,2218.5],[553.4,2262.0],[554.0,2284.5],
  ]) {
    const p = foot(e,s), side = e<500 ? 1 : -1;
    bar(lift(p,-.1),lift(p,.57),.48,0xb1b5b0);
    bar(lift(p,.57),lift(p,11.45),.21,0xcbd0ce);
    for (const h of [10.35,11.18]) {
      const arm = lift(p,h);
      bar(arm.clone().setZ(p.z-.82),arm.clone().setZ(p.z+.82),.12,silver);
      for (const dz of [-.53,.53]) {
        const lamp = lift(arm,.3).setZ(p.z+dz);
        const rim = lamp.clone().addScaledVector(east,.42*side).addScaledVector(up,-.14);
        bar(lamp,rim,.46,0x57656c,.37);
        bar(rim,rim.clone().addScaledVector(east,.045*side).addScaledVector(up,-.015),.4,0xfffce2,.31);
      }
    }
  }
  frame.finish();
  wire.finish(true);
  const mesh = group.getObjectByName('lingnan-chain-link');
  mesh.material.transparent = true;
  mesh.material.depthWrite = false;
  mesh.material.forceSinglePass = true;
}
