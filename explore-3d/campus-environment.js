/**
 * Photo-matched CUHK campus environment: subtropical forest canopy,
 * modernist concrete facades, cut-slope rock, Tolo Harbour, and daylight.
 * Applied on top of campus.js so landmark modules can stay untouched.
 */
import * as THREE from 'three';
import { EL_FUTURO } from './red-bridge.js';
import { nearChungChiWater } from './landmarks/chung-chi-stream.js';
import { VILLAGE_CANOPY } from './landmarks/mong-hillside.js';
import { addVillageCut } from './landmarks/village-cut.js';
import { nearNewAsiaSteps } from './landmarks/na-steps.js';
import { addCampusRocks, onRockFace } from './campus-rocks.js?banks=4';
import slopeCover from './data/cuhk-slope-cover.json' with { type: 'json' };
import { COURT_BANKS, PRACTICE_FIELDS, courtDistance, surveyToScene, sceneToSurvey, nearRingBounds, isParkingRoof, isDuplicateCampusShell } from './campus.js';
import { LOWER_CAMPUS_EXCLUSIONS } from './landmarks/lower-campus.js';
import { CENTRAL_UPPER_EXCLUSIONS, pointInExclusion } from './landmarks/central-upper.js';
import { CHUNG_CHI_ACADEMIC_EXCLUSIONS } from './landmarks/chung-chi-academic.js';
import { NA_TREES } from './landmarks/na-grounds.js';
import { NA_UC_EXCLUSIONS } from './landmarks/na-uc-colleges.js';
import { SHAW_WEST_EXCLUSIONS, SHAW_PLAZA } from './landmarks/shaw-west.js';
import { pointInHighwayCorridor } from './campus-highways.js';
import { inScienceParkFootprint, scienceParkBuildingExcluded } from './landmarks/science-park.js';
import { pointOnCycleTrack } from './campus-cycle-track.js';
import { harbourExclusionHit } from './landmarks/harbour-exteriors.js';

const SCALE = 0.55;

const STADIUM_RING = [
  [459.3, 2193.5], [461.1, 2246.0], [463.1, 2295.3], [465.6, 2305.9], [467.9, 2312.1],
  [471.3, 2318.4], [477.3, 2325.2], [485.0, 2328.9], [494.6, 2332.8], [508.6, 2334.1],
  [519.9, 2332.0], [532.2, 2327.0], [537.6, 2323.2], [544.7, 2316.2], [548.0, 2308.7],
  [549.5, 2302.7], [550.5, 2293.5], [548.4, 2243.2], [546.8, 2190.9], [545.9, 2183.5],
  [543.6, 2177.3], [540.2, 2171.0], [533.1, 2162.8], [524.6, 2156.7], [514.9, 2152.8],
  [501.6, 2151.4], [489.5, 2153.6], [477.9, 2159.5], [470.5, 2166.1], [464.9, 2174.1],
  [461.7, 2181.4], [460.2, 2187.4],
];

const FOLIAGE = [0x16351c, 0x1f4a24, 0x2c5a28, 0x3d6a32, 0x4a7434, 0x245028, 0x355e2c, 0x1b4020];
const FOREST_LO = new THREE.Color(0x244422);
const FOREST_HI = new THREE.Color(0x3f6430);
const CUT_ROCK = new THREE.Color(0x7d776b);
const PLAZA = new THREE.Color(0xc8ccd0);
const LAKE_RUSSET = new THREE.Color(0x6b502a);
const SHORE_ROCK = new THREE.Color(0x8a8478);
const WATER_DEEP = new THREE.Color(0x2c5d78);
const WATER_NEAR = new THREE.Color(0x3a7391);

const REV91_WAYPOINTS = new Set([
  'lobby', 'lift', 'floor9', 'room928',
]);

const atmosphereState = {
  skyDome: null,
  originalMap: null,
  campusMap: null,
  active: false,
  lights: null,
};

const HK_SKY = 0xb7d4e8;
const HK_FOG_FAR = 0xc7d6dc;
const HK_HAZE = 0xd5ddd8;
const SKY_DOME_SCALE = 34;
const CAMERA_FAR_KEEP = 16800;

function hash2(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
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

function distToRing(east, south, ring) {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((east - ax) * dx + (south - az) * dz) / len2));
    best = Math.min(best, Math.hypot(east - (ax + dx * t), south - (az + dz * t)));
  }
  return best;
}

function distToSegment(east, south, a, b) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((east - a[0]) * dx + (south - a[1]) * dz) / len2));
  return Math.hypot(east - (a[0] + dx * t), south - (a[1] + dz * t));
}

function ringCentroid(ring) {
  return [
    ring.reduce((s, p) => s + p[0], 0) / ring.length,
    ring.reduce((s, p) => s + p[1], 0) / ring.length,
  ];
}

function inSurveyBox(east, south, box, pad = 1.6) {
  const [e0, s0, e1, s1] = box;
  return east >= Math.min(e0, e1) - pad && east <= Math.max(e0, e1) + pad
    && south >= Math.min(s0, s1) - pad && south <= Math.max(s0, s1) + pad;
}

function exclusionHit(east, south, ring, item) {
  if (item.surveyBox && inSurveyBox(east, south, item.surveyBox, 1.8)) return true;
  const surveyRing = item.ring || item.surveyRing;
  if (surveyRing && (pointInRing(east, south, surveyRing) || ring.some((p) => pointInRing(p[0], p[1], surveyRing)))) {
    return true;
  }
  return false;
}

function buildingExcluded(ring, index) {
  const [east, south] = ringCentroid(ring);
  if (pointInExclusion(east, south, 1.8)) return true;
  for (const item of CENTRAL_UPPER_EXCLUSIONS) {
    if (pointInRing(east, south, item.ring)) return true;
    if (ring.some((p) => pointInRing(p[0], p[1], item.ring))) return true;
  }
  for (const item of LOWER_CAMPUS_EXCLUSIONS) {
    if (inSurveyBox(east, south, item.surveyBox, 1.8)) return true;
    if (item.surveyRing && (pointInRing(east, south, item.surveyRing) || ring.some((p) => pointInRing(p[0], p[1], item.surveyRing)))) {
      return true;
    }
  }
  for (const item of [...CHUNG_CHI_ACADEMIC_EXCLUSIONS, ...NA_UC_EXCLUSIONS, ...SHAW_WEST_EXCLUSIONS]) {
    if (exclusionHit(east, south, ring, item)) return true;
    // Campus 357 wraps the T.C. Cheng wing. The combined outline's
    // centroid and corners all fall outside the surveyed building.
    // Check the reverse direction for explicitly associated outlines.
    if (item.osmIds?.includes(index) && item.ring?.some(([x, y]) => pointInRing(x, y, ring))) return true;
  }
  if (harbourExclusionHit(east, south, ring)) return true;
  if (typeof scienceParkBuildingExcluded === 'function' && scienceParkBuildingExcluded(ring)) return true;
  if (inScienceParkFootprint(east, south, 8)) return true;
  if (ring.some((p) => inScienceParkFootprint(p[0], p[1], 4))) return true;
  if (pointOnCycleTrack(east, south, 4)) return true;
  if (ring.some((p) => pointOnCycleTrack(p[0], p[1], 4))) return true;
  return false;
}

function inHeroCore(x, z) {
  return x > -52 && x < 78 && z > -56 && z < 88;
}

function mergeGeometries(geometries) {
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
    } else {
      for (let i = 0; i < pos.count; i++) indices[iOffset + i] = vOffset + i;
      iOffset += pos.count;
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

function scaleRing(ring, factor) {
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  return ring.map((p) => [cx + (p[0] - cx) * factor, cz + (p[1] - cz) * factor]);
}

function shapeFromRing(ring) {
  const shape = new THREE.Shape();
  ring.forEach((p, i) => {
    const [x, z] = surveyToScene(p[0], p[1]);
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  return shape;
}

function applyFacadeUVs(geo, tileW, tileH) {
  geo.computeVertexNormals();
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = Math.abs(nor.getY(i));
    if (ny > 0.65) {
      uv[i * 2] = x / (tileW * 2.2);
      uv[i * 2 + 1] = z / (tileH * 2.2);
    } else {
      const along = Math.abs(nor.getX(i)) > Math.abs(nor.getZ(i)) ? z : x;
      uv[i * 2] = along / tileW;
      uv[i * 2 + 1] = y / tileH;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function makeCanvasTexture(draw, size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  // Thousands of small strokes are read once into a texture. Keep them
  // off the compositor queue so the loading screen can keep painting.
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function paintConcreteNoise(ctx, size, base) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    const x = hash2(i, 3.1) * size;
    const y = hash2(i, 7.7) * size;
    const a = 0.025 + hash2(i, 1.9) * 0.04;
    ctx.fillStyle = hash2(i, 4.4) > 0.5 ? `rgba(255,255,255,${a})` : `rgba(40,48,56,${a})`;
    ctx.fillRect(x, y, 1.4, 1.4);
  }
}

function makeFacadeAtlas() {
  return {
    modernistWhiteGrid: makeCanvasTexture((ctx, size) => {
      paintConcreteNoise(ctx, size, '#ddd8cc');
      const cols = 4;
      const rows = 5;
      const cw = size / cols;
      const rh = size / rows;
      for (let r = 0; r < rows; r++) {
        ctx.fillStyle = '#ece6d8';
        ctx.fillRect(0, r * rh, size, 8);
        ctx.fillStyle = '#cfc6b4';
        ctx.fillRect(0, r * rh + rh - 6, size, 6);
        for (let c = 0; c < cols; c++) {
          const x = c * cw + cw * 0.16;
          const y = r * rh + rh * 0.22;
          const w = cw * 0.68;
          const h = rh * 0.54;
          ctx.fillStyle = '#1a242c';
          ctx.fillRect(x - 3, y - 3, w + 6, h + 8);
          ctx.fillStyle = '#2a3c48';
          ctx.fillRect(x, y, w, h);
          ctx.fillStyle = '#3a5464';
          ctx.fillRect(x + 2, y + 2, w * 0.46, h - 4);
          ctx.fillStyle = 'rgba(198, 220, 230, 0.28)';
          ctx.fillRect(x + 2, y + 2, w * 0.28, h - 4);
          ctx.fillStyle = '#d8d0c0';
          ctx.fillRect(x - 2, y + h, w + 4, 5);
          ctx.fillStyle = '#b7c0c6';
          ctx.fillRect(c * cw + cw * 0.5 - 1.5, r * rh + 8, 3, rh - 14);
        }
      }
    }),
    concreteRibbon: makeCanvasTexture((ctx, size) => {
      paintConcreteNoise(ctx, size, '#d7dce0');
      const rows = 6;
      const rh = size / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        ctx.fillStyle = '#eceee9';
        ctx.fillRect(0, y, size, rh * 0.34);
        ctx.fillStyle = '#cfd5db';
        ctx.fillRect(0, y + rh * 0.34, size, 4);
        ctx.fillStyle = '#1b242c';
        ctx.fillRect(0, y + rh * 0.40, size, rh * 0.46);
        ctx.fillStyle = '#283440';
        ctx.fillRect(0, y + rh * 0.43, size, rh * 0.38);
        ctx.fillStyle = 'rgba(170, 196, 210, 0.16)';
        ctx.fillRect(0, y + rh * 0.43, size, rh * 0.12);
        ctx.fillStyle = '#c8ced4';
        for (let c = 0; c <= 8; c++) {
          ctx.fillRect(c * (size / 8) - 2, y + rh * 0.38, 4, rh * 0.5);
        }
      }
    }),
    glassCurtain: makeCanvasTexture((ctx, size) => {
      const g = ctx.createLinearGradient(0, 0, size, size);
      g.addColorStop(0, '#7f9eaa');
      g.addColorStop(0.45, '#6d919c');
      g.addColorStop(1, '#5d818c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      const cols = 7;
      const rows = 9;
      const cw = size / cols;
      const rh = size / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = (r + c) % 2 ? '#6a8f9a' : '#789eaa';
          ctx.fillRect(c * cw + 2, r * rh + 2, cw - 4, rh - 4);
          ctx.fillStyle = 'rgba(226, 238, 242, 0.2)';
          ctx.fillRect(c * cw + 3, r * rh + 3, (cw - 6) * 0.34, rh - 6);
        }
      }
      ctx.strokeStyle = '#d7dee3';
      ctx.lineWidth = 2.4;
      for (let c = 0; c <= cols; c++) {
        ctx.beginPath();
        ctx.moveTo(c * cw, 0);
        ctx.lineTo(c * cw, size);
        ctx.stroke();
      }
      for (let r = 0; r <= rows; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * rh);
        ctx.lineTo(size, r * rh);
        ctx.stroke();
      }
    }),
    dormBalcony: makeCanvasTexture((ctx, size) => {
      paintConcreteNoise(ctx, size, '#eceee9');
      const rows = 6;
      const cols = 4;
      const rh = size / rows;
      const cw = size / cols;
      for (let r = 0; r < rows; r++) {
        ctx.fillStyle = '#d7dce0';
        ctx.fillRect(0, r * rh, size, 6);
        for (let c = 0; c < cols; c++) {
          const x = c * cw + 8;
          const y = r * rh + 12;
          const w = cw - 16;
          const h = rh - 22;
          ctx.fillStyle = '#2a333c';
          ctx.fillRect(x, y, w, h);
          ctx.fillStyle = '#344656';
          ctx.fillRect(x + 4, y + 4, w - 8, h * 0.58);
          ctx.fillStyle = '#cfd5db';
          ctx.fillRect(x, y + h - 7, w, 7);
          ctx.fillStyle = '#9aa3ab';
          ctx.fillRect(x + 3, y + h - 11, w - 6, 2);
        }
      }
    }),
    warmStoneAccent: makeCanvasTexture((ctx, size) => {
      paintConcreteNoise(ctx, size, '#c4bfb4');
      ctx.fillStyle = 'rgba(168, 160, 148, 0.22)';
      for (let i = 0; i < 18; i++) {
        ctx.fillRect(0, i * (size / 18), size, 2);
      }
      const cols = 4;
      const rows = 4;
      const cw = size / cols;
      const rh = size / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * cw + cw * 0.2;
          const y = r * rh + rh * 0.22;
          const w = cw * 0.6;
          const h = rh * 0.5;
          ctx.fillStyle = '#3a4148';
          ctx.fillRect(x - 2, y - 2, w + 4, h + 5);
          ctx.fillStyle = '#2c3844';
          ctx.fillRect(x, y, w, h);
          ctx.fillStyle = '#b7b1a6';
          ctx.fillRect(x - 1, y + h, w + 2, 4);
        }
      }
    }),
  };
}

function facadeKind(heightM, east, south) {
  const t = hash2(east, south);
  if (heightM >= 36 && t > 0.28) return 'glassCurtain';
  if (heightM >= 30 && t > 0.48) return 'dormBalcony';
  if (heightM >= 22) return t > 0.42 ? 'concreteRibbon' : 'modernistWhiteGrid';
  if (heightM < 14 && t > 0.88) return 'warmStoneAccent';
  return t > 0.34 ? 'modernistWhiteGrid' : 'concreteRibbon';
}

