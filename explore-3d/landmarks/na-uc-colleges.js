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
 * Generic OSM / survey extrusions the main map should hide so these hero
 * models stay unique. Rings are survey east-south metres. Duplicate OSM
 * footprints for the same building are listed separately.
 */
export const NA_UC_EXCLUSIONS = [
  exclusion('humanities-building', [
    [327.0, 1485.0], [415.0, 1485.0], [415.0, 1509.0], [327.0, 1509.0],
  ], { osmIds: [10, 266], name: 'Humanities Building' }),
  exclusion('cheng-ming-building', [
    [335.0, 1533.0], [388.0, 1533.0], [388.0, 1548.0], [335.0, 1548.0],
  ], { osmIds: [32, 265], name: 'Cheng Ming Building' }),
  exclusion('chien-mu-library', [
    [401.0, 1506.0], [433.0, 1506.0], [433.0, 1538.0], [401.0, 1538.0],
  ], { osmIds: [268, 33], name: "Ch'ien Mu Library" }),
  exclusion('new-asia-circular-plaza', ringBox(368.0, 1548.0, 428.0, 1592.0), {
    name: 'New Asia Amphitheatre / Round Square',
  }),
  exclusion('new-asia-water-tower', ringBox(420.5, 1596.0, 433.5, 1613.0), {
    osmIds: [205], name: 'New Asia Water Tower', radius: 8,
  }),
  exclusion('pavilion-of-harmony', ringBox(552.0, 1506.0, 576.0, 1530.0), {
    name: 'Pavilion of Harmony', radius: 14,
  }),
  exclusion('mei-yun-tang', [
    [335.0, 1628.0], [458.0, 1628.0], [458.0, 1670.0], [335.0, 1670.0],
  ], { osmIds: [209, 409], name: 'Mei Yun Tang' }),
  exclusion('leung-hung-kee-staff-student-centre', [
    [460.0, 1555.0], [515.0, 1555.0], [515.0, 1609.0], [460.0, 1609.0],
  ], { osmIds: [131, 264], name: 'Staff Student Centre – Leung Hung Kee Building' }),
  exclusion('friendship-lodge', [
    [424.0, 1453.0], [456.0, 1453.0], [456.0, 1487.0], [424.0, 1487.0],
  ], { osmIds: [35, 267], name: 'Friendship Lodge' }),
  exclusion('xuesi-hall', [
    [500.0, 1496.0], [550.0, 1496.0], [550.0, 1522.0], [500.0, 1522.0],
  ], { osmIds: [347, 36], name: 'Xuesi Hall' }),
  exclusion('chih-hsing-hall', [
    [561.0, 1518.0], [601.0, 1518.0], [601.0, 1568.0], [561.0, 1568.0],
  ], { osmIds: [114, 263], name: 'Chih Hsing Hall' }),
  exclusion('grace-tien-hall', [
    [610.0, 1479.0], [656.0, 1479.0], [656.0, 1529.0], [610.0, 1529.0],
  ], { osmIds: [132, 231, 271], name: 'Grace Tien Hall' }),
  exclusion('daisy-li-hall', [
    [618.0, 1527.0], [660.0, 1527.0], [660.0, 1577.0], [618.0, 1577.0],
  ], { osmIds: [78, 208, 269], name: 'Daisy Li Hall' }),
  exclusion('tc-cheng-building', [
    [-42.0, 1515.0], [47.0, 1515.0], [47.0, 1557.0], [-42.0, 1557.0],
  ], { osmIds: [192, 357, 163, 76, 214], name: 'T.C. Cheng Building' }),
  exclusion('wu-chung-library', [
    [18.0, 1567.0], [46.0, 1567.0], [46.0, 1602.0], [18.0, 1602.0],
  ], { osmIds: [291, 162], name: 'Wu Chung Library' }),
  exclusion('cheung-chuk-shan-amenities', [
    [85.0, 1560.0], [172.0, 1560.0], [172.0, 1592.0], [85.0, 1592.0],
  ], { osmIds: [292, 111, 136], name: 'Cheung Chuk Shan Amenities Building' }),
  exclusion('tsang-shiu-tim-building', [
    [-24.0, 1625.0], [38.0, 1625.0], [38.0, 1638.0], [-24.0, 1638.0],
  ], { osmIds: [289, 52], name: 'Tsang Shiu Tim Building' }),
  exclusion('united-water-tower', ringBox(70.5, 1585.5, 84.5, 1597.5), {
    osmIds: [169], name: 'United College Water Tower', radius: 8,
  }),
  exclusion('united-college-plaza', ringBox(18.0, 1478.0, 92.0, 1564.0), {
    osmIds: [51], name: 'United College plaza / Si Yuan Amphitheatre',
  }),
  exclusion('adam-schall-residence', [
    [81.0, 1464.0], [157.0, 1464.0], [157.0, 1506.0], [81.0, 1506.0],
  ], { osmIds: [348, 94], name: 'Adam Schall Residence' }),
  exclusion('bethlehem-hall', [
    [157.0, 1496.0], [190.0, 1496.0], [190.0, 1544.0], [157.0, 1544.0],
  ], { osmIds: [288, 70], name: 'Bethlehem Hall' }),
  exclusion('chan-chun-ha-hostel', [
    [29.0, 1424.0], [65.0, 1424.0], [65.0, 1492.0], [29.0, 1492.0],
  ], { osmIds: [37, 43, 290], name: 'Chan Chun Ha Hostel' }),
  exclusion('hang-seng-hall', [
    [28.0, 1349.0], [73.0, 1349.0], [73.0, 1395.0], [28.0, 1395.0],
  ], { osmIds: [293, 238], name: 'Hang Seng Hall' }),
  exclusion('si-yuan-amenities-centre', ringBox(-8.0, 1554.0, 28.0, 1572.0), {
    name: 'Si Yuan Amenities Centre',
  }),
  exclusion('united-college-tennis-courts', ringBox(-118.0, 1632.0, -78.0, 1666.0), {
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
  labelAt('chien-mu', "Ch'ien Mu Library", 417, 1522, 16, { band: 'far', priority: 12 }),
  labelAt('cheng-ming', 'Cheng Ming Building', 361.5, 1540.0, 14, { band: 'far', priority: 13 }),
  labelAt('humanities', 'Humanities Building', 372.55, 1498.18, 16, { band: 'far', priority: 14 }),
  labelAt('na-plaza', 'New Asia Amphitheatre', 382, 1574, 8, { band: 'far', priority: 15 }),
  labelAt('xuesi', 'Xuesi Hall', 526.39, 1511.71, 16, { band: 'far', priority: 16 }),
  labelAt('chih-hsing', 'Chih Hsing Hall', 582.0, 1549.15, 18, { band: 'far', priority: 17 }),
  labelAt('mei-yun', 'Mei Yun Tang', 396.24, 1651.17, 18, { band: 'far', priority: 17 }),
  labelAt('united', 'United College', 70, 1568, 18, { band: 'far', priority: 7 }),
  labelAt('tc-cheng', 'T.C. Cheng Building', 20.52, 1546.59, 18, { band: 'far', priority: 18 }),
  labelAt('wu-chung', 'Wu Chung Library', 32, 1585, 16, { band: 'far', priority: 19 }),
  labelAt('tsang-shiu-tim', 'Tsang Shiu Tim Building', 6.86, 1630.07, 16, { band: 'far', priority: 19 }),
  labelAt('cheung-chuk-shan', 'Cheung Chuk Shan Amenities', 121.41, 1574.96, 16, { band: 'far', priority: 20 }),
  labelAt('si-yuan', 'Si Yuan Amenities Centre', 10, 1562, 8, { band: 'far', priority: 21 }),
  labelAt('uc-plaza', 'United College Plaza', 52, 1518, 8, { band: 'far', priority: 22 }),
  labelAt('adam-schall', 'Adam Schall Residence', 118.37, 1481.97, 16, { band: 'far', priority: 23 }),
  labelAt('uc-tennis', 'United College Tennis Courts', -98, 1649, 6, { band: 'far', priority: 24 }),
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
    ladyTower: mat(THREE, 0x5a564f, { roughness: 0.9 }),
    timber: mat(THREE, 0x3d2a1c, { roughness: 0.68 }),
    pine: mat(THREE, 0x1f4a2c, { roughness: 0.88 }),
    skyMirror: new THREE.MeshStandardMaterial({
      color: 0x6eb8cc,
      roughness: 0.03,
      metalness: 0.55,
      transparent: true,
      opacity: 0.9,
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

function roofTrim(THREE, parent, mats, w, d, y) {
  box(THREE, parent, w + 0.28, 0.16, d + 0.28, mats.trim, 0, y, 0, false);
  box(THREE, parent, w + 0.08, 0.1, d + 0.08, mats.roof, 0, y + 0.12, 0, false);
}

function placeAt(group, east, south, getGroundY) {
  const [x, z] = surveyToScene(east, south);
  const y = getGroundY(x, z);
  group.position.set(x, y, z);
  return { x, y, z };
}

function ribbonFace(THREE, parent, mats, span, y, faceZ, paneH = 0.72, inset = 0.08) {
  box(THREE, parent, span * 0.92, paneH, 0.08, mats.glassDeep, 0, y, faceZ + Math.sign(faceZ) * inset, false);
}

function finRow(THREE, parent, mats, span, h, y, faceZ, count, finW = 0.16, finD = 0.28) {
  const n = Math.max(2, count);
  for (let i = 0; i <= n; i++) {
    const t = -span / 2 + (span * i) / n;
    box(THREE, parent, finW, h, finD, mats.fin, t, y, faceZ + Math.sign(faceZ || 1) * (finD * 0.35), false);
  }
}

function colonnade(THREE, parent, mats, span, z, y0, h, count) {
  const n = Math.max(3, count);
  for (let i = 0; i < n; i++) {
    const t = -span / 2 + (span * (i + 0.5)) / n;
    box(THREE, parent, 0.28, h, 0.28, mats.white, t, y0 + h / 2, z);
  }
  box(THREE, parent, span + 0.4, 0.16, 1.35, mats.trim, 0, y0 + h + 0.08, z, false);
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
  const hide = () => {
    const host = root.parent;
    if (!host) return false;
    let found = false;
    host.traverse((obj) => {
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
  const g = new THREE.Group();
  g.name = 'new-asia-water-tower';
  placeAt(g, 427.0, 1604.5, getGroundY);
  const h = 34.7 * SCALE;

  // Gentleman Tower: board-formed T-shaft, twin front pipes, hollow stair slots, rigid tank.
  box(THREE, g, 3.15, h - 7.2, 3.55, mats.rawTower, 0, (h - 7.2) / 2, 0);
  box(THREE, g, 1.55, h - 8.0, 0.22, mats.rawTowerDark, 0, (h - 8.0) / 2, 1.82, false);
  for (const yy of [4.6, 8.2, 11.8, 15.4]) {
    box(THREE, g, 1.05, 1.35, 0.12, mats.glassDeep, 0, yy, 1.9, false);
  }
  cyl(THREE, g, 0.62, 0.68, h - 4.4, mats.rawTowerLite, -1.18, (h - 4.4) / 2, 1.78, 16);
  cyl(THREE, g, 0.62, 0.68, h - 4.4, mats.rawTowerLite, 1.18, (h - 4.4) / 2, 1.78, 16);
  box(THREE, g, 10.6, 6.2, 6.8, mats.rawTower, 0, h - 3.05, 0);
  const chamfer = box(THREE, g, 9.4, 1.15, 6.2, mats.rawTowerDark, 0, h - 6.35, 0, false);
  chamfer.rotation.x = 0.18;
  box(THREE, g, 10.9, 0.22, 7.1, mats.rawTowerLite, 0, h + 0.16, 0, false);
  box(THREE, g, 10.7, 0.42, 0.16, mats.rawTowerDark, 0, h - 0.2, 3.42, false);
  box(THREE, g, 10.7, 0.42, 0.16, mats.rawTowerDark, 0, h - 0.2, -3.42, false);
  box(THREE, g, 8.2, 0.08, 0.08, mats.metal, 0, h + 0.52, 3.05, false);
  box(THREE, g, 8.2, 0.08, 0.08, mats.metal, 0, h + 0.52, -3.05, false);
  for (const sx of [-4.0, 4.0]) {
    box(THREE, g, 0.08, 0.62, 0.08, mats.metal, sx, h + 0.34, 3.05, false);
    box(THREE, g, 0.08, 0.62, 0.08, mats.metal, sx, h + 0.34, -3.05, false);
  }
  cyl(THREE, g, 0.05, 0.05, 2.6, mats.metal, 0, h + 1.45, 0, 6, false);

  box(THREE, g, 5.4, 0.3, 5.6, mats.stone, 0, 0.15, 0, false);
  box(THREE, g, 0.7, 1.55, 0.42, mats.bronze, 2.6, 0.95, 2.8);
  addPine(THREE, g, mats, -3.6, 0.2, 3.0, 1.15);
  return g;
}

function buildUnitedWaterTower(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'united-water-tower';
  placeAt(g, 77.5, 1591.5, getGroundY);
  const h = 32.8 * SCALE;

  // Lady Tower: darker board-formed shaft with vertical grooves and curved shoulders.
  box(THREE, g, 3.15, h - 7.6, 3.65, mats.ladyTower, 0, (h - 7.6) / 2, 0);
  box(THREE, g, 0.18, h - 8.4, 0.5, mats.rawTowerDark, -0.7, (h - 8.4) / 2, 1.88, false);
  box(THREE, g, 0.18, h - 8.4, 0.5, mats.rawTowerDark, 0.7, (h - 8.4) / 2, 1.88, false);
  box(THREE, g, 0.14, h - 8.6, 0.42, mats.rawTowerDark, 0, (h - 8.6) / 2, 1.9, false);
  const left = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 1.7, 4.2, 24, 1, false, 0, Math.PI), mats.ladyTower);
  left.rotation.z = Math.PI / 2;
  left.position.set(-2.55, h - 5.75, 0);
  addMesh(g, left, true);
  const right = left.clone();
  right.position.x = 2.55;
  right.rotation.z = -Math.PI / 2;
  addMesh(g, right, true);
  box(THREE, g, 9.8, 5.15, 6.05, mats.ladyTower, 0, h - 2.52, 0);
  box(THREE, g, 10.1, 0.22, 6.35, mats.rawTowerLite, 0, h + 0.14, 0, false);
  box(THREE, g, 7.4, 0.08, 0.08, mats.metal, 0, h + 0.48, 2.7, false);
  box(THREE, g, 7.4, 0.08, 0.08, mats.metal, 0, h + 0.48, -2.7, false);
  box(THREE, g, 4.8, 0.28, 5.0, mats.stone, 0, 0.14, 0, false);
  return g;
}

function buildPavilion(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'pavilion-of-harmony';
  placeAt(g, 564.0, 1518.0, getGroundY);
  g.rotation.y = 0.12;

  // Cliff-edge terrace, stone steps, crescent infinity pool facing Tolo Harbour (+X).
  box(THREE, g, 30.4, 0.56, 25.2, mats.poolDeck, 0.4, 0.28, 0);
  stairFlight(THREE, g, mats, 8.0, 7, -13.2, 9.0, -1);
  box(THREE, g, 25.4, 0.24, 19.2, mats.poolRim, 1.4, 0.64, -0.4, false);

  const pool = new THREE.Mesh(new THREE.CircleGeometry(12.2, 56), mats.skyMirror);
  pool.rotation.x = -Math.PI / 2;
  pool.scale.set(1.38, 0.86, 1);
  pool.position.set(2.4, 0.86, -0.7);
  addMesh(g, pool, false);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(12.25, 0.22, 8, 56), mats.poolRim);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1.38, 0.86, 1);
  rim.position.set(2.4, 0.86, -0.7);
  addMesh(g, rim, false);
  cyl(THREE, g, 1.85, 1.85, 0.26, mats.poolDeck, -1.6, 0.82, 0.35, 20, false);
  addBanyan(THREE, g, mats, -1.6, 0.84, 0.35, 1.7);

  // Infinity lip on the harbour edge so the water reads as a sky mirror.
  box(THREE, g, 0.22, 0.12, 13.6, mats.poolRim, 11.35, 0.74, -0.55, false);
  box(THREE, g, 0.1, 0.05, 13.2, mats.skyMirror, 11.5, 0.82, -0.55, false);

  // Dark-timber / grey-stone pavilion with the glass canopy of the real 合一亭.
  box(THREE, g, 13.6, 0.46, 8.0, mats.stone, 0.2, 1.02, 8.4);
  for (const sx of [-5.6, 5.6]) {
    box(THREE, g, 0.36, 3.9, 0.36, mats.timber, sx, 3.05, 6.4);
    box(THREE, g, 0.36, 3.9, 0.36, mats.timber, sx, 3.05, 10.4);
  }
  box(THREE, g, 14.0, 0.3, 8.4, mats.timber, 0.2, 5.1, 8.4, false);
  const roof = box(THREE, g, 14.8, 0.12, 9.2, mats.glassRoof, 0.2, 5.42, 8.4, false);
  roof.rotation.x = -0.04;
  box(THREE, g, 12.6, 0.16, 7.2, mats.timber, 0.2, 4.78, 8.4, false);
  box(THREE, g, 6.8, 0.4, 0.9, mats.stone, 0.2, 1.22, 8.2);
  addPine(THREE, g, mats, 9.2, 0.58, 7.6, 1.55);
  addPine(THREE, g, mats, -10.0, 0.58, 7.0, 1.35);
  for (let i = 0; i < 6; i++) {
    cyl(THREE, g, 0.07, 0.09, 3.4, mats.bamboo, 7.4, 2.3, 5.2 + i * 0.55, 6, false);
  }

  // Calligraphy plaque wall along the approach ramp.
  box(THREE, g, 0.24, 1.85, 9.0, mats.poolDeck, -12.0, 1.28, 1.2);
  box(THREE, g, 0.06, 0.95, 8.2, mats.plaque, -11.84, 1.38, 1.2, false);

  const trees = [
    [-9.6, -7.2, 1.45], [9.6, -8.0, 1.52], [-11.2, 4.6, 1.28],
    [10.4, 5.4, 1.35], [3.6, -9.6, 1.6], [-5.2, -9.8, 1.32],
  ];
  for (const [tx, tz, sc] of trees) addTree(THREE, g, mats, tx, 0.22, tz, sc);
  return g;
}

function buildChengMing(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'cheng-ming-building';
  placeAt(g, 361.5, 1540.0, getGroundY);
  const w = 52.0 * SCALE;
  const d = 13.0 * SCALE;
  const h = 11.6 * SCALE;
  box(THREE, g, w + 0.5, 0.7, d + 0.5, mats.stone, 0, 0.35, 0);
  box(THREE, g, w, h, d, mats.ivory, 0, 0.7 + h / 2, 0);

  // Vertical white fins and stacked window bands facing the amphitheatre.
  for (let i = 0; i < 3; i++) {
    const yy = 1.55 + i * 1.85;
    ribbonFace(THREE, g, mats, w, yy, d / 2, 0.78);
    ribbonFace(THREE, g, mats, w, yy, -d / 2, 0.7);
    box(THREE, g, w + 0.12, 0.1, 0.22, mats.trim, 0, yy + 0.52, d / 2 + 0.12, false);
  }
  finRow(THREE, g, mats, w, h * 0.98, 0.7 + h / 2, d / 2, 18, 0.24, 0.52);
  finRow(THREE, g, mats, w, h * 0.98, 0.7 + h / 2, -d / 2, 18, 0.2, 0.4);
  for (let i = 0; i < 14; i++) {
    const tx = -w / 2 + 1.4 + i * ((w - 2.8) / 13);
    cyl(THREE, g, 0.28, 0.34, 3.4, mats.leafDark, tx, 1.9, d / 2 + 3.6, 7);
  }

  // Cantilevered west corner and roof plant.
  box(THREE, g, 3.4, 2.4, d + 0.8, mats.ivory, -w / 2 + 1.2, h + 0.4, 0);
  roofTrim(THREE, g, mats, w, d, 0.7 + h + 0.08);
  box(THREE, g, 3.2, 0.9, 2.4, mats.roof, 6.4, 1.55 + h, -1.2);

  // Ground colonnade facing the Round Square / amphitheatre (south).
  colonnade(THREE, g, mats, w * 0.72, d / 2 + 1.15, 0.7, 2.35, 9);
  box(THREE, g, 5.4, 2.2, 0.1, mats.glassLite, 0, 1.7, d / 2 + 0.08, false);
  stairFlight(THREE, g, mats, 8.2, 5, 0, d / 2 + 3.4, 1);
  return g;
}

function buildChienMuLibrary(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'chien-mu-library';
  placeAt(g, 417.0, 1522.0, getGroundY);
  const w = 32.0 * SCALE;
  const d = 31.5 * SCALE;
  box(THREE, g, w + 0.6, 0.85, d + 0.6, mats.stone, 0, 0.42, 0);
  box(THREE, g, w, 6.6, d, mats.white, 0, 4.15, 0);
  for (const sx of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      box(THREE, g, 0.42, 5.4, 0.42, mats.ivory, sx * (w / 2 - 1.4), 3.4, i * 2.4);
    }
  }

  // Cantilevered upper reading mass with square window grids.
  box(THREE, g, w + 3.0, 3.55, d + 2.5, mats.ivory, 0, 8.75, 0);
  for (let row = 0; row < 2; row++) {
    for (let i = -3; i <= 3; i++) {
      box(THREE, g, 1.15, 1.15, 0.12, mats.glassDeep, i * 2.15, 8.15 + row * 1.35, (d + 2.5) / 2 + 0.06, false);
      box(THREE, g, 1.15, 1.15, 0.12, mats.glassDeep, i * 2.15, 8.15 + row * 1.35, -(d + 2.5) / 2 - 0.06, false);
    }
  }
  for (const yy of [2.35, 4.35, 6.25]) {
    ribbonFace(THREE, g, mats, w, yy, d / 2, 0.7);
    ribbonFace(THREE, g, mats, w, yy, -d / 2, 0.66);
    box(THREE, g, 0.08, 0.66, d * 0.86, mats.glass, w / 2 + 0.05, yy, 0, false);
    box(THREE, g, 0.08, 0.66, d * 0.86, mats.glass, -w / 2 - 0.05, yy, 0, false);
  }
  ribbonFace(THREE, g, mats, w + 1.6, 8.65, (d + 1.9) / 2, 0.82);
  finRow(THREE, g, mats, w + 1.4, 2.8, 8.65, (d + 1.9) / 2, 10, 0.14, 0.28);
  roofTrim(THREE, g, mats, w + 2.2, d + 1.9, 10.45);
  box(THREE, g, 5.4, 1.05, 4.2, mats.roof, 3.4, 11.0, -2.2);

  box(THREE, g, 8.6, 2.8, 0.12, mats.glassLite, 0, 1.85, d / 2 + 0.08, false);
  box(THREE, g, 10.2, 0.16, 3.2, mats.trim, 0, 3.4, d / 2 + 1.4);
  stairFlight(THREE, g, mats, 10.4, 6, 0, d / 2 + 4.2, 1);
  return g;
}

function buildHumanities(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'humanities-building';
  placeAt(g, 372.55, 1498.18, getGroundY);
  const h = 17.0 * SCALE;

  // Long stepped teaching bar matching the surveyed OSM ring.
  box(THREE, g, 48.4, 0.7, 12.4, mats.stone, -6.2, 0.35, 0.4);
  box(THREE, g, 47.6, h, 11.6, mats.white, -6.2, 0.7 + h / 2, 0.4);
  box(THREE, g, 16.8, h + 0.6, 10.4, mats.ivory, 16.8, 0.7 + (h + 0.6) / 2, -1.1);
  box(THREE, g, 4.6, h + 2.4, 4.8, mats.concrete, 22.4, 0.7 + (h + 2.4) / 2, 4.6);

  for (let i = 0; i < 4; i++) {
    const yy = 1.7 + i * 2.05;
    ribbonFace(THREE, g, mats, 46.8, yy, 6.25, 0.78);
    box(THREE, g, 47.2, 0.22, 0.55, mats.trim, -6.2, yy + 0.62, 6.45, false);
    ribbonFace(THREE, g, mats, 16.2, yy, -6.35, 0.7);
    box(THREE, g, 46.4, 0.08, 0.08, mats.slate, -6.2, yy + 0.42, 6.32, false);
  }
  box(THREE, g, 8.4, 0.18, 3.4, mats.trim, 14.6, 4.15, 6.8);
  box(THREE, g, 6.2, 2.5, 0.1, mats.glassLite, 8.4, 1.85, 6.25, false);
  stairFlight(THREE, g, mats, 7.6, 6, 14.2, 9.4, 1);
  box(THREE, g, 22 * SCALE, 0.14, 10 * SCALE, mats.lawn, -8.4, 0.14, 11.2, false);
  box(THREE, g, 14 * SCALE, 0.14, 7.2 * SCALE, mats.lawnLite, 10.2, 0.14, 11.8, false);
  box(THREE, g, 16 * SCALE, 0.1, 4.2 * SCALE, mats.paveLite, 0.4, 0.1, 14.6, false);
  addTree(THREE, g, mats, -10.4, 0.16, 11.8, 1.35);
  addTree(THREE, g, mats, 8.6, 0.16, 12.4, 1.25);
  addTree(THREE, g, mats, -2.2, 0.16, 13.4, 1.15);
  roofTrim(THREE, g, mats, 47.6, 11.6, 0.7 + h + 0.08);
  return g;
}

function hostelTower(THREE, mats, name, east, south, wM, dM, hM, floors, getGroundY, wall, accent) {
  const g = new THREE.Group();
  g.name = name;
  placeAt(g, east, south, getGroundY);
  const w = wM * SCALE;
  const d = dM * SCALE;
  const h = hM * SCALE;
  box(THREE, g, w + 0.55, 0.85, d + 0.55, mats.stone, 0, 0.42, 0);
  box(THREE, g, w, h, d, wall, 0, 0.85 + h / 2, 0);
  const floorH = h / Math.max(3, floors);
  for (let i = 0; i < floors; i++) {
    const yy = 0.85 + floorH * (i + 0.52);
    ribbonFace(THREE, g, mats, w, yy, d / 2, Math.min(0.78, floorH * 0.42));
    ribbonFace(THREE, g, mats, w, yy, -d / 2, Math.min(0.7, floorH * 0.38));
    box(THREE, g, w + 0.35, 0.08, 0.42, accent, 0, yy - floorH * 0.38, d / 2 + 0.22, false);
    box(THREE, g, w + 0.35, 0.08, 0.42, accent, 0, yy - floorH * 0.38, -d / 2 - 0.22, false);
  }
  // Vertical stair / service cores.
  box(THREE, g, 2.3, h + 0.6, 2.6, mats.ivory, w / 2 - 1.3, 0.85 + (h + 0.6) / 2, 0);
  box(THREE, g, 2.1, h + 0.4, 2.4, mats.finBlue, -w / 2 + 1.2, 0.85 + (h + 0.4) / 2, d * 0.12);
  roofTrim(THREE, g, mats, w, d, 0.85 + h + 0.08);
  box(THREE, g, 3.2, 1.05, 2.4, mats.roof, w * 0.16, 1.55 + h, 0);
  return g;
}

function buildMeiYunTang(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'mei-yun-tang';
  placeAt(g, 396.24, 1651.17, getGroundY);
  const w = 58 * SCALE;
  const d = 22 * SCALE;
  const h = 24.6 * SCALE;
  box(THREE, g, w + 0.5, 0.8, d + 0.5, mats.stone, 0, 0.4, 0);
  box(THREE, g, w, h, d, mats.white, 0, 0.8 + h / 2, 0);
  finRow(THREE, g, mats, w, h * 0.94, 0.8 + h / 2, d / 2, 18, 0.12, 0.22);
  for (let i = 0; i < 7; i++) {
    const yy = 1.7 + i * (h / 7.4);
    ribbonFace(THREE, g, mats, w * 0.96, yy, d / 2, 0.62);
  }
  roofTrim(THREE, g, mats, w, d, 0.8 + h + 0.08);
  // Glass entrance pavilion.
  box(THREE, g, 8.4, 3.4, 6.2, mats.glassLite, 8.6, 1.9, d / 2 + 3.2, false);
  box(THREE, g, 8.8, 0.14, 6.6, mats.trim, 8.6, 3.7, d / 2 + 3.2, false);
  for (const sx of [-3.6, 3.6]) {
    box(THREE, g, 0.16, 3.3, 0.16, mats.white, 8.6 + sx, 1.85, d / 2 + 6.1);
  }
  return g;
}

function buildCircularPlaza(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'new-asia-circular-plaza';
  placeAt(g, 382.0, 1574.0, getGroundY);

  cyl(THREE, g, 13.6, 13.8, 0.16, mats.paveGrey, 0, 0.08, 0, 36, false);
  cyl(THREE, g, 4.4, 4.4, 0.1, mats.paveLite, 0, 0.2, 0, 28, false);

  for (let i = 0; i < 9; i++) {
    const r = 5.4 + i * 1.05;
    const step = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r + 0.08, 0.26, 32, 1, false, Math.PI * 0.12, Math.PI * 1.05),
      i % 2 ? mats.step : mats.pave,
    );
    step.position.set(0, 0.26 + i * 0.24, 1.4);
    addMesh(g, step, false);
  }

  for (const [theta, len] of [[Math.PI * 0.18, Math.PI * 0.48], [Math.PI * 1.2, Math.PI * 0.48]]) {
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(13.2, 13.2, 2.7, 28, 1, true, theta, len),
      mats.stone,
    );
    wall.position.set(0, 1.55, 1.4);
    addMesh(g, wall, true);
    const plaque = new THREE.Mesh(
      new THREE.CylinderGeometry(13.28, 13.28, 0.55, 28, 1, true, theta + 0.04, len - 0.08),
      mats.plaque,
    );
    plaque.position.set(0, 1.95, 1.4);
    addMesh(g, plaque, false);
  }

  const trees = [
    [-11.4, -8.2, 1.2], [11.6, -7.6, 1.25], [-12.2, 6.4, 1.1],
    [12.0, 7.2, 1.18], [-6.4, 11.4, 1.0], [5.8, 12.0, 1.12],
  ];
  for (const [tx, tz, sc] of trees) addTree(THREE, g, mats, tx, 0.12, tz, sc);
  return g;
}

