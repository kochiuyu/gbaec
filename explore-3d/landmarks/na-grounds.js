// New Asia College, local coordinates in survey metres. The Lands Department
// aerial and CEDD 7NE17C surface/terrain grids put the stage northeast of
// the old map pin, between the Cheng Ming spur and the Ch'ien Mu footpath.
// https://www.na.cuhk.edu.hk/college-life/campus-environment/
// https://www.cuhk.edu.hk/english/images/campus/photos/large/landmarks/12.jpg
// https://www.cuhk.edu.hk/english/images/campus/photos/large/landmarks/14.jpg
import { SCALE, surveyToScene, box, addMesh } from './survey-building.js';

const STAGE = [392.5, 1562.7];
const TOWER = [427, 1604.5];
const RAD = Math.PI / 180;
const FLOOR = 7.2;
const ROWS = 11;
const DEPTH = .81;
const RISE = .3;
const BACK = FLOOR + ROWS * DEPTH + .86;

// The aisles at either end of the seating face onto the stage. Block the
// retaining edges behind and beside them, leaving the two stage entrances open.
export function naGroundsBlocked(e, s) {
  if (e > TOWER[0] - 4.7 && e < TOWER[0] + 4.15 && Math.abs(s - TOWER[1]) < 3.1) return true;
  const x = e - STAGE[0], z = s - STAGE[1];
  const r = Math.hypot(x,z);
  if (r < 6 || r > BACK + .65) return false;
  const angle = Math.atan2(z,x) / RAD;
  if (angle > 95 && angle < 175 && r >= 6.34 && r <= 7.3) return true;
  return x >= -.22 && z <= .22 && (r >= BACK - .25 ||
    (r > FLOOR + .8 && (x <= .22 || z >= -.22)));
}

function at(THREE, name, [e,s], getGroundY) {
  const [x,z] = surveyToScene(e,s);
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x,getGroundY(x,z),z);
  g.scale.setScalar(SCALE);
  return g;
}

