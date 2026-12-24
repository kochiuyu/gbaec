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
import { seatSurveyMass, addSurveySkirt, extrudeLocalRing, shapeFromLocalXZ, surveyRingGround } from './survey-building.js';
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
const NA_FRIENDSHIP_RING = [
  [450, 1487], [456, 1478], [435, 1462], [430, 1470], [434, 1473],
  [433, 1475], [437, 1478], [442, 1484], [443, 1482],
];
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
  [370, 1562], [394, 1562], [394, 1586], [370, 1586],
];
const NA_PAVILION_RING = [
  [553, 1509], [575, 1509], [575, 1527], [553, 1527],
];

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

export const NA_UC_EXCLUSIONS = [
  exclusion('humanities-building', NA_HUMANITIES_RING, { osmIds: [10, 266], name: 'Humanities Building' }),
  exclusion('cheng-ming-building', NA_CHENG_MING_RING, { osmIds: [32, 265], name: 'Cheng Ming Building' }),
  exclusion('chien-mu-library', NA_CHIEN_MU_RING, { osmIds: [268, 33], name: "Ch'ien Mu Library" }),
  exclusion('new-asia-circular-plaza', NA_PLAZA_RING, {
    name: 'New Asia Amphitheatre / Round Square',
  }),
  exclusion('new-asia-water-tower', NA_WATER_TOWER_RING, {
    osmIds: [205], name: 'New Asia Water Tower', radius: 8,
  }),
  exclusion('pavilion-of-harmony', NA_PAVILION_RING, {
    name: 'Pavilion of Harmony', radius: 14,
  }),
  exclusion('mei-yun-tang', NA_MEI_YUN_RING, { osmIds: [209, 409], name: 'Mei Yun Tang' }),
  exclusion('leung-hung-kee-staff-student-centre', NA_STAFF_CENTRE_RING, {
    osmIds: [131, 264], name: 'Staff Student Centre – Leung Hung Kee Building',
  }),
  exclusion('friendship-lodge', NA_FRIENDSHIP_RING, { osmIds: [35, 267], name: 'Friendship Lodge' }),
  exclusion('xuesi-hall', NA_XUESI_RING, { osmIds: [347, 36], name: 'Xuesi Hall' }),
  exclusion('chih-hsing-hall', NA_CHIH_HSING_RING, { osmIds: [114, 263], name: 'Chih Hsing Hall' }),
  exclusion('grace-tien-hall', NA_GRACE_TIEN_RING, { osmIds: [132, 231, 271], name: 'Grace Tien Hall' }),
  exclusion('daisy-li-hall', NA_DAISY_LI_RING, { osmIds: [78, 208, 269], name: 'Daisy Li Hall' }),
  ...UNITED_SITES.map(({ id, ring, osmIds, name, blocksWalks }) => exclusion(id, ring, { osmIds, name, blocksWalks })),
  exclusion('united-water-tower', ringBox(70.5, 1585.5, 84.5, 1597.5), {
    osmIds: [169], name: 'United College Water Tower', radius: 8,
  }),
  exclusion('united-college-plaza', UC_PLAZA, {
    osmIds: [51], name: 'United College plaza / Si Yuan Amphitheatre',
  }),
  exclusion('si-yuan-amenities-centre', ringBox(-8.0, 1554.0, 28.0, 1572.0), {
    name: 'Si Yuan Amenities Centre',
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
  labelAt('na-plaza', 'New Asia Amphitheatre', 382, 1574, 8, { band: 'far', priority: 15 }),
  labelAt('xuesi', 'Xuesi Hall', 526.6, 1511.71, 16, { band: 'far', priority: 16 }),
  labelAt('chih-hsing', 'Chih Hsing Hall', 581.85, 1549.21, 18, { band: 'far', priority: 17 }),
  labelAt('mei-yun', 'Mei Yun Tang', 396.29, 1651.18, 18, { band: 'far', priority: 17 }),
  labelAt('united', 'United College', 70, 1568, 18, { band: 'far', priority: 7 }),
  labelAt('tc-cheng', 'T.C. Cheng Building', 20.52, 1546.59, 18, { band: 'far', priority: 18 }),
  labelAt('wu-chung', 'Wu Chung Library', 32, 1585, 16, { band: 'far', priority: 19 }),
  labelAt('tsang-shiu-tim', 'Tsang Shiu Tim Building', 6.86, 1630.07, 16, { band: 'far', priority: 19 }),
  labelAt('cheung-chuk-shan', 'Cheung Chuk Shan Amenities', 121.41, 1574.96, 16, { band: 'far', priority: 20 }),
  labelAt('si-yuan', 'Si Yuan Amenities Centre', 10, 1562, 8, { band: 'far', priority: 21 }),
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

function box(THREE, parent, w, h, d, material, x, y, z, cast = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return addMesh(parent, mesh, cast);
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
    ladyTower: mat(THREE, 0xc4beb4, { roughness: 0.88 }),
    ladyTowerBand: mat(THREE, 0xb5afa5, { roughness: 0.9 }),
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
    cascade: new THREE.MeshStandardMaterial({
      color: 0x4aa8b8,
      roughness: 0.08,
      metalness: 0.28,
      transparent: true,
      opacity: 0.82,
    }),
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

function addPine(THREE, parent, mats, x, y, z, scale = 1.4) {
  cyl(THREE, parent, 0.08 * scale, 0.15 * scale, 2.5 * scale, mats.bark, x, y + 1.25 * scale, z, 7);
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry((1.2 - i * 0.24) * scale, 1.4 * scale, 8), mats.pine);
    cone.position.set(x + (i === 1 ? 0.12 : 0), y + (2.2 + i * 0.9) * scale, z);
    addMesh(parent, cone, true);
  }
}

function addBanyan(THREE, parent, mats, x, y, z, scale = 1.6) {
  cyl(THREE, parent, 0.22 * scale, 0.38 * scale, 2.4 * scale, mats.bark, x, y + 1.2 * scale, z, 8);
  const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(2.15 * scale, 1), mats.leafDark);
  canopy.position.set(x, y + 3.15 * scale, z);
  canopy.scale.set(1.15, 0.78, 1.1);
  addMesh(parent, canopy, true);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    cyl(
      THREE, parent, 0.025, 0.03, 1.6 * scale, mats.bark,
      x + Math.cos(a) * 0.7 * scale, y + 2.1 * scale, z + Math.sin(a) * 0.7 * scale, 5, false,
    );
  }
}