function buildStaffStudentCentre(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'leung-hung-kee';
  placeAt(g, 488.29, 1584.62, getGroundY);
  const w = 42 * SCALE;
  const d = 38 * SCALE;
  const h = 19.1 * SCALE;
  box(THREE, g, w + 0.4, 0.7, d + 0.4, mats.stone, 0, 0.35, 0);
  box(THREE, g, w, h, d, mats.sand, 0, 0.7 + h / 2, 0);
  for (let i = 0; i < 4; i++) {
    const yy = 1.7 + i * 2.15;
    ribbonFace(THREE, g, mats, w, yy, d / 2, 0.74);
    ribbonFace(THREE, g, mats, w, yy, -d / 2, 0.7);
  }
  cyl(THREE, g, 2.4, 2.5, h + 0.4, mats.concrete, w / 2 - 1.2, 0.7 + (h + 0.4) / 2, -d / 2 + 2.2, 16);
  roofTrim(THREE, g, mats, w, d, 0.7 + h + 0.08);
  stairFlight(THREE, g, mats, 8.4, 6, -4, -d / 2 - 3.6, -1);
  return g;
}

function buildNewAsiaHostels(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'new-asia-hostels';
  g.add(hostelTower(THREE, mats, 'friendship-lodge', 442.57, 1475.03, 22, 18, 26.3, 8, getGroundY, mats.ivory, mats.trim));
  g.add(hostelTower(THREE, mats, 'xuesi-hall', 526.39, 1511.71, 46, 16.8, 17.0, 5, getGroundY, mats.warm, mats.white));
  g.add(hostelTower(THREE, mats, 'chih-hsing-hall', 582.0, 1549.15, 36, 34, 27.6, 8, getGroundY, mats.cream, mats.finBlue));
  g.add(hostelTower(THREE, mats, 'grace-tien-hall', 630.82, 1508.53, 38, 28, 20.0, 5, getGroundY, mats.ivory, mats.ochre));
  g.add(hostelTower(THREE, mats, 'daisy-li-hall', 638.42, 1555.98, 34, 32, 26.8, 8, getGroundY, mats.white, mats.terracotta));

  // Daisy Li terracotta podium and Grace Tien projecting window boxes.
  const daisy = g.getObjectByName('daisy-li-hall');
  if (daisy) {
    box(THREE, daisy, 18.6, 3.4, 16.4, mats.terracotta, 0, 1.9, 0);
  }
  const grace = g.getObjectByName('grace-tien-hall');
  if (grace) {
    const w = 38 * SCALE;
    const d = 28 * SCALE;
    for (let f = 0; f < 5; f++) {
      for (let i = -3; i <= 3; i++) {
        box(THREE, grace, 1.35, 0.85, 0.42, mats.white, i * 2.15, 2.1 + f * 1.85, d / 2 + 0.28, false);
      }
    }
    void w;
  }
  const chih = g.getObjectByName('chih-hsing-hall');
  if (chih) {
    box(THREE, chih, 20.4, 2.6, 0.2, mats.ochre, 0, 1.7, 34 * SCALE / 2 + 0.12, false);
  }

  const plantings = [
    [508, 1528, 1.2], [548, 1526, 1.05], [560, 1574, 1.15],
    [604, 1520, 1.1], [612, 1578, 1.22], [656, 1528, 1.08],
    [470, 1548, 1.18], [452, 1502, 1.0],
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
    [372, 1522, 18, 8], [390, 1510, 10, 12], [430, 1546, 12, 10],
    [448, 1574, 14, 8], [350, 1562, 16, 7], [400, 1588, 22, 10],
  ];
  for (const [e, s, wM, dM] of beds) {
    const [x, z] = surveyToScene(e, s);
    const y = getGroundY(x, z);
    box(THREE, g, wM * SCALE, 0.1, dM * SCALE, mats.lawn, x, y + 0.08, z, false);
  }
  return g;
}

