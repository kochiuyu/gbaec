/**
 * Tolo Harbour Cycling Track along the CUHK / Pak Shek Kok waterfront.
 * Standalone module: terracotta two-way cycle track, pale-stone promenade,
 * Pak Shek Kok lawns, seawall railings, lamps, benches, rest pavilions,
 * and Ma Liu Shui bicycle racks.
 *
 * Scene transform matches Rev 91 / campus.js / campus-coastline.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 *
 * Alignment hugs the surveyed seawall promenade, inland of the coping and
 * seaward of Tolo Highway / Science Park. Real HK two-way track width 3.8 m.
 */
import * as THREE from 'three';
import { instanceRuns } from './static-batch.js';

const SCALE = 0.55;
const ANCHOR_E = 636;
const ANCHOR_S = 2529;
const CYT_Z = 50;

const PROMENADE_Y = 0.32;
const TRACK_LIFT = 0.1;
const MARK_LIFT = 0.016;

const TRACK_WIDTH_M = 3.8;
const WALK_WIDTH_M = 3.4;
const PLANTER_WIDTH_M = 1.05;
const KERB_WIDTH_M = 0.22;
const LAWN_WIDTH_M = 38.0;

const TRACK_WIDTH = TRACK_WIDTH_M * SCALE;

// Inland offsets from the seawall crest, in survey metres.
const WALK_SEA_M = 0.42;
const WALK_LAND_M = WALK_SEA_M + WALK_WIDTH_M;
const PLANTER_LAND_M = WALK_LAND_M + PLANTER_WIDTH_M;
const TRACK_SEA_M = PLANTER_LAND_M + KERB_WIDTH_M;
const TRACK_LAND_M = TRACK_SEA_M + TRACK_WIDTH_M;
const TRACK_CENTRE_M = (TRACK_SEA_M + TRACK_LAND_M) * 0.5;

const CYCLE_RED = 0xc24a32;
const CYCLE_RED_DARK = 0xa33c28;
const WALK_GREY = 0xd8d3c8;
const PLANTER_GREEN = 0x5f8a42;
const LAWN_GREEN = 0x6aa34a;
const LAWN_GREEN_DARK = 0x4f8a3c;
const KERB_STONE = 0xe4dfd4;
const RAIL_STEEL = 0xc5ced6;
const GRANITE = 0xdcd6ca;
const TIMBER = 0xb08958;
const TIMBER_DARK = 0x8a6840;
const STEEL = 0xb7c0c6;
const BOLLARD = 0x2a3036;

export function surveyToScene(east, south) {
  return [(east - ANCHOR_E) * SCALE, CYT_Z + (south - ANCHOR_S) * SCALE];
}

function sceneToSurvey(x, z) {
  return [ANCHOR_E + x / SCALE, ANCHOR_S + (z - CYT_Z) / SCALE];
}

const TOLO_COASTAL = [
  [119, 821], [260, 914], [591, 1145], [708, 1235], [760, 1285], [809, 1339],
  [860, 1414], [900, 1496], [918, 1546], [931, 1597], [945, 1660], [951, 1707],
  [957, 1757], [959, 1797], [957, 1864], [954, 1899], [936, 1998], [934, 2004],
  [877, 2315], [861, 2399], [852, 2452], [846, 2476], [838, 2517], [837, 2524],
  [790, 2769], [786, 2787],
];

const SCIENCE_PARK_FOOTPRINT = [
  [318.0, 668.0], [392.0, 648.0], [478.0, 642.0], [562.0, 646.0], [638.0, 728.0],
  [718.0, 778.0], [802.0, 818.0], [868.0, 852.0], [938.0, 902.0], [992.0, 972.0],
  [1032.0, 1054.0], [1062.0, 1154.0], [1066.0, 1254.0], [1042.0, 1332.0],
  [986.0, 1358.0], [868.0, 1352.0], [806.0, 1274.0], [746.0, 1214.0],
  [684.0, 1154.0], [622.0, 1114.0], [542.0, 1094.0], [468.0, 1034.0],
  [426.0, 974.0], [394.0, 934.0], [328.0, 896.0], [312.0, 812.0],
  [348.0, 742.0], [392.0, 698.0],
];

const VERGE_RAMPS = [
  [[954, 1899], [954, 1938], [949, 2001], [948, 2006], [947, 2022], [926, 2183], [918, 2237], [907, 2316], [907, 2324], [914, 2344]],
  [[935, 1847], [915, 1929], [902, 1979], [875, 2058], [832, 2254], [811, 2285], [780, 2309], [772, 2320]],
];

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

function makeWalkTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#ddd7cc';
  g.fillRect(0, 0, 256, 256);
  const slab = 64;
  for (let y = 0; y < 256; y += slab) {
    for (let x = 0; x < 256; x += slab) {
      const n = hash2(x * 0.17, y * 0.13);
      const tone = 208 + Math.round(n * 22);
      g.fillStyle = `rgb(${tone},${tone - 4},${tone - 12})`;
      g.fillRect(x + 1, y + 1, slab - 2, slab - 2);
      g.fillStyle = `rgba(255,255,255,${0.05 + n * 0.06})`;
      g.fillRect(x + 3, y + 3, slab - 8, 6);
    }
  }
  g.strokeStyle = 'rgba(148,142,132,0.55)';
  g.lineWidth = 2;
  for (let i = 0; i <= 256; i += slab) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 256);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i);
    g.lineTo(256, i);
    g.stroke();
  }
  for (let i = 0; i < 180; i++) {
    const x = (i * 47) % 256;
    const y = (i * 73) % 256;
    g.fillStyle = `rgba(160,154,144,${0.06 + (i % 5) * 0.02})`;
    g.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.4, 3.4);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function makeLawnTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const img = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const n =
        0.62 +
        0.16 * Math.sin(x * 0.41 + y * 0.17) +
        0.12 * hash2(x * 0.21, y * 0.19) +
        0.08 * Math.sin((x + y) * 0.33);
      const i = (y * 128 + x) * 4;
      img.data[i] = Math.round(70 + n * 48);
      img.data[i + 1] = Math.round(118 + n * 62);
      img.data[i + 2] = Math.round(52 + n * 28);
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 3.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function paintBikeGlyph(g, cx, cy, flip) {
  g.save();
  g.translate(cx, cy);
  if (flip) g.scale(1, -1);
  g.fillStyle = '#f7f8f6';
  g.strokeStyle = '#f7f8f6';
  g.lineWidth = 9;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(0, -86);
  g.lineTo(0, -40);
  g.stroke();
  g.beginPath();
  g.moveTo(0, -102);
  g.lineTo(-20, -68);
  g.lineTo(20, -68);
  g.closePath();
  g.fill();
  g.lineWidth = 7.5;
  g.beginPath();
  g.arc(-30, 38, 24, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(32, 38, 24, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(-30, 38);
  g.lineTo(-2, 38);
  g.lineTo(14, 6);
  g.lineTo(32, 38);
  g.moveTo(-2, 38);
  g.lineTo(12, 10);
  g.lineTo(-12, 8);
  g.lineTo(-30, 38);
  g.moveTo(14, 6);
  g.lineTo(26, -10);
  g.stroke();
  g.restore();
}

function makeCycleTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const g = c.getContext('2d');
  const img = g.createImageData(512, 1024);
  for (let y = 0; y < 1024; y++) {
    for (let x = 0; x < 512; x++) {
      const n =
        0.82 +
        0.08 * Math.sin(x * 0.19 + y * 0.11) +
        0.06 * hash2(x * 0.07, y * 0.09) +
        0.04 * Math.sin((x - y) * 0.31);
      const i = (y * 512 + x) * 4;
      img.data[i] = Math.round(176 + n * 38);
      img.data[i + 1] = Math.round(68 + n * 20);
      img.data[i + 2] = Math.round(44 + n * 14);
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  g.fillStyle = '#f7f8f6';
  g.fillRect(14, 0, 18, 1024);
  g.fillRect(480, 0, 18, 1024);
  for (let y = 16; y < 1024; y += 108) {
    g.fillRect(244, y, 24, 64);
  }
  paintBikeGlyph(g, 142, 268, false);
  paintBikeGlyph(g, 370, 780, true);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function makeBikeDecal(flip) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 256);
  paintBikeGlyph(g, 64, 128, flip);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeMaterials() {
  return {
    track: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: makeCycleTexture(),
      roughness: 0.78,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: THREE.DoubleSide,
    }),
    trackDark: new THREE.MeshStandardMaterial({
      color: CYCLE_RED_DARK,
      roughness: 0.84,
      side: THREE.DoubleSide,
    }),
    walk: new THREE.MeshStandardMaterial({
      color: GRANITE,
      map: makeWalkTexture(),
      roughness: 0.82,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: THREE.DoubleSide,
    }),
    planter: new THREE.MeshStandardMaterial({ color: PLANTER_GREEN, roughness: 0.94, side: THREE.DoubleSide }),
    lawn: new THREE.MeshStandardMaterial({
      color: LAWN_GREEN,
      map: makeLawnTexture(),
      roughness: 0.95,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: THREE.DoubleSide,
    }),
    lawnDark: new THREE.MeshStandardMaterial({ color: LAWN_GREEN_DARK, roughness: 0.96, side: THREE.DoubleSide }),
    kerb: new THREE.MeshStandardMaterial({ color: KERB_STONE, roughness: 0.7, metalness: 0.04 }),
    granite: new THREE.MeshStandardMaterial({ color: GRANITE, roughness: 0.74, metalness: 0.05 }),
    timber: new THREE.MeshStandardMaterial({ color: TIMBER, roughness: 0.68 }),
    timberDark: new THREE.MeshStandardMaterial({ color: TIMBER_DARK, roughness: 0.72 }),
    steel: new THREE.MeshStandardMaterial({ color: STEEL, roughness: 0.28, metalness: 0.72 }),
    bollard: new THREE.MeshStandardMaterial({ color: BOLLARD, roughness: 0.42, metalness: 0.18 }),
    bollardCap: new THREE.MeshStandardMaterial({ color: 0xd8dde0, roughness: 0.32, metalness: 0.55 }),
    bikeFrame: new THREE.MeshStandardMaterial({ color: 0x2f6f9a, roughness: 0.38, metalness: 0.35 }),
    bikeFrameAlt: new THREE.MeshStandardMaterial({ color: 0xc45a2a, roughness: 0.4, metalness: 0.28 }),
    bikeTyre: new THREE.MeshStandardMaterial({ color: 0x1c1f22, roughness: 0.78 }),
    deck: new THREE.MeshStandardMaterial({ color: 0xcfc6b4, roughness: 0.7, metalness: 0.04 }),
    white: new THREE.MeshStandardMaterial({
      color: 0xf7f8f6,
      roughness: 0.42,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      side: THREE.DoubleSide,
    }),
    rail: new THREE.MeshStandardMaterial({ color: RAIL_STEEL, roughness: 0.32, metalness: 0.62 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xd8dee3, roughness: 0.32, metalness: 0.55 }),
    lampHead: new THREE.MeshStandardMaterial({
      color: 0xf4efe2,
      roughness: 0.24,
      metalness: 0.18,
      emissive: 0xf0e2b8,
      emissiveIntensity: 0.42,
    }),
    bench: new THREE.MeshStandardMaterial({ color: 0x8a6240, roughness: 0.72 }),
    benchMetal: new THREE.MeshStandardMaterial({ color: 0x6d7378, roughness: 0.4, metalness: 0.45 }),
    pavilion: new THREE.MeshStandardMaterial({ color: 0xc5ced4, roughness: 0.34, metalness: 0.55 }),
    pavilionRoof: new THREE.MeshStandardMaterial({ color: TIMBER, roughness: 0.64 }),
    pavilionTrim: new THREE.MeshStandardMaterial({ color: 0x8d9398, roughness: 0.32, metalness: 0.48 }),
    rack: new THREE.MeshStandardMaterial({ color: 0xc5ced4, roughness: 0.26, metalness: 0.78 }),
    shrub: new THREE.MeshStandardMaterial({ color: 0x4f7a3c, roughness: 0.9 }),
    palmTrunk: new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.86 }),
    palmLeaf: new THREE.MeshStandardMaterial({ color: 0x3f7a38, roughness: 0.78, side: THREE.DoubleSide }),
    verge: new THREE.MeshStandardMaterial({
      color: 0x5f9a42,
      map: makeLawnTexture(),
      roughness: 0.95,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: THREE.DoubleSide,
    }),
    slope: new THREE.MeshStandardMaterial({ color: 0x4e8638, roughness: 0.96, side: THREE.DoubleSide }),
    path: new THREE.MeshStandardMaterial({
      color: 0xd2cdc2,
      map: makeWalkTexture(),
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: THREE.DoubleSide,
    }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x6d5438, roughness: 0.88 }),
    canopy: new THREE.MeshStandardMaterial({ color: 0x3a6e34, roughness: 0.82 }),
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

