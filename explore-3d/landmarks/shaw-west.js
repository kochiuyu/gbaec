/**
 * Cartoon-3D hero landmarks for CUHK Shaw College and the western / lower-west
 * college ridge: Wu Yee Sun, Lee Woo Sing, Morningside and S.H. Ho.
 * Standalone Three.js ES module. Scene frame matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 * Survey coordinates are LAE/Explorer east-south metres.
 *
 * Note: the baked campus landmark pin labelled "Shaw College" sits on the
 * Wu Yee Sun College footprint. These models follow OSM / Lands footprints.
 */

const SCALE = 0.55;
const ANCHOR_EAST = 636;
const ANCHOR_SOUTH = 2529;
const CYT_SCENE_Z = 50;
const DATUM_M = 12;

export const SHAW_WEST_FRAME = {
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

function exclusion(id, ring, extra = {}) {
  const easts = ring.map((p) => p[0]);
  const souths = ring.map((p) => p[1]);
  return {
    id,
    ring,
    surveyBox: [Math.min(...easts), Math.min(...souths), Math.max(...easts), Math.max(...souths)],
    scene: sceneAabbFromSurveyRing(ring),
    buildingIds: extra.buildingIds || [],
    ...extra,
  };
}

/**
 * Generic OSM / survey extrusions the main map should hide so these hero
 * models stay unique. Rings are survey east-south metres. `buildingIds` are
 * indices into cuhk-campus.json `buildings`.
 */
export const SHAW_WEST_EXCLUSIONS = [
  exclusion('kuo-mou-hall', [
    [-397, 1359], [-313, 1359], [-313, 1444], [-397, 1444],
  ], { buildingIds: [105, 108, 339, 151], name: 'Kuo Mou Hall' }),
  exclusion('shaw-lecture-theatre', [
    [-324, 1398], [-278, 1398], [-278, 1445], [-324, 1445],
  ], { buildingIds: [109, 338], name: 'Shaw College Lecture Theatre' }),
  exclusion('wen-lan-tang', [
    [-311, 1308], [-262, 1308], [-262, 1356], [-311, 1356],
  ], { buildingIds: [107, 337], name: 'Wen Lan Tang' }),
  exclusion('ya-qun-lodge', [
    [-281, 1349], [-248, 1349], [-248, 1380], [-281, 1380],
  ], { buildingIds: [155, 379], name: 'Ya Qun Lodge' }),
  exclusion('huen-wing-ming', [
    [-269, 1371], [-242, 1371], [-242, 1421], [-269, 1421],
  ], { buildingIds: [154, 380], name: 'Huen Wing Ming Building' }),
  exclusion('yat-sen-hall', [
    [-366, 1283], [-323, 1283], [-323, 1364], [-366, 1364],
  ], { buildingIds: [241, 335], name: 'Yat Sen Hall / Student Hostel I' }),
  exclusion('shaw-hostel-ii-low', [
    [-371, 1255], [-331, 1255], [-331, 1288], [-371, 1288],
  ], { buildingIds: [106, 336], name: 'Student Hostel II Low Block' }),
  exclusion('mona-shaw-hall', [
    [-312, 1258], [-242, 1258], [-242, 1313], [-312, 1313],
  ], { buildingIds: [201], name: 'Mona Shaw Hall' }),
  exclusion('wu-yee-sun-college', [
    [-232, 1397], [-153, 1397], [-153, 1481], [-232, 1481],
  ], { buildingIds: [104, 207, 360], name: 'Wu Yee Sun College' }),
  exclusion('house-of-sunny-living', [
    [-197, 1402], [-164, 1402], [-164, 1436], [-197, 1436],
  ], { buildingIds: [79, 378], name: 'House of Sunny Living' }),
  exclusion('lee-woo-sing-college', [
    [-65, 1366], [26, 1366], [26, 1456], [-65, 1456],
  ], { buildingIds: [85, 99, 100, 101, 206, 359, 361, 385], name: 'Lee Woo Sing College' }),
  exclusion('morningside-college', [
    [579, 1762], [668, 1762], [668, 1823], [579, 1823],
  ], { buildingIds: [25, 179, 217, 700, 705, 715], name: 'Morningside College' }),
  exclusion('sh-ho-college', [
    [533, 1831], [616, 1831], [616, 1903], [533, 1903],
  ], { buildingIds: [93, 98, 190, 215, 216, 218, 693, 694, 695, 696, 698, 714], name: 'S.H. Ho College' }),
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
export const SHAW_WEST_LABELS = [
  labelAt('shaw', 'Shaw College · 逸夫書院', -320, 1368, 28, { band: 'far', priority: 8 }),
  labelAt('kuo-mou', 'Kuo Mou Hall · 國楙樓', -358, 1402, 26, { band: 'far', priority: 9 }),
  labelAt('wen-lan', 'Wen Lan Tang · 文瀾堂', -289, 1330, 20, { band: 'far', priority: 10 }),
  labelAt('shaw-lt', 'Lecture Theatre · 大講堂', -302, 1418, 16, { band: 'far', priority: 11 }),
  labelAt('wys', 'Wu Yee Sun College · 伍宜孫書院', -192, 1445, 38, { band: 'far', priority: 12 }),
  labelAt('lws', 'Lee Woo Sing College · 和聲書院', -18, 1424, 32, { band: 'far', priority: 13 }),
  labelAt('morningside', 'Morningside College · 晨興書院', 610, 1788, 42, { band: 'far', priority: 14 }),
  labelAt('shho', 'S.H. Ho College · 善衡書院', 568, 1862, 40, { band: 'far', priority: 15 }),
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
    return 28;
  };
}

function mat(THREE, color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.76,
    metalness: opts.metalness ?? 0.04,
    ...opts.extra,
  });
}