function buildWuChungLibrary(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'wu-chung-library';
  placeAt(g, 32.0, 1585.0, getGroundY);
  const w = 27.8 * SCALE;
  const d = 35.3 * SCALE;
  box(THREE, g, w + 0.5, 0.9, d + 0.5, mats.stone, 0, 0.45, 0);

  // Stacked cantilevered slabs with chamfered white fascias and ribbon glass.
  box(THREE, g, w, 3.3, d, mats.white, 0, 2.55, 0);
  box(THREE, g, w + 3.2, 2.7, d + 2.0, mats.ivory, 0, 5.6, 0);
  box(THREE, g, w + 4.4, 2.6, d + 2.8, mats.white, 0, 8.25, 0);
  box(THREE, g, w + 2.4, 0.36, d + 2.8, mats.trim, 0, 4.2, 0, false);
  box(THREE, g, w + 3.6, 0.36, d + 3.2, mats.trim, 0, 6.95, 0, false);
  box(THREE, g, w + 4.6, 0.24, d + 3.0, mats.roof, 0, 9.65, 0, false);
  for (const [yy, span] of [[5.6, w + 3.2], [8.25, w + 4.4]]) {
    const chamfer = box(THREE, g, span * 0.98, 0.42, 0.55, mats.ivory, 0, yy + 1.15, (d + 2.8) / 2 + 0.15, false);
    chamfer.rotation.x = -0.35;
  }
  for (const [yy, span, depth] of [[2.55, w, d / 2], [5.55, w + 2.4, d / 2 + 0.8], [8.15, w + 3.3, d / 2 + 1.1]]) {
    ribbonFace(THREE, g, mats, span, yy, depth, 0.62);
    ribbonFace(THREE, g, mats, span, yy, -depth, 0.58);
    box(THREE, g, span * 0.92, 0.55, 0.42, mats.ivory, 0, yy + 0.72, depth + 0.28, false);
    box(THREE, g, span * 0.92, 0.55, 0.42, mats.ivory, 0, yy + 0.72, -depth - 0.28, false);
  }

  // Twin rounded board-formed stair / service towers.
  cyl(THREE, g, 2.15, 2.25, 13.4, mats.concrete, -3.6, 7.0, 2.55, 22);
  cyl(THREE, g, 2.15, 2.25, 13.4, mats.concrete, 3.6, 7.0, 2.55, 22);
  for (let i = 0; i < 10; i++) {
    box(THREE, g, 0.08, 12.2, 0.08, mats.rawTowerDark, -3.6, 6.6, 4.7, false);
    box(THREE, g, 0.08, 12.2, 0.08, mats.rawTowerDark, 3.6, 6.6, 4.7, false);
  }
  box(THREE, g, 0.18, 10.2, 0.7, mats.glass, -3.4, 6.2, 4.15, false);
  box(THREE, g, 0.18, 10.2, 0.7, mats.glass, 3.4, 6.2, 4.15, false);
  box(THREE, g, 2.4, 0.22, 2.4, mats.roof, -3.6, 13.8, 2.55, false);
  box(THREE, g, 2.4, 0.22, 2.4, mats.roof, 3.6, 13.8, 2.55, false);

  colonnade(THREE, g, mats, 12.6, -d / 2 - 1.5, 0.9, 2.5, 6);
  box(THREE, g, 8.2, 2.4, 0.1, mats.glassLite, 0, 1.7, -d / 2 - 0.08, false);
  stairFlight(THREE, g, mats, 10.4, 5, 0, -d / 2 - 4.4, -1);
  return g;
}

