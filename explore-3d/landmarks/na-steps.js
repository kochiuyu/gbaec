// Lands Department 3D Pedestrian Network, EPSG:2326, routes 150001301,
// 150001297 and 150001045. The Z values are landing heights in mPD.
// The stair counts and rails are estimated except where noted below.
import { SCALE, surveyToScene, box, extrudeLocalRing } from './survey-building.js';
import { HARMONY_MPD } from './na-terrain.js';

// Approach from the south of the banyan well. Keep both edges at the
// pavilion lip, recessed 14 mm to avoid a coplanar overlap.
// 150001297 ends at 128.84. Link 150001045 is a path, not another
// stair. Its 128.03 mPD would bury the apron in the bank. The 0.5 m
// CEDD surface samples rise from ~128.6 by the abutment to ~128.9 by
// the hall. Fit a short, gently sloping apron to the last mapped step.
const deckWest = 128.68, deckEast = 128.87;
const stations = [
  [572.05,1521.98,HARMONY_MPD-.014], [573.42,1521.25,HARMONY_MPD-.014],
  [578.31,1518.63,139.95], [583.70,1517.31,137.06],
  [583.86,1518.62,137.08], [583.30,1519.65,137.13],
  [587.35,1521.20,134.65], [588.38,1518.78,133.82],
  [589.40,1518.85,133.75], [594.36,1522.07,130.95],
  [597.25,1525.08,129.12], [597.49,1525.81,128.84],
  [598.46,1526.60,128.74], [614.05,1526.91,deckEast],
];

// Stop before the west entrance, which has its own facade collision.
export const NEW_ASIA_STAIR_WALK = [
  [572.4,1521.8], ...stations.slice(1,-1).map(([e,s]) => [e,s]), [613.4,1526.90],
];

export const CHIH_HSING_RAMP_WALK = [
  [544.11,1555.65], [545.20,1554.04], [560.40,1554.04],
  [561.58,1555.28], [565.35,1555.28],
];

// Shared by the rendered steelwork and the Ground view clearance test.
// Keep the joins open between the top of the ramp and the main bridge.
const foot = 558.75, northEdges = [1533.535,1534.925];
const pier = [622.14,1531.19], radius = .586;
const start = 545.2, left = 1553.27, split = 1554.81, end = 560.4, right = 1557.29;
// Set the rail ends in from the two corners of the ramp. The approach
// cuts diagonally across the lower landing and exits beside the top step.
const rampFoot = start+.26, rampCrest = end-.20;
// The street panorama looks straight into the brick entrance through
// two steel bollards. Leave the through walk clear on both sides of the
// rectangular lawn, which is enclosed by low white pickets.
// Centre the photo-fitted spacing on the walk from node 774 to 4368.
const gateX = 538.02, gateZ = 1528.62, gateHalf = .84;
const lawn = [[540.9,1530.18],[556.66,1530.18],[556.66,1551.23],[541.6,1551.23]];
const fence = lawn.map((corner,i) => [corner,lawn[(i+1)%lawn.length]]);
const guards = [
  ...fence,
  ...northEdges.map(z => [[foot,z],[564,z]]),
  [[rampFoot,left],[566,left]], [[rampFoot,split],[rampCrest,split]], [[foot-.30,right],[566,right]],
];

