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
const bronze = 0x765236;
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
  oval(g,c,0,y,.04,.186,.25,.2);
  oval(g,c,0,y+.126,-.004,.194,.159,.193);
  block(g,c,0,y-.015,.237,.055,.095,.07).rotation.x = -.18;
  for (const s of [-1,1]) {
    oval(g,c,s*.183,y,.032,.032,.067,.047);
    oval(g,0x342e29,s*.076,y+.02,.218,.036,.011,.012);
    oval(g,c,s*.08,y+.054,.216,.074,.019,.028).rotation.z = s*.11;
    if (glasses) {
      const lens = mesh(g, new THREE.TorusGeometry(.062,.009,5,12),0x413327,s*.082,y+.015,.245);
      lens.scale.y = .84;
    }
  }
  if (glasses) block(g,0x413327,0,y+.025,.245,.053,.015,.016);
  oval(g,0x483f34,0,y-.106,.212,.058,.009,.011);
}

function confucius(g) {
  // Van Lau's figure looks north, with the bamboo behind it.
  g.rotation.y = Math.PI;
  block(g,slate,0,.14,0,1.84,.68,1.6);
  block(g,granite,0,.52,0,1.63,.12,1.41);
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
  block(g,0x506961,0,1.84,-.47,.47,2.83,.12);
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
  portrait(g,bronze,2.692,true);
}

