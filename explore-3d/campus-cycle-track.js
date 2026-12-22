/**
 * Tolo Harbour Cycling Track along the CUHK / Pak Shek Kok waterfront.
 * Standalone module: red two-way cycle track, seaside promenade, planter kerb,
 * lamps, benches, rest pavilions, and Ma Liu Shui bicycle racks.
 *
 * Scene transform matches Rev 91 / campus.js / campus-coastline.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 *
 * Alignment hugs the surveyed seawall promenade, inland of the coping and
 * seaward of Tolo Highway / Science Park. Real HK two-way track width 3.8 m.
 */
import * as THREE from 'three';

const SCALE = 0.55;
const ANCHOR_E = 636;
const ANCHOR_S = 2529;
const CYT_Z = 50;

const PROMENADE_Y = 0.32;
const TRACK_LIFT = 0.1;
const MARK_LIFT = 0.016;

const TRACK_WIDTH_M = 3.8;
const WALK_WIDTH_M = 3.1;
const PLANTER_WIDTH_M = 0.85;
const KERB_WIDTH_M = 0.22;

const TRACK_WIDTH = TRACK_WIDTH_M * SCALE;
const WALK_WIDTH = WALK_WIDTH_M * SCALE;
const PLANTER_WIDTH = PLANTER_WIDTH_M * SCALE;
const KERB_WIDTH = KERB_WIDTH_M * SCALE;

// Inland offsets from the seawall crest, in survey metres.
const WALK_SEA_M = 0.55;
const WALK_LAND_M = WALK_SEA_M + WALK_WIDTH_M;
const PLANTER_LAND_M = WALK_LAND_M + PLANTER_WIDTH_M;
const TRACK_SEA_M = PLANTER_LAND_M + KERB_WIDTH_M;
const TRACK_LAND_M = TRACK_SEA_M + TRACK_WIDTH_M;
const TRACK_CENTRE_M = (TRACK_SEA_M + TRACK_LAND_M) * 0.5;

const CYCLE_RED = 0xb5523d;
const CYCLE_RED_DARK = 0xa94a38;
const WALK_GREY = 0xc9c3b8;
const PLANTER_GREEN = 0x6d8a4e;
const KERB_STONE = 0xd5d0c6;