function glass(THREE, color = 0x7aa8b8, opacity = 0.74) {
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

function cyl(THREE, parent, rTop, rBot, h, material, x, y, z, segs = 14, cast = true) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), material);
  mesh.position.set(x, y, z);
  return addMesh(parent, mesh, cast);
}

function facadeMat(THREE, opts = {}) {
  const wall = opts.wall || '#f0ebe2';
  const glassCol = opts.glass || '#5f8ea0';
  const band = opts.band || '#f7f3ea';
  const mullion = opts.mullion || '#d7d2c8';
  const floors = opts.floors || 6;
  const cols = opts.cols || 6;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 768;
  const ctx = c.getContext('2d');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, c.width, c.height);
  const fh = c.height / floors;
  const fw = c.width / cols;
  for (let j = 0; j < floors; j++) {
    const y = j * fh;
    ctx.fillStyle = band;
    ctx.fillRect(0, y, c.width, Math.max(5, fh * 0.2));
    ctx.fillStyle = 'rgba(70, 58, 42, 0.16)';
    ctx.fillRect(0, y + fh * 0.2, c.width, 2);
    for (let i = 0; i < cols; i++) {
      const x = i * fw;
      const px = x + fw * 0.16;
      const py = y + fh * 0.34;
      const pw = fw * 0.68;
      const ph = fh * 0.5;
      ctx.fillStyle = 'rgba(18, 28, 36, 0.55)';
      ctx.fillRect(px + 3, py + 4, pw, ph);
      ctx.fillStyle = (i + j) % 4 === 0 ? (opts.glassAlt || '#7eafc0') : glassCol;
      ctx.fillRect(px, py, pw - 3, ph - 4);
      ctx.strokeStyle = mullion;
      ctx.lineWidth = 4;
      ctx.strokeRect(px, py, pw, ph);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(px + 2, py + 2, 3, ph * 0.5);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: opts.roughness ?? 0.58,
    metalness: opts.metalness ?? 0.06,
  });
}

