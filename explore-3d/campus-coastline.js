/**
 * Surveyed Tolo Harbour coastline for the CUHK explore-3d map.
 * Shore rings come from harbour-dispatch HarbourCoast.rings() (OSM, ODbL).
 * Transform matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 *
 * Distant ranges keep real bearings from Ma Liu Shui (22.417°N, 114.210°E)
 * and sit inside the explore camera far-plane / fog band:
 *   Ma On Shan 702 m saddle + Ngau Ngak Shan (The Hunch Backs) — east
 *   Pat Sin Leng eight-peak ridge — north-northeast
 *   Plover Cove / Tai Po hills — north and west across Tolo Harbour
 *   Sha Tin / Fo Tan horizon — south along the Shing Mun River mouth
 *   Lion Rock / Sha Tin ridge — south-southwest
 * Harbour water continues as a radial ocean to the far clip so wide aerial
 * orbits never show a rectangular water-plane edge against the sky.
 */
import { tintToloShoal } from './tolo-shoal.js';
import * as THREE from 'three';
import { instanceRuns } from './static-batch.js';

const SCALE = 0.55;
const ANCHOR_E = 636;
const ANCHOR_S = 2529;
const CYT_Z = 50;

const WATER_Y = -0.54;
const WATER_SHALLOW = new THREE.Color(0x3f9aa3);
const WATER_MID = new THREE.Color(0x1c5474);
const WATER_DEEP = new THREE.Color(0x164864);
const WATER_HORIZON = new THREE.Color(0x8aafc0);
const WATER_FOG = new THREE.Color(0xc5d6de);
const PROMENADE_Y = 0.32;
const SEAWALL_TOP = 0.62;
const SEAWALL_BOT = -1.02;
const CAMERA_FAR_KEEP = 16800;
const SHALLOW_INNER = 3.2;
const SHALLOW_OUTER = 26;
const OCEAN_CX = 480;
const OCEAN_CZ = -220;
const HARBOUR_WATER_R = 3480;
const HARBOUR_FADE_INNER = 2680;
const HORIZON_OCEAN_INNER = 12;
const HORIZON_OCEAN_OUTER = 14200;
const MAX_SHORE_SEG = 72;

export function surveyToScene(east, south) {
  return [(east - ANCHOR_E) * SCALE, CYT_Z + (south - ANCHOR_S) * SCALE];
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / ((e1 - e0) || 1e-9), 0, 1);
  return t * t * (3 - 2 * t);
}

function hash2(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function dist(a, b) {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

function densify(line, step) {
  if (!line || line.length < 2) return (line || []).map((p) => p.slice());
  const out = [line[0].slice()];
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i];
    const b = line[i + 1];
    const len = dist(a, b);
    const n = Math.max(1, Math.round(len / step));
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
    }
  }
  return out;
}

function chaikin(line, passes = 1) {
  let pts = line.map((p) => p.slice());
  for (let n = 0; n < passes; n++) {
    const next = [pts[0].slice()];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      next.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
      next.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    next.push(pts[pts.length - 1].slice());
    pts = next;
  }
  return pts;
}

function stripPierJut(shore) {
  const out = [];
  for (const p of shore) {
    const onJut = p[0] > 1054 && p[1] > 2238 && p[1] < 2282;
    if (!onJut) out.push(p);
  }
  return out;
}

function toSceneLine(surveyLine) {
  return surveyLine.map(([e, s]) => surveyToScene(e, s));
}

function frameAt(line, i) {
  const a = line[Math.max(0, i - 1)];
  const b = line[Math.min(line.length - 1, i + 1)];
  let tx = b[0] - a[0];
  let tz = b[1] - a[1];
  const len = Math.hypot(tx, tz) || 1;
  tx /= len;
  tz /= len;
  return { tx, tz, sx: -tz, sz: tx, lx: tz, lz: -tx };
}

function offsetLine(line, distM, side) {
  return line.map((p, i) => {
    const f = frameAt(line, i);
    const nx = side === 'sea' ? f.sx : f.lx;
    const nz = side === 'sea' ? f.sz : f.lz;
    return [p[0] + nx * distM, p[1] + nz * distM];
  });
}

function ribbonGeometry(inner, outer, yInner, yOuter) {
  const pos = [];
  const idx = [];
  const n = Math.min(inner.length, outer.length);
  for (let i = 0; i < n; i++) {
    const yi = typeof yInner === 'function' ? yInner(inner[i], i) : yInner;
    const yo = typeof yOuter === 'function' ? yOuter(outer[i], i) : yOuter;
    pos.push(inner[i][0], yi, inner[i][1], outer[i][0], yo, outer[i][1]);
  }
  for (let i = 0; i < n - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function wallGeometry(line, yTop, yBot) {
  const pos = [];
  const idx = [];
  for (let i = 0; i < line.length; i++) {
    pos.push(line[i][0], yTop, line[i][1], line[i][0], yBot, line[i][1]);
  }
  for (let i = 0; i < line.length - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function distToPolyline(x, z, line) {
  let best = Infinity;
  if (!line || line.length < 2) return best;
  for (let i = 0; i < line.length - 1; i++) {
    const ax = line[i][0];
    const az = line[i][1];
    const bx = line[i + 1][0];
    const bz = line[i + 1][1];
    const dx = bx - ax;
    const dz = bz - az;
    // Skip survey jumps that would paint a false shallow band across open harbour.
    if (dx * dx + dz * dz > MAX_SHORE_SEG * MAX_SHORE_SEG) continue;
    const len2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / len2, 0, 1);
    const ux = x - (ax + dx * t), uz = z - (az + dz * t);
    best = Math.min(best, ux * ux + uz * uz);
  }
  return Math.sqrt(best);
}

function closestOnPolyline(x, z, line) {
  let best = Infinity;
  let px = x;
  let pz = z;
  for (let i = 0; i < line.length - 1; i++) {
    const ax = line[i][0];
    const az = line[i][1];
    const bx = line[i + 1][0];
    const bz = line[i + 1][1];
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / len2, 0, 1);
    const qx = ax + dx * t;
    const qz = az + dz * t;
    const d = Math.hypot(x - qx, z - qz);
    if (d < best) {
      best = d;
      px = qx;
      pz = qz;
    }
  }
  return { d: best, x: px, z: pz };
}

function makeWaterMaterial({ fade = false } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), tide: { value: 0 } },
    vertexColors: true,
    fog: true,
    transparent: fade,
    depthWrite: true,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec4 vWaterColor;
      varying vec2 waterPoint;
      #include <common>
      #include <fog_pars_vertex>
      void main() {
        vWaterColor = color;
        waterPoint = position.xz;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      uniform float tide;
      varying vec4 vWaterColor;
      varying vec2 waterPoint;
      #include <common>
      #include <fog_pars_fragment>
      void main() {
        if (vWaterColor.a < 0.012) discard;
        gl_FragColor = vWaterColor;
        float closeUp = 1. - smoothstep(45., 390., 1. / gl_FragCoord.w);
        float swell = sin(dot(waterPoint, vec2(.21, 1.7)) + tide);
        float wave = sin(dot(waterPoint, vec2(-.43, 2.9)) - tide + 1.4 * swell);
        gl_FragColor.rgb += closeUp * (.012 * swell + .048 * smoothstep(.88, 1., wave) * max(0., swell));
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

function makeMaterials() {
  return {
    water: makeWaterMaterial({ fade: true }),
    ocean: makeWaterMaterial({ fade: false }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xc8c3b8, roughness: 0.84 }),
    seawall: new THREE.MeshStandardMaterial({ color: 0x8f8a82, roughness: 0.92 }),
    coping: new THREE.MeshStandardMaterial({ color: 0xe2dcd0, roughness: 0.62 }),
    promenade: new THREE.MeshStandardMaterial({ color: 0xcbb79a, roughness: 0.86 }),
    granite: new THREE.MeshStandardMaterial({ color: 0x7a746c, roughness: 0.94 }),
    rail: new THREE.MeshStandardMaterial({ color: 0xc5ced4, roughness: 0.38, metalness: 0.55 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xd9dee2, roughness: 0.4, metalness: 0.35 }),
    lampHead: new THREE.MeshStandardMaterial({
      color: 0xf2efe4,
      roughness: 0.28,
      metalness: 0.12,
      emissive: 0xf0e2b8,
      emissiveIntensity: 0.18,
    }),
    pierDeck: new THREE.MeshStandardMaterial({ color: 0xe4e0d6, roughness: 0.68 }),
    pierRoof: new THREE.MeshStandardMaterial({ color: 0xf7fafb, roughness: 0.38 }),
    pierBlue: new THREE.MeshStandardMaterial({ color: 0x2a6f9c, roughness: 0.42, metalness: 0.1 }),
    pierWhite: new THREE.MeshStandardMaterial({ color: 0xf4f7f8, roughness: 0.4, metalness: 0.06 }),
    pierCol: new THREE.MeshStandardMaterial({ color: 0xeef3f6, roughness: 0.36, metalness: 0.14 }),
    pierSign: new THREE.MeshStandardMaterial({ color: 0x1f5f8a, roughness: 0.48 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xd5dbe0, roughness: 0.28, metalness: 0.68 }),
    timber: new THREE.MeshStandardMaterial({ color: 0x8d6842, roughness: 0.78 }),
    fender: new THREE.MeshStandardMaterial({ color: 0x2c3033, roughness: 0.72 }),
    foam: new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.78, depthWrite: false,
    }),
    floatDeck: new THREE.MeshStandardMaterial({ color: 0xb7c0c4, roughness: 0.52, metalness: 0.16 }),
    canopy: new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.4 }),
    hull: new THREE.MeshStandardMaterial({ color: 0xf6f8f9, roughness: 0.34, metalness: 0.1 }),
    hullStripe: new THREE.MeshStandardMaterial({ color: 0x1f6a9a, roughness: 0.38 }),
    cabin: new THREE.MeshStandardMaterial({ color: 0xeef3f6, roughness: 0.34 }),
    window: new THREE.MeshStandardMaterial({
      color: 0x7aa0b4,
      roughness: 0.18,
      metalness: 0.22,
      emissive: 0x1a3340,
      emissiveIntensity: 0.08,
    }),
    sail: new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.62, side: THREE.DoubleSide }),
    mast: new THREE.MeshStandardMaterial({ color: 0xd8c7a4, roughness: 0.55 }),
    bollard: new THREE.MeshStandardMaterial({ color: 0x4d5558, roughness: 0.48, metalness: 0.35 }),
    hillNear: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.97,
      metalness: 0,
      vertexColors: true,
      fog: true,
    }),
    hillFar: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      metalness: 0,
      vertexColors: true,
      fog: true,
    }),
    farShore: new THREE.MeshStandardMaterial({ color: 0x6f8b62, roughness: 0.96, fog: true }),
    landShelf: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.98,
      metalness: 0,
      vertexColors: true,
      fog: true,
      side: THREE.DoubleSide,
    }),
    farShoreDeep: new THREE.MeshStandardMaterial({ color: 0x5d7a58, roughness: 0.97, fog: true }),
    reclamation: new THREE.MeshStandardMaterial({ color: 0xb7b09a, roughness: 0.9, fog: true }),
    mosSeawall: new THREE.MeshStandardMaterial({ color: 0x9a958c, roughness: 0.9, fog: true }),
    mosCoping: new THREE.MeshStandardMaterial({ color: 0xd5cfc3, roughness: 0.7, fog: true }),
  };
}

