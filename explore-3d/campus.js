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

// Drawn Haddon-Cave apron is an ellipse in scene units (rx 51.4, rz 27.4).
// Converted with SCALE so the northwest / southeast curves stay inside the pad.
const HADDON_CAVE = {
  east: 652,
  south: 1906,
  rx: 53.2 / SCALE,
  rz: 29.2 / SCALE,
};
const HADDON_GRANDSTAND_BOX = [616, 1834, 726, 1878];
const HADDON_SPORTS_CENTRE_BOX = [658, 1806, 704, 1878];

const EAST_RAIL_SURVEY = [
  [-170, 684], [-85, 780], [85, 868], [408, 1077], [577, 1197], [675, 1270],
  [721, 1312], [768, 1367], [803, 1413], [838, 1475], [869, 1546], [890, 1620],
  [900, 1670], [906, 1727], [907, 1810], [903, 1849], [892, 1913], [877, 1962],
  [867, 1986], [842, 2031], [820, 2064], [794, 2094], [685, 2199], [643, 2243],
  [615, 2282], [590, 2332], [578, 2368], [568, 2415], [565, 2462], [566, 2493],
  [569, 2519], [578, 2561], [590, 2596], [605, 2629], [620, 2666], [628, 2685],
  [639, 2710], [664, 2770], [672, 2796], [682, 2844],
];
const TOLO_COASTAL = [
  [119, 821], [260, 914], [591, 1145], [708, 1235], [760, 1285], [809, 1339],
  [860, 1414], [900, 1496], [918, 1546], [931, 1597], [945, 1660], [951, 1707],
  [957, 1757], [959, 1797], [957, 1864], [954, 1899], [936, 1998], [934, 2004],
  [877, 2315], [861, 2399], [852, 2452], [846, 2476], [838, 2517], [837, 2524],
  [790, 2769], [786, 2787],
];
const TOLO_INLAND = [
  [109, 839], [340, 993], [580, 1162], [686, 1242], [721, 1273], [781, 1335],
  [824, 1392], [876, 1487], [903, 1564], [926, 1663], [929, 1689], [934, 1734],
  [935, 1809], [935, 1847], [934, 1886], [928, 1931], [926, 1942], [894, 2111],
  [882, 2177], [878, 2194], [868, 2260], [850, 2365], [770, 2780],
];
const TOLO_HIGHWAY_SURVEY = TOLO_COASTAL.map((p, i) => {
  const q = TOLO_INLAND[Math.min(i, TOLO_INLAND.length - 1)];
  return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
});

