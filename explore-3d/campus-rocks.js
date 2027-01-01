// CEDD records areas, not the outlines of individual stones. Keep the
// surveyed cuts separate from the illustrative relief within them.
import * as THREE from 'three';
import { surveyToScene } from './campus.js';
import areas from './data/cuhk-slopes.json' with { type: 'json' };

const west = -436, north = 824, width = 1352, depth = 1882;
const [x0, z0] = surveyToScene(west, north);
const [x1, z1] = surveyToScene(west + width, north + depth);

// Exposed runs traced in survey metres, within CEDD outlines. Width is
// the visible band in plan. See data/cuhk-slopes.md for the photo keys.
// No individual boulders are resolved in the three wooded S7 zones.
const faces = [
  // Central Avenue. Leave the wooded saddle at United Road intact.
  ['C45', 8, [[-18,1686],[11,1684],[37,1683]]],
  ['C45', 15, [[42,1681],[67,1679],[94,1683],[124,1683],[144,1679]]],
  ['C45', 11, [[200,1612],[221,1604],[244,1593]]],
  // North of the Science Centre, below the wooded crest.
  ['C14', 12, [[328,1685],[352,1680],[380,1681],[408,1682],[421,1685]]],
  // The exposed arc under the satellite receiving station ends before
  // the wooded northeast return. Two stone-faced supports interrupt it.
  ['C275', 9, [[196,1566],[205,1576],[219,1579],[234,1576]]],
  ['C275', 8, [[237,1575],[251,1569],[264,1561]]],
  // Residence Road and the narrow rock cutting on Campus Circuit East.
  ['C2', 8, [[-35,1480],[-22,1478],[-10,1481],[-2,1485]]],
  ['C284', 5, [[829,1573],[833,1596],[839,1611]]],
  // Village Path. Separate the dark roadside exposure west of the blue
  // pipes from the lighter breaks on the two higher benches. The road
  // bends under trees before a second small outcrop near Panacea Lodge.
  ['C147', 4.6, [[517.2,1693.9],[521,1692.3],[526,1691.1],[532,1689.2],[539.7,1686.3]]],
  ['C147', 3.2, [[544.1,1683.4],[548.8,1681],[552.6,1679.4]]],
  ['C147', 5, [[507,1683.6],[512,1683.1],[516.3,1681.4]]],
  ['C147', 4.2, [[508,1672.4],[513,1670.2],[515.5,1669.6]]],
  ['C147', 3.5, [[523.5,1681.8],[527.2,1680.9],[533,1677.4]]],
  ['C147', 3.6, [[543,1675.8],[549.6,1672.6],[553.1,1670.2]]],
  ['C147', 3.9, [[574.3,1655.5],[576.6,1652],[578.4,1648.3]]],
];

export function onRockFace(e,s) {
  for (const [,width,line] of faces) {
    for (let i=1; i<line.length; i++) {
      const [u,v] = line[i-1];
      const dx = line[i][0]-u, dz = line[i][1]-v;
      const t = Math.max(0,Math.min(1,((e-u)*dx+(s-v)*dz)/(dx*dx+dz*dz)));
      if ((e-u-t*dx)**2+(s-v-t*dz)**2 < (width/2+1)**2) return true;
    }
  }
  return false;
}

function trace(ctx, points) {
  ctx.beginPath();
  for (const [e,s] of points) ctx.lineTo(e,s);
}

// The terrain grid is mostly 20 m across. Clip the colour to the
// registered slope even where the camera sees a narrow exposed strip.
function cutMask() {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = depth;
  const ctx = canvas.getContext('2d');
  ctx.translate(-west, -north);
  ctx.globalCompositeOperation = 'lighten';
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const [id, angle, ring] of areas) {
    trace(ctx,ring);
    // Bare earth below Hang Seng Hall. Tree-covered cuts get a little
    // leaf litter, never a full rock tint based on angle alone.
    const earth = id === '7NE-C/C59' ? 120 : angle === null ? 0 : 25;
    ctx.fillStyle = 'rgb(' + earth + ',0,0)';
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (const [key,w,line] of faces) {
      if (id !== '7NE-C/' + key) continue;
      trace(ctx,line);
      ctx.strokeStyle = '#7b0000';
      ctx.lineWidth = w + 4;
      ctx.stroke();
      ctx.strokeStyle = '#ff0000';
      ctx.lineWidth = w;
      ctx.stroke();
    }
    ctx.restore();
  }
  return ctx;
}

