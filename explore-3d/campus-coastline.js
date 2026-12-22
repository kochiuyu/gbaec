/**
 * Surveyed Tolo Harbour coastline for the CUHK explore-3d map.
 * Shore rings come from harbour-dispatch HarbourCoast.rings() (OSM, ODbL).
 * Transform matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 */
import * as THREE from 'three';

const SCALE = 0.55;
const ANCHOR_E = 636;
const ANCHOR_S = 2529;
const CYT_Z = 50;

const WATER_Y = -0.5;
const WATER_DEEP = 0x2b6d96;
const WATER_SHEEN = 0x337ca8;
const PROMENADE_Y = 0.32;
const SEAWALL_TOP = 0.58;
const SEAWALL_BOT = -0.98;

export function surveyToScene(east, south) {
  return [(east - ANCHOR_E) * SCALE, CYT_Z + (south - ANCHOR_S) * SCALE];
}

function lerp(a, b, t) {
  return a + (b - a) * t;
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
  // OSM coastline walks around the new-pier deck. Keep a continuous seawall
  // and place the pier as its own surveyed structure.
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
  // Shore runs south → north. Seaward (harbour) is to the right: east.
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

function shapeFromSceneRing(ring) {
  const shape = new THREE.Shape();
  ring.forEach((p, i) => {
    if (i === 0) shape.moveTo(p[0], -p[1]);
    else shape.lineTo(p[0], -p[1]);
  });
  shape.closePath();
  return shape;
}

function makeWaterMaps() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  const img = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const n =
        0.55 +
        0.18 * Math.sin(x * 0.11 + y * 0.07) +
        0.12 * Math.sin(x * 0.27 - y * 0.19) +
        0.08 * Math.sin((x + y) * 0.41);
      const v = Math.max(0, Math.min(255, Math.round(n * 255)));
      const i = (y * 256 + x) * 4;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

function makeMaterials() {
  const ripple = makeWaterMaps();
  return {
    water: new THREE.MeshStandardMaterial({
      color: WATER_DEEP,
      roughness: 0.16,
      metalness: 0.32,
      roughnessMap: ripple,
      envMapIntensity: 0.95,
    }),
    sheen: new THREE.MeshStandardMaterial({
      color: WATER_SHEEN,
      roughness: 0.08,
      metalness: 0.42,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xc5c0b6, roughness: 0.86 }),
    seawall: new THREE.MeshStandardMaterial({ color: 0x9d9890, roughness: 0.9 }),
    coping: new THREE.MeshStandardMaterial({ color: 0xd8d2c6, roughness: 0.72 }),
    promenade: new THREE.MeshStandardMaterial({ color: 0xc4a07a, roughness: 0.88 }),
    granite: new THREE.MeshStandardMaterial({ color: 0x7d776f, roughness: 0.94 }),
    rail: new THREE.MeshStandardMaterial({ color: 0xc5ced4, roughness: 0.38, metalness: 0.55 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xd9dee2, roughness: 0.4, metalness: 0.35 }),
    lampHead: new THREE.MeshStandardMaterial({
      color: 0xf2efe4,
      roughness: 0.28,
      metalness: 0.12,
      emissive: 0xf0e2b8,
      emissiveIntensity: 0.18,
    }),
    pierDeck: new THREE.MeshStandardMaterial({ color: 0xb08968, roughness: 0.78 }),
    pierRoof: new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.55 }),
    pierCol: new THREE.MeshStandardMaterial({ color: 0x7eafc8, roughness: 0.48, metalness: 0.12 }),
    pierSign: new THREE.MeshStandardMaterial({ color: 0xd7e6ee, roughness: 0.5 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xd5dbe0, roughness: 0.32, metalness: 0.62 }),
    floatDeck: new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.55, metalness: 0.18 }),
    canopy: new THREE.MeshStandardMaterial({ color: 0xf3f1ea, roughness: 0.42 }),
    hill: new THREE.MeshStandardMaterial({
      color: 0x6d8494,
      roughness: 1,
      metalness: 0,
      fog: true,
      flatShading: true,
    }),
    hillFar: new THREE.MeshStandardMaterial({
      color: 0x8ea3b0,
      roughness: 1,
      metalness: 0,
      fog: true,
      flatShading: true,
    }),
    farShore: new THREE.MeshStandardMaterial({ color: 0x9aaf86, roughness: 0.95, fog: true }),
  };
}

