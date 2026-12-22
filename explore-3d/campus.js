/**
 * Wider CUHK campus grafted onto the Rev 91 survey frame.
 * Survey metres come from harbour-dispatch; scene units match walkthrough.js.
 */
import * as THREE from 'three';
import { LOWER_CAMPUS_EXCLUSIONS } from './landmarks/lower-campus.js';
import { CENTRAL_UPPER_EXCLUSIONS, pointInExclusion } from './landmarks/central-upper.js';
import { CHUNG_CHI_ACADEMIC_EXCLUSIONS } from './landmarks/chung-chi-academic.js';
import { NA_UC_EXCLUSIONS } from './landmarks/na-uc-colleges.js';
import { SHAW_WEST_EXCLUSIONS } from './landmarks/shaw-west.js';
import { harbourExclusionHit } from './landmarks/harbour-exteriors.js';
import * as ScienceParkModule from './landmarks/science-park.js';
import * as CycleTrackModule from './campus-cycle-track.js';

const SCIENCE_PARK_EXCLUSIONS = ScienceParkModule.SCIENCE_PARK_EXCLUSIONS || [];
const CYCLE_TRACK_EXCLUSIONS = CycleTrackModule.CYCLE_TRACK_EXCLUSIONS || [];
const scienceParkBuildingExcluded = ScienceParkModule.scienceParkBuildingExcluded;
const inScienceParkFootprint = ScienceParkModule.inScienceParkFootprint;
const pointOnCycleTrack = CycleTrackModule.pointOnCycleTrack;

const SCALE = 0.55;
const ANCHOR = [636, 2529];
const CYT_SCENE = [0, 50];

const STADIUM_RING = [
  [459.3, 2193.5], [461.1, 2246.0], [463.1, 2295.3], [465.6, 2305.9], [467.9, 2312.1],
  [471.3, 2318.4], [477.3, 2325.2], [485.0, 2328.9], [494.6, 2332.8], [508.6, 2334.1],
  [519.9, 2332.0], [532.2, 2327.0], [537.6, 2323.2], [544.7, 2316.2], [548.0, 2308.7],
  [549.5, 2302.7], [550.5, 2293.5], [548.4, 2243.2], [546.8, 2190.9], [545.9, 2183.5],
  [543.6, 2177.3], [540.2, 2171.0], [533.1, 2162.8], [524.6, 2156.7], [514.9, 2152.8],
  [501.6, 2151.4], [489.5, 2153.6], [477.9, 2159.5], [470.5, 2166.1], [464.9, 2174.1],
  [461.7, 2181.4], [460.2, 2187.4],
];

export function surveyToScene(east, south) {
  return [
    CYT_SCENE[0] + (east - ANCHOR[0]) * SCALE,
    CYT_SCENE[1] + (south - ANCHOR[1]) * SCALE,
  ];
}

export function sceneToSurvey(x, z) {
  return [
    ANCHOR[0] + x / SCALE,
    ANCHOR[1] + (z - CYT_SCENE[1]) / SCALE,
  ];
}