export function surveyToScene(east, south) {
  return [(east - ANCHOR_E) * SCALE, CYT_Z + (south - ANCHOR_S) * SCALE];
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function dist(a, b) {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

function hash2(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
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
  // Shore runs south → north. Harbour is to the right (east).
  return { tx, tz, sx: -tz, sz: tx, lx: tz, lz: -tx };
}

function offsetLine(line, distScene, side) {
  return line.map((p, i) => {
    const f = frameAt(line, i);
    const nx = side === 'sea' ? f.sx : f.lx;
    const nz = side === 'sea' ? f.sz : f.lz;
    return [p[0] + nx * distScene, p[1] + nz * distScene];
  });
}

function cumulative(line) {
  const d = [0];
  for (let i = 1; i < line.length; i++) d.push(d[i - 1] + dist(line[i - 1], line[i]));
  return d;
}

function pointAtDistance(line, distArr, target) {
  const total = distArr[distArr.length - 1] || 1;
  const t = Math.max(0, Math.min(total, target));
  let i = 1;
  while (i < distArr.length && distArr[i] < t) i += 1;
  const i0 = Math.max(0, i - 1);
  const i1 = Math.min(line.length - 1, i);
  const span = distArr[i1] - distArr[i0] || 1;
  const u = (t - distArr[i0]) / span;
  const a = line[i0];
  const b = line[i1];
  const f = frameAt(line, i0);
  return {
    x: lerp(a[0], b[0], u),
    z: lerp(a[1], b[1], u),
    tx: f.tx,
    tz: f.tz,
    lx: f.lx,
    lz: f.lz,
    yaw: Math.atan2(f.tx, f.tz),
    dist: t,
  };
}

function ribbonGeometry(inner, outer, yInner, yOuter, vScale = 8) {
  const pos = [];
  const uv = [];
  const idx = [];
  const n = Math.min(inner.length, outer.length);
  const distArr = cumulative(inner);
  for (let i = 0; i < n; i++) {
    const yi = typeof yInner === 'function' ? yInner(inner[i], i) : yInner;
    const yo = typeof yOuter === 'function' ? yOuter(outer[i], i) : yOuter;
    pos.push(inner[i][0], yi, inner[i][1], outer[i][0], yo, outer[i][1]);
    const v = distArr[i] / vScale;
    uv.push(0, v, 1, v);
  }
  for (let i = 0; i < n - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function wallGeometry(line, yTop, yBot) {
  const pos = [];
  const idx = [];
  for (let i = 0; i < line.length; i++) {
    const yt = typeof yTop === 'function' ? yTop(line[i], i) : yTop;
    const yb = typeof yBot === 'function' ? yBot(line[i], i) : yBot;
    pos.push(line[i][0], yt, line[i][1], line[i][0], yb, line[i][1]);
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

function makeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  const img = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const n =
        0.78 +
        0.1 * Math.sin(x * 0.37 + y * 0.19) +
        0.07 * hash2(x * 0.13, y * 0.17) +
        0.05 * Math.sin((x - y) * 0.51);
      const v = Math.max(0, Math.min(255, Math.round(n * 255)));
      const i = (y * 256 + x) * 4;
      img.data[i] = v;
      img.data[i + 1] = Math.round(v * 0.92);
      img.data[i + 2] = Math.round(v * 0.88);
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makeWalkTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#c9c3b8';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(150,144,134,0.35)';
  g.lineWidth = 1;
  for (let i = 0; i <= 128; i += 16) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 128);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i);
    g.lineTo(128, i);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.4, 2.4);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeBikeDecal(flip) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 256);
  g.translate(64, 128);
  if (flip) g.scale(1, -1);
  g.fillStyle = '#f4f6f7';
  g.strokeStyle = '#f4f6f7';
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  // Direction arrow
  g.beginPath();
  g.moveTo(0, -108);
  g.lineTo(0, -62);
  g.stroke();
  g.beginPath();
  g.moveTo(0, -118);
  g.lineTo(-12, -96);
  g.lineTo(12, -96);
  g.closePath();
  g.fill();
  // Bicycle: two wheels, frame, rider hint
  g.lineWidth = 4.5;
  g.beginPath();
  g.arc(-22, 28, 16, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(24, 28, 16, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(-22, 28);
  g.lineTo(-2, 28);
  g.lineTo(10, 4);
  g.lineTo(24, 28);
  g.moveTo(-2, 28);
  g.lineTo(8, 8);
  g.lineTo(-8, 6);
  g.lineTo(-22, 28);
  g.moveTo(10, 4);
  g.lineTo(18, -6);
  g.stroke();
  g.beginPath();
  g.arc(4, -10, 6, 0, Math.PI * 2);
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeMaterials() {
  const asphalt = makeAsphaltTexture();
  return {
    track: new THREE.MeshStandardMaterial({
      color: CYCLE_RED,
      map: asphalt,
      roughness: 0.86,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: THREE.DoubleSide,
    }),
    trackDark: new THREE.MeshStandardMaterial({
      color: CYCLE_RED_DARK,
      roughness: 0.88,
      side: THREE.DoubleSide,
    }),
    walk: new THREE.MeshStandardMaterial({
      color: WALK_GREY,
      map: makeWalkTexture(),
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: THREE.DoubleSide,
    }),
    planter: new THREE.MeshStandardMaterial({ color: PLANTER_GREEN, roughness: 0.94, side: THREE.DoubleSide }),
    kerb: new THREE.MeshStandardMaterial({ color: KERB_STONE, roughness: 0.78 }),
    white: new THREE.MeshStandardMaterial({
      color: 0xf4f6f7,
      roughness: 0.48,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      side: THREE.DoubleSide,
    }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xd5dbe0, roughness: 0.38, metalness: 0.42 }),
    lampHead: new THREE.MeshStandardMaterial({
      color: 0xf3efe4,
      roughness: 0.28,
      metalness: 0.1,
      emissive: 0xf0e2b8,
      emissiveIntensity: 0.2,
    }),
    bench: new THREE.MeshStandardMaterial({ color: 0x8a6240, roughness: 0.72 }),
    benchMetal: new THREE.MeshStandardMaterial({ color: 0x6d7378, roughness: 0.4, metalness: 0.45 }),
    pavilion: new THREE.MeshStandardMaterial({ color: 0xece8df, roughness: 0.5 }),
    pavilionRoof: new THREE.MeshStandardMaterial({ color: 0xd9c4a4, roughness: 0.62 }),
    rack: new THREE.MeshStandardMaterial({ color: 0xb7c0c6, roughness: 0.34, metalness: 0.58 }),
    shrub: new THREE.MeshStandardMaterial({ color: 0x4f7a3c, roughness: 0.9 }),
  };
}

function addMesh(group, geo, mat, name, renderOrder = 1) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.userData.noCast = true;
  mesh.renderOrder = renderOrder;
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

function surfaceY(getGroundY, x, z, extra = 0) {
  const g = getGroundY ? getGroundY(x, z) : PROMENADE_Y;
  return Math.max(PROMENADE_Y, g + 0.05) + extra;
}

function trackY(getGroundY) {
  return (pt) => surfaceY(getGroundY, pt[0], pt[1], TRACK_LIFT);
}

function walkY(getGroundY) {
  return (pt) => surfaceY(getGroundY, pt[0], pt[1], 0.045);
}

function planterY(getGroundY) {
  return (pt) => surfaceY(getGroundY, pt[0], pt[1], 0.07);
}

function buildShoreSurvey(coastData) {
  const raw = (coastData && coastData.cuhkShore) || [];
  return chaikin(
    densify(
      stripPierJut(raw).filter((p) => p[1] >= 880 && p[1] <= 2840),
      6
    ),
    1
  );
}

function addDashes(group, mats, centre, getGroundY) {
  const distArr = cumulative(centre);
  const total = distArr[distArr.length - 1];
  const dash = 1.15 * SCALE;
  const gap = 2.35 * SCALE;
  const halfW = 0.055 * SCALE;
  let t = 2.2 * SCALE;
  const geos = [];
  while (t + dash < total - 1) {
    const a = pointAtDistance(centre, distArr, t);
    const b = pointAtDistance(centre, distArr, t + dash);
    const inner = [
      [a.x + a.lx * halfW, a.z + a.lz * halfW],
      [b.x + b.lx * halfW, b.z + b.lz * halfW],
    ];
    const outer = [
      [a.x - a.lx * halfW, a.z - a.lz * halfW],
      [b.x - b.lx * halfW, b.z - b.lz * halfW],
    ];
    const y = (pt) => surfaceY(getGroundY, pt[0], pt[1], TRACK_LIFT + MARK_LIFT);
    geos.push(ribbonGeometry(inner, outer, y, y, 4));
    t += dash + gap;
  }
  if (!geos.length) return;
  const merged = mergeSimple(geos);
  addMesh(group, merged, mats.white, 'cycle-track-centre-dashes', 3);
}

function mergeSimple(geometries) {
  const merged = new THREE.BufferGeometry();
  let vertCount = 0;
  let indexCount = 0;
  for (const geo of geometries) {
    vertCount += geo.getAttribute('position').count;
    indexCount += geo.index ? geo.index.count : geo.getAttribute('position').count;
  }
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = new Uint32Array(indexCount);
  let vOffset = 0;
  let iOffset = 0;
  for (const geo of geometries) {
    const pos = geo.getAttribute('position');
    const nor = geo.getAttribute('normal');
    const uv = geo.getAttribute('uv');
    positions.set(pos.array, vOffset * 3);
    if (nor) normals.set(nor.array, vOffset * 3);
    if (uv) uvs.set(uv.array, vOffset * 2);
    if (geo.index) {
      for (let i = 0; i < geo.index.count; i++) indices[iOffset + i] = geo.index.array[i] + vOffset;
      iOffset += geo.index.count;
    }
    vOffset += pos.count;
    geo.dispose();
  }
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

function addEdgeLines(group, mats, seaEdge, landEdge, getGroundY) {
  const half = 0.07 * SCALE;
  const seaInner = offsetAlong(seaEdge, half, true);
  const seaOuter = offsetAlong(seaEdge, half, false);
  const landInner = offsetAlong(landEdge, half, true);
  const landOuter = offsetAlong(landEdge, half, false);
  const y = (pt) => surfaceY(getGroundY, pt[0], pt[1], TRACK_LIFT + MARK_LIFT);
  addMesh(group, ribbonGeometry(seaInner, seaOuter, y, y, 6), mats.white, 'cycle-track-edge-sea', 3);
  addMesh(group, ribbonGeometry(landInner, landOuter, y, y, 6), mats.white, 'cycle-track-edge-land', 3);
}

function offsetAlong(line, distScene, towardLand) {
  return line.map((p, i) => {
    const f = frameAt(line, i);
    const s = towardLand ? 1 : -1;
    return [p[0] + f.lx * distScene * s, p[1] + f.lz * distScene * s];
  });
}

function addBikeDecals(group, centre, getGroundY) {
  const distArr = cumulative(centre);
  const total = distArr[distArr.length - 1];
  const step = 28 * SCALE;
  const lane = TRACK_WIDTH * 0.24;
  const texA = makeBikeDecal(false);
  const texB = makeBikeDecal(true);
  const matA = new THREE.MeshBasicMaterial({
    map: texA,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    side: THREE.DoubleSide,
  });
  const matB = matA.clone();
  matB.map = texB;
  const geo = new THREE.PlaneGeometry(1.05 * SCALE, 2.15 * SCALE);
  geo.rotateX(-Math.PI / 2);
  let t = 16 * SCALE;
  let n = 0;
  while (t < total - 10 * SCALE) {
    const p = pointAtDistance(centre, distArr, t);
    for (const [side, mat, flipYaw] of [
      [1, matA, 0],
      [-1, matB, Math.PI],
    ]) {
      const mesh = new THREE.Mesh(geo, mat);
      const x = p.x + p.lx * lane * side;
      const z = p.z + p.lz * lane * side;
      mesh.position.set(x, surfaceY(getGroundY, x, z, TRACK_LIFT + MARK_LIFT + 0.004), z);
      mesh.rotation.y = p.yaw + flipYaw;
      mesh.renderOrder = 4;
      mesh.userData.noCast = true;
      mesh.name = 'cycle-track-bike-mark';
      group.add(mesh);
    }
    t += step;
    n += 1;
  }
  return n;
}

function addKerbWall(group, mats, line, getGroundY, name) {
  const yTop = (pt) => surfaceY(getGroundY, pt[0], pt[1], 0.11);
  const yBot = (pt) => surfaceY(getGroundY, pt[0], pt[1], 0.04);
  addMesh(group, wallGeometry(line, yTop, yBot), mats.kerb, name, 2);
}

function addPlanterShrubs(group, mats, planterCentre) {
  const geo = new THREE.IcosahedronGeometry(0.22, 0);
  const count = Math.max(8, Math.floor(planterCentre.length / 3));
  const mesh = new THREE.InstancedMesh(geo, mats.shrub, count);
  const dummy = new THREE.Object3D();
  let n = 0;
  for (let i = 2; i < planterCentre.length - 2 && n < count; i += 3) {
    const p = planterCentre[i];
    dummy.position.set(p[0], surfaceY(null, p[0], p[1], 0.22), p[1]);
    const s = 0.75 + hash2(p[0], p[1]) * 0.45;
    dummy.scale.set(s, s * 0.7, s);
    dummy.rotation.set(0, hash2(p[1], p[0]) * 3, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(n++, dummy.matrix);
  }
  mesh.count = n;
  mesh.castShadow = true;
  mesh.name = 'cycle-track-planter-shrubs';
  group.add(mesh);
}

function addLampsBenches(group, mats, planterCentre, getGroundY) {
  const distArr = cumulative(planterCentre);
  const total = distArr[distArr.length - 1];
  const lampPole = new THREE.CylinderGeometry(0.055, 0.065, 2.55, 8);
  const lampHead = new THREE.CylinderGeometry(0.34, 0.34, 0.07, 14);
  let t = 10 * SCALE;
  let lampI = 0;
  while (t < total - 6 * SCALE) {
    const p = pointAtDistance(planterCentre, distArr, t);
    const y = surfaceY(getGroundY, p.x, p.z, 0.08);
    const pole = new THREE.Mesh(lampPole, mats.lamp);
    pole.position.set(p.x, y + 1.28, p.z);
    pole.castShadow = true;
    pole.name = 'cycle-track-lamp';
    group.add(pole);
    const head = new THREE.Mesh(lampHead, mats.lampHead);
    head.position.set(p.x, y + 2.56, p.z);
    group.add(head);
    if (lampI % 3 === 1) {
      const bx = p.x + p.lx * 0.15;
      const bz = p.z + p.lz * 0.15;
      const seat = box(0.42, 0.07, 1.15, mats.bench, bx, y + 0.28, bz, p.yaw);
      group.add(seat);
      const back = box(0.06, 0.32, 1.15, mats.bench, bx + p.lx * 0.18, y + 0.46, bz + p.lz * 0.18, p.yaw);
      group.add(back);
      for (const along of [-0.42, 0.42]) {
        const leg = box(0.08, 0.26, 0.08, mats.benchMetal, bx + p.tx * along, y + 0.13, bz + p.tz * along, p.yaw);
        group.add(leg);
      }
    }
    t += 26 * SCALE;
    lampI += 1;
  }
}

function addPavilion(group, mats, planterCentre, getGroundY, targetDist, name) {
  const distArr = cumulative(planterCentre);
  const p = pointAtDistance(planterCentre, distArr, targetDist);
  const y = surfaceY(getGroundY, p.x, p.z, 0.08);
  const pav = new THREE.Group();
  pav.name = name;
  const roof = box(2.6, 0.1, 2.1, mats.pavilionRoof, p.x, y + 2.15, p.z, p.yaw);
  pav.add(roof);
  for (const [dx, dz] of [
    [-1.05, -0.82],
    [1.05, -0.82],
    [-1.05, 0.82],
    [1.05, 0.82],
  ]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.05, 8), mats.pavilion);
    const ox = Math.cos(p.yaw) * dx + Math.sin(p.yaw) * dz;
    const oz = -Math.sin(p.yaw) * dx + Math.cos(p.yaw) * dz;
    col.position.set(p.x + ox, y + 1.05, p.z + oz);
    col.castShadow = true;
    pav.add(col);
  }
  const bench = box(1.5, 0.08, 0.38, mats.bench, p.x, y + 0.32, p.z, p.yaw);
  pav.add(bench);
  group.add(pav);
}

function addBikeRacks(group, mats, east, south, getGroundY, name) {
  const [x, z] = surveyToScene(east, south);
  const y = surfaceY(getGroundY, x, z, 0.08);
  const racks = new THREE.Group();
  racks.name = name;
  for (let i = 0; i < 6; i++) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 12, Math.PI), mats.rack);
    hoop.rotation.y = 0.15;
    hoop.position.set(x + (i - 2.5) * 0.42, y + 0.28, z);
    racks.add(hoop);
    const bike = new THREE.Group();
    const wheelL = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 6, 12), mats.rack);
    const wheelR = wheelL.clone();
    wheelL.position.set(-0.16, 0.16, 0);
    wheelR.position.set(0.16, 0.16, 0);
    const frame = box(0.28, 0.03, 0.03, mats.rack, 0, 0.22, 0);
    bike.add(wheelL, wheelR, frame);
    bike.position.set(x + (i - 2.5) * 0.42, y, z + 0.08);
    bike.rotation.y = 0.15;
    racks.add(bike);
  }
  group.add(racks);
}

