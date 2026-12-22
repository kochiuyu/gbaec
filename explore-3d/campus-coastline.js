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
const WATER_SHALLOW = new THREE.Color(0x5eb8b6);
const WATER_MID = new THREE.Color(0x2f6f8f);
const WATER_HORIZON = new THREE.Color(0x3c7fa0);
const PROMENADE_Y = 0.32;
const SEAWALL_TOP = 0.62;
const SEAWALL_BOT = -1.02;
const CAMERA_FAR_KEEP = 9200;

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

function makeMaterials() {
  return {
    water: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.2,
      metalness: 0.18,
      vertexColors: true,
      envMapIntensity: 0.7,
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
    hillNear: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.96,
      metalness: 0,
      vertexColors: true,
      flatShading: true,
      fog: true,
    }),
    hillFar: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      metalness: 0,
      vertexColors: true,
      flatShading: true,
      fog: true,
    }),
    farShore: new THREE.MeshStandardMaterial({ color: 0x7d9a6c, roughness: 0.95, fog: true }),
    reclamation: new THREE.MeshStandardMaterial({ color: 0xb7c0a4, roughness: 0.9, fog: true }),
    towerA: new THREE.MeshStandardMaterial({ color: 0xd9d3c6, roughness: 0.62, fog: true }),
    towerB: new THREE.MeshStandardMaterial({ color: 0xc5d0d4, roughness: 0.55, fog: true }),
    towerC: new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.58, fog: true }),
    towerGlass: new THREE.MeshStandardMaterial({
      color: 0x8aa8b6,
      roughness: 0.28,
      metalness: 0.18,
      fog: true,
    }),
    roofTile: new THREE.MeshStandardMaterial({ color: 0x8a5a48, roughness: 0.78, fog: true }),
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

function addCoveredPier(group, mats, ring, title) {
  const pier = new THREE.Group();
  pier.name = title;
  const ax = ringAxes(ring);
  const deckLen = Math.max(ax.len, 18) + 7;
  const deckWid = Math.max(ax.wid, 4.6);
  pier.add(box(deckWid, 0.22, deckLen, mats.pierDeck, ax.x, WATER_Y + 0.8, ax.z, ax.yaw));
  pier.add(box(deckWid + 0.7, 0.1, deckLen - 0.6, mats.pierBlue, ax.x, WATER_Y + 2.48, ax.z, ax.yaw));
  pier.add(box(deckWid + 0.42, 0.12, deckLen - 1.0, mats.pierRoof, ax.x, WATER_Y + 2.62, ax.z, ax.yaw));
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
  const cols = 7;
  for (let i = 0; i < cols; i++) {
    const t = (i / (cols - 1) - 0.5) * (deckLen - 1.1);
    for (const side of [-1, 1]) {
      const lx = side * (deckWid * 0.42);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.82, 8), mats.pierCol);
      const ox = Math.cos(ax.yaw) * lx + Math.sin(ax.yaw) * t;
      const oz = -Math.sin(ax.yaw) * lx + Math.cos(ax.yaw) * t;
      col.position.set(ax.x + ox, WATER_Y + 1.64, ax.z + oz);
      col.castShadow = true;
      pier.add(col);
    }
  }
  const sign = box(deckWid * 0.88, 0.38, 0.07, mats.pierSign, ax.x, WATER_Y + 2.22, ax.z, ax.yaw);
  pier.add(sign);
  for (const side of [-1, 1]) {
    const rail = box(0.05, 0.42, deckLen - 0.4, mats.steel, 0, 0, 0, ax.yaw);
    const lx = side * (deckWid * 0.48);
    rail.position.set(ax.x + Math.cos(ax.yaw) * lx, WATER_Y + 1.1, ax.z - Math.sin(ax.yaw) * lx);
    pier.add(rail);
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
    const berth = box(1.6, 0.16, 5.4, mats.floatDeck, 0, 0, 0, ax.yaw);
    const lx = side * (deckWid * 0.5 + 1.15);
    berth.position.set(
      ax.x + Math.cos(ax.yaw) * lx + Math.sin(ax.yaw) * 1.4,
      WATER_Y + 0.22,
      ax.z - Math.sin(ax.yaw) * lx + Math.cos(ax.yaw) * 1.4
    );
    pier.add(berth);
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
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.62, 7.4), mats.hull);
  hull.position.y = 0.18;
  hull.castShadow = true;
  boat.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.08, 2.1, 4), mats.hull);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0, 0.18, 4.55);
  boat.add(bow);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 7.2), mats.hullStripe);
  stripe.position.y = 0.28;
  boat.add(stripe);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.05, 3.1), mats.cabin);
  cabin.position.set(0, 0.98, -0.35);
  cabin.castShadow = true;
  boat.add(cabin);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.38, 2.4), mats.window);
  glass.position.set(0, 1.12, -0.2);
  boat.add(glass);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.08, 3.2), mats.pierBlue);
  roof.position.set(0, 1.54, -0.35);
  boat.add(roof);
  boat.userData.bob = hash2(name.length, 3.1) * Math.PI * 2;
  return boat;
}