function lawnY(getGroundY) {
  return (pt) => surfaceY(getGroundY, pt[0], pt[1], 0.05);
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
  const dash = 1.85 * SCALE;
  const gap = 1.55 * SCALE;
  const halfW = 0.13 * SCALE;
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
  const half = 0.14 * SCALE;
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
  const step = 22 * SCALE;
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
  const geo = new THREE.PlaneGeometry(1.28 * SCALE, 2.45 * SCALE);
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
  const yTop = (pt) => surfaceY(getGroundY, pt[0], pt[1], 0.145);
  const yBot = (pt) => surfaceY(getGroundY, pt[0], pt[1], 0.038);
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
  const lampPole = new THREE.CylinderGeometry(0.048, 0.062, 3.55, 10);
  const lampArm = new THREE.BoxGeometry(0.07, 0.05, 0.86);
  const lampHead = new THREE.CylinderGeometry(0.34, 0.38, 0.07, 16);
  let t = 7 * SCALE;
  let lampI = 0;
  while (t < total - 6 * SCALE) {
    const p = pointAtDistance(planterCentre, distArr, t);
    const y = surfaceY(getGroundY, p.x, p.z, 0.08);
    const pole = new THREE.Mesh(lampPole, mats.lamp);
    pole.position.set(p.x, y + 1.78, p.z);
    pole.castShadow = true;
    pole.name = 'cycle-track-lamp';
    group.add(pole);
    const arm = new THREE.Mesh(lampArm, mats.lamp);
    arm.position.set(p.x - p.lx * 0.32, y + 3.52, p.z - p.lz * 0.32);
    arm.rotation.y = p.yaw;
    group.add(arm);
    const head = new THREE.Mesh(lampHead, mats.lampHead);
    head.position.set(p.x - p.lx * 0.62, y + 3.46, p.z - p.lz * 0.62);
    head.rotation.x = 0.18;
    head.name = 'promenade-lamp-disc';
    group.add(head);
    if (lampI % 2 === 1) {
      const bx = p.x + p.lx * 1.55;
      const bz = p.z + p.lz * 1.55;
      const by = surfaceY(getGroundY, bx, bz, 0.08);
      const seat = box(0.46, 0.07, 1.28, mats.timber, bx, by + 0.28, bz, p.yaw);
      seat.name = 'promenade-bench';
      group.add(seat);
      const back = box(0.06, 0.34, 1.28, mats.timber, bx + p.lx * 0.2, by + 0.48, bz + p.lz * 0.2, p.yaw);
      group.add(back);
      for (const along of [-0.46, 0.46]) {
        const leg = box(0.08, 0.26, 0.08, mats.steel, bx + p.tx * along, by + 0.13, bz + p.tz * along, p.yaw);
        group.add(leg);
      }
    }
    t += 16 * SCALE;
    lampI += 1;
  }
}

function localOffset(p, dx, dz) {
  return [
    p.x + Math.cos(p.yaw) * dx + Math.sin(p.yaw) * dz,
    p.z - Math.sin(p.yaw) * dx + Math.cos(p.yaw) * dz,
  ];
}

