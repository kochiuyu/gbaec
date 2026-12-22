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
 *   Sha Tin / Fo Tan horizon — south along the Shing Mun River mouth
 */
import * as THREE from 'three';

const SCALE = 0.55;
const ANCHOR_E = 636;
const ANCHOR_S = 2529;
const CYT_Z = 50;

const WATER_Y = -0.54;
const WATER_SHALLOW = new THREE.Color(0x3f9aa3);
const WATER_MID = new THREE.Color(0x1c5474);
const WATER_DEEP = new THREE.Color(0x164864);
const WATER_HORIZON = new THREE.Color(0x8aafc0);
const WATER_FOG = new THREE.Color(0x9eb9c8);
const PROMENADE_Y = 0.32;
const SEAWALL_TOP = 0.62;
const SEAWALL_BOT = -1.02;
const CAMERA_FAR_KEEP = 9200;
const SHALLOW_INNER = 3.2;
const SHALLOW_OUTER = 26;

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

function makeMaterials() {
  return {
    water: new THREE.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      fog: true,
    }),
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
    pierDeck: new THREE.MeshStandardMaterial({ color: 0xd8d2c6, roughness: 0.7 }),
    pierRoof: new THREE.MeshStandardMaterial({ color: 0xf4f7f8, roughness: 0.42 }),
    pierBlue: new THREE.MeshStandardMaterial({ color: 0x2f6f9a, roughness: 0.46, metalness: 0.08 }),
    pierCol: new THREE.MeshStandardMaterial({ color: 0xe8eef2, roughness: 0.4, metalness: 0.12 }),
    pierSign: new THREE.MeshStandardMaterial({ color: 0x1f5f8a, roughness: 0.48 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xd5dbe0, roughness: 0.32, metalness: 0.62 }),
    floatDeck: new THREE.MeshStandardMaterial({ color: 0xb7c0c4, roughness: 0.52, metalness: 0.16 }),
    canopy: new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.4 }),
    hull: new THREE.MeshStandardMaterial({ color: 0xf3f6f7, roughness: 0.38, metalness: 0.08 }),
    hullStripe: new THREE.MeshStandardMaterial({ color: 0x2a6d96, roughness: 0.4 }),
    cabin: new THREE.MeshStandardMaterial({ color: 0xe8eef1, roughness: 0.36 }),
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
    if (camera && camera.isPerspectiveCamera && camera.far < CAMERA_FAR_KEEP) {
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
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.62, 8), mats.bollard);
  post.position.set(x, y + 0.31, z);
  post.castShadow = true;
  group.add(post);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mats.bollard);
  cap.position.set(x, y + 0.66, z);
  group.add(cap);
}