function makePalette(THREE) {
  return {
    cream: mat(THREE, 0xf0ebe2, { roughness: 0.72 }),
    ivory: mat(THREE, 0xf6f1e6, { roughness: 0.7 }),
    white: mat(THREE, 0xf4f1ea, { roughness: 0.68 }),
    sand: mat(THREE, 0xe4d8c4, { roughness: 0.76 }),
    warm: mat(THREE, 0xe8dcc8, { roughness: 0.74 }),
    terracotta: mat(THREE, 0xc46a45, { roughness: 0.68 }),
    clay: mat(THREE, 0xb85a3a, { roughness: 0.7 }),
    shawBlue: mat(THREE, 0xb7c6cc, { roughness: 0.62 }),
    shawBlueDeep: mat(THREE, 0x8ea3ab, { roughness: 0.58 }),
    wysDark: mat(THREE, 0x6f6a64, { roughness: 0.72 }),
    wysMid: mat(THREE, 0x8a847c, { roughness: 0.7 }),
    wysWhite: mat(THREE, 0xeceae4, { roughness: 0.66 }),
    lwsBeige: mat(THREE, 0xd9cbb4, { roughness: 0.72 }),
    lwsCream: mat(THREE, 0xe8dcc8, { roughness: 0.7 }),
    mcGrey: mat(THREE, 0x8b9094, { roughness: 0.7 }),
    mcBrick: mat(THREE, 0xa85a42, { roughness: 0.72 }),
    shhoWhite: mat(THREE, 0xf2efe8, { roughness: 0.68 }),
    trim: mat(THREE, 0xd5cdc0, { roughness: 0.66 }),
    roof: mat(THREE, 0xd8d0c2, { roughness: 0.8 }),
    stone: mat(THREE, 0xcfc6b4, { roughness: 0.82 }),
    stoneDark: mat(THREE, 0x8a7a66, { roughness: 0.86 }),
    pave: mat(THREE, 0xd8cbb4, { roughness: 0.9 }),
    paveLite: mat(THREE, 0xe6d7be, { roughness: 0.88 }),
    step: mat(THREE, 0xcbb89a, { roughness: 0.86 }),
    lawn: mat(THREE, 0x7d955c, { roughness: 0.92 }),
    leaf: mat(THREE, 0x6f9a58, { roughness: 0.86 }),
    leafDark: mat(THREE, 0x4f7a40, { roughness: 0.86 }),
    pine: mat(THREE, 0x3f6a3c, { roughness: 0.88 }),
    bark: mat(THREE, 0x6b4a2e, { roughness: 0.9 }),
    glass: glass(THREE, 0x5f8ea0, 0.82),
    glassDeep: glass(THREE, 0x3f6d80, 0.88),
    glassLite: glass(THREE, 0x8eb8c6, 0.7),
    glassWarm: glass(THREE, 0x8eb4b0, 0.7),
    metal: mat(THREE, 0xc5ccd2, { roughness: 0.38, metalness: 0.28 }),
    rail: mat(THREE, 0xe8e4d6, { roughness: 0.55 }),
    shawFacade: facadeMat(THREE, { wall: '#f3eee4', glass: '#5d8ea0', floors: 7, cols: 7 }),
    wenFacade: facadeMat(THREE, { wall: '#f6f1e8', glass: '#628fa0', floors: 4, cols: 6 }),
    wysFacade: facadeMat(THREE, { wall: '#eceae4', glass: '#3f6d80', band: '#f7f5f0', floors: 8, cols: 8 }),
    lwsFacade: facadeMat(THREE, { wall: '#e4d6c0', glass: '#5a8798', floors: 8, cols: 10 }),
    mcFacade: facadeMat(THREE, { wall: '#9aa0a4', glass: '#4d7384', band: '#c5c0b6', floors: 6, cols: 8 }),
    shhoFacade: facadeMat(THREE, { wall: '#f4f0e8', glass: '#5d8ea0', floors: 10, cols: 7 }),
    ltFacade: facadeMat(THREE, { wall: '#b7c6cc', glass: '#4e7384', band: '#d5e0e4', floors: 3, cols: 5 }),
  };
}

function windowBand(THREE, parent, mats, w, d, y, thick = 0.1, glassMat = mats.glass) {
  box(THREE, parent, w + 0.06, 0.92, thick, glassMat, 0, y, d / 2 + 0.04, false);
  box(THREE, parent, w + 0.06, 0.92, thick, glassMat, 0, y, -d / 2 - 0.04, false);
  box(THREE, parent, thick, 0.92, d + 0.06, glassMat, w / 2 + 0.04, y, 0, false);
  box(THREE, parent, thick, 0.92, d + 0.06, glassMat, -w / 2 - 0.04, y, 0, false);
}

function mullionGrid(THREE, parent, mats, w, d, y0, floors, cols, glassMat = mats.glass) {
  const fh = 1.55;
  for (let j = 0; j < floors; j++) {
    const y = y0 + j * fh;
    windowBand(THREE, parent, mats, w, d, y, 0.08, glassMat);
    for (let i = 1; i < cols; i++) {
      const x = -w / 2 + (w * i) / cols;
      box(THREE, parent, 0.07, 0.92, 0.1, mats.trim, x, y, d / 2 + 0.06, false);
      box(THREE, parent, 0.07, 0.92, 0.1, mats.trim, x, y, -d / 2 - 0.06, false);
    }
  }
}

function roofTrim(THREE, parent, mats, w, d, y) {
  box(THREE, parent, w + 0.28, 0.16, d + 0.28, mats.trim, 0, y, 0, false);
  box(THREE, parent, w + 0.08, 0.1, d + 0.08, mats.roof, 0, y + 0.12, 0, false);
}

function addTree(THREE, parent, mats, x, y, z, scale = 1, pine = false) {
  const s = scale * 1.55;
  cyl(THREE, parent, 0.12 * s, 0.2 * s, 1.7 * s, mats.bark, x, y + 0.85 * s, z, 6);
  if (pine) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(1.25 * s, 2.8 * s, 7), mats.pine);
    leaf.position.set(x, y + 2.35 * s, z);
    addMesh(parent, leaf, true);
    const leaf2 = new THREE.Mesh(new THREE.ConeGeometry(0.95 * s, 2.1 * s, 7), mats.leafDark);
    leaf2.position.set(x, y + 3.15 * s, z);
    addMesh(parent, leaf2, true);
  } else {
    const leaf = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.45 * s, 0),
      scale > 1.05 ? mats.leafDark : mats.leaf,
    );
    leaf.position.set(x, y + 2.15 * s, z);
    leaf.scale.set(1.05, 0.88, 1.05);
    addMesh(parent, leaf, true);
  }
}