function maskTexture(canvas) {
  const map = new THREE.CanvasTexture(canvas);
  map.flipY = false;
  return map;
}

// One seamless stone tile. Use the two nearest fracture centres for
// the planar faces and fine recessed joints. Mipmaps soften distant cuts.
function fractureMap(random) {
  const size = 128, cells = 8;
  const seeds = Array.from({length: cells*cells}, () => [random(),random(),random()]);
  const pixels = new Uint8Array(size*size);
  for (let i = 0; i < pixels.length; i++) {
    const u = (i % size) * cells/size, v = Math.floor(i/size) * cells/size;
    let first = Infinity, second = Infinity, tone = 0;
    for (let b = Math.floor(v)-1; b <= Math.floor(v)+1; b++) {
      for (let a = Math.floor(u)-1; a <= Math.floor(u)+1; a++) {
        const [dx,dz,c] = seeds[(b+cells)%cells*cells + (a+cells)%cells];
        const d = (u-a-dx)**2 + (v-b-dz)**2;
        if (d < first) {
          second = first;
          first = d;
          tone = c;
        } else if (d < second) second = d;
      }
    }
    pixels[i] = 52 + 148*tone - 45*Math.max(0, 1 - (second-first)*14);
  }
  const map = new THREE.DataTexture(pixels, size, size, THREE.RedFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

function dressTerrain(terrain, cuts, stone) {
  // Preserve the standard material lighting, shadows, fog and depth.
  terrain.material.onBeforeCompile = shader => {
    shader.uniforms.cutAreas = {value: cuts};
    shader.uniforms.fractures = {value: stone};
    shader.uniforms.surveyBox = {value: new THREE.Vector4(x0,z0,x1-x0,z1-z0)};
    shader.vertexShader = 'varying vec3 hillPoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n hillPoint = position;');
    shader.fragmentShader = `
      varying vec3 hillPoint;
      uniform sampler2D cutAreas, fractures;
      uniform vec4 surveyBox;
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 uvHill = (hillPoint.xz - surveyBox.xy) / surveyBox.zw;
      float cut = texture2D(cutAreas, uvHill, .65).r;
      vec3 face = normalize(cross(dFdx(hillPoint), dFdy(hillPoint)));
      float bank = 1. - abs(face.y);
      vec2 st = hillPoint.xz + hillPoint.y * vec2(.19, -.28);
      float patchTone = texture2D(fractures, st / 63.).r - .5;
      float joint = texture2D(fractures, st / vec2(15.,5.)).r - .5;
      float fleck = texture2D(fractures, (st.yx + .17*st) / vec2(3.,4.)).r - .5;
      // Only adjust inland green ground. Keep the harbour and distant
      // mountain seams in their original colours.
      float inland = smoothstep(.01,.09, diffuseColor.g - diffuseColor.b)
        * smoothstep(.0,.07,min(min(uvHill.x,uvHill.y),min(1.-uvHill.x,1.-uvHill.y)));
      vec3 turf = diffuseColor.rgb * vec3(1.47,.80,1.11);
      turf = mix(turf, vec3(.26,.215,.128), .13 + .25*smoothstep(.02,.19,bank));
      float reveal = smoothstep(.04,.88,cut + cut*(patchTone*1.25 + joint*.38));
      vec3 rock = mix(vec3(.19,.123,.076), vec3(.246,.225,.208), cut);
      float shade = texture2D(cutAreas, uvHill, 2.0).b;
      turf = mix(turf, vec3(.065,.101,.044), shade * .82);
      rock *= 1. + .34*patchTone + .58*joint + .26*fleck;
      vec3 ground = mix(turf * (1. + .12*patchTone + .04*fleck), rock,
        reveal * (.62 + .38*smoothstep(.005,.115,bank)));
      diffuseColor.rgb = mix(diffuseColor.rgb, ground, inland);
    `);
  };
}