function addCoveredPier(group, mats, ring, title) {
  const pier = new THREE.Group();
  pier.name = title;
  const ax = ringAxes(ring);
  const deckLen = Math.max(ax.len, 18) + 7;
  const deckWid = Math.max(ax.wid, 4.6);
  pier.add(box(deckWid, 0.22, deckLen, mats.pierDeck, ax.x, WATER_Y + 0.8, ax.z, ax.yaw));
  const roofY = WATER_Y + 2.68;
  pier.add(box(deckWid + 0.86, 0.08, deckLen - 0.4, mats.pierBlue, ax.x, roofY - 0.12, ax.z, ax.yaw));
  pier.add(box(deckWid + 0.62, 0.1, deckLen - 0.7, mats.pierRoof, ax.x, roofY, ax.z, ax.yaw));
  pier.add(box(deckWid * 0.42, 0.16, deckLen - 1.4, mats.pierRoof, ax.x, roofY + 0.12, ax.z, ax.yaw));
  pier.add(
    box(
      4.4,
      0.18,
      10.4,
      mats.promenade,
      ax.x - Math.sin(ax.yaw) * (deckLen * 0.48),
      PROMENADE_Y + 0.12,
      ax.z - Math.cos(ax.yaw) * (deckLen * 0.48),
      ax.yaw
    )
  );
  const cols = 8;
  for (let i = 0; i < cols; i++) {
    const t = (i / (cols - 1) - 0.5) * (deckLen - 1.1);
    for (const side of [-1, 1]) {
      const lx = side * (deckWid * 0.42);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.86, 8), mats.pierCol);
      const ox = Math.cos(ax.yaw) * lx + Math.sin(ax.yaw) * t;
      const oz = -Math.sin(ax.yaw) * lx + Math.cos(ax.yaw) * t;
      col.position.set(ax.x + ox, WATER_Y + 1.66, ax.z + oz);
      col.castShadow = true;
      pier.add(col);
    }
  }
  const sign = box(deckWid * 0.88, 0.38, 0.07, mats.pierSign, ax.x, WATER_Y + 2.28, ax.z, ax.yaw);
  pier.add(sign);
  for (const side of [-1, 1]) {
    const rail = box(0.05, 0.46, deckLen - 0.4, mats.steel, 0, 0, 0, ax.yaw);
    const lx = side * (deckWid * 0.48);
    rail.position.set(ax.x + Math.cos(ax.yaw) * lx, WATER_Y + 1.12, ax.z - Math.sin(ax.yaw) * lx);
    pier.add(rail);
    for (let i = 0; i < 7; i++) {
      const t = (i / 6 - 0.5) * (deckLen - 1.4);
      addBollard(
        pier,
        mats,
        ax.x + Math.cos(ax.yaw) * side * (deckWid * 0.38) + Math.sin(ax.yaw) * t,
        WATER_Y + 0.9,
        ax.z - Math.sin(ax.yaw) * side * (deckWid * 0.38) + Math.cos(ax.yaw) * t
      );
    }
  }
  for (let i = 0; i < 6; i++) {
    const t = (i / 5 - 0.5) * (deckLen - 0.8);
    for (const side of [-0.36, 0.36]) {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.55, 7), mats.concrete);
      pile.position.set(
        ax.x + Math.sin(ax.yaw) * t + Math.cos(ax.yaw) * side * deckWid,
        WATER_Y - 0.12,
        ax.z + Math.cos(ax.yaw) * t - Math.sin(ax.yaw) * side * deckWid
      );
      pier.add(pile);
    }
  }
  for (const side of [-1, 1]) {
    const berth = box(1.7, 0.14, 5.6, mats.floatDeck, 0, 0, 0, ax.yaw);
    const lx = side * (deckWid * 0.5 + 1.2);
    berth.position.set(
      ax.x + Math.cos(ax.yaw) * lx + Math.sin(ax.yaw) * 1.4,
      WATER_Y + 0.2,
      ax.z - Math.sin(ax.yaw) * lx + Math.cos(ax.yaw) * 1.4
    );
    pier.add(berth);
    const gang = box(0.7, 0.08, 2.4, mats.canopy, 0, 0, 0, ax.yaw);
    gang.position.set(
      ax.x + Math.cos(ax.yaw) * (lx * 0.52) + Math.sin(ax.yaw) * 1.4,
      WATER_Y + 0.52,
      ax.z - Math.sin(ax.yaw) * (lx * 0.52) + Math.cos(ax.yaw) * 1.4
    );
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
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.78, 9.2), mats.hull);
  hull.position.y = 0.18;
  hull.castShadow = true;
  boat.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.35, 2.6, 4), mats.hull);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0, 0.22, 5.6);
  boat.add(bow);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.14, 8.8), mats.hullStripe);
  stripe.position.y = 0.34;
  boat.add(stripe);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.28, 3.8), mats.cabin);
  cabin.position.set(0, 1.18, -0.4);
  cabin.castShadow = true;
  boat.add(cabin);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.46, 2.9), mats.window);
  glass.position.set(0, 1.34, -0.22);
  boat.add(glass);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.1, 3.9), mats.pierBlue);
  roof.position.set(0, 1.86, -0.4);
  boat.add(roof);
  boat.userData.bob = hash2(name.length, 3.1) * Math.PI * 2;
  return boat;
}

function makeSailboat(mats, name) {
  const boat = new THREE.Group();
  boat.name = name;
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.52, 5.8), mats.hull);
  hull.position.y = 0.16;
  hull.castShadow = true;
  boat.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.86, 1.7, 4), mats.hull);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0, 0.16, 3.5);
  boat.add(bow);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 5.6, 6), mats.mast);
  mast.position.set(0, 2.9, 0.15);
  boat.add(mast);
  const sail = new THREE.Mesh(new THREE.ConeGeometry(1.7, 4.2, 3), mats.sail);
  sail.position.set(0.22, 2.7, 0.05);
  sail.rotation.z = 0.08;
  boat.add(sail);
  boat.userData.bob = hash2(name.length + 2, 1.7) * Math.PI * 2;
  return boat;
}