function addPavilion(group, mats, lawnCentre, getGroundY, targetDist, name) {
  const distArr = cumulative(lawnCentre);
  const p = pointAtDistance(lawnCentre, distArr, targetDist);
  const y = surfaceY(getGroundY, p.x, p.z, 0.08);
  const pav = new THREE.Group();
  pav.name = name;
  const deck = box(4.15, 0.1, 3.45, mats.granite, p.x, y + 0.07, p.z, p.yaw);
  pav.add(deck);
  const beamL = box(4.28, 0.1, 0.12, mats.steel, p.x, y + 2.52, p.z, p.yaw);
  pav.add(beamL);
  for (let i = -6; i <= 6; i++) {
    const slat = box(4.05, 0.05, 0.13, mats.timber, p.x, y + 2.64, p.z, p.yaw);
    const [sx, sz] = localOffset(p, 0, i * 0.24);
    slat.position.set(sx, y + 2.64, sz);
    pav.add(slat);
  }
  for (const dz of [-1.62, 1.62]) {
    const [fx, fz] = localOffset(p, 0, dz);
    const fascia = box(4.32, 0.12, 0.1, mats.steel, fx, y + 2.5, fz, p.yaw);
    pav.add(fascia);
  }
  for (const dx of [-2.08, 2.08]) {
    const [fx, fz] = localOffset(p, dx, 0);
    const fascia = box(0.1, 0.12, 3.34, mats.steel, fx, y + 2.5, fz, p.yaw);
    pav.add(fascia);
  }
  for (const [dx, dz] of [
    [-1.78, -1.42],
    [1.78, -1.42],
    [-1.78, 1.42],
    [1.78, 1.42],
  ]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.42, 0.1), mats.steel);
    const [ox, oz] = localOffset(p, dx, dz);
    col.position.set(ox, y + 1.26, oz);
    col.rotation.y = p.yaw;
    col.castShadow = true;
    pav.add(col);
    const shoe = box(0.18, 0.08, 0.18, mats.granite, ox, y + 0.1, oz, p.yaw);
    pav.add(shoe);
  }
  for (const side of [-0.78, 0.78]) {
    const bench = box(1.85, 0.08, 0.42, mats.timber, p.x + p.tx * side, y + 0.36, p.z + p.tz * side, p.yaw);
    pav.add(bench);
    const back = box(1.85, 0.34, 0.06, mats.timberDark, p.x + p.tx * side - p.lx * 0.18, y + 0.54, p.z + p.tz * side - p.lz * 0.18, p.yaw);
    pav.add(back);
    for (const along of [-0.7, 0.7]) {
      const leg = box(0.07, 0.28, 0.07, mats.steel, p.x + p.tx * side + p.lx * along * 0.0 + Math.cos(p.yaw) * along, y + 0.16, p.z + p.tz * side - Math.sin(p.yaw) * along, p.yaw);
      pav.add(leg);
    }
  }
  group.add(pav);
}

function addViewingDeck(group, mats, shore, getGroundY, targetDist, name) {
  const distArr = cumulative(shore);
  const p = pointAtDistance(shore, distArr, targetDist);
  const x = p.x - p.lx * 1.45;
  const z = p.z - p.lz * 1.45;
  const y = surfaceY(getGroundY, p.x, p.z, 0.08);
  const deck = new THREE.Group();
  deck.name = name;
  const slab = box(2.85, 0.12, 3.7, mats.deck, x, y + 0.1, z, p.yaw);
  deck.add(slab);
  const lip = box(2.98, 0.08, 0.16, mats.granite, x - p.lx * 1.72, y + 0.18, z - p.lz * 1.72, p.yaw);
  deck.add(lip);
  for (const along of [-1.28, 1.28]) {
    const rail = box(0.05, 0.78, 2.7, mats.rail, x + p.tx * along, y + 0.56, z + p.tz * along, p.yaw);
    deck.add(rail);
  }
  const seaRail = box(2.72, 0.78, 0.05, mats.rail, x - p.lx * 1.38, y + 0.56, z - p.lz * 1.38, p.yaw);
  deck.add(seaRail);
  const bench = box(1.7, 0.08, 0.42, mats.timber, x + p.lx * 0.55, y + 0.3, z + p.lz * 0.55, p.yaw);
  deck.add(bench);
  const postA = box(0.12, 1.15, 0.12, mats.steel, x - p.lx * 1.15 + p.tx * 1.05, y - 0.42, z - p.lz * 1.15 + p.tz * 1.05, p.yaw);
  const postB = box(0.12, 1.15, 0.12, mats.steel, x - p.lx * 1.15 - p.tx * 1.05, y - 0.42, z - p.lz * 1.15 - p.tz * 1.05, p.yaw);
  deck.add(postA, postB);
  group.add(deck);
}

function addPromenadeBollards(group, mats, walkLand, getGroundY) {
  const distArr = cumulative(walkLand);
  const total = distArr[distArr.length - 1];
  const postGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.42, 10);
  const capGeo = new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const posts = [];
  let t = 4 * SCALE;
  while (t < total - 3 * SCALE) {
    posts.push(pointAtDistance(walkLand, distArr, t));
    t += 3.4 * SCALE;
  }
  const placePost = instanceRuns(THREE, group, postGeo, mats.bollard,
    'promenade-dome-bollards', posts.length, 96, { castShadow: true, receiveShadow: false });
  const placeCap = instanceRuns(THREE, group, capGeo, mats.bollard,
    'promenade-dome-bollard-caps', posts.length, 96, { castShadow: false, receiveShadow: false });
  const dummy = new THREE.Object3D();
  posts.forEach((p, i) => {
    const y = surfaceY(getGroundY, p.x, p.z, 0.05);
    dummy.position.set(p.x, y + 0.22, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    placePost(i, dummy.matrix);
    dummy.position.y = y + 0.44;
    dummy.updateMatrix();
    placeCap(i, dummy.matrix);
  });
}