function addFerries(group, mats, pierRing) {
  const ax = ringAxes(pierRing);
  const fleet = new THREE.Group();
  fleet.name = 'ma-liu-shui-kaito-ferries';
  const specs = [
    { name: 'kaito-moored-north', along: -4.6, sea: 7.4, yaw: ax.yaw + 0.08, speed: 0.0 },
    { name: 'kaito-moored-south', along: 5.2, sea: 7.8, yaw: ax.yaw - 0.04, speed: 0.0 },
    { name: 'kaito-gliding', along: 18, sea: 28, yaw: ax.yaw + 1.15, speed: 0.045 },
  ];
  const boats = [];
  specs.forEach((spec) => {
    const boat = makeKaito(mats, spec.name);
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

function waterColorAt(shoreDist, horizonT, target) {
  const shallow = 1 - smoothstep(4, 86, shoreDist);
  target.copy(WATER_MID).lerp(WATER_SHALLOW, shallow);
  target.lerp(WATER_HORIZON, smoothstep(0.42, 1, horizonT) * 0.72);
  return target;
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

function buildUnifiedWater(shoreScene, farShores) {
  const shoreByZ = shoreScene.map((p) => p.slice()).sort((a, b) => a[1] - b[1]);
  const minX = -720;
  const maxX = 4300;
  const minZ = -2700;
  const maxZ = 2700;
  const step = 7;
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
        if (x < -520) continue;
      } else if (x < -280) {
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
        clamp((x - 180) / 2100, 0, 1) * 0.55 +
        clamp((-z - 200) / 1600, 0, 1) * 0.25 +
        clamp((z - 400) / 1400, 0, 1) * 0.2;
      const depth = smoothstep(8, 220, shoreDist);
      indexOf[id] = positions.length / 3;
      positions.push(x, WATER_Y - depth * 0.08, z);
      waterColorAt(shoreDist, horizonT, tint);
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
    const g = Math.exp(-(de * de + ds * ds));
    h = Math.max(h, p.base + (p.h - p.base) * g);
    if (p.saddle) {
      const se = (east - p.saddle.e) / p.saddle.rx;
      const ss = (south - p.saddle.s) / p.saddle.rz;
      const sg = Math.exp(-(se * se + ss * ss));
      h = Math.max(h, p.saddle.h * sg + p.base * (1 - sg) * 0.15);
    }
  }
  return h;
}

function buildMassif(peaks, bounds, step, palette) {
  const { e0, e1, s0, s1 } = bounds;
  const cols = Math.ceil((e1 - e0) / step) + 1;
  const rows = Math.ceil((s1 - s0) / step) + 1;
  const pos = [];
  const col = [];
  const idx = [];
  const near = new THREE.Color(palette.near);
  const peak = new THREE.Color(palette.peak);
  const haze = new THREE.Color(palette.haze);
  const tmp = new THREE.Color();
  const heights = [];

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const east = e0 + i * step;
      const south = s0 + j * step;
      let hM = massifHeight(east, south, peaks);
      const n = (hash2(east * 0.07, south * 0.07) - 0.5) * 18 + (hash2(east * 0.19, south * 0.13) - 0.5) * 8;
      hM = Math.max(0, hM + (hM > 12 ? n : 0));
      const fade =
        smoothstep(e0, e0 + 90, east) *
        smoothstep(e1, e1 - 90, east) *
        smoothstep(s0, s0 + 90, south) *
        smoothstep(s1, s1 - 90, south);
      hM *= fade;
      heights.push(hM);
      const [x, z] = surveyToScene(east, south);
      const y = 0.15 + hM * SCALE * 0.58;
      pos.push(x, y, z);
      const t = clamp(hM / 640, 0, 1);
      tmp.copy(near).lerp(peak, smoothstep(0.18, 0.72, t)).lerp(haze, palette.hazeAmt);
      col.push(tmp.r, tmp.g, tmp.b);
    }
  }

  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      if (heights[a] < 3 && heights[b] < 3 && heights[c] < 3 && heights[d] < 3) continue;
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

function addFarBank(group, mats, surveyLine, inlandM, name, axis = 'east') {
  if (!surveyLine || surveyLine.length < 2) return [];
  const shore = densify(surveyLine, 18);
  const shift = (p, distM) => {
    if (axis === 'east') return [p[0] + distM, p[1]];
    if (axis === 'north') return [p[0], p[1] - distM];
    return [p[0], p[1] + distM];
  };
  const sea = shore.map((p) => surveyToScene(...shift(p, -48)));
  const crest = shore.map((p) => surveyToScene(...shift(p, 4)));
  const inland = shore.map((p) => surveyToScene(...shift(p, inlandM)));
  addMesh(group, ribbonGeometry(sea, crest, WATER_Y + 0.04, 0.78), mats.reclamation, name + '-reclamation');
  addMesh(group, ribbonGeometry(crest, inland, 0.78, 3.4), mats.farShore, name);
  return shore.map((p) => surveyToScene(p[0], p[1]));
}

function addMaOnShanTown(group, mats, eastShore) {
  const town = new THREE.Group();
  town.name = 'ma-on-shan-waterfront';
  const matsCycle = [mats.towerA, mats.towerB, mats.towerC, mats.towerGlass];
  let n = 0;
  for (let i = 2; i < eastShore.length - 2; i += 2) {
    const p = eastShore[i];
    if (p[1] < 820 || p[1] > 1720) continue;
    for (let k = 0; k < 5; k++) {
      const east = p[0] + 26 + k * 16 + hash2(i, k) * 6;
      const south = p[1] + (k - 2) * 10 + hash2(k, i) * 5;
      const [x, z] = surveyToScene(east, south);
      const floors = 18 + Math.floor(hash2(east, south) * 24);
      const h = 12 + floors * 0.92;
      const w = 5.4 + hash2(south, east) * 3.1;
      const d = 4.8 + hash2(east + 3, south) * 2.6;
      const tower = box(w, h, d, matsCycle[n % matsCycle.length], x, 1.55 + h / 2, z, 0.04 * (k - 1.5));
      tower.castShadow = false;
      town.add(tower);
      town.add(box(w * 0.9, 0.32, d * 0.9, mats.roofTile, x, 1.55 + h + 0.12, z));
      n++;
    }
  }
  group.add(town);
}

function addHorizon(group, mats, data) {
  const eastShore = (data.oppositeShore || []).filter((p) => p[1] >= 620 && p[1] <= 1880);
  const farEast = addFarBank(group, mats, eastShore, 260, 'ma-on-shan-shore', 'east');
  addMaOnShanTown(group, mats, densify(eastShore, 22));

  const mos = buildMassif(
    [
      { e: 2688, s: 1048, h: 677, base: 18, rx: 420, rz: 360 },
      { e: 2860, s: 1248, h: 692, base: 22, rx: 300, rz: 250 },
      {
        e: 3048,
        s: 1492,
        h: 702,
        base: 20,
        rx: 340,
        rz: 280,
        saddle: { e: 2954, s: 1372, h: 455, rx: 160, rz: 130 },
      },
      { e: 3188, s: 1688, h: 540, base: 16, rx: 340, rz: 280 },
      { e: 2760, s: 1880, h: 310, base: 12, rx: 300, rz: 260 },
    ],
    { e0: 2280, e1: 3520, s0: 780, s1: 2140 },
    28,
    { near: 0x4f6d52, peak: 0x7d8b86, haze: 0x8aa0aa, hazeAmt: 0.28 }
  );
  keepHorizonVisible(addMesh(group, mos, mats.hillNear, 'ma-on-shan-massif'));

  const mosBack = buildMassif(
    [
      { e: 3320, s: 1180, h: 610, base: 30, rx: 380, rz: 420 },
      { e: 3440, s: 1520, h: 640, base: 28, rx: 400, rz: 380 },
    ],
    { e0: 3000, e1: 3720, s0: 860, s1: 1960 },
    36,
    { near: 0x5d7880, peak: 0x8aa0aa, haze: 0x9aafb8, hazeAmt: 0.46 }
  );
  keepHorizonVisible(addMesh(group, mosBack, mats.hillFar, 'ma-on-shan-back-ridge'));

  const northShore = [
    [980, 620],
    [1180, 360],
    [1420, 80],
    [1760, -180],
    [2140, -340],
    [2580, -300],
    [3020, -80],
    [3334, 40],
  ];
  const farNorth = addFarBank(group, mats, northShore, 420, 'tolo-north-shore', 'north');

  const pslPeaks = [
    { e: 620, s: -780, h: 590, base: 48, rx: 210, rz: 260 },
    { e: 760, s: -750, h: 529, base: 46, rx: 150, rz: 230 },
    { e: 890, s: -800, h: 543, base: 46, rx: 150, rz: 230 },
    { e: 1020, s: -760, h: 522, base: 44, rx: 145, rz: 220 },
    { e: 1145, s: -810, h: 508, base: 44, rx: 145, rz: 220 },
    { e: 1270, s: -765, h: 489, base: 42, rx: 140, rz: 210 },
    { e: 1395, s: -805, h: 513, base: 42, rx: 145, rz: 220 },
    { e: 1520, s: -760, h: 511, base: 42, rx: 170, rz: 230 },
  ];
  const psl = buildMassif(
    pslPeaks,
    { e0: 280, e1: 1860, s0: -1120, s1: -280 },
    26,
    { near: 0x4e6a74, peak: 0x7f96a0, haze: 0x8ea4ae, hazeAmt: 0.38 }
  );
  keepHorizonVisible(addMesh(group, psl, mats.hillFar, 'pat-sin-leng-ridge'));

  const southShore = (data.southShore || []).filter((p) => p[1] >= 2560 && p[0] >= -200);
  const farSouth = addFarBank(group, mats, southShore.slice(0, 18), 200, 'shing-mun-south-shore', 'south');

  const shaTin = buildMassif(
    [
      { e: 420, s: 3680, h: 180, base: 10, rx: 520, rz: 280 },
      { e: 980, s: 3920, h: 220, base: 12, rx: 480, rz: 300 },
      { e: -80, s: 3540, h: 140, base: 8, rx: 360, rz: 240 },
    ],
    { e0: -420, e1: 1500, s0: 3280, s1: 4300 },
    40,
    { near: 0x6a7f72, peak: 0x8b9aa0, haze: 0x9aadb4, hazeAmt: 0.42 }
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
  const waterGeo = buildUnifiedWater(shore, [horizon.farEast, horizon.farNorth, horizon.farSouth].filter((l) => l && l.length));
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
