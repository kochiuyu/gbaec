/**
 * Photo-matched cartoon-3D landmarks for CUHK New Asia College and United College.
 * Standalone Three.js ES module. Scene frame matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 * Survey coordinates are LAE/Explorer east-south metres.
 *
 * Silhouettes follow Wikimedia Commons / CUHK photographs: Gentleman and Lady
 * water towers, Pavilion of Harmony crescent pool, Cheng Ming fins, Ch'ien Mu
 * cantilevered library, Humanities ribbon bands, college hostels, Tsang Shiu Tim
 * arcade, Wu Chung stacked slabs, T.C. Cheng walkway, and United tennis courts.
 */
import { seatSurveyMass, addSurveySkirt, extrudeLocalRing, surveyRingGround, box } from './survey-building.js';
import { addNewAsiaSteps } from './na-steps.js';
import { buildNaPavilion, NA_PAVILION } from './na-pavilion.js';
import { buildForecourt } from './na-forecourt.js';
import { buildCentreWalks } from './na-centre.js';
import { buildSouthSteps } from './na-south.js';
import { buildCourtWalks } from './na-court-walks.js';
import { buildNaGrounds } from './na-grounds.js';
import harbourData from '../data/cuhk-harbour-exteriors.json' with { type: 'json' };

const SCALE = 0.55;
const ANCHOR_EAST = 636;
const ANCHOR_SOUTH = 2529;
const CYT_SCENE_Z = 50;
const DATUM_M = 12;

export const NA_UC_FRAME = {
  scale: SCALE,
  anchor: [ANCHOR_EAST, ANCHOR_SOUTH],
  cytScene: [0, CYT_SCENE_Z],
  datumElevM: DATUM_M,
};

export function surveyToScene(east, south) {
  return [
    (east - ANCHOR_EAST) * SCALE,
    CYT_SCENE_Z + (south - ANCHOR_SOUTH) * SCALE,
  ];
}

export function sceneToSurvey(x, z) {
  return [
    ANCHOR_EAST + x / SCALE,
    ANCHOR_SOUTH + (z - CYT_SCENE_Z) / SCALE,
  ];
}

function ringBox(east0, south0, east1, south1) {
  return [
    [east0, south0],
    [east1, south0],
    [east1, south1],
    [east0, south1],
  ];
}

function sceneAabbFromSurveyRing(ring) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [east, south] of ring) {
    const [x, z] = surveyToScene(east, south);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
  }
  return { minX, maxX, minZ, maxZ };
}

function surveyBoxFromRing(ring) {
  let e0 = Infinity;
  let s0 = Infinity;
  let e1 = -Infinity;
  let s1 = -Infinity;
  for (const [east, south] of ring) {
    e0 = Math.min(e0, east);
    s0 = Math.min(s0, south);
    e1 = Math.max(e1, east);
    s1 = Math.max(s1, south);
  }
  return [e0, s0, e1, s1];
}

// © OpenStreetMap contributors, ways 174133755 and 174133760.
// The two doubles courts run east to west below the United Road junction.
// Keep the estimated apron separate from the marked playing surfaces.
const TENNIS_COURTS = [
  [[-126.62, 1649.27], [-102.19, 1650.36], [-102.7, 1661.56], [-127.12, 1660.47]],
  [[-127.01, 1662.49], [-102.59, 1663.57], [-103.09, 1674.77], [-127.52, 1673.68]],
];
const TENNIS_TERRACE = [[-129, 1647], [-99, 1648.37], [-100.3, 1677], [-130.3, 1675.62]];

function exclusion(id, ring, extra = {}) {
  const surveyBox = surveyBoxFromRing(ring);
  const radius = extra.radius ?? Math.hypot(surveyBox[2] - surveyBox[0], surveyBox[3] - surveyBox[1]) * 0.5;
  return {
    id,
    ring,
    surveyBox,
    scene: sceneAabbFromSurveyRing(ring),
    radius,
    ...extra,
  };
}

/**
 * Lands Department rings from cuhk-campus.json / harbour exteriors.
 * Generic OSM / survey extrusions the main map should hide so these hero
 * models stay unique. Duplicate OSM footprints for the same building are
 * listed separately.
 */
const NA_HUMANITIES_RING = [
  [391, 1505], [392, 1502], [397, 1502], [397, 1499], [415, 1500], [415, 1488],
  [412, 1488], [412, 1485], [405, 1486], [405, 1488], [387, 1488], [387, 1492],
  [357, 1492], [357, 1497], [327, 1497], [327, 1509], [360, 1508], [360, 1504],
];
const NA_CHENG_MING_RING = [
  [335, 1548], [388, 1547], [388, 1533], [335, 1533],
];
const NA_CHIEN_MU_RING = [
  [401, 1538], [432, 1538], [432, 1506], [401, 1506],
];
// The two short returns on the south side meet the entrance landing.
const NA_FRIENDSHIP_RING = harbourData.buildings.find(b => b.id === 'cuhk-friendship-lodge').roofSurvey;
const NA_XUESI_RING = [
  [549, 1522], [550, 1510], [544, 1508], [504, 1502], [503, 1508], [501, 1508],
  [500, 1511], [503, 1511], [503, 1514], [517, 1515], [517, 1517], [534, 1518], [533, 1520],
];
const NA_DAISY_LI_RING = [
  [656, 1537], [631, 1537], [632, 1565], [622, 1565], [622, 1577],
  [637, 1577], [637, 1575], [644, 1575], [644, 1549], [656, 1549],
];
const NA_CHIH_HSING_RING = [
  [599, 1568], [600, 1546], [598, 1546], [598, 1540], [601, 1540], [601, 1533],
  [579, 1531], [579, 1533], [573, 1533], [573, 1530], [566, 1530], [566, 1533],
  [564, 1533], [564, 1552], [566, 1552], [566, 1559], [563, 1559], [563, 1565],
  [566, 1565], [566, 1567], [586, 1567], [586, 1565], [592, 1566], [592, 1568],
];
const NA_STAFF_CENTRE_RING = [
  [510, 1564], [503, 1564], [503, 1557], [501, 1555], [498, 1555], [496, 1557],
  [497, 1564], [479, 1564], [479, 1567], [471, 1567], [471, 1575], [465, 1575],
  [466, 1609], [492, 1609], [492, 1603], [501, 1603], [501, 1598], [504, 1598],
  [504, 1595], [501, 1595], [501, 1592], [509, 1592], [510, 1590], [515, 1590],
  [515, 1573], [510, 1573],
];
const NA_GRACE_TIEN_RING = [
  [652, 1495], [630, 1495], [630, 1498], [618, 1510], [614, 1510], [614, 1529],
  [625, 1529], [625, 1519], [639, 1505], [653, 1505], [652, 1501], [656, 1501],
  [656, 1499], [652, 1499],
];
const NA_MEI_YUN_RING = [
  [387, 1662], [403, 1661], [403, 1652], [420, 1652], [420, 1654], [438, 1654],
  [454, 1657], [457, 1645], [437, 1642], [422, 1642], [422, 1638], [403, 1637],
  [402, 1630], [387, 1630], [387, 1638], [390, 1638], [389, 1649], [374, 1649],
  [373, 1656], [341, 1649], [337, 1660], [369, 1668], [386, 1669],
];
const NA_WATER_TOWER_RING = [
  [431, 1608], [431, 1601], [423, 1601], [423, 1608],
];
const NA_PLAZA_RING = [
  [386,1551], [392,1551], [392,1545], [410,1545],
  [410,1564], [400,1564], [400,1570], [386,1570],
];
const NA_PAVILION_RING = NA_PAVILION.deck;

// Keep the rendered envelope, road clearance and OSM suppression on one ring.
function unitedSite(id, surveyId, osmIds, floors, wall, accent, core) {
  const { roofSurvey, h, name } = harbourData.buildings.find((b) => b.id === 'cuhk-' + surveyId);
  return { id, ring: roofSurvey, h, name, osmIds, floors, wall, accent, core };
}

const UNITED_SITES = [
  unitedSite('tc-cheng-building', 'tc-cheng', [76], 5, 'white', 'trim', [34.1, 1546.6]),
  // Campus 357 is the combined outline. Stop at the end of the
  // surveyed teaching block and retain the curved west elevation.
  // Inner court © OpenStreetMap contributors, relation 3086286.
  {
    id: 'tc-cheng-west', name: 'T.C. Cheng west wing', osmIds: [192, 357, 163, 214],
    ring: [
      [-42, 1539], [-42, 1537], [-42, 1535], [-41, 1533], [-40, 1530], [-39, 1528],
      [-38, 1526], [-35, 1523], [-33, 1522], [-31, 1520], [-28, 1518], [-23, 1517],
      [-19, 1516], [-15, 1515], [-11, 1515], [-10, 1517], [-7, 1517], [-7, 1523],
      [6, 1523], [6, 1530], [10, 1530], [10, 1539], [-3, 1539], [-3, 1541],
      [-6, 1541], [-6, 1556.3375], [-33, 1556], [-34, 1539],
    ],
    courts: [[[-20.29, 1541.93], [-20.29, 1548.18], [-10.8, 1548.19], [-10.8, 1541.93]]],
    h: 21, floors: 6, wall: 'white', accent: 'trim', core: [-23, 1529], blocksWalks: true,
  },
  unitedSite('wu-chung-library', 'wu-chung', [291, 162], 3, 'white', 'ivory', [32, 1582.1]),
  unitedSite('cheung-chuk-shan-amenities', 'cheung-chuk-shan-amenities-building', [292, 111], 3, 'white', 'ivory', [136.6, 1573]),
  // Campus 136 and the east end of 292 agree on the court-side wing.
  // The surveyed block ends at the adjoining west wall.
  {
    id: 'cheung-chuk-shan-east', name: 'Cheung Chuk Shan east wing', osmIds: [136],
    ring: [[172, 1560], [147, 1560], [148, 1592], [172, 1592]],
    h: 15.4, floors: 3, wall: 'white', accent: 'ivory', core: [162, 1577], blocksWalks: true,
  },
  unitedSite('tsang-shiu-tim-building', 'tsang-shiu-tim', [289, 52], 4, 'ivory', 'white', [-5, 1630.2]),
  {
    ...unitedSite('adam-schall-residence', 'adam-schall-residence', [348, 94], 3, 'white', 'trim', [119, 1482.3]),
    // Harbour Dispatch U5, survey 82943. Both light wells reach the podium.
    courts: [
      [[125, 1489], [125, 1485], [127, 1485], [127, 1472], [139, 1472], [139, 1489]],
      [[113, 1489], [99, 1489], [99, 1472], [111, 1472], [111, 1485], [113, 1485]],
    ],
  },
  unitedSite('bethlehem-hall', 'bethlehem-hall', [288, 70], 5, 'mint', 'mintDeep', [179.6, 1530.4]),
  unitedSite('chan-chun-ha-hostel', 'chan-chun-ha-hostel', [37, 43, 290], 9, 'ivory', 'white', [41, 1474.4]),
  unitedSite('hang-seng-hall', 'hang-seng', [293, 238], 6, 'ivory', 'mintDeep', [51.5, 1366.1]),
];

// Working extents for the plaza between the mapped paths and residences.
const PLAZA_LOWER = [[19, 1496], [46, 1496], [46, 1510], [63, 1510], [63, 1519], [19, 1519]];
const PLAZA_UPPER = ringBox(19, 1526, 63, 1535);
const UC_PLAZA = [...PLAZA_LOWER.slice(0, 4), ...PLAZA_UPPER.slice(2)];