function makeCampusSkyTex(light) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, light.sky);
  g.addColorStop(0.22, '#5aa0d0');
  g.addColorStop(0.42, '#8fc0de');
  g.addColorStop(0.5, light.haze);
  g.addColorStop(0.56, '#d7ddd4');
  g.addColorStop(0.64, '#c9d4d0');
  g.addColorStop(0.8, '#d5ddd8');
  g.addColorStop(1, '#cfd8d4');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  // Three.js samples the dome from inside. Wrap the diffuse glow at
  // the seam, particularly with the low western sun.
  const sy = light.v * c.height;
  for (const sx of [light.u * c.width, (light.u + 1) * c.width]) {
    const glow = ctx.createRadialGradient(sx, sy, 6, sx, sy, 250);
    glow.addColorStop(0, 'rgba(255, 250, 236, 0.96)');
    glow.addColorStop(0.12, 'rgba(255, 232, 186, 0.42)');
    glow.addColorStop(0.38, 'rgba(255, 220, 170, 0.12)');
    glow.addColorStop(1, 'rgba(255, 220, 170, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1024, 512);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  const clouds = [
    [140, 108, 86, 20], [280, 92, 64, 16], [430, 124, 98, 22],
    [610, 88, 72, 16], [760, 118, 90, 20], [900, 140, 58, 14],
  ];
  for (const [x, y, rx, ry] of clouds) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const haze = ctx.createLinearGradient(0, 220, 0, 340);
  haze.addColorStop(0, 'rgba(214, 228, 236, 0)');
  haze.addColorStop(0.42, 'rgba(214, 220, 214, 0.28)');
  haze.addColorStop(0.72, 'rgba(213, 221, 216, 0.62)');
  haze.addColorStop(1, 'rgba(197, 214, 220, 0.18)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 214, 1024, 140);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function hideByPrefix(root, prefixes) {
  const hidden = [];
  root.traverse((obj) => {
    if (!obj.name) return;
    if (prefixes.some((p) => obj.name === p || obj.name.startsWith(p))) {
      obj.visible = false;
      hidden.push(obj.name);
    }
  });
  return hidden;
}

function slopeAt(sampler, east, south) {
  const y = sampler.sample(east, south).elev;
  const yE = sampler.sample(east + 14, south).elev;
  const yS = sampler.sample(east, south + 14).elev;
  return Math.hypot(yE - y, yS - y) / 14;
}

function makeOccupancy(data) {
  const buildings = data.buildings || [];
  const paths = data.paths || [];
  const lakeRing = data.lake && data.lake[0];
  const t = data.terrain;
  const cell = 8;
  const cols = Math.ceil((t.cols * t.step + 80) / cell);
  const rows = Math.ceil((t.rows * t.step + 80) / cell);
  const east0 = t.east0 - 40;
  const south0 = t.south0 - 40;
  const blockedCells = new Uint8Array(cols * rows);
  const buildingCells = new Uint8Array(cols * rows);
  const plazaCells = new Uint8Array(cols * rows);
  const pathCells = new Uint8Array(cols * rows);

  function mark(east, south, radius, grid) {
    const i0 = Math.max(0, Math.floor((east - radius - east0) / cell));
    const i1 = Math.min(cols - 1, Math.floor((east + radius - east0) / cell));
    const j0 = Math.max(0, Math.floor((south - radius - south0) / cell));
    const j1 = Math.min(rows - 1, Math.floor((south + radius - south0) / cell));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) grid[j * cols + i] = 1;
    }
  }

  function marked(east, south, grid) {
    const i = Math.floor((east - east0) / cell);
    const j = Math.floor((south - south0) / cell);
    if (i < 0 || j < 0 || i >= cols || j >= rows) return true;
    return grid[j * cols + i] === 1;
  }

  for (const b of buildings) {
    if (!b.r || b.r.length < 3) continue;
    let minE = Infinity;
    let maxE = -Infinity;
    let minS = Infinity;
    let maxS = -Infinity;
    for (const [e, s] of b.r) {
      minE = Math.min(minE, e);
      maxE = Math.max(maxE, e);
      minS = Math.min(minS, s);
      maxS = Math.max(maxS, s);
      mark(e, s, 11, buildingCells);
      mark(e, s, 11, blockedCells);
      mark(e, s, 5, plazaCells);
    }
    for (let s = minS - 8; s <= maxS + 8; s += cell) {
      for (let e = minE - 8; e <= maxE + 8; e += cell) {
        mark(e, s, 6, buildingCells);
        mark(e, s, 6, blockedCells);
      }
    }
    for (let s = minS - 3; s <= maxS + 3; s += cell) {
      for (let e = minE - 3; e <= maxE + 3; e += cell) {
        mark(e, s, 3, plazaCells);
      }
    }
  }
  for (const item of [
    ...CENTRAL_UPPER_EXCLUSIONS,
    ...LOWER_CAMPUS_EXCLUSIONS,
    ...CHUNG_CHI_ACADEMIC_EXCLUSIONS,
    ...NA_UC_EXCLUSIONS,
    ...SHAW_WEST_EXCLUSIONS,
  ]) {
    const ring = item.ring || item.surveyRing;
    if (ring) {
      for (const [e, s] of ring) {
        mark(e, s, 12, buildingCells);
        mark(e, s, 12, blockedCells);
      }
    }
    if (item.surveyBox) {
      const [e0, s0, e1, s1] = item.surveyBox;
      mark((e0 + e1) / 2, (s0 + s1) / 2, Math.hypot(e1 - e0, s1 - s0) * 0.5 + 12, buildingCells);
      mark((e0 + e1) / 2, (s0 + s1) / 2, Math.hypot(e1 - e0, s1 - s0) * 0.5 + 12, blockedCells);
    }
  }
  // University Mall avenue and flanking beds.
  for (let east = 60; east <= 320; east += 8) {
    mark(east, 1738, 16, buildingCells);
    mark(east, 1738, 16, blockedCells);
  }
  for (const line of paths) {
    for (const [e, s] of line) {
      mark(e, s, 9.5, pathCells);
      mark(e, s, 9.5, blockedCells);
    }
  }

  function nearBuilding(east, south) {
    return marked(east, south, plazaCells);
  }

  function nearPath(east, south) {
    return marked(east, south, pathCells);
  }

  function blocked(east, south, sampler) {
    if (east>465 && east<565 && south>2078 && south<2098) return true;
    const sample = sampler.sample(east, south);
    if (sample.water > 0.22 || sample.elev < 7) return true;
    if (east > 1040) return true;
    const [x, z] = surveyToScene(east, south);
    if (x > 248) return true;
    if (inHeroCore(x, z)) return true;
    if (east > 575 && east < 790 && south > 2388 && south < 2720) return true;
    if (nearRingBounds(east, south, lakeRing, 18) &&
        (pointInRing(east, south, lakeRing) || distToRing(east, south, lakeRing) < 18)) return true;
    if (pointInRing(east, south, STADIUM_RING) || distToRing(east, south, STADIUM_RING) < 16) return true;
    if (Math.hypot(east - 652, south - 1906) < 68) return true;
    if (inScienceParkFootprint(east, south, 10)) return true;
    if (pointOnCycleTrack(east, south, 4)) return true;
    if (pointInHighwayCorridor(east, south, 10)) return true;
    if (east > 540 && east < 640 && south > 1260 && south < 2640) return true;
    if (east > 612 && east < 788 && south > 1990 && south < 2148) return true;
    if (marked(east, south, blockedCells)) return true;
    return false;
  }

  return { blocked, nearBuilding, nearPath, lakeRing };
}

function recolorTerrain(campusRoot, data, sampler) {
  const mesh = campusRoot.getObjectByName('cuhk-terrain');
  if (!mesh) return;
  const pos = mesh.geometry.getAttribute('position');
  const colors = [];
  const lakeRing = data.lake && data.lake[0];
  const occ = makeOccupancy(data);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const [east, south] = sceneToSurvey(x, z);
    const sample = sampler.sample(east, south);
    const slope = slopeAt(sampler, east, south);
    const n = hash2(east * 0.07, south * 0.07);
    const harbour = sample.water > 0.35 || east > 980 || (east > 900 && sample.elev < 10);
    const t = data.terrain;
    const rim = t && (
      east < t.east0 + 78
      || east > t.east0 + (t.cols - 1) * t.step - 78
      || south < t.south0 + 78
      || south > t.south0 + (t.rows - 1) * t.step - 78
    );
    let c;
    if (sample.water > 0.55 && harbour) {
      c = WATER_DEEP.clone().lerp(WATER_NEAR, 0.35);
    } else if (rim && !harbour) {
      c = new THREE.Color(0x3d6a40).lerp(new THREE.Color(0x35563e), 0.38 + n * 0.22);
      if (slope > 0.35) c.lerp(new THREE.Color(0x314f2c), 0.16);
    } else if ((sample.elev < 8 || east > 1020) && harbour) {
      c = SHORE_ROCK.clone().lerp(FOREST_LO, 0.18);
    } else if (inHeroCore(x, z) || (east > 575 && east < 790 && south > 2388 && south < 2720)) {
      c = FOREST_HI.clone().lerp(FOREST_LO, 0.18 + n * 0.12);
    } else if (occ.nearBuilding(east, south)) {
      c = FOREST_LO.clone().lerp(FOREST_HI, 0.34 + n * 0.2);
    } else if (slope > 0.42 && occ.nearPath(east, south)) {
      c = FOREST_LO.clone().lerp(FOREST_HI, 0.22 + n * 0.18);
    } else if (slope > 0.62) {
      c = FOREST_LO.clone().lerp(FOREST_HI, 0.26 + n * 0.16);
    } else {
      c = FOREST_LO.clone().lerp(FOREST_HI, 0.12 + n * 0.35);
      if (sample.elev > 40) c.lerp(FOREST_LO, 0.22);
    }
    if (nearRingBounds(east, south, lakeRing, 28)) {
      const distance = distToRing(east, south, lakeRing);
      if (distance < 28 && distance > 8) c.lerp(LAKE_RUSSET, 0.22 + n * 0.12);
    }
    colors.push(c.r, c.g, c.b);
  }
  mesh.geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  mesh.material.vertexColors = true;
  mesh.material.needsUpdate = true;

  const skirt = campusRoot.getObjectByName('cuhk-terrain-skirt');
  if (skirt && skirt.geometry) {
    const spos = skirt.geometry.getAttribute('position');
    const scolors = [];
    for (let i = 0; i < spos.count; i++) {
      const x = spos.getX(i);
      const y = spos.getY(i);
      const z = spos.getZ(i);
      const [east, south] = sceneToSurvey(x, z);
      const n = hash2(east * 0.08, south * 0.08);
      const harbour = east > 980 || y < -0.35;
      const c = harbour
        ? WATER_NEAR.clone().lerp(new THREE.Color(0x4f9a42), 0.22)
        : new THREE.Color(0x4c9440).lerp(new THREE.Color(0x5eaa48), 0.2 + n * 0.26);
      if (!harbour && y > 18) c.lerp(new THREE.Color(0x4f9a42), 0.12);
      if (!harbour) c.lerp(new THREE.Color(0x3f6e38), Math.max(0, Math.min(0.62, (22 - y) / 26)));
      if (!harbour) c.lerp(new THREE.Color(0x314f2c), Math.max(0, Math.min(0.28, (8 - y) / 18)));
      scolors.push(c.r, c.g, c.b);
    }
    skirt.geometry.setAttribute('color', new THREE.Float32BufferAttribute(scolors, 3));
    if (skirt.material) {
      skirt.material.vertexColors = true;
      skirt.material.color.setHex(0xffffff);
      skirt.material.needsUpdate = true;
    }
  }
}

function hillsideApronColor(rimColor, groundColor, t, n, slope) {
  const hill = new THREE.Color(0x35563e);
  const u = Math.max(0, Math.min(1, t));
  const c = (rimColor || hill).clone();
  if (groundColor) c.lerp(groundColor, smoothstep(0.04, 0.7, u));
  else c.lerp(hill, smoothstep(0.06, 0.62, u) * 0.78);
  if (u >= 0.78 && groundColor) c.copy(groundColor);
  if (slope > 0.55) c.offsetHSL(0, 0, -0.004);
  c.offsetHSL(0, 0.001, (n - 0.5) * 0.006);
  return c;
}

function shelfHeightApprox(x, z) {
  const n = hash2(x * 0.011, z * 0.013);
  const n2 = hash2(x * 0.029 + 2.1, z * 0.027 - 1.4);
  const ridge = Math.sin(x * 0.0034 + z * 0.0021) * 0.5 + 0.5;
  const roll = Math.sin(x * 0.0017 - z * 0.0013) * 0.5 + 0.5;
  return 0.72 + 2.4 + n * 1.35 + n2 * 0.7 + ridge * 1.05 + roll * 0.62;
}

function makeShelfSampler(scene) {
  const shelf = scene && scene.getObjectByName('tolo-landward-shelf');
  if (!shelf || !shelf.geometry) return null;
  return makeMeshHeightSampler(shelf, 40, 72);
}

function makeMeshCoverProbe(mesh, cell = 10, limit = null) {
  if (!mesh || !mesh.geometry) return null;
  const pos = mesh.geometry.getAttribute('position');
  const index = mesh.geometry.index;
  if (!pos) return null;
  const buckets = new Map();
  const key = (i, j) => i + ',' + j;
  const triCount = index ? index.count : pos.count;
  for (let t = 0; t < triCount; t += 3) {
    const ia = index ? index.getX(t) : t;
    const ib = index ? index.getX(t + 1) : t + 1;
    const ic = index ? index.getX(t + 2) : t + 2;
    const ax = pos.getX(ia);
    const az = pos.getZ(ia);
    const bx = pos.getX(ib);
    const bz = pos.getZ(ib);
    const cx = pos.getX(ic);
    const cz = pos.getZ(ic);
    if (limit) {
      const minX = Math.min(ax, bx, cx);
      const maxX = Math.max(ax, bx, cx);
      const minZ = Math.min(az, bz, cz);
      const maxZ = Math.max(az, bz, cz);
      if (maxX < limit.minX || minX > limit.maxX || maxZ < limit.minZ || minZ > limit.maxZ) continue;
    }
    const i0 = Math.floor(Math.min(ax, bx, cx) / cell);
    const i1 = Math.floor(Math.max(ax, bx, cx) / cell);
    const j0 = Math.floor(Math.min(az, bz, cz) / cell);
    const j1 = Math.floor(Math.max(az, bz, cz) / cell);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const k = key(i, j);
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(ia, ib, ic);
      }
    }
  }
  const inside = (px, pz, ia, ib, ic) => {
    const ax = pos.getX(ia);
    const az = pos.getZ(ia);
    const bx = pos.getX(ib);
    const bz = pos.getZ(ib);
    const cx = pos.getX(ic);
    const cz = pos.getZ(ic);
    const v0x = cx - ax;
    const v0z = cz - az;
    const v1x = bx - ax;
    const v1z = bz - az;
    const v2x = px - ax;
    const v2z = pz - az;
    const dot00 = v0x * v0x + v0z * v0z;
    const dot01 = v0x * v1x + v0z * v1z;
    const dot02 = v0x * v2x + v0z * v2z;
    const dot11 = v1x * v1x + v1z * v1z;
    const dot12 = v1x * v2x + v1z * v2z;
    const denom = dot00 * dot11 - dot01 * dot01;
    if (Math.abs(denom) < 1e-8) return false;
    const inv = 1 / denom;
    const u = (dot11 * dot02 - dot01 * dot12) * inv;
    const v = (dot00 * dot12 - dot01 * dot02) * inv;
    return u >= -0.002 && v >= -0.002 && u + v <= 1.002;
  };
  return (x, z) => {
    const list = buckets.get(key(Math.floor(x / cell), Math.floor(z / cell)));
    if (!list) return false;
    for (let n = 0; n < list.length; n += 3) {
      if (inside(x, z, list[n], list[n + 1], list[n + 2])) return true;
    }
    return false;
  };
}

// Several finishing passes sample the same large terrain and shoreline
// buffers. Heights, colours and normals can share an XZ index. Rebuild
// after a position edit, and release the indices when the build finishes.
const sampleIndices = new WeakMap();
const sampleKey = (i, j) => i * 65536 + j;
function sampleBuckets(pos, cell) {
  const hit = sampleIndices.get(pos);
  if (hit && hit.cell === cell && hit.version === pos.version) return hit.buckets;
  const buckets = new Map();
  for (let i = 0; i < pos.count; i++) {
    const k = sampleKey(Math.floor(pos.getX(i) / cell), Math.floor(pos.getZ(i) / cell));
    let list = buckets.get(k);
    if (!list) buckets.set(k, list = []);
    list.push(i);
  }
  sampleIndices.set(pos, { cell, version: pos.version, buckets });
  if (!hit) queueMicrotask(() => sampleIndices.delete(pos));
  return buckets;
}

function makeMeshHeightSampler(mesh, cell = 28, maxDist = 48) {
  if (!mesh || !mesh.geometry) return null;
  const pos = mesh.geometry.getAttribute('position');
  if (!pos) return null;
  const col = mesh.geometry.getAttribute('color');
  const buckets = sampleBuckets(pos, cell);
  const maxD2 = maxDist * maxDist;
  const sample = (x, z) => {
    const i0 = Math.floor(x / cell);
    const j0 = Math.floor(z / cell);
    let wSum = 0;
    let ySum = 0;
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let best = Infinity;
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        const list = buckets.get(sampleKey(i0 + di, j0 + dj));
        if (!list) continue;
        for (const idx of list) {
          const dx = pos.getX(idx) - x;
          const dz = pos.getZ(idx) - z;
          const d = dx * dx + dz * dz;
          if (d < best) best = d;
          if (d > maxD2) continue;
          const w = 1 / Math.max(0.35, d);
          wSum += w;
          ySum += pos.getY(idx) * w;
          if (col) {
            rSum += col.getX(idx) * w;
            gSum += col.getY(idx) * w;
            bSum += col.getZ(idx) * w;
          }
        }
      }
    }
    if (wSum <= 0 || best > maxD2) return null;
    return {
      y: ySum / wSum,
      color: col ? new THREE.Color(rSum / wSum, gSum / wSum, bSum / wSum) : null,
    };
  };
  sample.height = (x, z) => {
    const hit = sample(x, z);
    return hit ? hit.y : null;
  };
  return sample;
}

function makeMeshNormalSampler(mesh, cell = 28, maxDist = 56) {
  if (!mesh || !mesh.geometry) return null;
  if (!mesh.geometry.getAttribute('normal')) mesh.geometry.computeVertexNormals();
  const pos = mesh.geometry.getAttribute('position');
  const nrm = mesh.geometry.getAttribute('normal');
  if (!pos || !nrm) return null;
  const buckets = sampleBuckets(pos, cell);
  const maxD2 = maxDist * maxDist;
  return (x, z) => {
    const i0 = Math.floor(x / cell);
    const j0 = Math.floor(z / cell);
    let best = Infinity;
    let idx = -1;
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        const list = buckets.get(sampleKey(i0 + di, j0 + dj));
        if (!list) continue;
        for (const vi of list) {
          const dx = pos.getX(vi) - x;
          const dz = pos.getZ(vi) - z;
          const d = dx * dx + dz * dz;
          if (d < best) {
            best = d;
            idx = vi;
          }
        }
      }
    }
    if (idx < 0 || best > maxD2) return null;
    return { x: nrm.getX(idx), y: nrm.getY(idx), z: nrm.getZ(idx) };
  };
}