function amphitheatre(THREE, m, getGroundY) {
  const g = at(THREE, 'new-asia-circular-plaza', STAGE, getGroundY);
  // 140.4 mPD stage and ~143.7 mPD upper walk. Keep the relative rise
  // on the map's coarser hillside. The west and south returns meet grade.
  const y0 = .76, high = y0 + ROWS * RISE;
  const point = (r, a, y) => [r * Math.cos(a * RAD), y, r * Math.sin(a * RAD)];
  const foot = (x,z) => (getGroundY(g.position.x + x*SCALE, g.position.z + z*SCALE) - g.position.y) / SCALE;
  // Build just the visible treads and risers. Index the actual top
  // triangles for Ground view so there is no invisible disc over the bowl.
  const batches = new Map();
  function quad(material, deck, a,b,c,d) {
    const key = material.id + '/' + deck;
    if (!batches.has(key)) batches.set(key, { material, deck, vertices: [] });
    const {vertices} = batches.get(key);
    if (a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2]) vertices.push(...a,...b,...c);
    if (c[0] !== d[0] || c[1] !== d[1] || c[2] !== d[2]) vertices.push(...a,...c,...d);
  }
  function strip(material, r, y, R, Y, start, end, deck) {
    const n = Math.ceil((end - start) / 3);
    for (let i = 0; i < n; i++) {
      const a = start + (end - start) * i/n, b = start + (end - start) * (i+1)/n;
      quad(material,deck,point(r,a,y),point(r,b,y),point(R,b,Y),point(R,a,Y));
    }
  }

  // Two paving rings and a round central inset, as in the college photograph.
  strip(m.paveLite, 0,y0,2.15,y0,0,360,'terrace');
  strip(m.stoneDark, 2.15,y0,2.19,y0,0,360,'terrace');
  strip(m.paveGrey, 2.19,y0,FLOOR,y0,0,360,'terrace');
  // The side aprons meet the adjacent car park at e=384.35. Three
  // short returns take up the drop where there is little room for a ramp.
  function apron(a, section, step) {
    const run = Math.min(12.6, 8.15 / Math.max(.01,-Math.cos(a*RAD))) - FLOOR;
    const [x,,z] = point(FLOOR+run,a,0);
    const rise = foot(x,z) + .14 - y0;
    const drop = Math.min(.18, Math.max(0, (-rise-run*.14)/4));
    return point(FLOOR+run*section/3,a,y0 + (rise+4*drop)*section/3 - step*drop);
  }
  for (let a = 0; a < 270; a += 3) {
    const b = a+3;
    for (let i = 0; i < 3; i++) {
      quad(m.stoneDark,null,apron(a,i,i),apron(b,i,i),apron(b,i,i+1),apron(a,i,i+1));
      quad(m.pave, 'steps',apron(a,i,i+1),apron(b,i,i+1),apron(b,i+1,i+1),apron(a,i+1,i+1));
    }
    const p = apron(a,3,3), q = apron(b,3,3);
    quad(m.stoneDark,null,p,q,[q[0],q[1]-.8,q[2]],[p[0],p[1]-.8,p[2]]);
  }

  // The centre seats rise twice as high as the flanking stair treads.
  for (const [a,b,n] of [[-90,-78,2],[-78,-12,1],[-12,0,2]]) {
    const tread = DEPTH / n, rise = RISE / n;
    for (let i = 0; i < ROWS*n; i++) {
      const r = FLOOR + i*tread, y = y0 + (i+1)*rise;
      strip(m.stoneDark,r,y-rise,r,y-.035,a,b);
      strip(m.step,r,y-.035,r,y,a,b);
      strip(m.paveLite,r,y,r+.08,y,a,b,'steps');
      strip(n === 1 ? m.step : m.paveGrey,r+.08,y,r+tread,y,a,b,'steps');
      for (const t of [a,b]) {
        const outside = t === -90 || t === 0;
        if (!outside && n === 2) continue;
        const R = r + (outside ? tread : tread/2);
        const bottom = outside ? -1 : y - rise/2;
        const face = [point(r,t,y),point(R,t,y),point(R,t,bottom),point(r,t,bottom)];
        quad(m.stoneDark,null,...(t === b ? face.reverse() : face));
      }
    }
  }
  strip(m.paveGrey,BACK-.86,high,BACK,high,-90,0,'terrace');
  for (const t of [-90,0]) {
    const end = [point(BACK-.86,t,high),point(BACK,t,high),point(BACK,t,-1),point(BACK-.86,t,-1)];
    quad(m.stoneDark,null,...(t === 0 ? end.reverse() : end));
  }

  // Two concentric memorial walls, one above the seating and one behind
  // the stage. Individual stone/bronze panels are left unlettered.
  function wall(r,y,h,a,b,count,finish) {
    strip(m.rawTowerDark,r,y,r,y+h,a,b);
    strip(m.stone,r,y+h,r+.35,y+h,a,b);
    strip(m.stoneDark,r+.35,y+h,r+.35,-1,a,b);
    const pitch = (b-a) / count;
    for (let i = 0; i < count; i++) {
      const start = a + i*pitch;
      strip(finish,r-.045,y+h*.37,r-.045,y+h*.92,start+.1,start+pitch-.1);
    }
    for (const t of [a,b]) {
      const side = [point(r,t,y+h),point(r+.35,t,y+h),point(r+.35,t,y),point(r,t,y)];
      quad(m.stone,null,...(t === b ? side.reverse() : side));
    }
  }
  wall(BACK,high,1.63,-90,0,28,m.ivory);
  wall(6.64,y0,1.97,96,174,16,m.plaque);
  for (const {material,deck,vertices} of batches.values()) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geometry.computeVertexNormals();
    const mesh = addMesh(g,new THREE.Mesh(geometry,material),!deck);
    if (deck) mesh.userData.walkDeck = deck;
  }
  return g;
}

function gentlemanTower(THREE, m, getGroundY) {
  const g = at(THREE,'new-asia-water-tower',TOWER,getGroundY);
  // College specification 120 ft. The roof is ~183 mPD over a ~147 mPD
  // base in 7NE17C. Its long axis runs north-south. Only the tank projects
  // beyond the surveyed shaft. The pipes face the car park to the west.
  const h = 120 * .3048, shoulder = h - 7.35;
  box(THREE,g,6.9,shoulder+2,5.64,m.rawTowerDark,.45,shoulder/2-1,0);
  box(THREE,g,7.85,h-shoulder,12.5,m.rawTowerDark,.25,(h+shoulder)/2,0);
  for (const side of [-1,1]) {
    // Leave a real recess between the concrete flanks.
    box(THREE,g,1.14,shoulder+1,.98,m.rawTower,-3.16,shoulder/2-.5,side*2.32);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(.7,.7,h+1.6,18),m.rawTower);
    pipe.position.set(-3.75,h/2-.2,side*2.01);
    addMesh(g,pipe);
    for (let i = -3; i <= 3; i++) {
      box(THREE,g,.045,shoulder,.055,m.rawTower,.45+.95*i,shoulder/2,side*2.83,false);
    }
  }
  for (let i = 0; i < 6; i++) {
    const y = shoulder - .1 - i*4.64;
    box(THREE,g,.08,i ? 2.83 : 1.46,2.54,m.slate,-3.04,y-(i ? 1.415 : .73),0,false);
    box(THREE,g,.51,1.78,2.8,m.rawTowerDark,-3.24,y-3.74,0);
  }
  // Thin inspection guard, two roof hatches and lightning conductor.
  for (const s of [-1,1]) {
    box(THREE,g,4.2,.21,3.57,m.concrete,.25,h+.11,s*3.2,false);
    box(THREE,g,7.51,.065,.065,m.metal,.25,h+1,s*6,false);
    box(THREE,g,.065,.065,12.1,m.metal,.25+s*3.74,h+1,0,false);
    for (let i = -3; i <= 3; i++) box(THREE,g,.055,1,.055,m.metal,.25+s*3.74,h+.5,2*i,false);
    for (let i = -1; i <= 1; i++) box(THREE,g,.055,1,.055,m.metal,.25+1.87*i,h+.5,s*6,false);
  }
  box(THREE,g,.074,3.58,.074,m.slate,-3,h+1.79,2,false);
  return g;
}

