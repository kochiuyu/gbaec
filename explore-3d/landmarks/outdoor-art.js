// Static models in local metres. References and placement notes:
// https://www.shaw.cuhk.edu.hk/en/content/college-history-and-chronology (Shaw Terrace)
// https://commons.wikimedia.org/wiki/File:2017-07-25_Shaw_College.jpg
// https://www.na.cuhk.edu.hk/college-life/campus-environment/
// https://www.na.cuhk.edu.hk/college-life/facilities-and-hostels/campus-map/
// © OpenStreetMap contributors, nodes 1716392602, 2388097875 and 7319322696.
// Sun Yat-sen, Home and The Integration use node 7319322697, way 437403503
// and node 6970877493 respectively. The New Asia plan (F) puts Tang southeast
// of the amphitheatre. The paths, library and lawn in the photographs constrain
// Universe, which has no individual map pin. Both are estimates under tree cover.
// https://commons.wikimedia.org/wiki/File:New_Asia_College_Lawn_201607.jpg
import * as THREE from 'three';

const SCALE = .55;
const bronze = 0x684c38;
const patina = 0x436058;
const granite = 0xb8afa1;
const slate = 0x474a51;
const finishes = new Map();

function mesh(group, geometry, colour, x, y, z) {
  if (!colour.isMaterial && !finishes.has(colour)) {
    finishes.set(colour, new THREE.MeshStandardMaterial({ color:colour, roughness:.74, flatShading:true }));
  }
  const material = colour.isMaterial ? colour : finishes.get(colour);
  const obj = new THREE.Mesh(geometry, material);
  obj.position.set(x, y, z);
  obj.castShadow = obj.receiveShadow = true;
  group.add(obj);
  return obj;
}

function block(g, c, x, y, z, w, h, d) {
  return mesh(g, new THREE.BoxGeometry(w,h,d), c, x,y,z);
}

function drum(g, c, y, radius, h) {
  return mesh(g, new THREE.CylinderGeometry(radius,radius,h,32), c, 0,y,0);
}

function oval(g, c, x, y, z, w, h, d) {
  const o = mesh(g, new THREE.SphereGeometry(1,12,8), c, x,y,z);
  o.scale.set(w,h,d);
  return o;
}

// Elliptical cross sections for the folds, changing shoulder width and
// asymmetry of the cast bronzes. Each row is [height, radii, centre].
function cast(g, c, rings, n = 12) {
  const vertices = [], faces = [];
  rings.forEach(([y,rx,rz,x=0,z=0], j) => {
    for (let i=0; i<n; i++) {
      const a = 2*Math.PI*i/n;
      vertices.push(x + rx*Math.cos(a), y, z + rz*Math.sin(a));
      const p = j*n+i, q = j*n+(i+1)%n;
      if (j) faces.push(p-n,p,q, q,q-n,p-n);
      if (i > 0 && i < n-1) {
        if (!j) faces.push(0,p,q);
        if (j === rings.length-1) faces.push(j*n,q,p);
      }
    }
  });
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return mesh(g, shape, c, 0,0,0);
}

function portrait(g, c, y, glasses) {
  // Model the narrower chin and brow of a cast face separately from
  // the cranium so the silhouette reads in profile as well as head-on.
  cast(g,c,[[y-.226,.078,.084,0,.104],[y-.156,.15,.14,0,.069],
    [y-.04,.182,.184,0,.044],[y+.12,.19,.18,0,.03],[y+.218,.14,.123]]);
  oval(g,c,0,y+.126,-.004,.194,.159,.193);
  cast(g,c,[[y-.066,.034,.026,0,.235],[y-.041,.043,.044,0,.241],
    [y+.059,.021,.021,0,.207]],8);
  for (const s of [-1,1]) {
    oval(g,c,s*.183,y,.032,.032,.067,.047);
    oval(g,0x342e29,s*.076,y+.02,.218,.036,.011,.012);
    oval(g,c,s*.08,y+.054,.216,.074,.019,.028).rotation.z = s*.11;
    if (glasses) {
      const lens = mesh(g, new THREE.TorusGeometry(.062,.009,5,12),0x413327,s*.082,y+.015,.245);
      lens.scale.y = .84;
      block(g,0x413327,s*.166,y+.035,.155,.012,.012,.209).rotation.y = -s*.22;
    }
  }
  if (glasses) block(g,0x413327,0,y+.025,.245,.053,.015,.016);
  oval(g,0x483f34,0,y-.106,.212,.058,.009,.011);
}

function confucius(root) {
  // Van Lau's figure looks north, with the bamboo behind it.
  root.rotation.y = Math.PI;
  block(root,0x807f76,0,.14,0,1.84,.68,1.6);
  block(root,granite,0,.52,0,1.63,.12,1.41);
  const g = new THREE.Group();
  g.scale.x = .82;
  root.add(g);
  cast(g,patina,[[.57,.61,.42],[.78,.56,.36],[1.58,.39,.32],[2.32,.51,.38],
    [2.7,.56,.36],[2.92,.37,.28],[3.04,.2,.19]]);
  for (const s of [-1,1]) {
    cast(g,patina,[[1.63,.12,.11,s*.36,.27],[1.96,.29,.27,s*.43,.24],
      [2.37,.22,.32,s*.44,.22],[2.76,.16,.22,s*.41,.06],[2.86,.06,.1,s*.35]]);
    oval(g,0x4c6860,s*.21,2.34,.435,.18,.28,.14).rotation.z = -s*.63;
    oval(g,patina,s*.068,2.5,.49,.12,.072,.092);
    block(g,0x39514c,s*.23,1.21,.306,.048,1.24,.075).rotation.z = s*.079;
    oval(g,patina,s*.071,3.11,.24,.087,.032,.029).rotation.z = -s*.45;
  }
  portrait(g,patina,3.21,false);
  oval(g,patina,0,3.47,-.049,.113,.094,.109);
  cast(g,0x344e49,[[2.7,.02,.025,0,.44],[2.95,.118,.09,0,.326],[3.1,.15,.09,0,.159]]);
  // Bamboo tablet and the upright staff visible beside the left sleeve.
  block(g,0x506961,0,1.84,-.47,.47,2.83,.12);
  stroke(g,0x59685b,[[-.73,.54,.18],[-.72,1.76,.24],[-.68,2.68,.22]],.034);
  for (let i=0; i<5; ++i) {
    stroke(g,0x567368,[[.05*i-.1,2.36,.57],[.05*i-.1,2.07,.54],
      [.073*i-.146,1.69,.36]],.018);
  }
}

// Keep the uphill rim exposed and extend the downhill skirt to the bank.
function roundBase(g, ground, colour, radius, top) {
  let low = 0, high = 0;
  for (let i=0; i<16; i++) {
    const a = i*Math.PI/8;
    const h = ground(radius*Math.cos(a),radius*Math.sin(a));
    low = Math.min(low,h);
    high = Math.max(high,h);
  }
  g.position.y += SCALE*high;
  const depth = high-low+top+.15;
  drum(g,colour,top-depth/2,radius,depth);
}