function windowGrid(THREE, parent, mats, w, d, floors, cols, y0, pitch, glassMat = mats.glassDeep) {
  const paneH = Math.min(0.7, pitch * 0.4);
  const paneW = Math.max(0.26, ((w - 1.1) / Math.max(2, cols)) * 0.58);
  for (let f = 0; f < floors; f++) {
    const yy = y0 + f * pitch;
    for (let c = 0; c < cols; c++) {
      const xx = -w / 2 + 0.65 + (c + 0.5) * ((w - 1.3) / cols);
      box(THREE, parent, paneW, paneH, 0.07, glassMat, xx, yy, d / 2 + 0.04, false);
      box(THREE, parent, paneW, paneH, 0.07, glassMat, xx, yy, -d / 2 - 0.04, false);
    }
    const sideCols = Math.max(2, Math.round(cols * 0.55));
    for (let c = 0; c < sideCols; c++) {
      const zz = -d / 2 + 0.65 + (c + 0.5) * ((d - 1.3) / sideCols);
      box(THREE, parent, 0.07, paneH, paneW, glassMat, w / 2 + 0.04, yy, zz, false);
      box(THREE, parent, 0.07, paneH, paneW, glassMat, -w / 2 - 0.04, yy, zz, false);
    }
  }
}

function addCypress(THREE, parent, mats, x, y, z, scale = 1.2) {
  cyl(THREE, parent, 0.07 * scale, 0.1 * scale, 0.7 * scale, mats.bark, x, y + 0.35 * scale, z, 6);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.42 * scale, 3.4 * scale, 8), mats.cypress);
  crown.position.set(x, y + 2.15 * scale, z);
  addMesh(parent, crown, true);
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

