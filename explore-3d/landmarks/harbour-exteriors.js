/**
 * Surveyed CUHK exteriors imported from harbour-dispatch.
 * Scene frame matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 */
import harbourData from '../data/cuhk-harbour-exteriors.json' with { type: 'json' };
import * as ScienceParkModule from './science-park.js';
import * as CycleTrackModule from '../campus-cycle-track.js';

const SCIENCE_PARK_EXCLUSIONS = ScienceParkModule.SCIENCE_PARK_EXCLUSIONS || [];
const CYCLE_TRACK_EXCLUSIONS = CycleTrackModule.CYCLE_TRACK_EXCLUSIONS || [];
const inScienceParkFootprint = ScienceParkModule.inScienceParkFootprint;
const pointOnCycleTrack = CycleTrackModule.pointOnCycleTrack;

const SCALE = 0.55;
const ANCHOR_E = 636;
const ANCHOR_S = 2529;
const CYT_Z = 50;
const SKIRT = 4.2;
const HERO_BOX = { east: [575, 790], south: [2388, 2720] };

const FIN_MODELS = new Set([
  'H23', 'H10.K', 'H10a', 'science', 'architecture', 'mong', 'ho', 'tin', 'H40a', 'shaw-science',
]);
const SCREEN_MODELS = new Set([
  'screen', 'chapel', 'C5', 'C5a', 'H24', 'moore', 'inno', 'C16', 'R14', 'PGH6', 'S1', 'SH2',
]);
const BALCONY_MODELS = new Set([
  'morning', 'hang-seng', 'grace', 'xuesi', 'R3', 'R10', 'R11', 'R12', 'R13', 'R14', 'R15', 'R16', 'R17',
  'IH1', 'IH2', 'IH3', 'IH4', 'IH5', 'PGH1', 'PGH2', 'PGH3', 'PGH4', 'PGH5', 'PGH6',
  'N5', 'N6', 'N9', 'N12', 'U5', 'U6', 'U9', 'S6', 'S7', 'SH1',
]);
const COLONNADE_MODELS = new Set(['H2', 'tsang', 'C2', 'wu', 'humanities', 'C13', 'C41b', 'U4', 'PGH1']);
const GLASS_MODELS = new Set(['library', 'yasumoto', 'sports', 'esther', 'medical', 'bio', 'H23a', 'C3d', 'E5', 'A8', 'A9']);

export const HARBOUR_EXTERIOR_DATA = harbourData;

export const HARBOUR_EXTERIOR_EXCLUSIONS = (harbourData.exclusions || []).map((item) => ({
  id: item.id,
  surveyBox: item.surveyBox,
  surveyRing: item.surveyRing,
  ring: item.surveyRing,
  radius: item.radius,
  anchor: item.anchor,
}));

export function surveyToScene(east, south) {
  return [
    (east - ANCHOR_E) * SCALE,
    CYT_Z + (south - ANCHOR_S) * SCALE,
  ];
}