export const NEW_ASIA_BUILDINGS = [
  exclusion('humanities-building', NA_HUMANITIES_RING, { osmIds: [10, 266], name: 'Humanities Building' }),
  exclusion('cheng-ming-building', NA_CHENG_MING_RING, { osmIds: [32, 265], name: 'Cheng Ming Building' }),
  exclusion('chien-mu-library', NA_CHIEN_MU_RING, { osmIds: [268, 33], name: "Ch'ien Mu Library" }),
  exclusion('mei-yun-tang', NA_MEI_YUN_RING, { osmIds: [209, 409], name: 'Mei Yun Tang' }),
  exclusion('leung-hung-kee-staff-student-centre', NA_STAFF_CENTRE_RING, {
    osmIds: [131, 264], name: 'Staff Student Centre – Leung Hung Kee Building',
  }),
  exclusion('friendship-lodge', NA_FRIENDSHIP_RING, { osmIds: [35, 267], name: 'Friendship Lodge' }),
  exclusion('xuesi-hall', NA_XUESI_RING, { osmIds: [347, 36], name: 'Xuesi Hall' }),
  exclusion('chih-hsing-hall', NA_CHIH_HSING_RING, { osmIds: [114, 263], name: 'Chih Hsing Hall' }),
  exclusion('grace-tien-hall', NA_GRACE_TIEN_RING, { osmIds: [132, 231, 271], name: 'Grace Tien Hall' }),
  exclusion('daisy-li-hall', NA_DAISY_LI_RING, { osmIds: [78, 208, 269], name: 'Daisy Li Hall' }),
];

// CUHK landmark 23 occupies the bank on the east side of United Crescent.
// Keep the clear path to its west separate from the rock pool.
export const UNITED_CASCADE = [
  [63.48,1595.6], [64.1,1593.8], [69.3,1592.8], [71.2,1595.2],
  [71.2,1600.8], [69.3,1602.4], [64.1,1602], [63.48,1600.2],
];

export const NA_UC_EXCLUSIONS = [
  ...NEW_ASIA_BUILDINGS,
  exclusion('new-asia-circular-plaza', NA_PLAZA_RING, {
    name: 'New Asia Amphitheatre / Round Square',
  }),
  exclusion('new-asia-water-tower', NA_WATER_TOWER_RING, {
    osmIds: [205], name: 'New Asia Water Tower', radius: 8,
  }),
  exclusion('pavilion-of-harmony', NA_PAVILION_RING, {
    name: 'Pavilion of Harmony', radius: 14,
  }),
  ...UNITED_SITES.map(({ id, ring, osmIds, name, blocksWalks }) => exclusion(id, ring, { osmIds, name, blocksWalks })),
  exclusion('united-water-tower', [
    [75.65,1587.27], [82.19,1587.35], [82.09,1595.27], [75.54,1595.18],
  ], {
    osmIds: [169], name: 'United College Water Tower', radius: 8,
  }),
  exclusion('united-college-plaza', UC_PLAZA, {
    osmIds: [51], name: 'United College plaza / Si Yuan Amphitheatre',
  }),
  exclusion('united-college-tennis-courts', TENNIS_TERRACE, {
    name: 'United College Tennis Courts', radius: 22,
  }),
];

function labelAt(id, text, east, south, heightM, extra = {}) {
  const [x, z] = surveyToScene(east, south);
  return {
    id,
    text,
    survey: [east, south],
    heightM,
    pos: [x, heightM * SCALE, z],
    ...extra,
  };
}

/** Landmark pill anchors. `pos` y is metres above local ground; callers add getGroundY. */
export const NA_UC_LABELS = [
  labelAt('new-asia', 'New Asia College', 400, 1548, 18, { band: 'far', priority: 6 }),
  labelAt('chien-mu', "Ch'ien Mu Library", 416.5, 1522.0, 16, { band: 'far', priority: 12 }),
  labelAt('cheng-ming', 'Cheng Ming Building', 361.2, 1540.25, 14, { band: 'far', priority: 13 }),
  labelAt('humanities', 'Humanities Building', 372.17, 1498.36, 16, { band: 'far', priority: 14 }),
  labelAt('na-plaza', 'New Asia College Amphitheatre', 392.5, 1562.7, 8, { band: 'far', priority: 15 }),
  labelAt('xuesi', 'Xuesi Hall', 526.6, 1511.71, 16, { band: 'far', priority: 16 }),
  labelAt('chih-hsing', 'Chih Hsing Hall', 581.85, 1549.21, 18, { band: 'far', priority: 17 }),
  labelAt('mei-yun', 'Mei Yun Tang', 396.29, 1651.18, 18, { band: 'far', priority: 17 }),
  labelAt('united', 'United College', 70, 1568, 18, { band: 'far', priority: 7 }),
  labelAt('tc-cheng', 'T.C. Cheng Building', 20.52, 1546.59, 18, { band: 'far', priority: 18 }),
  labelAt('wu-chung', 'Wu Chung Library', 32, 1585, 16, { band: 'far', priority: 19 }),
  labelAt('tsang-shiu-tim', 'Tsang Shiu Tim Building', 6.86, 1630.07, 16, { band: 'far', priority: 19 }),
  labelAt('cheung-chuk-shan', 'Cheung Chuk Shan Amenities', 121.41, 1574.96, 16, { band: 'far', priority: 20 }),
  labelAt('si-yuan', 'Si Yuan Amenities Centre', 7.8, 1552.6, 8, { band: 'far', priority: 21 }),
  labelAt('uc-plaza', 'United College Plaza', 52, 1518, 8, { band: 'far', priority: 22 }),
  labelAt('adam-schall', 'Adam Schall Residence', 118.37, 1481.97, 16, { band: 'far', priority: 23 }),
  labelAt('uc-tennis', 'United College Tennis Courts', -114.85, 1662.02, 6, { band: 'far', priority: 24 }),
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function makeTerrainSampler(terrain, datum = DATUM_M) {
  if (!terrain || !terrain.elev) return null;
  const { east0, south0, step, cols, rows, elev, water } = terrain;
  function at(grid, i, j) {
    const ii = Math.max(0, Math.min(cols - 1, i));
    const jj = Math.max(0, Math.min(rows - 1, j));
    return grid[jj * cols + ii];
  }
  function sample(east, south) {
    const u = (east - east0) / step;
    const v = (south - south0) / step;
    const i = Math.floor(u);
    const j = Math.floor(v);
    const fu = u - i;
    const fv = v - j;
    const h = lerp(
      lerp(at(elev, i, j), at(elev, i + 1, j), fu),
      lerp(at(elev, i, j + 1), at(elev, i + 1, j + 1), fu),
      fv,
    );
    const w = water
      ? lerp(
        lerp(at(water, i, j), at(water, i + 1, j), fu),
        lerp(at(water, i, j + 1), at(water, i + 1, j + 1), fu),
        fv,
      )
      : 0;
    return { elev: h, water: w };
  }
  function sceneHeight(east, south) {
    const { elev: h, water: w } = sample(east, south);
    if (w > 0.55) return -0.55;
    return (h - datum) * SCALE;
  }
  return { sample, sceneHeight };
}

function resolveGroundY(helpers) {
  const data = helpers.campusData || helpers.data || helpers.campus || null;
  const terrain = helpers.terrain || (data && data.terrain) || null;
  const datum = (data && data.hero && data.hero.datumElevM) || helpers.datumElevM || DATUM_M;
  const sampler = helpers.sampler || makeTerrainSampler(terrain, datum);
  return function getGroundY(x, z) {
    if (typeof helpers.getGroundY === 'function') {
      const y = helpers.getGroundY(x, z);
      if (Number.isFinite(y)) return y;
    }
    if (sampler) {
      const [east, south] = sceneToSurvey(x, z);
      return sampler.sceneHeight(east, south);
    }
    return 68;
  };
}

function mat(THREE, color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.78,
    metalness: opts.metalness ?? 0.04,
    ...opts.extra,
  });
}

function glass(THREE, color = 0x7aa8b8, opacity = 0.78) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.16,
    metalness: 0.22,
    transparent: opacity < 0.98,
    opacity,
    depthWrite: opacity >= 0.55,
  });
}

function addMesh(parent, mesh, cast = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cyl(THREE, parent, rTop, rBot, h, material, x, y, z, segs = 16, cast = true) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), material);
  mesh.position.set(x, y, z);
  return addMesh(parent, mesh, cast);
}

function makePalette(THREE) {
  return {
    cream: mat(THREE, 0xe8e0d2, { roughness: 0.74 }),
    ivory: mat(THREE, 0xf3eee4, { roughness: 0.68 }),
    white: mat(THREE, 0xf4f1ea, { roughness: 0.64 }),
    sand: mat(THREE, 0xd9cbb6, { roughness: 0.76 }),
    stone: mat(THREE, 0xcfc6b4, { roughness: 0.8 }),
    stoneDark: mat(THREE, 0x8a7a66, { roughness: 0.86 }),
    warm: mat(THREE, 0xe4d3bc, { roughness: 0.72 }),
    ochre: mat(THREE, 0xc9a06a, { roughness: 0.7 }),
    terracotta: mat(THREE, 0xc47a52, { roughness: 0.68 }),
    mint: mat(THREE, 0xd5e0d2, { roughness: 0.7 }),
    mintDeep: mat(THREE, 0xb7c9b4, { roughness: 0.72 }),
    trim: mat(THREE, 0xd8d0c4, { roughness: 0.7 }),
    roof: mat(THREE, 0xb7b0a4, { roughness: 0.82 }),
    slate: mat(THREE, 0x5c656c, { roughness: 0.62 }),
    fin: mat(THREE, 0xece7dc, { roughness: 0.66 }),
    finBlue: mat(THREE, 0x8ea0aa, { roughness: 0.58 }),
    glass: glass(THREE, 0x6f9aaa, 0.8),
    glassDeep: glass(THREE, 0x3d5c6a, 0.88),
    glassLite: glass(THREE, 0xa9cdd6, 0.42),
    glassRoof: glass(THREE, 0xd5e8ee, 0.28),
    pave: mat(THREE, 0xd4c8b4, { roughness: 0.9 }),
    paveLite: mat(THREE, 0xe6dcc8, { roughness: 0.88 }),
    paveGrey: mat(THREE, 0xb9b6ae, { roughness: 0.9 }),
    step: mat(THREE, 0xcbb89a, { roughness: 0.86 }),
    lawn: mat(THREE, 0x7d955c, { roughness: 0.92 }),
    lawnLite: mat(THREE, 0x8aaa64, { roughness: 0.9 }),
    leaf: mat(THREE, 0x6f9a58, { roughness: 0.86 }),
    leafDark: mat(THREE, 0x4f7a42, { roughness: 0.86 }),
    bark: mat(THREE, 0x6b4a2e, { roughness: 0.9 }),
    bamboo: mat(THREE, 0x7a9a4a, { roughness: 0.8 }),
    concrete: mat(THREE, 0xc9c3b6, { roughness: 0.8 }),
    rawTower: mat(THREE, 0xcfc6b4, { roughness: 0.78 }),
    rawTowerLite: mat(THREE, 0xddd4c4, { roughness: 0.72 }),
    rawTowerDark: mat(THREE, 0x9e9688, { roughness: 0.84 }),
    ladyTower: mat(THREE, 0xb9b6ae, { roughness: 0.88 }),
    ladyTowerBand: mat(THREE, 0x918e88, { roughness: 0.9 }),
    recessedGlass: glass(THREE, 0x304d5b, 1),
    timber: mat(THREE, 0x3d2a1c, { roughness: 0.68 }),
    pine: mat(THREE, 0x1f4a2c, { roughness: 0.88 }),
    skyMirror: new THREE.MeshStandardMaterial({
      color: 0x6ebfd0,
      roughness: 0.01,
      metalness: 0.84,
      transparent: true,
      opacity: 0.97,
      envMapIntensity: 3.6,
    }),
    limestone: mat(THREE, 0xe4d8c4, { roughness: 0.62 }),
    cypress: mat(THREE, 0x1a3d28, { roughness: 0.86 }),
    cascade: mat(THREE, 0x586e51, { roughness: 0.18, metalness: 0.12 }),
    bronze: mat(THREE, 0x8b6746, { roughness: 0.42, metalness: 0.38 }),
    plaque: mat(THREE, 0xd8c48a, { roughness: 0.4, metalness: 0.28 }),
    metal: mat(THREE, 0xc5c0b4, { roughness: 0.38, metalness: 0.42 }),
    poolDeck: mat(THREE, 0x6d675e, { roughness: 0.72 }),
    poolWater: new THREE.MeshStandardMaterial({
      color: 0x1b2a32,
      roughness: 0.08,
      metalness: 0.42,
      transparent: true,
      opacity: 0.88,
    }),
    poolRim: mat(THREE, 0x8d8980, { roughness: 0.55 }),
    courtGreen: mat(THREE, 0x3d7a45, { roughness: 0.74, extra: { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 } }),
    courtClay: mat(THREE, 0xb45a3c, { roughness: 0.76, extra: { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 } }),
    ivy: mat(THREE, 0x4f7a3c, { roughness: 0.9 }),
  };
}