function tang(g, ground) {
  // Chu Tat Shing's windswept coat and the concentric stepped plinth.
  g.rotation.y = .49;
  roundBase(g,ground,granite,1.59,.085);
  drum(g,0x918f86,.158,1.22,.146);
  block(g,0x555256,0,.23,1.142,1.04,.11,.61).rotation.x = .52;
  drum(g,slate,.326,1.02,.192);
  drum(g,bronze,.445,.84,.07);
  for (const s of [-1,1]) {
    oval(g,bronze,s*.16,.554,s*.19,.13,.085,.263);
    cast(g,bronze,[[.59,.116,.125,s*.16,s*.19],[1.01,.104,.133,s*.14,s*.124],
      [1.36,.13,.16,s*.13,s*.068],[1.72,.156,.17,s*.127]]);
    oval(g,bronze,s*.38,1.974,.05,.105,.476,.15).rotation.z = s*.075;
    block(g,0x956e4b,s*.122,2.216,.209,.112,.515,.065).rotation.z = -s*.35;
  }
  cast(g,bronze,[[1.5,.365,.247],[1.96,.308,.214],[2.36,.378,.224],[2.48,.22,.171],[2.52,.14,.124]]);
  oval(g,bronze,.414,1.485,.052,.078,.132,.085);
  oval(g,bronze,-.387,1.89,.322,.098,.087,.079);
  block(g,0x483523,0,2.27,.236,.054,.296,.046);
  for (let i=0; i<3; i++) oval(g,0xb49167,.03,1.7+i*.14,.236,.017,.017,.02);
  cast(g,0x60412c,[[.65,.1,.07,-.64,-.26],[1.08,.29,.205,-.591,-.21],
    [1.37,.41,.247,-.654,-.153],[1.61,.204,.246,-.469,.09],
    [1.87,.266,.209,-.438,.19],[1.96,.15,.175,-.443,.18]]);
  // Sweep the heavy coat away from Tang's right forearm.
  for (let i=0; i<4; ++i) {
    stroke(g,i%2 ? 0x5a4032 : bronze,[[-.26,1.91-i*.061,.25],[-.58,1.78-i*.07,.37],
      [-.76,1.46-i*.058,.12],[-1.06,1.12-i*.045,-.06],[-1.26,1.1-i*.045,-.16]],.053);
  }
  const head = new THREE.Group();
  head.position.y = 2.679;
  head.rotation.y = .38;
  head.scale.setScalar(.82);
  portrait(head,bronze,0,true);
  oval(head,0x4d392c,-.028,.187,-.04,.182,.108,.186);
  g.add(head);
}

function terrace(g) {
  // Two crossing, folded granite supports over a planted terrace. Separate
  // the two planes at the joint so the central negative space stays open.
  g.rotation.y = .16;
  block(g,0x817d77,0,-.34,0,11.6,2.26,4.3);
  block(g,0xd6cabe,0,.86,0,11.86,.18,4.55);
  block(g,0x596441,0,1.05,0,11.43,.2,4.08);
  const face = 0x68756e, joint = 0x343c3b;
  function panel(points, z, d) {
    const shape = new THREE.Shape(points.map(([x,y]) => new THREE.Vector2(x,y)));
    const geo = new THREE.ExtrudeGeometry(shape,{depth:d,bevelThickness:.027,bevelSize:.027,bevelSegments:1});
    mesh(g,geo,face,0,0,z-d/2);
  }
  panel([[-5,1],[-5,7.85],[-3.65,7.85],[1.83,1],[.07,1],[-3.27,5.13],[-3.27,1]],-.58,1.1);
  panel([[-3.52,1],[.62,4.68],[5.46,4.68],[5.34,4.16],[3.81,3.44],
    [2.24,1],[1.42,1],[2.68,3.39],[1.32,3.22],[-.12,1]],.63,1.08);
  for (let i=0; i<9; i++) {
    const x = -3.76 + i*.55;
    const seam = block(g,joint,x,6.89-i*.6875,-.01,1.31,.021,.022);
    seam.rotation.z = .676;
  }
  for (let i=0; i<5; i++) {
    block(g,joint,-4.14,1.82+i*1.21,-.012,1.71,.023,.025);
    block(g,joint,.95+i*.947,4.265,1.184,.022,.81,.026);
  }
  // Continue the square stone coursing across the rising arm.
  for (let i=0; i<6; ++i) {
    const seam = block(g,joint,-2.36+i*.51,1.39+i*.454,1.184,1.22,.022,.022);
    seam.rotation.z = -.84;
  }
  for (const x of [-4.58,-3.73]) block(g,joint,x,4.53,-.009,.018,6.48,.024);
  for (let i=0; i<13; i++) {
    for (const s of [-1,1]) oval(g, i%3 ? 0x415732 : 0x744338, (i-6)*.851,1.36,s*1.64,.482,.36,.373);
  }
}

// The pavement above Shaw Terrace is about two scene units higher
// than the lawn. Fit the stair to both surfaces without tilting the art.
function terraceSteps(root,x,z,surfaces) {
  const foot = 1.82, head = 4.78;
  const low = surfaces.terrain(x,z+foot) + .04;
  const high = surfaces.height(x,z+head);
  const count = 12, depth = (head-foot)/count;
  const group = new THREE.Group();
  group.position.set(x,low,z+foot);
  root.add(group);
  const rise = high-low;
  for (let i=0; i<count; i++) {
    const top = (i+1)*rise/count;
    block(group,i%2 ? 0xb6b7b5 : 0xc4c6c4,0,top/2-.16,(i+.5)*depth,
      2.35,top+.32,depth).userData.walkDeck = 'steps';
  }
  for (const side of [-1,1]) {
    for (const i of [0,3,6,9,11]) {
      block(group,slate,side*1.11,(i+1)*rise/count+.28,(i+.5)*depth,.047,.58,.047);
    }
    const rail = block(group,slate,side*1.11,rise*(count+1)/(2*count)+.56,
      (head-foot)/2,.06,.055,Math.hypot(head-foot,rise));
    rail.rotation.x = -Math.atan2(rise,head-foot);
  }
}