function makeTerrainHeightSampler(pos) {
  const cell = 28;
  const buckets = sampleBuckets(pos, cell);
  return (x, z, fallback = 2) => {
    const i0 = Math.floor(x / cell);
    const j0 = Math.floor(z / cell);
    let best = Infinity;
    let y = fallback;
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        const list = buckets.get(key(i0 + di, j0 + dj));
        if (!list) continue;
        for (const idx of list) {
          const dx = pos.getX(idx) - x;
          const dz = pos.getZ(idx) - z;
          const d = dx * dx + dz * dz;
          if (d < best) {
            best = d;
            y = pos.getY(idx);
          }
        }
      }
    }
    return y;
  };
}

function makeCampusShoreLimit(campusRoot) {
  const scene = campusRoot.parent;
  const coast = scene && scene.getObjectByName('cuhk-tolo-coastline');
  const line = (coast && coast.userData.shore) || campusRoot.userData.toloShore;
  if (!line || line.length < 2) return null;
  const segments = [];
  let north = Infinity;
  let south = -Infinity;
  let northX = 0;
  let southX = 0;
  for (let i = 0; i < line.length; i++) {
    const p = line[i];
    if (p[1] < north) { north = p[1]; northX = p[0]; }
    if (p[1] > south) { south = p[1]; southX = p[0]; }
    if (i) {
      const a = line[i - 1];
      segments.push({ a, b: p, lo: Math.min(a[1], p[1]), hi: Math.max(a[1], p[1]) });
    }
  }
  const cache = new Map();
  return (z) => {
    if (z <= north) return northX;
    if (z >= south) return southX;
    if (cache.has(z)) return cache.get(z);
    let edge = -Infinity;
    for (const seg of segments) {
      if (z < seg.lo || z > seg.hi) continue;
      const dz = seg.b[1] - seg.a[1];
      const x = Math.abs(dz) < 1e-7
        ? Math.max(seg.a[0], seg.b[0])
        : lerp(seg.a[0], seg.b[0], (z - seg.a[1]) / dz);
      edge = Math.max(edge, x);
    }
    if (!Number.isFinite(edge)) edge = lerp(northX, southX, (z - north) / (south - north));
    if (cache.size < 16384) cache.set(z, edge);
    return edge;
  };
}

function addPakShekKokGround(campusRoot, terrain, minX, maxX, minZ, shoreLimit) {
  const previous = campusRoot.getObjectByName('cuhk-pak-shek-kok-ground');
  if (previous) {
    campusRoot.remove(previous);
    previous.geometry.dispose();
    previous.material.dispose();
  }
  if (!shoreLimit) return;
  const source = terrain.geometry.getAttribute('position');
  const sourceColor = terrain.geometry.getAttribute('color');
  const rim = [];
  for (let i = 0; i < source.count; i++) {
    if (Math.abs(source.getZ(i) - minZ) > 0.08) continue;
    rim.push({
      x: source.getX(i),
      y: source.getY(i),
      color: sourceColor
        ? new THREE.Color(sourceColor.getX(i), sourceColor.getY(i), sourceColor.getZ(i))
        : new THREE.Color(0x3f6a42),
    });
  }
  rim.sort((a, b) => a.x - b.x);
  if (rim.length < 2) return;
  const northZ = Math.min(surveyToScene(0,238)[1], minZ - 48);
  const rows = Math.ceil((minZ + 4 - northZ) / 6) + 1;
  const positions = [];
  const colors = [];
  const indices = [];
  const green = new THREE.Color(0x416b45);
  const park = new THREE.Color(0x54774d);
  const cols = Math.max(2, Math.ceil((maxX - minX) / 7) + 1);
  for (let j = 0; j < rows; j++) {
    const z = lerp(northZ, minZ + 4, j / (rows - 1));
    // A single mesh row can span a corner of the recessed seawall.
    // Keep both ends of each strip behind the most inland point.
    let edgeX = shoreLimit(z) - 0.8;
    for (const [sx, sz] of campusRoot.userData.toloShore || []) {
      if (Math.abs(sz - z) < 7) edgeX = Math.min(edgeX, sx - 0.8);
    }
    const distance = Math.max(0, minZ - z);
    const blend = smoothstep(0, 52, distance);
    let k = 0;
    for (let i = 0; i < cols; i++) {
      const x = lerp(minX, Math.max(minX + 1, edgeX), i / (cols - 1));
      while (k + 2 < rim.length && rim[k + 1].x < x) k++;
      const a = rim[k];
      const b = rim[k + 1];
      const u = clamp((x - a.x) / Math.max(1e-6, b.x - a.x), 0, 1);
      const rimY = lerp(a.y, b.y, u);
      const coastT = 1 - smoothstep(22, 72, edgeX - x);
      const roll = Math.sin(x * 0.022 + z * 0.009) * 0.22 + Math.sin(z * 0.031) * 0.14;
      const inlandY = clamp(rimY, 1.7, 8.5) + roll;
      // Keep the coastal apron below the promenade (0.32) and
      // provide room for the grass under the cycle racks and shelters.
      const targetY = lerp(inlandY, 0.12, coastT);
      // The reclaimed estates east of the original cut have level gardens
      // and pavements. Do not extrapolate the campus rim through them.
      const [east] = sceneToSurvey(x,z);
      const join = smoothstep(14,45,east);
      const lawn = Math.min(.19,lerp(rimY - .085,targetY,blend));
      const y = lerp(.025,lawn,join);
      const c = a.color.clone().lerp(b.color, u);
      c.lerp(green.clone().lerp(park, coastT), blend);
      positions.push(x, y, z);
      colors.push(c.r, c.g, c.b);
      if (i && j) {
        const d = j * cols + i;
        const a0 = d - cols - 1;
        indices.push(a0, d - 1, d - cols, d - cols, d - 1, d);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.96,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 3,
  }));
  mesh.name = 'cuhk-pak-shek-kok-ground';
  mesh.receiveShadow = true;
  mesh.userData.noCast = true;
  campusRoot.add(mesh);
}

function blendCampusHillsideApron(campusRoot, data) {
  if (!campusRoot) return;
  const scene = campusRoot.parent;
  const shoreLimit = makeCampusShoreLimit(campusRoot);
  const shelfSample = makeShelfSampler(scene);
  const needleMesh = scene && scene.getObjectByName('needle-hill-west-ridge');
  const shelfMesh = scene && scene.getObjectByName('tolo-landward-shelf');
  const needleSample = makeMeshHeightSampler(needleMesh);
  const needleNormal = makeMeshNormalSampler(needleMesh);
  const shelfNormal = makeMeshNormalSampler(shelfMesh, 40, 72);
  const coverLimit = { minX: -820, maxX: 560, minZ: -1140, maxZ: 420 };
  if (!campusRoot.userData.w8dShelfProbe) campusRoot.userData.w8dShelfProbe = makeMeshCoverProbe(shelfMesh, 8, coverLimit);
  if (!campusRoot.userData.w8dNeedleProbe) campusRoot.userData.w8dNeedleProbe = makeMeshCoverProbe(needleMesh, 8, coverLimit);
  const shelfProbe = campusRoot.userData.w8dShelfProbe;
  const needleProbe = campusRoot.userData.w8dNeedleProbe;
  const existing = campusRoot.getObjectByName('cuhk-hillside-apron');
  if (existing) {
    campusRoot.remove(existing);
    if (existing.geometry) existing.geometry.dispose();
    if (existing.material) existing.material.dispose();
  }
  const terrain = campusRoot.getObjectByName('cuhk-terrain');
  if (!terrain || !terrain.geometry) return;
  const pos = terrain.geometry.getAttribute('position');
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    minX = Math.min(minX, pos.getX(i));
    maxX = Math.max(maxX, pos.getX(i));
    minZ = Math.min(minZ, pos.getZ(i));
    maxZ = Math.max(maxZ, pos.getZ(i));
  }
  const sampler = campusRoot.userData.sampler;
  const rimVerts = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    if (Math.abs(x - minX) < 0.08 || Math.abs(x - maxX) < 0.08 || Math.abs(z - minZ) < 0.08 || Math.abs(z - maxZ) < 0.08) {
      rimVerts.push([x, pos.getY(i), z]);
    }
  }

  function rimHeight(x, z) {
    let best = Infinity;
    let y = 2;
    for (const v of rimVerts) {
      const d = (v[0] - x) * (v[0] - x) + (v[2] - z) * (v[2] - z);
      if (d < best) {
        best = d;
        y = v[1];
      }
    }
    return y;
  }

  const terrainHeight = makeTerrainHeightSampler(pos);
  const terrainSample = makeMeshHeightSampler(terrain, 18, 36);
  const shelfGreen = new THREE.Color(0x3a6244);
  const needleGreen = new THREE.Color(0x3f6a42);

  function distOutside(x, z) {
    const dx = x < minX ? minX - x : x > maxX ? x - maxX : 0;
    const dz = z < minZ ? minZ - z : z > maxZ ? z - maxZ : 0;
    if (dx === 0 && dz === 0) {
      return -Math.min(x - minX, maxX - x, z - minZ, maxZ - z);
    }
    return Math.hypot(dx, dz);
  }

  addPakShekKokGround(campusRoot, terrain, minX, maxX, minZ, shoreLimit);
  // Keep every survey boundary on a grid line. The coarse outer grid costs
  // roughly 14% of the former 3-unit grid at equal coverage.
  const pad = 280;
  const step = 8;
  const padCells = pad / step;
  const innerCols = Math.max(1, Math.ceil((maxX - minX) / step));
  const innerRows = Math.max(1, Math.ceil((maxZ - minZ) / step));
  const cols = innerCols + padCells * 2 + 1;
  const rows = innerRows + padCells * 2 + 1;
  const gridCoord = (i, lo, hi, count) => {
    const k = i - padCells;
    if (k < 0) return lo + k * step;
    if (k > count) return hi + (k - count) * step;
    return lerp(lo, hi, k / count);
  };
  const positions = [];
  const colors = [];
  const vertMeta = [];
  const indexOf = new Int32Array(cols * rows).fill(-1);

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      let x = gridCoord(i, minX, maxX, innerCols);
      let z = gridCoord(j, minZ, maxZ, innerRows);
      const outside0 = distOutside(x, z);
      if (outside0 < -16 || outside0 > pad - 16) continue;
      // The northern extension owns this strip; do not stack a second
      // independently sampled hillside across its surface.
      if (shoreLimit && z < minZ && x >= minX - 0.01) continue;
      const [east0, south0] = sceneToSurvey(x, z);
      // The 2 m station grid and 3 m district grid already meet here.
      // An extra strip draped across the rim bridges over the rail cutting.
      if (needleMesh && south0>2800 && east0>330 && east0<780) continue;
      if (needleMesh?.geometry.userData.westernSurvey && east0<-420 && south0>840 && south0<2270) continue;
      const wobble = (hash2(east0 * 0.04, south0 * 0.037) - 0.5) * 3.2;
      if (outside0 > 40 && outside0 < 70) {
        x += wobble * 0.35;
        z += wobble * 0.25;
      }
      const outside = distOutside(x, z);
      const [east, south] = sceneToSurvey(x, z);
      const sample = sampler ? sampler.sample(east, south) : { elev: 16, water: 0 };
      const wet = sample.water > 0.42;
      const eastShore = x > maxX + 4 || (east > 1120 && sample.elev < 6);
      const harbour = wet || eastShore;
      const openWater = sample.water > 0.72;
      // The shelf is not a water mask. Its absence must never authorize
      // green geometry over the harbour, even outside the baked survey.
      if (shoreLimit && x >= shoreLimit(z) - 0.55) continue;
      if (openWater || harbour) continue;
      const inland = true;
      // Overlap inland under the campus rim so the terrain edge cannot open a pale crack.
      // Landward joins that already meet Needle Hill or the shelf only need a hairline tuck.
      const landwardRim = inland
        ? Math.min(x - minX, maxZ - z, z - minZ) <= (maxX - x)
        : (x < minX + 10 || z > maxZ - 10 || z < minZ + 10);
      if (outside < (landwardRim ? -step - 0.1 : -16)) continue;
      const shelfHit = shelfSample ? shelfSample(x, z) : null;
      const shelfY = shelfHit ? shelfHit.y : shelfHeightApprox(x, z);
      const shelfColor = shelfHit && shelfHit.color ? shelfHit.color : shelfGreen;
      const needleHit = needleSample ? needleSample(x, z) : null;
      const needleY = needleHit ? needleHit.y : null;
      const needleCovers = !!(needleProbe && needleProbe(x, z) && needleY != null && needleY > 0.2);
      const shelfCovers = !!(shelfProbe && shelfProbe(x, z));
      const onNeedle = needleCovers && (!shelfCovers || needleY >= shelfY - 1.2);
      const coastGap = !shelfCovers && !onNeedle && x > 200 && z > 190;
      let groundY = onNeedle ? needleY : (coastGap ? -0.18 : shelfY);
      const groundColor = onNeedle
        ? (needleHit.color || needleGreen)
        : (coastGap ? shelfGreen : shelfColor);
      // Buried needle or shelf vertices under the survey mesh sit far below the
      // rim. Sample the hillside just outside the edge so the apron follows it.
      if (x < minX + 10 && needleSample) {
        const hill = needleSample(Math.min(x, minX - 18), z);
        if (hill && hill.y > groundY + 1.5) groundY = hill.y;
      }
      if (z > maxZ - 10 && shelfSample) {
        const lip = shelfSample(x, Math.max(z, maxZ + 20));
        if (lip && lip.y > groundY + 1.5) groundY = lip.y;
      }
      const shelfSolid = !!(shelfCovers && shelfHit && shelfY > -0.8);
      const westNeedle = x < minX + 8 && (onNeedle || (needleProbe && needleProbe(x, z) && needleY != null && needleY > -0.4));
      const rimX = clamp(x, minX, maxX);
      const rimZ = clamp(z, minZ, maxZ);
      const terrainHit = terrainSample ? terrainSample(outside < 0 ? x : rimX, outside < 0 ? z : rimZ) : null;
      const rimY = terrainHit ? terrainHit.y : terrainHeight(rimX, rimZ, rimHeight(rimX, rimZ));
      const rimColor = terrainHit && terrainHit.color
        ? terrainHit.color
        : (terrainSample ? (terrainSample(rimX, rimZ) || {}).color : null);
      const dropH = rimY - groundY;
      const groundCovered = onNeedle || shelfSolid;
      const westOrSouth = x < minX + 12 || z > maxZ - 12;
      // Where the mountain or shelf already meets the survey rim, a visible apron
      // reads as a darker jagged band. Leave those joins to the stitched hillside.
      if (landwardRim && groundCovered && outside > step + 0.1) continue;
      // Compare the rim with the hillside just outside the edge. Sampling the
      // tapered slope farther out made the apron keep a wide band.
      let rimHillY = null;
      if (x < minX + 12 && needleSample) {
        const hill = needleSample(minX - 18, clamp(z, minZ, maxZ));
        if (hill) rimHillY = hill.y;
      }
      if (z > maxZ - 12 && shelfSample) {
        const lip = shelfSample(clamp(x, minX, maxX), maxZ + 20);
        if (lip && (rimHillY == null || lip.y >= rimHillY - 1.2)) rimHillY = lip.y;
      }
      const hillMeetsRim = westOrSouth && rimHillY != null && Math.abs(rimY - rimHillY) < 3.2;
      // A short drop reads as a dark cliff. Carry the slope far enough that the rim meets the hillside.
      const span = hillMeetsRim
        ? 6
        : harbour
          ? 28
          : clamp(36 + Math.max(0, dropH) * 1.65, 42, 148);
      // Keep the outer cutoff past the seat, and vary it so the join is not a
      // rectangle parallel to the survey grid. The pad must stay larger than
      // this reach, otherwise the mesh boundary itself becomes the straight seam.
      const overlap = coastGap ? 22 : 16;
      const seatAt = span + overlap;
      const joinLobe = hash2(east * 0.0075, south * 0.0068);
      const joinWave = 0.5 + 0.5 * Math.sin(east * 0.013 + south * 0.011);
      const extra = (westNeedle || onNeedle)
        ? 10 + joinLobe * 16
        : westOrSouth
          ? 18 + joinLobe * 36 + joinWave * 14
          : 10 + joinLobe * 20 + joinWave * 6;
      const join = coastGap
        ? Math.max(136, seatAt + extra * 0.45)
        : (groundCovered || westNeedle ? seatAt + extra : seatAt + extra * 0.7);
      if (outside > Math.min(pad - 18, join)) continue;
      const meetCap = 0.6 + joinLobe * 0.8 + joinWave * 0.4;
      if (hillMeetsRim && outside > Math.max(step + 0.1, meetCap)) continue;
      if (groundCovered && westOrSouth && Math.abs(rimY - groundY) < 2.4 && outside > step + 0.1) continue;
      if ((westNeedle || onNeedle) && outside > (hillMeetsRim ? step + 0.1 : span + 18)) continue;
      const t = clamp(Math.max(0, outside) / span, 0, 1);
      const ridge = (hash2(x * 0.021, z * 0.019) - 0.5) * (harbour ? 0.015 : 0.035) * Math.sin(Math.max(t, 0.05) * Math.PI) * (1 - t);
      let y;
      let seated = false;
      if (outside < 0 && inland) {
        // Keep the overlap physically below the survey, especially along
        // the shallow viewing angles of the Tolo cycle track.
        y = rimY - 0.09 - 0.09 * smoothstep(0, step, -outside);
      } else if (outside <= 0.01) {
        y = rimY - 0.035;
      } else {
        const slopeY = lerp(rimY, groundY + 0.04, smoothstep(0, span, outside)) + ridge;
        y = slopeY;
        seated = outside >= span * 0.88 || (groundCovered && slopeY <= groundY + 0.45);
      }
      if (outside >= span) {
        y = groundY + 0.008;
        seated = true;
      }
      if ((westNeedle || onNeedle) && outside > 0.01) {
        const hillY = groundY;
        y = Math.max(y, hillY + 0.012);
        if (outside >= span * 0.72 || hillMeetsRim) {
          y = hillY + 0.012;
          seated = true;
        }
      }
      if (shelfSolid && outside > 0.01) y = Math.max(y, Math.max(shelfY, groundY) + 0.01);
      // Ease onto the hillside instead of snapping, which drew a straight seat line.
      if (groundCovered && outside > 1 && y < groundY + 1.4) {
        const seatT = smoothstep(groundY + 1.4, groundY + 0.12, y);
        y = lerp(y, groundY + 0.008, seatT);
        if (seatT > 0.92) seated = true;
      }
      const n = hash2(x * 0.05, z * 0.05);
      let c;
      if (outside <= 0.6 && rimColor) {
        c = rimColor.clone().lerp(groundColor, 0.35);
      } else if (outside < 10 && rimColor) {
        c = rimColor.clone().lerp(groundColor, smoothstep(0.6, 10, outside));
      } else {
        c = groundColor.clone();
      }
      if (seated || outside > 1.2) c = groundColor.clone();
      c.offsetHSL(0, 0.004, (n - 0.5) * 0.004);
      indexOf[j * cols + i] = positions.length / 3;
      positions.push(x, y, z);
      colors.push(c.r, c.g, c.b);
      vertMeta.push({ x, z, outside, span, seated, onNeedle, groundCovered, join });
    }
  }

  // Drop isolated apron islands. A ragged cutoff otherwise leaves speckles
  // sitting on Needle Hill and reads as a jagged join.
  const keep = new Uint8Array(cols * rows);
  const stack = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const idx = indexOf[j * cols + i];
      if (idx < 0) continue;
      if (vertMeta[idx].outside <= step + 0.1) {
        keep[j * cols + i] = 1;
        stack.push(i, j);
      }
    }
  }
  while (stack.length) {
    const j = stack.pop();
    const i = stack.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
      const cell = nj * cols + ni;
      if (keep[cell] || indexOf[cell] < 0) continue;
      keep[cell] = 1;
      stack.push(ni, nj);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      if (!keep[j * cols + i]) indexOf[j * cols + i] = -1;
    }
  }

  const indices = [];
  const emitApronTriangle = (a, b, c) => {
    if (a < 0 || b < 0 || c < 0) return;
    if (shoreLimit) {
      const pa = vertMeta[a];
      const pb = vertMeta[b];
      const pc = vertMeta[c];
      // Do not bridge a concave section of seawall with a coarse diagonal.
      for (const [p, q] of [[pa, pb], [pb, pc], [pc, pa]]) {
        for (const t of [0.25, 0.5, 0.75]) {
          const z = lerp(p.z, q.z, t);
          if (lerp(p.x, q.x, t) >= shoreLimit(z) - 0.45) return;
        }
      }
    }
    indices.push(a, b, c);
  };
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const a = indexOf[j * cols + i];
      const b = indexOf[j * cols + i + 1];
      const c = indexOf[(j + 1) * cols + i];
      const d = indexOf[(j + 1) * cols + i + 1];
      emitApronTriangle(a, c, b);
      emitApronTriangle(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  // Match hillside shading so the apron does not read as a darker rectangular band.
  const apronNormals = geo.getAttribute('normal');
  if (apronNormals) {
    for (let i = 0; i < apronNormals.count; i++) {
      const meta = vertMeta[i];
      let nx = apronNormals.getX(i);
      let ny = apronNormals.getY(i);
      let nz = apronNormals.getZ(i);
      const groundN = meta
        ? (meta.onNeedle && needleNormal ? needleNormal(meta.x, meta.z) : null)
          || (shelfNormal ? shelfNormal(meta.x, meta.z) : null)
        : null;
      if (groundN && meta && meta.groundCovered && meta.outside >= -2 && groundN.y > 0.05) {
        // Ease into the shelf normal instead of snapping to its nearest
        // vertex at the survey edge.
        const w = meta.seated ? 0.92 : 0.35 + 0.5 * smoothstep(0, 18, meta.outside);
        nx = lerp(nx, groundN.x, w);
        ny = lerp(ny, groundN.y, w);
        nz = lerp(nz, groundN.z, w);
      } else if (groundN && meta && meta.groundCovered && groundN.y > 0.05) {
        nx = lerp(nx, groundN.x, 0.35);
        ny = lerp(ny, groundN.y, 0.35);
        nz = lerp(nz, groundN.z, 0.35);
      } else {
        nx *= 0.18;
        nz *= 0.18;
        ny = ny * 0.18 + 0.82;
      }
      const len = Math.hypot(nx, ny, nz) || 1;
      apronNormals.setXYZ(i, nx / len, ny / len, nz / len);
    }
    apronNormals.needsUpdate = true;
  }
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.94,
      metalness: 0,
      fog: true,
      side: THREE.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: 2.5,
      polygonOffsetUnits: 4,
    })
  );
  mesh.receiveShadow = true;
  mesh.userData.noCast = true;
  mesh.userData.triangleCount = indices.length / 3;
  mesh.userData.gridStep = step;
  mesh.name = 'cuhk-hillside-apron';
  mesh.frustumCulled = false;
  mesh.renderOrder = 0;
  campusRoot.add(mesh);
  const skirt = campusRoot.getObjectByName('cuhk-terrain-skirt');
  if (skirt) skirt.visible = false;
  campusRoot.userData.w8dHillsideApron = true;
  if (shelfSample) campusRoot.userData.w8dApronShelf = true;
  sealSoutheastCoastGap(campusRoot, data);
}