function addTree(THREE, parent, mats, x, y, z, scale = 1) {
  cyl(THREE, parent, 0.1 * scale, 0.16 * scale, 1.35 * scale, mats.bark, x, y + 0.68 * scale, z, 6);
  const leaf = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.05 * scale, 0),
    scale > 1.08 ? mats.leafDark : mats.leaf,
  );
  leaf.position.set(x, y + 1.72 * scale, z);
  leaf.scale.set(1, 0.86, 1);
  addMesh(parent, leaf, true);
}

function placeAt(group, east, south, getGroundY) {
  const [x, z] = surveyToScene(east, south);
  const y = getGroundY(x, z);
  group.position.set(x, y, z);
  return { x, y, z };
}

function localRingFromSurvey(ring, east, south) {
  const [cx, cz] = surveyToScene(east, south);
  return ring.map(([e, s]) => {
    const [x, z] = surveyToScene(e, s);
    return [x - cx, z - cz];
  });
}

function insetLocalRing(local, scale) {
  return local.map(([x, z]) => [x * scale, z * scale]);
}

function outwardNormal(local, a, b, winding) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz) || 1;
  let nx = dz / len;
  let nz = -dx / len;
  const mx = (a[0] + b[0]) * 0.5;
  const mz = (a[1] + b[1]) * 0.5;
  if ((winding ?? (nx * mx + nz * mz)) < 0) {
    nx = -nx;
    nz = -nz;
  }
  return [nx, nz, len];
}

function addRingWindows(THREE, parent, local, y0, height, floors, glassMat, frameMat) {
  const pitch = height / Math.max(1, floors);
  for (let i = 0; i < local.length; i++) {
    const a = local[i];
    const b = local[(i + 1) % local.length];
    const [nx, nz, len] = outwardNormal(local, a, b, parent.userData.winding);
    if (len < 2.4) continue;
    const cols = Math.max(1, Math.round(len / 1.85));
    const yaw = Math.atan2(nx, nz);
    for (let j = 0; j < floors; j++) {
      const y = y0 + (j + 0.52) * pitch;
      for (let c = 0; c < cols; c++) {
        const t = (c + 0.5) / cols;
        const x = a[0] + (b[0] - a[0]) * t + nx * 0.05;
        const z = a[1] + (b[1] - a[1]) * t + nz * 0.05;
        const frame = box(THREE, parent, Math.min(1.15, len / cols * 0.62), pitch * 0.46, 0.08, frameMat, x, y, z, false);
        frame.rotation.y = yaw;
        const glassPane = box(THREE, parent, Math.min(0.92, len / cols * 0.48), pitch * 0.34, 0.05, glassMat, x + nx * 0.03, y, z + nz * 0.03, false);
        glassPane.rotation.y = yaw;
      }
    }
  }
}

function addRingRibbons(THREE, parent, mats, local, y0, height, floors, paneH = 0.62, minLen = 4.2) {
  const pitch = height / Math.max(1, floors);
  for (let i = 0; i < local.length; i++) {
    const a = local[i];
    const b = local[(i + 1) % local.length];
    const [nx, nz, len] = outwardNormal(local, a, b, parent.userData.winding);
    if (len < minLen) continue;
    const yaw = Math.atan2(nx, nz);
    const mx = (a[0] + b[0]) * 0.5 + nx * 0.06;
    const mz = (a[1] + b[1]) * 0.5 + nz * 0.06;
    for (let j = 0; j < floors; j++) {
      const y = y0 + (j + 0.55) * pitch;
      const band = box(THREE, parent, len * 0.9, paneH, 0.08, mats.glassDeep, mx, y, mz, false);
      band.rotation.y = yaw;
    }
  }
}

function addRingFins(THREE, parent, mats, local, y, h, minLen = 6.4, spacing = 1.15) {
  for (let i = 0; i < local.length; i++) {
    const a = local[i];
    const b = local[(i + 1) % local.length];
    const [nx, nz, len] = outwardNormal(local, a, b, parent.userData.winding);
    if (len < minLen) continue;
    const yaw = Math.atan2(nx, nz);
    const count = Math.max(2, Math.round(len / spacing));
    for (let c = 0; c <= count; c++) {
      const t = c / count;
      const x = a[0] + (b[0] - a[0]) * t + nx * 0.16;
      const z = a[1] + (b[1] - a[1]) * t + nz * 0.16;
      const fin = box(THREE, parent, 0.14, h, 0.28, mats.fin, x, y, z, false);
      fin.rotation.y = yaw;
    }
  }
}

function addRingColonnade(THREE, parent, mats, local, y, minSouth = true) {
  for (let i = 0; i < local.length; i++) {
    const a = local[i];
    const b = local[(i + 1) % local.length];
    const [nx, nz, len] = outwardNormal(local, a, b, parent.userData.winding);
    if (len < 4.2) continue;
    if (minSouth && nz < 0.2) continue;
    const count = Math.max(2, Math.round(len / 2.3));
    for (let c = 0; c < count; c++) {
      const t = (c + 0.5) / count;
      const x = a[0] + (b[0] - a[0]) * t + nx * 0.55;
      const z = a[1] + (b[1] - a[1]) * t + nz * 0.55;
      cyl(THREE, parent, 0.16, 0.18, y * 2, mats.white, x, y, z, 8);
    }
  }
}

function hideLegacyCollegeHeroes(root) {
  const names = new Set(['pavilion-of-harmony', 'new-asia-water-tower', 'united-water-tower']);
  // The roadside arch is supplied by the host map, not constructed by this module.
  // Move only explicitly named gate groups; never translate road or sign meshes.
  const gateNames = new Set([
    'new-asia-gate', 'new-asia-stone-gate', 'new-asia-road-gate',
    'new-asia-entrance-gate', 'new-asia-entrance-arch', 'new-asia-college-gate',
  ]);
  const relocatedGates = new WeakSet();
  const [gateX, gateZ] = surveyToScene(410.0, 1574.0);
  const hide = () => {
    const host = root.parent;
    if (!host) return false;
    let found = false;
    host.traverse((obj) => {
      const gateKey = (obj.name || '').trim().toLowerCase().replace(/[ _]+/g, '-');
      if (obj.isGroup && gateNames.has(gateKey) && !relocatedGates.has(obj)) {
        // The eastern Round Square verge is beyond the amphitheatre's outer
        // radius. Preserve the original arch heading and local ground clearance.
        let ancestor = obj.parent;
        while (ancestor && ancestor !== root && !relocatedGates.has(ancestor)) ancestor = ancestor.parent;
        if (!ancestor && obj.parent) {
          const oldPos = obj.position.clone();
          obj.parent.localToWorld(oldPos);
          root.worldToLocal(oldPos);
          const ground = root.userData.getGroundY;
          const clearance = Math.max(0, Math.min(1.5, oldPos.y - ground(oldPos.x, oldPos.z)));
          const target = oldPos.clone().set(gateX, ground(gateX, gateZ) + clearance, gateZ);
          root.localToWorld(target);
          obj.parent.worldToLocal(target);
          obj.position.copy(target);
          obj.updateMatrix();
          relocatedGates.add(obj);
        }
      }
      if (!names.has(obj.name)) return;
      let p = obj;
      let ours = false;
      while (p) {
        if (p === root) {
          ours = true;
          break;
        }
        p = p.parent;
      }
      if (!ours && obj.visible) {
        obj.visible = false;
        found = true;
      } else if (!ours) {
        found = true;
      }
    });
    return found;
  };
  hide();
  let tries = 0;
  const timer = setInterval(() => {
    tries += 1;
    hide();
    if (tries > 40) clearInterval(timer);
  }, 120);
}

// LandsD 7-NE-17C-17, B391893127401063A0. Work in metres and mPD.
// The tank overhangs both sides of the shaft, which has a slight skew.
function buildUnitedWaterTower(THREE, mats) {
  const g = new THREE.Group();
  g.name = 'united-water-tower';
  const [x,z] = surveyToScene(78.865,1591.27);
  g.position.set(x,-DATUM_M*SCALE,z);
  g.rotation.y = -.013;
  g.scale.setScalar(SCALE);
  const block = (w,h,d,m,x,y,z) => box(THREE,g,w,h,d,m,x,y,z,false);
  const concrete = mats.ladyTower, joint = mats.ladyTowerBand;
  // A continuous extruded elevation gives the tank its curved underside
  // and leaves the side faces flat, as in CUHK landmark photograph 25.
  const profile = new THREE.Shape();
  profile.moveTo(-3.274,145);
  profile.lineTo(-3.274,173.26);
  profile.bezierCurveTo(-3.274,175.52,-4.66,176.22,-6.69,176.22);
  profile.lineTo(-6.69,181.47);
  profile.quadraticCurveTo(-5.63,181.51,-5.52,182.54);
  profile.lineTo(4.86,182.54);
  profile.quadraticCurveTo(4.95,181.47,6.17,181.43);
  profile.lineTo(6.17,176.22);
  profile.bezierCurveTo(4.32,176.22,3.274,175.45,3.274,173.26);
  profile.lineTo(3.274,145);
  profile.closePath();
  const body = new THREE.ExtrudeGeometry(profile,{depth:7.91,bevelEnabled:false,curveSegments:10});
  body.translate(0,0,-3.955);
  addMesh(g,new THREE.Mesh(body,concrete));

  // Narrow vertical channels in the north and south faces. The concrete
  // between them is proud of the two dark reveals in the photograph.
  for (const side of [-1,1]) {
    for (const u of [-1.22,1.22]) {
      block(.235,30,.035,mats.stoneDark,u,160,side*3.973);
      for (let j=0;j<10;j++) block(.24,.12,.09,joint,u,149+j*2.65,side*4.01);
    }
    block(2.21,30,.16,concrete,0,160,side*4.02);
    for (let i=0;i<19;i++) {
      const y=149.3+i*1.32;
      block(2.23,.022,.025,joint,0,y,side*4.104);
      block(.026,.024,7.91,joint,side*3.28,y,0);
    }
    for (let i=0;i<5;i++) {
      const y=176.92+i*1.01;
      block(12.86,.033,.025,joint,-.26,y,side*3.96);
      block(.025,.033,7.91,joint,side<0?-6.69:6.17,y,0);
    }
  }
  // Recessed central roof walk, raised end covers and perimeter guard.
  block(9.99,.04,7.5,joint,-.33,182.55,0);
  for (const u of [-3.74,3.1]) block(3.06,.13,7.22,concrete,u,182.615,0);
  for (const side of [-1,1]) {
    const e=-.33+side*5.15;
    for (const h of [183,183.47]) {
      block(10.37,.058,.064,mats.metal,-.33,h,side*3.91);
      block(.064,.058,7.88,mats.metal,e,h,0);
    }
    for (let i=0;i<=5;i++) block(.068,1,.068,mats.metal,-5.48+2.06*i,183,side*3.91);
    for (let i=1;i<=3;i++) block(.068,1,.068,mats.metal,e,183,-3.91+1.955*i);
  }
  return g;
}

