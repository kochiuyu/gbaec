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
    best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
  }
  return best;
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
    mosPromenade: new THREE.MeshStandardMaterial({ color: 0xcfc3ae, roughness: 0.86, fog: true }),
    mosPark: new THREE.MeshStandardMaterial({ color: 0x6d8d58, roughness: 0.94, fog: true }),
    mosPodium: new THREE.MeshStandardMaterial({ color: 0xd8d0c2, roughness: 0.78, fog: true }),
    towerCream: new THREE.MeshStandardMaterial({ color: 0xe4d8c4, roughness: 0.64, fog: true }),
    towerSand: new THREE.MeshStandardMaterial({ color: 0xd7c4a6, roughness: 0.66, fog: true }),
    towerBlue: new THREE.MeshStandardMaterial({ color: 0xc5d4dc, roughness: 0.52, fog: true }),
    towerWhite: new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.58, fog: true }),
    towerTerra: new THREE.MeshStandardMaterial({ color: 0xc9896c, roughness: 0.7, fog: true }),
    towerGlass: new THREE.MeshStandardMaterial({
      color: 0x8aa8b6,
      roughness: 0.28,
      metalness: 0.16,
      fog: true,
    }),
    windowBand: new THREE.MeshStandardMaterial({
      color: 0x6d8490,
      roughness: 0.32,
      metalness: 0.12,
      fog: true,
    }),
    roofPlant: new THREE.MeshStandardMaterial({ color: 0xb7c0b0, roughness: 0.8, fog: true }),
    treeTrunk: new THREE.MeshStandardMaterial({ color: 0x6a5340, roughness: 0.9, fog: true }),
    treeCrown: new THREE.MeshStandardMaterial({ color: 0x4f7a45, roughness: 0.92, fog: true }),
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
  return Math.hypot(x - OCEAN_CX, z - OCEAN_CZ);
}

function westCoastXAtZ(shoreByZ, z) {
  const zNorth = shoreByZ[0][1];
  const zSouth = shoreByZ[shoreByZ.length - 1][1];
  if (z >= zNorth && z <= zSouth) return shoreXAtZ(shoreByZ, z);
  if (z < zNorth) {
    const x0 = shoreByZ[0][0];
    const wobble = Math.sin(z * 0.011) * 38 + Math.sin(z * 0.027 + 1.7) * 16;
    return x0 - Math.min(2600, (zNorth - z) * 0.42) + wobble;
  }
  const x1 = shoreByZ[shoreByZ.length - 1][0];
  const wobble = Math.sin(z * 0.01) * 34 + Math.sin(z * 0.024 - 0.8) * 14;
  return x1 - Math.min(2800, (z - zSouth) * 0.46) + wobble;
}