function emitTrackBundle(group, mats, shore, getGroundY, prefix) {
  const walkSea = offsetLine(shore, WALK_SEA_M * SCALE, 'land');
  const walkLand = offsetLine(shore, WALK_LAND_M * SCALE, 'land');
  const planterLand = offsetLine(shore, PLANTER_LAND_M * SCALE, 'land');
  const trackSea = offsetLine(shore, TRACK_SEA_M * SCALE, 'land');
  const trackLand = offsetLine(shore, TRACK_LAND_M * SCALE, 'land');
  const centre = offsetLine(shore, TRACK_CENTRE_M * SCALE, 'land');
  const planterCentre = offsetLine(shore, ((WALK_LAND_M + PLANTER_LAND_M) * 0.5) * SCALE, 'land');

  addMesh(group, ribbonGeometry(walkLand, walkSea, walkY(getGroundY), walkY(getGroundY), 5), mats.walk, prefix + '-promenade', 1);
  addMesh(group, ribbonGeometry(planterLand, walkLand, planterY(getGroundY), planterY(getGroundY), 5), mats.planter, prefix + '-planter', 1);
  addMesh(group, ribbonGeometry(trackLand, trackSea, trackY(getGroundY), trackY(getGroundY), 6), mats.track, prefix + '-surface', 2);
  addKerbWall(group, mats, walkLand, getGroundY, prefix + '-kerb-sea');
  addKerbWall(group, mats, trackSea, getGroundY, prefix + '-kerb-track');
  addEdgeLines(group, mats, trackSea, trackLand, getGroundY);
  addDashes(group, mats, centre, getGroundY);
  addBikeDecals(group, centre, getGroundY);
  return { centre, planterCentre, trackSea, trackLand };
}