function addSurveyRoof(THREE, group, mats, local, y) {
  const roof = new THREE.Mesh(new THREE.ShapeGeometry(shapeFromLocalXZ(THREE, local)), mats.roof);
  roof.rotateX(-Math.PI / 2);
  roof.position.y = y;
  addMesh(group, roof, false);
  const trim = extrudeLocalRing(THREE, insetLocalRing(local, 1.02), 0.14, mats.trim, false);
  trim.position.y = y;
  group.add(trim);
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

function stairFlight(THREE, parent, mats, w, steps, x, z0, dir = 1) {
  for (let i = 0; i < steps; i++) {
    box(
      THREE, parent, w, 0.14, 0.58,
      i % 2 ? mats.step : mats.paveLite,
      x, 0.08 + i * 0.14, z0 + dir * i * 0.5, false,
    );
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

function buildNewAsiaWaterTower(THREE, mats, getGroundY) {
  const g = seatSurveyMass(THREE, getGroundY, NA_WATER_TOWER_RING);
  g.name = 'new-asia-water-tower';
  addSurveySkirt(THREE, g, mats, g.userData.local, g.userData.ground);
  const h = 38.2 * SCALE;

  // Gentleman Tower: board-formed T-shaft, twin front pipes, hollow stair slots, rigid tank.
  box(THREE, g, 4.15, h - 9.4, 4.55, mats.rawTower, 0, (h - 9.4) / 2, 0);
  for (let i = -10; i <= 10; i++) {
    box(THREE, g, 0.12, h - 10.4, 0.2, mats.rawTowerDark, i * 0.2, (h - 10.4) / 2, 2.34, false);
    box(THREE, g, 0.12, h - 10.4, 0.2, mats.rawTowerDark, i * 0.2, (h - 10.4) / 2, -2.34, false);
    box(THREE, g, 0.2, h - 10.4, 0.12, mats.rawTowerDark, 2.14, (h - 10.4) / 2, i * 0.24, false);
    box(THREE, g, 0.2, h - 10.4, 0.12, mats.rawTowerDark, -2.14, (h - 10.4) / 2, i * 0.24, false);
  }
  box(THREE, g, 1.85, h - 10.2, 0.32, mats.rawTowerDark, 0, (h - 10.2) / 2, 2.42, false);
  for (const yy of [5.2, 9.2, 13.2, 17.2]) {
    box(THREE, g, 1.38, 1.8, 0.12, mats.glassDeep, 0, yy, 2.52, false);
  }
  cyl(THREE, g, 1.18, 1.28, h - 1.4, mats.rawTowerLite, -1.78, (h - 1.4) / 2, 2.48, 28);
  cyl(THREE, g, 1.18, 1.28, h - 1.4, mats.rawTowerLite, 1.78, (h - 1.4) / 2, 2.48, 28);
  box(THREE, g, 17.6, 9.2, 10.2, mats.rawTower, 0, h - 3.35, 0);
  const chamfer = box(THREE, g, 14.8, 2.45, 9.4, mats.rawTowerDark, 0, h - 8.15, 0, false);
  chamfer.rotation.x = 0.34;
  box(THREE, g, 18.0, 0.34, 10.6, mats.rawTowerLite, 0, h + 0.48, 0, false);
  box(THREE, g, 11.7, 0.46, 0.18, mats.rawTowerDark, 0, h - 0.12, 3.72, false);
  box(THREE, g, 11.7, 0.46, 0.18, mats.rawTowerDark, 0, h - 0.12, -3.72, false);
  // Top observation gallery railing.
  box(THREE, g, 12.2, 0.08, 0.08, mats.metal, 0, h + 0.78, 4.15, false);
  box(THREE, g, 12.2, 0.08, 0.08, mats.metal, 0, h + 0.78, -4.15, false);
  box(THREE, g, 0.08, 0.08, 8.2, mats.metal, 6.05, h + 0.78, 0, false);
  box(THREE, g, 0.08, 0.08, 8.2, mats.metal, -6.05, h + 0.78, 0, false);
  for (const sx of [-5.8, -2.9, 0, 2.9, 5.8]) {
    box(THREE, g, 0.08, 0.88, 0.08, mats.metal, sx, h + 0.5, 4.15, false);
    box(THREE, g, 0.08, 0.88, 0.08, mats.metal, sx, h + 0.5, -4.15, false);
  }
  for (const sz of [-3.4, -1.7, 1.7, 3.4]) {
    box(THREE, g, 0.08, 0.88, 0.08, mats.metal, 6.05, h + 0.5, sz, false);
    box(THREE, g, 0.08, 0.88, 0.08, mats.metal, -6.05, h + 0.5, sz, false);
  }
  cyl(THREE, g, 0.05, 0.05, 2.8, mats.metal, 0, h + 1.58, 0, 6, false);

  box(THREE, g, 5.6, 0.3, 5.8, mats.stone, 0, 0.15, 0, false);
  box(THREE, g, 0.7, 1.55, 0.42, mats.bronze, 2.7, 0.95, 2.9);
  addPine(THREE, g, mats, -3.8, 0.2, 3.1, 1.2);
  addPine(THREE, g, mats, 3.6, 0.2, -3.2, 1.12);
  return g;
}

function buildUnitedWaterTower(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'united-water-tower';
  placeAt(g, 77.5, 1591.5, getGroundY);
  const h = 36.4 * SCALE;

  // Lady Tower: weathered warm-grey concrete, with shallow horizontal formwork joints.
  box(THREE, g, 3.35, h - 8.6, 3.85, mats.ladyTower, 0, (h - 8.6) / 2, 0);
  for (let yy = 0.82; yy < h - 9.0; yy += 0.76) {
    box(THREE, g, 3.41, 0.045, 3.91, mats.ladyTowerBand, 0, yy, 0, false);
  }
  for (const sx of [-0.95, -0.48, 0, 0.48, 0.95]) {
    box(THREE, g, 0.12, h - 9.0, 0.52, mats.rawTowerDark, sx, (h - 9.0) / 2, 1.9, false);
    box(THREE, g, 0.12, h - 9.0, 0.52, mats.rawTowerDark, sx, (h - 9.0) / 2, -1.9, false);
  }
  const left = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 1.95, 5.4, 28, 1, false, 0, Math.PI), mats.ladyTower);
  left.rotation.z = Math.PI / 2;
  left.position.set(-3.15, h - 6.25, 0);
  addMesh(g, left, true);
  const right = left.clone();
  right.position.x = 3.15;
  right.rotation.z = -Math.PI / 2;
  addMesh(g, right, true);
  box(THREE, g, 13.4, 6.25, 7.25, mats.ladyTower, 0, h - 2.85, 0);
  // Narrow casting lifts wrap the tank without obscuring the curved shoulders.
  for (let i = 0; i < 8; i++) {
    box(THREE, g, 13.48, 0.055, 7.33, mats.ladyTowerBand, 0, h - 5.55 + i * 0.74, 0, false);
  }
  box(THREE, g, 13.56, 0.16, 7.41, mats.concrete, 0, h + 0.19, 0, false);
  box(THREE, g, 12.6, 0.26, 7.25, mats.rawTowerLite, 0, h + 0.22, 0, false);
  box(THREE, g, 8.2, 0.08, 0.08, mats.metal, 0, h + 0.56, 3.05, false);
  box(THREE, g, 8.2, 0.08, 0.08, mats.metal, 0, h + 0.56, -3.05, false);
  for (const sx of [-3.6, -1.8, 0, 1.8, 3.6]) {
    box(THREE, g, 0.07, 0.62, 0.07, mats.metal, sx, h + 0.38, 3.05, false);
    box(THREE, g, 0.07, 0.62, 0.07, mats.metal, sx, h + 0.38, -3.05, false);
  }
  box(THREE, g, 5.0, 0.28, 5.2, mats.stone, 0, 0.14, 0, false);
  // Cascade terraces at the tower foot.
  for (let i = 0; i < 10; i++) {
    box(THREE, g, 8.2 - i * 0.22, 0.16, 1.55, mats.stone, 5.2, 0.12 + i * 0.2, 3.2 + i * 0.92, false);
    box(THREE, g, 7.2 - i * 0.2, 0.08, 1.25, mats.cascade, 5.2, 0.24 + i * 0.2, 3.2 + i * 0.92, false);
  }
  box(THREE, g, 8.6, 0.12, 3.0, mats.cascade, 5.2, 0.18, 2.2, false);
  return g;
}

function buildPavilion(THREE, mats, getGroundY) {
  const g = seatSurveyMass(THREE, getGroundY, NA_PAVILION_RING);
  g.name = 'pavilion-of-harmony';
  addSurveySkirt(THREE, g, mats, g.userData.local, g.userData.ground);
  // Harbour survey places the terrace at (564, 1518), north of Chih Hsing
  // and west of Grace Tien. Keep a slight harbour-facing yaw.
  g.rotation.y = 0.07;
  // Deck geometry stays metre-sized; shrink so the crescent pool sits inside
  // the cliff terrace without overlapping Chih Hsing, Xuesi, or Grace Tien.
  const p = new THREE.Group();
  p.scale.setScalar(SCALE * 0.42);
  g.add(p);

  // Cliff-edge terrace, stone steps and crescent infinity pool facing Tolo Harbour.
  box(THREE, p, 38.4, 0.62, 32.2, mats.poolDeck, 1.4, 0.3, 0);
  stairFlight(THREE, p, mats, 8.8, 8, -15.0, 10.2, -1);
  box(THREE, p, 31.6, 0.22, 24.8, mats.poolRim, 2.4, 0.68, -0.45, false);
  box(THREE, p, 9.4, 0.28, 24.8, mats.poolDeck, 18.6, 0.46, -0.5, false);
  box(THREE, p, 8.8, 0.08, 24.0, mats.stone, 18.8, 0.22, -0.5, false);
  box(THREE, p, 7.2, 1.15, 24.4, mats.poolDeck, 19.4, -0.18, -0.5, false);

  const basin = new THREE.Mesh(new THREE.CircleGeometry(14.2, 96), mats.poolWater);
  basin.rotation.x = -Math.PI / 2;
  basin.scale.set(1.42, 0.7, 1);
  basin.position.set(4.6, 0.88, -1.4);
  addMesh(p, basin, false);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(13.85, 96), mats.skyMirror);
  pool.rotation.x = -Math.PI / 2;
  pool.scale.set(1.42, 0.7, 1);
  pool.position.set(4.6, 0.98, -1.4);
  addMesh(p, pool, false);
  // Leave the harbour-facing arc open: no raised stone ring across the infinity edge.
  const rimGeo = new THREE.TorusGeometry(13.9, 0.24, 10, 80, Math.PI * 1.46);
  rimGeo.rotateZ(Math.PI * 0.27);
  const rim = new THREE.Mesh(rimGeo, mats.poolRim);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1.42, 0.7, 1);
  rim.position.set(4.6, 0.94, -1.4);
  addMesh(p, rim, false);

  // Iconic banyan rising from a stone island in the crescent pool.
  cyl(THREE, p, 2.55, 2.7, 0.52, mats.poolRim, -2.4, 1.08, -1.2, 24, false);
  addBanyan(THREE, p, mats, -2.4, 1.22, -1.2, 2.15);
  cyl(THREE, p, 1.85, 1.95, 0.38, mats.poolRim, -14.2, 1.08, 3.6, 20, false);
  addPine(THREE, p, mats, -14.2, 1.18, 3.6, 1.55);

  // Infinity lip on the harbour edge so the water reads as a sky mirror.
  box(THREE, p, 7.35, 0.05, 17.8, mats.skyMirror, 19.55, 0.965, -1.4, false);
  box(THREE, p, 0.14, 0.08, 17.9, mats.poolRim, 23.24, 0.92, -1.4, false);
  box(THREE, p, 0.12, 0.84, 17.8, mats.cascade, 23.32, 0.54, -1.4, false);
  box(THREE, p, 0.16, 1.05, 18.2, mats.poolDeck, 23.12, 0.28, -1.4, false);
  box(THREE, p, 8.4, 0.08, 19.2, mats.stone, 19.4, 0.18, -1.4, false);

  // Floating dark-timber pavilion deck with glass canopy.
  box(THREE, p, 22.6, 0.22, 13.2, mats.timber, 0.4, 1.42, 9.4);
  box(THREE, p, 20.8, 0.42, 12.0, mats.stone, 0.2, 1.08, 9.2);
  for (const sx of [-9.2, -4.6, 0, 4.6, 9.2]) {
    box(THREE, p, 0.28, 0.85, 0.28, mats.timber, sx, 0.95, 4.15, false);
  }
  for (const sx of [-8.4, 8.4]) {
    box(THREE, p, 0.46, 5.15, 0.46, mats.timber, sx, 3.78, 6.7);
    box(THREE, p, 0.46, 5.15, 0.46, mats.timber, sx, 3.78, 12.4);
    box(THREE, p, 0.32, 4.95, 0.32, mats.timber, sx * 0.42, 3.68, 6.7);
  }
  box(THREE, p, 21.8, 0.34, 12.8, mats.timber, 0.1, 6.18, 9.7, false);
  const roof = box(THREE, p, 22.6, 0.16, 13.6, mats.timber, 0.1, 6.52, 9.7, false);
  roof.rotation.x = -0.035;
  box(THREE, p, 20.4, 0.06, 11.6, mats.glassRoof, 0.1, 6.66, 9.7, false);
  box(THREE, p, 19.2, 0.16, 10.8, mats.timber, 0.1, 5.68, 9.7, false);
  box(THREE, p, 20.2, 0.08, 0.2, mats.timber, 0.1, 1.46, 4.35, false);
  box(THREE, p, 8.8, 0.38, 1.3, mats.stone, 0.1, 1.38, 9.2);
  addPine(THREE, p, mats, 10.2, 0.58, 10.2, 1.72);
  addPine(THREE, p, mats, -12.4, 0.58, 9.4, 1.58);
  addPine(THREE, p, mats, 9.4, 0.5, -14.0, 1.42);
  addPine(THREE, p, mats, -11.6, 0.5, -10.4, 1.5);
  addPine(THREE, p, mats, 6.8, 0.5, -11.8, 1.35);
  addPine(THREE, p, mats, -4.2, 0.5, -12.2, 1.28);
  for (let i = 0; i < 12; i++) {
    cyl(THREE, p, 0.06, 0.08, 4.1, mats.bamboo, 8.4, 2.6, 5.2 + i * 0.46, 6, false);
  }

  box(THREE, p, 0.24, 1.95, 9.8, mats.poolDeck, -14.0, 1.32, 1.2);
  box(THREE, p, 0.06, 1.05, 9.0, mats.plaque, -13.84, 1.42, 1.2, false);

  const trees = [
    [-12.6, -9.4, 1.48], [5.2, -14.2, 1.55], [-13.6, 6.4, 1.35],
    [13.0, 12.4, 1.38], [2.8, -12.4, 1.58], [-7.6, -12.0, 1.36],
    [15.4, 10.2, 1.26], [-14.4, -2.6, 1.24], [0.4, 13.2, 1.22],
  ];
  for (const [tx, tz, sc] of trees) addTree(THREE, p, mats, tx, 0.22, tz, sc);
  return g;
}