function terrace(g) {
  // Two crossing, folded granite supports over a planted terrace. Separate
  // the two planes at the joint so the central negative space stays open.
  g.rotation.y = .16;
  block(g,0x817d77,0,-.34,0,11.6,2.26,4.3);
  block(g,0xd6cabe,0,.86,0,11.86,.18,4.55);
  block(g,0x596441,0,1.05,0,11.43,.2,4.08);
  const face = 0x63676d, joint = 0x303237;
  function panel(points, z, d) {
    const shape = new THREE.Shape(points.map(([x,y]) => new THREE.Vector2(x,y)));
    const geo = new THREE.ExtrudeGeometry(shape,{depth:d,bevelThickness:.027,bevelSize:.027,bevelSegments:1});
    mesh(g,geo,face,0,0,z-d/2);
  }
  panel([[-5,1],[-5,7.85],[-3.65,7.85],[1.83,1],[.07,1],[-3.27,5.13],[-3.27,1]],-.58,1.1);
  panel([[-3.52,1],[.62,4.68],[5.46,4.68],[5.46,3.84],[3.81,3.44],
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

function clock(g) {
  // Square base and paired triangular piers under a round crown.
  // https://commons.wikimedia.org/wiki/File:New_Asia_College_Clock_Tower_2016.jpg
  block(g,granite,0,.01,0,2.19,1.02,2.19);
  drum(g,granite,.635,1.053,.23);
  for (const side of [-1,1]) {
    const triangle = new THREE.Shape([[-.49,-.49],[.49,-.49],[-.49,.49]]
      .map(([x,z]) => new THREE.Vector2(x*side,z*side)));
    const pier = mesh(g, new THREE.ExtrudeGeometry(triangle,{depth:5.42,bevelEnabled:false}),
      granite,-side*.034,.74,side*.034);
    pier.rotation.x = -Math.PI/2;
  }
  drum(g,granite,6.27,1.2,.27);
  drum(g,granite,7.97,1.2,.29);
  block(g,granite,0,7.12,0,1.655,1.5,1.655);
  // One dial shared by all four faces. The hands are part of the model.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fbf7e8';
  ctx.fillRect(0,0,256,256);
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
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const dial = new THREE.MeshStandardMaterial({map:texture});
  for (let i=0; i<4; i++) {
    const side = new THREE.Group();
    side.rotation.y = i*Math.PI/2;
    g.add(side);
    block(side,slate,0,7.12,.855,1.45,1.44,.09);
    mesh(side,new THREE.PlaneGeometry(1.36,1.36),dial,0,7.12,.905);
  }
}

function universe(g, ground, barrier) {
  // Danny Lee's three polished forms sit directly on the sloping lawn.
  // A vertex tint suggests sky and grass reflections without a cube camera.
  const silver = new THREE.MeshStandardMaterial({vertexColors:true, roughness:.2, metalness:.18});
  for (const [x,z,w,d,angle] of [[0,0,1.64,1.15,.4],[-5.2,-4.1,1.36,1.04,-.4],[3.85,-6.2,1.45,1.1,.81]]) {
    const stone = new THREE.SphereGeometry(1,32,20);
    const pos = stone.attributes.position;
    const colors = [];
    for (let i=0; i<pos.count; i++) {
      const y = pos.getY(i);
      const tint = new THREE.Color(y < .08 ? 0x4a655b : y < .28 ? 0x364453 : y < .41 ? 0xf3f7fa : 0x98b9d7);
      colors.push(...tint.toArray());
    }
    stone.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    const obj = mesh(g,stone,silver,x,ground(x,z)+.31,z);
    obj.rotation.y = angle;
    obj.scale.set(w,.675,d);
    barrier(x,z,w,d,angle);
  }
}

// CUHK landmark gallery 18–21 (United College) and 31 (The Integration).
// https://www.cuhk.edu.hk/english/js/campus/cuhk_location_db.js
// https://www.cuhk.edu.hk/english/images/campus/photos/large/landmarks/18.jpg
const steel = new THREE.MeshStandardMaterial({color:0xc5d0da,roughness:.31,metalness:.24});

function stroke(g, material, points, width) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return mesh(g,new THREE.TubeGeometry(curve,points.length*4,width,8),material,0,0,0);
}

function glorious(g, ground, barrier) {
  // The U folds up into 人. Sweep a rectangular section around the
  // bend, keeping the two branches joined at the foot.
  // https://commons.wikimedia.org/wiki/File:Glorious_United_Man.jpg
  g.rotation.y = -1.74;
  block(g,granite,0,-.18,0,3.8,.66,2.76);
  const spine = new THREE.CatmullRomCurve3([
    [-1.58,.38,.7],[-.93,1.04,.37],[-.16,1.67,.07],[.4,1.22,0],
    [1.18,.46,-.09],[1.45,.62,-.16],[.78,1.78,-.27],[.89,2.55,-.42],[.67,3.58,-.47],
  ].map(v => new THREE.Vector3(...v)));
  const sections = [], triangles = [];
  for (let i=0; i<=48; i++) {
    const p = spine.getPointAt(i/48), t = spine.getTangentAt(i/48);
    const n = new THREE.Vector3(-t.y,t.x,0).normalize();
    const b = new THREE.Vector3().crossVectors(t,n);
    for (const [u,v] of [[-.3,-.38],[.3,-.38],[.3,.38],[-.3,.38]]) {
      sections.push(...p.clone().addScaledVector(n,u).addScaledVector(b,v).toArray());
    }
    for (let j=0; i && j<4; j++) {
      const a = 4*i+j, c = 4*i+(j+1)%4;
      triangles.push(a-4,c-4,c, a-4,c,a);
    }
  }
  const end = sections.length/3-4;
  triangles.push(0,2,1,0,3,2,end,end+1,end+2,end,end+2,end+3);
  const ribbon = new THREE.BufferGeometry();
  ribbon.setAttribute('position',new THREE.Float32BufferAttribute(sections,3));
  ribbon.setIndex(triangles);
  const folded = ribbon.toNonIndexed();
  folded.computeVertexNormals();
  mesh(g,folded,steel,0,0,0);
  barrier(0,0,1.9,1.38,g.rotation.y,true);
}

function om(g, ground, barrier) {
  g.rotation.y = -1.24;
  drum(g,slate,-.06,.68,.48);
  oval(g,steel,0,.32,0,.23,.23,.23);
  drum(g,steel,1.01,.085,1.16);
  const fork = new THREE.Shape();
  fork.moveTo(-.44,4.43).lineTo(-.44,1.94);
  fork.absarc(0,1.94,.44,Math.PI,2*Math.PI,false);
  fork.lineTo(.44,4.43).lineTo(.24,4.43).lineTo(.24,1.94);
  fork.absarc(0,1.94,.24,0,-Math.PI,true);
  fork.lineTo(-.24,4.43);
  mesh(g,new THREE.ExtrudeGeometry(fork,{depth:.23,bevelEnabled:false}),steel,0,0,-.115);
  barrier(0,0,.68,.68);
}

function cosmos(g, ground, barrier) {
  drum(g,granite,-.08,.81,.43);
  drum(g,steel,.22,.52,.19);
  drum(g,slate,.85,.43,1.12);
  drum(g,steel,1.49,.18,.29);
  // Incline three bands around a common axis, a third of a turn apart.
  for (const turn of [0,2*Math.PI/3,4*Math.PI/3]) {
    const ring = mesh(g,new THREE.CylinderGeometry(.956,.956,.235,56,1,true),
      steel,0,2.39,0);
    ring.rotation.set(.59,0,turn,'ZXY');
    const inner = mesh(ring,ring.geometry,steel,0,0,0);
    inner.scale.set(-.94,1,.94);
    for (const y of [-.1175,.1175]) {
      mesh(ring,new THREE.RingGeometry(.898,.956,56),steel,0,y,0).rotation.x = -Math.sign(y)*Math.PI/2;
    }
  }
  barrier(0,0,.81,.81);
}

function release(g, ground, barrier) {
  block(g,slate,0,.06,0,1.89,.19,1.89);
  // Cast lobes split away from a dark, exposed centre. Close each
  // longitude with its own radial cut instead of leaving a hollow back.
  oval(g,0x504439,0,1.04,0,.48,.48,.48);
  const shell = new THREE.Group();
  shell.position.y = 1.04;
  shell.rotation.z = .51;
  g.add(shell);
  for (let i=0; i<5; i++) {
    const part = new THREE.Group();
    shell.add(part);
    part.rotation.y = 2*i*Math.PI/5;
    const start = .38 + .13*(i%3), end = 2.88 - .19*(i%2);
    const shape = new THREE.SphereGeometry(.87,10,14,-.52,1.04,start,end-start);
    mesh(part,shape,0x975633,-.075,0,0);
    for (const angle of [-.52,.52]) {
      const face = mesh(part,new THREE.RingGeometry(0,.87,14,1,Math.PI/2+start,end-start),
        patina,-.075,0,0);
      face.rotation.y = angle;
      if (angle < 0) face.scale.z = -1;
    }
    for (const angle of [start,end]) {
      const cap = mesh(part,new THREE.CircleGeometry(.87*Math.sin(angle),10,Math.PI-.52,1.04),
        bronze,-.075,.87*Math.cos(angle),0);
      cap.rotation.x = -Math.PI/2;
      if (angle === end) cap.scale.z = -1;
    }
  }
  drum(g,slate,.2,.35,.18);
  barrier(0,0,.945,.945,0,true);
}

function integration(g, ground, barrier) {
  drum(g,granite,-.12,2.14,.53);
  // Complementary profiles in the two halves of a polished oval.
  for (const side of [-1,1]) {
    const half = new THREE.Group();
    half.scale.x = side;
    g.add(half);
    const profile = new THREE.Shape();
    profile.moveTo(.18,.16).bezierCurveTo(1.87,.06,1.87,3.42,.18,3.34);
    profile.lineTo(.18,2.52).lineTo(.36,2.2).lineTo(.25,2.05).lineTo(.04,1.76)
      .lineTo(.26,1.71).lineTo(.18,1.54).lineTo(.29,1.46).lineTo(.22,1.29)
      .lineTo(.42,1.18).lineTo(.44,.87).lineTo(.18,.78);
    mesh(half,new THREE.ExtrudeGeometry(profile,{depth:.42,bevelSize:.078,bevelThickness:.19,
      bevelSegments:4}),side > 0 ? steel : bronze,0,.1,-.21);
  }
  barrier(0,0,1.6,.46,0,true);
}

// https://www.shho.cuhk.edu.hk/about/college-identity/
// https://www.shho.cuhk.edu.hk/campus-guided-tour-chu-tat-shings-sculptures-at-cuhk/
function home(g, ground, barrier) {
  g.rotation.y = -1.4;
  block(g,slate,0,.14,0,2.42,.36,2.42);
  block(g,0x302f34,0,.9,0,1.91,1.17,1.91);
  block(g,0x58575b,0,1.51,0,2.05,.09,2.05);
  const ink = 0x383638;
  // The brush doubles back and over itself in depth.
  stroke(g,ink,[[-1.16,3.68,.06],[-1.22,3.37,.09],[-.93,3.42,.1],[.27,3.91,0],
    [1,3.85,-.12],[.7,3.5,-.18],[-.66,2.93,.08],[-.19,3.55,.11],[.22,4.37,.06],
    [.09,4.46,0],[-.15,4.12,-.05],[.05,3.49,-.09],[.28,2.55,0],[.12,1.72,.06],
    [-.35,1.63,.14],[-.33,2.13,.21],[.41,2.61,.11],[1.02,2.56,0],[1.33,2.18,-.06]],.074);
  stroke(g,ink,[[-.74,2.31,-.1],[.21,2.99,.19],[.45,3.23,.08],[-.03,3.23,-.17],[-.67,3.02,-.08]],.067);
  stroke(g,ink,[[-.49,1.96,.12],[-.13,2.53,.02],[.48,2.95,-.06]],.062);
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
    shape.moveTo(-1.12,-.24).quadraticCurveTo(-.12,1.87,-.08,h)
      .lineTo(.08,h).quadraticCurveTo(.11,1.84,1.12,-.24)
      .lineTo(.88,-.24).lineTo(0,1.65).lineTo(-.88,-.24);
    mesh(arch,new THREE.ExtrudeGeometry(shape,{depth:.25,bevelEnabled:false}),0x393937,0,0,-.125);
    barrier(x,z,1.09,.13,a,true);
  }
}

function seated(g, colour, crossLegged) {
  cast(g,colour,[[.63,.42,.3],[.89,.36,.27],[1.39,.41,.26],[1.53,.26,.19],[1.63,.13,.13]]);
  portrait(g,colour,1.8,true);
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
    block(g,0x574937,s*.11,1.415,.248,.067,.292,.035).rotation.z = -s*.41;
  }
}