function clock(g, ground, barrier) {
  // Stop the apron before the clock court steps (150001311). On the
  // road side it continues to the kerb, clear of the descending treads.
  // https://www.cuhk.edu.hk/english/images/campus/photos/large/landmarks/15.jpg
  const points = [];
  for (let i = 0; i <= 9; i++) {
    const x = i - 2.5, z = i < 6 ? 1.94 : i < 8 ? 4.75 : i === 8 ? 4.1 : 3.55;
    points.push(x,ground(x,-1.56)+.13,-1.56,x,ground(x,z)+.13,z);
  }
  const court = new THREE.BufferGeometry();
  court.setAttribute('position', new THREE.Float32BufferAttribute(points,3));
  const index = [];
  for (let j = 0; j < 18; j += 2) index.push(j,j+1,j+2, j+2,j+1,j+3);
  court.setIndex(index);
  court.computeVertexNormals();
  mesh(g,court,0xbcbab2,0,0,0).userData.walkDeck = 'terrace';

  // The low concrete return and clipped shrubs back the clock. Leave
  // the pedestrian approach clear in front and on the side by Xuesi.
  for (let i = 0; i < 8; i++) {
    const x = i - 3.5, y = ground(x,-1.88);
    block(g,0xa9a99e,x,y+.26,-1.76,1.01,.88,.28);
    block(g,0xdad7ca,x,y+.73,-1.76,1.01,.07,.34);
    oval(g,i%2 ? 0x46703a : 0x355b36,x,y+.9,-2.22,.79,.48,.69);
  }
  barrier(0,-2.05,4,.65,0,true);
  const base = ground(-3.26,-2.26);
  mesh(g,new THREE.CylinderGeometry(.045,.073,3.75,8),0x545951,-3.26,base+1.87,-2.26);
  oval(g,0xf1f2e5,-3.26,base+3.85,-2.26,.26,.26,.26);

  // Square base and paired triangular piers under a round crown.
  // https://commons.wikimedia.org/wiki/File:New_Asia_College_Clock_Tower_2016.jpg
  block(g,0xa6a59d,0,-.08,0,2.19,.84,2.19);
  block(g,0xc3c1b6,0,.42,0,1.98,.16,1.98);
  drum(g,granite,.628,.97,.26);
  for (const side of [-1,1]) {
    const triangle = new THREE.Shape([[-.49,-.49],[.49,-.49],[-.49,.49]]
      .map(([x,z]) => new THREE.Vector2(x*side,z*side)));
    const pier = mesh(g, new THREE.ExtrudeGeometry(triangle,{depth:5.42,bevelEnabled:false}),
      granite,-side*.117,.74,side*.117);
    pier.rotation.x = -Math.PI/2;
  }
  drum(g,0x898579,6.17,1.09,.095);
  drum(g,granite,6.29,1.2,.22);
  drum(g,granite,7.97,1.2,.29);
  drum(g,0x87847e,8.115,1.14,.054);
  block(g,granite,0,7.12,0,1.655,1.5,1.655);
  // One dial shared by all four faces. The hands are part of the model.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fbf7e8';
  ctx.fillRect(0,0,256,256);
  ctx.strokeStyle = '#85878a';
  ctx.lineWidth = 2;
  ctx.strokeRect(6,6,244,244);
  ctx.translate(128,128);
  ctx.fillStyle = '#263444';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 28px sans-serif';
  for (let i=1; i<=60; i++) {
    const a = Math.PI*i/30;
    const x = Math.sin(a), y = -Math.cos(a);
    if (i%5 === 0) ctx.fillText(String(i/5),x*93,y*93);
    ctx.fillRect(x*117-1,y*117-1,3,3);
  }
  for (const [angle,length] of [[-.96,62],[1.05,83]]) {
    ctx.save();
    ctx.rotate(angle);
    ctx.fillRect(-4,-length,8,length+12);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0,0,7,0,2*Math.PI);
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const dial = new THREE.MeshStandardMaterial({map:texture});
  for (let i=0; i<4; i++) {
    const side = new THREE.Group();
    side.rotation.y = i*Math.PI/2;
    g.add(side);
    block(side,0x858077,0,7.12,.855,1.45,1.44,.09);
    for (const x of [-.782,.782]) block(side,granite,x,7.12,.882,.126,1.48,.159);
    mesh(side,new THREE.PlaneGeometry(1.36,1.36),dial,0,7.12,.905);
  }
}

function universe(g, ground, barrier) {
  // Danny Lee's polished forms reflect a broken tree line, sky and grass.
  // Sample by view-space normal so highlights travel as the camera orbits.
  // One small local matcap avoids rendering the campus into six cube faces.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const sky = ctx.createLinearGradient(0,0,0,128);
  for (const [stop,colour] of [[0,'#4c6477'],[.22,'#a1bcd2'],[.4,'#f4fafc'],
    [.56,'#8faac3'],[.66,'#44505c'],[.84,'#95a491'],[1,'#354945']]) {
    sky.addColorStop(stop,colour);
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0,0,128,128);
  for (let i=0; i<128; i++) {
    const h = 5*Math.sin(i*.29)+3*Math.cos(i*1.7);
    ctx.fillStyle = i%4 ? '#37484f' : '#4d6262';
    ctx.fillRect(i,69+h,1,15-h);
  }
  const reflection = new THREE.CanvasTexture(canvas);
  reflection.colorSpace = THREE.SRGBColorSpace;
  const silver = new THREE.MeshMatcapMaterial({matcap:reflection});
  for (const [x,z,w,d,angle] of [[0,0,1.64,1.15,.4],[-5.2,-4.1,1.36,1.04,-.4],[3.85,-6.2,1.45,1.1,.81]]) {
    const stone = new THREE.SphereGeometry(1,36,24);
    const pos = stone.attributes.position;
    for (let i=0; i<pos.count; i++) {
      const y = pos.getY(i);
      pos.setX(i,pos.getX(i)*(1-.13*y)+.11*y);
      pos.setY(i,y+.095*pos.getX(i));
    }
    stone.computeVertexNormals();
    const obj = mesh(g,stone,silver,x,ground(x,z)+.27,z);
    obj.rotation.y = angle;
    obj.scale.set(w,.725,d);
    barrier(x,z,w,d,angle);
  }
}

// CUHK landmark gallery 18–21 (United College) and 31 (The Integration).
// https://www.cuhk.edu.hk/english/js/campus/cuhk_location_db.js
// https://www.cuhk.edu.hk/english/images/campus/photos/large/landmarks/18.jpg
const steel = new THREE.MeshStandardMaterial({color:0xbac2c6,roughness:.29,metalness:.32});

function stroke(g, material, points, width) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return mesh(g,new THREE.TubeGeometry(curve,points.length*4,width,8),material,0,0,0);
}