function spurShoreFromSurvey(points) {
  return toSceneLine(chaikin(densify(points, 5), 1));
}

function addConnectorSpur(group, mats, surveyPts, getGroundY, name) {
  if (!surveyPts || surveyPts.length < 2) return;
  const line = spurShoreFromSurvey(surveyPts);
  // Treat the spur polyline as a centreline: offset half-width each side.
  const left = line.map((p, i) => {
    const f = frameAt(line, i);
    return [p[0] + f.lx * TRACK_WIDTH * 0.5, p[1] + f.lz * TRACK_WIDTH * 0.5];
  });
  const right = line.map((p, i) => {
    const f = frameAt(line, i);
    return [p[0] - f.lx * TRACK_WIDTH * 0.5, p[1] - f.lz * TRACK_WIDTH * 0.5];
  });
  addMesh(group, ribbonGeometry(left, right, trackY(getGroundY), trackY(getGroundY), 6), mats.track, name, 2);
  addDashes(group, mats, line, getGroundY);
  addEdgeLines(group, mats, right, left, getGroundY);
}

function distToSegment(px, pz, a, b) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / len2));
  return Math.hypot(px - (a[0] + dx * t), pz - (a[1] + dz * t));
}

function distToLine(east, south, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    best = Math.min(best, distToSegment(east, south, line[i], line[i + 1]));
  }
  return best;
}