function addCanopyGrove(THREE, parent, mats, getGroundY, spots) {
  for (const [east, south, sc, pine] of spots) {
    const [x, z] = surveyToScene(east, south);
    addTree(THREE, parent, mats, x, getGroundY(x, z), z, sc, pine);
  }
}

function placeAt(THREE, getGroundY, east, south, yaw = 0) {
  const g = new THREE.Group();
  const [x, z] = surveyToScene(east, south);
  g.position.set(x, getGroundY(x, z), z);
  g.rotation.y = yaw;
  return g;
}

function footprintY(getGroundY, east, south, wM, dM) {
  let maxY = -Infinity;
  for (const de of [-wM / 2, 0, wM / 2]) {
    for (const ds of [-dM / 2, 0, dM / 2]) {
      const [x, z] = surveyToScene(east + de, south + ds);
      maxY = Math.max(maxY, getGroundY(x, z));
    }
  }
  return Number.isFinite(maxY) ? maxY : 0;
}

function footprintRange(getGroundY, east, south, wM, dM) {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const de of [-wM / 2, -wM / 4, 0, wM / 4, wM / 2]) {
    for (const ds of [-dM / 2, -dM / 4, 0, dM / 4, dM / 2]) {
      const [x, z] = surveyToScene(east + de, south + ds);
      const y = getGroundY(x, z);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  return {
    minY: Number.isFinite(minY) ? minY : 0,
    maxY: Number.isFinite(maxY) ? maxY : 0,
  };
}

function addRetainingSkirt(THREE, group, mats, getGroundY, east, south, wM, dM) {
  const { minY, maxY } = footprintRange(getGroundY, east, south, wM, dM);
  const drop = Math.max(1.4, maxY - minY + 0.85);
  const w = wM * SCALE + 1.6;
  const d = dM * SCALE + 1.6;
  box(THREE, group, w, drop, d, mats.stoneDark, 0, 0.35 - drop / 2, 0);
  box(THREE, group, w + 0.5, 0.28, d + 0.5, mats.stone, 0, 0.18, 0, false);
}

function bandedBlock(THREE, mats, opts) {
  const g = new THREE.Group();
  const w = opts.wM * SCALE;
  const d = opts.dM * SCALE;
  const h = opts.hM * SCALE;
  const wall = opts.facade || opts.wall || mats.cream;
  box(THREE, g, w + 0.4, 0.55, d + 0.4, mats.stone, 0, 0.28, 0);
  box(THREE, g, w, h, d, wall, 0, 0.55 + h / 2, 0);
  const floors = opts.floors || Math.max(2, Math.round(opts.hM / 3.4));
  if (!opts.facade) {
    mullionGrid(THREE, g, mats, w - 0.15, d - 0.15, 1.35, floors, opts.cols || 6, opts.glass || mats.glass);
  }
  roofTrim(THREE, g, mats, w, d, 0.62 + h);
  if (opts.plant) box(THREE, g, w * 0.28, 0.7, d * 0.28, mats.roof, w * 0.18, 1.15 + h, -d * 0.12);
  return g;
}

function buildShawCollege(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'shaw-college';

  // Terraced plaza and courtyard steps climbing the hillside.
  const plaza = placeAt(THREE, getGroundY, -318, 1378, 0.18);
  plaza.name = 'shaw-terraced-plaza';
  const py = footprintY(getGroundY, -318, 1378, 70, 54) - plaza.position.y;
  box(THREE, plaza, 28, 0.18, 20, mats.pave, 0, py + 0.12, 0, false);
  for (let i = 0; i < 7; i++) {
    box(THREE, plaza, 16 - i * 0.4, 0.22, 1.15, mats.step, 2, py + 0.28 + i * 0.22, 10 - i * 1.15, false);
  }
  cyl(THREE, plaza, 3.4, 3.4, 0.16, mats.lawn, -8, py + 0.22, -4, 18, false);
  box(THREE, plaza, 10.4, 0.12, 6.2, mats.glassLite, 8.5, py + 0.55, -6.2, false);
  root.add(plaza);

  // Kuo Mou Hall: high + low hostel blocks on a shared podium, cream / terracotta.
  const kuo = new THREE.Group();
  kuo.name = 'kuo-mou-hall';
  const [kx, kz] = surveyToScene(-358, 1402);
  kuo.position.set(kx, footprintY(getGroundY, -358, 1402, 78, 70), kz);
  kuo.rotation.y = 0.22;
  box(THREE, kuo, 42, 1.4, 36, mats.sand, 0, 0.7, 0);
  box(THREE, kuo, 40.4, 0.18, 34.4, mats.paveLite, 0, 1.48, 0, false);
  // High block
  const high = bandedBlock(THREE, mats, {
    wM: 28, dM: 16, hM: 23.8, floors: 7, cols: 7, facade: mats.shawFacade,
  });
  high.position.set(-8.4, 1.5, -6.2);
  kuo.add(high);
  box(THREE, kuo, 4.2, 14.2, 4.6, mats.terracotta, -16.8, 8.8, -6.2);
  // Low block
  const low = bandedBlock(THREE, mats, {
    wM: 34, dM: 14, hM: 14.5, floors: 4, cols: 8, facade: mats.shawFacade,
  });
  low.position.set(6.8, 1.5, 8.4);
  kuo.add(low);
  // Covered foyer and Tan terrace rail
  box(THREE, kuo, 12.4, 3.2, 6.4, mats.white, 2.2, 3.2, 1.2);
  box(THREE, kuo, 13.2, 0.16, 7.2, mats.trim, 2.2, 4.9, 1.2, false);
  box(THREE, kuo, 18, 0.08, 0.08, mats.rail, 0, 1.72, 16.4, false);
  root.add(kuo);

  // Lecture Theatre: pale blue-grey stepped auditorium with curved glass drum.
  const lt = new THREE.Group();
  lt.name = 'shaw-lecture-theatre';
  const [lx, lz] = surveyToScene(-302, 1418);
  lt.position.set(lx, footprintY(getGroundY, -302, 1418, 42, 40), lz);
  lt.rotation.y = 0.18;
  box(THREE, lt, 18.6, 8.4, 16.2, mats.ltFacade, -2.2, 4.3, 0);
  box(THREE, lt, 19.0, 0.22, 16.6, mats.shawBlueDeep, -2.2, 8.6, 0, false);
  box(THREE, lt, 12.4, 2.4, 10.2, mats.shawBlue, -2.2, 9.8, -0.4);
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(5.4, 5.8, 7.6, 20, 1, false, -0.9, 2.4),
    mats.glassDeep,
  );
  drum.position.set(6.4, 4.0, 1.4);
  addMesh(lt, drum, true);
  box(THREE, lt, 7.6, 5.6, 0.18, mats.glassLite, 6.2, 3.2, 6.6, false);
  box(THREE, lt, 8.4, 0.18, 2.6, mats.metal, 6.2, 6.15, 7.4, false);
  box(THREE, lt, 5.6, 7.8, 4.8, mats.white, 10.6, 4.0, -4.6);
  box(THREE, lt, 5.2, 1.1, 0.12, mats.shawBlueDeep, 10.6, 5.6, -2.15, false);
  for (let i = 0; i < 5; i++) {
    box(THREE, lt, 6.4, 0.16, 0.7, mats.step, 6.2, 0.2 + i * 0.16, 8.4 - i * 0.55, false);
  }
  root.add(lt);

  // Wen Lan Tang: stepped white administration block following the slope.
  const wen = new THREE.Group();
  wen.name = 'wen-lan-tang';
  const [wx, wz] = surveyToScene(-289, 1330);
  wen.position.set(wx, footprintY(getGroundY, -289, 1330, 46, 42), wz);
  wen.rotation.y = 0.28;
  const steps = [
    { y: 0.4, h: 5.2, w: 24, d: 18, z: 6 },
    { y: 5.4, h: 5.4, w: 22, d: 16, z: 1.2 },
    { y: 10.6, h: 5.6, w: 20, d: 14, z: -3.4 },
    { y: 16.0, h: 4.8, w: 16, d: 12, z: -7.2 },
  ];
  for (const s of steps) {
    box(THREE, wen, s.w, s.h, s.d, mats.wenFacade, 0, s.y + s.h / 2, s.z);
    roofTrim(THREE, wen, mats, s.w, s.d, s.y + s.h + 0.08);
  }
  box(THREE, wen, 6.4, 3.4, 4.2, mats.glassDeep, 0, 2.2, 14.4);
  root.add(wen);

  // Ya Qun Lodge: low staff / visitor lodge with warm cream walls.
  const ya = placeAt(THREE, getGroundY, -262, 1362, 0.2);
  ya.name = 'ya-qun-lodge';
  ya.position.y = footprintY(getGroundY, -262, 1362, 30, 26);
  const yaBlock = bandedBlock(THREE, mats, {
    wM: 26, dM: 18, hM: 7.2, floors: 2, cols: 6, facade: mats.shawFacade,
  });
  ya.add(yaBlock);
  box(THREE, ya, 8.4, 0.16, 4.2, mats.terracotta, 0, 4.6, 5.6, false);
  root.add(ya);

  // Huen Wing Ming Building
  const huen = placeAt(THREE, getGroundY, -256, 1390, 0.16);
  huen.name = 'huen-wing-ming';
  huen.position.y = footprintY(getGroundY, -256, 1390, 24, 42);
  huen.add(bandedBlock(THREE, mats, {
    wM: 18, dM: 36, hM: 8.4, floors: 2, cols: 5, facade: mats.shawFacade,
  }));
  root.add(huen);

  // Student Hostel I / Yat Sen Hall
  const yat = placeAt(THREE, getGroundY, -343, 1308, 0.32);
  yat.name = 'yat-sen-hall';
  yat.position.y = footprintY(getGroundY, -343, 1308, 38, 72);
  yat.add(bandedBlock(THREE, mats, {
    wM: 22, dM: 48, hM: 22.7, floors: 7, cols: 6, facade: mats.shawFacade,
  }));
  box(THREE, yat, 3.6, 16.4, 3.8, mats.terracotta, -8.4, 9.4, 0);
  root.add(yat);

  // Student Hostel II low block, linked toward Yat Sen.
  const h2 = placeAt(THREE, getGroundY, -352, 1273, 0.34);
  h2.name = 'shaw-hostel-ii-low';
  h2.position.y = footprintY(getGroundY, -352, 1273, 36, 30);
  h2.add(bandedBlock(THREE, mats, {
    wM: 28, dM: 18, hM: 18.5, floors: 6, cols: 7, facade: mats.shawFacade,
  }));
  root.add(h2);

  const bridge = placeAt(THREE, getGroundY, -348, 1290, 0.3);
  bridge.name = 'hostel-ii-footbridge';
  box(THREE, bridge, 3.2, 0.28, 10.4, mats.trim, 0, 8.4, 0);
  box(THREE, bridge, 3.4, 0.08, 10.6, mats.rail, 0, 9.0, 0, false);
  root.add(bridge);

  // Mona Shaw Hall
  const mona = placeAt(THREE, getGroundY, -269, 1288, 0.26);
  mona.name = 'mona-shaw-hall';
  mona.position.y = footprintY(getGroundY, -269, 1288, 62, 48);
  mona.add(bandedBlock(THREE, mats, {
    wM: 48, dM: 28, hM: 18.9, floors: 5, cols: 10, facade: mats.shawFacade,
  }));
  root.add(mona);

  addCanopyGrove(THREE, root, mats, getGroundY, [
    [-372, 1368, 1.15, true], [-384, 1428, 1.05, true], [-330, 1448, 1.2, false],
    [-268, 1410, 1.1, true], [-248, 1340, 0.95, false], [-318, 1298, 1.25, true],
    [-300, 1268, 1.05, false], [-230, 1320, 1.15, true], [-340, 1378, 0.9, false],
    [-276, 1436, 1.2, true], [-390, 1390, 1.0, true], [-255, 1270, 1.1, false],
  ]);
  return root;
}