function buildUnifiedWater(shoreScene, farShores) {
  const shoreByZ = shoreScene.map((p) => p.slice()).sort((a, b) => a[1] - b[1]);
  const minX = -2800;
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
  for (let j = 0; j < rows; j++) {
    const z = minZ + j * step;
    const northBank = z >= zNorth - step && z <= pakSouth;
    const coastX = westCoastXAtZ(shoreByZ, z);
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
      const wave =
        0.5 +
        0.5 * Math.sin(x * 0.085 + z * 0.047) * Math.cos(x * 0.031 - z * 0.062) +
        0.18 * Math.sin(x * 0.19 - z * 0.14);
      // Keep the waterline level beneath the bank ribbons. Preserve the
      // colour variation without letting individual wave peaks pierce land.
      const y = WATER_Y + (wave - 0.5) * 0.045 * smoothstep(16, 48, shoreDist);
      indexOf[id] = positions.length / 3;
      positions.push(x, y, z);
      waterColorAt(shoreDist, horizonT, wave, tint);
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
  const shoreLines = [shoreScene, ...farShores];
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
      const clearance = lerp(0.32, 0.04, smoothstep(HARBOUR_FADE_INNER, HARBOUR_WATER_R, radius));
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
      if (inCampus || x > coastX - 4) continue;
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

function shiftSurvey(p, distM, axis) {
  if (axis === 'east') return [p[0] + distM, p[1]];
  if (axis === 'north') return [p[0], p[1] - distM];
  return [p[0], p[1] + distM];
}

function addFarBank(group, mats, surveyLine, inlandM, name, axis = 'east') {
  if (!surveyLine || surveyLine.length < 2) return [];
  const shore = densify(chaikin(surveyLine, 1), 16);
  const isMaOnShan = name === 'ma-on-shan-shore' && axis === 'east';
  const sea = shore.map((p) => surveyToScene(...shiftSurvey(p, -22, axis)));
  const toe = shore.map((p) => surveyToScene(...shiftSurvey(p, -4, axis)));
  const crest = shore.map((p) => surveyToScene(...shiftSurvey(p, 6, axis)));
  const park = shore.map((p, i) => {
    const wobble = 18 + 10 * Math.sin(i * 0.17) + 6 * hash2(p[0], p[1]);
    return surveyToScene(...shiftSurvey(p, Math.min(inlandM * 0.42, wobble + 28), axis));
  });
  const inland = shore.map((p, i) => {
    const wobble = inlandM * (0.72 + 0.28 * hash2(p[0] * 0.1, p[1] * 0.1)) + 16 * Math.sin(i * 0.11);
    return surveyToScene(...shiftSurvey(p, wobble, axis));
  });
  // The harbour grid continues underneath the far bank. Give its smooth
  // seaward polyline a positive depth margin and a submerged vertical lip
  // so the visible north waterline follows the ribbon, not the grid cells.
  const northBank = name === 'tolo-north-shore';
  const reclamationEdgeY = WATER_Y + (northBank ? 0.26 : 0.02);
  addMesh(group, ribbonGeometry(sea, toe, reclamationEdgeY, 0.22), mats.reclamation, name + '-reclamation');
  if (northBank) {
    const lip = mats.reclamation.clone();
    lip.side = THREE.DoubleSide;
    addMesh(group, wallGeometry(sea, reclamationEdgeY, WATER_Y - 0.48), lip, name + '-waterline');
  }
  addMesh(group, wallGeometry(toe, 1.18, WATER_Y - 0.08), mats.mosSeawall, name + '-seawall');
  addMesh(group, ribbonGeometry(toe, crest, 1.18, 1.32), mats.mosCoping, name + '-coping');
  if (isMaOnShan) {
    // The town supplies one continuous deck from the coping to the
    // reclaimed inland edge. Start the foothill beyond that deck.
    const deckEdge = shore.map((p) => surveyToScene(...shiftSurvey(p, 204, axis)));
    const backSlope = shore.map((p) => surveyToScene(...shiftSurvey(p, Math.max(300, inlandM + 60), axis)));
    addMesh(group, ribbonGeometry(deckEdge, backSlope, 1.2, 4.4), mats.farShoreDeep, name + '-foothill');
  } else {
    addMesh(group, ribbonGeometry(crest, park, 1.32, 1.55), mats.farShore, name);
    addMesh(group, ribbonGeometry(park, inland, 1.55, 4.4), mats.farShoreDeep, name + '-foothill');
  }
  return shore.map((p) => surveyToScene(p[0], p[1]));
}

function addTree(group, mats, x, y, z, scale = 1) {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * scale, 0.16 * scale, 1.1 * scale, 6), mats.treeTrunk);
  trunk.position.set(x, y + 0.55 * scale, z);
  group.add(trunk);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.85 * scale, 7, 6), mats.treeCrown);
  crown.position.set(x, y + 1.35 * scale, z);
  crown.scale.y = 0.82;
  group.add(crown);
}

function addWindowBands(town, mats, x, y0, z, w, d, h, yaw) {
  const bands = Math.max(2, Math.floor(h / 3.4));
  for (let i = 1; i < bands; i++) {
    const y = y0 + (i / bands) * h;
    town.add(box(w * 1.02, 0.34, d * 1.02, mats.windowBand, x, y, z, yaw));
  }
}

