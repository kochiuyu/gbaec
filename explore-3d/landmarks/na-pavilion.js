// New Asia College, Pavilion of Harmony (天人合一).
// LandsD 7-NE-17C, glass at ~144 mPD, clear terrace at ~141 mPD.
// CEDD 2020 7NE17C, pool edge ~140.5 mPD, walking aisle 140.7–140.9.
// The pool curve under the tree is photo-interpreted.
// https://www.na.cuhk.edu.hk/college-life/campus-environment/
// https://www.cuhk.edu.hk/english/images/campus/photos/large/landmarks/16.jpg
import { HARMONY_Y, HARMONY_MPD } from './na-terrain.js';
import { SCALE, surveyToScene, surveyRingGround, box, shapeFromLocalXZ, addMesh } from './survey-building.js';

const origin = [551.7, 1509.7];
const yaw = .146, cos = Math.cos(yaw), sin = Math.sin(yaw);
const survey = ([u, v]) => [origin[0] + u*cos - v*sin, origin[1] + u*sin + v*cos];
const rectangle = (x, z, w, d) => [[x,z], [x+w,z], [x+w,z+d], [x,z+d]].map(survey);
const width = 22.5, depth = 13.4;
const treeX = 17.6, treeZ = 7.2, well = 3.75;
const arc = (start, end, n) => Array.from({length:n+1}, (_,i) => {
  const t = start + i/n*(end-start);
  return [treeX + well*Math.cos(t), treeZ + well*Math.sin(t)];
});

// An infinity edge facing the harbour, cut back around the circular tree
// well. The same sampled curve defines painted water and collision limits.
const pool = [[5.05,.03], [20.8,.03], [20.8,3.45],
  ...arc(-Math.PI/2, -Math.PI*1.5, 36)];
for (let i = 1; i < 32; i++) {
  const t = i*Math.PI/64;
  pool.push([treeX - (treeX-5.05)*Math.sin(t), .03 + (treeZ+well-.03)*Math.cos(t)]);
}

export const NA_PAVILION = {
  deck: rectangle(0,0,width,depth), pool: pool.map(survey),
  island: arc(0,Math.PI*2,64).slice(0,-1).map(survey),
  roof: rectangle(.26,1.85,3.66,10.45),
  wall: rectangle(0,.12,1.05,12.5), bench: rectangle(1.05,3.25,.61,7.6),
};

export function naPavilionBlocked(e, s) {
  const dx = e-origin[0], dz = s-origin[1];
  const u = dx*cos + dz*sin, v = dz*cos - dx*sin;
  if (u < 0 || u > width || v < 0 || v > depth) return false;
  if ((u < 1.25 && v < 12.8) || (u < 1.86 && v > 3 && v < 11.05)) return true;
  if (Math.hypot(u-treeX, v-treeZ) < well+.13) return true;
  if (u < 5 || u > 20.8 || v > treeZ+well) return false;
  let inside = false;
  for (let i=0, j=pool.length-1; i<pool.length; j=i++) {
    const [ax,az] = pool[i], [bx,bz] = pool[j];
    if ((az>v) !== (bz>v) && u < ax + (bx-ax)*(v-az)/(bz-az)) inside = !inside;
  }
  return inside;
}

