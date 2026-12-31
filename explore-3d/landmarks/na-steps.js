// Lands Department 3D Pedestrian Network, EPSG:2326, routes 150001301,
// 150001297 and 150001045. The Z values are landing heights in mPD.
// The stair counts and rails are estimated except where noted below.
import { SCALE, surveyToScene, box } from './survey-building.js';
import { HARMONY_MPD } from './na-terrain.js';

// Approach from the south of the banyan well. Keep both edges at the
// pavilion lip, recessed 14 mm to avoid a coplanar overlap.
const stations = [
  [572.05,1521.98,HARMONY_MPD-.014], [573.42,1521.25,HARMONY_MPD-.014],
  [578.31,1518.63,139.95], [583.70,1517.31,137.06],
  [583.86,1518.62,137.08], [583.30,1519.65,137.13],
  [587.35,1521.20,134.65], [588.38,1518.78,133.82],
  [589.40,1518.85,133.75], [594.36,1522.07,130.95],
  [597.25,1525.08,129.12], [597.49,1525.81,128.84],
  [598.46,1526.60,128.03], [614.05,1526.91,128.03],
];

// Stop before the west entrance, which has its own facade collision.
export const NEW_ASIA_STAIR_WALK = [
  [572.4,1521.8], ...stations.slice(1,-1).map(([e,s]) => [e,s]), [613.4,1526.90],
];

export const CHIH_HSING_RAMP_WALK = [
  [557.76,1542.35], [559.57,1542.35], [559.57,1552.50],
  [561.58,1552.50], [561.58,1555.28], [565.35,1555.28],
];

export function nearNewAsiaSteps(e, s) {
  if (e < 570 || e > 617 || s < 1514 || s > 1530) return false;
  for (let i=1; i<stations.length; i++) {
    const [x,z] = stations[i-1], dx = stations[i][0]-x, dz = stations[i][1]-z;
    const t = Math.max(0,Math.min(1, ((e-x)*dx + (s-z)*dz)/(dx*dx + dz*dz)));
    if (Math.hypot(e-x-dx*t,s-z-dz*t) < 2.7) return true;
  }
  return false;
}