function addEstateTower(town, mats, spec) {
  const { x, z, yaw, w, d, h, mat, style } = spec;
  const podiumH = spec.podiumH || 3.4;
  town.add(box(w * 1.55, podiumH, d * 1.7, mats.mosPodium, x, 1.2 + podiumH / 2, z, yaw));
  town.add(box(w * 1.7, 0.18, d * 1.85, mats.mosPark, x, 1.2 + podiumH + 0.08, z, yaw));
  const baseY = 1.2 + podiumH;
  if (style === 'cruciform') {
    town.add(box(w * 0.72, h, d * 0.72, mat, x, baseY + h / 2, z, yaw));
    town.add(box(w * 1.55, h * 0.9, d * 0.46, mat, x, baseY + h * 0.45, z, yaw));
    town.add(box(w * 0.46, h * 0.84, d * 1.55, mat, x, baseY + h * 0.42, z, yaw));
    addWindowBands(town, mats, x, baseY, z, w * 1.55, d * 0.5, h * 0.9, yaw);
    town.add(box(w * 0.55, 0.8, d * 0.55, mats.roofPlant, x, baseY + h + 0.35, z, yaw));
  } else if (style === 'stepped') {
    town.add(box(w * 1.15, h * 0.58, d * 1.05, mat, x, baseY + h * 0.29, z, yaw));
    town.add(box(w * 0.82, h * 0.42, d * 0.78, mat, x, baseY + h * 0.58 + h * 0.21, z, yaw + 0.04));
    addWindowBands(town, mats, x, baseY, z, w * 1.15, d * 1.05, h * 0.58, yaw);
    town.add(box(w * 0.48, 0.6, d * 0.48, mats.roofPlant, x, baseY + h + 0.22, z, yaw));
  } else if (style === 'slab') {
    town.add(box(w * 1.55, h * 0.92, d * 0.62, mat, x, baseY + h * 0.46, z, yaw));
    town.add(box(w * 0.7, h, d * 0.7, mat, x, baseY + h / 2, z, yaw));
    addWindowBands(town, mats, x, baseY, z, w * 1.55, d * 0.66, h * 0.92, yaw);
    town.add(box(w * 0.7, 0.55, d * 0.38, mats.roofPlant, x, baseY + h + 0.22, z, yaw));
  } else {
    town.add(box(w, h, d, mat, x, baseY + h / 2, z, yaw));
    town.add(box(w * 0.42, h * 0.72, d * 1.25, mat, x, baseY + h * 0.36, z, yaw));
    addWindowBands(town, mats, x, baseY, z, w, d, h, yaw);
    town.add(box(w * 0.5, 0.65, d * 0.5, mats.roofPlant, x, baseY + h + 0.28, z, yaw));
  }
}