// The Cascade is a three-drop waterfall behind United Crescent. The
// official photograph (CUHK landmark 23) shows a dark pool, branching
// streams and irregular ledges. Its map pin is an approach, so fit the
// concealed rocks to the bank between the path and the tower terrace.
function buildUnitedCascade(THREE, mats) {
  const g = new THREE.Group();
  g.name = 'united-cascade';
  const [x,z] = surveyToScene(0,1598);
  g.position.set(x,-DATUM_M*SCALE,z);
  g.scale.setScalar(SCALE);
  // A single flat-shaded mesh for weathered granite, moss and shrubs.
  const faces=[], shades=[], tint=new THREE.Color();
  const rock=[0x706150,0x756555,0x54443d,0x887564,0x69574b,0x51453e];
  const foliage=[0x43633a,0x385731,0x617c3d,0x628344];
  const stone=new THREE.DodecahedronGeometry(1,0).attributes.position;
  function lump(e,h,s,w,r,d,colors=rock) {
    const a=e*1.71+s*37, co=Math.cos(a), si=Math.sin(a);
    for(let i=0;i<stone.count;i++) {
      const x=stone.getX(i)*co-stone.getZ(i)*si, z=stone.getZ(i)*co+stone.getX(i)*si;
      const y=stone.getY(i)+.09*x-.075*z;
      faces.push(e+w*x,h+r*y,s+d*z);
      if(i%3===0) tint.setHex(colors[Math.floor(Math.abs(a))%colors.length])
        .multiplyScalar(.98+.135*Math.sin(i+a));
      shades.push(tint.r,tint.g,tint.b);
    }
  }
  // Deeply set stones anchor the face to the terrain at each level.
  for(let j=0;j<5;j++) {
    for(let k=-2;k<=2;k++) {
      lump(66.99+j*.57+.17*Math.cos(k+j),139.75+j*1.57,k*1.61,
        1.52,1.5,1.48);
    }
  }
  for (const [e,h,s,w,r,d] of [
    [68.72,147.05,-.76,1.29,.43,1.69], [67.61,145.21,-.31,1.52,.43,1.77],
    [66.62,143.15,.13,1.54,.5,1.95], [66.88,142.73,1.91,1.63,.43,1.4],
  ]) lump(e,h,s,w,r,d);
  for(const side of [-1,1]) {
    for(let i=0;i<6;i++) {
      const e=64.61+i*.98, s=side*(3.1+.37*Math.cos(i)), h=139.72+Math.max(0,i-1)*1.48;
      lump(e,h,s,.68,.79,.94);
      lump(e-.11,h+.4,s-.37*side,.88,.81,.91,foliage);
      lump(e-.38,h+.83,s+.07*side,.5,.49,.61,foliage);
    }
    for(let j=0;j<5;j++) lump(68.23+.14*j,146.92+.093*j,side*2.1+.4*Math.sin(j),.49,.56,.49,foliage);
  }
  // Trailing greenery in the shaded crevices beside the upper ledges.
  for (const [e,h,s] of [[67.77,147.31,-1.88],[66.36,145.34,-1.61],[66.39,143.5,2.5]]) {
    for (let i=0;i<6;i++) {
      const size=.26-i*.023;
      lump(e-.088*i,h-.21*i,s+.11*Math.cos(i*1.7),size,.26,size*1.18,foliage);
    }
  }
  // The bottom pool and a low planted rim face the pavement.
  for(let i=0;i<22;i++) {
    const t=2*Math.PI*i/22, e=65.78+1.95*Math.cos(t), s=3.25*Math.sin(t);
    lump(e,139.48,s,.37,.56,.66);
    if(i%3) lump(e+.1,139.86,s,.39,.39,.52,foliage);
  }
  cyl(THREE,g,1,1,.51,mats.cascade,65.78,139.43,0,30,false).scale.set(2.02,1,3.26);

  // Each falling sheet starts flat on its lip and narrows as it drops.
  const water=[], highlights=[];
  function spill(e,h,s,run,drop,width,drift) {
    const p=(i,k)=>{
      const t=i/10, u=k/12-.5;
      const thread=.021*Math.sin(38*u+3*t);
      return [e-run*t-thread,h-drop*t*t,s+drift*t+width*u*(1-.22*t)+t*thread];
    };
    for(let i=0;i<10;i++) for(let k=0;k<12;k++) {
      const a=p(i,k), b=p(i+1,k), c=p(i+1,k+1), d=p(i,k+1);
      water.push(...a,...b,...c,...a,...c,...d);
      // Broken highlights on the outer threads and a darker, misty tail.
      const sheen=.88+.12*Math.sin(k*8.8+i*.33+e)+.05*Math.cos(4*i+k*2);
      tint.setHex(k===0 || k===11 ? 0xadc5bc : 0xe3eae5)
        .multiplyScalar(sheen*(1-.35*Math.pow(i/9,3)));
      for(let j=0;j<6;j++) highlights.push(tint.r,tint.g,tint.b);
    }
    for(let j=0;j<8;j++) {
      const size=.12+.058*Math.cos(j*4.6);
      lump(e-run+.11*Math.sin(5*j),h-drop+.13,s+drift*1.02+width*(j/7-.5),
        drop>3 ? size*2.2 : size,size*.73,size*1.45,[0xe5f2ec,0xb8d5cf]);
    }
  }
  spill(68.4,147.49,-.91,1.43,1.99,.66,.04);
  spill(68.4,147.46,-.09,1.42,1.94,.26,.29);
  spill(67.19,145.68,-.29,1.32,2.18,1.33,.39);
  spill(67.27,145.66,.79,1.22,2.31,.17,.23);
  spill(66.09,143.61,.98,1.24,4.05,1.04,.38);
  spill(66.18,143.65,-1.15,1.14,4.1,.24,-.22);
  for(const [positions,colors,flow] of [[faces,shades,false],[water,highlights,true]]) {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness: flow ? .28 : .9,
      side: flow ? THREE.DoubleSide : THREE.FrontSide});
    addMesh(g,new THREE.Mesh(geometry,material),!flow);
  }
  return g;
}

// Distances on the façades are in metres from a survey edge and down from
// the roof. A common datum keeps the courses level on the downhill sides.
// CEDD 7-NE-17C surface returns set the main decks, not the tallest aerial
// or lift room. Give each building its own roof instead of generic kits.
function newAsiaBlock(THREE, mats, getGroundY, name, ring, elevation) {
  const g = seatSurveyMass(THREE, getGroundY, ring, 3);
  g.name = name;
  const { ground, local } = g.userData;
  const roof = Math.max((elevation - DATUM_M) * SCALE - ground.maxY, 4 * SCALE);
  const bottom = (roof + ground.maxY - ground.minY) / SCALE + 1.5;
  const at = ([x, z]) => [(x - ground.east) * SCALE, (z - ground.south) * SCALE];
  const y = depth => roof - depth * SCALE;
  const positions = [], colors = [], indices = [];
  const tint = new THREE.Color();

  function slab(points, top, base, material, holes = []) {
    const outline = points === ring ? local : points.map(at);
    const mesh = extrudeLocalRing(THREE, outline, (base - top) * SCALE, material, true,
      holes.map(hole => hole.map(at)));
    mesh.position.y = y(base);
    g.add(mesh);
  }

  function block(x, z, width, depth, height, top, material, angle = 0) {
    const [u, v] = at([x, z]);
    const mesh = box(THREE, g, width * SCALE, height * SCALE, depth * SCALE, material,
      u, y(top + height / 2), v);
    mesh.rotation.y = angle;
    return mesh;
  }

  // Keep thin reveals, spandrels and individual panes in a single buffer.
  // Projecting courses, parapets, fins and hoods retain real depth.
  function edges(points = ring, courtyard = false) {
    const winding = points.reduce((sum, [x, z], i) => {
      const [ex, ez] = points[(i + 1) % points.length];
      return sum + x * ez - z * ex;
    }, 0) * (courtyard ? -1 : 1);
    return points.map((a, i) => {
      const b = points[(i + 1) % points.length];
      const [nx, nz, length] = outwardNormal(points, a, b, winding);
      const dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length;
      const angle = Math.atan2(nx, nz);
      function panel(x, top, w, h, color, offset = .05) {
        const [u, v] = at([a[0] + dx * x + nx * offset, a[1] + dz * x + nz * offset]);
        const du = nz * w * SCALE / 2, dv = -nx * w * SCALE / 2;
        const first = positions.length / 3;
        positions.push(u - du, y(top), v - dv, u - du, y(top + h), v - dv,
          u + du, y(top + h), v + dv, u + du, y(top), v + dv);
        indices.push(first, first + 1, first + 2, first + 2, first + 3, first);
        tint.setHex(color);
        for (let j = 0; j < 4; j++) colors.push(tint.r, tint.g, tint.b);
      }
      function rib(x, top, w, h, depth, material = mats.white) {
        const d = depth / 2 - .02;
        block(a[0] + dx * x + nx * d, a[1] + dz * x + nz * d,
          w, depth, h, top, material, angle);
      }
      function bays(pitch, fn) {
        const n = Math.max(1, Math.round(length / pitch));
        for (let j = 0; j < n; j++) fn((j + .5) * length / n, length / n, j);
      }
      function coping(top = 0) {
        block(a[0] + dx * length / 2 - nx * .07, a[1] + dz * length / 2 - nz * .07,
          length + .1, .23, .46, top - .41, mats.white, angle);
      }
      const project = (x, z) => (x - a[0]) * dx + (z - a[1]) * dz;
      const grade = (x, z) => (roof + ground.maxY - getGroundY(...surveyToScene(x, z))) / SCALE;
      const street = x => grade(a[0] + dx * x, a[1] + dz * x);
      function entry(east, south, width, cover = mats.trim, level = grade(east, south)) {
        const x = project(east, south);
        panel(x, level - 2.95, width, 3.45, 0x24353e, .18);
        for (const s of [-1, 1]) {
          rib(x + s * (width / 2 + .08), level - 2.9, .22, 3.45, .41, mats.concrete);
          panel(x + s * width * .21, level - 2.58, width * .37, 2.85, 0x4c7378, .2);
          panel(x + s * width * .41, level - 2.76, .085, 3, 0xc8ced0, .22);
          panel(x + s * .17, level - 1.33, .056, .54, 0xd9d9c7, .24);
        }
        panel(x, level - 2.65, width, .1, 0xc8ced0, .22);
        rib(x, level - 3.17, width + .5, .28, 1.4, cover);
      }
      return { length, mid: length / 2, panel, rib, bays, coping, entry, project, grade, street };
    });
  }

  function finish() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    addMesh(g, new THREE.Mesh(geo, mat(THREE, 0xffffff, { extra: { vertexColors: true } })), false);
    return g;
  }

  function mass(wall = mats.white, holes = []) {
    slab(ring, .14, bottom, wall, holes);
    slab(ring, 0, .14, mats.roof, holes);
  }
  return { g, mass, slab, block, edges, bottom, finish };
}

