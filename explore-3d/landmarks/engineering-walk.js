// Engineering Bridge, Lady Shaw Exit D and the Science Centre approach.
// LandsD links 150007945 / 150008015 run level across University Avenue.
// The flights turn uphill off that landing (150007266 / 150007371).
import { SCALE, surveyToScene } from './survey-building.js';
import { ENGINEERING_LANDING } from '../bridge-levels.js';
import { railTube } from './library-rails.js';

const level = ENGINEERING_LANDING / SCALE + 12;
const stone = 0xcfcabb, edge = 0xb5ab99, iron = 0x36504d;
const raised = ([e,s,h],dy) => [e,s,h+dy];
const mix = (p,q,t) => p.map((v,i) => v + (q[i]-v)*t);
const span = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);

// At zoom 20 the LandsD basemap spans 32 pixels or about 4.4 m.
// Keep the walking graph slightly west of centre to meet the Ho doors.
const west = 290.3, eastEdge = 294.7, joint = 1836.4, porch = 1881.25;

// The CSE visiting guide (eng_bldg_5F-1.jpg) shows stainless tubes
// above glazing and recessed lights along white kerbs. Index the actual
// glass as a wall at deck level, leaving both roads open below it.
export function engineeringGuards(THREE) {
  const positions = [], colors = [];
  const box = new THREE.BoxGeometry().toNonIndexed();
  const tube = new THREE.CylinderGeometry(.5,.5,1,10).rotateX(Math.PI/2).toNonIndexed();
  function bar(e,s,h,w,d,height,colour,shape=box) {
    const vertex = shape.getAttribute('position');
    const [x,z] = surveyToScene(e,s);
    const paint = new THREE.Color(colour);
    for (let k=0;k<vertex.count;k++) {
      positions.push(x+vertex.getX(k)*w*SCALE, ENGINEERING_LANDING+(h+vertex.getY(k)*height)*SCALE,
        z+vertex.getZ(k)*d*SCALE);
      colors.push(paint.r,paint.g,paint.b);
    }
  }
  const group = new THREE.Group();
  group.name = 'engineering-bridge-guards';
  const length = porch-joint, mid = (joint+porch)/2, bays = 26;
  const steel = 0xa3a8a9, white = 0xe3dfd6;
  const glass = new THREE.MeshStandardMaterial({
    color:0x97babc,transparent:true,opacity:.26,roughness:.23,depthWrite:false,
  });
  for (const side of [-1,1]) {
    const e = (side < 0 ? west : eastEdge) - side*.135;
    bar(e,mid,.125,.27,length,.25,white);
    bar(e,mid,.275,.145,length,.05,steel);
    for (const h of [.978,1.16]) bar(e,mid,h,.068,length,.068,steel,tube);
    // Recess the glass into the kerb to keep its entire vertical edge
    // in the collision index, including the joint with the deck.
    const pane = new THREE.Mesh(new THREE.BoxGeometry(.025*SCALE,1.04*SCALE,length*SCALE),glass);
    const [x,z] = surveyToScene(e,mid);
    pane.position.set(x,ENGINEERING_LANDING+.46*SCALE,z);
    group.add(pane);
    for (let i=0;i<=bays;i++) {
      const s = joint+length*i/bays;
      bar(e,s,.715,.06,.065,.89,steel);
      if (i%2) {
        bar(e-side*.135,s,.134,.02,.34,.15,0x465052);
        bar(e-side*.148,s,.134,.012,.27,.092,0xeae9da);
      }
    }
  }
  box.dispose();
  tube.dispose();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55}));
  mesh.receiveShadow = true;
  group.add(mesh);
  return group;
}

