import { innoPortBank, innoPortY, INNOPORT_KERB } from './landmarks/innoport-grade.js';
import { universityRailBank } from './landmarks/university-grade.js';
import { lakeTerrain, shore as lakeBoundary, lakeHeight, WATER } from './landmarks/lake-site.js';
/**
 * Wider CUHK campus grafted onto the Rev 91 survey frame.
 * Survey metres come from harbour-dispatch; scene units match walkthrough.js.
 */
import * as THREE from 'three';
import { clinicBank } from './landmarks/clinic-site.js';
import { teachingBank } from './landmarks/teaching-site.js';
import { chungChiValley } from './landmarks/chung-chi-stream.js';
import { unitedTerrain } from './landmarks/united-road.js?grade=6';
import { mongBank } from './landmarks/mong-hillside.js';
import { newAsiaTerrain, newAsiaLoopBank } from './landmarks/na-terrain.js';
import { EL_FUTURO, redBridgeBank } from './red-bridge.js';
import { stationBank } from './ma-liu-shui.js';
import { receivingHill, terrainPatch, triangleHeight } from './receiving-hill.js?terrace=1';
import { SILICON_BASE, SILICON_COURTS, SILICON_PODIUM, GREENWOOD_TOWERS } from './landmarks/silicon-lane.js';
import { LOWER_CAMPUS_EXCLUSIONS, TRACK_RING, SPORTS_COURTS, HADDON_CAVE, haddonDistance } from './landmarks/lower-campus.js';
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

const HADDON_GRANDSTAND_BOX = [698, 1768, 748, 1872];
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
  { name: 'Pavilion of Harmony', ring: [[553, 1509], [575, 1509], [575, 1527], [553, 1527]] },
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
    // At the Water Sports Centre the coarse DEM interpolates towards
    // the sea, while the promenade and drive have raised decks. Bring
    // the land under the entrance up to the quay, tapering over one
    // terrain mesh interval. Water samples returned above stay intact.
    if (east > 970 && east < 1050 && south > 1800 && south < 1880) {
      const edge = Math.min(east - 970, 1050 - east, south - 1800, 1880 - south);
      y = lerp(y, Math.max(y, -0.12), Math.min(1, edge / 20));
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

function shapeFromSceneRing(sceneRing) {
  const shape = new THREE.Shape();
  sceneRing.forEach((p, i) => {
    if (i === 0) shape.moveTo(p[0], -p[1]);
    else shape.lineTo(p[0], -p[1]);
  });
  shape.closePath();
  return shape;
}

function outwardEdgeNormal(a, b, ccw) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz) || 1e-9;
  let nx = dz / len;
  let nz = -dx / len;
  if (!ccw) {
    nx = -nx;
    nz = -nz;
  }
  return [nx, nz, len, dx, dz];
}

function offsetSceneRing(sceneRing, dist) {
  const n = sceneRing.length;
  if (n < 3 || !dist) return sceneRing.map((p) => [p[0], p[1]]);
  const ccw = ringSignedAreaXZ(sceneRing) > 0;
  const maxMiter = Math.abs(dist) * 1.85;
  const out = [];
  for (let i = 0; i < n; i++) {
    const prev = sceneRing[(i - 1 + n) % n];
    const curr = sceneRing[i];
    const next = sceneRing[(i + 1) % n];
    const [n1x, n1z] = outwardEdgeNormal(prev, curr, ccw);
    const [n2x, n2z] = outwardEdgeNormal(curr, next, ccw);
    let mx = n1x + n2x;
    let mz = n1z + n2z;
    const ml = Math.hypot(mx, mz);
    if (ml < 1e-6) {
      out.push([curr[0] + n2x * dist, curr[1] + n2z * dist]);
      continue;
    }
    mx /= ml;
    mz /= ml;
    const denom = mx * n2x + mz * n2z;
    let scale = Math.abs(denom) > 0.22 ? dist / denom : dist;
    if (Math.abs(scale) > maxMiter) scale = Math.sign(scale || 1) * maxMiter;
    out.push([curr[0] + mx * scale, curr[1] + mz * scale]);
  }
  return out;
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

// Survey masks and incoming OSM rings are immutable. Reject disjoint
// extents before testing every corner of a footprint against a distant mask.
const ringBounds = new WeakMap();
function boundsOf(ring) {
  let bounds = ringBounds.get(ring);
  if (!bounds) {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const [x, z] of ring) {
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, z);
      bottom = Math.max(bottom, z);
    }
    bounds = { left, top, right, bottom };
    ringBounds.set(ring, bounds);
  }
  return bounds;
}

// Avoid walking the lake shoreline for every vertex on the mountain.
// Include the whole fade band before doing the precise distance test.
export function nearRingBounds(east, south, ring, pad) {
  if (!ring) return false;
  const b = boundsOf(ring);
  return east >= b.left - pad && east <= b.right + pad &&
    south >= b.top - pad && south <= b.bottom + pad;
}

function maskHit(east, south, ring, mask) {
  const m = boundsOf(mask);
  if (east >= m.left && east <= m.right && south >= m.top && south <= m.bottom
    && pointInRing(east, south, mask)) return true;
  if (!ring) return false;
  const r = boundsOf(ring);
  if (r.left > m.right || r.top > m.bottom || r.right < m.left || r.bottom < m.top) return false;
  return ring.some((p) => pointInRing(p[0], p[1], mask));
}