function lao(g, ground, barrier) {
  g.rotation.y = -.46;
  roundBase(g,ground,slate,1.54,.12);
  cast(g,bronze,[[.09,.82,.43,-.12,-.16],[.48,.51,.28,0,-.06],[.84,.33,.27]]);
  seated(g,bronze,true);
  barrier(0,0,1.54,1.54);
}

// https://commons.wikimedia.org/wiki/File:Dr_Li_Choh-ming%27s_statue_in_CUHK_Institue_of_Chinese_Studies.jpg
function li(g, ground, barrier) {
  block(g,patina,0,.045,.31,1.02,.09,1.53);
  block(g,patina,0,.39,-.013,.83,.69,.73);
  seated(g,0x789088,false);
  barrier(0,.31,.51,.765,0,true);
}

function sun(g, ground, barrier) {
  block(g,slate,0,-.06,0,1.61,.49,1.61);
  block(g,granite,0,.876,0,.94,1.4,.94);
  block(g,slate,0,1.607,0,1.08,.09,1.08);
  cast(g,bronze,[[1.65,.34,.2],[2.05,.51,.25],[2.22,.42,.23],[2.32,.182,.17]]);
  portrait(g,bronze,2.521,false);
  oval(g,0x473224,0,2.436,.239,.082,.023,.027);
  drum(g,bronze,2.305,.217,.09);
  for (let i=0; i<3; i++) oval(g,bronze,0,1.84+i*.153,.246,.023,.023,.026);
  barrier(0,0,.805,.805,0,true);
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
  block(g,0x292f34,0,0,.065,3.34,3.34,.14);
  block(g,0x414449,0,0,.135,3.16,3.16,.018);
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
    const lean = Math.sin(style*37)*.18, tilt = Math.cos(style*13)*.14;
    const width = size*(.065+.02*Math.sin(style*7));
    function mark(a,b,u,v) {
      const dx = u-a+lean*(v-b), dy = v-b+tilt*(u-a);
      tile(c,x+size*(a+lean*b+dx/2),y+size*(b+tilt*a+dy/2),.197+depth/2,
        size*Math.hypot(dx,dy)+width*.55,width,depth,Math.atan2(dy,dx));
    }
    mark(-.08,.4,-.4,.31);
    mark(-.44,.11,-.03,.14);
    mark(-.22,.34,-.22,-.4);
    mark(-.22,.1,-.46,-.21);
    mark(-.22,.08,-.05,-.1);
    mark(.06,.2,.1,-.22);
    mark(.06,.2,.43,.23);
    mark(.43,.23,.38,-.21);
    mark(.1,-.16,.38,-.14);
  }
  for (let i=0; i<14; ++i) for (let j=0; j<14; ++j) {
    const r = Math.min(i,j,13-i,13-j);
    const x = (i-6.5)*.2, y = (j-6.5)*.2;
    const green = r<2 || r>=5;
    const jade = (i+3*j)%5 < 2 ? 0x26714c : 0x125237;
    tile(green ? jade : 0xe6daba,x,y,.175,.194,.194,.05);
    if (r<5) carving(x,y,.17,green ? 0xefe7c9 : 0x254938,14*i+j);
  }
  carving(0,0,.74,0xfff2d1,0);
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
    site:[428.35,1587.11], build:confucius, height:3.57, offset:[-3.3,1.35,-5.2], walk:[-.9,-3.8] },
  { id:'na-tang', title:'Statue of Tang Chun-I', college:'New Asia College',
    site:[415.1,1579], build:tang, height:3, offset:[1.35,1.24,5.85], walk:[1.4,3] },
  { id:'na-universe', title:'Universe', college:'New Asia College',
    site:[423.5,1572.2], build:universe, height:1.1, offset:[1.25,3.7,8.8], walk:[.5,4.5] },
  // Leave the full width of footway 230182603 south of the plinth.
  { id:'na-clock', title:'New Asia Clock Tower', college:'New Asia College',
    site:[526.37,1535.4], build:clock, height:8.15, offset:[-5.3,1.45,5.4], walk:[-4.8,1.3] },
  { id:'shaw-sun', title:'Sun Yat-sen bust', college:'Shaw College',
    site:[-263.79,1250.32], build:sun, height:2.8, offset:[2.25,1.28,5.5], walk:[1,3.25] },
  { id:'uc-glorious', title:'Glorious United Man', college:'United College',
    site:[-16,1588], build:glorious, height:3.7, offset:[-5.9,1.42,1.55], walk:[-3.2,.55] },
  { id:'uc-om', title:'OM', college:'United College',
    site:[-20.5,1573], build:om, height:4.43, offset:[-5.95,1.2,1.53], walk:[-3.19,.74] },
  { id:'uc-cosmos', title:'Ultimate Cosmos', college:'United College',
    site:[-16.6,1569.4], build:cosmos, height:3.4, offset:[1.8,1.05,5.82], walk:[1,3.4] },
  { id:'uc-release', title:'Release', college:'United College',
    site:[-14.6,1545], build:release, height:2.1, passage:true, offset:[-2.83,5.32,.32], walk:[-2.08,.2] },
  { id:'shho-home', title:'Sculpture of Home', college:'S.H. Ho College',
    site:[589.05,1863.7], build:home, height:4.55, deck:true, offset:[-5.85,1.12,1.66], walk:[-3.5,.61] },
  { id:'cc-zhong', title:'众 · Zhong', college:'Chung Chi College',
    site:[435,2041], build:zhong, height:4.45, offset:[.29,3.5,4.94], walk:[-.8,4.5] },
  { id:'cc-lao', title:'Statue of Lao Sze-kwang', college:'Chung Chi College',
    site:[447,2107], build:lao, height:2.1, offset:[-3.4,1.34,4.95], walk:[-1.95,2.72] },
  { id:'ics-li', title:'Statue of Li Choh-ming', college:'Institute of Chinese Studies',
    site:[128.55,1767.6], build:li, height:2.1, passage:true, offset:[1.18,2.76,5.22], walk:[.1,3.25] },
  // The mall already supplies both the model and label.
  { id:'gate', title:'Gate of Wisdom', college:'University Mall',
    site:[91,1740], height:6.8, deck:true, offset:[14.8,3.1,3.21], walk:[9.5,0] },
  { id:'integration', title:'The Integration', college:'Eastern campus',
    site:[951.32,1480.09], build:integration, height:3.54, deck:true, offset:[.95,1.08,5.89], walk:[.2,3.2] },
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
    if (build === clock) barrier(0,0,1.095,1.095,0,true);
    if (build === tang) barrier(0,0,1.59,1.59);
    if (build === confucius) barrier(0,0,.92,.8,0,true);
    if (build) root.add(g);
    const look = [x,g.position.y+height*SCALE*.51,z + (build === universe ? -1.3 : 0)];
    const pos = look.map((n,i) => n+offset[i]);
    if (build) labels.push({ id, text:title, pos:[x,g.position.y+height*SCALE+.45,z], priority:14, band:'mid' });
    views.push({
      id, title, kicker:college, help:title+' · '+college, campus:true, scenic:true, art:true, scene:'route', t:.7,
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