function buildTCCheng(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'tc-cheng-building';
  placeAt(g, 20.52, 1546.59, getGroundY);
  const w = 53 * SCALE;
  const d = 14 * SCALE;
  const h = 18.0 * SCALE;
  box(THREE, g, w + 0.5, 0.8, d + 0.5, mats.stone, 0, 0.4, 0);
  box(THREE, g, w, h, d, mats.white, 0, 0.8 + h / 2, 0);
  // West teaching return from OSM wings.
  box(THREE, g, 22 * SCALE, 16.4 * SCALE, 18 * SCALE, mats.ivory, -w / 2 - 6.4, 0.8 + 8.2 * SCALE, -4.2);

  for (let i = 0; i < 5; i++) {
    const yy = 1.9 + i * 1.85;
    ribbonFace(THREE, g, mats, w, yy, d / 2, 0.7);
    ribbonFace(THREE, g, mats, w, yy, -d / 2, 0.66);
  }
  finRow(THREE, g, mats, w, h * 0.9, 0.8 + h / 2, d / 2, 14, 0.14, 0.26);
  roofTrim(THREE, g, mats, w, d, 0.8 + h + 0.08);

  // Covered walkway along United Road.
  box(THREE, g, w + 8, 0.18, 4.6, mats.trim, -2, 3.15, d / 2 + 2.6, false);
  for (let i = 0; i < 10; i++) {
    const t = -w / 2 + 2 + i * ((w + 4) / 9);
    box(THREE, g, 0.26, 2.9, 0.26, mats.white, t, 1.55, d / 2 + 4.4);
  }
  return g;
}