function addSeawallRailings(group, mats, shore, getGroundY) {
  const railLine = offsetLine(shore, 0.18 * SCALE, 'land');
  const distArr = cumulative(railLine);
  const total = distArr[distArr.length - 1];
  const postGeo = new THREE.CylinderGeometry(0.028, 0.03, 0.92, 6);
  const railGeo = new THREE.BoxGeometry(0.035, 0.035, 1);
  let t = 0;
  const posts = [];
  while (t <= total) {
    posts.push(pointAtDistance(railLine, distArr, t));
    t += 1.35 * SCALE;
  }
  const postMesh = new THREE.InstancedMesh(postGeo, mats.rail, posts.length);
  const dummy = new THREE.Object3D();
  posts.forEach((p, i) => {
    const y = surfaceY(getGroundY, p.x, p.z, 0.04);
    dummy.position.set(p.x, y + 0.46, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postMesh.setMatrixAt(i, dummy.matrix);
  });
  postMesh.castShadow = true;
  postMesh.name = 'promenade-rail-posts';
  group.add(postMesh);
  for (let i = 0; i < posts.length - 1; i++) {
    const a = posts[i];
    const b = posts[i + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 0.15 || len > 3.2) continue;
    const yaw = Math.atan2(b.x - a.x, b.z - a.z);
    const y = surfaceY(getGroundY, (a.x + b.x) * 0.5, (a.z + b.z) * 0.5, 0.04);
    for (const hy of [0.34, 0.78]) {
      const rail = new THREE.Mesh(railGeo, mats.rail);
      rail.scale.set(1, 1, len);
      rail.rotation.y = yaw;
      rail.position.set((a.x + b.x) * 0.5, y + hy, (a.z + b.z) * 0.5);
      rail.name = 'promenade-rail';
      group.add(rail);
    }
  }
}

function addLawnPalms(group, mats, lawnCentre, getGroundY, blocked, trackLand) {
  const distArr = cumulative(lawnCentre);
  const total = distArr[distArr.length - 1];
  const trunkGeo = new THREE.CylinderGeometry(0.07, 0.11, 2.4, 7);
  let t = 14 * SCALE;
  let n = 0;
  while (t < total - 10 * SCALE) {
    const p = pointAtDistance(lawnCentre, distArr, t);
    const side = n % 2 === 0 ? 0.35 : -0.55;
    const x = p.x + p.lx * side;
    const z = p.z + p.lz * side;
    if (blocked?.(...sceneToSurvey(x, z), 2.3) || distToLine(x, z, trackLand) < 1.6) {
      t += 36 * SCALE;
      continue;
    }
    const y = surfaceY(getGroundY, x, z, 0.06);
    const trunk = new THREE.Mesh(trunkGeo, mats.palmTrunk);
    trunk.position.set(x, y + 1.2, z);
    trunk.rotation.z = (hash2(x, z) - 0.5) * 0.12;
    trunk.castShadow = true;
    trunk.name = 'promenade-palm';
    group.add(trunk);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 6), mats.palmLeaf);
    crown.position.set(x, y + 2.38, z);
    group.add(crown);
    for (let k = 0; k < 9; k++) {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 1.55), mats.palmLeaf);
      const ang = (k / 9) * Math.PI * 2 + hash2(x, z);
      leaf.position.set(x + Math.cos(ang) * 0.68, y + 2.42, z + Math.sin(ang) * 0.68);
      leaf.rotation.set(0.72, ang, 0.06);
      leaf.castShadow = true;
      group.add(leaf);
    }
    t += 36 * SCALE;
    n += 1;
  }
}

function makeParkedBike(mats, accent) {
  const bike = new THREE.Group();
  const wheelL = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.02, 8, 14), mats.bikeTyre);
  const wheelR = wheelL.clone();
  wheelL.rotation.y = Math.PI / 2;
  wheelR.rotation.y = Math.PI / 2;
  wheelL.position.set(0, 0.175, -0.2);
  wheelR.position.set(0, 0.175, 0.2);
  const frame = box(0.035, 0.035, 0.34, accent, 0, 0.26, 0);
  const seatTube = box(0.03, 0.22, 0.03, accent, 0, 0.34, -0.04);
  const downTube = box(0.03, 0.03, 0.28, accent, 0, 0.3, 0.08);
  downTube.rotation.x = 0.45;
  const bar = box(0.28, 0.025, 0.025, mats.rack, 0, 0.4, 0.2);
  const saddle = box(0.08, 0.03, 0.14, mats.bollard, 0, 0.46, -0.05);
  bike.add(wheelL, wheelR, frame, seatTube, downTube, bar, saddle);
  return bike;
}

function addBikeRacksAt(group, mats, x, z, yaw, getGroundY, name) {
  const y = surfaceY(getGroundY, x, z, 0.08);
  const racks = new THREE.Group();
  racks.name = name;
  const pad = box(1.35, 0.05, 3.1, mats.granite, x, y + 0.03, z, yaw);
  racks.add(pad);
  for (let i = 0; i < 6; i++) {
    const along = (i - 2.5) * 0.46;
    const hx = x + Math.sin(yaw) * along;
    const hz = z + Math.cos(yaw) * along;
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.022, 8, 16, Math.PI), mats.rack);
    hoop.rotation.y = yaw;
    hoop.position.set(hx, y + 0.3, hz);
    racks.add(hoop);
    const stemL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), mats.rack);
    const stemR = stemL.clone();
    stemL.position.set(hx - Math.cos(yaw) * 0.3, y + 0.15, hz + Math.sin(yaw) * 0.3);
    stemR.position.set(hx + Math.cos(yaw) * 0.3, y + 0.15, hz - Math.sin(yaw) * 0.3);
    racks.add(stemL, stemR);
    if (i % 2 === 0) {
      const bike = makeParkedBike(mats, i % 4 === 0 ? mats.bikeFrame : mats.bikeFrameAlt);
      bike.position.set(hx + Math.cos(yaw) * 0.06, y + 0.02, hz - Math.sin(yaw) * 0.06);
      bike.rotation.y = yaw;
      racks.add(bike);
    }
  }
  group.add(racks);
}