export function sceneToSurvey(x, z) {
  return [
    ANCHOR_E + x / SCALE,
    ANCHOR_S + (z - CYT_Z) / SCALE,
  ];
}

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const zi = ring[i][1];
    const xj = ring[j][0];
    const zj = ring[j][1];
    const intersect = ((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-12) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function inHeroZone(east, south) {
  return east >= HERO_BOX.east[0] && east <= HERO_BOX.east[1]
    && south >= HERO_BOX.south[0] && south <= HERO_BOX.south[1];
}

function hexColor(THREE, value, fallback = 0xd8d0c0) {
  try {
    return new THREE.Color(value || fallback);
  } catch {
    return new THREE.Color(fallback);
  }
}

function mergeGeometries(THREE, geometries) {
  const merged = new THREE.BufferGeometry();
  let vertCount = 0;
  let indexCount = 0;
  for (const geo of geometries) {
    vertCount += geo.getAttribute('position').count;
    indexCount += geo.index ? geo.index.count : geo.getAttribute('position').count;
  }
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const indices = new Uint32Array(indexCount);
  let vOffset = 0;
  let iOffset = 0;
  for (const geo of geometries) {
    const pos = geo.getAttribute('position');
    const nor = geo.getAttribute('normal');
    positions.set(pos.array, vOffset * 3);
    if (nor) normals.set(nor.array, vOffset * 3);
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
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

function shapeFromSceneRing(THREE, ring) {
  const shape = new THREE.Shape();
  ring.forEach((p, i) => {
    if (i === 0) shape.moveTo(p[0], -p[1]);
    else shape.lineTo(p[0], -p[1]);
  });
  shape.closePath();
  return shape;
}

function extrudeRing(THREE, ring, depth, y) {
  const geo = new THREE.ExtrudeGeometry(shapeFromSceneRing(THREE, ring), {
    depth,
    bevelEnabled: false,
    steps: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y, 0);
  geo.computeVertexNormals();
  return geo;
}

function boxAt(THREE, x, y, z, w, h, d, yaw) {
  const geo = new THREE.BoxGeometry(Math.max(0.04, w), Math.max(0.04, h), Math.max(0.04, d));
  geo.rotateY(yaw);
  geo.translate(x, y, z);
  return geo;
}

function edgeFrame(ring, index) {
  const a = ring[index];
  const b = ring[(index + 1) % ring.length];
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const length = Math.hypot(dx, dz) || 1e-6;
  const tx = dx / length;
  const tz = dz / length;
  // Outward normal for a clockwise/counter-clockwise ring: use centroid later if needed.
  const nx = tz;
  const nz = -tx;
  return { a, b, dx, dz, length, tx, tz, nx, nz, yaw: Math.atan2(dx, dz) };
}

function outwardSign(ring, frame) {
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const mx = (frame.a[0] + frame.b[0]) * 0.5;
  const mz = (frame.a[1] + frame.b[1]) * 0.5;
  const vx = mx - cx;
  const vz = mz - cz;
  return vx * frame.nx + vz * frame.nz >= 0 ? 1 : -1;
}

function addBucket(map, key, geo) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(geo);
}

function flushBuckets(THREE, group, buckets, materialFor, name) {
  for (const [key, geos] of buckets) {
    if (!geos.length) continue;
    const mesh = new THREE.Mesh(mergeGeometries(THREE, geos), materialFor(key));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = `${name}-${key}`;
    group.add(mesh);
  }
}

function distToSegment(east, south, a, b) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((east - a[0]) * dx + (south - a[1]) * dz) / len2));
  return Math.hypot(east - (a[0] + dx * t), south - (a[1] + dz * t));
}

function distToPolyline(east, south, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    best = Math.min(best, distToSegment(east, south, line[i], line[i + 1]));
  }
  return best;
}

function exclusionItemHit(east, south, item) {
  if (!item) return false;
  const box = item.surveyBox;
  if (box && east >= Math.min(box[0], box[2]) && east <= Math.max(box[0], box[2])
    && south >= Math.min(box[1], box[3]) && south <= Math.max(box[1], box[3])) {
    return true;
  }
  const ring = item.ring || item.surveyRing;
  if (ring && pointInRing(east, south, ring)) return true;
  const track = item.points || item.survey;
  if (track && track.length >= 2) {
    const half = (item.halfWidthM || 9.5) + 1.2;
    if (distToPolyline(east, south, track) <= half) return true;
  }
  return false;
}

function inClearedCampusZone(east, south) {
  if (typeof inScienceParkFootprint === 'function' && inScienceParkFootprint(east, south, 10)) return true;
  if (typeof pointOnCycleTrack === 'function' && pointOnCycleTrack(east, south, 4)) return true;
  if (east >= 548 && east <= 730 && south >= 1808 && south <= 2032) return true;
  if (east > 455 && east < 560 && south > 2175 && south < 2340) return true;
  for (const item of SCIENCE_PARK_EXCLUSIONS) {
    if (exclusionItemHit(east, south, item)) return true;
  }
  for (const item of CYCLE_TRACK_EXCLUSIONS) {
    if (exclusionItemHit(east, south, item)) return true;
  }
  return false;
}