function addMesh(group, geo, mat, name) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.userData.noCast = true;
  if (name) mesh.name = name;
  return group.add(mesh), mesh;
}

function box(w, h, d, mat, x, y, z, yaw = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = yaw;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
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
  // Survey yaw is atan2(south, east); scene yaw is atan2(x, z) = atan2(east, south) wait:
  // scene +X = east, +Z = south, so survey (east, south) maps with yaw_scene = atan2(dx_scene, dz_scene).
  const yaw = Math.atan2(ca, sa);
  return { x, z, len: len * SCALE, wid: wid * SCALE, yaw, ce, cs };
}

function addCoveredPier(group, mats, ring, title) {
  const pier = new THREE.Group();
  pier.name = title;
  const ax = ringAxes(ring);
  const deckLen = Math.max(ax.len, 18) + 7;
  const deckWid = Math.max(ax.wid, 4.4);
  const deck = box(deckWid, 0.22, deckLen, mats.pierDeck, ax.x, WATER_Y + 0.78, ax.z, ax.yaw);
  pier.add(deck);
  const roof = box(deckWid + 0.5, 0.12, deckLen - 1.2, mats.pierRoof, ax.x + Math.sin(ax.yaw) * 0.8, WATER_Y + 2.62, ax.z + Math.cos(ax.yaw) * 0.8, ax.yaw);
  pier.add(roof);
  const approach = box(
    4.2,
    0.18,
    10,
    mats.promenade,
    ax.x - Math.sin(ax.yaw) * (deckLen * 0.48),
    PROMENADE_Y + 0.12,
    ax.z - Math.cos(ax.yaw) * (deckLen * 0.48),
    ax.yaw
  );
  pier.add(approach);
  const cols = 6;
  for (let i = 0; i < cols; i++) {
    const t = (i / (cols - 1) - 0.5) * (ax.len - 0.8);
    for (const side of [-1, 1]) {
      const lx = side * (ax.wid * 0.42);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.78, 8), mats.pierCol);
      const ox = Math.cos(ax.yaw) * lx + Math.sin(ax.yaw) * t;
      const oz = -Math.sin(ax.yaw) * lx + Math.cos(ax.yaw) * t;
      col.position.set(ax.x + ox, WATER_Y + 1.62, ax.z + oz);
      col.castShadow = true;
      pier.add(col);
    }
  }
  const sign = box(ax.wid * 0.92, 0.42, 0.06, mats.pierSign, ax.x, WATER_Y + 2.18, ax.z, ax.yaw);
  pier.add(sign);
  for (const side of [-1, 1]) {
    const rail = box(0.05, 0.42, ax.len - 0.3, mats.steel, 0, 0, 0, ax.yaw);
    const lx = side * (ax.wid * 0.48);
    rail.position.set(
      ax.x + Math.cos(ax.yaw) * lx,
      WATER_Y + 1.08,
      ax.z - Math.sin(ax.yaw) * lx
    );
    pier.add(rail);
  }
  const pileN = 5;
  for (let i = 0; i < pileN; i++) {
    const t = (i / (pileN - 1) - 0.5) * (ax.len - 0.6);
    for (const side of [-0.32, 0.32]) {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.5, 7), mats.concrete);
      pile.position.set(
        ax.x + Math.sin(ax.yaw) * t + Math.cos(ax.yaw) * side * ax.wid,
        WATER_Y - 0.15,
        ax.z + Math.cos(ax.yaw) * t - Math.sin(ax.yaw) * side * ax.wid
      );
      pier.add(pile);
    }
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

  const canopy = box(5.2, 0.14, 6.2, mats.canopy, sx, PROMENADE_Y + 2.7, sz, ax.yaw);
  pier.add(canopy);
  for (const [dx, dz] of [[-1.8, -2.2], [1.8, -2.2], [-1.8, 2.2], [1.8, 2.2]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 2.55, 8), mats.steel);
    col.position.set(sx + dx, PROMENADE_Y + 1.28, sz + dz);
    pier.add(col);
  }
  const sign = box(4.4, 0.46, 0.1, mats.pierSign, sx, PROMENADE_Y + 2.32, sz - 2.8, ax.yaw);
  pier.add(sign);

  const gangLen = Math.max(8.5, Math.hypot(ax.x - sx, ax.z - sz) + 2);
  const gangYaw = Math.atan2(ax.x - sx, ax.z - sz);
  const gang = box(1.8, 0.12, gangLen, mats.canopy, (sx + ax.x) / 2, WATER_Y + 1.02, (sz + ax.z) / 2, gangYaw);
  pier.add(gang);
  const gangRailL = box(0.06, 0.55, gangLen, mats.steel, (sx + ax.x) / 2 + 0.85, WATER_Y + 1.38, (sz + ax.z) / 2, gangYaw);
  pier.add(gangRailL);

  const deckW = Math.max(ax.wid, 5.2);
  const deckL = Math.max(ax.len, 14);
  const deck = box(deckW, 0.2, deckL, mats.floatDeck, ax.x, WATER_Y + 0.48, ax.z, ax.yaw);
  pier.add(deck);
  const platRoof = box(deckW * 0.72, 0.1, deckL * 0.55, mats.canopy, ax.x, WATER_Y + 2.15, ax.z, ax.yaw);
  pier.add(platRoof);
  const railL = box(0.06, 0.62, deckL - 0.3, mats.steel, 0, 0, 0, ax.yaw);
  railL.position.set(ax.x + Math.cos(ax.yaw) * (deckW * 0.48), WATER_Y + 0.86, ax.z - Math.sin(ax.yaw) * (deckW * 0.48));
  pier.add(railL);
  const railR = railL.clone();
  railR.position.set(ax.x - Math.cos(ax.yaw) * (deckW * 0.48), WATER_Y + 0.86, ax.z + Math.sin(ax.yaw) * (deckW * 0.48));
  pier.add(railR);

  const landingCanopy = box(3.2, 0.1, 3.6, mats.canopy, lx + 1.6, PROMENADE_Y + 2.4, lz, 0.1);
  pier.add(landingCanopy);

  group.add(pier);
  return pier;
}