function addFerries(group, mats, pierRing) {
  const ax = ringAxes(pierRing);
  const fleet = new THREE.Group();
  fleet.name = 'ma-liu-shui-kaito-ferries';
  const specs = [
    { kind: 'kaito', name: 'kaito-moored-north', along: -5.4, sea: 8.2, yaw: ax.yaw + 0.08, speed: 0.0 },
    { kind: 'kaito', name: 'kaito-moored-south', along: 6.0, sea: 8.6, yaw: ax.yaw - 0.04, speed: 0.0 },
    { kind: 'kaito', name: 'kaito-gliding', along: 16, sea: 24, yaw: ax.yaw + 1.15, speed: 0.045 },
    { kind: 'sail', name: 'sailboat-harbour-a', along: 28, sea: 38, yaw: ax.yaw + 0.7, speed: 0.02 },
    { kind: 'sail', name: 'sailboat-harbour-b', along: -18, sea: 42, yaw: ax.yaw - 0.9, speed: 0.018 },
  ];
  const boats = [];
  specs.forEach((spec) => {
    const boat = spec.kind === 'sail' ? makeSailboat(mats, spec.name) : makeKaito(mats, spec.name);
    const x = ax.x + Math.sin(ax.yaw) * spec.along + Math.cos(ax.yaw) * spec.sea;
    const z = ax.z + Math.cos(ax.yaw) * spec.along - Math.sin(ax.yaw) * spec.sea;
    boat.position.set(x, WATER_Y + 0.12, z);
    boat.rotation.y = spec.yaw;
    boat.userData.base = [x, z, spec.yaw];
    boat.userData.speed = spec.speed;
    fleet.add(boat);
    boats.push(boat);
  });
  fleet.onBeforeRender = () => {
    const t = performance.now() * 0.001;
    boats.forEach((boat) => {
      const bob = Math.sin(t * 1.15 + boat.userData.bob) * 0.035;
      boat.position.y = WATER_Y + 0.12 + bob;
      boat.rotation.z = Math.sin(t * 0.9 + boat.userData.bob) * 0.02;
      if (boat.userData.speed) {
        const [bx, bz, yaw] = boat.userData.base;
        const drift = Math.sin(t * boat.userData.speed * 8) * 6.5;
        boat.position.x = bx + Math.sin(yaw) * drift;
        boat.position.z = bz + Math.cos(yaw) * drift;
      }
    });
  };
  group.add(fleet);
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

function addRiprap(group, mats, toe) {
  const geo = new THREE.DodecahedronGeometry(0.62, 0);
  const mesh = new THREE.InstancedMesh(geo, mats.granite, toe.length * 4);
  const dummy = new THREE.Object3D();
  let n = 0;
  toe.forEach((p, i) => {
    const f = frameAt(toe, i);
    for (let k = 0; k < 4; k++) {
      const along = (k - 1.5) * 0.34;
      const sea = 0.2 + k * 0.38 + hash2(p[0], p[1] + k) * 0.28;
      dummy.position.set(
        p[0] + f.tx * along + f.sx * sea,
        WATER_Y + 0.12 + hash2(p[1], k) * 0.22,
        p[1] + f.tz * along + f.sz * sea
      );
      dummy.rotation.set(hash2(i, k) * 2, hash2(k, i) * 3, hash2(p[0], k) * 2);
      const s = 0.85 + hash2(p[0] + k, p[1]) * 0.85;
      dummy.scale.set(s, s * 0.72, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(n++, dummy.matrix);
    }
  });
  mesh.count = n;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = 'coast-riprap';
  group.add(mesh);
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
  target.lerp(WATER_FOG, smoothstep(0.58, 1, horizonT) * 0.72);
  return target;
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
  const shoreLines = [shoreScene, ...farShores];
  const zNorth = shoreByZ[0][1];
  const zSouth = shoreByZ[shoreByZ.length - 1][1];

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      let x = minX + i * step;
      let z = minZ + j * step;
      const id = j * cols + i;
      const shoreX = shoreXAtZ(shoreByZ, clamp(z, zNorth, zSouth));
      if (z >= zNorth && z <= zSouth) {
        if (x < shoreX - 1.6) continue;
      } else if (z < zNorth) {
        if (x < -2400) continue;
      } else if (x < -1800) {
        continue;
      }
      const hit = closestOnPolyline(x, z, shoreScene);
      if (z >= zNorth && z <= zSouth && hit.d < step * 1.35 && x < shoreX + step * 2.4) {
        x = hit.x + 0.7;
        z = hit.z;
      }
      let shoreDist = Infinity;
      for (const line of shoreLines) shoreDist = Math.min(shoreDist, distToPolyline(x, z, line));
      const horizonT =
        clamp((x - 220) / 2400, 0, 1) * 0.42 +
        clamp((-z - 280) / 1800, 0, 1) * 0.34 +
        clamp((z - 480) / 1600, 0, 1) * 0.18 +
        clamp((-x - 400) / 1600, 0, 1) * 0.22;
      const wave =
        0.5 +
        0.5 * Math.sin(x * 0.085 + z * 0.047) * Math.cos(x * 0.031 - z * 0.062) +
        0.18 * Math.sin(x * 0.19 - z * 0.14);
      const y = WATER_Y + (wave - 0.5) * 0.045;
      indexOf[id] = positions.length / 3;
      positions.push(x, y, z);
      waterColorAt(shoreDist, horizonT, wave, tint);
      colors.push(tint.r, tint.g, tint.b);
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

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const east = e0 + i * step;
      const south = s0 + j * step;
      let hM = massifHeight(east, south, peaks);
      const n =
        (hash2(east * 0.035, south * 0.035) - 0.5) * 9 +
        (hash2(east * 0.09, south * 0.07) - 0.5) * 3.5;
      hM = Math.max(0, hM + (hM > 18 ? n : 0));
      const fade =
        smoothstep(e0, e0 + 180, east) *
        smoothstep(e1, e1 - 180, east) *
        smoothstep(s0, s0 + 180, south) *
        smoothstep(s1, s1 - 180, south);
      hM *= fade;
      if (clip) hM *= clip(east, south);
      heights.push(hM);
      const [x, z] = surveyToScene(east, south);
      const y = WATER_Y - 0.42 + hM * SCALE * 0.56;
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
      if (heights[a] < 0.2 && heights[b] < 0.2 && heights[c] < 0.2 && heights[d] < 0.2) continue;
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
  addMesh(group, ribbonGeometry(sea, toe, WATER_Y + 0.02, 0.22), mats.reclamation, name + '-reclamation');
  addMesh(group, wallGeometry(toe, 1.18, WATER_Y - 0.08), mats.mosSeawall, name + '-seawall');
  addMesh(group, ribbonGeometry(toe, crest, 1.18, 1.32), mats.mosCoping, name + '-coping');
  addMesh(group, ribbonGeometry(crest, park, 1.32, 1.55), mats.farShore, name);
  addMesh(group, ribbonGeometry(park, inland, 1.55, 4.4), mats.farShoreDeep, name + '-foothill');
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
  const town = new THREE.Group();
  town.name = 'ma-on-shan-waterfront';
  const shore = densify(eastShore, 18);
  const parkInner = shore.map((p) => surveyToScene(p[0] + 12, p[1]));
  const parkOuter = shore.map((p) => surveyToScene(p[0] + 78, p[1]));
  addMesh(town, ribbonGeometry(parkInner, parkOuter, 1.28, 1.48), mats.mosPark, 'ma-on-shan-promenade-park');
  const promenade = shore.map((p) => surveyToScene(p[0] + 10, p[1]));
  addMesh(town, ribbonGeometry(
    shore.map((p) => surveyToScene(p[0] + 6.4, p[1])),
    promenade,
    1.22,
    1.3
  ), mats.mosPromenade, 'ma-on-shan-promenade');
  const podiumInner = shore.map((p) => surveyToScene(p[0] + 48, p[1]));
  const podiumOuter = shore.map((p) => surveyToScene(p[0] + 92, p[1]));
  addMesh(town, ribbonGeometry(podiumInner, podiumOuter, 1.5, 2.15), mats.mosPodium, 'ma-on-shan-podium');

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
      let shoreEast = eastShore[0][0];
      let best = Infinity;
      for (const p of eastShore) {
        const d = Math.abs(p[1] - south);
        if (d < best) {
          best = d;
          shoreEast = p[0];
        }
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
        addTree(town, mats, tx, 1.48, tz, 1.35);
      }
    }
  });

  group.add(town);
}