// CUHK campus photos 82–85. The five raised studio bays at Cheng Ming
// have a different rhythm from the narrow teaching-room lights below.
function buildChengMing(THREE, mats, getGroundY) {
  const b = newAsiaBlock(THREE, mats, getGroundY, 'cheng-ming-building', NA_CHENG_MING_RING, 157.4);
  b.mass();
  const walls = b.edges();
  for (const [i, wall] of walls.entries()) {
    const { length, mid, panel, rib, bays } = wall;
    wall.coping();
    if (i % 2) {
      rib(mid, 2.8, length, 14, .1, mats.trim);
      continue;
    }
    for (let f = 0; f < 4; f++) {
      const t = 1.2 + f * 3.64;
      panel(mid, t, length - .45, .54, 0x38505c);
      panel(mid, t + 2.12, length - .45, .44, 0x637880);
      bays(2.65, (x, step, j) => {
        panel(x, t, step - .2, 1.3, j % 3 === 0 ? 0x5f7c84 : 0x3b535e, .07);
        panel(x, t, .09, 1.3, 0xa4adad, .1);
      });
      rib(mid, t + 2.63, length, .28, .63, mats.finBlue);
    }
    for (let j = 0; j <= 10; j++) rib(.16 + (length - .32) * j / 10, .12, .31, 15.6, .56, mats.concrete);
  }
  for (let i = 0; i < 5; i++) {
    const x = 340.1 + i * 10.58, z = 1543.76 - i * .15;
    b.block(x, z, 8.6, 7.7, 2.48, -2.46, mats.white);
    b.block(x, z + 3.86, 7.24, .09, 1.26, -2.28, mats.recessedGlass);
    b.block(x, z + 3.91, 7.65, .45, .46, -2.69, mats.slate);
  }
  walls[0].entry(350.42, 1548.4, 5, mats.trim, 157.4 - 142.9);
  return b.finish();
}

function buildChienMuLibrary(THREE, mats, getGroundY) {
  const b = newAsiaBlock(THREE, mats, getGroundY, 'chien-mu-library', NA_CHIEN_MU_RING, 156.2);
  const well = ringBox(413.5, 1515, 422, 1528);
  // Set the central light well down one floor. The projecting west bay
  // has twin square reveals, a solid apron and a recessed entrance below.
  b.slab(NA_CHIEN_MU_RING, 4.22, b.bottom, mats.ivory);
  b.slab(well, 4.05, 4.22, mats.slate);
  b.slab(NA_CHIEN_MU_RING, .16, 4.22, mats.white, [well]);
  b.slab(NA_CHIEN_MU_RING, 0, .16, mats.roof, [well]);
  const walls = b.edges();
  for (const wall of [...walls, ...b.edges(well, true)]) {
    const { length, mid, panel, rib, bays } = wall;
    wall.coping();
    for (const t of length > 25 ? [1.54, 6.64, 12, 16.8] : [1.54]) {
      panel(mid, t, length - 1, 2.35, 0x2d444e);
      bays(1.5, (x, step, j) => {
        if (!j || x > length - 1) return;
        panel(x, t + .68, step - .12, 1.57, 0x4f6c75, .075);
      });
      rib(mid, t + 2.36, length, .44, .48);
    }
  }
  const front = walls[3];
  front.rib(16, -.8, 13.1, 6.3, 1.2);
  for (const x of [12.95, 19.05]) {
    b.block(399.81, 1506 + x, .09, 1.83, 1.83, 2.6, mats.trim);
    b.block(399.75, 1506 + x, .1, 1.23, 1.23, 2.91, mats.recessedGlass);
  }
  front.rib(16, 5.5, 30.6, .68, 1.34);
  // Keep the overhang above the door head across the whole landing.
  front.rib(16, 6.23, 26.5, 2.82, .4);
  for (const x of [3, 9.5, 12.2, 19.8, 22.5, 29]) front.rib(x, 9.93, .48, 4.96, .76);
  front.entry(400.5, 1522, 5.7, mats.trim, 156.2 - 143.88);
  b.block(406.6, 1522, 8.5, 14.1, 2.03, -2, mats.concrete);
  b.block(406.6, 1522, 8.9, 14.5, .2, -2.2, mats.white);
  b.block(417.4, 1509, 8.3, 4.9, 4.1, -4.08, mats.trim);
  for (let j = 0; j < 3; j++) b.block(418.4, 1530.5 + j * 2.41, 23, 2.04, .5, -.48, mats.slate);
  return b.finish();
}

// Open switchback on the north wall of the eastern lecture rooms. LandsD
// 7-NE-17C, B394853136901063A0. The mesh resolves the landings and parapets.
// Tread counts interpolate the rise between each pair of landings.
const FIRE_WEST = 405.05, FIRE_EAST = 412.17, FIRE_FRONT = 1485.37, FIRE_BACK = 1487.57;
const TURN_WEST = 407.53, TURN_EAST = 410.67, DIVIDER = 1486.53;
const FIRE_LEVELS = [137.90, 139.60, 141.76, 143.83, 145.99];

// The general building footprint follows the roof. Leave the recessed
// service bay and the external stair open up to their ground-floor walls.
export function humanitiesRecess(e, s, pad) {
  return (e > 387.44 + pad && e < 391.26 - pad && s > 1486 && s < 1494.11 - pad)
    || (e > FIRE_WEST && e < FIRE_EAST && s > FIRE_FRONT - 1 && s < FIRE_BACK - pad);
}

export function humanitiesBlocked(e, s, feet) {
  // The old roof line sits behind the lower windows and stair tower.
  // Stop at the actual walls, including the columns inside the gallery.
  if (s >= 1487.35 && s < 1497 && e > 326.8 && e < 415.69) {
    if (e >= 391.04) return true;
    if (e < 357.02 && s >= 1495.69) return true;
    if (e >= 357.02 && e < 360.53 && s >= 1491.16 && (e < 357.74 || e > 359.82)) return true;
    if (e >= 360.53 && e <= 387.66 && s >= 1491.53) return true;
    if (Math.abs(s-1491.75) < .45 && (Math.abs(e-387.59) < .37 || Math.abs(e-391.11) < .37)) return true;
  }
  if (e < FIRE_WEST - .18 || e > FIRE_EAST + .18 || s < FIRE_FRONT - .18 || s > FIRE_BACK) return false;
  // The outside wall opens only at the foot of the stair. Upper landings
  // occupy the same plan position. Turn around the centre wall at each end.
  if (e < FIRE_WEST + .22 || e > FIRE_EAST - .22) return true;
  if (s < FIRE_FRONT + .23) return e > TURN_WEST - .18 || feet > (FIRE_LEVELS[0] + .6 - DATUM_M) * SCALE;
  return e >= TURN_WEST - .17 && e <= TURN_EAST + .17 && Math.abs(s - DIVIDER) < .19;
}

// Vertical profiles use the same survey frame as the façades. A mitred
// profile leaves no open corners between the inclined cheeks and landings.
function humanitiesProfile(THREE, group, points, south, depth, material) {
  const [east,level] = points[0];
  const shape = new THREE.Shape();
  shape.moveTo(0,0);
  for (const [x,h] of points.slice(1)) shape.lineTo((x-east)*SCALE,(h-level)*SCALE);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {depth:depth*SCALE, bevelEnabled:false});
  const mesh = addMesh(group, new THREE.Mesh(geometry,material));
  const [x,z] = surveyToScene(east,south);
  mesh.position.set(x,(level-DATUM_M)*SCALE,z).sub(group.position);
}

function humanitiesEscape(THREE, b, mats, roof, north) {
  const deck = (l, r, a, z, h, d = .21) => {
    b.block((l+r)/2, (a+z)/2, r-l, z-a, d, roof-h, mats.paveGrey).userData.walkDeck = 'bridge';
  };
  const middle = (FIRE_BACK+FIRE_FRONT)/2;
  for (const [i,h] of FIRE_LEVELS.entries()) {
    const west = i % 2 === 0;
    const l = west ? FIRE_WEST : TURN_EAST, r = west ? TURN_WEST : FIRE_EAST;
    deck(l,r,FIRE_FRONT,FIRE_BACK,h);
    if (i > 0) b.block((l+r)/2, FIRE_FRONT+.08, r-l, .16, 1.07, roof-h-1.06, mats.fin);
    b.block(west ? l+.08 : r-.08, middle, .16, FIRE_BACK-FIRE_FRONT, 1.07, roof-h-1.06, mats.ivory);
    if (west) {
      const door = north.project(406.25,FIRE_BACK);
      north.panel(door, roof-h-2.36, 1.39, 2.36, 0x384651);
      north.panel(door, roof-h-2.26, 1.25, 2.26, 0x626e73, .07);
      north.panel(door-.48, roof-h-1.1, .12, .26, 0xe2ddd0, .09);
    }
    if (!i) continue;
    const base = FIRE_LEVELS[i-1], count = [0,10,13,12,13][i];
    const from = west ? TURN_EAST : TURN_WEST, to = west ? TURN_WEST : TURN_EAST;
    const a = west ? FIRE_FRONT : DIVIDER, z = west ? DIVIDER : FIRE_BACK;
    for (let j=0; j<count; j++) {
      const p = from+(to-from)*j/count, q = from+(to-from)*(j+1)/count;
      deck(Math.min(p,q),Math.max(p,q),a+.01,z-.01,base+(h-base)*(j+1)/count,.22);
    }
    // The inner flight backs directly onto the lecture-room wall.
    for (const s of west ? [a,z-.072] : [a]) {
      humanitiesProfile(THREE, b.g, [[from,base-.21],[from,base+1.06],
        [to,h+1.06],[to,h-.21]], s,s===FIRE_FRONT ? .15 : .072,west ? mats.fin : mats.concrete);
    }
    humanitiesProfile(THREE, b.g, [[from,base-.23],[from,base-.02],
      [to,h-.02],[to,h-.23]], a+.07,z-a-.14,mats.paveGrey);
  }
}