function addMesh(group, geo, mat, name) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.userData.noCast = true;
  if (name) mesh.name = name;
  group.add(mesh);
  return mesh;
}

function box(w, h, d, mat, x, y, z, yaw = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = yaw;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function keepHorizonVisible(mesh) {
  mesh.frustumCulled = false;
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    if (camera && camera.isPerspectiveCamera && camera.far !== CAMERA_FAR_KEEP) {
      camera.far = CAMERA_FAR_KEEP;
      camera.updateProjectionMatrix();
    }
  };
  return mesh;
}

function ringCentroid(ring) {
  let e = 0;
  let s = 0;
  for (const p of ring) {
    e += p[0];
    s += p[1];
  }
  return [e / ring.length, s / ring.length];
}

function ringAxes(ring) {
  const [ce, cs] = ringCentroid(ring);
  let xx = 0;
  let xz = 0;
  let zz = 0;
  for (const p of ring) {
    const dx = p[0] - ce;
    const dz = p[1] - cs;
    xx += dx * dx;
    xz += dx * dz;
    zz += dz * dz;
  }
  const yawSurvey = 0.5 * Math.atan2(2 * xz, xx - zz);
  let minA = Infinity;
  let maxA = -Infinity;
  let minB = Infinity;
  let maxB = -Infinity;
  const ca = Math.cos(yawSurvey);
  const sa = Math.sin(yawSurvey);
  for (const p of ring) {
    const dx = p[0] - ce;
    const dz = p[1] - cs;
    const a = dx * ca + dz * sa;
    const b = -dx * sa + dz * ca;
    minA = Math.min(minA, a);
    maxA = Math.max(maxA, a);
    minB = Math.min(minB, b);
    maxB = Math.max(maxB, b);
  }
  const len = Math.max(maxA - minA, 8);
  const wid = Math.max(maxB - minB, 4);
  const [x, z] = surveyToScene(ce, cs);
  const yaw = Math.atan2(ca, sa);
  return { x, z, len: len * SCALE, wid: wid * SCALE, yaw, ce, cs };
}

function addBollard(group, mats, x, y, z) {
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.68, 10), mats.steel);
  post.position.set(x, y + 0.34, z);
  post.castShadow = true;
  group.add(post);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), mats.steel);
  cap.position.set(x, y + 0.72, z);
  group.add(cap);
}

function makePierSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1f5f8a';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#f4f8fb';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 1000, 232);
  ctx.fillStyle = '#f7fbfe';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 78px "WenQuanYi Micro Hei", "Droid Sans Fallback", sans-serif';
  ctx.fillText('馬料水碼頭', 512, 92);
  ctx.font = 'bold 42px "Noto Sans", "WenQuanYi Micro Hei", sans-serif';
  ctx.fillText('MA LIU SHUI PIER', 512, 176);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function pierLocal(ax, lx, t) {
  return [
    ax.x + Math.cos(ax.yaw) * lx + Math.sin(ax.yaw) * t,
    ax.z - Math.sin(ax.yaw) * lx + Math.cos(ax.yaw) * t,
  ];
}