const LANDMARK_FOOTPRINTS = [
  { name: 'University Mall lawn', ring: [[96, 1722], [248, 1722], [248, 1754], [96, 1754]] },
  { name: 'University Mall reflecting pool', ring: [[150, 1732], [202, 1732], [202, 1745], [150, 1745]] },
  { name: 'Gate of Wisdom', ring: [[78, 1726], [112, 1726], [112, 1754], [78, 1754]] },
  { name: 'Lions Pavilion', ring: [[488, 2112], [506, 2112], [506, 2130], [488, 2130]] },
  { name: 'Arched Bridge', ring: [[464, 2132], [486, 2132], [486, 2152], [464, 2152]] },
  { name: 'Crooked Bridge', ring: [[556, 2140], [588, 2140], [588, 2164], [556, 2164]] },
  { name: 'Pavilion of Harmony', ring: [[546, 1500], [582, 1500], [582, 1536], [546, 1536]] },
  { name: 'University Station platforms', ring: [[548, 2368], [612, 2368], [612, 2478], [548, 2478]] },
  { name: 'University Station bus terminus', ring: [[578, 2412], [640, 2412], [640, 2476], [578, 2476]] },
  { name: 'Cheng Yu Tung Building', ring: [[612, 2496], [670, 2496], [670, 2574], [612, 2574]] },
  { name: 'Hyatt Regency Sha Tin', ring: [[655.5, 2554.2], [725.1, 2554.2], [725.1, 2652.3], [655.5, 2652.3]] },
  { name: 'CUHK Medical Centre', ring: [[637.1, 2354.6], [769.3, 2354.6], [769.3, 2451.9], [637.1, 2451.9]] },
  { name: 'Golden Egg plaza', ring: [[638, 918], [742, 918], [742, 1018], [638, 1018]] },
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

function exclusionHit(east, south, ring, item, buildingIndex) {
  if (!item) return false;
  if (buildingIndex != null) {
    if (Array.isArray(item.osmIds) && item.osmIds.includes(buildingIndex)) return true;
    if (Array.isArray(item.buildingIds) && item.buildingIds.includes(buildingIndex)) return true;
  }
  if (item.surveyBox && inSurveyBox(east, south, item.surveyBox, 2.4)) return true;
  const surveyRing = item.ring || item.surveyRing;
  if (surveyRing && (pointInRing(east, south, surveyRing) || (ring && ring.some((p) => pointInRing(p[0], p[1], surveyRing))))) {
    return true;
  }
  if (item.radius) {
    const centre = item.anchor || (surveyRing ? ringCentroid(surveyRing) : null);
    if (centre) {
      if (Math.hypot(east - centre[0], south - centre[1]) <= item.radius + 1.2) return true;
      if (ring && ring.some((p) => Math.hypot(p[0] - centre[0], p[1] - centre[1]) <= item.radius)) return true;
    }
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

const LANDMARK_CLEARANCE = [
  { name: 'New Asia Water Tower', east: 427.0, south: 1604.5, radius: 16 },
  { name: 'United College Water Tower', east: 77.5, south: 1591.5, radius: 16 },
  { name: 'Pavilion of Harmony', east: 564.0, south: 1518.0, radius: 22 },
  { name: 'University Mall', east: 191.0, south: 1738.0, radius: 18 },
  { name: 'Gate of Wisdom', east: 91.0, south: 1740.0, radius: 16 },
  { name: 'Lake Ad Excellentiam', east: 516.0, south: 2178.0, radius: 42 },
  { name: 'Lingnan Stadium', east: 504.9, south: 2242.8, radius: 62 },
  { name: 'Hyatt Regency Sha Tin', east: 690.3, south: 2603.2, radius: 54 },
  { name: 'CUHK Medical Centre', east: 703.2, south: 2403.2, radius: 64 },
  { name: 'Golden Egg', east: 686.0, south: 966.0, radius: 32 },
];

function inHaddonEllipse(east, south, pad = 0) {
  const dx = (east - HADDON_CAVE.east) / (HADDON_CAVE.rx + pad);
  const dz = (south - HADDON_CAVE.south) / (HADDON_CAVE.rz + pad);
  return dx * dx + dz * dz <= 1;
}

function ringHitsEllipse(ring, pad = 0) {
  if (!ring || ring.length < 3) return false;
  const [east, south] = ringCentroid(ring);
  if (inHaddonEllipse(east, south, pad)) return true;
  if (ring.some((p) => inHaddonEllipse(p[0], p[1], pad))) return true;
  if (pointInRing(HADDON_CAVE.east, HADDON_CAVE.south, ring)) return true;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    for (const t of [0.25, 0.5, 0.75]) {
      if (inHaddonEllipse(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, pad)) return true;
    }
  }
  return false;
}

function ringHitsSurveyBox(ring, box, pad = 1.2) {
  if (!ring || ring.length < 3) return false;
  const [east, south] = ringCentroid(ring);
  if (inSurveyBox(east, south, box, pad)) return true;
  if (ring.some((p) => inSurveyBox(p[0], p[1], box, pad))) return true;
  const [e0, s0, e1, s1] = box;
  const corners = [[e0, s0], [e1, s0], [e1, s1], [e0, s1]];
  return corners.some((p) => pointInRing(p[0], p[1], ring));
}

function ringHitsFootprint(ring, footprint, pad = 1.4) {
  if (!ring || ring.length < 3) return false;
  const [east, south] = ringCentroid(ring);
  if (pointInRing(east, south, footprint) || distToRing(east, south, footprint) < pad) return true;
  if (ring.some((p) => pointInRing(p[0], p[1], footprint) || distToRing(p[0], p[1], footprint) < pad)) return true;
  return footprint.some((p) => pointInRing(p[0], p[1], ring));
}

function ringHitsCorridor(ring, line, halfWidth) {
  if (!ring || ring.length < 3) return false;
  const [east, south] = ringCentroid(ring);
  if (distToPolyline(east, south, line) <= halfWidth) return true;
  if (ring.some((p) => distToPolyline(p[0], p[1], line) <= halfWidth)) return true;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    for (const t of [0.25, 0.5, 0.75]) {
      if (distToPolyline(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, line) <= halfWidth) return true;
    }
  }
  return false;
}

function haddonCaveHit(east, south, ring) {
  if (inHaddonEllipse(east, south, 1.6)) return true;
  if (inSurveyBox(east, south, HADDON_GRANDSTAND_BOX, 1.6)) return true;
  if (inSurveyBox(east, south, HADDON_SPORTS_CENTRE_BOX, 1.6)) return true;
  if (!ring) return false;
  if (ringHitsEllipse(ring, 1.2)) return true;
  if (ringHitsSurveyBox(ring, HADDON_GRANDSTAND_BOX, 1.2)) return true;
  if (ringHitsSurveyBox(ring, HADDON_SPORTS_CENTRE_BOX, 1.2)) return true;
  return false;
}

function landmarkClearanceHit(east, south, ring) {
  for (const pad of LANDMARK_CLEARANCE) {
    if (Math.hypot(east - pad.east, south - pad.south) <= pad.radius) return true;
    if (ring && ring.some((p) => Math.hypot(p[0] - pad.east, p[1] - pad.south) <= pad.radius * 0.82)) return true;
    if (ring && distToRing(pad.east, pad.south, ring) <= pad.radius * 0.72) return true;
  }
  for (const item of LANDMARK_FOOTPRINTS) {
    if (pointInRing(east, south, item.ring) || distToRing(east, south, item.ring) < 1.6) return true;
    if (ring && ringHitsFootprint(ring, item.ring, 1.2)) return true;
  }
  return false;
}

function pointInCampusClearance(east, south, ring, buildingIndex) {
  if (typeof inScienceParkFootprint === 'function' && inScienceParkFootprint(east, south, 8)) return true;
  if (ring && ring.some((p) => typeof inScienceParkFootprint === 'function' && inScienceParkFootprint(p[0], p[1], 4))) return true;
  if (typeof pointOnCycleTrack === 'function' && pointOnCycleTrack(east, south, 4)) return true;
  if (ring && ring.some((p) => typeof pointOnCycleTrack === 'function' && pointOnCycleTrack(p[0], p[1], 4))) return true;
  if (pointInRing(east, south, STADIUM_RING) || distToRing(east, south, STADIUM_RING) < 10) return true;
  if (ring && (ringHitsFootprint(ring, STADIUM_RING, 8) || ring.some((p) => distToRing(p[0], p[1], STADIUM_RING) < 8))) return true;
  if (haddonCaveHit(east, south, ring)) return true;
  if (east > 455 && east < 560 && south > 2175 && south < 2340) return true;
  if (ring && ring.some((p) => p[0] > 455 && p[0] < 560 && p[1] > 2175 && p[1] < 2340)) return true;
  if (distToPolyline(east, south, EAST_RAIL_SURVEY) <= 7.4) return true;
  if (ring && ringHitsCorridor(ring, EAST_RAIL_SURVEY, 6.8)) return true;
  if (distToPolyline(east, south, TOLO_HIGHWAY_SURVEY) <= 18) return true;
  if (ring && ringHitsCorridor(ring, TOLO_HIGHWAY_SURVEY, 16.5)) return true;
  if (landmarkClearanceHit(east, south, ring)) return true;
  for (const list of zoneExclusionLists()) {
    for (const item of list || []) {
      if (exclusionHit(east, south, ring, item, buildingIndex)) return true;
    }
  }
  return false;
}

function scenePointInHaddonApron(x, z, pad = 0.6) {
  const [east, south] = sceneToSurvey(x, z);
  return inHaddonEllipse(east, south, pad);
}

function objectOverlapsHaddonApron(obj) {
  let hit = false;
  obj.updateWorldMatrix(true, true);
  obj.traverse((child) => {
    if (hit || !child.isMesh || !child.geometry) return;
    const pos = child.geometry.getAttribute('position');
    if (!pos) return;
    const step = Math.max(1, Math.floor(pos.count / 240));
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i);
      child.localToWorld(v);
      if (v.y < 0.4) continue;
      if (scenePointInHaddonApron(v.x, v.z, 0.8)) {
        hit = true;
        return;
      }
    }
  });
  return hit;
}

