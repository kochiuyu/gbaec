/**
 * Continuous MTR East Rail Line through the CUHK campus, plus University Station
 * connections that sit beside the Rev 91 hero model.
 *
 * Survey frame matches campus.js / walkthrough.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 *
 * Track centre-line samples come from harbour-dispatch East Rail geometry
 * (east/south Explorer metres). Inside the Rev 91 station tile the line blends
 * onto the approved hero rails so the corridor stays seamless.
 */
import * as THREE from 'three';
import { stoppingRun } from './campus-motion.js?station=1';
import { instanceRuns } from './static-batch.js';
import { CHANNEL, SOUTH_RAIL, SOUTH_PORTALS, southernBallast } from './southern-rail.js';

const SCALE = 0.55;
const ANCHOR = [636, 2529];
const CYT_SCENE = [0, 50];

const TRACK_SEP = 1.45;
const RAIL_HALF = 0.42;
const BALLAST_HALF = 2.85;
const FORMATION_HALF = 4.55;
const REV91_RAIL_Y = 3.2;
const HERO_Z0 = -58.2;
const HERO_Z1 = 43.4;
const BLEND = 78;

const CAR_LEN = 11.35;
const CAR_GAP = 0.28;
const CAR_COUNT = 9;
const CAR_PITCH = CAR_LEN + CAR_GAP;
const TRAIN_HALF_W = 0.90;

/** East Rail from Tai Po Market through CUHK. The northern extension
 * follows the mapped track pair, including the Tai Po Kau tunnel. */
const EAL_SURVEY = [
  [-3520,-1046], [-3400,-1042], [-3300,-1040], [-3201,-1036],
  [-3108,-1029], [-2942,-993], [-2817,-955], [-2683,-902], [-2517,-817],
  [-2310,-694], [-2100,-570], [-1890,-445], [-1684,-323], [-1617,-291],
  [-1521,-257], [-1324,-225], [-1020,-186], [-843,-177], [-761,-159],
  [-718,-142], [-662,-112], [-624,-85], [-583,-48], [-531,16], [-495,82],
  [-472,145], [-418,350], [-377,446], [-346,499], [-314,544], [-279,585],
  [-232,631], [-170, 684], [-85, 780], [85, 868], [408, 1077], [577, 1197], [675, 1270],
  [721, 1312], [768, 1367], [803, 1413], [838, 1475], [869, 1546], [890, 1620],
  [900, 1670], [906, 1727], [907, 1810], [903, 1849], [892, 1913], [877, 1962],
  [867, 1986], [842, 2031], [820, 2064], [794, 2094], [685, 2199], [643, 2243],
  [615, 2282], [590, 2332], [578, 2368], [568, 2415], [565, 2462], [566, 2493],
  [569, 2519], [578, 2561], [590, 2596], ...SOUTH_RAIL.map(([e,s]) => [e,s]),
];

/** Rev 91 University Station rail centre-line, scene units. */
const REV91_RAIL = [
  [-14.1, -58.2], [-19.2, -46.8], [-24.7, -31.0], [-27.0, -21.9], [-28.1, -15.7],
  [-29.0, -10.2], [-29.7, -4.1], [-30.1, 1.5], [-30.4, 9.3], [-29.6, 19.1],
  [-28.5, 26.6], [-26.9, 35.1], [-25.1, 43.4],
];

const STATION_EXITS = [
  { id: 'A', east: 556, south: 2379, side: -1, label: 'Exit A', zh: 'A出口' },
  { id: 'B', east: 608, south: 2432, side: -1, label: 'Exit B', zh: 'B出口' },
  { id: 'C', east: 569, south: 2337, side: -1, label: 'Exit C', zh: 'C出口' },
  { id: 'D', east: 636, south: 2223, side: 1, label: 'Exit D', zh: 'D出口' },
];

const SIGN_FONT = '"WenQuanYi Micro Hei", "Noto Sans CJK HK", "Noto Sans", sans-serif';

function surveyToSceneDefault(east, south) {
  return [
    CYT_SCENE[0] + (east - ANCHOR[0]) * SCALE,
    CYT_SCENE[1] + (south - ANCHOR[1]) * SCALE,
  ];
}

const surveySouth = z => ANCHOR[1] + (z-CYT_SCENE[1])/SCALE;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function polyLen(pts) {
  let L = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    L += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  }
  return L;
}

function samplePoly(pts, s) {
  let remain = Math.max(0, s);
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0];
    const dz = pts[i + 1][1] - pts[i][1];
    const len = Math.hypot(dx, dz) || 1e-6;
    if (remain <= len || i === pts.length - 2) {
      const u = clamp(remain / len, 0, 1);
      return {
        x: pts[i][0] + dx * u,
        z: pts[i][1] + dz * u,
        yaw: Math.atan2(dx, dz),
        tx: dx / len,
        tz: dz / len,
      };
    }
    remain -= len;
  }
  const n = pts.length - 1;
  const dx = pts[n][0] - pts[n - 1][0];
  const dz = pts[n][1] - pts[n - 1][1];
  const len = Math.hypot(dx, dz) || 1e-6;
  return { x: pts[n][0], z: pts[n][1], yaw: Math.atan2(dx, dz), tx: dx / len, tz: dz / len };
}

function closestOnPoly(pts, x, z) {
  let best = { d: Infinity, x: pts[0][0], z: pts[0][1], yaw: 0, s: 0 };
  let walked = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0];
    const az = pts[i][1];
    const dx = pts[i + 1][0] - ax;
    const dz = pts[i + 1][1] - az;
    const len2 = dx * dx + dz * dz || 1e-9;
    const u = clamp(((x - ax) * dx + (z - az) * dz) / len2, 0, 1);
    const px = ax + dx * u;
    const pz = az + dz * u;
    const d = Math.hypot(x - px, z - pz);
    if (d < best.d) {
      const len = Math.sqrt(len2);
      best = { d, x: px, z: pz, yaw: Math.atan2(dx, dz), s: walked + u * len };
    }
    walked += Math.sqrt(len2);
  }
  return best;
}

function catmullRom(pts, samplesPerSeg = 10) {
  if (pts.length < 2) return pts.map((p) => [p[0], p[1]]);
  const curve = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(p[0], 0, p[1])),
    false,
    'catmullrom',
    0.15,
  );
  const n = Math.max(8, (pts.length - 1) * samplesPerSeg);
  const out = [];
  for (let i = 0; i <= n; i++) {
    const v = curve.getPoint(i / n);
    out.push([v.x, v.z]);
  }
  return out;
}

function densify(pts, step) {
  const length = polyLen(pts);
  const n = Math.max(2, Math.ceil(length / step));
  const out = [];
  for (let i = 0; i <= n; i++) {
    const p = samplePoly(pts, (length * i) / n);
    out.push(p);
  }
  return out;
}

function blendWeight(z) {
  const t = clamp(Math.max(HERO_Z0 - z, z - HERO_Z1) / BLEND, 0, 1);
  return 1 - t*t*(3 - 2*t);
}

// Evaluate both curves at the same northing. Nearest-point projection
// clamped several consecutive samples to the end of the platform, folding
// the outside canopy. Continue the end tangents through the eased joins.
function stationX(z) {
  const rail = REV91_RAIL;
  const last = rail.length - 1;
  const slope = i => {
    const a = rail[Math.max(i-1, 0)], b = rail[Math.min(i+1, last)];
    return (b[0]-a[0]) / (b[1]-a[1]);
  };
  if (z <= HERO_Z0) return rail[0][0] + slope(0)*(z-HERO_Z0);
  if (z >= HERO_Z1) return rail[last][0] + slope(last)*(z-HERO_Z1);
  const i = rail.findIndex(p => p[1] >= z);
  const [x0,z0] = rail[i-1], [x1,z1] = rail[i];
  const t = (z-z0)/(z1-z0);
  return lerp(x0, x1, t*t*(3-2*t))
    + t*(1-t)*(z1-z0)*((1-t)*slope(i-1) - t*slope(i));
}

function makeCanvasTexture(draw, w = 256, h = 256) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function makeBallastTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#5c564c';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2800; i++) {
      const x = (i * 97) % w;
      const y = (i * 53) % h;
      const g = 78 + ((i * 19) % 46);
      ctx.fillStyle = `rgba(${g},${g - 6},${g - 14},${0.35 + ((i * 7) % 40) / 90})`;
      ctx.fillRect(x, y, 1 + (i % 3), 1 + ((i >> 1) % 2));
    }
  }, 256, 256);
}

function makeDestTexture(label) {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#120c04';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffb024';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w * 0.5, h * 0.52);
  }, 256, 64);
}