function addCoveredPier(group, mats, ring, title) {
  const pier = new THREE.Group();
  pier.name = title;
  const ax = ringAxes(ring);
  const deckLen = ax.len;
  const deckWid = ax.wid;
  pier.add(box(deckWid, 0.24, deckLen, mats.pierDeck, ax.x, WATER_Y + 0.82, ax.z, ax.yaw));
  pier.add(box(deckWid + 0.08, 0.18, deckLen + 0.08, mats.pierBlue, ax.x, WATER_Y + 0.62, ax.z, ax.yaw));
  pier.add(box(deckWid + 0.02, 0.08, deckLen + 0.02, mats.pierWhite, ax.x, WATER_Y + 0.74, ax.z, ax.yaw));

  const roofY = WATER_Y + 2.78;
  // The four survey corners describe the covered part of the pier.
  // Keep the landing separate from the two long ribs on the roof.
  const shape = new THREE.Shape(ring.map(([e, s]) => {
    const [x, z] = surveyToScene(e, s);
    return new THREE.Vector2(x, -z);
  }));
  const slab = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false });
  slab.rotateX(-Math.PI / 2);
  slab.translate(0, roofY - 0.16, 0);
  const roof = new THREE.Mesh(slab, mats.pierBlue);
  roof.name = 'ma-liu-shui-pier-roof';
  roof.castShadow = true;
  pier.add(roof);
  for (const side of [-1, 1]) {
    const [bx, bz] = pierLocal(ax, side * deckWid * 0.23, 0);
    pier.add(box(deckWid * 0.4, 0.09, deckLen - 0.7, mats.pierRoof, bx, roofY + 0.04, bz, ax.yaw));
    pier.add(box(deckWid * 0.18, 0.11, deckLen - 1.5, mats.pierWhite, bx, roofY + 0.13, bz, ax.yaw));
  }

  // Short landing on the promenade, with the columns inside the fascia.
  const [lx, lz] = pierLocal(ax, 0, -deckLen / 2);
  pier.add(box(deckWid, 0.12, 2.4, mats.promenade, lx, PROMENADE_Y, lz, ax.yaw));
  const cols = 9;
  for (let i = 0; i < cols; i++) {
    const t = (i / (cols - 1) - 0.5) * (deckLen - 1.2);
    for (const side of [-1, 1]) {
      const [cx, cz] = pierLocal(ax, side * (deckWid * 0.42), t);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.74, 10), mats.pierCol);
      col.position.set(cx, WATER_Y + 1.76, cz);
      col.castShadow = true;
      pier.add(col);
    }
  }

  const signMat = new THREE.MeshStandardMaterial({
    map: makePierSignTexture(), roughness: 0.42, metalness: 0.04,
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(deckWid * 0.92, 0.62), signMat);
  const [sx, sz] = pierLocal(ax, 0, deckLen * 0.42);
  sign.position.set(sx, WATER_Y + 2.32, sz);
  sign.rotation.y = ax.yaw;
  pier.add(sign);
  const signBack = sign.clone();
  signBack.rotation.y = ax.yaw + Math.PI;
  pier.add(signBack);

  for (const side of [-1, 1]) {
    const rail = box(0.05, 0.5, deckLen - 0.35, mats.steel, 0, 0, 0, ax.yaw);
    const [rx, rz] = pierLocal(ax, side * (deckWid * 0.49), 0);
    rail.position.set(rx, WATER_Y + 1.16, rz);
    pier.add(rail);
    for (let i = 0; i < 8; i++) {
      const t = (i / 7 - 0.5) * (deckLen - 1.5);
      const [bx, bz] = pierLocal(ax, side * (deckWid * 0.4), t);
      addBollard(pier, mats, bx, WATER_Y + 0.92, bz);
    }
    for (let i = 0; i < 10; i++) {
      const t = (i / 9 - 0.5) * (deckLen - 0.6);
      const [fx, fz] = pierLocal(ax, side * (deckWid * 0.52 + 0.08), t);
      const timber = box(0.12, 0.42, 0.55, mats.timber, fx, WATER_Y + 0.52, fz, ax.yaw);
      pier.add(timber);
      const rubber = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.38, 10), mats.fender);
      rubber.rotation.z = Math.PI / 2;
      rubber.rotation.y = ax.yaw;
      rubber.position.set(fx + Math.cos(ax.yaw) * side * 0.12, WATER_Y + 0.28, fz - Math.sin(ax.yaw) * side * 0.12);
      pier.add(rubber);
    }
  }

  for (let i = 0; i < 7; i++) {
    const t = (i / 6 - 0.5) * (deckLen - 0.8);
    for (const side of [-0.38, 0.38]) {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.62, 8), mats.concrete);
      const [px, pz] = pierLocal(ax, side * deckWid, t);
      pile.position.set(px, WATER_Y - 0.1, pz);
      pier.add(pile);
    }
  }

  for (const side of [-1, 1]) {
    const lx = side * (deckWid * 0.5 + 1.25);
    const [bx, bz] = pierLocal(ax, lx, 1.2);
    const berth = box(1.75, 0.12, 6.2, mats.floatDeck, bx, WATER_Y + 0.18, bz, ax.yaw);
    pier.add(berth);
    const [gx, gz] = pierLocal(ax, lx * 0.52, 1.2);
    const gang = box(0.72, 0.08, 2.5, mats.canopy, gx, WATER_Y + 0.52, gz, ax.yaw);
    gang.rotation.z = side * 0.16;
    pier.add(gang);
  }
  group.add(pier);
  return pier;
}

function addNewPier(group, mats, ring, landing) {
  const pier = new THREE.Group();
  pier.name = 'ma-liu-shui-new-ferry-pier';
  const ax = ringAxes(ring);
  const shoreEast = Math.min(...ring.map((p) => p[0]));
  const shoreSouth = ringCentroid(ring)[1];
  const [sx, sz] = surveyToScene(shoreEast - 10, shoreSouth);
  const [lx, lz] = surveyToScene(landing[0], landing[1]);

  pier.add(box(5.4, 0.1, 6.4, mats.pierBlue, sx, PROMENADE_Y + 2.58, sz, ax.yaw));
  pier.add(box(5.2, 0.14, 6.2, mats.canopy, sx, PROMENADE_Y + 2.7, sz, ax.yaw));
  for (const [dx, dz] of [[-1.8, -2.2], [1.8, -2.2], [-1.8, 2.2], [1.8, 2.2]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 2.55, 8), mats.steel);
    col.position.set(sx + dx, PROMENADE_Y + 1.28, sz + dz);
    pier.add(col);
  }
  pier.add(box(4.4, 0.46, 0.1, mats.pierSign, sx, PROMENADE_Y + 2.32, sz - 2.8, ax.yaw));

  const gangLen = Math.max(8.5, Math.hypot(ax.x - sx, ax.z - sz) + 2);
  const gangYaw = Math.atan2(ax.x - sx, ax.z - sz);
  pier.add(box(1.8, 0.12, gangLen, mats.canopy, (sx + ax.x) / 2, WATER_Y + 1.02, (sz + ax.z) / 2, gangYaw));
  pier.add(box(0.06, 0.55, gangLen, mats.steel, (sx + ax.x) / 2 + 0.85, WATER_Y + 1.38, (sz + ax.z) / 2, gangYaw));
  pier.add(box(0.06, 0.55, gangLen, mats.steel, (sx + ax.x) / 2 - 0.85, WATER_Y + 1.38, (sz + ax.z) / 2, gangYaw));
  for (let i = 0; i < 4; i++) {
    const t = (i / 3 - 0.5) * gangLen * 0.7;
    addBollard(
      pier,
      mats,
      (sx + ax.x) / 2 + Math.cos(gangYaw) * 0.95 + Math.sin(gangYaw) * t,
      WATER_Y + 1.08,
      (sz + ax.z) / 2 - Math.sin(gangYaw) * 0.95 + Math.cos(gangYaw) * t
    );
  }

  const deckW = Math.max(ax.wid, 5.2);
  const deckL = Math.max(ax.len, 14);
  pier.add(box(deckW, 0.2, deckL, mats.floatDeck, ax.x, WATER_Y + 0.48, ax.z, ax.yaw));
  pier.add(box(deckW * 0.78, 0.08, deckL * 0.58, mats.pierBlue, ax.x, WATER_Y + 2.08, ax.z, ax.yaw));
  pier.add(box(deckW * 0.72, 0.1, deckL * 0.55, mats.canopy, ax.x, WATER_Y + 2.18, ax.z, ax.yaw));
  const railL = box(0.06, 0.62, deckL - 0.3, mats.steel, 0, 0, 0, ax.yaw);
  railL.position.set(ax.x + Math.cos(ax.yaw) * (deckW * 0.48), WATER_Y + 0.86, ax.z - Math.sin(ax.yaw) * (deckW * 0.48));
  pier.add(railL);
  const railR = railL.clone();
  railR.position.set(ax.x - Math.cos(ax.yaw) * (deckW * 0.48), WATER_Y + 0.86, ax.z + Math.sin(ax.yaw) * (deckW * 0.48));
  pier.add(railR);
  pier.add(box(3.2, 0.1, 3.6, mats.canopy, lx + 1.6, PROMENADE_Y + 2.4, lz, 0.1));
  group.add(pier);
  return pier;
}

function makeKaito(mats, name) {
  const boat = new THREE.Group();
  boat.name = name;
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.72, 9.6), mats.hull);
  hull.position.y = 0.08;
  hull.castShadow = true;
  boat.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.42, 2.7, 5), mats.hull);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0, 0.1, 5.85);
  boat.add(bow);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.16, 9.1), mats.hullStripe);
  stripe.position.y = 0.22;
  boat.add(stripe);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.22, 4.1), mats.cabin);
  cabin.position.set(0, 1.08, -0.35);
  cabin.castShadow = true;
  boat.add(cabin);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.44, 3.15), mats.window);
  glass.position.set(0, 1.22, -0.18);
  boat.add(glass);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.1, 4.2), mats.pierBlue);
  roof.position.set(0, 1.74, -0.35);
  boat.add(roof);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.05, 8.6), mats.steel);
  rail.position.y = 0.5;
  boat.add(rail);
  boat.userData.bob = hash2(name.length, 3.1) * Math.PI * 2;
  boat.userData.draft = 0.1;
  boat.scale.setScalar(1.28);
  return boat;
}

function makeSailboat(mats, name) {
  const boat = new THREE.Group();
  boat.name = name;
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.42, 5.4), mats.hull);
  hull.position.y = 0.08;
  hull.castShadow = true;
  boat.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.78, 1.55, 4), mats.hull);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0, 0.08, 3.25);
  boat.add(bow);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 5.8, 6), mats.mast);
  mast.position.set(0, 2.95, 0.12);
  boat.add(mast);
  const sail = new THREE.Mesh(new THREE.ConeGeometry(1.55, 4.4, 3), mats.sail);
  sail.position.set(0.18, 2.75, 0.02);
  sail.rotation.z = 0.08;
  boat.add(sail);
  boat.userData.bob = hash2(name.length + 2, 1.7) * Math.PI * 2;
  boat.userData.draft = 0.05;
  boat.scale.setScalar(1.35);
  return boat;
}