function harbourFacingWestShore(data) {
  return chaikin(
    densify(
      stripPierJut(data.cuhkShore || []).filter((p) => p[1] >= 520 && p[1] <= 3020 && p[0] >= 780),
      10
    ),
    1
  );
}

function northFarShore() {
  // Plover Cove / Pat Sin Leng coast, kept north of Pak Shek Kok so shallows
  // hug the far shoreline instead of cutting a band across open harbour.
  return [
    [180, 500],
    [520, 470],
    [820, 448],
    [1088, 430],
    [1240, 180],
    [1480, -40],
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
  addMaOnShanTown(group, mats, densify(eastShore, 20));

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
    { near: 0x456848, valley: 0x3a5a40, peak: 0x6f8678, haze: 0x8aa0aa, hazeAmt: 0.22 },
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
    { near: 0x5a7480, valley: 0x4e6870, peak: 0x8aa0aa, haze: 0x9aafb8, hazeAmt: 0.5 }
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
    { near: 0x4d6e62, valley: 0x3f5c52, peak: 0x7a9188, haze: 0x8ea4ae, hazeAmt: 0.34 },
    (east, south) => 1 - smoothstep(shoreSouthAtEast(northShore, east) - 110, shoreSouthAtEast(northShore, east) - 24, south)
  );
  keepHorizonVisible(addMesh(group, psl, mats.hillFar, 'pat-sin-leng-ridge'));

  const southShore = (data.southShore || []).filter((p) => p[1] >= 2560 && p[0] >= -200);
  const farSouth = addFarBank(group, mats, southShore.slice(0, 18), 220, 'shing-mun-south-shore', 'south');

  const shaTin = buildMassif(
    [
      { e: 420, s: 3680, h: 180, base: 16, rx: 620, rz: 340 },
      { e: 980, s: 3920, h: 220, base: 18, rx: 560, rz: 360 },
      { e: -80, s: 3540, h: 140, base: 12, rx: 420, rz: 280 },
    ],
    { e0: -480, e1: 1580, s0: 3220, s1: 4380 },
    36,
    { near: 0x62786c, valley: 0x55685e, peak: 0x8b9aa0, haze: 0x9aadb4, hazeAmt: 0.46 }
  );
  keepHorizonVisible(addMesh(group, shaTin, mats.hillFar, 'sha-tin-fo-tan-horizon'));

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
  return chaikin(
    densify(
      stripPierJut(data.cuhkShore).filter((p) => p[1] >= 800 && p[1] <= 2920),
      7
    ),
    1
  );
}