function makeFasciaTexture() {
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#3eb4e0';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1a7eae';
    ctx.fillRect(0, 0, w, 12);
    ctx.fillRect(0, h - 12, w, 12);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 92px ${SIGN_FONT}`;
    ctx.fillText('大學', w * 0.5, h * 0.36);
    ctx.font = `700 48px ${SIGN_FONT}`;
    ctx.fillText('University', w * 0.5, h * 0.72);
  }, 768, 256);
  if (tex) {
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  return tex;
}

function makeFasciaStripTexture() {
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#3eb4e0';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1a7eae';
    ctx.fillRect(0, h - 8, w, 8);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) {
      const x = (i + 0.5) * (w / 4);
      ctx.font = `700 54px ${SIGN_FONT}`;
      ctx.fillText('大學  University', x, h * 0.48);
    }
  }, 1024, 128);
  if (tex) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeTotemTexture() {
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#4eb7dc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#7dce6a';
    ctx.fillRect(0, 0, 18, h);
    ctx.fillStyle = '#f0d24a';
    for (let y = 18; y < h - 18; y += 22) ctx.fillRect(22, y, 28, 6);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 78px ${SIGN_FONT}`;
    ctx.fillText('大', w * 0.58, h * 0.28);
    ctx.fillText('學', w * 0.58, h * 0.46);
    ctx.font = `700 28px ${SIGN_FONT}`;
    ctx.fillText('University', w * 0.58, h * 0.66);
  }, 256, 512);
  if (tex) tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeExitTexture(letter, zh) {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#1f8fbe';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#3eb4e0';
    ctx.fillRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 120px ${SIGN_FONT}`;
    ctx.fillText(letter, w * 0.5, h * 0.38);
    ctx.font = `600 36px ${SIGN_FONT}`;
    ctx.fillText(zh, w * 0.5, h * 0.68);
    ctx.font = `500 28px ${SIGN_FONT}`;
    ctx.fillText('Exit ' + letter, w * 0.5, h * 0.84);
  }, 256, 256);
}

function makeTactileTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#e6c200';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c9a400';
    for (let y = 8; y < h; y += 16) {
      for (let x = 8; x < w; x += 16) {
        ctx.beginPath();
        ctx.arc(x, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, 128, 128);
}

function makeMaterials() {
  const ballastMap = makeBallastTexture();
  if (ballastMap) ballastMap.repeat.set(18, 4);
  return {
    ballast: new THREE.MeshStandardMaterial({
      map: ballastMap, color: ballastMap ? 0xffffff : 0x5c564c, roughness: 0.97,
    }),
    shoulder: new THREE.MeshStandardMaterial({ color: 0x7d7568, roughness: 0.93 }),
    formation: new THREE.MeshStandardMaterial({ color: 0x8f877a, roughness: 0.9 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xc5c0b6, roughness: 0.78 }),
    retain: new THREE.MeshStandardMaterial({ color: 0xb7b1a6, roughness: 0.84 }),
    rail: new THREE.MeshStandardMaterial({ color: 0xc5ced4, metalness: 0.9, roughness: 0.22 }),
    railHead: new THREE.MeshStandardMaterial({ color: 0xe8eef2, metalness: 0.92, roughness: 0.16 }),
    sleeper: new THREE.MeshStandardMaterial({ color: 0xc8c2b4, roughness: 0.7 }),
    mast: new THREE.MeshStandardMaterial({ color: 0x8a949a, metalness: 0.58, roughness: 0.36 }),
    lattice: new THREE.MeshStandardMaterial({ color: 0x9aa4aa, metalness: 0.62, roughness: 0.32 }),
    wire: new THREE.MeshStandardMaterial({ color: 0x2a3136, metalness: 0.62, roughness: 0.34 }),
    dropper: new THREE.MeshStandardMaterial({ color: 0x4a5358, metalness: 0.5, roughness: 0.4 }),
    barrier: new THREE.MeshStandardMaterial({ color: 0xd7dde0, roughness: 0.55, metalness: 0.08 }),
    barrierGlass: new THREE.MeshStandardMaterial({
      color: 0x9ec4c8, roughness: 0.22, metalness: 0.12, transparent: true, opacity: 0.42,
    }),
    fence: new THREE.MeshStandardMaterial({ color: 0x8b949a, metalness: 0.35, roughness: 0.5 }),
    platform: new THREE.MeshStandardMaterial({ color: 0xd5dbe0, roughness: 0.64 }),
    canopyWhite: new THREE.MeshStandardMaterial({
      color: 0xf3f6f8, roughness: 0.38, metalness: 0.12, side: THREE.DoubleSide,
    }),
    canopySilver: new THREE.MeshStandardMaterial({
      color: 0xc5ced4, roughness: 0.32, metalness: 0.48, side: THREE.DoubleSide,
    }),
    canopy: new THREE.MeshStandardMaterial({ color: 0xf3f6f8, roughness: 0.38, metalness: 0.12 }),
    canopyRidge: new THREE.MeshStandardMaterial({ color: 0xe8eef2, roughness: 0.34, metalness: 0.28 }),
    skyBlue: new THREE.MeshStandardMaterial({
      color: 0x4eb7dc, roughness: 0.4, metalness: 0.08, emissive: 0x1a6f96, emissiveIntensity: 0.14,
    }),
    skyBlueDeep: new THREE.MeshStandardMaterial({
      color: 0x1f8fbe, roughness: 0.38, metalness: 0.1, emissive: 0x0d4f70, emissiveIntensity: 0.12,
    }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xe6c200, roughness: 0.45 }),
    tactile: new THREE.MeshStandardMaterial({
      map: makeTactileTexture(), color: 0xffffff, roughness: 0.55,
    }),
    fascia: new THREE.MeshStandardMaterial({
      map: makeFasciaTexture(), roughness: 0.38, metalness: 0.06, emissive: 0x1a6f96, emissiveIntensity: 0.18,
      side: THREE.DoubleSide,
    }),
    fasciaStrip: (() => {
      const map = makeFasciaStripTexture();
      if (map) map.repeat.set(1, 11);
      return new THREE.MeshStandardMaterial({
        map, roughness: 0.38, metalness: 0.06, emissive: 0x1a6f96, emissiveIntensity: 0.16,
        side: THREE.DoubleSide,
      });
    })(),
    totem: new THREE.MeshStandardMaterial({
      map: makeTotemTexture(), roughness: 0.4, metalness: 0.06, side: THREE.DoubleSide,
    }),
    exitA: new THREE.MeshStandardMaterial({ map: makeExitTexture('A', 'A出口'), roughness: 0.4 }),
    exitB: new THREE.MeshStandardMaterial({ map: makeExitTexture('B', 'B出口'), roughness: 0.4 }),
    exitC: new THREE.MeshStandardMaterial({ map: makeExitTexture('C', 'C出口'), roughness: 0.4 }),
    exitD: new THREE.MeshStandardMaterial({ map: makeExitTexture('D', 'D出口'), roughness: 0.4 }),
    elevatorGlass: new THREE.MeshStandardMaterial({
      color: 0xb9d4de, roughness: 0.08, metalness: 0.12, transparent: true, opacity: 0.38,
    }),
    ledBlue: new THREE.MeshStandardMaterial({
      color: 0x4ec4ff, emissive: 0x2aa0e0, emissiveIntensity: 0.7, roughness: 0.3,
    }),
    steel: new THREE.MeshStandardMaterial({ color: 0xc4ced4, metalness: 0.5, roughness: 0.36 }),
    maroon: new THREE.MeshStandardMaterial({ color: 0x7c3548, roughness: 0.48 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0xc5d4dc, roughness: 0.08, metalness: 0.04, transparent: true, opacity: 0.34,
    }),
    psd: new THREE.MeshStandardMaterial({
      color: 0xb7c2c8, roughness: 0.28, metalness: 0.42,
    }),
    psdGlass: new THREE.MeshStandardMaterial({
      color: 0x9eb8c4, roughness: 0.12, metalness: 0.08, transparent: true, opacity: 0.38,
    }),
    signal: new THREE.MeshStandardMaterial({ color: 0x2a3136, roughness: 0.5 }),
    lampRed: new THREE.MeshStandardMaterial({ color: 0xc43333, emissive: 0x8a1515, emissiveIntensity: 0.7 }),
    lampGreen: new THREE.MeshStandardMaterial({ color: 0x3dbe62, emissive: 0x1d7a34, emissiveIntensity: 0.55 }),
    trainBody: new THREE.MeshStandardMaterial({
      color: 0xd5dde3, roughness: 0.18, metalness: 0.86,
    }),
    trainSilver: new THREE.MeshStandardMaterial({
      color: 0xeef2f5, roughness: 0.14, metalness: 0.9,
    }),
    trainBlue: new THREE.MeshStandardMaterial({
      color: 0x3aa0d4, roughness: 0.28, metalness: 0.22, emissive: 0x1a6a96, emissiveIntensity: 0.06,
    }),
    trainDark: new THREE.MeshStandardMaterial({ color: 0x2a3138, roughness: 0.3, metalness: 0.28 }),
    trainWindow: new THREE.MeshStandardMaterial({
      color: 0x0e161c, roughness: 0.12, metalness: 0.42,
    }),
    trainRed: new THREE.MeshStandardMaterial({ color: 0xc4283a, roughness: 0.36, metalness: 0.12 }),
    trainCab: new THREE.MeshStandardMaterial({ color: 0x2c343c, roughness: 0.28, metalness: 0.34 }),
    trainLogo: new THREE.MeshStandardMaterial({ color: 0xd0122a, roughness: 0.4 }),
    headWhite: new THREE.MeshStandardMaterial({
      color: 0xfff6d8, emissive: 0xffe7a0, emissiveIntensity: 0.85, roughness: 0.25,
    }),
    headYellow: new THREE.MeshStandardMaterial({
      color: 0xffd24a, emissive: 0xffb000, emissiveIntensity: 0.8, roughness: 0.28,
    }),
    headRed: new THREE.MeshStandardMaterial({
      color: 0xff3a3a, emissive: 0xc01010, emissiveIntensity: 0.9, roughness: 0.28,
    }),
    destLoWu: new THREE.MeshStandardMaterial({
      map: makeDestTexture('Lo Wu / 落馬洲'), roughness: 0.4, emissive: 0x663300, emissiveIntensity: 0.25,
    }),
    destAdm: new THREE.MeshStandardMaterial({
      map: makeDestTexture('Admiralty 金鐘'), roughness: 0.4, emissive: 0x663300, emissiveIntensity: 0.25,
    }),
    firstClass: new THREE.MeshStandardMaterial({ color: 0xe0b423, roughness: 0.38 }),
  };
}

function addMesh(group, geo, material, name) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (name) mesh.name = name;
  group.add(mesh);
  return mesh;
}

function ribbonGeometry(samples, latA, latB, yA, yB) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i];
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    const ya = typeof yA === 'function' ? yA(p, i) : p.y + yA;
    const yb = typeof yB === 'function' ? yB(p, i) : p.y + yB;
    positions.push(p.x + nx * latA, ya, p.z + nz * latA);
    positions.push(p.x + nx * latB, yb, p.z + nz * latB);
    uvs.push(0, i / (samples.length - 1), 1, i / (samples.length - 1));
    if (i < samples.length - 1) {
      const j = i * 2;
      indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function wallGeometry(samples, lateral, y0fn, y1fn) {
  return ribbonGeometry(samples, lateral, lateral, y0fn, y1fn);
}

function extrudeStrip(samples, halfWidth, yTop, yBot) {
  const positions = [];
  const indices = [];
  const push = (x, y, z) => {
    positions.push(x, y, z);
    return positions.length / 3 - 1;
  };
  const rings = samples.map((p) => {
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    const yt = typeof yTop === 'function' ? yTop(p) : p.y + yTop;
    const yb = typeof yBot === 'function' ? yBot(p) : yBot;
    return {
      lT: push(p.x + nx * -halfWidth, yt, p.z + nz * -halfWidth),
      rT: push(p.x + nx * halfWidth, yt, p.z + nz * halfWidth),
      lB: push(p.x - nx * halfWidth, yb, p.z - nz * halfWidth),
      rB: push(p.x + nx * halfWidth, yb, p.z + nz * halfWidth),
    };
  });
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i];
    const b = rings[i + 1];
    indices.push(a.lT, b.lT, a.rT, a.rT, b.lT, b.rT);
    indices.push(a.lB, a.rB, b.lB, a.rB, b.rB, b.lB);
    indices.push(a.lT, a.lB, b.lT, b.lT, a.lB, b.lB);
    // Share the diagonal, not the vertical end of the panel. Otherwise
    // the viaduct over the covered walk has a triangular hole in every span.
    indices.push(a.rT, b.rT, a.rB, a.rB, b.rT, b.rB);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildCenterline(toScene, getGroundY) {
  const surveyScene = EAL_SURVEY.map(([e, s]) => toScene(e, s));
  const smoothSurvey = catmullRom(surveyScene, 12);
  const surveySamples = densify(smoothSurvey, 2.1);
  const revLen = polyLen(REV91_RAIL);
  const blended = surveySamples.map(({x,z}) => {
    const w = blendWeight(z);
    return [w ? lerp(x, stationX(z), w) : x, z];
  });
  const spaced = densify(blended, 1.85);

  const rawY = spaced.map((p) => {
    const ground = getGroundY(p.x, p.z);
    const w = blendWeight(p.z);
    const seated = ground + 0.58;
    return lerp(seated, REV91_RAIL_Y, w);
  });

  const y = rawY.slice();
  for (let pass = 0; pass < 8; pass++) {
    for (let i = 1; i < y.length - 1; i++) {
      y[i] = y[i] * 0.5 + (y[i - 1] + y[i + 1]) * 0.25;
    }
  }
  const maxGrade = 0.028;
  for (let i = 1; i < y.length; i++) {
    const ds = Math.hypot(spaced[i].x - spaced[i - 1].x, spaced[i].z - spaced[i - 1].z) || 1e-3;
    const dy = y[i] - y[i - 1];
    const lim = maxGrade * ds;
    if (dy > lim) y[i] = y[i - 1] + lim;
    if (dy < -lim) y[i] = y[i - 1] - lim;
  }
  for (let i = y.length - 2; i >= 0; i--) {
    const ds = Math.hypot(spaced[i + 1].x - spaced[i].x, spaced[i + 1].z - spaced[i].z) || 1e-3;
    const dy = y[i] - y[i + 1];
    const lim = maxGrade * ds;
    if (dy > lim) y[i] = y[i + 1] + lim;
    if (dy < -lim) y[i] = y[i + 1] - lim;
  }
  for (let i = 0; i < spaced.length; i++) {
    const ground = getGroundY(spaced[i].x, spaced[i].z);
    y[i] = Math.max(y[i], ground + 0.42);
    spaced[i].y = y[i];
    spaced[i].ground = ground;
    spaced[i].s = i === 0 ? 0 : spaced[i - 1].s + Math.hypot(
      spaced[i].x - spaced[i - 1].x,
      spaced[i].z - spaced[i - 1].z,
    );
    spaced[i].hero = spaced[i].z >= HERO_Z0 - 1.2 && spaced[i].z <= HERO_Z1 + 1.2;
  }
  spaced.revLen = revLen;
  return spaced;
}

function corridorStretches(centerline) {
  const north = [];
  const south = [];
  for (const p of centerline) {
    if (p.z < HERO_Z0 - 0.4) north.push(p);
    else if (p.z > HERO_Z1 + 0.4) south.push(p);
  }
  return [north, south].filter((s) => s.length >= 2);
}

// The embankment south of the station carries both tracks over the
// drainage channel (OSM 584589620/621). A pair of coincident sections at
// each end closes the abutments without filling the opening below the slab.
function formationSections(samples) {
  if (samples.at(-1).z < HERO_Z1) return samples;
  const sections = [];
  let bridge = false;
  for (const p of samples) {
    const s = surveySouth(p.z), span = s>=2665 && s<2685;
    const bank = {...p,ground: lerp(p.ground,-.45,clamp((s-2520)/40,0,1))};
    const soffit = {...p,ground:p.y-.62};
    if (span!==bridge) sections.push(bridge ? soffit : bank);
    sections.push(span ? soffit : bank);
    bridge = span;
  }
  return sections;
}

// OSM 1365978944 enters a culvert under the cycle track.
// Bank slopes and channel width are illustrative beneath the tree cover.
function addStream(group, toScene, mats) {
  const pts = CHANNEL.map(([e,s])=>toScene(e,s));
  const channel = densify(pts,.9).map(p=>{
    const i = p.x<=pts[1][0] ? 0 : 1;
    const t = (p.x-pts[i][0])/(pts[i+1][0]-pts[i][0]);
    return {...p,y:lerp(CHANNEL[i][2],CHANNEL[i+1][2],t)*SCALE};
  });
  const water = new THREE.MeshStandardMaterial({color:0x527f7d,roughness:.43});
  addMesh(group,ribbonGeometry(channel,-.86,.86,0,0),water,'rail-bridge-stream').castShadow=false;
  addMesh(group,extrudeStrip(channel,2,-.02,-1),mats.formation,'rail-bridge-bed');
  for (const side of [-1,1]) {
    const left = side<0;
    addMesh(group,ribbonGeometry(channel,left ? -2 : .86,left ? -.86 : 2,
      left ? .61 : 0,left ? 0 : .61),mats.formation,'rail-bridge-stream-bank');
    addMesh(group,ribbonGeometry(channel,side*2,side*2,left ? -.03 : .61,
      left ? .61 : -.03),mats.formation,'rail-bridge-stream-edge');
  }
  function end(p,width,height,x,y,z,material,depth=.33) {
    const mesh = addMesh(group,new THREE.BoxGeometry(width,height,depth),material,'stream-culvert');
    mesh.position.set(p.x+Math.cos(p.yaw)*x+Math.sin(p.yaw)*z,p.y+y,
      p.z-Math.sin(p.yaw)*x+Math.cos(p.yaw)*z);
    mesh.rotation.y=p.yaw;
  }
  end(channel[0],4.05,1.66,0,-.18,-.15,mats.formation);
  const inlet=channel.at(-1);
  for (const side of [-1,1]) end(inlet,1.28,1.8,side*1.53,.3,0,mats.retain);
  end(inlet,4.35,.25,0,1.3,0,mats.concrete);
  end(inlet,1.82,1.28,0,.59,.11,mats.wire);
  end(inlet,4.24,1.77,0,.18,1.63,mats.formation,2.96);
}

function addBallastAndFormation(group, samples, mats, getGroundY) {
  if (samples.length < 2) return;
  addMesh(
    group,
    ribbonGeometry(samples, -BALLAST_HALF, BALLAST_HALF, 0.02, 0.02),
    mats.ballast,
    'east-rail-ballast',
  );
  addMesh(
    group,
    ribbonGeometry(samples, -BALLAST_HALF + 0.18, BALLAST_HALF - 0.18, 0.055, 0.055),
    mats.ballast,
    'east-rail-ballast-crown',
  );
  addMesh(
    group,
    ribbonGeometry(samples, -FORMATION_HALF, -BALLAST_HALF, -0.04, 0.0),
    mats.shoulder,
    'east-rail-shoulder-w',
  );
  addMesh(
    group,
    ribbonGeometry(samples, BALLAST_HALF, FORMATION_HALF, 0.0, -0.04),
    mats.shoulder,
    'east-rail-shoulder-e',
  );
  addMesh(
    group,
    extrudeStrip(
      formationSections(samples),
      FORMATION_HALF + 0.35,
      (p) => p.y - 0.02,
      (p) => Math.min(p.ground - 0.04, p.y - 0.18),
    ),
    mats.formation,
    'east-rail-embankment',
  );

  const cuts = [];
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i];
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    for (const side of [-1, 1]) {
      const gx = p.x + nx * side * (FORMATION_HALF + 1.4);
      const gz = p.z + nz * side * (FORMATION_HALF + 1.4);
      const g = getGroundY(gx, gz);
      if (g > p.y + 0.35) cuts.push({ i, side, rise: g - p.y });
    }
  }
  if (!cuts.length) return;
  const needL = cuts.some((c) => c.side < 0);
  const needR = cuts.some((c) => c.side > 0);
  if (needL) {
    addMesh(
      group,
      wallGeometry(
        samples,
        -(FORMATION_HALF + 0.42),
        (p) => p.y - 0.05,
        (p) => Math.max(p.y + 1.15, getGroundY(
          p.x + Math.cos(p.yaw) * -(FORMATION_HALF + 1.4),
          p.z - Math.sin(p.yaw) * -(FORMATION_HALF + 1.4),
        ) + 0.2),
      ),
      mats.retain,
      'east-rail-retain-w',
    );
  }
  if (needR) {
    addMesh(
      group,
      wallGeometry(
        samples,
        FORMATION_HALF + 0.42,
        (p) => p.y - 0.05,
        (p) => Math.max(p.y + 1.15, getGroundY(
          p.x + Math.cos(p.yaw) * (FORMATION_HALF + 1.4),
          p.z - Math.sin(p.yaw) * (FORMATION_HALF + 1.4),
        ) + 0.2),
      ),
      mats.retain,
      'east-rail-retain-e',
    );
  }
}

function addRails(group, samples, mats) {
  if (samples.length < 2) return;
  for (const track of [-TRACK_SEP, TRACK_SEP]) {
    for (const rail of [-RAIL_HALF, RAIL_HALF]) {
      const lat = track + rail;
      addMesh(
        group,
        ribbonGeometry(samples, lat - 0.038, lat + 0.038, 0.20, 0.20),
        mats.rail,
        'east-rail-steel',
      );
      addMesh(
        group,
        ribbonGeometry(samples, lat - 0.022, lat + 0.022, 0.262, 0.262),
        mats.railHead,
      );
    }
  }
}

function addSleepers(group, samples, mats) {
  const spacing = 0.58;
  const length = samples[samples.length - 1].s;
  const count = Math.max(1, Math.floor(length / spacing));
  const dummy = new THREE.Object3D();
  const geo = new THREE.BoxGeometry(1.48, 0.075, 0.17);
  const ties = [];
  for (let i = 0; i < count; i++) {
    const p = sampleAlong(samples, i * spacing + 0.2);
    ties.push(p);
  }
  const place = instanceRuns(THREE, group, geo, mats.sleeper, 'east-rail-sleepers',
    ties.length * 2, 384, { castShadow: true, receiveShadow: true });
  let n = 0;
  for (const p of ties) {
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    for (const track of [-TRACK_SEP, TRACK_SEP]) {
      dummy.position.set(p.x + nx * track, p.y + 0.125, p.z + nz * track);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.updateMatrix();
      place(n++, dummy.matrix);
    }
  }
}

function sampleAlong(samples, s) {
  const last = samples[samples.length - 1];
  const target = clamp(s, 0, last.s);
  let lo = 0;
  let hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].s <= target) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const span = (b.s - a.s) || 1e-6;
  const u = (target - a.s) / span;
  const yaw = Math.atan2(lerp(Math.sin(a.yaw), Math.sin(b.yaw), u), lerp(Math.cos(a.yaw), Math.cos(b.yaw), u));
  return {
    x: lerp(a.x, b.x, u),
    y: lerp(a.y, b.y, u),
    z: lerp(a.z, b.z, u),
    yaw,
    ground: lerp(a.ground, b.ground, u),
    hero: a.hero && b.hero,
    s: target,
  };
}

function addCatenary(group, samples, mats) {
  const spacing = 14.8;
  const length = samples[samples.length - 1].s;
  const dummy = new THREE.Object3D();
  const posts = [];
  for (let s = 8; s < length - 4; s += spacing) {
    const p = sampleAlong(samples, s);
    const south = surveySouth(p.z);
    if (south < SOUTH_PORTALS[0]-16 || south > SOUTH_PORTALS.at(-1)+12) posts.push(p);
  }
  let i = samples.length - 1;
  for (const south of [...SOUTH_PORTALS].reverse()) {
    const z = CYT_SCENE[1]+(south-ANCHOR[1])*SCALE;
    while (i>0 && samples[i-1].z >= z) i--;
    const a = samples[i-1], b = samples[i];
    posts.push(sampleAlong(samples, lerp(a.s,b.s,(z-a.z)/(b.z-a.z))));
  }
  if (!posts.length) return;

  const mastGeo = new THREE.BoxGeometry(0.12, 5.05, 0.12);
  const mastMesh = new THREE.InstancedMesh(mastGeo, mats.mast, posts.length * 2);
  mastMesh.name = 'east-rail-catenary-masts';
  mastMesh.castShadow = true;
  const beamGeo = new THREE.BoxGeometry(5.7, 0.08, 0.08);
  const beamMesh = new THREE.InstancedMesh(beamGeo, mats.lattice, posts.length);
  beamMesh.name = 'east-rail-catenary-portals';
  beamMesh.castShadow = true;
  const lowerBeamGeo = new THREE.BoxGeometry(5.35, 0.05, 0.05);
  const lowerBeamMesh = new THREE.InstancedMesh(lowerBeamGeo, mats.lattice, posts.length);
  lowerBeamMesh.name = 'east-rail-catenary-lower-beam';
  const braceGeo = new THREE.BoxGeometry(0.04, 0.04, 1.22);
  const braceMesh = new THREE.InstancedMesh(braceGeo, mats.lattice, posts.length * 4);
  const dropGeo = new THREE.BoxGeometry(0.018, 0.28, 0.018);
  const dropMesh = new THREE.InstancedMesh(dropGeo, mats.dropper, posts.length * 2);
  let mi = 0;
  let bi = 0;
  let di = 0;
  posts.forEach((p, idx) => {
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    const mastLat = p.hero ? 5.95 : 2.42;
    for (const side of [-1, 1]) {
      dummy.position.set(
        p.x + nx * side * mastLat,
        p.y + 2.42,
        p.z + nz * side * mastLat,
      );
      dummy.rotation.set(0, p.yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mastMesh.setMatrixAt(mi++, dummy.matrix);
    }
    dummy.position.set(p.x, p.y + 4.92, p.z);
    dummy.rotation.set(0, p.yaw, 0);
    dummy.scale.set(p.hero ? 2.18 : 1, 1, 1);
    dummy.updateMatrix();
    beamMesh.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(p.x, p.y + 4.58, p.z);
    dummy.scale.set(p.hero ? 2.05 : 1, 1, 1);
    dummy.updateMatrix();
    lowerBeamMesh.setMatrixAt(idx, dummy.matrix);
    dummy.scale.set(1, 1, 1);
    for (const side of [-1, 1]) {
      dummy.position.set(
        p.x + nx * side * (mastLat * 0.52),
        p.y + 4.42,
        p.z + nz * side * (mastLat * 0.52),
      );
      dummy.rotation.set(0.55 * side, p.yaw, 0);
      dummy.updateMatrix();
      braceMesh.setMatrixAt(bi++, dummy.matrix);
      dummy.position.set(
        p.x + nx * side * (mastLat * 0.52),
        p.y + 4.18,
        p.z + nz * side * (mastLat * 0.52),
      );
      dummy.rotation.set(-0.55 * side, p.yaw, 0);
      dummy.updateMatrix();
      braceMesh.setMatrixAt(bi++, dummy.matrix);
    }
    dummy.rotation.set(0, p.yaw, 0);
    for (const track of [-TRACK_SEP, TRACK_SEP]) {
      dummy.position.set(p.x + nx * track, p.y + 4.48, p.z + nz * track);
      dummy.updateMatrix();
      dropMesh.setMatrixAt(di++, dummy.matrix);
    }
  });
  mastMesh.instanceMatrix.needsUpdate = true;
  beamMesh.instanceMatrix.needsUpdate = true;
  lowerBeamMesh.instanceMatrix.needsUpdate = true;
  braceMesh.instanceMatrix.needsUpdate = true;
  dropMesh.instanceMatrix.needsUpdate = true;
  group.add(mastMesh, beamMesh, lowerBeamMesh, braceMesh, dropMesh);

  const stretches = [];
  let run = [];
  for (const p of samples) {
    run.push(p);
  }
  if (run.length >= 2) stretches.push(run);
  // Ease the wires below the 16.69 mPD bridge soffit, returning to
  // the existing heights at the neighbouring portals.
  const wire = h => p => p.y+h-.3*clamp(1-Math.abs(surveySouth(p.z)-2881)/28,0,1);
  for (const stretch of stretches) {
    for (const track of [-TRACK_SEP, TRACK_SEP]) {
      addMesh(
        group,
        ribbonGeometry(stretch, track - 0.016, track + 0.016, wire(4.28), wire(4.28)),
        mats.wire,
        'east-rail-contact-wire',
      );
      addMesh(
        group,
        ribbonGeometry(stretch, track - 0.012, track + 0.012, wire(4.62), wire(4.62)),
        mats.wire,
        'east-rail-messenger-wire',
      );
    }
  }
}

// Tai Po Road to the cycle track. OSM 830378834–38 establishes the
// connections. LandsD 3D Visualisation Map 7-SE-2B-1 locates the switchback
// and the 17.89 mPD deck (16.69 mPD soffit). Individual risers are estimates
// fitted between the landings in the campus and district vertical datums.
function railFootbridge(toScene, mats) {
  const group = new THREE.Group();
  group.name = 'tai-po-road-rail-crossing';
  const deck = [], concrete = [], steel = [], screen = [];
  const point = ([e,s,h]) => {
    const [x,z] = toScene(e,s);
    return [x,h*SCALE,z];
  };
  function quad(out, a,b,c,d) { out.push(...a,...b,...c,...a,...c,...d); }
  function span(a,b,width,depth,out,top=out,skew=false) {
    const [e,s] = a, length = Math.hypot(b[0]-e,b[1]-s);
    const dx = skew ? 0 : (s-b[1])*width/(2*length), dz = skew ? width/2 : (b[0]-e)*width/(2*length);
    const edge = ([x,z,h],side,down=0) => point([x+dx*side,z+dz*side,h-down]);
    const corners = down => [edge(a,-1,down),edge(a,1,down),edge(b,1,down),edge(b,-1,down)];
    const v = corners(0), low = corners(depth);
    quad(top,...v);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      quad(out,v[j],v[i],low[i],low[j]);
    }
    quad(out,...low.reverse());
  }
  // Use full-height parapets on the rail span. Short guard panels on each
  // flight keep collision at the same elevation as the individual steps.
  function guard(a,b,overRail=false) {
    const offset = ([e,s,h],r) => [e,s,h+r];
    const n = Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.45);
    const at = i => a.map((v,j) => lerp(v,b[j],i/n));
    const high = overRail ? 1.94 : 1.14;
    span(offset(a,high),offset(b,high),.105,.075,steel);
    span(offset(a,.59),offset(b,.59),.06,.055,steel);
    if (overRail) span(offset(a,1.02),offset(b,1.02),.26,1.05,concrete);
    for (let i=0;i<=n;i++) {
      const p=at(i), [e,s,h]=p;
      span([e-.04,s,h+high],[e+.04,s,h+high],.08,high+.08,steel);
      if (i>0) quad(screen,point(at(i-1)),point(p),point(offset(p,high)),point(offset(at(i-1),high)));
    }
  }
  function flight(a,b,width,count=1) {
    const at = t => a.map((v,j) => lerp(v,b[j],t));
    for (let i=0;i<count;i++) {
      const p=at(i/count), q=at((i+1)/count);
      if (count>1) p[2] = q[2] = (p[2]+q[2])/2;
      span(p,q,width,.37,concrete,deck);
    }
    const d=(width-.12)/(2*Math.hypot(b[0]-a[0],b[1]-a[1]));
    for (const sign of [-1,1]) {
      const side=([e,s,h]) => [e+(b[1]-a[1])*sign*d,s-(b[0]-a[0])*sign*d,h];
      const [e,s,h]=side(a), [u,v,k]=side(b);
      span([e,s,h+.13],[u,v,k+.13],.15,.61,concrete);
      guard(side(a),side(b));
    }
  }
  const top=12.75;
  // Leave the uphill pavement and both ends of the U-turn open.
  span([655.75,2883.5,18.57],[658,2883.5,18.57],1.9,.4,concrete,deck);
  for (const s of [2882.61,2884.39]) guard([656.8,s,18.57],[658,s,18.57]);
  flight([658,2883.5,18.57],[668.45,2883.5,16.53],1.9,12);
  span([668.45,2883.5,16.53],[670.35,2883.5,16.53],1.9,.4,concrete,deck);
  guard([668.45,2882.61,16.53],[670.29,2882.61,16.53]);
  guard([670.29,2882.61,16.53],[670.29,2884.45,16.53]);
  flight([669.4,2884.45,16.53],[669.4,2892.45,14.49],1.9,12);
  span([668.45,2893.4,14.49],[672.3,2893.4,14.49],1.9,.45,concrete,deck);
  guard([668.51,2894.29,14.49],[672.24,2894.29,14.49]);
  for (const e of [668.51,672.24]) guard([e,2892.45,14.49],[e,2894.29,14.49]);
  flight([671.35,2892.45,14.49],[671.35,2884.555,top],1.9,10);
  span([670.4,2882.12,top],[671.35,2882.12,top],4.87,1.2,concrete,deck);
  span([671.35,2882.12,top],[701.55,2881.54,top],4.87,1.2,concrete,deck,true);
  guard([670.46,2879.75,top],[670.46,2884.555,top]);
  guard([670.46,2879.91,top],[701.55,2879.33,top],true);
  guard([672.3,2884.32,top],[701.55,2883.75,top],true);
  guard([701.55,2882.5,top],[701.55,2883.75,top]);
  guard([701.55,2879.33,top],[701.55,2879.7,top]);
  // Four runs of stairs with level rests down to the tree-lined path.
  for (let i=0;i<4;i++) {
    const e=701.55+5.2*i;
    const h=lerp(top,3.53,i/4), next=lerp(top,3.53,(i+1)/4);
    flight([e,2881.1,h],[e+4.1,2881.1,next],2.8,14);
    if (i<3) flight([e+4.1,2881.1,next],[e+5.2,2881.1,next],2.8);
  }
  span([721.25,2881.1,3.53],[724.6,2881.1,3.53],2.8,.34,concrete,deck);
  // Piers under landings only, outside both tracks and the overhead line.
  for (const [e,s,h,w] of [[669.4,2883.5,16.3,1.5],[670.4,2893.4,14.2,1.55],
    [674.15,2882.07,11.6,3.7],[697.5,2881.62,11.6,3.7],
    [706.2,2881.1,10.18,2.2],[711.4,2881.1,7.9,2.2],[716.6,2881.1,5.55,2.2]]) {
    span([e-.39,s,h],[e+.39,s,h],w,h+.45,concrete);
  }
  function mesh(parts,material,name) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(parts,3));
    geo.computeVertexNormals();
    return addMesh(group,geo,material,name);
  }
  mesh(deck,mats.concrete,'rail-crossing-treads').userData.walkDeck = 'bridge';
  mesh(concrete,mats.retain,'rail-crossing-structure');
  mesh(steel,mats.mast,'rail-crossing-handrails');
  const glass = new THREE.MeshStandardMaterial({color:0x728480,side:THREE.DoubleSide,transparent:true,opacity:.28});
  mesh(screen,glass,'rail-crossing-guards').castShadow=false;
  return group;
}

function addNoiseBarriers(group, samples, mats) {
  const stretches = samples.filter((p) => p.z > -280 && p.z < -62);
  if (stretches.length < 2) return;
  const lat = -(FORMATION_HALF + 0.55);
  addMesh(
    group,
    wallGeometry(stretches, lat, (p) => p.y + 0.05, (p) => p.y + 1.15),
    mats.barrier,
    'east-rail-noise-barrier',
  );
  addMesh(
    group,
    wallGeometry(stretches, lat, (p) => p.y + 1.15, (p) => p.y + 2.55),
    mats.barrierGlass,
  );
  addMesh(
    group,
    wallGeometry(stretches, lat, (p) => p.y + 2.52, (p) => p.y + 2.64),
    mats.steel,
  );

  const fence = samples.filter((p) => p.z <= -280 || p.z >= 48);
  if (fence.length > 2) {
    addMesh(
      group,
      wallGeometry(fence, lat, (p) => p.y + 0.04, (p) => p.y + 1.35),
      mats.fence,
      'east-rail-fence',
    );
  }
}

function stationPlatformSamples(centerline) {
  return centerline.filter((p) => p.z >= HERO_Z0 - 4 && p.z <= HERO_Z1 + 5);
}

function addCurvedCanopyRoof(group, stretch, plat, side, mats) {
  const inner = plat - side * 1.42;
  const outer = plat + side * 1.48;
  const mid = plat;
  addMesh(
    group,
    ribbonGeometry(stretch, inner, mid, 3.18, 3.48),
    mats.canopyWhite,
    'university-canopy-curve',
  );
  addMesh(
    group,
    ribbonGeometry(stretch, mid, outer, 3.48, 3.16),
    mats.canopyWhite,
  );
  addMesh(
    group,
    ribbonGeometry(stretch, inner, outer, 3.08, 3.08),
    mats.canopySilver,
  );
  addMesh(
    group,
    ribbonGeometry(stretch, mid - 0.08, mid + 0.08, 3.52, 3.52),
    mats.canopySilver,
  );
  addMesh(
    group,
    ribbonGeometry(
      stretch,
      plat - side * 1.38 - 0.04,
      plat - side * 1.38 + 0.04,
      3.08,
      3.24,
    ),
    mats.canopySilver,
  );
  for (let k = -4; k <= 4; k++) {
    const lat = plat + k * 0.28;
    const rise = 3.22 + Math.cos((k / 4) * 0.9) * 0.28;
    addMesh(
      group,
      ribbonGeometry(stretch, lat - 0.035, lat + 0.035, rise, rise),
      k === 0 ? mats.canopyRidge : mats.canopySilver,
    );
  }
}

function addPlatformPhotoDetail(group, centerline, mats) {
  const stretch = stationPlatformSamples(centerline);
  if (stretch.length < 2) return;
  for (const side of [-1, 1]) {
    const plat = side * 4.25;
    addMesh(
      group,
      ribbonGeometry(stretch, plat - 1.38, plat + 1.38, 0.44, 0.44),
      mats.platform,
      'university-platform-deck',
    );
    addMesh(
      group,
      ribbonGeometry(stretch, plat - side * 1.22 - 0.09, plat - side * 1.22 + 0.09, 0.565, 0.565),
      mats.tactile,
      'university-tactile-edge',
    );
    addMesh(
      group,
      ribbonGeometry(stretch, plat - side * 1.08 - 0.05, plat - side * 1.08 + 0.05, 0.558, 0.558),
      mats.yellow,
    );
    addCurvedCanopyRoof(group, stretch, plat, side, mats);
    const fasciaLen = stretch[stretch.length - 1].s - stretch[0].s;
    const canopyLip = plat - side * 1.46;
    addMesh(
      group,
      wallGeometry(stretch, canopyLip, (p) => p.y + 2.72, (p) => p.y + 3.28),
      mats.fasciaStrip,
      'university-canopy-fascia-strip',
    );
    const outerLip = plat + side * 1.52;
    addMesh(
      group,
      wallGeometry(stretch, outerLip, (p) => p.y + 2.72, (p) => p.y + 3.28),
      mats.fasciaStrip,
      'university-canopy-fascia-outer',
    );
    for (const frac of [0.18, 0.38, 0.58, 0.78]) {
      const fp = sampleAlong(centerline, stretch[0].s + fasciaLen * frac);
      const fnx = Math.cos(fp.yaw);
      const fnz = -Math.sin(fp.yaw);
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.62, 4.85), mats.fascia);
      board.position.set(fp.x + fnx * (plat - side * 1.52), fp.y + 2.42, fp.z + fnz * (plat - side * 1.52));
      board.rotation.y = fp.yaw;
      board.name = 'university-platform-fascia';
      group.add(board);
      const outerBoard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.48, 4.55), mats.fascia);
      outerBoard.position.set(fp.x + fnx * (plat + side * 1.58), fp.y + 2.38, fp.z + fnz * (plat + side * 1.58));
      outerBoard.rotation.y = fp.yaw;
      outerBoard.name = 'university-platform-fascia-outer';
      group.add(outerBoard);
    }

    const back = plat + side * 1.42;
    addMesh(
      group,
      wallGeometry(stretch, back, (p) => p.y + 0.46, (p) => p.y + 2.55),
      mats.skyBlue,
      'university-sky-blue-tiles',
    );
    addMesh(
      group,
      wallGeometry(stretch, back, (p) => p.y + 2.55, (p) => p.y + 3.08),
      mats.skyBlueDeep,
    );

    const psdLat = plat - side * 1.28;
    addMesh(
      group,
      wallGeometry(stretch, psdLat, (p) => p.y + 0.48, (p) => p.y + 1.18),
      mats.psd,
      'university-platform-screen',
    );
    addMesh(
      group,
      wallGeometry(stretch, psdLat, (p) => p.y + 1.18, (p) => p.y + 1.72),
      mats.psdGlass,
    );
    addMesh(
      group,
      ribbonGeometry(stretch, psdLat - 0.03, psdLat + 0.03, 0.5, 0.5),
      mats.ledBlue,
    );
  }

  const dummy = new THREE.Object3D();
  const colGeo = new THREE.BoxGeometry(0.16, 2.72, 0.16);
  const length = stretch[stretch.length - 1].s - stretch[0].s;
  const nCol = Math.max(4, Math.floor(length / 4.4));
  const colMesh = new THREE.InstancedMesh(colGeo, mats.skyBlue, (nCol + 1) * 2);
  colMesh.name = 'university-sky-blue-columns';
  colMesh.castShadow = true;
  let ci = 0;
  for (let i = 0; i <= nCol; i++) {
    const p = sampleAlong(centerline, stretch[0].s + (length * i) / nCol);
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    for (const side of [-1, 1]) {
      dummy.position.set(p.x + nx * side * 4.25, p.y + 1.78, p.z + nz * side * 4.25);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.updateMatrix();
      colMesh.setMatrixAt(ci++, dummy.matrix);
    }
  }
  colMesh.count = ci;
  colMesh.instanceMatrix.needsUpdate = true;
  group.add(colMesh);

  const length2 = stretch[stretch.length - 1].s - stretch[0].s;
  for (const side of [-1, 1]) {
    for (const frac of [0.28, 0.52, 0.74]) {
      const p = sampleAlong(centerline, stretch[0].s + length2 * frac);
      const nx = Math.cos(p.yaw);
      const nz = -Math.sin(p.yaw);
      const totem = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.25, 1.48), mats.totem);
      totem.position.set(p.x + nx * side * 5.42, p.y + 2.18, p.z + nz * side * 5.42);
      totem.rotation.y = p.yaw;
      totem.name = 'university-bilingual-totem';
      group.add(totem);
    }
  }
}

function addPlatformExtensions(group, centerline, mats) {
  addPlatformPhotoDetail(group, centerline, mats);
}

function makeExitPavilion(mats, title) {
  const g = new THREE.Group();
  g.name = `university-${title.toLowerCase().replace(' ', '-')}`;
  const hall = new THREE.Mesh(new THREE.BoxGeometry(5.4, 4.2, 6.2), mats.concrete);
  hall.position.y = 2.1;
  hall.castShadow = true;
  hall.receiveShadow = true;
  g.add(hall);
  const tile = new THREE.Mesh(new THREE.BoxGeometry(5.48, 1.15, 6.28), mats.skyBlue);
  tile.position.y = 1.55;
  g.add(tile);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.18, 7.0), mats.canopySilver);
  roof.position.y = 4.32;
  g.add(roof);
  const band = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.42, 0.12), mats.skyBlueDeep);
  band.position.set(0, 2.85, 2.74);
  g.add(band);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.15, 0.08), mats.glass);
  glass.position.set(0, 1.25, 2.72);
  g.add(glass);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.1, 1.8), mats.canopyWhite);
  canopy.position.set(0, 2.55, 3.4);
  g.add(canopy);
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.4, 0.12), mats.steel);
  pole.position.set(-2.4, 5.9, 0);
  g.add(pole);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.05, 0.16), mats.skyBlueDeep);
  sign.position.set(-2.4, 7.85, 0);
  g.add(sign);
  const exitKey = title.slice(-1);
  const exitMat = mats['exit' + exitKey] || mats.skyBlueDeep;
  const letter = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.85, 0.08), exitMat);
  letter.position.set(-2.4, 7.85, 0.12);
  g.add(letter);
  const exitSign = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.85, 0.1), exitMat);
  exitSign.position.set(0, 3.42, 3.2);
  g.add(exitSign);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.78, 0.1), mats.fascia);
  fascia.position.set(0, 4.12, 3.18);
  g.add(fascia);
  g.userData.exit = title;
  return g;
}

function addElevatorShaft(group, mats, x, y, z, yaw, name) {
  const shaft = new THREE.Group();
  shaft.name = name;
  const core = new THREE.Mesh(new THREE.BoxGeometry(1.35, 4.6, 1.35), mats.elevatorGlass);
  core.position.y = 2.3;
  shaft.add(core);
  for (const [dx, dz] of [[-0.68, -0.68], [0.68, -0.68], [-0.68, 0.68], [0.68, 0.68]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.7, 0.08), mats.steel);
    post.position.set(dx, 2.35, dz);
    shaft.add(post);
  }
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 1.55), mats.skyBlue);
  cap.position.y = 4.68;
  shaft.add(cap);
  shaft.position.set(x, y, z);
  shaft.rotation.y = yaw;
  group.add(shaft);
}

function addStationConnections(group, centerline, mats, toScene) {
  const station = sampleAlong(centerline, closestOnPoly(centerline.map((p) => [p.x, p.z]), -22, -8).s);

  for (const exit of STATION_EXITS) {
    const [sx, sz] = toScene(exit.east, exit.south);
    const hit = closestOnPoly(centerline.map((p) => [p.x, p.z]), sx, sz);
    const p = sampleAlong(centerline, hit.s);
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    const pavilion = makeExitPavilion(mats, exit.label);
    const lat = exit.side * 12.2;
    pavilion.position.set(p.x + nx * lat, Math.max(p.ground, p.y - 0.4), p.z + nz * lat);
    pavilion.scale.setScalar(exit.id === 'B' ? 0.92 : 1.15);
    pavilion.rotation.y = p.yaw + (exit.side > 0 ? Math.PI : 0);
    group.add(pavilion);
    addElevatorShaft(
      group,
      mats,
      p.x + nx * (lat - exit.side * 2.4),
      Math.max(p.ground, p.y - 0.4),
      p.z + nz * (lat - exit.side * 2.4),
      p.yaw,
      `university-elevator-${exit.id}`,
    );
  }

  const bridge = sampleAlong(centerline, closestOnPoly(centerline.map((p) => [p.x, p.z]), -18, -68).s);
  const deck = new THREE.Group();
  deck.name = 'university-footbridge';
  const span = 18.5;
  const deckMesh = new THREE.Mesh(new THREE.BoxGeometry(span, 0.22, 3.1), mats.concrete);
  deckMesh.position.y = bridge.y + 5.35;
  deckMesh.castShadow = true;
  deck.add(deckMesh);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(span - 0.4, 0.1, 3.3), mats.canopyWhite);
  roof.position.y = bridge.y + 7.55;
  deck.add(roof);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(span - 0.2, 0.16, 3.38), mats.skyBlue);
  fascia.position.y = bridge.y + 7.42;
  deck.add(fascia);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.9, 0.06), mats.glass);
    rail.position.set(0, bridge.y + 5.9, side * 1.52);
    deck.add(rail);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.3, 0.55), mats.concrete);
    pier.position.set(side * 7.6, bridge.y + 2.65, 0);
    pier.castShadow = true;
    deck.add(pier);
  }
  deck.position.set(bridge.x, 0, bridge.z);
  deck.rotation.y = bridge.yaw + Math.PI / 2;
  group.add(deck);

  const walkHit = closestOnPoly(centerline.map((p) => [p.x, p.z]), ...toScene(556, 2379));
  const walkP = sampleAlong(centerline, walkHit.s);
  const walk = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.12, 2.4), mats.canopyWhite);
  walk.position.set(
    walkP.x + Math.cos(walkP.yaw) * -8.6,
    walkP.y + 2.7,
    walkP.z - Math.sin(walkP.yaw) * -8.6,
  );
  walk.rotation.y = walkP.yaw;
  walk.name = 'university-exit-a-walk';
  group.add(walk);

  const under = sampleAlong(centerline, closestOnPoly(centerline.map((p) => [p.x, p.z]), -16, 8).s);
  const underpass = new THREE.Group();
  underpass.name = 'university-chak-cheung-underpass';
  const tunnel = new THREE.Mesh(new THREE.BoxGeometry(16.8, 2.35, 3.4), mats.concrete);
  tunnel.position.y = under.ground + 1.05;
  underpass.add(tunnel);
  const lining = new THREE.Mesh(new THREE.BoxGeometry(16.4, 2.05, 3.05), mats.skyBlue);
  lining.position.y = under.ground + 1.08;
  underpass.add(lining);
  const mouthA = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.4, 3.5), mats.fascia);
  mouthA.position.set(-8.3, under.ground + 1.15, 0);
  underpass.add(mouthA);
  const mouthB = mouthA.clone();
  mouthB.position.x = 8.3;
  underpass.add(mouthB);
  underpass.position.set(under.x, 0, under.z);
  underpass.rotation.y = under.yaw + Math.PI / 2;
  group.add(underpass);

  const cytWalk = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.12, 2.6), mats.canopyWhite);
  cytWalk.position.set(
    station.x + Math.cos(station.yaw) * -10.4,
    Math.max(station.ground, 0.2) + 0.18,
    station.z - Math.sin(station.yaw) * -10.4,
  );
  cytWalk.rotation.y = station.yaw;
  cytWalk.name = 'university-cyt-connection';
  group.add(cytWalk);

  group.userData.station = { x: station.x, y: station.y, z: station.z };
}

function addSignals(group, centerline, mats) {
  const spots = [HERO_Z0 - 16, HERO_Z1 + 16];
  for (const z of spots) {
    const hit = closestOnPoly(centerline.map((p) => [p.x, p.z]), -20, z);
    const p = sampleAlong(centerline, hit.s);
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    for (const side of [-1, 1]) {
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 8), mats.signal);
      post.position.y = 1.2;
      g.add(post);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.16), mats.signal);
      head.position.y = 2.35;
      g.add(head);
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 8, 8),
        side < 0 ? mats.lampGreen : mats.lampRed,
      );
      lamp.position.set(0, 2.42, 0.1);
      g.add(lamp);
      g.position.set(p.x + nx * side * 3.15, p.y, p.z + nz * side * 3.15);
      g.rotation.y = p.yaw;
      group.add(g);
    }
  }
}

function makeRCar(mats, { cabFront, cabRear, firstClass, destMat }) {
  const car = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(TRAIN_HALF_W * 2, 2.18, CAR_LEN), mats.trainBody);
  body.position.y = 1.28;
  body.castShadow = true;
  car.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(TRAIN_HALF_W * 2 - 0.08, 0.16, CAR_LEN - 0.12), mats.trainSilver);
  roof.position.y = 2.42;
  car.add(roof);
  const redStripe = new THREE.Mesh(new THREE.BoxGeometry(TRAIN_HALF_W * 2 + 0.04, 0.07, CAR_LEN - 0.06), mats.trainRed);
  redStripe.position.y = 2.28;
  car.add(redStripe);
  const blueStripe = new THREE.Mesh(new THREE.BoxGeometry(TRAIN_HALF_W * 2 + 0.045, 0.055, CAR_LEN - 0.08), mats.trainBlue);
  blueStripe.position.y = 1.48;
  car.add(blueStripe);
  const windows = new THREE.Mesh(new THREE.BoxGeometry(TRAIN_HALF_W * 2 + 0.03, 0.58, CAR_LEN - 0.55), mats.trainWindow);
  windows.position.y = 1.82;
  car.add(windows);
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(TRAIN_HALF_W * 2 - 0.04, 0.32, CAR_LEN - 0.08), mats.trainDark);
  skirt.position.y = 0.28;
  car.add(skirt);
  const doorMat = firstClass ? mats.firstClass : mats.trainSilver;
  for (const z of [-3.6, -1.2, 1.2, 3.6]) {
    for (const side of [-1, 1]) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.42, 0.68), doorMat);
      door.position.set(side * (TRAIN_HALF_W + 0.01), 1.22, z);
      car.add(door);
    }
  }
  if (cabFront || cabRear) {
    const z = cabFront ? CAR_LEN * 0.5 - 0.02 : -CAR_LEN * 0.5 + 0.02;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(TRAIN_HALF_W * 2 - 0.08, 2.02, 0.72), mats.trainCab);
    nose.position.set(0, 1.22, z + (cabFront ? 0.12 : -0.12));
    nose.scale.set(0.96, 1, 1);
    car.add(nose);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(TRAIN_HALF_W * 2 - 0.22, 0.2, 0.28), mats.trainSilver);
    brow.position.set(0, 2.24, z + (cabFront ? 0.34 : -0.34));
    brow.rotation.x = cabFront ? -0.18 : 0.18;
    car.add(brow);
    const chin = new THREE.Mesh(new THREE.BoxGeometry(TRAIN_HALF_W * 2 - 0.16, 0.26, 0.34), mats.trainSilver);
    chin.position.set(0, 0.4, z + (cabFront ? 0.28 : -0.28));
    chin.rotation.x = cabFront ? 0.22 : -0.22;
    car.add(chin);
    const band = new THREE.Mesh(new THREE.BoxGeometry(TRAIN_HALF_W * 2 + 0.02, 0.16, 0.08), mats.trainRed);
    band.position.set(0, 0.78, z + (cabFront ? 0.28 : -0.28));
    car.add(band);
    const dest = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.2, 0.06), destMat);
    dest.position.set(0, 2.22, z + (cabFront ? 0.3 : -0.3));
    car.add(dest);
    const logo = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 16), mats.trainLogo);
    logo.rotation.x = Math.PI / 2;
    logo.position.set(0, 1.18, z + (cabFront ? 0.3 : -0.3));
    car.add(logo);
    const lampY = 1.02;
    const lampZ = z + (cabFront ? 0.3 : -0.3);
    for (const side of [-1, 1]) {
      const cluster = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.06), mats.trainDark);
      cluster.position.set(side * 0.52, lampY, lampZ);
      car.add(cluster);
      const white = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.05), mats.headWhite);
      white.position.set(side * 0.58, lampY + 0.02, lampZ + (cabFront ? 0.02 : -0.02));
      car.add(white);
      const yellow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.05), mats.headYellow);
      yellow.position.set(side * 0.42, lampY + 0.02, lampZ + (cabFront ? 0.02 : -0.02));
      car.add(yellow);
      const red = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.05), mats.headRed);
      red.position.set(side * 0.5, lampY - 0.1, lampZ);
      car.add(red);
    }
  }
  car.userData.halfW = TRAIN_HALF_W;
  return car;
}

function addPantograph(car, mats) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.7), mats.mast);
  base.position.y = 2.54;
  car.add(base);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.06), mats.lattice);
  arm.position.set(0, 2.82, 0);
  car.add(arm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.04, 0.12), mats.wire);
  head.position.y = 3.1;
  car.add(head);
}

function makeRTrain(mats, destMat, reverse) {
  const train = new THREE.Group();
  train.name = reverse ? 'east-rail-r-train-south' : 'east-rail-r-train-north';
  const cars = [];
  for (let i = 0; i < CAR_COUNT; i++) {
    const cabFront = reverse ? i === CAR_COUNT - 1 : i === 0;
    const cabRear = reverse ? i === 0 : i === CAR_COUNT - 1;
    const firstClass = i === 5;
    const car = makeRCar(mats, {
      cabFront: reverse ? cabRear : cabFront,
      cabRear: reverse ? cabFront : cabRear,
      firstClass,
      destMat,
    });
    if (i === 1 || i === 4 || i === 7) addPantograph(car, mats);
    train.add(car);
    cars.push(car);
  }
  train.userData.cars = cars;
  train.userData.reverse = reverse;
  return train;
}

function placeConsist(train, centerline, leadS, trackLat) {
  const reverse = train.userData.reverse;
  const cars = train.userData.cars;
  const last = centerline[centerline.length - 1].s;
  for (let i = 0; i < cars.length; i++) {
    const offset = reverse ? i * CAR_PITCH : -i * CAR_PITCH;
    const s = leadS + offset;
    const car = cars[i];
    car.visible = s >= 0 && s <= last;
    if (!car.visible) continue;
    const p = sampleAlong(centerline, s);
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    car.position.set(p.x + nx * trackLat, p.y + 0.22, p.z + nz * trackLat);
    car.rotation.y = p.yaw + (reverse ? Math.PI : 0);
  }
}

function addMovingTrains(group, centerline, mats) {
  const stationHit = closestOnPoly(centerline.map((p) => [p.x, p.z]), -28, -6);
  // Survey chainage increases towards Sha Tin. Each train runs on the
  // left and stops with its middle car at the platform, in both directions.
  const north = makeRTrain(mats, mats.destLoWu, true);
  const south = makeRTrain(mats, mats.destAdm, false);
  const half = (CAR_COUNT - 1) * CAR_PITCH / 2;
  const length = centerline.at(-1).s + 2 * half + CAR_LEN;
  const travel = length / 9 + 8;
  const run = stoppingRun(length, travel, 8);
  const period = travel + 12;
  function arrive(train, direction, time) {
    let centre = stationHit.s + direction * run(time % period - 12);
    if (centre < -half - CAR_LEN/2) centre += length;
    if (centre > length - half - CAR_LEN/2) centre -= length;
    const lead = centre + direction * half;
    placeConsist(train, centerline, lead, direction * TRACK_SEP);
    return lead;
  }
  group.add(north, south);
  const state = { station: stationHit.s };
  group.userData.trains = { north, south, state };
  let time = 5;
  group.userData.update = dt => {
    time = (time + dt) % period;
    state.northS = arrive(north, -1, time);
    state.southS = arrive(south, 1, time + period - 25);
  };
  group.userData.update(0);
}

/**
 * @param {typeof THREE} ThreeLib
 * @param {{ campusData?: object, getGroundY?: Function, surveyToScene?: Function }} helpers
 */
export function createCampusRailway(ThreeLib = THREE, helpers = {}) {
  const toScene = helpers.surveyToScene || surveyToSceneDefault;
  const getGroundY = typeof helpers.getGroundY === 'function'
    ? helpers.getGroundY
    : () => 0;
  const mats = makeMaterials();
  const group = new ThreeLib.Group();
  group.name = 'cuhk-east-rail';

  // The campus DEM outside its boundary is below sea level. Use the
  // northern formation instead, keeping the track level through the bore
  // and lifting it onto the Tai Po Market viaduct above Nam Wan Road.
  const formation = (x,z) => {
    const s = surveySouth(z);
    // The southern DEM climbs the flank of the cutting. Keep the tracks
    // on their own grade through to the Racecourse branch instead.
    if (s>=2517) return southernBallast(s)*SCALE - .58;
    if (s>955) return getGroundY(x,z);
    const e = ANCHOR[0]+x/SCALE;
    const grade = 4.25 - 3.85*clamp((s-257)/444,0,1) + 6*clamp((-e-3140)/215,0,1);
    if (s<717) return grade*SCALE;
    return Math.max(getGroundY(x,z), grade*SCALE-(s-717)*.012);
  };
  const centerline = buildCenterline(toScene, formation);
  const stretches = corridorStretches(centerline);

  for (const open of stretches) {
    addBallastAndFormation(group, open, mats, formation);
    addNoiseBarriers(group, open, mats);
  }
  // Bridge the exact cut edges of the two embankments with one shallow
  // viaduct. Keep the public concourse open below the platform.
  const deck = centerline.slice(stretches[0].length - 1, 1 - stretches[1].length);
  addMesh(group, extrudeStrip(deck, 5.96, .01, p => p.y - .62),
    mats.platform, 'university-viaduct');
  addMesh(group, ribbonGeometry(deck, -BALLAST_HALF, BALLAST_HALF, .055, .055),
    mats.ballast, 'university-ballast');
  addRails(group, centerline, mats);
  addSleepers(group, centerline, mats);
  addCatenary(group, centerline, mats);
  addPlatformExtensions(group, centerline, mats);
  addStationConnections(group, centerline, mats, toScene);
  addSignals(group, centerline, mats);
  addMovingTrains(group, centerline, mats);

  group.userData.centerline = centerline;
  group.userData.surveyToScene = toScene;
  addStream(group, toScene, mats);
  const footbridge = railFootbridge(toScene, mats);
  group.add(footbridge);
  return { group, centerline, footbridge };
}

export { EAL_SURVEY, REV91_RAIL, surveyToSceneDefault as surveyToScene };