function hash2(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function makeTerrainSampler(terrain, datum) {
  const { east0, south0, step, cols, rows, elev, water } = terrain;
  function at(i, j) {
    const ii = Math.max(0, Math.min(cols - 1, i));
    const jj = Math.max(0, Math.min(rows - 1, j));
    return elev[jj * cols + ii];
  }
  function waterAt(i, j) {
    const ii = Math.max(0, Math.min(cols - 1, i));
    const jj = Math.max(0, Math.min(rows - 1, j));
    return water[jj * cols + ii];
  }
  function sample(east, south) {
    const u = (east - east0) / step;
    const v = (south - south0) / step;
    const i = Math.floor(u);
    const j = Math.floor(v);
    const fu = u - i;
    const fv = v - j;
    const h = lerp(lerp(at(i, j), at(i + 1, j), fu), lerp(at(i, j + 1), at(i + 1, j + 1), fu), fv);
    const w = lerp(lerp(waterAt(i, j), waterAt(i + 1, j), fu), lerp(waterAt(i, j + 1), waterAt(i + 1, j + 1), fu), fv);
    return { elev: h, water: w };
  }
  function sceneHeight(east, south, flatten) {
    const { elev: h, water: w } = sample(east, south);
    if (w > 0.55) return -0.72;
    let y = (h - datum) * SCALE;
    if (flatten) {
      const [e0, e1] = flatten.east;
      const [s0, s1] = flatten.south;
      const pad = 90;
      const dx = east < e0 ? e0 - east : east > e1 ? east - e1 : 0;
      const dz = south < s0 ? s0 - south : south > s1 ? south - s1 : 0;
      const d = Math.hypot(dx, dz);
      if (d <= 0) y = -0.28;
      else if (d < pad) y = lerp(-0.28, y, d / pad);
    }
    // Recess only the compact Station–CYT–Hyatt–Medical core.
    const [x, z] = surveyToScene(east, south);
    if (x > -48 && x < 72 && z > -52 && z < 82) {
      const edge = Math.min(x + 48, 72 - x, z + 52, 82 - z);
      const recess = -0.18;
      y = edge >= 10 ? recess : lerp(y, recess, Math.max(0, edge) / 10);
    }
    return y;
  }
  return { sample, sceneHeight };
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
  if (!geometries.length) return merged;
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
  if (!item) return false;
  if (item.surveyBox && inSurveyBox(east, south, item.surveyBox, 1.8)) return true;
  const surveyRing = item.ring || item.surveyRing;
  if (surveyRing && (pointInRing(east, south, surveyRing) || (ring && ring.some((p) => pointInRing(p[0], p[1], surveyRing))))) {
    return true;
  }
  const track = item.points || item.survey;
  if (track && track.length >= 2) {
    const half = (item.halfWidthM || 9.5) + 1.6;
    if (distToPolyline(east, south, track) <= half) return true;
    if (ring && ring.some((p) => distToPolyline(p[0], p[1], track) <= half)) return true;
  }
  return false;
}

function distToPolyline(east, south, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    best = Math.min(best, distToSegment(east, south, line[i], line[i + 1]));
  }
  return best;
}

function zoneExclusionLists() {
  return [
    CENTRAL_UPPER_EXCLUSIONS,
    LOWER_CAMPUS_EXCLUSIONS,
    CHUNG_CHI_ACADEMIC_EXCLUSIONS,
    NA_UC_EXCLUSIONS,
    SHAW_WEST_EXCLUSIONS,
    SCIENCE_PARK_EXCLUSIONS,
    CYCLE_TRACK_EXCLUSIONS,
  ];
}

function pointInCampusClearance(east, south, ring) {
  if (typeof inScienceParkFootprint === 'function' && inScienceParkFootprint(east, south, 8)) return true;
  if (typeof pointOnCycleTrack === 'function' && pointOnCycleTrack(east, south, 4)) return true;
  if (pointInRing(east, south, STADIUM_RING) || distToRing(east, south, STADIUM_RING) < 10) return true;
  if (Math.hypot(east - 652, south - 1906) < 78) return true;
  if (ring && ring.some((p) => Math.hypot(p[0] - 652, p[1] - 1906) < 70)) return true;
  if (east > 455 && east < 560 && south > 2175 && south < 2340) return true;
  for (const list of zoneExclusionLists()) {
    for (const item of list || []) {
      if (exclusionHit(east, south, ring, item)) return true;
    }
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
  if (pointInCampusClearance(east, south, ring)) return true;
  return false;
}

function makeCanvasTexture(draw, size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function drawWindowGrid(ctx, size, wall, glass, frame, cols, rows, inset = 0.18) {
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, size, size);
  const cw = size / cols;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw + cw * inset;
      const y = r * rh + rh * (inset + 0.06);
      const w = cw * (1 - inset * 2);
      const h = rh * (1 - inset * 2 - 0.08);
      ctx.fillStyle = frame;
      ctx.fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
      ctx.fillStyle = glass;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x, y, w * 0.42, h);
    }
  }
}