function addFerries(group, mats, pierRing) {
  const ax = ringAxes(pierRing);
  const fleet = new THREE.Group();
  fleet.name = 'ma-liu-shui-kaito-ferries';
  const kaito = makeKaito(mats, 'kaito-moored-pier');
  const berth = Math.max(ax.wid, 5.4) * 0.5 + 5.8;
  const [kx, kz] = pierLocal(ax, berth, 0.6);
  kaito.position.set(kx, WATER_Y + 0.1, kz);
  kaito.rotation.y = ax.yaw;
  kaito.userData.base = [kx, kz, kaito.rotation.y];
  kaito.userData.speed = 0;
  fleet.add(kaito);

  const sailSpecs = [
    { name: 'sailboat-harbour-a', east: 1188, south: 1188, yaw: 0.55 },
    { name: 'sailboat-harbour-b', east: 1264, south: 1328, yaw: -0.35 },
    { name: 'sailboat-harbour-c', east: 1348, south: 1588, yaw: 0.95 },
    { name: 'sailboat-harbour-d', east: 1420, south: 1868, yaw: -0.7 },
    { name: 'sailboat-harbour-e', east: 1288, south: 2088, yaw: 0.28 },
  ];
  const boats = [kaito];
  sailSpecs.forEach((spec) => {
    const boat = makeSailboat(mats, spec.name);
    const [x, z] = surveyToScene(spec.east, spec.south);
    boat.position.set(x, WATER_Y + 0.04, z);
    boat.rotation.y = spec.yaw;
    boat.userData.base = [x, z, spec.yaw];
    boat.userData.speed = 0.012;
    fleet.add(boat);
    boats.push(boat);
  });
  // A Group has no geometry and never receives onBeforeRender callbacks.
  let t = 0;
  group.userData.boats = boats;
  group.userData.update = dt => {
    t += dt;
    mats.water.uniforms.tide.value = mats.ocean.uniforms.tide.value = t % (2 * Math.PI);
    boats.forEach((boat) => {
      const bob = Math.sin(t * 1.15 + boat.userData.bob) * 0.028;
      boat.position.y = WATER_Y + (boat.userData.draft || 0.05) + bob;
      boat.rotation.z = Math.sin(t * 0.9 + boat.userData.bob) * 0.018;
      if (boat.userData.speed) {
        const [bx, bz, yaw] = boat.userData.base;
        const drift = Math.sin(t * boat.userData.speed * 8) * 4.2;
        boat.position.x = bx + Math.sin(yaw) * drift;
        boat.position.z = bz + Math.cos(yaw) * drift;
      }
    });
  };
  group.add(fleet);
}

function addShoreFoam(group, mats, toe) {
  const geo = new THREE.SphereGeometry(0.28, 6, 5);
  const mesh = new THREE.InstancedMesh(geo, mats.foam, toe.length * 2);
  const dummy = new THREE.Object3D();
  let n = 0;
  toe.forEach((p, i) => {
    if (i % 2) return;
    const f = frameAt(toe, i);
    for (let k = 0; k < 2; k++) {
      const sea = 1.15 + k * 0.55 + hash2(p[0], p[1] + k) * 0.22;
      dummy.position.set(p[0] + f.sx * sea, WATER_Y + 0.16, p[1] + f.sz * sea);
      dummy.rotation.set(0, hash2(i, k) * 3, 0);
      const s = 0.95 + hash2(p[1], k) * 0.85;
      dummy.scale.set(s * 2.1, 0.28, s * 1.35);
      dummy.updateMatrix();
      mesh.setMatrixAt(n++, dummy.matrix);
    }
  });
  mesh.count = n;
  mesh.name = 'coast-sea-foam';
  mesh.renderOrder = 3;
  group.add(mesh);
}

function addLandingSteps(group, mats, east, south, name) {
  const g = new THREE.Group();
  g.name = name;
  const [x, z] = surveyToScene(east, south);
  for (let i = 0; i < 6; i++) {
    g.add(box(2.4, 0.12, 0.55, mats.concrete, x + 1.1 + i * 0.42, PROMENADE_Y - 0.08 - i * 0.16, z));
  }
  const slip = box(2.6, 0.1, 5.4, mats.granite, x + 3.6, WATER_Y + 0.08, z);
  slip.rotation.z = -0.18;
  g.add(slip);
  group.add(g);
}

function addRailingsAndLamps(group, mats, crest) {
  const postGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.78, 6);
  const railGeo = new THREE.BoxGeometry(0.045, 0.045, 1);
  const lampPole = new THREE.CylinderGeometry(0.06, 0.07, 2.45, 8);
  const lampHead = new THREE.CylinderGeometry(0.38, 0.38, 0.06, 16);
  const posts = [];
  const lamps = [];
  for (let i = 0; i < crest.length; i += 2) {
    posts.push(crest[i]);
    if (i % 6 === 0) lamps.push({ p: crest[i], i });
  }
  const postMesh = new THREE.InstancedMesh(postGeo, mats.rail, posts.length);
  const dummy = new THREE.Object3D();
  posts.forEach((p, i) => {
    dummy.position.set(p[0], SEAWALL_TOP + 0.38, p[1]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postMesh.setMatrixAt(i, dummy.matrix);
  });
  postMesh.castShadow = true;
  postMesh.name = 'coast-rail-posts';
  group.add(postMesh);

  for (let i = 0; i < crest.length - 2; i += 2) {
    const a = crest[i];
    const b = crest[i + 2] || crest[crest.length - 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.2 || len > 8) continue;
    const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    for (const y of [SEAWALL_TOP + 0.28, SEAWALL_TOP + 0.62]) {
      const rail = new THREE.Mesh(railGeo, mats.rail);
      rail.scale.set(1, 1, len);
      rail.rotation.y = yaw;
      rail.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2);
      group.add(rail);
    }
  }

  lamps.forEach(({ p }) => {
    const pole = new THREE.Mesh(lampPole, mats.lamp);
    pole.position.set(p[0] - 0.55, PROMENADE_Y + 1.18, p[1]);
    pole.castShadow = true;
    group.add(pole);
    const head = new THREE.Mesh(lampHead, mats.lampHead);
    head.position.set(p[0] - 0.55, PROMENADE_Y + 2.38, p[1]);
    group.add(head);
  });
}

function scienceParkEdgeWeight(z) {
  return 1 - smoothstep(-880, -780, z);
}

function addRiprap(group, mats, toe) {
  const geo = new THREE.DodecahedronGeometry(0.62, 0);
  const placeRock = instanceRuns(THREE, group, geo, mats.granite,
    'coast-riprap', toe.length * 4, 384, { castShadow: true, receiveShadow: true });
  const dummy = new THREE.Object3D();
  let n = 0;
  toe.forEach((p, i) => {
    const f = frameAt(toe, i);
    for (let k = 0; k < 4; k++) {
      const along = (k - 1.5) * 0.34;
      const sea = 0.2 + k * 0.38 + hash2(p[0], p[1] + k) * 0.28;
      dummy.position.set(
        p[0] + f.tx * along + f.sx * sea,
        WATER_Y + 0.12 + hash2(p[1], k) * 0.22 - 1.5 * scienceParkEdgeWeight(p[1]),
        p[1] + f.tz * along + f.sz * sea
      );
      dummy.rotation.set(hash2(i, k) * 2, hash2(k, i) * 3, hash2(p[0], k) * 2);
      const s = 0.85 + hash2(p[0] + k, p[1]) * 0.85;
      dummy.scale.set(s, s * 0.72, s);
      dummy.updateMatrix();
      placeRock(n++, dummy.matrix);
    }
  });
}

function shoreXAtZ(shoreByZ, z) {
  if (z <= shoreByZ[0][1]) return shoreByZ[0][0];
  const last = shoreByZ[shoreByZ.length - 1];
  if (z >= last[1]) return last[0];
  let lo = 0;
  let hi = shoreByZ.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (shoreByZ[mid][1] < z) lo = mid;
    else hi = mid;
  }
  const a = shoreByZ[lo];
  const b = shoreByZ[hi];
  const t = (z - a[1]) / ((b[1] - a[1]) || 1e-9);
  return lerp(a[0], b[0], t);
}