function buildHumanities(THREE, mats, getGroundY) {
  const roof = 155.1, street = 137.9;
  const b = newAsiaBlock(THREE, mats, getGroundY, 'humanities-building', NA_HUMANITIES_RING, roof);
  // The court is two levels above New Asia Circle. Follow the textured
  // LandsD model at street level, where roof outlines close up the recesses
  // beside the tall stair, the service bay and the external escape.
  const west = [[391.26,1505],[391.26,1494.11],[387.44,1494.11],[387.44,1491.75],
    [360.35,1491.75],[360.35,1492.26],[357.2,1492.26],[357.2,1495.91],
    [327,1495.91], ...NA_HUMANITIES_RING.slice(15)];
  const east = [[391.26,1505], ...NA_HUMANITIES_RING.slice(1,4),
    [415.47,1499.61],[415.47,FIRE_BACK],[391.26,FIRE_BACK]];
  for (const [outline, drop] of [[west, 0], [east, 4.82]]) {
    b.slab(outline, drop + .16, b.bottom, mats.white);
    b.slab(outline, drop, drop + .16, mats.roof);
  }

  // Keep the campus-side ribbon windows, court entrance and ramp landing.
  const walls = b.edges();
  for (const i of [0,1,2,3,14,15,16,17]) {
    const { panel, length, mid, rib, bays, coping } = walls[i];
    const lower = i < 10;
    coping(lower ? 4.82 : 0);
    if (length < 10) continue;
    for (let f = lower ? 1 : 0; f < 5; f++) {
      const top = 1.5 + 3.7 * f;
      panel(mid, top, length - 1.1, 1.45, 0x3b545f);
      bays(2, x => panel(x, top, .11, 1.45, 0xb6c2c5, .08));
      // At the west end the lower sills must clear the ascending handrail.
      const besideStair = i === 14 && f >= 2;
      rib(mid, top + 1.44, length, .64, besideStair ? .11 : .58, mats.ivory);
      rib(mid, top - .16, length, .15, besideStair ? .11 : .48, mats.trim);
    }
    if (length > 20) {
      for (const x of [.4, length - .4]) rib(x, -.7, .77, 17.35, .85);
    }
  }
  walls[17].entry(389.4, 1505.55, 4, mats.trim, roof - 144.65);
  b.block(334.4, 1502.7, 8.5, 5.7, 1.32, -1.31, mats.trim);
  b.block(343.7, 1502.7, 6.36, 3.2, .83, -.82, mats.slate);

  // North window groups and split units as seen from the lay-by. Set the
  // lower apertures from the street rather than mirroring the south bands.
  const back = b.edges(west), lecture = b.edges(east)[5];
  function openings(wall, first, bays, pitch, levels, eastWing = false) {
    for (const [floor, h] of levels.entries()) {
      const top = roof-h;
      for (let j=0; j<bays; j++) {
        if ((eastWing && (j===6 || (floor===2 && j===7))) ||
            (!eastWing && h>151 && (j===3 || j===7))) continue;
        const x = first + j*pitch, w = pitch-.35;
        wall.panel(x,top,w,1.81,0x25333d);
        for (const d of [-1,1]) wall.panel(x+d*w/4,top+.42,w/2-.1,1.31,
          (floor+j)%3 ? 0x41565e : 0x647884,.07);
        wall.panel(x,top+.32,w,.09,0xd8d7cf,.08);
        wall.panel(x,top,.075,1.8,0x979d9e,.09);
        wall.rib(x,top+1.8,w+.08,.087,.19,mats.trim);
      }
    }
  }
  openings(back[7],1.46,11,2.72,[152.56,149.88,146.54,143.17]);
  openings(back[3],1.42,10,2.69,[151.13,147.87,144.24,141.88],true);
  openings(lecture,11.95,5,2.72,[144.64]);
  for (const [h,units] of [[149.44,[1,2,4,6,8,9]], [145.87,[2,4,5,7]], [142.52,[3,4,6,8,9]]]) {
    for (const i of units) {
      const x = 1.19+i*2.69;
      back[3].rib(x,roof-h,.98,.73,.44,mats.trim);
      for (let j=-2; j<=2; j++) back[3].panel(x+.08*j,roof-h+.12,.055,.48,0x687478,.44);
    }
  }
  b.block(373.9,1491.58,26.98,.54,2.91,.5,mats.slate);
  b.block(373.9,1491.58,27.1,.76,.22,.26,mats.white);
  for (let i=0; i<7; i++) b.block(360.55+i*4.43,1491.25,.15,.2,2.98,.43,mats.trim);
  for (let i=0; i<6; i++) {
    for (const d of [.9,2.31,3.56]) {
      back[3].panel(26.89-i*4.43-d,.78,1.11,2.02,i%2 ? 0x405363 : 0x495d68,.46);
    }
  }
  back[7].rib(back[7].mid,-1.03,back[7].length,2.13,.65,mats.ivory);
  for (const x of [1.49,4.21,6.93,9.65]) back[7].panel(x,14.06,2.27,.45,0x596775);

  // The lower doors are distinct from the upper entrance by the lawn.
  // LandsD 150001140 and 150001027, approaches at e344.82 and e358.62.
  function streetDoor(wall,e,width) {
    const x = wall.project(e,1492), t = roof-street;
    wall.panel(x,t-2.47,width,2.47,0x24343c);
    for (const d of [-1,1]) {
      wall.panel(x+d*width/4,t-2.34,width/2-.11,2.27,0x47616d,.065);
      wall.panel(x+d*.12,t-1.3,.055,.58,0xe6dfd3,.079);
    }
  }
  streetDoor(back[7],344.82,2.56);
  streetDoor(back[5],358.62,1.96);
  for (const e of [357.37,360.18]) b.block(e,1492.81,.34,2.9,roof-137,0,mats.white);
  b.block(358.78,1493.17,3.16,3.6,16.25,roof-156.67,mats.ivory);
  for (let i=0; i<5; i++) b.block(358.78,1491.33,2.52,.09,.24,.84+3.27*i,mats.slate);

  // Recess beneath the service gallery. Keep the flat apron level with
  // the parking court and outside the reach of the flanking columns.
  b.block(389.35,1491.62,3.82,5,.28,roof-street,mats.paveGrey).userData.walkDeck = 'terrace';
  b.block(389.35,1493,3.82,2.46,10.2,.3,mats.slate);
  back[1].panel(1.91,roof-142.41,3.33,4.51,0x344047);
  for (const e of [387.59,391.11]) b.block(e,1491.75,.3,.46,16.9,.27,mats.ivory);
  for (const h of [142.86,146.32,150.74]) b.block(389.35,1491.68,3.82,.4,.95,roof-h,mats.paveGrey);
  b.block(389.35,1490.58,3.82,2.92,.21,roof-150.95,mats.white);
  b.block(389.35,1489.2,3.82,.16,.93,roof-151.87,mats.trim);
  b.block(393.55,1500.22,4.11,2.64,9.11,roof-159.34,mats.concrete);
  b.block(393.55,1500.22,4.17,2.7,.96,roof-160.04,mats.trim);

  // Folded lecture-room parapet, east service ledge and return stair.
  humanitiesProfile(THREE, b.g, [[391.26,149.5],[391.26,150.28],[394.2,153.15],
    [401,151.12],[408,151.12],[415.47,153],[415.47,149.5]],1487.51,.31,mats.white);
  b.block(416.98,1493.61,3.03,11.99,3.95,roof-147.6,mats.concrete);
  b.block(417.07,1493.61,3.32,12.1,.25,roof-143.7,mats.white);
  b.block(406.76,1497.5,3.13,3.3,4.82,.03,mats.concrete);
  humanitiesEscape(THREE, b, mats, roof, lecture);
  return b.finish();
}

function buildMeiYunTang(THREE, mats, getGroundY) {
  // This hostel postdates the surface survey. Follow the exposed white
  // fins and double-height glass entrance in CDO's hostel photograph.
  const b = newAsiaBlock(THREE, mats, getGroundY, 'mei-yun-tang', NA_MEI_YUN_RING, 151);
  b.mass();
  const walls = b.edges();
  walls.forEach(({ length, panel, rib, coping, bays }, i) => {
    coping();
    if (length < 5) return;
    const glazed = i === 15 || i === 16;
    bays(glazed ? 1.7 : 2.96, (x, step, j) => {
      for (let f = 0; f < 8; f++) {
        const t = 1.76 + 3.46 * f;
        if (glazed && f >= 2 && f < 5) {
          panel(x, t - 1.1, step - .09, 3.44, 0x63848a);
        } else {
          panel(x, t, step * .55, 1.68, j % 4 === 0 ? 0x607782 : 0x405a66);
          panel(x, t + .57, step * .55, .08, 0xb9c5c9, .08);
        }
      }
      if (length > 9) rib(x - step / 2 + .11, -.34, .21, 27.91, glazed ? .35 : .67);
    });
  });
  walls[15].entry(388.9, 1643.6, 4.7);
  b.block(397.5, 1655.4, 8.3, 6.9, 2.04, -2.02, mats.white);
  for (let j = 0; j < 4; j++) {
    b.block(445, 1646.42 + j * 2.46, 16.45, 1.9, .46, -.44, mats.slate, -.17);
  }
  return b.finish();
}

function buildStaffStudentCentre(THREE, mats, getGroundY) {
  const roof = 158.2;
  const b = newAsiaBlock(THREE, mats, getGroundY, 'leung-hung-kee', NA_STAFF_CENTRE_RING, roof);
  // LandsD 7-NE-17C, B396073128501063A0. The sports hall overhangs a
  // recessed gallery. Its soffit is at 150.7 mPD, above the 148.2 m podium.
  const hall = ringBox(476.7, 1564, 511.2, 1592.5);
  const podium = [[510, 1564.67], [478.45, 1564.67], ...NA_STAFF_CENTRE_RING.slice(8)];
  b.slab(podium, 10.2, b.bottom, mats.ivory);
  b.slab(podium, 10, 10.2, mats.roof);
  b.slab(ringBox(478.45, 1564.67, 510, 1592), 7.5, 10, mats.slate);
  b.slab(hall, .16, 7.5, mats.white);
  b.slab(hall, 0, .16, mats.ivory);
  b.edges(hall).forEach(({ length, mid, panel, coping }) => {
    coping();
    for (const t of [1.4, 6.6]) panel(mid, t, length, .055, 0xbcbab6);
  });
  const walls = b.edges();
  walls.forEach(({ length, mid, panel, bays, rib }, i) => {
    if (length < 4 || i <= 7) return;
    // The two street-level doors are one floor below the lawn entrance.
    const door = i === 8 ? 479 - 474.18 : i === 12 ? 476.71 - 466 : -5;
    for (const t of [10.65, 14.54]) {
      panel(mid, t, length - .53, 2.98, 0x36414a);
      panel(mid, t + 1.7, length - .54, .74, 0x616569, .07);
      bays(5.5, x => {
        if (t < 14 || Math.abs(x - door) > 2.45) rib(x, t - .62, .37, 3.89, .51);
      });
    }
  });
  walls[8].entry(474.18, 1566.45, 3.9, mats.trim, roof - 140.15);
  walls[12].entry(476.71, 1609.55, 4.3, mats.trim, roof - 139.92);
  b.block(491.5, 1598, 16.5, 9.5, 2.1, 7.9, mats.concrete);
  b.block(474, 1587, 4.04, 8.5, 1.48, 8.52, mats.slate);

  // North elevation in CUHK's Staff Student Centre photograph. Three open
  // bays, a clerestory behind the beams and a green awning above twin doors.
  const front = b.edges(podium)[0];
  const entrance = 493.45, sill = roof - 143.45;
  const x = front.project(entrance, 1564.67);
  const bay = 6;
  for (let i = -2; i <= 3; i++) {
    const e = entrance + (i - .5) * bay;
    b.block(e, 1564.31, .49, .78, b.bottom - 7.5, 7.5, mats.white);
    if (i === 1 || i === 3) continue;
    const c = front.project(e + bay / 2, 1564.67);
    front.panel(c, 8.13, 5.64, .85, 0x372f2e);
    for (let j = -3; j <= 3; j++) front.panel(c + j * .8, 8.21, .73, .66, 0x354958, .07);
    front.rib(c, 9.7, 5.59, 1.42, .55, mats.paveGrey);
    front.rib(c, 11.09, 5.59, .09, .57, mats.slate);
    if (i !== 0) {
      front.panel(c, 11.46, 5.56, 2.54, 0x323d42);
      for (const d of [-1, 1]) front.panel(c + d * 1.38, 11.54, 2.66, 1.43, 0x87989c, .07);
    }
  }
  b.block(487.6, 1564.32, 18.3, .84, .21, sill, mats.paveGrey).userData.walkDeck = 'terrace';
  front.rib(x, 7.5, 2.05, 2.21, .53, mats.concrete);
  front.panel(x, 8.52, 1.82, 1.17, 0xbbbcb7, .53);
  front.panel(x, 8.52, .055, 1.17, 0x787770, .55);
  front.panel(x, sill - 3.05, 5.02, 3.05, 0x1d282d);
  for (const side of [-1, 1]) {
    front.panel(x + side * 2, sill - 2.68, .86, 2.61, 0x526972, .07);
    for (const d of [.4, 1.13]) front.panel(x + side * d, sill - 2.59, .67, 2.49, 0x354850, .07);
    for (const d of [.08, 1.52, 2.49]) front.rib(x + side * d, sill - 2.71, .065, 2.71, .12, mats.trim);
    front.rib(x + side * .2, sill - 1.51, .049, .77, .22, mats.white);
  }
  front.rib(x, sill - 2.76, 5.05, .09, .13, mats.trim);
  const green = mat(THREE, 0x165859);
  const awning = b.block(entrance, 1563.61, 5.47, 1.94, .11, sill - 3.48, green);
  awning.rotation.x = -.17;
  b.block(entrance, 1562.68, 5.47, .09, .15, sill - 3.3, green);
  b.block(entrance, 1562.68, 5.48, .1, .04, sill - 3.2, mats.white);

  // The round stair occupies the east end of the steps. Keep the flue
  // behind it against the hall, not on the leading edge of the cylinder.
  const { g } = b;
  const drum = (south, radius, top, base, material) => {
    const [u, v] = surveyToScene(499.96, south);
    cyl(THREE, g, radius * SCALE, radius * SCALE, (top - base) * SCALE, material,
      u - g.position.x, ((top + base) / 2 - DATUM_M) * SCALE - g.position.y, v - g.position.z, 32);
  };
  b.block(499.96, 1561.46, 6.22, 6.66, b.bottom - 8.45, 8.45, mats.ivory);
  drum(1558.13, 3.13, 152.84, roof - b.bottom, mats.white);
  for (const h of [142.37, 146.47, 150.51]) drum(1558.13, 3.15, h, h - .056, mats.paveGrey);
  drum(1563.05, .5, 159.38, 149.69, mats.trim);
  for (const d of [-.42, .42]) b.block(499.96 + d, 1555.01, .66, .09, .92, 16, mats.finBlue);
  for (const a of [-.14, -.62, -1.1]) {
    const lamp = b.block(499.96 + 3.24 * Math.sin(a), 1558.13 - 3.24 * Math.cos(a),
      .39, .29, .18, 11.53, mats.slate, -a);
    lamp.rotation.x = -.34;
  }
  return b.finish();
}