function exclusionHit(east, south, ring, item, buildingIndex) {
  if (!item) return false;
  if (buildingIndex != null) {
    if (Array.isArray(item.osmIds) && item.osmIds.includes(buildingIndex)) return true;
    if (Array.isArray(item.buildingIds) && item.buildingIds.includes(buildingIndex)) return true;
  }
  if (item.surveyBox && inSurveyBox(east, south, item.surveyBox, 2.4)) return true;
  const surveyRing = item.ring || item.surveyRing;
  if (surveyRing && maskHit(east, south, ring, surveyRing)) return true;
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

function inHaddonApron(east, south, pad = 0) {
  return haddonDistance(east, south) <= pad;
}

function ringHitsHaddonApron(ring, pad = 0) {
  if (!ring || ring.length < 3) return false;
  const [east, south] = ringCentroid(ring);
  if (inHaddonApron(east, south, pad)) return true;
  if (ring.some((p) => inHaddonApron(p[0], p[1], pad))) return true;
  if (pointInRing(HADDON_CAVE.east, HADDON_CAVE.south, ring)) return true;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    for (const t of [0.25, 0.5, 0.75]) {
      if (inHaddonApron(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, pad)) return true;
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

function boundsOverlap(a, b, pad) {
  const r = boundsOf(a), s = boundsOf(b);
  return r.left <= s.right + pad && r.right >= s.left - pad &&
    r.top <= s.bottom + pad && r.bottom >= s.top - pad;
}

function ringHitsFootprint(ring, footprint, pad = 1.4) {
  if (!ring || ring.length < 3 || !boundsOverlap(ring, footprint, pad)) return false;
  const [east, south] = ringCentroid(ring);
  if (pointInRing(east, south, footprint) || distToRing(east, south, footprint) < pad) return true;
  if (ring.some((p) => pointInRing(p[0], p[1], footprint) || distToRing(p[0], p[1], footprint) < pad)) return true;
  return footprint.some((p) => pointInRing(p[0], p[1], ring));
}

function ringHitsCorridor(ring, line, halfWidth) {
  if (!ring || ring.length < 3 || !boundsOverlap(ring, line, halfWidth)) return false;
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
  if (inHaddonApron(east, south, 1.6)) return true;
  if (inSurveyBox(east, south, HADDON_GRANDSTAND_BOX, 1.6)) return true;
  if (inSurveyBox(east, south, HADDON_SPORTS_CENTRE_BOX, 1.6)) return true;
  if (!ring) return false;
  if (ringHitsHaddonApron(ring, 1.2)) return true;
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
    if (nearRingBounds(east, south, item.ring, 1.6) &&
        (pointInRing(east, south, item.ring) || distToRing(east, south, item.ring) < 1.6)) return true;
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
  return inHaddonApron(east, south, pad);
}

export function clearHaddonCaveSceneIntrusions(campusGroup) {
  const scene = campusGroup && campusGroup.parent;
  if (!scene) return false;
  // S.H. Ho now sits on its surveyed halls, ~115 m west of the drawn oval.
  // Do not slide college masses; only hide stray grove trees on the apron.
  const shaw = scene.getObjectByName('cuhk-shaw-west-landmarks');
  if (!shaw && !scene.getObjectByName('haddon-cave-sports-field')) return false;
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

export const COURT_BANKS = [
  // Survey centre, angle (towards south), dimensions and plateau in mPD.
  // The northern court occupies the roof of the Estates Management Office.
  {name:'haddon-tennis', e:849.6, s:1799.5, angle:.056, w:17.2, d:107.4, level:20.6},
  {name:'hill-tennis', e:147.65, s:1211.65, angle:.36, w:46.4, d:35.8, level:39},
  {name:'hill-basketball', e:154.2, s:1245.1, angle:.36, w:39.8, d:20.2, level:39},
  {name:'cheung-shue-tan-basketball', e:-423.4, s:962.9, angle:-1.507, w:30.5, d:16.3, level:17.4},
  // Single courts. The mapped Lodge ring traces the playing lines, while
  // the Hyatt ring already includes the run-off on all four sides.
  {name:'lodge-tennis', e:-191, s:2058.3, angle:-.472, w:17.6, d:34.6, level:153},
  {name:'hyatt-tennis', e:689.4, s:2710.9, angle:.127, w:17.8, d:32.4},
];
// Smaller practice surfaces follow the existing grade. They need crown
// clearance and use the existing terrain beneath the slabs.
export const PRACTICE_FIELDS = [
  {name:'haddon-practice-turf', e:748.1, s:1919.6, angle:-.008, w:59.4, d:10.0},
  {name:'residence-basketball', e:4.26, s:1288.65, angle:-.81, w:11.9, d:8.4},
  {name:'residence-mini-tennis', e:.65, s:1209.7, angle:-.612, w:14.4, d:6.8},
];
export function courtDistance(e,s,court) {
  const dx=e-court.e, dz=s-court.s;
  const a=Math.cos(court.angle), b=Math.sin(court.angle);
  return Math.max(Math.abs(dx*a+dz*b)-court.w/2,Math.abs(dz*a-dx*b)-court.d/2);
}

// Long, narrow roofs beside University Residences 10–15. The road
// builder supplies the open carports, their columns and their paving.
const parkingRoofs = new Set([68, 82, 134, 135, 137, 138, 139, 142, 143]);
export const isParkingRoof = index => parkingRoofs.has(index);

// Chung Chi hillside above Tai Po Road. The second ring starts one
// corner later. Keep the source indices stable for the landmark masks.
export function isDuplicateCampusShell(buildings, index) {
  if (index !== 671) return false;
  const first = buildings[64];
  const other = buildings[index];
  if (!first?.r || !other?.r || first.h !== other.h || first.r.length !== other.r.length) return false;
  return first.r.every(([e, s], i) => {
    const [x, z] = other.r[(i + other.r.length - 1) % other.r.length];
    return e === x && s === z;
  });
}

function buildingExcluded(ring, buildingIndex, lakeRing) {
  // Pommerenke east wing and the deck running through its north side.
  if (buildingIndex === 112 || buildingIndex === 124) return true;
  const [east, south] = ringCentroid(ring);
  if (pointInExclusion(east, south, 2.2)) return true;
  if (lakeRing && nearRingBounds(east, south, lakeRing, 10) &&
      (pointInRing(east, south, lakeRing) || distToRing(east, south, lakeRing) < 10)) return true;
  if (lakeRing && boundsOverlap(ring, lakeRing, 6) &&
      ring.some((p) => pointInRing(p[0], p[1], lakeRing) || distToRing(p[0], p[1], lakeRing) < 6)) return true;
  // pointInCampusClearance checks all seven zone lists, including OSM IDs.
  if (harbourExclusionHit(east, south, ring)) return true;
  if (typeof scienceParkBuildingExcluded === 'function' && scienceParkBuildingExcluded(ring)) return true;
  if (pointInCampusClearance(east, south, ring, buildingIndex)) return true;
  return false;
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

const FACADE_EDGE_INSET = 0.35;
const FACADE_MIN_EDGE = 2.5;
const FACADE_OUTSET = 0.045;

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
    const [nx, nz, len, dx, dz] = outwardEdgeNormal(a, b, ccw);
    if (len < FACADE_MIN_EDGE) {
      along += len;
      continue;
    }
    const inset = FACADE_EDGE_INSET;
    const usable = len - inset * 2;
    if (usable < 0.55) {
      along += len;
      continue;
    }
    const tx = dx / len;
    const tz = dz / len;
    const ax = a[0] + tx * inset;
    const az = a[1] + tz * inset;
    const bx = b[0] - tx * inset;
    const bz = b[1] - tz * inset;
    const ox = nx * Math.min(FACADE_OUTSET, 0.06);
    const oz = nz * Math.min(FACADE_OUTSET, 0.06);
    const u0 = (along + inset) / bayW;
    const u1 = (along + len - inset) / bayW;
    const base = positions.length / 3;
    positions.push(
      ax + ox, y0, az + oz,
      bx + ox, y0, bz + oz,
      bx + ox, y1, bz + oz,
      ax + ox, y1, az + oz,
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
  const outset = 0.032;
  for (let i = 0; i < sceneRing.length; i++) {
    const a = sceneRing[i];
    const b = sceneRing[(i + 1) % sceneRing.length];
    const [nx, nz, len, dx, dz] = outwardEdgeNormal(a, b, ccw);
    if (len < FACADE_MIN_EDGE) continue;
    const inset = FACADE_EDGE_INSET;
    const usable = len - inset * 2;
    if (usable < 0.7) continue;
    const tx = dx / len;
    const tz = dz / len;
    const yaw = Math.atan2(dx, dz);
    const mx = a[0] + tx * (len * 0.5) + nx * outset;
    const mz = a[1] + tz * (len * 0.5) + nz * outset;
    const bays = Math.max(1, Math.round(usable / 1.85));
    const bay = usable / bays;
    for (let f = 0; f < floors; f++) {
      const y = baseY + Math.max(plinthH, f * storeyH) + storeyH * 0.52;
      if (y > baseY + height - 0.28) continue;
      const winH = Math.min(storeyH * 0.52, 1.18);
      for (let bayIndex = 0; bayIndex < bays; bayIndex++) {
        const along = inset + (bayIndex + 0.5) * bay;
        const x = a[0] + tx * along + nx * outset;
        const z = a[1] + tz * along + nz * outset;
        const room = Math.min(along - inset, len - inset - along);
        const w = Math.min(bay * 0.62, 1.18, Math.max(0.28, room * 1.7));
        if (w < 0.28) continue;
        glass.push([0.04, winH, w, yaw, x, y, z]);
        const frameW = Math.min(w + 0.06, room * 1.85);
        frames.push([0.024, winH + 0.08, frameW, yaw, x + nx * 0.006, y, z + nz * 0.006]);
      }
      const bandLen = Math.min(usable, len - FACADE_EDGE_INSET * 2);
      if (bandLen > 0.55) {
        frames.push([0.036, 0.07, bandLen, yaw, mx, baseY + (f + 1) * storeyH - 0.04, mz]);
      }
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

function makePathIndex(paths, cell = 16) {
  const buckets = new Map();
  const key = (i, j) => i + ',' + j;
  for (const line of paths || []) {
    for (let s = 0; s < line.length - 1; s++) {
      const a = line[s];
      const b = line[s + 1];
      const minE = Math.min(a[0], b[0]) - 5;
      const maxE = Math.max(a[0], b[0]) + 5;
      const minS = Math.min(a[1], b[1]) - 5;
      const maxS = Math.max(a[1], b[1]) + 5;
      const i0 = Math.floor(minE / cell);
      const i1 = Math.floor(maxE / cell);
      const j0 = Math.floor(minS / cell);
      const j1 = Math.floor(maxS / cell);
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const k = key(i, j);
          if (!buckets.has(k)) buckets.set(k, []);
          buckets.get(k).push([a, b]);
        }
      }
    }
  }
  return {
    dist(east, south) {
      const segs = buckets.get(key(Math.floor(east / cell), Math.floor(south / cell)));
      if (!segs) return Infinity;
      let best = Infinity;
      for (const [a, b] of segs) best = Math.min(best, distToSegment(east, south, a, b));
      return best;
    },
  };
}

function makeBuildingPadIndex(buildings, cell = 18) {
  const buckets = new Map();
  const key = (i, j) => i + ',' + j;
  (buildings || []).forEach((b, index) => {
    if (!b.r || b.r.length < 3) return;
    let minE = Infinity;
    let maxE = -Infinity;
    let minS = Infinity;
    let maxS = -Infinity;
    for (const [e, s] of b.r) {
      minE = Math.min(minE, e);
      maxE = Math.max(maxE, e);
      minS = Math.min(minS, s);
      maxS = Math.max(maxS, s);
    }
    const i0 = Math.floor((minE - 4) / cell);
    const i1 = Math.floor((maxE + 4) / cell);
    const j0 = Math.floor((minS - 4) / cell);
    const j1 = Math.floor((maxS + 4) / cell);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const k = key(i, j);
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(index);
      }
    }
  });
  return {
    query(east, south) {
      return buckets.get(key(Math.floor(east / cell), Math.floor(south / cell))) || [];
    },
  };
}

function terrainSurveyBounds(terrain) {
  return {
    east0: terrain.east0,
    south0: terrain.south0,
    east1: terrain.east0 + (terrain.cols - 1) * terrain.step,
    south1: terrain.south0 + (terrain.rows - 1) * terrain.step,
  };
}

function harbourTerrainSample(east, south, sample) {
  if (!sample) return east > 980;
  if (sample.water > 0.35 || east > 980) return true;
  if (east > 900 && sample.elev < 10) return true;
  if (south > 2680 && east > 860 && sample.elev < 12) return true;
  return false;
}

function inlandTerrainRim(east, south, terrain, pad = 78) {
  const b = terrainSurveyBounds(terrain);
  return east < b.east0 + pad || east > b.east1 - pad || south < b.south0 + pad || south > b.south1 - pad;
}

function inlandRimFactor(east, south, terrain, pad = 64) {
  const b = terrainSurveyBounds(terrain);
  const d = Math.min(east - b.east0, b.east1 - east, south - b.south0, b.south1 - south);
  return 1 - Math.max(0, Math.min(1, d / pad));
}

function hillsideEdgeGreen(east, south, elev, n) {
  const campusHill = new THREE.Color(0x4a8f40);
  const campusLawn = new THREE.Color(0x5aa848);
  const forestHi = new THREE.Color(0x63b04e);
  const hillside = new THREE.Color(0x3f6a42);
  let c;
  if (elev > 48) c = campusHill.clone().lerp(forestHi, 0.2 + n * 0.24);
  else if (elev > 22) c = campusHill.clone().lerp(campusLawn, 0.28 + n * 0.26);
  else c = campusLawn.clone().lerp(forestHi, 0.16 + n * 0.2);
  c.lerp(hillside, 0.16 + n * 0.1);
  c.offsetHSL(0, 0.006, (hash2(east * 0.11, south * 0.09) - 0.5) * 0.018);
  return c;
}

function hillsideApronGrade(east, south, elev, n, t) {
  const join = hillsideEdgeGreen(east, south, elev, n);
  const mid = new THREE.Color(0x3a6244);
  const shelf = new THREE.Color(0x35563e);
  const grove = new THREE.Color(0x2f5534);
  const u = Math.max(0, Math.min(1, t));
  const c = join.lerp(mid, Math.min(1, u * 1.45)).lerp(shelf, Math.min(1, u * u * 1.5));
  if (n > 0.62) c.lerp(grove, 0.08 + n * 0.06);
  if (u > 0.42) c.lerp(shelf, (u - 0.42) * 0.78);
  c.offsetHSL(0, 0.005, (n - 0.5) * 0.014);
  return c;
}

function restoreLushHillsideTerrain(group, data) {
  const mesh = group.getObjectByName('cuhk-terrain');
  if (!mesh || !mesh.geometry || !data) return false;
  const pos = mesh.geometry.getAttribute('position');
  if (!pos) return false;
  const sampler = group.userData.sampler;
  const buildings = data.buildings || [];
  const paths = data.paths || [];
  const lakeRing = data.lake && data.lake[0];
  const padIndex = makeBuildingPadIndex(buildings);
  const pathIndex = makePathIndex(paths);
  const forestLo = new THREE.Color(0x3f8a38);
  const forestHi = new THREE.Color(0x62b04c);
  const lawn = new THREE.Color(0x6fba54);
  const hillGreen = new THREE.Color(0x4a9a40);
  const earth = new THREE.Color(0x6d8a48);
  const shore = new THREE.Color(0x6f9a58);
  const waterCol = new THREE.Color(0x4f93a6);
  const colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const [east, south] = sceneToSurvey(x, z);
    const sample = sampler ? sampler.sample(east, south) : { elev: 20, water: 0 };
    const n = hash2(east * 0.07, south * 0.07);
    const harbour = harbourTerrainSample(east, south, sample);
    const rim = data.terrain ? inlandTerrainRim(east, south, data.terrain, 176) : false;
    let c;
    if (sample.water > 0.55 && harbour) {
      c = waterCol.clone();
    } else if ((sample.elev < 8 || east > 1020) && harbour) {
      c = shore.clone().lerp(forestLo, 0.38);
    } else if (rim && !harbour) {
      if (sample.elev > 48) c = hillGreen.clone().lerp(forestHi, 0.22 + n * 0.3);
      else if (sample.elev > 22) c = forestLo.clone().lerp(forestHi, 0.32 + n * 0.38);
      else c = lawn.clone().lerp(forestHi, 0.2 + n * 0.26);
      c.lerp(hillsideEdgeGreen(east, south, Math.max(sample.elev, 18), n), 0.55);
      const grove = hash2(east * 0.045 + 2.4, south * 0.041 - 1.1);
      if (grove > 0.57) c.lerp(new THREE.Color(0x2f5a30), 0.16 + grove * 0.14);
      else if (grove < 0.32) c.lerp(forestHi, 0.12);
      const rimNoise = (hash2(east * 0.041, south * 0.037) - 0.5) * 0.28;
      const rimT = data.terrain ? Math.max(0, Math.min(1, inlandRimFactor(east, south, data.terrain, 156) + rimNoise)) : 0;
      if (rimT > 0) {
        c.lerp(hillsideEdgeGreen(east, south, Math.max(sample.elev, 16), n), 0.28 + rimT * 0.34);
        const westRim = data.terrain && east < data.terrain.east0 + 188;
        const southRim = data.terrain && south > data.terrain.south0 + (data.terrain.rows - 1) * data.terrain.step - 188;
        const edgeGreen = westRim || southRim ? 0x35563e : 0x3f6a42;
        c.lerp(new THREE.Color(edgeGreen), (westRim || southRim ? 0.42 : 0.16) + rimT * (westRim || southRim ? 0.38 : 0.22));
      }
    } else {
      if (sample.elev > 48) c = hillGreen.clone().lerp(forestHi, 0.18 + n * 0.28);
      else if (sample.elev > 22) c = forestLo.clone().lerp(forestHi, 0.28 + n * 0.42);
      else c = lawn.clone().lerp(forestHi, 0.16 + n * 0.3);

      let onPad = false;
      const nearby = padIndex.query(east, south);
      for (const idx of nearby) {
        const ring = buildings[idx].r;
        if (nearRingBounds(east, south, ring, 1.7) &&
            (pointInRing(east, south, ring) || distToRing(east, south, ring) < 1.7)) {
          onPad = true;
          break;
        }
      }
      const pathD = pathIndex.dist(east, south);
      const mall = east >= 92 && east <= 252 && south >= 1718 && south <= 1758;
      if (x > -48 && x < 72 && z > -52 && z < 82) {
        c.lerp(earth, 0.16);
      } else if (east > 575 && east < 790 && south > 2388 && south < 2720) {
        c = lawn.clone().lerp(forestHi, 0.18 + n * 0.16);
        c.lerp(earth, 0.1);
      } else if (onPad) {
        c.lerp(earth, 0.14);
      } else if (mall) {
        c = lawn.clone().lerp(forestHi, 0.2);
      } else if (pathD < 3.4) {
        c.lerp(earth, 0.1);
      }
      if (nearRingBounds(east, south, lakeRing, 9)) {
        const shore = distToRing(east, south, lakeRing);
        if (shore < 9 && shore > 2.4) c.lerp(forestLo, 0.18);
      }
    }
    colors.push(c.r, c.g, c.b);
  }
  mesh.geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  mesh.material.vertexColors = true;
  mesh.material.needsUpdate = true;
  paintTerrainSkirt(group);
  group.userData.hillsideRestored = true;
  return true;
}

function paintTerrainSkirt(group) {
  const skirt = group.getObjectByName('cuhk-terrain-skirt');
  const terrain = group.getObjectByName('cuhk-terrain');
  if (!skirt || !skirt.geometry || !terrain || !terrain.geometry) return;
  const pos = skirt.geometry.getAttribute('position');
  const tpos = terrain.geometry.getAttribute('position');
  if (!pos || !tpos) return;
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
  const colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const [east, south] = sceneToSurvey(x, z);
    const n = hash2(east * 0.08, south * 0.08);
    const harbour = east > 980 || y < -0.35;
    const dx = x < minX ? minX - x : x > maxX ? x - maxX : 0;
    const dz = z < minZ ? minZ - z : z > maxZ ? z - maxZ : 0;
    const t = Math.max(0, Math.min(1, Math.hypot(dx, dz) / 228));
    const c = harbour
      ? new THREE.Color(0x6f8f78).lerp(new THREE.Color(0x4f93a6), y < -0.8 ? 0.45 : 0.12)
      : hillsideApronGrade(east, south, Math.max(16, 18 + y * 0.42), n, t);
    colors.push(c.r, c.g, c.b);
  }
  skirt.geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  if (skirt.material) {
    skirt.material.vertexColors = true;
    skirt.material.color.setHex(0xffffff);
    skirt.material.needsUpdate = true;
  }
}

function addTerrainHillsideSkirt(group, positions, cols, rows, sampler) {
  const edge = [];
  for (let i = 0; i < cols; i++) edge.push(i);
  for (let j = 1; j < rows; j++) edge.push(j * cols + (cols - 1));
  for (let i = cols - 2; i >= 0; i--) edge.push((rows - 1) * cols + i);
  for (let j = rows - 2; j > 0; j--) edge.push(j * cols);

  let cx = 0;
  let cz = 0;
  for (let k = 0; k < edge.length; k++) {
    cx += positions[edge[k] * 3];
    cz += positions[edge[k] * 3 + 2];
  }
  cx /= edge.length;
  cz /= edge.length;

  const rings = 12;
  const skirtPos = [];
  const skirtCol = [];
  const skirtIdx = [];
  const ringIndex = [];

  for (let k = 0; k < edge.length; k++) {
    const i0 = edge[k];
    const x0 = positions[i0 * 3];
    const y0 = positions[i0 * 3 + 1];
    const z0 = positions[i0 * 3 + 2];
    let ox = x0 - cx;
    let oz = z0 - cz;
    const olen = Math.hypot(ox, oz) || 1;
    ox /= olen;
    oz /= olen;
    const [east, south] = sceneToSurvey(x0, z0);
    const sample = sampler ? sampler.sample(east, south) : { elev: 20, water: 0 };
    const harbour = harbourTerrainSample(east, south, sample) || y0 < -0.2;
    const lobe = Math.sin(east * 0.019 + south * 0.016) * 0.5 + 0.5;
    // The surveyed harbour edge is not a land-extension direction. Keep
    // the fallback skirt submerged there until the coastline takes over.
    const northLand = !harbour && south < 810 && oz < -0.35;
    const naturalReach = 168 + lobe * 72 + hash2(east, south) * 54 + Math.sin((east + south) * 0.037) * 28;
    const northReach = northLand ? Math.max(0, (z0 + 1130) / Math.max(0.35, -oz)) : 0;
    const reach = harbour ? 3.5 : Math.max(naturalReach, northReach);
    const outerY = harbour ? Math.min(y0 - 0.35, -1.85) : 1.55 + hash2(south, east) * 1.55 + Math.min(5.2, Math.max(0, y0) * 0.028);
    const row = [];
    for (let r = 0; r <= rings; r++) {
      const t = r / rings;
      const ease = t * t * (3 - 2 * t);
      const dist = reach * ease;
      const x = x0 + ox * dist * (northLand && ox > 0 ? 0.08 : 1);
      const z = z0 + oz * dist;
      const shoulder = harbour ? ease : Math.pow(ease, 1.12);
      const y = lerp(y0, outerY, shoulder) - Math.sin(t * Math.PI) * (harbour ? 0.04 : 0.42) + (hash2(x * 0.04, z * 0.04) - 0.5) * (harbour ? 0.03 : northLand ? 0.24 : 1.15) * t;
      const [e, s] = sceneToSurvey(x, z);
      const n = hash2(e * 0.08, s * 0.08);
      const c = harbour
        ? new THREE.Color(0x6d8d76).lerp(new THREE.Color(0x4f93a6), 0.18 + t * 0.28)
        : hillsideApronGrade(e, s, Math.max(14, sample.elev * (1 - t * 0.38)), n, t);
      row.push(skirtPos.length / 3);
      skirtPos.push(x, y, z);
      skirtCol.push(c.r, c.g, c.b);
    }
    ringIndex.push(row);
  }

  for (let k = 0; k < edge.length; k++) {
    const a = ringIndex[k];
    const b = ringIndex[(k + 1) % edge.length];
    for (let r = 0; r < rings; r++) {
      skirtIdx.push(a[r], b[r], a[r + 1], b[r], b[r + 1], a[r + 1]);
    }
  }

  const skirtGeo = new THREE.BufferGeometry();
  skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(skirtPos, 3));
  skirtGeo.setAttribute('color', new THREE.Float32BufferAttribute(skirtCol, 3));
  skirtGeo.setIndex(skirtIdx);
  skirtGeo.computeVertexNormals();
  const skirt = new THREE.Mesh(
    skirtGeo,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.95,
      metalness: 0,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    })
  );
  skirt.receiveShadow = true;
  skirt.userData.noCast = true;
  skirt.name = 'cuhk-terrain-skirt';
  skirt.renderOrder = 0;
  group.add(skirt);
  return skirt;
}