function sealSoutheastCoastGap(campusRoot, data) {
  const existing = campusRoot.getObjectByName('cuhk-coast-seal');
  if (existing) {
    campusRoot.remove(existing);
    if (existing.geometry) existing.geometry.dispose();
  }
  const sampler = campusRoot.userData.sampler;
  const shoreLimit = makeCampusShoreLimit(campusRoot);
  const step = 3;
  const x0 = 236;
  const x1 = 392;
  const z0 = 214;
  const z1 = 332;
  const cols = Math.round((x1 - x0) / step) + 1;
  const rows = Math.round((z1 - z0) / step) + 1;
  const positions = [];
  const colors = [];
  const indexOf = new Int32Array(cols * rows).fill(-1);
  const deep = new THREE.Color(0x2c4a2a);
  const hill = new THREE.Color(0x314f2c);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = x0 + i * step;
      const z = z0 + j * step;
      const [east, south] = sceneToSurvey(x, z);
      const sample = sampler ? sampler.sample(east, south) : { elev: 4, water: 0 };
      const gapFill = x >= 268 && x <= 348 && z >= 248 && z <= 304;
      // The southeast seal must obey the same shoreline as the apron.
      if (shoreLimit && x >= shoreLimit(z) - 0.55) continue;
      if (sample.water > 0.72 || (sample.water > 0.48 && !gapFill)) continue;
      const n = hash2(x * 0.04, z * 0.037);
      const c = deep.clone().lerp(hill, 0.35 + n * 0.3);
      indexOf[j * cols + i] = positions.length / 3;
      positions.push(x, (gapFill ? 0.02 : -0.08) + n * 0.04, z);
      colors.push(c.r, c.g, c.b);
    }
  }
  const indices = [];
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const a = indexOf[j * cols + i];
      const b = indexOf[j * cols + i + 1];
      const c = indexOf[(j + 1) * cols + i];
      const d = indexOf[(j + 1) * cols + i + 1];
      if (a >= 0 && b >= 0 && c >= 0) indices.push(a, c, b);
      if (b >= 0 && d >= 0 && c >= 0) indices.push(b, c, d);
    }
  }
  if (!indices.length) return;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.97,
      metalness: 0,
      fog: true,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  mesh.receiveShadow = true;
  mesh.userData.noCast = true;
  mesh.name = 'cuhk-coast-seal';
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  campusRoot.add(mesh);
}

function ridgePalette(name) {
  if (name === 'pat-sin-leng-ridge') {
    return {
      valley: 0x243f2c, forest: 0x3a6438, olive: 0x6e8c40, sunlit: 0x92aa4c, crest: 0xa88852,
      haze: 0x8ea4ae, hazeAmt: 0.12, hazeNear: 780, hazeFar: 2200,
    };
  }
  if (name === 'ma-on-shan-massif') {
    return {
      valley: 0x223f2c, forest: 0x38643c, olive: 0x6c8a42, sunlit: 0x90a84e, crest: 0xa68650,
      haze: 0x8aa0aa, hazeAmt: 0.11, hazeNear: 900, hazeFar: 2500,
    };
  }
  if (name === 'lion-rock-sha-tin-ridge' || name === 'sha-tin-fo-tan-horizon') {
    return {
      valley: 0x2a4634, forest: 0x426844, olive: 0x6e8846, sunlit: 0x8ca050, crest: 0xa08454,
      haze: 0x849aa4, hazeAmt: 0.16, hazeNear: 980, hazeFar: 2700,
    };
  }
  if (name === 'needle-hill-west-ridge' || name === 'tai-po-cloudy-hill') {
    return {
      valley: 0x3a6244, forest: 0x45704a, olive: 0x4e7a52, sunlit: 0x5a8658, crest: 0x6a8e62,
      haze: 0x7d9488, hazeAmt: 0.1, hazeNear: 860, hazeFar: 2400, muted: true,
    };
  }
  return {
    valley: 0x2a4c34, forest: 0x406844, olive: 0x6c8a44, sunlit: 0x8aa04e, crest: 0xa08454,
    haze: 0x7d9488, hazeAmt: 0.1, hazeNear: 860, hazeFar: 2400,
  };
}

function recolorRidgeMesh(mesh) {
  if (!mesh || !mesh.geometry || mesh.userData.w8dShaded) return;
  const pos = mesh.geometry.getAttribute('position');
  if (!pos) return;
  mesh.geometry.computeVertexNormals();
  const nrm = mesh.geometry.getAttribute('normal');
  const pal = ridgePalette(mesh.name);
  const valley = new THREE.Color(pal.valley);
  const forest = new THREE.Color(pal.forest);
  const olive = new THREE.Color(pal.olive);
  const sunlit = new THREE.Color(pal.sunlit);
  const crest = new THREE.Color(pal.crest);
  const haze = new THREE.Color(pal.haze);
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    minY = Math.min(minY, pos.getY(i));
    maxY = Math.max(maxY, pos.getY(i));
  }
  const span = Math.max(1, maxY - minY);
  const colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = (y - minY) / span;
    const ny = nrm ? nrm.getY(i) : 1;

    const slope = 1 - Math.max(0, Math.min(1, ny));
    // Keep only slope in the base colour. The standard material gets
    // directional illumination from the current outdoor sun.
    const sun = Math.max(0, ny * 0.62);
    const n = hash2(x * 0.017, z * 0.019);
    let c = valley.clone().lerp(forest, smoothstep(0.03, 0.28, t));
    if (pal.muted) {
      c.lerp(olive, smoothstep(0.18, 0.62, t) * (0.42 + sun * 0.16));
      c.lerp(sunlit, smoothstep(0.46, 0.88, t) * (0.22 + sun * 0.12));
      if (t > 0.72) c.lerp(crest, ((t - 0.72) / 0.28) * 0.28);
      c.lerp(valley, slope * 0.46);
    } else {
      c.lerp(olive, smoothstep(0.16, 0.54, t) * (0.62 + sun * 0.34));
      c.lerp(sunlit, smoothstep(0.3, 0.78, t) * (0.52 + sun * 0.46));
      if (t > 0.62) c.lerp(crest, ((t - 0.62) / 0.38) * 0.58);
      c.lerp(valley, slope * 0.52);
      if (sun > 0.62 && t > 0.28) c.lerp(sunlit, 0.16);
    }
    c.offsetHSL(0, pal.muted ? 0.006 : 0.014, (n - 0.5) * (pal.muted ? 0.022 : 0.045));
    const dist = Math.hypot(x, z);
    c.lerp(haze, pal.hazeAmt * (0.38 + smoothstep(pal.hazeNear, pal.hazeFar, dist) * 0.7));
    colors.push(c.r, c.g, c.b);
  }
  mesh.geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  if (mesh.material) {
    mesh.material.vertexColors = true;
    mesh.material.fog = true;
    mesh.material.needsUpdate = true;
  }
  mesh.userData.w8dShaded = true;
}

function saveMeshBaseColors(mesh, key) {
  if (!mesh || !mesh.geometry || mesh.userData[key]) return;
  const col = mesh.geometry.getAttribute('color');
  if (!col) return;
  mesh.userData[key] = Float32Array.from({ length: col.count * 3 }, (_, i) => {
    const vi = Math.floor(i / 3);
    const ch = i % 3;
    return ch === 0 ? col.getX(vi) : ch === 1 ? col.getY(vi) : col.getZ(vi);
  });
}

function saveHorizonBaseColors(campusRoot) {
  const scene = campusRoot && campusRoot.parent;
  if (!scene) return;
  saveMeshBaseColors(scene.getObjectByName('needle-hill-west-ridge'), 'w8dNeedleBaseColor');
  saveMeshBaseColors(scene.getObjectByName('tolo-landward-shelf'), 'w8dShelfBaseColor');
}

function upgradeHongKongRidges(campusRoot) {
  const scene = campusRoot && campusRoot.parent;
  if (!scene) return;
  const names = [
    'pat-sin-leng-ridge',
    'ma-on-shan-massif',
    'lion-rock-sha-tin-ridge',
    'sha-tin-fo-tan-horizon',
    'tai-po-cloudy-hill',
    'plover-cove-hills',
  ];
  let found = 0;
  for (const name of names) {
    const mesh = scene.getObjectByName(name);
    if (mesh) {
      recolorRidgeMesh(mesh);
      found += 1;
    }
  }
  if (found) campusRoot.userData.w8dRidges = found;
}