// The hostels share small paired panes but have different structural
// grids, stair cores and rooflines. Skip each bay at the actual doorway.
function surveyHostel(THREE, mats, getGroundY, spec) {
  const { id, ring, elevation, door, court } = spec;
  const b = newAsiaBlock(THREE, mats, getGroundY, id, ring, elevation);
  const daisy = id === 'daisy-li-hall', xuesi = id === 'xuesi-hall';
  const lodge = id === 'friendship-lodge', grace = id === 'grace-tien-hall';
  const walls = b.edges();
  // A bridge terminates above the hillside. Measure the opening from
  // the finished deck level, not the trench below the window wall.
  const doors = [door, spec.second].filter(Boolean).map(([edge,e,s,mpd,w=4.2]) => ({
    edge, e, s, w, opening: walls[edge].project(e,s),
    sill: mpd != null ? elevation - mpd : walls[edge].grade(e,s),
  }));
  const { sill } = doors[0];
  b.mass(mats.white, court ? [court] : []);
  for (const [i, face] of walls.entries()) {
    const { length, mid, panel, rib, coping, bays, street } = face;
    coping();
    if (length < 4.5) continue;
    const core = xuesi && i === 10;
    if (lodge && (i === 7 || i === 5)) {
      rib(mid, -1.8, length - .48, sill - 1.55, .44);
      continue;
    }
    if (daisy && (i === 4 || i === 8 || i === 1 || i === 7)) {
      panel(mid, 1.63, length * .68, street(mid) - 1.93, 0x687780);
    }
    if (xuesi || court) {
      bays(8.3, (x, step) => rib(x - step / 2 + .16, -.3, .28, street(x), .51, court ? mats.finBlue : mats.white));
    }
    if (core) {
      for (const x of [2.4, 14.6]) rib(x, -.54, 1.75, sill - 2.9, .49);
    }
    if (lodge && length > 6) {
      rib(mid, -.03, length - .3, 1.21, .24, mats.terracotta);
      rib(mid, 1.12, length, .19, .47);
    }
    bays(spec.pitch, (x, step, j) => {
      const level = street(x);
      const coreBay = core && (j === 0 || x > length - step);
      const accent = daisy && Math.abs(x - mid) < length * .33;
      const width = coreBay ? .93 : step * (daisy ? .72 : .76);
      const pitch = spec.storey;
      for (let t = spec.top; t + 1.5 < level; t += pitch) {
        if (doors.some(d => i === d.edge && Math.abs(x - d.opening) < (d.w + width) / 2 && t > d.sill - 5.3)) continue;
        if ((xuesi || court) && !coreBay) panel(x, t - .12, step, 1.8, 0xf2e4c2, .025);
        panel(x, t, width, 1.43, j % 3 ? 0x3d525e : 0x506674, coreBay ? .52 : .07);
        if (!coreBay) {
          panel(x, t, .094, 1.44, 0xd5d3cd, .1);
          panel(x, t + .46, width, .077, 0xb7b8b4, .1);
        }
        if (accent || lodge || grace) {
          rib(x, t - .24, width + .35, .22, .52, accent ? mats.ochre : mats.white);
        }
        if (!daisy && !coreBay) {
          panel(x + width * .33, t + 1.11, .62, .45, 0xcac9c3, .12);
          panel(x + width * .33, t + 1.2, .42, .23, 0x828c90, .14);
        }
      }
    });
  }
  for (const d of doors) walls[d.edge].entry(d.e, d.s, d.w, mats.trim, d.sill);
  if (court) {
    // Open Chih Hsing's original light court all the way to its terrace.
    b.slab(court, 15.76, b.bottom, mats.paveGrey);
    b.edges(court, true).forEach(({ mid, length, panel, coping }) => {
      coping();
      for (let t = 1.2; t < 14; t += 3.36) panel(mid, t, length - .65, 1.52, 0x596871);
    });
    b.block(568.23, 1548, 6.3, 33, 1.28, -1.27, mats.trim);
    b.block(579, 1538.2, 7.2, 3.52, 2.1, -2.08, mats.concrete);
  } else if (xuesi) {
    b.block(524.8, 1513.3, 8, 7.1, 3.19, -3.18, mats.white, -.07);
    b.block(536.7, 1511.9, 4.42, 4.85, 3.66, -3.65, mats.trim, -.15);
    for (const x of [543, 547]) {
      for (const z of [1512.6, 1516.4]) b.block(x, z, 3.6, 3.2, .69, -.67, mats.slate, -.12);
    }
  } else if (daisy) {
    b.block(636.6, 1546.7, 7, 6.8, 4.1, -4.09, mats.concrete);
    b.block(637.65, 1561.5, 5.3, 10.83, .82, -.81, mats.slate);
    b.block(630.5, 1571, 9.1, 5.2, 1.44, -1.43, mats.trim);
  } else if (grace) {
    b.block(619.3, 1518.86, 6, 9.3, 1.07, -1.05, mats.concrete);
    for (let i = 0; i < 6; i++) {
      b.block(622.3 + i * 1.93, 1512.9 - i * 1.93, 8.99, 1.6, .71, -.7, mats.slate, -Math.PI / 4);
    }
  } else {
    b.block(440, 1473, 4.62, 6.59, 2.48, -2.47, mats.white, -.65);
  }
  return b.finish();
}

function buildNewAsiaHostels(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'new-asia-hostels';
  // CUHK campus photo numbers 86–90. The east ends of Grace Tien
  // and Daisy Li are outside 7-NE-17C. Carry their west decks across.
  for (const spec of [
    { id: 'chih-hsing-hall', ring: NA_CHIH_HSING_RING, elevation: 152.4,
      court: ringBox(573.5, 1541.2, 590.7, 1557.3), door: [14, 565.35, 1555.28, 141.28],
      second: [12, 563.35, 1534.23, 141.28, 1.75], pitch: 3.85, storey: 3.36, top: 1.17 },
    { id: 'friendship-lodge', ring: NA_FRIENDSHIP_RING, elevation: 152.4,
      door: [7, 436.61, 1480.91, 138.065, 2.73], pitch: 3.35, storey: 3.32, top: 1.94 },
    { id: 'xuesi-hall', ring: NA_XUESI_RING, elevation: 156.8,
      door: [10, 525, 1518.1], pitch: 3.94, storey: 3.23, top: 1.45 },
    { id: 'grace-tien-hall', ring: NA_GRACE_TIEN_RING, elevation: 137.8,
      door: [7, 630, 1514.9], second: [4, 613.4, 1526.91, 128.87, 2.7], pitch: 3.16, storey: 3.09, top: 1.45 },
    { id: 'daisy-li-hall', ring: NA_DAISY_LI_RING, elevation: 144,
      door: [7, 644.5, 1570.4], pitch: 3.58, storey: 3.38, top: 1.7 },
  ]) g.add(surveyHostel(THREE, mats, getGroundY, spec));

  const plantings = [
    [548, 1540, 1.05], [560, 1574, 1.15],
    // Keep the crown clear of the Grace Tien bridge parapet.
    [604, 1521.65, 1.1], [608, 1578, 1.22], [658, 1524, 1.08],
    [470, 1548, 1.18], [455, 1497, 1.0],
  ];
  for (const [e, s, sc] of plantings) {
    const [x, z] = surveyToScene(e, s);
    addTree(THREE, g, mats, x, getGroundY(x, z), z, sc);
  }
  return g;
}

function buildUnitedSite(THREE, mats, getGroundY, site) {
  const g = seatSurveyMass(THREE, getGroundY, site.ring);
  g.name = site.id;
  const { local, ground } = g.userData;
  // Recesses on the hostel wings can face the centre. Use winding for
  // these walls and their scaled tiers so glazing always faces outside.
  g.userData.winding = Math.sign(local.reduce((sum, [x, z], i) => {
    const next = local[(i + 1) % local.length];
    return sum + x * next[1] - z * next[0];
  }, 0));
  const h = site.h * SCALE;
  const pitch = h / site.floors;
  // Keep party walls flush where a surveyed wing meets its extension.
  const attached = site.id.startsWith('tc-cheng-') || site.id.startsWith('cheung-chuk-shan-');
  addSurveySkirt(THREE, g, mats, local, ground, attached ? 1 : undefined);

  const courts = (site.courts || []).map((ring) => localRingFromSurvey(ring, ground.east, ground.south));
  function slab(ring, y, depth, material) {
    const mesh = extrudeLocalRing(THREE, ring, depth, material, true, courts);
    if (material === mats.roof) mesh.name = site.id + '-roof';
    mesh.position.y = y;
    g.add(mesh);
  }

  if (site.id === 'wu-chung-library') {
    // The survey describes the outermost cantilever. Step the lower
    // floors inward, preserving the corner recesses and clerestory.
    for (const [i, scale] of [0.74, 0.9, 1].entries()) {
      const tier = insetLocalRing(local, scale);
      slab(tier, i * pitch, pitch - 0.32, mats.white);
      addRingRibbons(THREE, g, mats, tier, i * pitch, pitch, 1, 1.25);
      addRingFins(THREE, g, mats, tier, (i + 0.55) * pitch, 1.55, 4, 1.45);
      slab(tier, (i + 1) * pitch - 0.32, 0.32, mats.ivory);
    }
  } else {
    slab(local, 0, h, mats[site.wall]);
    if (site.id === 'cheung-chuk-shan-amenities' || site.id === 'cheung-chuk-shan-east') {
      // Glazed gym above the lower ribbon windows.
      addRingRibbons(THREE, g, mats, local, 0, pitch * 2, 2, 0.8);
      addRingRibbons(THREE, g, mats, local, pitch * 2, pitch, 1, 1.65);
      addRingFins(THREE, g, mats, local, h - pitch / 2, pitch, 6, 2.1);
    } else if (site.id === 'tc-cheng-west') {
      // The short facets around the curved end form a continuous
      // run of narrow panes, without a column at every vertex.
      addRingRibbons(THREE, g, mats, local, 0, h, site.floors, 0.84, 0.9);
      addRingFins(THREE, g, mats, local, h / 2, h, 4.1, 1.8);
      const inner = new THREE.Group();
      // The open court around Release is inside the building clearance
      // polygon. Only its floor, inset from the gallery, permits walking.
      const [cx,cz] = surveyToScene(-15.55,1545.06);
      box(THREE, g, 4.85, .08, 3.04, mats.ivory, cx-g.position.x, .04,
        cz-g.position.z, false).userData.walkDeck = 'passage';
      inner.userData.winding = g.userData.winding;
      g.add(inner);
      addRingRibbons(THREE, inner, mats, courts[0], 0, h, site.floors, 0.84, 2);
    } else if (site.id === 'tc-cheng-building' || site.id === 'tsang-shiu-tim-building') {
      addRingRibbons(THREE, g, mats, local, 0, h, site.floors, 0.84);
      addRingFins(THREE, g, mats, local, h / 2, h, 5, 1.8);
      addRingColonnade(THREE, g, mats, local, pitch / 2, false);
    } else {
      addRingWindows(THREE, g, local, 0, h, site.floors, mats.glassDeep, mats[site.accent]);
      for (const court of courts) {
        const inside = new THREE.Group();
        inside.userData.winding = -Math.sign(court.reduce((sum, [x, z], i) => {
          const [u, v] = court[(i + 1) % court.length];
          return sum + x * v - z * u;
        }, 0));
        g.add(inside);
        addRingWindows(THREE, inside, court, 0, h, site.floors, mats.glassDeep, mats[site.accent]);
      }
      for (let i = 1; i < site.floors; i++) {
        slab(insetLocalRing(local, 1.01), i * pitch, 0.11, mats[site.accent]);
      }
    }
  }
  slab(local, h, 0.15, mats.roof);
  // Place services inside a broad part of each roof, away from its cutouts.
  const [x, z] = surveyToScene(...site.core);
  const dx = x - g.position.x;
  const dz = z - g.position.z;
  box(THREE, g, 3.2, 0.88, 2.4, mats.ivory, dx, h + 0.59, dz);
  box(THREE, g, 3.4, 0.14, 2.6, mats.trim, dx, h + 1.1, dz);
  return g;
}