function buildWuYeeSun(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'wu-yee-sun-college';
  const [x, z] = surveyToScene(-193, 1444);
  root.position.set(x, footprintY(getGroundY, -193, 1444, 74, 78), z);
  root.rotation.y = 0.2;
  addRetainingSkirt(THREE, root, mats, getGroundY, -193, 1444, 74, 78);

  // Stepped hillside podium / Terrace of Dreams facing Tolo Harbour (south-east).
  box(THREE, root, 40, 1.6, 42, mats.wysMid, 0, 0.8, 0);
  box(THREE, root, 36, 1.2, 18, mats.paveLite, 2, 2.1, 14, false);
  for (let i = 0; i < 6; i++) {
    box(THREE, root, 14, 0.2, 1.05, mats.step, 2, 0.3 + i * 0.2, 22 - i * 1.05, false);
  }

  // Dark framed residential slab with white window grid.
  box(THREE, root, 34.5, 22.4, 16.8, mats.wysDark, -1.2, 13.2, -6.4);
  box(THREE, root, 26.4, 18.6, 0.28, mats.wysFacade, -1.2, 13.4, 2.15);
  box(THREE, root, 4.6, 22.6, 17.2, mats.wysMid, 16.4, 13.3, -6.4);
  for (let row = 0; row < 9; row++) {
    box(THREE, root, 0.12, 1.2, 12.4, mats.glass, 18.8, 5.4 + row * 2.2, -6.4, false);
  }
  roofTrim(THREE, root, mats, 34.5, 16.8, 24.6);

  // Glazed dining / common-room pavilion on the harbour terrace.
  box(THREE, root, 22.4, 4.6, 10.2, mats.wysWhite, 1.4, 4.6, 12.6);
  box(THREE, root, 21.6, 3.4, 0.16, mats.glassLite, 1.4, 4.7, 17.8, false);
  for (let i = -4; i <= 4; i++) {
    box(THREE, root, 0.08, 3.4, 0.1, mats.metal, 1.4 + i * 2.3, 4.7, 17.9, false);
  }
  box(THREE, root, 23.2, 0.18, 11.0, mats.trim, 1.4, 7.05, 12.6, false);

  // Courtyard amphitheatre hint
  cyl(THREE, root, 5.2, 5.6, 0.18, mats.lawn, -8, 1.75, 8, 16, false);

  const sunny = new THREE.Group();
  sunny.name = 'house-of-sunny-living';
  const [sx, sz] = surveyToScene(-181, 1419);
  sunny.position.set(sx - x, footprintY(getGroundY, -181, 1419, 30, 28) - root.position.y, sz - z);
  sunny.add(bandedBlock(THREE, mats, {
    wM: 24, dM: 18, hM: 12.2, floors: 3, cols: 6, facade: mats.wysFacade,
  }));
  box(THREE, sunny, 10.4, 2.8, 0.14, mats.glassDeep, 0, 2.4, 5.2, false);
  root.add(sunny);
  return root;
}