function glorious(g, ground, barrier) {
  // One folded U, seen from its open side in the Commons photo and
  // edge-on in CUHK's landmark 18. The two prongs bend in opposite ways.
  // https://commons.wikimedia.org/wiki/File:Glorious_United_Man.jpg
  g.rotation.y = -1.93;
  block(g,0x736a5b,0,-.145,0,3.8,.66,2.76);
  const fold = new THREE.Group();
  fold.position.set(-1.02,.265,0);
  fold.rotation.z = .75;
  g.add(fold);
  const u = new THREE.Shape();
  u.moveTo(2.02,-.81).lineTo(.68,-.81);
  u.absarc(.68,0,.81,-Math.PI/2,-3*Math.PI/2,true);
  u.lineTo(2.02,.81).lineTo(2.02,.067).lineTo(.68,.067);
  u.absarc(.68,0,.067,Math.PI/2,3*Math.PI/2,false);
  u.lineTo(2.02,-.067);
  const ramp = mesh(fold,new THREE.ExtrudeGeometry(u,{depth:.57,bevelEnabled:false}),
    steel,0,.57,0);
  ramp.rotation.x = Math.PI/2;
  function arm(outline, z) {
    const face = new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(x,y)));
    mesh(g,new THREE.ExtrudeGeometry(face,{depth:.743,bevelEnabled:false}),steel,0,0,z);
  }
  // Top edge of the inclined plate runs from (.07,2.06) to (.46,1.64).
  arm([[.065,2.06],[.15,2.6],[.04,3.17],[.1,3.62],[.67,3.57],
    [.61,3.13],[.72,2.55],[.46,1.64]],-.81);
  arm([[.065,2.06],[.67,2.06],[.94,1.31],[1.48,.64],[1.6,.17],
    [1.02,.17],[.9,.54],[.42,1.16],[.39,1.64]],.067);
  barrier(0,0,1.9,1.38,g.rotation.y,true);
}

function om(g, ground, barrier) {
  g.rotation.y = -1.24;
  drum(g,0x817e74,-.13,.68,.34);
  drum(g,steel,.084,.47,.098);
  oval(g,steel,0,.32,0,.23,.23,.23);
  const darkSteel = new THREE.MeshStandardMaterial({color:0x77796b,metalness:.44,roughness:.31});
  drum(g,darkSteel,1.01,.113,1.16);
  drum(g,steel,.553,.128,.08);
  const fork = new THREE.Shape();
  fork.moveTo(-.44,4.43).lineTo(-.44,1.94);
  fork.absarc(0,1.94,.44,Math.PI,2*Math.PI,false);
  fork.lineTo(.44,4.43).lineTo(.24,4.43).lineTo(.24,1.94);
  fork.absarc(0,1.94,.24,0,-Math.PI,true);
  fork.lineTo(-.24,4.43);
  mesh(g,new THREE.ExtrudeGeometry(fork,{depth:.23,bevelSize:.014,bevelThickness:.012,bevelSegments:1}),darkSteel,0,0,-.115);
  barrier(0,0,.68,.68);
}

function cosmos(g, ground, barrier) {
  drum(g,granite,-.08,.81,.43);
  drum(g,steel,.22,.52,.19);
  mesh(g,new THREE.CylinderGeometry(.435,.37,1.08,36),0x676650,0,.835,0);
  mesh(g,new THREE.CylinderGeometry(.113,.202,.366,28),steel,0,1.55,0);
  // Incline three bands around a common axis, a third of a turn apart.
  for (const turn of [0,2*Math.PI/3,4*Math.PI/3]) {
    const ring = mesh(g,new THREE.CylinderGeometry(.956,.956,.235,56,1,true),
      steel,0,2.39,0);
    ring.rotation.set(.61,.36,turn,'YZX');
    const inner = mesh(ring,ring.geometry,steel,0,0,0);
    inner.scale.set(-.94,1,.94);
    for (const y of [-.1175,.1175]) {
      mesh(ring,new THREE.RingGeometry(.898,.956,56),steel,0,y,0).rotation.x = -Math.sign(y)*Math.PI/2;
    }
  }
  barrier(0,0,.81,.81);
}

function release(g, ground, barrier) {
  block(g,0x57544f,0,.012,0,1.89,.102,1.89);
  block(g,0x373739,0,.103,0,1.74,.08,1.74);
  // Swelling, offset cast fragments. Vary the split at each latitude,
  // leaving an irregular cross of verdigris between worn bronze faces.
  const heart = 0x355052;
  oval(g,heart,0,1.03,0,.52,.56,.51);
  const shell = new THREE.Group();
  shell.position.y = 1.03;
  shell.rotation.set(.7,-.41,.82);
  g.add(shell);
  for (let i=0; i<5; i++) {
    const part = new THREE.Group();
    part.rotation.y = 2*i*Math.PI/5;
    shell.add(part);
    const start = .27+.21*(i%3), end = 2.94-.24*(i%2);
    const vertices = [], faces = [], edges = [];
    for (let j=0; j<=16; j++) {
      const t = j/16, lat = start+t*(end-start);
      const axis = vertices.length/3;
      const inset = .39*Math.sin(lat);
      vertices.push(-inset,.52*Math.cos(lat),0);
      for (let k=0; k<=10; k++) {
        const idx = vertices.length/3;
        const a = (k/10-.5)*(.98-.25*Math.sin(9*t+i))+.109*Math.sin(7*t+i);
        const r = (.9+.028*Math.cos(i+11*t))*Math.sin(lat);
        vertices.push(-r*Math.cos(a)-.048,.885*Math.cos(lat),r*Math.sin(a));
        if (j && k) faces.push(idx-13,idx-12,idx,idx-13,idx,idx-1);
        if (!j && k) edges.push(axis,idx-1,idx);
        if (j===16 && k) edges.push(axis,idx,idx-1);
        if (j && (k===0 || k===10)) edges.push(axis-12,idx-12,idx,axis-12,idx,axis);
      }
    }
    for (const [index,colour] of [[faces,i%2 ? 0x926b56 : 0x70594c],[edges,heart]]) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      geo.setIndex(index);
      geo.computeVertexNormals();
      mesh(part,geo,new THREE.MeshStandardMaterial({color:colour,side:THREE.DoubleSide,
        roughness:.46,metalness:.18}),0,0,0);
    }
  }
  barrier(0,0,.945,.945,0,true);
}