// The walk-up view should have a continuous horizon and a reflection that
// tracks the eye. Approximate the overhanging crown in the reflected ray
// instead of rendering the campus a second time for a single small pond.
function mirror(THREE) {
  return new THREE.ShaderMaterial({
    uniforms: { tree: { value: new THREE.Vector3(treeX, 8.8, treeZ) } },
    vertexShader: `
      varying vec3 surface, eye;
      void main() {
        surface = position;
        eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(surface, 1.);
      }`,
    fragmentShader: `
      varying vec3 surface, eye;
      uniform vec3 tree;
      void main() {
        vec3 ray = normalize(surface-eye);
        ray.y = abs(ray.y);
        float ripple = sin(surface.z*67. + sin(surface.x*3.))*.5 + sin(surface.z*25.);
        vec3 sky = mix(vec3(.43,.67,.86), vec3(.073,.306,.56), smoothstep(0.,.54,ray.y));
        vec3 toTree = tree-surface;
        float d = length(toTree - ray * max(0.,dot(toTree,ray)));
        float shade = 1.-smoothstep(4.,6.5,d+.24*ripple);
        // The fork and the two lower boughs project beyond the tree well.
        vec3 bough = toTree + vec3(-2.7,-4.2,-2.95);
        float low = length(bough - ray * max(0.,dot(bough,ray)));
        shade = max(shade, 1.-smoothstep(1.75,2.62,low+.22*ripple));
        vec3 water = mix(sky,vec3(.028,.095,.077),shade*.89);
        gl_FragColor = vec4(water*(1.+ripple*.026),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export function buildNaPavilion(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  const [x,z] = surveyToScene(...origin);
  g.name = 'pavilion-of-harmony';
  g.position.set(x,HARMONY_Y,z);
  g.scale.setScalar(SCALE);
  g.rotation.y = -yaw;
  g.userData.ring = NA_PAVILION.deck;
  const block = (x,y,z,w,h,d,mat) => box(THREE,g,w,h,d,mat,x,y,z,false);
  const stone = color => new THREE.MeshStandardMaterial({color,roughness:.82});
  const basalt = stone(0x37404b), granite = stone(0x68717b), silver = stone(0xbac7ca);
  const paving = stone(0x9f5643);
  const up = new THREE.Vector3(0,1,0);
  function stem(a,b,r0,r1,mat,n=7) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const dir = end.clone().sub(start);
    const m = addMesh(g,new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,dir.length(),n),mat),false);
    m.position.lerpVectors(start,end,.5);
    m.quaternion.setFromUnitVectors(up,dir.normalize());
    return m;
  }
  const crown = new THREE.IcosahedronGeometry(1,1);
  function leaves(x,y,z,w,h,d,mat) {
    const m = addMesh(g,new THREE.Mesh(crown,mat),false);
    m.position.set(x,y,z);
    m.scale.set(w,h,d);
  }

  // One level terrace at the accessible south approach, retained downhill.
  const ground = surveyRingGround(getGroundY,NA_PAVILION.deck,2);
  const drop = Math.max(.5,(g.position.y-ground.minY)/SCALE+.5);
  block(width/2,-drop/2,depth/2,width,drop,depth,granite).userData.walkDeck = 'terrace';
  for (let v=1; v<depth; v++) block(width/2,.001,v,width,.003,.017,basalt);
  for (let u=1; u<width; u++) block(u,.001,depth/2,.017,.003,depth,basalt);
  // The red paved approach visible south of Xuesi widens into a
  // forecourt along the terrace. Match the slope on the walk in from
  // New Asia Circle, then retain the apron beside the downhill pool.
  const approach = new THREE.BufferGeometry();
  const vertices = [], faces = [];
  const sections = [
    // Finished levels rise gently from the New Asia Circle kerb.
    [[536.1,1521.55],[535.9,1524.1],139.91],
    [[542,1522.1],[541.6,1525.4],140.31],
    [[546,1522.6],[545.6,1526.1],140.53],
    [survey([0,depth]),survey([0,depth+3.8])],
    [survey([5,depth]),survey([5,depth+3.6])],
    [survey([13,depth]),survey([13,depth+3.2])],
    [survey([width,depth]),survey([width,depth+2.45])],
  ];
  for (const [i,section] of sections.entries()) {
    const a = vertices.length/3;
    const top = (section[2] ?? HARMONY_MPD) - HARMONY_MPD;
    for (const [e,s] of section.slice(0,2)) {
      const u = (e-origin[0])*cos + (s-origin[1])*sin;
      const v = (s-origin[1])*cos - (e-origin[0])*sin;
      const y = (getGroundY(...surveyToScene(e,s))-g.position.y)/SCALE;
      vertices.push(u,top,v, u,Math.min(top-.24,y-.42),v);
    }
    // Two surface triangles and the two exposed retaining edges.
    if (i) faces.push(a-4,a-2,a, a-2,a+2,a, a-4,a,a-3, a-3,a,a+1,
                      a-2,a-1,a+2, a-1,a+3,a+2);
  }
  const last = vertices.length/3-4;
  faces.push(last,last+2,last+1, last+1,last+2,last+3);
  approach.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  approach.setIndex(faces);
  // Keep the paving normals separate from the vertical edges.
  const paved = approach.toNonIndexed();
  paved.computeVertexNormals();
  addMesh(g,new THREE.Mesh(paved,paving),false).userData.walkDeck = 'terrace';
  block(width/2,.01,depth-.38,width,.022,.76,paving);
  const waterGeo = new THREE.ShapeGeometry(shapeFromLocalXZ(THREE,pool));
  waterGeo.rotateX(-Math.PI/2);
  const water = new THREE.Mesh(waterGeo,mirror(THREE));
  water.position.y = .028;
  water.name = 'harmony-reflecting-pool';
  g.add(water);
  block(12.925,-.063,0,15.75,.19,.063,basalt);
  for (let i=3; i<pool.length; i++) {
    const [u,v] = pool[i], [a,b] = pool[(i+1)%pool.length];
    const rim = block((u+a)/2,.02,(v+b)/2,Math.hypot(a-u,b-v)+.02,.042,.09,basalt);
    rim.rotation.y = -Math.atan2(b-v,a-u);
  }

  // The opening-day photographs show a flat glass cantilever, silver
  // I-beams and bamboo along the wall. Keep the harbour side entirely open.
  block(.16,.89,6.38,.32,1.78,12.5,basalt);
  block(.63,.31,6.38,.79,.62,12.5,granite);
  block(.61,.624,6.38,.68,.035,12.45,mats.stoneDark);
  for (let i=0;i<28;i++) {
    const u=.43+.28*(i%2), v=.45+i*.437, h=1.85+.83*Math.abs(Math.sin(i*25.36));
    stem([u,.62,v],[u+.15*Math.sin(i),h,v+.12],.036,.022,mats.bamboo);
    leaves(u,h-.34,v,.26,.62,.33,i%2?mats.leafDark:mats.bamboo);
  }
  for (let i=0; i<5; i++) {
    const v=2.06+i*2.5;
    block(.95,1.57,v,.16,3.14,.16,silver);
    block(2.05,3.16,v,3.42,.19,.035,silver);
    for (const y of [3.055,3.267]) block(2.05,y,v,3.42,.025,.15,silver);
    for (const u of [.57,2.05,3.57]) block(u,3.30,v,.079,.06,.079,basalt);
  }
  block(2.09,3.36,7.075,3.66,.057,10.45,mats.glassLite);
  for (const u of [.26,3.92]) block(u,3.355,7.075,.036,.066,10.45,silver);
  for (let i=0; i<4; i++) {
    const v=4.2+i*1.9;
    block(1.345,.395,v,.61,.13,1.88,mats.concrete);
    block(1.345,.165,v,.49,.33,1.51,basalt);
    block(1.08,.65,v,.095,.41,1.88,mats.paveLite);
  }

  // Circular recessed bed, flared surface roots, split trunk leaning over
  // the water and pendant aerial roots in the low branches.
  const X=treeX, Z=treeZ;
  stem([X,0,Z],[X,.16,Z],well,well,basalt,64);
  stem([X,.16,Z],[X,.19,Z],well-.29,well-.29,mats.stoneDark,64);
  const fork = [X-.5,2.86,Z-.37];
  stem([X,.18,Z],fork,.66,.38,mats.bark,12);
  for (let i=0; i<10; i++) {
    const a=i*Math.PI*.2;
    const r = 1.37+.89*Math.cos(2.4*i);
    const bend = [X+.74*Math.cos(a),.4,Z+.74*Math.sin(a)];
    stem([X-.16,1.16,Z-.13],bend,.29,.18,mats.bark);
    stem(bend,[X+(r+.55)*Math.cos(a+.17),.19,Z+(r+.55)*Math.sin(a+.17)],.18,.03,mats.bark);
  }
  for (let i=0; i<10; i++) {
    const a=i*2.4, r=3.5+1.15*Math.sin(i);
    const u=X+r*Math.cos(a), v=Z+r*Math.sin(a);
    const h=7.2+3.9*i/9;
    const elbow=[(u+X)/2-.64,h*.64,(v+Z)/2-.38];
    stem(fork,elbow,.27,.16,mats.bark);
    stem(elbow,[u,h,v],.18,.06,mats.bark);
    leaves(u,h,v,2.24,1.83,2.27,i%3?mats.leafDark:mats.pine);
    leaves(u+.88*Math.cos(a),h-.66,v+Math.sin(a),1.92,1.18,1.51,mats.leafDark);
    leaves(u+.5,h+1.39,v-.67,2.1,1.48,2.3,i%2?mats.leaf:mats.leafDark);
    if (i%2) continue;
    for (let j=0; j<6; j++) {
      const root = u-.83+j*.105;
      stem([root,h,v],[root+.06*Math.sin(j),1.6+3*Math.abs(Math.sin(2*j+i)),v-.15],
        .023,.008,mats.bark,4);
    }
  }
  const crotch = [X-1.58,3.28,Z-2.12];
  stem([X-.11,1.17,Z],crotch,.29,.17,mats.bark);
  for (let i=0; i<5; i++) {
    const u=X-1.04-i*.93, v=Z-3.7+i*.34, h=4.7+.77*Math.sin(i*2.4);
    stem(crotch,[u,h,v],.125,.054,mats.bark);
    leaves(u,h,v,1.48,1.17,1.46,i%2?mats.pine:mats.leafDark);
    leaves(u+.48,h+.84,v-.42,1.29,1.04,1.16,mats.leafDark);
    for (let j=0; j<3; j++) {
      const a=u-.46+.15*j;
      stem([a,h-.23,v],[a+.067*Math.cos(i+j),1.46+Math.abs(Math.cos(3*i+j)),v+.094],.018,.009,mats.bark,4);
    }
  }
  return g;
}
