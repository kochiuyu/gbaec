// New Asia College, Pavilion of Harmony (合一亭).
// LandsD 7-NE-17C, glass at ~144 mPD, clear terrace at ~141 mPD.
// CEDD 2020 7NE17C, pool edge ~140.5 mPD, walking aisle 140.7–140.9.
// Crown and pool curve beneath it are photo-interpreted. New Asia's
// Campus Tour, 13 May 2021, shows the inscription, seal, red brick paving
// and cantilever in the opening photos. Fine details are approximations.
// https://www.na.cuhk.edu.hk/social_media_columns/【campus-tour-the-pavilion-of-harmony】/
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
const east = 20.8, junction = -Math.acos((east-treeX)/well);
const pool = [[5.05,0], [east,0], ...arc(junction, -Math.PI*1.5, 42)];
const bank = [[treeX,treeZ+well]];
for (let i = 1; i < 32; i++) {
  const t = i*Math.PI/64;
  bank.push([treeX - (treeX-5.05)*Math.sin(t), (treeZ+well)*Math.cos(t)]);
}

pool.push(...bank.slice(1));
bank.push(pool[0]);

// South face of the return wall along the red brick path from Xuesi.
const wallStart = -8.7, wallZ = 13.69;
export const NA_PAVILION = {
  deck: rectangle(0,0,width,depth), pool: pool.map(survey),
  island: arc(0,Math.PI*2,64).slice(0,-1).map(survey),
  roof: rectangle(.26,1.85,3.66,10.45),
  inscription: rectangle(wallStart,wallZ-.46,.32-wallStart,.46),
  wall: rectangle(0,.12,1.05,12.5), bench: rectangle(1.05,3.25,.61,7.6),
};