function blendLandwardShelfNearCampus(campusRoot) {
  const scene = campusRoot && campusRoot.parent;
  const shelf = scene && scene.getObjectByName('tolo-landward-shelf');
  const terrain = campusRoot && campusRoot.getObjectByName('cuhk-terrain');
  if (!shelf || !shelf.geometry || !terrain || !terrain.geometry) return;
  const spos = shelf.geometry.getAttribute('position');
  const scol = shelf.geometry.getAttribute('color');
  const tpos = terrain.geometry.getAttribute('position');
  if (!spos || !scol || !tpos) return;
  saveMeshBaseColors(shelf, 'w8dShelfBaseColor');
  const base = shelf.userData.w8dShelfBaseColor;
  if (!base) return;
  if (!shelf.userData.w8dShelfBaseY) {
    shelf.userData.w8dShelfBaseY = Float32Array.from({ length: spos.count }, (_, i) => spos.getY(i));
  }
  if (!shelf.userData.w8dShelfBaseX) {
    shelf.userData.w8dShelfBaseX = Float32Array.from({ length: spos.count }, (_, i) => spos.getX(i));
    shelf.userData.w8dShelfBaseZ = Float32Array.from({ length: spos.count }, (_, i) => spos.getZ(i));
  }
  const shelfBaseY = shelf.userData.w8dShelfBaseY;
  const shelfBaseX = shelf.userData.w8dShelfBaseX;
  const shelfBaseZ = shelf.userData.w8dShelfBaseZ;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < tpos.count; i++) {
    minX = Math.min(minX, tpos.getX(i));
    maxX = Math.max(maxX, tpos.getX(i));
    minZ = Math.min(minZ, tpos.getZ(i));
    maxZ = Math.max(maxZ, tpos.getZ(i));
  }
  const deep = new THREE.Color(0x35563e);
  const hill = new THREE.Color(0x3f6a42);
  const near = new THREE.Color(0x45704a);
  for (let i = 0; i < spos.count; i++) {
    const x = shelfBaseX[i];
    const z = shelfBaseZ[i];
    const dx = x < minX ? minX - x : x > maxX ? x - maxX : 0;
    const dz = z < minZ ? minZ - z : z > maxZ ? z - maxZ : 0;
    const outside = Math.hypot(dx, dz);
    // Cover the west and south shelf the review cameras actually see. The old
    // west falloff died between x=-2500 and x=-900 and left a pale haze band.
    const westBand = smoothstep(-5400, -4000, x) * (1 - smoothstep(minX - 30, minX + 90, x))
      * smoothstep(-2800, -1700, z) * (1 - smoothstep(3400, 4400, z));
    const southBand = smoothstep(maxZ - 70, maxZ + 30, z) * (1 - smoothstep(maxZ + 2400, maxZ + 3600, z))
      * smoothstep(minX - 3000, minX - 1700, x) * (1 - smoothstep(maxX + 60, maxX + 480, x));
    const harbourSide = x > 40 && z < maxZ - 30;
    const nearBand = harbourSide ? 0 : 1 - smoothstep(60, 1280, outside);
    const cover = Math.max(nearBand, westBand, southBand);
    if (cover < 0.02) continue;
    const n = hash2(x * 0.03, z * 0.027);
    const n2 = hash2(x * 0.017 + 1.7, z * 0.015 - 0.8);
    const target = deep.clone().lerp(hill, 0.42 + n * 0.32).lerp(near, n2 * 0.2);
    const bi = i * 3;
    const pale = base[bi + 1] > 0.18 || (base[bi] > 0.14 && base[bi + 1] < base[bi] + 0.2);
    const blend = Math.min(0.98, cover * (pale ? 0.97 : 0.9));
    let r = lerp(base[bi], target.r, blend);
    let g = lerp(base[bi + 1], target.g, blend);
    let b = lerp(base[bi + 2], target.b, blend);
    if (cover > 0.55 && (r > 0.12 || (g > r + 0.16 && r > 0.1))) {
      r = lerp(r, target.r, 0.82);
      g = lerp(g, target.g, 0.82);
      b = lerp(b, target.b, 0.82);
    }
    scol.setXYZ(i, r, g, b);
  }
  // Restore the authored shelf, then lift the south lip toward the campus
  // rim. The first shelf row sits ~19 m south of the survey edge, so hold that
  // row at rim height and ease out along a noisy contour.
  const needle = scene.getObjectByName('needle-hill-west-ridge');
  const needleSample = makeMeshHeightSampler(needle, 28, 56);
  const terrainSample = makeMeshHeightSampler(terrain, 18, 36);
  const southRim = [];
  for (let i = 0; i < tpos.count; i++) {
    if (Math.abs(tpos.getZ(i) - maxZ) < 0.25) {
      southRim.push({ x: tpos.getX(i), y: tpos.getY(i) });
    }
  }
  southRim.sort((a, b) => a.x - b.x);
  const southRimY = (x) => {
    if (!southRim.length) return 4;
    if (x <= southRim[0].x) return southRim[0].y;
    if (x >= southRim[southRim.length - 1].x) return southRim[southRim.length - 1].y;
    let lo = 0;
    let hi = southRim.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (southRim[mid].x < x) lo = mid;
      else hi = mid;
    }
    const a = southRim[lo];
    const b = southRim[hi];
    const t = (x - a.x) / Math.max(1e-4, b.x - a.x);
    return lerp(a.y, b.y, t);
  };
  const northRim = [];
  const westRim = [];
  for (let i = 0; i < tpos.count; i++) {
    if (Math.abs(tpos.getZ(i) - minZ) < 0.25) northRim.push({ x: tpos.getX(i), y: tpos.getY(i) });
    if (Math.abs(tpos.getX(i) - minX) < 0.25) westRim.push({ z: tpos.getZ(i), y: tpos.getY(i) });
  }
  northRim.sort((a, b) => a.x - b.x);
  westRim.sort((a, b) => a.z - b.z);
  const rimAlong = (pts, key, value, fallback = 2) => {
    if (!pts.length) return fallback;
    if (value <= pts[0][key]) return pts[0].y;
    if (value >= pts[pts.length - 1][key]) return pts[pts.length - 1].y;
    let lo = 0;
    let hi = pts.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (pts[mid][key] < value) lo = mid;
      else hi = mid;
    }
    const a = pts[lo];
    const b = pts[hi];
    const t = (value - a[key]) / Math.max(1e-4, b[key] - a[key]);
    return lerp(a.y, b.y, t);
  };
  const northRimY = (x) => rimAlong(northRim, 'x', x, 0);
  const westRimY = (z) => rimAlong(westRim, 'z', z, 2);
  let shelfDirty = false;
  for (let i = 0; i < spos.count; i++) {
    const y0 = shelfBaseY[i];
    let y = y0;
    let x = shelfBaseX[i];
    let z = shelfBaseZ[i];
    // The shelf grid skips the campus rectangle, so the first live row sits
    // 15–21 m off the survey rim. Pull that lip onto the rim; otherwise the
    // hole reads as a straight rectangular trench.
    const southEdge = Math.abs(z - 240) < 1.2 && x >= minX - 88 && x <= 220;
    const northEdge = Math.abs(z + 960) < 1.2 && x >= minX - 88 && x <= 140;
    const westEdge = Math.abs(x + 640) < 1.2 && z >= minZ - 24 && z <= -700;
    if (southEdge) {
      const rimY = southRimY(clamp(x, minX, maxX));
      z = maxZ - 1.35;
      if (rimY > 1.2) y = rimY - 0.08;
    } else if (northEdge) {
      const rimY = northRimY(clamp(x, minX, maxX));
      z = minZ + 1.35;
      if (Math.abs(rimY - y0) < 10) y = rimY - 0.08;
    } else if (westEdge) {
      const rimY = westRimY(clamp(z, minZ, maxZ));
      x = minX + 1.35;
      y = rimY - 0.08;
    }
    // Ease the first shelf rows outside the rim onto the campus lip so the
    // southwest corner cannot keep a rectangular height step.
    if (!southEdge && !northEdge && !westEdge && y0 > -0.35) {
      if (z > maxZ && z < maxZ + 56 && x >= minX - 48 && x <= maxX - 20) {
        const rimY = southRimY(clamp(x, minX, maxX));
        if (rimY > 2) {
          const t = smoothstep(0, 56, z - maxZ);
          y = lerp(rimY - 0.06, y, t);
        }
      } else if (x < minX && x > minX - 56 && z >= minZ - 20 && z <= maxZ + 20) {
        const rimY = westRimY(clamp(z, minZ, maxZ));
        if (rimY > 2) {
          const t = smoothstep(0, 56, minX - x);
          y = lerp(rimY - 0.06, y, t);
        }
      }
    }
    if (z >= maxZ - 48 && z <= maxZ + 168 && x >= minX - 88 && x <= maxX - 28 && y0 > -0.35) {
      const rimY = southRimY(clamp(x, minX, maxX));
      if (rimY > 4) {
        const dist = z - maxZ;
        const lobe = hash2(x * 0.012, z * 0.014);
        const wave = 0.5 + 0.5 * Math.sin(x * 0.016 - z * 0.011);
        const hold = 24 + lobe * 8;
        const reach = hold + 52 + lobe * 42 + wave * 16;
        let target = y;
        if (dist <= 0) {
          const inland = terrainSample
            ? terrainSample(clamp(x, minX + 1, maxX - 1), clamp(z, minZ, maxZ))
            : null;
          const needleHit = needleSample ? needleSample(x, z) : null;
          if (x < minX + 2) {
            target = Math.max(y0, rimY - 0.1);
            if (needleHit && needleHit.y > 1) target = Math.min(target, needleHit.y - 0.14);
          } else {
            const ty = inland ? inland.y : rimY;
            target = Math.max(y0, Math.min(ty - 0.2, rimY - 0.1));
          }
        } else if (dist <= hold) {
          target = Math.max(y, rimY - 0.08);
          if (x < minX - 8) {
            const needleHit = needleSample ? needleSample(x, z) : null;
            if (needleHit && needleHit.y > 1) target = Math.max(y, Math.min(target, needleHit.y - 0.12));
          }
        } else {
          const t = smoothstep(hold, reach, dist);
          target = lerp(rimY - 0.08, y0, t);
        }
        if (target > y) y = target;
      }
    }
    // The Tai Po ground and Tolo Highway now cover this corner.
    // Keep the old low-detail infill below both carriageways.
    const [east,south] = sceneToSurvey(x,z);
    // The southern cutting now has its own continuous graded terrain.
    // The 40-unit shelf otherwise roofs over the railway and lower steps.
    if (south >= 2835 && south <= 3500 && east > 110 && east < 830) y=Math.min(y,-.5);
    // The low-resolution coastal shelf also runs underneath the village.
    // Keep its large faces below the western road and house foundations.
    if (needle?.geometry.userData.westernSurvey && east>-1100 && east<-334 && south>780 && south<2350) y=Math.min(y,-.5);
    if (south < 884 && east > -640 && east < 188) {
      const transition = smoothstep(823,884,south);
      y = lerp(Math.min(y,.06),y,transition);
    }
    if (
      Math.abs(spos.getX(i) - x) > 0.015
      || Math.abs(spos.getY(i) - y) > 0.015
      || Math.abs(spos.getZ(i) - z) > 0.015
    ) {
      spos.setXYZ(i, x, y, z);
      shelfDirty = true;
    }
  }
  scol.needsUpdate = true;
  if (shelfDirty) {
    spos.needsUpdate = true;
    shelf.geometry.computeVertexNormals();
    shelf.geometry.computeBoundingBox();
    shelf.geometry.computeBoundingSphere();
    campusRoot.userData.w8dShelfProbe = null;
  }
  shelf.userData.w8dShelfBlended = true;
}

function stitchNeedleHillToCampus(campusRoot) {
  const scene = campusRoot && campusRoot.parent;
  const needle = scene && scene.getObjectByName('needle-hill-west-ridge');
  const terrain = campusRoot && campusRoot.getObjectByName('cuhk-terrain');
  if (!needle || !needle.geometry || !terrain || !terrain.geometry) return;
  const npos = needle.geometry.getAttribute('position');
  const tpos = terrain.geometry.getAttribute('position');
  const ncol = needle.geometry.getAttribute('color');
  const tcol = terrain.geometry.getAttribute('color');
  if (!npos || !tpos) return;
  // The western streets and foundations are already fitted to both grids.
  // The distant ridge blend would bury the lanes by up to ten metres.
  const [,start] = surveyToScene(0,840), [,end] = surveyToScene(0,2270);
  const surveyed = z => needle.geometry.userData.westernSurvey && z>=start && z<=end;
  if (!needle.userData.w8dNeedleBaseY) {
    needle.userData.w8dNeedleBaseY = Float32Array.from({ length: npos.count }, (_, i) => npos.getY(i));
  }
  const base = needle.userData.w8dNeedleBaseY;
  let minX = Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < tpos.count; i++) {
    minX = Math.min(minX, tpos.getX(i));
    minZ = Math.min(minZ, tpos.getZ(i));
    maxZ = Math.max(maxZ, tpos.getZ(i));
  }
  const rim = [];
  for (let i = 0; i < tpos.count; i++) {
    if (Math.abs(tpos.getX(i) - minX) < 0.2) {
      rim.push({
        z: tpos.getZ(i),
        y: tpos.getY(i),
        color: tcol ? new THREE.Color(tcol.getX(i), tcol.getY(i), tcol.getZ(i)) : null,
      });
    }
  }
  rim.sort((a, b) => a.z - b.z);
  if (rim.length < 2) return;
  const rimAt = (z) => {
    if (z <= rim[0].z) return rim[0];
    if (z >= rim[rim.length - 1].z) return rim[rim.length - 1];
    let lo = 0;
    let hi = rim.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (rim[mid].z < z) lo = mid;
      else hi = mid;
    }
    const a = rim[lo];
    const b = rim[hi];
    const t = (z - a.z) / Math.max(1e-4, b.z - a.z);
    return {
      y: lerp(a.y, b.y, t),
      color: a.color && b.color ? a.color.clone().lerp(b.color, t) : (a.color || b.color),
    };
  };
  const terrainSample = makeMeshHeightSampler(terrain, 18, 36);
  let dirty = false;
  for (let i = 0; i < npos.count; i++) {
    const x = npos.getX(i);
    const z = npos.getZ(i);
    if (surveyed(z)) continue;
    const y0 = base[i];
    let target = y0;
    const underCampus = z >= minZ - 1.5 && z <= maxZ + 1.5;
    if (x > minX - 2 && underCampus) {
      const inland = terrainSample ? terrainSample(x, z) : null;
      const hit = rimAt(clamp(z, minZ, maxZ));
      const ty = inland ? inland.y : hit.y;
      // The west needle column sits just inside the survey rim. Leaving it
      // buried pulls the visible hillside into a cliff; raising it to the
      // inland survey height lets the coarse triangle poke through the rim.
      if (x < minX + 36) target = Math.min(ty - 0.18, hit.y - 0.05);
      else target = y0 > ty - 0.16 ? ty - 0.16 : y0;
    } else if (x >= minX - 28 && underCampus) {
      const hit = rimAt(clamp(z, minZ, maxZ));
      target = Math.max(y0, hit.y - 0.03);
    }
    if (Math.abs(npos.getY(i) - target) > 0.015) {
      npos.setY(i, target);
      dirty = true;
    }
  }
  // Lift the west hillside up to the campus rim, then ease back to the natural
  // ridge. Hold the first needle row so the coarse grid cannot open a step.
  for (let i = 0; i < npos.count; i++) {
    const x = npos.getX(i);
    const z = npos.getZ(i);
    if (surveyed(z) || x > minX + 28 || z < minZ - 48 || z > maxZ + 48) continue;
    if (x > minX - 2 && z >= minZ - 1.5 && z <= maxZ + 1.5) continue;
    const y0 = npos.getY(i);
    const hit = rimAt(clamp(z, minZ, maxZ));
    if (!hit) continue;
    const dist = Math.max(0, minX - x);
    const lobe = hash2(x * 0.011, z * 0.013);
    const wave = 0.5 + 0.5 * Math.sin(z * 0.017 + x * 0.009);
    const hold = 20 + lobe * 6;
    const reach = hold + 68 + lobe * 52 + wave * 22;
    const t = dist <= hold ? 0 : smoothstep(hold, reach, dist);
    const rimTarget = Math.max(hit.y - 0.04, base[i]);
    const target = lerp(rimTarget, base[i], t);
    if (target > y0 + 0.02) {
      npos.setY(i, target);
      dirty = true;
    }
  }
  if (!dirty && !ncol) return;
  npos.needsUpdate = true;
  needle.geometry.computeVertexNormals();
  needle.geometry.computeBoundingBox();
  needle.geometry.computeBoundingSphere();
  if (needle.material) {
    needle.material.roughness = 0.94;
    needle.material.polygonOffset = false;
    needle.material.needsUpdate = true;
  }
  needle.userData.w8dNeedleStitched = true;
}

function recolorNeedleHillContinuous(campusRoot) {
  const scene = campusRoot && campusRoot.parent;
  const needle = scene && scene.getObjectByName('needle-hill-west-ridge');
  const terrain = campusRoot && campusRoot.getObjectByName('cuhk-terrain');
  if (!needle || !needle.geometry || !terrain || !terrain.geometry) return;
  const npos = needle.geometry.getAttribute('position');
  const ncol = needle.geometry.getAttribute('color');
  const tpos = terrain.geometry.getAttribute('position');
  const tcol = terrain.geometry.getAttribute('color');
  if (!npos || !ncol || !tpos) return;
  saveMeshBaseColors(needle, 'w8dNeedleBaseColor');
  const base = needle.userData.w8dNeedleBaseColor;
  if (!base) return;
  let minX = Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < tpos.count; i++) {
    minX = Math.min(minX, tpos.getX(i));
    minZ = Math.min(minZ, tpos.getZ(i));
    maxZ = Math.max(maxZ, tpos.getZ(i));
  }
  const rim = [];
  for (let i = 0; i < tpos.count; i++) {
    if (Math.abs(tpos.getX(i) - minX) < 0.2) {
      rim.push({
        z: tpos.getZ(i),
        color: tcol ? new THREE.Color(tcol.getX(i), tcol.getY(i), tcol.getZ(i)) : null,
      });
    }
  }
  rim.sort((a, b) => a.z - b.z);
  const rimColorAt = (z) => {
    if (!rim.length) return null;
    if (z <= rim[0].z) return rim[0].color;
    if (z >= rim[rim.length - 1].z) return rim[rim.length - 1].color;
    let lo = 0;
    let hi = rim.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (rim[mid].z < z) lo = mid;
      else hi = mid;
    }
    const a = rim[lo];
    const b = rim[hi];
    if (!a.color || !b.color) return a.color || b.color;
    const t = (z - a.z) / Math.max(1e-4, b.z - a.z);
    return a.color.clone().lerp(b.color, t);
  };
  const hill = new THREE.Color(0x35563e);
  for (let i = 0; i < npos.count; i++) {
    const x = npos.getX(i);
    const z = npos.getZ(i);
    const bi = i * 3;
    const c = new THREE.Color(base[bi], base[bi + 1], base[bi + 2]);
    // Keep the original muted west hillside. Only ease the campus-facing rim.
    if (x > minX - 240 && x < minX + 56 && z > minZ - 40 && z < maxZ + 40) {
      const rimC = rimColorAt(clamp(z, minZ, maxZ));
      const u = smoothstep(minX - 240, minX - 8, Math.min(x, minX - 8));
      const n = hash2(x * 0.021, z * 0.019);
      if (rimC) c.lerp(rimC, (0.12 + u * 0.42) * (0.86 + n * 0.14));
      c.lerp(hill, (1 - u) * 0.08);
    }
    ncol.setXYZ(i, c.r, c.g, c.b);
  }
  ncol.needsUpdate = true;
  needle.userData.w8dNeedleContinuous = true;
}