function waterColorAt(shoreDist, horizonT, wave, target) {
  const shallow = 1 - smoothstep(SHALLOW_INNER, SHALLOW_OUTER, shoreDist);
  const deep = smoothstep(48, 220, shoreDist);
  target.copy(WATER_MID).lerp(WATER_DEEP, deep * 0.78);
  target.lerp(WATER_SHALLOW, shallow);
  target.offsetHSL(0, 0, (wave - 0.5) * 0.028);
  // Keep Tolo Harbour cerulean; FogExp2 carries the distant sea into haze so
  // the inner-water rim never prints a hard disk against paler ocean.
  const haze = smoothstep(0.64, 1.0, horizonT);
  target.lerp(WATER_HORIZON, haze * 0.16);
  target.lerp(WATER_FOG, haze * 0.34);
  return target;
}

function harbourFadeAlpha(radius) {
  return 1 - smoothstep(HARBOUR_FADE_INNER, HARBOUR_WATER_R, radius);
}

function oceanColorAt(radius, wave, target) {
  target.copy(WATER_MID).lerp(WATER_DEEP, 0.62);
  target.offsetHSL(0, 0, (wave - 0.5) * 0.012);
  const haze = smoothstep(2200, 9800, radius);
  target.lerp(WATER_HORIZON, haze * 0.28);
  target.lerp(WATER_FOG, haze * 0.58);
  return target;
}

function oceanRadius(x, z) {
  // Retain the original southern extent while covering Tai Po and
  // the islands with the same detailed water mesh and near-shore tint.
  const north = smoothstep(1120, 2120, -z);
  return Math.hypot((x - OCEAN_CX) * (1 - .29 * north), (z - OCEAN_CZ) * (1 - .19 * north));
}

function westCoastXAtZ(shoreByZ, z) {
  const zNorth = shoreByZ[0][1];
  const zSouth = shoreByZ[shoreByZ.length - 1][1];
  if (z >= zNorth && z <= zSouth) return shoreXAtZ(shoreByZ, z);
  if (z < zNorth) {
    const x0 = shoreByZ[0][0];
    const wobble = Math.sin(z * 0.011) * 38 + Math.sin(z * 0.027 + 1.7) * 16;
    // North of the campus the shore doubles back at the Lam Tsuen
    // estuary. Extend the water under the surveyed land and islands.
    return z < -1210 ? -2590 : x0 - (zNorth - z) * .42 + wobble;
  }
  const x1 = shoreByZ[shoreByZ.length - 1][0];
  const wobble = Math.sin(z * 0.01) * 34 + Math.sin(z * 0.024 - 0.8) * 14;
  return x1 - Math.min(2800, (z - zSouth) * 0.46) + wobble;
}