function addLandingSteps(group, mats, east, south, name) {
  const g = new THREE.Group();
  g.name = name;
  const [x, z] = surveyToScene(east, south);
  for (let i = 0; i < 6; i++) {
    const step = box(2.4, 0.12, 0.55, mats.concrete, x + 1.1 + i * 0.42, PROMENADE_Y - 0.08 - i * 0.16, z);
    g.add(step);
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

function harbourRing(data) {
  const west = stripPierJut(data.cuhkShore).filter((p) => p[1] >= 200 && p[1] <= 3020);
  const ring = [];
  for (const p of west) ring.push(surveyToScene(p[0] + 2, p[1]));
  ring.push(surveyToScene(900, -800));
  ring.push(surveyToScene(2800, -1200));
  ring.push(surveyToScene(6200, -800));
  ring.push(surveyToScene(6400, 1800));
  ring.push(surveyToScene(5200, 3600));
  ring.push(surveyToScene(2200, 4200));
  ring.push(surveyToScene(1180, 3600));
  return ring;
}

function silhouetteWall(points, heightFn, inland, axis) {
  const pos = [];
  const idx = [];
  points.forEach((p, i) => {
    const h = heightFn(p, i, points.length);
    const east = axis === 'east' ? p[0] + inland : p[0];
    const south = axis === 'north' ? p[1] - inland : p[1];
    const [x, z] = surveyToScene(east, south);
    pos.push(x, 0.8, z, x, h, z);
  });
  for (let i = 0; i < points.length - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function addHorizon(group, mats, data) {
  const eastShore = densify(
    data.oppositeShore.filter((p) => p[1] >= 700 && p[1] <= 1750),
    28
  );
  const bankInner = eastShore.map((p) => surveyToScene(p[0] - 6, p[1]));
  const bankOuter = eastShore.map((p) => surveyToScene(p[0] + 160, p[1]));
  addMesh(group, ribbonGeometry(bankInner, bankOuter, 0.2, 2.4), mats.farShore, 'ma-on-shan-shore');

  const mos = silhouetteWall(
    eastShore,
    (p) => {
      const peak = Math.exp(-Math.pow((p[1] - 1410) / 260, 2));
      const left = Math.exp(-Math.pow((p[1] - 1185) / 150, 2));
      const right = Math.exp(-Math.pow((p[1] - 1585) / 140, 2));
      return 34 + 96 * peak + 42 * left + 32 * right + 8 * Math.sin(p[1] / 42);
    },
    280,
    'east'
  );
  const mosFar = silhouetteWall(
    eastShore,
    (p) => {
      const peak = Math.exp(-Math.pow((p[1] - 1360) / 340, 2));
      return 40 + 112 * peak + 10 * Math.sin(p[1] / 70);
    },
    520,
    'east'
  );
  const nearMesh = addMesh(group, mos, mats.hill, 'ma-on-shan-silhouette');
  nearMesh.material.side = THREE.DoubleSide;
  const farMesh = addMesh(group, mosFar, mats.hillFar, 'ma-on-shan-silhouette-far');
  farMesh.material.side = THREE.DoubleSide;

}

export function hideCrudeHarbour(campusRoot) {
  if (!campusRoot) return;
  campusRoot.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    if (obj.name === 'tolo-harbour' || obj.name === 'tolo-shore') {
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

export function createCampusCoastline(data, opts = {}) {
  const group = new THREE.Group();
  group.name = 'cuhk-tolo-coastline';
  const mats = makeMaterials();
  const getGroundY = opts.getGroundY;

  hideCrudeHarbour(opts.campusRoot);

  const shoreSurvey = chaikin(
    densify(
      stripPierJut(data.cuhkShore).filter((p) => p[1] >= 860 && p[1] <= 2860),
      8
    ),
    1
  );
  const shore = toSceneLine(shoreSurvey);
  const land = offsetLine(shore, 11.5, 'land');
  const crest = offsetLine(shore, 0.15, 'sea');
  const toe = offsetLine(shore, 1.35, 'sea');
  const riprap = offsetLine(shore, 3.4, 'sea');
  const promenadeOuter = offsetLine(shore, 0.05, 'land');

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

  const waterRing = harbourRing(data);
  const waterGeo = new THREE.ShapeGeometry(shapeFromSceneRing(waterRing));
  waterGeo.rotateX(-Math.PI / 2);
  const water = addMesh(group, waterGeo, mats.water, 'tolo-harbour-water');
  water.position.y = WATER_Y;
  const sheen = addMesh(group, waterGeo.clone(), mats.sheen, 'tolo-harbour-sheen');
  sheen.position.y = WATER_Y + 0.03;

  addHorizon(group, mats, data);

  addCoveredPier(group, mats, data.piers.maLiuShuiFerryPier, 'ma-liu-shui-ferry-pier');
  addNewPier(group, mats, data.piers.maLiuShuiNewFerryPier, data.piers.landingNo1);
  addLandingSteps(group, mats, data.piers.landingNo1[0] + 8, data.piers.landingNo1[1], 'ma-liu-shui-landing-steps');
  addLandingSteps(group, mats, data.waterSportsCentre[0] + 18, data.waterSportsCentre[1], 'cuhk-water-sports-landing');

  group.userData.shore = shore;
  group.userData.waterY = WATER_Y;
  return group;
}