function buildChengMing(THREE, mats, getGroundY) {
  const g = seatSurveyMass(THREE, getGroundY, NA_CHENG_MING_RING);
  g.name = 'cheng-ming-building';
  const local = g.userData.local;
  const h = 11.6 * SCALE;
  addSurveySkirt(THREE, g, mats, local, g.userData.ground);
  g.add(extrudeLocalRing(THREE, local, h, mats.ivory, true));
  addRingRibbons(THREE, g, mats, local, 0.2, h, 3, 0.72);
  addRingFins(THREE, g, mats, local, h * 0.5, h * 0.96, 8.0, 1.05);
  addRingWindows(THREE, g, local, 0.25, h, 3, mats.glassLite, mats.ivory);
  addRingColonnade(THREE, g, mats, local, 1.15, true);
  addSurveyRoof(THREE, g, mats, local, h + 0.04);
  box(THREE, g, 3.2, 0.9, 2.4, mats.roof, 4.2, h + 0.7, -0.6);
  return g;
}

function buildChienMuLibrary(THREE, mats, getGroundY) {
  const g = seatSurveyMass(THREE, getGroundY, NA_CHIEN_MU_RING);
  g.name = 'chien-mu-library';
  const local = g.userData.local;
  const h = 15.2 * SCALE;
  const podiumH = h * 0.62;
  addSurveySkirt(THREE, g, mats, local, g.userData.ground);
  g.add(extrudeLocalRing(THREE, insetLocalRing(local, 0.9), podiumH, mats.white, true));
  addRingWindows(THREE, g, insetLocalRing(local, 0.9), 0.3, podiumH, 3, mats.glassDeep, mats.white);
  // Cantilevered upper reading mass follows the surveyed outer ring.
  const upper = extrudeLocalRing(THREE, local, h - podiumH, mats.ivory, true);
  upper.position.y = podiumH;
  g.add(upper);
  addRingWindows(THREE, g, local, podiumH + 0.15, h - podiumH, 2, mats.recessedGlass, mats.ivory);
  addRingFins(THREE, g, mats, local, podiumH + (h - podiumH) * 0.5, h - podiumH, 8.0, 1.35);
  addSurveyRoof(THREE, g, mats, local, h + 0.04);
  box(THREE, g, 5.4, 1.05, 4.2, mats.roof, 2.2, h + 0.7, -1.4);
  return g;
}

