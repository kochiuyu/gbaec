// Static models in local metres. References and placement notes:
// https://www.shaw.cuhk.edu.hk/en/content/college-history-and-chronology (Shaw Terrace)
// https://commons.wikimedia.org/wiki/File:2017-07-25_Shaw_College.jpg
// https://www.na.cuhk.edu.hk/college-life/campus-environment/
// https://www.na.cuhk.edu.hk/college-life/facilities-and-hostels/campus-map/
// © OpenStreetMap contributors, nodes 1716392602, 2388097875 and 7319322696.
// Tang and Universe are approximate positions on the two sides of the lawn.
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

function tang(g) {
  // Zhu Dacheng's windswept coat hangs from the arm on the west side.
  drum(g,slate,.11,1.02,.62);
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

// offset is the map camera vector in scene units. walk is the horizontal
// offset for a viewing spot on the lawn or the adjacent pavement.
const sites = [
  { id:'shaw-terrace', title:'Shaw Terrace', college:'Shaw College',
    site:[-335.43,1427.9], build:terrace, height:7.85, offset:[3.5,2.65,9.45], walk:[.25,6.5] },
  { id:'na-confucius', title:'Statue of Confucius', college:'New Asia College',
    site:[428.35,1587.11], build:confucius, height:3.57, offset:[-3.3,1.35,-5.2], walk:[-.9,-3.8] },
  { id:'na-tang', title:'Statue of Tang Chun-I', college:'New Asia College',
    site:[402,1574], build:tang, height:3, offset:[-1.35,1.24,5.85], walk:[1.4,3] },
  { id:'na-universe', title:'Universe', college:'New Asia College',
    site:[436,1567], build:universe, height:1.1, offset:[1.25,3.7,8.8], walk:[.5,4.5] },
  // Leave the full width of footway 230182603 south of the plinth.
  { id:'na-clock', title:'New Asia Clock Tower', college:'New Asia College',
    site:[526.37,1535.4], build:clock, height:8.15, offset:[-5.3,1.45,5.4], walk:[-4.8,1.3] },
];

export const isOutdoorArt = id => sites.some(site => site.id === id);

export function createOutdoorArt(surveyToScene, surfaces, eye) {
  const root = new THREE.Group();
  root.name = 'outdoor-art';
  // Rounded bases and low plinths do not have the tall vertical edges
  // used by the wall index. Keep Ground view outside their footprints.
  const barriers = [];
  const labels = [], views = [];
  for (const {id,title,college,site,build,height,offset,walk} of sites) {
    const [x,z] = surveyToScene(...site);
    const y = surfaces.terrain(x,z);
    const g = new THREE.Group();
    g.name = id;
    g.position.set(x,y,z);
    g.scale.setScalar(SCALE);
    const ground = (u,v) => (surfaces.terrain(x+u*SCALE,z+v*SCALE)-y)/SCALE;
    function barrier(dx,dz,w,d,angle=0,rect=false) {
      barriers.push({ x:x+dx*SCALE, z:z+dz*SCALE, y:y+ground(dx,dz),
        rect, w:w*SCALE+.1, d:d*SCALE+.1, cos:Math.cos(angle), sin:Math.sin(angle) });
    }
    build(g, ground, barrier);
    if (build === terrace) {
      terraceSteps(root,x,z,surfaces);
      barrier(0,0,5.93,2.275,g.rotation.y,true);
    }
    if (build === clock) barrier(0,0,1.095,1.095,0,true);
    if (build === tang) barrier(0,0,1.02,1.02);
    if (build === confucius) barrier(0,0,.92,.8,0,true);
    root.add(g);
    const look = [x,y+height*SCALE*.51,z + (build === universe ? -1.3 : 0)];
    const u = x+walk[0], v = z+walk[1];
    const pos = look.map((n,i) => n+offset[i]);
    labels.push({ id, text:title, pos:[x,y+height*SCALE+.45,z], priority:14, band:'mid' });
    views.push({
      id, title, kicker:college, help:title+' · '+college, campus:true, scenic:true, art:true, scene:'route', t:.7,
      orbit:{ pos, look, fov:height < 4 ? 34 : 46 },
      walk:{ pos:[u,surfaces.height(u,v)+eye,v], look, fov:60 },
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