function makeFacadeTextures() {
  return {
    sandstone: makeCanvasTexture((ctx, size) => {
      drawWindowGrid(ctx, size, '#e6d3b4', '#6d8ea3', '#c4b08e', 4, 4, 0.2);
      ctx.fillStyle = 'rgba(168, 132, 92, 0.18)';
      ctx.fillRect(0, size - 10, size, 10);
    }),
    glass: makeCanvasTexture((ctx, size) => {
      ctx.fillStyle = '#8aa4b4';
      ctx.fillRect(0, 0, size, size);
      const cols = 6;
      const rows = 8;
      const cw = size / cols;
      const rh = size / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = r % 2 ? '#6f93a8' : '#7ea0b4';
          ctx.fillRect(c * cw + 2, r * rh + 2, cw - 4, rh - 4);
          ctx.fillStyle = 'rgba(230,242,248,0.22)';
          ctx.fillRect(c * cw + 3, r * rh + 3, (cw - 6) * 0.38, rh - 6);
        }
      }
      ctx.strokeStyle = '#d7e2e8';
      ctx.lineWidth = 2;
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
    residential: makeCanvasTexture((ctx, size) => {
      ctx.fillStyle = '#e8dcc8';
      ctx.fillRect(0, 0, size, size);
      const rows = 5;
      const rh = size / rows;
      for (let r = 0; r < rows; r++) {
        ctx.fillStyle = '#d7c4a8';
        ctx.fillRect(0, r * rh, size, 7);
        ctx.fillStyle = '#c9b496';
        ctx.fillRect(0, r * rh + rh - 9, size, 9);
        for (let c = 0; c < 4; c++) {
          const x = 10 + c * 62;
          ctx.fillStyle = '#5f7f90';
          ctx.fillRect(x, r * rh + 14, 28, 26);
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.fillRect(x, r * rh + 14, 12, 26);
        }
      }
    }),
    terracotta: makeCanvasTexture((ctx, size) => {
      drawWindowGrid(ctx, size, '#d7b39a', '#5d7d8c', '#c49278', 4, 4, 0.22);
      ctx.fillStyle = '#b56a4a';
      ctx.fillRect(0, size - 28, size, 28);
      ctx.fillStyle = '#c98462';
      ctx.fillRect(0, 0, size, 8);
    }),
  };
}

function facadeKind(height, east, south) {
  const t = hash2(east, south);
  if (height >= 36 || (height >= 28 && t > 0.72)) return 'glass';
  if (south > 2000 && east > 180) return t > 0.45 ? 'terracotta' : 'residential';
  if (south < 1650) return t > 0.4 ? 'residential' : 'sandstone';
  if (height >= 22) return t > 0.55 ? 'sandstone' : 'glass';
  return t > 0.5 ? 'sandstone' : 'terracotta';
}