// I397123133907063A0, LandsD sheet 7-NE-17C tile 20. Flare the landing
// into the 2.29 m clear opening between the bridge parapets. Use the
// fitted grade and stop at the modelled facade, 0.52 m short of the OBJ.
const route = [...stations.slice(0,-1), [599.63,1526.80,deckWest], [614.05,1526.70,deckEast]];
// Chainage in metres along each link, elevation at the break and
// estimated risers since the previous break. CEDD 7-NE-17C reveals
// two intermediate rests invisible in the LandsD pedestrian polyline.
// Keep these cross sections separate from the routing vertices.
const profile = new Map([
  [3, [[.31,139.95,0], [5.32,137.06,18]]],
  [6, [[.77,137.13,0], [4.18,134.65,15]]],
  [7, [[.89,134.65,0], [2.44,133.82,5]]],
  [9, [[2.20,132.44,8], [3.22,132.44,0]]],
  [10, [[.41,130.78,1], [1.46,130.78,0]]],
]);
const finalRisers = new Map([[9,9],[10,10],[11,2]]);
const span = route.length - 1;
const normals = route.slice(1).map(([x,z],i) => {
  const dx = x-route[i][0], dz = z-route[i][1], length = Math.hypot(dx,dz);
  return [-dz/length,dx/length];
});
// Share a mitre between flights so there are no gaps at acute bends.
const sides = route.map(([x,z,h],i) => {
  const a = i>=span-1 ? normals[span-1] : normals[i-1] || normals[0];
  const b = i >= span-1 ? a : normals[i];
  const k = (i >= span-1 ? 1.145 : .78)/(1+a[0]*b[0]+a[1]*b[1]);
  return [-1,1].map(sign => [x+sign*k*(a[0]+b[0]),z+sign*k*(a[1]+b[1]),h]);
});
for (let i=2; i<=span; i++) {
  for (const side of [0,1]) guards.push([sides[i-1][side],sides[i][side]]);
}

export function newAsiaStepsBlocked(e,s) {
  if (e>621 && e<623 && Math.hypot(e-pier[0],s-pier[1]) < radius+.23) return true;
  if (e<537 || e>615 || s<1515 || s>1558) return false;
  if (Math.hypot(e-gateX,Math.abs(s-gateZ)-gateHalf)<.26) return true;
  return guards.some(([[x,z],[u,v]]) => {
    const dx=u-x, dz=v-z;
    const t=Math.max(0,Math.min(1,((e-x)*dx+(s-z)*dz)/(dx*dx+dz*dz)));
    return Math.hypot(e-x-dx*t,s-z-dz*t) < .23;
  });
}

// LandsD 7-NE-17C, tile 20, I397313132507063A0. Carry the skewed ends
// through the last half metre to meet the simplified hostel walls. Both
// doors are internal, so the public walking surface stays on the street.
function addChengMingFootbridge(THREE,root) {
  const group = new THREE.Group();
  group.name = 'cheng-ming-link-footbridge';
  root.add(group);
  const ring = [[618.04,1528.96],[621.92,1528.96],[631.27,1538.37],[631.27,1542.26]];
  const local = ring.map(([e,s]) => surveyToScene(e,s));
  const m = color => new THREE.MeshStandardMaterial({ color, roughness: .78 });
  const ivory = m(0xdad7c8), glass = m(0x54747c), metal = m(0x88979e);
  const y = h => (h-12)*SCALE;
  for (const [low,high,material] of [
    [128.24,129.24,ivory], [129.24,131.58,glass], [131.58,132.04,ivory],
  ]) {
    const part = extrudeLocalRing(THREE,local,(high-low)*SCALE,material);
    part.position.y = y(low);
    group.add(part);
  }
  // The LandsD facade texture has a narrow row of opening lights above
  // the larger panes. There are fewer bays along the shorter north face.
  for (const [i,j,bays,side] of [[0,3,7,1],[1,2,4,-1]]) {
    const [e,s] = ring[i], dx = ring[j][0]-e, dz = ring[j][1]-s;
    const length = Math.hypot(dx,dz);
    const trim = (t,h,w,d) => {
      const [x,z] = surveyToScene(e+dx*t-side*dz*.04/length,s+dz*t+side*dx*.04/length);
      box(THREE,group,w*SCALE,d*SCALE,.13*SCALE,metal,x,y(h),z,false).rotation.y = -Math.atan2(dz,dx);
    };
    for (const h of [129.24,131.04,131.58]) trim(.5,h,length,.08);
    for (let k=1; k<bays; k++) trim(k/bays,130.41,.16,2.4);
  }
  const [x,z] = surveyToScene(...pier);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius*SCALE,radius*SCALE,
    (127.4-117.34)*SCALE,12),metal);
  shaft.position.set(x,y((117.34+127.4)/2),z);
  shaft.castShadow = shaft.receiveShadow = true;
  group.add(shaft);
  box(THREE,group,1.32*SCALE,.88*SCALE,2.72*SCALE,ivory,x,y(127.82),z).rotation.y = -Math.PI/4;
}