function buildLeeWooSing(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'lee-woo-sing-college';
  const [x, z] = surveyToScene(-16, 1422);
  root.position.set(x, footprintY(getGroundY, -16, 1422, 86, 86), z);
  root.rotation.y = 0.04;
  addRetainingSkirt(THREE, root, mats, getGroundY, -16, 1422, 86, 86);

  // Main stepped complex on the contour.
  box(THREE, root, 46, 1.5, 44, mats.stone, 0, 0.75, 0);
  const wing = bandedBlock(THREE, mats, {
    wM: 52, dM: 16, hM: 22, floors: 7, cols: 12, facade: mats.lwsFacade,
  });
  wing.position.set(-2, 1.5, 8);
  root.add(wing);

  // Tall beige hostel tower
  const tower = bandedBlock(THREE, mats, {
    wM: 16, dM: 18, hM: 29, floors: 9, cols: 5, facade: mats.lwsFacade,
  });
  tower.position.set(16.5, 1.5, -8);
  root.add(tower);
  box(THREE, root, 2.2, 26, 2.4, mats.lwsBeige, 16.5, 15.2, 1.6);

  // Glazed dining / Cafe Tolo pavilion overlooking the harbour.
  box(THREE, root, 18.4, 5.2, 12.6, mats.lwsCream, -10, 4.2, -12);
  box(THREE, root, 17.6, 3.8, 0.16, mats.glassLite, -10, 4.3, -5.6, false);
  for (let i = -3; i <= 3; i++) {
    box(THREE, root, 0.08, 3.8, 0.1, mats.metal, -10 + i * 2.4, 4.3, -5.5, false);
  }
  box(THREE, root, 19.2, 0.16, 13.2, mats.trim, -10, 6.95, -12, false);

  // Green courtyard
  box(THREE, root, 16, 0.12, 12, mats.lawn, -4, 1.62, -2, false);

  // North block
  const north = new THREE.Group();
  const [nx, nz] = surveyToScene(-8, 1394);
  north.position.set(nx - x, footprintY(getGroundY, -8, 1394, 16, 50) - root.position.y, nz - z);
  north.add(bandedBlock(THREE, mats, {
    wM: 12, dM: 42, hM: 25.2, floors: 8, cols: 4, facade: mats.lwsFacade,
  }));
  root.add(north);

  // Dorothy and Ti-Hua Koo Building
  const koo = new THREE.Group();
  const [kx, kz] = surveyToScene(-38, 1438);
  koo.position.set(kx - x, footprintY(getGroundY, -38, 1438, 48, 14) - root.position.y, kz - z);
  koo.add(bandedBlock(THREE, mats, {
    wM: 42, dM: 12, hM: 16.7, floors: 5, cols: 10, facade: mats.lwsFacade,
  }));
  root.add(koo);
  return root;
}