const MAIN_SURVEY_FALLBACK = [
  [880, 889], [917, 924], [972, 976], [1038, 1061], [1074, 1139], [1092, 1217],
  [1099, 1291], [1098, 1334], [1087, 1403], [1058, 1479], [1036, 1524], [1039, 1634],
  [1050, 1864], [1047, 1883], [1015, 1964], [1004, 1986], [1009, 2018], [988, 2058],
  [1031, 2091], [1049, 2177], [1054, 2217], [1062, 2243], [1056, 2260], [1011, 2428],
  [961, 2558], [942, 2563], [949, 2682], [1025, 2750], [1076, 2790], [1132, 2844],
];

export const CYCLE_TRACK_SURVEY = MAIN_SURVEY_FALLBACK;

export const CYCLE_TRACK_EXCLUSIONS = [
  {
    id: 'tolo-harbour-cycle-track',
    halfWidthM: 9.5,
    points: MAIN_SURVEY_FALLBACK,
  },
];

export function pointOnCycleTrack(east, south, pad = 0) {
  return distToLine(east, south, MAIN_SURVEY_FALLBACK) <= 9.5 + pad;
}

/**
 * @param {{
 *   coastData?: object,
 *   coastlineRoot?: THREE.Object3D,
 *   getGroundY?: Function,
 *   surveyToScene?: Function,
 * }} context
 */