// Offsetting each seawall vertex independently makes the inner edge
// turn back on itself at the ferry piers. Fit the centre first, preserving
// the surveyed seawall. Work in scene units until the clearance checks.
function cycleCentre(shore) {
  const distances = cumulative(shore);
  const reach = 2 * TRACK_CENTRE_M * SCALE;
  let line = shore.map(([x, z], i) => {
    const a = pointAtDistance(shore, distances, distances[i] - reach);
    const b = pointAtDistance(shore, distances, distances[i] + reach);
    const step = TRACK_CENTRE_M * SCALE / Math.hypot(b.x - a.x, b.z - a.z);
    return [x + (b.z - a.z) * step, z - (b.x - a.x) * step];
  });

  function ease(points, inlandOnly) {
    return points.map(([x, z], i) => {
      if (!i || i === points.length - 1) return points[i];
      let dx = (points[i - 1][0] + points[i + 1][0] - 2 * x) / 4;
      let dz = (points[i - 1][1] + points[i + 1][1] - 2 * z) / 4;
      if (inlandOnly) {
        const { lx, lz } = frameAt(points, i);
        const outward = Math.min(0, lx * dx + lz * dz);
        dx -= lx * outward;
        dz -= lz * outward;
      }
      return [x + dx, z + dz];
    });
  }
  // Round short headlands on the land side first. Then relax the bends
  // while keeping a margin for the white line next to the planter.
  for (let pass = 0; pass < 20; pass++) line = ease(line, true);
  const clearance = (TRACK_CENTRE_M + 0.13) * SCALE;
  for (let pass = 0; pass < 8; pass++) {
    const inner = line.map(([x, z], i) => {
      let gap = clearance;
      for (let j = Math.max(0, i - 18); j < Math.min(shore.length - 1, i + 18); j++) {
        gap = Math.min(gap, distToSegment(x, z, shore[j], shore[j + 1]));
      }
      const { lx, lz } = frameAt(line, i);
      return [x + lx * (clearance - gap), z + lz * (clearance - gap)];
    });
    line = ease(inner, false);
  }
  // The cycleway at Ma Liu Shui passes inland of the ferry pavilion.
  // Ease away from the seawall beyond the end of the service drive.
  return line.map(([x, z]) => {
    const [, south] = sceneToSurvey(x, z);
    if (south <= 1956 || south >= 2060) return [x, z];
    const t = Math.min(1, (south - 1956) / 44, (2060 - south) / 49);
    const pull = t * t * (3 - 2 * t);
    return [x - 18 * SCALE * pull, z];
  });
}

// Intersect adjacent offset segments on the angle bisector. Both sides
// stay exactly half a lane pair from the centre even through the bends.
function cycleSections(line) {
  const edges = line.slice(1).map(([x, z], i) => {
    const dx = x - line[i][0];
    const dz = z - line[i][1];
    const len = Math.hypot(dx, dz);
    return [dz / len, -dx / len];
  });
  return line.map((_, i) => {
    const [ax, az] = edges[i - 1] || edges[0];
    const [bx, bz] = edges[i] || edges.at(-1);
    const scale = 1 / (1 + ax * bx + az * bz);
    return [(ax + bx) * scale, (az + bz) * scale];
  });
}

function emitTrackBundle(group, mats, shore, getGroundY, prefix, blocked) {
  const centre = cycleCentre(shore);
  const sections = cycleSections(centre);
  const edge = (m) => centre.map(([x, z], i) =>
    [x + sections[i][0] * m * SCALE, z + sections[i][1] * m * SCALE]);
  const walkLand = edge(WALK_LAND_M - TRACK_CENTRE_M);
  const walkSea = shore.map(([x, z], i) => [
    lerp(x, walkLand[i][0], WALK_SEA_M / WALK_LAND_M),
    lerp(z, walkLand[i][1], WALK_SEA_M / WALK_LAND_M),
  ]);
  const planterLand = edge(PLANTER_LAND_M - TRACK_CENTRE_M);
  const trackSea = edge(-TRACK_WIDTH_M / 2);
  const trackLand = edge(TRACK_WIDTH_M / 2);
  const { lawnLand, inland } = parkLimits(centre, trackLand, blocked);
  const planterCentre = edge((WALK_LAND_M + PLANTER_LAND_M) / 2 - TRACK_CENTRE_M);
  const lawnCentre = lawnLand.map(([x, z], i) => [(x + trackLand[i][0]) / 2, (z + trackLand[i][1]) / 2]);
  const furnitureCentre = edge(TRACK_WIDTH_M / 2 + 5.2);

  addMesh(group, ribbonGeometry(lawnLand, trackLand, lawnY(getGroundY), lawnY(getGroundY), 7), mats.lawn, prefix + '-park-lawn', 1);
  addMesh(group, ribbonGeometry(walkSea, shore, walkY(getGroundY), walkY(getGroundY), 5), mats.walk, prefix + '-seawall-strip', 1);
  addMesh(group, ribbonGeometry(walkLand, walkSea, walkY(getGroundY), walkY(getGroundY), 5), mats.walk, prefix + '-promenade', 1);
  addMesh(group, ribbonGeometry(planterLand, walkLand, planterY(getGroundY), planterY(getGroundY), 5), mats.planter, prefix + '-planter', 1);
  addMesh(group, ribbonGeometry(trackLand, trackSea, trackY(getGroundY), trackY(getGroundY), 6), mats.track, prefix + '-surface', 2);
  addKerbWall(group, mats, walkLand, getGroundY, prefix + '-kerb-sea');
  addKerbWall(group, mats, trackSea, getGroundY, prefix + '-kerb-track');
  addKerbWall(group, mats, trackLand, getGroundY, prefix + '-kerb-lawn');
  const graniteInner = offsetAlong(walkLand, 0.16 * SCALE, true);
  const graniteOuter = offsetAlong(walkLand, 0.16 * SCALE, false);
  const graniteY = (pt) => surfaceY(getGroundY, pt[0], pt[1], 0.155);
  addMesh(group, ribbonGeometry(graniteInner, graniteOuter, graniteY, graniteY, 4), mats.granite, prefix + '-granite-walk-curb', 3);
  addEdgeLines(group, mats, trackSea, trackLand, getGroundY);
  addDashes(group, mats, centre, getGroundY);
  addBikeDecals(group, centre, getGroundY);
  addPromenadeBollards(group, mats, walkLand, getGroundY);
  return { centre, planterCentre, lawnCentre, furnitureCentre, trackSea, trackLand, lawnLand, walkLand, inland };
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

function pointInRing(east, south, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[j];
    if ((az > south) !== (bz > south) && east < ((bx - ax) * (south - az)) / ((bz - az) || 1e-12) + ax) {
      inside = !inside;
    }
  }
  return inside;
}