function addLake(group, lake, waterY) {
  if (!lake || !lake[0] || lake[0].length < 3) return;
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
      if (nearRingBounds(e, s, lakeRing, 12) && (pointInRing(e, s, lakeRing) || distToRing(e, s, lakeRing) < 12)) continue;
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

// Lands Department 3D terrain at Cheung Tai Road and Chek Nai Ping.
// Replace only the three extrapolated columns west of the campus grid.
// These also join the edge of western-relief.js at e=-490.
const westApron = [
  [0.95,1.7,3],[3.9,4.6,5.4],[7,5.35,5.4],[8.1,7.4,6.5],[10.5,9,8.1],
  [12,10.1,9],[14.3,11.7,10.3],[18,13.5,12.8],[23,15.3,14.9],[25,18.9,16.3],
  [31.5,22.7,19.2],[39.4,30,21.5],[44,35,25],[48,39,28.3],[51,43.6,32.5],
  [58,47.5,38.1],[64,52,45],[71,58,49],[74.8,62.3,54],[77.5,67,65.2],
  [78.7,77.3,80],[87.9,92,96],[97,100,102],[101,103.3,104.6],[103,104,105.6],
  [104,105,108],[106.4,107.4,111],[107.7,109.4,110.3],[108.25,108.8,110.4],
];

// Chek Nai Ping, 20 m posts east from -410 and south from 1640.
// LandsD 7-NE-16D / 21B terrain, tied into the higher Tai Po Road in
// this model. Fade the junction offset down the lane and across the
// turning yard. The unadjusted last asphalt slab stood 9.8 m above it.
const chekNaiBank = [
  [101,92.2,90.7,88.8,86.9,87],
  [99.8,95.2,92.8,90.4,88.7,87.4],
  [99,97.6,95.8,94.7,90.2,88.3],
  [100.9,99.5,98.5,96.9,95.3,94.3],
  [103.8,103.4,102.1,99.3,97,95.3],
  [107.5,106.2,103.5,99.5,95.2,94],
  [107.6,107.1,102.8,97.8,93.7,91.3],
];

export function buildCampus(data, { useEnvironmentTrees = false } = {}) {
  const group = new THREE.Group();
  group.name = 'cuhk-campus';
  data = { ...data, lake: [lakeBoundary] };
  const datum = data.hero?.datumElevM ?? 12;
  const flatten = data.hero?.flatten;
  const sampler = makeTerrainSampler(data.terrain, datum);
  const t = data.terrain;
  const lakeRing = data.lake && data.lake[0];
  const waterY = lakeHeight(WATER);
  const textures = makeFacadeTextures();

  // Upsample the baked 40 m survey grid so the hillside reads as a continuous slope.
  const up = 2;
  const border = 3;
  const cols = (t.cols - 1) * up + 1 + border * 2;
  const rows = (t.rows - 1) * up + 1 + border * 2;
  const positions = [];
  const colors = [];
  const indices = [];
  const land = new THREE.Color(0x5ea24a);
  const hill = new THREE.Color(0x4b8f3e);
  const shore = new THREE.Color(0x6f9a58);
  const waterCol = new THREE.Color(0x6aa3b4);
  for (let j = 0; j < rows; j++) {
    const south = t.south0 + ((j - border) / up) * t.step;
    for (let i = 0; i < cols; i++) {
      const east = t.east0 + ((i - border) / up) * t.step;
      const [x, z] = surveyToScene(east, south);
      const sample = sampler.sample(east, south);
      let y = sampler.sceneHeight(east, south, flatten);
      const rim = Math.min(i, cols - 1 - i, j, rows - 1 - j);
      const harbour = harbourTerrainSample(east, south, sample);
      if (rim < border) {
        if (harbour) y -= (border - rim) * 0.18;
        else {
          // The sampler clamps outside the survey window, which would leave a
          // flat shelf. Continue the inland slope across the outer rings so the
          // hillside meets the surrounding mountains without a cliff or pad.
          const east1 = t.east0 + (t.cols - 1) * t.step;
          const south1 = t.south0 + (t.rows - 1) * t.step;
          const edgeEast = Math.max(t.east0, Math.min(east1, east));
          const edgeSouth = Math.max(t.south0, Math.min(south1, south));
          const yEdge = sampler.sceneHeight(edgeEast, edgeSouth, flatten);
          const inlandEast = east < t.east0
            ? Math.min(east1, t.east0 + t.step)
            : east > east1
              ? Math.max(t.east0, east1 - t.step)
              : edgeEast;
          const inlandSouth = south < t.south0
            ? Math.min(south1, t.south0 + t.step)
            : south > south1
              ? Math.max(t.south0, south1 - t.step)
              : edgeSouth;
          const yIn = sampler.sceneHeight(inlandEast, inlandSouth, flatten);
          const dist = Math.hypot(east - edgeEast, south - edgeSouth);
          const inlandDist = Math.hypot(inlandEast - edgeEast, inlandSouth - edgeSouth) || t.step;
          const delta = (yEdge - yIn) * (dist / inlandDist);
          y = yEdge + Math.max(-12, Math.min(12, delta));
          if (east <= -450 && south >= 1180 && south <= 1740) {
            y = westApron[(south-1180)/20][(-450-east)/20] * SCALE;
          }
          // The north-west extrapolation crosses the incoming Pak Shek
          // Kok road. Match the flat infill here, outside the survey only.
          if (east <= -430 && south <= 780) y = Math.min(y, 0);
        }
      }
      if (east>=-410 && east<=-310 && south>=1640 && south<=1760) {
        y=chekNaiBank[(south-1640)/20][(east+410)/20]*SCALE;
      }
      // Feather the coarse hostel bank down to the CEDD 7-NE-22C
      // road cut. The last row is the shared edge of the 1.25 m patch.
      // Retain the higher west shoulder at the existing footbridge.
      if (east>=430 && east<=490 && south>=1940 && south<=1980) {
        const bank = [[40,35,31,37.4],[42,33,26,30],[42,29,21,24.2]];
        y = Math.min(y,(bank[(south-1940)/20][(east-430)/20]-datum)*SCALE);
      }
      // Shared edge between the stream patch and the western stair.
      // Keep Pond Crescent on one grade through both terrain meshes.
      if (east===390 && south>=2120 && south<=2180) {
        y=([15.8,13.45,15.25,17.65][(south-2120)/20]-datum)*SCALE;
      }
      positions.push(x, y, z);
      const n = hash2(east * 0.07, south * 0.07);
      let c = sample.water > 0.55 && harbour ? waterCol : sample.elev > 70 ? hill : land;
      if (!harbour && (rim < 5 || sample.elev < 8)) c = hillsideEdgeGreen(east, south, Math.max(sample.elev, 18), n);
      else if (harbour && sample.elev < 8) c = shore.clone().lerp(waterCol, sample.water > 0.35 ? 0.45 : 0.12);
      if (rim < 8 && !harbour) {
        const feather = (8 - rim) / 8;
        c = c.clone().lerp(hillsideEdgeGreen(east, south, Math.max(sample.elev, 16), n), 0.48 + feather * 0.28);
      }
      colors.push(c.r, c.g, c.b);
    }
  }
  const interval = t.step / up;
  const terrainAt = (e, s) => {
    const u = (e - t.east0) / interval + border;
    const v = (s - t.south0) / interval + border;
    return triangleHeight(u, v, cols, rows, k => positions[k * 3 + 1]);
  };
  const newAsia = newAsiaTerrain(terrainAt, datum);
  // Split the 5 m New Asia edge at its interpolated heights. Evaluating
  // the hillside blend afresh at 1 m intervals leaves hairline gaps.
  const clinic = terrainPatch(290, 1640, 360, 200, 1, (e,s) =>
    s===1640 ? newAsia.height(e,s) :
    (clinicBank(e,s,mongBank(e,s,terrainAt(e,s)/SCALE+datum))-datum)*SCALE);
  clinic.add(positions, colors, indices, surveyToScene, hill);
  const valley = chungChiValley(THREE, group, terrainAt);
  valley.add(positions, colors, indices, surveyToScene, hill);
  const teaching = terrainPatch(220,2160,170,160,1,(e,s) =>
    s===2160 ? valley.height(e,s) :
    (teachingBank(e,s,terrainAt(e,s)/SCALE+datum)-datum)*SCALE);
  teaching.add(positions, colors, indices, surveyToScene, hill);
  const united = unitedTerrain(terrainAt, SCALE, datum);
  united.add(positions, colors, indices, surveyToScene, hill);
  newAsia.add(positions, colors, indices, surveyToScene, hill);
  const stationHill = receivingHill((e,s) => newAsiaLoopBank(e,s,terrainAt(e,s),datum), SCALE, datum);
  // One bed for the lake, its paths and Lingnan Stadium.
  const stadium = lakeTerrain(terrainAt,TRACK_RING,distToRing,pointInRing);
  stadium.add(positions, colors, indices, surveyToScene, land);
  const yard = terrainPatch(430,2380,140,120,1.25,(e,s) =>
    s===2380 ? stadium.height(e,s) : innoPortBank(e,s,terrainAt(e,s)));
  yard.add(positions, colors, indices, surveyToScene, land);
  // Continue the 1.25 m railway cutting across the lake tile's east edge.
  const railCut = terrainPatch(730,1920,220,280,1.25,(e,s) =>
    (universityRailBank(e,s,terrainAt(e,s)/SCALE+datum)-datum)*SCALE);
  railCut.add(positions, colors, indices, surveyToScene, land);
  // Courts 3–5 occupy one level terrace. Cut into the west slope and
  // blend the east bank back into the hillside before the road kerb.
  const courts = SPORTS_COURTS;
  const courtY = terrainAt(courts.e, courts.s);
  const tennis = terrainPatch(610, 1860, 80, 80, 1, (e, s) => {
    const dx = Math.abs(e-courts.e) - courts.width/2;
    const dz = Math.abs(s-courts.s) - courts.depth/2;
    // Ease the bank at the gate facing the crossing, meeting the
    // existing ground before the pavement on University Avenue.
    const approach = s > courts.s ? Math.max(0, Math.min(1, (6 - Math.abs(e - courts.e - 8)) / 4)) : 0;
    const transition = Math.max(0, (dx - .5) / 2.5, (dz - .5) / (2.5 + 9 * approach));
    return lerp(courtY, terrainAt(e, s), Math.min(1, transition));
  });
  tennis.add(positions, colors, indices, surveyToScene, land);
  // Grade the field at its centre instead of raising the entire track to
  // the west hillside. Preserve the path north of the bend and the east walk.
  const fieldY = terrainAt(HADDON_CAVE.east, HADDON_CAVE.south);
  const field = terrainPatch(710, 1720, 120, 200, 2, (e, s) => {
    const distance = haddonDistance(e, s);
    const bank = s < 1740 || e > 810 ? 2 : 5;
    return lerp(fieldY, terrainAt(e, s), Math.min(1, Math.max(0, (distance - .6) / bank)));
  });
  field.add(positions, colors, indices, surveyToScene, land);
  // The 5 m DTM resolves two additional playing terraces hidden by
  // canopy at the coarser survey spacing. End the cut at the road edge.
  const [eastBank,westBank,basketball,village,lodge,hotel] = COURT_BANKS;
  const eastCourts = terrainPatch(830,1740,40,120,1,(e,s)=>{
    const t=Math.min(1,Math.max(0,(courtDistance(e,s,eastBank)-.86)/2.5));
    return lerp((eastBank.level-datum)*SCALE,terrainAt(e,s),t);
  });
  // Residence Lane 3 ends beside the basketball court. The 5 m DTM
  // stays at 38–40 mPD all the way to the bend, unlike the 40 m grid
  // that picks up the surrounding banks. Grade the full width here.
  const lane = [[169.2,1238.5],[177.9,1230.5],[188.1,1215.2],[191.5,1206.5],[196.2,1180.2]];
  const westCourts = terrainPatch(90,1140,140,140,2,(e,s)=>{
    const dist=Math.min(courtDistance(e,s,westBank),courtDistance(e,s,basketball));
    const road = distToPolyline(e,s,lane);
    const ease = Math.min(1,Math.max(0,(1184-s)/42));
    const t = Math.min(1,Math.max(0,(dist-2.1)/11),Math.max(ease,(road-8.5)/13));
    return lerp((westBank.level-datum)*SCALE,terrainAt(e,s),t);
  });
  eastCourts.add(positions,colors,indices,surveyToScene,land);
  westCourts.add(positions,colors,indices,surveyToScene,land);
  // At the Lodge the 40 m grid tilts through an otherwise level shelf.
  // The hotel court meets the recessed station lawn on its north side.
  // Blend into existing triangles before either drive or the rail corridor.
  function singleCourt(bank,west,north,y) {
    const patch=terrainPatch(west,north,80,80,2,(e,s)=>{
      const t=Math.min(1,Math.max(0,(courtDistance(e,s,bank)-1.6)/6));
      return lerp(y,terrainAt(e,s),t);
    });
    patch.add(positions,colors,indices,surveyToScene,land);
    return patch;
  }
  const villageCourt=singleCourt(village,-470,920,(village.level-datum)*SCALE);
  const lodgeCourt=singleCourt(lodge,-230,2020,(lodge.level-datum)*SCALE);
  // The former isolated hotel court patch is now part of the larger
  // cutting shared with the road, stream and railway south of the station.
  const stationCut=terrainPatch(210,2620,540,220,2,(e,s)=>{
    const raw=terrainAt(e,s);
    const edge=Math.min(e-510,750-e,s-2620);
    const bank=stationBank(e,s,raw/SCALE)*SCALE;
    const y=lerp(raw,bank,Math.max(0,Math.min(1,edge/10)));
    const ground=lerp(.04,y,Math.min(1,Math.max(0,(courtDistance(e,s,hotel)-1.6)/6)));
    return redBridgeBank(e,s,ground);
  });
  stationCut.add(positions,colors,indices,surveyToScene,new THREE.Color(0x4b753d));
  const courtHeight = (e,s) => eastCourts.height(e,s) ?? westCourts.height(e,s)
    ?? villageCourt.height(e,s) ?? lodgeCourt.height(e,s);
  const coarseHeight = sampler.sceneHeight;
  // Keep the original survey interpolation for the Ho Tim and
  // administration entrances beyond the eastern edge of the cutting.
  const teachingHeight=(e,s)=>e<360 && s>=2160 && s<2310 ? teaching.height(e,s) : undefined;
  sampler.sceneHeight = (e, s, flat) => clinic.height(e,s) ?? teachingHeight(e,s) ?? united.height(e,s) ?? newAsia.height(e,s) ?? stationHill.height(e, s) ?? yard.height(e,s) ?? stadium.height(e, s) ?? railCut.height(e,s) ?? field.height(e, s) ?? tennis.height(e, s) ?? courtHeight(e,s) ?? coarseHeight(e, s, flat);
  stationHill.add(positions, colors, indices, surveyToScene, hill);
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const e = t.east0 + (i - border + .5) * interval;
      const s = t.south0 + (j - border + .5) * interval;
      if (clinic.height(e,s) !== undefined || valley.height(e,s) !== undefined || teaching.height(e,s) !== undefined || united.height(e,s) !== undefined || newAsia.height(e,s) !== undefined || stationCut.height(e,s) !== undefined || stationHill.height(e, s) !== undefined || yard.height(e,s) !== undefined || stadium.height(e, s) !== undefined || railCut.height(e,s) !== undefined || field.height(e, s) !== undefined || tennis.height(e, s) !== undefined || courtHeight(e,s) !== undefined) continue;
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

  // Feather the cropped survey window into the surrounding hills so the campus
  // sits in the Tai Po / Sha Tin basin instead of ending as a pale rectangular slab.
  addTerrainHillsideSkirt(group, positions, cols, rows, sampler);

  addLake(group, data.lake, waterY);

  const heroPad = new THREE.Mesh(
    new THREE.PlaneGeometry(118, 132, 2, 66),
    new THREE.MeshStandardMaterial({ color: 0xcfc8bb, roughness: 0.92 })
  );
  heroPad.rotateX(-Math.PI / 2);
  heroPad.position.set(10, -0.015, 16);
  // The old rectangular station floor climbed through the rail-side
  // bays. Move just its western edge to the kerb before indexing the
  // same mesh for Ground view. Plane-local Z points up after rotation.
  const paving = heroPad.geometry.attributes.position;
  for (let i = 0; i < paving.count; i++) {
    // Hold the rest of the slab flat. A single triangle stretching to
    // Exit B would otherwise lift its floor over the two lowest treads.
    if (paving.getX(i) === 0) {
      paving.setX(i, -45 - heroPad.position.x);
      continue;
    }
    if (paving.getX(i) > 0) continue;
    const [,s] = sceneToSurvey(0, heroPad.position.z - paving.getY(i));
    if (s < 2434 || s > 2468) continue;
    paving.setX(i, surveyToScene(INNOPORT_KERB,s)[0] - heroPad.position.x);
    paving.setZ(i, innoPortY(INNOPORT_KERB,s) - heroPad.position.y);
  }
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
  const windowTiles = new Map();
  const penthouses = [];
  const solidFootprints = [];
  let kept = 0;
  let skipped = 0;
  const shells = [...(data.buildings || [])];
  const secondTower = { r: EL_FUTURO.west, h: EL_FUTURO.height / SCALE };
  if (shells[EL_FUTURO.index]) shells.push(secondTower);
  shells.forEach((b, index) => {
    if (!b.r || b.r.length < 3) return;
    if (index === 66 || isParkingRoof(index) || isDuplicateCampusShell(data.buildings, index) || buildingExcluded(b.r, index, lakeRing)) {
      skipped += 1;
      return;
    }
    kept += 1;
    const podium = index === SILICON_PODIUM;
    // The B2 loading aisle passes below Tower 1 and the service ramp
    // climbs below Tower 2. Ground view collides with the pier and
    // retaining wall contours instead of the upper apartment shells.
    const aboveGarage = index === EL_FUTURO.index || b === secondTower;
    const overDrive = aboveGarage || podium || GREENWOOD_TOWERS.includes(index);
    if (!overDrive) solidFootprints.push(b.r);
    const e = b.r.reduce((s, p) => s + p[0], 0) / b.r.length;
    const s = b.r.reduce((s0, p) => s0 + p[1], 0) / b.r.length;
    // The service road passes beneath Silicon Lane. Keep the existing
    // roof elevations and start the upper shells at a common soffit,
    // about 5.8 m above the road in this model.
    const ground = sampler.sceneHeight(e, s, flatten);
    const y = aboveGarage ? EL_FUTURO.base : overDrive ? 3.35 : ground;
    const height = aboveGarage ? EL_FUTURO.height : Math.max(3.2, b.h * SCALE - (y - ground));
    const style = buildingStyle(index, b.h, e, s, b.n || b.name);
    const floors = Math.max(1, Math.round((overDrive ? height / SCALE : b.h) / 3.35));
    const storeyH = height / floors;
    const plinthH = Math.min(storeyH * 0.92, Math.max(0.72, storeyH * 0.78));
    const sceneRing = ringScenePoints(b.r);
    const bayW = 1.85;

    const withCourts = (shape) => {
      if (podium) shape.holes.push(...SILICON_COURTS.map(shapeFromRing));
      return shape;
    };
    const wallGeo = new THREE.ExtrudeGeometry(withCourts(shapeFromRing(b.r)), { depth: height, bevelEnabled: false });
    wallGeo.rotateX(-Math.PI / 2);
    wallGeo.translate(0, y, 0);
    if (!wallBuckets.has(style.kind)) wallBuckets.set(style.kind, []);
    wallBuckets.get(style.kind).push(wallGeo);
    if (podium) {
      // Fill the landing below the carriageway and its two court
      // openings. The flat deck here sits at scene height 0.11.
      const toe = Math.min(...b.r.map(([x, z]) => sampler.sceneHeight(x, z, flatten))) - 0.6;
      const landing = new THREE.ExtrudeGeometry(shapeFromRing(b.r), { depth: 0.06 - toe, bevelEnabled: false });
      landing.rotateX(-Math.PI / 2);
      landing.translate(0, toe, 0);
      if (!plinthBuckets.has(style.palette.plinth)) plinthBuckets.set(style.palette.plinth, []);
      plinthBuckets.get(style.palette.plinth).push(landing);
      for (const ring of SILICON_BASE) {
        const bottom = Math.min(...ring.map(([x, z]) => sampler.sceneHeight(x, z, flatten))) - 0.6;
        const base = new THREE.ExtrudeGeometry(shapeFromRing(ring), { depth: y - bottom, bevelEnabled: false });
        base.rotateX(-Math.PI / 2);
        base.translate(0, bottom, 0);
        wallBuckets.get(style.kind).push(base);
      }
    }

    const overlayGeo = makeFacadeOverlayGeometry(sceneRing, height, y, bayW, storeyH, plinthH);
    if (!overlayBuckets.has(style.kind)) overlayBuckets.set(style.kind, []);
    overlayBuckets.get(style.kind).push(overlayGeo);

    const windows = makeFloorWindowBands(sceneRing, floors, height, y, plinthH, storeyH);
    const tile = Math.floor(e / 260) + ',' + Math.floor(s / 260);
    if (!windowTiles.has(tile)) windowTiles.set(tile, { glass: [], frames: [] });
    const bucket = windowTiles.get(tile);
    bucket.glass.push(...windows.glass);
    bucket.frames.push(...windows.frames);

    const plinthGeo = new THREE.ExtrudeGeometry(withCourts(shapeFromSceneRing(offsetSceneRing(sceneRing, 0.08))), {
      depth: plinthH,
      bevelEnabled: false,
    });
    plinthGeo.rotateX(-Math.PI / 2);
    plinthGeo.translate(0, y - 0.02, 0);
    if (!plinthBuckets.has(style.palette.plinth)) plinthBuckets.set(style.palette.plinth, []);
    plinthBuckets.get(style.palette.plinth).push(plinthGeo);

    const capH = style.accent ? 0.38 : 0.28;
    const capGeo = new THREE.ExtrudeGeometry(withCourts(shapeFromSceneRing(offsetSceneRing(sceneRing, 0.03))), { depth: capH, bevelEnabled: false });
    capGeo.rotateX(-Math.PI / 2);
    capGeo.translate(0, y + height - 0.02, 0);
    if (!roofBuckets.has(style.palette.roof)) roofBuckets.set(style.palette.roof, []);
    roofBuckets.get(style.palette.roof).push(capGeo);

    const parapetGeo = new THREE.ExtrudeGeometry(withCourts(shapeFromSceneRing(offsetSceneRing(sceneRing, 0.06))), { depth: 0.2, bevelEnabled: false });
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
  const glass = new THREE.MeshStandardMaterial({ color: 0x1c3340, roughness: 0.22, metalness: 0.34 });
  const frames = new THREE.MeshStandardMaterial({ color: 0xd8d0c2, roughness: 0.48, metalness: 0.16 });
  // All panes and frames are rotated boxes. Upload one box and a transform
  // per instance instead of expanding 24 vertices and 36 indices per box.
  // Keep the neighbourhood tiles for frustum culling.
  const unitBox = new THREE.BoxGeometry();
  const transform = new THREE.Object3D();
  function addWindowMesh(boxes, material, name) {
    if (!boxes.length) return;
    const mesh = new THREE.InstancedMesh(unitBox, material, boxes.length);
    boxes.forEach(([w, h, d, yaw, x, y, z], i) => {
      transform.position.set(x, y, z);
      transform.rotation.y = yaw;
      transform.scale.set(w, h, d);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
    });
    mesh.receiveShadow = true;
    mesh.name = name;
    group.add(mesh);
  }
  for (const tile of windowTiles.values()) {
    addWindowMesh(tile.glass, glass, 'osm-articulated-windows');
    addWindowMesh(tile.frames, frames, 'osm-articulated-mullions');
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
  // The interactive map supplies a separate, road-aware forest.
  if (!useEnvironmentTrees) addTrees(group, data, sampler, flatten);
  claimArticulatedOsmFacades(group);

  group.userData.sampler = sampler;
  group.userData.flatten = flatten;
  restoreLushHillsideTerrain(group, data);
  group.userData.campusData = data;
  if (typeof window !== 'undefined') window.__cuhkCampusRoot = group;
  group.userData.solidFootprints = solidFootprints;
  group.userData.buildingStats = { kept, skipped };
  // The smooth survey sampler differs from the visible triangle surface,
  // especially where a station pad meets the hillside. Interpolate using
  // the same diagonal as terrainGeo (top right to bottom left).
  const terrain = terrainGeo.getAttribute('position');
  const dx = terrain.getX(1) - terrain.getX(0);
  const dz = terrain.getZ(cols) - terrain.getZ(0);
  const read = k => terrain.getY(k);
  group.userData.getTerrainY = (x, z) => {
    const [e, s] = sceneToSurvey(x, z);
    const h = clinic.height(e,s) ?? valley.height(e,s) ?? teaching.height(e,s) ?? united.height(e,s) ?? newAsia.height(e,s) ?? stationCut.height(e,s) ?? stationHill.height(e, s) ?? yard.height(e,s) ?? stadium.height(e, s) ?? railCut.height(e,s) ?? field.height(e, s) ?? tennis.height(e, s) ?? courtHeight(e,s);
    if (h !== undefined) return h;
    const u = Math.max(0, Math.min(cols - 1, (x - terrain.getX(0)) / dx));
    const v = Math.max(0, Math.min(rows - 1, (z - terrain.getZ(0)) / dz));
    return triangleHeight(u, v, cols, rows, read);
  };
  group.userData.getGroundY = (x, z) => {
    const [east, south] = sceneToSurvey(x, z);
    if (east>290 && east<650 && south>=1640 && south<1840) return clinic.height(east,south);
    if (east>390 && east<612 && south>1610 && south<1640) return newAsia.height(east,south);
    // Sample the Chapel Road bend on the same triangles as the porch.
    if (east>380 && east<=390 && south>2110 && south<2180) return group.userData.getTerrainY(x,z);
    if (east>216 && east<305 && south>2097 && south<2160)
      return group.userData.getTerrainY(x,z);
    if (east>-430 && east<-290 && south>1620 && south<1780) return group.userData.getTerrainY(x,z);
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