function buildSiYuanAmenities(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'si-yuan-amenities-centre';
  placeAt(g, 10, 1562.5, getGroundY);
  box(THREE, g, 16.4, 0.28, 8.6, mats.paveLite, 0, 0.14, 0, false);
  box(THREE, g, 15.2, 3.4, 7.4, mats.warm, 0, 1.85, 0);
  box(THREE, g, 15.6, 0.16, 7.8, mats.trim, 0, 3.62, 0, false);
  for (let i = -3; i <= 3; i++) {
    box(THREE, g, 1.35, 1.55, 0.08, mats.glassDeep, i * 1.9, 1.85, 3.74, false);
  }
  box(THREE, g, 8.8, 0.16, 3.2, mats.terracotta, 0, 3.35, 4.6);
  return g;
}

function buildCheungChukShan(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'cheung-chuk-shan-amenities';
  placeAt(g, 121.41, 1574.96, getGroundY);
  const w = 62 * SCALE;
  const d = 23 * SCALE;
  box(THREE, g, w + 0.5, 0.8, d + 0.5, mats.stone, 0, 0.4, 0);
  box(THREE, g, w, 8.4, d, mats.white, 0, 5.0, 0);
  // Cantilevered gymnasium volume.
  box(THREE, g, 24 * SCALE, 5.6, d + 1.6, mats.ivory, w / 2 - 7.2, 10.4, 0);
  box(THREE, g, 18.4, 2.4, 0.12, mats.glassDeep, w / 2 - 7.2, 8.6, d / 2 + 0.9, false);
  cyl(THREE, g, 0.7, 0.7, 0.35, mats.concrete, w / 2 - 12.4, 6.4, d / 2 + 0.2, 12);
  cyl(THREE, g, 0.7, 0.7, 0.35, mats.concrete, w / 2 - 2.2, 6.4, d / 2 + 0.2, 12);
  for (let i = 0; i < 3; i++) {
    ribbonFace(THREE, g, mats, w - 14, 2.0 + i * 2.15, -d / 2, 0.7);
  }
  roofTrim(THREE, g, mats, w, d, 9.3);
  box(THREE, g, 24 * SCALE + 0.3, 0.16, d + 1.9, mats.roof, w / 2 - 7.2, 13.3, 0, false);
  return g;
}