function nearFerryPier(east, south) {
  const oldPier = east > 978 && east < 1062 && south > 1972 && south < 2032;
  const newPier = east > 1038 && south > 2228 && south < 2286;
  return oldPier || newPier;
}

function nearScienceParkEntrance(east, south) {
  return south > 1288 && south < 1388 && east > 860 && east < 1010;
}

function vergeBlocked(east, south) {
  if (nearFerryPier(east, south) || nearScienceParkEntrance(east, south)) return true;
  if (pointInRing(east, south, SCIENCE_PARK_FOOTPRINT)) return true;
  if (distToLine(east, south, TOLO_COASTAL) < 7.55) return true;
  for (const ramp of VERGE_RAMPS) {
    if (distToLine(east, south, ramp) < 2.7) return true;
  }
  return false;
}

// The park shares a narrow strip with Science Park Road and the laboratory
// buildings. Work inland from the cycle track in survey metres. Test discs
// spanning each pair of neighbouring cross-sections, including the corners
// of the strip between them. Point tests alone miss the bends at the piers.
function parkLimits(shore, trackLand, blocked) {
  const maxWidth = LAWN_WIDTH_M + 118;
  const widths = new Array(shore.length).fill(maxWidth);
  const normals = shore.map((_, i) => frameAt(shore, i));
  const at = (i, d) => [trackLand[i][0] + normals[i].lx * d * SCALE,
    trackLand[i][1] + normals[i].lz * d * SCALE];

  for (let i = 1; i < shore.length; i++) {
    let width = 0;
    for (let d = 1; d < maxWidth; d += 2) {
      const a = at(i - 1, d);
      const b = at(i, d);
      const [e, s] = sceneToSurvey((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      const radius = dist(a, b) / (2 * SCALE) + 1;
      if (blocked?.(e, s, radius + 1.5)) break;
      if (d > LAWN_WIDTH_M && vergeBlocked(e, s)) break;
      width = d + 1;
    }
    widths[i - 1] = Math.min(widths[i - 1], width);
    widths[i] = Math.min(widths[i], width);
  }
  // Stop each cross-section before it becomes closer to another
  // track point than its own. This prevents overlapping grass fans
  // and paths at concave bends, even when both ends clear the roads.
  for (let i = 0; i < trackLand.length; i++) {
    const [x, z] = trackLand[i];
    const { lx, lz } = normals[i];
    for (const [u, v] of trackLand) {
      const dx = u - x;
      const dz = v - z;
      const dot = dx * lx + dz * lz;
      if (dot > 0) widths[i] = Math.min(widths[i], 0.94 * (dx * dx + dz * dz) / (2 * dot * SCALE));
    }
  }
  // Taper toward a constrained edge without widening any tested section.
  for (let i = 1; i < widths.length; i++) widths[i] = Math.min(widths[i], widths[i - 1] + 3);
  for (let i = widths.length - 2; i >= 0; i--) widths[i] = Math.min(widths[i], widths[i + 1] + 3);
  return {
    lawnLand: widths.map((w, i) => at(i, Math.min(w, LAWN_WIDTH_M))),
    inland: widths.map((w, i) => at(i, w)),
  };
}

function emitRuns(group, mats, inner, outer, keep, yFn, mat, name) {
  let start = -1;
  const flush = (end) => {
    if (start < 0 || end - start < 1) {
      start = -1;
      return;
    }
    addMesh(
      group,
      ribbonGeometry(inner.slice(start, end + 1), outer.slice(start, end + 1), yFn, yFn, 7),
      mat,
      name,
      1,
    );
    start = -1;
  };
  for (let i = 0; i < keep.length; i++) {
    if (keep[i]) {
      if (start < 0) start = i;
    } else if (start >= 0) {
      flush(i - 1);
    }
  }
  if (start >= 0) flush(keep.length - 1);
}

function addVergeTrees(group, mats, inland, lawnLand, keep, getGroundY) {
  const trunkGeo = new THREE.CylinderGeometry(0.08, 0.12, 1.7, 6);
  const crownGeo = new THREE.SphereGeometry(0.72, 7, 6);
  const palmTrunk = new THREE.CylinderGeometry(0.07, 0.11, 2.35, 7);
  let n = 0;
  const last = Math.min(lawnLand.length, inland.length, keep.length);
  for (let i = 4; i < last - 4; i += 7) {
    if (!keep[i]) continue;
    const a = lawnLand[i];
    const b = inland[i];
    const span = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (span < 2.4) continue;
    const t = 0.38 + (n % 3) * 0.16;
    const x = lerp(a[0], b[0], t);
    const z = lerp(a[1], b[1], t);
    const y = surfaceY(getGroundY, x, z, 0.05);
    if (n % 4 === 0) {
      const trunk = new THREE.Mesh(palmTrunk, mats.palmTrunk);
      trunk.position.set(x, y + 1.18, z);
      trunk.castShadow = true;
      trunk.name = 'waterfront-verge-palm';
      group.add(trunk);
      for (let k = 0; k < 8; k++) {
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 1.42), mats.palmLeaf);
        const ang = (k / 8) * Math.PI * 2 + hash2(x, z);
        leaf.position.set(x + Math.cos(ang) * 0.62, y + 2.36, z + Math.sin(ang) * 0.62);
        leaf.rotation.set(0.7, ang, 0.05);
        group.add(leaf);
      }
    } else {
      const trunk = new THREE.Mesh(trunkGeo, mats.trunk);
      trunk.position.set(x, y + 0.85, z);
      trunk.castShadow = true;
      trunk.name = 'waterfront-verge-tree';
      group.add(trunk);
      const crown = new THREE.Mesh(crownGeo, mats.canopy);
      const s = 0.85 + hash2(x, z) * 0.35;
      crown.scale.set(s, s * 0.82, s);
      crown.position.set(x, y + 1.85, z);
      crown.castShadow = true;
      group.add(crown);
    }
    n += 1;
  }
}