function addMaOnShanTown(group, mats, eastShore) {
  if (!eastShore || eastShore.length < 2) return;
  const town = new THREE.Group();
  town.name = 'ma-on-shan-waterfront';
  // Use the same smoothed survey and spacing as addFarBank so the coping,
  // promenade, park and reclaimed podium share their boundary vertices.
  const shore = densify(chaikin(eastShore, 1), 16);
  const strip = (offset) => shore.map((p) => surveyToScene(p[0] + offset, p[1]));
  const promenade = strip(6);
  const parkInner = strip(16);
  const parkOuter = strip(54);
  const podiumOuter = strip(204);
  addMesh(town, ribbonGeometry(promenade, parkInner, 1.32, 1.42), mats.mosPromenade, 'ma-on-shan-promenade');
  addMesh(town, ribbonGeometry(parkInner, parkOuter, 1.42, 1.42), mats.mosPark, 'ma-on-shan-promenade-park');
  const podiumInner = strip(64);
  addMesh(town, ribbonGeometry(parkOuter, podiumInner, 1.42, 1.2), mats.mosCoping, 'ma-on-shan-podium-transition');
  // Tower podiums begin at y=1.2. Cover their whole inland range, including
  // jitter, alternating rows and rotated footprint overhangs.
  addMesh(town, ribbonGeometry(podiumInner, podiumOuter, 1.2, 1.2), mats.mosPodium, 'ma-on-shan-podium');
  addMesh(town, wallGeometry(podiumOuter, 1.2, WATER_Y - 1.35), mats.mosSeawall, 'ma-on-shan-reclamation-back');
  const deckLines = [promenade, parkInner, parkOuter, podiumInner, podiumOuter];
  const deckHeights = [1.32, 1.42, 1.42, 1.2, 1.2];
  for (const end of [0, shore.length - 1]) {
    for (let i = 0; i < deckLines.length - 1; i++) {
      const cap = [deckLines[i][end], deckLines[i + 1][end]];
      addMesh(town, wallGeometry(cap, Math.min(deckHeights[i], deckHeights[i + 1]), WATER_Y - 1.35), mats.mosSeawall, 'ma-on-shan-reclamation-cap-' + end + '-' + i);
    }
  }

  for (let i = 2; i < shore.length - 2; i += 3) {
    const p = shore[i];
    if (p[1] < 860 || p[1] > 1680) continue;
    const [x, z] = surveyToScene(p[0] + 22 + hash2(i, 2) * 18, p[1] + (hash2(i, 5) - 0.5) * 8);
    addTree(town, mats, x, 1.42, z, 1.15 + hash2(i, 9) * 0.55);
  }

  const palettes = {
    sunshine: [mats.towerCream, mats.towerSand, mats.towerWhite],
    bayshore: [mats.towerBlue, mats.towerWhite, mats.towerGlass],
    athena: [mats.towerTerra, mats.towerCream, mats.towerSand],
    cove: [mats.towerBlue, mats.towerCream, mats.towerWhite],
    starfish: [mats.towerWhite, mats.towerSand, mats.towerBlue],
  };

  const clusters = [
    { key: 'sunshine', s0: 1524, s1: 1688, style: 'slab', n: 6, inland: 96, h0: 28, h1: 52, w: 12.4, d: 7.2 },
    { key: 'bayshore', s0: 1360, s1: 1488, style: 'tower', n: 5, inland: 110, h0: 40, h1: 64, w: 8.6, d: 8.2 },
    { key: 'athena', s0: 1216, s1: 1324, style: 'stepped', n: 5, inland: 90, h0: 16, h1: 34, w: 11.0, d: 8.4 },
    { key: 'cove', s0: 1036, s1: 1184, style: 'cruciform', n: 6, inland: 114, h0: 36, h1: 62, w: 9.6, d: 9.0 },
    { key: 'starfish', s0: 872, s1: 1004, style: 'stepped', n: 5, inland: 100, h0: 30, h1: 56, w: 9.2, d: 8.0 },
  ];
  const styleCycle = ['cruciform', 'stepped', 'slab', 'tower'];

  clusters.forEach((cluster, ci) => {
    const matsCycle = palettes[cluster.key];
    for (let k = 0; k < cluster.n; k++) {
      const t = cluster.n === 1 ? 0.5 : k / (cluster.n - 1);
      const south = lerp(cluster.s0, cluster.s1, t) + (hash2(ci, k) - 0.5) * 10;
      let shoreEast = shoreEastAtSouth(shore, south);
      for (let si = 1; si < shore.length; si++) {
        const a = shore[si - 1];
        const b = shore[si];
        if (south < Math.min(a[1], b[1]) || south > Math.max(a[1], b[1])) continue;
        const ds = b[1] - a[1];
        if (Math.abs(ds) < 1e-7) continue;
        shoreEast = lerp(a[0], b[0], (south - a[1]) / ds);
        break;
      }
      const inland = cluster.inland + hash2(k, ci + 3) * 24 + (k % 2) * 16;
      const east = shoreEast + inland;
      const [x, z] = surveyToScene(east, south);
      const floors = cluster.h0 + ((k * 3 + ci) % 5) * ((cluster.h1 - cluster.h0) / 4);
      const h = 12 + floors * 1.08;
      const w = cluster.w + hash2(south, east) * 2.2;
      const d = cluster.d + hash2(east + 2, south) * 1.6;
      const yaw = 0.7 * (hash2(k, ci) - 0.5) + (cluster.key === 'athena' ? 0.22 : 0);
      const style = k % 3 === 0 ? cluster.style : styleCycle[(k + ci) % styleCycle.length];
      addEstateTower(town, mats, {
        x,
        z,
        yaw,
        w,
        d,
        h,
        mat: matsCycle[k % matsCycle.length],
        style,
        podiumH: 3.4 + hash2(ci, k) * 1.6,
      });
      if (k % 2 === 1) {
        const [px, pz] = surveyToScene(shoreEast + 78, south + 8);
        town.add(box(16, 5.2, 11, mats.mosPodium, px, 3.4, pz, yaw * 0.3));
        town.add(box(16.4, 0.22, 11.4, mats.mosPark, px, 6.1, pz, yaw * 0.3));
      }
      if (k % 2 === 0) {
        const [tx, tz] = surveyToScene(east - 18, south + 10);
        addTree(town, mats, tx, 1.2, tz, 1.35);
      }
    }
  });

  group.add(town);
}