function shouldSkip(building, excludeIds) {
  if (excludeIds && excludeIds.has(building.id)) return true;
  const [east, south] = building.anchor;
  if (inHeroZone(east, south)) return true;
  if (inClearedCampusZone(east, south)) return true;
  if ((building.roofSurvey || []).some((p) => inClearedCampusZone(p[0], p[1]))) return true;
  if ((building.roofSurvey || []).some((p) => p[0] >= 548 && p[0] <= 730 && p[1] >= 1808 && p[1] <= 2032)) return true;
  return false;
}

function hash2(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

const PALETTES = {
  sandstone: { wall: '#cbb89a', trim: '#e8dcc4', plinth: '#8a7860', glass: '#24343c', metal: '#9aa3a8' },
  concrete: { wall: '#d4d7d4', trim: '#eef0ee', plinth: '#8b918e', glass: '#22343c', metal: '#a8b0b4' },
  creamBrick: { wall: '#e2d0b4', trim: '#f3ead8', plinth: '#a08a70', glass: '#2a3840', metal: '#9aa0a4' },
  bronzeGlass: { wall: '#6f7d76', trim: '#c8b89a', plinth: '#4a5550', glass: '#1c3036', metal: '#8d9690' },
  tealGlass: { wall: '#7b9aa0', trim: '#d4e0e2', plinth: '#4d6468', glass: '#1a323a', metal: '#9aabae' },
};

function paletteFor(building) {
  const model = building.model || 'block';
  const [east, south] = building.anchor || [0, 0];
  const t = hash2(east, south);
  if (GLASS_MODELS.has(model) || model === 'bio' || model === 'A8' || model === 'A9') {
    return t > 0.5 ? PALETTES.tealGlass : PALETTES.bronzeGlass;
  }
  if (model === 'museum' || model === 'clock' || model === 'health' || model === 'H40a') return PALETTES.concrete;
  if (BALCONY_MODELS.has(model) || /^R\d/.test(model) || model === 'U7' || model === 'U9') {
    return t > 0.45 ? PALETTES.creamBrick : PALETTES.sandstone;
  }
  if (model === 'chiang' || model === 'H11' || model === 'C41a' || model === 'wong' || model === 'inno') {
    return PALETTES.concrete;
  }
  if (t > 0.72) return PALETTES.sandstone;
  if (t > 0.42) return PALETTES.concrete;
  if (t > 0.18) return PALETTES.creamBrick;
  return PALETTES.sandstone;
}

function detailBuilding(THREE, building, ring, baseY, height, buckets) {
  const floors = Math.max(1, building.floors || Math.max(1, Math.round((building.h || 8) / 3.4)));
  const pitch = height / floors;
  const palette = paletteFor(building);
  const wallKey = palette.wall;
  const trimKey = palette.trim;
  const glassKey = palette.glass;
  const metalKey = palette.metal;
  const model = building.model || 'block';
  const glassTower = GLASS_MODELS.has(model);
  const useFins = FIN_MODELS.has(model) || glassTower || height > 14;
  const useBrise = !useFins || BALCONY_MODELS.has(model);
  const plinthH = Math.min(1.55, Math.max(0.72, pitch * 0.62));

  addBucket(buckets.wall, palette.plinth, extrudeRing(THREE, ring, plinthH + 0.08, baseY - 0.04));

  for (let e = 0; e < ring.length; e++) {
    const frame = edgeFrame(ring, e);
    if (frame.length < 1.35) continue;
    const sign = outwardSign(ring, frame);
    const nx = frame.nx * sign;
    const nz = frame.nz * sign;
    const mx = (frame.a[0] + frame.b[0]) * 0.5;
    const mz = (frame.a[1] + frame.b[1]) * 0.5;
    const bays = Math.max(1, Math.round(frame.length / (glassTower ? 1.55 : 1.78)));
    const bay = frame.length / bays;

    addBucket(buckets.glass, glassKey, boxAt(
      THREE, mx + nx * 0.07, baseY + plinthH * 0.58, mz + nz * 0.07,
      frame.length * 0.86, Math.max(0.7, plinthH * 0.62), 0.1, frame.yaw,
    ));

    for (let f = 0; f < floors; f++) {
      const y = baseY + Math.max(plinthH, f * pitch) + pitch * (f === 0 ? 0.58 : 0.52);
      const winH = Math.min(pitch * (glassTower ? 0.62 : 0.5), glassTower ? 1.45 : 1.22);
      for (let b = 0; b < bays; b++) {
        const t = (b + 0.5) / bays;
        const x = frame.a[0] + frame.dx * t + nx * 0.07;
        const z = frame.a[1] + frame.dz * t + nz * 0.07;
        const w = Math.min(bay * (glassTower ? 0.78 : 0.66), glassTower ? 1.35 : 1.22);
        addBucket(buckets.glass, glassKey, boxAt(THREE, x, y, z, w, winH, 0.09, frame.yaw));
        addBucket(buckets.metal, metalKey, boxAt(
          THREE, x + nx * 0.02, y, z + nz * 0.02, w + 0.06, winH + 0.06, 0.04, frame.yaw,
        ));
      }
      for (let b = 0; b <= bays; b++) {
        const t = b / bays;
        const x = frame.a[0] + frame.dx * t + nx * 0.09;
        const z = frame.a[1] + frame.dz * t + nz * 0.09;
        addBucket(buckets.metal, metalKey, boxAt(
          THREE, x, y, z, 0.055, winH + 0.08, 0.07, frame.yaw,
        ));
      }
      addBucket(buckets.trim, trimKey, boxAt(
        THREE, mx + nx * 0.1, baseY + (f + 1) * pitch - 0.05, mz + nz * 0.1,
        frame.length * 0.98, 0.09, 0.16, frame.yaw,
      ));
    }

    if (useFins && frame.length > 2.4) {
      const fins = Math.max(3, Math.round(frame.length / 1.65));
      for (let i = 0; i <= fins; i++) {
        const t = i / fins;
        const x = frame.a[0] + frame.dx * t + nx * 0.18;
        const z = frame.a[1] + frame.dz * t + nz * 0.18;
        addBucket(buckets.trim, trimKey, boxAt(
          THREE, x, baseY + plinthH + (height - plinthH) * 0.5, z,
          0.09, Math.max(1.2, height - plinthH - 0.2), 0.3, frame.yaw,
        ));
      }
    }
    if (useBrise && frame.length > 2.2) {
      for (let f = 1; f < floors; f++) {
        addBucket(buckets.trim, trimKey, boxAt(
          THREE, mx + nx * 0.26, baseY + f * pitch, mz + nz * 0.26,
          frame.length * 0.94, 0.08, 0.4, frame.yaw,
        ));
      }
    }
    if (SCREEN_MODELS.has(model) && frame.length > 2.4) {
      addBucket(buckets.trim, trimKey, boxAt(
        THREE, mx + nx * 0.14, baseY + height * 0.55, mz + nz * 0.14,
        frame.length * 0.9, height * 0.68, 0.06, frame.yaw,
      ));
    }
    if (BALCONY_MODELS.has(model)) {
      for (let f = 1; f < floors; f++) {
        addBucket(buckets.trim, trimKey, boxAt(
          THREE, mx + nx * 0.3, baseY + f * pitch, mz + nz * 0.3,
          frame.length * 0.9, 0.08, 0.46, frame.yaw,
        ));
      }
    }
  }

  const front = edgeFrame(ring, (building.front || 0) % ring.length);
  const sign = outwardSign(ring, front);
  const nx = front.nx * sign;
  const nz = front.nz * sign;
  const mx = (front.a[0] + front.b[0]) * 0.5;
  const mz = (front.a[1] + front.b[1]) * 0.5;
  const canopyW = Math.min(Math.max(front.length * 0.38, 2.2), 6.4);

  if (COLONNADE_MODELS.has(model)) {
    const cols = Math.max(3, Math.round(canopyW / 1.3));
    for (let i = 0; i < cols; i++) {
      const t = (i + 0.5) / cols - 0.5;
      const x = mx + front.tx * t * canopyW + nx * 0.7;
      const z = mz + front.tz * t * canopyW + nz * 0.7;
      addBucket(buckets.trim, trimKey, boxAt(THREE, x, baseY + 1.15, z, 0.18, 2.3, 0.18, front.yaw));
    }
    addBucket(buckets.trim, trimKey, boxAt(
      THREE, mx + nx * 0.7, baseY + 2.35, mz + nz * 0.7, canopyW, 0.16, 1.3, front.yaw,
    ));
  } else if (glassTower) {
    addBucket(buckets.glass, glassKey, boxAt(
      THREE, mx + nx * 0.18, baseY + 1.35, mz + nz * 0.18, canopyW, 2.5, 0.12, front.yaw,
    ));
    addBucket(buckets.trim, trimKey, boxAt(
      THREE, mx + nx * 0.85, baseY + 2.7, mz + nz * 0.85, canopyW + 0.6, 0.14, 1.5, front.yaw,
    ));
  } else {
    addBucket(buckets.trim, trimKey, boxAt(
      THREE, mx + nx * 0.7, baseY + 2.45, mz + nz * 0.7, canopyW, 0.12, 1.25, front.yaw,
    ));
    addBucket(buckets.glass, glassKey, boxAt(
      THREE, mx + nx * 0.1, baseY + 1.15, mz + nz * 0.1, Math.min(canopyW * 0.55, 2.4), 2.1, 0.1, front.yaw,
    ));
  }

  addBucket(buckets.trim, trimKey, extrudeRing(THREE, ring, 0.22, baseY + height - 0.02));
  addBucket(buckets.metal, metalKey, extrudeRing(THREE, ring, 0.08, baseY + height + 0.18));
  addBucket(buckets.wall, wallKey, extrudeRing(THREE, ring, 0.1, baseY + height * 0.18));

  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const [east, south] = building.anchor || [cx, cz];
  if ((building.h || 0) >= 12) {
    addBucket(buckets.trim, trimKey, boxAt(
      THREE,
      cx + (hash2(east, south) - 0.5) * 1.2,
      baseY + height + 0.78,
      cz + (hash2(south, east) - 0.5) * 1.2,
      1.7 + hash2(east, south) * 1.4,
      1.15 + hash2(south, east) * 0.55,
      1.35 + hash2(east + 4, south) * 0.9,
      hash2(east, south + 3) * Math.PI,
    ));
  }
  if ((building.h || 0) >= 16) {
    addBucket(buckets.metal, metalKey, boxAt(
      THREE,
      cx - 1.15,
      baseY + height + 0.42,
      cz + 0.95,
      1.25 + hash2(east, south + 2) * 0.6,
      0.52,
      0.95,
      hash2(south, east) * Math.PI,
    ));
  }
}

/**
 * Render every surveyed CUHK exterior.
 * @param {typeof import('three')} THREE
 * @param {(x:number,z:number)=>number} terrainHeightAt scene-space ground sampler
 * @param {Iterable<string>} excludeIds building ids already drawn as hero landmarks
 * @param {object} data optional packet; defaults to the imported JSON
 */
export function createHarbourCuhkExteriors(THREE, terrainHeightAt, excludeIds = [], data = harbourData) {
  const skip = new Set(excludeIds || []);
  const group = new THREE.Group();
  group.name = 'cuhk-harbour-exteriors';

  const buckets = {
    wall: new Map(),
    trim: new Map(),
    glass: new Map(),
    roof: new Map(),
    metal: new Map(),
  };
  let drawn = 0;
  let skipped = 0;

  for (const building of data.buildings || []) {
    if (!building.roof || building.roof.length < 3) continue;
    if (shouldSkip(building, skip)) {
      skipped += 1;
      continue;
    }
    const ring = building.roof;
    const [cx, cz] = building.anchorScene || [
      ring.reduce((s, p) => s + p[0], 0) / ring.length,
      ring.reduce((s, p) => s + p[1], 0) / ring.length,
    ];
    const ground = typeof terrainHeightAt === 'function' ? terrainHeightAt(cx, cz) : 0;
    const baseY = Number.isFinite(ground) ? ground : 0;
    const height = Math.max(1.6, (building.h || 8) * SCALE);
    const palette = paletteFor(building);
    const wallKey = palette.wall;
    const trimKey = palette.trim;

    addBucket(buckets.wall, wallKey, extrudeRing(THREE, ring, height + SKIRT, baseY - SKIRT));
    addBucket(buckets.roof, trimKey, extrudeRing(THREE, ring, 0.22, baseY + height - 0.04));
    detailBuilding(THREE, building, ring, baseY, height, buckets);
    drawn += 1;
  }

  const wallMat = (key) => new THREE.MeshStandardMaterial({
    color: hexColor(THREE, key),
    roughness: 0.7,
    metalness: 0.05,
  });
  const trimMat = (key) => new THREE.MeshStandardMaterial({
    color: hexColor(THREE, key, 0xefe6d6),
    roughness: 0.58,
    metalness: 0.08,
  });
  const glassMat = (key) => new THREE.MeshStandardMaterial({
    color: hexColor(THREE, key, 0x24343c),
    roughness: 0.22,
    metalness: 0.32,
  });
  const metalMat = (key) => new THREE.MeshStandardMaterial({
    color: hexColor(THREE, key, 0x9aa3a8),
    roughness: 0.38,
    metalness: 0.46,
  });

  flushBuckets(THREE, group, buckets.wall, wallMat, 'harbour-wall');
  flushBuckets(THREE, group, buckets.roof, trimMat, 'harbour-roof');
  flushBuckets(THREE, group, buckets.trim, trimMat, 'harbour-trim');
  flushBuckets(THREE, group, buckets.glass, glassMat, 'harbour-glass');
  flushBuckets(THREE, group, buckets.metal, metalMat, 'harbour-metal');

  group.userData.stats = { drawn, skipped, total: (data.buildings || []).length };
  group.userData.exclusions = HARBOUR_EXTERIOR_EXCLUSIONS;
  return group;
}

export function harbourIdsCoveredByExclusions(exclusions = []) {
  const ids = [];
  const lists = [
    ...(exclusions || []),
    ...SCIENCE_PARK_EXCLUSIONS,
    ...CYCLE_TRACK_EXCLUSIONS,
  ];
  for (const building of harbourData.buildings || []) {
    const [east, south] = building.anchor;
    if (inClearedCampusZone(east, south)) {
      ids.push(building.id);
      continue;
    }
    for (const item of lists) {
      if (exclusionItemHit(east, south, item)) {
        ids.push(building.id);
        break;
      }
    }
  }
  return ids;
}

export function harbourExclusionHit(east, south, ring) {
  if (inClearedCampusZone(east, south)) return true;
  if (ring && ring.some((p) => inClearedCampusZone(p[0], p[1]))) return true;
  for (const item of HARBOUR_EXTERIOR_EXCLUSIONS) {
    const box = item.surveyBox;
    if (box && east >= box[0] && east <= box[2] && south >= box[1] && south <= box[3]) return true;
    if (item.surveyRing && (pointInRing(east, south, item.surveyRing)
      || (ring && ring.some((p) => pointInRing(p[0], p[1], item.surveyRing))))) {
      return true;
    }
  }
  for (const item of [...SCIENCE_PARK_EXCLUSIONS, ...CYCLE_TRACK_EXCLUSIONS]) {
    if (exclusionItemHit(east, south, item)) return true;
    if (ring && ring.some((p) => exclusionItemHit(p[0], p[1], item))) return true;
  }
  return false;
}