function clearHaddonCaveSceneIntrusions(campusGroup) {
  const scene = campusGroup && campusGroup.parent;
  if (!scene) return false;
  const shho = scene.getObjectByName('sh-ho-college');
  if (!shho) return false;
  if (!shho.userData.w7aHaddonCleared) {
    for (const child of shho.children) {
      if (!objectOverlapsHaddonApron(child)) continue;
      let guard = 0;
      while (objectOverlapsHaddonApron(child) && guard < 48) {
        child.position.x -= 0.85;
        child.updateWorldMatrix(true, true);
        guard += 1;
      }
    }
    shho.userData.w7aHaddonCleared = true;
  }
  const shaw = scene.getObjectByName('cuhk-shaw-west-landmarks');
  if (shaw) {
    shaw.traverse((obj) => {
      if (!obj.isMesh || obj.userData.w7aHaddonTreeHidden) return;
      const parentName = obj.parent && obj.parent.name;
      if (parentName && parentName !== 'cuhk-shaw-west-landmarks') return;
      const geo = obj.geometry;
      if (!geo || (geo.type !== 'CylinderGeometry' && geo.type !== 'IcosahedronGeometry')) return;
      const wp = new THREE.Vector3();
      obj.getWorldPosition(wp);
      if (scenePointInHaddonApron(wp.x, wp.z, 1.4)) {
        obj.visible = false;
        obj.userData.w7aHaddonTreeHidden = true;
      }
    });
  }
  return true;
}