function buildingStyle(height, east, south) {
  const kind = facadeKind(height, east, south);
  if (kind === 'glass') return { kind, wall: 0xd5e2e8, roof: 0xc5d0d6, accent: true };
  if (kind === 'residential') return { kind, wall: 0xeadfce, roof: 0xd9cbb6, accent: false };
  if (kind === 'terracotta') return { kind, wall: 0xe4c4ae, roof: 0xc98462, accent: true };
  return { kind, wall: 0xf0e2cc, roof: 0xd8c8ae, accent: height >= 24 };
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

function lakeLevel(lake, sampler, flatten) {
  const ring = lake[0];
  let sum = 0;
  for (const p of ring) sum += sampler.sceneHeight(p[0], p[1], flatten);
  return Math.max(0.18, sum / ring.length + 0.22);
}

function addLake(group, lake, waterY) {
  if (!lake || !lake[0] || lake[0].length < 3) return;
  const shore = new THREE.Mesh(
    new THREE.ShapeGeometry(shapeFromRing(scaleRing(lake[0], 1.08))),
    new THREE.MeshStandardMaterial({ color: 0xc5d4a8, roughness: 0.92 })
  );
  shore.rotateX(-Math.PI / 2);
  shore.position.y = waterY - 0.03;
  shore.receiveShadow = true;
  shore.userData.noCast = true;
  shore.name = 'lake-shore';
  group.add(shore);

  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shapeFromRing(lake[0])),
    new THREE.MeshStandardMaterial({
      color: 0x5ea0b2,
      roughness: 0.16,
      metalness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  mesh.rotateX(-Math.PI / 2);
  mesh.position.y = waterY;
  mesh.receiveShadow = true;
  mesh.name = 'lake-ad-excellentiam';
  mesh.userData.noCast = true;
  group.add(mesh);
}

function addHarbour(group) {
  const [tx, tz] = surveyToScene(1280, 2280);
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 520),
    new THREE.MeshStandardMaterial({
      color: 0x4f93a6,
      roughness: 0.14,
      metalness: 0.22,
      emissive: 0x1a3c48,
      emissiveIntensity: 0.08,
    })
  );
  water.rotateX(-Math.PI / 2);
  water.position.set(tx + 36, -0.8, tz);
  water.name = 'tolo-harbour';
  water.userData.noCast = true;
  group.add(water);

  const sheen = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 520),
    new THREE.MeshStandardMaterial({
      color: 0x8ec4d0,
      roughness: 0.08,
      metalness: 0.35,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    })
  );
  sheen.rotateX(-Math.PI / 2);
  sheen.position.set(tx + 36, -0.76, tz);
  sheen.userData.noCast = true;
  group.add(sheen);

  const shore = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 520),
    new THREE.MeshStandardMaterial({ color: 0xcbb892, roughness: 0.88, transparent: true, opacity: 0.72 })
  );
  shore.rotateX(-Math.PI / 2);
  const [sx, sz] = surveyToScene(1064, 2280);
  shore.position.set(sx, -0.58, sz);
  shore.userData.noCast = true;
  shore.name = 'tolo-shore';
  group.add(shore);
}

function pathLength(line) {
  let len = 0;
  for (let i = 0; i < line.length - 1; i++) {
    len += Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]);
  }
  return len;
}

function addRoads(group, data, sampler, flatten) {
  const asphalt = [];
  const curb = [];
  const walk = [];
  for (const line of data.paths || []) {
    const road = pathLength(line) >= 90;
    for (let i = 0; i < line.length - 1; i++) {
      const [e0, s0] = line[i];
      const [e1, s1] = line[i + 1];
      if (e0 > 575 && e0 < 790 && s0 > 2388 && s0 < 2720) continue;
      const sample = sampler.sample((e0 + e1) / 2, (s0 + s1) / 2);
      if (sample.water > 0.6) continue;
      const [x0, z0] = surveyToScene(e0, s0);
      const [x1, z1] = surveyToScene(e1, s1);
      const y0 = sampler.sceneHeight(e0, s0, flatten) + 0.12;
      const y1 = sampler.sceneHeight(e1, s1, flatten) + 0.12;
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 0.4 || len > 80) continue;
      const yaw = Math.atan2(dx, dz);
      const mx = (x0 + x1) / 2;
      const mz = (z0 + z1) / 2;
      const my = (y0 + y1) / 2;
      if (road) {
        const ribbon = new THREE.BoxGeometry(2.55, 0.07, len);
        ribbon.rotateY(yaw);
        ribbon.translate(mx, my, mz);
        asphalt.push(ribbon);
        const left = new THREE.BoxGeometry(0.22, 0.1, len);
        left.rotateY(yaw);
        left.translate(mx + Math.cos(yaw) * 1.38, my + 0.02, mz - Math.sin(yaw) * 1.38);
        curb.push(left);
        const right = new THREE.BoxGeometry(0.22, 0.1, len);
        right.rotateY(yaw);
        right.translate(mx - Math.cos(yaw) * 1.38, my + 0.02, mz + Math.sin(yaw) * 1.38);
        curb.push(right);
      } else {
        const ribbon = new THREE.BoxGeometry(1.2, 0.05, len);
        ribbon.rotateY(yaw);
        ribbon.translate(mx, my, mz);
        walk.push(ribbon);
      }
    }
  }
  if (asphalt.length) {
    const mesh = new THREE.Mesh(
      mergeGeometries(asphalt),
      new THREE.MeshStandardMaterial({ color: 0x5f656c, roughness: 0.84 })
    );
    mesh.receiveShadow = false;
    mesh.userData.noCast = true;
    mesh.name = 'campus-roads';
    group.add(mesh);
  }
  if (curb.length) {
    const mesh = new THREE.Mesh(
      mergeGeometries(curb),
      new THREE.MeshStandardMaterial({ color: 0xd8d0c2, roughness: 0.78 })
    );
    mesh.receiveShadow = false;
    mesh.userData.noCast = true;
    mesh.name = 'campus-curbs';
    group.add(mesh);
  }
  if (walk.length) {
    const mesh = new THREE.Mesh(
      mergeGeometries(walk),
      new THREE.MeshStandardMaterial({ color: 0xd8cbb4, roughness: 0.88 })
    );
    mesh.receiveShadow = false;
    mesh.userData.noCast = true;
    mesh.name = 'campus-paths';
    group.add(mesh);
  }
}