function buildTsangShiuTim(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'tsang-shiu-tim-building';
  placeAt(g, 6.86, 1630.07, getGroundY);
  const w = 61 * SCALE;
  const d = 12.5 * SCALE;
  const h = 15.0 * SCALE;
  box(THREE, g, w + 0.4, 0.7, d + 0.4, mats.stone, 0, 0.35, 0);
  box(THREE, g, w, h, d, mats.ivory, 0, 0.7 + h / 2, 0);
  for (let i = 0; i < 4; i++) {
    const yy = 1.7 + i * 1.85;
    ribbonFace(THREE, g, mats, w, yy, d / 2, 0.7);
    ribbonFace(THREE, g, mats, w, yy, -d / 2, 0.66);
    box(THREE, g, w + 0.2, 0.12, 0.28, mats.trim, 0, yy + 0.48, d / 2 + 0.16, false);
  }
  finRow(THREE, g, mats, w, h * 0.96, 0.7 + h / 2, -d / 2, 20, 0.2, 0.46);
  finRow(THREE, g, mats, w, h * 0.74, 0.7 + h * 0.55, d / 2, 16, 0.14, 0.3);
  colonnade(THREE, g, mats, w * 0.86, -d / 2 - 1.2, 0.7, 2.4, 12);
  box(THREE, g, w * 0.7, 0.12, 2.4, mats.lawn, 0, 0.7 + h + 0.22, 0, false);
  roofTrim(THREE, g, mats, w, d, 0.7 + h + 0.08);
  stairFlight(THREE, g, mats, 10.4, 7, 0, -d / 2 - 4.2, -1);
  box(THREE, g, 22, 0.14, 8.2, mats.pave, 0, 0.1, -d / 2 - 8.0, false);
  box(THREE, g, 14, 0.12, 5.4, mats.lawnLite, -8.4, 0.16, -d / 2 - 12.4, false);
  box(THREE, g, 12, 0.12, 5.0, mats.lawn, 8.6, 0.16, -d / 2 - 12.2, false);
  return g;
}