function buildHumanities(THREE, mats, getGroundY) {
  const g = seatSurveyMass(THREE, getGroundY, NA_HUMANITIES_RING);
  g.name = 'humanities-building';
  const local = g.userData.local;
  const h = 15.9 * SCALE;
  addSurveySkirt(THREE, g, mats, local, g.userData.ground);
  g.add(extrudeLocalRing(THREE, local, h, mats.white, true));
  addRingRibbons(THREE, g, mats, local, 0.25, h, 4, 0.74);
  addRingWindows(THREE, g, local, 0.3, h, 4, mats.glassDeep, mats.trim);
  addRingColonnade(THREE, g, mats, local, 1.2, true);
  addSurveyRoof(THREE, g, mats, local, h + 0.04);
  box(THREE, g, 3.4, 1.0, 2.4, mats.roof, 6.2, h + 0.7, -0.8);
  return g;
}

function buildMeiYunTang(THREE, mats, getGroundY) {
  const g = seatSurveyMass(THREE, getGroundY, NA_MEI_YUN_RING);
  g.name = 'mei-yun-tang';
  const local = g.userData.local;
  const h = 24.6 * SCALE;
  addSurveySkirt(THREE, g, mats, local, g.userData.ground);
  g.add(extrudeLocalRing(THREE, local, h, mats.white, true));
  addRingRibbons(THREE, g, mats, local, 0.3, h, 7, 0.62);
  addRingFins(THREE, g, mats, local, h * 0.5, h * 0.94, 7.0, 1.45);
  addRingWindows(THREE, g, local, 0.35, h, 7, mats.glassDeep, mats.ivory);
  addSurveyRoof(THREE, g, mats, local, h + 0.04);
  box(THREE, g, 4.6, 2.2, 3.2, mats.glassLite, 3.4, 1.3, 4.6, false);
  return g;
}