export function createCampusCoastline(data, opts = {}) {
  const group = new THREE.Group();
  group.name = 'cuhk-tolo-coastline';
  const mats = makeMaterials();
  const getGroundY = opts.getGroundY;

  hideCrudeHarbour(opts.campusRoot);

  const shoreSurvey = buildShoreSurvey(data);
  const shore = toSceneLine(shoreSurvey);
  const land = offsetLine(shore, 4.6, 'land');
  const crest = offsetLine(shore, 0.12, 'sea');
  const toe = offsetLine(shore, 1.35, 'sea');
  const riprap = offsetLine(shore, 3.4, 'sea');
  const promenadeOuter = offsetLine(shore, 0.04, 'land');

  const shelfY = (pt) => {
    if (!getGroundY) return PROMENADE_Y;
    const g = getGroundY(pt[0], pt[1]);
    return Math.max(PROMENADE_Y, g + 0.05);
  };

  addMesh(group, ribbonGeometry(land, promenadeOuter, shelfY, PROMENADE_Y), mats.promenade, 'coast-promenade');
  addMesh(group, ribbonGeometry(promenadeOuter, crest, PROMENADE_Y, SEAWALL_TOP), mats.coping, 'coast-coping');
  addMesh(group, wallGeometry(crest, SEAWALL_TOP, SEAWALL_BOT), mats.seawall, 'coast-seawall');
  const wallBack = offsetLine(shore, 0.55, 'land');
  addMesh(group, wallGeometry(wallBack, SEAWALL_TOP, WATER_Y + 0.02), mats.concrete, 'coast-seawall-face');
  addMesh(group, ribbonGeometry(toe, riprap, SEAWALL_BOT + 0.22, WATER_Y - 0.12), mats.granite, 'coast-riprap-apron');
  addRiprap(group, mats, toe);
  addRailingsAndLamps(group, mats, crest);

  const horizon = addHorizon(group, mats, data);
  const westWaterShore = toSceneLine(harbourFacingWestShore(data));
  const waterGeo = buildUnifiedWater(westWaterShore.length > 2 ? westWaterShore : shore, [
    horizon.farEast,
    horizon.farNorth,
    horizon.farSouth,
  ].filter((l) => l && l.length));
  const water = addMesh(group, waterGeo, mats.water, 'tolo-harbour-water');
  keepHorizonVisible(water);

  addCoveredPier(group, mats, data.piers.maLiuShuiFerryPier, 'ma-liu-shui-ferry-pier');
  addNewPier(group, mats, data.piers.maLiuShuiNewFerryPier, data.piers.landingNo1);
  addFerries(group, mats, data.piers.maLiuShuiFerryPier);
  addLandingSteps(group, mats, data.piers.landingNo1[0] + 8, data.piers.landingNo1[1], 'ma-liu-shui-landing-steps');
  addLandingSteps(group, mats, data.waterSportsCentre[0] + 18, data.waterSportsCentre[1], 'cuhk-water-sports-landing');

  group.userData.shore = shore;
  group.userData.waterY = WATER_Y;
  return group;
}