// CUHK's unveiling photographs show both sides of a single 3 m ovoid.
// https://www.cpr.cuhk.edu.hk/en/press/cuhk-unveils-sculpture-the-integration-in-golden-jubilee-alumni-garden/
function integration(g, ground, barrier) {
  drum(g,granite,-.12,2.14,.53);
  const copper = new THREE.MeshStandardMaterial({color:0x8a5d43,roughness:.52,metalness:.26});
  const mirror = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.18,metalness:.17});
  // Each horizontal section shares two seams. The young steel profile
  // projects from the front and the bearded bronze profile from the back.
  // Rows give height, radius, seam x and the depth of the facial relief.
  const rows = [
    [0,.38,.17,0],[.09,.52,.19,0],[.38,.71,.25,.025],[.7,.85,.36,.04],
    [.85,.9,.28,.08],[.94,.92,.09,.12],[1.06,.94,.075,.11],
    [1.14,.96,.14,.09],[1.2,.97,.025,.14],[1.26,.98,.11,.11],
    [1.32,.98,.018,.15],[1.43,.99,.085,.1],[1.49,.99,.05,.13],
    [1.55,.99,-.17,.26],[1.64,.99,-.14,.22],[1.89,.98,.035,.09],
    [2.02,.96,.06,.055],[2.13,.945,-.015,.14],[2.24,.92,-.04,.11],
    [2.52,.83,-.08,.045],[2.72,.7,-.06,.02],[2.87,.51,.01,0],
    [2.96,.28,.04,0],[3,0,0,0],
  ];
  for (const side of [-1,1]) {
    const vertices = [], faces = [], colors = [];
    const steps = 32;
    for (const [j,[y,r,x,lift]] of rows.entries()) {
      const seam = r ? Math.asin(x/r) : 0;
      for (let i=0; i<=steps; i++) {
        const t = i/steps, a = seam+side*Math.PI*t;
        const protrusion = Math.max(0,1-5*Math.min(t,1-t));
        const z = r*.91*Math.cos(a)+lift*protrusion*(1-2*t);
        const v = vertices.length/3;
        vertices.push(r*Math.sin(a),y+.145,z);
        const tint = y < .94 ? 0x85918c : y < 1.49 ? 0x536565 : y < 1.89 ? 0xb4c5cb : 0xdce9f1;
        colors.push(...new THREE.Color(tint).toArray());
        if (i && j) {
          const u = v-steps-1;
          if (side>0) faces.push(u-1,u,v, u-1,v,v-1);
          else faces.push(u-1,v,u, u-1,v-1,v);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    mesh(g,geo,side>0 ? mirror : copper,0,0,0);
    const face = side>0 ? steel : copper;
    oval(g,face,side*.24,2.11,side*.906,.14,.065,.055);
    stroke(g,face,[[.05,2.22,.96],[.24,2.31,.96],[.46,2.25,.82]]
      .map(([x,y,z])=>[x*side,y,z*side]),.047);
  }
  for (let i=0; i<4; i++) {
    const x = -.14-i*.08;
    stroke(g,copper,[[x,1.3,-.96],[x-.07,1.08,-.89],[x,.91,-.8],[x+.12,.68,-.66]],.033);
  }
  barrier(0,0,.995,.99);
}

// https://www.shho.cuhk.edu.hk/about/college-identity/
// https://www.shho.cuhk.edu.hk/campus-guided-tour-chu-tat-shings-sculptures-at-cuhk/
function home(g, ground, barrier) {
  g.rotation.y = -1.4;
  block(g,0x302f34,0,.14,0,2.42,.36,2.42);
  block(g,0x494847,0,.386,0,2.07,.137,2.07);
  block(g,0x302f34,0,.9,0,1.91,1.17,1.91);
  block(g,0x58575b,0,1.535,0,2.05,.11,2.05);
  drum(g,0x242629,1.568,.258,.162);
  const ink = new THREE.MeshStandardMaterial({color:0x343539,roughness:.33,metalness:.36});
  // The brush doubles back and over itself in depth.
  stroke(g,ink,[[-1.16,3.68,.06],[-1.22,3.37,.09],[-.93,3.42,.1],[.27,3.91,0],
    [1,3.85,-.12],[.7,3.5,-.18],[-.66,2.93,.08],[-.19,3.55,.11],[.22,4.37,.06],
    [.09,4.561,0],[-.15,4.12,-.05],[.05,3.49,-.09],[.28,2.55,0],[.12,1.72,.06],
    [-.35,1.63,.14],[-.33,2.13,.21],[.41,2.61,.11],[1.02,2.56,0],[1.33,2.18,-.06]],.074);
  stroke(g,ink,[[-.74,2.31,-.1],[.21,2.99,.19],[.45,3.23,.08],[-.03,3.23,-.17],[-.67,3.02,-.08]],.067);
  stroke(g,ink,[[-.49,1.96,.12],[-.13,2.53,.02],[.48,2.95,-.06],[.54,2.26,-.08],[.24,1.72,.03],[0,1.61,.07]],.062);
  barrier(0,0,1.21,1.21,g.rotation.y,true);
}

function zhong(g, ground, barrier) {
  // Three independent 人 forms. CUHK Alumni Magazine, December 2006.
  // https://commons.wikimedia.org/wiki/File:CUHK_ChungChiTong.JPG
  for (const [x,z,h,a] of [[0,1.3,4.45,0],[-1.69,-1,3.54,-.36],[1.69,-1,3.54,.36]]) {
    const arch = new THREE.Group();
    g.add(arch);
    arch.position.set(x,ground(x,z),z);
    arch.rotation.y = a;
    const shape = new THREE.Shape();
    shape.moveTo(-1.12,-.24).quadraticCurveTo(-.105,h*.42,-.085,h-.1)
      .lineTo(0,h).lineTo(.085,h-.1).quadraticCurveTo(.105,h*.42,1.12,-.24)
      .lineTo(.934,-.24).quadraticCurveTo(.37,h*.24,0,h*.5)
      .quadraticCurveTo(-.37,h*.24,-.934,-.24);
    mesh(arch,new THREE.ExtrudeGeometry(shape,{depth:.25,bevelEnabled:false}),0x47474c,0,0,-.125);
    barrier(x,z,1.09,.13,a,true);
  }
}

// The original 1959 gate pillars were re-erected in Palm Garden in 2001.
// https://www.ccc.cuhk.edu.hk/en/content.php?wid=397 (history and photos)
// https://www.ccc.cuhk.edu.hk/tc/content.php?wid=399 (college couplet)
// © OpenStreetMap contributors, node 14178264318. The angle and dimensions
// are estimates from the college handbook (2026–27, p. 18).
function couplet(g, ground, barrier) {
  const stone = 0xaaa99f;
  const base = new THREE.Group();
  const yaw = -.97;
  base.rotation.y = yaw;
  g.add(base);
  block(base,0x888781,0,-.07,0,3.86,.36,1.87);

  // Read each line from top to bottom, starting with the right pillar.
  function inscription(text, horizontal=false) {
    const canvas = document.createElement('canvas');
    canvas.width = horizontal ? 256 : 96;
    canvas.height = horizontal ? 96 : 960;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = horizontal ? '#888781' : '#f4f2e8';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 44px "Kaiti TC", KaiTi, "Noto Serif CJK HK", serif';
    ctx.fillStyle = horizontal ? '#fff9e6' : '#24221f';
    [...text].forEach((char,i) => ctx.fillText(char,
      horizontal ? 64+128*i : 48, horizontal ? 48 : 55+50*i));
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({map});
  }

  for (const [x,angle,text] of [[-1.21,.55,'基礎在育才當海山勝境有懷胞與陶鑄人羣'],
                                 [.02,-.55,'崇高惟博愛本天地立心無間東西溝通學術']]) {
    const pier = new THREE.Group();
    pier.position.set(x,.11,-.27);
    pier.rotation.y = angle;
    base.add(pier);
    block(pier,stone,0,2.26,0,.76,4.52,.46);
    mesh(pier,new THREE.PlaneGeometry(.4,3.72),inscription(text),0,2.42,.235);
  }
  // Low return in front of the right pillar, with the title and bronze inset.
  block(base,0x888781,.66,.5,.69,2.18,.78,.36);
  mesh(base,new THREE.PlaneGeometry(1.28,.54),inscription('聯崇',true),.35,.5,.875);
  block(base,0x62573f,1.32,.5,.88,.39,.5,.025);
  barrier(0,0,1.93,.94,yaw,true);

  // The palms mark the back of the lawn. Keep the west footpath open.
  for (const [x,z,h] of [[-.8,-5.4,2.1],[3.7,-4.1,6.5],[6,-1.4,4.7]]) {
    const y = ground(x,z);
    mesh(g,new THREE.CylinderGeometry(.12,.22,h,9),0x846955,x,y+h/2,z);
    barrier(x,z,.21,.21);
    for (let i=0; i<9; i++) {
      const frond = new THREE.Group();
      frond.position.set(x,y+h,z);
      frond.rotation.y = i*2.4;
      frond.scale.setScalar(i%2 ? .78 : 1);
      g.add(frond);
      const green = i%2 ? 0x507937 : 0x386730;
      oval(frond,green,.48,.18,0,.68,.095,.25).rotation.z = .33;
      oval(frond,green,1.35,.04,0,.74,.09,.21).rotation.z = -.62;
    }
  }
}

function seated(g, colour, crossLegged) {
  cast(g,colour,[[.63,.42,.3],[.89,.36,.27],[1.39,.41,.26],[1.53,.26,.19],[1.63,.13,.13]]);
  const head = new THREE.Group();
  head.position.set(0,1.765,.022);
  head.scale.setScalar(.8);
  portrait(head,colour,0,true);
  if (crossLegged) {
    oval(head,0x4c382d,0,.19,-.055,.2,.123,.194);
    oval(head,0x4c382d,0,-.088,.214,.1,.023,.024);
  }
  g.add(head);
  for (const s of [-1,1]) {
    const x = s*.183;
    if (crossLegged && s > 0) {
      stroke(g,colour,[[x,.71,.09],[-.04,.84,.45],[-.2,.87,.73],[-.33,.65,.8],[-.54,.34,.89]],.134);
      oval(g,colour,-.564,.28,.945,.128,.096,.24).rotation.y = -.45;
    } else {
      oval(g,colour,x,.69,.34,.175,.183,.43);
      oval(g,colour,x,.51,.634,.137,.428,.151);
      oval(g,colour,x,.165,.759,.134,.096,.27);
    }
    oval(g,colour,s*.373,1.176,.09,.113,.362,.143).rotation.z = s*.13;
    stroke(g,colour,[[s*.397,.94,.1],[s*.241,.93,.32],[s*.065,.93,.48]],.106);
    oval(g,colour,s*.061,.94,.476,.104,.067,.128);
    block(g,colour,s*.118,1.38,.244,.083,.36,.04).rotation.z = -s*.41;
  }
}

function lao(g, ground, barrier) {
  g.rotation.y = -.46;
  roundBase(g,ground,slate,1.54,.12);
  // The rock seat continues down the bank beside the crossed legs.
  cast(g,0x82624a,[[.09,1.11,.72,.15,-.04],[.27,.85,.55,.21,-.09],
    [.52,.57,.39,.13,-.06],[.84,.33,.27]],10);
  block(g,0x383739,0,.213,1.25,1.33,.08,.49).rotation.x = .52;
  seated(g,bronze,true);
  barrier(0,0,1.54,1.54);
}

// https://commons.wikimedia.org/wiki/File:Dr_Li_Choh-ming%27s_statue_in_CUHK_Institue_of_Chinese_Studies.jpg
function li(g, ground, barrier) {
  block(g,patina,0,.045,.31,1.02,.09,1.53);
  // Li is seated in an armchair with a book across his lap.
  cast(g,0x70897e,[[.08,.47,.4],[.64,.49,.4],[1.12,.46,.16,0,-.24]]);
  for (const side of [-1,1]) {
    block(g,0x748981,side*.401,.66,.195,.13,.44,.61);
    block(g,0x9ba69a,side*.145,.907,.498,.296,.058,.427).rotation.z = side*.12;
  }
  seated(g,0x839990,false);
  barrier(0,.31,.51,.765,0,true);
}

// The 2010 unveiling places this 3.3 m standing figure opposite Yat Sen
// Hall. The photographed black pedestal accounts for about 45% of it.
// https://www.cpr.cuhk.edu.hk/en/press/cuhk-unveils-sun-yat-sen-statue/
function sun(g, ground, barrier) {
  g.rotation.y = Math.atan2(-343+263.79,1309-1250.32);
  const stone = 0x222124, coat = 0x694632;
  block(g,stone,0,-.18,0,1.27,.64,1.27);
  block(g,0x302f31,0,.774,0,1.12,1.27,1.12);
  block(g,stone,0,1.437,0,1.18,.092,1.18);
  for (const s of [-1,1]) {
    oval(g,coat,s*.117,1.536,.034,.079,.058,.152);
    drum(g,coat,1.603,.066,.116).position.x = s*.117;
  }
  cast(g,coat,[[1.62,.278,.218],[1.98,.231,.175],[2.48,.189,.152]]);
  for (let i=-2; i<=2; i++) {
    const z = .193-.017*i*i;
    stroke(g,bronze,[[i*.086,1.64,z],[i*.068,2.03,z*.85],[i*.06,2.47,z*.71]],.016);
  }
  cast(g,bronze,[[2.43,.225,.179],[2.68,.207,.155],[2.92,.253,.14],[3,.093,.11]]);
  drum(g,coat,3.006,.106,.085);
  const head = new THREE.Group();
  head.position.y = 3.137;
  head.scale.setScalar(.572);
  head.rotation.x = .12;
  portrait(head,bronze,0,false);
  oval(head,0x432f21,0,-.082,.235,.094,.024,.027);
  g.add(head);
  for (const s of [-1,1]) {
    stroke(g,bronze,[[s*.167,2.872,0],[s*.277,2.681,.069],[s*.17,2.728,.316]],.085);
    oval(g,bronze,s*.165,2.732,.345,.054,.065,.067);
    const page = block(g,0x51372b,s*.084,2.789,.365,.171,.31,.032);
    page.rotation.set(-.42,s*.29,0);
  }
  barrier(0,0,.635,.635,g.rotation.y,true);
}

// https://www.ws.cuhk.edu.hk/timeline/hundred-harmony-unveiling-ceremony/
// https://www.ws.cuhk.edu.hk/campus-introduction/
// The college photographs show the relief on the return to the right of
// the glazed lobby. Its dimensions and offset from the doors are estimates.
function harmony(lobby) {
  // South-facing return under the entrance gallery. The foyer is on the
  // east face of the centre wing, above the hillside at the drop-off.
  block(lobby,0xdfcdb7,-.3,-.9,-1.15,6.5,20.2,2.3);
  block(lobby,0x53717c,-3.05,1.42,3.8,.42,6,7.6);
  for (let i=0; i<=6; ++i) {
    block(lobby,0xb3bfc0,-2.78,1.45,i*1.25,.13,5.98,.085);
  }
  for (const h of [3.1,4.42]) block(lobby,0xcad1d0,-2.77,h,3.8,.14,.12,7.6);
  block(lobby,0x98a3a5,-2.12,3.24,4.6,1.5,.18,4.9);
  for (const z of [3.65,3.85]) block(lobby,0xe2ded2,-2.69,1.18,z,.06,.86,.04);

  // Protect the exposed end of the landing beside the gallery pier.
  block(lobby,0xb7afa1,4.65,-5.15,-.22,3.6,12,.38);
  for (const x of [3.06,4.8,6.34]) block(lobby,slate,x,1.29,-.2,.07,1,.07);
  for (const y of [1.25,1.8]) block(lobby,slate,4.7,y,-.2,3.38,.06,.06);

  // Fourteen tiles across, with two green border courses and a raised
  // central 和 spanning four tiles. Vary the strokes to suggest the
  // different carvings without needing a CJK font or a downloaded texture.
  const g = new THREE.Group();
  g.position.y = 2.24;
  lobby.add(g);
  block(g,0x282d32,0,0,.065,3.48,3.48,.14);
  // Wide dark mitred frame around a double border of jade tiles.
  for (let i=0; i<4; i++) {
    const frame = new THREE.Shape([[-1.73,1.73],[1.73,1.73],[1.414,1.414],[-1.414,1.414]]
      .map(([x,y])=>new THREE.Vector2(x,y)));
    mesh(g,new THREE.ExtrudeGeometry(frame,{depth:.032,bevelEnabled:false}),
      i%2 ? 0x3c4146 : 0x30363a,0,0,.128).rotation.z = i*Math.PI/2;
  }
  block(g,0xbdb497,0,0,.14,2.86,2.86,.025);
  const relief = new THREE.InstancedMesh(new THREE.BoxGeometry(),
    new THREE.MeshStandardMaterial({roughness:.39}), 14*14 + (14*14 - 4*4 + 1)*9);
  const stamp = new THREE.Object3D();
  let count = 0;
  function tile(c,x,y,z,w,h,d,angle=0) {
    stamp.position.set(x,y,z);
    stamp.rotation.z = angle;
    stamp.scale.set(w,h,d);
    stamp.updateMatrix();
    relief.setMatrixAt(count,stamp.matrix);
    relief.setColorAt(count++,new THREE.Color(c));
  }
  function carving(x,y,size,c,style) {
    const depth = size > .2 ? .067 : .016;
    const lean = Math.sin(style*37)*.23, tilt = Math.cos(style*13)*.19;
    const width = size*(.065+.02*Math.sin(style*7));
    function mark(a,b,u,v) {
      const dx = u-a+lean*(v-b), dy = v-b+tilt*(u-a);
      tile(c,x+size*(a+lean*b+dx/2),y+size*(b+tilt*a+dy/2),.197+depth/2,
        size*Math.hypot(dx,dy)+width*.55,width,depth,Math.atan2(dy,dx));
    }
    const sweep = .085*Math.cos(style*5);
    mark(-.08,.4,-.4,.31+sweep);
    mark(-.44,.11,-.03,.14);
    mark(-.22,.34,-.22,-.4);
    mark(-.22,.1,-.46,-.21+sweep);
    mark(-.22,.08,-.05,-.1);
    mark(.06,.2,.1,-.22);
    mark(.06,.2,.43,.23);
    mark(.43,.23,.38+sweep,-.21);
    mark(.1,-.16,.38+sweep,-.14);
  }
  for (let i=0; i<14; ++i) for (let j=0; j<14; ++j) {
    const r = Math.min(i,j,13-i,13-j);
    const x = (i-6.5)*.2, y = (j-6.5)*.2;
    const green = r<2 || r>=5;
    const jade = (i+3*j)%5 < 2 ? 0x23663c : 0x164a2b;
    tile(green ? jade : 0xe6daba,x,y,.175,.194,.194,.05);
    if (r<5) carving(x,y,.17,green ? 0xefe7c9 : 0x254938,14*i+j);
  }
  carving(0,0,.74,0xfff2d1,.12);
  relief.receiveShadow = true;
  g.add(relief);
}

// Close the wedge between the two raised paths to node 4164 and the
// curved kerb. Without this apron the viewing spot is down on the slope.
function lobbyApron(root, surveyToScene, surfaces) {
  const vertices = [], indices = [];
  // South, east at the inside kerb, height at doors, height at kerb.
  for (const [s,e,left,right] of [
    [1419.25,7.9,57.45,58.1], [1420.25,7.9,57.3,58.1],
    [1420.6,6.88,57.26,57.99], [1420.8,6.36,57.24,57.93],
    [1421.3,5.14,57.2,57.84],
    [1422.3,3.8,57.13,57.69], [1423.3,2.84,57.08,57.57],
    [1424.3,2.13,57.04,57.46], [1425.3,1.62,57.06,57.35],
    [1426.3,1.24,57.11,57.23], [1427.3,.94,57.13,57.13],
    [1428,.8,57.04,57.05], [1429,.64,56.92,56.95],
    [1430,.54,56.8,56.83], [1431,.42,56.72,56.82],
  ]) {
    const i = vertices.length/3;
    const [x,z] = surveyToScene(-1.65,s);
    vertices.push(x,left,z,surveyToScene(e,s)[0],right,z);
    if (i) indices.push(i-2,i,i-1,i-1,i,i+1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  mesh(root,geo,0xcfc8ba,0,0,0);
  surfaces.add(geo,'terrace');
}

// offset is the map camera vector in scene units. walk is the horizontal
// offset for a viewing spot on the lawn or the adjacent pavement.
const sites = [
  { id:'lws-harmony', title:'Hundred Harmony', college:'Lee Woo Sing College',
    site:[1.5,1419.35], build:harmony, deck:true, height:3.92, offset:[1.65,.54,5.88], walk:[-.47,3.45] },
  { id:'shaw-terrace', title:'Shaw Terrace', college:'Shaw College',
    site:[-335.43,1427.9], build:terrace, height:7.85, offset:[3.5,2.65,9.45], walk:[.25,6.5] },
  { id:'na-confucius', title:'Statue of Confucius', college:'New Asia College',
    site:[428.35,1587.11], build:confucius, height:3.57, offset:[-1.14,.76,-4.99], walk:[-.9,-3.8] },
  { id:'na-tang', title:'Statue of Tang Chun-I', college:'New Asia College',
    site:[415.1,1579], build:tang, height:2.92, offset:[1.03,.74,4.58], walk:[1.4,3] },
  { id:'na-universe', title:'Universe', college:'New Asia College',
    site:[423.5,1572.2], build:universe, height:1.1, offset:[1.25,3.7,8.8], walk:[.5,4.5] },
  // Leave the full width of footway 230182603 south of the plinth.
  { id:'na-clock', title:'New Asia College Clock Tower', college:'New Asia College',
    site:[526.37,1535.4], build:clock, height:8.15, offset:[5.7,.95,5.66], walk:[3.42,3.42] },
  { id:'shaw-sun', title:'Statue of Sun Yat-sen', college:'Shaw College',
    site:[-263.79,1250.32], build:sun, height:3.3, offset:[-3.15,.74,3.62], walk:[-2.8,1.93] },
  { id:'uc-glorious', title:'Glorious United Man', college:'United College',
    site:[-16,1588], build:glorious, height:3.7, offset:[-2.4,1.16,-4.59], walk:[-1.76,-2.93] },
  { id:'uc-om', title:'OM', college:'United College',
    site:[-20.5,1573], build:om, height:4.43, offset:[-5.78,.72,1.91], walk:[-3.19,.74] },
  { id:'uc-cosmos', title:'Ultimate Cosmos', college:'United College',
    site:[-16.6,1569.4], build:cosmos, height:3.4, offset:[1.84,.63,4.68], walk:[1,3.4] },
  { id:'uc-release', title:'Release', college:'United College',
    site:[-14.6,1545], build:release, height:1.96, passage:true, offset:[-2.65,.58,.4], walk:[-2.08,.2] },
  { id:'shho-home', title:'Sculpture of Home', college:'S.H. Ho College',
    site:[589.05,1863.7], build:home, height:4.59, deck:true, offset:[-5.85,1.12,1.66], walk:[-3.5,.61] },
  { id:'cc-zhong', title:'Zhong', college:'Chung Chi College',
    site:[435,2041], build:zhong, height:4.45, offset:[1.72,1.15,5.73], walk:[-.8,4.5] },
  { id:'cc-lao', title:'Statue of Lao Sze-kwang', college:'Chung Chi College',
    site:[447,2107], build:lao, height:2.02, offset:[.7,.74,3.86], walk:[.61,3.3] },
  { id:'cc-couplet', title:'College Couplet', college:'Chung Chi College',
    site:[564.36,2276.47], build:couplet, height:4.63, offset:[-3.83,.3,2.91], walk:[-2.68,1.51] },
  { id:'ics-li', title:'Statue of Li Choh-ming', college:'Institute of Chinese Studies',
    site:[128.55,1767.6], build:li, height:2, passage:true, offset:[.93,.83,3.42], walk:[.1,3.25] },
  // The mall already supplies both the model and label.
  { id:'gate', title:'Gate of Wisdom', college:'University Mall',
    site:[91,1739.55], height:5.84, deck:true, offset:[-8.1,.34,-.68], walk:[-5.55,.06] },
  { id:'integration', title:'The Integration', college:'Eastern campus',
    site:[951.32,1480.09], build:integration, height:3.145, deck:true, offset:[1.24,.51,5.94], walk:[.78,3.22] },
];

export const isOutdoorArt = id => sites.some(site => site.id === id);

export function createOutdoorArt(surveyToScene, surfaces, eye) {
  const root = new THREE.Group();
  root.name = 'outdoor-art';
  // Rounded bases and low plinths do not have the tall vertical edges
  // used by the wall index. Keep Ground view outside their footprints.
  const barriers = [];
  const labels = [], views = [];
  lobbyApron(root,surveyToScene,surfaces);
  for (const {id,title,college,site,build,height,offset,walk,passage,deck} of sites) {
    const [x,z] = surveyToScene(...site);
    const floor = (u,v) => surfaces.height(u,v,Infinity,passage ? 'passage' : null);
    const y = deck || passage ? floor(x,z) : surfaces.terrain(x,z);
    const u = x+walk[0], v = z+walk[1];
    const eyeY = floor(u,v)+eye;
    const g = new THREE.Group();
    g.name = id;
    g.position.set(x,y,z);
    g.scale.setScalar(SCALE);
    const ground = (u,v) => (surfaces.terrain(x+u*SCALE,z+v*SCALE)-y)/SCALE;
    function barrier(dx,dz,w,d,angle=0,rect=false) {
      barriers.push({ x:x+dx*SCALE, z:z+dz*SCALE, y:y+(deck || passage ? 0 : SCALE*ground(dx,dz)),
        rect, w:w*SCALE+.1, d:d*SCALE+.1, cos:Math.cos(angle), sin:Math.sin(angle) });
    }
    build?.(g, ground, barrier);
    if (build === terrace) {
      terraceSteps(root,x,z,surfaces);
      barrier(0,0,5.93,2.275,g.rotation.y,true);
    }
    if (id === 'gate') {
      // Sloping cuts in the two bronze piers lack vertical wall edges.
      barrier(0,-2.28,1.01,.96,0,true);
      barrier(0,3.12,1.02,.99,0,true);
    }
    if (build === clock) barrier(0,0,1.095,1.095,0,true);
    if (build === tang) barrier(0,0,1.59,1.59);
    if (build === confucius) barrier(0,0,.92,.8,0,true);
    if (build) root.add(g);
    const look = [x,g.position.y+height*SCALE*.51,z + (build === universe ? -1.3 : 0)];
    const pos = look.map((n,i) => n+offset[i]);
    if (build) labels.push({ id, text:title, pos:[x,g.position.y+height*SCALE+.45,z], priority:14, band:'mid' });
    views.push({
      id, title, kicker:college, help:title+' · '+college, campus:true, scenic:true, art:true, scene:'route', t:.7,
      artHeight:height*SCALE,
      orbit:{ pos, look, fov:height < 4 ? 34 : 46 },
      walk:{ pos:[u,eyeY,v], look, fov:60 },
    });
  }
  function blocks(x,z,feet) {
    for (const b of barriers) {
      const u = x-b.x, v = z-b.z;
      if (Math.abs(u)>4 || Math.abs(v)>4 || Math.abs(feet-b.y)>1) continue;
      const a = (u*b.cos-v*b.sin)/b.w, c = (u*b.sin+v*b.cos)/b.d;
      if (b.rect ? Math.max(Math.abs(a), Math.abs(c)) < 1 : a*a+c*c < 1) return true;
    }
    return false;
  }
  return {root,labels,views,blocks};
}