export function createCampusCycleTrack(context = {}) {
  const group = new THREE.Group();
  group.name = 'tolo-harbour-cycle-track';
  const mats = makeMaterials();
  const getGroundY = context.getGroundY;
  const coastData = context.coastData;
  const shore =
    (context.coastlineRoot && context.coastlineRoot.userData && context.coastlineRoot.userData.shore) ||
    toSceneLine(buildShoreSurvey(coastData || { cuhkShore: MAIN_SURVEY_FALLBACK }));

  const bundle = emitTrackBundle(group, mats, shore, getGroundY, 'tolo-cycle-track');
  addPlanterShrubs(group, mats, bundle.planterCentre);
  addLampsBenches(group, mats, bundle.planterCentre, getGroundY);

  const distArr = cumulative(bundle.planterCentre);
  const total = distArr[distArr.length - 1];
  addPavilion(group, mats, bundle.planterCentre, getGroundY, total * 0.18, 'pak-shek-kok-rest-pavilion');
  addPavilion(group, mats, bundle.planterCentre, getGroundY, total * 0.52, 'ma-liu-shui-rest-pavilion');
  addPavilion(group, mats, bundle.planterCentre, getGroundY, total * 0.78, 'university-station-rest-pavilion');

  // Short connector spurs: Ma Liu Shui pier landing, and inland toward Chak Cheung /
  // University Station, stopping seaward of the Tolo Highway corridor.
  addConnectorSpur(
    group,
    mats,
    [
      [1048, 2248],
      [1036, 2304],
      [1026, 2360],
    ],
    getGroundY,
    'cycle-spur-ma-liu-shui-pier'
  );
  addConnectorSpur(
    group,
    mats,
    [
      [1006, 2424],
      [988, 2410],
      [972, 2394],
    ],
    getGroundY,
    'cycle-spur-chak-cheung-station'
  );

  addBikeRacks(group, mats, 1018, 2372, getGroundY, 'cycle-racks-ma-liu-shui-pier');
  addBikeRacks(group, mats, 978, 2518, getGroundY, 'cycle-racks-university-station');

  group.userData.shore = shore;
  group.userData.centre = bundle.centre;
  group.userData.trackWidthM = TRACK_WIDTH_M;
  return group;
}

export default createCampusCycleTrack;