function buildAdamSchall(THREE, mats, getGroundY) {
  const g = hostelTower(
    THREE, mats, 'adam-schall-residence', 118.37, 1481.97, 52, 28, 11.5, 3, getGroundY, mats.white, mats.trim,
  );
  // Ivy-covered cylindrical stair towers and hillside lawn terraces.
  for (const sx of [-8.4, 8.4]) {
    cyl(THREE, g, 1.65, 1.75, 9.4, mats.ivy, sx, 5.1, 6.8, 16);
    cyl(THREE, g, 1.28, 1.32, 9.1, mats.concrete, sx, 4.95, 6.8, 12);
  }
  const d = 28 * SCALE;
  for (let i = 0; i < 4; i++) {
    box(THREE, g, 24 - i * 1.5, 0.18, 4.6, i % 2 ? mats.lawn : mats.lawnLite, 0, 0.12 + i * 0.2, d / 2 + 3.6 + i * 1.7, false);
  }
  box(THREE, g, 18, 0.1, 3.2, mats.paveLite, 0, 0.1, d / 2 + 11.4, false);
  addTree(THREE, g, mats, -12.4, 0.2, 8.8, 1.2);
  addTree(THREE, g, mats, 12.8, 0.2, 9.2, 1.15);
  return g;
}

function buildChanChunHa(THREE, mats, getGroundY) {
  const g = hostelTower(
    THREE, mats, 'chan-chun-ha-hostel', 44.49, 1466.64, 28, 42, 33.0, 9, getGroundY, mats.ivory, mats.white,
  );
  // External zigzag stair and curved entrance pavilion.
  const d = 42 * SCALE;
  for (let i = 0; i < 9; i++) {
    box(THREE, g, 2.6, 0.12, 1.5, mats.trim, 8.6, 1.4 + i * 1.85, d / 2 + 0.9, false);
    box(THREE, g, 0.08, 0.7, 1.5, mats.metal, 9.8, 1.8 + i * 1.85, d / 2 + 0.9, false);
  }
  const curve = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.5, 3.2, 18, 1, false, 0, Math.PI), mats.white);
  curve.position.set(-4.2, 1.8, d / 2 + 1.6);
  addMesh(g, curve, true);
  box(THREE, g, 6.4, 2.2, 0.1, mats.glassLite, -4.2, 1.5, d / 2 + 3.3, false);
  return g;
}