function buildMorningside(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'morningside-college';
  const [x, z] = surveyToScene(612, 1786);
  root.position.set(x, footprintY(getGroundY, 612, 1786, 80, 56), z);

  box(THREE, root, 42, 1.3, 28, mats.stone, 0, 0.65, 0);
  // Greenberg / college slab
  const slab = bandedBlock(THREE, mats, {
    wM: 52, dM: 18, hM: 16, floors: 5, cols: 12, facade: mats.mcFacade,
  });
  slab.position.set(0, 1.3, 2);
  root.add(slab);
  box(THREE, root, 8.4, 16.2, 0.3, mats.mcBrick, -18, 9.6, 11.2);

  // High block tower
  const high = new THREE.Group();
  const [hx, hz] = surveyToScene(604, 1808);
  high.position.set(hx - x, footprintY(getGroundY, 604, 1808, 22, 24) - root.position.y, hz - z);
  high.add(bandedBlock(THREE, mats, {
    wM: 14, dM: 16, hM: 42, floors: 12, cols: 4, facade: mats.mcFacade,
  }));
  box(THREE, high, 3.2, 40, 16.2, mats.mcBrick, 6.4, 21.4, 0);
  root.add(high);

  // White colonnaded podium
  box(THREE, root, 36, 4.4, 10, mats.white, 2, 3.4, 14);
  for (let i = -4; i <= 4; i++) {
    cyl(THREE, root, 0.22, 0.24, 4.0, mats.ivory, 2 + i * 3.6, 2.2, 18.2, 8);
  }
  box(THREE, root, 34, 2.6, 0.14, mats.glassLite, 2, 3.6, 19.1, false);
  return root;
}