function buildCircularPlaza(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'new-asia-circular-plaza';
  placeAt(g, 382.0, 1574.0, getGroundY);
  const ground = surveyRingGround(getGroundY, NA_PLAZA_RING);
  const drop = Math.max(0.55, ground.maxY - ground.minY + 0.4);
  cyl(THREE, g, 6.4, 6.55, drop, mats.stoneDark, 0, -drop / 2, 0, 28, true);

  // Harbour amphitheatre ring is 24 m across; keep the bowl inside that pad
  // so New Asia Circle and the Cheng Ming service road stay clear.
  cyl(THREE, g, 6.35, 6.45, 0.16, mats.paveGrey, 0, 0.08, 0, 36, false);
  cyl(THREE, g, 2.2, 2.2, 0.1, mats.paveLite, 0, 0.2, 0, 28, false);

  for (let i = 0; i < 7; i++) {
    const r = 2.6 + i * 0.52;
    const step = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r + 0.06, 0.22, 32, 1, false, Math.PI * 0.12, Math.PI * 1.05),
      i % 2 ? mats.step : mats.pave,
    );
    step.position.set(0, 0.24 + i * 0.2, 0.55);
    addMesh(g, step, false);
  }

  for (const [theta, len] of [[Math.PI * 0.18, Math.PI * 0.48], [Math.PI * 1.2, Math.PI * 0.48]]) {
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(6.15, 6.15, 2.2, 28, 1, true, theta, len),
      mats.stone,
    );
    wall.position.set(0, 1.25, 0.55);
    addMesh(g, wall, true);
    const plaque = new THREE.Mesh(
      new THREE.CylinderGeometry(6.22, 6.22, 0.45, 28, 1, true, theta + 0.04, len - 0.08),
      mats.plaque,
    );
    plaque.position.set(0, 1.55, 0.55);
    addMesh(g, plaque, false);
  }

  const trees = [
    [-5.4, -4.2, 1.05], [5.6, -3.8, 1.08], [-5.6, 3.4, 0.98],
    [5.5, 3.6, 1.02],
  ];
  for (const [tx, tz, sc] of trees) addTree(THREE, g, mats, tx, 0.12, tz, sc);
  return g;
}

