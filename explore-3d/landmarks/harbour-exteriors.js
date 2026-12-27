/**
 * Surveyed CUHK exteriors imported from harbour-dispatch.
 * Scene frame matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 */
import harbourData from '../data/cuhk-harbour-exteriors.json' with { type: 'json' };
import { surveyRingGround, writeFacadeBox } from './survey-building.js';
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
  const template = new THREE.BoxGeometry();
  let vertCount = 0;
  let indexCount = 0;
  for (const geo of geometries) {
    if (Array.isArray(geo)) {
      vertCount += template.attributes.position.count;
      indexCount += template.index.count;
      continue;
    }
    vertCount += geo.getAttribute('position').count;
    indexCount += geo.index ? geo.index.count : geo.getAttribute('position').count;
  }
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const indices = new Uint32Array(indexCount);
  let vOffset = 0;
  let iOffset = 0;
  for (const geo of geometries) {
    if (Array.isArray(geo)) {
      writeFacadeBox(template, geo, positions, normals, indices, vOffset, iOffset);
      vOffset += template.attributes.position.count;
      iOffset += template.index.count;
      continue;
    }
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

function extrudeRing(THREE, ring, depth, y, courts = []) {
  const shape = shapeFromSceneRing(THREE, ring);
  for (const court of courts) shape.holes.push(shapeFromSceneRing(THREE, court));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    steps: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y, 0);
  geo.computeVertexNormals();
  return geo;
}