function nearPath(east, south, paths, radius) {
  for (const line of paths) {
    for (let i = 0; i < line.length - 1; i++) {
      if (distToSegment(east, south, line[i], line[i + 1]) < radius) return true;
    }
  }
  return false;
}

function nearBuilding(east, south, buildings, pad = 5) {
  for (const b of buildings) {
    if (!b.r || b.r.length < 3) continue;
    if (pointInRing(east, south, b.r) || distToRing(east, south, b.r) < pad) return true;
  }
  return false;
}

function addTrees(group, data, sampler, flatten) {
  const terrain = data.terrain;
  const lakeRing = data.lake && data.lake[0];
  const buildings = data.buildings || [];
  const paths = data.paths || [];
  const spots = [];
  const step = 15;
  for (let s = terrain.south0 + 24; s < terrain.south0 + terrain.rows * terrain.step - 24; s += step) {
    for (let e = terrain.east0 + 24; e < terrain.east0 + terrain.cols * terrain.step - 24; e += step) {
      const n = hash2(e, s);
      const hillside = sampler.sample(e, s).elev > 28;
      if (n < (hillside ? 0.22 : 0.48)) continue;
      if (e > 575 && e < 790 && s > 2388 && s < 2720) continue;
      const sample = sampler.sample(e, s);
      if (sample.water > 0.22 || sample.elev < 7) continue;
      if (e > 1040) continue;
      const [hx, hz] = surveyToScene(e, s);
      if (hx > 248) continue;
      if (lakeRing && (pointInRing(e, s, lakeRing) || distToRing(e, s, lakeRing) < 12)) continue;
      if (pointInRing(e, s, STADIUM_RING) || distToRing(e, s, STADIUM_RING) < 8) continue;
      if (pointInCampusClearance(e, s)) continue;
      const ee = e + (n - 0.5) * 10;
      const ss = s + (hash2(s, e) - 0.5) * 10;
      if (pointInCampusClearance(ee, ss)) continue;
      if (nearBuilding(ee, ss, buildings, 6)) continue;
      if (nearPath(ee, ss, paths, 4.2)) continue;
      const [x, z] = surveyToScene(ee, ss);
      if (x > -52 && x < 78 && z > -56 && z < 88) continue;
      const y = sampler.sceneHeight(ee, ss, flatten);
      spots.push({ x, y, z, n, sc: 1.45 + n * 1.15 + (hillside ? 0.45 : 0) });
    }
  }

  const dummy = new THREE.Object3D();
  const trunkGeo = new THREE.CylinderGeometry(0.11, 0.2, 1.45, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.92 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length);
  trunks.castShadow = false;
  trunks.name = 'campus-trunks';

  const canopyGeo = new THREE.IcosahedronGeometry(1.05, 1);
  const canopyColors = [0x2c6632, 0x3d8642, 0x4e9652, 0x275a2e, 0x5aa25a, 0x6b8f45];
  const canopies = canopyColors.map((color, idx) => {
    const mesh = new THREE.InstancedMesh(
      canopyGeo,
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.78,
        emissive: color,
        emissiveIntensity: 0.06,
      }),
      spots.length
    );
    mesh.castShadow = false;
    mesh.name = 'campus-canopy-' + idx;
    mesh.count = 0;
    return mesh;
  });

  spots.forEach((spot, i) => {
    dummy.position.set(spot.x, spot.y + 0.72 * spot.sc, spot.z);
    dummy.scale.setScalar(spot.sc);
    dummy.rotation.set(0, spot.n * Math.PI * 2, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    const puffs = [
      [0, 1.72, 0, 0.78],
      [0.34, 1.94, 0.08, 0.5],
      [-0.32, 1.9, -0.06, 0.52],
      [0.08, 2.22, -0.16, 0.4],
    ];
    puffs.forEach((puff, pi) => {
      const mesh = canopies[(Math.floor(spot.n * 6) + pi) % canopies.length];
      dummy.position.set(
        spot.x + puff[0] * spot.sc,
        spot.y + puff[1] * spot.sc,
        spot.z + puff[2] * spot.sc
      );
      dummy.scale.set(spot.sc * puff[3], spot.sc * puff[3] * 0.84, spot.sc * puff[3]);
      dummy.rotation.set(spot.n, spot.n * 2, pi * 0.3);
      dummy.updateMatrix();
      mesh.setMatrixAt(mesh.count, dummy.matrix);
      mesh.count += 1;
    });
  });
  trunks.instanceMatrix.needsUpdate = true;
  group.add(trunks);
  for (const mesh of canopies) {
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
  }
  group.userData.treeCount = spots.length;
}

