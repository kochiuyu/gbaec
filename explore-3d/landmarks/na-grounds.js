// New Asia College, local coordinates in survey metres. The Lands Department
// aerial and CEDD 7NE17C surface/terrain grids put the stage northeast of
// the old map pin, between the Cheng Ming spur and the Ch'ien Mu footpath.
// https://www.na.cuhk.edu.hk/college-life/campus-environment/
// https://www.cuhk.edu.hk/english/images/campus/photos/large/landmarks/12.jpg
// https://www.cuhk.edu.hk/english/images/campus/photos/large/landmarks/14.jpg
import { campusAsphalt, paveSlab } from '../campus-asphalt.js';
import { SCALE, surveyToScene, box, addMesh } from './survey-building.js';

const STAGE = [392, 1563];
const GARDEN = [394.7, 1560.1];
const BEDS = [[90,122],[148,180]];
const TOWER = [427, 1604.5];
const RAD = Math.PI / 180;
const FLOOR = 10.15;
const CROSS = 14.35;
const RETURN = 16.3;
const UPPER = 17.9;
const BACK = 21.7;
const WEST = -3.9, SOUTH = 3.7;
const STAGE_MPD = 140.60, LANDING_MPD = 142.84, PLAZA_MPD = 143.65;

// Keep the stairs open all the way up the two straight sides. The panel
// wall spans only the curved centre of the upper walk.
export function naGroundsBlocked(e, s) {
  if (e>486 && e<501 && s>1535 && s<1562) {
    if (e>486.05 && e<489.25 && s>1555 && s<1561.45) return true;
    if (e>487.48 && e<487.94 && s<1545.4) return true;
    if (e>498.95 && s>1545.35 && s<1551.55) return true;
  }
  if (e > TOWER[0] - 4.7 && e < TOWER[0] + 4.15 && Math.abs(s - TOWER[1]) < 3.1) return true;
  const x = e - STAGE[0], z = s - STAGE[1];
  const r = Math.hypot(x,z);
  if (r < 4 || r > BACK + 2) return false;
  if (e < GARDEN[0] && s > GARDEN[1]) {
    const dx = e-GARDEN[0], dz = s-GARDEN[1];
    const radius = Math.hypot(dx,dz), azimuth = Math.atan2(dz,dx)/RAD;
    if (radius >= 16.52 && radius <= 17.34 && azimuth >= 117 && azimuth <= 161) return true;
    if (BEDS.some(([a,b]) => azimuth >= a && azimuth <= b) &&
      ((radius >= 9.3 && radius <= 11.54) || (radius >= 13.05 && radius <= 13.9))) return true;
  }
  const angle = Math.atan2(z,x) / RAD;
  if (r > 4.48 && r < 5.37 && (angle > 56 || angle < -145)) return true;
  if (r > 17.96 && r < 18.94 && angle > -77.5 && angle < -9.5) return true;
  // Guard against walking off the retaining cheeks halfway up a flight.
  return (z < -FLOOR-.45 && z > -UPPER+.32 && Math.abs(x-WEST) < .18) ||
    (x > FLOOR+.45 && x < UPPER-.32 && Math.abs(z-SOUTH) < .18);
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
  // Fit to CEDD 7NE17C and the LandsD 3D Visualisation Map tile 19.
  // The stair axes follow 150001283 and 150001310. Their network Zs
  // miss the upper plaza, so use the measured landings in mPD instead.
  g.position.y = (STAGE_MPD-12)*SCALE;
  const mid = LANDING_MPD-STAGE_MPD, high = PLAZA_MPD-STAGE_MPD;
  const point = (r,a,y) => [r*Math.cos(a*RAD), y, r*Math.sin(a*RAD)];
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
  function skirt(p,q) {
    quad(m.stoneDark,null,q,p,[p[0],-1.5,p[2]],[q[0],-1.5,q[2]]);
  }

  // Level stage with stone inset. A straight west entry serves the car
  // park and a second apron continues south alongside the plaque wall.
  const outer = [[FLOOR,0],[FLOOR,8],[-8,8],[-8,-FLOOR],[0,-FLOOR]];
  for (let a=-87; a<=0; a+=3) {
    const [x,,z] = point(FLOOR,a,0);
    outer.push([x,z]);
  }
  // Split the straight edges too, keeping the central inlay circular.
  for (let i=1; i<outer.length; i++) {
    const [x,z] = outer[i-1], [X,Z] = outer[i];
    const n = i <= 4 ? Math.ceil(Math.hypot(X-x,Z-z)/.47) : 1;
    const edge = t => [x+t*(X-x),0,z+t*(Z-z)];
    const inset = (p,r) => point(r,Math.atan2(p[2],p[0])/RAD,0);
    for (let j=0; j<n; j++) {
      const a = edge(j/n), b = edge((j+1)/n);
      quad(m.paveLite,'terrace',[0,0,0],[0,0,0],inset(b,2.12),inset(a,2.12));
      quad(m.stoneDark,'terrace',inset(a,2.12),inset(b,2.12),inset(b,2.15),inset(a,2.15));
      quad(m.paveGrey,'terrace',inset(a,2.15),inset(b,2.15),b,a);
    }
    if (i <= 4) skirt(edge(1),edge(0));
  }

  // Seven white-edged seat rows. Each row meets two half-height steps
  // on the straight flights. Leave the cross-aisle clear at both ends.
  function sides(material,r,y,R,Y,deck) {
    quad(material,deck,[WEST,y,-r],[0,y,-r],[0,Y,-R],[WEST,Y,-R]);
    quad(material,deck,[r,y,0],[r,y,SOUTH],[R,Y,SOUTH],[R,Y,0]);
    if (deck) {
      skirt([WEST,Y,-R],[WEST,y,-r]);
      skirt([r,y,SOUTH],[R,Y,SOUTH]);
    }
  }
  function curve(material,r,y,R,Y,deck) {
    strip(material,r,y,R,Y,-90,0,deck);
  }
  function flight(draw,n,from,to,base,top,seat=false) {
    const run = (to-from)/n, rise = (top-base)/n;
    for (let i=0; i<n; i++) {
      const r = from+i*run, y = base+(i+1)*rise;
      draw(m.stoneDark,r,y-rise,r,y-.027);
      draw(m.paveLite,r,y-.027,r,y);
      draw(m.paveLite,r,y,r+.052,y,'steps');
      draw(seat ? m.step : m.paveGrey,r+.052,y,r+run,y,'steps');
      if (seat) {
        const half = r+run/2;
        quad(m.stoneDark,null,[0,y,-r],[0,y,-half],[0,y-rise/2,-half],[0,y-rise/2,-r]);
        quad(m.stoneDark,null,[half,y,0],[r,y,0],[r,y-rise/2,0],[half,y-rise/2,0]);
      }
    }
  }
  flight(curve,7,FLOOR,CROSS,0,mid,true);
  flight(sides,14,FLOOR,CROSS,0,mid);
  for (const draw of [curve,sides]) {
    draw(m.pave,CROSS,mid,RETURN,mid,'terrace');
    flight(draw,5,RETURN,UPPER,mid,high);
    draw(m.paveGrey,UPPER,high,BACK,high,'terrace');
    draw(m.stoneDark,BACK,high,BACK,-1.5);
  }

  // The college photograph shows two banks of pale tablets separated
  // by bare concrete above the seating and bronze panels behind the stage.
  function wall(r,y,h,a,b,finish,count,gap=0) {
    strip(m.rawTowerDark,r,y,r,y+h,a,b);
    strip(m.stone,r,y+h,r+.42,y+h,a,b);
    strip(m.stoneDark,r+.42,y+h,r+.42,y,a,b);
    const pitch = (b-a-gap)/count;
    for (let i=0; i<count; i++) {
      const start = a + i*pitch + (i >= count/2 ? gap : 0);
      strip(finish,r-.036,y+h*.31,r-.036,y+h*.91,start+.075,start+pitch-.075);
    }
    for (const t of [a,b]) {
      const side = [point(r,t,y+h),point(r+.42,t,y+h),point(r+.42,t,y),point(r,t,y)];
      quad(m.stone,null,...(t === b ? side.reverse() : side));
    }
  }
  wall(18.2,high,1.44,-77,-10,m.ivory,34,13);
  wall(4.75,0,1.98,58,213,m.plaque,22);

  // The rear garden is centred on the car park arc rather than the
  // stage. Trace the two curved beds, breaks and returns from tile 19.
  // Wall heights and the coping are estimates under the tree crowns.
  function gardenBand(finish,r,R,a,b,base,top,walk=false) {
    const n = Math.ceil((b-a)/3);
    const edge = (radius,i,y) => {
      const [x,,z] = point(radius,a+(b-a)*i/n,y);
      return [x+GARDEN[0]-STAGE[0],y,z+GARDEN[1]-STAGE[1]];
    };
    for (let i=0; i<n; i++) {
      const p = edge(r,i,top), q = edge(r,i+1,top);
      const u = edge(R,i,top), v = edge(R,i+1,top);
      quad(finish,walk ? 'terrace' : null,p,q,v,u);
      if (base===null) continue;
      quad(m.stoneDark,null,q,p,edge(r,i,base),edge(r,i+1,base));
      quad(m.stoneDark,null,u,v,edge(R,i+1,base),edge(R,i,base));
    }
    if (base===null) return;
    for (const i of [0,n]) {
      const face = [edge(r,i,top),edge(R,i,top),edge(R,i,base),edge(r,i,base)];
      quad(m.stoneDark,null,...(i === n ? face.reverse() : face));
    }
  }
  gardenBand(m.lawn,9.35,17.5,90,180,-.8,.15,true);
  gardenBand(m.stone,17.5,17.69,90,180,-.8,.19,true);
  for (const [a,b] of BEDS) {
    gardenBand(m.lawnLite,9.4,11.1,a,b,.15,.34);
    gardenBand(m.stone,11.1,11.36,a,b,.15,.40);
    gardenBand(m.paveGrey,11.36,13.3,a,b,.15,.18,true);
    gardenBand(m.slate,13.3,13.64,a,b,.15,1.73);
    gardenBand(m.stone,13.24,13.70,a,b,1.73,1.82);
  }
  gardenBand(m.paveGrey,15.9,17.45,116,162,.15,.18,true);
  gardenBand(m.stone,16.74,17.12,118,160,.18,.62);


  // The same centre sets the two fans of parking and their access lane.
  // Approximate the divisions beneath trees using the clear bay pitches
  // on LandsD tile 19. Share the campus road finish, including its UVs.
  const asphalt = campusAsphalt(THREE);
  const paint = new THREE.MeshStandardMaterial({ color:0xe7e5db, roughness:.86 });
  const lot = .08, stripe = lot+.016;
  gardenBand(asphalt,17.69,35.25,90,180,-1.2,lot,true);
  gardenBand(m.stone,35.25,35.48,90,180,-1.2,lot+.11,true);
  for (const [inside,outside,bays] of [[17.78,22.84,12],[30.28,35.15,20]]) {
    const edge = inside<20 ? outside : inside;
    gardenBand(paint,edge-.052,edge+.052,90,180,null,stripe);
    for (let i=0; i<=bays; i++) {
      const a = 90+90*i/bays, half = 3/(inside+outside)*2;
      gardenBand(paint,inside,outside,a-half,a+half,null,stripe);
    }
  }
  // Tie the opening to the Cheng Ming service spur and return the two
  // footways to the west entry and the southern edge of the stage.
  const apron = (mat,e,s,E,S,y,Y=y) => {
    const v = (x,z,h) => [x-STAGE[0],h,z-STAGE[1]];
    const p = v(e,s,y), q = v(e,S,Y), u = v(E,S,Y), w = v(E,s,y);
    quad(mat,mat===paint ? null : 'terrace',p,q,u,w);
    if (mat!==paint) {
      skirt(p,q); skirt(q,u); skirt(u,w); skirt(w,p);
    }
  };
  apron(asphalt,364,1559.47,371.9,1560.1,-.055,lot);
  apron(m.pave,359.45,1559.57,364,1560.1,.10,lot+.07);
  apron(m.pave,371.9,1559.57,384,1560.1,.10,lot+.07);
  apron(m.pave,377.01,1560.1,384,1561.65,lot+.09);
  apron(m.pave,394.7,1571,396.45,1583.1,.12);
  apron(asphalt,396.45,1571,400.1,1583.1,lot);
  apron(asphalt,394.7,1583.1,400.1,1595.35,lot);
  apron(m.stone,394.7,1595.35,400.1,1595.58,lot+.11);
  apron(m.stone,400.1,1571,400.33,1595.58,lot+.11);
  apron(paint,394.7,1590.33,400.03,1590.44,stripe);
  for (const e of [397.33,399.98]) apron(paint,e-.05,1590.4,e+.05,1595.25,stripe);

  for (const {material,deck,vertices} of batches.values()) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geometry.computeVertexNormals();
    const finish = material === asphalt ? paveSlab(THREE,geometry) : material;
    const mesh = addMesh(g,new THREE.Mesh(geometry,finish),!deck);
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
  // North bank canopy from the 7-NE-17C aerial and DSM. The largest
  // crowns are on the outside of the bend, opposite the western flight.
  [314,1485,4,11], [319,1483,4.7,13], [326,1475,5.2,14], [333,1477,4.8,13],
  [327,1483,3.7,10], [337,1480,3.6,9], [346,1475,3.3,7], [352,1477,3.6,9],
  [356,1471,3.2,7], [363,1473,3.8,8], [370,1471,3.6,8], [375,1472,3,7],
  [382,1471,3.8,8], [388,1472,3.2,7], [395,1469,3.4,7], [411,1470,3,6],
  [317,1504,4,9], [322.7,1502,3.2,8], [320,1509,3.6,7], [315,1511,2.6,6],
  [316,1533,2.7,6], [325,1534,3.5,8],
  [439,1488,3,7], [431,1500,3.3,8], [440,1513,3.1,8], [452,1516,3.6,8],
  [411,1544,2.6,5], [421,1546,4.6,11], [428,1548,3.6,9],
  [440,1545,4.8,12], [447,1539,4.6,10], [453,1546,4.7,10], [461,1545,4.1,10],
  [423,1558,4.2,10], [440,1559,3.1,6], [446,1557,3.7,9], [454,1560,4.2,9],
  [405.4,1571,2.7,10], [405.3,1583,2.6,10], [402,1597.5,2.7,9],
  [389.6,1576.2,1.3,4.2], [391,1597.6,2.3,6], [416,1584,2.8,8], [431,1577,3.9,10],
  [436,1589,3.1,8], [441,1581,4.5,10], [450,1590,4.6,10], [454,1585,3.5,9],
  [446,1575,3.1,8], [454,1569,4.4,11], [439,1600,2.7,7],
  [447,1602,4.5,10], [455,1601,4.9,12], [437,1611,3.8,10],
  // Rows at the parking edge, open square and planting to either side
  // of the north stair. Leave the crossing, ramps and lower path clear.
  [455,1531,3.3,8], [463,1532,3.4,9], [470,1531,3.1,8],
  [465,1539,3.2,8], [469,1544,2.7,7], [465,1559,3.6,9],
  [493,1532,2.2,6], [498,1531.6,2.6,7], [503,1531.7,2.6,7],
  [509,1531.8,2.8,8], [515,1532,2.5,7], [521,1531.6,2.6,7],
  [501.5,1548.3,2.4,7], [515,1549,3.2,8], [522,1548,3.4,8],
  [481,1559,2.4,6], [506,1558,3.4,8],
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
  // CUHK building photo 85. A clipped hedge borders the open square.
  // Globe lamps and a raised bed sit outside the upper flight, between
  // the return ramp and the stair wall. Keep the turning landing clear.
  const bed = (e,s,w,d,top,material) => {
    const [x,z] = surveyToScene(e,s);
    const base = getGroundY(x,z), y = (top-12)*SCALE;
    if (y > base) box(THREE,g,w*SCALE,y-base+.08,d*SCALE,material,x,(y+base)/2-.04,z);
  };
  bed(487.71,1540.45,.34,9.85,141.08,m.leafDark);
  bed(499.63,1548.45,1.24,6.06,142.16,m.leafDark);
  bed(487.65,1558.27,3,6.22,142.13,m.stone);
  const globe = new THREE.SphereGeometry(.22*SCALE,10,6);
  for (const [e,s,h] of [[488.58,1555.65,142.13],[499.5,1547.87,141.72]]) {
    const [x,z]=surveyToScene(e,s), y=(h-12)*SCALE;
    box(THREE,g,.055,3.52*SCALE,.055,m.slate,x,y+1.76*SCALE,z);
    box(THREE,g,.19,.075,.19,m.slate,x,y+3.52*SCALE,z);
    part(globe,m.white,x,y+3.76*SCALE,z,1,1,1);
  }
  for (let j=0;j<6;j++) {
    const [x,z] = surveyToScene(487.62,1555.8+j);
    part(crown,j%2 ? m.leaf : m.leafDark,x,(142.32-12)*SCALE,z,.78,.4,.47);
  }
  // Narrow conifers rise just behind the low stage wall in the college photo.
  for (const [i,h] of [6.7,8.6,7.2,8.1,6.9].entries()) {
    const a = (90 + i*20)*RAD;
    const [x,z] = surveyToScene(STAGE[0]+6.45*Math.cos(a),STAGE[1]+6.45*Math.sin(a));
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
