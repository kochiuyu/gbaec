/**
 * Cartoon-3D hero landmarks for CUHK New Asia College and United College.
 * Standalone Three.js ES module. Scene frame matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 * Survey coordinates are LAE/Explorer east-south metres.
 *
 * Pavilion of Harmony and the two college water towers live in central-upper.js
 * and are intentionally omitted here.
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
  return {
    id,
    ring,
    surveyBox: surveyBoxFromRing(ring),
    scene: sceneAabbFromSurveyRing(ring),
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
  exclusion('new-asia-circular-plaza', ringBox(392.0, 1548.0, 428.0, 1592.0), {
    name: 'New Asia Circular Plaza',
  }),
  exclusion('leung-hung-kee-staff-student-centre', [
    [460.0, 1555.0], [515.0, 1555.0], [515.0, 1609.0], [460.0, 1609.0],
  ], { osmIds: [131, 264], name: 'Staff Student Centre – Leung Hung Kee Building' }),
  exclusion('friendship-lodge', [
    [430.0, 1462.0], [456.0, 1462.0], [456.0, 1487.0], [430.0, 1487.0],
  ], { osmIds: [35], name: 'Friendship Lodge' }),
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
  ], { osmIds: [293], name: 'Hang Seng Hall' }),
  exclusion('si-yuan-amenities-centre', ringBox(-8.0, 1554.0, 28.0, 1572.0), {
    name: 'Si Yuan Amenities Centre',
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
  labelAt('cheng-ming', 'Cheng Ming Building', 361.5, 1540.2, 14, { band: 'far', priority: 13 }),
  labelAt('humanities', 'Humanities Building', 371, 1497, 16, { band: 'far', priority: 14 }),
  labelAt('na-plaza', 'New Asia Circular Plaza', 408, 1568, 8, { band: 'far', priority: 15 }),
  labelAt('xuesi', 'Xuesi Hall', 526, 1508, 16, { band: 'far', priority: 16 }),
  labelAt('chih-hsing', 'Chih Hsing Hall', 580, 1549, 18, { band: 'far', priority: 17 }),
  labelAt('united', 'United College', 70, 1568, 18, { band: 'far', priority: 7 }),
  labelAt('tc-cheng', 'T.C. Cheng Building', 6, 1538, 18, { band: 'far', priority: 18 }),
  labelAt('wu-chung', 'Wu Chung Library', 32, 1585, 16, { band: 'far', priority: 19 }),
  labelAt('cheung-chuk-shan', 'Cheung Chuk Shan Amenities', 128, 1576, 16, { band: 'far', priority: 20 }),
  labelAt('si-yuan', 'Si Yuan Amenities Centre', 10, 1562, 8, { band: 'far', priority: 21 }),
  labelAt('uc-plaza', 'United College Plaza', 52, 1518, 8, { band: 'far', priority: 22 }),
  labelAt('adam-schall', 'Adam Schall Residence', 118, 1482, 22, { band: 'far', priority: 23 }),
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
    ivory: mat(THREE, 0xf1eadc, { roughness: 0.7 }),
    sand: mat(THREE, 0xd9cbb6, { roughness: 0.76 }),
    stone: mat(THREE, 0xcfc6b4, { roughness: 0.8 }),
    warm: mat(THREE, 0xe4d3bc, { roughness: 0.72 }),
    terracotta: mat(THREE, 0xc47a52, { roughness: 0.68 }),
    brick: mat(THREE, 0xb56a4a, { roughness: 0.74 }),
    clay: mat(THREE, 0xa85a40, { roughness: 0.72 }),
    trim: mat(THREE, 0xcfc6b8, { roughness: 0.7 }),
    roof: mat(THREE, 0xb7b0a4, { roughness: 0.82 }),
    slate: mat(THREE, 0x5c656c, { roughness: 0.62 }),
    glass: glass(THREE, 0x7aa8b8, 0.78),
    glassDeep: glass(THREE, 0x4e7384, 0.86),
    glassLite: glass(THREE, 0x9ec4d0, 0.64),
    pave: mat(THREE, 0xd8cbb4, { roughness: 0.9 }),
    paveLite: mat(THREE, 0xe6d7be, { roughness: 0.88 }),
    step: mat(THREE, 0xcbb89a, { roughness: 0.86 }),
    lawn: mat(THREE, 0x7d955c, { roughness: 0.92 }),
    lawnLite: mat(THREE, 0x8aaa64, { roughness: 0.9 }),
    leaf: mat(THREE, 0x6f9a58, { roughness: 0.86 }),
    leafDark: mat(THREE, 0x5d8a4c, { roughness: 0.86 }),
    bark: mat(THREE, 0x6b4a2e, { roughness: 0.9 }),
    concrete: mat(THREE, 0xc9c3b6, { roughness: 0.8 }),
    white: mat(THREE, 0xeee8dc, { roughness: 0.66 }),
    bronze: mat(THREE, 0x8b6746, { roughness: 0.42, metalness: 0.38 }),
    plaque: mat(THREE, 0xd8c48a, { roughness: 0.4, metalness: 0.28 }),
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

function roofTrim(THREE, parent, mats, w, d, y) {
  box(THREE, parent, w + 0.28, 0.16, d + 0.28, mats.trim, 0, y, 0, false);
  box(THREE, parent, w + 0.08, 0.1, d + 0.08, mats.roof, 0, y + 0.12, 0, false);
}

function windowGrid(THREE, parent, mats, w, d, y, cols, rowsHint, paneW = 0.72, paneH = 0.78) {
  const faces = [
    { axis: 'z', sign: 1, span: w, depth: d },
    { axis: 'z', sign: -1, span: w, depth: d },
    { axis: 'x', sign: 1, span: d, depth: w },
    { axis: 'x', sign: -1, span: d, depth: w },
  ];
  for (const face of faces) {
    const count = Math.max(2, Math.round(cols * (face.span / Math.max(w, d))));
    const gap = face.span / (count + 0.35);
    for (let i = 0; i < count; i++) {
      const t = -face.span / 2 + gap * (i + 0.7);
      if (face.axis === 'z') {
        box(THREE, parent, paneW, paneH, 0.07, mats.glassDeep, t, y, face.sign * (d / 2 + 0.04), false);
      } else {
        box(THREE, parent, 0.07, paneH, paneW, mats.glass, face.sign * (w / 2 + 0.04), y, t, false);
      }
    }
  }
  void rowsHint;
}

function sunshadeRow(THREE, parent, mats, w, d, y, alongX = true) {
  if (alongX) {
    box(THREE, parent, w + 0.2, 0.08, 0.42, mats.terracotta, 0, y, d / 2 + 0.22, false);
    box(THREE, parent, w + 0.2, 0.08, 0.42, mats.terracotta, 0, y, -d / 2 - 0.22, false);
  } else {
    box(THREE, parent, 0.42, 0.08, d + 0.2, mats.terracotta, w / 2 + 0.22, y, 0, false);
    box(THREE, parent, 0.42, 0.08, d + 0.2, mats.terracotta, -w / 2 - 0.22, y, 0, false);
  }
}

function balconyBand(THREE, parent, mats, w, d, y) {
  box(THREE, parent, w + 0.55, 0.1, 0.62, mats.warm, 0, y, d / 2 + 0.28, false);
  box(THREE, parent, w + 0.55, 0.1, 0.62, mats.warm, 0, y, -d / 2 - 0.28, false);
  box(THREE, parent, 0.62, 0.1, d + 0.2, mats.warm, w / 2 + 0.28, y, 0, false);
  box(THREE, parent, 0.62, 0.1, d + 0.2, mats.warm, -w / 2 - 0.28, y, 0, false);
  box(THREE, parent, w + 0.5, 0.42, 0.06, mats.terracotta, 0, y + 0.26, d / 2 + 0.56, false);
  box(THREE, parent, w + 0.5, 0.42, 0.06, mats.terracotta, 0, y + 0.26, -d / 2 - 0.56, false);
}

function placeAt(group, east, south, getGroundY) {
  const [x, z] = surveyToScene(east, south);
  const y = getGroundY(x, z);
  group.position.set(x, y, z);
  return { x, y, z };
}

function teachingBlock(THREE, mats, name, east, south, wM, dM, hM, floors, getGroundY, wallMat) {
  const g = new THREE.Group();
  g.name = name;
  placeAt(g, east, south, getGroundY);
  const w = wM * SCALE;
  const d = dM * SCALE;
  const h = hM * SCALE;
  box(THREE, g, w + 0.4, 0.7, d + 0.4, mats.stone, 0, 0.35, 0);
  box(THREE, g, w, h, d, wallMat || mats.cream, 0, 0.7 + h / 2, 0);
  const floorH = h / Math.max(2, floors);
  for (let i = 0; i < floors; i++) {
    const yy = 0.7 + floorH * (i + 0.55);
    windowGrid(THREE, g, mats, w, d, yy, Math.max(4, Math.round(wM / 4.2)));
    sunshadeRow(THREE, g, mats, w, d, yy + paneShade(floorH), true);
  }
  roofTrim(THREE, g, mats, w, d, 0.7 + h + 0.08);
  return g;
}

function paneShade(floorH) {
  return Math.min(0.62, floorH * 0.28);
}

function hostelBlock(THREE, mats, name, east, south, wM, dM, hM, floors, getGroundY) {
  const g = new THREE.Group();
  g.name = name;
  placeAt(g, east, south, getGroundY);
  const w = wM * SCALE;
  const d = dM * SCALE;
  const h = hM * SCALE;
  box(THREE, g, w + 0.5, 0.8, d + 0.5, mats.stone, 0, 0.4, 0);
  box(THREE, g, w, h, d, mats.warm, 0, 0.8 + h / 2, 0);
  const floorH = h / Math.max(3, floors);
  for (let i = 0; i < floors; i++) {
    const yy = 0.8 + floorH * (i + 0.52);
    windowGrid(THREE, g, mats, w - 0.2, d - 0.2, yy, Math.max(4, Math.round(wM / 3.6)), floors, 0.62, 0.7);
    balconyBand(THREE, g, mats, w, d, yy - 0.48);
  }
  roofTrim(THREE, g, mats, w, d, 0.8 + h + 0.08);
  box(THREE, g, 3.4, 1.1, 2.6, mats.roof, w * 0.18, 1.45 + h, 0);
  return g;
}

function buildHumanities(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'humanities-building';
  // Stepped teaching bar matching the OSM ring: west classroom wing, east return.
  const west = teachingBlock(THREE, mats, 'humanities-west', 343.5, 1498.2, 33, 16.5, 14.2, 4, getGroundY, mats.sand);
  const mid = teachingBlock(THREE, mats, 'humanities-mid', 373.5, 1496.4, 30, 14.8, 15.4, 4, getGroundY, mats.cream);
  const east = teachingBlock(THREE, mats, 'humanities-east', 401.5, 1494.8, 26, 18.4, 15.9, 4, getGroundY, mats.warm);
  g.add(west, mid, east);

  const [x, z] = surveyToScene(386, 1506.5);
  const y = getGroundY(x, z);
  const entry = new THREE.Group();
  entry.position.set(x, y, z);
  box(THREE, entry, 10.4, 0.18, 4.6, mats.trim, 0, 3.55, 0);
  box(THREE, entry, 0.22, 3.3, 0.22, mats.stone, -4.2, 1.75, 1.6);
  box(THREE, entry, 0.22, 3.3, 0.22, mats.stone, 4.2, 1.75, 1.6);
  box(THREE, entry, 6.4, 2.6, 0.12, mats.glassDeep, 0, 1.7, 0.2, false);
  for (let i = 0; i < 5; i++) {
    box(THREE, entry, 8.6, 0.16, 0.7, i % 2 ? mats.step : mats.paveLite, 0, 0.1 + i * 0.16, 2.6 - i * 0.55, false);
  }
  g.add(entry);
  return g;
}

function buildChengMing(THREE, mats, getGroundY) {
  const g = teachingBlock(
    THREE, mats, 'cheng-ming-building', 361.5, 1540.2, 52.4, 14.6, 11.6, 3, getGroundY, mats.ivory,
  );
  // Entrance canopy facing the circular plaza / south court, in local metres.
  const south = 8.2 * SCALE;
  box(THREE, g, 9.6, 0.16, 3.8, mats.trim, 0, 3.35, south);
  box(THREE, g, 0.2, 3.1, 0.2, mats.stone, -3.8, 1.65, south + 1.3);
  box(THREE, g, 0.2, 3.1, 0.2, mats.stone, 3.8, 1.65, south + 1.3);
  box(THREE, g, 5.2, 2.5, 0.12, mats.glassDeep, 0, 1.55, south - 1.4, false);
  box(THREE, g, 4.4, 0.7, 0.12, mats.plaque, 0, 3.05, south - 1.35, false);
  return g;
}

function buildChienMuLibrary(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'chien-mu-library';
  placeAt(g, 417, 1522, getGroundY);
  const w = 31.4 * SCALE;
  const d = 31.2 * SCALE;
  box(THREE, g, w + 0.6, 0.85, d + 0.6, mats.stone, 0, 0.42, 0);
  box(THREE, g, w, 8.4, d, mats.cream, 0, 5.05, 0);
  // Elevated mezzanine reading band, after the Berea College library model.
  box(THREE, g, w + 1.4, 2.3, d + 1.4, mats.warm, 0, 7.55, 0);
  box(THREE, g, w + 1.6, 0.14, d + 1.6, mats.trim, 0, 8.78, 0, false);
  for (const yy of [2.15, 4.05, 6.05]) {
    windowGrid(THREE, g, mats, w, d, yy, 7, 3, 0.78, 0.86);
    sunshadeRow(THREE, g, mats, w, d, yy + 0.58, true);
    sunshadeRow(THREE, g, mats, w, d, yy + 0.58, false);
  }
  windowGrid(THREE, g, mats, w + 1.2, d + 1.2, 7.55, 8, 1, 0.7, 0.72);
  roofTrim(THREE, g, mats, w + 1.4, d + 1.4, 8.95);
  box(THREE, g, 6.2, 1.15, 5.4, mats.roof, 3.2, 9.7, -2.4);

  // South entrance toward the circular plaza.
  box(THREE, g, 8.8, 3.3, 0.14, mats.glassLite, 0, 1.95, d / 2 + 0.08, false);
  box(THREE, g, 10.4, 0.18, 3.6, mats.trim, 0, 3.7, d / 2 + 1.5);
  box(THREE, g, 0.22, 3.4, 0.22, mats.stone, -4.2, 1.8, d / 2 + 2.6);
  box(THREE, g, 0.22, 3.4, 0.22, mats.stone, 4.2, 1.8, d / 2 + 2.6);
  for (let i = 0; i < 4; i++) {
    box(THREE, g, 9.2, 0.14, 0.62, i % 2 ? mats.step : mats.paveLite, 0, 0.1 + i * 0.14, d / 2 + 3.4 - i * 0.5, false);
  }
  return g;
}

function buildCircularPlaza(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'new-asia-circular-plaza';
  const [x, z] = surveyToScene(408.5, 1568.5);
  const y = getGroundY(x, z);
  g.position.set(x, y, z);

  cyl(THREE, g, 14.4, 14.6, 0.18, mats.pave, 0, 0.09, 0, 36, false);
  cyl(THREE, g, 4.6, 4.6, 0.12, mats.paveLite, 0, 0.22, 0, 28, false);
  box(THREE, g, 7.6, 0.1, 7.4, mats.lawnLite, 8.8, 0.18, -7.6, false);

  // Fan-shaped amphitheatre seating opening toward the library (local -Z / north).
  for (let i = 0; i < 8; i++) {
    const r = 5.6 + i * 1.12;
    const step = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r + 0.1, 0.28, 32, 1, false, Math.PI * 0.08, Math.PI * 0.98),
      i % 2 ? mats.step : mats.terracotta,
    );
    step.position.set(0, 0.28 + i * 0.26, 1.6);
    addMesh(g, step, false);
  }

  // Curved echo walls with graduate-name plaque bands.
  for (const [theta, len] of [[Math.PI * 0.16, Math.PI * 0.46], [Math.PI * 1.18, Math.PI * 0.46]]) {
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(13.55, 13.55, 2.85, 28, 1, true, theta, len),
      mats.stone,
    );
    wall.position.set(0, 1.62, 1.6);
    addMesh(g, wall, true);
    const plaque = new THREE.Mesh(
      new THREE.CylinderGeometry(13.64, 13.64, 0.62, 28, 1, true, theta + 0.04, len - 0.08),
      mats.plaque,
    );
    plaque.position.set(0, 2.05, 1.6);
    addMesh(g, plaque, false);
  }

  // Lawn sculpture plinth and courtyard trees.
  cyl(THREE, g, 0.55, 0.62, 0.28, mats.stone, 8.4, 0.28, -7.2, 10);
  box(THREE, g, 0.42, 1.35, 0.28, mats.bronze, 8.4, 1.05, -7.2);
  const trees = [
    [-11.2, -8.4, 1.15], [11.4, -7.8, 1.22], [-12.4, 6.2, 1.05],
    [12.2, 7.4, 1.18], [-6.8, 11.6, 0.98], [5.6, 12.2, 1.1],
    [-14.2, -1.2, 1.28], [14.0, 0.6, 1.2],
  ];
  for (const [tx, tz, sc] of trees) addTree(THREE, g, mats, tx, 0.12, tz, sc);
  return g;
}

function buildStaffStudentCentre(THREE, mats, getGroundY) {
  const g = teachingBlock(
    THREE, mats, 'leung-hung-kee', 490.5, 1582, 42, 38, 16.4, 4, getGroundY, mats.sand,
  );
  const north = -14 * SCALE;
  const west = -12.5 * SCALE;
  box(THREE, g, 12.4, 0.16, 4.2, mats.trim, west, 3.5, north);
  box(THREE, g, 8.6, 2.6, 0.12, mats.glass, west, 1.7, north - 1.6, false);
  return g;
}

function buildNewAsiaHostels(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'new-asia-hostels';
  g.add(hostelBlock(THREE, mats, 'friendship-lodge', 440, 1476.5, 22, 18, 14.2, 4, getGroundY));
  g.add(hostelBlock(THREE, mats, 'xuesi-hall', 526, 1508, 38, 16.5, 16.2, 5, getGroundY));
  g.add(hostelBlock(THREE, mats, 'chih-hsing-hall', 581, 1549, 32, 28, 20.4, 6, getGroundY));
  g.add(hostelBlock(THREE, mats, 'grace-tien-hall', 635, 1506, 34, 26, 17.4, 5, getGroundY));
  g.add(hostelBlock(THREE, mats, 'daisy-li-hall', 638, 1556, 30, 28, 18.2, 5, getGroundY));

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
    [448, 1574, 14, 8], [350, 1562, 16, 7],
  ];
  for (const [e, s, wM, dM] of beds) {
    const [x, z] = surveyToScene(e, s);
    const y = getGroundY(x, z);
    box(THREE, g, wM * SCALE, 0.1, dM * SCALE, mats.lawn, x, y + 0.08, z, false);
  }
  const pathPts = [
    [362, 1526], [390, 1534], [408, 1550], [417, 1542], [430, 1578], [470, 1588],
  ];
  for (let i = 0; i < pathPts.length - 1; i++) {
    const [x0, z0] = surveyToScene(pathPts[i][0], pathPts[i][1]);
    const [x1, z1] = surveyToScene(pathPts[i + 1][0], pathPts[i + 1][1]);
    const y0 = getGroundY(x0, z0) + 0.07;
    const y1 = getGroundY(x1, z1) + 0.07;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const mesh = box(THREE, g, 1.35, 0.06, len, mats.pave, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, false);
    mesh.rotation.y = Math.atan2(dx, dz);
  }
  return g;
}

function buildWuChungLibrary(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'wu-chung-library';
  placeAt(g, 32, 1584.5, getGroundY);
  const w = 27.2 * SCALE;
  const d = 33.4 * SCALE;
  box(THREE, g, w + 0.5, 0.9, d + 0.5, mats.stone, 0, 0.45, 0);
  // Horizontal three-storey library, white-painted brutalist mass.
  box(THREE, g, w, 7.6, d, mats.white, 0, 4.7, 0);
  box(THREE, g, w + 2.4, 2.15, d - 1.2, mats.ivory, 0.4, 8.55, 0);
  for (const yy of [2.2, 4.35, 6.5]) {
    windowGrid(THREE, g, mats, w, d, yy, 6, 3, 0.82, 0.8);
    sunshadeRow(THREE, g, mats, w, d, yy + 0.55, true);
  }
  windowGrid(THREE, g, mats, w + 2.2, d - 1.4, 8.55, 7, 1, 0.7, 0.7);
  roofTrim(THREE, g, mats, w + 2.4, d, 9.75);

  // Circular circulation core on the east face.
  cyl(THREE, g, 2.15, 2.25, 9.4, mats.concrete, w / 2 + 0.4, 5.1, 4.2, 18);
  cyl(THREE, g, 2.28, 2.28, 0.18, mats.trim, w / 2 + 0.4, 9.9, 4.2, 18, false);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    box(
      THREE, g, 0.08, 1.15, 0.55, mats.glassDeep,
      w / 2 + 0.4 + Math.cos(a) * 2.22, 3.2 + (i % 3) * 2.1, 4.2 + Math.sin(a) * 2.22, false,
    );
  }

  // Elevated portico facing the college plaza (north / -Z).
  box(THREE, g, 12.4, 0.2, 5.2, mats.trim, -1.2, 3.55, -d / 2 - 1.8);
  box(THREE, g, 0.28, 3.3, 0.28, mats.stone, -6.2, 1.75, -d / 2 - 3.4);
  box(THREE, g, 0.28, 3.3, 0.28, mats.stone, 3.8, 1.75, -d / 2 - 3.4);
  box(THREE, g, 8.4, 2.7, 0.12, mats.glassLite, -1.2, 1.7, -d / 2 - 0.08, false);
  for (let i = 0; i < 6; i++) {
    box(THREE, g, 11.2, 0.16, 0.72, i % 2 ? mats.step : mats.paveLite, -1.2, 0.12 + i * 0.18, -d / 2 - 5.4 + i * 0.55, false);
  }
  return g;
}

function buildTCCheng(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'tc-cheng-building';
  placeAt(g, 4.5, 1538.5, getGroundY);
  const w = 72 * SCALE;
  const d = 28 * SCALE;
  box(THREE, g, w + 0.6, 0.85, d + 0.6, mats.stone, 0, 0.42, 0);
  box(THREE, g, w, 12.8, d, mats.cream, 0, 7.25, 0);
  // West teaching return matching the OSM crank.
  box(THREE, g, 18 * SCALE, 12.2, 16 * SCALE, mats.sand, -w / 2 + 4.2, 6.95, -d / 2 - 3.4);
  for (let i = 0; i < 5; i++) {
    const yy = 2.15 + i * 2.25;
    windowGrid(THREE, g, mats, w, d, yy, 14, 5, 0.7, 0.78);
    sunshadeRow(THREE, g, mats, w, d, yy + 0.55, true);
  }
  roofTrim(THREE, g, mats, w, d, 13.75);
  box(THREE, g, 8.4, 1.2, 5.2, mats.roof, 10, 14.5, -2);

  // South entrance canopy toward United Road / plaza.
  box(THREE, g, 11.2, 0.18, 4.4, mats.trim, 4, 3.65, d / 2 + 1.7);
  box(THREE, g, 0.24, 3.4, 0.24, mats.stone, -0.6, 1.8, d / 2 + 3.2);
  box(THREE, g, 0.24, 3.4, 0.24, mats.stone, 8.6, 1.8, d / 2 + 3.2);
  box(THREE, g, 7.2, 2.8, 0.12, mats.glassDeep, 4, 1.75, d / 2 + 0.08, false);
  return g;
}

function buildSiYuanAmenities(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'si-yuan-amenities-centre';
  placeAt(g, 10, 1562.5, getGroundY);
  // Lower-ground amenities pavilion tucked against T.C. Cheng.
  box(THREE, g, 16.4, 0.28, 8.6, mats.paveLite, 0, 0.14, 0, false);
  box(THREE, g, 15.2, 3.4, 7.4, mats.warm, 0, 1.85, 0);
  box(THREE, g, 15.6, 0.16, 7.8, mats.trim, 0, 3.62, 0, false);
  for (let i = -3; i <= 3; i++) {
    box(THREE, g, 1.35, 1.55, 0.08, mats.glassDeep, i * 1.9, 1.85, 3.74, false);
  }
  box(THREE, g, 8.8, 0.16, 3.2, mats.terracotta, 0, 3.35, 4.6);
  box(THREE, g, 0.2, 3.1, 0.2, mats.stone, -3.6, 1.65, 5.6);
  box(THREE, g, 0.2, 3.1, 0.2, mats.stone, 3.6, 1.65, 5.6);
  box(THREE, g, 3.4, 2.4, 0.1, mats.glassLite, 0, 1.45, 3.76, false);
  box(THREE, g, 4.6, 0.55, 0.1, mats.plaque, 0, 3.05, 3.78, false);
  return g;
}

function buildCheungChukShan(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'cheung-chuk-shan-amenities';
  placeAt(g, 128.5, 1576, getGroundY);
  const w = 78 * SCALE;
  const d = 26 * SCALE;
  box(THREE, g, w + 0.5, 0.8, d + 0.5, mats.stone, 0, 0.4, 0);
  box(THREE, g, w, 10.6, d, mats.sand, 0, 6.1, 0);
  // Gymnasium volume on the east end.
  box(THREE, g, 22 * SCALE, 13.4, d + 1.2, mats.warm, w / 2 - 8.4, 7.5, 0);
  for (let i = 0; i < 4; i++) {
    const yy = 2.05 + i * 2.2;
    windowGrid(THREE, g, mats, w - 12, d, yy, 12, 4, 0.74, 0.76);
    sunshadeRow(THREE, g, mats, w - 12, d, yy + 0.52, true);
  }
  // Canteen glazing on the plaza side.
  box(THREE, g, 18.4, 3.2, 0.12, mats.glassLite, -10, 2.05, -d / 2 - 0.08, false);
  box(THREE, g, 20.2, 0.16, 3.6, mats.trim, -10, 3.85, -d / 2 - 1.5);
  roofTrim(THREE, g, mats, w, d, 11.5);
  box(THREE, g, 22 * SCALE + 0.3, 0.16, d + 1.5, mats.roof, w / 2 - 8.4, 14.3, 0, false);
  return g;
}

function buildTsangShiuTim(THREE, mats, getGroundY) {
  return teachingBlock(
    THREE, mats, 'tsang-shiu-tim-building', 7.5, 1630.2, 58, 11.5, 14.2, 4, getGroundY, mats.ivory,
  );
}

function buildUnitedHostels(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'united-college-hostels';
  g.add(hostelBlock(THREE, mats, 'adam-schall-residence', 118, 1484, 52, 28, 22.4, 7, getGroundY));
  g.add(hostelBlock(THREE, mats, 'bethlehem-hall', 173, 1518, 24, 36, 16.2, 5, getGroundY));
  g.add(hostelBlock(THREE, mats, 'chan-chun-ha-hostel', 46, 1464, 28, 48, 24.6, 7, getGroundY));
  g.add(hostelBlock(THREE, mats, 'hang-seng-hall', 53, 1369, 36, 34, 20.4, 6, getGroundY));
  return g;
}

function buildUnitedPlaza(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'united-college-plaza';
  const [x, z] = surveyToScene(52, 1518);
  const y = getGroundY(x, z);
  g.position.set(x, y, z);

  box(THREE, g, 42, 0.16, 36, mats.pave, 0, 0.08, 0, false);
  box(THREE, g, 16.8, 0.12, 12.6, mats.lawnLite, -9.2, 0.18, 7.0, false);
  box(THREE, g, 13.0, 0.12, 11.0, mats.lawn, 11.2, 0.18, -8.0, false);

  // Central college steps climbing toward T.C. Cheng / Wu Chung.
  for (let i = 0; i < 10; i++) {
    box(
      THREE, g, 20.2 - i * 0.12, 0.22, 1.18,
      i % 2 ? mats.step : mats.terracotta,
      -1.2, 0.2 + i * 0.22, 13.6 - i * 1.05, false,
    );
  }

  // Si Yuan Amphitheatre: compact fan of seats on the north court.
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
    [-12, 0.4, 1.18], [13.4, 1.2, 1.08],
  ];
  for (const [tx, tz, sc] of trees) addTree(THREE, g, mats, tx, 0.12, tz, sc);

  // Low seat walls and hillside planting.
  box(THREE, g, 8.4, 0.42, 0.38, mats.stone, -10.2, 0.32, -2.4);
  box(THREE, g, 8.4, 0.42, 0.38, mats.stone, 10.4, 0.32, 2.2);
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
  const pathPts = [
    [8, 1558], [20, 1572], [32, 1568], [52, 1548], [70, 1568], [100, 1574], [128, 1564],
  ];
  for (let i = 0; i < pathPts.length - 1; i++) {
    const [x0, z0] = surveyToScene(pathPts[i][0], pathPts[i][1]);
    const [x1, z1] = surveyToScene(pathPts[i + 1][0], pathPts[i + 1][1]);
    const y0 = getGroundY(x0, z0) + 0.07;
    const y1 = getGroundY(x1, z1) + 0.07;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const mesh = box(THREE, g, 1.3, 0.06, len, mats.pave, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, false);
    mesh.rotation.y = Math.atan2(dx, dz);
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
  root.add(buildHumanities(THREE, mats, getGroundY));
  root.add(buildChengMing(THREE, mats, getGroundY));
  root.add(buildChienMuLibrary(THREE, mats, getGroundY));
  root.add(buildCircularPlaza(THREE, mats, getGroundY));
  root.add(buildStaffStudentCentre(THREE, mats, getGroundY));
  root.add(buildNewAsiaHostels(THREE, mats, getGroundY));
  root.add(buildNewAsiaLandscape(THREE, mats, getGroundY));
  root.add(buildTCCheng(THREE, mats, getGroundY));
  root.add(buildSiYuanAmenities(THREE, mats, getGroundY));
  root.add(buildWuChungLibrary(THREE, mats, getGroundY));
  root.add(buildCheungChukShan(THREE, mats, getGroundY));
  root.add(buildTsangShiuTim(THREE, mats, getGroundY));
  root.add(buildUnitedPlaza(THREE, mats, getGroundY));
  root.add(buildUnitedHostels(THREE, mats, getGroundY));
  root.add(buildUnitedLandscape(THREE, mats, getGroundY));
  root.userData.exclusions = NA_UC_EXCLUSIONS;
  root.userData.labels = resolveLabelPositions(getGroundY);
  root.userData.getGroundY = getGroundY;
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
