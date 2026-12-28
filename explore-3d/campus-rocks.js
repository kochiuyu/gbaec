// CEDD records areas, not the outlines of individual stones. Keep the
// surveyed cuts separate from the illustrative relief within them.
import * as THREE from 'three';
import { surveyToScene } from './campus.js';
import areas from './data/cuhk-slopes.json' with { type: 'json' };

const west = -436, north = 824, width = 1352, depth = 1882;
const [x0, z0] = surveyToScene(west, north);
const [x1, z1] = surveyToScene(west + width, north + depth);
const scale = (x1 - x0) / width;

// The terrain grid is mostly 20 m across. A metre-wide mask preserves
// narrow cuts without subdividing the walkable mesh or moving its edges.
function cutMask() {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = depth;
  const ctx = canvas.getContext('2d');
  ctx.translate(-west, -north);
  ctx.globalCompositeOperation = 'lighten';
  ctx.lineJoin = 'round';
  for (const [, angle, ring] of areas) {
    const strength = angle === null ? 68 : Math.min(255, 40 + (angle - 30) * 5);
    ctx.beginPath();
    for (const [e,s] of ring) ctx.lineTo(e,s);
    ctx.closePath();
    ctx.strokeStyle = 'rgb(' + Math.round(strength * .36) + ',0,0)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = 'rgb(' + strength + ',0,0)';
    ctx.fill();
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
      vec2 mask = texture2D(cutAreas, uvHill, .55).rg;
      float cut = mask.r;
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
      vec3 rock = mix(vec3(.165,.113,.074), vec3(.298,.258,.215), cut);
      rock *= 1. + .34*patchTone + .58*joint + .26*fleck;
      vec3 ground = mix(turf * (1. + .12*patchTone + .04*fleck), rock,
        reveal * (.38 + .62*smoothstep(.005,.115,bank)));
      diffuseColor.rgb = mix(diffuseColor.rgb, ground*(1.-mask.g*.68), inland);
    `);
  };
}

export function addCampusRocks(root, clear) {
  let seed = 2167;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const mask = cutMask(), fractures = fractureMap(random);
  const height = root.userData.getTerrainY;
  const positions = [], colors = [];
  const stone = new THREE.Color(), pale = new THREE.Color(0xb2a897);
  function facet(a,b,c,shade) {
    positions.push(...a,...b,...c);
    for (let i=0; i<3; i++) colors.push(stone.r*shade,stone.g*shade,stone.b*shade);
  }
  // Embed every foot in its own ground triangle. The broken shoulders
  // follow the fall of the land and sit below the Ground view camera.
  function ledge(e,s,r,heading) {
    const [x,z] = surveyToScene(e,s);
    // The green channel holds contact shade under each rock.
    mask.beginPath();
    mask.ellipse(e, s, r, r*.6, heading, 0, Math.PI*2);
    mask.fillStyle = '#009000';
    mask.fill();
    const radius = r*scale, rise = Math.min(1.1,radius*(.38 + .28*random()));
    const top = [x,height(x,z)+rise,z];
    const base = [], rim = [];
    const facets = 5 + Math.floor(3*random());
    const sin = Math.sin(heading), cos = Math.cos(heading);
    stone.setHex(0x78695d).lerp(pale, random());
    for (let i=0; i<facets; i++) {
      const a = (i + .32*random()) * Math.PI*2/facets;
      const u = radius*Math.cos(a)*(.8+.2*random()), v = radius*Math.sin(a)*.58;
      const dx = u*cos-v*sin, dz = u*sin+v*cos;
      const k = .45+.4*random();
      base.push([x+dx,height(x+dx,z+dz)-.24,z+dz]);
      rim.push([x+dx*k,height(x+dx*k,z+dz*k)+rise*(.58+.37*random()),z+dz*k]);
    }
    for (let i=0; i<facets; i++) {
      const j = (i+1)%facets;
      facet(top,rim[j],rim[i],1);
      facet(rim[i],rim[j],base[j],.81);
      facet(rim[i],base[j],base[i],.74);
    }
  }
  for (const [id, angle, ring] of areas) {
    if (angle !== null && angle < 52) continue;
    // Keep neighbouring slopes stable when one outline changes.
    seed = 2167;
    for (const c of id) seed = Math.imul(seed, 31) + c.charCodeAt(0);
    const east = ring.map(p => p[0]), south = ring.map(p => p[1]);
    const endE = Math.max(...east), endS = Math.max(...south);
    const step = angle === null ? 23 : 15;
    for (let i=Math.min(...east); i<endE; i+=step) {
      for (let j=Math.min(...south); j<endS; j+=step) {
        const e = i+step*random(), s = j+step*random();
        const [x,z] = surveyToScene(e,s);
        const dx = height(x+1,z)-height(x-1,z), dz = height(x,z+1)-height(x,z-1);
        const grade = Math.hypot(dx,dz);
        if (grade < .4) continue;
        // Broken runs of ledges follow contours. Test each block's entire
        // radius against circulation and building footprints.
        const yaw = Math.atan2(-dx,dz) + (random()-.5)*.45;
        const cos = Math.cos(yaw), sin = Math.sin(yaw);
        const r = 1.8 + 2.7*random();
        if (!clear(e,s,ring,r+.45)) continue;
        ledge(e,s,r,yaw);
        const blocks = 2 + Math.floor(random()*5);
        for (let k=0; k<blocks; k++) {
          const along = (k % 2 ? 1 : -1)*r*(.68 + random()*.55 + (k>=4 ? 1 : 0));
          const cross = r*(k===2 || k===3 ? .38+random()*.44 : random()*.52-.26);
          const ex = e+cos*along-sin*cross, sz = s+sin*along+cos*cross;
          const size = r*(.32 + random()*.65);
          if (clear(ex,sz,ring,size+.45)) ledge(ex,sz,size,yaw + (random()-.5)*.8);
        }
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