export function addEngineeringWalk(THREE,group,surfaces,barriers,stats) {
  const batches = new Map(), palette = new Map();
  function draw(kind,colour,a,b,c,d) {
    if (!batches.has(kind)) batches.set(kind,{positions:[],colors:[]});
    const {positions,colors} = batches.get(kind);
    if (!palette.has(colour)) palette.set(colour,new THREE.Color(colour));
    const paint = palette.get(colour);
    for (const [e,s,h] of d ? [a,b,c,a,c,d] : [a,b,c]) {
      const [x,z] = surveyToScene(e,s);
      positions.push(x,(h-12)*SCALE,z);
      colors.push(paint.r,paint.g,paint.b);
    }
  }
  const detail = (...args) => draw('detail',...args);
  const ground = ([e,s]) => [e,s,surfaces.terrain(...surveyToScene(e,s))/SCALE+11.91];
  function guard(a,b) {
    const dist = span(a,b);
    const tube = (p,q,r) => railTube(THREE,detail,[p,q],r,iron);
    for (const h of [.48,1.04]) tube(raised(a,h),raised(b,h),.029);
    const posts = Math.ceil(dist/1.65);
    for (let j=0;j<=posts;j++) {
      const p = mix(a,b,j/posts);
      tube(raised(p,-.18),raised(p,1.04),.033);
    }
    const u = .04*(a[1]-b[1])/dist, v = .04*(b[0]-a[0])/dist;
    const at = ([x,s],k) => [x+k*u,s+k*v];
    barriers.push([at(a,-1),at(a,1),at(b,1),at(b,-1)]);
  }

  // A single L-shaped deck joins the existing span, door and stair foot.
  const deck = (e,s) => [e,s,level];
  const ring = [deck(277.15,1828.3),deck(285.9,1828.3),deck(288.7,1828.3),
    deck(eastEdge,1828.3),deck(eastEdge,joint),deck(west,joint),
    deck(west,1832.5),deck(277.15,1832.5)];
  const underside = p => raised(p,-.42);
  const corner = deck(eastEdge,1832.5);
  for (const panel of [[ring[0],ring[7],corner,ring[3]],[ring[6],ring[5],ring[4],corner]]) {
    draw('path',stone,...panel);
    detail(edge,...panel.map(underside));
  }
  for (const i of [0,2,3,5,6]) {
    const a = ring[i], b = ring[i+1];
    detail(edge,a,b,underside(b),underside(a));
    guard(a,b);
  }
  for (const p of [deck(283.5,1830.3),deck(292.5,1830.3),deck(292.5,1857.5)]) {
    if (ground(p)[2] < level-.42) railTube(THREE,detail,[ground(p),underside(p)],.38,edge);
  }

  // Unlike a terrain-fitted flyover, this span meets two fixed sills.
  // Keep the full width flat, with a continuous white fascia and soffit.
  const smooth = 0xece8db, paving = 0x8d8b83;
  const panel = (s,t,w=west,e=eastEdge) => [deck(w,s),deck(w,t),deck(e,t),deck(e,s)];
  const spanPanel = panel(joint,porch);
  draw('bridge',paving,...spanPanel);
  detail(smooth,...spanPanel.map(underside));
  for (const i of [0,2]) {
    const a = spanPanel[i], b = spanPanel[i+1];
    detail(smooth,a,b,underside(b),underside(a));
  }
  // Three pale square insets visible on the orthophoto and from Ho 5/F.
  const inlay = (colour,...points) => detail(colour,...points.map(p=>raised(p,.006)));
  for (const s of [1840.5,1856.2,1871.4]) {
    inlay(0xded9c6,...panel(s-1,s+1,291.5,293.5));
    detail(0xaaada2,...panel(s-.24,s+.24,292.26,292.74).map(p=>raised(p,.012)));
  }
  for (let s=joint+.55;s<porch;s+=.55) {
    if (![1840.5,1856.2,1871.4].some(c=>Math.abs(c-s)<1.1)) {
      inlay(0x79776f,...panel(s,s+.018,west+.27,eastEdge-.27));
    }
  }
  for (const s of [1848.35,1863.8,1879.25]) inlay(0x776f65,...panel(s,s+.065));
  stats.bridges++;
  stats.length += porch-joint;
  stats.features.push([188010215,1,porch-joint,'engineering-bridge']);

  // Sections are left and right edge points at each grade break. Keep the
  // walking surface on each actual tread. Counts are fitted, as the tree
  // canopy and walkway cover obscure the nosings in the orthophoto.
  function section([a,b],[c,d],count=0,open=false,id=188010211) {
    const n = count || 1;
    for (let j=0;j<n;j++) {
      const left = mix(a,c,j/n), right = mix(b,d,j/n);
      const endL = mix(a,c,(j+1)/n), endR = mix(b,d,(j+1)/n);
      if (count) {
        const rise = endL[2]-left[2];
        detail(edge,left,right,raised(right,rise),raised(left,rise));
        left[2] += rise;
        right[2] += rise;
        const lip = p => raised(p,.005);
        detail(0xf1ead7,lip(left),lip(right),lip(mix(right,endR,.14)),lip(mix(left,endL,.14)));
      }
      draw(count ? 'steps' : 'path',stone,left,right,endR,endL);
      for (const [p,q] of [[left,endL],[right,endR]]) {
        detail(edge,p,q,ground(q),ground(p));
      }
    }
    if (!open) {
      guard(a,c);
      guard(b,d);
    }
    const length = (span(a,c)+span(b,d))/2;
    stats.length += length;
    if (count) {
      stats.steps += count;
      stats.stairs++;
      stats.features.push([id,count,length,'engineering-steps']);
    } else stats.paths++;
  }
  const across = (e,s,h) => [[e-1.4,s,h],[e+1.4,s,h]];
  const north = [
    [ring.slice(1,3)],
    // The mesh is level for the first two metres, then rises to
    // ~88.8 mPD. Keep the rest clear of the coarser terrain grid.
    [across(287.3,1826.5,level)],
    [across(287.3,1823.6,88.96),8],
    [across(287.3,1822,88.96)],
    [across(287.3,1819.7,89.41)],
    [across(288.2,1816.95,90.85),9],
    [across(288.6,1814.5,90.85),0,true],
    [across(287.8,1783.6,94.85)],
    [across(287.8,1781.7,95.65),5],
    [across(287.7,1777.8,95.65)],
    [across(287.7,1775.9,96.45),5],
    [across(287.7,1772,96.45)],
    [[[286.9,1767.7,96.88],[289.8,1767.7,96.88]],0,true],
  ];
  for (let i=1;i<north.length;i++) section(north[i-1][0],...north[i]);
  guard(north[5][0][0],north[6][0][0]);
  // Fan the upper landing east to the crossing. The road and kerb are
  // raised here, so leave no strip of low ground between the two paths.
  const cornerNE = [296,1768.6,96.58], cornerSE = [289.4,1773.1,96.45];
  const top = north.at(-1)[0][1], bottom = north.at(-2)[0][1];
  draw('path',stone,top,bottom,cornerSE,cornerNE);
  for (const [a,b] of [[bottom,cornerSE],[cornerSE,cornerNE]]) {
    detail(edge,a,b,ground(b),ground(a));
  }

  // East branch (150007187 / 150007432 / 150007625 / 150007624)
  // leaves the upper landing, not the lawn below the bridge.
  const east = [
    [north[6][0][1],north[5][0][1]],
    [[299.8,1815,90.63],[299.8,1817.4,90.63]],
    [[302.4,1815,89.51],[302.4,1817.4,89.51]],
    [[304.6,1815,89.51],[303.4,1817.4,89.51]],
    [[312.85,1828.25,88.65],[311.15,1829.55,88.65]],
  ];
  for (let i=1;i<east.length;i++) section(east[i-1],east[i],i===2 ? 7 : 0,false,150007625);

  // Continue beside the curved end of Run Run Shaw Science Building.
  // The surveyed stair returns southwest to the University Avenue kerb.
  // Offset the upper run from the model's projecting southwest corner.
  const cut = (e,s,h,u,v) => [[e+u,s+v,h],[e-u,s-v,h]];
  const descent = [
    [east.at(-1)],
    [cut(313.95,1832.32,86.41,.85,-.65),14],
    [cut(314.48,1833.14,86.41,.85,-.65)],
    [cut(316.2,1835.67,84.49,.85,-.65),12],
    [cut(316.75,1836.5,84.49,1.42,.14)],
    [cut(315.5,1837.75,84.49,.76,.76)],
    [cut(314.15,1839.1,83.53,.45,1.05),6],
    [cut(310.3,1839,83.38,.34,1.05)],
    [cut(309.3,1839.72,83.38,.62,.87)],
    [cut(306.2,1841.95,82.12,.62,.87),8],
    [cut(302.5,1844.35,81.86,1,.24),0,true],
  ];
  for (let i=1;i<descent.length;i++) {
    const [end,count,open] = descent[i];
    section(descent[i-1][0],end,count,open,i<5 ? 150007593 : 150007595);
  }

  for (const [kind,{positions,colors}] of batches) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    if (kind !== 'detail') surfaces.add(geo,kind);
    const mesh = new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
      side:THREE.DoubleSide,vertexColors:true,roughness:.87,
    }));
    mesh.name = 'engineering-'+kind;
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    group.add(mesh);
  }
  // Exclude tree crowns over the full-width crossing, as for other
  // elevated walks emitted by addConnectionsSteps.
  return spanPanel.map(([e,s]) => [e,s]);
}