function gradeWestTerrainRim(campusRoot) {
  const mesh = campusRoot && campusRoot.getObjectByName('cuhk-terrain');
  if (!mesh || !mesh.geometry) return;
  const pos = mesh.geometry.getAttribute('position');
  if (!pos) return;
  const scene = campusRoot.parent;
  const needle = scene && scene.getObjectByName('needle-hill-west-ridge');
  const needleSample = makeMeshHeightSampler(needle);
  const shelfSample = makeShelfSampler(scene);
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    minX = Math.min(minX, pos.getX(i));
    maxX = Math.max(maxX, pos.getX(i));
    minZ = Math.min(minZ, pos.getZ(i));
    maxZ = Math.max(maxZ, pos.getZ(i));
  }
  const band = 44;
  // The coast arrives after the forest. Keep the offset above the original
  // ground for each trunk and crown near this seam, including the adjoining
  // triangle row, then seat them again on the finished hillside.
  const rim = [];
  const sample = campusRoot.userData.getTerrainY;
  for (const tree of campusRoot.children) {
    if (!tree.isInstancedMesh || !tree.name.startsWith('campus-forest-')) continue;
    const matrix = tree.instanceMatrix.array;
    const offsets = [];
    for (let j=0; j<matrix.length; j+=16) {
      const x = matrix[j+12], z = matrix[j+14];
      if (Math.min(x-minX, maxZ-z, z-minZ) <= band+12) {
        offsets.push([j, matrix[j+13]-sample(x,z)]);
      }
    }
    if (offsets.length) rim.push([tree,offsets]);
  }
  if (!mesh.userData.w8dWestRimBase) {
    mesh.userData.w8dWestRimBase = Float32Array.from({ length: pos.count }, (_, i) => pos.getY(i));
  }
  const base = mesh.userData.w8dWestRimBase;
  const [,rimStart] = surveyToScene(0,840), [,rimEnd] = surveyToScene(0,2270);
  const [cutStart] = surveyToScene(330,0), [cutEnd] = surveyToScene(750,0);
  let dirty = false;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y0 = base[i];
    const west = x - minX;
    const south = maxZ - z;
    const north = z - minZ;
    const onWest = west >= -0.2 && west <= band && z >= minZ - 0.2 && z <= maxZ + 0.2;
    const onSouth = south >= -0.2 && south <= band && x >= minX - 0.2 && x <= maxX + 0.2;
    const onNorth = north >= -0.2 && north <= band && x >= minX - 0.2 && x <= maxX + 0.2;
    if (!onWest && !onSouth && !onNorth) continue;
    if (onWest && needle?.geometry.userData.westernSurvey && z>=rimStart && z<=rimEnd) continue;
    // Keep the low northern shoreline at its survey level. The distant
    // shelf loads after the walk meshes. Raising this rim towards it can
    // bury paths that have already been fitted to the shore.
    if (onNorth && y0 <= 0) continue;
    if (onSouth && x>=cutStart && x<=cutEnd) continue;
    let hill = null;
    let edgeDist = band;
    if (onWest && needleSample) {
      hill = needleSample(minX - 16, z) || needleSample(minX - 6, z);
      edgeDist = Math.min(edgeDist, west);
    }
    if (onSouth && shelfSample) {
      const lip = shelfSample(x, maxZ + 18) || shelfSample(x, maxZ + 8);
      if (lip && (!hill || lip.y >= (hill.y || 0) - 1.4)) hill = lip;
      edgeDist = Math.min(edgeDist, south);
    }
    if (onNorth && shelfSample) {
      const lip = shelfSample(x, minZ - 18) || shelfSample(x, minZ - 8);
      if (lip && (!hill || lip.y >= (hill.y || 0) - 1.4)) hill = lip;
      edgeDist = Math.min(edgeDist, north);
    }
    if (!hill || hill.y < 0.2) continue;
    // Keep the inland slope. Only ease a small leftover lip so the rim meets
    // the hillside without flattening the west or south faces into a pad.
    if (Math.abs(y0 - hill.y) > 8) continue;
    const t = 1 - clamp(edgeDist / band, 0, 1);
    const w = smoothstep(0, 1, t);
    const target = hill.y + 0.05;
    const next = lerp(y0, target, w * 0.42);
    if (Math.abs(pos.getY(i) - next) > 0.01) {
      pos.setY(i, next);
      dirty = true;
    }
  }
  if (!dirty) return;
  pos.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
  for (const [tree,offsets] of rim) {
    const matrix = tree.instanceMatrix.array;
    for (const [j,offset] of offsets) {
      matrix[j+13] = sample(matrix[j+12],matrix[j+14]) + offset;
    }
    tree.instanceMatrix.needsUpdate = true;
    tree.computeBoundingSphere();
  }
  campusRoot.userData.w8dWestRimGraded = true;
}

function matchTerrainRimNormals(campusRoot) {
  const mesh = campusRoot && campusRoot.getObjectByName('cuhk-terrain');
  if (!mesh || !mesh.geometry) return;
  const pos = mesh.geometry.getAttribute('position');
  const nor = mesh.geometry.getAttribute('normal');
  if (!pos || !nor) return;
  const scene = campusRoot.parent;
  const needleNormal = makeMeshNormalSampler(scene && scene.getObjectByName('needle-hill-west-ridge'));
  const shelfNormal = makeMeshNormalSampler(scene && scene.getObjectByName('tolo-landward-shelf'), 40, 72);
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    minX = Math.min(minX, pos.getX(i));
    maxX = Math.max(maxX, pos.getX(i));
    minZ = Math.min(minZ, pos.getZ(i));
    maxZ = Math.max(maxZ, pos.getZ(i));
  }
  const band = 36;
  let dirty = false;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const west = x - minX;
    const south = maxZ - z;
    const north = z - minZ;
    const edge = Math.min(west, south, north, maxX - x);
    if (edge > band) continue;
    let groundN = null;
    if (west <= band && needleNormal) groundN = needleNormal(minX - 14, z) || needleNormal(x, z);
    if (!groundN && shelfNormal) groundN = shelfNormal(x, z > maxZ - band ? maxZ + 16 : z < minZ + band ? minZ - 16 : z);
    if (!groundN) continue;
    const w = 0.55 + 0.4 * (1 - clamp(edge / band, 0, 1));
    const nx = lerp(nor.getX(i), groundN.x, w);
    const ny = lerp(nor.getY(i), groundN.y, w);
    const nz = lerp(nor.getZ(i), groundN.z, w);
    const len = Math.hypot(nx, ny, nz) || 1;
    nor.setXYZ(i, nx / len, ny / len, nz / len);
    dirty = true;
  }
  if (dirty) nor.needsUpdate = true;
}

function paintContinuousHillside(campusRoot, data) {
  const mesh = campusRoot && campusRoot.getObjectByName('cuhk-terrain');
  if (!mesh || !mesh.geometry || !data) return;
  const pos = mesh.geometry.getAttribute('position');
  const col = mesh.geometry.getAttribute('color');
  if (!pos || !col) return;
  const sampler = campusRoot.userData.sampler;
  const scene = campusRoot.parent;
  const shelfSample = makeShelfSampler(scene);
  const needleSample = makeMeshHeightSampler(scene && scene.getObjectByName('needle-hill-west-ridge'));
  const forestLo = new THREE.Color(0x3f8a38);
  const forestHi = new THREE.Color(0x62b04c);
  const lawn = new THREE.Color(0x6fba54);
  const hillGreen = new THREE.Color(0x4f9a42);
  const needleGreen = new THREE.Color(0x3f6a42);
  const shelfGreen = new THREE.Color(0x3a6244);
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    minX = Math.min(minX, pos.getX(i));
    maxX = Math.max(maxX, pos.getX(i));
    minZ = Math.min(minZ, pos.getZ(i));
    maxZ = Math.max(maxZ, pos.getZ(i));
  }
  let dirty = false;
  for (let i = 0; i < pos.count; i++) {
    const r = col.getX(i);
    const g = col.getY(i);
    const b = col.getZ(i);
    const pale = r > 0.28 && g < r + 0.14;
    const washed = r > 0.22 && g > 0.22 && b > 0.18 && Math.abs(r - g) < 0.08;
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const [east, south] = sceneToSurvey(x, z);
    const sample = sampler ? sampler.sample(east, south) : { elev: 20, water: 0 };
    if (sample.water > 0.45 || east > 1000) continue;
    const harbour = sample.water > 0.35 || east > 980 || (east > 900 && sample.elev < 10);
    const n = hash2(east * 0.07, south * 0.07);
    const t = data.terrain;
    const westHillEarly = x < minX + 220;
    const southHillEarly = z > maxZ - 220;
    const northHillEarly = z < minZ + 180;
    const rimPad = westHillEarly || southHillEarly ? 220 : (northHillEarly ? 180 : 112);
    const rim = !harbour && t && (
      east < t.east0 + rimPad
      || east > t.east0 + (t.cols - 1) * t.step - rimPad
      || south < t.south0 + rimPad
      || south > t.south0 + (t.rows - 1) * t.step - rimPad
    );
    if (!pale && !washed && !rim) continue;
    let c;
    if (rim) {
      const bnds = t;
      const edgeJitter = (hash2(east * 0.029, south * 0.026) - 0.5) * ((westHillEarly || southHillEarly) ? 56 : 18);
      const edge = Math.min(
        east - bnds.east0,
        bnds.east0 + (bnds.cols - 1) * bnds.step - east,
        south - bnds.south0,
        bnds.south0 + (bnds.rows - 1) * bnds.step - south
      ) + edgeJitter;
      const rimT = 1 - Math.max(0, Math.min(1, edge / rimPad));
      if (sample.elev > 48) c = hillGreen.clone().lerp(forestHi, 0.12 + n * 0.14);
      else if (sample.elev > 22) c = forestLo.clone().lerp(forestHi, 0.16 + n * 0.18);
      else c = lawn.clone().lerp(forestHi, 0.1 + n * 0.14);
      // Sample the hillside just outside the survey rim. Sampling under the
      // campus itself picked up buried mountain colours and left a bright pad.
      const westHill = x < minX + 220;
      const southHill = z > maxZ - 220;
      const northHill = z < minZ + 180;
      const needleHit = needleSample
        ? needleSample(westHill ? minX - 28 : x, z)
        : null;
      const shelfHit = shelfSample
        ? shelfSample(x, southHill ? maxZ + 28 : northHill ? minZ - 28 : z)
        : null;
      const neighbor = westHill
        ? ((needleHit && needleHit.color) || needleGreen).clone()
        : (needleHit && needleHit.y > 0.4 && needleHit.y >= ((shelfHit && shelfHit.y) || 0) - 1.2
          ? (needleHit.color || needleGreen)
          : ((shelfHit && shelfHit.color) || shelfGreen)).clone();
      const rimNoise = (hash2(east * 0.053, south * 0.049) - 0.5) * 0.22;
      const rimMix = Math.max(0, Math.min(1, rimT + rimNoise));
      const landward = westHill || southHill || northHill;
      c.lerp(neighbor, (landward ? 0.46 : 0.16) + rimMix * (landward ? 0.42 : 0.36));
      if (rimMix > (landward ? 0.12 : 0.66)) {
        c.lerp(neighbor, 0.5 + (rimMix - (landward ? 0.12 : 0.66)) * 0.7);
      }
      if (southHill) c.lerp(neighbor, 0.28 + rimMix * 0.42);
      if (westHill && rimMix > 0.04) c.lerp(neighbor, 0.5 + (rimMix - 0.04) * 0.7);
      if (southHill && rimMix > 0.04) c.lerp(neighbor, 0.42 + (rimMix - 0.04) * 0.64);
      if (northHill && rimMix > 0.08) c.lerp(neighbor, 0.28 + (rimMix - 0.08) * 0.5);
    } else if (sample.elev > 48) c = hillGreen.clone().lerp(forestHi, 0.2 + n * 0.3);
    else if (sample.elev > 22) c = forestLo.clone().lerp(forestHi, 0.3 + n * 0.4);
    else c = lawn.clone().lerp(forestHi, 0.18 + n * 0.28);
    col.setXYZ(i, c.r, c.g, c.b);
    dirty = true;
  }
  if (dirty) col.needsUpdate = true;
}

function buryShaTinToeUnderShelf(campusRoot) {
  const scene = campusRoot && campusRoot.parent;
  const sha = scene && scene.getObjectByName('sha-tin-fo-tan-horizon');
  const shelfSample = makeShelfSampler(scene);
  if (!sha || !sha.geometry || !shelfSample) return;
  const pos = sha.geometry.getAttribute('position');
  const col = sha.geometry.getAttribute('color');
  if (!pos) return;
  if (!sha.userData.w8dShaTinBaseY) {
    sha.userData.w8dShaTinBaseY = Float32Array.from({ length: pos.count }, (_, i) => pos.getY(i));
  }
  if (col && !sha.userData.w8dShaTinBaseColor) {
    sha.userData.w8dShaTinBaseColor = Float32Array.from({ length: pos.count * 3 }, (_, i) => {
      const vi = Math.floor(i / 3);
      const ch = i % 3;
      return ch === 0 ? col.getX(vi) : ch === 1 ? col.getY(vi) : col.getZ(vi);
    });
  }
  const base = sha.userData.w8dShaTinBaseY;
  const baseColor = sha.userData.w8dShaTinBaseColor;
  const shelfGreen = new THREE.Color(0x3a6244);
  let dirty = false;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y0 = base[i];
    const hit = shelfSample(x, z);
    if (!hit) {
      if (pos.getY(i) !== y0) {
        pos.setY(i, y0);
        dirty = true;
      }
      continue;
    }
    // The near toe of Sha Tin rises through the shelf and reads as a pale triangular wedge.
    // Keep it under the shelf through the south overview cameras, then ease back into the ridge.
    const fade = smoothstep(780, 1180, z);
    const buried = Math.min(y0, hit.y - 0.72);
    let target = lerp(buried, y0, fade);
    if (z < 800) target = Math.min(target, hit.y - 0.55);
    if (Math.abs(pos.getY(i) - target) > 0.01) {
      pos.setY(i, target);
      dirty = true;
    }
    if (col && baseColor && fade < 0.92) {
      const c = shelfGreen.clone();
      if (hit.color) c.lerp(hit.color, 0.62);
      const u = (1 - fade) * 0.9;
      const bi = i * 3;
      col.setXYZ(
        i,
        lerp(baseColor[bi], c.r, u),
        lerp(baseColor[bi + 1], c.g, u),
        lerp(baseColor[bi + 2], c.b, u)
      );
    }
  }
  if (!dirty && !col) return;
  pos.needsUpdate = true;
  if (col) col.needsUpdate = true;
  sha.geometry.computeVertexNormals();
  sha.userData.w8dShaTinBuried = true;
}

// The coast and ridge meshes are present once the outdoor layers are
// attached. Blend once then, before batching and before the first frame.
export function finishCampusEnvironment(campusRoot, data) {
  saveHorizonBaseColors(campusRoot);
  upgradeHongKongRidges(campusRoot);
  gradeWestTerrainRim(campusRoot);
  stitchNeedleHillToCampus(campusRoot);
  recolorNeedleHillContinuous(campusRoot);
  blendLandwardShelfNearCampus(campusRoot);
  buryShaTinToeUnderShelf(campusRoot);
  paintContinuousHillside(campusRoot, data);
  recolorNeedleHillContinuous(campusRoot);
  matchTerrainRimNormals(campusRoot);
  blendCampusHillsideApron(campusRoot, data);
}

// United Road. Crown centres and spread approximate the clusters in the
// LandsD aerial. The fourth column is a target canopy top in mPD, based on
// local CEDD 7-NE-17C surface returns. Keep the open strip along the bend,
// the Cascade, the shuttle apron and the path above the rock face clear.
const UNITED_GROVES = [
  // Tree bands along the western switchbacks. Tops follow 7-NE-17C
  // and 22A surface returns, leaving the tread and rail envelope open.
  // Tall trees over the two sides of the entrance. The optional fifth
  // value reserves trunk clearance where the high canopy overhangs.
  [50,1657,3.8,149], [58,1656,2.75,146,1.3], [65,1658,2.9,147,1.2],
  [52,1661,2.5,140,1.3], [53,1668,2.4,139,1.25], [60,1665,3.2,141],
  // Canopy behind the concrete span, with a clear space for the pier.
  [-46,1685,2.2,117], [-39,1686,2.1,116], [-35,1684,2.5,121], [-26,1687,2.4,116],
  [-38,1681,2.2,119], [-8,1672,2.5,129], [-14,1684,3.4,125], [15,1676,2.0,127], [-41,1684,2.1,118],
  [-42,1678,2.9,123], [-27,1673,2.8,133], [29,1666,2.7,138], [46,1675,2.4,132], [36,1663,3.8,138],
  [14,1666,3.1,136], [-41,1668,2.6,131], [-2,1668,2.8,137], [-34,1669,3.7,137], [40,1676,2.3,129],
  [21,1665,2.8,139], [-17,1673,3.1,131], [25,1674,2.2,127], [-5,1682,2.0,121], [1,1680,2.3,124],
  [-27,1667,2.8,137], [7,1668,2.7,130], [-44,1672,2.8,132], [-51,1680,2.4,121], [-51,1675,2.2,124],
  [-34,1677,3.6,133], [-19,1666,2.9,136], [-12,1674,2.6,131], [-13,1666,2.4,132], [33,1674,1.9,127],
  [6,1677,2.8,129], [-48,1669,2.2,130], [21,1674,2.0,128],
  [75,1602,3.4,156], [82,1601,3.5,156], [88,1598,3.5,153], [96,1598,2.8,153], [102,1599,2.4,154],
  [109,1598,3.5,161], [116,1599,3.7,162], [124,1598,3.4,159], [131,1601,3.6,161], [136,1598,3,154],
  [69,1607,3,157], [76,1608,4.1,157], [83,1607,3.2,153], [90,1605,4.1,155], [98,1605,3.8,156],
  [105,1607,4.1,160], [113,1604,4.2,159], [120,1605,3.5,157], [126,1607,3.9,154], [134,1606,4.1,160],
  [68,1613,3.5,157], [74,1615,3.5,156], [80,1612,3.5,154], [87,1613,3.2,154], [94,1611,3.3,155],
  [99,1614,3.7,157], [107,1614,3.5,158], [114,1612,3.4,162], [120,1611,3.9,156], [127,1613,3.5,158], [133,1614,4.1,160],
  [68,1621,3.7,155], [76,1622,4.1,155], [82,1619,3.7,155], [89,1620,3.3,160], [95,1620,3.1,155],
  [102,1621,3.3,157], [109,1621,3.3,159], [115,1619,2.9,159], [123,1619,4,157], [131,1620,4.1,159],
  [73,1629,3.8,153], [79,1627,3.6,158], [85,1626,3.9,157], [93,1627,3.7,158], [100,1626,2.8,155],
  [106,1628,3.4,156], [112,1626,2.8,162], [119,1625,4.2,158], [125,1624,3.8,154],
  [68,1633,3.4,152], [75,1634,3.1,152], [82,1634,3.2,151], [114,1631,2.4,153],
  [64.7,1662.5,2.65,147], [72,1658,1.7,140], [84,1658.5,3.3,147], [93,1658,2.9,144], [100,1662,2.5,145],
  [105,1662,2.7,144], [114.5,1659,2.5,143], [121,1652,3,145], [125,1651,2.6,144], [133,1652,3,142], [139.5,1665,2.4,142], [145,1659,2.6,143],
];