function buildUnitedPlaza(THREE, mats, getGroundY) {
  // The plaza climbs towards T.C. Cheng. Keep the amphitheatre on the
  // lower landing, clear of the path around Chan Chun Ha and Adam Schall.
  const g = new THREE.Group();
  g.name = 'united-college-plaza';
  const lower = surveyRingGround(getGroundY, PLAZA_LOWER, 1);
  const upper = surveyRingGround(getGroundY, PLAZA_UPPER, 1);
  const floor = lower.maxY + 0.12;
  const rise = upper.maxY + 0.12 - floor;
  const [x, z] = surveyToScene(41, 1519);
  g.position.set(x, floor, z);

  function landing(ring, top, minY, material) {
    const local = localRingFromSurvey(ring, 41, 1519);
    const bottom = minY - floor - 0.65;
    const wall = extrudeLocalRing(THREE, local, top - bottom, mats.stone);
    wall.position.y = bottom;
    g.add(wall);
    const cap = extrudeLocalRing(THREE, local, 0.12, material, false);
    cap.position.y = top;
    g.add(cap);
  }
  landing(PLAZA_LOWER, 0, lower.minY, mats.pave);
  landing(PLAZA_UPPER, rise, upper.minY, mats.paveLite);

  const width = 44 * SCALE;
  const count = Math.max(5, Math.ceil(rise / 0.15));
  const run = 7 * SCALE;
  // Support the full stair and planter strip on the cross slope.
  const foundation = floor - lower.minY + 0.65;
  box(THREE, g, width, foundation + 0.12, run, mats.stone, 0, (0.12 - foundation) / 2, run / 2);
  for (let j = 0; j < count; j++) {
    const height = rise * (j + 1) / count;
    box(THREE, g, 10.4, height, run / count, j % 2 ? mats.step : mats.terracotta,
      0, 0.12 + height / 2, (j + 0.5) * run / count, false);
  }
  for (const side of [-1, 1]) {
    const bed = (width - 10.4) / 2;
    const centre = side * (10.4 + bed) / 2;
    box(THREE, g, bed, rise + 0.16, run, mats.stone, centre, 0.2 + rise / 2, run / 2);
    box(THREE, g, bed - 0.3, 0.08, run - 0.3, mats.lawn, centre, rise + 0.32, run / 2, false);
    for (const dz of [1.1, 2.85]) addTree(THREE, g, mats, centre + side * (dz - 2), rise + 0.36, dz, 1.04);
  }

  const bench = new THREE.Group();
  bench.position.set(-8.5 * SCALE, 0.12, -11.5 * SCALE);
  bench.scale.setScalar(0.47);
  g.add(bench);
  for (let i = 0; i < 7; i++) {
    const r = 5.8 + i * 1.05;
    const seat = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r + 0.08, 0.24 + i * 0.22, 24, 1, false, Math.PI * 1.02, Math.PI * 0.96),
      i % 2 ? mats.paveLite : mats.step,
    );
    seat.position.y = 0.12 + i * 0.11;
    addMesh(bench, seat, false);
  }
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(12.4, 12.4, 2.05, 24, 1, true, Math.PI * 1.05, Math.PI * 0.9),
    mats.stone,
  );
  wall.position.y = 1.025;
  addMesh(bench, wall, true);
  box(THREE, g, 7.8, 0.09, 3.5, mats.lawnLite, 7.1, 0.165, -2.5, false);
  for (const tx of [4.6, 9.4]) addTree(THREE, g, mats, tx, 0.21, -2.5, 1.14);
  return g;
}

function buildTennisCourts(THREE, mats, getGroundY) {
  // Seat both pitches on one terrace, with room behind each baseline.
  const g = seatSurveyMass(THREE, getGroundY, TENNIS_TERRACE, 1);
  g.name = 'united-college-tennis-courts';
  const { local, ground } = g.userData;
  addSurveySkirt(THREE, g, mats, local, ground, 1);
  const deck = extrudeLocalRing(THREE, local, 0.06, mats.courtClay, false);
  deck.name = 'tennis-terrace';
  deck.position.y = 0.14;
  g.add(deck);

  for (const ring of TENNIS_COURTS) {
    const corners = ring.map(([e, s]) => {
      const [x, z] = surveyToScene(e, s);
      return [x - g.position.x, z - g.position.z];
    });
    const pitch = extrudeLocalRing(THREE, corners, 0.045, mats.courtGreen, false);
    pitch.name = 'tennis-pitch';
    pitch.position.y = 0.2;
    g.add(pitch);

    // Local X runs along the doubles sideline. The net crosses it.
    const frame = new THREE.Group();
    const [[x, z], [u, v], [a, b]] = corners;
    frame.position.set((x + a) / 2, 0.279, (z + b) / 2);
    frame.rotation.y = Math.atan2(z - v, u - x);
    g.add(frame);
    const length = 23.77 * SCALE;
    const width = 10.97 * SCALE;
    const singles = 8.23 * SCALE;
    const service = 6.4 * SCALE;
    for (const side of [-1, 1]) {
      box(THREE, frame, 0.108, 0.03, width, mats.white, side * length / 2, 0, 0, false);
      box(THREE, frame, 0.10, 0.03, singles, mats.white, side * service, 0, 0, false);
      for (const w of [width, singles]) {
        box(THREE, frame, length, 0.03, 0.10, mats.white, 0, 0, side * w / 2, false);
      }
      box(THREE, frame, 0.085, 0.62, 0.085, mats.metal, 0, 0.31, side * (width / 2 + 0.28));
    }
    box(THREE, frame, 2 * service, 0.03, 0.10, mats.white, 0, 0, 0, false);
    box(THREE, frame, 0.034, 0.48, width + 0.56, mats.stoneDark, 0, 0.28, 0, false);
    box(THREE, frame, 0.055, 0.05, width + 0.56, mats.white, 0, 0.55, 0, false);
  }

  // Low open rail on the retaining wall at each end of the courts.
  for (const i of [1, 3]) {
    const [x, z] = local[i];
    const [u, v] = local[(i + 1) % local.length];
    const frame = new THREE.Group();
    const span = Math.hypot(u - x, v - z);
    frame.position.set((x + u) / 2, 0.2, (z + v) / 2);
    frame.rotation.y = Math.atan2(z - v, u - x);
    g.add(frame);
    for (let j = 0; j <= 8; j++) {
      box(THREE, frame, 0.08, 1.36, 0.08, mats.metal, (span - 0.24) * (j / 8 - 0.5), 0.68, 0.09);
    }
    box(THREE, frame, span, 0.085, 0.08, mats.metal, 0, 1.33, 0.09);
  }
  return g;
}

function buildUnitedLandscape(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'united-college-landscape';
  const beds = [
    [8, 1608, 16, 8], [78, 1548, 12, 8],
    [20, 1644, 18, 6], [150, 1548, 10, 12],
  ];
  for (const [e, s, wM, dM] of beds) {
    const [x, z] = surveyToScene(e, s);
    box(THREE, g, wM * SCALE, 0.1, dM * SCALE, mats.lawn, x, getGroundY(x, z) + 0.08, z, false);
  }
  // The college courtyard walks now use the routed pavement in
  // campus-roads and campus-links. Flat strips here crossed the library.
  return g;
}

function resolveLabelPositions(getGroundY) {
  return NA_UC_LABELS.map((label) => {
    const [x, , z] = label.pos;
    const y = getGroundY(x, z) + label.heightM * SCALE;
    return { ...label, pos: [x, y, z] };
  });
}

/**
 * Build the New Asia & United College hero group.
 * @param {typeof import('three')} THREE
 * @param {{ getGroundY?: (x:number,z:number)=>number, campusData?: object, terrain?: object, sampler?: object }} helpers
 */
export function createNaUcLandmarks(THREE, helpers = {}) {
  const getGroundY = resolveGroundY(helpers);
  const mats = makePalette(THREE);
  const root = new THREE.Group();
  root.name = 'cuhk-na-uc-landmarks';
  root.add(buildForecourt(THREE), buildCourtWalks(THREE), buildCentreWalks(THREE), buildSouthSteps(THREE));
  root.add(buildNaGrounds(THREE, mats, getGroundY));
  root.add(buildNaPavilion(THREE, mats, getGroundY));
  addNewAsiaSteps(THREE, root, getGroundY);
  root.add(buildHumanities(THREE, mats, getGroundY));
  root.add(buildChengMing(THREE, mats, getGroundY));
  root.add(buildChienMuLibrary(THREE, mats, getGroundY));
  root.add(buildMeiYunTang(THREE, mats, getGroundY));
  root.add(buildStaffStudentCentre(THREE, mats, getGroundY));
  root.add(buildNewAsiaHostels(THREE, mats, getGroundY));
  root.add(buildUnitedWaterTower(THREE, mats), buildUnitedCascade(THREE, mats));
  for (const site of UNITED_SITES) root.add(buildUnitedSite(THREE, mats, getGroundY, site));
  // Si Yuan occupies LG of T.C. Cheng. The south court is open,
  // with trees beyond the through path to the lecture theatres.
  for (const [east, south] of [[-7, 1564], [6, 1565], [15, 1564]]) {
    const [x, z] = surveyToScene(east, south);
    addTree(THREE, root, mats, x, getGroundY(x, z), z, 1.42);
  }
  root.add(buildUnitedPlaza(THREE, mats, getGroundY));
  root.add(buildTennisCourts(THREE, mats, getGroundY));
  root.add(buildUnitedLandscape(THREE, mats, getGroundY));
  root.userData.exclusions = NA_UC_EXCLUSIONS;
  root.userData.labels = resolveLabelPositions(getGroundY);
  root.userData.getGroundY = getGroundY;
  hideLegacyCollegeHeroes(root);
  return root;
}

export function pointInExclusion(east, south, pad = 1.4) {
  for (const item of NA_UC_EXCLUSIONS) {
    const [e0, s0, e1, s1] = item.surveyBox;
    if (east >= e0 - pad && east <= e1 + pad && south >= s0 - pad && south <= s1 + pad) {
      return item.id;
    }
  }
  return null;
}