function addPenthouses(group, houses) {
  if (!houses.length) return;
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({ color: 0xcfc6b8, roughness: 0.7 });
  const mesh = new THREE.InstancedMesh(geo, mat, houses.length);
  const dummy = new THREE.Object3D();
  houses.forEach((h, i) => {
    dummy.position.set(h.x, h.y, h.z);
    dummy.scale.set(h.w, h.h, h.d);
    dummy.rotation.set(0, h.yaw, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.castShadow = true;
  mesh.name = 'campus-penthouses';
  group.add(mesh);
}

export function buildCampus(data) {
  const group = new THREE.Group();
  group.name = 'cuhk-campus';
  const datum = data.hero?.datumElevM ?? 12;
  const flatten = data.hero?.flatten;
  const sampler = makeTerrainSampler(data.terrain, datum);
  const t = data.terrain;
  const waterY = data.lake ? lakeLevel(data.lake, sampler, flatten) : 0.2;
  const textures = makeFacadeTextures();

  // Upsample the baked 40 m survey grid so the hillside reads as a continuous slope.
  const up = 2;
  const border = 3;
  const cols = (t.cols - 1) * up + 1 + border * 2;
  const rows = (t.rows - 1) * up + 1 + border * 2;
  const positions = [];
  const colors = [];
  const indices = [];
  const land = new THREE.Color(0xb7c99a);
  const hill = new THREE.Color(0x8eae78);
  const shore = new THREE.Color(0xd9c7a4);
  const waterCol = new THREE.Color(0x6aa3b4);
  for (let j = 0; j < rows; j++) {
    const south = t.south0 + ((j - border) / up) * t.step;
    for (let i = 0; i < cols; i++) {
      const east = t.east0 + ((i - border) / up) * t.step;
      const [x, z] = surveyToScene(east, south);
      const sample = sampler.sample(east, south);
      let y = sampler.sceneHeight(east, south, flatten);
      const lakeRing = data.lake && data.lake[0];
      if (lakeRing && (pointInRing(east, south, lakeRing) || distToRing(east, south, lakeRing) < 10)) {
        y = Math.min(y, waterY - 0.42);
      }
      const rim = Math.min(i, cols - 1 - i, j, rows - 1 - j);
      if (rim < border) y -= (border - rim) * 0.55;
      positions.push(x, y, z);
      const edgeFade = Math.min(i, cols - 1 - i, j, rows - 1 - j) / 4;
      let c = sample.water > 0.55 ? waterCol : sample.elev < 8 ? shore : sample.elev > 70 ? hill : land;
      if (edgeFade < 1) c = c.clone().lerp(sample.water > 0.35 || east > 980 ? waterCol : shore, 1 - Math.max(0, edgeFade));
      colors.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const a = j * cols + i;
      indices.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
    }
  }
  const terrainGeo = new THREE.BufferGeometry();
  terrainGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrainGeo.setIndex(indices);
  terrainGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    })
  );
  terrainMesh.receiveShadow = true;
  terrainMesh.name = 'cuhk-terrain';
  terrainMesh.userData.noCast = true;
  group.add(terrainMesh);

  // Skirt the cropped survey window so the hillside does not read as a floating slab.
  const skirtPos = [];
  const skirtIdx = [];
  const edge = [];
  for (let i = 0; i < cols; i++) edge.push(i);
  for (let j = 1; j < rows; j++) edge.push(j * cols + (cols - 1));
  for (let i = cols - 2; i >= 0; i--) edge.push((rows - 1) * cols + i);
  for (let j = rows - 2; j > 0; j--) edge.push(j * cols);
  for (let k = 0; k < edge.length; k++) {
    const i0 = edge[k];
    const i1 = edge[(k + 1) % edge.length];
    const x0 = positions[i0 * 3], y0 = positions[i0 * 3 + 1], z0 = positions[i0 * 3 + 2];
    const x1 = positions[i1 * 3], y1 = positions[i1 * 3 + 1], z1 = positions[i1 * 3 + 2];
    const base = skirtPos.length / 3;
    skirtPos.push(x0, y0, z0, x1, y1, z1, x1, y1 - 1.4, z1, x0, y0 - 1.4, z0);
    skirtIdx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const skirtGeo = new THREE.BufferGeometry();
  skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(skirtPos, 3));
  skirtGeo.setIndex(skirtIdx);
  skirtGeo.computeVertexNormals();
  const skirt = new THREE.Mesh(
    skirtGeo,
    new THREE.MeshStandardMaterial({ color: 0xb7a48a, roughness: 0.95, side: THREE.DoubleSide })
  );
  skirt.userData.noCast = true;
  group.add(skirt);

  addLake(group, data.lake, waterY);

  const heroPad = new THREE.Mesh(
    new THREE.PlaneGeometry(118, 132),
    new THREE.MeshStandardMaterial({ color: 0xcfc8bb, roughness: 0.92 })
  );
  heroPad.rotateX(-Math.PI / 2);
  heroPad.position.set(10, -0.015, 16);
  heroPad.receiveShadow = true;
  heroPad.userData.noCast = true;
  heroPad.name = 'hero-pad';
  group.add(heroPad);

  addHarbour(group);
  // Campus roads, East Rail and highways are drawn by the dedicated corridor modules.

  const wallBuckets = new Map();
  const roofBuckets = new Map();
  const parapetBuckets = new Map();
  const penthouses = [];
  let kept = 0;
  let skipped = 0;
  for (const b of data.buildings || []) {
    if (!b.r || b.r.length < 3) continue;
    if (buildingExcluded(b.r)) {
      skipped += 1;
      continue;
    }
    kept += 1;
    const height = Math.max(3.2, b.h * SCALE);
    const e = b.r.reduce((s, p) => s + p[0], 0) / b.r.length;
    const s = b.r.reduce((s0, p) => s0 + p[1], 0) / b.r.length;
    const y = sampler.sceneHeight(e, s, flatten);
    const style = buildingStyle(b.h, e, s);
    const wallGeo = new THREE.ExtrudeGeometry(shapeFromRing(b.r), { depth: height, bevelEnabled: false });
    wallGeo.rotateX(-Math.PI / 2);
    wallGeo.translate(0, y, 0);
    applyFacadeUVs(wallGeo, style.kind === 'glass' ? 2.4 : 3.3, style.kind === 'residential' ? 3.1 : 3.5);
    if (!wallBuckets.has(style.kind)) wallBuckets.set(style.kind, []);
    wallBuckets.get(style.kind).push(wallGeo);

    const capH = style.accent ? 0.42 : 0.32;
    const capGeo = new THREE.ExtrudeGeometry(shapeFromRing(scaleRing(b.r, 1.02)), { depth: capH, bevelEnabled: false });
    capGeo.rotateX(-Math.PI / 2);
    capGeo.translate(0, y + height - 0.02, 0);
    if (!roofBuckets.has(style.roof)) roofBuckets.set(style.roof, []);
    roofBuckets.get(style.roof).push(capGeo);

    const parapetGeo = new THREE.ExtrudeGeometry(shapeFromRing(scaleRing(b.r, 1.055)), { depth: 0.22, bevelEnabled: false });
    parapetGeo.rotateX(-Math.PI / 2);
    parapetGeo.translate(0, y + height + capH - 0.08, 0);
    const parapetColor = style.kind === 'terracotta' ? 0xc98462 : 0xe8dfd0;
    if (!parapetBuckets.has(parapetColor)) parapetBuckets.set(parapetColor, []);
    parapetBuckets.get(parapetColor).push(parapetGeo);

    if (b.h >= 26) {
      const [x, z] = surveyToScene(e, s);
      penthouses.push({
        x,
        y: y + height + capH + 0.85,
        z,
        w: 2.4 + hash2(e, s) * 1.8,
        h: 1.5 + hash2(s, e) * 0.8,
        d: 2.1 + hash2(e + 9, s) * 1.4,
        yaw: hash2(e, s + 4) * Math.PI,
      });
    }
  }

  const facadeMats = {
    sandstone: new THREE.MeshStandardMaterial({ map: textures.sandstone, color: 0xf3e6d2, roughness: 0.72 }),
    glass: new THREE.MeshStandardMaterial({ map: textures.glass, color: 0xd7e6ee, roughness: 0.38, metalness: 0.12 }),
    residential: new THREE.MeshStandardMaterial({ map: textures.residential, color: 0xf0e6d6, roughness: 0.74 }),
    terracotta: new THREE.MeshStandardMaterial({ map: textures.terracotta, color: 0xf0d2be, roughness: 0.7 }),
  };
  for (const [kind, geos] of wallBuckets) {
    const mesh = new THREE.Mesh(mergeGeometries(geos), facadeMats[kind] || facadeMats.sandstone);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'campus-buildings-' + kind;
    group.add(mesh);
  }
  for (const [color, geos] of roofBuckets) {
    const mesh = new THREE.Mesh(
      mergeGeometries(geos),
      new THREE.MeshStandardMaterial({ color, roughness: 0.78 })
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'campus-roofs';
    group.add(mesh);
  }
  for (const [color, geos] of parapetBuckets) {
    const mesh = new THREE.Mesh(
      mergeGeometries(geos),
      new THREE.MeshStandardMaterial({ color, roughness: 0.7 })
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'campus-parapets';
    group.add(mesh);
  }
  addPenthouses(group, penthouses);
  addTrees(group, data, sampler, flatten);

  group.userData.sampler = sampler;
  group.userData.flatten = flatten;
  group.userData.buildingStats = { kept, skipped };
  group.userData.getGroundY = (x, z) => {
    const [east, south] = sceneToSurvey(x, z);
    return sampler.sceneHeight(east, south, flatten);
  };
  group.userData.landmarks = (data.landmarks || []).map((lm) => {
    const [x, z] = surveyToScene(lm.e, lm.s);
    const y = sampler.sceneHeight(lm.e, lm.s, flatten);
    return { ...lm, pos: [x, y + 8, z] };
  });
  return group;
}

export function campusExtent() {
  const a = surveyToScene(-430, 780);
  const b = surveyToScene(1280, 2780);
  return {
    minX: Math.min(a[0], b[0]),
    maxX: Math.max(a[0], b[0]),
    minZ: Math.min(a[1], b[1]),
    maxZ: Math.max(a[1], b[1]),
  };
}
