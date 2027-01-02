import { batch } from '../harbour-mesh.js';
import { wireMesh } from './wire-mesh.js';
import { SCALE } from './survey-building.js';

// Lands Department basemap and orthophoto, 7-NE-22A and 7-NE-22C. Breaks are
// intentional. Leave both flanks of the west stand open and preserve the
// gates facing Station Road, the bridge and the northern lakeside path.
const runs = {
  stand: [[447.7,2267.2],[448.6,2294.9],[442.5,2295.1]],
  bank: [[448.6,2294.9],[453.8,2306.9],[459.1,2316.4],[466.7,2326.7],
    [470.4,2336.9],[472.5,2345.1]],
  south: [[472.5,2345.1],[480.0,2344.64],[505.8,2343.06],[512.7,2342.64],[533.0,2341.4]],
  bend: [[535.1,2341.3],[536.6,2339.3],[540.5,2335.5],[545.5,2331.3],[546.46,2331.18]],
  east: [[548.66,2326.51],[549.19,2325.42],[556.0,2309.2],[555.8,2290.0],[554.3,2243.0],
    [552.6,2192.6],[550.9,2183.1],[549.8,2179.4]],
  north: [[548.3,2177.2],[543.9,2171.1],[540.4,2167.0],[532.0,2161.1],
    [524.5,2156.5],[515.0,2153.2],[501.6,2152.1],[489.5,2153.1],[477.9,2158.1]],
  corner: [[472.6,2160.6],[470.1,2167.4],[458.2,2167.8],[457.8,2162.4],[455.1,2162.4]],
  west: [[452.8,2162.5],[450.0,2162.7],[443.9,2162.9],[446.1,2227.0]],
  service: [[440.4,2295.1],[433.6,2295.3]],
};