function scheduleHaddonCaveSceneClearance(campusGroup) {
  let tries = 0;
  const tick = () => {
    tries += 1;
    const done = clearHaddonCaveSceneIntrusions(campusGroup);
    if (!done && tries < 120) requestAnimationFrame(tick);
    else if (done && tries < 8) requestAnimationFrame(tick);
  };
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(tick);
  setTimeout(() => clearHaddonCaveSceneIntrusions(campusGroup), 240);
  setTimeout(() => clearHaddonCaveSceneIntrusions(campusGroup), 900);
  setTimeout(() => clearHaddonCaveSceneIntrusions(campusGroup), 1800);
}

function buildingExcluded(ring, buildingIndex, lakeRing) {
  const [east, south] = ringCentroid(ring);
  if (pointInExclusion(east, south, 2.2)) return true;
  if (lakeRing && (pointInRing(east, south, lakeRing) || distToRing(east, south, lakeRing) < 10)) return true;
  if (lakeRing && ring.some((p) => pointInRing(p[0], p[1], lakeRing) || distToRing(p[0], p[1], lakeRing) < 6)) return true;
  for (const item of CENTRAL_UPPER_EXCLUSIONS) {
    if (exclusionHit(east, south, ring, item, buildingIndex)) return true;
    if (pointInRing(east, south, item.ring)) return true;
    if (ring.some((p) => pointInRing(p[0], p[1], item.ring))) return true;
  }
  for (const item of LOWER_CAMPUS_EXCLUSIONS) {
    if (exclusionHit(east, south, ring, item, buildingIndex)) return true;
    if (inSurveyBox(east, south, item.surveyBox, 2.2)) return true;
    if (item.surveyRing && (pointInRing(east, south, item.surveyRing) || ring.some((p) => pointInRing(p[0], p[1], item.surveyRing)))) {
      return true;
    }
  }
  for (const item of [...CHUNG_CHI_ACADEMIC_EXCLUSIONS, ...NA_UC_EXCLUSIONS, ...SHAW_WEST_EXCLUSIONS]) {
    if (exclusionHit(east, south, ring, item, buildingIndex)) return true;
  }
  if (harbourExclusionHit(east, south, ring)) return true;
  if (typeof scienceParkBuildingExcluded === 'function' && scienceParkBuildingExcluded(ring)) return true;
  if (pointInCampusClearance(east, south, ring, buildingIndex)) return true;
  return false;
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
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

const FACADE_PALETTES = {
  sandstone: {
    wall: '#d8c09a',
    wallShade: '#c9ae86',
    slab: '#b08962',
    frame: '#8d7356',
    glass: '#1d3340',
    glassHi: '#3d6274',
    sill: '#efe4cc',
    plinth: 0x6f5b45,
    roof: 0xcbb89a,
    parapet: 0xe7dcc6,
    penthouse: 0x9aa3a8,
  },
  cream: {
    wall: '#eadcc4',
    wallShade: '#dcccb0',
    slab: '#c4b089',
    frame: '#9a8a70',
    glass: '#1c303a',
    glassHi: '#3a5c6c',
    sill: '#f4ecdc',
    plinth: 0x8a7860,
    roof: 0xd9cbb4,
    parapet: 0xf0e6d4,
    penthouse: 0xa8b0b4,
  },
  precast: {
    wall: '#d5d8d6',
    wallShade: '#c5c9c8',
    slab: '#9aa19f',
    frame: '#6f7778',
    glass: '#1a2c34',
    glassHi: '#355868',
    sill: '#eef1f0',
    plinth: 0x6d7472,
    roof: 0xc5ccce,
    parapet: 0xe4e8ea,
    penthouse: 0x8d959c,
  },
  ochre: {
    wall: '#d7b08a',
    wallShade: '#c89a72',
    slab: '#a86a48',
    frame: '#8a5438',
    glass: '#1d3038',
    glassHi: '#3d5c68',
    sill: '#f0dcc4',
    plinth: 0x7a4e38,
    roof: 0xc98462,
    parapet: 0xe8c8ae,
    penthouse: 0x9aa0a4,
  },
};

function paintStoreyFacade(ctx, size, palette) {
  ctx.fillStyle = palette.wall;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 700; i++) {
    const x = hash2(i, 2.7) * size;
    const y = hash2(i, 8.1) * size;
    const a = 0.03 + hash2(i, 4.4) * 0.05;
    ctx.fillStyle = hash2(i, 1.3) > 0.5 ? `rgba(255,255,255,${a})` : `rgba(48,40,32,${a})`;
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.fillStyle = palette.slab;
  ctx.fillRect(0, size - 54, size, 54);
  ctx.fillStyle = palette.wallShade;
  ctx.fillRect(0, 0, size, 28);
  const cols = 4;
  const cw = size / cols;
  for (let c = 0; c < cols; c++) {
    const x = c * cw + cw * 0.16;
    const y = 78;
    const w = cw * 0.68;
    const h = 268;
    ctx.fillStyle = palette.frame;
    ctx.fillRect(x - 8, y - 8, w + 16, h + 22);
    ctx.fillStyle = palette.glass;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = palette.glassHi;
    ctx.fillRect(x + 6, y + 6, w * 0.42, h - 12);
    ctx.fillStyle = 'rgba(214,232,240,0.28)';
    ctx.fillRect(x + 8, y + 8, w * 0.22, h - 16);
    ctx.fillStyle = palette.frame;
    ctx.fillRect(x + w * 0.5 - 3, y, 6, h);
    ctx.fillRect(x, y + h * 0.48, w, 5);
    ctx.fillStyle = palette.sill;
    ctx.fillRect(x - 10, y + h + 4, w + 20, 16);
    ctx.fillStyle = palette.frame;
    ctx.fillRect(c * cw + cw * 0.5 - 4, 28, 8, size - 82);
  }
}

function makeFacadeTextures() {
  const textures = {};
  for (const [kind, palette] of Object.entries(FACADE_PALETTES)) {
    textures[kind] = makeCanvasTexture((ctx, size) => paintStoreyFacade(ctx, size, palette));
  }
  return textures;
}

function buildingSeed(index, east, south, name) {
  const label = String(name || '');
  let n = (index + 1) * 19.17 + east * 0.13 + south * 0.07;
  for (let i = 0; i < label.length; i++) n += label.charCodeAt(i) * (i + 3);
  return hash2(n, east + south + index);
}

function facadeKind(index, height, east, south, name) {
  const t = buildingSeed(index, east, south, name);
  if (height >= 34 && t > 0.62) return 'precast';
  if (t > 0.74) return 'ochre';
  if (t > 0.48) return 'sandstone';
  if (t > 0.22) return 'cream';
  return 'precast';
}

function buildingStyle(index, height, east, south, name) {
  const kind = facadeKind(index, height, east, south, name);
  const palette = FACADE_PALETTES[kind];
  return { kind, palette, accent: height >= 18 };
}

function ringScenePoints(ring) {
  return ring.map((p) => surveyToScene(p[0], p[1]));
}

function ringSignedAreaXZ(sceneRing) {
  let area = 0;
  for (let i = 0; i < sceneRing.length; i++) {
    const p = sceneRing[i];
    const q = sceneRing[(i + 1) % sceneRing.length];
    area += p[0] * q[1] - q[0] * p[1];
  }
  return area;
}

function makeFacadeOverlayGeometry(sceneRing, height, baseY, bayW, storeyH, plinthH) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const ccw = ringSignedAreaXZ(sceneRing) > 0;
  let along = 0;
  const y0 = baseY + plinthH * 0.08;
  const y1 = baseY + height - 0.04;
  const v0 = 0.04;
  const v1 = Math.max(1, (height - plinthH) / storeyH);
  for (let i = 0; i < sceneRing.length; i++) {
    const a = sceneRing[i];
    const b = sceneRing[(i + 1) % sceneRing.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.12) {
      along += len;
      continue;
    }
    let nx = dz / len;
    let nz = -dx / len;
    if (!ccw) {
      nx = -nx;
      nz = -nz;
    }
    const ox = nx * 0.035;
    const oz = nz * 0.035;
    const u0 = along / bayW;
    const u1 = (along + len) / bayW;
    const base = positions.length / 3;
    positions.push(
      a[0] + ox, y0, a[1] + oz,
      b[0] + ox, y0, b[1] + oz,
      b[0] + ox, y1, b[1] + oz,
      a[0] + ox, y1, a[1] + oz,
    );
    for (let k = 0; k < 4; k++) normals.push(nx, 0, nz);
    uvs.push(u0, v0, u1, v0, u1, v1, u0, v1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    along += len;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function makeFloorWindowBands(sceneRing, floors, height, baseY, plinthH, storeyH) {
  const glass = [];
  const frames = [];
  const ccw = ringSignedAreaXZ(sceneRing) > 0;
  for (let i = 0; i < sceneRing.length; i++) {
    const a = sceneRing[i];
    const b = sceneRing[(i + 1) % sceneRing.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 1.15) continue;
    let nx = dz / len;
    let nz = -dx / len;
    if (!ccw) {
      nx = -nx;
      nz = -nz;
    }
    const yaw = Math.atan2(dx, dz);
    const mx = (a[0] + b[0]) * 0.5 + nx * 0.06;
    const mz = (a[1] + b[1]) * 0.5 + nz * 0.06;
    const bays = Math.max(1, Math.round(len / 1.85));
    const bay = len / bays;
    for (let f = 0; f < floors; f++) {
      const y = baseY + Math.max(plinthH, f * storeyH) + storeyH * 0.52;
      if (y > baseY + height - 0.28) continue;
      const winH = Math.min(storeyH * 0.52, 1.18);
      for (let bayIndex = 0; bayIndex < bays; bayIndex++) {
        const t = (bayIndex + 0.5) / bays;
        const x = a[0] + dx * t + nx * 0.07;
        const z = a[1] + dz * t + nz * 0.07;
        const w = Math.min(bay * 0.62, 1.18);
        const pane = new THREE.BoxGeometry(0.08, winH, w);
        pane.rotateY(yaw);
        pane.translate(x, y, z);
        glass.push(pane);
        const frame = new THREE.BoxGeometry(0.04, winH + 0.08, w + 0.08);
        frame.rotateY(yaw);
        frame.translate(x + nx * 0.01, y, z + nz * 0.01);
        frames.push(frame);
      }
      const band = new THREE.BoxGeometry(0.12, 0.07, len * 0.96);
      band.rotateY(yaw);
      band.translate(mx, baseY + (f + 1) * storeyH - 0.04, mz);
      frames.push(band);
    }
  }
  return { glass, frames };
}

function claimArticulatedOsmFacades(group) {
  const hideExact = new Set([
    'campus-roofs',
    'campus-parapets',
    'campus-penthouses',
    'campus-concrete-roofs',
    'campus-concrete-parapets',
    'campus-mechanical-penthouses',
    'campus-rooftop-hvac',
    'campus-service-cores',
  ]);
  const hidePrefix = ['campus-buildings-', 'campus-facade-'];
  const claim = () => {
    group.traverse((obj) => {
      if (!obj.name) return;
      if (hideExact.has(obj.name) || hidePrefix.some((p) => obj.name.startsWith(p))) {
        obj.visible = false;
      }
      if (obj.name.startsWith('osm-articulated-')) obj.visible = true;
    });
  };
  queueMicrotask(claim);
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      claim();
      requestAnimationFrame(claim);
    });
  }
  setTimeout(claim, 40);
  setTimeout(claim, 240);
  setTimeout(claim, 800);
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
  const mat = new THREE.MeshStandardMaterial({
    color: 0x9aa3a8,
    roughness: 0.42,
    metalness: 0.38,
  });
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
  mesh.name = 'osm-articulated-penthouses';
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
  const overlayBuckets = new Map();
  const plinthBuckets = new Map();
  const roofBuckets = new Map();
  const parapetBuckets = new Map();
  const glassGeos = [];
  const frameGeos = [];
  const penthouses = [];
  const lakeRing = data.lake && data.lake[0];
  let kept = 0;
  let skipped = 0;
  (data.buildings || []).forEach((b, index) => {
    if (!b.r || b.r.length < 3) return;
    if (buildingExcluded(b.r, index, lakeRing)) {
      skipped += 1;
      return;
    }
    kept += 1;
    const height = Math.max(3.2, b.h * SCALE);
    const e = b.r.reduce((s, p) => s + p[0], 0) / b.r.length;
    const s = b.r.reduce((s0, p) => s0 + p[1], 0) / b.r.length;
    const y = sampler.sceneHeight(e, s, flatten);
    const style = buildingStyle(index, b.h, e, s, b.n || b.name);
    const floors = Math.max(1, Math.round(b.h / 3.35));
    const storeyH = height / floors;
    const plinthH = Math.min(storeyH * 0.92, Math.max(0.72, storeyH * 0.78));
    const sceneRing = ringScenePoints(b.r);
    const bayW = 1.85;

    const wallGeo = new THREE.ExtrudeGeometry(shapeFromRing(b.r), { depth: height, bevelEnabled: false });
    wallGeo.rotateX(-Math.PI / 2);
    wallGeo.translate(0, y, 0);
    if (!wallBuckets.has(style.kind)) wallBuckets.set(style.kind, []);
    wallBuckets.get(style.kind).push(wallGeo);

    const overlayGeo = makeFacadeOverlayGeometry(sceneRing, height, y, bayW, storeyH, plinthH);
    if (!overlayBuckets.has(style.kind)) overlayBuckets.set(style.kind, []);
    overlayBuckets.get(style.kind).push(overlayGeo);

    const windows = makeFloorWindowBands(sceneRing, floors, height, y, plinthH, storeyH);
    glassGeos.push(...windows.glass);
    frameGeos.push(...windows.frames);

    const plinthGeo = new THREE.ExtrudeGeometry(shapeFromRing(scaleRing(b.r, 1.035)), {
      depth: plinthH,
      bevelEnabled: false,
    });
    plinthGeo.rotateX(-Math.PI / 2);
    plinthGeo.translate(0, y - 0.02, 0);
    if (!plinthBuckets.has(style.palette.plinth)) plinthBuckets.set(style.palette.plinth, []);
    plinthBuckets.get(style.palette.plinth).push(plinthGeo);

    const capH = style.accent ? 0.38 : 0.28;
    const capGeo = new THREE.ExtrudeGeometry(shapeFromRing(scaleRing(b.r, 1.015)), { depth: capH, bevelEnabled: false });
    capGeo.rotateX(-Math.PI / 2);
    capGeo.translate(0, y + height - 0.02, 0);
    if (!roofBuckets.has(style.palette.roof)) roofBuckets.set(style.palette.roof, []);
    roofBuckets.get(style.palette.roof).push(capGeo);

    const parapetGeo = new THREE.ExtrudeGeometry(shapeFromRing(scaleRing(b.r, 1.06)), { depth: 0.2, bevelEnabled: false });
    parapetGeo.rotateX(-Math.PI / 2);
    parapetGeo.translate(0, y + height + capH - 0.06, 0);
    if (!parapetBuckets.has(style.palette.parapet)) parapetBuckets.set(style.palette.parapet, []);
    parapetBuckets.get(style.palette.parapet).push(parapetGeo);

    if (b.h >= 16) {
      const [x, z] = surveyToScene(e, s);
      penthouses.push({
        x: x + (buildingSeed(index, e, s) - 0.5) * 1.3,
        y: y + height + capH + 0.78,
        z: z + (buildingSeed(index + 3, s, e) - 0.5) * 1.3,
        w: 2.1 + buildingSeed(index, e, s) * 1.7,
        h: 1.15 + buildingSeed(index, s, e) * 0.7,
        d: 1.8 + buildingSeed(index, e + 9, s) * 1.3,
        yaw: buildingSeed(index, e, s + 4) * Math.PI,
      });
    }
  });

  const coreMats = {};
  const facadeMats = {};
  for (const [kind, palette] of Object.entries(FACADE_PALETTES)) {
    coreMats[kind] = new THREE.MeshStandardMaterial({
      color: new THREE.Color(palette.wall),
      roughness: 0.74,
      metalness: 0.03,
    });
    facadeMats[kind] = new THREE.MeshStandardMaterial({
      map: textures[kind],
      color: 0xffffff,
      roughness: 0.64,
      metalness: 0.04,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  }
  for (const [kind, geos] of wallBuckets) {
    const mesh = new THREE.Mesh(mergeGeometries(geos), coreMats[kind] || coreMats.cream);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'osm-articulated-walls-' + kind;
    group.add(mesh);
  }
  for (const [kind, geos] of overlayBuckets) {
    const mesh = new THREE.Mesh(mergeGeometries(geos), facadeMats[kind] || facadeMats.cream);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.name = 'osm-articulated-facade-' + kind;
    group.add(mesh);
  }
  if (glassGeos.length) {
    const glass = new THREE.Mesh(
      mergeGeometries(glassGeos),
      new THREE.MeshStandardMaterial({ color: 0x1c3340, roughness: 0.22, metalness: 0.34 })
    );
    glass.castShadow = false;
    glass.receiveShadow = true;
    glass.name = 'osm-articulated-windows';
    group.add(glass);
  }
  if (frameGeos.length) {
    const frames = new THREE.Mesh(
      mergeGeometries(frameGeos),
      new THREE.MeshStandardMaterial({ color: 0xd8d0c2, roughness: 0.48, metalness: 0.16 })
    );
    frames.castShadow = false;
    frames.receiveShadow = true;
    frames.name = 'osm-articulated-mullions';
    group.add(frames);
  }
  for (const [color, geos] of plinthBuckets) {
    const mesh = new THREE.Mesh(
      mergeGeometries(geos),
      new THREE.MeshStandardMaterial({ color, roughness: 0.86, metalness: 0.04 })
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'osm-articulated-plinths';
    group.add(mesh);
  }
  for (const [color, geos] of roofBuckets) {
    const mesh = new THREE.Mesh(
      mergeGeometries(geos),
      new THREE.MeshStandardMaterial({ color, roughness: 0.78 })
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'osm-articulated-roofs';
    group.add(mesh);
  }
  for (const [color, geos] of parapetBuckets) {
    const mesh = new THREE.Mesh(
      mergeGeometries(geos),
      new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.08 })
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'osm-articulated-parapets';
    group.add(mesh);
  }
  addPenthouses(group, penthouses);
  addTrees(group, data, sampler, flatten);
  claimArticulatedOsmFacades(group);
  scheduleHaddonCaveSceneClearance(group);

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
