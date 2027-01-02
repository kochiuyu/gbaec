import { addInnoPortParking } from './innoport-parking.js';
import { innoPortY, stationBendY } from './landmarks/innoport-grade.js';
import { exitBEdge } from './scene/university-exit-b.js';
/**
 * Terrain-conforming CUHK campus roads, sidewalks, junctions, markings,
 * shuttle shelters, East Rail tracks and Tolo Highway.
 *
 * Survey metres match campus.js / Rev 91:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 */
import { finishSteps } from './progressive.js';
import * as THREE from 'three';
import { RED_BRIDGE_PATHS, redBridgeClearance, redBridgeRoad } from './red-bridge.js';
import { VILLAGE_LANE } from './landmarks/mong-hillside.js';
import { clinicGrade } from './landmarks/clinic-site.js';
import { chapel, chapelPoint } from './landmarks/chapel-site.js';
import { libraryCourtLevel } from './landmarks/library-grade.js';
import { COURT_DATUM, roadLevel, laneLevel } from './landmarks/teaching-site.js';
import { hostelDrive, lowerBend, crescent, roadSection } from './landmarks/ying-site.js';
import { pondBend } from './landmarks/lake-site.js';
import { campusAsphalt } from './campus-asphalt.js';
import { SILICON_BASE, SILICON_PODIUM, GREENWOOD_TOWERS } from './landmarks/silicon-lane.js';
import { surveyToScene, sceneToSurvey, isParkingRoof } from './campus.js';
import { LAI_PING_NORTH, LAI_PING_SOUTH, LAI_PING_ARM_HALF, LAI_PING_CENTRE, laiPingLandingY } from './campus-highways.js?roads=6';
import { pointInHighwayCorridor, MEDICAL_CIRCLE_Y, CHAK_CIRCLE_Y, westJunctionY, taiPoAccessY, chungChiEntryY, mainEntranceY } from './campus-highways.js?roads=6';
import { medicalPodiumY } from './landmarks/shaw-west.js';
import { inScienceParkFootprint } from './landmarks/science-park.js';

const SCALE = 0.55;
const STEP_M = 3.4;
const NAMED_STEP_M = 3.0;
const HERO = { east0: 575, east1: 790, south0: 2388, south1: 2720 };
const STATION_CORE = { east0: 548, east1: 640, south0: 2368, south1: 2568 };

function inSportsField(east, south) {
  if (east > 455 && east < 560 && south > 2175 && south < 2340) return true;
  // OSM Haddon-Cave stadium 386952421. Invented paths stay off the oval;
  // surveyed vehicle roads that run beside it are drawn through this box.
  if (east > 711 && east < 845 && south > 1729 && south < 1937) return true;
  return false;
}

// Harbour-dispatch Tolo Highway centrelines clipped to the CUHK survey window.
const TOLO_CARRIAGEWAYS = [
  { lanes: 4, points: [[119, 821], [260, 914], [591, 1145], [708, 1235], [760, 1285], [809, 1339], [860, 1414], [900, 1496], [918, 1546], [931, 1597], [945, 1660], [951, 1707], [957, 1757], [959, 1797], [957, 1864], [954, 1899], [936, 1998], [934, 2004], [877, 2315], [861, 2399], [852, 2452], [846, 2476], [838, 2517], [837, 2524], [790, 2769], [786, 2787]] },
  { lanes: 4, points: [[935, 1809], [934, 1734], [929, 1689], [926, 1663], [903, 1564], [876, 1487], [824, 1392], [781, 1335], [721, 1273], [686, 1242], [580, 1162], [340, 993], [109, 839]] },
  { lanes: 4, points: [[894, 2111], [926, 1942], [928, 1931], [934, 1886], [935, 1847]] },
  { lanes: 3, points: [[848, 2364], [868, 2260], [878, 2194], [882, 2177], [894, 2111]] },
];

// East Rail twin tracks past University Station, explorer east/south metres.
const EAST_RAIL_TRACKS = [
  [[677, 1266], [706, 1293], [734, 1321], [774, 1367], [805, 1411], [842, 1475], [872, 1545], [900, 1645], [910, 1727], [911, 1809], [907, 1855], [896, 1913], [881, 1962], [856, 2015], [823, 2066], [784, 2111], [735, 2157], [688, 2202], [649, 2243], [623, 2277], [600, 2320], [582, 2369], [577, 2390], [572, 2416], [569, 2459], [571, 2497], [577, 2535], [594, 2594], [609, 2630]],
  [[675, 1270], [703, 1295], [731, 1324], [768, 1367], [803, 1413], [838, 1475], [869, 1546], [895, 1645], [906, 1727], [907, 1792], [903, 1849], [892, 1913], [877, 1962], [852, 2014], [820, 2064], [780, 2108], [733, 2153], [685, 2199], [656, 2229], [633, 2257], [606, 2298], [590, 2332], [578, 2368], [573, 2389], [568, 2415], [566, 2445], [566, 2480], [572, 2532], [583, 2574], [605, 2629]],
];

// HK1980 local metres. Crossings are pinned to their own carriageway,
// including split roads by Science Park. © OpenStreetMap contributors,
// checked against Lands Department imagery. Use paired marks where only
// the crossing limits are identified. Exit B has its own graded geometry.
const CROSSINGS = [
  // Science Park and the northern approach
  ['86127517', 507.8, 747.7, 'zebra'], // 13270577378
  ['255891588', 391.5, 765.1, 'yellow'], // 2616048621
  ['86127487', 405.6, 769.2, 'yellow'], // 2616048619
  ['914973834', 400.7, 790.7, 'yellow'], // 7556406783
  ['255891587', 368.0, 795.4, 'yellow'], // 2616048618
  ['323784910', 383.6, 798.6, 'yellow'], // 2616048617
  ['323784944', 391.9, 807.6, 'yellow'], // 3305614979
  ['323785019', 409.4, 828.7, 'zebra'], // 13121321482
  ['138220803', 293.1, 876.7, 'zebra'], // 1092705533
  ['255891587', 300.1, 888.1, 'yellow'], // 10007237262
  ['935023457', 289.7, 890.6, 'yellow'], // 10007237261
  ['255891586', 311.1, 895.5, 'yellow'], // 10007237263
  ['138220802', 326.5, 898.0, 'zebra'], // 1092705532
  ['524519360', 282.9, 900.5, 'yellow'], // 10007237265
  ['255891581', 310.6, 905.1, 'yellow'], // 10007237264
  ['255891582', 303.9, 914.3, 'yellow'], // 10007237266
  ['390267252', 459.4, 917.2, 'zebra'], // 3305611248
  ['667720101', 154.0, 943.2, 'yellow'], // 6778586255
  ['188007447', 134.7, 953.9, 'yellow'], // 6778586253
  ['246067110', 627.6, 1042.5, 'limits'], // 1490222344
  ['86127486', 816.3, 1154.8, 'limits'], // 999598541
  // New Asia Circle opposite Friendship Lodge. The trees obscure the paint.
  ['157735086', 429.535, 1489.96, 'limits'], // LandsD 150001432
  // Yellow bars on both sides of the Leung Kau Kui entrance, and
  // across Central Avenue beside the planted island (7-NE-21B-5).
  ['136991884', -159.2, 1691.72, 'yellow'],
  ['136991884', -153.7, 1696, 'yellow'],
  ['191774777', -159.3, 1701.6, 'yellow'],
  // Central campus and University Avenue
  ['516258172', 5.55, 1697.2, 'yellow'], // LandsD 150007767, 7-NE-22A-1
  ['33412230', 436.4, 1707.7, 'yellow'], // 2270174329
  ['135191013', 496.3, 1722.8, 'limits'], // 13233200406
  ['195863152', 64.2, 1821.1, 'limits'], // 11133590330
  // The museum drive flares farther west in the model. Keep all the
  // bars on the through deck and clear of its overlapping approach.
  ['195863152', 106.9, 1823.5, 'yellow'], // 2023479741
  ['195863152', 194.2, 1838.8, 'yellow'], // Opposite the Lo Kwee Seong Pavilion
  ['33412273', 578.2, 1911.0, 'limits'], // 13233200432
  ['33412273', 660.3, 1929.8, 'zebra'], // 14206712232
  // Station Road and Chung Chi
  ['33278102', 656.2, 2137.9, 'yellow'], // 8571188962
  ['135097861', 677.4, 2139.9, 'yellow'], // 8571180604
  ['923320404', 338.2, 2227.8, 'limits'], // 13233153883
  ['33278110', 359.0, 2237.6, 'limits'], // 8571189250
  ['33278107', 428.4, 2317.2, 'limits'], // 13233153886
  ['33278151', 548.9, 2340.9, 'yellow'], // 8571180594
];

const CROSSING_HALF = 2 * SCALE;
function fitCrossings(sections, lines) {
  for (const [way,e,s,kind] of CROSSINGS) {
    const candidates = lines.filter((_,i) => sections[i].way === way);
    const hit = nearestOnLines(e,s,candidates);
    const road = sections[lines.indexOf(hit.line)];
    if (!road || hit.d*SCALE > road.half || inHero(e,s,1) || inRoadKeepClear(e,s)) continue;
    const {frames} = road;
    const from = frames[0].dist + CROSSING_HALF;
    const to = frames.at(-1).dist - CROSSING_HALF;
    if (to < from) continue;
    // At the split by Science Park take the complete crossing on one
    // section. A clipped end must never leave half a zebra on the road.
    const target = lerp(frames[hit.i].dist,frames[hit.i+1].dist,hit.t);
    const centre = Math.max(from,Math.min(to,target));
    (road.crossings ??= []).push({centre,kind});
  }
}

// The two flyover decks meet a second roundabout above Sui Cheung
// Street. Keep its southern exit and Science Park ramps at deck level
// until they are clear of the road underneath.
const CHAK_UPPER_CENTRE = [910.45, 2357.8];
const CHAK_UPPER_CIRCLE = new Set(['135716476', '435904524', '843154078']);
const CHAK_DECKS = new Set(['33277117', '537017449']);
const CHAK_SPANS = new Set([...CHAK_DECKS, ...CHAK_UPPER_CIRCLE,
  '33277081', '255891606', '843154079', '135716423']);
const MEDICAL_CIRCLE = new Set(['33277129', '390267241', '390267246', '1455460578']);
const MEDICAL_CENTRE_POINT = [775.55, 2335.85];
const MEDICAL_DRIVE = '750993065';
const MEDICAL_STREETS = new Set(['33276973', '230187897', '230187894']);
// OSM service roads around University Station, CYT and the Hyatt.
const STATION_TERMINUS_NORTH = [
  [630.2, 2441.8], [633.0, 2442.9], [637.9, 2444.2], [639.4, 2444.5],
  [687.5, 2456.3], [698.6, 2458.9], [702.7, 2460.8], [706.4, 2464.7],
  [708.2, 2469.1], [708.5, 2476.1], [706.7, 2481.5], [703.1, 2487.3],
  [712.1, 2489.9], [721.8, 2492.3], [740.7, 2497.2],
];
const STATION_TERMINUS_SOUTH = [
  [623.1, 2468.5], [627.9, 2467.4], [634.0, 2464.1], [639.1, 2459.4],
  [647.1, 2454.9], [675.2, 2461.7], [677.9, 2463.5], [680.7, 2469.4],
  [683.2, 2476.3], [686.6, 2481.3], [690.3, 2484.2], [703.1, 2487.3],
];
const STATION_BAY_INNER = [
  [639.1, 2459.4], [646.9, 2461.4], [680.7, 2469.4],
];
const STATION_BAY_OUTER = [
  [634.0, 2464.1], [642.3, 2466.3], [683.2, 2476.3],
];
const STATION_TERMINUS_LOOP = [
  [694.8, 2499.3], [690.9, 2504.0], [686.0, 2508.8], [680.2, 2512.7],
  [675.0, 2515.1], [672.7, 2515.8], [664.8, 2516.8], [656.1, 2516.1],
  [634.9, 2511.3], [619.7, 2507.8], [613.4, 2504.5], [608.9, 2500.5],
  [606.2, 2497.2], [602.5, 2489.5], [600.5, 2483.6], [599.4, 2479.2],
  [600.1, 2471.0], [603.9, 2459.9], [607.7, 2456.0],
];
const CHAK_CHEUNG_MC_TURN = [
  [687.5, 2456.3], [689.1, 2451.2], [690.1, 2447.2],
];
const TOLO_WEST_BUFFER = [
  [812, 2368], [808, 2424], [802, 2488], [787, 2556], [775, 2628], [762, 2708],
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hypot2(ax, az, bx, bz) {
  return Math.hypot(bx - ax, bz - az);
}

function pathLength(line) {
  let len = 0;
  for (let i = 0; i < line.length - 1; i++) {
    len += hypot2(line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]);
  }
  return len;
}

function distToSegment(px, pz, a, b) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / len2));
  return {
    d: Math.hypot(px - (a[0] + dx * t), pz - (a[1] + dz * t)),
    t,
    x: a[0] + dx * t,
    z: a[1] + dz * t,
  };
}

function nearestOnLines(east, south, lines) {
  let best = { d: Infinity, x: east, z: south, tx: 1, tz: 0, line: null };
  for (const line of lines) {
    for (let i = 0; i < line.length - 1; i++) {
      const hit = distToSegment(east, south, line[i], line[i + 1]);
      if (hit.d < best.d) {
        const dx = line[i + 1][0] - line[i][0];
        const dz = line[i + 1][1] - line[i][1];
        const len = Math.hypot(dx, dz) || 1;
        best = { d: hit.d, x: hit.x, z: hit.z, tx: dx / len, tz: dz / len, line, i, t: hit.t };
      }
    }
  }
  return best;
}

function inHero(east, south, pad = 0) {
  return east >= HERO.east0 - pad && east <= HERO.east1 + pad
    && south >= HERO.south0 - pad && south <= HERO.south1 + pad;
}

function inStationCore(east, south) {
  return east >= STATION_CORE.east0 && east <= STATION_CORE.east1
    && south >= STATION_CORE.south0 && south <= STATION_CORE.south1;
}

function scienceParkPodiumY(getGroundY) {
  let top = -Infinity;
  for (let east = 340; east <= 1040; east += 40) {
    for (let south = 680; south <= 1340; south += 40) {
      if (!inScienceParkFootprint(east, south, 0)) continue;
      const [x, z] = surveyToScene(east, south);
      const y = getGroundY(x, z);
      if (Number.isFinite(y) && y > -4 && y < 4) top = Math.max(top, y);
    }
  }
  return Number.isFinite(top) ? top + 0.18 : 0.18;
}

// Plaza pads start at landmark podiumY + 0.15. extrudeRing enforces a 0.20 m
// minimum depth, so the granite top is about podiumY + 0.35. Lift the Science
// Park road ground so carriageways, kerbs and markings sit visibly above that.
const SCIENCE_PARK_SURFACE_LIFT = 0.40;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function dedupe(line, eps = 0.4) {
  const out = [];
  for (const p of line) {
    if (!out.length || hypot2(out[out.length - 1][0], out[out.length - 1][1], p[0], p[1]) >= eps) {
      out.push([p[0], p[1]]);
    }
  }
  return out;
}

function isClosed(line) {
  return line.length > 3 && hypot2(line[0][0], line[0][1], line[line.length - 1][0], line[line.length - 1][1]) < 2.5;
}

// Keep the existing junctions. The dormitory access lane must pass through
// an 8 m gap beneath the footbridge, then turn north of Yat Sen Hall.
const WEST_CIRCUIT = '561427003';
const SHAW_LANE = '135313707';
const SHAW_TURN = '135313706';
// HK Lands Department orthophoto, local HK1980 east/south metres.
// Split each circle at the actual feeder bearings. Keep the shared
// endpoints in sync with the walk graph and Shaw shuttle leg boundaries.
function rotaryArc([e, s], radius, start, end, steps) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const theta = (start + (end - start) * i / steps) * Math.PI / 180;
    return [+(e + radius * Math.cos(theta)).toFixed(2), +(s + radius * Math.sin(theta)).toFixed(2)];
  });
}
const SHAW_CENTRE = [-295.7, 1383];
const SHAW_RETURN = { id: '195669016', points: rotaryArc(SHAW_CENTRE, 9.1, 17, 148, 5) };
const SHAW_EAST = SHAW_RETURN.points[0];
const SHAW_WEST = SHAW_RETURN.points.at(-1);
const SHAW_TURN_Y = 35.62;
const SHAW_HOSTEL_ACCESS = '230172684';
const SHAW_ROADS = new Set([WEST_CIRCUIT, SHAW_LANE, SHAW_TURN, SHAW_RETURN.id, SHAW_HOSTEL_ACCESS]);
const BETHLEHEM_DRIVE = '135193914';
const HALL_FOUR_LOOP = '746662492';
const HALL_FOUR_ENTRY = { id: '746662492-entry', points: [[14, 1260], [19.1, 1256.3]] };
const RESIDENCE_WEST_DRIVE = '230131248';
const RESIDENCE_LANE_ONE = '33412129';
const RESIDENCE_LANE_TWO = '135264403';
const VILLAGE_PATH = '135191013';
const SINGLE_LANE_HALF = 1.05;

const NEW_ASIA_ROAD = '43391368';
const CENTRAL_AVENUE_EAST = '893061087';
const EAST_BLOCK_DRIVE = '696387733';
const SCIENCE_JUNCTION = [427.6, 1780];
const LEUNG_KAU_KUI_LOOP = '544782538';
const FUNG_KING_HEY_SPUR = '544782541';
const FUNG_KING_HEY_DRIVE = '191774777';
const FUNG_KING_HEY_LANES = new Set([FUNG_KING_HEY_DRIVE, LEUNG_KAU_KUI_LOOP, FUNG_KING_HEY_SPUR, '230238512']);
const LIBRARY_RETURN = '135266017';
const STATION_ROAD = '135097861';
// The bundled way combines the campus ramp (33412445) and the
// elevated portion of No. 2 Bridge (134820392).
const NO_2_BRIDGE = '33412445';
const BRIDGE_EAST = '134820394';
const BRIDGE_ACCESS = new Set([NO_2_BRIDGE, BRIDGE_EAST, '134820399', '778031838']);
// The two narrow splitter islands on the United and Residence Road
// approaches are separate one-way lanes, not hairpins.
const UNITED_ARCS = new Set(['1560458329', '1560458333', '1560458336']);
const UNITED_OUT = { id: '1560458326', points: [
  [-94, 1641.6], [-99.2, 1638.1], [-102.1, 1636.8], [-105.8, 1635.3], [-110.9, 1634.1],
] };
const RESIDENCE_OUT = { id: '1560458328', points: [
  [-114.4, 1623.2], [-112, 1620.3], [-110.9, 1617.6], [-109.5, 1612.8],
] };
const UNITED_SPLITS = new Set([UNITED_OUT.id, RESIDENCE_OUT.id, '1560458325', '1560458327']);
const RESIDENCE_SOUTH = '157735105';
const CENTRAL_OUTER = '136991884';
const CENTRAL_INNER = { id: '516258173', points: [
  [-110.9, 1634.1], [-117.7, 1635.8], [-123.8, 1638.1], [-128.4, 1640.2],
  [-134.8, 1644.9], [-138.9, 1649.7], [-141.6, 1653.9], [-143.7, 1659],
  [-144.4, 1665], [-144, 1671.6], [-142.2, 1676.6], [-138.8, 1681.6],
  [-135.5, 1685.4], [-129.1, 1690.1], [-113.1, 1697],
] };
const UNITED_ARMS = new Set([CENTRAL_INNER.id, ...UNITED_ARCS, ...UNITED_SPLITS, RESIDENCE_SOUTH, CENTRAL_OUTER]);
const UNITED_ROAD = '33412236';
// Narrow drives visible on the Lands Department orthophotos. Keep
// them in the road network for junction fitting, picking and ground walks.
const CHENG_COURT = { id: 'cheng-court', points: [
  [57.2, 1561], [58.4, 1558.2], [61, 1556.8], [71, 1556.8], [95, 1556.6],
  [109, 1556.2], [125, 1555.3], [136, 1555.1],
] };
const HALL_COURT = { id: 'postgraduate-court', points: [
  [800, 1652], [801.4, 1655.1], [803.9, 1656.7], [808, 1657], [817, 1657],
] };
// Short spur between the opposing roofs at Residences 12 and 13.
const RESIDENCE_COURT = { id: 'residence-court', points: [
  [265.6, 1209.4], [269, 1207.5], [274, 1204.9], [281.9, 1200.7],
] };
const COURT_DRIVES = new Set([CHENG_COURT.id, HALL_COURT.id, RESIDENCE_COURT.id]);
const UNITED_CRESCENT = '135193911';
const TSANG_DRIVE = '135193915';
const LEE_WOO_SING_LOOP = '742501024';
const LEE_WOO_SING_GATE = '743073451';
const RESIDENCE_THREE = '230177060';
const RESIDENCE_MAIN = '561528296';
const CHAN_HOSTEL_LANE = '544786706';
const UC_STAFF_DRIVE = '546379281';
const RESIDENCE_LANES = new Set([TSANG_DRIVE, CHAN_HOSTEL_LANE, UC_STAFF_DRIVE, LEE_WOO_SING_LOOP, LEE_WOO_SING_GATE,
  '135265377', '135265378', '135265379', '191736678', '191737073', '191737074',
  '230172580', '696387718', '696387719', '1535847593', '135264902', '544786705']);
const RESIDENCE_APPROACH = '1535847592';
const AREA_39_CIRCLE = '561427005';
const AREA_39_CENTRE = [90.25, 1039.1];
const CHU_DRIVE = '746876508';
const CHU_CIRCUIT = new Set([AREA_39_CIRCLE, CHU_DRIVE, '188007448', '188007447', '323784908']);
const NORTH_CIRCUIT = '561427011';
const STORES_LANE = '545780237';
const EAST_CIRCUIT = '188007443';
const HALL_ONE_DRIVE = '43317747';
const HALL_ONE_CIRCLE = '195907456';
const HALL_ONE_CENTRE = [800.1, 1642.6];
// OSM way 772869176 connects the small service yard to the Hall 1 lane.
const ESTATES_DRIVE = { id: '772869176', half: SINGLE_LANE_HALF, points: [[850.4, 1739.9], [849.9, 1715.2]] };
const EAST_CIRCUIT_ROADS = new Set([EAST_CIRCUIT, NORTH_CIRCUIT, STORES_LANE, HALL_ONE_DRIVE, HALL_ONE_CIRCLE, ESTATES_DRIVE.id]);
const CLINIC_SOUTH = '135191008';
const CLINIC_NORTH = '955764559';
const CLINIC_CIRCLE = '1094671004';
const CLINIC_CENTRE = [591.9, 1731];
const CLINIC_SPUR = '191731770';
const CLINIC_ROAD = new Set([CLINIC_SOUTH, CLINIC_NORTH, CLINIC_CIRCLE, CLINIC_SPUR]);
const CHENG_MING_LINK = '43391397';
const CHENG_MING_CIRCLE = '191906086';
const CHENG_MING_CENTRE = [639.5, 1520.5];
const NEW_ASIA_NORTH = '157735086';
const HUMANITIES_FORK = [309.44, 1498.57];
const NEW_ASIA_AISLE = '970266665';
const NEW_ASIA_AISLE_JOIN = [500, 1521.8];
const NEW_ASIA_SOUTH = '561427008';
const CHENG_MING_SPUR = '135905417';
const NEW_ASIA_TURNS = new Set([
  NEW_ASIA_NORTH, NEW_ASIA_SOUTH, CHENG_MING_SPUR, CHENG_MING_LINK, CHENG_MING_CIRCLE, '135905416', '561810755', '970266664', NEW_ASIA_AISLE,
]);
const MORNINGSIDE_DRIVE = '205165369';
// The bundled line doubles back at the nose of the traffic island.
// OSM 561528297 and 135097862 are separate one-way carriageways.
const AVENUE_IN = { id: '561528297', points: [
  [800.5, 1958.2], [794.7, 1953.3], [790.3, 1951.2], [785.5, 1949.7], [755.5, 1946.7],
] };
const AVENUE_OUT = '135097862';
const STATION_CIRCLE_NORTH = '205165368';
const AVENUE_FORK = new Set([AVENUE_IN.id, AVENUE_OUT, STATION_CIRCLE_NORTH]);
const UNIVERSITY_APPROACH = '33412273';
const SH_HO_DRIVE = '189186735';
const AVENUE_BRANCHES = new Set([UNIVERSITY_APPROACH, SH_HO_DRIVE, '43317746', '135020312']);
const SH_HO_TURN = [520.9, 1892.9];
const CHAPEL_ROAD = '191725162';
const CHUNG_CHI_LOWER = '33277726';
const CHUNG_CHI_MIDDLE = '923320404';
const CHUNG_CHI_SERVICE = '135098354';
const CHUNG_CHI_UPPER = '135098350';
const CHUNG_CHI_MAIN = new Set([CHUNG_CHI_LOWER, CHUNG_CHI_MIDDLE, CHUNG_CHI_UPPER]);
const CHUNG_CHI_GATE = [357.8, 2298.1];
const POMMERENKE_BRIDGE = '230129217';
const POMMERENKE_TURN = [403.6, 1991.2];
const MOORE_DRIVE = '230129222';
const MOORE_TURN = [488.3, 2072.2];
// Residential service drives have tighter clearances than the main
// roads. Half widths in survey metres, keeping the full wall setback.
const ESTATE_DRIVES = new Map([
  ['157658087', 2.7], ['1361374672', 2], ['1185438246', 2.9], ['1185438245', 3.1],
  ['599638043', 2.6], ['655057312', 2.6], ['688206553', 1.95],
  ['723796952', 1.95], ['751038766', 2.3], ['751038769', 1.95],
]);
const POND_NORTH = '33278102';
const POND_RESIDENTIAL = '33412221';
const POND_SOUTH = '33278107';
const HO_TIM_FORK = '1379114318';
const HO_TIM_LINK = '33278110';
const POND_THROUGH = '1379114317';
const POND_ACCESS = new Set([POMMERENKE_BRIDGE, MOORE_DRIVE, POND_NORTH, POND_RESIDENTIAL]);
const POND_WEST = new Set([POND_SOUTH, HO_TIM_FORK, HO_TIM_LINK, POND_THROUGH]);
const STATION_WEST = '33278151';
const INNOPORT_DRIVE = '142226522';
// OpenStreetMap service yard west of the railway. The north loop meets
// the InnoPort drive twice. Neither arm crosses the platforms into the
// Chak Cheung Street terminus on the other side of the tracks.
const INNOPORT_YARD = [
  { id: '142226519', points: [[504.5, 2405.2], [522, 2402.3], [530, 2401], [534.8, 2400.2], [538.7, 2401.1], [541, 2404.6], [541.8, 2409.5], [542.8, 2416.1]] },
  { id: '142226520', points: [[542.8, 2416.1], [533.6, 2417.6], [507.3, 2422]] },
  { id: '1379216867', points: [[542.8, 2450.5], [533.6, 2417.6]] },
  { id: '1379216868', points: [[542.8, 2416.1], [542.8, 2450.5]] },
  { id: '839052619', points: [[542.8, 2450.5], [545.4, 2464.5]] },
];
const INNOPORT_LANES = new Set([INNOPORT_DRIVE, ...INNOPORT_YARD.map((road) => road.id)]);
const STATION_RETURN = '135097860';
const STATION_CIRCLES = new Map([
  ['195668869', [571.2, 2295.7]],
  [STATION_CIRCLE_NORTH, [808.5, 1952.5]],
]);
const STATION_CIRCLE_CENTRES = [...STATION_CIRCLES.values()];
// These ways split a single carriageway around the traffic islands.
// Giving each its own pair of sidewalks closes the adjoining lanes.
const CHAK_CENTRE = [900, 2551];
const CHAK_CIRCLE = new Set(['41384825', '435904515', '600387032']);
const CHAK_ARMS = new Set(['1160541673', '1160541675', '524522013', '524522014', '843154082', '41384803']);
// The packet joins the one-way slip at the south fork to the
// two-way street under the flyover. Give each its own lane width.
const SUI_SLIP = { id: '843154081', points: [
  [915.6, 2429], [920.8, 2442.5], [923.9, 2451.3], [931.6, 2468.5],
] };
const SUI_LOWER = '843154080';
const SUI_LANES = new Set([SUI_SLIP.id, '41384803', '255891617', '255891753', '255891754', '843154083']);
// Separate the two one-way legs around the Yat Cheung splitter.
const YAT_EXIT = { id: '843154085', points: [
  [975.5, 2381.8], [969.6, 2379.2], [966.6, 2378.4], [964.1, 2378.1], [960.9, 2378], [954, 2378.2],
] };
const YAT_SPINE = '843154084';
const YAT_LANES = new Set([YAT_EXIT.id, '135716473', '978030073']);
// The one-way research court and the last leg of the access road
// share an end node. The combined line turns back across itself.
const RESEARCH_LOOP = { id: '1361096528', points: [
  [829.6, 2194.2], [817.7, 2183], [798.2, 2166], [786.6, 2155.1], [782.5, 2150.8],
  [781.9, 2148.4], [782.6, 2146.4], [786.7, 2142.3], [790.8, 2138.3],
  [793.3, 2137.2], [795.9, 2138.5], [800.1, 2142.6], [812.4, 2154.9], [831.1, 2172.3],
] };
const NO_1_BRIDGE = '41384948';
const RESEARCH_DRIVES = new Set([RESEARCH_LOOP.id, '41384949', '41384950', '134820396', '1230610504']);
// The bundled road combines two ways at the three-arm junction.
// Give the narrow village lane its own kerb and hillside profile.
// Split the T at its mapped node. Smoothing both directions as
// one line would fold the inner edge of the turn through the drive.
const VILLAGE_SPUR = { id: '517791859-north', points: [
  [-241.1, 1780], [-236.2, 1770.5], [-228.7, 1754.1],
] };
const VILLAGE_FORKS = new Set([VILLAGE_SPUR.id, '517791858', '517791859', '1201096772']);
const WEST_VILLAGE = '517791860';
const VILLAGE_RETURN = { id: '1201096778', points: [
  [-199.9, 1797.3], [-191.7, 1795.2], [-181.3, 1793.4], [-172.7, 1795.3],
  [-160.8, 1799], [-151.7, 1799.75], [-147.6, 1802.6], [-144.3, 1806.6],
  [-139.8, 1808.5], [-133.1, 1809.1], [-126.8, 1807.1], [-120.3, 1803.2],
  [-111.7, 1797.3], [-101.8, 1794.5], [-93.1, 1792.7], [-83.1, 1779.2], [-74.8, 1774],
] };
const HIGH_VIEW = '157735257';
const HIGH_VIEW_GATE = '746662468';
const HIGH_VIEW_CIRCLE = '746662469';
const HIGH_VIEW_CENTRE = [-172.8, 2032];
// The two service lanes meet at the end of the Tai Po access.
const TAI_PO_ENTRY = '955764580';
const TAI_PO_RETURN = { id: '299581804', points: [
  [292.8, 2347.5], [287.3, 2341.6], [276.3, 2328.5], [267.6, 2318.7], [253.7, 2303.4],
  [246.2, 2294.7], [242.4, 2290.2], [239.3, 2288.4], [236.5, 2288], [233.8, 2288.3],
  [230.1, 2289.8], [220.5, 2297.6],
] };
const CHUNG_CHI_SLIP = '751059033';
const WEN_LIN_DRIVE = '192925905';
const TAI_PO_LANES = new Set([WEN_LIN_DRIVE, '299581726', TAI_PO_ENTRY, TAI_PO_RETURN.id, '299581785']);
const SUI_CHEUNG_STREET = '524522015';
const SUI_SOUTH = '41384915';
const KIU_HA = '41384930';
// This shared two-way leg separates the southbound bypass from
// the one-way entry and exit at the south edge of the circle.
const SUI_SHARED = { id: '1160541676', points: [[912, 2616.8], [912.1, 2604], [911.6, 2593.7]] };
const CHAK_SOUTH = new Set([
  ...CHAK_CIRCLE, ...CHAK_ARMS, SUI_SHARED.id, SUI_SOUTH, SUI_CHEUNG_STREET, KIU_HA,
]);
// Each direction is an independent OSM way. Both run with the median
// on their positive normal. Reserve a single footway on each outer edge.
// The east service drive and 5E return fit one traffic lane.
const EAST_SERVICE = new Set(['135716477', '135787435', '135787398', '135787408', '135787441', '1361076151']);
const INNOCELL_ACCESS = new Set(['135787429', '135787437', '936115305']);
const PARK_ROUNDABOUT = new Set(['390267244', '830632217']);
const PARK_CENTRE = [908.9, 1170.4];
const PARK_APPROACH = new Set(['936110789', '936110790', '936110793', '255891605', ...PARK_ROUNDABOUT]);
const PARK_NORTH_PAIR = new Set(['437736243', '437804581', '255891602', '936110796',
  '437804578', '255891583', '255891584']);
// OSM 1327028913 and 1327028917 are separate arms. The packet
// joined them into a self-intersecting path between 10W and 18W.
const WEST_LOADING = {
  id: '1327028917',
  points: [[560.6, 978.7], [578.3, 954.9], [585.7, 945.5], [590.4, 939.9],
    [593.5, 938.2], [596.4, 938.9], [600.7, 942.1], [602.6, 945.8],
    [602.4, 949.3], [600.2, 954.7], [591, 967.9], [581.8, 980.7], [577, 987.5]],
};
const WEST_ARCADE = '323784997';
// The original way combines the avenue and a full lap of the
// island. Keep the approach separate so each arc can use radial edges.
const WEST_CIRCLE = '246067109';
const WEST_CENTRE = [735.05, 1109.45];
const WEST_FRONT = {
  id: '246067110',
  points: [[572.9, 1001.2], [607.1, 1026.9], [627.6, 1042.5], [645.8, 1055.8],
    [665, 1069.9], [673, 1076], [679.5, 1080.6], [683.1, 1082.9], [687.1, 1085.15],
    [690.4, 1086.9], [703.7, 1093.8],
    [717.9, 1101], [727, 1105.5]],
};
const PARK_EAST_AVE = '86127517';
const PARK_AVENUES = new Set([PARK_EAST_AVE, WEST_CIRCLE, WEST_FRONT.id, '86127486', '390267252', '255891609', '1327028915']);
// The bundled way at 5E doubles back at both ends. Trace the two
// entrances to the mapped tunnel mouths separately at surface level.
const PARK_RAMP_ARMS = [
  { id: '1361076157', points: [[880.4, 1001.5], [888.4, 1010.3],
    [898.1, 1020.7], [905.2, 1027.6], [916.7, 1042.6], [921.2, 1047.6]] },
  { id: '1361076154', points: [[926.5, 1056.5], [930.4, 1062.1],
    [939.7, 1080.6], [947.8, 1096.9], [950.8, 1103.2],
    [952.1, 1108.6], [952.8, 1114.7]] },
];
const PARK_SERVICE = new Set(['135787448', ...PARK_RAMP_ARMS.map((arm) => arm.id),
  '1427254802', '1427254803', '135787444',
  '1326178883', '1326178884', '1326179401', '1326179402',
  '135787422', '135787401', '244423108', '1326087923',
  '174307343', '246067111', '246067107',
  '1346014664', '246067108', '1327028918', '1327028920',
  '1345790052', '135787431', '135787402', '135787399',
  WEST_LOADING.id, '1327028913', '323785000', '323785014',
  '323785019', '323785007', '323785013']);
// The bundled roads stop at the north edge of the terrain grid.
// Finish both carriageways on the Science Park podium and tie East
// Avenue to the turning circle by 22E (OSM Fo Yin Road).
// The road packet ends at the western map cut on only one side.
// Stop the opposite carriageway on the same cross-section.
const CHONG_WESTBOUND = { id: '962850267', points: [
  [169.1, 824.6], [101.2, 777.1], [33.3, 729.7],
] };
const CHONG_TURN = '914973826';
const CHONG_CENTRE = [186.4, 776.5];
const CHONG_ACCESS = { id: '914973827', points: [
  [182.8, 785], [171.3, 800.6], [170.3, 802], [166.3, 808],
] };
const FO_YIN_CIRCLE = '86127478';
const FO_YIN_CENTRE = [481.45, 660.05];
const FO_YIN_NORTH = [
  { id: FO_YIN_CIRCLE, points: [
    [473.1, 672], [470, 669.2], [467.9, 665.6], [466.9, 661.6], [467, 657.4],
    [468.4, 653.4], [470.9, 649.9], [474.3, 647.4], [478.2, 645.8], [482.5, 645.5],
    [486.6, 646.4], [490.3, 648.5], [493.5, 651.8], [495.5, 655.9], [496.1, 660.4],
    [495.2, 664.9], [493, 669], [489.7, 672.1], [485.5, 674], [480.9, 674.6],
    [476.8, 673.9], [473.1, 672],
  ] },
  { id: '914973831', points: [[480.9, 674.6], [471.4, 681.1]] },
  { id: '914973832', points: [[461.2, 671.7], [466.9, 661.6]] },
  { id: '936110794', points: [[475.9, 726.5], [465.6, 719.1], [450.9, 708.9]] },
];
const FO_YIN_PAIR = new Set([CHONG_WESTBOUND.id, '766469790', '914973831', '914973832', '135716435', '255891585', '255891586', '255891587',
  '524519360', '935023457', '962850265', '86127487', '255891588', '323784910']);
const FO_YIN_LINKS = new Set([CHONG_TURN, CHONG_ACCESS.id, FO_YIN_CIRCLE, '936110794', '138220802', '138220803', '1481293106', '962850266', '255891608',
  '323784943', '323784944', '914973834', '1213043953']);
const CHONG_SAN = new Set(['255891581', '255891582']);
// At the Ma Liu Shui ferry access the west carriageway has a
// separate one-way slip. Preserve the strip between the branches.
const PIER_SLIP = '843154086';
const PIER_ACCESS = '456201104';
const PIER_PAIR = new Set(['456201103', '1190134682']);
const PARK_CROSSING = '135716490';
const PARK_SPINE = new Set(['41384754', '86127470', '255891603', '456201102']);
const SCIENCE_PARK_PAIR = new Set([...PIER_PAIR, ...CHONG_SAN, ...PARK_NORTH_PAIR, ...PARK_SPINE]);
const WATER_SPORTS_ACCESS = '1361074256';
const WATER_SPORTS_SOUTH = '299581761';
const WATER_SPORTS_CROSSING = '299581725';
const MARINE_EXIT = '1539507005';
const MARINE_ENTRY = { id: '1539507006', points: [
  [996.3, 1767.8], [992.4, 1767], [989.3, 1766], [986.9, 1764.5],
  [984.7, 1762.5], [982.7, 1759.3], [981.5, 1755.6],
] };
const SHORE_DRIVES = new Set([
  WATER_SPORTS_ACCESS, WATER_SPORTS_SOUTH, WATER_SPORTS_CROSSING, MARINE_EXIT, MARINE_ENTRY.id,
]);
const BIOTECHNOLOGY_SOUTH = '778031838';
const BIOTECHNOLOGY_CIRCLE = '908022482';
const BIOTECHNOLOGY_CENTRE = [915.8, 1368.3];
const BIOTECHNOLOGY_RING = [
  ...rotaryArc(BIOTECHNOLOGY_CENTRE, 8.45, 158, 307, 9),
  ...rotaryArc(BIOTECHNOLOGY_CENTRE, 8.45, 307, 518, 12).slice(1),
];
const BIOTECHNOLOGY_ENTRY = BIOTECHNOLOGY_RING[9];
// The local packet continues straight out of the circle. Give the
// two-way approach independent edges at the entry and exit.
const BIOTECHNOLOGY_APPROACH = { id: '1076577837', points: [
  [903.9, 1451.3], [895.1, 1434.8], [890, 1427.9], [886, 1422.6], [882.4, 1411.4],
  [879, 1401.5], [877.2, 1394.6], [878.4, 1390.2], [881, 1387.3], [887, 1379],
  [892.3, 1375.4], BIOTECHNOLOGY_RING[0],
] };
const BIOTECHNOLOGY_SPUR = '1017146983';
const BIOTECHNOLOGY_ROADS = new Set([
  BIOTECHNOLOGY_CIRCLE, BIOTECHNOLOGY_APPROACH.id, BIOTECHNOLOGY_SPUR, '1017146984', '135716494',
]);
const FULTON_DRIVE = '527663052';
const ADMIN_DRIVE = '135266018';
// The pool entrance is the third arm of the Administration junction.
// Keep the 90 degree turn out of the through carriageway.
const POOL_ENTRY = { id: '527663053', points: [
  [29.5, 1887], [25.6, 1895.8], [21.3, 1904.3], [17, 1907.6], [11.9, 1909.2],
  [6.5, 1909], [-1.2, 1904.7], [-5.5, 1899], [-7, 1893], [-7.4, 1884],
  [-6.7, 1871], [-5.8, 1859.7],
] };
const ADMIN_LANES = new Set([FULTON_DRIVE, ADMIN_DRIVE, POOL_ENTRY.id]);
const ART_MUSEUM_DRIVE = '135265604';
const CENTRAL_AVENUE_WEST = '516258172';
const CENTRAL_AVENUE_NORTH = '33412230';
// The island below Library Boulevard has two one-way arcs, followed
// by a two-way descent to the Four Pillars entrance.
const LIBRARY_SLIP = '134410445';
const UPPER_AVENUE = '195863152';
const MAIN_GATE_IN = '544781239';
const MAIN_GATE_OUT = { id: '544781244', points: [
  [-86.2, 1833], [-86.8, 1836.6], [-88.4, 1839.8], [-93.4, 1843.7], [-101, 1848.3], [-116.5, 1854.5],
] };
const MAIN_GATE_RAMP = { id: '544781247', points: [
  [-116.5, 1854.5], [-130.4, 1864], [-141, 1873.6], [-146.7, 1879.6], [-148.12, 1883.27], [-149.4, 1887.2],
  [-155.1, 1901.2], [-159.4, 1914.1],
] };
const MAIN_GATE_ROADS = new Set([LIBRARY_SLIP, UPPER_AVENUE, MAIN_GATE_IN, MAIN_GATE_OUT.id, MAIN_GATE_RAMP.id, ART_MUSEUM_DRIVE]);
const LIBRARY_WEST = '33412231';
const LIBRARY_EAST = '33412235';
const LIBRARY_ROADS = new Set([CENTRAL_AVENUE_WEST, LIBRARY_WEST, LIBRARY_EAST, LIBRARY_RETURN]);
const CENTRAL_CLIMB = new Set([CENTRAL_AVENUE_EAST, CENTRAL_AVENUE_NORTH, NEW_ASIA_ROAD]);
const POSTGRADUATE_DRIVE = '667720101';
const POSTGRADUATE_LOOP = '667720100';
const POSTGRADUATE_ROADS = new Set([POSTGRADUATE_DRIVE, POSTGRADUATE_LOOP]);
const BIOMEDICAL_NORTH = '561427004';
const BIOMEDICAL_SOUTH = '188007441';
// The two-way drive (722648435 and 1496099262) meets both
// ends of the one-way return, independent of the curved arm.
const BIOMEDICAL_APPROACH = { id: '722648435', points: [
  [145.2, 937.8], [88.7, 897.9], [13.8, 844.9], [-1.9, 833.9],
] };
const BIOMEDICAL_LOOP = '561427009';
const BIOMEDICAL_SERVICE = '667721964';
const BIOMEDICAL_ROADS = new Set([
  BIOMEDICAL_NORTH, BIOMEDICAL_APPROACH.id, BIOMEDICAL_LOOP, BIOMEDICAL_SERVICE, BIOMEDICAL_SOUTH,
]);
const SCIENCE_SERVICE = '135265605';
const ENGINEERING_SERVICE = '135312911';
const SCIENCE_LANES = new Set(['1424818903', SCIENCE_SERVICE, EAST_BLOCK_DRIVE, ENGINEERING_SERVICE, '230129215']);
const CHUNG_CHI_HOSTELS = '201907992';
const YING_DRIVE = 'ying-lin-drive';

const CHEUNG_SHUE_TAN = '157735220';
const VILLAGE_LINK = '299581702';
const CHEUNG_TAI = '157735226';
const CHEUNG_TAI_JUNCTION = [-264.4, 1101.4];
const CHEUNG_TAI_LANDING_M = 10;
const VILLAGE_BEND = new Set([CHEUNG_SHUE_TAN, '935023446', '935023447']);

// Lai Ping Road splits around a narrow island, rejoins, then splits
// again on the descent. Keep each shared section in the mesh only once.
const LAI_PING_MAX_FALL = .3;
const LAI_PING_EXIT = '214590802';
const LAI_PING_ENTRY = '214589617';
const LAI_PING_WEST = [466.5, 2647.8];
const LAI_PING_JOIN = [485.8, 2654.7];
const LAI_PING_FORK = [513.9, 2666.5];
// Clockwise arcs through the six road mouths. Retain the intermediate
// mapped vertices so the approaches meet the ring at a common sample.
const LAI_PING_ARCS = [
  { id: '1365978933', points: [[537, 2675.5], [536, 2673.2], [535.4, 2670.4],
    [535.7, 2667.4], [536.5, 2665]] },
  { id: '1365978934', points: [[536.5, 2665], [538, 2663.2], [540, 2661.7],
    [542.6, 2660.7], [545.1, 2660.5], [547.4, 2660.7], [549.7, 2661.7],
    [551, 2662.7], [553.1, 2664.8]] },
  { id: '1064213938', points: [[553.1, 2664.8], [553.7, 2666.6], [554.2, 2668.5],
    [554.2, 2670.6], [553.8, 2672.7], [553.2, 2674.1], [551.9, 2676],
    [550.8, 2677], [549.5, 2678], [548, 2678.6], [546.2, 2679.1],
    [544, 2679.1], [541.9, 2678.7], [540.2, 2678], [538.8, 2677], [537, 2675.5]] },
];
const LAI_PING_RING = new Set(LAI_PING_ARCS.map((r) => r.id));
const LAI_PING_ARMS = [
  { id: '214589608', points: [[540, 2661.7], [544.9, 2655.6], [547.2, 2651.1], LAI_PING_NORTH] },
  { id: '214589620', points: [LAI_PING_NORTH, [554.7, 2652.3], [554.7, 2655.6],
    [554.7, 2658], [553.1, 2664.8]] },
  { id: '214589611', points: [[553.8, 2672.7], [556.9, 2677.1], [559.3, 2681.6],
    [560.4, 2684], LAI_PING_SOUTH] },
  { id: '584589616', points: [LAI_PING_SOUTH, [550.9, 2689.3], [549.1, 2687.4],
    [546.8, 2684.7], [541.9, 2678.7]] },
];
const LAI_PING_TURNS = new Set(LAI_PING_ARMS.map((r) => r.id));
const LAI_PING_LINKS = [
  ...LAI_PING_ARCS, ...LAI_PING_ARMS,
  { id: '1365978923', points: [LAI_PING_WEST, [470, 2647.1], [473.1, 2647.1],
    [478.2, 2648.9], [481.7, 2650.8], LAI_PING_JOIN] },
  { id: '1365978920', points: [LAI_PING_JOIN, [479.4, 2655], [476.3, 2653.7],
    [471.4, 2651.6], LAI_PING_WEST] },
  { id: '1365978928', points: [LAI_PING_FORK, LAI_PING_JOIN] },
];
const LAI_PING_LANES = new Set([LAI_PING_EXIT, LAI_PING_ENTRY, ...LAI_PING_TURNS, '1365978923', '1365978920']);

const POK_YIN_CENTRE = [-155.9, 954.7];
// Lands Department imagery puts the island kerb about 4.4 m from
// the centre and the outside edge about 15.6 m away. Keep the
// mapped bearings and share each new midline knot with its approach.
function pokYinRim([e, s]) {
  const [cx, cs] = POK_YIN_CENTRE;
  const scale = 10 / Math.hypot(e - cx, s - cs);
  return [cx + (e - cx) * scale, cs + (s - cs) * scale];
}

// The two one-way legs meet at the northern tip of the divider.
// Treating them as a continuous hairpin folds the inner road edge.
const POK_YIN_FORK = [-175.6, 889.5];
const POK_YIN_OUT = {
  id: '721592479',
  points: [[-161.2, 944.9], [-160.6, 943], [-159.4, 939.1], [-158.8, 936.1],
    [-158.8, 933], [-159.3, 930], [-159.9, 925.6], [-161.2, 921.2],
    [-166, 910.6], [-170.8, 900.1], POK_YIN_FORK],
};
const POK_YIN_LANES = new Set(['721592478', POK_YIN_OUT.id]);

const YAU_KING_FORK = [-213.3, 933.9];
const YAU_KING_OUT = {
  id: '721592485',
  points: [[-165.7, 960], [-173.5, 957.7], [-181, 954.8], [-188.3, 951.3],
    [-190.2, 950.2], [-197.1, 946.2], [-205.5, 940.4], YAU_KING_FORK],
};
const YAU_KING_LANES = new Set(['721592484', YAU_KING_OUT.id]);
const POK_YIN_ARCS = new Set(['135716474', '1496065097']);

const SILICON_DRIVE = '1162853135';
const SILICON_SPUR = '721592487';
const SILICON_ROADS = new Set([SILICON_DRIVE, SILICON_SPUR]);

function fitCampusRoad(id, line) {
  if (id === '157658087') return RED_BRIDGE_PATHS[0];
  if (id === '1361374672') return RED_BRIDGE_PATHS[1];
  if (id === '1185438246') return RED_BRIDGE_PATHS[4];
  // Pave beyond the final walking points. A float-rounded end face
  // can otherwise drop the walker onto the bank below the turning head.
  if (id === '1185438245') return [[221.35,2692.61],RED_BRIDGE_PATHS[5][1],[250.35,2675.39]];
  if (id === SILICON_DRIVE) {
    // The long straight on the east side of the drive needs intermediate
    // samples so its tangent does not reverse the short return bend.
    // Ease the west side past the corner of Marina Tower 1.
    return [
      line[0], [-371.9, 757.5], line[1], line[2], [-374.7, 766.2], line[3], line[4],
      [-362.3, 781.4], line[5], [-350.5, 792.1], [-348.5, 793.2], [-346.2, 793.8],
      [-344.3, 794.3], [-342.6, 795.2], line[6], [-332, 803.6], [-321.6, 811.4],
      [-311.4, 818.3], [-305.2, 826], line[7], [-290, 839], [-283.5, 843.5],
      [-273.7, 850.2], [-266, 855.4], line[8], [-254.3, 862.6], [-246.1, 867.5],
      [-234.8, 874.2], line[9], line[10], line[11], [-221.9, 874.7], line[12],
      [-216.3, 871.1], [-214.9, 868.9], line[13], [-213.8, 864], line[14],
      [-215.3, 859.2], [-218.2, 853.2], [-224.5, 840.1], [-235.2, 817.8],
      [-248.1, 791], line[15],
    ];
  }
  if (id === SILICON_SPUR) {
    return [line[0], [-302, 840], [-317.3, 862.4], line[1]];
  }
  // Both roads need a sample at the T so the decks meet at grade.
  if (id === CHEUNG_TAI) {
    return [pokYinRim(line[0]), ...line.slice(1, 6), CHEUNG_TAI_JUNCTION, ...line.slice(6)];
  }
  if (id === VILLAGE_LINK) {
    return [line[0], [-284.8, 1077.3], [-276.2, 1087.4], [-273.8, 1089.9], CHEUNG_TAI_JUNCTION];
  }
  if (id === POK_YIN_OUT.id || id === YAU_KING_OUT.id) {
    return [pokYinRim(line[0]), ...line.slice(1)];
  }
  if (id === '721592484') {
    return [YAU_KING_FORK, [-204.6, 937.7], [-195.9, 941.5], [-187.2, 945.3],
      [-180.4, 948.2], [-177.1, 948.9], [-173.7, 949.1], [-170.2, 948.8],
      [-166.8, 947.9], pokYinRim(line.at(-1))];
  }
  // Both arms and Cheung Tai Road land on knots of the clockwise ring.
  if (id === '135716474') {
    return [line[0], [-146.1, 949.2], line[1], [-144.7, 954.4], [-144.9, 957.1],
      line[2], [-147.3, 961.9], line[3], [-151.7, 965], [-154.3, 965.7], line[4],
      [-159.7, 965.2], [-162.1, 964], line[5], YAU_KING_OUT.points[0], line[6],
      line[7], [-166.7, 951.5], line[8], [-163.6, 946.6], line[9]].map(pokYinRim);
  }
  if (id === '1496065097') {
    return [line[0], [-158.5, 943.8], line[1], line[2], [-150, 945.2], line[3]].map(pokYinRim);
  }
  if (id === '721592478') {
    return [POK_YIN_FORK, [-170.2, 897.9], [-164.8, 906.3], [-159.4, 914.7],
      [-154, 923.2], [-151.2, 928.7], [-149.2, 934.7], [-148.1, 940.8], pokYinRim(line.at(-1))];
  }
  if (id === LAI_PING_EXIT) {
    return [LAI_PING_FORK, [523.1, 2665.4], [526.5, 2665.3], [529.9, 2665], line.at(-1)];
  }
  if (id === CHEUNG_SHUE_TAN) {
    // Restore the intermediate mapped points on the village bend. The
    // long chord between the two short turns pulled the spline backwards.
    return [
      line[0], [-411.3, 1064.7], line[1], line[2], [-373.7, 1044.2],
      [-355, 1031.6], [-342.3, 1023.4], line[3], [-335.2, 1020.7],
      line[4], [-330.1, 1022.4], [-328.3, 1023.8], line[5],
    ];
  }
  if (EAST_SERVICE.has(id)) {
    // Keep the long leg west of 2E from pulling both hairpins back
    // over the access road. Reinstate the two 5E junctions on the way.
    const points = id === '135716477' ? [
      line[0], [949, 1114.7], [952.3, 1115.4], [951.5, 1129.5],
      line[2], line[3], [963.9, 1160], [967.5, 1166.4], [967.1, 1168.4],
      line[5], [958.1, 1173.9], ...line.slice(6, 13),
      [1034.9, 1284.5], [1036.3, 1282], line.at(-1),
    ] : line;
    // Connect the two arms to the rounded ends of the service court.
    if (id === '135787398') points[0] = [985.7, 1199.1];
    if (id === '135787408') points[0] = [966.7, 1167.4];
    let guide = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const steps = Math.ceil(hypot2(...a, ...b) / 6);
      for (let j = 1; j <= steps; j++) {
        guide.push([lerp(a[0], b[0], j / steps), lerp(a[1], b[1], j / steps)]);
      }
    }
    // Round the inner kerbs as well as the centreline.
    const loop = isClosed(guide);
    for (let pass = 0; pass < (loop ? 3 : 1); pass++) {
      guide = guide.map((p, i) => {
        if (!loop && (!i || i === guide.length - 1)) return p;
        const a = guide[i - 1] || guide.at(-2);
        const b = guide[i + 1] || guide[1];
        return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4];
      });
    }
    return guide;
  }
  // Continue into the Marine Science Laboratory forecourt.
  if (id === '255891728') return [...line, [1041.1, 1459.8], [1043.4, 1456.6]];
  if (id === MARINE_EXIT) {
    // Split the one-way arms at the service lane below No. 2 Bridge.
    return [line[3], [983.5, 1757.5], line[4], [989.7, 1759.9], line[5]];
  }
  if (id === WATER_SPORTS_ACCESS) {
    return [
      line[0], [994, 1882.7], [997.6, 1883.5], [999.9, 1884.1],
      line[1], [1003.8, 1883.9], [1005.4, 1882.5], line[2],
      [1007.1, 1878.3], [1007.1, 1875.9], line[3], [1006.2, 1871.9], line[4],
      [1002.4, 1867], line[5], [1001.7, 1860], [1003.1, 1853.4], ...line.slice(6),
    ];
  }
  if (id === WATER_SPORTS_SOUTH) {
    return [
      line[0], [1003.8, 1885.9], [1005.2, 1887.6], [1005.8, 1889.6], [1005.8, 1892.1],
      [1005.4, 1894.8], [1004.1, 1901.9], line[3],
    ];
  }
  if (id === '41384754') {
    // Carry both service crossings and the two arms of the bridge
    // approach on the surveyed centre line of the inland carriageway.
    return [
      line[0], [951, 2101.5], line[1], [950.4, 2077.9], line[2], [957.1, 2023.5],
      [968, 1953.4], line[3], [978.6, 1879.5], [984.1, 1847.7],
      [989.9, 1809.7], [994.2, 1781.7], [996.3, 1767.8],
      line[4], [999.6, 1746.6], line[5], line[6], line[7], [996.1, 1569.8],
      line[8], line[9], line[10],
    ];
  }
  if (id === '86127470') {
    return [line[0], [979.9, 1394.5], [977.7, 1367.2], line[1], [973.5, 1335.3], line[2]];
  }
  if (id === '255891603') {
    return [
      line[0], [960.6, 1261], line[1], [972.7, 1288.4], line[2], line[3],
      [985.7, 1336], line[4], [992.1, 1385.4], line[5], [1001.5, 1493.6],
      [1007, 1555.8], line[6], [1016.7, 1681.9], line[7], [1016.5, 1711.9],
      line[8], [1013, 1748.2], line[9], [1000.6, 1817.9], line[10],
    ];
  }
  if (id === PARK_CROSSING) {
    // Meet both carriageways, including the short median link 255891643.
    return [line[0], [917, 1447.5], [945.3, 1440.2], line[1], [983.9, 1431], line[2]];
  }
  if (id === BIOTECHNOLOGY_SOUTH) {
    // The two outer kerbs converge at the bend by the service yard.
    // Guide the spline through the short second bend. The long legs
    // either side otherwise fold the inner kerb across the carriageway.
    return [
      line[0], line[1], [990.35, 1635.1], line[3], line[4],
      [956.5, 1568.2], line[5], line[6], [941.7, 1548], line[7], line[8],
    ];
  }
  if (id === BIOTECHNOLOGY_CIRCLE) return BIOTECHNOLOGY_RING;
  if (id === BIOTECHNOLOGY_SPUR) {
    // End the spur outside the projecting laboratory wall.
    return [line[0], [895, 1383.1], [897.3, 1389.6]];
  }
  if (id === '1017146984') {
    return [
      BIOTECHNOLOGY_ENTRY, [923.6, 1354.6], line[1], [932.8, 1347.1], line[2], [949.7, 1345], ...line.slice(3),
    ];
  }
  if (id === '135716494') {
    // Centre the drive between the two occupied rows, then turn
    // around the east end of the planted island.
    return [line[0], [899.3, 1436.3], [904.5, 1436], [916, 1432.9],
      [929, 1429.3], [933.6, 1428.3], [936.4, 1428.4], ...line.slice(3)];
  }
  if (id === '86127487') return [[471.4, 681.1], [450.9, 708.9], ...line];
  if (id === '255891588') return [...line, [438.1, 702.6], [461.2, 671.7]];
  if (id === '1326179402') {
    return [line[0], [479.8, 721.5], [482, 717.9], [483, 713.7], [483, 709], [482.3, 697.5]];
  }
  if (id === '135716476') {
    return [[896.4, 2359.9], [896.6, 2356.3], [897.1, 2353.6], [898.2, 2351.2],
      [900.4, 2348.5], [905.3, 2345.6], [908.4, 2344.1], [914, 2343.7],
      [917.5, 2345.1], [920, 2347.2], [923, 2351.8], [924.4, 2356.7],
      [924, 2361.4], [922, 2365.8]];
  }
  if (id === '435904524') {
    return [line[0], [920.2, 2367.9], [917.9, 2369.7], [916.2, 2370.6], line.at(-1)];
  }
  if (id === '843154078') {
    return [line[0], [906.7, 2371.2], [903.6, 2369.8], [899.6, 2366.2], line.at(-1), [896.4, 2359.9]];
  }
  if (id === '33277117') {
    return [line[0], [793.1, 2326.9], [800.5, 2330.5], [819.8, 2337.8],
      [861.6, 2345.9], [883.1, 2348], line.at(-1)];
  }
  if (id === '537017449') {
    return [line[0], [881.1, 2357.7], [818.4, 2346.6], [805.6, 2344], [798.6, 2343.8], line.at(-1)];
  }
  if (id === '255891606') {
    return [...line.slice(0, -3), [963.8, 2342.8], [956.7, 2347.5], [950.5, 2351.1],
      [939.3, 2357], [932.9, 2360.6], line.at(-1)];
  }
  // Reinstate the junction nodes on the two ramps to Tolo Highway.
  if (id === '390267241') {
    return [line[0], [769.2, 2321.3], [772.4, 2320.2], [775.6, 2319.9],
      [779, 2320.3], [782.1, 2321.3], [784.7, 2322.7], [787.2, 2325],
      [789.3, 2327.7], [790.7, 2330.6], [791.6, 2334.5], [791.5, 2338.2],
      [790.6, 2341.5], line.at(-1)];
  }
  if (id === '390267246') {
    return [line[0], [787.2, 2347], [785.1, 2349], [783, 2350], [781.3, 2350.7],
      [778, 2351.7], [776, 2351.8], [771.9, 2351.4], [768.7, 2350.3], line.at(-1)];
  }
  if (id === '230187897') {
    return [line[0], [709.5, 2328], [723, 2330.3], line[1],
      [735, 2330.6], [739.6, 2327.5], [744.8, 2325.6], [756, 2324.2], line.at(-1)];
  }
  if (id === MEDICAL_DRIVE) {
    return [
      line[0], [687.6, 2332.4], [674.7, 2338.1], [661.6, 2344.1], [657.6, 2346.1],
      [653.8, 2348.3], [651.6, 2350.8], [649.7, 2354.4], [648.4, 2359.4],
      [640.3, 2393.6], [635.6, 2413], [634.5, 2417.9], [634.1, 2421.4],
      [634.8, 2424.9], [636.8, 2427.6], [639.9, 2429.4], [643, 2430.4],
      [663.4, 2435.7], [715.7, 2449.1], [740, 2455.3], [744.4, 2456.5],
      [748, 2457.1], [751.6, 2457], [754.7, 2456.1], [757.4, 2454.3],
      [759.9, 2451], [761.8, 2447.4], [766, 2430], [772.5, 2403], [775.5, 2390.7],
      [776.1, 2384.8], [775.3, 2378.8], [772.2, 2374.3], [764, 2365.8],
      [760.9, 2362.4], [759.3, 2358.7], [760.3, 2354.2], line.at(-1),
    ];
  }
  if (id === PIER_ACCESS) {
    return [line[0], [977.2, 1955.2], [984, 1956.2], [988.4, 1956.9], [990.9, 1957.3],
      [993.38, 1957.69], [995.88, 1957.59], [998.15, 1956.54], [999.85, 1954.71],
      [1000.71, 1952.37], [1001.1, 1949.9], line.at(-1)];
  }
  if (id === '517791858') {
    return [line[0], [-251.3, 1776.7], [-256.9, 1774.1], ...line.slice(2)];
  }
  if (id === '517791859') {
    // Round the corner above the projecting bay of campus 463.
    return [line[0], [-209.7, 1789.2], [-219.1, 1784.5], [-231.1, 1780],
      [-237.2, 1779], line[3]];
  }
  if (id === '1201096772') {
    return [line[0], [-252, 1762.7], line[1], line[2], line[3], line[4],
      [-232.9, 1647.6], ...line.slice(5)];
  }
  if (id === WEST_VILLAGE) {
    return [
      line[0], [-253.8, 1877.5], line[1], line[2], line[3], line[4], line[5],
      [-218.8, 1819.5], [-214.2, 1808.1], [-208, 1801.6], line[7],
    ];
  }
  if (id === CHUNG_CHI_SLIP) {
    return [
      line[0], [396.6, 2447.4], line[1], line[2], line[3], [399.3, 2461.9], [411, 2472.9],
      [449, 2508.3], [462.8, 2521.2], line[4], [471.8, 2530.6], [473.9, 2533.9],
      line[5], [475.7, 2543.4], line.at(-1),
    ];
  }
  if (id === WEN_LIN_DRIVE) {
    // The original diagonal clips the projecting stair on the south
    // side. Ease away from its foot and round the west end of the lane.
    return [
      [341.4, 2445.3], [334, 2439.6], [326.1, 2433.1], [319.7, 2426.4],
      [314.9, 2420.6], [312, 2416.1], [311.6, 2413.3], [312.6, 2410.6],
      [316.7, 2406.2], [320.8, 2401.6], [321.3, 2397.4], [320.9, 2393.7],
      [317.3, 2390.3], [308.3, 2382.1], [294.8, 2369.7], [289, 2363.9],
      [287.7, 2361], [287.4, 2358.8], [287.9, 2356.2], [288.9, 2353.6], line.at(-1),
    ];
  }
  if (id === '299581726') {
    return [line[0], [251.7, 2345.5], line[1], [228.7, 2312.6], line[2]];
  }
  if (id === '299581785') return [line[0], [206.4, 2283.6], [214.5, 2291.5], line[1]];
  if (id === TAI_PO_ENTRY) return [line[0], [301.6, 2339.8]];
  if (id === HIGH_VIEW) {
    // Keep the full turn clear of the small building just below Tai Po Road.
    const bends = [line[0], [-257.8, 1904.2], [-268.7, 1922.6], ...line.slice(1)];
    // Limit knot spacing on the straights so their tangents do not
    // fold the inside edge of the following switchback.
    const points = [line[0]];
    for (let i = 1; i < bends.length; i++) {
      const [e, s] = bends[i - 1];
      const [x, z] = bends[i];
      const n = Math.ceil(hypot2(e, s, x, z) / 6.4);
      for (let j = 1; j <= n; j++) points.push([lerp(e, x, j / n), lerp(s, z, j / n)]);
    }
    return points;
  }
  if (id === HIGH_VIEW_GATE) {
    return [line[0], line[1], [-163, 2027.9], line[2], line[3], [-161.7, 2021.4], line[4]];
  }
  if (id === HIGH_VIEW_CIRCLE) {
    return [
      line[0], [-172.4, 2025.8], line[1], [-167.9, 2028.1], line[2], [-166.6, 2033],
      line[3], line[4], [-171.8, 2038.2], line[5], [-176.7, 2036.9], line[6],
      [-179, 2032.4], line[7], [-177.2, 2027.6], line[0],
    ];
  }
  if (id === '41384950') {
    return [
      line[0], [742.9, 2193], line[1], [752.5, 2212], line[2], line[3], [767.4, 2226.8],
      line[4], [776.2, 2230.5], line[5], line[6], [794.8, 2230.6], line[7], [809.1, 2224],
      line[8], line[9], line[10], [829.6, 2194.2], line[11],
    ];
  }
  if (id === '134820396') {
    // The survey wall of the Research Services Centre reaches the old
    // centre line. Ease the last leg east around its projecting bay.
    return [line.at(-2), [835.3, 2161.9], [838.5, 2151.4], [841.1, 2139.7], line.at(-1)];
  }
  if (id === '1230610504') return [line[0], [826.2, 2237.2], line[1], line[2], [826.1, 2218.6], line[3]];
  if (id === '135716473') {
    return [line[0], [970.7, 2363.6], line[1], [972.4, 2369.2], line[2], line[3]];
  }
  if (id === YAT_SPINE) {
    return [
      line[2], [976.1, 2384.5], [976.4, 2387.1], line[3], [976.3, 2395.9], line[4],
      [968.2, 2415.9], [965.4, 2422.5], [963.3, 2426.9], line[5],
    ];
  }
  if (id === SUI_LOWER) {
    return [[915.6, 2429], [916.5, 2405.1], [918.3, 2374.2], [923.1, 2328.8], line.at(-1)];
  }
  if (id === '843154083') {
    return [line[0], line[1], [931.6, 2468.5], line[2], [934.1, 2488.3], line[3], [934.3, 2500.1], line[4]];
  }
  if (id === '41384803') {
    return [line[0], [912, 2530.4], [919.7, 2523.8], line[1], [925, 2515.5],
      [926.1, 2511.6], line[2], [928.3, 2497.2], line[3], [925.3, 2483.6],
      [919.4, 2461.3], line[4], [916.8, 2446.2], [916.3, 2442.4], line[5]];
  }
  if (id === '255891754') {
    return [
      line[0], [935.3, 2200.3], [937, 2198.9], [939.4, 2198.4], [941.2, 2198.5],
      [942.8, 2199.2], [943.8, 2200.6], [944.2, 2202.4], [944.1, 2205.1], line[3],
      [943.5, 2214.5], [942.3, 2227.2], [939.6, 2257.3], [936.9, 2287.4], [935.5, 2303.4],
      line[4], [933.9, 2315.8], [932.9, 2318.6], [931.3, 2320.3], [929.1, 2321.3], line[6],
    ];
  }
  if (id === '255891753') {
    return [
      [941.2, 2198.5], line[0], line[1], [950.2, 2200], ...line.slice(2, 5),
      [952.5, 2229], [949.8, 2258.9], [947.1, 2288.8], line[5], line[6], [931.3, 2320.3],
    ];
  }
  if (id === '41384825') return [...line.slice(0, 4), [914.1, 2542.3], line[4]];
  if (id === '435904515') {
    // Include the south fork so it meets the island at a shared sample.
    return [line[0], [909.3, 2565.2], line[1], [902.2, 2567.8], line[2], [894.6, 2567],
      line[3], [888.2, 2563.2], ...line.slice(4)];
  }
  if (id === '524522013') return [line[0], [912.8, 2571.4], [913, 2575.7], line[1], line[2]];
  if (id === '524522014') return [line[1], [905.3, 2584.3], [902.5, 2580.2], [899.8, 2575.8], line[2]];
  if (id === '843154082') return [line[0], line[1], [923.3, 2531.1], [920.6, 2536.5], line[2]];
  if (id === '1160541675') return [line[0], [880.7, 2535.2], line[1], line[2]];
  if (id === SUI_CHEUNG_STREET) {
    // Keep the two southbound lanes inside the seawall cycle track.
    return [
      line[0], [932.7, 2516], line[1], [928.9, 2546.6], [925.9, 2566],
      line[2], [920.3, 2594.1], [916, 2606.1], line[3],
    ];
  }
  if (id === SUI_SOUTH) {
    return [
      line[0], [910.3, 2626.5], [908.6, 2635.8], [907, 2644.8], [899.7, 2680.4],
      line[1], [888.5, 2709.6], ...line.slice(2),
    ];
  }
  if (id === KIU_HA) return [line[0], [856.7, 2760.1], line[1], [862.3, 2767.2], line[2]];
  if (id === LEUNG_KAU_KUI_LOOP) {
    // Round the projecting services on the downhill face. Meet the
    // cross-drive at its bend and keep the south fork at the original node.
    return [
      [-158, 1723], [-161, 1725.3], [-167, 1730.2], line[1], [-177, 1730.6],
      [-183, 1726.2], [-187.7, 1719], [-188.5, 1713], [-186.9, 1703],
      [-186.8, 1693], [-186.3, 1684.8],
    ];
  }
  if (id === FUNG_KING_HEY_SPUR) {
    return [line[0], line[1], line[2], [-164.5, 1746.6], [-161.2, 1748.5], line.at(-1)];
  }
  if (id === FUNG_KING_HEY_DRIVE) {
    // Stay between the parallel wings. Pin the cross-drive junction
    // before turning north alongside Leung Kau Kui.
    return [
      line[0], [-105, 1725.55], [-121.8, 1725.52], [-130.1, 1725.5], [-140.2, 1725.5],
      [-148.3, 1725.4], [-153.4, 1725.2], [-156, 1724.5], [-158, 1723], [-159.4, 1720.7],
      [-159.8, 1718], [-159.7, 1711.8], line.at(-1),
    ];
  }
  if (id === FULTON_DRIVE) {
    // Round both corners of the service lane and meet University
    // Avenue clear of the stair tower.
    return [
      line[7], [-18, 1859.8], [-26, 1859.9], [-30, 1859.7], [-33.6, 1858.4],
      [-35.1, 1855.2], [-35.4, 1851], [-35.3, 1846], [-35.6, 1842.5],
      [-37.3, 1839.6], [-40.6, 1838.2], [-46, 1837.9], [-62, 1837.7],
      [-73, 1837.6], line[10], [-83.8, 1838.1], line.at(-1),
    ];
  }
  if (id === LIBRARY_WEST) {
    return [...line.slice(0,3), [-39,1791.7], [-34,1783], [-30,1773.6], [-29,1767.3],
      [-28,1759.5], [-28,1723], [-28,1709.5], [-28.3,1704.1], [-29.8,1700.6], line.at(-1)];
  }
  if (id === LIBRARY_EAST) return [line[0], [-17,1709.5], [-17,1762.5], [-17,1776.5], [-17,1790], line.at(-1)];
  if (id === LIBRARY_RETURN) {
    // Keep the turnaround between the library and Cho Yiu's north face.
    return [
      [-29,1767.3], [-25,1763], [-22,1762.5], [-17,1762.5], [0,1762.5],
      [42,1762.5], [47,1762.5], [49.5,1763.4], [51,1765.4], [51,1773.7],
      [49.5,1775.5], [47,1776.5], [42,1776.5], [0,1776.5], [-17,1776.5],
    ];
  }
  if (id === ADMIN_DRIVE) {
    // Stop short of the west wall and keep the bend below Cho Yiu.
    return [
      line[0], [4.2, 1858.6], [15.6, 1858.5], ...line.slice(2, 9),
      [31.7, 1801], [39, 1801.5], [51.7, 1802.7],
    ];
  }
  if (id === MAIN_GATE_IN) return [line[0], line[1], [-96.7, 1836.9], line[2], line[3]];
  if (id === UPPER_AVENUE) {
    // Include the museum, administration and both library junctions.
    return [...line.slice(0, 3), [208.3, 1840.1], [175,1837.5], [165,1836.1],
      [130,1828.6], [111.8, 1823.8], line[5], [42, 1820.6],
      line[6], [-14.5, 1820.9], [-33.9, 1820.9], ...line.slice(7)];
  }
  if (id === ART_MUSEUM_DRIVE) {
    // Preserve the University Avenue junction. Round the administration
    // return and stop outside the pavilion at the head of the drive.
    return [
      line[0], [115.3, 1815.2], [116.7, 1810.2], [119, 1806.6], [123, 1804], [129, 1802.6], [141, 1800.2],
      [155, 1797.5], [163.3, 1795.9], [170.2, 1795.9],
    ];
  }
  if (id === POSTGRADUATE_DRIVE) {
    // Carry both junctions on the main drive. Ease the 2.5 m survey
    // step over 23 m to keep the edges from turning back on themselves.
    return [line[0], [180.6, 959.5], [190.3, 965.5], [224.2, 986.4],
      [245.3, 999.3], [255.6, 1004.2], [265.6, 1009], line[3]];
  }
  if (id === POSTGRADUATE_LOOP) {
    return [
      line[0], [220.8, 991.9], [218.4, 994.8], [215.9, 995.9], [213.2, 995.6],
      [210, 993.8], [201, 988.3], [191, 982.2], [187.8, 980.1],
      [185.9, 977.8], [185.8, 974.8], [187.1, 971], line[3],
    ];
  }
  if (id === BIOMEDICAL_LOOP) {
    // Follow the return to the west junction, including way 1496349117.
    return [
      line[0], [11, 848.3], [8.4, 851.4], [6.8, 853], line[1], [2, 856],
      line[2], [-3.6, 855.7], line[3], [-8.1, 852], line[4], line[5], line[6],
      [-7.2, 841], [-5.2, 837.9], line[7],
    ];
  }
  if (id === BIOMEDICAL_NORTH) {
    return [line[0], [-23.1, 818.4], [-57, 795.45], [-73.2, 784.5], line[1]];
  }
  if (id === BIOMEDICAL_SOUTH) {
    return [line[0], [-28, 869.5], ...line.slice(1, 4), [-5.6, 861.2], line[4]];
  }
  if (id === BIOMEDICAL_SERVICE) {
    // Round the west service bend before the narrow loading lane.
    return [
      line[0], [-28.4, 822.5], line[1], [-39.2, 826.2], [-57, 828.2],
      [-63.5, 828.8], [-67, 829.1], [-69.6, 828.95], [-71.9, 828], [-73.6, 826.2],
      [-74.6, 823.9], [-75, 821.2], [-75.5, 817.4], [-76.8, 809.6], [-78.3, 797], ...line.slice(3, 5), [-76, 787.1], line[5],
    ];
  }
  if (id === CENTRAL_AVENUE_WEST) {
    // Follow the north facade of Sui Loong Pao, the library and the
    // Lee Shau Kee tower. Join both branches of Library Boulevard.
    return [
      line[0], [149, 1695.8], [121, 1695.85], [76, 1696.4], [26.5, 1697.1],
      [-15.1, 1697.3], [-32.2, 1697.6], [-43, 1696.4], [-54, 1695.7],
      [-74, 1696.1], [-96, 1696.6], line[2],
    ];
  }
  if (id === NEW_ASIA_ROAD) {
    // Round the two uphill bends before the one-way junction with
    // New Asia Circle. Long adjacent chords can fold the inner edge.
    return [line[0], [172.1, 1682], line[1], [173.7, 1663.4], [178.5, 1657.1],
      [185.6, 1652.4], [198, 1645.8], [234, 1626], [251, 1616.8], line[4],
      [267, 1607], [277, 1599], line[5], line[6], line[7], line[8], line[9],
      [317, 1596.6], [329, 1608.6], [342, 1621.7], ...line.slice(10)];
  }
  if (id === CENTRAL_AVENUE_NORTH) {
    // Keep the link south of Mong Man Wai and above the medical labs.
    // Stay midway between the ends of Pi Chiu and Y.C. Liang.
    return [
      line[0], [488.2, 1725.1], [483.4, 1723.1], [477.6, 1722.5], [459, 1718.4],
      [448.2, 1715.2], [442.7, 1712.4], [433, 1702.4], [426, 1697.6],
      [417, 1697], [375, 1697.2], [315, 1697.5], [263, 1697.45], [250, 1696.35], [238, 1696],
      [216, 1696], [193, 1696], line.at(-1),
    ];
  }
  if (id === CENTRAL_AVENUE_EAST) {
    // Round the foot of the crescent without cutting across the podium.
    return [line[0], [360.8, 1839], [361.4, 1831.2], [364.8, 1824.8], [370.6, 1821.8],
      [379, 1820.6], [393, 1818.8], [420, 1814.7], ...line.slice(4)];
  }
  if (id === EAST_BLOCK_DRIVE) {
    return [[427.2, 1758.8], [427.2, 1769], SCIENCE_JUNCTION, line.at(-1)];
  }
  if (id === '230129215') {
    // The mapped spur starts inside the science building. Stop outside
    // the east wall and keep its original junction with Central Avenue.
    return [[425.9, 1802.7], ...line.slice(2)];
  }
  if (id === SCIENCE_SERVICE) {
    // Keep the turn north of Lady Shaw and pass between the corners of
    // the service buildings and the south wing of the Science Centre.
    return [
      line[0], [208.5, 1815], [208.6, 1796], [208.6, 1784], [209.5, 1776.7],
      [212.7, 1771.8], [218.3, 1768.8], [226, 1768.2], [239, 1767.6],
      [254, 1767], [266, 1765], [288, 1765], [299, 1770.5], [305, 1774.4],
      [308.5, 1776.5], [312, 1778.6], [317, 1779], [330, 1778.5],
      [340, 1778.7], [407, 1779.8], SCIENCE_JUNCTION,
    ];
  }
  if (id === ENGINEERING_SERVICE) {
    // Follow the gap between Mong Engineering and Leung Fung Yee,
    // then use the narrow channel just south of the service podium.
    return [
      line[0], [376.2, 1969], [376, 1964], [375.5, 1957.4], [373.6, 1953.2], [366.8, 1945.4],
      [363.8, 1940.5], [363.1, 1935.1], [364.5, 1930.5], [368, 1925.6], [371.7, 1919], [373.5, 1905], [376, 1896],
      [382, 1893.6], [389, 1891.68], [395.4, 1890], [409, 1888], line.at(-1),
    ];
  }
  if (id === '1424818903') {
    return [line[0], [379.5, 1962], ...line.slice(1)];
  }
  if (id === '43317746') {
    // Carry the drop-off around the south entrance of the Sports Centre
    // and continue to the adjacent Kwok squash courts.
    return [line[0], [682.6, 1902], [682.6, 1889], [681.5, 1881],
      [676, 1875.5], [659, 1870], line.at(-1)];
  }
  if (id === POND_NORTH) {
    // Pond Crescent runs between the dining hall and the switchbacks.
    // Match the southern pavement on LandsD 150007322. The old road
    // covered the first two flights of the stairs to Philosophy Path.
    return [
      ...line.slice(0, 11), MOORE_TURN, [502, 2070.45], [518, 2069.65], ...crescent.map(([e,s])=>[e,s]), line.at(-1),
    ];
  }
  // Keep the T on Pond Crescent. Beyond the apron the drive goes
  // beneath the paved court. Its walls and ramp share one section.
  if (id === MOORE_DRIVE) return [[487.3,2065.8], MOORE_TURN];
  if (id === POMMERENKE_BRIDGE) {
    // The bridge reaches the student centre above the slope. Stop at
    // the approach to the facade and tie the other end into the bend.
    return [[427, 1996.5], [422, 1992], [416, 1991.2], POMMERENKE_TURN];
  }
  if (id === POND_RESIDENTIAL) {
    // Carry the upper bend around the west corner of Kunkle.
    return [
      line[0], [386.5, 2041], [396, 2026], [403.6, 2000.8], POMMERENKE_TURN, [403.6, 1985.8], [402.3, 1971.8],
      [407.6, 1960.6], [422, 1949], [434, 1941], [441, 1939],
      [448, 1940], [457, 1947], [471, 1961], [478, 1971], [481, 1982],
      ...[...pondBend,...lowerBend.slice(1)].map(([e,s])=>[e,s]),
    ];
  }
  if (id === CHUNG_CHI_HOSTELS) {
    // The upper drive ends by Hua Lien. LandsD 150006876 and 150007112
    // descend by steps from here to the separate road below the bank.
    return [
      [626, 1985], [612, 1979], [606, 1978], [585, 1984], [579, 1984],
      ...line.slice(4, 9),
    ];
  }
  if (id === '134820399') {
    return [line[0], [986.9, 1677.2], [988.6, 1681.2], [988.6, 1688.1],
      [984, 1719], [981.3, 1737], [980.4, 1747], line.at(-1)];
  }
  if (id === NO_2_BRIDGE) {
    return [line[0], [890.61, 1685.06], [868.55, 1688.04], line[1]];
  }
  if (id === BRIDGE_EAST) {
    return [line[0], [976.37, 1673.83], [967.71, 1675.4], line[1]];
  }
  if (id === '135787448') {
    return [[880.4, 1001.5], [891.8, 1007.7], [902.8, 1019], line[5], line[6],
      [942.2, 1075.5], [950.3, 1090.6], [954.8, 1100.2], [956.1, 1105],
      [955.6, 1110.2], [952.8, 1114.7]];
  }
  if (id === '1427254802') {
    return [line[0], [837.4, 1001], line[1], [839.4, 1012.7], line[2],
      [853.9, 1026], [870, 1038.8], line[3], line[4], [886.6, 1041.3], line[5]];
  }
  if (id === '135787444') {
    // The shore drive follows the north side of the projecting
    // 6E wall. Keep the turning lane clear of the 5E fork.
    return [line[0], [877.5, 1005.3], [880.4, 1001.5], [880.1, 998.2],
      [876.5, 994.3], [868.7, 986.7], line[2], line[3], [859, 972.9],
      line[4], [863.7, 964.1], [875.5, 952.5], line[5]];
  }
  // Round the two loading courts between the shore podiums.
  if (id === '1326178883') {
    return [line[0], [668.4, 843.9], [677.8, 831.5], [681, 828.1], [685, 826.8],
      [689, 827.6], [692.7, 830.2], [694, 834.4], [693, 838.2],
      [688.7, 844.9], [681.7, 855.2], line.at(-1)];
  }
  if (id === '1326178884') {
    return [line[0], [785.1, 939.3], [792.7, 930.5], [800.6, 920.7], [804.1, 918.1], [807.5, 917],
      [810.9, 918.5], [813.5, 921.5], [814.1, 925.3], [812.8, 929.5],
      [806.2, 940.2], line.at(-1)];
  }
  if (id === PARK_EAST_AVE) {
    // Retain the entrance points of the four shore drives. Ease the
    // turn a metre towards the lake to clear the 16E podium.
    return [line[0], [930.1, 1103.1], line[1], line[2], [919.4, 1076.1],
      line[3], [908.2, 1056.9], line[4], [894.3, 1037.8], ...line.slice(5, 8),
      [837.7, 986.7], [830, 981.4],
      [805.4, 964.4], [795.3, 956.9], line[8], [779.5, 944.4], [761.3, 927.1],
      line[9], [735.7, 905], line[10], [706.9, 885.2], [695.9, 879.3],
      line[12], [659.5, 855.5], line[13], [614.5, 820.2], line[14], [582, 794.3],
      line[15], line[16], [536.5, 764.4], [522.4, 756.4], line[17], line[18]];
  }
  if (id === '1326179401') {
    return [line[0], [574.4, 776.8], [578.5, 774.2], [583.7, 772.9], [594, 771.6], line[3]];
  }
  if (id === '135787422') {
    // The two service ways meet on the bend at 2W. Preserve the
    // take-offs and ease the return around the corner of 3W.
    return [line[0], [847, 1173.8], line[1], [842.1, 1189.2], line[2],
      [831.8, 1205.6], [819.2, 1222.2], [809, 1235.6], line[3], [800.6, 1243.7],
      [796.6, 1243.5], [789, 1237.7], [771.9, 1224.4], [761.2, 1216.7],
      [757.8, 1213.4], [757.6, 1209.8], [758.2, 1206.6], [756.6, 1203.6],
      [748.5, 1197.5], [726, 1180], [704.5, 1163.8], [696, 1157.2],
      [694.3, 1154], [694.9, 1150.1], [702.6, 1139.3], [714, 1124],
      [719.5, 1119.5], line.at(-1)];
  }
  if (id === '135787401') return [line[0], [801.7, 1229.8]];
  if (id === '244423108') return [[824.9, 1199.1], line[1]];
  if (id === '1326087923') {
    return [...line.slice(0, 3), [823.7, 1248.1], line[3], [839.8, 1256.2],
      [853.7, 1267.6], [861, 1273.8], line[4], line[5], line.at(-1)];
  }
  if (id === '174307343') {
    return [line[0], [746.3, 1095.2], ...line.slice(1, 6), [786, 1108.6], ...line.slice(6)];
  }
  if (id === '246067111') {
    return [line[0], [750.4, 1096.4], [759.3, 1103], [773, 1113.2],
      [782.3, 1120.1], [787.4, 1122.4], [793, 1123.5], line.at(-1)];
  }
  // The packet ends the spur inside the projecting bay of 5W.
  // Follow the open slot and stop short of the common 1W wall.
  if (id === '246067107') {
    return [line[0], [799.2, 1108.7], [806.5, 1099.3], [814.8, 1088.9]];
  }
  if (id === '1327028918') {
    // Turn around the narrow loading island without crossing the
    // podium or the frontage at the bottom of the approach.
    return [line[0], [688.2, 1076.6], [691.5, 1074.2], [696, 1074.1],
      [702.4, 1076], [707.8, 1076.3], [711, 1077.2], [712.1, 1079.7],
      [710.9, 1082.5], [707.2, 1088.3], line.at(-1)];
  }
  if (id === '246067108') {
    return [[711, 1077.2], [717.3, 1072.1], [727, 1061.7], [735.2, 1052.1],
      [737.2, 1047.1], [736.4, 1042], line.at(-1)];
  }
  if (id === '1327028920') {
    return [line[0], [729.3, 1069.1], [720, 1078.4], [714.4, 1081.1], line.at(-1)];
  }
  if (id === WEST_CIRCLE) {
    return [[727, 1105.5], [729.4, 1102.5], [732.1, 1101], [735, 1100.5],
      [738, 1101], [740.6, 1102.5], [742.6, 1104.7], [743.8, 1107.4], [744, 1110.4],
      [743.2, 1113.3], [741.6, 1115.7], [739.2, 1117.4], [736.4, 1118.3],
      [733.5, 1118.3], [730.7, 1117.4], [728.4, 1115.6], [726.8, 1113.1],
      [726.1, 1110.3], [726.3, 1107.4], [727, 1105.5]];
  }
  if (id === '1345790052') {
    return [line[0], [610.6, 1021.8], [613.5, 1020.4], [616.9, 1021.2], [621.2, 1024.6],
      [632, 1032.5], [641.7, 1039.6], [648, 1044.1], [650.1, 1047.1], [649.7, 1050.6], line.at(-1)];
  }
  if (id === '135787431') {
    // Keep the loading lane on the north side of Chong San Road.
    // Join the two service spurs at their mapped gate positions.
    return [line[0], [539, 1047.9], [579, 1077.4], [618, 1106.2], line[1], line[2]];
  }
  if (id === '135787402') {
    return [line[0], [567.7, 1010], [557, 1025], [546.5, 1038.7], line[1]];
  }
  if (id === '1327028913') {
    return [line[3], [564.5, 980], [570.9, 983.1], line.at(-1), line[0]];
  }
  if (id === '1327028915') return [[572.9, 1001.2], ...line];
  if (id === '255891609') return [line[0], [503.9, 949.9], [483.5, 935.2], line[1]];
  if (id === WEST_ARCADE) {
    // The uphill return passes under 17W. Preserve the straight
    // through the columns and round the outside loading turn.
    return [line[0], [471, 942.1], [454, 964.3], [448.1, 972.1],
      [445.5, 974.3], [442.6, 974.7], [439, 972.9], [436.8, 970.3],
      [436.8, 967.6], [439.1, 964.2], [450, 949.9], [463.3, 932.4], line.at(-1)];
  }
  if (id === '390267252') {
    // Preserve the service road junctions at 17W and 19W.
    return [line[0], [469.3, 924.6], ...line.slice(1, 5), [426.5, 867.6], line[5],
      [422.7, 849.1], line[6], line[7]];
  }
  if (id === '323785019') {
    // Swing around the north corner of 19W and turn into the
    // loading lane between the 12W podium and West Avenue.
    return [[392, 829.8], [403, 828.4], [419.9, 826], line[1], [435.5, 823.3],
      [439.3, 824.6], [441.4, 828], [442.2, 833.6], [443.2, 840], line[4],
      [446, 873], [445.8, 879], [444.3, 884], line.at(-1)];
  }
  if (id === '323785013') {
    return [line[0], [488.3, 929.2], [492, 926.7], [497.3, 925.3], [509, 923.9], line.at(-1)];
  }
  // Keep the crossing and splitter endpoints lost when the
  // consecutive one-way streets were simplified into longer lines.
  if (id === '255891586') return [line[0], [335.6, 862.5], [306.2, 902.1], line[1]];
  if (id === '255891587') return [line[0], [314.5, 868.4], line[1]];
  if (id === '766469790') {
    return [line[0], [56.2, 736.1], [82.9, 754.7], line[1], [104.8, 769.1], [135.1, 788.2], line[2]];
  }
  if (id === CHONG_TURN) {
    // Keep the roundabout (914973826 and 1326418990) independent
    // of the radial entry. Both service arms meet it at mapped nodes.
    return [
      line[0], [180.4, 783.5], line[1], line[2], line[3], [177.9, 773], line[4],
      [181.7, 768.7], line[5], [187.2, 767.4], line[6], [192.4, 769.6],
      line[7], line[8], [195.6, 777.3], line[9], [193.4, 782.5], line[10],
      line[11], [185.6, 785.6], line[0],
    ];
  }
  if (id === '524519360') return [line[0], [288.3, 904.2], [222.8, 861.5], [192, 840.7], line[2]];
  if (id === '1481293106') {
    return [line[0], [234.2, 855.5], [234.4, 858.3], [233.3, 860.5], [231, 861.6], line.at(-1)];
  }
  // Join the 2.5 m section of West Avenue omitted between the gates.
  if (id === '323784943') return [...line, [400.7, 790.7]];
  if (id === '255891581') {
    // Retain the connection to Fo Yin Road and the mapped intermediate
    // points along the divided carriageway past 17W and 19W.
    return [line[0], [338.6, 924], [390, 959.7], [431.8, 987.6], line[1],
      [486.1, 1027.5], [529, 1061.3], [544.2, 1072.5], [636.6, 1137.4], [668.4, 1160.8],
      [699.5, 1185.6], [719.3, 1202.6], line[5], [780, 1261], line[6], [800.7, 1280.9], ...line.slice(7, 14),
      [935.2, 1264.5], line.at(-1)];
  }
  if (id === '255891582') {
    return [...line.slice(0, 10), [714.6, 1209.2], [692.9, 1190.5], [665.8, 1169],
      [625.2, 1139.4], [566.4, 1097.5], [534.4, 1075.2],
      [504.3, 1051.6], line[14], [397.3, 975.9], [357.6, 949.9], line.at(-1)];
  }
  if (id === '437736243') {
    // Restore the intermediate bends on the exit so the long
    // straight cannot pull a kink into the first inside lane.
    return [line[0], line[1], [924.91, 1187.67], line[2],
      [929.33, 1199.09], [947.62, 1234.13], line[3]];
  }
  if (id === '135787437') {
    // Trace the short return behind the pumping station. Preserve
    // the shared gate node at the end of the residential access.
    return [line[0], [875, 1346.5], [864, 1352.2], ...line.slice(1)];
  }
  if (id === '1560458325') return [[-105.8, 1625.8], [-102.2, 1631.3], [-98.6, 1635.8], [-94, 1641.6]];
  if (id === '1560458327') return [[-109.5, 1612.8], [-108.6, 1618.4], [-107.6, 1621.9], [-105.8, 1625.8]];
  if (id === '1560458329') return [[-105.8, 1625.8], [-105.2, 1628.2], [-106.2, 1631.7], [-108, 1633.2], [-110.9, 1634.1]];
  if (id === '1560458333') return [[-114.4, 1623.2], [-111, 1622.3], [-109, 1622.6], [-107.4, 1623.7], [-105.8, 1625.8]];
  if (id === '1560458336') return [[-110.9, 1634.1], [-114.3, 1633.2], [-116.2, 1631.2], [-117, 1628.5], [-116.5, 1625.8], [-114.4, 1623.2]];
  if (id === CENTRAL_OUTER) {
    return [line[0], [-130, 1696.4], [-151, 1696], [-156.9, 1695.94], [-159.2, 1695.8], [-159.2, 1692.7],
      ...line.slice(2, -1), [-114.4, 1623.2]];
  }
  if (id === RESIDENCE_SOUTH) {
    return [line[0], line[1], [-102.7, 1549.6], [-99, 1523], [-97.2, 1511],
      [-96.8, 1506.5], [-94.6, 1501.3], [-89, 1499], ...line.slice(4)];
  }
  if (id === UNITED_ROAD) {
    // Keep the turn outside Tsang Shiu Tim and restore the mapped
    // intermediate points at the bends west of Bethlehem Hall.
    return [...line.slice(0, 3), [-63.2, 1660.2], line[3], line[4], [-22, 1657.7],
      [0, 1654.3], [30, 1649.5], line[5], line[6], [92.6, 1643.2], [104, 1643.3],
      line[7], line[8], [130.5, 1636.5], [141, 1627.1], line[9], line[10],
      [172.3, 1608.1], [195.1, 1598.5], [225, 1586.1], [258, 1572.5], line.at(-1)];
  }
  if (id === UNITED_CRESCENT) {
    return [line[0], line[1], [57.3, 1614], [57.2, 1589], line[2]];
  }
  if (id === TSANG_DRIVE) {
    // Keep the one-lane service drive south of the projecting stair bay.
    return [line[0], line[1], [46.5, 1635.8], [41, 1639.6], [34, 1641.4],
      [23, 1641.9], [5, 1641.6], [-11, 1641.3], line.at(-1)];
  }
  if (id === LEE_WOO_SING_LOOP) {
    // Enter from Residence Road and keep the three short radii
    // off the north hostel wing and gallery piers.
    return [[15.3, 1437.2], [14.4, 1440.7], [11, 1444.6], [5.9, 1446.2],
      [1.7, 1444.6], [0.1, 1441.1], [0.6, 1437.3], [2.2, 1432.5],
      [2.9, 1427.7], [4.5, 1424.4], [7.7, 1422.3], [11.2, 1422.1],
      [14.1, 1423.6], [15.5, 1426.7], [15.5, 1431.6], line[0]];
  }
  if (id === LEE_WOO_SING_GATE) {
    return [[14.1, 1423.6], [18.6, 1421.6], [27.9, 1421.5]];
  }
  if (id === RESIDENCE_THREE) {
    return [...line.slice(0, 4), [194.1, 1188.2], line[4], [203.1, 1170.7], [211.4, 1159.2],
      ...line.slice(5, 8), [253.5, 1130.1], ...line.slice(8)];
  }
  if (id === '135265377') {
    return [line[0], [233, 1188.8], [236.7, 1195], [242, 1198.6]];
  }
  if (id === '135265378') {
    return [line[0], line[1], line[2], [242, 1198.6], [250, 1201], [264, 1208.5],
      [272.6, 1213.4], [276.1, 1216], [281, 1222.6], [291, 1239], line.at(-1)];
  }
  if (id === '191737074') {
    return [line[0], [286, 1210.2], [299.5, 1203.4], [308, 1197.3], line.at(-1)];
  }
  if (id === '191737073') {
    // Continue the single aisle to the ends of the two canopies.
    return [[299.5, 1203.4], [317.8, 1234.8]];
  }
  if (id === '135265379') {
    return [line[0], [208, 1287], [215, 1299], [221, 1309.8], [224.4, 1314.1], [228.3, 1315.1],
      [232.7, 1314.2], [239, 1310.7], [246.5, 1306.7], [254, 1302], [257.2, 1302.6], [259.7, 1306.5],
      [262.4, 1312], [262.2, 1314.7], [259, 1317], [237, 1329.2]];
  }
  if (id === '191736678') {
    return [line[0], [244.4, 1233.6], [250.8, 1236.8], [256.1, 1245.3], [264.4, 1260.7],
      [269, 1270.2], [272.7, 1275], [274.4, 1276.9], [276.6, 1277.5], [278.6, 1276.7],
      [284.8, 1273.2], [294.8, 1267.7]];
  }
  if (id === RESIDENCE_MAIN) {
    // Keep the hostel width through the bend. Restore the mapped
    // junctions and intermediate samples either side of tight turns.
    return [...line.slice(0, 5), [29.1, 1440.2], line[5], [27.9, 1421.5], line[6],
      [23.7, 1401.7], [20, 1389.7], [14.8, 1375.4], [12.1, 1367.2], line[7], [11, 1356.6],
      ...line.slice(8, 15), [69.9, 1321], line[15], [82, 1326.2], [97, 1334.4],
      line[16], line[17], [124.9, 1344.5], ...line.slice(18, 23), [179, 1310],
      [190, 1295.2], [201.3, 1280.1], [214.5, 1262.3], ...line.slice(23, 26),
      [228.2, 1207.2], ...line.slice(26, 30), [262, 1145.3], line[30],
      line[31], [311.8, 1124], ...line.slice(32)];
  }
  if (id === '230172580') {
    // Stop short of Hang Seng Hall's projecting south wall.
    return [[41.6, 1377], line[1], [39.5, 1382.6], line[2], line[3]];
  }
  if (id === CHAN_HOSTEL_LANE) {
    return [line[0], [28.6, 1463], [28, 1473], [26.5, 1477.9],
      [22, 1479.4], [17.5, 1478.6], line[6], line[7]];
  }
  // Thread the service loop between the projecting ends of
  // Residences 10 and 11 and the two low buildings in the centre.
  if (id === '1535847593') {
    return [line[0], line[1], [346.9, 1135.9], [350, 1142], [352.6, 1150],
      [357, 1159], [360.3, 1167.9], [363.9, 1178.5], [367.6, 1190.4]];
  }
  if (id === '544786705') {
    return [[360.3, 1167.9], [371.5, 1163.9], [379, 1161.4], [382.8, 1161.7],
      [384.4, 1164], [386.8, 1171.2], [389, 1177.8], [389.2, 1179.6],
      [386.5, 1182.1], [381, 1184], [375, 1186.3], [367.6, 1190.4]];
  }
  if (id === '135264902') {
    return [[367.6, 1190.4], [370.5, 1201], [374.2, 1211.2], [381.7, 1224.4], ...line.slice(1, 5), [417, 1265.45], line.at(-1)];
  }
  if (id === '188007447') {
    return [...line.slice(0, 3), [113, 987.5], [134.71, 953.92], line.at(-1)];
  }
  if (id === '188007448') {
    return [...line.slice(0, 7), [-182, 1120.6], [-158, 1118], ...line.slice(7)];
  }
  if (id === AREA_39_CIRCLE) {
    // Preserve all three junction nodes between the mapped arcs.
    return [line[0], line[1], [93.92, 1048.93], line[2], [87.26, 1049.14],
      line[3], line[4], [80.3, 1042.3], line[5], [80.46, 1035.39], line[6],
      [85, 1030.09], line[7], [91.9, 1028.8], line[8], [97.94, 1031.97], line[9],
      [100.74, 1038.18], line[10], line[0]];
  }
  if (id === '323784908') {
    // Restore the curve and C.W. Chu driveway on the long straight.
    return [line[0], [104.45, 1048.91], line[1], line[2], [142.2, 1057.4],
      [170.2, 1062], [191.9, 1065.5], [226.1, 1071], [245.3, 1074.2], [285.9, 1080.9],
      line[3], line[4]];
  }
  if (id === NORTH_CIRCUIT) {
    // Balance the tangent at the last bend before the 199 m straight.
    return [...line.slice(0, 6), [512.1, 1181.1], [542.4, 1206.1], [588, 1243.7], line.at(-1)];
  }
  if (id === STORES_LANE) {
    // Round the inside corner at the end of the stores. The simplified
    // chord clips the easternmost bay on the way back up the slope.
    return [line[0], [638.2, 1298.4], [635.1, 1300.8], [631.7, 1301], [628.4, 1299.5], [624, 1295.7], [618, 1290],
      [610, 1283], [599, 1276], line.at(-1)];
  }
  if (id === EAST_CIRCUIT) {
    // Keep the Hall 1 junction at its mapped elevation sample.
    return [...line.slice(0, 9), [860, 1689.3], [866.3, 1736], ...line.slice(9)];
  }
  if (id === HALL_ONE_DRIVE) {
    return [...line.slice(0, -1), [809.6, 1642.6]];
  }
  if (id === HALL_ONE_CIRCLE) {
    return Array.from({ length: 33 }, (_, i) => {
      const angle = i * Math.PI / 16;
      return [HALL_ONE_CENTRE[0] + 9.5 * Math.cos(angle),
        HALL_ONE_CENTRE[1] + 9.5 * Math.sin(angle)];
    });
  }
  if (id === '230172681') {
    // Turn between the two International House stair bays.
    return [[-14, 1302], [-5, 1303], [4.5, 1308], ...line.slice(1)];
  }
  if (id === CHUNG_CHI_UPPER) {
    // Space the controls around the Staff Club switchback. The long
    // straight otherwise makes the spline loop inside the short bend.
    return [
      ...line.slice(0, 4), [320.9, 2102.9], [344, 2081], [363, 2063],
      [371, 2055.7], line[5], [375.3, 2046], [376.7, 2039.3],
      [382.5, 2024], line[8], [391, 2001], [390.5, 1994], [386, 1988],
      line[11], [368, 1976.3], [361, 1980], ...line.slice(14, 28),
      [271, 1873], [282, 1867.5], [295, 1865], [303, 1863],
      [307.5, 1858], line.at(-1),
    ];
  }
  // End the service spur at the west apron of the New Asia stage.
  if (id === CHENG_MING_SPUR) return [line[0], [384,1557.6]];
  if (id === '135905416') {
    return [line[0], [291.4, 1532], [291.5, 1514.1], [292.5, 1508],
      [297, 1504], HUMANITIES_FORK];
  }
  if (id === CHENG_MING_LINK) {
    // Round the south corner of Grace Tien to reach the turning circle.
    return [line[0], [501, 1633], [510, 1637], [520, 1633], [529, 1619],
      [537, 1606], [545, 1599], [569, 1588], [596, 1574], [609, 1567],
      [614, 1561], [616, 1548], [618, 1540], [623, 1534], [629, 1532.5], [635, 1525]];
  }
  if (id === CHENG_MING_CIRCLE) {
    // Keep the island circular inside the two surveyed wings.
    return Array.from({ length: 33 }, (_, i) => {
      const angle = (12 + i) * Math.PI / 16;
      return [CHENG_MING_CENTRE[0] + 6.36 * Math.cos(angle),
        CHENG_MING_CENTRE[1] + 6.36 * Math.sin(angle)];
    });
  }
  // The parking aisle continues straight across the bend below Xuesi Hall.
  if (id === NEW_ASIA_AISLE) return [NEW_ASIA_AISLE_JOIN, [440.1, 1521.8]];
  if (id === NEW_ASIA_NORTH) {
    // Follow the actual north kerb of Humanities. The old approximation
    // put the road on the wooded bank beyond the retaining wall.
    return [line[0], [307, 1537], [307.2, 1514], [307.45, 1506], [307.5, 1503.8],
      [307.72, 1501.92], [308.38, 1500.14], HUMANITIES_FORK, [310.84, 1497.29], [312.5, 1496.38],
      [317, 1494.6], [325.6, 1491.15], [336, 1487.7], [345, 1485.55],
      [353.4, 1483.93], [365, 1482], [380, 1480.1], [389, 1479.8], [408, 1479.8],
      [418.1, 1481.35], [424.7, 1485.9], [429.535, 1489.96], [442.9, 1499],
      line[8], [474, 1506], [489, 1506.5],
      [492.6, 1511.5], [493.5, 1517.2], [495.3, 1520.5], [497.8, 1521.8],
      NEW_ASIA_AISLE_JOIN, [503, 1521.8], [517, 1521.8], [523, 1522.15],
      [528, 1524], [534, 1529], [536, 1538], ...line.slice(14)];
  }
  if (id === NEW_ASIA_SOUTH) {
    return [...line.slice(0, 4), [412.9, 1623.4], [389.5, 1612.2], ...line.slice(5)];
  }
  if (id === MORNINGSIDE_DRIVE) {
    // The mapped covered drive turns under the dining terrace and
    // the low block. Keep the curve north of the high block footing.
    return [
      line[0], [641.6, 1781.8], [634, 1787], [626, 1791], [618, 1794],
      [610, 1794.4], [602, 1794], [596, 1794.5], [589, 1798.4],
      ...line.slice(-3),
    ];
  }
  if (id === SH_HO_DRIVE) {
    // Keep the compound bend outside the western court at S.H. Ho.
    return [line[0], line[1], [562, 1831], [554, 1839], [544, 1855], SH_HO_TURN];
  }
  if (id === AVENUE_OUT) return [[755.5, 1946.7], [773.1, 1945.9], [798.2, 1944.4], [805.5, 1943.4]];
  if (id === STATION_CIRCLE_NORTH) {
    // Keep all four junctions on the circle, including the Station Road
    // turn which falls between two points of the simplified arc.
    return [...line.slice(0, 6), [809.2, 1962.2], line[6], [800.5, 1958.2], ...line.slice(7)];
  }
  if (id === UNIVERSITY_APPROACH) {
    // Pick up the Sports Centre and Progress Road entrances and
    // curve south of the pointed end of Lee Quo Wei Hall.
    return [...line.slice(0, 3), [682.2, 1934.8], [669.4, 1931.9], [643, 1926], line[3],
      [561, 1907], [546, 1904], SH_HO_TURN, ...line.slice(6)];
  }
  if (id === CHAPEL_ROAD) {
    // Allow for the projecting ribs of Sino at the lower fork.
    // Keep the turning head clear of the theology building. A sharp
    // right angle here folds the inner kerb back over the asphalt.
    return [line[0], [292.3, 2149.3], [284, 2152.8], ...line.slice(3, -2),
      [213.5, 1992.1], [209.2, 1988.2],
      [207.5, 1985.1], [207.7, 1982], line.at(-1)];
  }
  if (id === CHUNG_CHI_LOWER) {
    // Carry both lanes past the south return of Lee Hysan Concert Hall.
    return [line[0], [432.6, 2460.4], [435.2, 2456.7], [436.5, 2453.7], [437.2, 2450.3],
      [436, 2443.7], [433, 2438.5],
      [424, 2424], [418.5, 2412.5], [390, 2361], [378, 2339], [367, 2320],
      [360, 2307], CHUNG_CHI_GATE];
  }
  if (id === CHUNG_CHI_MIDDLE) {
    // The gate sits in the gap between Hui Yeung Shing and the administration block.
    return [CHUNG_CHI_GATE, [357.7, 2286], [356.5, 2274], [352, 2260],
      [345.8, 2243.1], [338.2, 2227.8], [329.5, 2210.4], [320.4, 2193.7], ...line.slice(3)];
  }
  if (id === CHUNG_CHI_SERVICE) {
    // Use a single lane in front of the projecting Chen Kou Bun facade.
    return [CHUNG_CHI_GATE, [349, 2301.1], [342, 2301], [337, 2297.5],
      [331, 2288], [324, 2275], [319, 2270], [309.5, 2264.8], [305.5, 2260.5],
      [292.1, 2238.1], [280, 2217.2], line.at(-1)];
  }
  if (id === '655057312') {
    // The long OSM chord crosses the northern row of houses. Follow
    // the lane between the two rows in the Lands Department aerial.
    return [
      line[0], [-347, 2281], [-341, 2279], [-336, 2276], [-332, 2275],
      [-326, 2276], [-311, 2285], [-304, 2289], [-296, 2297], [-281.5, 2311],
      [-273, 2330], [-261, 2349], [-253, 2355.5], [-244, 2360], [-223, 2367],
      [-194, 2372], [-164, 2377], [-141, 2381], [-121, 2384], [-110, 2386], line.at(-1),
    ];
  }
  if (id === POND_SOUTH) {
    // Balance the spacing of the control points before the long straight.
    return [...line.slice(0, 6), [427, 2316], [409, 2302], [400, 2293],
      [395, 2284], [387, 2263], line.at(-1)];
  }
  if (id === HO_TIM_FORK) {
    // The bundled line doubles back tightly at the Ho Tim branch.
    return [line[0], [373.3, 2237.8], [369.3, 2237.4], [366.8, 2236.8], [364.9, 2235.1],
      [364.9, 2232.7], [366.4, 2230.8], [369.6, 2228.6], [373, 2225], line.at(-1)];
  }
  if (id === STATION_WEST) {
    // The westbound one-way lane passes the shelter at Pond Crescent.
    return [
      ...line.slice(0, 5), [543.7, 2345.8], [532, 2351.8], [519, 2358.2],
      [506.6, 2364.6], line.at(-1),
    ];
  }
  if (id === INNOPORT_DRIVE) {
    // One service lane climbs between the parallel walls.
    return [
      line[0], [503.6, 2399.3], [504.5, 2405.2], [507.3, 2422],
      [508.45, 2432], [511.4, 2449.6],
    ];
  }
  if (id === STATION_ROAD) {
    // Hold the inside bend off the projecting end of Fong Shu Chuen.
    return [line[0], [600.9, 2241.7], line[1], [622, 2204.5], line[2],
      line[3], [706.8, 2110.1], [757, 2059], [789, 2026.6],
      line[4], line[5], line[6], [811, 1977], line.at(-1)];
  }
  if (id === BETHLEHEM_DRIVE) {
    // The long chord is tangent to the hostel stair projection. Hold
    // the full width of the two-way drive to its southwest.
    return [
      line[0], line[1], [182.2, 1562], [180, 1553.4], [168, 1536.3],
      [159, 1522.5], line.at(-1),
    ];
  }
  if (id === HALL_FOUR_LOOP) {
    // The short entrance meets the closed loop at the west stair bay.
    // Shape the north and east bends independently of the entry tangent.
    const junction = HALL_FOUR_ENTRY.points[1];
    return [
      junction, [19.25, 1258.6], [20.1, 1261], [21.6, 1263.4], [25, 1271], [35.5, 1280],
      [45, 1282], [51.1, 1280.8], [54.7, 1279.1], [56.5, 1276.4],
      [56.6, 1273.1], [55.6, 1269], [49.6, 1251], [46.7, 1242.5],
      [45.2, 1238.9], [43.6, 1236.8], [41.2, 1235.7], [38.6, 1235.8],
      [36.2, 1236.9], [33.6, 1239.6], [25.1, 1249.4], [21.5, 1252], [19.9, 1254], junction,
    ];
  }
  if (id === RESIDENCE_LANE_TWO) {
    // Keep the shared junction on Residence Lane 2 clear of House 2.
    return line.flatMap(([e, s]) => {
      if (e === 60.7 && s === 1306.8) return [[61.2, 1309.3], [e, s], [59.5, 1304.6]];
      if (e === 53.3 && s === 1300.9) return [[55.7, 1301.5], [e, s], [48, 1300.3]];
      if (e === 11.4 && s === 1261.1) return [[14, 1260]];
      if (e === 22.1 && s === 1286.2) return [[17.8, 1285.8], [16, 1276]];
      return [[e, s]];
    });
  }
  if (id === VILLAGE_PATH) {
    // A single service lane fits the gap between Mong Man Wai and
    // International House 5. Turn north west of Panacea Lodge.
    return [line[0], [497,1722.9], [502.4,1716.6],
      ...VILLAGE_LANE.map(([e,s]) => [e,s])];
  }
  if (id === CLINIC_CIRCLE) {
    return Array.from({ length: 33 }, (_, i) => {
      const angle = (14 + i) * Math.PI / 16;
      return [CLINIC_CENTRE[0] + 5.75 * Math.cos(angle),
        CLINIC_CENTRE[1] + 5.75 * Math.sin(angle)];
    });
  }
  if (id === CLINIC_NORTH) {
    // Stay west of the stair bay on the return from the island.
    return [[595.966, 1726.934], [610, 1717.1], [621, 1708.5],
      [624.5, 1701.5], [627.68, 1684.15]];
  }
  if (id === CLINIC_SOUTH) {
    return [line[0], [446, 1816], [453, 1820], [461, 1820], [470, 1814],
      [501.5, 1785.3], [514, 1773], line[5], [542, 1750], [551, 1745],
      [557, 1744.3], [566, 1741.4], [578, 1736.6], [586.588, 1733.2]];
  }
  if (id === RESIDENCE_WEST_DRIVE) return [line[0], [-182.4, 1517], line[1], [-167, 1499], line.at(-1)];
  if (id === RESIDENCE_LANE_ONE) {
    // Ease Residence Lane 1 around the southwest corner of Wu Yee Sun.
    return [line[0], [-121, 1495.8], line[1], [-153.7, 1488.4], [-181, 1483], [-212, 1475],
      [-230, 1471], [-246, 1468], ...line.slice(3)];
  }
  if (id === SHAW_HOSTEL_ACCESS) {
    return [
      line[0], [-295, 1295.6], [-313.5, 1284.3], [-319.7, 1282.1],
      [-330, 1283.3], [-340, 1285], [-350, 1287], [-359, 1289.6],
      [-369, 1288.2], line.at(-1),
    ];
  }
  if (id === WEST_CIRCUIT) {
    // Carry Campus Circuit West around the north corner of Hostel II.
    return line.map(([e, s]) => [e, s - 2.6 * Math.max(0, 1 - Math.hypot(e + 357, s - 1256) / 20)]);
  }
  if (id === SHAW_TURN) return rotaryArc(SHAW_CENTRE, 9.1, 148, 377, 12);
  if (id === '135313708') return [...line.slice(0, -1), SHAW_EAST];
  if (id === SHAW_LANE) {
    // Give the spline a short tangent so it cannot swing into Kuo Mou.
    return [...line.slice(0, 4), [-342, 1409.8], [-333.8, 1405.1], [-316, 1395.4], SHAW_WEST];
  }
  return line;
}

// The estate lanes alternate short corners with straights up to 48 m.
// Limit spline control spacing so the inner kerb cannot double back
// around a house, leaving disconnected fragments after clearance checks.
function estateControls(line) {
  const points = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i];
    const steps = Math.ceil(hypot2(...a, ...b) / 6);
    for (let k = 1; k < steps; k++) {
      points.push([lerp(a[0], b[0], k / steps), lerp(a[1], b[1], k / steps)]);
    }
    points.push(b);
  }
  return points;
}

function smoothResample(line, step = STEP_M, keepCorners = false) {
  const pts = dedupe(line);
  if (pts.length < 2) return pts;
  const closed = isClosed(pts);
  const src = closed ? pts.slice(0, -1) : pts;
  if (src.length === 2) {
    const len = hypot2(src[0][0], src[0][1], src[1][0], src[1][1]);
    const n = Math.max(1, Math.round(len / step));
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      out.push([lerp(src[0][0], src[1][0], t), lerp(src[0][1], src[1][1], t)]);
    }
    return out;
  }
  const dense = [];
  // Retain the spline knots on roads with side branches. Otherwise
  // decimation can skip a junction needed to match the two deck heights.
  const knots = new Set();
  const count = src.length;
  const last = closed ? count : count - 1;
  for (let i = 0; i < last; i++) {
    const p0 = src[(i - 1 + count) % count];
    const p1 = src[i];
    const p2 = src[(i + 1) % count];
    const p3 = src[(i + 2) % count];
    const a = closed || i > 0 ? p0 : p1;
    const d = closed || i < last - 1 ? p3 : p2;
    const segLen = hypot2(p1[0], p1[1], p2[0], p2[1]);
    const n = Math.max(2, Math.ceil(segLen / Math.min(step, Math.max(1.6, step * 0.45))));
    if (keepCorners) knots.add(dense.length);
    for (let k = 0; k < n; k++) dense.push(catmullRom(a, p1, p2, d, k / n));
  }
  dense.push(closed ? src[0] : src[src.length - 1]);
  const out = [dense[0]];
  let acc = 0;
  for (let i = 1; i < dense.length; i++) {
    acc += hypot2(dense[i - 1][0], dense[i - 1][1], dense[i][0], dense[i][1]);
    if (acc >= step || knots.has(i) || i === dense.length - 1) {
      out.push(dense[i]);
      acc = 0;
    }
  }
  out[0] = closed ? src[0] : pts[0];
  out[out.length - 1] = closed ? src[0] : pts[pts.length - 1];
  return dedupe(out, 0.25);
}

function splitAtHero(line) {
  const pieces = [];
  let cur = [];
  for (const p of line) {
    if (inHero(p[0], p[1], 2)) {
      if (cur.length >= 2) pieces.push(cur);
      cur = [];
    } else {
      cur.push(p);
    }
  }
  if (cur.length >= 2) pieces.push(cur);
  return pieces;
}

function makeCanvasTexture(draw, w = 256, h = 256) {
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

function makeWalkTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#cfd2d4';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(150,154,158,0.45)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= w; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
  }, 128, 128);
}

function makeGraniteTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#9aa0a4';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      for (let x = 0; x < w; x += 16) {
        const n = 168 + ((x * 13 + y * 7) % 18);
        ctx.fillStyle = `rgb(${n},${n + 2},${n + 4})`;
        ctx.fillRect(x + 1, y + 1, 14, 14);
      }
    }
    ctx.strokeStyle = 'rgba(92,98,102,0.42)';
    for (let i = 0; i <= w; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
  }, 144, 144);
}

function makeGrassTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#5f8d45';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      const x = (i * 47) % w;
      const y = (i * 91) % h;
      ctx.fillStyle = i % 2 ? 'rgba(78,130,52,0.45)' : 'rgba(112,158,72,0.35)';
      ctx.fillRect(x, y, 2, 3);
    }
  }, 128, 128);
}

function makeLawnTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#4a8338';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 48; i++) {
      const x = (i * 67) % w;
      const y = (i * 41) % h;
      ctx.fillStyle = i % 2 ? 'rgba(62,118,46,0.28)' : 'rgba(92,148,62,0.22)';
      ctx.beginPath();
      ctx.ellipse(x, y, 18 + (i % 7), 12 + (i % 5), i * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 2200; i++) {
      const x = (i * 53) % w;
      const y = (i * 97) % h;
      ctx.fillStyle = i % 3 === 0 ? '#3c742f' : i % 3 === 1 ? '#5b9644' : '#6eae52';
      ctx.fillRect(x, y, 2, 3);
    }
  }, 256, 256);
}

function makeWarmGraniteTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#c4b49a';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 18) {
      for (let x = 0; x < w; x += 18) {
        const n = 176 + ((x * 11 + y * 5) % 22);
        ctx.fillStyle = `rgb(${n},${n - 10},${n - 24})`;
        ctx.fillRect(x + 1, y + 1, 16, 16);
      }
    }
    ctx.strokeStyle = 'rgba(120,104,84,0.38)';
    for (let i = 0; i <= w; i += 18) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
  }, 144, 144);
}

function makeBallastTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#8d8478';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const x = (i * 47) % w;
      const y = (i * 91) % h;
      const c = 110 + (i % 40);
      ctx.fillStyle = `rgb(${c},${c - 8},${c - 18})`;
      ctx.fillRect(x, y, 2, 2);
    }
  });
}

// Grow the road layers in GPU attribute format. Most layers are small,
// but the main pavement spans hundreds of thousands of vertices.
class MeshBuf {
  constructor(PositionArray = Float32Array) {
    this.vertices = 0;
    this.indices = 0;
    this.pos = new PositionArray(3072);
    this.uv = new Float32Array(2048);
    this.idx = new Uint32Array(3072);
  }
  grow(array) {
    const larger = new array.constructor(array.length * 2);
    larger.set(array);
    return larger;
  }
  vert(x, y, z, u, v) {
    const i = this.vertices++;
    if (3 * i === this.pos.length) {
      this.pos = this.grow(this.pos);
      this.uv = this.grow(this.uv);
    }
    this.pos[i * 3] = x;
    this.pos[i * 3 + 1] = y;
    this.pos[i * 3 + 2] = z;
    this.uv[i * 2] = u;
    this.uv[i * 2 + 1] = v;
    return i;
  }
  quad(a, b, c, d) {
    this.tri(a, b, c);
    this.tri(a, c, d);
  }
  tri(a, b, c) {
    if (this.indices === this.idx.length) this.idx = this.grow(this.idx);
    this.idx[this.indices++] = a;
    this.idx[this.indices++] = b;
    this.idx[this.indices++] = c;
  }
  geometry() {
    const geo = new THREE.BufferGeometry();
    const positions = this.pos.subarray(0, this.vertices * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(this.uv.slice(0, this.vertices * 2), 2));
    const indices = this.idx.subarray(0, this.indices);
    geo.setIndex(new THREE.BufferAttribute(this.vertices > 65535 ? indices.slice() : new Uint16Array(indices), 1));
    geo.computeVertexNormals();
    return geo;
  }
}

function addMesh(group, buf, material, name) {
  if (!buf.indices) return null;
  const mesh = new THREE.Mesh(buf.geometry(), material);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.userData.noCast = true;
  mesh.name = name;
  group.add(mesh);
  return mesh;
}

function framesFromSurvey(line) {
  const scene = line.map((p) => {
    const [x, z] = surveyToScene(p[0], p[1]);
    return { e: p[0], s: p[1], x, z };
  });
  const frames = [];
  let dist = 0;
  for (let i = 0; i < scene.length; i++) {
    const prev = scene[Math.max(0, i - 1)];
    const next = scene[Math.min(scene.length - 1, i + 1)];
    let tx = next.x - prev.x;
    let tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    tx /= len;
    tz /= len;
    if (i) dist += Math.hypot(scene[i].x - scene[i - 1].x, scene[i].z - scene[i - 1].z);
    frames.push({
      ...scene[i],
      tx,
      tz,
      nx: -tz,
      nz: tx,
      dist,
    });
  }
  return frames;
}

function offsetPoint(frame, lateral) {
  if (typeof lateral === 'function') lateral = lateral(frame);
  return [frame.x + frame.nx * lateral, frame.z + frame.nz * lateral];
}

function roadDeckY(getGroundY, frame, half, extraLift = 0) {
  const [lx, lz] = offsetPoint(frame, -half);
  const [rx, rz] = offsetPoint(frame, half);
  const hL = getGroundY(lx, lz);
  const hC = getGroundY(frame.x, frame.z);
  const hR = getGroundY(rx, rz);
  let deck = Math.max(hC, (hL + hR) * 0.5) + 0.08 + (Math.abs(hL - hR) > 0.28 ? 0.08 : 0) + extraLift;
  // Hero pad sits near y = -0.015; keep interchange roads above the plaza overlay.
  // Lake-side roads on surveyed terrain run below the station datum.
  const lakeside = frame.e >= 390 && frame.e <= 650 && frame.s >= 1980 && frame.s <= 2380;
  if (!lakeside && hC < -0.04) deck = Math.max(deck, 0.11 + extraLift);
  return {
    hL,
    hC,
    hR,
    deck,
  };
}

function emitStrip(buf, frames, lat0, lat1, y0fn, y1fn, u0, u1, blockedEdge) {
  let prev = null;
  for (const frame of frames) {
    const [x0, z0] = offsetPoint(frame, lat0);
    const [x1, z1] = offsetPoint(frame, lat1);
    const y0 = y0fn(frame);
    const y1 = y1fn(frame);
    const a = buf.vert(x0, y0, z0, u0, frame.dist * 0.18);
    const b = buf.vert(x1, y1, z1, u1, frame.dist * 0.18);
    if (prev && !blockedEdge?.(prev[2], frame)) buf.quad(prev[0], prev[1], b, a);
    prev = [a, b, frame];
  }
}

// Only adjust the elevation of existing walkable quads. Keeping the original
// edges preserves every building exclusion and every junction cut. Some
// strips straddle a terrain ridge, so corner heights alone are insufficient.
function fitFootpaths(path, skirt, terrain) {
  const pos = path.pos.subarray(0, path.vertices * 3);
  const idx = path.idx.subarray(0, path.indices);
  const lifts = new Float32Array(pos.length / 6);
  // emitStrip writes a pair of vertices at every cross section.
  for (let i = 0; i < pos.length; i += 6) {
    const x = pos[i], z = pos[i + 2], u = pos[i + 3], v = pos[i + 5];
    pos[i + 1] = pos[i + 4] = Math.max(terrain(x, z), terrain(u, v),
      terrain((x + u) / 2, (z + v) / 2)) + .07;
  }
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    let lift = 0;
    for (let j = 0; j <= 6; j++) {
      for (let k = 0; k <= 6 - j; k++) {
        const at = d => ((6 - j - k) * pos[a + d] + j * pos[b + d] + k * pos[c + d]) / 6;
        lift = Math.max(lift, terrain(at(0), at(2)) + .04 - at(1));
      }
    }
    for (const index of [a, b, c]) {
      const pair = Math.floor(index / 6);
      lifts[pair] = Math.max(lifts[pair], lift);
    }
  }
  for (let i = 0; i < pos.length; i += 6) {
    pos[i + 1] += lifts[i / 6];
    pos[i + 4] = pos[i + 1];
  }
  const edge = (vertex, top) => {
    const i = vertex * 3, x = pos[i], z = pos[i + 2];
    return skirt.vert(x, top ? pos[i + 1] : terrain(x, z) - .12, z, 0, 0);
  };
  for (let i = 0; i < idx.length; i += 6) {
    for (const [a, b] of [[idx[i], idx[i + 5]], [idx[i + 1], idx[i + 2]]]) {
      skirt.quad(edge(a, true), edge(b, true), edge(b, false), edge(a, false));
    }
  }
}

function emitWall(buf, frames, lateral, yTopFn, yBotFn, u) {
  let prev = null;
  for (const frame of frames) {
    const [x, z] = offsetPoint(frame, lateral);
    const top = buf.vert(x, yTopFn(frame), z, u, frame.dist * 0.18);
    const bot = buf.vert(x, yBotFn(frame), z, u + 0.2, frame.dist * 0.18);
    if (prev) buf.quad(prev[0], top, bot, prev[1]);
    prev = [top, bot];
  }
}

function contiguousRuns(frames, blocked) {
  const runs = [];
  let cur = [];
  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i];
    if (blocked(frame, i)) {
      if (cur.length >= 2) runs.push(cur);
      cur = [];
    } else {
      cur.push(frame);
    }
  }
  if (cur.length >= 2) runs.push(cur);
  return runs;
}

function smoothDeckSamples(samples, radius = 2) {
  const raw = samples.map((s) => s.h.deck);
  for (let i = 0; i < samples.length; i++) {
    let sum = 0;
    let n = 0;
    for (let k = i - radius; k <= i + radius; k++) {
      if (k < 0 || k >= samples.length) continue;
      sum += raw[k];
      n += 1;
    }
    const floor = samples[i].h.hC + 0.075;
    samples[i].h.deck = Math.max(floor, sum / Math.max(1, n));
  }
  return samples;
}

function emitSkirt(buf, frames, getGroundY, half, side, deckFn, followToe = false) {
  let prev = null;
  for (const frame of frames) {
    const lat = side * half;
    const [x, z] = offsetPoint(frame, lat);
    const deck = deckFn(frame);
    const ground = getGroundY(x, z);
    const gap = deck - ground;
    if (gap < 0.08) {
      prev = null;
      continue;
    }
    const drop = Math.min(3.4, Math.max(0.55, gap + 0.42));
    const toeLat = lat + side * (gap > 0.7 ? 0.22 : 0.48);
    const [tx, tz] = offsetPoint(frame, toeLat);
    const toeY = Math.min((followToe ? getGroundY(tx, tz) : ground) - 0.06, deck - drop);
    const top = buf.vert(x, deck - 0.012, z, 0, frame.dist * 0.12);
    const bot = buf.vert(tx, toeY, tz, 1, frame.dist * 0.12);
    if (prev) buf.quad(prev[0], top, bot, prev[1]);
    prev = [top, bot];
  }
}

function emitRetainingWall(buf, curb, frames, getGroundY, half, side, deckFn, kerbHeight) {
  let prev = null;
  for (const frame of frames) {
    const lat = side * half;
    const [x, z] = offsetPoint(frame, lat);
    const deck = deckFn(frame);
    const ground = getGroundY(x, z);
    const gap = deck - ground;
    const slope = Math.abs(deckFn(frame) - getGroundY(frame.x, frame.z));
    if (gap < 0.28 && slope < 0.26) {
      prev = null;
      continue;
    }
    const wallH = Math.min(4.2, Math.max(0.95, gap + 0.28));
    const topY = deck + kerbHeight(frame, lat, .22);
    const botY = Math.min(ground - 0.04, topY - wallH);
    const top = buf.vert(x, topY, z, 0, frame.dist * 0.1);
    const bot = buf.vert(x, botY, z, 1, frame.dist * 0.1);
    // Cap only the wall segments we actually build. A continuous cap
    // floats across flat drives and creates a second kerb at entrances.
    const [tx, tz] = offsetPoint(frame, side * (half + .28));
    const inner = curb.vert(x, topY, z, 0, frame.dist * .16);
    const outer = curb.vert(tx, topY - .02, tz, 1, frame.dist * .16);
    if (prev) {
      buf.quad(prev[0], top, bot, prev[1]);
      curb.quad(prev[2], prev[3], outer, inner);
    }
    prev = [top, bot, inner, outer];
  }
}

function collectJunctions(roads, joinM = 3.2) {
  const hits = [];
  for (let i = 0; i < roads.length; i++) {
    const a = roads[i];
    hits.push({ e: a[0][0], s: a[0][1], i });
    hits.push({ e: a[a.length - 1][0], s: a[a.length - 1][1], i });
  }
  const clusters = [];
  for (const hit of hits) {
    // Pok Yin and Yau King meet the ring only 2.9 m apart.
    const tolerance = hypot2(hit.e, hit.s, ...POK_YIN_CENTRE) < 15 ? 1 : joinM;
    let found = null;
    for (const c of clusters) {
      if (hypot2(c.e, c.s, hit.e, hit.s) < tolerance) {
        found = c;
        break;
      }
    }
    if (!found) {
      found = { e: hit.e, s: hit.s, ids: new Set(), n: 0 };
      clusters.push(found);
    }
    found.ids.add(hit.i);
    found.n += 1;
    found.e = (found.e * (found.n - 1) + hit.e) / found.n;
    found.s = (found.s * (found.n - 1) + hit.s) / found.n;
  }
  return clusters.filter((c) => c.ids.size >= 2 && !inHero(c.e, c.s, 4));
}

function pinJunctions(line, junctions, joinM = 1.6) {
  if (line.length < 2) return line;
  const out = line.map((p) => [p[0], p[1]]);
  for (const j of junctions) {
    for (const idx of [0, out.length - 1]) {
      if (hypot2(out[idx][0], out[idx][1], j.e, j.s) < joinM) {
        out[idx] = [j.e, j.s];
      }
    }
  }
  return out;
}

function nearSurveyRoads(east, south, roads, radius) {
  return nearestOnLines(east, south, roads).d <= radius;
}

// Index the centreline segments once. The final distance test is the
// same one used by nearestOnLines, including at cell boundaries.
function roadProximity(roads) {
  const grid = new Map(), cell = x => Math.floor(x / 24);
  const key = (x, z) => x * 65536 + z;
  for (const line of roads) {
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i];
      for (let x = cell(Math.min(a[0], b[0])); x <= cell(Math.max(a[0], b[0])); x++) {
        for (let z = cell(Math.min(a[1], b[1])); z <= cell(Math.max(a[1], b[1])); z++) {
          const k = key(x, z);
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push([a, b]);
        }
      }
    }
  }
  return (e, s, r) => {
    for (let x = cell(e - r); x <= cell(e + r); x++) {
      for (let z = cell(s - r); z <= cell(s + r); z++) {
        const segments = grid.get(key(x, z));
        if (!segments) continue;
        for (const [a, b] of segments) if (distToSegment(e, s, a, b).d <= r) return true;
      }
    }
    return false;
  };
}

function addOsmOverlay(group, roads, getGroundY) {
  const positions = [];
  for (const road of roads) {
    const line = road.points || road;
    for (let i = 0; i < line.length - 1; i++) {
      const [x0, z0] = surveyToScene(line[i][0], line[i][1]);
      const [x1, z1] = surveyToScene(line[i + 1][0], line[i + 1][1]);
      positions.push(x0, getGroundY(x0, z0) + 1.15, z0, x1, getGroundY(x1, z1) + 1.15, z1);
    }
  }
  if (!positions.length) return;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const lines = new THREE.LineSegments(
    geo,
    new THREE.LineBasicMaterial({ color: 0xc026d3, depthTest: false, transparent: true, opacity: 0.92 })
  );
  lines.name = 'osm-road-overlay';
  lines.renderOrder = 8;
  group.add(lines);
}

// Four roads meet at a six-metre-radius roundabout. The short OSM ways
// include both sides of the two splitter islands. Keep their pavement,
// but end the parallel kerbs and lane stripes before the arms converge.
const UNITED_CIRCLE = [-111, 1628.25];
const UNITED_LANDING_Y = 64.19;

function inUnitedJunction(e, s) {
  return hypot2(e, s, 60.1, 1644.8) < 11 || hypot2(e, s, 57.3, 1630.3) < 9
    || hypot2(e, s, 195.1, 1598.5) < 12 || hypot2(e, s, -94, 1641.6) < 9
    || hypot2(e, s, ...UNITED_CIRCLE) < 14
    || hypot2(e, s, -109.5, 1615) < 7
    || hypot2(e, s, -98.6, 1636) < 9.5;
}

// The four split approaches share a narrow strip with the bypass.
// End their kerbs outside the merges, including the long north taper.
function inChakJunction(e, s) {
  return (e > 866 && e < 944 && s > 2509 && s < 2627)
    || (e > 908 && e < 944 && s > 2440 && s <= 2509);
}

// Give the turning loop and the laboratory driveways open mouths.
// The long western spur joins the south approach just below the loop.
function inBiotechJunction(e, s) {
  if (e < 865 || e > 963 || s < 1345 || s > 1465) return false;
  return hypot2(e, s, ...BIOTECHNOLOGY_CENTRE) < 19
    || hypot2(e, s, ...BIOTECHNOLOGY_ENTRY) < 8
    || hypot2(e, s, 892.3, 1375.4) < 8
    || hypot2(e, s, 895.1, 1434.8) < 8
    || hypot2(e, s, 903.9, 1451.3) < 12
    || hypot2(e, s, 945.3, 1440.2) < 11;
}

function inScienceParkCrossing(e, s) {
  if (s > 750 && s < 810 && hypot2(e, s, ...CHONG_CENTRE) < 19) return true;
  if (s < 770 && e > 364 && e < 506) {
    if (hypot2(e, s, ...FO_YIN_CENTRE) < 28 || hypot2(e, s, 450.9, 708.9) < 12
      || hypot2(e, s, 475.9, 726.5) < 14) return true;
  }
  if (s > 980 && s < 1130 && e > 860 && e < 970) {
    if (hypot2(e, s, 921.2, 1047.6) < 10 || hypot2(e, s, 926.5, 1056.5) < 19
      || hypot2(e, s, 880.4, 1001.5) < 22 || hypot2(e, s, 952.8, 1114.7) < 25) return true;
  }
  if (s > 981 && s < 1061 && e > 820 && e < 913) {
    if (hypot2(e, s, 837.4, 1001) < 10 || hypot2(e, s, 886.6, 1041.3) < 12
      || hypot2(e, s, 882.6, 1000.3) < 13) return true;
  }
  if (s < 1060 && e > 450) {
    if (hypot2(e, s, 475.9, 726.5) < 9 || hypot2(e, s, 568.1, 784.1) < 11
      || hypot2(e, s, 659.5, 855.5) < 10 || hypot2(e, s, 674.3, 865.4) < 10
      || hypot2(e, s, 779.5, 944.4) < 10 || hypot2(e, s, 795.3, 956.9) < 10
      || hypot2(e, s, 837.7, 986.7) < 14 || hypot2(e, s, 894.3, 1037.8) < 13
      || hypot2(e, s, 870.9, 1011.9) < 11) return true;
  }
  if (e > 787 && e < 851 && s > 1196 && s < 1256) {
    if (hypot2(e, s, 831.8, 1205.6) < 8 || hypot2(e, s, 809, 1235.6) < 8
      || hypot2(e, s, 804.2, 1241.7) < 10) return true;
  }
  if (e > 730 && e < 820 && s > 1080 && s < 1150) {
    if (hypot2(e, s, 746.3, 1095.2) < 10 || hypot2(e, s, 794, 1115.4) < 10
      || hypot2(e, s, 800.2, 1123.7) < 12) return true;
  }
  if (e > 674 && e < 735 && s > 1055 && s < 1101) {
    if (hypot2(e, s, 691.5, 1074.2) < 8 || hypot2(e, s, 712.4, 1077.9) < 10) return true;
  }
  if (e > 661 && e < 865 && s > 1060 && s < 1180) {
    if (hypot2(e, s, ...WEST_CENTRE) < 19 || hypot2(e, s, 703.7, 1093.8) < 11
      || hypot2(e, s, 683.1, 1082.9) < 13 || hypot2(e, s, 796.9, 1147.5) < 12) return true;
  }
  if (e > 527 && e < 696 && s > 992 && s < 1135) {
    if (hypot2(e, s, 607.1, 1026.9) < 13 || hypot2(e, s, 645.8, 1055.8) < 13) return true;
    if (hypot2(e, s, 539, 1047.9) < 8 || hypot2(e, s, 644.8, 1125.9) < 8
      || hypot2(e, s, 679.5, 1080.6) < 12) return true;
  }
  if (e > 537 && e < 600 && s > 964 && s < 1020) {
    if (hypot2(e, s, 553.9, 987.4) < 10 || hypot2(e, s, 560.6, 978.7) < 11
      || hypot2(e, s, 577, 987.5) < 11 || hypot2(e, s, 572.9, 1001.2) < 12) return true;
  }
  if (hypot2(e, s, 522.4, 756.4) < 14) return true;
  if (e > 402 && e < 513 && s > 810 && s < 949) {
    if (hypot2(e, s, 419.9, 826) < 11 || hypot2(e, s, 438.7, 894.9) < 14
      || hypot2(e, s, 478.9, 931.7) < 19) return true;
  }
  if (s < 838 && e > 350 && e < 445) {
    return hypot2(e, s, 381.7, 776.7) < 12 || hypot2(e, s, 393.5, 785.3) < 12
      || hypot2(e, s, 376, 808.8) < 13 || hypot2(e, s, 417.8, 817.9) < 19
      || hypot2(e, s, 400.7, 790.7) < 7;
  }
  if (e < 380 && s < 980) {
    return hypot2(e, s, 335.6, 862.5) < 32 || hypot2(e, s, 314.5, 868.4) < 21
      || hypot2(e, s, 255.8, 866.2) < 24 || hypot2(e, s, 228, 856) < 14
      || hypot2(e, s, 166.3, 808) < 11 || hypot2(e, s, 169.1, 824.6) < 12 || hypot2(e, s, 338.6, 924) < 23
      || hypot2(e, s, 303, 906) < 19;
  }
  // The two-lane roundabout feeds a fork and two short turning
  // pockets. Keep the centre island kerb continuous at the joins.
  if (s > 1138 && s < 1327 && e > 831 && e < 979) {
    if (hypot2(e, s, ...PARK_CENTRE) < 28 || hypot2(e, s, 849.5, 1163.7) < 10
      || hypot2(e, s, 923.8, 1207.9) < 13 || hypot2(e, s, 938, 1236) < 18
      || hypot2(e, s, 955, 1262) < 23 || hypot2(e, s, 919.1, 1280.8) < 23
      || hypot2(e, s, 969.1, 1312.7) < 30) return true;
  }
  if (hypot2(e, s, 885.1, 1341.3) < 8 || hypot2(e, s, 867.8, 1302.4) < 12) return true;
  if (s < 1230) {
    if (e < 920 || e > 1010) return false;
    return hypot2(e, s, 931.7, 1114.7) < 11
      || hypot2(e, s, 952, 1116) < 6
      || hypot2(e, s, 951.5, 1129.5) < 7
      || hypot2(e, s, 963.9, 1160) < 7
      || hypot2(e, s, 967, 1168) < 7
      || hypot2(e, s, 972, 1175) < 7
      || hypot2(e, s, 958, 1174) < 10
      || hypot2(e, s, 986, 1199) < 7
      || hypot2(e, s, 997, 1202) < 7;
  }
  if (e > 995 && e < 1030 && s > 2195 && s < 2242) return true;
  if (e > 930 && e < 985 && s > 2100 && s < 2176) return true;
  if (e < 946 || e > 1040) return false;
  return hypot2(e, s, 969.1, 1312.7) < 15
    || hypot2(e, s, 977.2, 1955.2) < 12
    || hypot2(e, s, 989.8, 1430) < 17
    || hypot2(e, s, 998.6, 1513.5) < 18
    || hypot2(e, s, 982.6, 1672.1) < 13
    || hypot2(e, s, 962.9, 1675.9) < 10
    || hypot2(e, s, 994.5, 1763) < 13
    || hypot2(e, s, 982, 1758) < 8
    || hypot2(e, s, 1002, 1884) < 10
    || hypot2(e, s, 984, 1880.5) < 16;
}

function inWaterfrontJunction(e, s) {
  return inChakJunction(e, s) || inBiotechJunction(e, s) || inScienceParkCrossing(e, s);
}

function inStationJunction(e, s) {
  if (e > 497 && e < 550 && s > 2398 && s < 2465) {
    return hypot2(e, s, 504.5, 2405.2) < 5 || hypot2(e, s, 507.3, 2422) < 5
      || hypot2(e, s, 538.2, 2417) < 10 || hypot2(e, s, 542.8, 2450.5) < 20;
  }
  if (hypot2(e, s, 498.1, 2367.4) < 11) return true;
  if (s < 1930 || s > 2314 || e < 550 || e > 833) return false;
  return hypot2(e, s, 571.2, 2295.7) < 18
    || hypot2(e, s, 600.9, 2241.7) < 14
    || hypot2(e, s, 650.5, 2168.7) < 11
    || hypot2(e, s, 667.8, 2149.7) < 11
    || hypot2(e, s, 706.8, 2110.1) < 11
    || hypot2(e, s, 722.5, 2138.9) < 9
    || hypot2(e, s, 808.5, 1952.5) < 19;
}

function inOpenJunction(e, s) {
  // These courts already have fitted approaches. Keep the generic
  // junction disc and the service kerbs out of their entrances.
  if (hypot2(e, s, ...RESIDENCE_COURT.points[0]) < 4
      || hypot2(e, s, ...CHENG_COURT.points[0]) < 3
      || hypot2(e, s, ...HALL_COURT.points[0]) < 5) return true;
  if (hypot2(e, s, -300.9, 2538.4) < 5) return true;
  if (hypot2(e, s, -400.8, 1761.7) < 11) return true;
  if (hypot2(e, s, 618.9, 2414.7) < 1.6) return true;
  // The outer pavement of these hillside streets used to span the
  // service-road mouths even where the two asphalt decks met.
  if (s > 2100 && e < -245 && (hypot2(e, s, -414.4, 2167.1) < 9
    || hypot2(e, s, -324.2, 2638.3) < 9 || hypot2(e, s, -268, 2508.1) < 9)) return true;
  if (s > 2670 && (hypot2(e, s, 200.1, 2715.4) < 10
    || hypot2(e, s, 234.5, 2684.8) < 8 || hypot2(e, s, 466.4, 2696.1) < 8)) return true;
  if (s < 1010 && e < -280 && hypot2(e, s, -289.6, 994.2) < 9) return true;
  if (s > 2630 && s < 2710 && e > 520 && e < 580
    && (hypot2(e, s, ...LAI_PING_CENTRE) < 20 || hypot2(e, s, ...LAI_PING_NORTH) < 11
      || hypot2(e, s, ...LAI_PING_SOUTH) < 15)) return true;
  if (e < -280 && s > 820 && s < 890
    && (hypot2(e, s, -297.7, 833.7) < 7 || hypot2(e, s, -322.2, 869.3) < 10)) return true;
  if (e < -180 && s > 900 && s < 970 && hypot2(e, s, ...YAU_KING_FORK) < 23) return true;
  if (e < -130 && s > 850 && s < 980
    && (hypot2(e, s, ...POK_YIN_FORK) < 36 || hypot2(e, s, ...POK_YIN_CENTRE) < 18)) return true;
  if (s > 2630 && s < 2690 && e > 450 && e < 530
    && (hypot2(e, s, ...LAI_PING_WEST) < 7 || hypot2(e, s, ...LAI_PING_JOIN) < 7
      || hypot2(e, s, ...LAI_PING_FORK) < 9)) return true;
  if (e < -250 && s > 1090 && s < 1113 && hypot2(e, s, ...CHEUNG_TAI_JUNCTION) < CHEUNG_TAI_LANDING_M) return true;
  if (e < -315 && s > 1015 && s < 1080
    && (hypot2(e, s, -417.2, 1064.7) < 9 || hypot2(e, s, -326.1, 1026.1) < 9)) return true;
  if (s > 1245 && s < 1270 && hypot2(e, s, 16.6, 1258) < 10) return true;
  if (s > 1685 && s < 1743 && e < -75 && e > -186
    && (hypot2(e, s, -158, 1723) < 8 || hypot2(e, s, -130.1, 1725.5) < 8
      || hypot2(e, s, -171.9, 1731.8) < 9 || hypot2(e, s, -86.7, 1725.7) < 8)) return true;
  if (s > 950 && s < 1005
    && (hypot2(e, s, 190.3, 965.5) < 8 || hypot2(e, s, 224.2, 986.4) < 8)) return true;
  if (e > 830 && s > 2730 && hypot2(e, s, 845.8, 2745.1) < 10) return true;
  if (e < 25 && s > 772 && s < 865
    && (hypot2(e, s, -23.1, 818.4) < 8 || hypot2(e, s, -73.2, 784.5) < 8
      || hypot2(e, s, -3.6, 855.7) < 9 || hypot2(e, s, -1.9, 833.9) < 8
      || hypot2(e, s, 13.8, 844.9) < 9)) return true;
  if (e < -240 && s > 1150 && s < 1459
    && (hypot2(e, s, ...SHAW_CENTRE) < 19 || hypot2(e, s, -381.5, 1286.5) < 10
      || hypot2(e, s, -251, 1165.2) < 12)) return true;
  if (s > 1474 && s < 1502 && hypot2(e, s, -153.7, 1488.4) < 13) return true;
  if (s > 1305 && s < 1458 && (hypot2(e, s, 61.4, 1319.1) < 11
    || hypot2(e, s, -351.7, 1444.5) < 12)) return true;
  if (s > 1684 && s < 1710 && e > -175 && e < -101
    && (hypot2(e, s, -113.1, 1697) < 13 || hypot2(e, s, -159.2, 1695.8) < 12)) return true;
  if (e > -111 && e < 15 && s > 1458 && s < 1517
    && (hypot2(e, s, -94.6, 1501.3) < 12 || hypot2(e, s, 3, 1471.6) < 9)) return true;
  if (e > 365 && e < 391 && hypot2(e, s, 376.2, 1969) < 14) return true;
  if (e > 419 && e < 445 && s > 1770 && s < 1824
    && (hypot2(e, s, ...SCIENCE_JUNCTION) < 7 || hypot2(e, s, 434.3, 1812.7) < 10)) return true;
  if (e > -18 && e < 7 && s > 1847 && s < 1871 && hypot2(e, s, -5.8, 1859.7) < 9) return true;
  if (e > 195 && e < 221 && hypot2(e, s, 208.3, 1840.1) < 10) return true;
  if (e > -174 && e < 160 && s > 1800 && s < 1930
    && (hypot2(e, s, -37, 1820) < 14 || hypot2(e, s, -116.5, 1854.5) < 18 || hypot2(e, s, -86.2, 1833) < 15
      || hypot2(e, s, -159.4, 1914.1) < 8.5 || hypot2(e, s, 21.7, 1820.6) < 10
      || hypot2(e, s, 111.8, 1823.8) < 11)) return true;
  if (e > -167 && e < -15 && s > 1610 && s < 1848
    && (hypot2(e, s, -130, 1640) < 26 || hypot2(e, s, -110.9, 1634.1) < 13 || hypot2(e, s, -130, 1694) < 16
      || hypot2(e, s, -47, 1801) < 13 || hypot2(e, s, -72, 1821) < 16)) return true;
  if (e > -44 && e < -4 && s > 1685 && s < 1834
    && (hypot2(e, s, -32.2, 1697.6) < 13 || hypot2(e, s, -15.1, 1697.3) < 10
      || hypot2(e, s, -14.8, 1765.3) < 8 || hypot2(e, s, -14.8, 1778.7) < 8
      || hypot2(e, s, -26.8, 1767.3) < 8 || hypot2(e, s, -14.5, 1820.9) < 9)) return true;
  if (e > 160 && e < 502 && s > 1598 && s < 1860
    && (hypot2(e, s, 172.2, 1696.2) < 11 || hypot2(e, s, 389.5, 1612.2) < 11
      || hypot2(e, s, 491.1, 1728.9) < 7 || hypot2(e, s, 360.6, 1849.5) < 12)) return true;
  if (e > 739 && e < 787 && s > 1936 && s < 1957 && hypot2(e, s, 755.5, 1946.7) < 30) return true;
  if (e > 382 && e < 453 && s > 2421 && s < 2488
    && (hypot2(e, s, 400.5, 2442.7) < 14 || hypot2(e, s, 427.9, 2466) < 22)) return true;
  if (e > 200 && e < 318 && s > 2285 && s < 2364
    && (hypot2(e, s, 220.5, 2297.6) < 9 || hypot2(e, s, 296, 2345) < 14)) return true;
  if (s > 1762 && s < 1794 && e < -229
    && (hypot2(e, s, -241.1, 1780) < 8 || hypot2(e, s, -251.3, 1776.7) < 8)) return true;
  if (s > 1782 && s < 1811 && e < -186 && hypot2(e, s, -199.9, 1797.3) < 10) return true;
  if (e < -223 && s < 1911 && hypot2(e, s, -249, 1887) < 17) return true;
  if (e > -195 && e < -147 && s > 2007 && s < 2047
    && (hypot2(e, s, ...HIGH_VIEW_CENTRE) < 11 || hypot2(e, s, -162.7, 2019.3) < 7)) return true;
  if (s > 2150 && s < 2230 && e > 720 && e < 850
    && (hypot2(e, s, 737.1, 2177.8) < 11 || hypot2(e, s, 821.8, 2213.9) < 10
      || hypot2(e, s, 829.6, 2194.2) < 9 || hypot2(e, s, 831.1, 2172.3) < 10)) return true;
  if (e > 939 && e < 998 && s > 2360 && s < 2444
    && (hypot2(e, s, 975.5, 2381.8) < 11 || hypot2(e, s, 963.3, 2426.9) < 9)) return true;
  if (e > 900 && e < 962 && s > 2185 && s < 2520) {
    if (hypot2(e, s, 944.2, 2198.2) < 9 || hypot2(e, s, 934.2, 2202.2) < 7
      || hypot2(e, s, 928, 2321.5) < 13 || hypot2(e, s, 915.6, 2429) < 16
      || hypot2(e, s, 931.6, 2468.5) < 17 || hypot2(e, s, 933.1, 2504.7) < 13) return true;
  }
  if (e > 935 && e < 988 && s > 2342 && s < 2399
    && (hypot2(e, s, 969.9, 2358.8) < 12 || hypot2(e, s, 954, 2378.2) < 14)) return true;
  if (e > 876 && e < 945 && s > 2330 && s < 2413) {
    if (hypot2(e, s, ...CHAK_UPPER_CENTRE) < 29 || hypot2(e, s, 891.5, 2399.3) < 14) return true;
  }
  if (e > 745 && e < 805 && s > 2300 && s < 2370
    && hypot2(e, s, ...MEDICAL_CENTRE_POINT) < 26) return true;
  if (s > 2310 && s < 2430 && e > 610 && e < 780) {
    if (hypot2(e, s, 618.9, 2414.7) < 9 || hypot2(e, s, 695.3, 2325.6) < 11
      || hypot2(e, s, 730.7, 2331.5) < 14 || hypot2(e, s, 758, 2332) < 19) return true;
  }
  if (hypot2(e, s, 27.9, 1421.5) < 8 || hypot2(e, s, 14.1, 1422.9) < 7) return true;
  if (hypot2(e, s, 242, 1198.6) < 9 || hypot2(e, s, 276.1, 1216) < 8
    || hypot2(e, s, 299.5, 1203.4) < 7) return true;
  if (hypot2(e, s, 277.1, 1132.6) < 11 || hypot2(e, s, 231, 1181) < 13
    || hypot2(e, s, 228.2, 1207.2) < 12 || hypot2(e, s, 231, 1231) < 11
    || hypot2(e, s, 201.3, 1280.1) < 11) return true;
  if (hypot2(e, s, 20, 1389.7) < 9 || hypot2(e, s, 23.7, 1401.7) < 9) return true;
  if (hypot2(e, s, 14.8, 1375.4) < 9) return true;
  if (hypot2(e, s, 124.9, 1344.5) < 10 || hypot2(e, s, 61.4, 1319.1) < 10
    || hypot2(e, s, 26.7, 1458.3) < 11 || hypot2(e, s, 3, 1471.6) < 14) return true;
  if (hypot2(e, s, 329.2, 1123.2) < 13 || hypot2(e, s, 360.3, 1167.9) < 8
    || hypot2(e, s, 367.6, 1190.4) < 8) return true;
  if (hypot2(e, s, 99.1, 1044.8) < 10 || hypot2(e, s, 80.3, 1042.3) < 10
    || hypot2(e, s, 91.9, 1028.8) < 10 || hypot2(e, s, 145.2, 937.8) < 13
    || hypot2(e, s, 226.1, 1071) < 10 || hypot2(e, s, -251, 1165.2) < 9) return true;
  if (hypot2(e, s, 336.2, 1091.4) < 13) return true;
  if (hypot2(e, s, 860, 1689.3) < 12) return true;
  if (hypot2(e, s, 809.6, 1642.6) < 7.5 || hypot2(e, s, 866.3, 1736) < 12
    || hypot2(e, s, 850.4, 1739.9) < 9 || hypot2(e, s, 644.5, 1290.4) < 12) return true;
  if (hypot2(e, s, 501.5, 1785.3) < 13 || hypot2(e, s, 440.7, 1810.8) < 12 || hypot2(e, s, ...CLINIC_CENTRE) < 11) return true;
  if (hypot2(e, s, 635, 1525) < 6) return true;
  if (s > 1480 && s < 1650 && e > 270 && e < 525) {
    if (hypot2(e, s, 499, 1626.4) < 12 || hypot2(e, s, 502, 1519.3) < 10
      || hypot2(e, s, 389.5, 1612.2) < 12 || hypot2(e, s, 321.1, 1558.6) < 10
      || hypot2(e, s, 291.2, 1558.8) < 10 || hypot2(e, s, 307.2, 1558.2) < 10
      || hypot2(e, s, 291.5, 1514.1) < 9 || hypot2(e, s, 307.2, 1514) < 9
      || hypot2(e, s, 308, 1498.9) < 11) return true;
  }
  if (hypot2(e, s, ...SH_HO_TURN) < 12 || hypot2(e, s, 572.5, 1826.6) < 10
    || hypot2(e, s, 669.4, 1931.9) < 19 || hypot2(e, s, 755.5, 1946.7) < 12
    || hypot2(e, s, 360.6, 1849.5) < 12) return true;
  if (hypot2(e, s, ...POMMERENKE_TURN) < 9 || hypot2(e, s, ...MOORE_TURN) < 10
    || hypot2(e, s, ...hostelDrive[0]) < 9
    || hypot2(e, s, ...lowerBend.at(-1)) < 12) return true;
  if (hypot2(e, s, 308.8, 1848.9) < 12 || hypot2(e, s, 376.1, 1977.4) < 12
    || hypot2(e, s, 374.5, 2051.8) < 22) return true;
  if (hypot2(e, s, ...CHUNG_CHI_GATE) < 11 || hypot2(e, s, 304.6, 2149.3) < 13) return true;
  if (e > 330 && e < 402 && s > 2200 && s < 2262) {
    // The three short sides of the fork share an unmarked paved surface.
    return hypot2(e, s, 374, 2231) < 23 || hypot2(e, s, 345.8, 2243.1) < 13;
  }
  if (inStationJunction(e, s)) return true;
  if (hypot2(e, s, 195.1, 1598.5) < 12) return true;
  if (e > 0 && e < 78 && s > 1242 && s < 1334) {
    // Keep the hostel loop and House 1 feeder clear at Residence Lane 2.
    return hypot2(e, s, 16, 1258) < 10 || hypot2(e, s, 33.3, 1298.7) < 10
      || hypot2(e, s, 61.4, 1319.1) < 12;
  }
  return inUnitedJunction(e, s) || inWaterfrontJunction(e, s);
}

function roadProfile(frames, getGroundY, opts) {
  const half = opts.half;
  const walkW = opts.sidewalk ? (opts.divided ? 0.94 : 1.28) : 0;
  const samples = frames.map((frame) => ({ frame, h: roadDeckY(getGroundY, frame, half + walkW, opts.deckLift || 0) }));
  smoothDeckSamples(samples, opts.smoothRadius ?? 2);
  // Check the full cross section after smoothing. A centreline alone
  // misses the uphill edge at a bend or across a terrain triangle seam.
  if (opts.getTerrainY) {
    const reach = half + walkW;
    const steps = Math.ceil(2 * reach / 0.4);
    for (const { frame, h } of samples) {
      for (let i = 0; i <= steps; i++) {
        const [x, z] = offsetPoint(frame, reach * (2 * i / steps - 1));
        h.deck = Math.max(h.deck, opts.getTerrainY(x, z) + 0.09);
      }
    }
    // Older service lanes can span a terrain ridge between frames.
    // Check intermediate cross sections without moving the kerbs in plan.
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1], b = samples[i];
      const n = Math.ceil(Math.hypot(b.frame.x - a.frame.x, b.frame.z - a.frame.z) / SCALE);
      if (n < 2) continue;
      let lift = 0;
      for (let j = 0; j <= steps; j++) {
        const offset = reach * (2 * j / steps - 1);
        const [x, z] = offsetPoint(a.frame, offset);
        const [u, v] = offsetPoint(b.frame, offset);
        for (let k = 1; k < n; k++) {
          const t = k / n;
          const surface = opts.getTerrainY(x + (u - x) * t, z + (v - z) * t);
          const deck = a.h.deck + (b.h.deck - a.h.deck) * t;
          lift = Math.max(lift, surface + 0.06 - deck);
        }
      }
      a.h.deck += lift;
      b.h.deck += lift;
    }
  }
  // Raise the aisle gradually towards the uphill row at Residence 13.
  if (opts.way === '191737073') {
    for (const { frame: f, h } of samples) {
      h.deck += .19 * Math.max(0, Math.min(1, (f.s - 1206) / 18));
    }
  }
  // CEDD 7-NE-17C places the west parking row near 140.2 mPD.
  // The coarse terrain blend dips five metres here. Carry the bench
  // around the north bend, easing down to the existing United Road fork.
  if (opts.way === '135905416') {
    const grade = [[1498.57,139.28], [1504,139.45], [1508,139.65], [1511.4,140],
      [1516.8,140], [1525,140.2], [1541,140.28], [1554,138.08]];
    for (const { frame: {s}, h } of samples) {
      if (s <= grade[0][0] || s > grade.at(-1)[0]) continue;
      const i = grade.findIndex(([z]) => z >= s);
      const [a,lo] = grade[i-1], [b,hi] = grade[i];
      h.deck = Math.max(h.deck, (lerp(lo,hi,(s-a)/(b-a)) - 12) * SCALE);
    }
  }
  if (opts.way === '970266664') {
    // The short link crosses the same shelf between the two bus lanes.
    for (const { frame: {e}, h } of samples) {
      const t = Math.max(0, Math.min(1, (e-294.5)/9.5));
      h.deck = Math.max(h.deck, (lerp(140,139.86,t) - 12) * SCALE);
    }
  }
  // The east and west approaches to Leung Kau Kui are on separate
  // shelves. Carry the upper shelf through the turning head, including
  // the first metres of the service drive. LandsD 7-NE-21B-5.
  if (opts.way === CENTRAL_OUTER || opts.way === FUNG_KING_HEY_DRIVE) {
    for (const {frame:{e,s},h} of samples) {
      if (e < -140 && s > 1660 && s < 1725) {
        const level = 114.94 - .091*(s-1696) - .12*Math.max(0,e+152);
        h.deck = Math.max(h.deck,(level-12)*SCALE);
      }
    }
  }
  if (opts.way === LEUNG_KAU_KUI_LOOP) {
    for (const {frame:{e,s},h} of samples) if (e < -181)
      h.deck = Math.max(h.deck,(111.83-12-.15*Math.max(0,s-1691))*SCALE);
  }
  // Grade all approaches against the same bench, including the spur.
  // Preserve the cross-section clearance already measured above.
  if (CLINIC_ROAD.has(opts.way)) {
    for (const {frame,h} of samples) {
      const level=clinicGrade(frame.e,frame.s);
      if (level!==undefined) h.deck=Math.max(h.deck,(level-12)*SCALE);
    }
  }
  if (opts.way === NEW_ASIA_NORTH) {
    // CEDD 7-NE-17C. The road follows a shelf too narrow for the 5 m
    // terrain mesh. Keep the kerb top at 137.90 mPD along the entrances.
    const grade = [[310, 139.24], [324, 138.07], [336, 137.82], [344, 137.75],
      [407, 137.75], [416, 137.84], [429.535, 137.98], [447, 138.25]];
    for (const { frame: {e,s}, h } of samples) {
      if (s > 1503 || e <= 310 || e >= 447) continue;
      const i = grade.findIndex(([x]) => x >= e);
      const [l,a] = grade[i-1], [r,b] = grade[i];
      const y = (lerp(a,b,(e-l)/(r-l)) - 12) * SCALE;
      h.deck = lerp(h.deck, y, Math.min(1, (447-e)/9));
    }
  }
  if (opts.laiPing || opts.hungKiu) {
    // The narrow lane is down in the valley beneath the coarse DEM.
    for (const { frame, h } of samples) {
      const deck = Math.max(h.deck, laiPingLandingY(frame.e, frame.s));
      h.deck = redBridgeRoad(frame.e, frame.s, opts.way, deck);
    }
  }
  if (opts.northRim) {
    // The horizon blend raises the northern terrain after roads are built.
    // Keep the two estate approaches above that lip and taper back to the
    // existing Chong San junction on the low side of the shelf.
    for (const { frame, h } of samples) {
      h.deck = Math.max(h.deck, Math.min(1.18, 0.11 + (775.8 - frame.s) * 0.105));
    }
  }
  if (opts.shawSpur) {
    // The service spur and the eastern lip of the Shaw Lane rotary
    // share the bridge landing. Ease back to the hillside beyond it.
    for (const { frame, h } of samples) {
      const d = hypot2(frame.e, frame.s, ...SHAW_EAST);
      h.deck = Math.max(h.deck, SHAW_TURN_Y - Math.max(0, d - 4) * .13);
    }
  }
  if (opts.circle === SHAW_CENTRE) {
    // Level the terminal loop over the high side of the slope.
    for (const { h } of samples) h.deck = Math.max(h.deck, SHAW_TURN_Y);
  }
  if (opts.circle === UNITED_CIRCLE) {
    // A level landing just above the high side of the rotary.
    for (const { h } of samples) h.deck = Math.max(h.deck, UNITED_LANDING_Y);
  }
  if (opts.circle === STATION_CIRCLES.get(STATION_CIRCLE_NORTH)) {
    // Set a common landing just above the uphill edge of the island.
    for (const { h } of samples) h.deck = Math.max(h.deck, 9.4);
  }
  if (opts.way === '299581831' || opts.way === '299581824') {
    // Carry the Tai Po Road crown across the Chek Nai Ping merge.
    // Only the parallel approach shares the long taper. Start descending
    // on the village arm as soon as it clears the highway pavement.
    for (const { frame, h } of samples) {
      const d = hypot2(frame.e, frame.s, -400.8, 1761.7);
      const fall = opts.way === '299581824'
        ? .18 * Math.max(0, d - 8) : .14 * Math.max(0, d - 23);
      h.deck = Math.max(h.deck, (110.09 - fall) * SCALE);
    }
  }
  if (opts.mainEntrance) {
    for (const { frame, h } of samples) h.deck = Math.max(h.deck, mainEntranceY(frame.e, frame.s));
  }
  if (opts.gateApproach) {
    for (const { frame, h } of samples) h.deck = Math.max(h.deck, chungChiEntryY(frame.e, frame.s, opts.gateApproach === CHUNG_CHI_LOWER));
  }
  if (opts.taiPoAccess) {
    for (const { frame, h } of samples) h.deck = Math.max(h.deck, taiPoAccessY(frame.e, frame.s));
  }
  if (opts.westJunction) {
    for (const { frame, h } of samples) h.deck = Math.max(h.deck, westJunctionY(frame.e, frame.s));
  }
  if (opts.flyover) {
    // Estimated vertical profile in scene units. Keep the two west
    // decks above the sound barrier and meet the same pier cap.
    const length = frames.at(-1).dist;
    for (const { frame: { e, s, dist }, h } of samples) {
      let level = CHAK_CIRCLE_Y;
      if (CHAK_DECKS.has(opts.flyover)) {
        // Stay level across the flared mouths at both ends. The two
        // elevated decks then climb to the shared cap above Tolo.
        const along = opts.flyover === '33277117' ? dist : length - dist;
        level = Math.min(6.48, MEDICAL_CIRCLE_Y + Math.max(0, along - 7.5) * 0.116,
          CHAK_CIRCLE_Y + Math.max(0, length - along - 4.5) * 0.172);
      } else if (opts.flyover === '33277081' || opts.flyover === '255891606') {
        level -= Math.max(0, 2300 - s) * 0.045;
      } else if (!opts.circle) {
        const down = opts.flyover === '843154079' ? dist : length - dist;
        level -= down * 0.148;
      }
      h.deck = Math.max(h.deck, level);
    }
  }
  if (opts.circle === MEDICAL_CENTRE_POINT) {
    for (const { h } of samples) h.deck = Math.max(h.deck, MEDICAL_CIRCLE_Y);
  }
  if (opts.medical) {
    // Keep the loop level over the podium. Ease back to street grade
    // on the two access ramps beyond its north wall.
    const top = medicalPodiumY(getGroundY) + 0.08;
    const length = frames.at(-1).dist;
    for (const { frame, h } of samples) {
      const approach = Math.max(0, 16 - frame.dist);
      // Clear the northeast corner with the full carriageway before
      // descending. Keep the same 4.5-unit level join at the roundabout.
      const exit = Math.min(1, Math.max(0, frame.dist - (length - 10.5)) / 6);
      h.deck = Math.max(h.deck, top - 0.1 * approach - (top - MEDICAL_CIRCLE_Y) * exit);
    }
  }
  if (opts.firstBridge) {
    // No. 1 Bridge crosses East Rail uphill of the station. Allow for
    // the overhead portals, messenger wires and the 0.57 deep slab.
    for (const { h } of samples) h.deck = Math.max(h.deck, 10.98);
  } else if (opts.bridge) {
    // Estimated deck profile in scene units. Clear the East Rail
    // messenger wires (7.01) and the Tolo acoustic screen (5.80)
    // with room for the thickness of the slab. Taper both approaches.
    for (const { frame: { e }, h } of samples) {
      const height = Math.min(8.42, 8.42 + (e - 896) * 0.107,
        8.42 - (e - 907) * 0.047, 6.775 - (e - 942) * 0.11);
      h.deck = Math.max(h.deck, height);
    }
  }
  // Feather the ends of the two asphalt service roads beneath the
  // concrete apron (y=.16), including the turn under the east crossing.
  if (opts.apron) {
    for (const {frame,h} of samples) {
      const outside = Math.max(0,frame.x-40,frame.z-40);
      h.deck = Math.min(h.deck, .105 + .04*outside);
    }
  }
  // The library loop sits on a paved court. Its apron transitions
  // from the boulevard crossfall to the level foot of the Mall stairs.
  if (opts.way === LIBRARY_RETURN) {
    for (const {frame,h} of samples) {
      if (frame.e > -14) h.deck = (libraryCourtLevel(frame.e,frame.s)-12)*SCALE;
    }
  }
  return samples;
}

function fitTeachingRoad(way,samples) {
  // The Ho Tim steps meet the original Pond Crescent pavement at
  // 24.55 in the scene. Keep the raised shoulder on Chung Chi Road
  // from lifting this landing through the fork above it.
  if (way===POND_NORTH || way===POND_THROUGH || way===HO_TIM_FORK) {
    for (const {frame:{s},h} of samples) {
      if (s<2188 || s>2235) continue;
      const grade=24.42+.215*(s-2208);
      const fade=Math.min(1,(s-2188)/16,(2235-s)/15);
      h.deck=lerp(h.deck,Math.min(h.deck,(grade-12)*SCALE),fade);
    }
    return;
  }
  if (way!==CHUNG_CHI_MIDDLE && way!==CHUNG_CHI_SERVICE &&
      way!==CHUNG_CHI_LOWER && way!==HO_TIM_LINK) return;
  for (const {frame:{e,s},h} of samples) {
    const weight=way===HO_TIM_LINK ? (364.9-e)/15 :
      way===CHUNG_CHI_LOWER ? (2322-s)/20 :
      way===CHUNG_CHI_MIDDLE ? (s-2149.3)/17 : 1;
    const height=way===CHUNG_CHI_SERVICE ? laneLevel(e,s) : roadLevel(s);
    h.deck=lerp(h.deck,(height+COURT_DATUM-12)*SCALE,Math.min(1,Math.max(0,weight)));
  }
}

// Propagate only uphill corrections, with a limited fall on either side.
function taperGrade(samples, maxFall) {
  for (const step of [1, -1]) {
    const start = step > 0 ? 1 : samples.length - 2;
    for (let i = start; i >= 0 && i < samples.length; i += step) {
      const prev = samples[i - step], current = samples[i];
      const drop = maxFall === undefined
        ? samples[Math.max(i, i - step)].fall
        : maxFall * Math.abs(current.frame.dist - prev.frame.dist);
      current.h.deck = Math.max(current.h.deck, prev.h.deck - drop);
    }
  }
}

// A shared junction can have different uphill edges on each arm. Use
// the highest of their fitted decks and taper the rise into each lane.
function matchRoadGrades(sections, maxFall = 0.22) {
  const profiles = sections.map((s) => s.samples).filter(Boolean);
  const levels = new Map();
  for (const samples of profiles) {
    for (const { frame, h } of samples) {
      // Matching to one centimetre also catches T junctions where only
      // one of the ways ends at the shared point.
      const key = Math.round(frame.e * 100) + ':' + Math.round(frame.s * 100);
      if (!levels.has(key)) levels.set(key, []);
      levels.get(key).push(h);
    }
  }
  const joints = [...levels.values()].filter((edges) => edges.length > 1);
  // Raising one arm can affect the next junction on a short connector.
  // Only raise decks, with a limited fall away from a high point.
  for (let pass = 0; pass <= joints.length; pass++) {
    for (const samples of profiles) taperGrade(samples, maxFall);
    let changed = false;
    for (const edges of joints) {
      const level = Math.max(...edges.map((h) => h.deck));
      for (const h of edges) {
        if (h.deck < level) changed = true;
        h.deck = level;
      }
    }
    if (!changed) break;
  }
}

// A side road can meet a hillside street between its survey nodes. Even
// when the nodes agree, the downhill arm can be a step below the edge
// of the main carriageway. Fit the approach across the whole mouth.
function fitRoadMouths(sections, getGroundY) {
  const grid = new Map();
  const rings = new Map();
  const cell = (x) => Math.floor(x / 4);
  const key = (x, z) => x * 65536 + z;
  for (const road of sections) {
    road.samples ??= roadProfile(road.frames, getGroundY, road);
    // Sui Cheung Street passes under both elevated carriageways.
    if (road.way === SUI_LOWER) continue;
    if (road.circle) {
      if (!rings.has(road.circle)) rings.set(road.circle, []);
      rings.get(road.circle).push(...road.samples);
    }
    // An oblique branch reaches the street first at the inside wheel.
    // Include both sides, without bridging the gap between parallel lanes.
    for (const { frame, h } of road.samples) {
      for (const side of [-0.9, 0, 0.9]) {
        const [x, z] = offsetPoint(frame, side * road.half);
        const id = key(cell(x), cell(z));
        if (!grid.has(id)) grid.set(id, []);
        grid.get(id).push({ road, x, z, h, side });
      }
    }
  }

  const contacts = [];
  const affected = new Set();
  for (const road of sections) {
    if (road.way === SUI_LOWER) continue;
    // Carry the contact just past the kerb so the last approach
    // triangle does not finish its climb inside the junction.
    const reach = road.half + 0.32;
    for (let i = 1; i < road.samples.length; i++) {
      const a = road.samples[i - 1], b = road.samples[i];
      const { x, z } = a.frame;
      const dx = b.frame.x - x, dz = b.frame.z - z;
      const len2 = dx * dx + dz * dz;
      if (len2 < 1e-10) continue;
      for (let u = cell(Math.min(x, b.frame.x) - reach); u <= cell(Math.max(x, b.frame.x) + reach); u++) {
        for (let v = cell(Math.min(z, b.frame.z) - reach); v <= cell(Math.max(z, b.frame.z) + reach); v++) {
          const points = grid.get(key(u, v));
          if (!points) continue;
          for (const p of points) {
            if (p.road === road) continue;
            const px = p.x - x, pz = p.z - z;
            // Test the actual cross sections. Their normals can differ
            // on a bend, so a perpendicular to the chord can miss a wedge.
            const along = px * a.frame.nz - pz * a.frame.nx;
            const back = (dx - px) * b.frame.nz - (dz - pz) * b.frame.nx;
            if (along < -0.0001 || back < -0.0001) continue;
            const t = Math.max(0, Math.min(1, along / (along + back || 1)));
            const limit = p.side ? road.half : reach;
            if ((px - t * dx) ** 2 + (pz - t * dz) ** 2 > limit ** 2) continue;
            // The grade solver already knows which roads actually meet.
            // Reuse those pairs for paint and pavement clearance.
            (road.neighbours ??= new Set()).add(p.road);
            (p.road.neighbours ??= new Set()).add(road);
            contacts.push({ h: p.h, a: a.h, b: b.h, t });
            affected.add(p.road);
          }
        }
      }
    }
  }

  // Preserve steeper fitted ramps. Never steepen one to make a join.
  for (const { samples, laiPing } of affected) {
    const maxFall = laiPing ? LAI_PING_MAX_FALL : 0.22;
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1], b = samples[i];
      b.fall = Math.max(maxFall * (b.frame.dist - a.frame.dist), Math.abs(b.h.deck - a.h.deck));
    }
  }
  // At a skew turn, the uphill corner reaches the other carriageway
  // before the centreline. Give both wheel tracks a level landing.
  // East, south and landing radius in survey metres, then the joining ways.
  const landings = [
    [-400.8, 1761.7, 10, '299581824', '299581831'],
    [-29, 1698.5, 6, LIBRARY_WEST, CENTRAL_AVENUE_WEST],
    [308.8, 1848.9, 5.5, CHUNG_CHI_UPPER, UPPER_AVENUE],
    [440.7, 1810.8, 6, CLINIC_SOUTH, CENTRAL_AVENUE_EAST],
    [195.1, 1598.5, 5, BETHLEHEM_DRIVE, UNITED_ROAD],
    [230.5, 1186.5, 6, '135265377', RESIDENCE_MAIN],
    [345.8, 2243.1, 5.5, HO_TIM_LINK, CHUNG_CHI_MIDDLE],
    [801, 1944.4, 6, AVENUE_OUT, STATION_CIRCLE_NORTH],
    [289, 1557, 4.5, UNITED_ROAD, '135905416', '561810755'],
    [498.4, 1623.8, 4.5, NEW_ASIA_NORTH, NEW_ASIA_SOUTH, CHENG_MING_LINK],
    [-163.8, 2021.3, 4.5, HIGH_VIEW, HIGH_VIEW_GATE],
    [-160.8, 1721.9, 4.5, FUNG_KING_HEY_DRIVE, LEUNG_KAU_KUI_LOOP],
    [-300.9, 2538.4, 4.6, '751038766', '751038769'],
    [-324.5, 2638.7, 4.75, '214589614', '688206553'],
    [...CLINIC_CENTRE, 10, CLINIC_CIRCLE, CLINIC_SOUTH, CLINIC_NORTH],
    [983, 1670, 5.5, BRIDGE_EAST, '134820399', BIOTECHNOLOGY_SOUTH],
  ].map(([e, s, radius, ...ways]) => sections
    .filter(road => ways.includes(road.way))
    .flatMap(road => road.samples.filter(({ frame }) => hypot2(e, s, frame.e, frame.s) < radius)));
  // A single island may be bounded by several OSM arcs. Fit the
  // entire circulating lane to its uphill lip before tapering the arms.
  landings.push(...rings.values());
  // Short connectors can pass a rise to the next junction. Bound the
  // iterations for nearly parallel split lanes that converge slowly.
  for (let pass = 0; pass < 40; pass++) {
    let changed = false;
    for (const landing of landings) {
      const level = Math.max(...landing.map(({ h }) => h.deck));
      for (const { h } of landing) {
        if (h.deck < level) changed = true;
        h.deck = level;
      }
    }
    for (const { h, a, b, t } of contacts) {
      const y = lerp(a.deck, b.deck, t);
      if (y <= h.deck + 0.0001) continue;
      h.deck = y;
      changed = true;
    }
    if (!changed) break;
    for (const { samples } of affected) taperGrade(samples);
  }
}

// Westbound deck with a separate walk on its south side (OSM
// 962846558). Support the rail and motorway spans from the strip
// between them. Keep all retaining walls outside both corridors.
function buildBridgeEdges(buffers, frames, getGroundY, half, deckOf, firstBridge) {
  const south = -half - 1.32;
  const north = half + 0.14;
  const floor = (f) => deckOf(f) - 0.57;
  const walk = (f) => deckOf(f) + 0.1;
  const open = firstBridge ? [frames] : contiguousRuns(frames, (f) => f.e < 864 || f.e > 977.5);
  emitStrip(buffers.skirt, frames, north, south, floor, floor, 0, 1);
  for (const [side, edge] of [[-1, south], [1, north]]) {
    emitWall(buffers.skirt, frames, edge, deckOf, floor, 0);
    for (const run of open) {
      emitWall(buffers.curb, run, edge, (f) => deckOf(f) + 0.63, deckOf, 0);
      emitStrip(buffers.curb, run, edge - 0.055, edge + 0.055,
        (f) => deckOf(f) + 0.63, (f) => deckOf(f) + 0.63, 0, 1);
    }
    if (firstBridge) continue;
    for (const ramp of contiguousRuns(frames, (f) => f.e > 890.6 && f.e < 962.8)) {
      emitSkirt(buffers.skirt, ramp, getGroundY, Math.abs(edge), side, deckOf, true);
    }
  }
  for (const run of open) {
    emitStrip(buffers.walk, run, south, -half, walk, walk, 0, 1);
    emitWall(buffers.curb, run, -half, walk, deckOf, 0);
    emitStrip(buffers.curb, run, half, north, deckOf, walk, 0, 1);
  }
  // Close the exposed ends of both approach embankments.
  function cap(f, left, right) {
    const a = offsetPoint(f, left);
    const b = offsetPoint(f, right);
    const mesh = buffers.skirt;
    mesh.quad(mesh.vert(a[0], floor(f), a[1], 0, 0), mesh.vert(b[0], floor(f), b[1], 1, 0),
      mesh.vert(b[0], getGroundY(...b) - 0.5, b[1], 1, 1), mesh.vert(a[0], getGroundY(...a) - 0.5, a[1], 0, 1));
  }
  if (firstBridge) {
    cap(frames[0], south, north);
    cap(frames.at(-1), north, south);
    return;
  }
  if (frames.at(-1).e < 890.6) {
    cap(frames[0], south, north);
    cap(frames.find((f) => f.e <= 890.6), north, south);
  }
  for (const pier of contiguousRuns(frames, (f) => f.e < 914.5 || f.e > 918)) {
    for (const side of [-1, 1]) {
      emitWall(buffers.skirt, pier, half * side, floor,
        (f) => getGroundY(...offsetPoint(f, half * side)) - 0.5, 0);
    }
    cap(pier[0], -half, half);
    cap(pier.at(-1), half, -half);
  }
}

// The stop forecourt faces a planted bed in a paved triangle. The bus
// loop and Area 39 Drive form its two boundaries, so a full circular road
// offset would leave a hole between the bed and the straight carriageway.
function emitArea39Refuge({ curb, island }, deck) {
  const [x,z] = surveyToScene(0,847);
  const base = curb.vert(x,deck-.02,z,0,0);
  // Tuck the apron under the inner edge of both roads.
  const rim = [[-2.2,836.7],[11,846],[5.4,852.6],[2,854.8],[-2.6,854.8],
    [-6.4,852.1],[-8.2,848.3],[-8.2,844.9]];
  const edge = rim.map(([e,s]) => {
    const [u,v] = surveyToScene(e,s);
    return curb.vert(u,deck-.02,v,0,0);
  });
  edge.forEach((i,k) => curb.tri(base,edge[(k+1)%edge.length],i));

  const centre = island.vert(x,deck+.26,z,.5,.5);
  let prev;
  for (let i=0; i<=40; i++) {
    const angle = i*Math.PI/20;
    const dx = Math.cos(angle)*SCALE, dz = Math.sin(angle)*SCALE;
    const outer = curb.vert(x+5.6*dx,deck-.02,z+5.6*dz,0,0);
    const inner = curb.vert(x+5.3*dx,deck+.11,z+5.3*dz,1,1);
    const bed = island.vert(x+5.3*dx,deck+.11,z+5.3*dz,dx,dz);
    if (prev) {
      curb.quad(prev.outer,prev.inner,inner,outer);
      island.tri(centre,bed,prev.bed);
    }
    prev = {outer,inner,bed};
  }
}

function emitRoundaboutIsland(buffers, frames, half, deckOf, circle, pattern) {
  // Offset toward the centre along the shared radial normals. At Shaw
  // the light inner apron leaves a smaller planted bed inside the turn.
  const [cx, cz] = surveyToScene(...circle);
  const apron = circle === SHAW_CENTRE ? 1.05 : 0;
  const lip = half + apron;
  if (apron) emitStrip(buffers.walk, frames, half, lip, deckOf, deckOf, 0, 1);
  emitStrip(buffers.curb, frames, lip, lip + 0.18, deckOf, (f) => deckOf(f) + 0.1, 0, 1);
  const turf = buffers.island;
  const centreY = deckOf(frames[0]) + 0.1;
  const centre = turf.vert(cx, centreY, cz, 0.5, 0.5);
  let prev;
  for (const f of frames) {
    const [x, z] = offsetPoint(f, lip + 0.18);
    const point = turf.vert(x, deckOf(f) + 0.1, z, f.nx, f.nz);
    if (prev !== undefined) turf.tri(centre, point, prev);
    prev = point;
  }
  // Only multi-lane roundabouts have a lane divider.
  if (half >= 3.15 * SCALE
      && circle !== SHAW_CENTRE && circle !== BIOTECHNOLOGY_CENTRE) {
    emitCentreDashes(buffers.white, frames, deckOf, half, 0.075, pattern);
  }
}

// The west decks span Tolo Highway. The eastern span carries the
// roundabout and Science Park approaches over Sui Cheung Street.
function buildChakSpan(buffers, frames, getGroundY, opts, deckOf) {
  const { half, circle, flyover } = opts;
  const underside = (f) => deckOf(f) - 0.42;
  const rail = (f) => deckOf(f) + 0.53;
  const west = CHAK_DECKS.has(flyover);
  const coast = flyover === '33277081' || flyover === '255891606';
  const closed = (f) => {
    if (circle) return true;
    if (west) return f.e < 799 || f.e > 889;
    if (coast) return f.e < 932 || f.s < 2258;
    return f.s < 2381 || f.s > 2390;
  };
  const open = contiguousRuns(frames, closed);
  emitStrip(buffers.skirt, frames, -half, half, underside, underside, 0, 1);
  const supported = contiguousRuns(frames, (f) => {
    if (west) return (f.e > 816 && f.e < 836) || (f.e > 838.6 && f.e < 889);
    if (circle) return f.e > 909;
    if (coast) return f.e < 945;
    return false;
  });
  for (const side of [-1, 1]) {
    const edge = half * side;
    emitWall(buffers.skirt, frames, edge, deckOf, underside, 0);
    for (const run of open) {
      emitWall(buffers.curb, run, edge, rail, deckOf, 0);
      emitStrip(buffers.curb, run, edge, edge + side * 0.11, rail, rail, 0, 1);
    }
    for (const run of supported) {
      emitWall(buffers.skirt, run, edge, underside,
        (f) => getGroundY(...offsetPoint(f, edge)) - 0.52, 0);
    }
  }
  // Close the retaining walls wherever a span starts or stops.
  for (const run of supported) {
    for (const f of [run[0], run.at(-1)]) {
      const [x, z] = offsetPoint(f, -half);
      const [u, v] = offsetPoint(f, half);
      const b = buffers.skirt;
      b.quad(b.vert(x, underside(f), z, 0, 0), b.vert(u, underside(f), v, 1, 0),
        b.vert(u, getGroundY(u, v) - 0.52, v, 1, 1), b.vert(x, getGroundY(x, z) - 0.52, z, 0, 1));
    }
  }
  if (!circle && half > 1.5) {
    for (const run of open) emitCentreDashes(buffers.white, run, deckOf, half, 0.085);
  }
}

// A named street can change OSM ways or split around a traffic island.
// At the join, use the same cross section for both ends. Blend the
// transverse vector over the approach, keeping the surveyed centreline.
function fitStreetEnds(sections) {
  const byWay = new Map(sections.map(r => [r.way, r]));
  function join(way, end, other, otherEnd, metres = 10) {
    const road = byWay.get(way), next = byWay.get(other);
    if (!road || !next) return;
    const a = road.frames.at(end), b = next.frames.at(otherEnd);
    if (hypot2(a.e, a.s, b.e, b.s) > .01) return;
    const ratio = (end === otherEnd ? -1 : 1) * next.half / road.half;
    for (const f of road.frames) {
      const t = Math.abs(f.dist - a.dist) / (metres * SCALE);
      if (t >= 1) continue;
      f.nx = lerp(b.nx * ratio, f.nx, t);
      f.nz = lerp(b.nz * ratio, f.nz, t);
      f.edgeScale = Math.hypot(f.nx, f.nz);
    }
    // These ends continue the same street. Only the crossing arms
    // should interrupt the outside kerb or the through lane markings.
    (road.continues ??= new Set()).add(next);
    (next.continues ??= new Set()).add(road);
  }

  join(CENTRAL_AVENUE_WEST, 0, CENTRAL_AVENUE_NORTH, -1);
  join(CENTRAL_AVENUE_WEST, -1, CENTRAL_OUTER, 0);
  join(CENTRAL_AVENUE_EAST, -1, CENTRAL_AVENUE_NORTH, 0);
  join(UNITED_CRESCENT, -1, CHENG_COURT.id, 0, 8);
  join(POND_NORTH, 0, POND_THROUGH, -1);
  join(POND_SOUTH, -1, POND_THROUGH, 0);
  join(POND_SOUTH, 0, STATION_WEST, -1, 16);
  join(UNIVERSITY_APPROACH, -1, UPPER_AVENUE, 0);
  join(CHUNG_CHI_LOWER, -1, CHUNG_CHI_MIDDLE, 0);
  join(RESIDENCE_SOUTH, -1, RESIDENCE_MAIN, 0);

  // Flaring both one-way arms to the stem keeps the mouth wide enough
  // for two vehicles until the traffic island separates their paths.
  join(AVENUE_IN.id, -1, UNIVERSITY_APPROACH, 0, 22);
  join(AVENUE_OUT, 0, UNIVERSITY_APPROACH, 0, 22);
  join(MAIN_GATE_IN, 0, MAIN_GATE_RAMP.id, 0);
  join(MAIN_GATE_OUT.id, -1, MAIN_GATE_RAMP.id, 0);
  join(MAIN_GATE_IN, -1, UPPER_AVENUE, -1);
  join(MAIN_GATE_OUT.id, 0, UPPER_AVENUE, -1);
  join(UNITED_OUT.id, 0, UNITED_ROAD, 0);
  join('1560458325', -1, UNITED_ROAD, 0);
  join(RESIDENCE_OUT.id, -1, RESIDENCE_SOUTH, 0, 7);
  join('1560458327', 0, RESIDENCE_SOUTH, 0, 7);
}

// Paving is continuous along these streets even where the two-way
// carriageway is slightly narrower than the default sidewalk threshold.
const PAVED_STREETS = new Set([
  CENTRAL_AVENUE_NORTH, CENTRAL_AVENUE_EAST, CENTRAL_OUTER, CENTRAL_INNER.id,
  POND_NORTH, UPPER_AVENUE, UNIVERSITY_APPROACH, UNITED_ROAD, RESIDENCE_SOUTH,
  RESIDENCE_MAIN, ...CHUNG_CHI_MAIN, NEW_ASIA_ROAD,
  RESIDENCE_LANE_ONE, SHAW_LANE, WEST_CIRCUIT, '188007448', NORTH_CIRCUIT,
  EAST_CIRCUIT, RESIDENCE_APPROACH, UNITED_CRESCENT, BETHLEHEM_DRIVE,
  NEW_ASIA_NORTH, NEW_ASIA_SOUTH, '561810755', '135905416',
  CLINIC_SOUTH, CLINIC_NORTH, CHAPEL_ROAD, '135020312',
]);
const ONE_WAY_EDGES = new Set([
  AVENUE_IN.id, AVENUE_OUT, MAIN_GATE_IN, MAIN_GATE_OUT.id, ...UNITED_SPLITS,
  STATION_RETURN, STATION_WEST,
]);

// Each connected street contributes its actual swept carriageway. Cache
// one index per arm, including the outer arcs of split roundabouts.
function branchClearance(road) {
  const tests = [];
  if (road.way === '299581831' || road.way === '299581824') {
    // Tai Po Road belongs to two other meshes, so it is absent from
    // road.neighbours. Keep the village kerb and paint out of its lanes.
    const main = [[-441.9,1740.4],[-427.3,1749.1],[-414,1759],[-390,1778],[-373,1792]];
    tests.push((e,s,pad) => {
      for (let i=1; i<main.length; i++) {
        if (distToSegment(e,s,main[i-1],main[i]).d < 6.1+pad) return true;
      }
      return false;
    });
  }
  for (const arm of road.neighbours || []) {
    if (road.continues?.has(arm) || (arm.circle && arm.circle === road.circle)) continue;
    // Sibling arms share asphalt before the splitter. Only their outer
    // edges are painted, so neither arm cuts a notch in the other.
    if (road.oneWayEdge && ONE_WAY_EDGES.has(arm.way)
        && [...(road.continues || [])].some(stem => arm.continues?.has(stem))) continue;
    if (!arm.swept) {
      const quads = [];
      let prev;
      for (const f of arm.frames) {
        const a = sceneToSurvey(...offsetPoint(f, -arm.half));
        const b = sceneToSurvey(...offsetPoint(f, arm.half));
        if (prev) quads.push([prev[0], prev[1], b, a]);
        prev = [a, b];
      }
      arm.swept = makeBuildingClearance(quads);
    }
    tests.push(arm.swept);
  }
  return (e, s, radius) => tests.some(test => test(e, s, radius));
}

// A multi-lane island may be split into several ways, each with its
// own distance origin. Carry one whole number of dash periods around
// the loop, ordering the arcs by their adjoining ends.
function roundaboutPatterns(sections) {
  const rings = new Map();
  for (const road of sections) {
    if (!road.circle) continue;
    if (!rings.has(road.circle)) rings.set(road.circle, []);
    rings.get(road.circle).push(road);
  }
  for (const arcs of rings.values()) {
    const length = arcs.reduce((n, r) => n + r.frames.at(-1).dist - r.frames[0].dist, 0);
    const period = length / Math.max(1, Math.round(length / (6 * SCALE)));
    let offset = 0, arc = arcs[0];
    while (arc && !arc.pattern) {
      arc.pattern = { period, offset: offset - arc.frames[0].dist };
      const end = arc.frames.at(-1);
      offset += end.dist - arc.frames[0].dist;
      arc = arcs.find(r => hypot2(r.frames[0].e, r.frames[0].s, end.e, end.s) < .01);
    }
  }
}

// A T junction opens one edge. Keep the opposite edge and the through
// dashes. Crossroads, turning arms and roundabout mouths need a break
// where both edges enter other carriageways.
function markingRuns(frames, half, inBranch) {
  const left = new Set(), right = new Set(), crossing = new Set();
  for (const f of frames) {
    // Include both painted stripes in the probe. At an oblique fork,
    // the inner stripe can reach the cross street before the kerb.
    const inset = .18 / (f.edgeScale || 1);
    if (inBranch(...sceneToSurvey(...offsetPoint(f, inset - half)), .72)) left.add(f);
    if (inBranch(...sceneToSurvey(...offsetPoint(f, half - inset)), .72)) right.add(f);
    // Where two arms overlap for several metres, neither centreline
    // should continue down the inside of the other lane.
    if ((left.has(f) && right.has(f)) || inBranch(f.e, f.s, .18)) crossing.add(f);
  }
  return {
    centre: contiguousRuns(frames, f => crossing.has(f)),
    sides: [left, right].map(set => contiguousRuns(frames, f => set.has(f))),
  };
}

// Lower-level approaches beside the west kerb (survey metres).
// Keep the upper pavement off these paths even where a building
// setback alone would leave room for the full verge.
const STATION_LOWER_WALKS = [
  [[609.5, 2213.4], [616.5, 2202.1]],
  [[616.5, 2202.1], [623.7, 2190.2]],
  [[623.7, 2190.2], [630.6, 2180.7]],
  [[630.6, 2180.7], [639.4, 2170.5]],
];

const LOWER_LANDINGS = new Map([
  [RESIDENCE_MAIN, [[2.3, 1352.4], [5.7, 1361.2]]], // 230131246
  [UNIVERSITY_APPROACH, [[655.6, 1933.6], [659, 1935.3]]], // 1442185701
]);

// Preserve an independent width for each side. Narrow the planting strip
// first, then the paving beside projecting building fins. Limit width
// changes in both directions so a single close sample cannot form a notch.
function pavementEdge(frames, side, half, curb, walk, verge, inBuilding, opts) {
  const widths = new Map();
  const paved = new Set();
  const open = new Set();
  for (const f of frames) {
    const at = d => sceneToSurvey(...offsetPoint(f, side * (half + d / (f.edgeScale || 1))));
    const blocks = (test, width, margin) => test(...at(width / 2), width / (2 * SCALE) + margin);
    // The Ho Tim fork (213506943) descends from the kerb. University
    // Mall now meets the south pavement on a shared level landing.
    const stairs = (opts.way === POND_THROUGH && side > 0 && f.s < 2231)
      || (opts.way === CENTRAL_AVENUE_EAST && side > 0 && Math.abs(f.s - 1743) < 4)
      || (opts.way === UPPER_AVENUE && side < 0 && Math.abs(f.e - 109) < 2.5)
      // The Mong Man Wai approach drops under the University Avenue kerb.
      || (side < 0 && (opts.way === UPPER_AVENUE || opts.way === UNIVERSITY_APPROACH)
        && hypot2(f.e, f.s, 358.7, 1849.7) < 5);
    // Progress Road crossing, New Asia stairs and Chapel Road steps.
    const crossing = (opts.way === '135020312' && side < 0 && Math.abs(f.s - 1963) < 3)
      || (opts.way === NEW_ASIA_SOUTH && side < 0 && Math.abs(f.e - 464) < 5)
      || (opts.way === CHAPEL_ROAD && side > 0 && f.e > 294);
    if (stairs || crossing || customRoadEdge(f, side) || blocks(opts.inBranch, curb + walk + verge, .4)) open.add(f);
    let width = curb + walk + verge;
    // Keep the last strip of pavement clear of the three stair heads.
    if (opts.way === POND_NORTH && side > 0) {
      const d=Math.min(hypot2(f.e,f.s,515,2069.7),hypot2(f.e,f.s,468,2076.6),hypot2(f.e,f.s,395,2135.6));
      if(d<3.6) width=Math.min(width,.72+.3*Math.max(0,d-2));
    }
    if (opts.way === UNITED_ROAD && side > 0 && f.e > 65 && f.e < 110) {
      // The waiting area sits behind the through pavement at UC Down.
      width += 2.5 * Math.min(1, (f.e-65)/13, (110-f.e)/13);
      paved.add(f);
    }
    if (opts.way === NEW_ASIA_NORTH && side > 0 && f.s < 1499 && f.e > 311 && f.e < 427) {
      // Carry the south pavement out to the Humanities door landings.
      width += .35 * Math.min(1, (f.e - 311) / 5, (427 - f.e) / 6);
      paved.add(f);
    }
    if (opts.way === UNIVERSITY_APPROACH && side < 0 && Math.abs(f.e - 617) < 5.5) {
      paved.add(f);
      width = 2.05;
    }
    if (opts.way === '195668869') {
      // Path 545777839 passes below the outer kerb of the station loop.
      const gap = distToSegment(f.e, f.s, [585, 2301.5], [575.4, 2314.5]).d;
      width = Math.min(width, (gap - 1.15) * SCALE - half);
    }
    // The lower steps to Residence Road and footpaths beside University
    // Avenue have their own gradients. Ease the outer edge back from them.
    if (side < 0) {
      const landing = LOWER_LANDINGS.get(opts.way);
      if (landing) width = Math.min(width, (distToSegment(f.e, f.s, ...landing).d - 1.15) * SCALE - half);
    }
    if (opts.stationRoad && side > 0) {
      // Widen the paved edge to include footway 1442185702. The old
      // verge left fragments of the parallel walk inside the stalls.
      const along = (f.e - 659.7 - (f.s - 2177.5)) * Math.SQRT1_2;
      if (along > 0 && along < 44) {
        const across = (f.e - 659.7 + f.s - 2177.5) * Math.SQRT1_2;
        width = (-5.65 - across) * SCALE / ((f.nx + f.nz) * Math.SQRT1_2) - half;
        paved.add(f);
      }
    }
    if (opts.stationRoad && side < 0) {
      for (const [a, b] of STATION_LOWER_WALKS) {
        width = Math.min(width, (distToSegment(f.e, f.s, a, b).d - 1.15) * SCALE - half);
      }
    }
    // Stay outside the sloping corner of the fire stair while preserving
    // the through path under its projecting top landing.
    const fireStair = opts.way === NEW_ASIA_NORTH && side > 0 && f.s < 1483 && f.e >= 405 && f.e < 415;
    const alongFacade = (opts.way === CENTRAL_AVENUE_WEST || opts.way === CENTRAL_AVENUE_NORTH)
      && side < 0 && f.e > 155 && f.e < 244;
    const margin = opts.stationRoad ? 1.25 : fireStair ? .07 : alongFacade ? .17 : .4;
    while (width > curb && blocks(inBuilding, width, margin)) width -= 0.1;
    widths.set(f, Math.max(curb, width));
  }
  for (const order of [frames, frames.slice().reverse()]) {
    let prev;
    for (const f of order) {
      if (prev) widths.set(f, Math.min(widths.get(f), widths.get(prev) + 0.35 * Math.abs(f.dist - prev.dist)));
      prev = f;
    }
  }
  return {
    widths, paved,
    runs: contiguousRuns(frames, f => open.has(f)),
  };
}

// Station Road opposite Fong Yun Wah Hall. Use survey metres along
// the parking row (u, northeast) and towards East Rail (v, southeast).
// The origin is walking node 2898. Nodes 2898–2901 follow the aisles,
// not the kerb of a road around a grass island.
const PARKING_DRIVE = '923320389';
const PARKING_GATE = 'station-parking-gate';
function parkingSurvey(u, v) {
  return [659.7 + (u + v) * Math.SQRT1_2, 2177.5 + (v - u) * Math.SQRT1_2];
}

function parkingDeck(terrain) {
  const origin = terrain(...surveyToScene(...parkingSurvey(0, 0))) + .13;
  // The hatched access lane starts descending beyond the last bays.
  return (u, v) => origin + .011 * u + .009 * v + .017 * Math.min(0, u + 13);
}

function buildStationParking(buffers, sections, deck) {
  const gate = sections.find(s => s.way === PARKING_GATE);
  const drive = sections.find(s => s.way === PARKING_DRIVE);
  if (!gate || !drive) return;

  // Keep one shallow plane under the bays and turning areas.
  // Two short ramps meet the actual end sections of the access roads.
  function vertex(buf, u, v, lift = 0) {
    const [x, z] = surveyToScene(...parkingSurvey(u, v));
    return buf.vert(x, deck(u, v) + lift, z, v * .1, u * .1);
  }
  const { asphalt, white, yellow, curb, skirt } = buffers;
  function pave(a, b, c, d) {
    asphalt.quad(vertex(asphalt, a, c), vertex(asphalt, a, d),
      vertex(asphalt, b, d), vertex(asphalt, b, c));
  }
  // Lands Department orthophoto. Step back from the Station Road
  // sidewalk and leave the trackside buildings outside the paving.
  const g = gate.half / SCALE, d = drive.half / SCALE;
  pave(-25, -13, 3.25 - d, 3.25 + d);
  pave(-13, 39, -3.5, 12.3);
  pave(5, 39, -5.65, -3.5);
  pave(-13, 19.5, 12.3, 17.35);
  pave(39, 52, -3, 11.35);

  function connect(section, u, v, du, dv) {
    const { frame, h } = section.samples.at(-1);
    const edge = side => {
      const [x, z] = offsetPoint(frame, side * section.half);
      return asphalt.vert(x, h.deck, z, side, 0);
    };
    const w = section.half / SCALE;
    asphalt.quad(edge(-1), edge(1), vertex(asphalt, u + du * w, v + dv * w),
      vertex(asphalt, u - du * w, v - dv * w));
    for (const side of [-1, 1]) {
      const [x, z] = offsetPoint(frame, side * section.half);
      const a = u + du * w * side, b = v + dv * w * side;
      skirt.quad(skirt.vert(x, h.deck, z, 0, 0), vertex(skirt, a, b),
        vertex(skirt, a, b, -.6), skirt.vert(x, h.deck - .6, z, 0, 1));
      const [r, t] = offsetPoint(frame, side * (section.half + .1));
      curb.quad(curb.vert(x, h.deck + .05, z, 0, 0), vertex(curb, a, b, .06),
        vertex(curb, a + du * side * .17, b + dv * side * .17), curb.vert(r, h.deck, t, 0, 1));
    }
  }
  connect(gate, 0, -3.5, -1, 0);
  connect(drive, -25, 3.25, 0, 1);

  // Only the perimeter has a kerb. Leave both entrance widths clear.
  function rim(points) {
    for (let i = 1; i < points.length; i++) {
      const [u, v] = points[i - 1], [x, y] = points[i];
      const du = Math.sign(v - y) * .17, dv = Math.sign(x - u) * .17;
      curb.quad(vertex(curb, u, v, .06), vertex(curb, u + du, v + dv),
        vertex(curb, x + du, y + dv), vertex(curb, x, y, .06));
      skirt.quad(vertex(skirt, u, v, .06), vertex(skirt, x, y, .06),
        vertex(skirt, x, y, -.6), vertex(skirt, u, v, -.6));
    }
  }
  rim([[-25, 3.25 - d], [-13, 3.25 - d], [-13, -3.5], [-g, -3.5]]);
  rim([[g, -3.5], [5, -3.5], [5, -5.65], [39, -5.65], [39, -3],
    [52, -3], [52, 11.35], [39, 11.35], [39, 12.3], [19.5, 12.3],
    [19.5, 17.35], [-13, 17.35], [-13, 3.25 + d], [-25, 3.25 + d]]);

  function stripe(buf, a, b, x, y) {
    const scale = .06 / Math.hypot(x - a, y - b);
    const du = (b - y) * scale, dv = (x - a) * scale;
    buf.quad(vertex(buf, a - du, b - dv, .018), vertex(buf, a + du, b + dv, .018),
      vertex(buf, x + du, y + dv, .018), vertex(buf, x - du, y - dv, .018));
  }
  // Approximate stall spacing where trees obscure the ends of the rows.
  function bays(start, count, back, front, through = false) {
    const end = start + count * 2.5;
    stripe(white, start, back, end, back);
    if (through) stripe(white, start, front, end, front);
    for (let i = 0; i <= count; i++) {
      const u = start + i * 2.5;
      stripe(white, u, back, u, front);
    }
  }
  bays(1.5, 11, 2.45, 7.45, true);
  bays(6, 12, -5.35, -.8);
  bays(-10, 11, 17, 12.3);
  bays(40.5, 4, -2.25, 2.3);
  bays(40.5, 4, 11, 6.4);

  // Clip the diagonal hatching to each part of the entrance. Split at
  // the change of grade so paint stays on both surfaces.
  function hatch(left, bottom, width, height) {
    for (const side of [-1, 1]) {
      const x = side < 0 ? left : left + width;
      const y = side < 0 ? bottom : bottom + height;
      stripe(yellow, left, y, left + width, y);
      stripe(yellow, x, bottom, x, bottom + height);
      for (let k = 2; k < width + height; k += 2) {
        const a = Math.max(0, k - height), b = Math.min(width, k);
        stripe(yellow, left + a, y - side * (k - a), left + b, y - side * (k - b));
      }
    }
  }
  hatch(-24.5, .25, 11, 6);
  hatch(-12, -2, 12, 8);
}

// Surface rows visible on Lands Department aerials. Pins in the CUHK
// directory can also represent indoor parking or several parts of a lot.
// Only build bays where the aisle and the parked row can be distinguished.
// [way, side, first and last survey points, apron depth, row offsets, covered] in m.
const PARKING_ROWS = [
  // Kwok Sports Building
  ['43317746', -1, [639, 1866], [655, 1869], 4.8],
  // Cheng Ming Building and New Asia Circle
  ['135905416', 1, [291, 1550], [291, 1519], 5],
  ['157735086', -1, [307, 1552], [307, 1519], 5],
  // Ch’ien Mu Building
  // United Crescent
  ['135193911', -1, [57, 1572], [57, 1609], 4.8],
  // Bethlehem Hall
  ['135193914', 1, [182, 1558], [183, 1575], 4.6],
  // Estates Management
  ['772869176', -1, [850, 1716], [850, 1733], 4.8],
  ['772869176', 1, [850, 1716], [850, 1733], 4.8],
  // Lady Shaw Building
  ['135265605', 1, [220, 1769], [242, 1767], 4.7],
  ['135265605', 1, [251, 1767], [266, 1765], 4.7],
  // Science Centre
  ['135265605', 1, [347, 1779], [419, 1780], 3.85],
  // Security and Transport Building
  ['527663052', 1, [-72, 1838], [-45, 1838], 4.8],
  // John Fulton Centre
  ['527663052', 1, [-26, 1860], [-6, 1860], 30, [5, 15.5, 25]],
  ['135266018', -1, [-6, 1860], [14, 1859], 30, [5, 15.5, 25]],
  // Shaw College Lecture Theatre
  ['135313708', 1, [-271, 1416], [-274, 1400], 4.7],
  // Pentecostal Mission Hall
  ['191731770', 1, [504, 1810], [502, 1791], 4.6],
  // Institute of Biotechnology
  ['135716494', -1, [905, 1436], [931, 1429], 4.7],
  ['135716494', 1, [906, 1436], [932, 1429], 4.8],
  // Academic Building No. 2
  ['1017146984', -1, [928, 1349], [949, 1344], 4.6],
  // United College staff residences
  ['546379281', 1, [87, 1290], [102, 1303], 4.8],
  ['546379281', -1, [95, 1297], [102, 1303], 4.8],
  // Orchid Lodge
  ['923320404', 1, [306, 2155], [311, 2172], 4.8],
  // Residence Lane 4
  ['544786705', -1, [389, 1177], [384, 1164], 5.2, [.2], true],
  // International House
  ['230172681', -1, [-5, 1303], [4, 1307], 4.7],
  // Run Run Shaw Hall
  ['33412230', -1, [261, 1698], [293, 1698], 22, [2.5, 17]],
  // Bethlehem Hall west
  ['135193914', -1, [182, 1558], [183, 1575], 4.2],
  // Shanghai Fraternity Association Research Services Centre
  [RESEARCH_LOOP.id, 1, [801, 2168], [817, 2183], 5],
  [RESEARCH_LOOP.id, 1, [810, 2153], [825, 2167], 5],
  [RESEARCH_LOOP.id, -1, [789, 2158], [799, 2167], 4.7],
  // University Guest House No. 2
  [RESIDENCE_LANE_ONE, 1, [-214, 1474], [-185, 1482], 4.5],
  // Estates and Maintenance Building. Leave the driveway and the path to the stairs open.
  [UNIVERSITY_APPROACH, 1, [590, 1914], [596, 1916], 11.7, []],
  [UNIVERSITY_APPROACH, 1, [596, 1916], [614, 1919], 11.7, [1.4]],
  // Clinic Road
  [CLINIC_SOUTH, -1, [558, 1742], [577, 1736], 4.6],
  // Narrow parallel rows on New Asia Road and Pond Crescent
  [NEW_ASIA_ROAD, 1, [211, 1638], [247, 1619], 2.3],
  [POND_NORTH, -1, [393, 2140], [416, 2108], 2.35],
  // Madam S.H. Ho Hall and Minor Staff Quarters 2
  ['135020312', 1, [661, 1970], [658, 1984], 4.7],
  // Parallel bays below the cut. Leave access to the pipes between rows.
  [VILLAGE_PATH, -1, [524,1699], [540,1693], 2.28],
  [VILLAGE_PATH, -1, [546,1690], [557,1684], 2.28],
  // University residences and northern turning loop
  ['135264902', 1, [406, 1260], [426, 1269], 4.7],
  ['667720100', 1, [193, 984], [212, 995], 4.7],
  // North of Fung King Hey and beside Leung Kau Kui
  [FUNG_KING_HEY_DRIVE, 1, [-148, 1725], [-134, 1725], 3.5],
  [FUNG_KING_HEY_DRIVE, 1, [-159, 1718], [-159, 1704], 4.7],
  // T.C. Cheng Building and Jockey Club Postgraduate Hall
  [CHENG_COURT.id, -1, [105, 1556], [133, 1555], 4.35],
  [HALL_COURT.id, 1, [806, 1657], [816, 1657], 4.5],
  // Marine Science Laboratory
  ['255891728', 1, [1039, 1466], [1043, 1457], 4.7],
  // University Residences 10 and 11, inside the loop
  ['1535847593', -1, [362, 1172], [366, 1185], 7.8, [2.8], true],
  ['544786705', 1, [384.5, 1165], [388.6, 1176.5], 11.4, [6.4], true],
  // Keep the lower bank back from the diagonal junction.
  [RESIDENCE_COURT.id, -1, [269.5, 1207.2], [281.9, 1200.7], 5.4, [.4], true],
  [RESIDENCE_COURT.id, 1, [273, 1205.5], [281.9, 1200.7], 5.2, [.2], true],
  // The three long roofs south of Residence 13
  ['191737073', 1, [303, 1209.4], [317.8, 1234.8], 7.7, [2.7], true],
  ['191737073', -1, [303, 1209.4], [317.8, 1234.8], 7.5, [2.5], true],
  ['135265378', -1, [286, 1231], [296.5, 1249], 10.9, [5.9], true],
  // Turn into the two sheltered courts at Residences 14 and 15
  ['191736678', 1, [279.8, 1276], [294.8, 1267.7], 7, [2], true],
  ['191736678', -1, [279.8, 1276], [294.8, 1267.7], 7, [2], true],
  ['135265379', 1, [259, 1317], [237, 1329.2], 7.6, [2.6], true],
  ['135265379', -1, [259, 1317], [237, 1329.2], 7.6, [2.6], true],
];

// Follow the grade from one bay divider to the next. Use the same
// four corners for each post and its Ground view collision footprint.
function addParkingShelter({shelters, curb, columns}, dividers, depth, point) {
  const vertex = (buf, p, h) => buf.vert(p.x, p.top + h, p.z, 0, 0);
  function edge(buf, a, b, y, top) {
    buf.quad(vertex(buf,a,y), vertex(buf,b,y), vertex(buf,b,top), vertex(buf,a,top));
  }
  let prev;
  for (const [i,u] of dividers.entries()) {
    const front = point(u, depth-5, false), rear = point(u, depth, false);
    if (prev) {
      shelters.quad(vertex(shelters,prev.front,2.32), vertex(shelters,front,2.32),
        vertex(shelters,rear,2.32), vertex(shelters,prev.rear,2.32));
      edge(curb, prev.front, front, 2.20, 2.32);
      edge(curb, prev.rear, rear, 2.20, 2.32);
    }
    edge(curb, front, rear, 2.24, 2.34);
    if (i % 2 === 0 || i === dividers.length-1) {
      for (const v of [depth-4.78, depth-.22]) {
        const corners = [[-.1,-.1],[.1,-.1],[.1,.1],[-.1,.1]]
          .map(([du,dv]) => point(u+du,v+dv,false));
        columns.push({r: corners.map(p => sceneToSurvey(p.x,p.z))});
        corners.forEach((p,j) => edge(curb, p, corners[(j+1)%4], -.02, 2.3));
      }
    }
    prev = {front,rear};
  }
}

// LandsD 7-NE-17C, north face of Humanities. Four painted bays are
// followed by a wider service apron. Carry the footway behind both,
// returning to the kerb at the entrance and at the service gallery.
function buildHumanitiesParking({ asphalt, walk, curb, white, skirt }, sections, terrain) {
  const road = sections.find(r => r.way === NEW_ASIA_NORTH && r.frames.some(f => f.e === 365));
  if (!road) return;
  const row = road.samples.filter(({frame:f}) => f.s < 1490 && f.e >= 356 && f.e <= 387.4);
  if (row.length < 4) return;
  const deck = (137.75 - 12) * SCALE, lip = deck + .15 * SCALE;
  const point = (e, s, y = lip) => {
    const [x,z] = surveyToScene(e,s);
    return [x,y,z];
  };
  function face(buf, a, b, c, d) {
    buf.quad(...[a,b,c,d].map(([x,y,z]) => buf.vert(x,y,z,x*.1,z*.1)));
  }
  function wall(buf, a, b, height) {
    const foot = ([x,,z]) => [x, height ?? terrain(x,z)-.12, z];
    face(buf, a, b, foot(b), foot(a));
  }
  const cross = row.map(({frame:f, h}) => {
    const at = (offset, y) => [f.x + f.nx*(road.half+offset), y, f.z + f.nz*(road.half+offset)];
    const e = f.e + f.nx*road.half/SCALE;
    return {e, road:at(0,h.deck), kerb:at(.18,lip), outer:at(1.47,lip)};
  });
  const first = cross.findIndex(p => p.e >= 359.5);
  const last = cross.findIndex(p => p.e >= 385.25);
  if (first < 1 || last <= first || last === cross.length-1) return;
  // Only the opening has driveable asphalt. The footway returns at
  // both ends also replace the regular street kerb and edge paint.
  for (let i=1; i<row.length-1; i++) {
    if (i > first && i < last) row[i].frame.parking |= 2;
    else row[i].frame.customEdge |= 2;
  }
  for (let i=1; i<cross.length; i++) {
    const a = cross[i-1], b = cross[i];
    if (i <= first || i > last) {
      face(curb, a.road, a.kerb, b.kerb, b.road);
      face(walk, a.kerb, a.outer, b.outer, b.kerb);
      const near = point(a.e,1491.72), far = point(b.e,1491.72);
      face(walk, a.outer, near, far, b.outer);
      wall(skirt, near, far);
      if (i === 1) wall(skirt, a.outer, near);
      if (i === cross.length-1) wall(skirt, far, b.outer);
      continue;
    }
    const back = p => point(p.e,1490.12,deck);
    const edge = p => point(p.e,1490.32);
    const rear = p => point(p.e,1491.72);
    face(asphalt, a.road, back(a), back(b), b.road);
    face(curb, back(a), edge(a), edge(b), back(b));
    face(walk, edge(a), rear(a), rear(b), edge(b));
    wall(skirt, rear(a), rear(b));
    for (const p of [a,b]) if (p === cross[first] || p === cross[last]) {
      wall(curb,p.kerb,p.outer,deck);
      wall(curb,p.outer,edge(p),deck);
    }
  }
  const paint = (l,r,a,b) => {
    const v = (e,s) => point(e,s,deck+.018);
    face(white,v(l,a),v(l,b),v(r,b),v(r,a));
  };
  for (const e of [360.3,362.77,365,367.44,370.1]) paint(e-.05,e+.05,1485.85,1489.98);
  paint(360.25,370.15,1485.85,1485.95);
}

// LandsD 7-NE-17C. The south row continues around the bend, interrupted
// by the hatched underpass approach and the Staff Student Centre steps.
// Interpolate the partly tree-covered western bays at the visible pitch.
function buildNewAsiaParking({asphalt, white, yellow, skirt}, sections, terrain) {
  const aisle = sections.find(s => s.way === NEW_ASIA_AISLE);
  const main = sections.find(s => s.way === NEW_ASIA_NORTH && s.frames.some(f => f.e === NEW_ASIA_AISLE_JOIN[0]));
  if (!aisle || !main) return;
  const edge = ({samples,half}, side) => samples.map(({frame:f, h}) => ({
    e:f.e + f.nx * side * half / SCALE, s:f.s + f.nz * side * half / SCALE, y:h.deck,
  }));
  const north = edge(aisle, 1).reverse().filter(p => p.e <= 488);
  const south = edge(aisle, -1).reverse().concat(edge(main, 1)
    .filter(p => p.e > NEW_ASIA_AISLE_JOIN[0] && p.e < 524 && p.s > 1520 && p.s < 1527));
  // The north bays end before the junction. Leave the turn open
  // without counting the unpaved corners as parking aprons.
  for (const f of aisle.frames) {
    f.parking = f.e <= north.at(-1).e ? 3 : 1;
    f.customEdge = 3;
  }
  for (const f of main.frames) {
    if (f.s < 1517 || f.s >= 1525 || f.e <= 493 || f.e >= 525) continue;
    if (f.e >= NEW_ASIA_AISLE_JOIN[0] && f.e <= south.at(-1).e) f.parking |= 2;
    else f.customEdge |= 2;
  }

  function apron(row, back, bays) {
    if (row.length < 2) return;
    const upper = row === north;
    function point(e, t) {
      const i = Math.max(1, row.findIndex(p => p.e >= e));
      const a = row[i-1], b = row[i], u = (e-a.e)/(b.e-a.e);
      const s = lerp(lerp(a.s,b.s,u), back(e), t);
      const [x,z] = surveyToScene(e,s);
      const front = lerp(a.y,b.y,u);
      // Match the two lower landings at 140.10 and 139.75 mPD.
      const rear = upper ? front - .06 : (Math.min(140.45, Math.max(139.75,
        140.10 - (e-475.85)*.35/13.7)) - 12) * SCALE;
      const bed = terrain(x,z);
      const y = t ? Math.max(bed + .025, lerp(front,rear,t)) : front;
      return {x,y,z,bed};
    }
    const top = (buffer, p) => buffer.vert(p.x, p.y + (buffer === asphalt ? 0 : .018), p.z, p.x*.1, p.z*.1);
    const wall = (a,b) => {
      const v = (p,y) => skirt.vert(p.x,y,p.z,0,0);
      skirt.quad(v(a,a.y),v(b,b.y),v(b,b.bed-.12),v(a,a.bed-.12));
    };
    const cap = (buf,a,b,c,d) => {
      const face = upper ? [a,d,c,b] : [a,b,c,d];
      buf.quad(...face.map(p => top(buf,p)));
    };
    let prev;
    for (const {e} of row) {
      const line = [0,.25,.5,.75,1].map(t => point(e,t));
      for (let i=1; i<line.length; i++) {
        if (!prev || e === row.at(-1).e) wall(line[i-1],line[i]);
        if (prev) cap(asphalt, prev[i-1],prev[i],line[i],line[i-1]);
      }
      if (prev) wall(prev.at(-1),line.at(-1));
      prev = line;
    }
    function stripe(buffer, x0,t0,x1,t1, width=.1) {
      const dx=x1-x0, dt=(t1-t0)*5, w=width/(2*Math.hypot(dx,dt));
      const part = (x,t,sign) => point(x-dt*w*sign,t+dx*w*sign/5);
      cap(buffer,part(x0,t0,-1),part(x0,t0,1),part(x1,t1,1),part(x1,t1,-1));
    }
    for (const [a,b,n] of bays) {
      for (let j=0; j<=n; j++) {
        const e = lerp(a,b,j/n);
        stripe(white,e,.08,e,.97);
        if (j<n) stripe(white,e,.96,lerp(a,b,(j+1)/n),.96);
      }
    }
    if (!upper) {
      for (const t of [.08,.52]) {
        stripe(yellow,474.76,t,476.93,t+.44);
        stripe(yellow,476.93,t,474.76,t+.44);
      }
      for (const t of [.08,.96]) stripe(yellow,474.7,t,477,t);
    }
  }
  apron(north, () => 1513.55, [[442.2,486.6,18]]);
  apron(south, e => 1529.36 + .64 * Math.max(0, Math.min(1,(485-e)/6)),
    [[440.24,474.70,14], [477,486.97,4], [492.87,522.82,12]]);
}

// The lower car park is beside the chapel, separated from the uphill
// entrance by a planted bank. Keep the intervening pavement continuous.
function chapelDrives({walk, skirt}, sections, terrain) {
  // The footpath junction divides Chapel Road into separate sections.
  const roads = sections.filter(r => r.way === CHAPEL_ROAD);
  const point = (u,v,h) => {
    const [x,z] = surveyToScene(...chapelPoint(u,v));
    return [x,(h-12)*SCALE,z];
  };
  const face = (buffer,...points) => buffer.quad(...points.map(([x,y,z]) =>
    buffer.vert(x,y,z,x*.1,z*.1)));
  const foot = ([x,,z]) => [x,terrain(x,z)-.1,z];
  const wall = (a,b) => face(skirt,a,b,foot(b),foot(a));
  function drive(low,high,first,last,v,level) {
    const here = ({frame:f}) => f.e >= low && f.e <= high && f.s > 2146;
    const road = roads.find(r => r.samples.some(here));
    if (!road) return;
    const edge = road.samples.filter(here);
    if (edge.length < 3) return;
    const run = edge.map(({frame:f,h},i) => {
      if (i && i < edge.length-1) f.parking |= 2;
      const [x,z] = offsetPoint(f,road.half);
      const t = (f.dist-edge[0].frame.dist)/(edge.at(-1).frame.dist-edge[0].frame.dist);
      return {lip:[x,h.deck,z], back:point(first+t*(last-first),v,level)};
    });
    for (let i=1; i<run.length; i++) {
      const a = run[i-1], b = run[i];
      face(walk,a.lip,a.back,b.back,b.lip);
    }
    wall(run[0].lip,run[0].back);
    return run.at(-1);
  }
  const porch = drive(238,248,-5.5,-17.85,16.6,chapel.upper);
  if (porch) wall(porch.back,porch.lip);

  // Turn into the seven bays from the low end. Carry the small fall
  // from the kerb into the aisle without tilting the marked stalls.
  const h = chapel.lower-.048;
  const end = drive(281,288,28.84,23.4,16.25,h);
  if (!end) return;
  const a = point(11.02,16.25,h), b = point(11.02,20.45,h), c = point(20,20.45,h);
  const mid = point(20,16.25,h);
  face(walk,end.lip,end.back,mid,c);
  face(walk,c,mid,a,b);
  wall(b,a);
  wall(c,b);
  wall(end.lip,c);
}

// Share the actual road edge, including its grade, with the parking apron.
// Keep a small grid across the slope so that paint follows the same faces
// as the asphalt. All vertices join the existing road and marking batches.
function buildParkingRows(buffers, sections, terrain) {
  chapelDrives(buffers, sections, terrain);
  buildHumanitiesParking(buffers, sections, terrain);
  buildNewAsiaParking(buffers, sections, terrain);
  const { asphalt, white, skirt } = buffers;
  let fultonJoin;
  const researchEdges = [];
  for (const [way, side, start, end, depth, offsets = [0], covered] of PARKING_ROWS) {
    const road = sections.find(s => s.way === way);
    if (!road) continue;
    const { samples, half } = road;
    const closest = point => {
      const dist = f => hypot2(f.e, f.s, ...point);
      return samples.reduce((best, {frame}, i) => dist(frame) < dist(samples[best].frame) ? i : best, 0);
    };
    const [a, b] = [closest(start), closest(end)].sort((i, j) => i - j);
    const run = samples.slice(a, b + 1);
    if (run.length < 2) continue;
    // At Fulton the two arms of the same drive have opposite directions.
    // Project both halves towards the same row instead of fanning across it.
    const fulton = way === '527663052' && depth > 10 || way === '135266018';
    const row = run.map(({frame: f, h}, i) => {
      if (i && i < run.length - 1) f.parking = (f.parking || 0) | (side < 0 ? 1 : 2);
      const [x, z] = offsetPoint(f, side * half);
      return { x, z, y: h.deck, nx: fulton ? 0 : f.nx * side, nz: fulton ? -1 : f.nz * side,
        u: (f.dist - run[0].frame.dist) / SCALE };
    });
    // Both drives start at the same node with slightly different normals.
    if (fulton) {
      fultonJoin ??= row[0];
      row[0] = fultonJoin;
    }
    const length = row.at(-1).u;
    // Stall pitch is illustrative. Keep the turning aisle free of paint.
    const parallel = depth < 3;
    const inset = parallel ? 3 : .17;
    const pitch = parallel ? 6 : 2.5;
    const count = Math.max(1, Math.round((length - (parallel ? 2 * inset : 0)) / pitch));
    const dividers = Array.from({length: count + 1}, (_, i) => inset + i * (length - 2 * inset) / count);
    const bands = offsets.map(t => [t + .2, Math.min(depth, t + 5) - .18]);
    const along = new Set(row.map(p => p.u));
    const across = new Set([0, depth]);
    for (const d of dividers) for (const u of [d - .06, d + .06]) along.add(u);
    for (const [lo, hi] of bands) for (const v of [lo, hi - .12, hi]) across.add(v);
    for (let v = 1.5; v < depth; v += 1.5) across.add(v);
    const sorted = set => [...set].sort((a, b) => a - b);
    const us = sorted(along), vs = sorted(across);
    // Slope the apron gently away from the road.
    const fall = .012;
    for (const p of row) {
      const rear = terrain(p.x + p.nx * depth * SCALE, p.z + p.nz * depth * SCALE);
      p.rise = Math.max(-fall, (rear + .065 - p.y) / depth);
    }
    function point(u, v, paving = true) {
      const k = Math.max(1, row.findIndex(p => p.u >= u));
      const a = row[k - 1], b = row[k];
      const t = (u - a.u) / (b.u - a.u);
      const x = lerp(a.x, b.x, t) + lerp(a.nx, b.nx, t) * v * SCALE;
      const z = lerp(a.z, b.z, t) + lerp(a.nz, b.nz, t) * v * SCALE;
      const bed = terrain(x, z);
      const y = lerp(a.y, b.y, t);
      const top = v ? Math.max(bed + .065, y + lerp(a.rise, b.rise, t) * v) : y;
      return { x, z, u, v, top, bed, id: paving && asphalt.vert(x, top, z, v * .1, u * .1) };
    }
    function wall(p, q) {
      const edge = (p, y) => skirt.vert(p.x, y, p.z, 0, 0);
      skirt.quad(edge(p, p.top), edge(q, q.top), edge(q, q.bed - .15), edge(p, p.bed - .15));
    }
    // Carry the compact pavement around the parallel bays. The end
    // tapers meet the same cross-sections as the adjoining pavement.
    // The uphill bays on Village Path back directly onto the rock cut.
    // A standard rear pavement would sit several metres above the cars.
    if (parallel && way !== VILLAGE_PATH) {
      const frames = run.map(({frame}) => frame);
      const back = new Map();
      const heights = new Map();
      frames.forEach((f, i) => {
        const p = row[i];
        const t = Math.min(1, p.u / 2, (length - p.u) / 2);
        const offset = side * (half + .18 + t * (depth * SCALE - .18));
        back.set(f, offset);
        heights.set(f, p.y + p.rise * t * depth);
      });
      const inner = f => back.get(f);
      const outer = f => inner(f) + side * .94;
      const top = f => Math.max(heights.get(f) + .11, terrain(...offsetPoint(f, outer(f))) + .07);
      emitStrip(buffers.walk, frames, inner, outer, top, top, 0, 1);
      emitWall(buffers.curb, frames, inner, top, f => heights.get(f) - .04, 0);
      emitWall(skirt, frames, outer, top, f => terrain(...offsetPoint(f, outer(f))) - .1, 0);
    }
    if (covered) addParkingShelter(buffers, dividers, depth, point);
    const research = way === RESEARCH_LOOP.id && side === 1;
    const rear = [];
    if (research) researchEdges.push(rear);
    let prev;
    for (const u of us) {
      const line = vs.map(v => point(u, v));
      if (research) rear.push(line.at(-1));
      if (!prev || u === length) {
        for (let j = 1; j < line.length; j++) wall(line[j - 1], line[j]);
      }
      if (prev) {
        if (!research) wall(prev.at(-1), line.at(-1));
        const mid = (prev[0].u + u) / 2;
        const divider = dividers.some(d => Math.abs(mid - d) < .06);
        for (let j = 1; j < vs.length; j++) {
          const v = (vs[j - 1] + vs[j]) / 2;
          const face = [prev[j - 1], prev[j], line[j], line[j - 1]];
          if (side < 0) face.reverse();
          asphalt.quad(...face.map(p => p.id));
          if (mid >= inset - .06 && mid <= length - inset + .06 &&
              bands.some(([lo, hi]) => v >= lo && v <= hi && (divider || v >= hi - .12))) {
            white.quad(...face.map(p => white.vert(p.x, p.top + .018, p.z, 0, 0)));
          }
        }
      }
      prev = line;
    }
  }
  // The research centre has a single paved court. Stitch the two
  // back-to-back rows using their actual heights and divider vertices.
  if (researchEdges.length === 2) {
    const [a, b] = researchEdges;
    a.reverse();
    let i = 0, j = 0;
    while (i + 1 < a.length || j + 1 < b.length) {
      if (j + 1 === b.length || (i + 1 < a.length &&
          1 - a[i + 1].u / a[0].u < b[j + 1].u / b.at(-1).u)) {
        asphalt.tri(a[i].id, a[i + 1].id, b[j].id);
        i++;
      } else {
        asphalt.tri(a[i].id, b[j + 1].id, b[j].id);
        j++;
      }
    }
  }
}

const customRoadEdge = (frame, side) => (frame.parking | frame.customEdge) & (side < 0 ? 1 : 2);

function buildRoad(buffers, frames, getGroundY, opts) {
  const half = opts.half;
  const sidewalk = opts.sidewalk;
  // Carry the paving beneath both pairs of gateposts.
  const compact = PAVED_STREETS.has(opts.way) || opts.oneWayEdge || opts.divided;
  const walkW = opts.mainEntrance ? 2.43 : opts.way === STATION_RETURN ? 1.65
    : sidewalk ? (compact ? .94 : 1.28) : 0;
  const curbW = sidewalk ? 0.18 : 0.08;
  const vergeW = sidewalk && !compact && !opts.mainEntrance ? 0.72 : 0;
  const samples = opts.samples || roadProfile(frames, getGroundY, opts);
  const deckLookup = new Map(samples.map((s) => [s.frame, s.h.deck]));
  const deckOf = (frame) => deckLookup.get(frame);
  for (const cross of opts.crossings || []) {
    emitCrossing(cross.kind === 'yellow' ? buffers.yellow : buffers.white, samples, half, cross);
    for (const frame of frames) {
      if (Math.abs(frame.dist-cross.centre) <= CROSSING_HALF+.2) frame.crossing = true;
    }
  }

  emitStrip(
    buffers.asphalt,
    frames,
    -half,
    half,
    deckOf,
    deckOf,
    0.08,
    0.92
  );
  if (opts.flyover) {
    buildChakSpan(buffers, frames, opts.getTerrainY, opts, deckOf);
  } else if (opts.circle) {
    emitSkirt(buffers.skirt, frames, opts.getTerrainY || getGroundY, half, -1, deckOf, true);
  }
  if (opts.way === BIOMEDICAL_LOOP) emitArea39Refuge(buffers,deckOf(frames[0]));
  if (opts.circle) emitRoundaboutIsland(buffers, frames, half, deckOf, opts.circle, opts.pattern);
  if (opts.flyover || (opts.circle && !opts.inBranch)) {
    return samples;
  }
  if (opts.medical) {
    const ramps = contiguousRuns(frames, (f) => f.dist > 24 && f.dist < frames.at(-1).dist - 19);
    for (const side of [-1, 1]) {
      for (const ramp of ramps) emitSkirt(buffers.skirt, ramp, getGroundY, half, side, deckOf, true);
      const edges = contiguousRuns(frames, (f) => f.dist < 4 || f.dist > frames.at(-1).dist - 4);
      for (const edge of edges) {
        emitStrip(buffers.curb, edge, half * side, (half + 0.14) * side,
          deckOf, (f) => deckOf(f) + 0.16, 0, 1);
      }
    }
    return samples;
  }
  if (opts.bridge) {
    buildBridgeEdges(buffers, frames, opts.getTerrainY, half, deckOf, opts.firstBridge);
    emitCentreDashes(buffers.white, frames, deckOf, half, 0.085);
    return samples;
  }
  // Keep the asphalt continuous through the T, but open its kerbs and
  // retaining edges at the branch mouth. Do not resample across that gap.
  const open = opts.stationRoad
    ? frames.map(f => STATION_CIRCLE_CENTRES.some(([e, s]) => hypot2(f.e, f.s, e, s) < 14))
    : opts.way === PARKING_GATE ? frames.map(f => f.dist < 4 * SCALE)
    : opts.junction && frames.map(f => opts.mainEntrance
      ? hypot2(f.e, f.s, -159.4, 1914.1) < 8.5
      : inOpenJunction(f.e, f.s));
  const approaches = open ? contiguousRuns(frames, (_, i) => open[i]) : [frames];
  const edgeRuns = opts.junctions
    ? contiguousRuns(frames, (f) => opts.junctions.some(([e, s]) => hypot2(f.e, f.s, e, s) < 6.5))
    : approaches;
  // Sidewalks, verges and retaining walls are wider than the carriageway.
  // Drop those strips where the outer edge would enter a surveyed hall.
  // The Architecture School's projecting fins overhang its wall ring.
  const setbackM = 0.25;
  const envelopeM = (half + (sidewalk ? curbW + walkW + vergeW : 0.12)) / SCALE + setbackM;
  const sideClearance = opts.sideClearance || buffers.inBuilding;
  const clearSideRuns = (runs) => runs.flatMap((run) => contiguousRuns(
    run,
    (f) => sideClearance && sideClearance(f.e, f.s, envelopeM),
  ));
  const separateEdges = opts.inBranch && sidewalk;
  const sideEdgeRuns = separateEdges ? [] : clearSideRuns(edgeRuns);
  const foundationY = opts.getTerrainY || getGroundY;
  for (const edge of sideEdgeRuns) {
    emitWall(buffers.curb, edge, -half, deckOf, (f) => deckOf(f) - 0.12, 0);
    emitWall(buffers.curb, edge, half, deckOf, (f) => deckOf(f) - 0.12, 1);
    if (opts.continuousSkirt) continue;
    emitSkirt(buffers.skirt, edge, foundationY, half + walkW + 0.05, -1, deckOf, !!opts.getTerrainY);
    emitSkirt(buffers.skirt, edge, foundationY, half + (opts.divided ? 0 : walkW) + 0.05, 1, deckOf, !!opts.getTerrainY);
  }
  // On steep ramps the outside edge can stand well above
  // the hillside. Support it under the open junctions as well.
  if (opts.continuousSkirt || separateEdges) {
    if (!opts.circle) {
      // The bridge has an exposed soffit between its abutments.
      const spans = opts.way === '157658087'
        ? contiguousRuns(frames, f => f.e > 465 && f.s > 2679.5 && f.s < 2692.6)
        : [frames];
      for (const span of spans) for (const side of [-1, 1]) {
        emitSkirt(buffers.skirt, span, foundationY, half, side, deckOf, true);
      }
    }
  }
  // At an at-grade landing, taper only the side that touches the
  // pedestrian link. Sample before the sidewalk and wall are emitted so
  // the visual lip, collision triangles and path share a single level.
  function kerbHeight(frame, offset, full) {
    // The bottom Leung Kau Kui landing meets the parking aisle flush.
    if (opts.way === FUNG_KING_HEY_DRIVE && offset * frame.nx < 0
      && frame.s > 1712 && frame.s < 1716.5) return .024;
    for (const {centre} of opts.crossings || []) {
      const gap = Math.abs(frame.dist-centre) - CROSSING_HALF;
      if (gap < .35) return .024;
      if (gap < 1) return (full+.024)/2;
    }
    if (opts.way === CENTRAL_OUTER && offset*frame.nx<0 && Math.abs(frame.s-1656)<5) return .025;
    if (opts.way === LEUNG_KAU_KUI_LOOP && Math.abs(frame.s-1690.65)<2.5 && offset*frame.nx>0) return .022;
    // Lower the exposed ends of the pavements at the three mouths.
    if (opts.way === CENTRAL_AVENUE_WEST && offset < 0 && frame.e > -38 && frame.e < -9) return .03;
    if ((opts.way === CENTRAL_AVENUE_WEST || opts.way === CENTRAL_AVENUE_NORTH)
      && offset > 0 && Math.abs(frame.e-172.2) < 9) return .03;
    if (opts.way === UNITED_CRESCENT && frame.s > 1624) return .03;
    if (opts.way === UNITED_ROAD && offset < 0 && Math.abs(frame.e-59)<9) return .03;
    if (opts.way === '214589614' && offset > 0 && Math.abs(frame.e-304.3)<7) return .035;
    if (opts.way === NEW_ASIA_NORTH && frame.s < 1503 && frame.e > 310 && frame.e < 447) return .15 * SCALE;
    // The Area 39 forecourt meets the west side of the loop at deck
    // level. Keep the retaining cap on the island, clear the boarding side.
    if (opts.way === BIOMEDICAL_LOOP && frame.e < -5 && offset * frame.nx < 0) return .024;
    if (!opts.hillside) return full;
    const [e, s] = sceneToSurvey(...offsetPoint(frame, offset));
    if (buffers.nearWalk(e, s, 1.45)) return .024;
    if (buffers.nearWalk(e, s, 2.6)) return (full + .024) / 2;
    return full;
  }
  // Only the downhill side of this bend has the paved approach from
  // Pommerenke. Meet the footbridge over the same kerb as the lane.
  if (opts.way === POND_RESIDENTIAL) {
    const walk = frames.filter(f => f.e >= 495 && f.e <= 555 && f.s > 2005);
    const lip = f => deckOf(f) + kerbHeight(f,half+.10,.05);
    const outer = f => half+.10+.72*Math.min(1,(f.e-495)/7,(555-f.e)/7);
    emitStrip(buffers.walk,walk,half+.10,outer,lip,lip,0,1);
    emitWall(buffers.skirt,walk,outer,lip,f =>
      Math.min(deckOf(f)-.12,foundationY(...offsetPoint(f,outer(f)))-.06),0);
  }
  const paint = opts.inBranch && !opts.circle && !opts.stationRoad && (opts.markings || opts.oneWayEdge) && markingRuns(frames, half, opts.inBranch);
  if (paint) {
    const united = opts.way === UNITED_ROAD;
    const atStop = f => f.e >= 0 && f.e <= 126;
    if (!opts.oneWayEdge) for (const run of paint.centre) {
      if (united) {
        for (const part of contiguousRuns(run, atStop)) emitCentreDashes(buffers.white, part, deckOf, half, .065);
        for (const part of contiguousRuns(run, f => !atStop(f))) unitedStopPaint(buffers, part, deckOf, half);
      } else if (opts.way === POND_NORTH || opts.way === POND_RESIDENTIAL) {
        for (const part of contiguousRuns(run, f => f.e > 570)) emitCentreDashes(buffers.white, part, deckOf, half, .065);
      } else if (opts.way === CENTRAL_AVENUE_WEST) {
        const atStair = f => f.e > -62 && f.e < -35;
        for (const part of contiguousRuns(run, atStair)) emitCentreDashes(buffers.white, part, deckOf, half, .065);
        for (const part of contiguousRuns(run, f=>!atStair)) {
          for (const x of [-.065,.065])
            emitStrip(buffers.white,part,x-.035,x+.035,f=>deckOf(f)+.016,f=>deckOf(f)+.016,0,1);
        }
      } else emitCentreDashes(buffers.white, run, deckOf, half, .065);
    }
    for (const side of [-1, 1]) {
      if (opts.oneWayEdge && side > 0) continue;
      for (const run of paint.sides[side < 0 ? 0 : 1]) {
        if (opts.divided) emitEdgeLines(buffers.white, run, half, deckOf, [side]);
        else if (united) {
          for (const part of contiguousRuns(run, atStop)) emitDoubleYellow(buffers.yellow, part, half, deckOf, [side]);
        } else emitDoubleYellow(buffers.yellow, run, half, deckOf, [side]);
      }
    }
  }
  // Turn the south pavement of Central Avenue into the east
  // footway on Library Boulevard (LandsD 150007312/150008025).
  // Keep the inside edge just below the road at the merge.
  if (opts.way === LIBRARY_EAST) {
    const turn = frames.filter(f => f.s >= 1701.4 && f.s <= 1708.4);
    const grade = f => deckOf(f) - .012 - .16 * Math.max(0, Math.min(1, (1706 - f.s) / 3.5));
    emitStrip(buffers.walk, turn, -half - 4.95*SCALE, -half, grade, f => deckOf(f)-.012, 0, 1);
  }
  if (separateEdges) {
    for (const run of opts.stationRoad ? approaches : [frames]) {
      if (opts.stationRoad) emitCentreDashes(buffers.white, run, deckOf, half, .065);
      for (const side of [-1, 1]) {
        // The outside of the roundabout is always the negative side.
        // Divided lanes carry paving along their outer edge only.
        if ((opts.circle || opts.oneWayEdge) && side > 0) continue;
        const width = opts.divided && side > 0 ? 0 : walkW;
        const { widths, paved, runs } = pavementEdge(run, side, half, curbW, width, vergeW, sideClearance, opts);
        const lateral = (f, width) => side * (half + width / (f.edgeScale || 1));
        const edge = f => lateral(f, curbW);
        const outer = f => lateral(f, paved.has(f) ? widths.get(f) : Math.min(widths.get(f), curbW + walkW));
        const verge = f => lateral(f, widths.get(f));
        const lip = f => deckOf(f) + kerbHeight(f, edge(f), .11);
        const outside = f => deckOf(f) + kerbHeight(f, outer(f), .11);
        const vergeY = f => deckOf(f) + .04;
        // Bridge the footway cuts at Library Boulevard and New Asia
        // Road. Recess the returns so the through lanes keep their grade.
        if (opts.way === CENTRAL_AVENUE_WEST || (opts.way === CENTRAL_AVENUE_NORTH && side > 0)) {
          const mouth = run.filter(f => side > 0 ? f.e >= 162 && f.e <= 182 : f.e >= -40 && f.e <= -8);
          const apron = f => deckOf(f) - (side < 0 && f.e > -21.5 && f.e < -12 ? .09 : .012);
          // Library Boulevard descends beyond the first metre. Stop at
          // the pavement and tuck the far edge below both falling lanes.
          const end = f => side > 0 ? outer(f) : Math.max(outer(f), -half - .55);
          const bottom = f => side > 0 ? apron(f) :
            deckOf(f) - (f.e > -21.5 && f.e < -11 ? .13 : .045);
          emitStrip(buffers.walk,mouth,side * half,end,apron,bottom,0,1);
        }
        // Carry the two pavements up to the cross street. The normal
        // branch cut leaves a gap at each corner of United Crescent.
        // Recess these short returns beneath the overlapping asphalt.
        if ((opts.way === UNITED_ROAD && side < 0) || opts.way === UNITED_CRESCENT) {
          const main = opts.way === UNITED_ROAD;
          const mouth = run.filter(f => main ? f.e >= 51 && f.e <= 67 : f.s > (side < 0 ? 1625 : 1635));
          const apron = f => deckOf(f) - (main ? .02 : .018 + .09 * Math.max(0, Math.min(1,(f.s-1639)/3)));
          emitStrip(buffers.walk,mouth,side * half,outer,apron,apron,0,1);
        }
        // The skew service entrance interrupts the northern footway.
        // Extend the apron from the road edge to the back of the walk,
        // between the actual cut ends. Leave the driveway free of kerbs.
        if (opts.way === '214589614' && side > 0) {
          for (let i=1; i<runs.length; i++) {
            const a=runs[i-1].at(-1), b=runs[i][0];
            if (a.e<304.3 || b.e>304.3) continue;
            const mouth=run.slice(run.indexOf(a),run.indexOf(b)+1);
            emitStrip(buffers.asphalt, mouth, half, outer, deckOf, deckOf, 0, 1);
          }
        }
        for (const part of runs) {
          if (opts.stationRoad) emitDoubleYellow(buffers.yellow, part, half, deckOf, [side]);
          emitStrip(buffers.curb, part, side * half, edge, deckOf, lip, 0, 1);
          emitWall(buffers.curb, part, edge, lip, deckOf, side < 0 ? 0 : 1);
          if (width) emitStrip(buffers.walk, part, edge, outer, lip, outside, 0, 1,
            (a, b) => widths.get(a) <= curbW && widths.get(b) <= curbW);
          if (opts.way === UNITED_ROAD && side > 0) {
            const stop = part.filter(f => f.e >= 54 && f.e <= 109);
            emitStrip(buffers.stopPaving, stop, edge, outer, lip, outside, 0, 1);
          }
          if (opts.way === UPPER_AVENUE) {
            const brick = part.filter(f => f.e >= 102 && f.e <= 208);
            emitStrip(buffers.stopPaving,brick,edge,outer,lip,outside,0,1);
            if (brick.length>1) buffers.museumEdges.push({side,line:brick.map(f=>[
              ...sceneToSurvey(...offsetPoint(f,outer(f)-side*.045)),outside(f)/SCALE+12,
            ])});
          }
          if (opts.way === CENTRAL_AVENUE_WEST) {
            // The street photographs show a continuous pair of rails
            // below the steps. End the south run at Library Boulevard.
            const walk = part.filter(f => f.e >= -54 && f.e <= (side > 0 ? 3.5 : -36));
            emitStrip(buffers.stopPaving,walk,edge,outer,lip,outside,0,1);
            if (walk.length > 1) buffers.avenueRails.push(walk.map(f => {
              const [x,z] = offsetPoint(f,edge(f)-side*.16);
              return { x,z,y:lip(f),nx:f.nx,nz:f.nz };
            }));
          }
          if (vergeW) emitStrip(buffers.verge, part, outer, verge, vergeY, vergeY, 0, 1,
            (a, b) => outer(a) === verge(a) && outer(b) === verge(b));
          emitWall(buffers.skirt, part, outer, outside, f =>
            Math.min(deckOf(f) - .12, foundationY(...offsetPoint(f, outer(f))) - .06), 0);
        }
      }
    }
    return samples;
  }

  // The gallery piers stand outside the kerbs on the skirted
  // terrace. Do not put a second coping rail through the columns.
  if (buffers.retain && opts.hillside && !(opts.continuousSkirt && opts.covered)) {
    const retainHalf = half + walkW + curbW + 0.08;
    for (const edge of sideEdgeRuns) {
      for (const side of opts.divided ? [-1] : [-1, 1]) {
        for (const run of contiguousRuns(edge, f => customRoadEdge(f, side))) {
          emitRetainingWall(buffers.retain, buffers.curb, run, foundationY, retainHalf, side, deckOf, kerbHeight);
        }
      }
    }
  }

  if (sidewalk) {
    for (const run of clearSideRuns(approaches)) {
      for (const side of [-1, 1]) {
        const edge = side * (half + curbW);
        const lip = f => deckOf(f) + kerbHeight(f, edge, .11);
        if (!opts.divided || side < 0) {
          const outer = edge + side * walkW;
          const outside = f => deckOf(f) + kerbHeight(f, outer, .11);
          if (opts.mainEntrance) {
            // Tai Po Road has its own frame spacing. Pass the two exact
            // cut edges to the highway builder so it can close the corners.
            const end = run.at(-1);
            buffers.gateEdges ??= {};
            buffers.gateEdges[side] = [half * side, outer].map(t => {
              const [x,z] = offsetPoint(end,t);
              return [x, outside(end), z];
            });
          }
          if (side < 0) emitStrip(buffers.walk, run, outer, edge, outside, lip, 0, 1);
          else emitStrip(buffers.walk, run, edge, outer, lip, outside, 0, 1);
        }
        if (side < 0) emitStrip(buffers.curb, run, edge, -half, lip, deckOf, 0, 1);
        else emitStrip(buffers.curb, run, half, edge, deckOf, lip, 0, 1);
        emitWall(buffers.curb, run, edge, lip, deckOf, side < 0 ? 0 : 1);
      }
      if (vergeW && buffers.verge) {
        const vergeY = (f) => deckOf(f) + 0.04;
        emitStrip(buffers.verge, run, -half - curbW - walkW - vergeW, -half - curbW - walkW, vergeY, vergeY, 0, 1);
        emitStrip(buffers.verge, run, half + curbW + walkW, half + curbW + walkW + vergeW, vergeY, vergeY, 0, 1);
      }
    }
  } else {
    for (const edge of sideEdgeRuns) {
      emitStrip(buffers.curb, edge, -half - 0.1, -half, (f) => deckOf(f) + kerbHeight(f, -half, .05), deckOf, 0, 1, (a, b) => customRoadEdge(a, -1) || customRoadEdge(b, -1));
      emitStrip(buffers.curb, edge, half, half + 0.1, deckOf, (f) => deckOf(f) + kerbHeight(f, half, .05), 0, 1, (a, b) => customRoadEdge(a, 1) || customRoadEdge(b, 1));
    }
  }

  // Open kerbs still need a footing. Extend the skirt by one section
  // at each end to meet the retaining walls on the approaches.
  if (open && !opts.continuousSkirt) {
    const waterfront = frames.some(f => inWaterfrontJunction(f.e, f.s));
    const closed = (_, i) => !open[i] && !open[i - 1] && !open[i + 1];
    for (const run of waterfront ? [frames] : contiguousRuns(frames, closed)) {
      for (const side of [-1, 1]) emitSkirt(buffers.skirt, run, foundationY, half, side, deckOf, true);
    }
  }
  if (opts.bypass) {
    emitCentreDashes(buffers.white, frames, deckOf, half, 0.085);
  } else if (opts.markings && !paint) {
    for (const run of approaches) {
      emitCentreDashes(buffers.white, run, deckOf, half, 0.065);
      if (opts.divided) emitEdgeLines(buffers.white, run, half, deckOf);
      else emitDoubleYellow(buffers.yellow, run, half, deckOf);
    }
  }
  if (opts.laneMarks) {
    emitCentreDashes(buffers.white, frames, deckOf, half, 0.55);
  }
  return samples;
}

function emitEdgeLines(buf, frames, half, deckOf, sides = [-1, 1]) {
  for (const side of sides) {
    let prev = null;
    for (const frame of frames) {
      const lat = side * (half - 0.12);
      const y = deckOf(frame) + 0.017;
      const a = buf.vert(frame.x + frame.nx * (lat - 0.035), y, frame.z + frame.nz * (lat - 0.035), 0, frame.dist);
      const b = buf.vert(frame.x + frame.nx * (lat + 0.035), y, frame.z + frame.nz * (lat + 0.035), 1, frame.dist);
      if (prev) buf.quad(prev[0], prev[1], b, a);
      prev = [a, b];
    }
  }
}

// Clip paint to real distances along the strip. Sampling by frame number
// changes the pattern on bends, and a flat quad floats on a steep street.
function paintStrip(buf, a, b, ya, yb, half, start, end, offset, width) {
  // emitStrip splits the road quad from a's left corner to b's right.
  // On a bend the two triangles have different gradients. Interpolate
  // height from the cross section belonging to the containing triangle.
  const dx = b.x - a.x + (a.nx + b.nx) * half;
  const dz = b.z - a.z + (a.nz + b.nz) * half;
  const vertex = (along, side) => {
    const t = (along - a.dist) / (b.dist - a.dist);
    const lat = offset + width * side;
    const x = lerp(a.x + a.nx * lat, b.x + b.nx * lat, t);
    const z = lerp(a.z + a.nz * lat, b.z + b.nz * lat, t);
    const first = dx * (z - a.z + a.nz * half) >= dz * (x - a.x + a.nx * half);
    const f = first ? a : b;
    // Roundabout cross sections are radial, independent of the
    // sampled centreline tangent. Use the actual edge normal here.
    const span = dx * f.nz - dz * f.nx;
    const rise = span > 1e-6
      ? (first ? 0 : 1) + ((x - f.x) * f.nz - (z - f.z) * f.nx) / span
      : t;
    return buf.vert(x, lerp(ya, yb, rise) + 0.018, z, side, along);
  };
  buf.quad(vertex(start, -1), vertex(start, 1), vertex(end, 1), vertex(end, -1));
}

// Transverse yellow bars on the south lane, in three runs separated
// by the junction and the bus stop. Clip each stripe to the curved deck.
function unitedStopPaint(buffers, run, deckOf, half) {
  const bars = [1.9,4.9,7.9,10.9,13.9,16.9,19.9,22.9,25.7,28.6,31.5,34.5,37.6,40.6,43.6,
    79,82,85,88,91,102.5,105.5,108.5,111.5,114.5,117.5];
  for (let i=1; i<run.length; i++) {
    const a=run[i-1], b=run[i];
    if (a.crossing || b.crossing || b.e<=a.e) continue;
    const line = (buf,start,end,offset,width) => paintStrip(buf,a,b,deckOf(a),deckOf(b),half,start,end,offset,width);
    line(buffers.white,a.dist,b.dist,0,.055);
    for (const e of bars) {
      if (e<a.e-.24 || e>b.e+.24) continue;
      const d=lerp(a.dist,b.dist,(e-a.e)/(b.e-a.e));
      const start=Math.max(a.dist,d-.12), end=Math.min(b.dist,d+.12);
      if (end>start) line(buffers.yellow,start,end,half/2,half/2-.13);
    }
  }
}

function emitCentreDashes(buf, frames, deckOf, half, halfWidth, pattern) {
  const period = pattern?.period ?? 6 * SCALE;
  const offset = pattern?.offset ?? 0;
  const dash = period / 2;
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1], b = frames[i];
    if (a.crossing || b.crossing) continue;
    for (let d = Math.floor((a.dist + offset) / period) * period - offset; d < b.dist; d += period) {
      // Avoid a sliver of paint at a junction cut.
      if (!pattern && Math.min(d + dash, frames.at(-1).dist) - Math.max(d, frames[0].dist) < 0.4) continue;
      const start = Math.max(d, a.dist), end = Math.min(d + dash, b.dist);
      if (end - start > 1e-5) paintStrip(buf, a, b, deckOf(a), deckOf(b), half, start, end, 0, halfWidth);
    }
  }
}

function emitDoubleYellow(buf, frames, half, deckOf, sides = [-1, 1]) {
  const offsets = [half - 0.22, half - 0.34];
  for (const side of sides) {
    for (const off of offsets) {
      let prev = null;
      for (const frame of frames) {
        if (frame.crossing || customRoadEdge(frame, side)) { prev = null; continue; }
        const lat = side * (half - (half - off) / (frame.edgeScale || 1));
        const y = deckOf(frame) + 0.016;
        const a = buf.vert(frame.x + frame.nx * (lat - 0.035), y, frame.z + frame.nz * (lat - 0.035), 0, frame.dist);
        const b = buf.vert(frame.x + frame.nx * (lat + 0.035), y, frame.z + frame.nz * (lat + 0.035), 1, frame.dist);
        if (prev) buf.quad(prev[0], prev[1], b, a);
        prev = [a, b];
      }
    }
  }
}

// Clip each bar to the same graded triangles as the asphalt beneath it.
function emitCrossing(buf, samples, half, {centre,kind}) {
  const span = 2 * (half - .16);
  const bars = Math.max(3, Math.round(span / SCALE));
  for (let i=1; i<samples.length; i++) {
    const a = samples[i-1], b = samples[i];
    const strip = (lo, hi, width) => {
      const start = Math.max(centre+lo,a.frame.dist);
      const end = Math.min(centre+hi,b.frame.dist);
      if (end <= start) return;
      for (let j=0; j<bars; j++) {
        const offset = ((j+.5)/bars-.5)*span;
        paintStrip(buf,a.frame,b.frame,a.h.deck,b.h.deck,half,start,end,offset,width);
      }
    };
    if (kind === 'limits') {
      strip(-CROSSING_HALF,-CROSSING_HALF+.16,.09);
      strip(CROSSING_HALF-.16,CROSSING_HALF,.09);
    } else strip(-CROSSING_HALF,CROSSING_HALF,span/bars/4);
  }
}

function emitApron(buf, getGroundY, east, south, radius, followGrade = false) {
  const [cx, cz] = surveyToScene(east, south);
  const y = getGroundY(cx, cz) + 0.12;
  const segs = 22;
  const centre = buf.vert(cx, y, cz, 0.5, 0.5);
  const ring = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = cx + Math.cos(a) * radius;
    const z = cz + Math.sin(a) * radius;
    const yy = followGrade ? getGroundY(x, z) + 0.12 : Math.max(y, getGroundY(x, z) + 0.1);
    ring.push(buf.vert(x, yy, z, 0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5));
  }
  for (let i = 0; i < segs; i++) buf.tri(centre, ring[i], ring[i + 1]);
}

// University Sports Centre stop 6 (OSM platform 1716519481). The
// kerb climbs westward. Seat the posts independently on the widened
// pavement, leaving the stair at e=623 and the front boarding edge open.
function sportsShelter(group, road, samples) {
  const g = new THREE.Group();
  g.name = 'shuttle-stop-sports';
  const roof = new THREE.MeshStandardMaterial({color:0xd0a540,roughness:.54});
  const frame = new THREE.MeshStandardMaterial({color:0x405152,roughness:.72});
  const anchors = [614,617,620].map(e => {
    const k = samples.findIndex(p => p.frame.e <= e);
    if (k < 1) return null;
    const a = samples[k-1], b = samples[k];
    const t = (a.frame.e-e)/(a.frame.e-b.frame.e);
    const [x,z] = offsetPoint(a.frame,-road.half-1.32);
    const [u,v] = offsetPoint(b.frame,-road.half-1.32);
    return [lerp(x,u,t),lerp(a.h.deck,b.h.deck,t),lerp(z,v,t)];
  });
  if (anchors.some(a => !a)) return;
  const [a,m,b] = anchors;
  const top = Math.max(a[1],b[1])+2.12;
  const yaw = Math.atan2(a[2]-b[2],b[0]-a[0]);
  for (const [x,y,z] of anchors) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(.09,top-y,.09),frame);
    post.position.set(x,(y+top)/2,z);
    g.add(post);
  }
  for (const [w,h,d,y,material] of [[4.14,.11,1.55,top,roof],[4,.1,1.46,top-.1,frame]]) {
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    canopy.position.set(m[0]-.38*Math.sin(yaw),y,m[2]-.38*Math.cos(yaw));
    canopy.rotation.y = yaw;
    g.add(canopy);
  }
  group.add(g);
}

// Distances along the boarding kerb in metres, relative to the permanent
// stop. Sample the finished road grade, including on the United descent.
function fitShelters(routes, sections, lines) {
  const fitted = new Map();
  for (const spec of routes?.shelters || []) {
    const survey = routes.stops.find(s => s.id === spec.stop)?.survey;
    if (!survey) continue;
    const hit = nearestOnLines(...survey, lines);
    if (hit.d > 1) continue;
    const road = sections[lines.indexOf(hit.line)];
    const { frames } = road;
    const centre = lerp(frames[hit.i].dist, frames[hit.i+1].dist, hit.t);
    const start = centre + spec.from * SCALE;
    const end = centre + spec.to * SCALE;
    if (start < frames[0].dist || end > frames.at(-1).dist) continue;
    if (!fitted.has(road)) fitted.set(road, []);
    fitted.get(road).push({ ...spec, start, end });
  }
  return fitted;
}

function boardingShelter(group, {half}, samples, {id, side, start, end, bays, style}) {
  const g = new THREE.Group();
  g.name = 'shuttle-stop-' + id;
  // UC Down has a deeper paved forecourt with the canopy set back
  // from the kerb. The roof is at 141.5 mPD in the surface model.
  const united = id === 'united';
  if (united) group.userData.stopBarriers = [];
  const metal = style === 'metal' || united;
  const setback = united ? 1.74 : 0;
  const peaked = style === 'peaked';
  const depth = metal || peaked ? 1.62 : 1.38;
  const frame = new THREE.MeshStandardMaterial({color: metal ? 0xebece5 : 0xa7b4bb});
  const roof = new THREE.MeshStandardMaterial({
    color: peaked ? 0xf8f6ed : metal ? 0x9cabb2 : 0x75aaa4, roughness: .48,
  });
  function box(name, material, w, h, d, x, y, z, yaw, slope = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
    mesh.name = name;
    mesh.position.set(x,y,z);
    mesh.rotation.set(0,yaw,slope,'YXZ');
    g.add(mesh);
    if (united && ['post','bench','pole','upright','case'].includes(name)) {
      group.userData.stopBarriers.push([[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b]) => {
        const pt = new THREE.Vector3(a*w/2,0,b*d/2).applyQuaternion(mesh.quaternion);
        return sceneToSurvey(x+pt.x,z+pt.z);
      }));
    }
  }
  // Open front with cantilever rafters. Keep uprights at the back of
  // the footway so boarding and through movement share a clear strip.
  const anchors = [];
  for (let j = 0; j <= bays; ++j) {
    const dist = lerp(start, end, j/bays);
    const i = samples.findIndex(p => p.frame.dist >= dist);
    const a = samples[Math.max(0,i-1)], b = samples[i];
    const t = i ? (dist-a.frame.dist)/(b.frame.dist-a.frame.dist) : 0;
    const nx = lerp(a.frame.nx,b.frame.nx,t), nz = lerp(a.frame.nz,b.frame.nz,t);
    const base = lerp(a.h.deck,b.h.deck,t);
    const offset = side * (half + .12 + depth/2 + setback);
    const x = lerp(a.frame.x,b.frame.x,t) + nx*offset;
    const z = lerp(a.frame.z,b.frame.z,t) + nz*offset;
    anchors.push({x,z,base,nx,nz});
  }
  // Keep short roofs level, and use a single pitch on steeper slopes.
  const high = Math.max(...anchors.map(a => a.base));
  const pitch = anchors.at(-1).base - anchors[0].base;
  const back = side * ((metal ? 1.58 : 1.025) - .12 - depth/2);
  let prev;
  for (const [j,{x,z,base,nx,nz}] of anchors.entries()) {
    const y = united ? (141.5-12)*SCALE - 2.05
      : Math.abs(pitch) < .55 ? high : anchors[0].base + pitch*j/bays;
    const yaw = Math.atan2(nx,nz);
    box('post',frame,.085,y+2-base,.085,x+nx*back,(base+y+2)/2,z+nz*back,yaw);
    box('rafter',frame,.075,.09,depth,x,y+1.985,z,yaw);
    if (prev) {
      const dx = x-prev.x, dz = z-prev.z, dy = y-prev.y;
      const length = Math.hypot(dx,dz,dy);
      const angle = Math.atan2(-dz,dx);
      const slope = Math.atan2(dy,Math.hypot(dx,dz));
      const mid = (x+prev.x)/2, h = (y+prev.y)/2+2.05, mz = (z+prev.z)/2;
      if (peaked) {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2,.47,4)
          .rotateY(Math.PI/4).scale(length,1,depth),roof);
        cap.name = 'roof';
        cap.position.set(mid,h+.2,mz);
        cap.rotation.set(0,angle,slope,'YXZ');
        g.add(cap);
      } else {
        box('roof',roof,length+.035,.065,depth,mid,h,mz,angle,slope);
      }
      if (metal) {
        if (united) {
          const seat = (base + prev.base)/2 + .36;
          const at = (along, across) => [mid+along*Math.cos(angle)+across*Math.sin(angle),
            mz-along*Math.sin(angle)+across*Math.cos(angle)];
          for (const d of [0,.1,.2]) {
            const [u,v] = at(0,d);
            box('bench',frame,length-.34,.04,.087,u,seat,v,angle);
          }
          for (const side of [-1,1]) {
            const [u,v] = at(side*length*.31,.1);
            box('leg',frame,.055,.36,.13,u,seat-.18,v,angle);
          }
        }
        // Standing seams and a continuous stringer under the railway-side eave.
        for (let rib = -3; rib <= 3; ++rib) {
          const edge = rib * depth / 8;
          box('seam',frame,length+.01,.023,.024,mid+edge*Math.sin(angle),
            h+.035,mz+edge*Math.cos(angle),angle,slope);
        }
        box('beam',frame,length+.04,.125,.09,mid+back*Math.sin(angle),
          h-.16,mz+back*Math.cos(angle),angle,slope);
      }
      for (const edge of [-depth/2,depth/2]) {
        box('fascia',frame,length+.05,.105,.055,mid+edge*Math.sin(angle),
          h-.035,mz+edge*Math.cos(angle),angle,slope);
      }
    }
    prev = {x,y,z,base};
  }
  if (united) {
    // Paired notice cases and purple pole beyond the eastern eave.
    // Keep the approaches to the bench open on the road side.
    const paper = new THREE.MeshStandardMaterial({color:0xf8f8ed});
    const purple = new THREE.MeshStandardMaterial({color:0x622866});
    const leg = (e,s,w,h,d,y,mat,name) => {
      const [x,z] = surveyToScene(e,s);
      box(name,mat,w,h,d,x,(138.8-12)*SCALE+y,z,0);
    };
    for (const e of [92,93.3,94.6]) leg(e,1652,.048,1.28,.048,.6,frame,'upright');
    for (const e of [92.65,93.95]) {
      leg(e,1652,.69,.67,.06,.87,frame,'case');
      leg(e,1651.94,.62,.59,.015,.87,paper,'board');
    }
    leg(98,1649.9,.045,1.56,.045,.74,purple,'pole');
    leg(98,1649.9,.31,.59,.056,1.27,purple,'flag');
    leg(98,1649.845,.26,.41,.012,1.23,paper,'timetable');
  }
  group.add(g);
}

function addShelter(group, getGroundY, east, south, yaw, label) {
  // The complete pad and sign must clear the pedestrian corridor at any yaw.
  if (!reserveRoadCanopy(group, east, south, Math.hypot(2.15, 1.05) / SCALE)) return false;
  const [x, z] = surveyToScene(east, south);
  const y = getGroundY(x, z);
  const shelter = new THREE.Group();
  shelter.name = 'shuttle-stop-' + label;
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.1, 1.7),
    new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.48, metalness: 0.12 })
  );
  roof.position.set(0, 2.42, 0);
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 1.78, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xd5dbe0, roughness: 0.55 })
  );
  back.position.set(0, 1.4, -0.68);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x8d949a, roughness: 0.45, metalness: 0.2 });
  for (const px of [-1.5, 1.5]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 8), postMat);
    post.position.set(px, 1.15, 0.55);
    shelter.add(post);
  }
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.08, 0.38),
    new THREE.MeshStandardMaterial({ color: 0xb08958, roughness: 0.7 })
  );
  bench.position.set(0, 0.48, -0.28);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8),
    new THREE.MeshStandardMaterial({ color: 0xf2f2f0, roughness: 0.4 })
  );
  pole.position.set(1.85, 1.3, 0.2);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.7, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.45 })
  );
  sign.position.set(1.85, 2.35, 0.2);
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.08, 2.1),
    new THREE.MeshStandardMaterial({ color: 0xd4d6d8, roughness: 0.86 })
  );
  pad.position.set(0, 0.04, 0);
  shelter.add(roof, back, bench, pole, sign, pad);
  shelter.position.set(x, y, z);
  shelter.rotation.y = yaw;
  group.add(shelter);
  return true;
}

// Survey metres. Protect the complete crescent and its lobby, not just the
// rectangular podium. The pedestrian link overlaps both protected ends.
function inCytKeepClear(east, south, pad = 0) {
  return east >= 600 - pad && east <= 682 + pad
    && south >= 2484 - pad && south <= 2586 + pad;
}

function inStationKeepClear(east, south, pad = 0) {
  return east >= 584 - pad && east <= 632 + pad
    && south >= 2396 - pad && south <= 2452 + pad;
}

function plazaY(getGroundY, x, z) {
  // Sit above the Rev 91 walkthrough beige ground (y = -0.03) and the hero pad,
  // and below the detailed station carriageways.
  return Math.max(0.018, getGroundY(x, z) + 0.07);
}

function inWalkthroughStationCore(east, south, pad = 0) {
  return east >= 588 - pad && east <= 648 + pad
    && south >= 2388 - pad && south <= 2496 + pad;
}

// Clipping the OSM service roads at the surveyed walls leaves three
// disconnected pieces on United College terraces. Only omit whole runs
// contained within these gaps, never a road continuing past a building.
const UNITED_TERRACE_GAPS = [
  [30, 1376, 46, 1391],    // Hang Seng Hall
  [147, 1507, 170, 1532],  // Bethlehem Hall
  [-28, 1636, -13, 1646],  // Tsang Shiu Tim Building
];

function isolatedTerraceRun(run) {
  return UNITED_TERRACE_GAPS.some(([west, north, east, south]) =>
    run.every((f) => f.e >= west && f.e <= east && f.s >= north && f.s <= south));
}

function inRoadKeepClear(east, south, pad = 0) {
  return inCytKeepClear(east, south, pad)
    || inStationKeepClear(east, south, pad)
    || inWalkthroughStationCore(east, south, pad);
}

// All lateral dimensions passed to buildRoad are scene units. Include the
// outer verge, coping and skirt toe when testing against pedestrian space.
function roadEnvelopeM(half, sidewalk) {
  return (half + (sidewalk ? 2.18 : 0.53)) / SCALE;
}

// Reject entire edges rather than merely deleting individual vertices. The
// bounding disc of an edge includes both cross-sections, even on tight bends.
// Preserve original frame distances so dash and lamp spacing survive cuts.
function clearRoadRuns(frames, half, sidewalk, blockedEdge, stationApproach = false) {
  const runs = [];
  const radius = roadEnvelopeM(half, sidewalk);
  let run = [];
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1];
    const b = frames[i];
    const e = (a.e + b.e) * 0.5;
    const s = (a.s + b.s) * 0.5;
    const reach = radius + Math.hypot(b.e - a.e, b.s - a.s) * 0.5;
    if ((!stationApproach && inRoadKeepClear(e, s, reach)) || (blockedEdge && blockedEdge(a, b, e, s, reach))) {
      if (run.length >= 2) runs.push(run);
      run = [];
      continue;
    }
    if (!run.length) run.push(a);
    run.push(b);
  }
  if (run.length >= 2) runs.push(run);
  return runs;
}

// Test planting points against the actual smoothed and clipped decks,
// including junction aprons. Reuse the index for the waterfront lawns.
export function roadSurfaceClearance(group) {
  const triangles = [];
  for (const name of ['campus-roads', 'campus-sidewalks', 'campus-footpaths']) {
    const geometry = group.getObjectByName(name)?.geometry;
    if (!geometry) continue;
    const { position } = geometry.attributes;
    const points = Array.from({ length: position.count }, (_, i) =>
      sceneToSurvey(position.getX(i), position.getZ(i)));
    const index = geometry.index.array;
    for (let i = 0; i < index.length; i += 3) {
      triangles.push([points[index[i]], points[index[i + 1]], points[index[i + 2]]]);
    }
  }
  return makeBuildingClearance(triangles);
}

// Per-build spatial index, in survey metres. Accept the campus ring format
// as well as nested Polygon/MultiPolygon coordinate arrays. Outer rings are
// sufficient here: a courtyard is not a through-road.
export function makeBuildingClearance(buildings) {
  const cell = 48;
  const grid = new Map();
  const key = (x, z) => `${x}:${z}`;
  const indexRing = (source) => {
    if (!Array.isArray(source) || source.length < 3) return;
    const ring = [];
    let minE = Infinity, minS = Infinity, maxE = -Infinity, maxS = -Infinity;
    for (const p of source) {
      if (!p) continue;
      const e = p[0] ?? p.east ?? p.e ?? p.x;
      const s = p[1] ?? p.south ?? p.s ?? p.z;
      if (!Number.isFinite(e) || !Number.isFinite(s)) continue;
      ring.push([e, s]);
      minE = Math.min(minE, e);
      maxE = Math.max(maxE, e);
      minS = Math.min(minS, s);
      maxS = Math.max(maxS, s);
    }
    if (ring.length < 3 || minE === maxE || minS === maxS) return;
    const entry = { ring, minE, minS, maxE, maxS };
    for (let x = Math.floor(minE / cell); x <= Math.floor(maxE / cell); x++) {
      for (let z = Math.floor(minS / cell); z <= Math.floor(maxS / cell); z++) {
        const k = key(x, z);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(entry);
      }
    }
  };
  const addCoordinates = (coords) => {
    if (!Array.isArray(coords) || !coords.length) return;
    if (typeof coords[0] === 'number') {
      const ring = [];
      for (let i = 0; i + 1 < coords.length; i += 2) ring.push([coords[i], coords[i + 1]]);
      indexRing(ring);
    } else if (Array.isArray(coords[0]) && Array.isArray(coords[0][0])) {
      for (const child of coords) addCoordinates(child);
    } else {
      indexRing(coords);
    }
  };
  const list = Array.isArray(buildings) ? buildings : Object.values(buildings || {});
  for (const building of list) {
    if (!building) continue;
    const shape = Array.isArray(building) ? building :
      (building.r || building.ring || building.footprint || building.polygon || building.poly || building.outline
        || building.points || building.pts || building.rings || building.geometry || building.coordinates);
    if (!shape) continue;
    if (shape.type === 'Polygon') addCoordinates(shape.coordinates?.[0]);
    else if (shape.type === 'MultiPolygon') {
      for (const polygon of shape.coordinates || []) addCoordinates(polygon[0]);
    } else addCoordinates(shape.coordinates || shape.outer || shape);
  }
  return (east, south, pad = 0) => {
    const x0 = Math.floor((east - pad) / cell);
    const x1 = Math.floor((east + pad) / cell);
    const z0 = Math.floor((south - pad) / cell);
    const z1 = Math.floor((south + pad) / cell);
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        const entries = grid.get(key(x, z));
        if (!entries) continue;
        for (const b of entries) {
          if (east < b.minE - pad || east > b.maxE + pad
            || south < b.minS - pad || south > b.maxS + pad) continue;
          if (pointInSurveyRing(east, south, b.ring)
            || distToSurveyRing(east, south, b.ring) <= pad) return true;
        }
      }
    }
    return false;
  };
}

// Fixture state is scoped to the owning road group, never shared between
// scene rebuilds. Only immutable lamp resources are shared across groups.
const ROAD_FIXTURES = new WeakMap();

function roadFixtureBlocked(group, east, south, radius = 0) {
  if (inRoadKeepClear(east, south, radius)) return true;
  const state = ROAD_FIXTURES.get(group);
  return !!state && state.inBuilding(east, south, radius);
}

function reserveRoadCanopy(group, east, south, radius) {
  if (roadFixtureBlocked(group, east, south, radius)) return false;
  const state = ROAD_FIXTURES.get(group);
  if (!state) return true;
  for (const other of state.canopies) {
    if (hypot2(east, south, other.e, other.s) < radius + other.radius + 1.2) return false;
  }
  state.canopies.push({ e: east, s: south, radius });
  return true;
}

function inBuildingPad(east, south) {
  if (east >= 594 && east <= 620 && south >= 2400 && south <= 2438) return true;
  if (east >= 609 && east <= 664 && south >= 2517 && south <= 2567) return true;
  if (east >= 658 && east <= 725 && south >= 2554 && south <= 2652) return true;
  if (east >= 628 && east <= 784 && south >= 2340 && south <= 2464) return true;
  return false;
}

function pointInSurveyRing(east, south, ring) {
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

const TERMINUS_PAVE = [
  [604, 2440], [630, 2438], [688, 2448], [746, 2466], [748, 2504],
  [736, 2532], [700, 2528], [656, 2520], [620, 2512], [600, 2488],
  [598, 2462],
];
const PRECINCT_PLANTED = [
  [548, 2368, 572, 2428],
  [548, 2528, 604, 2688],
  [668, 2668, 748, 2712],
  [756, 2368, 812, 2488],
  [768, 2528, 812, 2688],
  [792, 2488, 824, 2568],
];

function inPlantedBed(east, south) {
  return PRECINCT_PLANTED.some(([e0, s0, e1, s1]) => east >= e0 && east <= e1 && south >= s0 && south <= s1);
}

function emitSurveyFan(buf, getGroundY, ring, yLift) {
  const east = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
  const south = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
  const [cx, cz] = surveyToScene(east, south);
  const cy = plazaY(getGroundY, cx, cz) + yLift;
  const centre = buf.vert(cx, cy, cz, 0.5, 0.5);
  const ids = ring.map(([e, s], i) => {
    const [x, z] = surveyToScene(e, s);
    const y = plazaY(getGroundY, x, z) + yLift;
    return buf.vert(x, y, z, i % 2, i > ring.length / 2 ? 1 : 0);
  });
  for (let i = 0; i < ids.length; i++) {
    buf.tri(centre, ids[i], ids[(i + 1) % ids.length]);
  }
}

function emitPrecinctGround(buffers, getGroundY) {
  // Full precinct cover so the old pale slab never shows, with paving on the
  // terminus and lawn only on the planted edges.
  for (let south = 2344; south < 2712; south += 7.5) {
    for (let east = 528; east < 824; east += 7.5) {
      const e1 = Math.min(824, east + 7.5);
      const s1 = Math.min(2712, south + 7.5);
      const ce = (east + e1) * 0.5;
      const cs = (south + s1) * 0.5;
      // The service yard climbs independently of the station paving.
      if (east < 558 && south < 2509) continue;
      if (pointInHighwayCorridor(ce, cs, 1.5)) continue;
      // A centre-only test lets the corners of a 7.5 m tile enter the lobby.
      // Leave protected tiles to the walkthrough's own floor geometry.
      const tileReach = Math.max(e1 - east, s1 - south) * 0.5;
      if (inRoadKeepClear(ce, cs, tileReach)) continue;
      // The coarse station lawn would span the cut on Hung Kiu Lane.
      if (redBridgeClearance(ce, cs, tileReach * Math.SQRT2)) continue;
      const paved = pointInSurveyRing(ce, cs, TERMINUS_PAVE)
        && !buffers.inBuilding(ce, cs, Math.hypot(e1 - east, s1 - south) * 0.5);
      // Between the surveyed lanes the forecourt is pedestrian space.
      // Asphalt here would turn the 7.5 m grid into false road ends.
      if (paved && ce <= 707 && cs <= 2504) continue;
      const planted = !paved && !inBuildingPad(ce, cs);
      const buf = planted ? buffers.lawn : buffers.granite;
      const corners = [
        surveyToScene(east, south),
        surveyToScene(e1, south),
        surveyToScene(e1, s1),
        surveyToScene(east, s1),
      ];
      const ids = corners.map((p, i) => {
        let y = planted ? lawnY(getGroundY, p[0], p[1]) : plazaY(getGroundY, p[0], p[1]);
        // The last rows of the coarse lawn reach over the north half
        // of the hotel court. Seat them below its level playing terrace.
        const e = i === 0 || i === 3 ? east : e1;
        const s = i < 2 ? south : s1;
        if (planted && s >= 2688 && e >= 670 && e <= 711) y = Math.min(y, .012);
        return buf.vert(p[0], y, p[1], i % 2, i > 1 ? 1 : 0);
      });
      buf.quad(ids[0], ids[1], ids[2], ids[3]);
    }
  }
  // Do not restore the old uncut asphalt fan: it bridged every protected
  // grid opening and ran underneath the CYT lobby and Exit B.
}

function lawnY(getGroundY, x, z) {
  return Math.max(0.012, getGroundY(x, z) + 0.045);
}

// Survey rings for buildings restored beside Station Road. Road lamps stay on the
// carriageway verge and are omitted where a pole would stand inside these footprints.
const LAMP_CLEAR_RINGS = [
  // The service road runs below the upper storey of Li Koon Chun Hall.
  [[253, 2199], [261, 2214], [278, 2204], [270, 2193], [270, 2189]],
  [
    [765.6, 2082.9], [769.6, 2079.2], [764.4, 2073.8], [765.2, 2073.0], [759.9, 2067.8],
    [725.1, 2102.2], [730.6, 2108.0], [725.3, 2113.3], [730.3, 2118.5], [724.8, 2123.9],
    [732.7, 2132.3], [778.5, 2089.1], [770.8, 2080.9], [767.1, 2084.4],
  ],
  [
    [649.0, 1997.0], [649.0, 1998.0], [647.0, 2009.0], [652.0, 2010.0], [664.0, 2012.0],
    [664.0, 2014.0], [673.0, 2016.0], [672.0, 2019.0], [681.0, 2021.0], [682.0, 2017.0],
    [695.0, 2019.0], [696.0, 2015.0], [697.0, 2007.0], [682.0, 2004.0], [682.0, 2003.0],
    [680.0, 2003.0], [679.0, 2004.0], [679.0, 2005.0], [667.0, 2002.0], [667.0, 2000.0],
    [665.0, 1999.0], [664.0, 2000.0],
  ],
  [[719.0, 2027.0], [722.0, 2018.0], [700.0, 2013.0], [699.0, 2016.0], [700.0, 2016.0], [699.0, 2024.0]],
  [
    [637.5, 2094.0], [644.0, 2088.0], [654.0, 2082.0], [663.0, 2075.0],
    [668.0, 2089.0], [667.0, 2100.0], [662.0, 2104.0], [657.0, 2105.5],
    [652.0, 2107.0], [647.0, 2108.0], [643.5, 2109.0],
  ],
  [
    [688.0, 2066.0], [707.0, 2060.0], [714.0, 2054.0], [720.0, 2044.0], [726.0, 2035.0],
    [732.0, 2025.0], [740.0, 2016.0], [745.0, 2010.0], [754.0, 2023.0], [746.0, 2026.0],
    [733.0, 2044.0], [729.0, 2074.0], [719.0, 2082.0], [696.0, 2105.0], [690.0, 2090.0],
  ],
  [[579, 1762], [668, 1762], [668, 1823], [579, 1823]],
  [[532, 1831], [616, 1831], [616, 1902.4], [572, 1902.4], [548.5, 1898.4], [532, 1892.2]],
  // New Asia College surveyed halls: keep lamp poles off the footprints.
  [
    [391, 1505], [392, 1502], [397, 1502], [397, 1499], [415, 1500], [415, 1488],
    [412, 1488], [412, 1485], [405, 1486], [405, 1488], [387, 1488], [387, 1492],
    [357, 1492], [357, 1497], [327, 1497], [327, 1509], [360, 1508], [360, 1504],
  ],
  [[335, 1548], [388, 1547], [388, 1533], [335, 1533]],
  [[401, 1538], [432, 1538], [432, 1506], [401, 1506]],
  [
    [387, 1662], [403, 1661], [403, 1652], [420, 1652], [420, 1654], [438, 1654],
    [454, 1657], [457, 1645], [437, 1642], [422, 1642], [422, 1638], [403, 1637],
    [402, 1630], [387, 1630], [387, 1638], [390, 1638], [389, 1649], [374, 1649],
    [373, 1656], [341, 1649], [337, 1660], [369, 1668], [386, 1669],
  ],
  [
    [510, 1564], [503, 1564], [503, 1557], [501, 1555], [498, 1555], [496, 1557],
    [497, 1564], [479, 1564], [479, 1567], [471, 1567], [471, 1575], [465, 1575],
    [466, 1609], [492, 1609], [492, 1603], [501, 1603], [501, 1598], [504, 1598],
    [504, 1595], [501, 1595], [501, 1592], [509, 1592], [510, 1590], [515, 1590],
    [515, 1573], [510, 1573],
  ],
  [
    [599, 1568], [600, 1546], [598, 1546], [598, 1540], [601, 1540], [601, 1533],
    [579, 1531], [579, 1533], [573, 1533], [573, 1530], [566, 1530], [566, 1533],
    [564, 1533], [564, 1552], [566, 1552], [566, 1559], [563, 1559], [563, 1565],
    [566, 1565], [566, 1567], [586, 1567], [586, 1565], [592, 1566], [592, 1568],
  ],
  [
    [652, 1495], [630, 1495], [630, 1498], [618, 1510], [614, 1510], [614, 1529],
    [625, 1529], [625, 1519], [639, 1505], [653, 1505], [652, 1501], [656, 1501],
    [656, 1499], [652, 1499],
  ],
  [
    [656, 1537], [631, 1537], [632, 1565], [622, 1565], [622, 1577],
    [637, 1577], [637, 1575], [644, 1575], [644, 1549], [656, 1549],
  ],
  [
    [450, 1487], [456, 1478], [435, 1462], [430, 1470], [434, 1473],
    [433, 1475], [437, 1478], [442, 1484], [443, 1482],
  ],
  [
    [549, 1522], [550, 1510], [544, 1508], [504, 1502], [503, 1508], [501, 1508],
    [500, 1511], [503, 1511], [503, 1514], [517, 1515], [517, 1517], [534, 1518], [533, 1520],
  ],
  [[431, 1608], [431, 1601], [423, 1601], [423, 1608]],
  [[553, 1509], [575, 1509], [575, 1527], [553, 1527]],
];

function distToSurveyRing(east, south, ring) {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy || 1e-12;
    const t = Math.max(0, Math.min(1, ((east - a[0]) * dx + (south - a[1]) * dy) / len2));
    best = Math.min(best, Math.hypot(east - (a[0] + dx * t), south - (a[1] + dy * t)));
  }
  return best;
}

function lampInsideRestoredBuilding(x, z) {
  const [east, south] = sceneToSurvey(x, z);
  return LAMP_CLEAR_RINGS.some((ring) => pointInSurveyRing(east, south, ring) || distToSurveyRing(east, south, ring) < 2.4);
}

const ROAD_LAMP_RESOURCES = {
  poleMat: new THREE.MeshStandardMaterial({ color: 0xcfd5d8, roughness: 0.34, metalness: 0.48 }),
  armMat: new THREE.MeshStandardMaterial({ color: 0xb7bfc4, roughness: 0.36, metalness: 0.42 }),
  headMat: new THREE.MeshStandardMaterial({
    color: 0xf4efe0,
    roughness: 0.26,
    emissive: 0xf0e2b8,
    emissiveIntensity: 0.28,
  }),
  poleGeo: new THREE.CylinderGeometry(0.038, 0.062, 3.35, 8),
  armGeo: new THREE.BoxGeometry(0.92, 0.055, 0.055),
  headGeo: new THREE.BoxGeometry(0.42, 0.1, 0.22),
};

function addRoadLamps(group, frames, getGroundY, lateral, stops, way) {
  if (!frames || frames.length < 3) return;
  const { poleMat, armMat, headMat, poleGeo, armGeo, headGeo } = ROAD_LAMP_RESOURCES;
  let next = frames[0].dist + 7;
  for (const frame of frames) {
    if (frame.dist < next) continue;
    next = frame.dist + 22;
    const side = Math.floor(frame.dist / 22) % 2 === 0 ? 1 : -1;
    let x = frame.x + frame.nx * lateral * side;
    let z = frame.z + frame.nz * lateral * side;
    // Keep the northern crossing and the Tin Ka Ping treads clear.
    // Anchor the offset lamps in the adjoining beds on Library Boulevard.
    if (way === LIBRARY_WEST || way === LIBRARY_EAST) {
      const [e,s] = sceneToSurvey(x,z);
      if (s > 1707 && s < 1712) {
        [x,z] = e < -30 ? surveyToScene(-34.25,1717.4) : surveyToScene(-21.1,1712.5);
      } else if (e > -15 && s > 1746.6 && s < 1752.2) {
        // A planter light serves the flight. Keep tall poles off the steps.
        continue;
      }
    }
    // Test the actual offset pole, not the centreline. Include the arm and
    // luminaire, which reach just over one scene unit from the pole axis.
    const [east, south] = sceneToSurvey(x, z);
    if (stops?.some(s => s.side === side && frame.dist >= s.start-1 && frame.dist <= s.end+1)) continue;
    if (customRoadEdge(frame, side) || inOpenJunction(east, south)
      || roadFixtureBlocked(group, east, south, 1.05 / SCALE)
      || lampInsideRestoredBuilding(x, z)) continue;
    const y = getGroundY(x, z);
    const lamp = new THREE.Group();
    lamp.name = 'campus-streetlamp';
    lamp.position.set(x, y, z);
    lamp.rotation.y = Math.atan2(-frame.nx * side, -frame.nz * side);
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(0, 1.68, 0);
    pole.castShadow = true;
    const arm = new THREE.Mesh(armGeo, armMat);
    arm.position.set(0.42, 3.28, 0);
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.set(0.82, 3.2, 0);
    lamp.add(pole, arm, head);
    group.add(lamp);
  }
}

function drawNamedAvenue(group, buffers, getGroundY, points, half, overlayLift) {
  const frames = framesFromSurvey(smoothResample(points, NAMED_STEP_M));
  const runs = clearRoadRuns(frames, half, true, (a, b, e, s) =>
    inSportsField(a.e, a.s) || inSportsField(b.e, b.s) || inSportsField(e, s)
  );
  for (const run of runs) {
    buildRoad(buffers, run, getGroundY, {
      half,
      sidewalk: true,
      markings: true,
      deckLift: overlayLift || 0,
      hillside: true,
    });
    addRoadLamps(group, run, getGroundY, half + 1.85);
  }
}

function addNamedAvenues(group, buffers, getGroundY) {
  // Tai Po Road, University Avenue and Chung Chi Road approaches stay with
  // campus-highways.js. Campus carriageways now follow the OSM packet.
}

function emitPlazaGrid(buf, getGroundY, east0, east1, south0, south1, step) {
  for (let south = south0; south < south1; south += step) {
    for (let east = east0; east < east1; east += step) {
      const e1 = Math.min(east1, east + step);
      const s1 = Math.min(south1, south + step);
      const ce = (east + e1) * 0.5;
      const cs = (south + s1) * 0.5;
      if (inRoadKeepClear(ce, cs, Math.max(e1 - east, s1 - south) * 0.5)) continue;
      const corners = [
        surveyToScene(east, south),
        surveyToScene(e1, south),
        surveyToScene(e1, s1),
        surveyToScene(east, s1),
      ];
      const ids = corners.map((p, i) => {
        const y = plazaY(getGroundY, p[0], p[1]);
        return buf.vert(p[0], y, p[1], i % 2, i > 1 ? 1 : 0);
      });
      buf.quad(ids[0], ids[1], ids[2], ids[3]);
    }
  }
}

function emitSurveyRect(buf, getGroundY, east, south, halfE, halfS, yLift, yaw = 0) {
  const [cx, cz] = surveyToScene(east, south);
  const y = plazaY(getGroundY, cx, cz) + yLift;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const corners = [
    [-halfE, -halfS], [halfE, -halfS], [halfE, halfS], [-halfE, halfS],
  ].map(([dx, dz]) => [cx + dx * c - dz * s, cz + dx * s + dz * c]);
  const ids = corners.map((p, i) => buf.vert(p[0], y, p[1], i % 2, i > 1 ? 1 : 0));
  buf.quad(ids[0], ids[1], ids[2], ids[3]);
}

// Continue as far as the hotel fork. The Hyatt landmark supplies the
// rising drive, the elevated turning heads and the lower service portal.
const INTERCHANGE_SPINE = [
  ...STATION_TERMINUS_NORTH.slice(0, 11),
  [707.0, 2489.0], [705.3, 2499.0], [701.0, 2515.1],
  [700.3, 2520.5], [695.1, 2519.7], [693.2, 2521.7], [690.7, 2527.8],
];
const INTERCHANGE_EAST_ARM = [
  // Return along the south side of the service yard (way 185266995).
  [707, 2489], [712.1, 2489.9], [721.8, 2492.3], [735.5, 2495.9],
  [739.1, 2497.3], [740.3, 2500.8], [738.4, 2523.5], [736.2, 2527],
  [731.2, 2528.7], [719.8, 2527.4], [710.8, 2525], [704.9, 2523.5], [699.85, 2520.5],
];
const INTERCHANGE_JUNCTIONS = [INTERCHANGE_EAST_ARM.at(-1), [707.0, 2489.0]];

function drawChakRoad(group, buffers, getGroundY, points, half = 2.55, service = false) {
  const spacing = service ? 1.2 : 3.0;
  // Start the service spur at the apron edge beside the eastern crossing.
  // The old bus return ran under the yellow box and its asphalt depth bias
  // showed through the concrete when tilted. Keep the full survey line
  // for fixture clearance, and draw only the exposed end of the road.
  const centre = points === INTERCHANGE_SPINE ? points.slice(11)
    : points === INTERCHANGE_EAST_ARM ? [[704.25, 2488.1], ...points] : points;
  const frames = framesFromSurvey(smoothResample(centre, spacing));
  const sidewalk = !service;
  const runs = clearRoadRuns(frames, half, sidewalk, (a, b, e, s) => {
    // Include the whole asphalt band and the intervening edge, not only its
    // sampled centre. The static zones also cover landmark-only buildings.
    const reach = half / SCALE + 0.4 + Math.hypot(b.e - a.e, b.s - a.s) * 0.5;
    return buffers.inBuilding(e, s, reach);
  });
  for (const run of runs) {
    buildRoad(buffers, run, getGroundY, {
      half,
      sidewalk,
      markings: !service,
      deckLift: 0.045,
      apron: points === INTERCHANGE_SPINE || points === INTERCHANGE_EAST_ARM,
      junctions: service ? INTERCHANGE_JUNCTIONS : null,
    });
    if (!service || points === INTERCHANGE_SPINE) {
      addRoadLamps(group, run, getGroundY, half + (service ? 0.75 : 1.7));
    }
  }
  return runs;
}

function addStreetTree(group, getGroundY, east, south, scale = 1, palm = false) {
  const [x, z] = surveyToScene(east, south);
  const y = getGroundY(x, z);
  const tree = new THREE.Group();
  tree.name = palm ? 'chak-cheung-palm' : 'chak-cheung-tree';
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(palm ? 0.09 * scale : 0.11 * scale, palm ? 0.13 * scale : 0.16 * scale, (palm ? 3.4 : 1.8) * scale, 7),
    new THREE.MeshStandardMaterial({ color: palm ? 0x8a6a42 : 0x5a3c28, roughness: 0.9 })
  );
  trunk.position.y = (palm ? 1.7 : 0.9) * scale;
  trunk.castShadow = true;
  tree.add(trunk);
  if (palm) {
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.28 * scale, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0x3d6a32, roughness: 0.86 })
    );
    crown.position.y = 3.45 * scale;
    tree.add(crown);
    for (let i = 0; i < 7; i++) {
      const frond = new THREE.Mesh(
        new THREE.ConeGeometry(0.22 * scale, 1.7 * scale, 5),
        new THREE.MeshStandardMaterial({ color: i % 2 ? 0x2f6a34 : 0x3f7d3c, roughness: 0.84 })
      );
      const a = (i / 7) * Math.PI * 2;
      frond.position.set(Math.cos(a) * 0.55 * scale, 3.35 * scale, Math.sin(a) * 0.55 * scale);
      frond.rotation.z = Math.cos(a) * 0.9;
      frond.rotation.x = Math.sin(a) * 0.9;
      tree.add(frond);
    }
  } else {
    const leaf = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.15 * scale, 0),
      new THREE.MeshStandardMaterial({ color: scale > 1.05 ? 0x2f5c2c : 0x3d7340, roughness: 0.88 })
    );
    leaf.position.y = 2.35 * scale;
    leaf.scale.set(1.05, 0.86, 1.05);
    leaf.castShadow = true;
    tree.add(leaf);
  }
  tree.position.set(x, y, z);
  group.add(tree);
}

function addPlanterIsland(group, buffers, getGroundY, east, south, hl, hw, yaw = 0) {
  emitSurveyRect(buffers.verge, getGroundY, east, south, hl, hw, 0.07, yaw);
  emitSurveyRect(buffers.curb, getGroundY, east, south, hl + 0.18, hw + 0.18, 0.04, yaw);
  addStreetTree(group, getGroundY, east, south, 0.92, false);
}

// Exit B is bounded by the station canopy, the medical centre and the
// covered walk to CYT. In scene coordinates the surveyed Chak Cheung
// centreline ends at (-9.405, -12.865). Flare to the two terminal arms
// around a pedestrian refuge, with the kerb dropped across both lanes.
function addStationFrontage(buffers) {
  // z, station edge, west and east edges of refuge, hospital edge.
  const rows = [
    [-13.48, -11.12, -9.24, -9.24, -7.36],
    [-12.35, -11.62, -9.51, -9.51, -7.28],
    [-10.8, -12.16, -9.49, -9.49, -6.84],
    [-9.5, -12.58, -9.56, -9.22, -6.33],
    [-8, -13.0, -9.77, -8.74, -5.78],
    [-6.6, -13.28, -10.04, -8.12, -5.22],
    [-6.15, -13.28, -10.12, -7.9, -5.01],
    [-3.85, -13.28, -10.43, -6.8, -3.83],
    [-3.4, -13.28, -10.46, -6.55, -3.58],
    [-1.1, -13.28, -10.38, -5.26, -2.07],
    [0.55, -13.04, -10.02, -4.42, -0.77],
    [1.6, -12.72, -9.49, -4.04, -0.08],
  ];
  const grade = z => .11 + .043 * Math.max(0, Math.min(1, (z + 13) / 14));
  const lip = z => grade(z) + (z >= -6.15 && z <= -3.85 ? .008 : .073);
  function band(buf, points, left, right, low, high = low) {
    let last;
    for (const row of points) {
      const z = row[0];
      const a = buf.vert(left(row), low(z), z, 0, z * .18);
      const b = buf.vert(right(row), high(z), z, 1, z * .18);
      if (last) buf.quad(last[0], a, b, last[1]);
      last = [a, b];
    }
  }
  const west = [...rows, [3.4,-12.92,-9.07], [5.36,-13.2,-9.26], [7.65,-12.04,-10.36]];
  const east = [...rows, [2.73,0,0,-3.28,.68]];
  band(buffers.asphalt, west, r => r[1], r => r[2], grade);
  band(buffers.asphalt, east, r => r[3], r => r[4], grade);
  // End the pavement on the surveyed upper nosing line, clear of the lower concourse.
  band(buffers.walk, rows, r => exitBEdge(r[0]), r => r[1]-.16, () => .172, lip);
  band(buffers.curb, rows, r => r[1]-.16, r => r[1], lip, grade);
  band(buffers.curb, rows, r => r[4], r => r[4]+.16, grade, lip);
  // Fan the hospital-side landing down to the existing concrete floor.
  band(buffers.walk, rows, r => r[4]+.16, r => r[4]+2.1, lip, () => .005);
  const median = rows.slice(2);
  const inset = r => Math.min(.14, (r[3]-r[2])/2);
  band(buffers.curb, median, r => r[2], r => r[2]+inset(r), grade, lip);
  band(buffers.walk, median, r => r[2]+inset(r), r => r[3]-inset(r), lip);
  band(buffers.curb, median, r => r[3]-inset(r), r => r[3], lip, grade);
  // Paint stops at the crossing. Keep each bar on its own graded lane.
  const paint = z => grade(z)+.014;
  for (const k of [1,3]) {
    for (let i=0; i<6; i++) {
      const f = (i+.5)/6;
      const x = r => lerp(r[k], r[k+1], f);
      band(buffers.white, rows.slice(6,8), r => x(r)-.116, r => x(r)+.116, paint);
    }
    for (const offset of [.19,.35]) {
      const x = r => k === 1 ? r[1]+offset : r[4]-offset;
      for (const run of [rows.slice(0,6),rows.slice(8,11)]) {
        band(buffers.yellow, run, r => x(r)-.035, r => x(r)+.035, paint);
      }
    }
  }
}

function addStationInterchange(group, buffers, getGroundY) {
  // Ground follows the paved terminus, service roads and planted edges.
  const lawnBeds = [
    [538, 2495, 2.8, 1.8, 0.2],
    [588, 2588, 8.2, 5.0, -0.15],
    [624, 2624, 7.6, 4.4, 0.1],
    [668, 2678, 8.0, 4.8, 0.18],
    [724, 2688, 7.2, 4.2, -0.12],
    [776, 2608, 6.8, 4.0, 0.22],
    [792, 2368, 6.4, 3.8, 0.08],
  ];
  for (const [east, south, hl, hw, yaw] of lawnBeds) {
    emitSurveyRect(buffers.verge, getGroundY, east, south, hl, hw, 0.03, yaw);
  }

  // The paved terminus already supplies the bus manoeuvring surface. Do not
  // stack independent marked roads on each individual bay or return loop.
  drawChakRoad(group, buffers, getGroundY, INTERCHANGE_SPINE, 2.05, true);
  drawChakRoad(group, buffers, getGroundY, INTERCHANGE_EAST_ARM, 1.75, true);

  const medianPts = [
    [628, 2462, 2.8, 1.15, 0.2],
    [704, 2486, 3.6, 1.25, 0.16],
    [742, 2500, 3.8, 1.3, 0.14],
    [652, 2448, 2.4, 1.5, 0.1],
    [598, 2468, 2.5, 1.2, 0.3],
    [618, 2504, 3.4, 1.4, 0.12],
    [654, 2518, 3.6, 1.35, -0.08],
    [712, 2462, 3.1, 1.25, 0.22],
    [758, 2564, 3.0, 1.2, 0.3],
    [584, 2528, 2.8, 1.3, 0.1],
    [776, 2442, 3.2, 1.25, -0.16],
  ];
  const serviceLines = [INTERCHANGE_SPINE, INTERCHANGE_EAST_ARM];
  for (const [east, south, hl, hw, yaw] of medianPts) {
    const reach = Math.hypot(hl + 0.18, hw + 0.18) / SCALE;
    if (roadFixtureBlocked(group, east, south, reach)
      || nearSurveyRoads(east, south, serviceLines, reach + 4.0)) continue;
    addPlanterIsland(group, buffers, getGroundY, east, south, hl, hw, yaw);
  }

  // Boarding canopies are placed with their lanes in the walkthrough.
  addShelter(group, getGroundY, 732, 2485, -0.24, 'hyatt-chak-cheung-stop');

  const trees = [
    [618, 2492, 1.0, false], [646, 2504, 1.05, true], [678, 2518, 0.98, false],
    [770, 2520, 1.12, true],
    [784, 2488, 0.95, false], [792, 2448, 1.04, true], [786, 2408, 0.96, false],
    [760, 2388, 1.02, false], [724, 2468, 0.9, true], [688, 2456, 1.0, false],
    [650, 2438, 0.94, true], [572, 2460, 1.06, false], [556, 2428, 0.98, true],
    [548, 2508, 1.1, false], [572, 2564, 1.02, true], [604, 2628, 0.96, false],
    [640, 2668, 1.08, true], [688, 2684, 1.0, false], [736, 2668, 1.05, true],
    [772, 2624, 0.94, false], [798, 2572, 1.1, true], [804, 2516, 1.0, false],
    [808, 2460, 1.06, true], [800, 2396, 0.98, false], [630, 2538, 0.92, true],
    [664, 2568, 1.0, false], [700, 2608, 1.04, true], [742, 2628, 0.96, false],
    [622, 2496, 1.12, true], [650, 2498, 1.08, false], [608, 2516, 1.04, true],
    [658, 2526, 1.0, false], [694, 2428, 1.06, true], [718, 2422, 0.98, false],
    [768, 2596, 1.02, false], [676, 2618, 1.08, true],
    [590, 2544, 1.0, false], [812, 2480, 1.12, true], [816, 2588, 1.04, false],
  ];
  for (const [east, south, sc, palm] of trees) {
    if (inBuildingPad(east, south) || inRoadKeepClear(east, south, 1.5)
      || nearSurveyRoads(east, south, serviceLines, 4.5)) continue;
    // The original roadside trees ran straight through the deck of
    // the Ma Liu Shui fork. Plant the hotel side along its curve below.
    if (east>760 && south>=2380 && south<=2708) continue;
    addStreetTree(group, getGroundY, east, south, sc, palm);
  }

  // Soft green buffer between Chak Cheung Street and Tolo Highway's western shoulder.
  const bufferFrames = framesFromSurvey(smoothResample(TOLO_WEST_BUFFER, 6));
  if (bufferFrames.length >= 2) {
    const vergeY = (f) => lawnY(getGroundY, f.x, f.z) + 0.02;
    emitStrip(buffers.lawn, bufferFrames, -7.4, 5.2, vergeY, vergeY, 0, 1);
    emitStrip(buffers.verge, bufferFrames, -4.2, -1.4, (f) => vergeY(f) + 0.03, (f) => vergeY(f) + 0.03, 0, 1);
  }
  // Keep the denser belt of trees west of the viaduct. The hotel
  // landmark fills the gap beside the driveway and the south garden.
  for (const [e,s] of [[777,2404],[784,2418],[783,2429],[780,2442],[779,2456],
    [777,2467],[771,2478],[770,2490],[764,2506],[763,2522],[762,2533],
    [747,2677],[744,2689],[741,2700],[739,2711]]) {
    addStreetTree(group, getGroundY, e, s, 1.2, false);
  }
}

// Preserve junction samples where roads share a grade. On the hillside,
// also sample the rendered terrain at the edges of each road section.
const GRADED_JUNCTIONS = new Set([
  ...COURT_DRIVES,
  ...SILICON_ROADS,
  ...YAU_KING_LANES, ...POK_YIN_ARCS,
  ...POK_YIN_LANES,
  ...VILLAGE_BEND, VILLAGE_LINK, CHEUNG_TAI,
  HALL_FOUR_ENTRY.id, HALL_FOUR_LOOP, ...FUNG_KING_HEY_LANES,
  ...SHORE_DRIVES, ...PARK_SPINE, PARK_CROSSING, ...BIOTECHNOLOGY_ROADS, VILLAGE_PATH,
  ...POSTGRADUATE_ROADS, ...CHAK_SOUTH, ...BIOMEDICAL_ROADS, ...SHAW_ROADS, RESIDENCE_LANE_ONE,
  ...UNITED_ARMS, ...SCIENCE_LANES, ...ADMIN_LANES, ...MAIN_GATE_ROADS, ...LIBRARY_ROADS,
  ...CENTRAL_CLIMB, ...AVENUE_FORK, STATION_ROAD, ...MEDICAL_STREETS, PIER_ACCESS, ...PARK_AVENUES,
  ...FO_YIN_PAIR, ...CHONG_SAN, UNITED_ROAD, UNITED_CRESCENT, RESIDENCE_THREE, RESIDENCE_MAIN,
  RESIDENCE_APPROACH, ...RESIDENCE_LANES, ...CHU_CIRCUIT, ...BRIDGE_ACCESS, ...EAST_CIRCUIT_ROADS,
  ...CLINIC_ROAD, ...NEW_ASIA_TURNS, ...AVENUE_BRANCHES, ...POND_ACCESS,
]);
const PRESERVE_ROAD_KNOTS = new Set([
  ...LAI_PING_LANES, ...LAI_PING_RING, '1365978928',
  ...GRADED_JUNCTIONS, '41384949', ...CHAK_UPPER_CIRCLE,
]);
// Only these roads share the junction taper and maximum grade. Apply
// terrain clearance to every strip, including steep peripheral drives.
const MATCHED_ROAD_GRADES = new Set([
  ...ESTATE_DRIVES.keys(),
  ...GRADED_JUNCTIONS, MEDICAL_DRIVE, RESIDENCE_WEST_DRIVE, RESIDENCE_LANE_TWO, CHUNG_CHI_SLIP,
  ...TAI_PO_LANES, ...VILLAGE_FORKS, WEST_VILLAGE, VILLAGE_RETURN.id, HIGH_VIEW, HIGH_VIEW_GATE,
  HIGH_VIEW_CIRCLE, NO_1_BRIDGE, ...RESEARCH_DRIVES, ...YAT_LANES, YAT_SPINE, ...SUI_LANES, SUI_LOWER,
  ...CHAK_SPANS, '41384823', '41384810', ...MEDICAL_CIRCLE, ...PIER_PAIR, PIER_SLIP, WEST_ARCADE,
  ...PARK_SERVICE, ...FO_YIN_LINKS, ...PARK_APPROACH, ...PARK_NORTH_PAIR, ...INNOCELL_ACCESS,
  CHAPEL_ROAD, CHUNG_CHI_SERVICE, ...CHUNG_CHI_MAIN, MORNINGSIDE_DRIVE, ...POND_WEST, STATION_WEST,
  ...INNOPORT_LANES,
]);
const CONTINUOUS_SKIRTS = new Set([
  STATION_ROAD, ...SILICON_ROADS, '157658087', '1361374672', '214589614',
  ...YAU_KING_LANES, ...POK_YIN_ARCS, '721592474', '721592482', CHEUNG_TAI, VILLAGE_LINK,
  ...POK_YIN_LANES,
  ...LAI_PING_LANES, ...LAI_PING_RING, '1365978928',
  ...VILLAGE_BEND,
  VILLAGE_PATH, WEST_CIRCUIT, SHAW_LANE, RESIDENCE_LANE_ONE, RESIDENCE_LANE_TWO, ...LIBRARY_ROADS,
  '41384949', '41384950', UNITED_ROAD, UNITED_CRESCENT, RESIDENCE_THREE, RESIDENCE_MAIN,
  ...RESIDENCE_LANES,
]);

// Segments missing or joined to a different way in the bundled road packet.
const ADDITIONAL_ROADS = [
  CHENG_COURT, HALL_COURT, RESIDENCE_COURT,
  YAU_KING_OUT,
  POK_YIN_OUT,
  ...LAI_PING_LINKS,
  ...INNOPORT_YARD, ESTATES_DRIVE, WEST_LOADING, WEST_FRONT, ...PARK_RAMP_ARMS, ...FO_YIN_NORTH,
  CHONG_WESTBOUND, CHONG_ACCESS, SUI_SLIP, YAT_EXIT, RESEARCH_LOOP, VILLAGE_RETURN, VILLAGE_SPUR,
  TAI_PO_RETURN, AVENUE_IN, MAIN_GATE_OUT, MAIN_GATE_RAMP, POOL_ENTRY, UNITED_OUT, RESIDENCE_OUT,
  CENTRAL_INNER, SHAW_RETURN, BIOMEDICAL_APPROACH, SUI_SHARED, BIOTECHNOLOGY_APPROACH, MARINE_ENTRY,
  HALL_FOUR_ENTRY,
];

/**
 * Build the campus road network.
 * @param {typeof THREE} THREE
 * @param {{ campusData: object, routesData?: object, getGroundY: Function, getTerrainY?: Function }} options
 */
export function createCampusRoads(...args) {
  return finishSteps(createCampusRoadsSteps(...args));
}

export function* createCampusRoadsSteps(THREE, options) {
  const { campusData, routesData, osmRoads, osmOverlay, extraClearance } = options;
  const podiumY = scienceParkPodiumY(options.getGroundY);
  const getGroundY = (x, z) => {
    const y = options.getGroundY(x, z);
    const [east, south] = sceneToSurvey(x, z);
    if (inScienceParkFootprint(east, south, 2)) return Math.max(y, podiumY + SCIENCE_PARK_SURFACE_LIFT);
    return y;
  };
  const group = new THREE.Group();
  group.name = 'cuhk-campus-roads';
  // Campus OSM footprints alone are not enough: hand-built landmarks (Hyatt,
  // CUHKMC, Science Park sites, harbour roofs) replace those footprints via
  // exclusions, so roads must also clear the landmark rings or asphalt redraws
  // through the building. extraClearance is surveyed rings from explore.js.
  // Offset OSM copies can clip a lane even after their meshes are hidden.
  // Only retire them when the corresponding survey is in this clearance set.
  const replaced = new Set((extraClearance || []).flatMap((item) => item.replaces || []));
  // The active Leung Fung Yee survey supersedes the extended campus
  // outline which spans the bend west of Kunkle.
  if (extraClearance?.some((r) => r.id === 'cuhk-leung-fung-yee-building')) replaced.add(402);
  // Use the two hostel models and their survey rings in place of
  // the offset outlines that close the drive beside the turning head.
  if (extraClearance?.some((r) => r.id === 'daisy-li-hall')) replaced.add(269);
  if (extraClearance?.some((r) => r.id === 'grace-tien-hall')) {
    replaced.add(231);
    replaced.add(271);
  }
  // The alternate Humanities outline extends into the north-west
  // corner of the loop. Its survey and the custom wall remain active.
  if (extraClearance?.some((r) => r.id === 'humanities-building')) replaced.add(266);
  const clearanceBuildings = [
    ...(campusData.buildings || []).filter((_, i) => !replaced.has(i) && !isParkingRoof(i)),
    ...((extraClearance || []).map((ring) => (Array.isArray(ring) ? { r: ring } : ring))),
  ];
  const inBuilding = makeBuildingClearance(clearanceBuildings);
  // OSM 750993065 is a level-one driveway. Keep the tower envelope
  // active here and the whole podium active for all ground-level traffic.
  const onMedicalDeck = makeBuildingClearance(clearanceBuildings.filter(
    (b) => b.id !== 'cuhk-medical-centre' || b.r.length === 4,
  ));
  // Only the private service drive uses the covered passage. Keep
  // the full upper envelope for other streets, trees and fixtures.
  const overhead = new Set([SILICON_PODIUM, ...GREENWOOD_TOWERS].map((i) => campusData.buildings?.[i]));
  const underSiliconLane = makeBuildingClearance([
    ...clearanceBuildings.filter((b) => !overhead.has(b)),
    ...SILICON_BASE.map((r) => ({ r })),
  ]);
  ROAD_FIXTURES.set(group, { inBuilding, canopies: [] });

  const asphalt = campusAsphalt(THREE);
  const walkTex = makeWalkTexture();
  const graniteTex = makeGraniteTexture();
  const grassTex = makeGrassTexture();
  const lawnTex = makeLawnTexture();
  const warmGraniteTex = makeWarmGraniteTexture();
  const ballastTex = makeBallastTexture();
  const mats = {
    asphalt,
    walk: new THREE.MeshStandardMaterial({ map: walkTex, color: 0xd8dbdd, roughness: 0.86, side: THREE.DoubleSide }),
    curb: new THREE.MeshStandardMaterial({ color: 0xcfc6b6, roughness: 0.78, side: THREE.DoubleSide }),
    skirt: new THREE.MeshStandardMaterial({ color: 0xb7b1a6, roughness: 0.94, side: THREE.DoubleSide }),
    retain: new THREE.MeshStandardMaterial({
      map: graniteTex,
      color: 0x9c9488,
      roughness: 0.92,
      side: THREE.DoubleSide,
    }),
    verge: new THREE.MeshStandardMaterial({ map: grassTex, color: 0x6aa34c, roughness: 0.95, side: THREE.DoubleSide }),
    lawn: new THREE.MeshStandardMaterial({
      map: lawnTex,
      color: 0x6aaa4e,
      roughness: 0.94,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    granite: new THREE.MeshStandardMaterial({
      map: graniteTex,
      color: 0xd5d8da,
      roughness: 0.78,
      side: THREE.DoubleSide,
      polygonOffset: true,
      // Keep the backing tiles behind the short-stay bays. A full
      // slope offset pulls the plaza through asphalt at oblique angles.
      polygonOffsetFactor: 0,
      polygonOffsetUnits: -1,
    }),
    warmGranite: new THREE.MeshStandardMaterial({
      map: warmGraniteTex,
      color: 0xd8c4a4,
      roughness: 0.8,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    white: new THREE.MeshStandardMaterial({ color: 0xf7f8f6, roughness: 0.42, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xe0b423, roughness: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    ballast: new THREE.MeshStandardMaterial({ map: ballastTex, color: 0x9a9184, roughness: 0.95 }),
    rail: new THREE.MeshStandardMaterial({ color: 0x5c656c, roughness: 0.35, metalness: 0.55 }),
    highway: new THREE.MeshStandardMaterial({
      map: asphalt.map,
      color: 0xffffff,
      roughness: 0.86,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  };

  const buffers = {
    inBuilding,
    nearWalk: roadProximity(options.hillsideWalks || []),
    shelters: new MeshBuf(),
    columns: [],
    asphalt: new MeshBuf(),
    walk: new MeshBuf(),
    stopPaving: new MeshBuf(),
    avenueRails: [], museumEdges: [],
    curb: new MeshBuf(),
    skirt: new MeshBuf(),
    retain: new MeshBuf(),
    white: new MeshBuf(),
    yellow: new MeshBuf(),
    highway: new MeshBuf(),
    ballast: new MeshBuf(),
    rail: new MeshBuf(),
    // fitFootpaths samples the terrain before rounding coordinates for WebGL.
    path: new MeshBuf(Float64Array),
    verge: new MeshBuf(),
    island: new MeshBuf(),
    lawn: new MeshBuf(),
    granite: new MeshBuf(),
    warm: new MeshBuf(),
  };

  // Start the shared road buffers at the station. The early view takes a
  // snapshot before the rest of the campus is appended to these same buffers.
  emitPrecinctGround(buffers, getGroundY);
  addStationFrontage(buffers);
  yield buffers;

  const osmList = [...(osmRoads?.roads || [])];
  for (const road of ADDITIONAL_ROADS) {
    if (!osmList.some((r) => String(r.id) === road.id)) osmList.push({ ...road, highway: 'service' });
  }
  const rawRoads = [];
  const bendSteps = new Map();
  const roadIds = [];
  const roadHalves = [];
  const roadMargins = [];
  for (const road of osmList) {
    yield;
    // Remove the isolated north-lake spur before junction collection as well
    // as rendering. Keep the neighbouring surveyed access road unless clipped.
    const id = String(road.id ?? road.osmId ?? road.osm_id ?? '').replace(/^way\//, '');
    if (id === '201907985') continue;
    const line = dedupe(road.points || []);
    if (line.length < 2 || pathLength(line) < 6) continue;
    const kind = String(road.highway ?? road.tags?.highway ?? road.kind ?? road.type ?? '').toLowerCase();
    if (ESTATE_DRIVES.has(id)) bendSteps.set(rawRoads.length, .5);
    if (id === PARKING_DRIVE) {
      // Split the OSM service way at the two edges of the paved apron.
      bendSteps.set(rawRoads.length, .65);
      bendSteps.set(rawRoads.length + 1, .65);
      roadIds.push(PARKING_GATE, PARKING_DRIVE);
      rawRoads.push([line.at(-1), parkingSurvey(0, -5)],
        [line[0], line[1], parkingSurvey(-31, 4.3), parkingSurvey(-26.5, 3.25)]);
      roadHalves.push(1.85, 1.85);
      roadMargins.push(.8, .8);
      continue;
    }
    if (id === CHUNG_CHI_HOSTELS) {
      // This is a separate driveway above the lower bend, connected
      // to it at the northern end, not across the steep embankment.
      roadIds.push(YING_DRIVE);
      rawRoads.push(hostelDrive.map(([e,s])=>[e,s]));
      roadHalves.push(1.71*SCALE);
      roadMargins.push(.13);
    }
    if (VILLAGE_BEND.has(id) || id === VILLAGE_LINK) bendSteps.set(rawRoads.length, 0.55);
    if (LAI_PING_LANES.has(id) || LAI_PING_RING.has(id) || id === '1365978928') bendSteps.set(rawRoads.length, 0.55);
    if (POK_YIN_LANES.has(id)) bendSteps.set(rawRoads.length, 0.55);
    if (YAU_KING_LANES.has(id) || POK_YIN_ARCS.has(id)) bendSteps.set(rawRoads.length, 0.55);
    if (SILICON_ROADS.has(id)) bendSteps.set(rawRoads.length, 0.55);
    if (SHAW_ROADS.has(id)) bendSteps.set(rawRoads.length, 0.62);
    if (UNITED_ARMS.has(id)) bendSteps.set(rawRoads.length, 0.57);
    if (id === NEW_ASIA_ROAD || id === CENTRAL_AVENUE_EAST) bendSteps.set(rawRoads.length, 0.8);
    if (MAIN_GATE_ROADS.has(id) || LIBRARY_ROADS.has(id) || id === CENTRAL_AVENUE_NORTH || id === ART_MUSEUM_DRIVE) bendSteps.set(rawRoads.length, 0.65);
    if (POSTGRADUATE_ROADS.has(id)) bendSteps.set(rawRoads.length, 0.59);
    if (BIOMEDICAL_ROADS.has(id)) bendSteps.set(rawRoads.length, 0.55);
    if (id === LIBRARY_RETURN || ADMIN_LANES.has(id)) bendSteps.set(rawRoads.length, 0.64);
    if (id === LEUNG_KAU_KUI_LOOP || id === FUNG_KING_HEY_SPUR) bendSteps.set(rawRoads.length, 0.52);
    if (id === FUNG_KING_HEY_DRIVE || id === '230238512') bendSteps.set(rawRoads.length, 0.55);
    if (id === CHUNG_CHI_SLIP || TAI_PO_LANES.has(id)) bendSteps.set(rawRoads.length, 0.5);
    if (id === WEST_VILLAGE || id === VILLAGE_RETURN.id || VILLAGE_FORKS.has(id)) bendSteps.set(rawRoads.length, 0.48);
    if (id === HIGH_VIEW || id === HIGH_VIEW_GATE || id === HIGH_VIEW_CIRCLE) bendSteps.set(rawRoads.length, 0.58);
    if (id === NO_1_BRIDGE || RESEARCH_DRIVES.has(id)) {
      // Leave at least 25 cm between the final approach sample and
      // its abutment so deduplication preserves the shared endpoint.
      bendSteps.set(rawRoads.length, id === '41384949' ? 0.68 : 0.48);
    }
    if (YAT_LANES.has(id) || id === YAT_SPINE) bendSteps.set(rawRoads.length, 0.65);
    if (SUI_LANES.has(id) || id === SUI_LOWER || CHAK_SOUTH.has(id)) {
      bendSteps.set(rawRoads.length, 0.85);
    }
    if (BIOTECHNOLOGY_ROADS.has(id)) bendSteps.set(rawRoads.length, 0.46);
    if (SCIENCE_PARK_PAIR.has(id) || id === BIOTECHNOLOGY_SOUTH) bendSteps.set(rawRoads.length, 1.35);
    if (CHAK_SPANS.has(id) || id === '41384810' || MEDICAL_CIRCLE.has(id) || id === MEDICAL_DRIVE || MEDICAL_STREETS.has(id)) bendSteps.set(rawRoads.length, 0.64);
    if (id === PIER_SLIP || id === PIER_ACCESS) bendSteps.set(rawRoads.length, 0.7);
    if (id === WEST_ARCADE || PARK_AVENUES.has(id) || PARK_SERVICE.has(id)) bendSteps.set(rawRoads.length, 0.6);
    if (FO_YIN_LINKS.has(id) || FO_YIN_PAIR.has(id) || PARK_APPROACH.has(id) || PARK_NORTH_PAIR.has(id)) bendSteps.set(rawRoads.length, 0.66);
    if (INNOCELL_ACCESS.has(id) || id === UNITED_ROAD || id === UNITED_CRESCENT || id === RESIDENCE_THREE || id === RESIDENCE_MAIN || id === RESIDENCE_APPROACH || RESIDENCE_LANES.has(id)) bendSteps.set(rawRoads.length, 0.52);
    if (CHU_CIRCUIT.has(id) || BRIDGE_ACCESS.has(id) || EAST_CIRCUIT_ROADS.has(id) || CLINIC_ROAD.has(id) || NEW_ASIA_TURNS.has(id) || id === MORNINGSIDE_DRIVE || AVENUE_BRANCHES.has(id) || id === CHAPEL_ROAD) bendSteps.set(rawRoads.length, 0.8);
    if (id === CHUNG_CHI_SERVICE || CHUNG_CHI_MAIN.has(id)) bendSteps.set(rawRoads.length, 0.9);
    if (POND_ACCESS.has(id) || POND_WEST.has(id)) bendSteps.set(rawRoads.length, 1.0);
    if (id === STATION_WEST || INNOPORT_LANES.has(id)) bendSteps.set(rawRoads.length, 0.5);
    if (id === STATION_ROAD || STATION_CIRCLES.has(id) || id === STATION_RETURN) {
      bendSteps.set(rawRoads.length, 0.85);
    }
    if (AVENUE_FORK.has(id)) bendSteps.set(rawRoads.length, 0.6);
    if (id === BETHLEHEM_DRIVE) bendSteps.set(rawRoads.length, 0.66);
    if (id === VILLAGE_PATH || COURT_DRIVES.has(id)) bendSteps.set(rawRoads.length, 0.7);
    if (id === RESIDENCE_WEST_DRIVE || id === HALL_FOUR_LOOP || id === RESIDENCE_LANE_ONE || id === RESIDENCE_LANE_TWO) bendSteps.set(rawRoads.length, 0.55);
    if (EAST_SERVICE.has(id)) bendSteps.set(rawRoads.length, 0.55);
    if (SHORE_DRIVES.has(id)) bendSteps.set(rawRoads.length, 0.48);
    const narrowBend = id === ENGINEERING_SERVICE || id === SCIENCE_SERVICE || id === EAST_BLOCK_DRIVE;
    if (narrowBend || id === '1424818903') bendSteps.set(rawRoads.length, id === SCIENCE_SERVICE ? 0.34 : 0.58);
    roadIds.push(id);
    rawRoads.push(fitCampusRoad(id, line));
    const single = SILICON_ROADS.has(id) || COURT_DRIVES.has(id)
      || YAU_KING_LANES.has(id)
      || POK_YIN_LANES.has(id)
      || (LAI_PING_LANES.has(id) && !LAI_PING_TURNS.has(id))
      || VILLAGE_BEND.has(id)
      || id === MEDICAL_DRIVE || id === PIER_SLIP || id === WEST_ARCADE || PARK_SERVICE.has(id) || id === '962850266' || id === '1481293106' || id === '1213043953' || id === '138220803'
      || id === '936110793' || id === '135787437' || id === '135787429' || RESIDENCE_LANES.has(id) || id === CHU_DRIVE || id === STORES_LANE || id === ESTATES_DRIVE.id || id === CHENG_MING_SPUR || id === '970266664'
      || id === MORNINGSIDE_DRIVE || id === MOORE_DRIVE || id === POMMERENKE_BRIDGE || id === CHUNG_CHI_SERVICE || id === HO_TIM_FORK || id === HO_TIM_LINK
      || id === STATION_WEST || INNOPORT_LANES.has(id)
      || id === STATION_RETURN || id === HALL_FOUR_LOOP || id === HALL_FOUR_ENTRY.id
      || id === SHAW_HOSTEL_ACCESS || id === VILLAGE_PATH
      || id === CHUNG_CHI_HOSTELS || CHAK_ARMS.has(id) || SUI_LANES.has(id) || YAT_LANES.has(id)
      || id === HIGH_VIEW_GATE || id === HIGH_VIEW_CIRCLE || VILLAGE_FORKS.has(id) || TAI_PO_LANES.has(id)
      || id === CHUNG_CHI_SLIP
      || RESEARCH_DRIVES.has(id) || id === WATER_SPORTS_ACCESS || id === WATER_SPORTS_SOUTH
      || id === MARINE_EXIT || id === MARINE_ENTRY.id || EAST_SERVICE.has(id) || narrowBend;
    // Two 3.35 m lanes on Chung Chi Road, two 3.65 m lanes per direction in Science Park.
    const width = LAI_PING_RING.has(id) ? 5.65 * SCALE
      : LAI_PING_TURNS.has(id) ? LAI_PING_ARM_HALF
      : POK_YIN_ARCS.has(id) ? 5.6 * SCALE
      : id === '1365978928' ? 3.15 * SCALE
      : id === FUNG_KING_HEY_DRIVE || id === '230238512' ? 2.1 * SCALE
      : id === FUNG_KING_HEY_SPUR || id === LEUNG_KAU_KUI_LOOP ? 2.55 * SCALE
      : id === WATER_SPORTS_CROSSING ? 2.95 * SCALE
      : id === PARK_CROSSING ? 3.25 * SCALE
      : id === BIOTECHNOLOGY_CIRCLE ? 3.4 * SCALE
      : id === BIOTECHNOLOGY_SPUR ? 1.95 * SCALE
      : id === BIOTECHNOLOGY_APPROACH.id ? 2.95 * SCALE
      : id === '135716494' || id === '1017146984' ? 2.45 * SCALE
      : id === CHONG_TURN ? 2.3 * SCALE
      : id === CHONG_ACCESS.id ? 2.8 * SCALE
      : id === POSTGRADUATE_DRIVE ? 3.1 * SCALE
      : id === POSTGRADUATE_LOOP ? 2.05 * SCALE
      : id === SUI_SOUTH || id === SUI_SHARED.id ? 3.25 * SCALE
      : id === KIU_HA ? 3.05 * SCALE
      : CHAK_CIRCLE.has(id) || id === SUI_CHEUNG_STREET ? 3.55 * SCALE
      : id === BIOMEDICAL_APPROACH.id || id === BIOMEDICAL_NORTH ? 3.15 * SCALE
      : id === BIOMEDICAL_LOOP || id === BIOMEDICAL_SERVICE ? 2.1 * SCALE
      : id === BIOMEDICAL_SOUTH ? 2.5 * SCALE
      : id === WEST_CIRCUIT ? 3.35 * SCALE
      : id === SHAW_TURN || id === SHAW_RETURN.id ? 3.45 * SCALE
      : id === SHAW_LANE ? 2.8 * SCALE
      : id === RESIDENCE_WEST_DRIVE ? 1.82 * SCALE
      : id === RESIDENCE_LANE_ONE ? 3.35 * SCALE
      : UNITED_SPLITS.has(id) ? 1.74 * SCALE
      : UNITED_ARCS.has(id) ? 2.65 * SCALE
      : id === CENTRAL_OUTER || id === CENTRAL_INNER.id ? 2.55 * SCALE
      : id === RESIDENCE_SOUTH ? 3.35 * SCALE
      : id === '230129215' || id === '1424818903' ? 1.64 * SCALE
      : ADMIN_LANES.has(id) ? 1.82 * SCALE
      : id === LIBRARY_SLIP || id === MAIN_GATE_IN || id === MAIN_GATE_OUT.id ? 1.75 * SCALE
      : id === MAIN_GATE_RAMP.id ? 2.82 * SCALE
      : id === UPPER_AVENUE ? 3.35 * SCALE
      : id === ART_MUSEUM_DRIVE ? 1.8 * SCALE
      : id === LIBRARY_RETURN ? 2.35 * SCALE
      : id === LIBRARY_WEST || id === LIBRARY_EAST ? 2.5 * SCALE
      : id === NEW_ASIA_ROAD ? 2.6 * SCALE
      : CENTRAL_CLIMB.has(id) ? 3.35 * SCALE
      : id === STATION_CIRCLE_NORTH ? 3.15 * SCALE
      : AVENUE_FORK.has(id) ? 1.8 * SCALE
      : id === VILLAGE_RETURN.id ? 1.55 * SCALE
      : id === WEST_VILLAGE ? 2.55 * SCALE
      : id === HIGH_VIEW || id === NO_1_BRIDGE || id === '41384949' || id === '41384950' ? 2.75 * SCALE
      : id === YAT_SPINE || id === SUI_LOWER ? 3.15 * SCALE
      : id === '41384823' ? 3.6 * SCALE
      : id === '255891606' || id === '843154079' || id === '135716423' ? 2.1 * SCALE
      : CHAK_SPANS.has(id) || id === '41384810' ? 3.4 * SCALE
      : MEDICAL_CIRCLE.has(id) ? 3.45 * SCALE
      : MEDICAL_STREETS.has(id) ? 3.3 * SCALE
      : id === UNITED_ROAD || id === UNITED_CRESCENT || id === RESIDENCE_THREE || id === RESIDENCE_MAIN || id === RESIDENCE_APPROACH ? 3.35 * SCALE
      : id === AREA_39_CIRCLE ? 3 * SCALE
      : CHU_CIRCUIT.has(id) ? 3.35 * SCALE
      : id === NO_2_BRIDGE || id === BRIDGE_EAST ? 3.5 * SCALE
      : id === EAST_CIRCUIT || id === NORTH_CIRCUIT ? 3.35 * SCALE
      : EAST_CIRCUIT_ROADS.has(id) ? 2.7 * SCALE
      : CLINIC_ROAD.has(id) ? 2.7 * SCALE
      : id === CHENG_MING_LINK || id === CHENG_MING_CIRCLE ? 2.3 * SCALE
      : NEW_ASIA_TURNS.has(id) ? 2.75 * SCALE
      : id === UNIVERSITY_APPROACH ? 3.45 * SCALE
      : id === SH_HO_DRIVE ? 2.65 * SCALE
      : id === POND_RESIDENTIAL ? 2.9 * SCALE
      : ESTATE_DRIVES.has(id) ? ESTATE_DRIVES.get(id) * SCALE
      : id === POND_NORTH ? 3.35 * SCALE
      : id === CHAPEL_ROAD ? 2.68 * SCALE
      : CHUNG_CHI_MAIN.has(id) ? 3.35 * SCALE
      : PARK_AVENUES.has(id) ? 3.45 * SCALE
      : FO_YIN_PAIR.has(id) ? 3.4 * SCALE
      : FO_YIN_LINKS.has(id) ? 3.2 * SCALE
      : PARK_ROUNDABOUT.has(id) ? 3.65 * SCALE
      : PARK_APPROACH.has(id) ? 3.25 * SCALE
      : CHONG_SAN.has(id) ? 3.4 * SCALE
      : SCIENCE_PARK_PAIR.has(id) ? 3.65 * SCALE
      : id === BIOTECHNOLOGY_SOUTH ? 1.86 : road.half;
    const ramp = id === '135787448' || PARK_RAMP_ARMS.some((arm) => arm.id === id);
    roadHalves.push(ramp ? 1.62 * SCALE : single ? SINGLE_LANE_HALF : (width || 2.1));
    // Packets without highway tags still receive the service-road clearance.
    roadMargins.push(!kind || kind === 'service' || kind === 'residential' ? 0.8 : 0.25);
  }

  const rawWalks = [];
  for (const line of campusData.paths || []) {
    if (!line || line.length < 2) continue;
    // The old simplified New Asia traces cross the pool, the eastern
    // staircase and a hostel wall. Use the fitted routes on this terrace.
    const [e,s] = line[0];
    // Exit D has its own walkable approach, five steps and return ramp.
    if (e===636 && s===2193) continue;
    // Surveyed courtyard, diagonal stair and elevated east link.
    if (s>=1989 && s<=2038 && ['558,1989','542,2004','478,2027','534,2038','485,2036','451,1998',
      '461,2029','432,2003','434,2000'].includes(e+','+s)) continue;
    // The refined Philosophy Path and four lake crossings follow the
    // walking graph. The rounded survey traces slice across the inlets.
    if (s>=2073 && s<=2168 && [
      '489,2127','551,2168','595,2133','516,2073','474,2151','498,2130',
      '491,2090','492,2094','541,2090','474,2133','433,2117','439,2155',
      '412,2145','398,2136','654,2141','469,2079'
    ].includes(e+','+s)) continue;
    // The Engineering Bridge landing, both approaches and the Shaw
    // Science branch step independently of the hillside below them.
    if ((s === 1830 && [279,287,291].includes(e)) || (s === 1836 && e === 291)) continue;
    // Link 1379216536 follows the chapel bank. The old four-point
    // shortcut to Little Bridge cuts diagonally across the stream.
    if (e === 284 && s === 2154) continue;
    // The rounded path also duplicates the steps beside the pond,
    // poking through the outer treads on the way to the lower path.
    if ((e === 338 && s === 2086) || (e === 376 && s === 2094)) continue;
    // The four Mall garden walks exist in both rounded and full
    // coordinates. Both draped copies cut into the upper stair flight.
    if (line.every(([x,z])=>x>=58 && x<=117 && z>=1752 && z<=1781)) continue;
    // United Road's outer terrace and the first switchbacks are now
    // carried by pedestrian links 230085262 and 136991777.
    if ((e === 64 && s === 1650) || (e === 60 && s === 1645)) continue;
    // The Lee Shau Kee bridge, indoor passage and both approaches
    // to University Mall have their own continuous walking surfaces.
    if ((e === -57 && s === 1662) || (e === -56 && s === 1704) || (e === -44 && s === 1712)
      || (e === 117 && s === 1711) || (e === 71 && s === 1714)) continue;
    if ((e === 573 && s === 1513) || (e === 594 && s === 1512) || (e === 536 && s === 1548)) continue;
    // The college quadrangle and staff centre have surveyed levels.
    // The garden path goes beneath the walk from the amphitheatre.
    if ((e === 393 && s === 1511) || (e === 321 && (s === 1559 || s === 1529))
      || (e === 410 && s === 1553) || (e === 390 && s === 1525)
      || (e === 487 && s === 1531) || (e === 488 && s === 1538)) continue;
    const pieces = splitAtHero(dedupe(line));
    for (const piece of pieces) {
      if (pathLength(piece) < 8) continue;
      rawWalks.push(piece);
    }
  }

  const junctions = collectJunctions(rawRoads);
  // In six-metre gaps, sample more densely to keep the quarter-edge
  // clearance discs inside the channel without reducing their margins.
  const smoothedRoads = rawRoads.map((line, i) => {
    const id = roadIds[i];
    const pinned = pinJunctions(line, junctions);
    return smoothResample(ESTATE_DRIVES.has(id) ? estateControls(pinned) : pinned,
      bendSteps.get(i) ?? STEP_M, PRESERVE_ROAD_KNOTS.has(id));
  });
  const surveyRoads = [];
  const sections = [];
  const cheungTaiLanding = [];
  let renderedRoadCount = 0;

  for (let i = 0; i < smoothedRoads.length; i++) {
    yield;
    const line = smoothedRoads[i];
    // The last 24 cm of Residence Road used to be dropped by dedupe.
    // Keep the shared Lane 4 junction in both the asphalt and its grade.
    if (roadIds[i] === RESIDENCE_MAIN) line[line.length - 1] = rawRoads[i].at(-1);
    const half = roadHalves[i];
    const sidewalk = (half >= 2.0 || roadIds[i] === MAIN_GATE_RAMP.id) && !LAI_PING_RING.has(roadIds[i]) && !POK_YIN_ARCS.has(roadIds[i]);
    const frames = framesFromSurvey(line);
    if (roadIds[i] === NEW_ASIA_NORTH) {
      // The bend at the bus stop is an 8 m arc. Use radial normals here
      // so the inside pavement cannot fold at unevenly sampled knots.
      for (const f of frames) {
        if (f.e > 312.5 || f.s > 1503.8) continue;
        const dx = 315.5 - f.e, dz = 1503.8 - f.s;
        const r = Math.hypot(dx,dz);
        f.nx = dx/r;
        f.nz = dz/r;
      }
    }
    // Narrow into each split or the single-lane village bend. Keep
    // the full width for building clearance along each approach.
    // One lane either side of the raised island. Reserve the gap
    // between the two kerbs for the brick ramp and its retaining wall.
    if (roadIds[i]===POND_RESIDENTIAL || roadIds[i]===POND_NORTH) {
      const upper=roadIds[i]===POND_RESIDENTIAL;
      for (const f of frames) {
        const t=upper ? Math.min((f.s-2023)/15,(f.e-567)/10) : Math.min((f.e-560)/18,(650-f.e)/22);
        const ratio=lerp(1,(upper?1.88:2.27)*SCALE/half,Math.max(0,Math.min(1,t)));
        f.nx*=ratio;
        f.nz*=ratio;
        f.edgeScale=ratio;
      }
    }
    const villageLink = roadIds[i] === VILLAGE_LINK;
    if (villageLink || roadIds[i] === '721592474' || roadIds[i] === '721592482') {
      const tip = villageLink ? frames[0] : frames.at(-1);
      for (const f of frames) {
        const t = Math.min(1, hypot2(f.e, f.s, tip.e, tip.s) / 17);
        const ratio = 1 - (1 - SINGLE_LANE_HALF / half) * (1 - t);
        f.nx *= ratio;
        f.nz *= ratio;
      }
    }
    if (roadIds[i] === NO_2_BRIDGE || roadIds[i] === BRIDGE_EAST) {
      // Share the transverse section at the east abutment so the
      // footway and safety walls meet without a wedge in the asphalt.
      const joint = roadIds[i] === NO_2_BRIDGE ? frames[0] : frames.at(-1);
      const len = Math.hypot(1, 0.12);
      joint.nx = -0.12 / len;
      joint.nz = -1 / len;
    }
    if (roadIds[i] === '135787441' || roadIds[i] === LEE_WOO_SING_LOOP || roadIds[i] === HALL_FOUR_LOOP) {
      const dx = frames[1].x - frames.at(-2).x;
      const dz = frames[1].z - frames.at(-2).z;
      const length = Math.hypot(dx, dz);
      for (const f of [frames[0], frames.at(-1)]) {
        f.nx = -dz / length;
        f.nz = dx / length;
      }
    }
    const circle = LAI_PING_RING.has(roadIds[i]) ? LAI_PING_CENTRE
      : POK_YIN_ARCS.has(roadIds[i]) ? POK_YIN_CENTRE
      : roadIds[i] === BIOTECHNOLOGY_CIRCLE ? BIOTECHNOLOGY_CENTRE
      : roadIds[i] === CHONG_TURN ? CHONG_CENTRE
      : roadIds[i] === SHAW_TURN || roadIds[i] === SHAW_RETURN.id ? SHAW_CENTRE
      : UNITED_ARCS.has(roadIds[i]) ? UNITED_CIRCLE
      : roadIds[i] === HIGH_VIEW_CIRCLE ? HIGH_VIEW_CENTRE
      : CHAK_UPPER_CIRCLE.has(roadIds[i]) ? CHAK_UPPER_CENTRE
      : MEDICAL_CIRCLE.has(roadIds[i]) ? MEDICAL_CENTRE_POINT
      : roadIds[i] === FO_YIN_CIRCLE ? FO_YIN_CENTRE
      : roadIds[i] === WEST_CIRCLE ? WEST_CENTRE
      : PARK_ROUNDABOUT.has(roadIds[i]) ? PARK_CENTRE
      : roadIds[i] === AREA_39_CIRCLE ? AREA_39_CENTRE
      : roadIds[i] === HALL_ONE_CIRCLE ? HALL_ONE_CENTRE
      : roadIds[i] === CLINIC_CIRCLE ? CLINIC_CENTRE
      : roadIds[i] === CHENG_MING_CIRCLE ? CHENG_MING_CENTRE
      : CHAK_CIRCLE.has(roadIds[i]) ? CHAK_CENTRE : STATION_CIRCLES.get(roadIds[i]);
    if (circle) {
      // Use a common normal at the ends of adjacent arcs.
      const [cx, cz] = circle;
      for (const f of frames) {
        const radius = hypot2(f.e, f.s, cx, cz);
        f.nx = (cx - f.e) / radius;
        f.nz = (cz - f.s) / radius;
      }
    }
    const margin = roadMargins[i];
    const medical = roadIds[i] === MEDICAL_DRIVE;
    const blocked = medical ? onMedicalDeck
      : roadIds[i] === SILICON_DRIVE ? underSiliconLane : inBuilding;
    const runs = clearRoadRuns(frames, half, sidewalk, (a, b, e, s, reach) => {
      // Clip after smoothing: Catmull-Rom may enter a footprint even when
      // every original OSM node was outside it. The three overlapping discs
      // cover the full edge, so a narrow wall cannot hide between samples.
      if (!medical && roadIds[i] !== '33276973' && inHero(e, s, reach)) return true;
      const quarter = Math.hypot(b.e - a.e, b.s - a.s) * 0.25;
      // Building 259 stands just beyond the junction. Use the same
      // clearance as the continuation past its north facade.
      const narrow = roadIds[i] === CENTRAL_AVENUE_WEST && e > 155;
      const radius = half / SCALE + (narrow ? .25 : margin) + quarter;
      return blocked(a.e, a.s, radius) || blocked(e, s, radius) || blocked(b.e, b.s, radius);
    }, medical || roadIds[i] === '33276973').filter((run) => !isolatedTerraceRun(run));
    if (runs.length) renderedRoadCount++;
    for (const run of runs) {
      surveyRoads.push(run.map((f) => [f.e, f.s]));
      const profile = {
        way: roadIds[i],
        half,
        sidewalk,
        markings: half > SINGLE_LANE_HALF && roadIds[i] !== LIBRARY_WEST && roadIds[i] !== LIBRARY_EAST
          && roadIds[i] !== LIBRARY_RETURN && !ESTATE_DRIVES.has(roadIds[i]) && !LAI_PING_TURNS.has(roadIds[i])
          && roadIds[i] !== PARKING_DRIVE && roadIds[i] !== PARKING_GATE && roadIds[i] !== NEW_ASIA_AISLE,
        divided: CHAK_DECKS.has(roadIds[i]) || SCIENCE_PARK_PAIR.has(roadIds[i]) || FO_YIN_PAIR.has(roadIds[i]),
        mainEntrance: roadIds[i] === MAIN_GATE_RAMP.id,
        gateApproach: roadIds[i] === CHUNG_CHI_SLIP || roadIds[i] === CHUNG_CHI_LOWER ? roadIds[i] : null,
        taiPoAccess: TAI_PO_LANES.has(roadIds[i]),
        westJunction: roadIds[i] === HIGH_VIEW || roadIds[i] === '517791860',
        northRim: roadIds[i] === '914973801'
          || (roadIds[i] === '914973825' && run[0].e < 150),
        shawSpur: roadIds[i] === '135313708',
        hungKiu: roadIds[i] === '157658087' || roadIds[i] === '1361374672',
        laiPing: LAI_PING_RING.has(roadIds[i]) || LAI_PING_LANES.has(roadIds[i]) || roadIds[i] === '1365978928' || roadIds[i] === '214589614'
          || roadIds[i] === '1185438246' || roadIds[i] === '1185438245',
        stationRoad: roadIds[i] === STATION_ROAD,
        sideClearance: roadIds[i] === SILICON_DRIVE ? underSiliconLane : null,
        continuousSkirt: CONTINUOUS_SKIRTS.has(roadIds[i]),
        bridge: roadIds[i] === NO_1_BRIDGE || roadIds[i] === NO_2_BRIDGE || roadIds[i] === BRIDGE_EAST,
        firstBridge: roadIds[i] === NO_1_BRIDGE,
        covered: roadIds[i] === MORNINGSIDE_DRIVE || roadIds[i] === LEE_WOO_SING_LOOP || roadIds[i] === LEE_WOO_SING_GATE,
        medical,
        flyover: CHAK_SPANS.has(roadIds[i]) ? roadIds[i] : null,
        getTerrainY: options.getTerrainY,
        circle,
        bypass: roadIds[i] === SUI_CHEUNG_STREET,
        junction: run.some((f) => inOpenJunction(f.e, f.s)),
        hillside: true,
      };
      if (profile.getTerrainY && MATCHED_ROAD_GRADES.has(roadIds[i])) {
        profile.samples = roadProfile(run, getGroundY, profile);
        if (villageLink || roadIds[i] === CHEUNG_TAI) {
          for (const { frame, h } of profile.samples) {
            if (hypot2(frame.e, frame.s, ...CHEUNG_TAI_JUNCTION) < CHEUNG_TAI_LANDING_M) cheungTaiLanding.push(h);
          }
        }
      }
      sections.push({ ...profile, frames: run });
    }
  }

  // Through streets split into two OSM ways need a common cross-section.
  // Otherwise the independently calculated end caps leave a wedge of grass
  // under the wheels on one side of the centreline.
  for (const [incoming, outgoing, reversed] of [
    ['33412273', '195863152'], ['516258172', '136991884'],
    ['561810755', '561427008', true], ['561427003', '188007448'],
  ]) {
    const a = sections.find((s) => s.way === incoming)?.frames.at(-1);
    const b = sections.find((s) => s.way === outgoing)?.frames.at(reversed ? -1 : 0);
    if (!a || !b || hypot2(a.e, a.s, b.e, b.s) > 0.01) continue;
    // At New Asia the curved side ends in a short, tightly spaced fan.
    // Match the straight side to it, leaving the fan unfolded.
    const dx = reversed ? -b.tx : a.tx + b.tx;
    const dz = reversed ? -b.tz : a.tz + b.tz;
    const len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    for (const f of [a, b]) {
      const scale = (f === b && reversed ? -1 : 1) / len;
      f.tx = f.nz = dx * scale;
      f.tz = dz * scale;
      f.nx = -f.tz;
    }
  }

  // Level the full turn before tapering the steep village approach.
  // A single shared centre point would leave a step at the uphill edge.
  if (cheungTaiLanding.length) {
    const level = Math.max(...cheungTaiLanding.map((h) => h.deck));
    for (const h of cheungTaiLanding) h.deck = level;
  }
  yield;
  fitStreetEnds(sections);
  yield;
  matchRoadGrades(sections);
  // This short modelled descent is steeper than the upper campus.
  // Match the split lanes locally without lifting the lower approach
  // to the grade of the hillside above it.
  const descent = sections.filter((section) => section.laiPing);
  for (const section of descent) section.samples = roadProfile(section.frames, getGroundY, section);
  matchRoadGrades(descent, LAI_PING_MAX_FALL);
  yield;
  fitRoadMouths(sections, getGroundY);
  // Junction matching can pull the lower road up to the podium.
  for (const {way,samples} of sections) fitTeachingRoad(way,samples);
  // The high shoulder also raises the pavements through both Leung
  // Kau Kui entrances. Fit the road after matching the junctions.
  for (const {way,samples} of sections) {
    if (way !== CENTRAL_OUTER && way !== FUNG_KING_HEY_DRIVE) continue;
    for (const {frame:{e,s},h} of samples) {
      const v = -.354*(e+157.72)+.935*(s-1654.2);
      if (way===CENTRAL_OUTER && Math.abs(v)<13) {
        const weight=Math.min(1,(13-Math.abs(v))/9);
        h.deck=lerp(h.deck,(118.37-.105*v-12)*SCALE,weight);
      } else if (e < -148 && s > 1680 && s < 1725) {
        const level=Math.max(112.57,114.78-.091*(s-1696)-.051*Math.max(0,s-1701))-.12*Math.max(0,e+152);
        const weight=Math.min(1,(-148-e)/5,(s-1680)/8,(1725-s)/10);
        h.deck=lerp(h.deck,(level-12)*SCALE,weight);
      }
    }
  }
  // The grade solver propagates the high shoulder along the kerb.
  // Restore the surveyed cross-section after joining the roads and
  // blend the two ends back into the hostel approaches.
  for (const {way,samples} of sections) {
    if (way !== POND_RESIDENTIAL) continue;
    for (const {frame:{e,s},h} of samples) {
      if (s < 1994 || e < 481) continue;
      const {d,i,t}=nearestOnLines(e,s,[pondBend]);
      if (d > 1.4) continue;
      const deck=(lerp(pondBend[i][2],pondBend[i+1][2],t)-12)*SCALE;
      const fade=Math.min(1,hypot2(e,s,482,1994)/31,hypot2(e,s,614.8,2022.8)/31);
      h.deck=lerp(h.deck,deck,fade);
    }
  }
  // Keep the two adjacent drives independent and meet the main
  // carriageway at its merge, beyond the retaining wall.
  for(const {way,samples} of sections) {
    if(way===STATION_WEST) {
      // The zebra and alighting bay meet the campus-side station slab.
      // Continue its kerb grade around the bend, easing back to the
      // roundabout instead of following the terrain underneath the slab.
      const end=samples[0].h.deck;
      for(const {frame:{s},h} of samples) {
        const t=Math.max(0,Math.min(1,(s-2305)/34));
        h.deck=Math.max(h.deck,lerp(end,-.015,t));
      }
      continue;
    }
    const line = way===YING_DRIVE ? hostelDrive : way===POND_RESIDENTIAL ? lowerBend :
      way===POND_NORTH ? crescent : null;
    if(way===PARKING_GATE) {
      for (const {h} of samples) h.deck=(10.46-12)*SCALE;
      continue;
    }
    if(!line && way!==STATION_ROAD) continue;
    for(const {frame:{e,s},h} of samples) {
      if(!line) {
        const d=hypot2(e,s,667.8,2149.7);
        // The gate, parking apron and street share the valley floor.
        // The climb starts beside the east stairs, past the junction.
        if(d<74) {
          const level=10.46+.01*Math.max(0,e-650.5)+.083*Math.max(0,e-675);
          const weight=e<650 ? Math.max(0,(e-624)/23) : (74-d)/30;
          h.deck=lerp(h.deck,(level-12)*SCALE,Math.min(1,weight));
        }
        continue;
      }
      if (e<544 || s<1994 || s>2151) continue;
      const [d,y]=roadSection(e,s,line);
      const weight=line===lowerBend ? Math.min(1,Math.max(0,(s-2012)/10)):
        line===crescent ? Math.min(1,Math.max(0,(e-545)/18)) : 1;
      if(d<2.5 || (line===crescent && e>655) || (line===lowerBend && s<2023 && e>609))
        h.deck=lerp(h.deck,((line===lowerBend && s<2023 ? 15.57 : y)-12)*SCALE,weight);
    }
  }
  // Keep the two junctions, the uphill service drive and both parking
  // aisles on the same measured grade as the entrance paths.
  for (const {way,samples} of sections) {
    const drive=INNOPORT_LANES.has(way);
    if (!drive && way!==POND_SOUTH && way!==STATION_WEST) continue;
    for (const {frame:{e,s},h} of samples)
      h.deck=drive ? innoPortY(e,s) : stationBendY(e,s,h.deck);
  }
  // The short return from the medical centre roundabout dipped below
  // both junctions. Span the depression between the fitted landings so
  // a bus can cross with both axles on the deck. Keep the two mouths flat.
  const stationReturn = sections.find(r => r.way === '230187894');
  if (stationReturn) {
    const { samples } = stationReturn;
    const first = samples[0], last = samples.at(-1);
    const run = last.frame.dist - first.frame.dist;
    for (const { frame, h } of samples) {
      const t = Math.max(0, Math.min(1, (frame.dist - first.frame.dist - 3) / (run - 7)));
      h.deck = Math.max(h.deck, lerp(first.h.deck, last.h.deck, t*t*(3-2*t)));
    }
  }
  // Ease the service drive onto the apron before the last short joint.
  const parkingY = parkingDeck(options.getTerrainY || getGroundY);
  const stationDrive = sections.find(r => r.way === PARKING_DRIVE);
  if (stationDrive) {
    const samples = stationDrive.samples;
    const last = samples.at(-1);
    const landing = parkingY(-26.5, 3.25);
    const lift = Math.max(0, landing - last.h.deck);
    for (const { frame, h } of samples) {
      h.deck += lift * Math.max(0, 1 - (last.frame.dist - frame.dist) / (8 * SCALE));
    }
  }
  // Retain only the drivable sections needed by the route overlay.
  // buildRoad returns the samples used to construct the actual asphalt.
  const shuttleWays = new Set(routesData?.routes?.flatMap((r) => r.legs?.map(([id]) => id) || []));
  const shuttleRoads = new Map();
  const shelters = fitShelters(routesData, sections, surveyRoads);
  fitCrossings(sections, surveyRoads);
  roundaboutPatterns(sections);
  yield;
  buildParkingRows(buffers, sections, options.getTerrainY || getGroundY);
  addInnoPortParking(THREE,group,buffers,options.getTerrainY || getGroundY);
  for (const section of sections) {
    yield;
    if (INNOPORT_LANES.has(section.way) && section.way!==INNOPORT_DRIVE) continue;
    // Use the existing grade. A path on the slope must not raise the
    // road deck or alter the fit of the adjoining bus and stair landings.
    section.oneWayEdge = ONE_WAY_EDGES.has(section.way);
    if (PAVED_STREETS.has(section.way) || section.oneWayEdge) section.sidewalk = true;
    if ((section.sidewalk || (section.markings && !section.circle && section.neighbours))
      && !section.mainEntrance && !section.flyover && !section.bridge && !section.medical && !section.bypass) {
      section.inBranch = branchClearance(section);
    }
    // Private driveways, bridge shoulders and forecourts replace the
    // kerb locally. Only the actual roadside parking rows own parking bits.
    // Leave the stair mouth open on the high side of the island.
    if (section.way===POND_RESIDENTIAL) for (const f of section.frames) {
      if (f.e>604 && f.e<609 && f.s>2081) f.customEdge=2;
    }
    if (section.hungKiu || section.laiPing) for (const f of section.frames) {
      const { e, s } = f;
      if (section.way === '157658087') {
        if (s >= 2728.3 && s <= 2733.7) f.customEdge = 2; // No. 3 gate
        if (e < 439 && s >= 2704 && s <= 2713) f.customEdge = 1;
        if (e > 461 && e < 474 && s >= 2677) f.customEdge = 3;
      } else if (section.way === '1361374672') {
        if (e >= 489 || s < 2699) f.customEdge = 3;
      } else if (section.way === '1185438246') {
        if (e >= 281 || e < 237) f.customEdge = 3;
      } else if (section.way === '1185438245' && Math.abs(e-234.5) < 3.6) f.customEdge = 2;
    }
    const samples = buildRoad(buffers, section.frames, getGroundY, section);
    const stops = shelters.get(section);
    for (const stop of stops || []) boardingShelter(group, section, samples, stop);
    if (section.way === UNIVERSITY_APPROACH) sportsShelter(group,section,samples);
    if (shuttleWays.has(section.way)) {
      if (!shuttleRoads.has(section.way)) shuttleRoads.set(section.way, []);
      shuttleRoads.get(section.way).push(samples.map(({ frame: { e, s, x, z }, h }) =>
        ({ e, s, x, z, y: h.deck })));
    }
    if (section.way !== '1185438246' && !section.circle && !section.flyover && !section.medical && !section.covered && !section.bridge
        && section.way !== PARKING_GATE && section.way !== PARKING_DRIVE) {
      const grade = (section.hungKiu || section.laiPing) && section.getTerrainY || getGroundY;
      addRoadLamps(group, section.frames, grade, section.half + 0.75, stops, section.way);
    }
  }

  buildStationParking(buffers, sections, parkingY);

  const underRoof = makeBuildingClearance((extraClearance || []).filter((item) => item.blocksWalks));
  const pathHalf = 0.62;
  function crossesRoof(a, b) {
    // Cover the full width of the smoothed strip, even when both ends
    // are clear and only a corner of the building cuts across the path.
    const reach = pathHalf / SCALE + Math.hypot(b.e - a.e, b.s - a.s) * 0.25;
    return underRoof(a.e, a.s, reach) || underRoof(b.e, b.s, reach)
      || underRoof((a.e + b.e) / 2, (a.s + b.s) / 2, reach);
  }

  // Draped, simplified copies of the Shaw, Lee Woo Sing, Kunkle and
  // Chung Chi spans would otherwise show through the deck or lead into
  // a hillside underneath it. Match both ends of each retired strip.
  const onDeck = new Set([
    // Museum stair landings, split at Alumni Trail and the brick plaza.
    '180,1869/149,1841', '197,1910/180,1869', '180,1869/40,1892', '247,1952/197,1910',
    '132,1878/29,1887', '110,1830/135,1836', '149,1841/135,1836', '110,1830/132,1858', '132,1858/132,1878',
    '-267,1382/-288,1387', '-25,1466/-38,1444', '-38,1450/-36,1449',
    '421,1969/391,1940', '478,2027/534,2037', '534,2038/536,2017',
  ]);
  const nearCarriageway = roadProximity(surveyRoads);
  for (const line of rawWalks) {
    yield;
    if (onDeck.has(line[0] + '/' + line.at(-1))) continue;
    // The Exit A link is fitted to the drive and the concourse by the
    // walking graph. Its old three-point copy cut through the paving.
    if (line[0][0] === 501 && line[0][1] === 2384) continue;
    // The graph supplies the more detailed north approach to Little Bridge.
    if (line[0][0] === 252 && line[0][1] === 2063 && line[1][0] === 234) continue;
    // New Engineering Bridge is carried by the two buildings. Its older
    // terrain-draped copy would end in the grass between the towers.
    if (line.length === 2 && line[0][0] === 318 && line[0][1] === 1889
      && line[1][0] === 339 && line[1][1] === 1889) continue;
    // Both short approaches now follow the raised bridge pavement.
    if (line.length === 2 && ((line[0][0] === 869 && line[0][1] === 1693)
      || (line[0][0] === 965 && line[0][1] === 1680))) continue;
    // The north edge of University Mall has a row of raised planters.
    // Keep the paved walk on their inner side and clear its west turn.
    let walk = line.map(([e, s]) => {
      if ((e === 135 || e === 300) && s === 1724) return [e, 1730];
      if (e === 117 && s === 1728) return [111, 1729];
      return [e, s];
    });
    // Keep the walk between the gym entrances and the field apron.
    const gymWalk = line[0][0] === 736 && line[0][1] === 1743;
    if (gymWalk) {
      walk = [line[0], [733, 1732], [737, 1728.6], [744, 1728.6], [753, 1728.6],
        [765, 1728.3], [774, 1728.1], [784, 1728.1], [794, 1728.1], [803, 1728.2],
        [809, 1730], [816, 1736], line[4], [821, 1758], [825, 1790], ...line.slice(5)];
    }
    // The chapel's downhill portico extends past the survey wall.
    // Carry the walk around it and start the spur at the same path.
    if (line[0][0] === 284 && line[0][1] === 2154 && line[1][1] === 2126) {
      walk = [line[0], [289, 2146], [290, 2136], [290, 2126], [287, 2114],
        [277, 2102], [260.7, 2079.8], [251.9, 2072.5]];
    } else if (line[0][0] === 282 && line[0][1] === 2136) {
      walk = [[290, 2136], ...line.slice(1)];
    }
    // Keep the path ends clear of the projecting eaves at Pommerenke
    // and Chung Chi Tang, including the last half-width of the paving.
    if (line[0][0] === 461 && line[0][1] === 2029) walk[0] = [461, 2030.5];
    if (line[0][0] === 534 && line[0][1] === 2038) walk[0] = [534, 2035];
    // Stay on the uphill side of the Nursery Path warehouse (252).
    // The simplified bend clips the wall when the paving is widened.
    const nursery = line.some(([e, s]) => e === 520 && s === 1945)
      && line.some(([e, s]) => e === 482 && s === 1925);
    if (nursery) {
      walk = walk.flatMap(([e, s]) => {
        if (e === 520 && s === 1945) return [[526, 1946], [520.5, 1944.8], [489, 1928]];
        if (e === 482 && s === 1925) return [[482.4, 1924.2], [477, 1919.8]];
        return [[e, s]];
      });
    }
    // The simplified Waterfront Avenue chord cuts through the canopy.
    // Follow the outside of its east supports to the 6E entrance.
    if (line.length === 2 && line[0][0] === 846 && line[0][1] === 922
      && line[1][0] === 862 && line[1][1] === 950) {
      walk = [[846, 922], [857, 930], [863, 937], [864, 944], [862, 950]];
    }
    // Fine sampling keeps each clearance disc inside the narrow walk.
    const fitWalk = gymWalk || nursery;
    const smooth = smoothResample(walk, fitWalk ? 0.72 : 4.5);
    const frames = framesFromSurvey(smooth);
    const runs = contiguousRuns(frames, (f) => {
      // The paved verge widens at the station and Pond Crescent lay-bys.
      const station = f.e > 565 && f.e < 690 && f.s > 2120 && f.s < 2305;
      const pond = f.e > 330 && f.e < 509 && f.s > 2200 && f.s < 2378;
      if(f.e>568 && f.e<589 && f.s>2069 && f.s<2082 &&
          roadSection(f.e,f.s,crescent)[0]<6.2) return true;
      return inHero(f.e, f.s, 1) || inSportsField(f.e, f.s)
        || nearCarriageway(f.e, f.s, pond ? 6.9 : station ? 6 : 4.6);
    });
    for (const run of runs) {
      if (run.length < 2) continue;
      const deckOf = frame => getGroundY(frame.x, frame.z) + .07;
      emitStrip(buffers.path, run, -pathHalf, pathHalf, deckOf, deckOf, 0, 1, crossesRoof);
    }
  }
  yield;
  if (options.getTerrainY) fitFootpaths(buffers.path, buffers.skirt, options.getTerrainY);

  // Use one apron on the sloping site. A disc at every OSM endpoint
  // would cover the central island and float over the downhill arm.
  let renderedJunctionCount = 0;
  if (roadIds.some((id) => UNITED_ARCS.has(id))) renderedJunctionCount++;
  for (const j of junctions) {
    yield;
    if (inOpenJunction(j.e, j.s)) continue;
    const reach = 4.15 / SCALE;
    if (inHero(j.e, j.s, reach) || inRoadKeepClear(j.e, j.s, reach)
      || inBuilding(j.e, j.s, reach + 0.8)) continue;
    // A clipped-away endpoint must not leave an isolated asphalt disc.
    let connected = 0;
    for (const line of surveyRoads) {
      const a = line[0];
      const b = line[line.length - 1];
      if (hypot2(j.e, j.s, a[0], a[1]) < 3.2 || hypot2(j.e, j.s, b[0], b[1]) < 3.2) connected++;
      if (connected >= 2) break;
    }
    if (connected < 2) continue;
    emitApron(buffers.asphalt, (x, z) => getGroundY(x, z) + 0.08, j.e, j.s, 4.15);
    renderedJunctionCount++;
  }

  // East Rail and Tolo Highway / Tai Po Road are owned by campus-railway.js and campus-highways.js.

  yield;
  addNamedAvenues(group, buffers, getGroundY);
  addStationInterchange(group, buffers, getGroundY);
  if (osmOverlay) addOsmOverlay(group, surveyRoads, getGroundY);

  group.userData.parkingColumns = buffers.columns;
  addMesh(group, buffers.shelters, new THREE.MeshStandardMaterial({
    color: 0xb8c4c9, side: THREE.DoubleSide, roughness: .7,
  }), 'parking-shelters');
  addMesh(group, buffers.skirt, mats.skirt, 'campus-road-skirts');
  addMesh(group, buffers.retain, mats.retain, 'campus-retaining-walls');
  const lawnMesh = addMesh(group, buffers.lawn, mats.lawn, 'chak-cheung-lawn');
  if (lawnMesh) lawnMesh.renderOrder = 0;
  addMesh(group, buffers.verge, mats.verge, 'campus-road-verges');
  addMesh(group, buffers.island, mats.verge, 'campus-road-islands');
  const plazaMesh = addMesh(group, buffers.granite, mats.granite, 'university-station-plaza');
  if (plazaMesh) plazaMesh.renderOrder = 1;
  const warmMesh = addMesh(group, buffers.warm, mats.warmGranite, 'chak-cheung-warm-granite');
  if (warmMesh) warmMesh.renderOrder = 1;
  addMesh(group, buffers.asphalt, mats.asphalt, 'campus-roads');
  addMesh(group, buffers.path, mats.walk, 'campus-footpaths');
  addMesh(group, buffers.walk, mats.walk, 'campus-sidewalks');
  group.userData.avenueRails = buffers.avenueRails;
  group.userData.museumEdges = buffers.museumEdges;
  // Tint the two United College pavements, sharing the walkable mesh's triangles.
  addMesh(group, buffers.stopPaving, new THREE.MeshStandardMaterial({
    map: walkTex, color: 0xd0917c, side: THREE.DoubleSide, roughness: .91,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  }), 'united-stop-paving');
  addMesh(group, buffers.curb, mats.curb, 'campus-curbs');
  addMesh(group, buffers.white, mats.white, 'campus-road-white');
  addMesh(group, buffers.yellow, mats.yellow, 'campus-road-yellow');
  addMesh(group, buffers.ballast, mats.ballast, 'east-rail-ballast');
  addMesh(group, buffers.rail, mats.rail, 'east-rail-tracks');

  group.userData.gateEdges = buffers.gateEdges;
  group.userData.roadCount = renderedRoadCount;
  group.userData.junctionCount = renderedJunctionCount;
  group.userData.stopCount = group.children.filter((child) => child.name.startsWith('shuttle-stop-')).length;
  group.userData.shuttleRoads = shuttleRoads;
  group.userData.surveyRoads = surveyRoads;
  return group;
}

export default createCampusRoads;