// Buckets mix extruded roofs and walls with compact box descriptions.
// Expand the latter only once, in order, when merging each material.
function boxAt(x, y, z, w, h, d, yaw) {
  return [Math.max(0.04, w), Math.max(0.04, h), Math.max(0.04, d), yaw, x, y, z];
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
  // BoxGeometry width is local X. This yaw lays that width along the facade edge
  // so floor bands, windows and fins stay on the wall instead of projecting out.
  return { a, b, dx, dz, length, tx, tz, nx, nz, yaw: Math.atan2(-dz, dx) };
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

const LAKE_RING = [
  [463, 2120], [460, 2128], [449, 2123], [458, 2114], [470, 2100], [486, 2094],
  [536, 2095], [562, 2103], [586, 2120], [595, 2139], [581, 2165], [583, 2184],
  [575, 2207], [580, 2241], [580, 2257], [565, 2242], [561, 2179], [540, 2158],
  [506, 2146], [454, 2154], [436, 2138], [449, 2128], [461, 2135], [507, 2128],
  [509, 2112], [484, 2106], [465, 2116],
];
const STADIUM_RING = [
  [459.3, 2193.5], [461.1, 2246.0], [463.1, 2295.3], [471.3, 2318.4], [494.6, 2332.8],
  [519.9, 2332.0], [544.7, 2316.2], [550.5, 2293.5], [548.4, 2243.2], [545.9, 2183.5],
  [533.1, 2162.8], [501.6, 2151.4], [477.9, 2159.5], [461.7, 2181.4],
];
const MALL_RING = [[78, 1722], [248, 1722], [248, 1754], [78, 1754]];

function inLandmarkClearance(east, south) {
  if (pointInRing(east, south, LAKE_RING)) return true;
  if (pointInRing(east, south, STADIUM_RING)) return true;
  if (pointInRing(east, south, MALL_RING)) return true;
  if (Math.hypot(east - 516, south - 2178) <= 44) return true;
  if (Math.hypot(east - 504.9, south - 2242.8) <= 64) return true;
  if (Math.hypot(east - 191, south - 1738) <= 20) return true;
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
  if (inClearedCampusZone(east, south) || inLandmarkClearance(east, south)) return true;
  if ((building.roofSurvey || []).some((p) => inClearedCampusZone(p[0], p[1]) || inLandmarkClearance(p[0], p[1]))) return true;
  if ((building.roofSurvey || []).some((p) => p[0] >= 548 && p[0] <= 730 && p[1] >= 1808 && p[1] <= 2032)) return true;
  return false;
}

function hash2(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

const PALETTES = {
  yiaLimestone: { wall: '#e6e0d4', trim: '#d5dce0', plinth: '#8f8a80', glass: '#2c4654', metal: '#c5ced2', fin: '#d8d2c6', roof: '#cfc8ba' },
  engineeringPrecast: { wall: '#d4cbb8', trim: '#c3b7a4', plinth: '#8a7f6e', glass: '#243844', metal: '#9aa3a8', fin: '#b7ad9c', roof: '#b7b1a6' },
  mongPrecast: { wall: '#e4e0d6', trim: '#c8d0d4', plinth: '#7d868a', glass: '#2a4a5c', metal: '#b0b8bc', fin: '#d5dbe0', roof: '#c5ccd0' },
  biomedicalGlass: { wall: '#5d7680', trim: '#d5dee2', plinth: '#4a585e', glass: '#1a3844', metal: '#dce4e8', fin: '#eef3f5', roof: '#6d8088' },
  academicPrecast: { wall: '#d0c6b4', trim: '#c2b8a6', plinth: '#7d7466', glass: '#24343c', metal: '#9aa3a8', fin: '#bdb4a4', roof: '#b3aa9c' },
  medicalPrecast: { wall: '#ddd8cc', trim: '#c5ced0', plinth: '#747c7e', glass: '#243c46', metal: '#a8b0b4', fin: '#d0d6d8', roof: '#b8bebc' },
  hostelConcrete: { wall: '#d2c6b2', trim: '#efe6d4', plinth: '#7f7262', glass: '#24343c', metal: '#8f989c', fin: '#c4b8a4', roof: '#b7ad9e' },
  hostelTile: { wall: '#cbbba4', trim: '#eadfcb', plinth: '#7a6856', glass: '#25343c', metal: '#8d9698', fin: '#bbae98', roof: '#b0a492' },
  sandstone: { wall: '#d4c6ae', trim: '#e8dcc4', plinth: '#8a7860', glass: '#24343c', metal: '#9aa3a8', fin: '#cbb89a', roof: '#c4b8a2' },
  concrete: { wall: '#d5d8d6', trim: '#e6eae8', plinth: '#7e8684', glass: '#22343c', metal: '#a8b0b4', fin: '#c5c9c8', roof: '#b8bebc' },
  creamStone: { wall: '#e0d6c4', trim: '#f0e8d8', plinth: '#8f806c', glass: '#2a3840', metal: '#9aa0a4', fin: '#d4c8b4', roof: '#cfc4b0' },
};

const HOSTEL_MODELS = new Set([
  ...BALCONY_MODELS,
  'R3', 'R10', 'R11', 'R12', 'R13', 'R14', 'R15', 'R16', 'R17',
  'U7', 'U9', 'U11', 'C16', 'C17', 'C25', 'C34a', 'C34b',
  'H12', 'H15', 'H17', 'H17a', 'H20a', 'S1', 'S2', 'S3', 'S6', 'S7', 'S8',
  'lee', 'madam', 'ming', 'C24',
]);
const BIOMED_MODELS = new Set(['A8', 'A9', 'bio', 'E2', 'E3', 'E5', 'H23a', 'library', 'esther', 'medical', 'C3d']);
const ENGINEERING_MODELS = new Set(['ho', 'mong']);
const ACADEMIC_MODELS = new Set([
  'H11', 'H23', 'H40a', 'chiang', 'C41a', 'C5a', 'wong', 'inno', 'science',
  'H10.K', 'H10a', 'tin', 'shaw-science', 'architecture', 'mong-science',
]);

function familyFor(building) {
  const model = building.model || 'block';
  const name = `${building.name || ''} ${building.id || ''}`.toLowerCase();
  if (model === 'yasumoto' || name.includes('yasumoto')) return 'yia';
  if (ENGINEERING_MODELS.has(model) || name.includes('engineering')) return model === 'mong' ? 'mong' : 'engineering';
  if (BIOMED_MODELS.has(model) || GLASS_MODELS.has(model) || /biomedical|research laboratory|biotechnology/.test(name)) {
    return 'biomedical';
  }
  if (model === 'H11' || /medical science|health centre/.test(name)) return 'medical';
  if (ACADEMIC_MODELS.has(model) || FIN_MODELS.has(model)) return 'academic';
  if (HOSTEL_MODELS.has(model) || /^R\d/.test(model) || /hostel|residence|hall|quarters|lodge|house/.test(name)) {
    return 'hostel';
  }
  return 'campus';
}

function paletteFor(building) {
  const family = familyFor(building);
  const [east, south] = building.anchor || [0, 0];
  const t = hash2(east, south);
  if (family === 'yia') return PALETTES.yiaLimestone;
  if (family === 'engineering') return PALETTES.engineeringPrecast;
  if (family === 'mong') return PALETTES.mongPrecast;
  if (family === 'biomedical') return PALETTES.biomedicalGlass;
  if (family === 'medical') return PALETTES.medicalPrecast;
  if (family === 'academic') return PALETTES.academicPrecast;
  if (family === 'hostel') return t > 0.5 ? PALETTES.hostelTile : PALETTES.hostelConcrete;
  if (building.model === 'clock' || building.model === 'museum' || building.model === 'health') return PALETTES.concrete;
  if (t > 0.62) return PALETTES.sandstone;
  if (t > 0.28) return PALETTES.concrete;
  return PALETTES.creamStone;
}

// Harbour Dispatch A8, survey 168968. Keep the rotated light well
// through all roof layers as well as the occupied floors.
const BIOMEDICAL_COURT = [[-45, 844], [-32, 843], [-31, 851], [-44, 852]]
  .map(([e, s]) => surveyToScene(e, s));

function detailBuilding(THREE, building, ring, baseY, height, buckets, courts) {
  const floors = Math.max(1, building.floors || Math.max(1, Math.round((building.h || 8) / 3.4)));
  const pitch = height / floors;
  const palette = paletteFor(building);
  const family = familyFor(building);
  const wallKey = palette.wall;
  const trimKey = palette.trim;
  const glassKey = palette.glass;
  const metalKey = palette.metal;
  const finKey = palette.fin || palette.trim;
  const model = building.model || 'block';
  const glassTower = family === 'biomedical' || family === 'yia';
  const hostel = family === 'hostel';
  const engineering = family === 'engineering' || family === 'mong' || family === 'academic' || family === 'medical';
  const plinthH = Math.min(1.7, Math.max(0.78, pitch * 0.64));

  addBucket(buckets.wall, palette.plinth, extrudeRing(THREE, ring, plinthH + 0.1, baseY - 0.04, courts));

  for (const court of courts) {
    addBucket(buckets.wall, palette.plinth, extrudeRing(THREE, court, 0.12, baseY));
    for (let i = 0; i < court.length; i++) {
      const edge = edgeFrame(court, i);
      const inward = -outwardSign(court, edge);
      const x = (edge.a[0] + edge.b[0]) / 2;
      const z = (edge.a[1] + edge.b[1]) / 2;
      for (let f = 0; f < floors; f++) {
        addBucket(buckets.glass, glassKey, boxAt(
          x + edge.nx * inward * 0.06, baseY + pitch * (f + 0.5), z + edge.nz * inward * 0.06,
          edge.length - 0.28, pitch * 0.64, 0.08, edge.yaw,
        ));
      }
      // Keep the clerestory frame and planted strips on the solid side.
      const dx = -edge.nx * inward;
      const dz = -edge.nz * inward;
      addBucket(buckets.trim, trimKey, boxAt(
        x + dx * 0.09, baseY + height + 0.68, z + dz * 0.09, edge.length, 0.76, 0.18, edge.yaw,
      ));
      if (edge.length > 6) {
        addBucket(buckets.wall, '#608454', boxAt(
          x + dx * 0.82, baseY + height + 0.48, z + dz * 0.82, edge.length - 0.48, 0.34, 0.95, edge.yaw,
        ));
      }
    }
  }

  for (let e = 0; e < ring.length; e++) {
    const frame = edgeFrame(ring, e);
    if (frame.length < 1.35) continue;
    const sign = outwardSign(ring, frame);
    const nx = frame.nx * sign;
    const nz = frame.nz * sign;
    const mx = (frame.a[0] + frame.b[0]) * 0.5;
    const mz = (frame.a[1] + frame.b[1]) * 0.5;
    const bayPitch = glassTower ? 1.42 : hostel ? 1.86 : 1.7;
    const bays = Math.max(1, Math.round(frame.length / bayPitch));
    const bay = frame.length / bays;
    const glassOut = glassTower ? 0.05 : hostel ? 0.03 : 0.06;

    addBucket(buckets.glass, glassKey, boxAt(
      mx + nx * 0.06, baseY + plinthH * 0.56, mz + nz * 0.06,
      frame.length * 0.88, Math.max(0.78, plinthH * 0.64), 0.1, frame.yaw,
    ));
    addBucket(buckets.trim, trimKey, boxAt(
      mx + nx * 0.08, baseY + plinthH + 0.04, mz + nz * 0.08,
      frame.length * 0.98, 0.1, 0.14, frame.yaw,
    ));

    for (let f = 0; f < floors; f++) {
      const y = baseY + Math.max(plinthH, f * pitch) + pitch * (f === 0 ? 0.58 : 0.52);
      const winH = Math.min(pitch * (glassTower ? 0.78 : hostel ? 0.48 : 0.52), glassTower ? 1.85 : 1.18);
      for (let b = 0; b < bays; b++) {
        const t = (b + 0.5) / bays;
        const x = frame.a[0] + frame.dx * t + nx * glassOut;
        const z = frame.a[1] + frame.dz * t + nz * glassOut;
        const w = Math.min(bay * (glassTower ? 0.94 : hostel ? 0.62 : 0.68), glassTower ? 1.72 : 1.16);
        addBucket(buckets.glass, glassKey, boxAt(x, y, z, w, winH, 0.08, frame.yaw));
        addBucket(buckets.metal, metalKey, boxAt(
          x + nx * 0.015, y, z + nz * 0.015, w + 0.05, winH + 0.05, 0.035, frame.yaw,
        ));
        if (hostel && f > 0) {
          addBucket(buckets.trim, trimKey, boxAt(
            x + nx * 0.16, y - winH * 0.52, z + nz * 0.16, w + 0.18, 0.07, 0.28, frame.yaw,
          ));
        }
      }
      for (let b = 0; b <= bays; b++) {
        const t = b / bays;
        const x = frame.a[0] + frame.dx * t + nx * 0.08;
        const z = frame.a[1] + frame.dz * t + nz * 0.08;
        addBucket(buckets.metal, metalKey, boxAt(
          x, y, z, 0.05, winH + 0.07, 0.06, frame.yaw,
        ));
      }
      const bandH = engineering || glassTower ? 0.14 : 0.09;
      const bandD = engineering ? 0.2 : 0.15;
      addBucket(buckets.trim, trimKey, boxAt(
        mx + nx * 0.1, baseY + (f + 1) * pitch - 0.04, mz + nz * 0.1,
        frame.length * 0.985, bandH, bandD, frame.yaw,
      ));
    }

    if ((glassTower || family === 'yia') && frame.length > 2.2) {
      const spacing = family === 'yia' ? 0.92 : 1.28;
      const fins = Math.max(3, Math.round(frame.length / spacing));
      const finH = Math.max(1.2, height - plinthH - 0.28);
      const finY = baseY + plinthH + finH * 0.5;
      for (let i = 0; i <= fins; i++) {
        const t = i / fins;
        const x = frame.a[0] + frame.dx * t + nx * 0.12;
        const z = frame.a[1] + frame.dz * t + nz * 0.12;
        addBucket(buckets.metal, finKey, boxAt(
          x, finY, z, family === 'yia' ? 0.055 : 0.07, finH, family === 'yia' ? 0.16 : 0.18, frame.yaw,
        ));
      }
    }

    if (hostel && frame.length > 2.2) {
      for (let f = 1; f < floors; f++) {
        addBucket(buckets.trim, trimKey, boxAt(
          mx + nx * 0.18, baseY + f * pitch, mz + nz * 0.18,
          frame.length * 0.94, 0.08, 0.3, frame.yaw,
        ));
        addBucket(buckets.trim, palette.plinth, boxAt(
          mx + nx * 0.3, baseY + f * pitch + 0.26, mz + nz * 0.3,
          frame.length * 0.92, 0.4, 0.05, frame.yaw,
        ));
      }
    } else if (!glassTower && frame.length > 2.2) {
      for (let f = 1; f < floors; f++) {
        addBucket(buckets.trim, trimKey, boxAt(
          mx + nx * 0.2, baseY + f * pitch + pitch * 0.08, mz + nz * 0.2,
          frame.length * 0.94, 0.07, 0.28, frame.yaw,
        ));
      }
    }

    if (SCREEN_MODELS.has(model) && frame.length > 2.4) {
      addBucket(buckets.trim, trimKey, boxAt(
        mx + nx * 0.12, baseY + height * 0.55, mz + nz * 0.12,
        frame.length * 0.9, height * 0.62, 0.05, frame.yaw,
      ));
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
      addBucket(buckets.trim, trimKey, boxAt(x, baseY + 1.15, z, 0.18, 2.3, 0.18, front.yaw));
    }
    addBucket(buckets.trim, trimKey, boxAt(
      mx + nx * 0.7, baseY + 2.35, mz + nz * 0.7, canopyW, 0.16, 1.3, front.yaw,
    ));
  } else if (glassTower) {
    addBucket(buckets.glass, glassKey, boxAt(
      mx + nx * 0.16, baseY + 1.35, mz + nz * 0.16, canopyW, 2.5, 0.12, front.yaw,
    ));
    addBucket(buckets.metal, metalKey, boxAt(
      mx + nx * 0.82, baseY + 2.7, mz + nz * 0.82, canopyW + 0.6, 0.12, 1.45, front.yaw,
    ));
  } else {
    addBucket(buckets.trim, trimKey, boxAt(
      mx + nx * 0.68, baseY + 2.42, mz + nz * 0.68, canopyW, 0.12, 1.22, front.yaw,
    ));
    addBucket(buckets.glass, glassKey, boxAt(
      mx + nx * 0.1, baseY + 1.15, mz + nz * 0.1, Math.min(canopyW * 0.55, 2.4), 2.1, 0.1, front.yaw,
    ));
    addBucket(buckets.wall, palette.plinth, boxAt(
      mx + nx * 0.22, baseY + 0.18, mz + nz * 0.22, Math.min(canopyW * 0.7, 3.2), 0.28, 0.7, front.yaw,
    ));
  }

  addBucket(buckets.trim, trimKey, extrudeRing(THREE, ring, 0.26, baseY + height - 0.02, courts));
  addBucket(buckets.metal, metalKey, extrudeRing(THREE, ring, 0.1, baseY + height + 0.22, courts));
  addBucket(buckets.wall, palette.roof || trimKey, extrudeRing(THREE, ring, 0.08, baseY + height + 0.02, courts));

  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const [east, south] = building.anchor || [cx, cz];
  if ((building.h || 0) >= 12) {
    addBucket(buckets.wall, palette.roof || trimKey, boxAt(
      cx + (hash2(east, south) - 0.5) * 1.1,
      baseY + height + 0.82,
      cz + (hash2(south, east) - 0.5) * 1.1,
      2.1 + hash2(east, south) * 1.6,
      1.25 + hash2(south, east) * 0.5,
      1.55 + hash2(east + 4, south) * 0.8,
      hash2(east, south + 3) * Math.PI,
    ));
  }
  if ((building.h || 0) >= 16 || engineering) {
    addBucket(buckets.metal, metalKey, boxAt(
      cx - 1.2,
      baseY + height + 0.48,
      cz + 0.9,
      1.45 + hash2(east, south + 2) * 0.55,
      0.58,
      1.05,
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
    const courts = building.id === 'cuhk-lo-kwee-seong-integrated-biomedical-sciences-building'
      ? [BIOMEDICAL_COURT] : [];
    // Keep windows above the uphill edge and extend the wall beneath
    // the lowest return. A fixed depth left the medical teaching wing
    // suspended above the ground on its downhill side.
    const perimeter = building.roofSurvey || ring.map(([x, z]) => sceneToSurvey(x, z));
    const { minY, maxY: baseY } = surveyRingGround(terrainHeightAt || (() => 0), perimeter, 1);
    const skirt = baseY - minY + 0.7;
    const height = Math.max(1.6, (building.h || 8) * SCALE);
    const palette = paletteFor(building);
    const wallKey = palette.wall;
    const roofKey = palette.roof || palette.trim;

    addBucket(buckets.wall, wallKey, extrudeRing(THREE, ring, height + skirt, baseY - skirt, courts));
    addBucket(buckets.roof, roofKey, extrudeRing(THREE, ring, 0.22, baseY + height - 0.04, courts));
    detailBuilding(THREE, building, ring, baseY, height, buckets, courts);
    drawn += 1;
  }

  const wallMat = (key) => new THREE.MeshStandardMaterial({
    color: hexColor(THREE, key),
    roughness: key === PALETTES.biomedicalGlass.wall ? 0.26 : 0.74,
    metalness: key === PALETTES.biomedicalGlass.wall ? 0.32 : 0.04,
  });
  const trimMat = (key) => new THREE.MeshStandardMaterial({
    color: hexColor(THREE, key, 0xefe6d6),
    roughness: 0.6,
    metalness: 0.08,
  });
  const glassMat = (key) => new THREE.MeshStandardMaterial({
    color: hexColor(THREE, key, 0x2a4552),
    roughness: 0.16,
    metalness: 0.42,
  });
  const metalMat = (key) => new THREE.MeshStandardMaterial({
    color: hexColor(THREE, key, 0xb7c2c6),
    roughness: 0.34,
    metalness: 0.52,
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