// Keep the complete north bank. The wall, sea and distant shelf must
// all include the observations west of the Science Park podium.
function westShore(data, southLimit) {
  return stripPierJut(data.cuhkShore || []).filter((p) => p[1] <= southLimit);
}

function harbourFacingWestShore(data) {
  return chaikin(densify(westShore(data, 3020), 10), 1);
}

function northFarShore() {
  // Plover Cove / Pat Sin Leng coast, kept north of Pak Shek Kok so shallows
  // hug the far shoreline instead of cutting a band across open harbour.
  return [
    [1180, 120],
    [1420, -60],
    [1780, -220],
    [2140, -340],
    [2520, -300],
    [2880, -140],
    [3180, 40],
    [3380, 220],
    [3320, 430],
    [3178, 642],
  ];
}

function shoreSouthAtEast(line, east) {
  if (east <= line[0][0]) return line[0][1];
  if (east >= line[line.length - 1][0]) return line[line.length - 1][1];
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i];
    const b = line[i + 1];
    const minE = Math.min(a[0], b[0]);
    const maxE = Math.max(a[0], b[0]);
    if (east < minE || east > maxE) continue;
    const t = (east - a[0]) / ((b[0] - a[0]) || 1e-9);
    return lerp(a[1], b[1], clamp(t, 0, 1));
  }
  return line[0][1];
}

function shoreEastAtSouth(line, south) {
  let bestE = line[0][0];
  let bestD = Infinity;
  for (const p of line) {
    const d = Math.abs(p[1] - south);
    if (d < bestD) {
      bestD = d;
      bestE = p[0];
    }
  }
  return bestE;
}

