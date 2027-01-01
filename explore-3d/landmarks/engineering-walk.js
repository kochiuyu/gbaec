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
    deck(292.84,1828.3),deck(292.84,1836.41),deck(289.96,1836.41),
    deck(289.96,1832.5),deck(277.15,1832.5)];
  const underside = p => raised(p,-.45);
  const corner = deck(292.84,1832.5);
  for (const panel of [[ring[0],ring[7],corner,ring[3]],[ring[6],ring[5],ring[4],corner]]) {
    draw('path',stone,...panel);
    detail(edge,...panel.map(underside));
  }
  for (const i of [0,2,3,5,6]) {
    const a = ring[i], b = ring[i+1];
    detail(edge,a,b,underside(b),underside(a));
    guard(a,b);
  }
  for (const e of [283.5,291.4]) {
    const p = deck(e,1830.3);
    railTube(THREE,detail,[ground(p),underside(p)],.38,edge);
  }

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
    [across(287.3,1826.1,90.2),8],
    [across(287.3,1821.8,90.2)],
    [across(287.3,1817.9,92.1),12],
    [across(288.6,1814.5,92.1),0,true],
    [across(287.8,1783.6,94.85)],
    [across(287.8,1781.7,95.65),5],
    [across(287.7,1777.8,95.65)],
    [across(287.7,1775.9,96.45),5],
    [across(287.7,1772,96.45)],
    [[[286.9,1767.7,96.88],[289.8,1767.7,96.88]],0,true],
  ];
  for (let i=1;i<north.length;i++) section(north[i-1][0],...north[i]);
  guard(north[3][0][0],north[4][0][0]);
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
    [north[4][0][1],north[3][0][1]],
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
}