function addWaterfrontParkVerge(group, mats, shore, lawnLand, inland, getGroundY) {
  const keep = [];
  const pathInner = [];
  const pathOuter = [];
  const slopeInner = [];
  const n = Math.min(shore.length, lawnLand.length);
  for (let i = 0; i < n; i++) {
    const p = lawnLand[i];
    const f = frameAt(shore, i);
    const q = inland[i];
    const extra = dist(p, q);
    keep.push(extra > 0.55);
    const pathW = Math.min(1.15, extra * 0.28);
    pathInner.push([p[0] + f.lx * pathW, p[1] + f.lz * pathW]);
    pathOuter.push(p);
    const slopeW = Math.min(2.4, extra * 0.22);
    slopeInner.push([q[0] - f.lx * slopeW, q[1] - f.lz * slopeW]);
  }
  emitRuns(group, mats, slopeInner, pathInner, keep, lawnY(getGroundY), mats.verge, 'waterfront-park-verge');
  emitRuns(group, mats, pathInner, pathOuter, keep, lawnY(getGroundY), mats.path, 'waterfront-park-path');
  emitRuns(group, mats, inland, slopeInner, keep, lawnY(getGroundY), mats.slope, 'waterfront-park-slope');
  addVergeTrees(group, mats, inland, lawnLand, keep, getGroundY);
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
 *   blocked?: (east: number, south: number, pad: number) => boolean,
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

  const bundle = emitTrackBundle(group, mats, shore, getGroundY, 'tolo-cycle-track', context.blocked);
  addPlanterShrubs(group, mats, bundle.planterCentre);
  addLampsBenches(group, mats, bundle.planterCentre, getGroundY);
  addSeawallRailings(group, mats, shore, getGroundY);
  addLawnPalms(group, mats, bundle.lawnCentre, getGroundY, context.blocked, bundle.trackLand);
  addWaterfrontParkVerge(group, mats, bundle.centre, bundle.lawnLand, bundle.inland, getGroundY);

  // Distances in metres along the relevant line from its southern end.
  // Extending the coast north should not move the fixtures at the piers.
  const distArr = cumulative(bundle.furnitureCentre);
  addPavilion(group, mats, bundle.furnitureCentre, getGroundY, 484 * SCALE, 'ma-liu-shui-rest-pavilion');
  addPavilion(group, mats, bundle.furnitureCentre, getGroundY, 968 * SCALE, 'cuhk-waterfront-rest-pavilion');
  addPavilion(group, mats, bundle.furnitureCentre, getGroundY, 1452 * SCALE, 'science-park-pergola');
  addPavilion(group, mats, bundle.furnitureCentre, getGroundY, 2299 * SCALE, 'pak-shek-kok-rest-pavilion');

  addViewingDeck(group, mats, shore, getGroundY, 554 * SCALE, 'ma-liu-shui-viewing-deck');
  addViewingDeck(group, mats, shore, getGroundY, 1261 * SCALE, 'cuhk-waterfront-viewing-deck');
  addViewingDeck(group, mats, shore, getGroundY, 1938 * SCALE, 'science-park-viewing-deck');
  addViewingDeck(group, mats, shore, getGroundY, 2522 * SCALE, 'pak-shek-kok-viewing-deck');

  // The mapped cycleway follows the quay here (OSM way 540207137).
  // Keep the racks on the grass beside it. Pier access is on foot.
  for (const [metres, name] of [
    [433, 'cycle-racks-university-station'],
    [593, 'cycle-racks-ma-liu-shui-pier'],
    [738, 'cycle-racks-ma-liu-shui-promenade'],
    [1186, 'cycle-racks-cuhk-waterfront'],
    [1755, 'cycle-racks-science-park'],
    [2178, 'cycle-racks-pak-shek-kok'],
  ]) {
    const p = pointAtDistance(bundle.furnitureCentre, distArr, metres * SCALE);
    addBikeRacksAt(group, mats, p.x, p.z, p.yaw, getGroundY, name);
  }

  group.userData.shore = shore;
  group.userData.centre = bundle.centre;
  group.userData.furnitureCentre = bundle.furnitureCentre;
  group.userData.trackWidthM = TRACK_WIDTH_M;
  return group;
}

export default createCampusCycleTrack;