export function nearNewAsiaSteps(e, s) {
  // The bridge passes through the canopy at eye height. Reserve room
  // for the parapets and the crowns of the trees on the bank below.
  if (e>596 && e<616 && Math.abs(s-1526.75)<4.7) return true;
  if (e < 570 || e > 617 || s < 1514 || s > 1530) return false;
  for (let i=1; i<stations.length; i++) {
    const [x,z] = stations[i-1], dx = stations[i][0]-x, dz = stations[i][1]-z;
    const t = Math.max(0,Math.min(1, ((e-x)*dx + (s-z)*dz)/(dx*dx + dz*dz)));
    if (Math.hypot(e-x-dx*t,s-z-dz*t) < 2.7) return true;
  }
  return false;
}

export function addNewAsiaSteps(THREE, root, getGroundY) {
  addChengMingFootbridge(THREE,root);
  const stairs = new THREE.Group();
  stairs.name = 'harmony-grace-tien-steps';
  root.add(stairs);
  const depth = .687, upstand = .584;
  const concrete = new THREE.MeshStandardMaterial({ color: 0x908b7e, roughness: .82 });
  const vector = ([x,z,h]) => new THREE.Vector3(x,h,z);
  const centres = route.map(vector);
  const edges = sides.map(pair => pair.map(vector));
  const top = [], stone = [], iron = [], stainless = [], noses = [], rails = [];
  const fixed = (p,h) => p.clone().setY(h);
  const shifted = (p,dy) => fixed(p,p.y+dy);
  const ground = p => getGroundY(...surveyToScene(p.x,p.z))/SCALE+12;
  const quad = (list,a,b,c,d) => {
    for (const p of [a,b,c,a,c,d]) {
      const [x,z] = surveyToScene(p.x,p.z);
      list.push(x,(p.y-12)*SCALE,z);
    }
  };
  // The stair rails are round. Keep the bridge and hostel sections square.
  const square = [[-1,-1],[1,-1],[1,1],[-1,1]];
  const circle = Array.from({length:8},(_,i) => [Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]);
  function tube(a,b,r,list=iron) {
    const dir = b.clone().sub(a).normalize();
    const u = Math.abs(dir.y) > .99 ? new THREE.Vector3(1,0,0)
      : new THREE.Vector3(-dir.z,0,dir.x).normalize();
    const v = dir.clone().cross(u);
    const shape = list === rails ? circle : square;
    const ring = p => shape.map(([x,y]) =>
      p.clone().addScaledVector(u,x*r).addScaledVector(v,y*r));
    const lo = ring(a), hi = ring(b);
    for (let i=1; i+2<shape.length; i+=2) {
      quad(list,hi[0],hi[i],hi[i+1],hi[i+2]);
      quad(list,lo[i+2],lo[i+1],lo[i],lo[0]);
    }
    for (let i=0; i<shape.length; i++) {
      const j = (i+1)%shape.length;
      quad(list,lo[i],lo[j],hi[j],hi[i]);
    }
  }
  // Split the existing bevels rather than adding new corners. The inside
  // of a hairpin is shorter. Keep each cut on both edges and its midpoint
  // at the measured distance, without inverting treads near the turn.
  function crossSection(i, distance, height) {
    const dir = centres[i].clone().sub(centres[i-1]).setY(0).normalize();
    const station = p => p.clone().sub(centres[i-1]).dot(dir);
    const lo = edges[i-1].map(station), hi = edges[i].map(station);
    const left = THREE.MathUtils.clamp(distance,
      Math.max(lo[0],2*distance-hi[1])+.01, Math.min(hi[0],2*distance-lo[1])-.01);
    return [left,2*distance-left].map((d,j) => edges[i-1][j].clone()
      .lerp(edges[i][j],(d-lo[j])/(hi[j]-lo[j])).setY(height));
  }
  function run(i, start, end, steps) {
    const raised = i === span;
    const length = start[0].distanceTo(end[0]);
    const count = steps || Math.max(1,Math.ceil(length/.55));
    const section = t => start.map((p,j) => p.clone().lerp(end[j],t));
    // The LiDAR break is the intersection of a stair grade with a
    // landing. Centre each riser on its interval, with half a tread at
    // both ends. None of the flat landing is taken up by a sloped face.
    for (let j=0; j<count+(steps ? 1 : 0); j++) {
      const [u,v] = section(steps ? Math.max(0,(j-.5)/count) : j/count);
      const [endL,endR] = section(steps ? Math.min(1,(j+.5)/count) : (j+1)/count);
      if (steps) {
        u.y = v.y = THREE.MathUtils.lerp(start[0].y,end[0].y,j/count);
        endL.y = endR.y = THREE.MathUtils.lerp(start[0].y,end[0].y,Math.min(1,(j+1)/count));
      }
      const w = steps ? fixed(endL,u.y) : endL, q = steps ? fixed(endR,v.y) : endR;
      quad(top,u,v,q,w);
      if (steps && j < count) {
        // Return the pale edge down the riser so it reads when ascending.
        const lipL=shifted(w,-.022), lipR=shifted(q,-.022);
        quad(stone,lipL,lipR,endR,endL);
        quad(noses,shifted(w,.005),shifted(q,.005),lipR,lipL);
        const inset = (p,r) => shifted(p.clone().lerp(r,j ? .11 : .22),.005);
        quad(noses,inset(w,u),inset(q,v),shifted(q,.005),shifted(w,.005));
      }
      const toe = p => fixed(p,raised ? p.y-depth : Math.min(p.y-.25,ground(p)-.25));
      if (raised) {
        // The two parapets enclose the sides down to the soffit.
        quad(stone,toe(u),toe(w),toe(q),toe(v));
      } else {
        quad(stone,u,w,toe(w),toe(u));
        quad(stone,v,toe(v),toe(q),q);
        if (i===span-1 && j===count-1) quad(stone,w,q,toe(q),toe(w));
      }
    }
    if (i === 1) return;
    for (const side of [0,1]) {
      const p = start[side], q = end[side];
      if (raised) {
        // LandsD I397123133907063A0 dimensions relative to the deck.
        // Both parapets, their single rails and the slab share its grade.
        const width = side ? .215 : .244;
        const [nx,nz] = normals[i-1];
        const offset = new THREE.Vector3(nx,0,nz).multiplyScalar((side ? 1 : -1)*width/2);
        const start = p.clone().add(offset), end = q.clone().add(offset);
        const parapet = box(THREE,stairs,start.distanceTo(end)*SCALE,(depth+upstand)*SCALE,width*SCALE,
          concrete,0,0,0);
        const [x,z] = surveyToScene((start.x+end.x)/2,(start.z+end.z)/2);
        parapet.position.set(x,((start.y+end.y+upstand-depth)/2-12)*SCALE,z);
        parapet.rotation.set(0,Math.atan2(p.z-q.z,q.x-p.x),Math.atan2(q.y-p.y,length),'YXZ');
        tube(shifted(p,-.04),shifted(p,1.06),.032);
        tube(shifted(p,.83),shifted(start,.83),.024);
        tube(shifted(start,.83),shifted(end,.83),.024);
        // The post lines in Grace_Tien_Hall.JPG fit nine regular bays
        // from the hall and a shorter closing panel by the stairs.
        for (let j=0; j<=10; j++) {
          const v = end.clone().lerp(start,Math.min(1,j*.1066));
          tube(shifted(v,.58),shifted(v,.83),.022);
        }
        continue;
      }
      for (const h of [.52,1.04]) tube(shifted(p,h),shifted(q,h),.025,rails);
      // Carry the handrail flat over each rest. Avoid a double post
      // where a new grade break almost coincides with a corner.
      const posts = Math.ceil(p.distanceTo(q)/1.42);
      for (let j=0; j<posts; j++) {
        if (!j && !steps && p.distanceTo(q)<.28) continue;
        const v = p.clone().lerp(q,j/posts);
        const treadY = steps ? THREE.MathUtils.lerp(p.y,q.y,Math.round(j*steps/posts)/steps) : v.y;
        tube(fixed(v,treadY-.012),shifted(v,1.045),.025,rails);
      }
    }
  }
  for (let i=1; i<centres.length; i++) {
    let start = edges[i-1];
    for (const [distance,height,steps] of profile.get(i) || []) {
      const end = crossSection(i,distance,height);
      run(i,start,end,steps);
      start = end;
    }
    run(i,start,edges[i],finalRisers.get(i) || 0);
  }
  // Grace_Tien_Hall.JPG shows two frosted globes above the lower
  // switchback. Their bank positions and heights are photo estimates.
  const poleMat = new THREE.MeshStandardMaterial({color:0x444d52,roughness:.55});
  const globeMat = new THREE.MeshStandardMaterial({color:0xe4e1d1,roughness:.42});
  for (const [e,s,h] of [[589.52,1520.76,4.7],[593.40,1519.81,4.36]]) {
    const [x,z] = surveyToScene(e,s);
    const y = getGroundY(x,z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03*SCALE,.038*SCALE,h*SCALE,10),poleMat);
    pole.position.set(x,y+h*SCALE/2,z);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(.18*SCALE,12,8),globeMat);
    globe.position.set(x,y+h*SCALE,z);
    stairs.add(pole,globe);
  }
  function finish(name,vertices,color) {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geom.computeVertexNormals();
    const mesh = new THREE.Mesh(geom,color.isMaterial ? color : new THREE.MeshStandardMaterial({color,roughness:.82}));
    mesh.name = name;
    mesh.receiveShadow = true;
    stairs.add(mesh);
    return mesh;
  }
  // Chih Hsing Hall. The two bridges cross the lowered garden separately
  // on LandsD sheet 7-NE-17C. The south doorway photo shows six risers,
  // with the long straight ramp on the left. The smaller north flight
  // has an estimated five risers based on the available rise.
  const hostel = [], brick = [];
  const point = (x,z,y) => new THREE.Vector3(x,y,z);
  const rail = (p,q,heights=[.54,1.02],n=Math.ceil(p.distanceTo(q)/1.5)) => {
    for (const h of heights) tube(shifted(p,h),shifted(q,h),.024);
    for (let j=0; j<=n; j++) {
      const post = p.clone().lerp(q,j/n);
      tube(shifted(post,-.04),shifted(post,heights.at(-1)),.024);
    }
  };
  // Each slab shares its end section with the next. Keep the garden
  // visible below the two bridges, and retain the cut along the path.
  function slab(list,a,b,c,d,depth=0) {
    quad(list,a,b,c,d);
    const base = p => fixed(p,depth ? p.y-depth : Math.min(p.y-.18,ground(p)-.35));
    for (const [p,q] of [[a,b],[b,c],[c,d],[d,a]]) {
      quad(stone,q,p,base(p),base(q));
    }
    if (depth) quad(stone,base(d),base(c),base(b),base(a));
  }
  const east = (list,x0,x1,z0,z1,h0,h1=h0,depth=0) =>
    slab(list,point(x0,z0,h0),point(x0,z1,h0),point(x1,z1,h1),point(x1,z0,h1),depth);
  const south = (list,x0,x1,z0,z1,h0,h1=h0) =>
    slab(list,point(x0,z0,h0),point(x0,z1,h1),point(x1,z1,h1),point(x1,z0,h0));

  // A red paved court at the pavilion, two paths to New Asia Circle
  // and a lower walk beside the ramp to the north bridge.
  const west = 556.75, north = 140.48, main = 140.26, sill = 141.28;
  // Follow the red forecourt's south lip, which is skew to the hall.
  // Recess the common edge by a centimetre so the two surfaces meet
  // without flickering. The drop is spread across the whole court.
  const curb = [
    [537.75,1527.08,139.86,139.86], [541.6,1525.38,140.30,140.10],
    [545.6,1526.08,140.52,140.26], [549.2,1526.70,HARMONY_MPD-.01,140.48],
    [554.17,1527.23,HARMONY_MPD-.01,140.56], [foot,1527.67,HARMONY_MPD-.01,140.56],
  ].map(([x,z,h,y]) => [point(x,z,h),point(x,1530.12,y)]);
  for (let i=1; i<curb.length; i++) {
    const [a,b] = curb[i-1], [d,c] = curb[i];
    slab(brick,a,b,c,d);
  }
  south(hostel,west,foot,1530.12,northEdges[0],140.56,north);
  south(hostel,west,foot,northEdges[0],1535.5,north);
  south(hostel,west,foot,1535.5,1542.35,north,140.43);
  // The photo from 2016 shows the handrail starting out in front of
  // the steps. LandsD 150001123 and 150001231 run parallel to each other.
  const low = 140;
  south(hostel,west,foot,1542.35,1551.31,140.43,140.38);
  south(hostel,west,foot,1551.31,left,140.38);
  east(hostel,start,west,1551.31,left,low,140.38);
  east(hostel,538.55,543,1552.7,1555.94,139.67,low);
  east(hostel,543,start,1551.31,right,low);
  east(hostel,start,foot,split,right,low,main);

  function flight(z0,z1,level,count,flare=0) {
    const dx = (end-foot)/count, dh = (sill-level)/count;
    for (let i=0; i<count; i++) {
      const x = foot+i*dx, y = level+(i+1)*dh;
      // The two lowest treads continue past the right rail, just
      // short of the name panel in the Chih Hsing Hall photo.
      const edge = i<2 ? z1+flare : z1;
      east(hostel,x,x+dx,z0,edge,y);
      const h = y+.004;
      quad(noses,point(x,z0,h),point(x,edge,h),point(x+.045,edge,h),point(x+.045,z0,h));
    }
  }
  // B396903132001063A0. Solid depths are 0.66 and 0.68 m respectively.
  flight(...northEdges,north,5);
  east(hostel,end,564,...northEdges,sill,sill,.66);
  for (const z of northEdges) {
    rail(point(foot,z,north),point(end,z,sill));
    rail(point(end,z,sill),point(564,z,sill));
  }
  flight(split,right,main,6,.72);
  east(hostel,end,566,left,right,sill,sill,.68);

  // The 2016 Chih Hsing Hall entrance photo shows a level rest shorter
  // than a single post bay, a flat lead-in and two runs of sloping rail.
  // Fit those proportions to the space available between the bridges.
  const restEnd = 553.61, restHeight = 140.65;
  const ramp = [[start,low],[rampFoot+.30,low],[552.25,restHeight],
    [restEnd,restHeight],[rampCrest,sill],[end,sill]];
  const steel = (p,q,r=.023) => tube(p,q,r,stainless);
  const returnRail = (p,length,h) => {
    const bend = .08;
    const post = point(p.x+length,p.z,p.y);
    let last = shifted(post,h-bend);
    steel(shifted(post,-.025),last);
    for (let j=1; j<=5; j++) {
      const t = j*Math.PI/10;
      const next = point(post.x+bend*(1-Math.cos(t)),post.z,post.y+h-bend*(1-Math.sin(t)));
      steel(last,next);
      last = next;
    }
    steel(last,point(p.x+.30+length,p.z,p.y+h));
  };
  for (const z of [left,split]) returnRail(point(rampFoot,z,low),0,.94);
  for (let i=1; i<ramp.length; i++) {
    const [x0,y0] = ramp[i-1], [x1,y1] = ramp[i];
    east(hostel,x0,x1,left,split,y0,y1);
    if (i===1) continue;
    for (const z of [left,split]) {
      if (z===split && x0===rampCrest) continue;
      const a = point(x0,z,y0), b = point(x1,z,y1);
      const n = y1===y0 ? 1 : 4;
      steel(shifted(a,.94),shifted(b,.94));
      for (let j=1; j<=n; j++) {
        const post = a.clone().lerp(b,j/n);
        steel(shifted(post,-.03),shifted(post,.94));
      }
    }
  }
  // A separate stair-side return and fine vertical bars on the short
  // divider above the six treads. Keep the top landing open to the ramp.
  const bottom = point(foot,right,main), stairTop = point(end,right,sill);
  returnRail(bottom,-.30,1.02);
  steel(shifted(bottom,1.02),shifted(stairTop,1.02));
  for (const z of [left,split]) {
    const guardBase = restHeight+(sill-restHeight)*(foot-restEnd)/(rampCrest-restEnd);
    const a = point(foot,z,guardBase), b = point(rampCrest,z,sill);
    steel(shifted(a,.14),shifted(b,.14));
    for (let j=0; j<12; j++) {
      const v = a.clone().lerp(b,j/12);
      steel(shifted(v,.14),shifted(v,.94),.011);
    }
  }
  for (const z of [left,right]) {
    const a = point(end,z,sill), b = point(566,z,sill);
    for (const h of [.14,1.02]) steel(shifted(a,h),shifted(b,h));
    for (let j=0; j<=40; j++) {
      const v = a.clone().lerp(b,j/40), post = j%10===0;
      steel(shifted(v,post ? -.03 : .14),shifted(v,1.02),post ? .024 : .012);
    }
  }
  // LandsD Streetscape 360 at 22.42139658, 114.20968608. The drop
  // kerb has two rows of four tactile tiles. Fit to the first sloping
  // panel of the court so the tiles sit on the brickwork.
  const entrance = (x,z) => point(x,z,139.86+.24*(x-537.75)/(541.6-537.75));
  for (const z of [gateZ-gateHalf,gateZ+gateHalf]) {
    const p = entrance(gateX,z);
    steel(shifted(p,-.04),shifted(p,1.1),.04);
  }
  const tactile = [];
  for (let i=0; i<2; i++) for (let j=0; j<4; j++) {
    const x = gateX+.09+i*.30, z = gateZ-.60+j*.30;
    quad(tactile,...[[0,0],[0,.292],[.292,.292],[.292,0]].map(([u,v]) =>
      shifted(entrance(x+u,z+v),.008)));
  }
  finish('harmony-tactile',tactile,0xdfba61);
  // About eight slim pickets per bay in the street view. Sample the
  // sloping grass at each post instead of extending a level fence.
  const pickets = [];
  for (const [[x,z],[u,v]] of fence) {
    const bays = Math.round(Math.hypot(x-u,z-v)/1.75);
    let prev;
    for (let i=0; i<=bays*9; i++) {
      const t = i/(bays*9), p = point(x+t*(u-x),z+t*(v-z),0);
      p.y = ground(p);
      if (i<bays*9) {
        const main = i%9===0;
        tube(shifted(p,-.035),shifted(p,main ? .82 : .76),main ? .047 : .018,pickets);
      }
      if (i%9===0) {
        if (prev) for (const h of [.23,.57]) tube(shifted(prev,h),shifted(p,h),.021,pickets);
        prev = p;
      }
    }
  }
  finish('chih-hsing-pickets',pickets,0xebe9dc);
  finish('chih-hsing-steel',stainless,new THREE.MeshStandardMaterial({
    color:0xa4b0b7,roughness:.32,metalness:.36,
  }));
  finish('chih-hsing-entries',hostel,0xd2cabc).userData.walkDeck = 'terrace';
  finish('chih-hsing-court',brick,0x9f5643).userData.walkDeck = 'terrace';
  finish('harmony-treads',top,0xcac3b3).userData.walkDeck = 'terrace';
  finish('harmony-risers',stone,concrete);
  finish('harmony-nosings',noses,0xf3e7bf);
  finish('harmony-handrails',iron,0x496362);
  finish('grace-tien-stair-rails',rails,new THREE.MeshStandardMaterial({
    color:0xabb1b2,roughness:.4,metalness:.29,
  }));
  // The final approach spans an increasingly steep drop to Cheng
  // Ming Link. Keep the bank visible beneath the deck between piers.
  for (const t of [.25,.56,.87]) {
    const p = centres.at(-2).clone().lerp(centres.at(-1),t);
    const [x,z] = surveyToScene(p.x,p.z);
    const y = (p.y-12-depth)*SCALE, base = getGroundY(x,z)-.42;
    box(THREE,stairs,.47*SCALE,y-base,1.08*SCALE,concrete,x,(base+y)/2,z);
  }
}