function buildUnitedHostels(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'united-college-hostels';
  g.add(buildAdamSchall(THREE, mats, getGroundY));
  g.add(hostelTower(THREE, mats, 'bethlehem-hall', 173.51, 1520.14, 24, 36, 17.1, 5, getGroundY, mats.mint, mats.mintDeep));
  g.add(buildChanChunHa(THREE, mats, getGroundY));
  g.add(hostelTower(THREE, mats, 'hang-seng-hall', 54.07, 1370.09, 36, 34, 22.3, 6, getGroundY, mats.ivory, mats.mintDeep));
  const hang = g.getObjectByName('hang-seng-hall');
  if (hang) {
    cyl(THREE, hang, 1.5, 1.6, 14.2, mats.white, 8.4, 7.4, 6.2, 14);
  }
  const beth = g.getObjectByName('bethlehem-hall');
  if (beth) {
    cyl(THREE, beth, 1.35, 1.45, 11.4, mats.white, -5.6, 6.1, 8.2, 14);
    cyl(THREE, beth, 1.35, 1.45, 11.4, mats.white, 5.6, 6.1, 8.2, 14);
  }
  return g;
}

function buildUnitedPlaza(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'united-college-plaza';
  placeAt(g, 52, 1518, getGroundY);

  box(THREE, g, 42, 0.16, 36, mats.pave, 0, 0.08, 0, false);
  box(THREE, g, 16.8, 0.12, 12.6, mats.lawnLite, -9.2, 0.18, 7.0, false);
  box(THREE, g, 13.0, 0.12, 11.0, mats.lawn, 11.2, 0.18, -8.0, false);

  for (let i = 0; i < 10; i++) {
    box(
      THREE, g, 20.2 - i * 0.12, 0.22, 1.18,
      i % 2 ? mats.step : mats.terracotta,
      -1.2, 0.2 + i * 0.22, 13.6 - i * 1.05, false,
    );
  }

  for (let i = 0; i < 7; i++) {
    const r = 5.8 + i * 1.05;
    const seat = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r + 0.08, 0.24, 24, 1, false, Math.PI * 1.02, Math.PI * 0.96),
      i % 2 ? mats.paveLite : mats.step,
    );
    seat.position.set(2.4, 0.24 + i * 0.22, -9.2);
    addMesh(g, seat, false);
  }
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(12.4, 12.4, 2.05, 24, 1, true, Math.PI * 1.05, Math.PI * 0.9),
    mats.stone,
  );
  wall.position.set(2.4, 1.28, -9.2);
  addMesh(g, wall, true);

  const trees = [
    [-16, -10, 1.2], [16.4, -11, 1.15], [-17.2, 8, 1.05],
    [15.8, 9.4, 1.22], [-4, 14.2, 1.0], [8.2, 13.6, 1.12],
  ];
  for (const [tx, tz, sc] of trees) addTree(THREE, g, mats, tx, 0.12, tz, sc);
  return g;
}

function buildTennisCourts(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'united-college-tennis-courts';
  placeAt(g, -98.0, 1649.0, getGroundY);
  box(THREE, g, 28, 0.12, 22, mats.courtClay, 0, 0.08, 0, false);
  for (const [cx, cz] of [[-6.4, 0], [6.4, 0]]) {
    box(THREE, g, 11.2, 0.06, 18.4, mats.courtGreen, cx, 0.16, cz, false);
    box(THREE, g, 10.4, 0.03, 0.08, mats.white, cx, 0.2, cz, false);
    box(THREE, g, 0.08, 0.03, 17.6, mats.white, cx, 0.2, cz, false);
    box(THREE, g, 0.06, 1.05, 10.6, mats.metal, cx, 0.7, cz, false);
  }
  box(THREE, g, 28.4, 1.4, 0.08, mats.metal, 0, 0.8, 11.1, false);
  box(THREE, g, 28.4, 1.4, 0.08, mats.metal, 0, 0.8, -11.1, false);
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
  root.add(buildTCCheng(THREE, mats, getGroundY));
  root.add(buildSiYuanAmenities(THREE, mats, getGroundY));
  root.add(buildWuChungLibrary(THREE, mats, getGroundY));
  root.add(buildCheungChukShan(THREE, mats, getGroundY));
  root.add(buildTsangShiuTim(THREE, mats, getGroundY));
  root.add(buildUnitedPlaza(THREE, mats, getGroundY));
  root.add(buildUnitedHostels(THREE, mats, getGroundY));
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