// A low relief mesh follows each trace. Rows run across the rock, with
// their feet embedded in the terrain. Terminate a run at any obstruction.
export function addCampusRocks(root, clear, cover) {
  let seed = 2167;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const mask = cutMask(), fractures = fractureMap(random);
  const height = root.userData.getTerrainY;
  const positions = [], colors = [];
  const stone = new THREE.Color();
  function facet(a,b,c,shade) {
    positions.push(...a,...b,...c);
    for (let i=0; i<3; i++) colors.push(stone.r*shade,stone.g*shade,stone.b*shade);
  }

  // Store canopy shade in a separate channel. A gap between stands lets
  // the exposed material show through without adding any shadow geometry.
  mask.fillStyle = '#0000d8';
  // Batch the shade discs in short runs. All use the same winding so
  // overlapping stands retain their shade under the nonzero fill rule.
  for (let start=0; start<cover.length; start+=192) {
    mask.beginPath();
    for (let i=start; i<Math.min(cover.length,start+192); i++) {
      const [e,s,r=6] = cover[i];
      mask.moveTo(e+r,s);
      mask.arc(e,s,r,0,2*Math.PI);
    }
    mask.fill();
  }
  for (const [key,w,line] of faces) {
    const village = key === 'C147';
    // Keep the colour mask under the roadside cut. Its measured profiles
    // and the draped net east of the pipes replace the generic relief.
    if (village && (line[0][0]===517.2 || line[0][0]===544.1)) continue;
    // Cracks on the steep Village Path cut run mostly down the face.
    // Keep the relief shallow against its maintenance stairs and pipes.
    const toe = village && (line[0][1]>=1690 || line[0][0]>543);
    const dark = key === 'C275' || key === 'C2' || toe;
    const pale = new THREE.Color(dark ? 0x98948c : 0xb5afa4);
    const ring = areas.find(([id]) => id === '7NE-C/' + key)[2];
    for (let k=1; k<line.length; k++) {
      const [e,s] = line[k-1], [u,v] = line[k];
      const length = Math.hypot(u-e,v-s);
      const dx = (u-e)/length, dz = (v-s)/length;
      // On wider cuts, step the surface in staggered, broken courses.
      const courses = village ? 3 : Math.max(1,Math.round(w/4.6));
      const span = w/courses;
      for (let j=0; j<courses; j++) {
        let run = [];
        function finish() {
          if (run.length >= 3) {
            for (let i=0; i<run.length; i++) {
              const row = run[i];
              if (!i || i===run.length-1) {
                for (const p of row) p[1] = height(p[0],p[2])-.18;
              }
              if (!i) continue;
              const last = run[i-1];
              stone.setHex(toe ? 0x3e3532 : dark ? 0x605d58 : 0x807467)
                .lerp(pale, village ? .06+.54*random() : .15+.7*random());
              for (let t=1; t<row.length; t++) {
                const light = t === 2 ? 1 : .79;
                facet(last[t-1],last[t],row[t-1],light);
                facet(last[t],row[t],row[t-1],light*(.87 + .2*random()));
              }
            }
          }
          run = [];
        }
        const steps = Math.ceil(length/(village ? .79 : 1.7));
        for (let i=0; i<=steps; i++) {
          // Break up parallel seams while keeping the footprint inside
          // the clearance envelope checked for each cross-section.
          const along = (i + (i && i < steps ? random()*.8-.4 : 0))*length/steps;
          const across = span*(j+.5-courses/2);
          const a = e+dx*along-dz*across, b = s+dz*along+dx*across;
          if (!clear(a,b,ring,span*.52+.35)) {
            finish();
            continue;
          }
          const tilt = height(...surveyToScene(a-dz,b+dx)) > height(...surveyToScene(a+dz,b-dx));
          const rise = village ? .07+.26*random() : .18+.9*random();
          const skew = (random()-.5)*.18;
          const offsets = [-.5, -.34+.24*random()+skew, .1+.24*random()+skew, .5];
          run.push(offsets.map((offset,t) => {
            const [x,z] = surveyToScene(a-dz*offset*span,b+dx*offset*span);
            const relief = t===0 || t===3 ? -.2 : ((t===1)===tilt ? rise : rise*.62);
            return [x,height(x,z)+relief,z];
          }));
        }
        finish();
      }
    }
  }
  dressTerrain(root.getObjectByName('cuhk-terrain'), maskTexture(mask.canvas), fractures);
  if (!positions.length) return;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));
  mesh.name = 'campus-rock-ledges';
  mesh.receiveShadow = true;
  root.add(mesh);
}