function buildShHo(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'sh-ho-college';
  const [x, z] = surveyToScene(568, 1864);
  root.position.set(x, footprintY(getGroundY, 568, 1864, 78, 68), z);

  // Stone retaining wall and stair
  box(THREE, root, 48, 2.4, 3.2, mats.stoneDark, 0, 1.2, 22);
  for (let i = 0; i < 8; i++) {
    box(THREE, root, 6.4, 0.18, 0.7, mats.step, -16, 0.3 + i * 0.22, 20 - i * 0.7, false);
  }

  // Ho Tim Hall — tall white grid tower with glass core
  const ho = new THREE.Group();
  const [hx, hz] = surveyToScene(590, 1847);
  ho.position.set(hx - x, footprintY(getGroundY, 590, 1847, 44, 24) - root.position.y, hz - z);
  ho.add(bandedBlock(THREE, mats, {
    wM: 28, dM: 16, hM: 36, floors: 11, cols: 8, facade: mats.shhoFacade,
  }));
  box(THREE, ho, 6.4, 32, 0.22, mats.glassDeep, 0, 17.2, 8.2, false);
  root.add(ho);

  // Lee Quo Wei Hall
  const lee = new THREE.Group();
  const [lx, lz] = surveyToScene(550, 1875);
  lee.position.set(lx - x, footprintY(getGroundY, 550, 1875, 30, 44) - root.position.y, lz - z);
  lee.add(bandedBlock(THREE, mats, {
    wM: 18, dM: 32, hM: 28, floors: 9, cols: 5, facade: mats.shhoFacade,
  }));
  root.add(lee);

  // Chan Chun Ha Hall / dining podium with slatted screen
  const hall = new THREE.Group();
  const [cx, cz] = surveyToScene(592, 1890);
  hall.position.set(cx - x, footprintY(getGroundY, 592, 1890, 50, 26) - root.position.y, cz - z);
  hall.add(bandedBlock(THREE, mats, {
    wM: 36, dM: 16, hM: 12.8, floors: 3, cols: 8, facade: mats.shhoFacade,
  }));
  box(THREE, hall, 16, 6.4, 0.18, mats.metal, -6, 4.2, 8.3, false);
  for (let i = 0; i < 10; i++) {
    box(THREE, hall, 0.08, 6.2, 0.22, mats.trim, -13.2 + i * 1.5, 4.2, 8.4, false);
  }
  root.add(hall);

  box(THREE, root, 18, 0.12, 12, mats.lawn, 4, 0.2, 4, false);
  return root;
}

function resolveLabelPositions(getGroundY) {
  return SHAW_WEST_LABELS.map((label) => {
    const [x, , z] = label.pos;
    const y = getGroundY(x, z) + label.heightM * SCALE;
    return { ...label, pos: [x, y, z] };
  });
}

/**
 * Build the Shaw / western-college hero group.
 * @param {typeof import('three')} THREE
 * @param {{ getGroundY?: (x:number,z:number)=>number, campusData?: object, terrain?: object, sampler?: object }} helpers
 */
export function createShawWestLandmarks(THREE, helpers = {}) {
  const getGroundY = resolveGroundY(helpers);
  const mats = makePalette(THREE);
  const root = new THREE.Group();
  root.name = 'cuhk-shaw-west-landmarks';
  root.add(buildShawCollege(THREE, mats, getGroundY));
  root.add(buildWuYeeSun(THREE, mats, getGroundY));
  root.add(buildLeeWooSing(THREE, mats, getGroundY));
  root.add(buildMorningside(THREE, mats, getGroundY));
  root.add(buildShHo(THREE, mats, getGroundY));

  addCanopyGrove(THREE, root, mats, getGroundY, [
    [-210, 1488, 1.2, true], [-160, 1470, 1.05, false], [-140, 1408, 1.15, true],
    [-70, 1468, 1.1, false], [20, 1400, 1.2, true], [-50, 1380, 0.95, false],
    [560, 1768, 1.15, true], [640, 1828, 1.05, false], [530, 1898, 1.2, true],
    [610, 1910, 1.0, false], [575, 1820, 1.1, true],
  ]);

  root.userData.exclusions = SHAW_WEST_EXCLUSIONS;
  root.userData.labels = resolveLabelPositions(getGroundY);
  root.userData.getGroundY = getGroundY;
  return root;
}

export function pointInExclusion(east, south, pad = 1.2) {
  for (const item of SHAW_WEST_EXCLUSIONS) {
    const [e0, s0, e1, s1] = item.surveyBox;
    if (east >= e0 - pad && east <= e1 + pad && south >= s0 - pad && south <= s1 + pad) {
      return item.id;
    }
  }
  return null;
}