function buildStaffStudentCentre(THREE, mats, getGroundY) {
  const g = seatSurveyMass(THREE, getGroundY, NA_STAFF_CENTRE_RING);
  g.name = 'leung-hung-kee';
  const local = g.userData.local;
  const h = 19.1 * SCALE;
  addSurveySkirt(THREE, g, mats, local, g.userData.ground);
  g.add(extrudeLocalRing(THREE, local, h, mats.sand, true));
  addRingRibbons(THREE, g, mats, local, 0.3, h, 4, 0.72);
  addRingWindows(THREE, g, local, 0.35, h, 5, mats.glassDeep, mats.ivory);
  addSurveyRoof(THREE, g, mats, local, h + 0.04);
  cyl(THREE, g, 1.5, 1.6, h + 0.4, mats.concrete, 6.4, (h + 0.4) / 2, -4.2, 16);
  return g;
}

function surveyHostel(THREE, mats, getGroundY, spec) {
  const g = seatSurveyMass(THREE, getGroundY, spec.ring);
  g.name = spec.id;
  const local = g.userData.local;
  const h = spec.hM * SCALE;
  addSurveySkirt(THREE, g, mats, local, g.userData.ground);
  if (spec.podiumH) {
    const podium = spec.podiumH * SCALE;
    g.add(extrudeLocalRing(THREE, insetLocalRing(local, 1.02), podium, spec.podium || mats.terracotta, true));
    const shaft = extrudeLocalRing(THREE, local, h - podium, spec.wall, true);
    shaft.position.y = podium;
    g.add(shaft);
  } else {
    g.add(extrudeLocalRing(THREE, local, h, spec.wall, true));
  }
  addRingRibbons(THREE, g, mats, local, 0.3, h, spec.floors, 0.62);
  addRingWindows(THREE, g, local, 0.3, h, spec.floors, mats.glassDeep, spec.accent);
  addSurveyRoof(THREE, g, mats, local, h + 0.04);
  box(THREE, g, 2.4, 0.9, 1.8, mats.roof, 1.2, h + 0.65, 0.2);
  return g;
}

function buildNewAsiaHostels(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'new-asia-hostels';
  g.add(surveyHostel(THREE, mats, getGroundY, {
    id: 'friendship-lodge', ring: NA_FRIENDSHIP_RING, hM: 26.3, floors: 8, wall: mats.ivory, accent: mats.trim,
  }));
  g.add(surveyHostel(THREE, mats, getGroundY, {
    id: 'xuesi-hall', ring: NA_XUESI_RING, hM: 17.0, floors: 5, wall: mats.warm, accent: mats.white,
  }));
  g.add(surveyHostel(THREE, mats, getGroundY, {
    id: 'chih-hsing-hall', ring: NA_CHIH_HSING_RING, hM: 22.9, floors: 7, wall: mats.cream, accent: mats.finBlue,
  }));
  g.add(surveyHostel(THREE, mats, getGroundY, {
    id: 'grace-tien-hall', ring: NA_GRACE_TIEN_RING, hM: 18.6, floors: 5, wall: mats.ivory, accent: mats.ochre,
  }));
  g.add(surveyHostel(THREE, mats, getGroundY, {
    id: 'daisy-li-hall', ring: NA_DAISY_LI_RING, hM: 19.5, floors: 6, wall: mats.white, accent: mats.terracotta,
    podiumH: 3.4, podium: mats.terracotta,
  }));

  const grace = g.getObjectByName('grace-tien-hall');
  if (grace) {
    const local = grace.userData.local;
    const h = 18.6 * SCALE;
    for (let f = 0; f < 5; f++) {
      addRingWindows(THREE, grace, local, 0.4 + f * (h / 5), h / 5, 1, mats.glassLite, mats.white);
    }
  }
  const chih = g.getObjectByName('chih-hsing-hall');
  if (chih) {
    addRingRibbons(THREE, chih, mats, chih.userData.local, 0.4, 2.4, 1, 1.1);
  }

  const plantings = [
    [508, 1542, 1.2], [548, 1540, 1.05], [560, 1574, 1.15],
    [604, 1524, 1.1], [608, 1578, 1.22], [658, 1524, 1.08],
    [470, 1548, 1.18], [455, 1497, 1.0],
  ];
  for (const [e, s, sc] of plantings) {
    const [x, z] = surveyToScene(e, s);
    addTree(THREE, g, mats, x, getGroundY(x, z), z, sc);
  }
  return g;
}