// Crown centres, radius and height in metres. Grouping follows aerial
// shade and the local DSM minus DTM, not individual surveyed trunks.
// Leave the open Humanities quadrangle, college lawn, sculpture approaches
// and path between the library and the staff-student centre unobstructed.
export const NA_TREES = [
  [317,1504,4,9], [316,1533,2.7,6], [325,1534,3.5,8], [330,1477,3.6,10],
  [437,1498,3,8], [440,1513,3.1,8], [452,1516,3.6,8],
  [411,1544,2.6,5], [421,1546,4.6,11], [428,1548,3.6,9],
  [440,1545,4.8,12], [447,1539,4.6,10], [453,1546,4.7,10], [461,1545,4.1,10],
  [423,1558,4.2,10], [440,1559,3.1,6], [446,1557,3.7,9], [454,1560,4.2,9],
  [406,1571,3.6,11], [406,1583,4.5,10], [410,1594,3.8,8], [401,1597,4.4,9],
  [391,1595,2.8,6], [416,1584,3,8], [421,1588,3.4,9], [431,1577,3.9,10],
  [436,1589,3.1,8], [441,1581,4.5,10], [450,1590,4.6,10], [454,1585,3.5,9],
  [446,1575,3.1,8], [454,1569,4.4,11], [439,1600,3.4,7],
  [447,1602,4.5,10], [455,1601,4.9,12], [431,1615,3.4,9], [437,1611,4.5,10],
  [508,1549,2.7,7], [526,1558,3.4,8], [523,1568,3.2,7], [520,1579,2.9,6],
  [542,1561,3.6,9], [545,1552,2.7,7], [552,1579,4,10],
  [565,1576,3.3,8], [577,1574,4.1,11],
  [598,1512,3.5,8], [586,1512,4.3,11],
];

function plant(THREE,m,getGroundY) {
  const g = new THREE.Group();
  g.name = 'new-asia-landscape';
  const trunk = new THREE.CylinderGeometry(.12,.19,1,6);
  const crown = new THREE.DodecahedronGeometry(1);
  const spire = new THREE.LatheGeometry([[0,0],[.8,.02],[1,.21],[.81,.61],[.31,.92],[0,1]]
    .map(([r,y]) => new THREE.Vector2(r,y-.5)),8);
  function part(geometry, material, x,y,z, w,h,d) {
    const obj = addMesh(g,new THREE.Mesh(geometry,material));
    obj.position.set(x,y,z);
    obj.scale.set(w,h,d);
    return obj;
  }
  for (const [e,s,r,h] of NA_TREES) {
    const [x,z] = surveyToScene(e,s), y = getGroundY(x,z);
    const R = r*SCALE, H = h*SCALE;
    const angle = (e + 2*s)*RAD*7;
    const shade = (e+s)%3 === 0 ? m.pine : m.leafDark;
    part(trunk,m.bark,x,y+.27*H-.22,z,R,.54*H+.44,R);
    part(crown,shade,x,y+.655*H,z,R,.37*H,.88*R).rotation.y = angle;
    part(crown,shade === m.pine ? m.leafDark : m.leaf,x+.44*R*Math.cos(angle),y+.706*H,
      z+.44*R*Math.sin(angle),.69*R,.285*H,.62*R).rotation.y = angle+.64;
  }
  // Narrow conifers rise just behind the low stage wall in the college photo.
  for (const [i,h] of [6.7,8.6,7.2,8.1,6.9].entries()) {
    const a = (101 + i*12)*RAD;
    const [x,z] = surveyToScene(STAGE[0]+8.4*Math.cos(a),STAGE[1]+8.4*Math.sin(a));
    const y = getGroundY(x,z), H = h*SCALE;
    part(trunk,m.bark,x,y+.2*H,z,.5,.5*H,.5);
    part(spire,i%2 ? m.pine : m.cypress,x,y+.61*H,z,.62,.78*H,.63).rotation.z = (i-2)*.032;
  }
  return g;
}

export function buildNaGrounds(THREE,mats,getGroundY) {
  const root = new THREE.Group();
  root.name = 'new-asia-grounds';
  root.add(amphitheatre(THREE,mats,getGroundY), gentlemanTower(THREE,mats,getGroundY),
    plant(THREE,mats,getGroundY));
  return root;
}