export function naPavilionBlocked(e, s) {
  const dx = e-origin[0], dz = s-origin[1];
  const u = dx*cos + dz*sin, v = dz*cos - dx*sin;
  if (u > wallStart-.15 && u < .48 && v > 12.72 && v < wallZ+.21) return true;
  if (u < 0 || u > width || v < 0 || v > depth) return false;
  // Don't let a walker skirt the water on the weir, or step off the
  // downhill edge. The eastern landing joins at v=8.96, outside this run.
  if (v < .25 || (u > width-.22 && v < 7.9)) return true;
  if ((u < 1.25 && v < 12.8) || (u < 1.86 && v > 3 && v < 11.05)) return true;
  if (Math.hypot(u-treeX, v-treeZ) < well+.13) return true;
  if (u < 5 || u > east || v > treeZ+well) return false;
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
    uniforms: { tree: { value: new THREE.Vector3(treeX, 9.6, treeZ) } },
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
      // Smooth silhouettes for the reflected trunk and fork. A branch
      // is a capsule projected onto the plane normal to the viewing ray.
      float branch(vec3 p, vec3 a, vec3 b, vec3 ray, float r) {
        vec3 u = b-a;
        u -= ray * dot(u,ray);
        vec3 v = p-a;
        float t = clamp(dot(v,u) / max(dot(u,u),.0001),0.,1.);
        vec3 d = mix(a,b,t)-p;
        return 1.-smoothstep(r*.62,r+.05,length(d-ray*max(dot(d,ray),0.)));
      }
      void main() {
        vec3 ray = normalize(surface-eye);
        ray.y = abs(ray.y);
        float ripple = .42*sin(surface.z*67. + sin(surface.x*3.))
                     + .53*sin(surface.z*25.+surface.x*4.);
        ray = normalize(ray+vec3(.0016*sin(surface.x*14.),.0035*ripple,0.));
        vec3 sky = mix(vec3(.37,.58,.76), vec3(.089,.255,.43), smoothstep(0.,.61,ray.y));
        // The silver glass cantilever occupies the west edge of the pool.
        vec2 roof = surface.xz + ray.xz * (3.32 / max(.001,ray.y));
        if (roof.x>.26 && roof.x<3.92 && roof.y>1.85 && roof.y<12.3) {
          float beam = 1.-smoothstep(.085,.14,abs(mod(roof.y-.81,2.5)-1.25));
          sky = mix(vec3(.18,.34,.34),vec3(.055,.088,.09),beam);
        }
        vec3 toTree = tree-surface;
        float d = length(toTree - ray * max(0.,dot(toTree,ray)));
        float shade = 1.-smoothstep(4.,6.5,d+.14*ripple);
        // The fork and the two lower boughs project beyond the tree well.
        vec3 bough = toTree + vec3(-2.7,-5.,-2.95);
        float low = length(bough - ray * max(0.,dot(bough,ray)));
        shade = max(shade, 1.-smoothstep(1.75,2.62,low+.15*ripple));
        vec3 lowLeaves = toTree + vec3(-1.75,-7.3,-5.72);
        float fringe = length(lowLeaves-ray*max(0.,dot(lowLeaves,ray)));
        shade = max(shade,1.-smoothstep(1.06,1.9,fringe+.13*ripple));
        vec3 foot = vec3(tree.x,0.,tree.z);
        vec3 fork = foot + vec3(-.5,2.86,-.37);
        float wood = max(branch(surface,foot,fork,ray,.52),
          branch(surface,foot+vec3(-.11,1.17,0.),foot+vec3(-1.58,3.28,-2.12),ray,.26));
        wood = max(wood,branch(surface,fork,foot+vec3(-3.4,6.,-2.),ray,.19));
        wood = max(wood,branch(surface,foot+vec3(-.19,1.22,0.),foot+vec3(-1.75,2.3,-5.72),ray,.13));
        vec3 water = mix(sky,vec3(.014,.047,.034),shade*.93);
        water = mix(water,vec3(.028,.022,.016),wood);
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
  const paving = stone(0xbf5f48);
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
  // Cut the pool and tree bed out of the paved surface. Only the actual
  // walking face goes into the terrace index, not a slab under the water.
  block(width/2,-drop/2-.14,depth/2,width,drop,depth,granite);
  const shore = [[0,0], ...bank.slice().reverse(),
    ...arc(Math.PI/2,junction,20).slice(1), [east,0], [width,0],
    [width,depth], [0,depth]];
  const surface = new THREE.BufferGeometry().copy(
    new THREE.ShapeGeometry(shapeFromLocalXZ(THREE,shore)));
  surface.rotateX(-Math.PI/2);
  const slate = stone(0x626978);
  // Metric tile joints on the terrace only, clipped to the crescent.
  function tileTexture(brick) {
    const side = 128, texels = new Uint8Array(side*side*4);
    for (let i=0; i<side*side; i++) {
      const x = i%side, y = Math.floor(i/side);
      const joint = brick ? y%16===0 || (x+16*Math.floor(y/16))%32===0 : x===0 || y===0;
      const tint = joint ? 129 : 237 + 17*Math.abs(Math.sin(i*728.2));
      texels[4*i] = texels[4*i+1] = texels[4*i+2] = tint;
      texels[4*i+3] = 255;
    }
    const tile = new THREE.DataTexture(texels,side,side);
    tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
    tile.magFilter = THREE.LinearFilter;
    tile.minFilter = THREE.LinearMipmapLinearFilter;
    tile.generateMipmaps = true;
    tile.needsUpdate = true;
    return tile;
  }
  slate.map = tileTexture(false);
  paving.map = tileTexture(true);
  addMesh(g,new THREE.Mesh(surface,slate),false).userData.walkDeck = 'terrace';
  for (let i=0; i<shore.length; i++) {
    const [x,z] = shore[i], [u,v] = shore[(i+1)%shore.length];
    const edge = block((x+u)/2,-.073,(z+v)/2,Math.hypot(u-x,v-z)+.005,.145,.024,basalt);
    edge.rotation.y = -Math.atan2(v-z,u-x);
  }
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
  const uv = [];
  for (let i=0;i<vertices.length;i+=3) uv.push(vertices[i],vertices[i+2]-vertices[i+1]);
  approach.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  approach.setIndex(faces);
  // Keep the paving normals separate from the vertical edges.
  const paved = approach.toNonIndexed();
  paved.computeVertexNormals();
  addMesh(g,new THREE.Mesh(paved,paving),false).userData.walkDeck = 'terrace';
  block(width/2,-.032,depth-.055,width,.069,.108,basalt);
  const waterGeo = new THREE.ShapeGeometry(shapeFromLocalXZ(THREE,pool));
  waterGeo.rotateX(-Math.PI/2);
  const water = new THREE.Mesh(waterGeo,mirror(THREE));
  water.position.y = -.012;
  water.name = 'harmony-reflecting-pool';
  g.add(water);
  block(12.925,-.106,0,15.75,.18,.046,basalt);
  for (let i=1; i<bank.length; i++) {
    const [u,v] = bank[i-1], [a,b] = bank[i];
    const rim = block((u+a)/2,-.005,(v+b)/2,Math.hypot(a-u,b-v)+.02,.018,.065,basalt);
    rim.rotation.y = -Math.atan2(b-v,a-u);
  }

  // The opening-day photographs show a flat glass cantilever, silver
  // I-beams and bamboo along the wall. Keep the harbour side entirely open.
  // The metal inscription and circular seal face the brick walk. Render
  // only the title and author, not a guessed transcription of the essay.
  const dark = stone(0x29333c);
  const wallWidth = .32-wallStart, centre = wallStart+wallWidth/2;
  block(centre,.3,wallZ-.23,wallWidth,2.5,.46,dark);
  for (let i=0;i<13;i++) block(centre,1.55-i*.148,wallZ,wallWidth,.009,.012,basalt);
  for (let i=0; i<6; i++) block(wallStart+.84+i*1.27,1.03,wallZ+.035,1.264,.63,.065,silver);
  const seal = addMesh(g,new THREE.Mesh(new THREE.CylinderGeometry(.322,.322,.08,40),silver),false);
  seal.rotation.x = Math.PI/2;
  seal.position.set(-.218,1.03,wallZ+.04);
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#34444a';
      ctx.textAlign = 'center';
      ctx.font = '46px serif';
      ctx.fillText('錢 穆   ・   天 人 合 一 論',457,56);
      ctx.font = '22px serif';
      ctx.fillText('合 天',974,36);
      ctx.fillText('一 人',974,60);
      const inscription = new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false});
      const face = addMesh(g,new THREE.Mesh(new THREE.PlaneGeometry(8.64,.675),inscription),false);
      face.position.set(-4.11,1.03,wallZ+.083);
    }
  }
  block(.16,.89,6.73,.32,1.78,13.2,basalt);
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
  const glass = mats.glassLite.clone();
  glass.color.setHex(0x78cdc0);
  for (let i=0; i<5; i++) {
    block(2.09,3.36,2.895+2.09*i,3.66,.057,2.08,glass);
    if (i) block(2.09,3.36,1.85+2.09*i,3.66,.056,.01,silver);
  }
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
  const kerb = new THREE.RingGeometry(well-.25,well,80);
  kerb.rotateX(-Math.PI/2);
  const lip = addMesh(g,new THREE.Mesh(kerb,basalt),false);
  lip.position.set(X,.024,Z);
  const ring = new THREE.CylinderGeometry(well,well,.056,80,1,true);
  addMesh(g,new THREE.Mesh(ring,basalt),false).position.set(X,-.004,Z);
  const reveal = new THREE.CylinderGeometry(well-.25,well-.25,.16,80,1,true);
  reveal.scale(1,1,-1);
  const inside = addMesh(g,new THREE.Mesh(reveal,basalt),false);
  inside.position.set(X,-.056,Z);
  stem([X,-.14,Z],[X,-.09,Z],well-.25,well-.25,stone(0x423428),64);
  const fork = [X-.5,2.86,Z-.37];
  stem([X,-.09,Z],fork,.66,.38,mats.bark,12);
  for (let i=0; i<10; i++) {
    const a=i*Math.PI*.2;
    const r = 1.37+.89*Math.cos(2.4*i);
    const bend = [X+.74*Math.cos(a),.4,Z+.74*Math.sin(a)];
    stem([X-.16,1.16,Z-.13],bend,.29,.18,mats.bark);
    stem(bend,[X+(r+.55)*Math.cos(a+.17),-.09,Z+(r+.55)*Math.sin(a+.17)],.18,.03,mats.bark);
  }
  for (let i=0; i<10; i++) {
    const a=i*2.4, r=3.5+1.15*Math.sin(i);
    const u=X+r*Math.cos(a), v=Z+r*Math.sin(a);
    const h=7.2+4.7*i/9;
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
  // CUHK's harbour-facing photographs show a low lateral bough reaching
  // to the horizon. Its foliage and aerial roots sit above the water.
  const elbow = [X-1.02,2.19,Z-3.36];
  stem([X-.19,1.22,Z],elbow,.19,.121,mats.bark);
  for (let i=0; i<4; i++) {
    const u=X-1.75+1.12*Math.cos(i*1.9), v=Z-5.72+.53*Math.sin(i*2.2);
    const h=2.32+.44*Math.sin(i*1.8);
    stem(elbow,[u,h,v],.115,.038,mats.bark);
    leaves(u,h,v,1.16,.71,1.03,i%2?mats.leafDark:mats.pine);
    leaves(u-.34,h+.71,v+.23,.87,.63,.81,mats.leafDark);
    for (let j=0; j<3; j++) {
      const root=u+.35-.11*j;
      stem([root,h,v],[root-.06,.27+.86*Math.abs(Math.cos(i+j)),v+.05],.016,.006,mats.bark,4);
    }
  }
  return g;
}