function buildUnifiedWater(shoreScene, farShores) {
  const shoreByZ = shoreScene.map((p) => p.slice()).sort((a, b) => a[1] - b[1]);
  // The Lam Tsuen River continues upstream past Kwong Fuk Bridge to
  // survey east -4654. Extend only those rows under the mapped channel,
  // keeping the existing 12-unit grid alignment elsewhere.
  const minX = -2944;
  const maxX = 6400;
  const minZ = -5200;
  const maxZ = 4200;
  const step = 12;
  const cols = Math.ceil((maxX - minX) / step) + 1;
  const rows = Math.ceil((maxZ - minZ) / step) + 1;
  const positions = [];
  const colors = [];
  const indexOf = new Int32Array(cols * rows).fill(-1);
  const tint = new THREE.Color();
  // The shallow-water tint and wave damping are constant beyond 220
  // scene units. Limit distance checks to nearby sections, especially
  // now that the northern shoreline is part of the water mesh.
  const shoreLines = [];
  for (const line of [shoreScene, ...farShores]) {
    for (let i = 0; i < line.length - 1; i += 24) {
      const points = line.slice(i, i + 25);
      const xs = points.map((p) => p[0]);
      const zs = points.map((p) => p[1]);
      shoreLines.push({ points, left: Math.min(...xs) - 220, right: Math.max(...xs) + 220,
        top: Math.min(...zs) - 220, bottom: Math.max(...zs) + 220 });
    }
  }
  const zNorth = shoreByZ[0][1];
  const zSouth = shoreByZ[shoreByZ.length - 1][1];

  const pakSouth = surveyToScene(0, 950)[1];
  const upstreamNorth = surveyToScene(0, -1682)[1] - 2 * step;
  const upstreamSouth = surveyToScene(0, -1522)[1] + 2 * step;
  for (let j = 0; j < rows; j++) {
    const z = minZ + j * step;
    const northBank = z >= zNorth - step && z <= pakSouth;
    const coastX = z >= upstreamNorth && z <= upstreamSouth ? minX : westCoastXAtZ(shoreByZ, z);
    // All vertices in a row use the same shoreline and tint bounds.
    const followCoast = !northBank && z >= zNorth && z <= zSouth;
    const firstX = minX + Math.ceil((coastX - 24 - minX) / step) * step;
    const offset = coastX - 2.4 - firstX;
    const nearby = shoreLines.filter((line) => z >= line.top && z <= line.bottom);
    // On the diagonal north bank, the wall moves more than a grid cell
    // between rows. Cover the westernmost point of both adjoining strips
    // on each row so there is always a complete cell under the seawall.
    let west = Infinity;
    if (northBank) {
      west = Math.min(shoreXAtZ(shoreByZ, z - step), shoreXAtZ(shoreByZ, z + step));
      for (const [sx, sz] of shoreByZ) if (Math.abs(sz - z) <= step) west = Math.min(west, sx);
    }
    for (let i = 0; i < cols; i++) {
      let x = minX + i * step;
      const id = j * cols + i;
      if (northBank ? x < west - step - 2.4 : x < coastX - 24) continue;
      if (oceanRadius(x, z) > HARBOUR_WATER_R) continue;
      // Align the first grid column with the west coast without collapsing
      // neighbouring vertices onto the same point or folding adjacent rows.
      if (followCoast) {
        x += offset * (1 - smoothstep(0, step * 5, x - firstX));
      }
      let shoreDist = Infinity;
      for (const line of nearby) {
        if (x >= line.left && x <= line.right) shoreDist = Math.min(shoreDist, distToPolyline(x, z, line.points));
      }
      const radius = oceanRadius(x, z);
      const horizonT = clamp((radius - 2400) / 10800, 0, 1);
      // Vary the swell phase across the open harbour so the two
      // short waves don't form a tiled diamond grid from high up.
      const wave = 0.5 +
        0.17 * Math.sin(x * 0.085 + z * 0.047 + 2 * Math.sin(z * 0.014)) *
          Math.cos(x * 0.031 - z * 0.062) +
        0.12 * Math.sin(x * 0.19 - z * 0.14) +
        0.09 * Math.cos(x * 0.015 + z * 0.024);
      // Keep the waterline level beneath the bank ribbons. Preserve the
      // colour variation without letting individual wave peaks pierce land.
      const y = WATER_Y + (wave - 0.5) * 0.045 * smoothstep(16, 48, shoreDist);
      indexOf[id] = positions.length / 3;
      positions.push(x, y, z);
      waterColorAt(shoreDist, horizonT, wave, tint);
      tintToloShoal(x,z,tint);
      colors.push(tint.r, tint.g, tint.b, harbourFadeAlpha(radius));
    }
  }

  // A grid cell contributes at most two triangles. Keep the index data
  // in WebGL format and avoid expanding it into a JavaScript number array.
  const idx = new Uint32Array((rows - 1) * (cols - 1) * 6);
  const bands = [];
  let count = 0;
  function triangle(a, b, c) {
    idx[count++] = a;
    idx[count++] = b;
    idx[count++] = c;
  }
  for (let j = 0; j < rows - 1; j++) {
    const start = count;
    for (let i = 0; i < cols - 1; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      const ia = indexOf[a];
      const ib = indexOf[b];
      const ic = indexOf[c];
      const id = indexOf[d];
      if (ia >= 0 && ib >= 0 && ic >= 0) triangle(ia, ic, ib);
      if (ib >= 0 && id >= 0 && ic >= 0) triangle(ib, ic, id);
      // Complete three-corner boundary cells even when the missing corner
      // lies on the usual diagonal. All triangles retain upward winding.
      if (ib < 0 && ia >= 0 && ic >= 0 && id >= 0) triangle(ia, ic, id);
      if (ic < 0 && ia >= 0 && ib >= 0 && id >= 0) triangle(ia, id, ib);
    }
    if (count > start) {
      // Rows are monotone in x. Include the leading edge of both rows
      // and the entire eastern extent, with room for the wave crests.
      const z = minZ + j * step;
      const left = Math.min(positions[idx[start] * 3], positions[idx[start + 1] * 3],
        positions[idx[start + 2] * 3]);
      bands.push({ start, end: count, box: new THREE.Box3(
        new THREE.Vector3(left - step * 2, WATER_Y - 1, z - 1),
        new THREE.Vector3(maxX + step, WATER_Y + 1, z + step + 1)) });
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  geo.setIndex(new THREE.BufferAttribute(idx.slice(0, count), 1));
  // The harbour shader uses vertex colour and position only.
  return { geo, bands };
}

// Clip the ordered water strips as one contiguous draw. Camera motion
// only changes two offsets. Transparency order and shared edges stay intact.
function clipWaterRows(mesh, bands) {
  const horizon = mesh.onBeforeRender;
  const frustum = new THREE.Frustum();
  const projection = new THREE.Matrix4();
  mesh.onBeforeRender = (renderer, scene, camera) => {
    horizon(renderer, scene, camera);
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    frustum.setFromProjectionMatrix(projection);
    let start = -1, end = 0;
    for (const band of bands) {
      if (!frustum.intersectsBox(band.box)) continue;
      if (start < 0) start = band.start;
      end = band.end;
    }
    mesh.geometry.setDrawRange(Math.max(0, start), start < 0 ? 0 : end - start);
  };
}

function oceanVertexOnLand(x, z, shoreByZ) {
  return x < westCoastXAtZ(shoreByZ, z) - 2.4;
}

function buildHorizonOcean(shoreScene, farShores) {
  const shoreByZ = shoreScene.map((p) => p.slice()).sort((a, b) => a[1] - b[1]);
  const rings = 96;
  const segs = 256;
  const positions = [];
  const colors = [];
  const land = [];
  const indexOf = [];
  const tint = new THREE.Color();

  for (let j = 0; j <= rings; j++) {
    const t = j / rings;
    // Bias rings toward the near harbour so the filled sea stays continuous
    // under the detailed water disc and out to the fogged horizon.
    const radius = lerp(HORIZON_OCEAN_INNER, HORIZON_OCEAN_OUTER, t * t * 0.38 + t * 0.62);
    const row = [];
    for (let i = 0; i <= segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      let x = OCEAN_CX + Math.cos(ang) * radius;
      const z = OCEAN_CZ + Math.sin(ang) * radius;
      const coastX = westCoastXAtZ(shoreByZ, z);
      let onLand = 0;
      if (x < coastX - 2.4) {
        if (coastX - x < 220) x = coastX - 1.1;
        else onLand = 1;
      }
      const wave =
        0.5 +
        0.5 * Math.sin(x * 0.045 + z * 0.027) * Math.cos(x * 0.018 - z * 0.033);
      // Separate the two depth surfaces throughout the detailed harbour,
      // returning to the original ocean elevation beyond its fade annulus.
      const clearance = lerp(0.32, 0.04, smoothstep(HARBOUR_FADE_INNER, HARBOUR_WATER_R, oceanRadius(x, z)));
      const y = WATER_Y - clearance + (wave - 0.5) * 0.018;
      row.push(positions.length / 3);
      positions.push(x, y, z);
      oceanColorAt(radius, wave, tint);
      colors.push(tint.r, tint.g, tint.b, 1);
      land.push(onLand);
    }
    indexOf.push(row);
  }

  const idx = [];
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < segs; i++) {
      const ia = indexOf[j][i];
      const ib = indexOf[j][i + 1];
      const ic = indexOf[j + 1][i];
      const id = indexOf[j + 1][i + 1];
      // Keep the polar sea on the harbour side of the west coast so inland
      // never floods and distant hills stay silhouetted against sky haze.
      if (land[ia] && land[ib] && land[ic] && land[id]) continue;
      // Polar winding must face +Y so aerial cameras see the ocean, not a culled underside.
      if (!(land[ia] || land[ib] || land[ic])) idx.push(ia, ib, ic);
      if (!(land[ib] || land[id] || land[ic])) idx.push(ib, id, ic);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function landwardHeight(x, z, coastX) {
  const inland = Math.max(0, coastX - x);
  const n = hash2(x * 0.011, z * 0.013);
  const n2 = hash2(x * 0.029 + 2.1, z * 0.027 - 1.4);
  const ridge = Math.sin(x * 0.0034 + z * 0.0021) * 0.5 + 0.5;
  const roll = Math.sin(x * 0.0017 - z * 0.0013) * 0.5 + 0.5;
  // Keep the inland carpet low so Tai Po, Needle Hill, and Lion Rock still
  // silhouette above it instead of reading as pale sliced slabs.
  let y = 0.72 + Math.min(4.8, inland * 0.0034) + n * 1.35 + n2 * 0.7 + ridge * 1.05 + roll * 0.62;
  const dist = Math.hypot(x - OCEAN_CX, z - OCEAN_CZ);
  y = lerp(y, 0.08, smoothstep(5600, 11800, dist));
  // Keep the coastal lip below harbour water so the grid edge never sawtooths into the sea.
  y = lerp(WATER_Y - 0.18, y, smoothstep(22, 190, inland));
  return y;
}

function buildLandwardShelf(shoreScene) {
  const shoreByZ = shoreScene.map((p) => p.slice()).sort((a, b) => a[1] - b[1]);
  // Retain the original 40-unit grid throughout the campus and near
  // shoreline. Thin only the distant, hazy backdrop, keeping whole rows
  // and columns so the transition cannot leave cracks or T-junctions.
  function axis(min, max) {
    const points = [];
    for (let t = min; t <= max; t += 40) {
      const d = Math.abs(t);
      const stride = d <= 2000 ? 40 : d <= 4000 ? 80 : d <= 6400 ? 160 : 320;
      if (t === min || t === max || t % stride === 0) points.push(t);
    }
    return points;
  }
  const xs = axis(-12400, 1600);
  const zs = axis(-12400, 12400);
  const cols = xs.length;
  const rows = zs.length;
  const positions = [];
  const colors = [];
  const indexOf = new Int32Array(cols * rows).fill(-1);
  const near = new THREE.Color(0x314f2c);
  const mid = new THREE.Color(0x4d6a42);
  const haze = new THREE.Color(0xb7c6c0);
  const tmp = new THREE.Color();

  for (let j = 0; j < rows; j++) {
    const z = zs[j];
    const coastX = westCoastXAtZ(shoreByZ, z);
    for (let i = 0; i < cols; i++) {
      let x = xs[i];
      const inCampus = x > -620 && x < 340 && z > -896 && z < 220;
      // The north bank terrain takes over beyond the campus.
      if (inCampus || x > coastX - 4 || (z < -1000 && x > -3100)) continue;
      if (x > coastX - 36) x = coastX - 6;
      const dist = Math.hypot(x - OCEAN_CX, z - OCEAN_CZ);
      const fade = smoothstep(1200, 4200, dist);
      tmp.copy(near).lerp(mid, smoothstep(600, 2200, dist)).lerp(haze, Math.min(1, fade * 1.35));
      tmp.offsetHSL(0, 0, (hash2(x * 0.02, z * 0.02) - 0.5) * 0.03);
      indexOf[j * cols + i] = positions.length / 3;
      positions.push(x, landwardHeight(x, z, coastX), z);
      colors.push(tmp.r, tmp.g, tmp.b);
    }
  }

  const idx = [];
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      const ia = indexOf[a];
      const ib = indexOf[b];
      const ic = indexOf[c];
      const id = indexOf[d];
      if (ia >= 0 && ib >= 0 && ic >= 0) idx.push(ia, ic, ib);
      if (ib >= 0 && id >= 0 && ic >= 0) idx.push(ib, ic, id);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function massifHeight(east, south, peaks) {
  let h = 0;
  for (const p of peaks) {
    const de = (east - p.e) / p.rx;
    const ds = (south - p.s) / p.rz;
    const r2 = de * de + ds * ds;
    const g = Math.exp(-r2 * 0.92);
    const dome = Math.pow(Math.max(0, 1 - Math.min(1, r2) * 0.55), 1.35);
    const shape = g * 0.62 + dome * 0.38;
    h = Math.max(h, p.base + (p.h - p.base) * shape);
    if (p.saddle) {
      const se = (east - p.saddle.e) / p.saddle.rx;
      const ss = (south - p.saddle.s) / p.saddle.rz;
      const sg = Math.exp(-(se * se + ss * ss) * 0.85);
      h = Math.max(h, lerp(p.base, p.saddle.h, sg));
    }
  }
  return h;
}

function buildMassif(peaks, bounds, step, palette, clip) {
  const { e0, e1, s0, s1 } = bounds;
  const cols = Math.ceil((e1 - e0) / step) + 1;
  const rows = Math.ceil((s1 - s0) / step) + 1;
  const pos = [];
  const col = [];
  const idx = [];
  const near = new THREE.Color(palette.near);
  const peak = new THREE.Color(palette.peak);
  const haze = new THREE.Color(palette.haze);
  const valley = new THREE.Color(palette.valley || palette.near);
  const tmp = new THREE.Color();
  const heights = [];
  const minH = palette.minH ?? 0.2;
  const centerE = (e0 + e1) * 0.5;
  const centerS = (s0 + s1) * 0.5;
  const radiusE = Math.max(1, (e1 - e0) * 0.5);
  const radiusS = Math.max(1, (s1 - s0) * 0.5);

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const east = e0 + i * step;
      const south = s0 + j * step;
      let hM = massifHeight(east, south, peaks);
      const n =
        (hash2(east * 0.035, south * 0.035) - 0.5) * 9 +
        (hash2(east * 0.09, south * 0.07) - 0.5) * 3.5;
      hM = Math.max(0, hM + (hM > 18 ? n : 0));
      // An elliptical, gently irregular toe avoids the four planar faces
      // produced by independently fading the rectangular grid boundaries.
      const u = (east - centerE) / radiusE;
      const v = (south - centerS) / radiusS;
      const angle = Math.atan2(v, u);
      const contour = 0.945
        + 0.026 * Math.sin(angle * 3 + 0.65)
        + 0.017 * Math.sin(angle * 5 - 1.15)
        + 0.009 * Math.cos(angle * 7 + 0.4);
      const radial = Math.hypot(u, v) / contour;
      const fade = 1 - smoothstep(0.60, 1, radial);
      const coastFade = clip ? clamp(clip(east, south), 0, 1) : 1;
      const envelope = fade * coastFade;
      hM *= envelope;
      heights.push(hM);
      const [x, z] = surveyToScene(east, south);
      // Sink the terminal rings beneath the shelf and harbour rather than
      // cutting the mountain mesh off at a visible positive elevation.
      const toeDepth = lerp(1.65, 0.42, smoothstep(0, 0.32, envelope));
      const y = WATER_Y - toeDepth + hM * SCALE * 0.56;
      pos.push(x, y, z);
      const t = clamp(hM / 640, 0, 1);
      tmp.copy(valley).lerp(near, smoothstep(0.04, 0.28, t)).lerp(peak, smoothstep(0.28, 0.78, t));
      tmp.lerp(haze, palette.hazeAmt + smoothstep(0.55, 1, t) * 0.08);
      col.push(tmp.r, tmp.g, tmp.b);
    }
  }

  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      // Retain the submerged transition cells. The former 14–22 m
      // threshold exposed an elevated cut edge around several massifs.
      if (Math.max(heights[a], heights[b], heights[c], heights[d]) < Math.min(minH, 0.025)) continue;
      idx.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// Keep the complete north bank. The wall, sea and distant shelf must
// all include the observations west of the Science Park podium.
function westShore(data, southLimit) {
  return stripPierJut(data.cuhkShore || []).filter((p) => p[1] <= southLimit);
}

function harbourFacingWestShore(data, relief) {
  const coast=westShore(data,3020);
  // Continue through the surveyed Shing Mun channel beside Fo Tan. Keep
  // the promenade endpoint on the original campus coastline.
  if (relief) {
    let south=coast[0][1];
    for(const pt of data.southShore.slice(0,-1).reverse()) {
      if(pt[1]<=south) break;
      coast.unshift(pt);
      south=pt[1];
    }
  }
  return chaikin(densify(coast,10),1);
}

// A single district can stretch for kilometres along the shore. Its
// bounding sphere reaches the station even when the whole district lies
// below the camera's field of view. Test the much flatter survey boxes
// before submitting the waterfront meshes, including all plant instances.
function shorelineCulling(group) {
  const layers = [];
  for (const name of ['ma-on-shan-waterfront', 'tolo-north-bank', 'kau-to-and-fo-tan', 'kau-to-le-cap']) {
    const district = group.getObjectByName(name);
    if (!district) continue;
    district.updateWorldMatrix(true, true);
    for (const mesh of district.children) {
      // Snapshot only fixed, shadowless scenery. The trains are added later.
      if (!mesh.isMesh || !mesh.userData.noCast || !mesh.visible || mesh.castShadow) continue;
      const bounds = new THREE.Box3().setFromObject(mesh).expandByScalar(.01);
      layers.push({ mesh, bounds });
    }
  }
  const frustum = new THREE.Frustum(), projection = new THREE.Matrix4();
  const floor = Math.min(...layers.map(({ bounds }) => bounds.min.y));
  const footprint = new THREE.Box3(), ray = new THREE.Vector3();
  return camera => {
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projection);
    // The horizon extends the far plane during rendering. Only reject
    // objects outside a side plane, never on the temporary far distance.
    frustum.planes[4].constant = Infinity;

    // When all four corners look down, bound the viewing pyramid at the
    // lowest point of either shore. This also rejects a long, diagonal
    // district that straddles several planes but misses the view entirely.
    const eye = camera.position;
    footprint.set(eye, eye);
    let downward = eye.y > floor;
    for (let i = 0; i < 4 && downward; i++) {
      ray.set(i & 1 ? 1 : -1, i & 2 ? 1 : -1, 0).unproject(camera).sub(eye);
      downward = ray.y < 0;
      if (downward) footprint.expandByPoint(ray.multiplyScalar((floor - eye.y) / ray.y).add(eye));
    }
    // Only small fixtures opt into a distance limit. Include altitude
    // so a steep orbit keeps the detail below the camera in view.
    const altitude = Math.max(0, eye.y - 120);
    for (const { mesh, bounds } of layers) {
      const range = mesh.userData.detailRange;
      mesh.visible = (!downward || footprint.intersectsBox(bounds)) && frustum.intersectsBox(bounds)
        && (!range || bounds.distanceToPoint(eye) <= range + altitude);
    }
  };
}

export function emptyDistrict() {
  return { group: new THREE.Group(), mats: makeMaterials() };
}

// Build the requested bank first and attach it once when its neighbours
// are ready. Ma On Shan must precede Tai Po's shared walk index.
// Harbour builders stay off the campus module graph until districts stream.
export async function* prepareDistrict(data, { district, eastOnly } = {}) {
  if (!district) district = emptyDistrict();
  if (!district.farEast) {
    const { maOnShanSteps } = await import('./ma-on-shan.js');
    district.farEast = yield* maOnShanSteps(district.group, data, surveyToScene, SCALE, district.mats.hillNear);
  }
  if (!eastOnly && !district.banks) {
    const { northHarbourSteps } = await import('./tolo-harbour.js');
    district.banks = yield* northHarbourSteps(district.group, surveyToScene, SCALE);
  }
  return district;
}

function addHorizon({ group, mats, farEast, banks }, relief) {
  // The southern hills and villas attach after the two shore districts.
  // Collect all their bounds once, on the first full map frame.
  let cull;
  group.userData.resetShoreCull = () => { cull = undefined; };
  group.userData.cullShore = camera => (cull ??= shorelineCulling(group))(camera);

  if (!relief) {
    const shaTin = buildMassif(
      [
        { e: 420, s: 3680, h: 180, base: 16, rx: 620, rz: 340 },
        { e: 980, s: 3920, h: 220, base: 18, rx: 560, rz: 360 },
        { e: -80, s: 3540, h: 140, base: 12, rx: 420, rz: 280 },
      ],
      { e0: -480, e1: 1580, s0: 3220, s1: 4380 },
      36,
      { near: 0x4e6a60, valley: 0x456056, peak: 0x748890, haze: 0x849aa2, hazeAmt: 0.18, minH: 16 }
    );
    keepHorizonVisible(addMesh(group, shaTin, mats.hillFar, 'sha-tin-fo-tan-horizon'));
  }

  const lionRock = buildMassif(
    [
      { e: -1680, s: 8680, h: 495, base: 42, rx: 520, rz: 380 },
      { e: -1280, s: 8920, h: 452, base: 36, rx: 460, rz: 340 },
      { e: -2080, s: 8440, h: 368, base: 30, rx: 420, rz: 320 },
      { e: -820, s: 8360, h: 318, base: 26, rx: 400, rz: 300 },
      { e: -240, s: 8120, h: 246, base: 22, rx: 480, rz: 280 },
      { e: 420, s: 7880, h: 188, base: 18, rx: 520, rz: 260 },
    ],
    { e0: -2860, e1: 980, s0: 7420, s1: 9680 },
    40,
    { near: 0x4a6870, valley: 0x415e66, peak: 0x769098, haze: 0x849aa4, hazeAmt: 0.22, minH: 20 }
  );
  keepHorizonVisible(addMesh(group, lionRock, mats.hillFar, 'lion-rock-sha-tin-ridge'));

  const westRidge = relief?.geometry ?? buildMassif(
    [
      { e: -980, s: 2140, h: 228, base: 22, rx: 420, rz: 520 },
      { e: -1420, s: 2680, h: 256, base: 20, rx: 460, rz: 480 },
      { e: -1760, s: 3320, h: 206, base: 18, rx: 400, rz: 420 },
      { e: -860, s: 1560, h: 176, base: 16, rx: 340, rz: 380 },
    ],
    { e0: -2360, e1: -420, s0: 1120, s1: 3920 },
    40,
    { near: 0x3f6248, valley: 0x35563e, peak: 0x6b8660, haze: 0x7d9488, hazeAmt: 0.12, minH: 20 }
  );
  keepHorizonVisible(addMesh(group, westRidge, mats.hillFar, 'needle-hill-west-ridge'));

  return { farEast, banks };
}

export function hideCrudeHarbour(campusRoot) {
  const roots = [];
  if (campusRoot) {
    roots.push(campusRoot);
    if (campusRoot.parent) roots.push(campusRoot.parent);
  }
  const seen = new Set();
  for (const root of roots) {
    if (!root || seen.has(root)) continue;
    seen.add(root);
    root.traverse((obj) => {
      if (!obj.isMesh || !obj.geometry) return;
      const name = obj.name || '';
      if (name === 'tolo-harbour' || name === 'tolo-shore' || name === 'science-park-harbour') {
        obj.visible = false;
        return;
      }
      const p = obj.geometry.parameters;
      if (obj.geometry.type === 'PlaneGeometry' && p) {
        const w = p.width;
        const h = p.height;
        if ((Math.abs(w - 240) < 0.1 && Math.abs(h - 520) < 0.1) || (Math.abs(w - 36) < 0.1 && Math.abs(h - 520) < 0.1)) {
          obj.visible = false;
        }
      }
    });
  }
}

function buildShoreSurvey(data) {
  return chaikin(densify(westShore(data, 2920), 7), 1);
}

function ensureNorthernHarbourExtent(geometry, targetZ) {
  const pos = geometry && geometry.getAttribute('position');
  if (!pos || !pos.count) return;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
  }
  if (minZ <= targetZ || maxZ - minZ < 1) return;
  // Extend the existing indexed surface rather than overlaying a differently
  // coloured plane. Keep all colour attributes and shared triangle edges.
  const anchor = Math.min(maxZ, minZ + Math.max(180, (maxZ - minZ) * 0.28));
  const factor = (anchor - targetZ) / (anchor - minZ);
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    if (z < anchor) pos.setZ(i, anchor - (anchor - z) * factor);
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}

function dropNamed(group, name) {
  const obj = group.getObjectByName(name);
  if (!obj) return;
  obj.parent.remove(obj);
  obj.geometry?.dispose();
}

function addHarbourWater(group, mats, data, district, relief, shore) {
  const westWaterShore = toSceneLine(harbourFacingWestShore(data, relief));
  const farShoreLines = [
    district.farEast,
    ...(district.banks || []),
  ].filter((l) => l && l.length).map((line) => densify(line, 18));
  const waterShore = westWaterShore.length > 2 ? westWaterShore : shore;
  const { geo: waterGeo, bands } = buildUnifiedWater(waterShore, farShoreLines);
  ensureNorthernHarbourExtent(waterGeo, -1220);
  const water = addMesh(group, waterGeo, mats.water, 'tolo-harbour-water');
  water.renderOrder = 2;
  keepHorizonVisible(water);
  clipWaterRows(water, bands);
  const horizonOcean = addMesh(
    group,
    buildHorizonOcean(waterShore, farShoreLines),
    mats.ocean,
    'tolo-horizon-ocean'
  );
  ensureNorthernHarbourExtent(horizonOcean.geometry, -1420);
  horizonOcean.renderOrder = 1;
  keepHorizonVisible(horizonOcean);
}

// Rebuild the shared harbour surface once distant banks supply their
// surveyed shorelines. Campus promenade, piers and ferries stay put.
export function refreshHarbourWater(data, district, relief) {
  const { group, mats } = district;
  dropNamed(group, 'tolo-harbour-water');
  dropNamed(group, 'tolo-horizon-ocean');
  addHarbourWater(group, mats, data, district, relief, group.userData.shore);
  group.userData.resetShoreCull?.();
}

export function createCampusCoastline(data, opts = {}) {
  const district = opts.district ?? emptyDistrict();
  const { group, mats } = district;
  group.name = 'cuhk-tolo-coastline';
  group.userData.district = district;
  const getGroundY = opts.getGroundY;

  hideCrudeHarbour(opts.campusRoot);

  const shoreSurvey = buildShoreSurvey(data);
  const shore = toSceneLine(shoreSurvey);
  // Publish the physical seawall before the environment's deferred rebuilds.
  group.userData.shore = shore;
  if (opts.campusRoot) opts.campusRoot.userData.toloShore = shore;
  const land = offsetLine(shore, 4.6, 'land');
  const crest = offsetLine(shore, 0.12, 'sea');
  const toe = offsetLine(shore, 1.35, 'sea');
  const riprap = offsetLine(shore, 3.4, 'sea');
  const promenadeOuter = offsetLine(shore, 0.04, 'land');

  const shelfY = (pt) => {
    if (!getGroundY) return PROMENADE_Y;
    const g = getGroundY(pt[0], pt[1]);
    if (!Number.isFinite(g)) return PROMENADE_Y;
    return Math.max(PROMENADE_Y, g + 0.05);
  };

  // Match the pale cycle-track edge at Science Park without recolouring
  // the promenade along the rest of the campus waterfront.
  const promenadeGeo = ribbonGeometry(land, promenadeOuter, shelfY, PROMENADE_Y);
  const promenadePos = promenadeGeo.getAttribute('position');
  const promenadeColors = new Float32Array(promenadePos.count * 3);
  const promenadeTint = new THREE.Color();
  for (let i = 0; i < promenadePos.count; i++) {
    promenadeTint.copy(mats.promenade.color).lerp(mats.coping.color, scienceParkEdgeWeight(promenadePos.getZ(i)));
    promenadeTint.toArray(promenadeColors, i * 3);
  }
  promenadeGeo.setAttribute('color', new THREE.BufferAttribute(promenadeColors, 3));
  const promenadeMat = mats.promenade.clone();
  promenadeMat.color.setHex(0xffffff);
  promenadeMat.vertexColors = true;
  addMesh(group, promenadeGeo, promenadeMat, 'coast-promenade');
  addMesh(group, ribbonGeometry(promenadeOuter, crest, PROMENADE_Y, SEAWALL_TOP), mats.coping, 'coast-coping');
  addMesh(group, wallGeometry(crest, SEAWALL_TOP, SEAWALL_BOT), mats.seawall, 'coast-seawall');
  const wallBack = offsetLine(shore, 0.55, 'land');
  addMesh(group, wallGeometry(wallBack, SEAWALL_TOP, WATER_Y + 0.02), mats.concrete, 'coast-seawall-face');
  addMesh(group, ribbonGeometry(toe, riprap, SEAWALL_BOT + 0.22, WATER_Y - 0.12), mats.granite, 'coast-riprap-apron');
  addRiprap(group, mats, toe);
  addShoreFoam(group, mats, toe);
  addRailingsAndLamps(group, mats, crest);

  addHorizon(district, opts.relief);
  const westWaterShore = toSceneLine(harbourFacingWestShore(data, opts.relief));
  const landShelf = addMesh(
    group,
    buildLandwardShelf(westWaterShore.length > 2 ? westWaterShore : shore),
    mats.landShelf,
    'tolo-landward-shelf'
  );
  keepHorizonVisible(landShelf);
  landShelf.renderOrder = 0;
  addHarbourWater(group, mats, data, district, opts.relief, shore);

  addCoveredPier(group, mats, data.piers.maLiuShuiFerryPier, 'ma-liu-shui-ferry-pier');
  addNewPier(group, mats, data.piers.maLiuShuiNewFerryPier, data.piers.landingNo1);
  addFerries(group, mats, data.piers.maLiuShuiFerryPier);
  addLandingSteps(group, mats, data.piers.landingNo1[0] + 8, data.piers.landingNo1[1], 'ma-liu-shui-landing-steps');
  addLandingSteps(group, mats, data.waterSportsCentre[0] + 18, data.waterSportsCentre[1], 'cuhk-water-sports-landing');

  group.userData.shore = shore;
  group.userData.waterY = WATER_Y;
  return group;
}