export function addLingnanFences(THREE, stadium, toScene, getGroundY) {
  const group = new THREE.Group();
  group.name = 'lingnan-perimeter';
  group.scale.setScalar(SCALE);
  stadium.add(group);
  const frame = batch(group, 'lingnan-posts-and-floodlights');
  const wire = wireMesh(THREE, group, 'lingnan-chain-link');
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

  // The south mesh clears the 2.5 m stone lettering about 5 m in
  // front of it. At Station Road the July 2023 point returns put the
  // jamb near 3.2–3.3 m and the gate leaves below it. See the survey
  // comparisons and the less certain side heights in university-station.md.
  const height = 2.35, endHeight = 3.25, eastHeight = 2.80, ballStop = 3.50;
  function panel(a,b,low,high) {
    const spans = Math.hypot(b.x-a.x,b.z-a.z)/.12;
    wire.panel([a.x,a.z,0],[b.x,b.z,b.y-a.y],a.y+low,a.y+high,0x203634,spans,(high-low)/.12);
  }
  function post(p,end,h,tint=silver) {
    bar(lift(p,-.17),lift(p,h+.08),end ? .125 : .087,end ? gate : tint);
  }
  for (const run of Object.values(runs)) {
    const tall = run===runs.south || run===runs.north || run===runs.bend;
    const typical = tall ? endHeight : run===runs.east ? eastHeight : height;
    const dark = run===runs.bend || run===runs.east;
    const steel = dark ? gate : silver;
    let a = foot(...run[0]);
    // Both ends of the bank share the adjoining corner post.
    if (run!==runs.bank) post(a,true,run===runs.east ? endHeight-.08 : typical);
    for (let i=1;i<run.length;i++) {
      const [e,s] = run[i-1], [u,v] = run[i];
      // The higher net continues behind the basketball courts and
      // steps down to the touchline fence north of the palms.
      const byCourts = run===runs.east && i<=3;
      const h = byCourts ? ballStop : typical;
      // A closed wicket sits beside the wide, open Station Road gate.
      if (run===runs.east && i===1) {
        const b=foot(u,v);
        post(b,false,h,gate);
        panel(a,b,.08,2.04);
        for (const y of [.08,1.05,2.04]) bar(lift(a,y),lift(b,y),.055,gate);
        a=b;
        continue;
      }
      // The two stays flanking the stone characters brace away from
      // the lettering. The chain link itself continues behind both.
      const centre = run===runs.south && i===3;
      const bank = run===runs.bank || (run===runs.south && i===1);
      const spacing = bank ? 1.25 : run===runs.bend ? 2.1 : (tall || byCourts) ? 2.5 : 2.15;
      const bays = centre ? 1 : Math.max(1,Math.round(Math.hypot(u-e,v-s)/spacing));
      const seat = k => foot(e+(u-e)*k/bays,s+(v-s)*k/bays);
      for (let j=1;j<=bays;j++) {
        const b = seat(j);
        const last = j===bays && i===run.length-1;
        if (!last || run!==runs.bank) post(b,last,last && run===runs.bend ? h-.08 : h,steel);
        panel(a,b,.045,h);
        bar(lift(a,h),lift(b,h),.041,cable);
        bar(lift(a,.07),lift(b,.07),.026,cable);
        if (!centre && run!==runs.bend) {
          if ((j-1)%7===0) bar(lift(a,h*.52),lift(seat(j-.47),-.06),.065,steel);
          if (j===bays || j%7===0) bar(lift(b,h*.52),lift(seat(j-.53),-.06),.065,steel);
        }
        a = b;
      }
    }
  }

  // Swing each pair into the field. Derive the leaf length from the
  // hinge centres so it would meet its opposite when closed.
  for (const [start,end] of [[runs.bend,runs.east],[runs.north,runs.corner]]) {
    const a = foot(...start.at(-1)), b = foot(...end[0]);
    const along = b.clone().sub(a).setY(0);
    const span = along.length()/2-.10;
    along.normalize();
    const inward = along.clone().cross(up).negate();
    const station = start===runs.bend, top = station ? 2.80 : height;
    const mid = (.13+top)/2;
    for (const [p,side] of [[a,-1],[b,1]]) {
      const q = p.clone().addScaledVector(inward,.96*span).addScaledVector(along,side*.28*span);
      bar(lift(q,.12),lift(q,top),.077,gate);
      for (const y of [.13,mid,top]) bar(lift(p,y),lift(q,y),.065,gate);
      if (station) {
        const centre = p.clone().lerp(q,.5);
        bar(lift(centre,.13),lift(centre,top),.06,gate);
        for (const y of [.13,top]) for (const r of [p,q]) {
          bar(lift(centre,y),lift(r,mid),.047,gate);
        }
      }
      panel(p,q,.13,top);
    }
  }

  // The lettering slab in front of the south-east mesh faces Station
  // Road. Keep the top level across the sloping strip of brick paving.
  const left=foot(537.65,2340.32), right=foot(541.50,2336.52);
  const normal=right.clone().sub(left).setY(0).normalize().cross(up);
  const base=Math.max(left.y,right.y);
  const stone=(p,h)=>p.clone().setY(base+h).addScaledVector(normal,-.21);
  bar(stone(left,.08),stone(right,.08),.34,0xa3998c,.84);
  bar(stone(left,1.1),stone(right,1.1),.42,0xd3ccc0,1.24);
  const sign=document.createElement('canvas');
  sign.width=1024;
  sign.height=256;
  const ctx=sign.getContext('2d');
  ctx.fillStyle='#d3ccc0';
  ctx.fillRect(0,0,1024,256);
  ctx.fillStyle='#272c2b';
  ctx.textAlign='center';
  ctx.font='bold 86px sans-serif';
  ctx.fillText('嶺 南 運 動 場',512,108);
  ctx.font='bold 77px serif';
  ctx.fillText('Lingnan Stadium',512,205);
  const lettering=new THREE.CanvasTexture(sign);
  lettering.colorSpace=THREE.SRGBColorSpace;
  const face=batch(group,'lingnan-entrance',lettering);
  const front=p=>[p.x+.005*normal.x,p.z+.005*normal.z];
  face.panel(front(left),front(right),base+.48,base+1.72,0xffffff,1,1);
  face.finish(true);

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
  wire.finish();
}