function addForestCanopy(group, data, sampler, flatten, onRoad, clearBank, woodland) {
  const terrain = data.terrain;
  const occ = makeOccupancy(data);

  // Keep crowns and trunks in the same spatial cells. Instance colours
  // let each visible cell draw every summer shade in a single pass.
  const cells = new Map();
  const autumn = [];
  const bankScale = n => 1.35 + n * 1.45;
  const occupied = new Set();
  const cover = [];
  const bin = (x,z) => Math.round(x/5)*1024 + Math.round(z/5);
  function plantCrown(east, south, n, sizeClass, bank = false, infill = false, site = null) {
    if (nearChungChiWater(east,south)) return;
    // Keep the excavation, the reception and both parking aisles clear.
    // The pre-demolition crowns include the roof of Staff Quarters E.
    if (!site && east>456 && east<552 && south>2374 && south<2481) return;
    // The sculpture and the view from the verge are between two crowns.
    if (!site && east>496 && east<522 && south>2338 && south<2357) return;
    // Leave the station forecourt and the return ramp clear of infill.
    if (east>=621 && east<=640 && south>=2215 && south<=2233) return;
    // Surveyed grove, queue and stair clearances at Ying Lin Tang.
    if (east>=574 && east<=645 && south>=2044 && south<=2108 ||
        east>=598 && east<=640 && south>=2024 && south<2044) return;
    // Replace the sparse generic planting on C147 only. Keep the hostel
    // side of the road, the neighbouring New Asia lawn and C235 intact.
    if (!site && east>=491 && east<=589 && south>=1625 && south<=1700
      && (south>=1644 || east>=530)
      && south<Math.min(1699-(east-518)*.4,1679-(east-562)*1.58)) return;
    // Both the procedural canopy and the aerial infill used to obscure
    // the tower, stair landings and upper walk. Replace just this bank.
    if (!site && east >= 43 && east <= 151 && south >= 1581 && south <= 1674 &&
        (east >= 52 || south >= 1640)) return;
    // Precomputed hillside crowns bypass onRoad. Keep their bases and
    // branches out of the excavated ramp and B2 loading spaces.
    if (!site && east >= -52 && east < 43 && south >= 1666 && south <= 1687) return;
    // The west verge has its own crowns and low shrubs. A centre-only
    // road test lets older crowns spread across the narrow pavements.
    if (east >= -46 && east <= -28 && south >= 1707 && south <= 1779) return;
    // The art gallery bank, brick court and stair fork have their own
    // planting. Older crowns can obscure the road or sit on a stair.
    if (east>=104 && east<=205 && south>=1810 && south<=1860) return;
    // Infill includes low crowns crossing the bottom flight. Replace
    // the corridor with high-canopy samples and clear the stair bends.
    if (south>1860 && south<=1909 && east>=173 && east<=199) return;
    if (infill && east>=130 && east<=205 && south>1860 && south<=1915
        && onRoad?.(east,south,1.35)) return;
    // Keep aerial and bank crowns off the Ho Sin-Hang west entrance steps.
    if (east >= 258.5 && east <= 270.2 && south >= 1921.8 && south <= 1932.2) return;
    // Keep aerial and bank crowns off the Mong Engineering south annex,
    // forecourt paving and the small east parking apron.
    if (east >= 334 && east <= 378 && south >= 1914 && south <= 1938) return;
    if (east >= 364 && east <= 376 && south >= 1885 && south <= 1895) return;
    if (east >= 346 && east <= 374 && south >= 1862 && south <= 1882) return;
    // The service lane and the east courts have dedicated bank planting.
    if (south>2157 && south<2297 && east>232 && east<355) {
      const a=.866*(east-284)-.5*(south-2213.5);
      if (a>-18 && a<40) return;
    }
    // The underground cut would leave infill crowns sticking up
    // through the plaza and the two flights beside Pommerenke.
    if (east>450 && east<505 && south>1998 && south<2066 && east+south>2450) return;
    // The aerial infill predates the formal Library Boulevard gardens.
    // Apply the new paving and planter clearances here as well.
    if (infill && east >= -45 && east <= 117 && south >= 1703 && south <= 1816
        && onRoad?.(east,south,.55)) return;
    if (infill && EL_FUTURO.covers(east,south,2.5 + sizeClass*1.05)) return;
    if (nearNewAsiaSteps(east, south)) return;
    if (east >= 536 && east <= 565 && (Math.abs(south-1528.6)<3 || Math.abs(south-1554)<4
      || (Math.abs(east-558)<3 && south>1528 && south<1555))) return;
    // The aerial infill bypasses normal occupancy checks. Reserve the
    // open stage, clock apron, pool and the individually placed crowns.
    if (east > 300 && east < 650 && south > 1460 && south < 1630 && (
      (east > 546 && east < 578 && south > 1506 && south < 1529) ||
      (east >= 310 && east <= 404 && south >= 1506 && south <= 1556) ||
      (east >= 358 && east <= 396 && south > 1556 && south < 1597) ||
      (east >= 474 && east <= 482 && south >= 1608 && south <= 1627) ||
      (east >= 450 && east <= 530 && south >= 1514 && south <= 1568) ||
      (east >= 380 && east <= 461 && south >= 1538 && south <= 1617) ||
      Math.hypot(east-526.37,south-1535.4) < 6.5 ||
      NA_TREES.some(([e,s,r]) => Math.hypot(east-e,south-s) < r+1.4)
    )) return;
    if (COURT_BANKS.some(c=>courtDistance(east,south,c)<6)
        || PRACTICE_FIELDS.some(c=>courtDistance(east,south,c)<2.2)) return;
    if (!bank && (occ.blocked(east, south, sampler) || onRoad?.(east, south, 0.55))) return;
    if (!bank && onRockFace(east,south)) return;
    occupied.add(bin(east,south));
    const [x, z] = surveyToScene(east, south);
    const y = group.userData.getTerrainY(x,z);
    const hillside = sampler.sample(east, south).elev > 24;
    const item = {
      x, y, z, n, bank, infill, shrub: bank && (infill ? !sizeClass : n < .35),
      scale: infill ? (2.12 + sizeClass*.78 + n*.24) * SCALE : bank ? bankScale(n) : (hillside ? 2.35 : 1.95) + sizeClass * 0.42 + n * 0.5,
      shade: Math.floor(hash2(east + 1.7, south - 2.2) * FOLIAGE.length),
    };
    // Grow the trunk into its own crown, including on steep terrain.
    item.rise = item.shrub ? .28 : infill ? item.scale*(1.28 + .56*n) : 1.85 + item.scale*.22;
    item.depth = item.scale * (infill ? .61+.31*n : bank ? .47+.17*n : .46+.20*n);
    if (site) {
      const [, , radius, top] = site;
      // On the ridge the bare-earth model nearly reaches the canopy.
      // Use low foliage there, with trunks only on the deeper margins.
      const height = Math.max(1.3, Math.min(11, top - (data.hero?.datumElevM ?? 12) - y / SCALE));
      item.shrub = height < 3.4;
      item.scale = radius * SCALE;
      item.depth = Math.min(height * (item.shrub ? .63 : .43), radius * 1.2) * SCALE;
      item.rise = height * SCALE - item.depth;
    }
    // CEDD 7-NE-17C at the foot of the pavilion retaining wall measures
    // 135.3 mPD over 134.4 mPD terrain. The aerial infill had placed a
    // full tree through the harbour sightline above the reflecting pool.
    if (infill && east === 564 && south === 1504) {
      item.shrub = true;
      item.scale = 1.45 * SCALE;
      item.rise = .4 * SCALE;
      item.depth = .5 * SCALE;
    }
    const key = Math.floor(x / 168) + ',' + Math.floor(z / 168);
    let cell = cells.get(key);
    if (!cell) {
      cell = { crowns: [], trunks: [] };
      cells.set(key, cell);
    }
    if (!bank && n > 0.9 && nearRingBounds(east, south, occ.lakeRing, 36) && distToRing(east, south, occ.lakeRing) < 36) autumn.push(item);
    else cell.crowns.push(item);
    if (!item.shrub) cell.trunks.push(item);
    return true;
  }

  // CEDD 7NE22C DSM minus DTM shows a wooded bank up to 15 m high
  // immediately behind the hoarding and a second band south of InnoPort.
  // The tree positions within the canopy are approximate. The old roof
  // and construction area are deliberately excluded from the samples.
  const yardTrees = [
    [480,2381,4.6,10], [487,2384,4,9], [494,2382,3.3,6],
    [510,2409,3.3,9], [513,2413,3,10], [522,2426,3.6,8],
    [502,2344.5,3.95,10,.9], [516.7,2344,3.7,9.7,.9],
    [507,2379.5,3.8,8,1], [531,2374,3.8,9,1], [539.5,2372.6,4.2,10,1],
    [509.4,2396.95,3.2,7,1],
    [548,2417,2.5,5], [548,2425,2.6,6], [548,2432,2.2,5],
    [489,2439,4.4,7], [496,2444,3.8,7], [502,2445,3.4,6],
    [534,2466,2.5,6],
  ];
  for (let s=2378;s<2480;s+=7) {
    const limit=s<2448 ? 475+.14*(s-2390) : s<2469 ? 503+(s-2448)*.46 : 530;
    for (let e=459;e<limit;e+=7) {
      const n=hash2(e,s);
      const h=s<2410 ? 10+n*5 : 7+n*4;
      yardTrees.push([e+5*n-1,s+6*hash2(s,e)-1,3.5+1.5*n,h]);
    }
  }
  // Ground-relative heights from co-registered DSM and DTM samples.
  // Filtering in the same batch avoids drawing a second distant forest.
  for (const [e,s,r,h,pad=r*.92] of [...VILLAGE_CANOPY,...yardTrees]) {
    if (!clearBank(e,s,pad)) continue;
    const top = group.userData.getTerrainY(...surveyToScene(e,s))/SCALE+12+h;
    if (plantCrown(e,s,hash2(e,s),0,true,false,[e,s,r,top])) cover.push([e,s,r*.92]);
  }
  for (const site of UNITED_GROVES) {
    const [e,s,r] = site;
    const pad = site[4] ?? (r * 1.05 + .35);
    if (clearBank(e,s,pad) && plantCrown(e,s,hash2(e+.5,s-.5),0,true,false,site)) {
      cover.push([e,s,pad]);
    }
  }

  const groveStep = 16.8;
  for (let s = terrain.south0 + 20; s < terrain.south0 + terrain.rows * terrain.step - 20; s += groveStep) {
    for (let e = terrain.east0 + 20; e < terrain.east0 + terrain.cols * terrain.step - 20; e += groveStep) {
      const n = hash2(e, s);
      const hillside = sampler.sample(e, s).elev > 24;
      if (n < (hillside ? 0.14 : 0.34)) continue;
      const ge = e + (n - 0.5) * groveStep * 0.7;
      const gs = s + (hash2(s, e) - 0.5) * groveStep * 0.7;
      plantCrown(ge, gs, n, Math.min(2, Math.floor(hash2(ge, gs) * 3)));
      if (hillside && n > 0.58) {
        const a = hash2(gs, ge) * Math.PI * 2;
        plantCrown(ge + Math.cos(a) * 5.2, gs + Math.sin(a) * 5.2, hash2(ge + 3, gs), Math.min(2, Math.floor(n * 3)));
      }
    }
  }

  const dummy = new THREE.Object3D();
  // Nine-metre samples in registered hillside polygons, from the aerial
  // survey. Use the actual road and roof clearances here since the broad
  // forest exclusion also covers the banks beside those features.
  for (const sites of Object.values(slopeCover)) {
    for (const [e,s] of sites) {
      if (occupied.has(bin(e,s)) || onRockFace(e,s)) continue;
      const n = hash2(e+.25,s-.25);
      if (!clearBank(e,s, bankScale(n)*1.05/SCALE+.35)) continue;
      if (sampler.sample(e,s).water > .2 || group.userData.getTerrainY(...surveyToScene(e,s)) < .4) continue;
      cover.push([e,s]);
      plantCrown(e,s,n,0,true);
    }
  }
  // Aerial canopy infill, pre-cleared against rendered roads, roofs,
  // walking links, stops and rail in tools/prepare_woodland.py. Each record
  // has two 11-bit coordinates in survey metres and a 2-bit crown class.
  let infillCount = 0;
  for (const row of woodland) {
    const bytes = atob(row);
    for (let i = 0; i < bytes.length; i += 3) {
      const code = bytes.charCodeAt(i)*65536 + bytes.charCodeAt(i+1)*256 + bytes.charCodeAt(i+2);
      const e = (code >> 13)-430, s = ((code >> 2)&2047)+800, size = code&3;
      const n = hash2(e+.5, s-.5);
      if (!plantCrown(e, s, n, size, true, true)) continue;
      cover.push([e,s,2.5 + size*1.05]);
      infillCount++;
    }
  }
  group.userData.infillCount = infillCount;
  const crownGeo = new THREE.IcosahedronGeometry(1, 1);
  const farCrown = new THREE.IcosahedronGeometry(1, 0);
  // Keep the silhouettes low-poly. Vary the vertex tint from the shaded
  // underside to sunlit branch tips so adjacent crowns remain legible.
  for (const geo of [crownGeo, farCrown]) {
    const p = geo.attributes.position;
    const tint = [];
    for (let i=0; i<p.count; i++) {
      const light = .98 + p.getY(i)*.42;
      tint.push(light*light, light, .96*light);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(tint,3));
  }
  const stands = [];
  const crownMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.94, metalness: 0, emissive: 0x102010, emissiveIntensity: 0.035,
  });
  const shades = FOLIAGE.map(color => new THREE.Color(color));
  const trunkGeo = new THREE.CylinderGeometry(0.08, 0.14, 1.35, 5);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3828, roughness: 0.94 });
  let canopyCount = 0;
  for (const [key, { crowns, trunks }] of cells) {
    if (crowns.length) {
      const mesh = new THREE.InstancedMesh(crownGeo, crownMat, crowns.length);
      crowns.forEach((item, i) => {
        dummy.position.set(item.x, item.y + item.rise, item.z);
        dummy.scale.set(item.scale * 1.05, item.depth, item.scale);
        dummy.rotation.set(item.n * 0.2, item.n * Math.PI * 2, item.n * 0.15);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, shades[item.shade]);
      });
      mesh.name = 'campus-forest-crown-' + key;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      stands.push({ crown: mesh });
      group.add(mesh);
      canopyCount += crowns.length;
    }
    if (!trunks.length) continue;
    const mesh = new THREE.InstancedMesh(trunkGeo, trunkMat, trunks.length);
    trunks.forEach((item, i) => {
      const top = item.rise - item.depth*.36;
      const radius = .72 + .21*item.scale;
      dummy.position.set(item.x, item.y + (top-.34)/2, item.z);
      dummy.scale.set(radius, (top+.34)/1.35, radius);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.name = 'campus-forest-trunks-' + key;
    if (crowns.length) stands.at(-1).trunk = mesh;
    group.add(mesh);
  }

  if (autumn.length) {
    const mesh = new THREE.InstancedMesh(
      crownGeo,
      new THREE.MeshStandardMaterial({ color: 0x6b502a, roughness: 0.9 }),
      autumn.length
    );
    autumn.forEach((item, i) => {
      dummy.position.set(item.x, item.y + 1.8, item.z);
      dummy.scale.set(item.scale * 0.94, item.scale * 0.30, item.scale * 0.9);
      dummy.rotation.set(0.1, item.n * 2.2, 0.05);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.name = 'campus-forest-autumn';
    group.add(mesh);
    canopyCount += autumn.length;
  }

  // Keep all planted locations and colours. Beyond the cell's nearest
  // edge, a subpixel trunk and four triangles per crown face add no detail.
  group.userData.forestDetail = camera => {
    for (const { crown, trunk } of stands) {
      const sphere = crown.boundingSphere;
      const range = camera.position.distanceTo(sphere.center) - sphere.radius;
      crown.geometry = range > 115 ? farCrown : crownGeo;
      if (trunk) trunk.visible = range < 190;
      crown.castShadow = range < 125;
    }
  };
  group.userData.treeCount = canopyCount;
  group.userData.canopyCount = canopyCount;
  return cover;
}

function addCutSlopeWalls(group, data, sampler, flatten) {
  const walls = [];
  for (const line of data.paths || []) {
    for (let i = 0; i < line.length - 1; i++) {
      const [e0, s0] = line[i];
      const [e1, s1] = line[i + 1];
      if (e0 > 575 && e0 < 790 && s0 > 2388 && s0 < 2720) continue;
      const midE = (e0 + e1) / 2;
      const midS = (s0 + s1) / 2;
      const slope = slopeAt(sampler, midE, midS);
      if (slope < 0.38) continue;
      const sample = sampler.sample(midE, midS);
      if (sample.water > 0.4) continue;
      const [x0, z0] = surveyToScene(e0, s0);
      const [x1, z1] = surveyToScene(e1, s1);
      if (inHeroCore((x0 + x1) / 2, (z0 + z1) / 2)) continue;
      const y0 = sampler.sceneHeight(e0, s0, flatten);
      const y1 = sampler.sceneHeight(e1, s1, flatten);
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 1.2 || len > 70) continue;
      const yaw = Math.atan2(dx, dz);
      const nx = Math.cos(yaw);
      const nz = -Math.sin(yaw);
      const yL = sampler.sceneHeight(midE + 10, midS, flatten);
      const yR = sampler.sceneHeight(midE - 10, midS, flatten);
      const side = yL > yR ? 1 : -1;
      const h = Math.min(3.4, 1.1 + slope * 3.2);
      walls.push({
        x: (x0 + x1) / 2 + nx * 1.7 * side,
        y: (y0 + y1) / 2 + h * 0.42,
        z: (z0 + z1) / 2 + nz * 1.7 * side,
        yaw,
        len,
        h,
      });
    }
  }
  if (!walls.length) return;
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0x7d776b, roughness: 0.92 }),
    walls.length
  );
  const dummy = new THREE.Object3D();
  walls.forEach((wall, i) => {
    dummy.position.set(wall.x, wall.y, wall.z);
    dummy.scale.set(0.38, wall.h, wall.len);
    dummy.rotation.set(0, wall.yaw, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.name = 'campus-cutslope-walls';
  group.add(mesh);
}

function rebuildFacades(group, data, sampler, flatten) {
  hideByPrefix(group, [
    'campus-buildings-',
    'campus-roofs',
    'campus-parapets',
    'campus-penthouses',
  ]);

  const textures = makeFacadeAtlas();
  const wallBuckets = new Map();
  const roofGeos = [];
  const parapetGeos = [];
  const penthouses = [];
  const cores = [];
  const hvac = [];
  let kept = 0;

  for (const [index, b] of (data.buildings || []).entries()) {
    if (!b.r || b.r.length < 3) continue;
    if (isParkingRoof(index) || isDuplicateCampusShell(data.buildings, index) || buildingExcluded(b.r, index)) continue;
    kept += 1;
    const height = Math.max(3.2, b.h * SCALE);
    const e = b.r.reduce((s, p) => s + p[0], 0) / b.r.length;
    const s = b.r.reduce((s0, p) => s0 + p[1], 0) / b.r.length;
    const y = sampler.sceneHeight(e, s, flatten);
    const kind = facadeKind(b.h, e, s);
    const wallGeo = new THREE.ExtrudeGeometry(shapeFromRing(b.r), { depth: height, bevelEnabled: false });
    wallGeo.rotateX(-Math.PI / 2);
    wallGeo.translate(0, y, 0);
    applyFacadeUVs(wallGeo, kind === 'glassCurtain' ? 2.1 : 2.6, kind === 'dormBalcony' ? 2.4 : 2.7);
    if (!wallBuckets.has(kind)) wallBuckets.set(kind, []);
    wallBuckets.get(kind).push(wallGeo);

    const capH = 0.34;
    const capGeo = new THREE.ExtrudeGeometry(shapeFromRing(scaleRing(b.r, 1.02)), { depth: capH, bevelEnabled: false });
    capGeo.rotateX(-Math.PI / 2);
    capGeo.translate(0, y + height - 0.02, 0);
    roofGeos.push(capGeo);

    const parapetGeo = new THREE.ExtrudeGeometry(shapeFromRing(scaleRing(b.r, 1.055)), { depth: 0.26, bevelEnabled: false });
    parapetGeo.rotateX(-Math.PI / 2);
    parapetGeo.translate(0, y + height + capH - 0.08, 0);
    parapetGeos.push(parapetGeo);

    const [x, z] = surveyToScene(e, s);
    if (b.h >= 20) {
      penthouses.push({
        x: x + (hash2(e, s) - 0.5) * 1.4,
        y: y + height + capH + 0.72,
        z: z + (hash2(s, e) - 0.5) * 1.4,
        w: 2.2 + hash2(e, s) * 1.8,
        h: 1.25 + hash2(s, e) * 0.7,
        d: 1.9 + hash2(e + 9, s) * 1.3,
        yaw: hash2(e, s + 4) * Math.PI,
      });
    }
    if (b.h >= 24) {
      cores.push({
        x: x + 1.1,
        y: y + height * 0.5,
        z: z - 0.8,
        w: 1.15,
        h: height * 0.92,
        d: 1.35,
        yaw: hash2(e + 2, s) * 0.6,
      });
    }
    if (b.h >= 18) {
      hvac.push({
        x: x - 1.3,
        y: y + height + capH + 0.38,
        z: z + 1.1,
        w: 1.3 + hash2(e, s + 2) * 0.8,
        h: 0.55,
        d: 1.05,
        yaw: hash2(s, e) * Math.PI,
      });
    }
  }

  const facadeMats = {
    modernistWhiteGrid: new THREE.MeshStandardMaterial({
      map: textures.modernistWhiteGrid, color: 0xf3eee4, roughness: 0.62,
    }),
    concreteRibbon: new THREE.MeshStandardMaterial({
      map: textures.concreteRibbon, color: 0xe8ecec, roughness: 0.58,
    }),
    glassCurtain: new THREE.MeshStandardMaterial({
      map: textures.glassCurtain, color: 0xc5dce4, roughness: 0.24, metalness: 0.28,
    }),
    dormBalcony: new THREE.MeshStandardMaterial({
      map: textures.dormBalcony, color: 0xefe6d6, roughness: 0.68,
    }),
    warmStoneAccent: new THREE.MeshStandardMaterial({
      map: textures.warmStoneAccent, color: 0xd8cbb4, roughness: 0.74,
    }),
  };

  for (const [kind, geos] of wallBuckets) {
    const mesh = new THREE.Mesh(mergeGeometries(geos), facadeMats[kind] || facadeMats.modernistWhiteGrid);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'campus-facade-' + kind;
    group.add(mesh);
  }
  if (roofGeos.length) {
    const roofs = new THREE.Mesh(
      mergeGeometries(roofGeos),
      new THREE.MeshStandardMaterial({ color: 0xc5ccd1, roughness: 0.8 })
    );
    roofs.castShadow = true;
    roofs.receiveShadow = true;
    roofs.name = 'campus-concrete-roofs';
    group.add(roofs);
  }
  if (parapetGeos.length) {
    const parapets = new THREE.Mesh(
      mergeGeometries(parapetGeos),
      new THREE.MeshStandardMaterial({ color: 0xe6e8ea, roughness: 0.7 })
    );
    parapets.castShadow = true;
    parapets.name = 'campus-concrete-parapets';
    group.add(parapets);
  }

  function addBoxes(items, color, name, roughness = 0.62) {
    if (!items.length) return;
    const mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color, roughness }),
      items.length
    );
    const dummy = new THREE.Object3D();
    items.forEach((item, i) => {
      dummy.position.set(item.x, item.y, item.z);
      dummy.scale.set(item.w, item.h, item.d);
      dummy.rotation.set(0, item.yaw, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.name = name;
    group.add(mesh);
  }

  addBoxes(penthouses, 0xb7bec4, 'campus-mechanical-penthouses', 0.58);
  addBoxes(hvac, 0x8d959c, 'campus-rooftop-hvac', 0.5);
  addBoxes(cores, 0x3f444a, 'campus-service-cores', 0.72);
  group.userData.facadeBuildings = kept;
}

function upgradeHarbour(group) {
  const water = group.getObjectByName('tolo-harbour');
  if (water && water.material) {
    water.material.color.setHex(0x2c5d78);
    water.material.emissive.setHex(0x163544);
    water.material.emissiveIntensity = 0.1;
    water.material.roughness = 0.12;
    water.material.metalness = 0.28;
    const geo = water.geometry;
    if (geo && geo.getAttribute('position')) {
      const pos = geo.getAttribute('position');
      const colors = [];
      for (let i = 0; i < pos.count; i++) {
        const t = THREE.MathUtils.clamp((pos.getX(i) + 120) / 240, 0, 1);
        const c = WATER_NEAR.clone().lerp(WATER_DEEP, t);
        colors.push(c.r, c.g, c.b);
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      water.material.vertexColors = true;
      water.material.needsUpdate = true;
    }
  }
  group.traverse((obj) => {
    if (obj.name === 'tolo-shore' && obj.material) {
      obj.material.color.setHex(0x8d877c);
      obj.material.opacity = 0.82;
    }
    if (obj.name === 'lake-shore' && obj.material) {
      obj.material.color.setHex(0x6a6248);
    }
  });
}

export function applyCampusEnvironment(campusRoot, data, onRoad, inBuilding, woodland = []) {
  if (!campusRoot || !data) return campusRoot;
  const sampler = campusRoot.userData.sampler;
  const flatten = campusRoot.userData.flatten;
  hideByPrefix(campusRoot, ['campus-trunks', 'campus-canopy-']);
  // buildCampus has already painted the hill and its skirt. Retain the
  // bright campus palette when running in separate loading stages.
  if (!campusRoot.userData.hillsideRestored) recolorTerrain(campusRoot, data, sampler);
  const clearBank = (e,s,pad) =>
    !inBuilding?.(e,s,pad) && !onRoad?.(e,s,pad) &&
    // The stepped entrance terrace is built later, outside the road mesh.
    !pointInRing(e,s,SHAW_PLAZA) && distToRing(e,s,SHAW_PLAZA) > pad &&
    !pointInHighwayCorridor(e,s,pad) && !pointOnCycleTrack(e,s,pad);
  const cover = addForestCanopy(campusRoot, data, sampler, flatten, onRoad, clearBank, woodland);
  addCampusRocks(campusRoot, (e,s,ring,pad) =>
    pointInRing(e,s,ring) && distToRing(e,s,ring) >= pad && clearBank(e,s,pad), cover);
  addVillageCut(THREE,campusRoot);
  addCutSlopeWalls(campusRoot, data, sampler, flatten);
  // campus.js already builds articulated walls and roofs using the active
  // landmark exclusions. A second shell can briefly bring back excluded
  // footprints (including the detached block beside Hall 4) before it hides.
  if (campusRoot.getObjectByName('osm-articulated-roofs')) {
    campusRoot.userData.facadeBuildings = campusRoot.userData.buildingStats.kept;
  } else {
    rebuildFacades(campusRoot, data, sampler, flatten);
  }
  upgradeHarbour(campusRoot);
  campusRoot.userData.environment = 'cuhk-photo-match';
  const scene = campusRoot.parent;
  if (scene) {
    scene.background = new THREE.Color(HK_HAZE);
    scene.fog = new THREE.FogExp2(HK_FOG_FAR, 0.000145);
    expandSkyDome(findSkyDome(scene), null);
  }
  return campusRoot;
}

function captureLightState(scene) {
  if (atmosphereState.lights) return atmosphereState.lights;
  const lights = { hemi: null, sun: null, fill: null };
  scene.traverse((obj) => {
    if (obj.isHemisphereLight && !lights.hemi) lights.hemi = obj;
    if (obj.isDirectionalLight) {
      if (obj.castShadow && !lights.sun) lights.sun = obj;
      else if (!lights.fill) lights.fill = obj;
    }
  });
  atmosphereState.lights = {
    hemi: lights.hemi,
    sun: lights.sun,
    fill: lights.fill,
    hemiSky: lights.hemi ? lights.hemi.color.getHex() : 0xfff1df,
    hemiGround: lights.hemi ? lights.hemi.groundColor.getHex() : 0x8d7860,
    hemiIntensity: lights.hemi ? lights.hemi.intensity : 0.42,
    sunColor: lights.sun ? lights.sun.color.getHex() : 0xffc27a,
    sunIntensity: lights.sun ? lights.sun.intensity : 2.05,
    fillColor: lights.fill ? lights.fill.color.getHex() : 0xe7d7c4,
    fillIntensity: lights.fill ? lights.fill.intensity : 0.16,
  };
  return atmosphereState.lights;
}

function applyHongKongDaylight(scene, on, light) {
  const stored = captureLightState(scene);
  if (on) {
    if (stored.hemi) {
      stored.hemi.color.setHex(0xc5def0);
      stored.hemi.groundColor.setHex(0x8f7d58);
      stored.hemi.intensity = light.ambient;
    }
    if (stored.sun) {
      stored.sun.color.setHex(light.light);
      stored.sun.intensity = light.intensity;
    }
    if (stored.fill) {
      stored.fill.color.setHex(0xc5d8ea);
      stored.fill.intensity = 0.3;
    }
    if (scene.environmentIntensity != null) scene.environmentIntensity = 0.84;
  } else {
    if (stored.hemi) {
      stored.hemi.color.setHex(stored.hemiSky);
      stored.hemi.groundColor.setHex(stored.hemiGround);
      stored.hemi.intensity = stored.hemiIntensity;
    }
    if (stored.sun) {
      stored.sun.color.setHex(stored.sunColor);
      stored.sun.intensity = stored.sunIntensity;
    }
    if (stored.fill) {
      stored.fill.color.setHex(stored.fillColor);
      stored.fill.intensity = stored.fillIntensity;
    }
    if (scene.environmentIntensity != null) scene.environmentIntensity = 0.72;
  }
}

function findSkyDome(scene) {
  let found = null;
  scene.traverse((obj) => {
    if (found || !obj.isMesh || !obj.geometry) return;
    if (obj.geometry.type === 'SphereGeometry' && obj.geometry.parameters && obj.geometry.parameters.radius >= 400) {
      found = obj;
    }
  });
  return found;
}

function expandSkyDome(dome, camera) {
  if (camera && camera.isPerspectiveCamera) {
    camera.far = CAMERA_FAR_KEEP;
    camera.updateProjectionMatrix();
  }
  if (!dome) return;
  dome.scale.setScalar(SKY_DOME_SCALE);
  dome.frustumCulled = false;
  if (camera) dome.position.copy(camera.position);
}

function campusAtmosphereWanted(sceneKey, mode, waypointId) {
  if (sceneKey !== 'route' || mode === 'guide') return false;
  // The default overview is a campus aerial, so it uses Hong Kong daylight.
  // The lift and Room 928 keep their walkthrough sky.
  if (waypointId === 'overview') return true;
  if (REV91_WAYPOINTS.has(waypointId)) return false;
  return true;
}

export function updateCampusAtmosphere(runtime, view) {
  if (!runtime || !runtime.scene) return;
  const scene = runtime.scene;
  const cameraY = view.cameraY ?? runtime.camera.position.y;
  const wanted = campusAtmosphereWanted(view.sceneKey, view.mode, view.waypointId);

  if (!atmosphereState.skyDome) atmosphereState.skyDome = findSkyDome(scene);
  const dome = atmosphereState.skyDome;
  if (dome && dome.material) {
    if (!atmosphereState.originalMap) atmosphereState.originalMap = dome.material.map;
    if (wanted && atmosphereState.light !== view.sunlight) {
      atmosphereState.light = view.sunlight;
      atmosphereState.campusMap?.dispose();
      atmosphereState.campusMap = makeCampusSkyTex(view.sunlight);
    }
  }

  if (wanted) {
    const far = view.harbour || cameraY > 70 || String(view.waypointId || '').startsWith('cuhk')
      || ['yia', 'chungchi', 'mall', 'colleges', 'science-eng', 'new-asia', 'united-shaw', 'science-park', 'tolo-cycle', 'ma-on-shan'].includes(view.waypointId);
    const haze = view.sunlight.haze;
    if (far) scene.fog = new THREE.FogExp2(haze, cameraY > 180 ? 0.000145 : 0.00019);
    else scene.fog = new THREE.Fog(haze, 220, 1280);
    scene.background = new THREE.Color(far ? haze : HK_SKY);
    if (dome && atmosphereState.campusMap && dome.material.map !== atmosphereState.campusMap) {
      dome.material.map = atmosphereState.campusMap;
      dome.material.needsUpdate = true;
    }
    expandSkyDome(dome, runtime.camera);
    applyHongKongDaylight(scene, true, view.sunlight);
    atmosphereState.active = true;
  } else if (atmosphereState.active) {
    if (view.sceneKey === 'route' && view.mode !== 'guide') {
      scene.fog = new THREE.Fog(0xf0d4b4, cameraY > 36 ? 920 : 140, cameraY > 36 ? 3400 : 980);
    }
    if (dome && atmosphereState.originalMap) {
      dome.material.map = atmosphereState.originalMap;
      dome.material.needsUpdate = true;
    }
    if (dome) {
      dome.scale.setScalar(4.2);
      dome.position.set(0, 0, 0);
    }
    if (view.sceneKey === 'route' && view.mode !== 'guide') {
      applyHongKongDaylight(scene, false);
    }
    atmosphereState.active = false;
  } else if (view.sceneKey === 'route' && view.mode !== 'guide') {
    const farCampus = cameraY > 36;
    scene.fog = new THREE.Fog(0xf0d4b4, farCampus || cameraY > 70 ? 920 : 140, farCampus || cameraY > 70 ? 3400 : 980);
  }
}
