/**
 * Photo-matched CUHK campus environment: subtropical forest canopy,
 * modernist concrete facades, cut-slope rock, Tolo Harbour, and daylight.
 * Applied on top of campus.js so landmark modules can stay untouched.
 */
import * as THREE from 'three';
import { surveyToScene, sceneToSurvey } from './campus.js';
import { LOWER_CAMPUS_EXCLUSIONS } from './landmarks/lower-campus.js';
import { CENTRAL_UPPER_EXCLUSIONS, pointInExclusion } from './landmarks/central-upper.js';
import { CHUNG_CHI_ACADEMIC_EXCLUSIONS } from './landmarks/chung-chi-academic.js';
import { NA_UC_EXCLUSIONS } from './landmarks/na-uc-colleges.js';
import { SHAW_WEST_EXCLUSIONS } from './landmarks/shaw-west.js';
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
  'overview', 'station', 'interchange', 'walk', 'lobby', 'lift', 'floor9', 'room928',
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
const HK_FOG_NEAR = 0xc9dce8;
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

function buildingExcluded(ring) {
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
  const ctx = canvas.getContext('2d');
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

function makeCampusSkyTex() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#2f74b4');
  g.addColorStop(0.22, '#5aa0d0');
  g.addColorStop(0.42, '#8fc0de');
  g.addColorStop(0.5, '#c5d6de');
  g.addColorStop(0.56, '#d7ddd4');
  g.addColorStop(0.64, '#c9d4d0');
  g.addColorStop(0.8, '#d5ddd8');
  g.addColorStop(1, '#cfd8d4');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  const sx = 0.64 * 1024;
  const sy = 0.30 * 512;
  const glow = ctx.createRadialGradient(sx, sy, 6, sx, sy, 250);
  glow.addColorStop(0, 'rgba(255, 250, 236, 0.96)');
  glow.addColorStop(0.12, 'rgba(255, 232, 186, 0.42)');
  glow.addColorStop(0.38, 'rgba(255, 220, 170, 0.12)');
  glow.addColorStop(1, 'rgba(255, 220, 170, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 512);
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
    const sample = sampler.sample(east, south);
    if (sample.water > 0.22 || sample.elev < 7) return true;
    if (east > 1040) return true;
    const [x, z] = surveyToScene(east, south);
    if (x > 248) return true;
    if (inHeroCore(x, z)) return true;
    if (east > 575 && east < 790 && south > 2388 && south < 2720) return true;
    if (lakeRing && (pointInRing(east, south, lakeRing) || distToRing(east, south, lakeRing) < 18)) return true;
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
      c = new THREE.Color(0x4f9a42).lerp(new THREE.Color(0x62b04c), 0.28 + n * 0.34);
      if (slope > 0.35) c.lerp(new THREE.Color(0x4a8a40), 0.12);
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
    if (lakeRing && distToRing(east, south, lakeRing) < 28 && distToRing(east, south, lakeRing) > 8) {
      c.lerp(LAKE_RUSSET, 0.22 + n * 0.12);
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

function hillsideApronColor(x, y, z, slope, n, t = 0) {
  const campus = new THREE.Color(0x4c9440);
  const sunlit = new THREE.Color(0x5eaa48);
  const lawn = new THREE.Color(0x62b04c);
  const hillside = new THREE.Color(0x457c3a);
  const grove = new THREE.Color(0x2f5a30);
  const mid = new THREE.Color(0x3f6e38);
  const shelf = new THREE.Color(0x3a5c34);
  const outer = new THREE.Color(0x314f2c);
  const shelfMid = new THREE.Color(0x4d6a42);
  const n2 = hash2(x * 0.031 + 1.7, z * 0.029 - 0.8);
  const u = Math.max(0, Math.min(1, t));
  let c = campus.clone().lerp(sunlit, 0.22 + n * 0.22);
  if (y > 24) c.lerp(lawn, 0.14 + n * 0.1);
  c.lerp(hillside, 0.06 + u * 0.26);
  c.lerp(mid, u * u * 0.36);
  c.lerp(shelf, Math.pow(u, 1.45) * 0.42);
  if (u > 0.55) c.lerp(shelfMid, (u - 0.55) * 0.28);
  if (u > 0.74) c.lerp(outer, (u - 0.74) * 0.72);
  if (n2 > 0.52) c.lerp(grove, 0.12 + n2 * 0.16);
  if (n < 0.22) c.lerp(sunlit, 0.1);
  if (u < 0.28) c.lerp(grove, 0.06 + n2 * 0.08);
  if (slope > 0.34) c.lerp(grove, Math.min(0.18, slope * 0.22));
  if (y < 4 && u > 0.45) c.lerp(outer, 0.12 + u * 0.16);
  c.offsetHSL(0, 0.012, (n - 0.5) * 0.036);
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
  const pos = shelf.geometry.getAttribute('position');
  if (!pos) return null;
  const cell = 48;
  const buckets = new Map();
  const key = (i, j) => i + ',' + j;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const k = key(Math.floor(x / cell), Math.floor(z / cell));
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(i);
  }
  return (x, z) => {
    const i0 = Math.floor(x / cell);
    const j0 = Math.floor(z / cell);
    let best = Infinity;
    let y = shelfHeightApprox(x, z);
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

function makeTerrainHeightSampler(pos) {
  const cell = 28;
  const buckets = new Map();
  const key = (i, j) => i + ',' + j;
  for (let i = 0; i < pos.count; i++) {
    const k = key(Math.floor(pos.getX(i) / cell), Math.floor(pos.getZ(i) / cell));
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(i);
  }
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

function blendCampusHillsideApron(campusRoot, data) {
  if (!campusRoot) return;
  const scene = campusRoot.parent;
  const shelfSample = makeShelfSampler(scene);
  if (campusRoot.userData.w8dHillsideApron && (campusRoot.userData.w8dApronShelf || !shelfSample)) return;
  const existing = campusRoot.getObjectByName('cuhk-hillside-apron');
  if (existing) {
    campusRoot.remove(existing);
    if (existing.geometry) existing.geometry.dispose();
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

  function distOutside(x, z) {
    const dx = x < minX ? minX - x : x > maxX ? x - maxX : 0;
    const dz = z < minZ ? minZ - z : z > maxZ ? z - maxZ : 0;
    if (dx === 0 && dz === 0) {
      return -Math.min(x - minX, maxX - x, z - minZ, maxZ - z);
    }
    return Math.hypot(dx, dz);
  }

  const pad = 420;
  const step = 8;
  const x0 = minX - pad;
  const z0 = minZ - pad;
  const cols = Math.ceil((maxX - minX + pad * 2) / step) + 1;
  const rows = Math.ceil((maxZ - minZ + pad * 2) / step) + 1;
  const positions = [];
  const colors = [];
  const indexOf = new Int32Array(cols * rows).fill(-1);

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      let x = x0 + i * step;
      let z = z0 + j * step;
      const [east0, south0] = sceneToSurvey(x, z);
      const wobble = (hash2(east0 * 0.04, south0 * 0.037) - 0.5) * 7;
      const lobe = Math.sin(east0 * 0.018 + south0 * 0.015) * 0.5 + 0.5;
      x += wobble * 0.42;
      z += wobble * 0.34;
      const outside = distOutside(x, z);
      const westNorth = x < minX + 14 || z < minZ + 14;
      const overlap = westNorth
        ? 22 + hash2(east0 * 0.05, south0 * 0.045) * 10 + lobe * 8
        : 10 + hash2(east0 * 0.05, south0 * 0.045) * 8;
      if (outside < -overlap) continue;
      const [east, south] = sceneToSurvey(x, z);
      const sample = sampler ? sampler.sample(east, south) : { elev: 16, water: 0 };
      const harbour = sample.water > 0.35 || east > 980 || (east > 900 && sample.elev < 10) || x > maxX + 18;
      if (harbour && outside < 0) continue;
      if (harbour && outside > 28) continue;
      const reach = harbour
        ? 22
        : 248 + lobe * 86 + hash2(east * 0.012, south * 0.011) * 64 + Math.sin(east * 0.016 + south * 0.014) * 42;
      const t = clamp(Math.max(0, outside) / reach, 0, 1);
      const innerY = outside <= 0
        ? terrainHeight(x, z, rimHeight(x, z))
        : rimHeight(clamp(x, minX, maxX), clamp(z, minZ, maxZ));
      const shelfY = shelfSample ? shelfSample(x, z) : shelfHeightApprox(x, z);
      const outerY = harbour ? Math.min(innerY - 0.25, -0.58) : shelfY;
      const hold = harbour ? 1 - (t * t * (3 - 2 * t)) : 1 - smoothstep(0.02, 1.0, t);
      const ridge = (hash2(x * 0.021, z * 0.019) - 0.42) * (harbour ? 0.04 : 2.4) * Math.sin(Math.max(t, 0.06) * Math.PI) * (1 - t);
      let y = lerp(outerY, innerY, hold) + ridge;
      if (outside <= 0) y = innerY + 0.03;
      else if (!harbour && t < 0.1) y = lerp(y, innerY + 0.01, 0.62);
      if (!harbour && t >= 1) y = shelfY + 0.02;
      const slope = Math.abs(innerY - outerY) / Math.max(16, reach);
      const n = hash2(x * 0.05, z * 0.05);
      const c = harbour
        ? new THREE.Color(0x4d7a62).lerp(WATER_NEAR, 0.22 + t * 0.2)
        : hillsideApronColor(x, y, z, slope, n, t);
      indexOf[j * cols + i] = positions.length / 3;
      positions.push(x, y, z);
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
      roughness: 0.96,
      metalness: 0,
      side: THREE.DoubleSide,
      fog: true,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 2,
    })
  );
  mesh.receiveShadow = true;
  mesh.userData.noCast = true;
  mesh.name = 'cuhk-hillside-apron';
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  campusRoot.add(mesh);
  const skirt = campusRoot.getObjectByName('cuhk-terrain-skirt');
  if (skirt) skirt.visible = false;
  campusRoot.userData.w8dHillsideApron = true;
  if (shelfSample) campusRoot.userData.w8dApronShelf = true;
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
  if (name === 'ma-on-shan-back-ridge') {
    return {
      valley: 0x34545a, forest: 0x4a6c62, olive: 0x6a8470, sunlit: 0x86a07c, crest: 0x948868,
      haze: 0x8aa0aa, hazeAmt: 0.22, hazeNear: 1100, hazeFar: 2800,
    };
  }
  if (name === 'lion-rock-sha-tin-ridge' || name === 'sha-tin-fo-tan-horizon') {
    return {
      valley: 0x2a4634, forest: 0x426844, olive: 0x6e8846, sunlit: 0x8ca050, crest: 0xa08454,
      haze: 0x849aa4, hazeAmt: 0.16, hazeNear: 980, hazeFar: 2700,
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
    const nx = nrm ? nrm.getX(i) : 0;
    const nz = nrm ? nrm.getZ(i) : 0;
    const slope = 1 - Math.max(0, Math.min(1, ny));
    const sun = Math.max(0, nx * 0.42 + nz * -0.18 + ny * 0.62);
    const n = hash2(x * 0.017, z * 0.019);
    let c = valley.clone().lerp(forest, smoothstep(0.03, 0.28, t));
    c.lerp(olive, smoothstep(0.16, 0.54, t) * (0.62 + sun * 0.34));
    c.lerp(sunlit, smoothstep(0.3, 0.78, t) * (0.52 + sun * 0.46));
    if (t > 0.62) c.lerp(crest, ((t - 0.62) / 0.38) * 0.58);
    c.lerp(valley, slope * 0.52);
    if (sun > 0.62 && t > 0.28) c.lerp(sunlit, 0.16);
    c.offsetHSL(0, 0.014, (n - 0.5) * 0.045);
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

function varyMaOnShanSkyline(scene) {
  const town = scene.getObjectByName('ma-on-shan-waterfront');
  if (!town || town.userData.w8dSkyline) return;
  const ivory = [0xf6eedf, 0xefe2cc, 0xf3e6d0, 0xe8d8bc];
  const sandstone = [0xd2b48a, 0xc4a274, 0xddc19a, 0xb99268];
  const glass = [0xd5e6ee, 0xb9d4e0, 0xcfe0e8, 0xa9c8d6];
  const crown = [0xf3ead8, 0xdcc9a4, 0xcbb892, 0xe8dcc4];
  let i = 0;
  town.traverse((obj) => {
    if (!obj.isMesh || !obj.material || !obj.material.color) return;
    const hex = obj.material.color.getHex();
    const h = obj.geometry && obj.geometry.parameters ? obj.geometry.parameters.height : 0;
    const isTower = hex === 0xe4d8c4 || hex === 0xd7c4a6 || hex === 0xc5d4dc || hex === 0xe8e4dc || hex === 0xc9896c || hex === 0x8aa8b6;
    const isCrown = hex === 0xb7c0b0 && h > 0 && h < 1.2;
    if (!isTower && !isCrown) return;
    const mat = obj.material.clone();
    mat.fog = true;
    if (isCrown) {
      mat.color.setHex(crown[i % crown.length]);
      mat.roughness = 0.72;
    } else if (hex === 0x8aa8b6 || hex === 0xc5d4dc) {
      mat.color.setHex(glass[i % glass.length]);
      mat.roughness = 0.3;
      mat.metalness = 0.18;
    } else if (hex === 0xd7c4a6 || hex === 0xc9896c) {
      mat.color.setHex(sandstone[i % sandstone.length]);
      mat.roughness = 0.68;
    } else {
      mat.color.setHex(ivory[i % ivory.length]);
      mat.roughness = 0.62;
    }
    obj.material = mat;
    i += 1;
  });
  town.userData.w8dSkyline = true;
}

function upgradeHongKongRidges(campusRoot) {
  const scene = campusRoot && campusRoot.parent;
  if (!scene) return;
  const names = [
    'pat-sin-leng-ridge',
    'ma-on-shan-massif',
    'ma-on-shan-back-ridge',
    'lion-rock-sha-tin-ridge',
    'sha-tin-fo-tan-horizon',
    'needle-hill-west-ridge',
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
  varyMaOnShanSkyline(scene);
  if (found) campusRoot.userData.w8dRidges = found;
}

function paintContinuousHillside(campusRoot, data) {
  const mesh = campusRoot && campusRoot.getObjectByName('cuhk-terrain');
  if (!mesh || !mesh.geometry || !data) return;
  const pos = mesh.geometry.getAttribute('position');
  const col = mesh.geometry.getAttribute('color');
  if (!pos || !col) return;
  const sampler = campusRoot.userData.sampler;
  const forestLo = new THREE.Color(0x3f8a38);
  const forestHi = new THREE.Color(0x62b04c);
  const lawn = new THREE.Color(0x6fba54);
  const hillGreen = new THREE.Color(0x4f9a42);
  let dirty = false;
  for (let i = 0; i < pos.count; i++) {
    const r = col.getX(i);
    const g = col.getY(i);
    const b = col.getZ(i);
    const pale = r > 0.28 && g < r + 0.14;
    const washed = r > 0.22 && g > 0.22 && b > 0.18 && Math.abs(r - g) < 0.08;
    if (!pale && !washed) continue;
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const [east, south] = sceneToSurvey(x, z);
    const sample = sampler ? sampler.sample(east, south) : { elev: 20, water: 0 };
    if (sample.water > 0.45 || east > 1000) continue;
    const n = hash2(east * 0.07, south * 0.07);
    let c;
    if (sample.elev > 48) c = hillGreen.clone().lerp(forestHi, 0.2 + n * 0.3);
    else if (sample.elev > 22) c = forestLo.clone().lerp(forestHi, 0.3 + n * 0.4);
    else c = lawn.clone().lerp(forestHi, 0.18 + n * 0.28);
    col.setXYZ(i, c.r, c.g, c.b);
    dirty = true;
  }
  if (dirty) col.needsUpdate = true;
}

function scheduleWave8dHorizonBlend(campusRoot, data) {
  const run = () => {
    blendCampusHillsideApron(campusRoot, data);
    upgradeHongKongRidges(campusRoot);
    paintContinuousHillside(campusRoot, data);
  };
  queueMicrotask(run);
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      run();
      requestAnimationFrame(run);
    });
  }
  setTimeout(run, 40);
  setTimeout(run, 240);
  setTimeout(run, 800);
  setTimeout(run, 1600);
  setTimeout(run, 2400);
}

function addForestCanopy(group, data, sampler, flatten) {
  const terrain = data.terrain;
  const occ = makeOccupancy(data);

  const crowns = [[], [], []];
  const autumn = [];
  const trunks = [];
  function plantCrown(east, south, n, sizeClass) {
    if (occ.blocked(east, south, sampler)) return;
    const [x, z] = surveyToScene(east, south);
    const y = sampler.sceneHeight(east, south, flatten);
    const hillside = sampler.sample(east, south).elev > 24;
    const item = {
      x, y, z, n,
      scale: (hillside ? 2.35 : 1.95) + sizeClass * 0.42 + n * 0.5,
      shade: Math.floor(hash2(east + 1.7, south - 2.2) * FOLIAGE.length),
    };
    if (occ.lakeRing && distToRing(east, south, occ.lakeRing) < 36 && n > 0.9) autumn.push(item);
    else crowns[sizeClass].push(item);
    trunks.push({ x, y, z, sc: 0.85 + n * 0.35 });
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
  const crownGeo = new THREE.IcosahedronGeometry(1, 1);
  let canopyCount = 0;
  crowns.forEach((bucket, sizeClass) => {
    FOLIAGE.forEach((color, shade) => {
      const items = bucket.filter((item) => item.shade === shade);
      if (!items.length) return;
      const mesh = new THREE.InstancedMesh(
        crownGeo,
        new THREE.MeshStandardMaterial({
          color,
          roughness: 0.94,
          metalness: 0,
          emissive: 0x102010,
          emissiveIntensity: 0.035,
        }),
        items.length
      );
      items.forEach((item, i) => {
        dummy.position.set(item.x, item.y + 1.85 + item.scale * 0.22, item.z);
        dummy.scale.set(item.scale * 1.05, item.scale * 0.31, item.scale * 1.00);
        dummy.rotation.set(item.n * 0.2, item.n * Math.PI * 2, item.n * 0.15);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = false;
      mesh.frustumCulled = false;
      mesh.name = `campus-forest-crown-${sizeClass}-${shade}`;
      group.add(mesh);
      canopyCount += items.length;
    });
  });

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
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.name = 'campus-forest-autumn';
    group.add(mesh);
    canopyCount += autumn.length;
  }

  if (trunks.length) {
    const trunkMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.08, 0.14, 1.35, 5),
      new THREE.MeshStandardMaterial({ color: 0x4a3828, roughness: 0.94 }),
      trunks.length
    );
    trunks.forEach((trunk, i) => {
      dummy.position.set(trunk.x, trunk.y + 0.68 * trunk.sc, trunk.z);
      dummy.scale.setScalar(trunk.sc);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);
    });
    trunkMesh.instanceMatrix.needsUpdate = true;
    trunkMesh.frustumCulled = false;
    trunkMesh.name = 'campus-forest-trunks';
    group.add(trunkMesh);
  }

  group.userData.treeCount = canopyCount;
  group.userData.canopyCount = canopyCount;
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

  for (const b of data.buildings || []) {
    if (!b.r || b.r.length < 3) continue;
    if (buildingExcluded(b.r)) continue;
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

export function applyCampusEnvironment(campusRoot, data) {
  if (!campusRoot || !data) return campusRoot;
  const sampler = campusRoot.userData.sampler;
  const flatten = campusRoot.userData.flatten;
  hideByPrefix(campusRoot, ['campus-trunks', 'campus-canopy-']);
  recolorTerrain(campusRoot, data, sampler);
  addForestCanopy(campusRoot, data, sampler, flatten);
  addCutSlopeWalls(campusRoot, data, sampler, flatten);
  rebuildFacades(campusRoot, data, sampler, flatten);
  upgradeHarbour(campusRoot);
  campusRoot.userData.environment = 'cuhk-photo-match';
  const scene = campusRoot.parent;
  if (scene) {
    scene.background = new THREE.Color(HK_HAZE);
    scene.fog = new THREE.FogExp2(HK_FOG_FAR, 0.000145);
    expandSkyDome(findSkyDome(scene), null);
  }
  scheduleWave8dHorizonBlend(campusRoot, data);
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

function applyHongKongDaylight(scene, on) {
  const stored = captureLightState(scene);
  if (on) {
    if (stored.hemi) {
      stored.hemi.color.setHex(0xc5def0);
      stored.hemi.groundColor.setHex(0x8f7d58);
      stored.hemi.intensity = 0.62;
    }
    if (stored.sun) {
      stored.sun.color.setHex(0xffe0b0);
      stored.sun.intensity = 2.42;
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

function addFacadeBox(parent, w, h, d, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function articulateArtMuseum(scene) {
  if (!scene || scene.userData.w4dMuseumArticulated) return;
  const museum = scene.getObjectByName('art-museum');
  if (!museum) return;
  scene.userData.w4dMuseumArticulated = true;
  const wall = new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.62 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.56 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x24343c, roughness: 0.22, metalness: 0.28 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.36, metalness: 0.48 });
  const plinth = new THREE.MeshStandardMaterial({ color: 0x8d918c, roughness: 0.7 });
  const mw = 22 * SCALE;
  const md = 35 * SCALE;
  addFacadeBox(museum, mw + 0.35, 1.15, md + 0.35, plinth, 0, 0.58, 0);
  for (let f = 0; f < 3; f++) {
    const y = 4.55 + f * 2.15;
    addFacadeBox(museum, mw - 1.1, 1.05, 0.08, glass, 0, y, md / 2 + 0.08);
    addFacadeBox(museum, mw - 1.1, 1.05, 0.08, glass, 0, y, -md / 2 - 0.08);
    addFacadeBox(museum, 0.08, 1.05, md - 2.4, glass, mw / 2 + 0.08, y, 0);
    addFacadeBox(museum, 0.08, 1.05, md - 2.4, glass, -mw / 2 - 0.08, y, 0);
    addFacadeBox(museum, mw + 0.2, 0.1, 0.18, trim, 0, y + 0.68, md / 2 + 0.16);
    addFacadeBox(museum, mw + 0.2, 0.1, 0.18, trim, 0, y + 0.68, -md / 2 - 0.16);
  }
  const fins = 8;
  for (let i = 0; i <= fins; i++) {
    const x = -mw / 2 + (i / fins) * mw;
    addFacadeBox(museum, 0.1, 6.2, 0.28, wall, x, 7.5, md / 2 + 0.22);
    addFacadeBox(museum, 0.1, 6.2, 0.28, wall, x, 7.5, -md / 2 - 0.22);
  }
  addFacadeBox(museum, mw + 2.0, 0.22, md - 1.6, metal, 0, 11.05, 0);
  addFacadeBox(museum, 3.4, 1.15, 2.4, trim, -2.2, 11.7, -2.4);
  addFacadeBox(museum, 2.2, 0.55, 1.5, metal, 2.6, 11.45, 1.6);
}

function articulateLadyShaw(scene) {
  if (!scene || scene.userData.w4dLadyShawArticulated) return;
  const lady = scene.getObjectByName('lady-shaw-building');
  if (!lady) return;
  scene.userData.w4dLadyShawArticulated = true;
  const trim = new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.58 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x2a3c46, roughness: 0.24, metalness: 0.26 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xa0a8ac, roughness: 0.38, metalness: 0.44 });
  const w = 62 * SCALE;
  const d = 59 * SCALE;
  const h = 16.0 * SCALE;
  for (let f = 0; f < 5; f++) {
    const y = 2.2 + f * ((h - 1.2) / 5);
    addFacadeBox(lady, 0.08, 0.92, d - 2.2, glass, w / 2 + 0.1, y, 0);
    addFacadeBox(lady, 0.08, 0.92, d - 2.2, glass, -w / 2 - 0.1, y, 0);
    addFacadeBox(lady, w + 0.25, 0.08, 0.2, trim, 0, y + 0.58, d / 2 + 0.18);
  }
  addFacadeBox(lady, w + 0.4, 0.2, d + 0.4, metal, 0, 1.3 + h + 0.28, 0);
  addFacadeBox(lady, 4.8, 1.2, 3.2, trim, 6.2, 1.3 + h + 0.85, -4.4);
}

function campusAtmosphereWanted(sceneKey, mode, waypointId) {
  if (sceneKey !== 'route' || mode === 'guide') return false;
  // The default overview is a campus aerial, so it uses Hong Kong daylight.
  // Close Rev 91 station and Room 928 waypoints keep the walkthrough sky.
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
  articulateArtMuseum(scene);
  articulateLadyShaw(scene);
  const dome = atmosphereState.skyDome;
  if (dome && dome.material) {
    if (!atmosphereState.originalMap) atmosphereState.originalMap = dome.material.map;
    if (!atmosphereState.campusMap) atmosphereState.campusMap = makeCampusSkyTex();
  }

  if (wanted) {
    const far = cameraY > 70 || String(view.waypointId || '').startsWith('cuhk')
      || ['yia', 'chungchi', 'mall', 'colleges', 'science-eng', 'new-asia', 'united-shaw', 'science-park', 'tolo-cycle'].includes(view.waypointId);
    if (far) scene.fog = new THREE.FogExp2(HK_FOG_FAR, cameraY > 180 ? 0.000145 : 0.00019);
    else scene.fog = new THREE.Fog(HK_FOG_NEAR, 220, 1280);
    scene.background = new THREE.Color(far ? HK_HAZE : HK_SKY);
    if (dome && atmosphereState.campusMap) {
      dome.material.map = atmosphereState.campusMap;
      dome.material.needsUpdate = true;
    }
    expandSkyDome(dome, runtime.camera);
    applyHongKongDaylight(scene, true);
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