function buildNewAsiaLandscape(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'new-asia-landscape';
  const beds = [
    [372, 1522, 14, 7], [418, 1546, 10, 8],
    [448, 1578, 10, 7], [400, 1592, 16, 8],
  ];
  for (const [e, s, wM, dM] of beds) {
    const [x, z] = surveyToScene(e, s);
    const y = getGroundY(x, z);
    box(THREE, g, wM * SCALE, 0.1, dM * SCALE, mats.lawn, x, y + 0.08, z, false);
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

function buildSiYuanAmenities(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'si-yuan-amenities-centre';
  placeAt(g, 10, 1562.5, getGroundY);
  box(THREE, g, 16.4, 0.28, 8.6, mats.paveLite, 0, 0.14, 0, false);
  box(THREE, g, 15.2, 3.4, 7.4, mats.limestone, 0, 1.85, 0);
  box(THREE, g, 15.6, 0.16, 7.8, mats.trim, 0, 3.62, 0, false);
  windowGrid(THREE, g, mats, 15.2, 7.4, 2, 12, 1.35, 1.45, mats.glassDeep);
  box(THREE, g, 15.6, 0.14, 0.32, mats.terracotta, 0, 2.85, 3.82, false);
  box(THREE, g, 15.6, 0.12, 0.28, mats.limestone, 0, 1.15, 3.82, false);
  for (let i = -3; i <= 3; i++) {
    box(THREE, g, 1.35, 1.55, 0.08, mats.glassDeep, i * 1.9, 1.85, 3.74, false);
  }
  box(THREE, g, 15.4, 0.14, 0.28, mats.limestone, 0, 2.55, 3.82, false);
  box(THREE, g, 8.8, 0.16, 3.2, mats.terracotta, 0, 3.35, 4.6);
  box(THREE, g, 16.8, 0.12, 4.4, mats.pave, 0, 0.1, 6.4, false);
  for (let i = 0; i < 4; i++) {
    box(THREE, g, 10.4, 0.12, 0.7, mats.step, 0, 0.08 + i * 0.12, 8.2 - i * 0.4, false);
  }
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
    [8, 1608, 16, 8], [58, 1588, 14, 10], [78, 1548, 12, 8],
    [20, 1644, 18, 6], [150, 1548, 10, 12],
  ];
  for (const [e, s, wM, dM] of beds) {
    const [x, z] = surveyToScene(e, s);
    box(THREE, g, wM * SCALE, 0.1, dM * SCALE, mats.lawn, x, getGroundY(x, z) + 0.08, z, false);
  }
  // Terraced hilltop walkways linking United College landmarks.
  for (const [e0, s0, e1, s1] of [
    [18, 1568, 48, 1568], [48, 1568, 72, 1588], [20, 1608, 8, 1630], [70, 1548, 110, 1520],
  ]) {
    const [x0, z0] = surveyToScene(e0, s0);
    const [x1, z1] = surveyToScene(e1, s1);
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    const len = Math.hypot(x1 - x0, z1 - z0);
    const walk = box(THREE, g, len, 0.1, 2.4, mats.paveLite, mx, getGroundY(mx, mz) + 0.1, mz, false);
    walk.rotation.y = Math.atan2(x1 - x0, z1 - z0);
  }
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
  root.add(buildNewAsiaWaterTower(THREE, mats, getGroundY));
  root.add(buildPavilion(THREE, mats, getGroundY));
  root.add(buildHumanities(THREE, mats, getGroundY));
  root.add(buildChengMing(THREE, mats, getGroundY));
  root.add(buildChienMuLibrary(THREE, mats, getGroundY));
  root.add(buildCircularPlaza(THREE, mats, getGroundY));
  root.add(buildMeiYunTang(THREE, mats, getGroundY));
  root.add(buildStaffStudentCentre(THREE, mats, getGroundY));
  root.add(buildNewAsiaHostels(THREE, mats, getGroundY));
  root.add(buildNewAsiaLandscape(THREE, mats, getGroundY));
  root.add(buildUnitedWaterTower(THREE, mats, getGroundY));
  for (const site of UNITED_SITES) root.add(buildUnitedSite(THREE, mats, getGroundY, site));
  root.add(buildSiYuanAmenities(THREE, mats, getGroundY));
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