function addHorizon(group, mats, data) {
  const eastShore = (data.oppositeShore || []).filter((p) => p[1] >= 620 && p[1] <= 1760);
  const farEast = addFarBank(group, mats, eastShore, 280, 'ma-on-shan-shore', 'east');
  addMaOnShanTown(group, mats, eastShore);

  const mos = buildMassif(
    [
      { e: 2680, s: 980, h: 430, base: 48, rx: 460, rz: 420 },
      { e: 2840, s: 1148, h: 610, base: 52, rx: 400, rz: 350 },
      { e: 2960, s: 1288, h: 678, base: 50, rx: 350, rz: 300 },
      {
        e: 3088,
        s: 1492,
        h: 702,
        base: 46,
        rx: 390,
        rz: 340,
        saddle: { e: 2990, s: 1372, h: 455, rx: 230, rz: 180 },
      },
      { e: 3220, s: 1660, h: 548, base: 36, rx: 430, rz: 350 },
      { e: 2920, s: 1880, h: 320, base: 28, rx: 400, rz: 320 },
      { e: 3360, s: 1320, h: 600, base: 40, rx: 370, rz: 330 },
      { e: 2520, s: 1280, h: 168, base: 24, rx: 280, rz: 520 },
    ],
    { e0: 2380, e1: 3920, s0: 520, s1: 2420 },
    24,
    { near: 0x456848, valley: 0x3a5a40, peak: 0x6f8678, haze: 0x8aa0aa, hazeAmt: 0.22, minH: 14 },
    (east, south) => smoothstep(shoreEastAtSouth(eastShore, south) + 80, shoreEastAtSouth(eastShore, south) + 280, east)
  );
  keepHorizonVisible(addMesh(group, mos, mats.hillNear, 'ma-on-shan-massif'));

  const mosBack = buildMassif(
    [
      { e: 3380, s: 1120, h: 590, base: 40, rx: 460, rz: 480 },
      { e: 3500, s: 1480, h: 630, base: 36, rx: 480, rz: 440 },
      { e: 3440, s: 1760, h: 480, base: 28, rx: 400, rz: 360 },
    ],
    { e0: 3180, e1: 4040, s0: 700, s1: 2160 },
    32,
    { near: 0x4e6a74, valley: 0x456068, peak: 0x7e96a0, haze: 0x8aa0aa, hazeAmt: 0.26, minH: 14 }
  );
  keepHorizonVisible(addMesh(group, mosBack, mats.hillFar, 'ma-on-shan-back-ridge'));

  const northShore = northFarShore();
  const farNorth = addFarBank(group, mats, northShore, 360, 'tolo-north-shore', 'north');

  const pslPeaks = [
    { e: 620, s: -780, h: 590, base: 70, rx: 280, rz: 300 },
    { e: 760, s: -752, h: 529, base: 68, rx: 210, rz: 270 },
    { e: 890, s: -798, h: 543, base: 68, rx: 210, rz: 270 },
    { e: 1020, s: -762, h: 522, base: 66, rx: 205, rz: 260 },
    { e: 1145, s: -808, h: 508, base: 64, rx: 205, rz: 260 },
    { e: 1270, s: -768, h: 489, base: 62, rx: 200, rz: 250 },
    { e: 1395, s: -802, h: 513, base: 62, rx: 205, rz: 260 },
    { e: 1520, s: -762, h: 511, base: 62, rx: 230, rz: 270 },
    { e: 1080, s: -780, h: 455, base: 90, rx: 720, rz: 240 },
    { e: 900, s: -740, h: 390, base: 80, rx: 460, rz: 220 },
    { e: 1280, s: -750, h: 400, base: 80, rx: 460, rz: 220 },
    { e: 760, s: -420, h: 150, base: 28, rx: 340, rz: 260 },
    { e: 1180, s: -380, h: 132, base: 26, rx: 380, rz: 250 },
    { e: 1580, s: -460, h: 118, base: 22, rx: 320, rz: 230 },
    { e: 980, s: 80, h: 72, base: 16, rx: 360, rz: 240 },
    { e: 1320, s: -40, h: 64, base: 14, rx: 340, rz: 220 },
    { e: 420, s: -620, h: 210, base: 24, rx: 260, rz: 280 },
    { e: 280, s: -280, h: 90, base: 16, rx: 220, rz: 200 },
  ];
  const psl = buildMassif(
    pslPeaks,
    { e0: -40, e1: 2280, s0: -1420, s1: 500 },
    22,
    { near: 0x45685c, valley: 0x3a564c, peak: 0x6f8a80, haze: 0x849aa4, hazeAmt: 0.18, minH: 16 },
    (east, south) => 1 - smoothstep(shoreSouthAtEast(northShore, east) - 110, shoreSouthAtEast(northShore, east) - 24, south)
  );
  keepHorizonVisible(addMesh(group, psl, mats.hillFar, 'pat-sin-leng-ridge'));

  const southShore = (data.southShore || []).filter((p) => p[1] >= 2560 && p[1] <= 3280 && p[0] >= 1200);
  const farSouth = addFarBank(group, mats, southShore, 220, 'shing-mun-south-shore', 'south');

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

  const plover = buildMassif(
    [
      { e: 2140, s: -620, h: 286, base: 22, rx: 420, rz: 280 },
      { e: 2480, s: -480, h: 248, base: 20, rx: 380, rz: 260 },
      { e: 2760, s: -220, h: 196, base: 18, rx: 340, rz: 240 },
      { e: 1980, s: -180, h: 124, base: 16, rx: 300, rz: 220 },
    ],
    { e0: 1680, e1: 3280, s0: -980, s1: 180 },
    28,
    { near: 0x45685a, valley: 0x3c5a4e, peak: 0x6b8880, haze: 0x7f96a0, hazeAmt: 0.16, minH: 16 }
  );
  keepHorizonVisible(addMesh(group, plover, mats.hillFar, 'plover-cove-hills'));

  const taiPo = buildMassif(
    [
      { e: -1680, s: -420, h: 368, base: 28, rx: 520, rz: 380 },
      { e: -2140, s: 80, h: 318, base: 24, rx: 480, rz: 360 },
      { e: -1280, s: -860, h: 274, base: 22, rx: 440, rz: 300 },
      { e: -2460, s: 520, h: 228, base: 18, rx: 400, rz: 320 },
    ],
    { e0: -3120, e1: -720, s0: -1280, s1: 980 },
    36,
    { near: 0x3f6248, valley: 0x35563e, peak: 0x6a8660, haze: 0x7d9488, hazeAmt: 0.12, minH: 22 }
  );
  keepHorizonVisible(addMesh(group, taiPo, mats.hillFar, 'tai-po-cloudy-hill'));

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

  const westRidge = buildMassif(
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

  return { farEast, farNorth, farSouth };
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

export function createCampusCoastline(data, opts = {}) {
  const group = new THREE.Group();
  group.name = 'cuhk-tolo-coastline';
  const mats = makeMaterials();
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

  const horizon = addHorizon(group, mats, data);
  const westWaterShore = toSceneLine(harbourFacingWestShore(data));
  const landShelf = addMesh(
    group,
    buildLandwardShelf(westWaterShore.length > 2 ? westWaterShore : shore),
    mats.landShelf,
    'tolo-landward-shelf'
  );
  keepHorizonVisible(landShelf);
  landShelf.renderOrder = 0;
  const farShoreLines = [
    horizon.farEast,
    horizon.farNorth,
    horizon.farSouth,
  ].filter((l) => l && l.length).map((line) => densify(line, 18));
  const { geo: waterGeo, bands } = buildUnifiedWater(westWaterShore.length > 2 ? westWaterShore : shore, farShoreLines);
  ensureNorthernHarbourExtent(waterGeo, -1220);
  const water = addMesh(group, waterGeo, mats.water, 'tolo-harbour-water');
  water.renderOrder = 2;
  keepHorizonVisible(water);
  clipWaterRows(water, bands);
  const horizonOcean = addMesh(
    group,
    buildHorizonOcean(westWaterShore.length > 2 ? westWaterShore : shore, farShoreLines),
    mats.ocean,
    'tolo-horizon-ocean'
  );
  ensureNorthernHarbourExtent(horizonOcean.geometry, -1420);
  horizonOcean.renderOrder = 1;
  keepHorizonVisible(horizonOcean);

  addCoveredPier(group, mats, data.piers.maLiuShuiFerryPier, 'ma-liu-shui-ferry-pier');
  addNewPier(group, mats, data.piers.maLiuShuiNewFerryPier, data.piers.landingNo1);
  addFerries(group, mats, data.piers.maLiuShuiFerryPier);
  addLandingSteps(group, mats, data.piers.landingNo1[0] + 8, data.piers.landingNo1[1], 'ma-liu-shui-landing-steps');
  addLandingSteps(group, mats, data.waterSportsCentre[0] + 18, data.waterSportsCentre[1], 'cuhk-water-sports-landing');

  group.userData.shore = shore;
  group.userData.waterY = WATER_Y;
  return group;
}