export function addNewAsiaSteps(THREE, root, getGroundY) {
  const stairs = new THREE.Group();
  stairs.name = 'harmony-grace-tien-steps';
  root.add(stairs);
  // Work in survey metres and use a common mitre on each landing. Give
  // the narrowest inside corner a positive tread length on both sides.
  const centres = stations.slice(0,-1).map(([e,s,h]) => new THREE.Vector3(e,h,s));
  // I397123133907063A0, LandsD sheet 7-NE-17C tile 20. Flare the landing
  // into the 2.29 m clear opening between the bridge parapets. Keep the
  // network Z and stop at the modelled facade, 0.52 m short of the OBJ.
  const deck = stations.at(-1)[2];
  const depth = .687, upstand = .584;
  const concrete = new THREE.MeshStandardMaterial({ color: 0x908b7e, roughness: .82 });
  centres.push(new THREE.Vector3(599.63,deck,1526.80), new THREE.Vector3(614.05,deck,1526.70));
  const span = centres.length - 1;
  const normals = centres.slice(1).map((p,i) =>
    new THREE.Vector3(centres[i].z-p.z,0,p.x-centres[i].x).normalize());
  const edges = centres.map((p,i) => {
    if (i >= span-1) return [-1.145,1.145].map(d => p.clone().addScaledVector(normals[span-1],d));
    const a = normals[i-1] || normals[0], b = normals[i] || a;
    const m = a.clone().add(b).multiplyScalar(.78/(1+a.dot(b)));
    return [p.clone().sub(m),p.clone().add(m)];
  });
  const top = [], stone = [], iron = [], noses = [];
  const fixed = (p,h) => p.clone().setY(h);
  const shifted = (p,dy) => fixed(p,p.y+dy);
  const ground = p => getGroundY(...surveyToScene(p.x,p.z))/SCALE+12;
  const quad = (list,a,b,c,d) => {
    for (const p of [a,b,c,a,c,d]) {
      const [x,z] = surveyToScene(p.x,p.z);
      list.push(x,(p.y-12)*SCALE,z);
    }
  };
  // Batch the two runs of square-section rail and their uprights.
  function tube(a,b,r) {
    const dir = b.clone().sub(a).normalize();
    const u = Math.abs(dir.y) > .99 ? new THREE.Vector3(1,0,0)
      : new THREE.Vector3(-dir.z,0,dir.x).normalize();
    const v = dir.clone().cross(u);
    const ring = (p) => [[-r,-r],[r,-r],[r,r],[-r,r]].map(([x,y]) =>
      p.clone().addScaledVector(u,x).addScaledVector(v,y));
    const lo = ring(a), hi = ring(b);
    quad(iron,...hi);
    for (let i=0; i<4; i++) {
      const j = (i+1)%4;
      quad(iron,lo[i],lo[j],hi[j],hi[i]);
    }
  }
  for (let i=1; i<centres.length; i++) {
    const a = centres[i-1], b = centres[i], drop = a.y-b.y;
    const raised = i === span;
    const length = Math.hypot(b.x-a.x,b.z-a.z);
    const flight = i >= 3 && drop > .12;
    const count = flight ? Math.round(drop/.165) : Math.ceil(length/.55);
    const section = t => edges[i-1].map((p,j) => p.clone().lerp(edges[i][j],t));
    for (let j=0; j<count; j++) {
      const [u,v] = section(j/count), [endL,endR] = section((j+1)/count);
      const w = flight ? fixed(endL,u.y) : endL, q = flight ? fixed(endR,v.y) : endR;
      quad(top,u,v,q,w);
      if (flight) {
        quad(stone,w,q,endR,endL);
        const inset = (p,r) => shifted(p.clone().lerp(r,.11),.005);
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
    if (i === 1) continue;
    for (const side of [0,1]) {
      const p = edges[i-1][side], q = edges[i][side];
      if (raised) {
        // Low solid upstands with a short dark steel guard above. The
        // infill spacing is indicative, taken from the mesh's rail texture.
        const width = side ? .215 : .244;
        const offset = normals[i-1].clone().multiplyScalar((side ? 1 : -1)*width/2);
        const centre = p.clone().lerp(q,.5).add(offset);
        const [x,z] = surveyToScene(centre.x,centre.z);
        const parapet = box(THREE,stairs,length*SCALE,(depth+upstand)*SCALE,width*SCALE,concrete,
          x,(deck-12+(upstand-depth)/2)*SCALE,z);
        parapet.rotation.y = Math.atan2(p.z-q.z,q.x-p.x);
        const start = p.clone().add(offset), end = q.clone().add(offset);
        // Terminate the higher stair handrail on the start post here.
        tube(shifted(p,-.04),shifted(p,1.06),.032);
        tube(shifted(p,.83),shifted(start,.83),.024);
        tube(shifted(start,.83),shifted(end,.83),.024);
        const bars = Math.ceil(length/.19);
        for (let j=0; j<=bars; j++) {
          const v = start.clone().lerp(end,j/bars);
          tube(shifted(v,.58),shifted(v,.83),j%9 ? .012 : .024);
        }
        continue;
      }
      for (const h of [.54,1.04]) tube(shifted(p,h),shifted(q,h),.025);
      const posts = Math.ceil(p.distanceTo(q)/1.24);
      for (let j=0; j<posts; j++) {
        const v = p.clone().lerp(q,j/posts);
        tube(shifted(v,-.06),shifted(v,1.06),.032);
      }
    }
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
  // with a longer handrailed ramp on the left. Its bend and the north
  // riser count are inferred from the available rise and frontage.
  const hostel = [], brick = [];
  const point = (x,z,y) => new THREE.Vector3(x,y,z);
  const rail = (p,q) => {
    for (const h of [.54,1.02]) tube(shifted(p,h),shifted(q,h),.027);
    const n = Math.ceil(p.distanceTo(q)/1.5);
    for (let j=0; j<=n; j++) {
      const post = p.clone().lerp(q,j/n);
      tube(shifted(post,-.04),shifted(post,1.04),.035);
    }
  };
  // Each slab shares its end section with the next. Keep the garden
  // visible below the two bridges, and retain the cut along the path.
  function slab(list,a,b,c,d,bridge=false) {
    quad(list,a,b,c,d);
    const base = p => fixed(p,bridge ? p.y-.26 : Math.min(p.y-.18,ground(p)-.35));
    for (const [p,q] of [[a,b],[b,c],[c,d],[d,a]]) {
      quad(stone,q,p,base(p),base(q));
    }
    if (bridge) quad(stone,base(d),base(c),base(b),base(a));
  }
  const east = (list,x0,x1,z0,z1,h0,h1=h0,bridge=false) =>
    slab(list,point(x0,z0,h0),point(x0,z1,h0),point(x1,z1,h1),point(x1,z0,h1),bridge);
  const south = (list,x0,x1,z0,z1,h0,h1=h0) =>
    slab(list,point(x0,z0,h0),point(x0,z1,h1),point(x1,z1,h1),point(x1,z0,h0));

  // A red paved court at the pavilion, two paths to New Asia Circle
  // and a continuous lower walk at the foot of both stairs.
  const west = 556.75, foot = 558.75, north = 140.48, main = 140.26, sill = 141.28;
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
  south(hostel,west,foot,1530.12,1533.535,140.56,north);
  south(hostel,west,foot,1533.535,1535.5,north);
  south(hostel,west,foot,1535.5,1542.35,north,140.43);
  south(hostel,west,foot,1542.35,1553.27,140.43,main);
  south(hostel,west,foot,1553.27,1557.29,main);
  east(hostel,538.55,544.11,1552.7,1555.94,139.67,139.96);
  slab(hostel,point(544.11,1552.7,139.96),point(544.11,1555.94,139.96),
    point(west,1557.29,main),point(west,1553.27,main));

  function bridge(z0,z1,level,count,end,wall) {
    const dx = (end-foot)/count, dh = (sill-level)/count;
    for (let i=0; i<count; i++) {
      const x = foot+i*dx, y = level+(i+1)*dh;
      east(hostel,x,x+dx,z0,z1,y);
      const h = y+.004;
      quad(noses,point(x,z0,h),point(x,z1,h),point(x+.045,z1,h),point(x+.045,z0,h));
    }
    east(hostel,end,wall,z0,z1,sill,sill,true);
    for (const z of [z0,z1]) {
      // Guard the high ramp edge, leaving its upper turn unobstructed.
      const byRamp = z === 1553.27;
      rail(point(foot,z,byRamp ? sill : level),point(end,z,sill));
      rail(point(byRamp ? 562.4 : end,z,sill),point(wall,z,sill));
    }
  }
  bridge(1533.535,1534.925,north,5,560.4,564);
  bridge(1553.27,1557.29,main,6,560.7,566);

  // Ramp up the northern edge of the main entrance. Level landings
  // leave room to turn at both ends without crossing a handrail.
  const bend = 1551.73, start = 1543.17, low = 140.43;
  south(hostel,foot,560.39,1541.53,start,low);
  south(hostel,foot,560.39,start,bend,low,sill);
  south(hostel,foot,560.39,bend,1553.27,sill);
  east(hostel,560.39,562.4,bend,1553.27,sill);
  for (const e of [foot,560.39]) {
    rail(point(e,start,low),point(e,bend,sill));
    if (e===foot) rail(point(e,bend,sill),point(e,1553.27,sill));
    else rail(point(e,1541.53,low),point(e,start,low));
  }
  rail(point(foot,1541.53,low),point(560.39,1541.53,low));
  rail(point(560.39,bend,sill),point(562.4,bend,sill));
  rail(point(562.4,bend,sill),point(562.4,1553.27,sill));
  finish('chih-hsing-entries',hostel,0xd2cabc).userData.walkDeck = 'terrace';
  finish('chih-hsing-court',brick,0x9f5643).userData.walkDeck = 'terrace';
  finish('harmony-treads',top,0xcac3b3).userData.walkDeck = 'terrace';
  finish('harmony-risers',stone,concrete);
  finish('harmony-nosings',noses,0xf3e7bf);
  finish('harmony-handrails',iron,0x496362);
  // The last level approach spans an increasingly steep drop to Cheng
  // Ming Link. Keep the bank visible beneath the deck between piers.
  for (const t of [.25,.56,.87]) {
    const p = centres.at(-2).clone().lerp(centres.at(-1),t);
    const [x,z] = surveyToScene(p.x,p.z);
    const y = (p.y-12-depth)*SCALE, base = getGroundY(x,z)-.42;
    box(THREE,stairs,.47*SCALE,y-base,1.08*SCALE,concrete,x,(base+y)/2,z);
  }
}
