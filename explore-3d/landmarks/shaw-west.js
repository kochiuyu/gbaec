/**
 * Photo-matched cartoon-3D landmarks for CUHK Shaw College, the newer
 * colleges (Lee Woo Sing, Wu Yee Sun, C.W. Chu, S.H. Ho, Morningside),
 * postgraduate halls and International House.
 * Standalone Three.js ES module. Scene frame matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 * Survey coordinates are LAE/Explorer east-south metres from
 * cuhk-harbour-exteriors.json / cuhk-campus.json.
 *
 * Facades follow Wikimedia Commons / CUHK photographs:
 *   Shaw College — white tiled hillside slabs, recessed balcony bands, Kuo Mou
 *     high/low blocks, Wen Lan Tang steps, Ya Qun Lodge, glass-portal lecture theatre
 *   Sir Run Run Shaw Hall — cantilevered white auditorium box, fluted concrete
 *     mid-band, vertical panel joints and grand entrance terrace on University Mall
 *   Lee Woo Sing — beige harbour slabs on pilotis, tall hostel tower, sky-gardens
 *   Wu Yee Sun — charcoal frame, white window field, cantilevered Sunny Terrace
 *   C.W. Chu — charcoal/white stepped blocks, green-roof terraces, pale sunscreens
 *   S.H. Ho — white courtyard halls, recessed window boxes, louvred podium
 *   Morningside — Maurice R. Greenberg High Block (grey concrete grid,
 *     warm terracotta brick bay and glass curtain), curvilinear Low Block,
 *     white colonnade dining-hall terrace over Tolo Harbour
 *   PGH / I-House — cream, ochre and grey hostel towers with balcony recesses
 *
 * Hyatt Regency Sha Tin and CUHK Medical Centre are drawn here on their
 * surveyed Chak Cheung Street footprints, east and north-east of University
 * Station. The Rev 91 walkthrough copies sit beside CYT for the Room 928
 * film, so this module hides those misplaced shells once the map is live.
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
    // Keep the south-west edge north of University Avenue beside Lee Quo Wei Hall.
    [532, 1831], [616, 1831], [616, 1902.4], [572, 1902.4], [548.5, 1898.4], [532, 1892.2],
  ], { buildingIds: [93, 98, 190, 215, 216, 218, 693, 694, 695, 696, 698, 714], name: 'S.H. Ho College' }),
  exclusion('cw-chu-college', [
    [168, 1072], [241, 1072], [241, 1126], [168, 1126],
  ], { buildingIds: [96, 358], name: 'C.W. Chu College' }),
  exclusion('pgh-2', [
    [157, 986], [212, 986], [212, 1043], [157, 1043],
  ], { buildingIds: [144, 223, 381, 384], name: 'Jockey Club Postgraduate Hall 2' }),
  exclusion('pgh-3', [
    [109, 962], [171, 962], [171, 1046], [109, 1046],
  ], { buildingIds: [123, 250, 251, 382, 383], name: 'Jockey Club Postgraduate Hall 3' }),
  exclusion('pgh-4', [
    [22, 1238], [56, 1238], [56, 1281], [22, 1281],
  ], { buildingIds: [31, 140, 298], name: 'Postgraduate Hall No.4' }),
  exclusion('pgh-5', [
    [34, 1189], [74, 1189], [74, 1223], [34, 1223],
  ], { buildingIds: [219, 296], name: 'Postgraduate Hall No.5' }),
  exclusion('pgh-6', [
    [0, 1172], [40, 1172], [40, 1207], [0, 1207],
  ], { buildingIds: [220, 297], name: 'Postgraduate Hall No.6' }),
  exclusion('ih-1', [
    [-39, 1306], [3, 1306], [3, 1350], [-39, 1350],
  ], { buildingIds: [30, 294], name: 'International House 1' }),
  exclusion('ih-2', [
    [-29, 1258], [13, 1258], [13, 1301], [-29, 1301],
  ], { buildingIds: [38, 299], name: 'International House 2' }),
  exclusion('ih-3', [
    [559, 1655], [600, 1655], [600, 1702], [559, 1702],
  ], { buildingIds: [188, 285], name: 'International House 3' }),
  exclusion('ih-4', [
    [527, 1694], [553, 1694], [553, 1720], [527, 1720],
  ], { buildingIds: [170], name: 'International House 4' }),
  exclusion('ih-5', [
    [508, 1702], [535, 1702], [535, 1729], [508, 1729],
  ], { buildingIds: [150, 172], name: 'International House 5' }),
  exclusion('pgh-1', [
    [732, 1593], [820, 1593], [820, 1681], [732, 1681],
  ], { buildingIds: [166, 386], name: 'Jockey Club Postgraduate Hall 1' }),
  exclusion('hyatt-sha-tin', [
    [655.5, 2554.2], [725.1, 2554.2], [725.1, 2652.3], [655.5, 2652.3],
  ], { name: 'Hyatt Regency Hong Kong, Sha Tin' }),
  exclusion('cuhk-medical-centre', [
    [637.1, 2354.6], [769.3, 2354.6], [769.3, 2451.9], [637.1, 2451.9],
  ], { name: 'CUHK Medical Centre' }),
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
  labelAt('kuo-mou', 'Kuo Mou Hall · 國楙樓', -370, 1410, 42, { band: 'far', priority: 9 }),
  labelAt('wen-lan', 'Wen Lan Tang · 文瀾堂', -285.65, 1330.62, 24, { band: 'far', priority: 10 }),
  labelAt('shaw-lt', 'Lecture Theatre · 大講堂', -297.63, 1424.38, 16, { band: 'far', priority: 11 }),
  labelAt('shaw-hall', 'Sir Run Run Shaw Hall · 邵逸夫堂', 273.0, 1667.0, 22, { band: 'mid', priority: 11 }),
  labelAt('wys', 'Wu Yee Sun College · 伍宜孫書院', -190.5, 1445, 40, { band: 'far', priority: 12 }),
  labelAt('lws', 'Lee Woo Sing College · 和聲書院', -17.5, 1411.5, 34, { band: 'far', priority: 13 }),
  labelAt('cwc', 'C.W. Chu College · 敬文書院', 198.19, 1102.61, 32, { band: 'far', priority: 13 }),
  labelAt('morningside', 'Morningside College · 晨興書院', 603.5, 1809.5, 52, { band: 'far', priority: 14 }),
  labelAt('shho', 'S.H. Ho College · 善衡書院', 581.0, 1863.1, 42, { band: 'far', priority: 15 }),
  labelAt('pgh', 'Postgraduate Halls · 研究生宿舍', 40, 1240, 32, { band: 'far', priority: 16 }),
  labelAt('ihouse', 'International House · 國際生舍堂', -12, 1304, 32, { band: 'far', priority: 16 }),
  // Anchors are the Lands Department / OSM roof centroids, not the Rev 91 film props.
  labelAt('hyatt', 'Hyatt Regency Sha Tin · 凱悅酒店', 689.88, 2599.74, 78, { band: 'far', priority: 7 }),
  labelAt('cuhkmc', 'CUHK Medical Centre · 中大醫院', 698.60, 2415.08, 58, { band: 'far', priority: 7 }),
];

/** Surveyed roof rings used to seat the hero models. */
export const HYATT_SHA_TIN = {
  east: 691.9,
  south: 2603.3,
  heightM: 96,
  // OSM way 185253514, the hotel building, including the jagged west edge.
  // Survey east/south nodes in order. Bbox E 660.8-723.0, S 2556.0-2650.5.
  // The larger hotel-grounds polygon is not used.
  ring: [
    [690.55, 2650.55], [722.99, 2643.42], [722.47, 2632.00], [720.10, 2623.42],
    [717.35, 2613.83], [713.18, 2604.72], [716.91, 2602.52], [708.85, 2587.90],
    [700.68, 2576.81], [695.51, 2569.17], [688.61, 2562.99], [681.10, 2557.34],
    [679.47, 2556.05], [667.24, 2574.31], [670.31, 2576.37], [663.57, 2583.15],
    [667.51, 2586.24], [660.80, 2594.22], [666.91, 2599.43], [673.92, 2607.81],
    [670.09, 2610.80], [681.54, 2640.83], [687.60, 2640.16],
  ],
};

const CUHK_MEDICAL_CENTRE_RING = [
  [629.87, 2427.83], [630.70, 2420.29], [632.66, 2412.16], [643.92, 2357.75],
  [650.02, 2349.29], [663.72, 2341.63], [769.35, 2367.10], [779.01, 2376.84],
  [781.64, 2382.34], [781.65, 2389.19], [764.54, 2453.29], [762.33, 2458.85],
  [757.64, 2462.10], [750.71, 2461.94], [695.61, 2448.51], [690.11, 2447.19],
  [683.41, 2445.63], [639.54, 2435.59], [633.42, 2432.96], [632.17, 2431.16],
];

export const CUHK_MEDICAL_CENTRE = {
  east: 698.60,
  south: 2415.08,
  heightM: 52,
  ring: CUHK_MEDICAL_CENTRE_RING,
};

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
  const recess = opts.recess ?? 0.18;
  const ac = !!opts.ac;
  const balcony = !!opts.balcony;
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
    ctx.fillRect(0, y, c.width, Math.max(5, fh * 0.18));
    ctx.fillStyle = 'rgba(40, 44, 48, 0.18)';
    ctx.fillRect(0, y + fh * 0.18, c.width, 2);
    if (balcony) {
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(0, y + fh * 0.78, c.width, fh * 0.08);
    }
    for (let i = 0; i < cols; i++) {
      const x = i * fw;
      const px = x + fw * recess;
      const py = y + fh * 0.3;
      const pw = fw * (1 - recess * 2);
      const ph = fh * 0.52;
      ctx.fillStyle = 'rgba(18, 28, 36, 0.5)';
      ctx.fillRect(px + 3, py + 4, pw, ph);
      ctx.fillStyle = (i + j) % 5 === 0 ? (opts.glassAlt || '#7eafc0') : glassCol;
      ctx.fillRect(px, py, pw - 3, ph - 4);
      ctx.strokeStyle = mullion;
      ctx.lineWidth = 4;
      ctx.strokeRect(px, py, pw, ph);
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.fillRect(px + 2, py + 2, 3, ph * 0.5);
      if (ac && (i + j) % 2 === 0) {
        ctx.fillStyle = '#d8d4cc';
        ctx.fillRect(px + pw * 0.18, py + ph + 2, pw * 0.42, Math.max(6, fh * 0.1));
      }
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
    shawWhite: mat(THREE, 0xf3f1ea, { roughness: 0.64 }),
    sand: mat(THREE, 0xe4d8c4, { roughness: 0.76 }),
    warm: mat(THREE, 0xe8dcc8, { roughness: 0.74 }),
    terracotta: mat(THREE, 0xc46a45, { roughness: 0.68 }),
    clay: mat(THREE, 0xb85a3a, { roughness: 0.7 }),
    timber: mat(THREE, 0x8a5a38, { roughness: 0.78 }),
    bronze: mat(THREE, 0x5a4634, { roughness: 0.48, metalness: 0.28 }),
    sage: mat(THREE, 0x7d9470, { roughness: 0.74 }),
    sageDeep: mat(THREE, 0x5d7354, { roughness: 0.76 }),
    flute: mat(THREE, 0xd5d8d4, { roughness: 0.62 }),
    fluteDeep: mat(THREE, 0x7f888c, { roughness: 0.74 }),
    shawHallWhite: mat(THREE, 0xf6f4ee, { roughness: 0.58 }),
    shawTile: mat(THREE, 0xb7c2c6, { roughness: 0.62 }),
    cwcCharcoal: mat(THREE, 0x5c6468, { roughness: 0.68 }),
    cwcPale: mat(THREE, 0xd8d6d0, { roughness: 0.66 }),
    greenRoof: mat(THREE, 0x6a8a52, { roughness: 0.9 }),
    coping: mat(THREE, 0xe8e2d6, { roughness: 0.62 }),
    msTerracotta: mat(THREE, 0x9a5340, { roughness: 0.74 }),
    msBrick: mat(THREE, 0x8d4a38, { roughness: 0.76 }),
    msBrickLite: mat(THREE, 0xa8624c, { roughness: 0.72 }),
    msConcrete: mat(THREE, 0x8a8680, { roughness: 0.7 }),
    msFrame: mat(THREE, 0x6f6a64, { roughness: 0.68 }),
    shawBlue: mat(THREE, 0xb7c6cc, { roughness: 0.62 }),
    shawBlueDeep: mat(THREE, 0x8ea3ab, { roughness: 0.58 }),
    wysDark: mat(THREE, 0x5c564e, { roughness: 0.74 }),
    wysMid: mat(THREE, 0x7a746c, { roughness: 0.72 }),
    wysWhite: mat(THREE, 0xeceae4, { roughness: 0.66 }),
    wysGreen: mat(THREE, 0x3f8a58, { roughness: 0.62 }),
    wysGreenDeep: mat(THREE, 0x2f6d44, { roughness: 0.64 }),
    lwsBeige: mat(THREE, 0xd4c4a8, { roughness: 0.72 }),
    lwsCream: mat(THREE, 0xe0d2b8, { roughness: 0.7 }),
    lwsDark: mat(THREE, 0x6a6258, { roughness: 0.7 }),
    mcGrey: mat(THREE, 0x8b9094, { roughness: 0.7 }),
    mcBrick: mat(THREE, 0xa85a42, { roughness: 0.72 }),
    msGrey: mat(THREE, 0x8d918c, { roughness: 0.7 }),
    msGreen: mat(THREE, 0x7d8a82, { roughness: 0.68 }),
    shhoWhite: mat(THREE, 0xf2efe8, { roughness: 0.68 }),
    shhoGrey: mat(THREE, 0xb7b3aa, { roughness: 0.7 }),
    cwcWhite: mat(THREE, 0xe8e6e0, { roughness: 0.68 }),
    cwcDark: mat(THREE, 0x6d736f, { roughness: 0.7 }),
    pghCream: mat(THREE, 0xe6dcc8, { roughness: 0.72 }),
    pghOchre: mat(THREE, 0xd3b4a2, { roughness: 0.72 }),
    pghGrey: mat(THREE, 0xd5d7d1, { roughness: 0.7 }),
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
    ac: mat(THREE, 0xd4d0c6, { roughness: 0.62 }),
    shawFacade: facadeMat(THREE, {
      wall: '#f4f2ec', glass: '#6a8ea0', band: '#e8e6e0', mullion: '#c8c4bc',
      floors: 8, cols: 7, recess: 0.16, balcony: true,
    }),
    wenFacade: facadeMat(THREE, {
      wall: '#f6f4ee', glass: '#5d8496', band: '#eceae4', mullion: '#cfcbc2',
      floors: 5, cols: 6, recess: 0.14,
    }),
    wysFacade: facadeMat(THREE, {
      wall: '#eceae4', glass: '#4a6d7c', band: '#f7f5f0', mullion: '#d8d4cc',
      floors: 8, cols: 8, recess: 0.2,
    }),
    wysGreenFacade: facadeMat(THREE, {
      wall: '#3f8a58', glass: '#4d7380', band: '#4e9a66', mullion: '#2f6d44',
      floors: 5, cols: 8, recess: 0.16,
    }),
    lwsFacade: facadeMat(THREE, {
      wall: '#d8c8ae', glass: '#5a7d8c', band: '#e6d8c0', mullion: '#c4b496',
      floors: 8, cols: 10, recess: 0.18, ac: true,
    }),
    mcFacade: facadeMat(THREE, {
      wall: '#8d918c', glass: '#4d6d78', band: '#a8aca6', mullion: '#c5c0b6',
      floors: 8, cols: 8, recess: 0.16, ac: true,
    }),
    msTowerFacade: facadeMat(THREE, {
      wall: '#9a5340', glass: '#4a6a78', band: '#a8624c', mullion: '#6e4034',
      floors: 11, cols: 6, recess: 0.2, ac: true,
    }),
    msHighFacade: facadeMat(THREE, {
      wall: '#8f8a84', glass: '#4a6874', band: '#9c9892', mullion: '#6a6660',
      floors: 11, cols: 6, recess: 0.22, ac: true,
    }),
    msSlabFacade: facadeMat(THREE, {
      wall: '#7a8680', glass: '#4d6d78', band: '#8b9690', mullion: '#c5c0b6',
      floors: 4, cols: 10, recess: 0.18, ac: true,
    }),
    msBrickFacade: facadeMat(THREE, {
      wall: '#8d4a38', glass: '#4a6874', band: '#9a5644', mullion: '#6a382c',
      floors: 11, cols: 3, recess: 0.18,
    }),
    shhoFacade: facadeMat(THREE, {
      wall: '#f4f0e8', glass: '#5d7e8c', band: '#e8e4dc', mullion: '#b7b3aa',
      floors: 10, cols: 7, recess: 0.22,
    }),
    shhoCreamFacade: facadeMat(THREE, {
      wall: '#efe6d4', glass: '#5a7380', band: '#f4ecdc', mullion: '#c4b8a4',
      floors: 6, cols: 6, recess: 0.18, balcony: true,
    }),
    ltFacade: facadeMat(THREE, {
      wall: '#b7c2c6', glass: '#4e7384', band: '#c5ced2', mullion: '#9aa6aa',
      floors: 3, cols: 5,
    }),
    cwcFacade: facadeMat(THREE, {
      wall: '#5c6468', glass: '#4e6d78', band: '#d8d6d0', mullion: '#c8c6c0',
      floors: 8, cols: 6, recess: 0.18, balcony: true,
    }),
    lwsSageFacade: facadeMat(THREE, {
      wall: '#cfc4a8', glass: '#5a7d8c', band: '#dce4d0', mullion: '#b4c0a4',
      floors: 8, cols: 10, recess: 0.18, ac: true, balcony: true,
    }),
    pghGreenFacade: facadeMat(THREE, {
      wall: '#d5d7d1', glass: '#547383', band: '#c5d4bc', mullion: '#c4c8c2',
      floors: 12, cols: 6, recess: 0.18, ac: true, balcony: true,
    }),
    pghCreamFacade: facadeMat(THREE, {
      wall: '#e8dcc8', glass: '#5a7d8a', band: '#f0e6d4', mullion: '#cfc4b0',
      floors: 8, cols: 6, recess: 0.18, ac: true, balcony: true,
    }),
    pghOchreFacade: facadeMat(THREE, {
      wall: '#d8b8a6', glass: '#5a7380', band: '#e4c8b8', mullion: '#c4a090',
      floors: 8, cols: 5, recess: 0.18, ac: true,
    }),
    pghGreyFacade: facadeMat(THREE, {
      wall: '#d8dad4', glass: '#547383', band: '#eceee8', mullion: '#c4c8c2',
      floors: 9, cols: 6, recess: 0.18, ac: true, balcony: true,
    }),
    hyattCream: mat(THREE, 0xe7dcc4, { roughness: 0.62 }),
    hyattBand: mat(THREE, 0xf0e6d2, { roughness: 0.55 }),
    hyattTeal: glass(THREE, 0x2f6f78, 0.9),
    hyattGlass: glass(THREE, 0x3d7f88, 0.86),
    hyattCrown: mat(THREE, 0xd7efe8, { roughness: 0.42 }),
    hyattPodium: mat(THREE, 0xf3efe6, { roughness: 0.7 }),
    hyattStone: mat(THREE, 0xcbbba4, { roughness: 0.84 }),
    pool: mat(THREE, 0x2aa8b8, { roughness: 0.12, metalness: 0.18, emissive: 0x147888, emissiveIntensity: 0.22 }),
    poolDeck: mat(THREE, 0xe8e2d4, { roughness: 0.78 }),
    mcWhite: mat(THREE, 0xf4f6f7, { roughness: 0.48 }),
    mcSilver: mat(THREE, 0xc5ced4, { roughness: 0.34, metalness: 0.42 }),
    mcFin: mat(THREE, 0xe8eef1, { roughness: 0.32, metalness: 0.28 }),
    mcGlass: glass(THREE, 0x3a7f96, 0.88),
    mcGlassDeep: glass(THREE, 0x24586c, 0.92),
    mcCrown: mat(THREE, 0xd2d5d3, { roughness: 0.84 }),
    mcCoping: mat(THREE, 0xe5e8e6, { roughness: 0.56, metalness: 0.12 }),
    mcSkylight: glass(THREE, 0x83b6c5, 0.88),
    mcGarden: mat(THREE, 0x789b61, { roughness: 0.94 }),
    mcPodium: mat(THREE, 0xb7bec3, { roughness: 0.72 }),
    helipad: mat(THREE, 0x3d4a42, { roughness: 0.7 }),
  };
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

function addStairCore(THREE, parent, mats, x, z, h, wall = mats.shawWhite) {
  box(THREE, parent, 2.4, h, 2.6, wall, x, h / 2, z);
  box(THREE, parent, 1.5, h * 0.86, 0.1, mats.glassDeep, x, h * 0.48, z + 1.36, false);
}

function addBalconyStacks(THREE, parent, mats, w, d, y0, floors, pitch, rail = mats.rail) {
  for (let j = 1; j < floors; j++) {
    const y = y0 + j * pitch;
    box(THREE, parent, w * 0.92, 0.08, 0.55, mats.trim, 0, y, d / 2 + 0.28, false);
    box(THREE, parent, w * 0.92, 0.08, 0.55, mats.trim, 0, y, -d / 2 - 0.28, false);
    box(THREE, parent, w * 0.9, 0.42, 0.05, rail, 0, y + 0.24, d / 2 + 0.52, false);
    box(THREE, parent, w * 0.9, 0.42, 0.05, rail, 0, y + 0.24, -d / 2 - 0.52, false);
  }
}

function addVerticalFins(THREE, parent, mats, w, d, y, h, count, finMat = mats.trim) {
  for (let i = 0; i <= count; i++) {
    const x = -w / 2 + (w * i) / count;
    box(THREE, parent, 0.08, h, 0.22, finMat, x, y, d / 2 + 0.12, false);
    box(THREE, parent, 0.08, h, 0.22, finMat, x, y, -d / 2 - 0.12, false);
  }
}

function addLouvreScreen(THREE, parent, mats, w, h, x, y, z, slats = 12) {
  box(THREE, parent, w, h, 0.08, mats.metal, x, y, z, false);
  for (let i = 0; i < slats; i++) {
    box(THREE, parent, w * 0.96, 0.06, 0.16, mats.trim, x, y - h / 2 + (i + 0.5) * (h / slats), z + 0.08, false);
  }
}

function addColonnade(THREE, parent, mats, w, y, z, count = 8) {
  for (let i = 0; i < count; i++) {
    const x = -w / 2 + (w * (i + 0.5)) / count;
    cyl(THREE, parent, 0.2, 0.22, y * 2, mats.ivory, x, y, z, 8);
  }
}

function detailedBlock(THREE, mats, opts) {
  const g = new THREE.Group();
  const w = opts.wM * SCALE;
  const d = opts.dM * SCALE;
  const h = opts.hM * SCALE;
  const wall = opts.facade || opts.wall || mats.cream;
  const podiumH = opts.podiumH ?? 0.55;
  box(THREE, g, w + 0.45, podiumH, d + 0.45, opts.podium || mats.stone, 0, podiumH / 2, 0);
  box(THREE, g, w, h, d, wall, 0, podiumH + h / 2, 0);
  const floors = opts.floors || Math.max(2, Math.round(opts.hM / 3.4));
  const pitch = h / floors;
  if (opts.balconies) addBalconyStacks(THREE, g, mats, w, d, podiumH + 0.2, floors, pitch, opts.rail || mats.rail);
  if (opts.fins) addVerticalFins(THREE, g, mats, w, d, podiumH + h / 2, h * 0.92, opts.fins, opts.finMat || mats.trim);
  if (opts.core) addStairCore(THREE, g, mats, opts.coreX ?? w * 0.38, opts.coreZ ?? 0, podiumH + h + 0.4, opts.coreMat || mats.shawWhite);
  roofTrim(THREE, g, mats, w, d, podiumH + h + 0.06);
  if (opts.plant) box(THREE, g, w * 0.26, 0.7, d * 0.26, mats.roof, w * 0.16, podiumH + h + 0.55, -d * 0.1);
  if (opts.glassCore) {
    box(THREE, g, Math.min(3.2, w * 0.22), h * 0.92, 0.16, mats.glassDeep, 0, podiumH + h * 0.5, d / 2 + 0.08, false);
  }
  return g;
}

function hostelTower(THREE, mats, opts) {
  const g = detailedBlock(THREE, mats, {
    ...opts,
    balconies: opts.balconies !== false,
    core: true,
    plant: true,
  });
  const w = opts.wM * SCALE;
  const d = opts.dM * SCALE;
  const h = opts.hM * SCALE;
  const floors = opts.floors || 8;
  const pitch = h / floors;
  for (let j = 1; j < floors; j += 2) {
    const y = 0.7 + j * pitch;
    box(THREE, g, 0.55, 0.28, 0.22, mats.ac, w / 2 + 0.18, y, d * 0.18, false);
    box(THREE, g, 0.55, 0.28, 0.22, mats.ac, -w / 2 - 0.18, y, -d * 0.18, false);
  }
  return g;
}

function addParapetCoping(THREE, parent, mats, w, d, y, coping = mats.coping) {
  box(THREE, parent, w + 0.34, 0.14, d + 0.34, coping, 0, y, 0, false);
  box(THREE, parent, w + 0.1, 0.1, d + 0.1, mats.roof, 0, y + 0.12, 0, false);
}

function addFlutedBand(THREE, parent, mats, w, h, y, z, count = 18, fluteMat = mats.flute) {
  box(THREE, parent, w, h, 0.16, mats.fluteDeep || mats.flute, 0, y, z, false);
  for (let i = 0; i < count; i++) {
    const x = -w / 2 + (w * (i + 0.5)) / count;
    box(THREE, parent, 0.11, h * 0.96, 0.16, fluteMat, x, y, z + 0.12, false);
  }
}

function addWindowBoxes(THREE, parent, mats, w, d, y0, floors, cols, pitch) {
  const fw = (w * 0.86) / cols;
  for (let j = 0; j < floors; j++) {
    const y = y0 + j * pitch;
    for (let i = 0; i < cols; i++) {
      const x = -w * 0.43 + fw * (i + 0.5);
      box(THREE, parent, fw * 0.62, pitch * 0.42, 0.18, mats.shhoWhite, x, y, d / 2 + 0.12, false);
      box(THREE, parent, fw * 0.5, pitch * 0.32, 0.06, mats.glassDeep, x, y, d / 2 + 0.22, false);
    }
  }
}

function addSkyGarden(THREE, parent, mats, w, d, y, z = 0) {
  box(THREE, parent, w, 0.16, d, mats.greenRoof, 0, y, z, false);
  box(THREE, parent, w * 0.92, 0.42, 0.06, mats.rail, 0, y + 0.28, z + d / 2, false);
  cyl(THREE, parent, 0.55, 0.62, 0.7, mats.leaf, -w * 0.22, y + 0.42, z, 7);
  cyl(THREE, parent, 0.48, 0.55, 0.62, mats.leafDark, w * 0.18, y + 0.38, z + d * 0.12, 7);
}

function addGreenRoof(THREE, parent, mats, w, d, y) {
  box(THREE, parent, w, 0.14, d, mats.greenRoof, 0, y, 0, false);
  box(THREE, parent, w * 0.28, 0.22, d * 0.22, mats.leaf, w * 0.18, y + 0.16, -d * 0.12, false);
}

function addCourtyard(THREE, parent, mats, w, d, y) {
  box(THREE, parent, w, 0.1, d, mats.lawn, 0, y, 0, false);
  box(THREE, parent, w * 0.42, 0.08, d * 0.28, mats.paveLite, 0, y + 0.06, 0, false);
  cyl(THREE, parent, 0.7, 0.78, 1.1, mats.leaf, -w * 0.28, y + 0.6, d * 0.18, 7);
  cyl(THREE, parent, 0.62, 0.7, 1.0, mats.leafDark, w * 0.26, y + 0.55, -d * 0.16, 7);
}

function addLandscapedPlinth(THREE, parent, mats, w, d) {
  box(THREE, parent, w + 2.6, 1.15, d + 2.6, mats.stone, 0, 0.55, 0);
  box(THREE, parent, w + 3.1, 0.12, d + 3.1, mats.lawn, 0, 1.16, 0, false);
}

function addHorizontalLouvers(THREE, parent, mats, w, h, x, y, z, slats = 10, louvreMat = mats.sage) {
  for (let i = 0; i < slats; i++) {
    box(THREE, parent, w, 0.05, 0.18, louvreMat, x, y - h / 2 + (i + 0.5) * (h / slats), z, false);
  }
}

function buildShawCollege(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'shaw-college';

  const plaza = placeAt(THREE, getGroundY, -318, 1378, 0.18);
  plaza.name = 'shaw-terraced-plaza';
  const py = footprintY(getGroundY, -318, 1378, 70, 54) - plaza.position.y;
  box(THREE, plaza, 28, 0.18, 20, mats.pave, 0, py + 0.12, 0, false);
  for (let i = 0; i < 10; i++) {
    box(THREE, plaza, 16.4 - i * 0.32, 0.22, 1.15, mats.step, 2, py + 0.28 + i * 0.22, 10.4 - i * 1.12, false);
  }
  for (let i = 0; i < 6; i++) {
    box(THREE, plaza, 8.6, 0.16, 0.7, mats.paveLite, -7.4, py + 0.2 + i * 0.16, 8.2 - i * 0.62, false);
  }
  cyl(THREE, plaza, 3.4, 3.4, 0.16, mats.lawn, -8, py + 0.22, -4, 18, false);
  addCourtyard(THREE, plaza, mats, 8.4, 5.6, py + 0.22);
  addColonnade(THREE, plaza, mats, 12.4, 1.55, -2.4, 6);
  box(THREE, plaza, 10.4, 0.12, 6.2, mats.glassLite, 8.5, py + 0.55, -6.2, false);
  // Dark stone college sign and cantilevered gate from the 2017 Commons photo.
  box(THREE, plaza, 1.1, 4.6, 0.28, mats.stoneDark, -6.4, py + 2.5, 6.8);
  box(THREE, plaza, 4.8, 0.7, 0.22, mats.stoneDark, -3.6, py + 3.6, 6.8);
  box(THREE, plaza, 7.6, 0.42, 1.4, mats.stoneDark, 1.8, py + 4.4, 7.4, false);
  root.add(plaza);

  // Kuo Mou Hall: white high + low hostel towers with recessed balcony stacks.
  const kuo = new THREE.Group();
  kuo.name = 'kuo-mou-hall';
  const [kx, kz] = surveyToScene(-368.0, 1397.0);
  kuo.position.set(kx, footprintY(getGroundY, -368.0, 1397.0, 62, 48), kz);
  kuo.rotation.y = 0.22;
  addRetainingSkirt(THREE, kuo, mats, getGroundY, -368.0, 1397.0, 62, 48);
  box(THREE, kuo, 34, 1.4, 26, mats.sand, 0, 0.7, 0);
  box(THREE, kuo, 32.4, 0.18, 24.4, mats.paveLite, 0, 1.48, 0, false);
  addCourtyard(THREE, kuo, mats, 14.4, 10.2, 1.58);
  const high = detailedBlock(THREE, mats, {
    wM: 28, dM: 16, hM: 40.8, floors: 12, facade: mats.shawFacade,
    balconies: true, core: true, plant: true, glassCore: true,
  });
  high.position.set(-5.2, 1.5, -5.0);
  addParapetCoping(THREE, high, mats, 28 * SCALE, 16 * SCALE, 1.5 + 40.8 * SCALE + 0.22);
  box(THREE, high, 28 * SCALE * 0.9, 0.12, 0.18, mats.timber, 0, 8.4, 16 * SCALE / 2 + 0.58, false);
  box(THREE, high, 28 * SCALE * 0.9, 0.12, 0.18, mats.terracotta, 0, 14.2, 16 * SCALE / 2 + 0.58, false);
  kuo.add(high);
  const low = detailedBlock(THREE, mats, {
    wM: 34, dM: 14, hM: 23.8, floors: 7, facade: mats.shawFacade,
    balconies: true, core: true, plant: true,
  });
  low.position.set(4.8, 1.5, 5.0);
  kuo.add(low);
  box(THREE, kuo, 12.4, 3.2, 6.4, mats.white, 2.2, 3.2, 1.2);
  box(THREE, kuo, 13.2, 0.16, 7.2, mats.trim, 2.2, 4.9, 1.2, false);
  box(THREE, kuo, 4.6, 0.18, 2.2, mats.timber, 2.2, 3.55, 4.5, false);
  box(THREE, kuo, 16, 0.08, 0.08, mats.rail, 0, 1.72, 12.2, false);
  // Tan Siu-lin Terrace on the Kuo Mou podium.
  box(THREE, kuo, 14.4, 0.14, 5.0, mats.paveLite, -2, 1.62, 10.2, false);
  root.add(kuo);

  // Lecture Theatre: grey-blue tiled cubes, glass portal frame and white sign wall.
  const lt = new THREE.Group();
  lt.name = 'shaw-lecture-theatre';
  const [lx, lz] = surveyToScene(-297.63, 1424.38);
  lt.position.set(lx, footprintY(getGroundY, -297.63, 1424.38, 42, 40), lz);
  lt.rotation.y = 0.18;
  box(THREE, lt, 18.6, 8.4, 16.2, mats.ltFacade, -2.2, 4.3, 0);
  box(THREE, lt, 19.0, 0.22, 16.6, mats.shawBlueDeep, -2.2, 8.6, 0, false);
  box(THREE, lt, 12.4, 2.4, 10.2, mats.shawTile, -2.2, 9.8, -0.4);
  box(THREE, lt, 7.8, 6.4, 5.6, mats.shawTile, 6.4, 3.4, 1.6);
  box(THREE, lt, 8.6, 7.2, 0.22, mats.shawBlueDeep, 6.2, 4.0, 6.55, false);
  box(THREE, lt, 6.8, 5.4, 0.12, mats.glassLite, 6.2, 3.5, 6.72, false);
  box(THREE, lt, 7.6, 0.16, 2.4, mats.metal, 6.2, 6.35, 7.5, false);
  box(THREE, lt, 5.6, 7.8, 4.8, mats.white, 10.6, 4.0, -4.6);
  box(THREE, lt, 4.8, 1.1, 0.08, mats.stoneDark, 10.6, 5.4, -2.15, false);
  for (let i = 0; i < 5; i++) {
    box(THREE, lt, 6.4, 0.16, 0.7, mats.step, 6.2, 0.2 + i * 0.16, 8.4 - i * 0.55, false);
  }
  root.add(lt);

  // Wen Lan Tang: stepped white administration hub with colonnaded podium
  // and glass curtain, matching the Shaw College Commons views.
  const wen = new THREE.Group();
  wen.name = 'wen-lan-tang';
  const [wx, wz] = surveyToScene(-285.65, 1330.62);
  wen.position.set(wx, footprintY(getGroundY, -285.65, 1330.62, 46, 42), wz);
  wen.rotation.y = 0.28;
  const steps = [
    { y: 0.4, h: 5.2, w: 24, d: 18, z: 6 },
    { y: 5.4, h: 5.4, w: 22, d: 16, z: 1.2 },
    { y: 10.6, h: 5.6, w: 20, d: 14, z: -3.4 },
    { y: 16.0, h: 4.8, w: 16, d: 12, z: -7.2 },
  ];
  for (const s of steps) {
    box(THREE, wen, s.w, s.h, s.d, mats.wenFacade, 0, s.y + s.h / 2, s.z);
    addParapetCoping(THREE, wen, mats, s.w, s.d, s.y + s.h + 0.08);
    box(THREE, wen, s.w * 0.86, 0.08, 0.42, mats.trim, 0, s.y + 0.4, s.z + s.d / 2 + 0.22, false);
    box(THREE, wen, s.w * 0.7, 0.1, 0.55, mats.timber, 0, s.y + 1.15, s.z + s.d / 2 + 0.28, false);
  }
  addColonnade(THREE, wen, mats, 14, 1.7, 14.6, 7);
  box(THREE, wen, 15.2, 0.18, 3.4, mats.trim, 0, 3.5, 14.6, false);
  box(THREE, wen, 6.4, 3.4, 4.2, mats.glassDeep, 0, 2.2, 14.4);
  box(THREE, wen, 8.2, 6.4, 0.16, mats.glassLite, 8.4, 8.6, 8.2, false);
  addCourtyard(THREE, wen, mats, 10.4, 7.2, 0.52);
  root.add(wen);

  const ya = placeAt(THREE, getGroundY, -263.41, 1365.17, 0.2);
  ya.name = 'ya-qun-lodge';
  ya.position.y = footprintY(getGroundY, -263.41, 1365.17, 30, 26);
  ya.add(detailedBlock(THREE, mats, {
    wM: 26, dM: 18, hM: 7.2, floors: 2, facade: mats.shawFacade, balconies: true,
  }));
  box(THREE, ya, 8.4, 0.16, 4.2, mats.trim, 0, 4.6, 5.6, false);
  box(THREE, ya, 6.2, 0.12, 1.8, mats.timber, 0, 2.4, 5.4, false);
  addCourtyard(THREE, ya, mats, 8.2, 5.4, 0.62);
  root.add(ya);

  const huen = placeAt(THREE, getGroundY, -252.12, 1396.95, 0.16);
  huen.name = 'huen-wing-ming';
  huen.position.y = footprintY(getGroundY, -252.12, 1396.95, 24, 42);
  huen.add(detailedBlock(THREE, mats, {
    wM: 18, dM: 36, hM: 8.4, floors: 2, facade: mats.shawFacade, fins: 6,
  }));
  root.add(huen);

  const yat = placeAt(THREE, getGroundY, -341.04, 1317.56, 0.32);
  yat.name = 'yat-sen-hall';
  yat.position.y = footprintY(getGroundY, -341.04, 1317.56, 38, 72);
  yat.add(detailedBlock(THREE, mats, {
    wM: 22, dM: 48, hM: 22.7, floors: 7, facade: mats.shawFacade,
    balconies: true, core: true, plant: true,
  }));
  addParapetCoping(THREE, yat, mats, 22 * SCALE, 48 * SCALE, 0.55 + 22.7 * SCALE + 0.2);
  root.add(yat);

  const h2 = placeAt(THREE, getGroundY, -351.95, 1271.97, 0.34);
  h2.name = 'shaw-hostel-ii-low';
  h2.position.y = footprintY(getGroundY, -351.95, 1271.97, 36, 30);
  h2.add(detailedBlock(THREE, mats, {
    wM: 28, dM: 18, hM: 25.4, floors: 7, facade: mats.shawFacade,
    balconies: true, core: true, plant: true,
  }));
  root.add(h2);

  const bridge = placeAt(THREE, getGroundY, -348, 1290, 0.3);
  bridge.name = 'hostel-ii-footbridge';
  box(THREE, bridge, 3.2, 0.28, 10.4, mats.trim, 0, 8.4, 0);
  box(THREE, bridge, 3.4, 0.08, 10.6, mats.rail, 0, 9.0, 0, false);
  root.add(bridge);

  const mona = placeAt(THREE, getGroundY, -276.63, 1284.84, 0.26);
  mona.name = 'mona-shaw-hall';
  mona.position.y = footprintY(getGroundY, -276.63, 1284.84, 62, 48);
  mona.add(detailedBlock(THREE, mats, {
    wM: 48, dM: 28, hM: 28.3, floors: 7, facade: mats.shawFacade,
    balconies: true, core: true, plant: true, glassCore: true,
  }));
  addSkyGarden(THREE, mona, mats, 10.4, 6.2, 0.55 + 28.3 * SCALE + 0.28);
  root.add(mona);

  addCanopyGrove(THREE, root, mats, getGroundY, [
    [-372, 1368, 1.15, true], [-384, 1428, 1.05, true], [-330, 1448, 1.2, false],
    [-268, 1410, 1.1, true], [-248, 1340, 0.95, false], [-318, 1298, 1.25, true],
    [-300, 1268, 1.05, false], [-230, 1320, 1.15, true], [-340, 1378, 0.9, false],
    [-276, 1436, 1.2, true], [-390, 1390, 1.0, true], [-255, 1270, 1.1, false],
  ]);
  return root;
}

function buildSirRunRunShawHall(THREE, mats, getGroundY) {
  const g = placeAt(THREE, getGroundY, 273.0, 1667.0, 0.12);
  g.name = 'w4b-sir-run-run-shaw-hall';
  g.position.y = footprintY(getGroundY, 273.0, 1667.0, 52, 38);
  const w = 48 * SCALE;
  const d = 34 * SCALE;

  // Grand entrance terrace and brick-paved steps facing University Mall.
  box(THREE, g, w + 7.2, 0.18, d + 11.4, mats.pave, 0, 0.08, 3.8, false);
  box(THREE, g, w + 2.2, 0.1, 4.6, mats.paveLite, 0, 0.2, d / 2 + 3.4, false);
  for (let i = 0; i < 9; i++) {
    box(THREE, g, 20.8, 0.14, 0.72, mats.step, 0, 0.1 + i * 0.14, d / 2 + 7.4 - i * 0.68, false);
  }

  // Recessed white foyer with dark entrance openings.
  box(THREE, g, w * 0.94, 3.15, d * 0.88, mats.shawHallWhite, 0, 1.68, -0.45);
  box(THREE, g, 9.2, 1.7, 0.12, mats.glassDeep, 0, 1.55, d * 0.44, false);
  box(THREE, g, 2.1, 2.35, 0.1, mats.glassDeep, -7.2, 1.4, d * 0.44, false);
  box(THREE, g, 2.1, 2.35, 0.1, mats.glassDeep, 7.2, 1.4, d * 0.44, false);
  box(THREE, g, 7.4, 0.62, 0.08, mats.stoneDark, -1.6, 2.85, d * 0.445, false);

  // Fluted concrete mid-band under the cantilever, as in the Commons photo.
  addFlutedBand(THREE, g, mats, w * 0.9, 3.15, 4.55, d * 0.4, 24, mats.flute);
  box(THREE, g, 0.16, 3.05, d * 0.7, mats.fluteDeep, w * 0.47, 4.55, -0.2, false);
  for (let i = 0; i < 12; i++) {
    const z = -d * 0.32 + (d * 0.64 * (i + 0.5)) / 12;
    box(THREE, g, 0.16, 2.92, 0.11, mats.flute, w * 0.47 + 0.12, 4.55, z, false);
  }

  // Cantilevered auditorium box with vertical panel joints and a flat coping.
  const upperY = 8.05;
  box(THREE, g, w + 0.5, 5.7, d * 0.86, mats.shawHallWhite, 0, upperY, 1.35);
  for (let i = 0; i < 15; i++) {
    const x = -w / 2 + (w * (i + 0.5)) / 15;
    box(THREE, g, 0.06, 5.45, 0.07, mats.flute, x, upperY, 1.35 + d * 0.43 + 0.04, false);
  }
  box(THREE, g, w + 0.85, 0.22, d * 0.9, mats.coping, 0, upperY + 2.96, 1.35, false);
  box(THREE, g, w * 0.94, 0.26, 4.4, mats.shawHallWhite, 0, 6.28, d * 0.4 + 1.7, false);
  for (const sx of [-8.4, 0, 8.4]) {
    box(THREE, g, 0.72, 1.55, 3.2, mats.shawHallWhite, sx, 6.85, d * 0.4 + 1.05);
  }

  // Stair / service tower on the east flank.
  box(THREE, g, 5.6, 9.8, 6.4, mats.shawHallWhite, w * 0.34, 6.5, -d * 0.26);
  box(THREE, g, 3.4, 2.5, 4.2, mats.shawHallWhite, w * 0.44, 11.7, -d * 0.2);
  box(THREE, g, 1.6, 1.1, 0.08, mats.glassDeep, w * 0.44, 11.7, -d * 0.2 + 2.15, false);

  for (const [px, pz, sc] of [[-9.2, d / 2 + 3.1, 0.72], [9.4, d / 2 + 3.3, 0.68], [-12.1, d / 2 + 1.4, 0.62]]) {
    cyl(THREE, g, 0.12 * sc, 0.18 * sc, 2.4 * sc, mats.bark, px, 1.2 * sc, pz, 6);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(1.15 * sc, 1.5 * sc, 7), mats.leaf);
    crown.position.set(px, 2.55 * sc, pz);
    addMesh(g, crown, true);
  }
  return g;
}

function buildWuYeeSun(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'wu-yee-sun-college';
  const [x, z] = surveyToScene(-190.5, 1437.0);
  root.position.set(x, footprintY(getGroundY, -190.5, 1437.0, 70, 62), z);
  root.rotation.y = 14.5 * Math.PI / 180;
  addRetainingSkirt(THREE, root, mats, getGroundY, -190.5, 1437.0, 70, 62);

  box(THREE, root, 38, 1.6, 34, mats.wysMid, 0, 0.8, 0);
  box(THREE, root, 34, 1.2, 14, mats.paveLite, 2, 2.1, 9.5, false);
  for (let i = 0; i < 6; i++) {
    box(THREE, root, 14, 0.2, 1.05, mats.step, 2, 0.3 + i * 0.2, 16.5 - i * 1.05, false);
  }

  // Dark charcoal frame around a white window field, as in the Commons photos.
  box(THREE, root, 34.5, 22.4, 16.8, mats.wysDark, -1.2, 13.2, -6.4);
  box(THREE, root, 26.4, 18.6, 0.28, mats.wysFacade, -1.2, 13.4, 2.15);
  box(THREE, root, 4.6, 22.6, 17.2, mats.wysMid, 16.4, 13.3, -6.4);
  box(THREE, root, 4.2, 22.6, 17.2, mats.wysDark, -18.6, 13.3, -6.4);
  for (let row = 0; row < 9; row++) {
    box(THREE, root, 0.12, 1.2, 12.4, mats.glass, 18.8, 5.4 + row * 2.2, -6.4, false);
  }
  addParapetCoping(THREE, root, mats, 34.5, 16.8, 24.6);
  box(THREE, root, 8.4, 1.1, 4.2, mats.roof, 4.2, 25.4, -6.4);
  // Second U-wing of the hostel, matching the 2018 harbour photograph.
  box(THREE, root, 14.8, 18.6, 12.4, mats.wysDark, -16.8, 11.4, 4.2);
  box(THREE, root, 12.2, 15.4, 0.22, mats.wysFacade, -16.8, 11.6, 10.5);

  // Cantilevered Sunny Terrace on columns, overlooking Tolo Harbour.
  box(THREE, root, 24.8, 4.8, 12.4, mats.wysDark, 1.4, 5.0, 13.4);
  box(THREE, root, 24.2, 3.6, 0.16, mats.glassLite, 1.4, 5.1, 19.7, false);
  for (let i = -5; i <= 5; i++) {
    box(THREE, root, 0.08, 3.6, 0.1, mats.metal, 1.4 + i * 2.15, 5.1, 19.82, false);
  }
  box(THREE, root, 25.6, 0.18, 13.2, mats.wysWhite, 1.4, 7.55, 13.4, false);
  box(THREE, root, 24.8, 0.08, 0.08, mats.rail, 1.4, 8.05, 19.9, false);
  for (const px of [-9.2, -3.0, 3.2, 9.4]) {
    cyl(THREE, root, 0.42, 0.48, 5.0, mats.wysMid, px, 2.5, 18.2, 8);
  }
  for (let i = 0; i < 7; i++) {
    box(THREE, root, 8.4, 0.16, 0.7, mats.step, 10.6, 0.22 + i * 0.18, 20.4 - i * 0.55, false);
  }

  // Green courtyard wing and cloistered court from the courtyard photographs.
  box(THREE, root, 16.8, 10.4, 8.6, mats.wysGreenFacade, -8.2, 7.4, 7.6);
  box(THREE, root, 17.2, 0.16, 9.0, mats.wysGreenDeep, -8.2, 12.7, 7.6, false);
  addCourtyard(THREE, root, mats, 12.4, 9.2, 1.75);
  cyl(THREE, root, 5.2, 5.6, 0.18, mats.lawn, -8, 1.75, 8, 16, false);
  addSkyGarden(THREE, root, mats, 10.4, 5.6, 13.0, 7.6);
  box(THREE, root, 12.6, 0.08, 0.08, mats.glassLite, -8.2, 13.35, 12.2, false);

  const sunny = new THREE.Group();
  sunny.name = 'house-of-sunny-living';
  const [sx, sz] = surveyToScene(-180.7, 1419.8);
  sunny.position.set(sx - x, footprintY(getGroundY, -180.7, 1419.8, 30, 28) - root.position.y, sz - z);
  sunny.add(detailedBlock(THREE, mats, {
    wM: 24, dM: 18, hM: 12.2, floors: 3, facade: mats.wysFacade,
  }));
  box(THREE, sunny, 10.4, 2.8, 0.14, mats.glassDeep, 0, 2.4, 5.2, false);
  box(THREE, sunny, 8.6, 0.16, 5.4, mats.paveLite, 0, 0.7, 6.4, false);
  root.add(sunny);
  return root;
}

function buildLeeWooSing(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'lee-woo-sing-college';
  const [x, z] = surveyToScene(-22.5, 1406.5);
  root.position.set(x, footprintY(getGroundY, -22.5, 1406.5, 70, 66), z);
  root.rotation.y = 0.04;
  addRetainingSkirt(THREE, root, mats, getGroundY, -22.5, 1406.5, 70, 66);

  box(THREE, root, 39, 1.5, 36, mats.stone, 0, 0.75, 0);
  const wing = detailedBlock(THREE, mats, {
    wM: 52, dM: 16, hM: 22, floors: 7, facade: mats.lwsSageFacade, fins: 10, balconies: true,
  });
  wing.position.set(-2, 1.5, 8);
  addHorizontalLouvers(THREE, wing, mats, 18.4, 4.6, -6, 8.4, 16 * SCALE / 2 + 0.2, 12, mats.sage);
  addSkyGarden(THREE, wing, mats, 12.4, 5.6, 0.55 + 22 * SCALE + 0.22);
  addBalconyStacks(THREE, wing, mats, 52 * SCALE, 16 * SCALE, 0.7, 7, (22 * SCALE) / 7, mats.glassLite);
  root.add(wing);

  const tower = detailedBlock(THREE, mats, {
    wM: 16, dM: 18, hM: 29, floors: 9, facade: mats.lwsFacade,
    core: true, plant: true, glassCore: true,
  });
  tower.position.set(13.5, 1.5, -7);
  addParapetCoping(THREE, tower, mats, 16 * SCALE, 18 * SCALE, 0.55 + 29 * SCALE + 0.28);
  addSkyGarden(THREE, tower, mats, 6.4, 4.2, 0.55 + 29 * SCALE * 0.48);
  root.add(tower);
  box(THREE, root, 2.2, 26, 2.4, mats.lwsDark, 13.5, 15.2, 1.6);

  // Hillside pilotis under the south wing, matching the harbour-facing photo.
  for (const px of [-16, -8, 0, 8]) {
    cyl(THREE, root, 0.42, 0.48, 5.2, mats.lwsCream, px, 2.6, 16.4, 8);
    box(THREE, root, 0.28, 5.0, 0.28, mats.lwsBeige, px + 2.4, 2.5, 16.4);
  }

  box(THREE, root, 18.4, 5.2, 12.6, mats.lwsCream, -10, 4.2, -12);
  box(THREE, root, 17.6, 3.8, 0.16, mats.glassLite, -10, 4.3, -5.6, false);
  for (let i = -3; i <= 3; i++) {
    box(THREE, root, 0.08, 3.8, 0.1, mats.metal, -10 + i * 2.4, 4.3, -5.5, false);
  }
  box(THREE, root, 19.2, 0.16, 13.2, mats.trim, -10, 6.95, -12, false);
  addSkyGarden(THREE, root, mats, 10.4, 6.4, 7.12, -12);
  addCourtyard(THREE, root, mats, 16, 12, 1.62);

  // Curved beige entrance ramp from the entrance photograph.
  for (let i = 0; i < 8; i++) {
    const a = -0.6 + i * 0.16;
    box(THREE, root, 3.4, 0.16, 1.1, mats.lwsCream, Math.sin(a) * 8, 0.4 + i * 0.12, 13.5 + Math.cos(a) * 3, false);
  }

  const north = new THREE.Group();
  const [nx, nz] = surveyToScene(-8.2, 1394.3);
  north.position.set(nx - x, footprintY(getGroundY, -8.2, 1394.3, 16, 50) - root.position.y, nz - z);
  north.add(detailedBlock(THREE, mats, {
    wM: 12, dM: 42, hM: 25.2, floors: 8, facade: mats.lwsFacade, balconies: true, core: true,
  }));
  root.add(north);

  const koo = new THREE.Group();
  const [kx, kz] = surveyToScene(-37.7, 1437.7);
  koo.position.set(kx - x, footprintY(getGroundY, -37.7, 1437.7, 48, 14) - root.position.y, kz - z);
  koo.add(detailedBlock(THREE, mats, {
    wM: 42, dM: 12, hM: 16.7, floors: 5, facade: mats.lwsFacade, fins: 8,
  }));
  root.add(koo);
  return root;
}

function buildCwChu(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'cw-chu-college';
  const [x, z] = surveyToScene(198.19, 1102.61);
  root.position.set(x, footprintY(getGroundY, 198.19, 1102.61, 68, 48), z);
  addRetainingSkirt(THREE, root, mats, getGroundY, 198.19, 1102.61, 68, 48);

  box(THREE, root, 34, 1.4, 24, mats.stone, 0, 0.7, 0);
  box(THREE, root, 28, 6.4, 16, mats.cwcCharcoal, 0, 4.6, 2.2);
  box(THREE, root, 26.4, 4.2, 0.16, mats.glassLite, 0, 4.4, 10.3, false);
  addColonnade(THREE, root, mats, 24, 2.2, 10.6, 8);
  box(THREE, root, 26, 0.16, 3.2, mats.cwcPale, 0, 4.5, 10.6, false);
  addGreenRoof(THREE, root, mats, 18.4, 10.2, 7.9);
  addCourtyard(THREE, root, mats, 14, 8, 1.52);

  const west = detailedBlock(THREE, mats, {
    wM: 16, dM: 14, hM: 26.6, floors: 8, facade: mats.cwcFacade,
    balconies: true, core: true, plant: true,
  });
  west.position.set(-10.4, 1.4, -4.2);
  addGreenRoof(THREE, west, mats, 14 * SCALE, 12 * SCALE, 0.55 + 26.6 * SCALE + 0.28);
  root.add(west);
  const east = detailedBlock(THREE, mats, {
    wM: 16, dM: 14, hM: 22.4, floors: 7, facade: mats.cwcFacade,
    balconies: true, core: true, plant: true,
  });
  east.position.set(10.4, 1.4, -4.2);
  addGreenRoof(THREE, east, mats, 14 * SCALE, 12 * SCALE, 0.55 + 22.4 * SCALE + 0.28);
  addSkyGarden(THREE, east, mats, 5.6, 3.8, 0.55 + 22.4 * SCALE * 0.46);
  root.add(east);
  addSkyGarden(THREE, west, mats, 5.6, 3.8, 0.55 + 26.6 * SCALE * 0.5);
  box(THREE, root, 4.2, 22, 3.4, mats.cwcDark, 0, 12.4, -4.2);
  box(THREE, root, 3.2, 18, 0.14, mats.glassDeep, 0, 11.6, -2.4, false);
  // Pale-concrete sunscreens on the stepped eco blocks.
  for (let i = 0; i < 7; i++) {
    box(THREE, root, 0.12, 18.4, 0.55, mats.cwcPale, -14.8, 12.2, -8.4 + i * 1.35, false);
    box(THREE, root, 0.12, 15.6, 0.55, mats.cwcPale, 14.8, 11.0, -8.4 + i * 1.35, false);
  }
  box(THREE, root, 8.4, 4.6, 6.2, mats.cwcPale, 0, 10.4, 6.4);
  addGreenRoof(THREE, root, mats, 8.2, 6.0, 12.8);
  return root;
}

function addMsBrickLouvers(THREE, parent, mats, w, h, x, y, z, slats = 14) {
  box(THREE, parent, w, h, 0.1, mats.msBrick, x, y, z, false);
  for (let i = 0; i < slats; i++) {
    box(THREE, parent, w * 0.94, 0.045, 0.14, mats.msBrickLite, x, y - h / 2 + (i + 0.5) * (h / slats), z + 0.08, false);
  }
}

// Lands Department rings from cuhk-campus.json, survey east/south metres.
const MS_HIGH_RING = [
  [598, 1799], [599, 1804], [593, 1806], [595, 1821], [607, 1818],
  [607, 1816], [614, 1816], [612, 1801], [606, 1802], [606, 1798],
];
const MS_LOW_RING = [
  [605, 1794], [614, 1792], [627, 1786], [643, 1773], [633, 1764],
  [626, 1771], [611, 1779], [599, 1782], [583, 1781], [581, 1795],
  [598, 1795], [598, 1799], [606, 1798],
];
const MS_DINING_RING = [
  [648, 1766], [637, 1779], [627, 1786], [614, 1792], [605, 1794],
  [606, 1802], [612, 1801], [613, 1810], [617, 1810], [618, 1815],
  [638, 1807], [651, 1798], [656, 1793], [654, 1790], [658, 1786],
  [659, 1788], [665, 1781], [666, 1779], [660, 1774], [660, 1772],
];
const SHHO_HO_TIM_RING = [
  [605, 1833], [564, 1839], [566, 1852], [597, 1847], [598, 1856], [608, 1854],
];
const SHHO_LEE_RING = [
  [546, 1897], [564, 1859], [553, 1854], [535, 1891],
];
const SHHO_CHAN_RING = [
  [610, 1875], [600, 1877], [601, 1880], [563, 1885], [565, 1894], [572, 1893],
  [573, 1901], [597, 1897], [596, 1893], [603, 1893], [604, 1897], [614, 1896],
];
const SHHO_COURT_RING = [
  [562, 1865], [568, 1868], [570, 1879], [602, 1874], [597, 1847], [568, 1851],
];
const SHHO_NW_RING = [
  [564, 1839], [560, 1840], [553, 1854], [562, 1859], [564, 1859], [568, 1851], [566, 1852],
];
const SHHO_SW_RING = [
  [568, 1868], [562, 1865], [550, 1889], [555, 1891], [561, 1890], [564, 1889], [563, 1885], [571, 1883],
];

function surveyRingCentroid(ring) {
  let east = 0;
  let south = 0;
  for (const [e, s] of ring) {
    east += e;
    south += s;
  }
  return [east / ring.length, south / ring.length];
}

function surveyRingGround(getGroundY, ring) {
  const [ce, cs] = surveyRingCentroid(ring);
  const samples = ring.concat([[ce, cs]]);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    samples.push([(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5]);
  }
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [east, south] of samples) {
    const [x, z] = surveyToScene(east, south);
    const y = getGroundY(x, z);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  return {
    east: ce,
    south: cs,
    minY: Number.isFinite(minY) ? minY : 0,
    maxY: Number.isFinite(maxY) ? maxY : 0,
  };
}

function localRingFromSurvey(ring, east, south) {
  const [cx, cz] = surveyToScene(east, south);
  return ring.map(([e, s]) => {
    const [x, z] = surveyToScene(e, s);
    return [x - cx, z - cz];
  });
}

function shapeFromLocalXZ(THREE, ring) {
  const shape = new THREE.Shape();
  ring.forEach((p, i) => {
    if (i === 0) shape.moveTo(p[0], -p[1]);
    else shape.lineTo(p[0], -p[1]);
  });
  shape.closePath();
  return shape;
}

function extrudeLocalRing(THREE, local, height, material, cast = true) {
  const geo = new THREE.ExtrudeGeometry(shapeFromLocalXZ(THREE, local), {
    depth: Math.max(0.04, height),
    bevelEnabled: false,
    steps: 1,
  });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  return mesh;
}

function outwardNormal(local, a, b) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz) || 1;
  let nx = dz / len;
  let nz = -dx / len;
  const mx = (a[0] + b[0]) * 0.5;
  const mz = (a[1] + b[1]) * 0.5;
  if (nx * mx + nz * mz < 0) {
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
    const [nx, nz, len] = outwardNormal(local, a, b);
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

function addRingColonnade(THREE, parent, mats, local, y, minEastHint = null) {
  for (let i = 0; i < local.length; i++) {
    const a = local[i];
    const b = local[(i + 1) % local.length];
    const [nx, nz, len] = outwardNormal(local, a, b);
    if (len < 4.2) continue;
    if (minEastHint != null && nx < 0.15) continue;
    const count = Math.max(2, Math.round(len / 2.3));
    for (let c = 0; c < count; c++) {
      const t = (c + 0.5) / count;
      const x = a[0] + (b[0] - a[0]) * t + nx * 0.18;
      const z = a[1] + (b[1] - a[1]) * t + nz * 0.18;
      cyl(THREE, parent, 0.16, 0.18, y * 2, mats.ivory, x, y, z, 8);
    }
  }
}

function seatSurveyMass(THREE, getGroundY, ring) {
  const ground = surveyRingGround(getGroundY, ring);
  const group = new THREE.Group();
  const [x, z] = surveyToScene(ground.east, ground.south);
  group.position.set(x, ground.maxY, z);
  group.userData.ground = ground;
  group.userData.local = localRingFromSurvey(ring, ground.east, ground.south);
  group.userData.ring = ring;
  return group;
}

function addSurveySkirt(THREE, group, mats, local, ground) {
  const drop = Math.max(0.85, ground.maxY - ground.minY + 0.7);
  const skirtLocal = local.map(([x, z]) => [x * 1.025, z * 1.025]);
  const skirt = extrudeLocalRing(THREE, skirtLocal, drop, mats.stoneDark, true);
  skirt.position.y = -drop;
  group.add(skirt);
  const cap = extrudeLocalRing(THREE, skirtLocal, 0.16, mats.stone, false);
  cap.position.y = -0.02;
  group.add(cap);
}

function addSurveyRoof(THREE, group, mats, local, y, coping = mats.coping) {
  const roof = new THREE.Mesh(new THREE.ShapeGeometry(shapeFromLocalXZ(THREE, local)), mats.roof);
  roof.rotateX(-Math.PI / 2);
  roof.position.y = y;
  addMesh(group, roof, false);
  const trim = extrudeLocalRing(THREE, local.map(([x, z]) => [x * 1.02, z * 1.02]), 0.14, coping, false);
  trim.position.y = y;
  group.add(trim);
}

function buildSurveyHall(THREE, mats, getGroundY, spec) {
  const hall = seatSurveyMass(THREE, getGroundY, spec.ring);
  hall.name = spec.id;
  const local = hall.userData.local;
  const ground = hall.userData.ground;
  const height = spec.hM * SCALE;
  addSurveySkirt(THREE, hall, mats, local, ground);
  const body = extrudeLocalRing(THREE, local, height, spec.facade, true);
  hall.add(body);
  addRingWindows(
    THREE, hall, local, 0.35, height, spec.floors,
    spec.glass || mats.glassDeep, spec.frame || mats.shhoWhite,
  );
  addSurveyRoof(THREE, hall, mats, local, height + 0.04, spec.coping || mats.coping);
  if (spec.plant) {
    box(THREE, hall, 2.4, 0.7, 1.8, mats.roof, 0.6, height + 0.55, -0.4);
  }
  if (spec.skyGarden) {
    addSkyGarden(THREE, hall, mats, 4.6, 2.8, height * 0.46);
  }
  return hall;
}

function buildMorningside(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'morningside-college';

  const low = seatSurveyMass(THREE, getGroundY, MS_LOW_RING);
  low.name = 'morningside-low-block';
  const lowH = 25.1 * SCALE;
  addSurveySkirt(THREE, low, mats, low.userData.local, low.userData.ground);
  low.add(extrudeLocalRing(THREE, low.userData.local, lowH, mats.msSlabFacade, true));
  addRingWindows(THREE, low, low.userData.local, 0.4, lowH, 7, mats.glass, mats.msFrame);
  addSurveyRoof(THREE, low, mats, low.userData.local, lowH + 0.04, mats.msConcrete);
  root.add(low);

  const high = seatSurveyMass(THREE, getGroundY, MS_HIGH_RING);
  high.name = 'morningside-high-block';
  const highH = 50.9 * SCALE;
  addSurveySkirt(THREE, high, mats, high.userData.local, high.userData.ground);
  high.add(extrudeLocalRing(THREE, high.userData.local, highH, mats.msHighFacade, true));
  addRingWindows(THREE, high, high.userData.local, 0.45, highH, 11, mats.glassDeep, mats.msFrame);
  // Warm terracotta stair / service bay on the west survey jog.
  const brick = new THREE.Group();
  brick.position.set(-4.6, 0, 0.4);
  box(THREE, brick, 2.15, highH * 0.98, 6.4, mats.msBrickFacade, 0, highH * 0.49, 0);
  for (let j = 0; j < 11; j++) {
    const y = 0.7 + j * (highH / 11);
    box(THREE, brick, 0.08, 1.05, 1.15, mats.glassDeep, -1.12, y, 0, false);
  }
  addMsBrickLouvers(THREE, brick, mats, 1.7, highH * 0.68, -1.18, highH * 0.5, 0, 16);
  high.add(brick);
  // Glass curtain on the harbour / sports-field face.
  box(THREE, high, 0.12, highH * 0.88, 3.6, mats.glassDeep, 5.15, highH * 0.48, 0.2, false);
  for (let i = 0; i < 5; i++) {
    box(THREE, high, 0.14, highH * 0.88, 0.07, mats.metal, 5.22, highH * 0.48, -1.4 + i * 0.75, false);
  }
  addSurveyRoof(THREE, high, mats, high.userData.local, highH + 0.04, mats.msConcrete);
  box(THREE, high, 2.6, 1.05, 2.1, mats.msConcrete, 0.8, highH + 0.7, -0.6);
  root.add(high);

  const dining = seatSurveyMass(THREE, getGroundY, MS_DINING_RING);
  dining.name = 'morningside-dining-hall';
  const diningH = 5.8 * SCALE;
  addSurveySkirt(THREE, dining, mats, dining.userData.local, dining.userData.ground);
  dining.add(extrudeLocalRing(THREE, dining.userData.local, diningH, mats.white, true));
  addRingWindows(THREE, dining, dining.userData.local, 0.25, diningH, 2, mats.glassLite, mats.metal);
  addRingColonnade(THREE, dining, mats, dining.userData.local, diningH * 0.42, true);
  addSurveyRoof(THREE, dining, mats, dining.userData.local, diningH + 0.05, mats.white);
  const terrace = extrudeLocalRing(
    THREE,
    dining.userData.local.map(([x, z]) => [x * 0.92, z * 0.92]),
    0.1,
    mats.paveLite,
    false,
  );
  terrace.position.y = diningH + 0.12;
  dining.add(terrace);
  root.add(dining);

  // 1/F bridge on the shared High / Low survey edge around (602, 1798).
  const bridge = new THREE.Group();
  bridge.name = 'morningside-bridge';
  const [bx, bz] = surveyToScene(602.0, 1797.6);
  const bridgeY = Math.max(
    high.position.y,
    low.position.y,
    dining.position.y,
  );
  bridge.position.set(bx, bridgeY, bz);
  box(THREE, bridge, 4.6, 0.22, 2.4, mats.msConcrete, 0, 4.15, 0);
  box(THREE, bridge, 4.4, 1.35, 0.08, mats.glassLite, 0, 4.9, 1.15, false);
  box(THREE, bridge, 4.4, 1.35, 0.08, mats.glassLite, 0, 4.9, -1.15, false);
  root.add(bridge);

  return root;
}

function buildShHo(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'sh-ho-college';

  const ho = buildSurveyHall(THREE, mats, getGroundY, {
    id: 'ho-tim-hall',
    ring: SHHO_HO_TIM_RING,
    hM: 54.1,
    floors: 15,
    facade: mats.shhoFacade,
    plant: true,
    skyGarden: true,
  });
  root.add(ho);

  const lee = buildSurveyHall(THREE, mats, getGroundY, {
    id: 'lee-quo-wei-hall',
    ring: SHHO_LEE_RING,
    hM: 39.2,
    floors: 11,
    facade: mats.shhoFacade,
    plant: true,
    skyGarden: true,
  });
  root.add(lee);

  const chan = buildSurveyHall(THREE, mats, getGroundY, {
    id: 'chan-chun-ha-hall',
    ring: SHHO_CHAN_RING,
    hM: 12.8,
    floors: 4,
    facade: mats.shhoCreamFacade,
  });
  addLouvreScreen(THREE, chan, mats, 8.4, 3.4, -2.2, 2.4, 4.6, 12);
  root.add(chan);

  const court = seatSurveyMass(THREE, getGroundY, SHHO_COURT_RING);
  court.name = 'shho-courtyard-podium';
  const courtH = 10.8 * SCALE;
  addSurveySkirt(THREE, court, mats, court.userData.local, court.userData.ground);
  court.add(extrudeLocalRing(THREE, court.userData.local, courtH, mats.shhoWhite, true));
  addRingWindows(THREE, court, court.userData.local, 0.3, courtH, 3, mats.glassDeep, mats.shhoGrey);
  addLouvreScreen(THREE, court, mats, 7.6, 3.2, 1.4, 2.2, 5.2, 12);
  addSurveyRoof(THREE, court, mats, court.userData.local, courtH + 0.04, mats.shhoWhite);
  addCourtyard(THREE, court, mats, 8.4, 6.2, courtH + 0.12);
  root.add(court);

  const nw = buildSurveyHall(THREE, mats, getGroundY, {
    id: 'shho-nw-link',
    ring: SHHO_NW_RING,
    hM: 14.4,
    floors: 4,
    facade: mats.shhoFacade,
  });
  root.add(nw);

  const sw = buildSurveyHall(THREE, mats, getGroundY, {
    id: 'shho-sw-link',
    ring: SHHO_SW_RING,
    hM: 6.1,
    floors: 2,
    facade: mats.shhoCreamFacade,
  });
  root.add(sw);

  // Hillside steps on the Chan Chun Ha south edge, kept north of University Avenue.
  const steps = new THREE.Group();
  steps.name = 'shho-south-steps';
  const [sx, sz] = surveyToScene(586.5, 1900.2);
  const stepGround = surveyRingGround(getGroundY, SHHO_CHAN_RING);
  steps.position.set(sx, stepGround.minY, sz);
  steps.rotation.y = 8.3 * Math.PI / 180;
  for (let i = 0; i < 7; i++) {
    box(THREE, steps, 4.8, 0.16, 0.55, mats.step, 0, 0.12 + i * 0.18, -i * 0.48, false);
  }
  root.add(steps);
  return root;
}

function buildHallCluster(THREE, mats, getGroundY, spec) {
  const g = placeAt(THREE, getGroundY, spec.east, spec.south, spec.yaw || 0);
  g.name = spec.id;
  g.position.y = footprintY(getGroundY, spec.east, spec.south, spec.wM, spec.dM);
  g.add(hostelTower(THREE, mats, spec));
  if (spec.podium) addLandscapedPlinth(THREE, g, mats, spec.wM * SCALE, spec.dM * SCALE);
  addParapetCoping(THREE, g, mats, spec.wM * SCALE, spec.dM * SCALE, 0.55 + spec.hM * SCALE + 0.22);
  addBalconyStacks(
    THREE, g, mats, spec.wM * SCALE, spec.dM * SCALE, 0.7,
    spec.floors || 8, (spec.hM * SCALE) / (spec.floors || 8), mats.rail,
  );
  if (spec.skyGarden) {
    addSkyGarden(THREE, g, mats, spec.wM * SCALE * 0.42, spec.dM * SCALE * 0.28, 0.55 + spec.hM * SCALE * 0.52);
  }
  return g;
}

function buildPostgraduateAndIHouse(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'pgh-ihouse';
  const halls = [
    { id: 'ih-1', east: -17.31, south: 1328.41, wM: 28, dM: 30, hM: 30.1, floors: 9, facade: mats.pghGreyFacade, yaw: 0.72, podium: true },
    { id: 'ih-2', east: -7.44, south: 1279.58, wM: 28, dM: 30, hM: 33.5, floors: 10, facade: mats.pghCreamFacade, yaw: 0.72, podium: true },
    { id: 'pgh-4', east: 40.16, south: 1260.64, wM: 22, dM: 28, hM: 29.1, floors: 8, facade: mats.pghOchreFacade, yaw: 0.28, podium: true },
    { id: 'pgh-5', east: 52.79, south: 1206.37, wM: 26, dM: 22, hM: 29.2, floors: 8, facade: mats.pghGreyFacade, yaw: 0.22, podium: true },
    { id: 'pgh-6', east: 18.8, south: 1189.21, wM: 26, dM: 22, hM: 27.1, floors: 8, facade: mats.pghCreamFacade, yaw: 0.22, podium: true },
    { id: 'pgh-2', east: 182.33, south: 1014.42, wM: 36, dM: 38, hM: 35.5, floors: 12, facade: mats.pghGreenFacade, yaw: 0.55, podium: true, skyGarden: true },
    { id: 'pgh-3', east: 142.76, south: 990.48, wM: 34, dM: 38, hM: 35.2, floors: 12, facade: mats.pghGreenFacade, yaw: 0.55, podium: true, skyGarden: true },
    { id: 'ih-3', east: 580.91, south: 1680.41, wM: 28, dM: 32, hM: 13.5, floors: 4, facade: mats.pghCreamFacade, yaw: 0.18, podium: true },
    { id: 'ih-4', east: 540.32, south: 1706.79, wM: 16, dM: 16, hM: 15.4, floors: 4, facade: mats.pghCreamFacade, yaw: 0.7 },
    { id: 'ih-5', east: 521.82, south: 1715.46, wM: 16, dM: 16, hM: 13.2, floors: 4, facade: mats.pghCreamFacade, yaw: 0.7 },
    { id: 'pgh-1', east: 782.01, south: 1647.69, wM: 62, dM: 58, hM: 29.0, floors: 8, facade: mats.pghCreamFacade, yaw: 0.35, podium: true },
  ];
  for (const spec of halls) root.add(buildHallCluster(THREE, mats, getGroundY, spec));

  // PGH 1 is a courtyard complex; add a second wing on the surveyed ring.
  const pgh1b = placeAt(THREE, getGroundY, 768, 1632, 0.35);
  pgh1b.name = 'pgh-1-wing';
  pgh1b.position.y = footprintY(getGroundY, 768, 1632, 28, 22);
  pgh1b.add(hostelTower(THREE, mats, {
    wM: 24, dM: 16, hM: 22, floors: 6, facade: mats.pghCreamFacade,
  }));
  addLandscapedPlinth(THREE, pgh1b, mats, 24 * SCALE, 16 * SCALE);
  addCourtyard(THREE, pgh1b, mats, 10.4, 7.2, 1.22);
  root.add(pgh1b);

  const piazza = placeAt(THREE, getGroundY, 162, 1002, 0.55);
  piazza.name = 'pgh-23-piazza';
  addCourtyard(THREE, piazza, mats, 14.4, 10.2, 0.2);
  addGreenRoof(THREE, piazza, mats, 8.4, 6.2, 0.28);
  root.add(piazza);
  return root;
}

function hideSimplerShawHallCopies(anchor) {
  let root = anchor;
  while (root && root.parent) root = root.parent;
  if (!root || typeof root.traverse !== 'function') return false;
  let found = false;
  root.traverse((obj) => {
    if (obj.name === 'sir-run-run-shaw-hall') {
      obj.visible = false;
      found = true;
    }
  });
  return found;
}

function canvasSign(THREE, text, opts = {}) {
  const c = document.createElement('canvas');
  c.width = opts.width || 1024;
  c.height = opts.height || 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = opts.bg || '#d7efe8';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = opts.color || '#14302c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${opts.font || 120}px sans-serif`;
  ctx.fillText(text, c.width / 2, c.height / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.42,
    metalness: 0.08,
  });
}

function ringYaw(ring) {
  let best = 0;
  let bestLen = -1;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const de = b[0] - a[0];
    const ds = b[1] - a[1];
    const len = Math.hypot(de, ds);
    if (len > bestLen) {
      bestLen = len;
      best = Math.atan2(ds, de);
    }
  }
  // Scene +Z is south, so a survey heading of atan2(ds, de) maps to yaw = -heading.
  return -best;
}

function curvedHotelShape(THREE, halfLen, depth, bow) {
  const shape = new THREE.Shape();
  const steps = 22;
  shape.moveTo(-halfLen, -depth * 0.5);
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = -halfLen + u * halfLen * 2;
    const z = -depth * 0.5 - bow * Math.sin(u * Math.PI);
    shape.lineTo(x, z);
  }
  shape.lineTo(halfLen, depth * 0.42);
  for (let i = steps; i >= 0; i--) {
    const u = i / steps;
    const x = -halfLen + u * halfLen * 2;
    const z = depth * 0.42 + bow * 0.28 * Math.sin(u * Math.PI);
    shape.lineTo(x, z);
  }
  shape.closePath();
  return shape;
}

function extrudeShape(THREE, shape, height, material, y0) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 18 });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = y0;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function shapeFromSurveyRing(THREE, ring) {
  const shape = new THREE.Shape();
  ring.forEach((pt, i) => {
    const [x, z] = surveyToScene(pt[0], pt[1]);
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  return shape;
}

function extrudeSurveyRing(THREE, ring, height, material, y0) {
  return extrudeShape(THREE, shapeFromSurveyRing(THREE, ring), height, material, y0);
}

function insetSurveyRing(ring, scale) {
  const east = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
  const south = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
  return ring.map(([e, s]) => [east + (e - east) * scale, south + (s - south) * scale]);
}

function ringCentroid(ring) {
  return [
    ring.reduce((sum, p) => sum + p[0], 0) / ring.length,
    ring.reduce((sum, p) => sum + p[1], 0) / ring.length,
  ];
}

function hideMisplacedRev91Landmarks(anchor) {
  let root = anchor;
  while (root && root.parent) root = root.parent;
  if (!root || typeof root.getObjectByName !== 'function') return false;
  const filmHyatt = root.getObjectByName('Hyatt Regency Hong Kong Sha Tin');
  if (filmHyatt) filmHyatt.visible = false;
  const corner = root.getObjectByName('mc-podium-corner');
  const entrance = root.getObjectByName('mc-podium-entrance');
  const geo = (corner && corner.parent) || (entrance && entrance.parent);
  if (geo && !geo.userData.w2cMedicalHidden) {
    geo.userData.w2cMedicalHidden = true;
    for (const child of geo.children) {
      if (child.name === 'University Station') continue;
      const x = child.position.x;
      const z = child.position.z;
      if (x > 5.5 && x < 52 && z > -46 && z < -7.2) child.visible = false;
    }
  }
  return !!(filmHyatt || geo);
}

function buildHyattRegency(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'hyatt-regency-sha-tin';
  const ring = HYATT_SHA_TIN.ring;
  const [east, south] = ringCentroid(ring);
  const [x, z] = surveyToScene(east, south);
  const y = footprintY(getGroundY, east, south, 98, 96);
  g.position.set(0, y, 0);

  const podiumH = 4.6;
  const towerH = HYATT_SHA_TIN.heightM * SCALE;
  // Cream shaft sits just inside the OSM ring. Teal and cream floor bands
  // sit on the ring so the striped facade reads and the roof outline stays
  // on the surveyed nodes.
  const shaftRing = insetSurveyRing(ring, 0.972);
  g.add(extrudeSurveyRing(THREE, ring, podiumH, mats.hyattPodium, 0.12));
  g.add(extrudeSurveyRing(THREE, shaftRing, towerH - podiumH, mats.hyattCream, podiumH));

  const floors = 24;
  const floorH = (towerH - podiumH - 2.4) / floors;
  const bandRing = ring;
  const glassRing = insetSurveyRing(ring, 0.99);
  for (let f = 0; f < floors; f++) {
    const fy = podiumH + 0.28 + f * floorH;
    const band = extrudeSurveyRing(THREE, bandRing, 0.22, mats.hyattBand, fy);
    band.castShadow = false;
    g.add(band);
    const glassBand = extrudeSurveyRing(
      THREE,
      glassRing,
      floorH * 0.52,
      f % 3 === 0 ? mats.hyattTeal : mats.hyattGlass,
      fy + 0.24,
    );
    glassBand.castShadow = false;
    g.add(glassBand);
  }

  const roof = extrudeSurveyRing(THREE, ring, 0.34, mats.hyattCream, towerH - 0.34);
  roof.userData.roof = true;
  g.add(roof);
  const crown = extrudeSurveyRing(THREE, ring, 2.15, mats.hyattCrown, towerH - 2.05);
  g.add(crown);

  const sceneRing = ring.map(([e, s]) => surveyToScene(e, s));
  const [rcx, rcz] = ringCentroid(sceneRing);
  for (let i = 0; i < sceneRing.length; i++) {
    const a = sceneRing[i];
    const b = sceneRing[(i + 1) % sceneRing.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 1.6) continue;
    const mx = (a[0] + b[0]) / 2;
    const mz = (a[1] + b[1]) / 2;
    let nx = -dz / len;
    let nz = dx / len;
    if ((mx - rcx) * nx + (mz - rcz) * nz < 0) {
      nx = -nx;
      nz = -nz;
    }
    const rib = box(THREE, g, 0.16, towerH - podiumH - 1.6, 0.22, mats.hyattCream, mx + nx * 0.08, podiumH + (towerH - podiumH) / 2, mz + nz * 0.08, false);
    rib.rotation.y = Math.atan2(dx, dz);
  }

  // North parapet chord toward Cheng Yu Tung, OSM nodes
  // [695.51, 2569.17] to [688.61, 2562.99]. The board follows that chord,
  // stays inside the corners, and is wide enough for the full HYATT name.
  const chordA = surveyToScene(695.51, 2569.17);
  const chordB = surveyToScene(688.61, 2562.99);
  const chordDx = chordB[0] - chordA[0];
  const chordDz = chordB[1] - chordA[1];
  const chordLen = Math.hypot(chordDx, chordDz);
  let outX = -chordDz / chordLen;
  let outZ = chordDx / chordLen;
  const [rcxScene, rczScene] = ringCentroid(sceneRing);
  const chordMx = (chordA[0] + chordB[0]) / 2;
  const chordMz = (chordA[1] + chordB[1]) / 2;
  if ((chordMx - rcxScene) * outX + (chordMz - rczScene) * outZ < 0) {
    outX = -outX;
    outZ = -outZ;
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(4.35, chordLen - 0.7), 1.15), canvasSign(THREE, 'HYATT', {
    bg: '#d7efe8', color: '#14302c', font: 150,
  }));
  // Ribs stand 0.16 scene units off the ring. Hold the board in front of
  // that face so no fin crosses a letter, without sliding it past the corners.
  sign.position.set(chordMx + outX * 0.26, towerH - 1.02, chordMz + outZ * 0.26);
  sign.rotation.y = Math.atan2(outX, outZ);
  g.add(sign);

  const [px, pz] = surveyToScene(692.0, 2562.2);
  box(THREE, g, 8.2, 0.18, 4.6, mats.hyattCrown, px, 3.55, pz, false);
  cyl(THREE, g, 0.16, 0.18, 3.4, mats.metal, px - 2.8, 1.7, pz - 1.2, 10);
  cyl(THREE, g, 0.16, 0.18, 3.4, mats.metal, px + 2.8, 1.7, pz - 1.2, 10);

  const [poolX, poolZ] = surveyToScene(684.2, 2616.4);
  box(THREE, g, 6.4, 0.16, 4.8, mats.poolDeck, poolX, 0.22, poolZ, false);
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.18, 28), mats.pool);
  pool.scale.set(1.15, 1, 0.9);
  pool.position.set(poolX, 0.34, poolZ);
  pool.receiveShadow = true;
  g.add(pool);

  g.userData.anchor = [x, y + towerH + 2, z];
  return g;
}

function addHospitalFins(THREE, parent, mats, w, h, d, y, x, z, alongX) {
  const span = alongX ? w : d;
  const count = Math.max(8, Math.round(span / 0.72));
  for (let i = 0; i <= count; i++) {
    const t = -span / 2 + (i / count) * span;
    if (alongX) box(THREE, parent, 0.14, h, 0.28, mats.mcFin, x + t, y, z + d / 2 + 0.16, false);
    else box(THREE, parent, 0.28, h, 0.14, mats.mcFin, x + w / 2 + 0.16, y, z + t, false);
  }
}

function addWingFins(THREE, parent, mats, ring, height, y) {
  const sceneRing = ring.map(([e, s]) => surveyToScene(e, s));
  const cx = sceneRing.reduce((sum, p) => sum + p[0], 0) / sceneRing.length;
  const cz = sceneRing.reduce((sum, p) => sum + p[1], 0) / sceneRing.length;
  for (let i = 0; i < sceneRing.length; i++) {
    const a = sceneRing[i];
    const b = sceneRing[(i + 1) % sceneRing.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.8) continue;
    let nx = -dz / len;
    let nz = dx / len;
    const mx = (a[0] + b[0]) / 2;
    const mz = (a[1] + b[1]) / 2;
    if ((mx - cx) * nx + (mz - cz) * nz < 0) {
      nx = -nx;
      nz = -nz;
    }
    const count = Math.max(4, Math.round(len / 0.72));
    for (let k = 0; k < count; k++) {
      const t = (k + 0.5) / count;
      const fin = box(
        THREE,
        parent,
        0.14,
        height,
        0.28,
        mats.mcFin,
        a[0] + dx * t + nx * 0.04,
        y,
        a[1] + dz * t + nz * 0.04,
        false,
      );
      fin.rotation.y = Math.atan2(nx, nz);
    }
  }
}

function addMedicalRoofCoping(THREE, parent, mats, ring, roofY) {
  const points = ring.map(([e, s]) => surveyToScene(e, s));
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.1) continue;
    const mx = (a[0] + b[0]) / 2;
    const mz = (a[1] + b[1]) / 2;
    const yaw = Math.atan2(-dz, dx);
    const parapet = box(THREE, parent, len + 0.04, 0.32, 0.16, mats.mcSilver, mx, roofY + 0.15, mz, false);
    parapet.rotation.y = yaw;
    const coping = box(THREE, parent, len + 0.12, 0.08, 0.24, mats.mcCoping, mx, roofY + 0.34, mz, false);
    coping.rotation.y = yaw;
  }
}

function mountMedicalFasciaSign(THREE, parent, mats, wing, edge, topY, sign) {
  const points = wing.ring.map(([e, s]) => surveyToScene(e, s));
  const a = points[edge];
  const b = points[(edge + 1) % points.length];
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  const mx = (a[0] + b[0]) / 2;
  const mz = (a[1] + b[1]) / 2;
  const cx = points.reduce((sum, p) => sum + p[0], 0) / points.length;
  const cz = points.reduce((sum, p) => sum + p[1], 0) / points.length;
  const side = (mx - cx) * dz - (mz - cz) * dx >= 0 ? 1 : -1;
  const nx = side * dz / len;
  const nz = -side * dx / len;
  const yaw = Math.atan2(nx, nz);
  const width = Math.min(sign.geometry.parameters.width, len * 0.86);
  const sy = topY - 0.91;
  const backing = box(THREE, parent, width + 0.24, 1.58, 0.12, mats.mcGlassDeep, mx + nx * 0.055, sy, mz + nz * 0.055, false);
  backing.rotation.y = yaw;
  sign.scale.x = width / sign.geometry.parameters.width;
  sign.position.set(mx + nx * 0.124, sy, mz + nz * 0.124);
  sign.rotation.y = yaw;
  parent.add(sign);
}

function buildCuhkMedicalCentre(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'cuhk-medical-centre';
  const ring = CUHK_MEDICAL_CENTRE.ring;
  const east = CUHK_MEDICAL_CENTRE.east;
  const south = CUHK_MEDICAL_CENTRE.south;
  const [x, z] = surveyToScene(east, south);
  const y = footprintY(getGroundY, east, south, 152, 122);
  g.position.set(0, y, 0);

  const podiumH = 6.4;
  const towerH = CUHK_MEDICAL_CENTRE.heightM * SCALE;
  const court = [[710.4, 2353.2], [742.2, 2392.4], [698.8, 2394.6]];
  g.add(extrudeSurveyRing(THREE, ring, podiumH, mats.mcPodium, 0.08));
  // The opening between the three clinical wings is a planted podium terrace.
  g.add(extrudeSurveyRing(THREE, insetSurveyRing(court, 0.96), 0.12, mats.mcCoping, podiumH + 0.08));
  g.add(extrudeSurveyRing(THREE, insetSurveyRing(court, 0.82), 0.13, mats.mcGarden, podiumH + 0.2));
  g.add(extrudeSurveyRing(THREE, insetSurveyRing(court, 0.52), 0.1, mats.mcCoping, podiumH + 0.33));
  g.add(extrudeSurveyRing(THREE, insetSurveyRing(court, 0.43), 0.14, mats.mcSkylight, podiumH + 0.43));

  const wingH = towerH - podiumH - 2.6;
  const wings = [
    { ring: [[643.9, 2357.8], [663.7, 2341.6], [710.4, 2353.2], [698.8, 2394.6], [652.4, 2384.2]], mat: mats.mcWhite, glass: mats.mcGlass, h: wingH },
    { ring: [[710.4, 2353.2], [769.4, 2367.1], [781.6, 2389.2], [764.5, 2453.3], [728.6, 2443.8], [742.2, 2392.4]], mat: mats.mcSilver, glass: mats.mcGlassDeep, h: wingH * 0.92 },
    { ring: [[632.7, 2412.2], [652.4, 2384.2], [698.8, 2394.6], [683.4, 2445.6], [639.5, 2435.6]], mat: mats.mcWhite, glass: mats.mcGlass, h: wingH * 0.86 },
    { ring: [[698.8, 2394.6], [742.2, 2392.4], [728.6, 2443.8], [695.6, 2448.5], [683.4, 2445.6]], mat: mats.mcSilver, glass: mats.mcGlassDeep, h: wingH * 0.78 },
  ];
  for (const wing of wings) {
    g.add(extrudeSurveyRing(THREE, wing.ring, wing.h, wing.mat, podiumH));
    for (let i = 0; i < 8; i++) {
      const band = extrudeSurveyRing(
        THREE,
        insetSurveyRing(wing.ring, 1.008),
        0.55,
        i % 2 === 0 ? wing.glass : mats.mcSilver,
        podiumH + 1.1 + i * ((wing.h - 3.2) / 8),
      );
      band.castShadow = false;
      g.add(band);
    }
    const topY = podiumH + wing.h;
    const finBase = podiumH + 0.42;
    const finTop = topY - 1.94;
    if (finTop > finBase) {
      addWingFins(THREE, g, mats, wing.ring, finTop - finBase, (finBase + finTop) / 2);
    }
    // A continuous upper fascia separates the fins from the concrete roof.
    g.add(extrudeSurveyRing(THREE, insetSurveyRing(wing.ring, 1.003), 1.8, mats.mcSilver, topY - 1.8));
    const roof = extrudeSurveyRing(THREE, wing.ring, 0.28, mats.mcCrown, topY);
    roof.userData.roof = true;
    g.add(roof);
    addMedicalRoofCoping(THREE, g, mats, wing.ring, topY + 0.28);
  }

  const [southX, southZ] = surveyToScene(700.2, 2454.6);
  box(THREE, g, 28.4, podiumH - 1.4, 0.18, mats.mcGlassDeep, southX, podiumH * 0.52, southZ, false);

  const leftSign = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 1.35), canvasSign(THREE, 'Jockey Club Clinical Tower', {
    bg: '#1c2730', color: '#f4f7f8', font: 64, width: 1400, height: 180,
  }));
  mountMedicalFasciaSign(THREE, g, mats, wings[2], 3, podiumH + wings[2].h, leftSign);
  const rightSign = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 1.3), canvasSign(THREE, 'Li Ka Shing Medical Tower', {
    bg: '#1c2730', color: '#f4f7f8', font: 62, width: 1400, height: 180,
  }));
  mountMedicalFasciaSign(THREE, g, mats, wings[1], 2, podiumH + wings[1].h, rightSign);

  const [padX, padZ] = surveyToScene(753.6, 2418.2);
  const heliRoofY = podiumH + wings[1].h + 0.28;
  const plantRoofY = podiumH + wings[3].h + 0.28;
  // Framed atrium lantern and planted strips follow the lower central wing.
  const lantern = new THREE.Group();
  const [atriumX, atriumZ] = surveyToScene(712.5, 2419.2);
  const [edgeX0, edgeZ0] = surveyToScene(...wings[3].ring[0]);
  const [edgeX1, edgeZ1] = surveyToScene(...wings[3].ring[1]);
  lantern.position.set(atriumX, plantRoofY, atriumZ);
  lantern.rotation.y = Math.atan2(edgeZ0 - edgeZ1, edgeX1 - edgeX0);
  g.add(lantern);
  box(THREE, lantern, 8.2, 0.34, 5.6, mats.mcCoping, 0, 0.17, 0, false);
  box(THREE, lantern, 7.8, 0.24, 5.2, mats.mcSkylight, 0, 0.46, 0, false);
  for (let i = -3; i <= 3; i++) {
    box(THREE, lantern, 0.07, 0.08, 5.24, mats.mcSilver, i * 1.28, 0.61, 0, false);
  }
  for (const side of [-1, 1]) {
    box(THREE, lantern, 7.9, 0.08, 0.08, mats.mcSilver, 0, 0.61, side * 2.58, false);
    box(THREE, lantern, 7.6, 0.18, 1.45, mats.mcCoping, 0, 0.09, side * 4.25, false);
    box(THREE, lantern, 7.32, 0.13, 1.18, mats.mcGarden, 0, 0.245, side * 4.25, false);
  }
  box(THREE, lantern, 7.9, 0.08, 0.07, mats.mcSilver, 0, 0.61, 0, false);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 0.12, 56), mats.helipad);
  pad.position.set(padX, heliRoofY + 0.06, padZ);
  g.add(pad);
  const heliRing = new THREE.Mesh(new THREE.RingGeometry(2.15, 2.45, 64), mats.mcWhite);
  heliRing.rotation.x = -Math.PI / 2;
  heliRing.position.set(padX, heliRoofY + 0.135, padZ);
  g.add(heliRing);
  for (const side of [-1, 1]) {
    box(THREE, g, 0.28, 0.025, 1.78, mats.mcWhite, padX + side * 0.52, heliRoofY + 0.14, padZ, false);
  }
  box(THREE, g, 0.78, 0.025, 0.28, mats.mcWhite, padX, heliRoofY + 0.14, padZ, false);

  g.userData.anchor = [x, y + towerH + 3, z];
  return g;
}

function resolveLabelPositions(getGroundY) {
  return SHAW_WEST_LABELS.map((label) => {
    const [x, , z] = label.pos;
    const y = getGroundY(x, z) + label.heightM * SCALE;
    return { ...label, pos: [x, y, z] };
  });
}

/**
 * Build the Shaw / western-college / east-residence hero group.
 * @param {typeof import('three')} THREE
 * @param {{ getGroundY?: (x:number,z:number)=>number, campusData?: object, terrain?: object, sampler?: object }} helpers
 */
export function createShawWestLandmarks(THREE, helpers = {}) {
  const getGroundY = resolveGroundY(helpers);
  const mats = makePalette(THREE);
  const root = new THREE.Group();
  root.name = 'cuhk-shaw-west-landmarks';
  root.add(buildShawCollege(THREE, mats, getGroundY));
  root.add(buildSirRunRunShawHall(THREE, mats, getGroundY));
  root.add(buildWuYeeSun(THREE, mats, getGroundY));
  root.add(buildLeeWooSing(THREE, mats, getGroundY));
  root.add(buildCwChu(THREE, mats, getGroundY));
  root.add(buildMorningside(THREE, mats, getGroundY));
  root.add(buildShHo(THREE, mats, getGroundY));
  root.add(buildPostgraduateAndIHouse(THREE, mats, getGroundY));
  root.add(buildHyattRegency(THREE, mats, getGroundY));
  root.add(buildCuhkMedicalCentre(THREE, mats, getGroundY));

  const hook = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.02, 0.02),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hook.name = 'w2c-rev91-dedupe';
  hook.frustumCulled = false;
  hook.onBeforeRender = () => {
    if (hook.userData.done) return;
    const hiddenFilm = hideMisplacedRev91Landmarks(hook);
    const hiddenHall = hideSimplerShawHallCopies(hook);
    hook.userData.tries = (hook.userData.tries || 0) + 1;
    if ((hiddenFilm && hiddenHall) || hook.userData.tries > 240) hook.userData.done = true;
  };
  root.add(hook);

  addCanopyGrove(THREE, root, mats, getGroundY, [
    [-210, 1488, 1.2, true], [-160, 1470, 1.05, false], [-140, 1408, 1.15, true],
    [-70, 1468, 1.1, false], [20, 1400, 1.2, true], [-50, 1380, 0.95, false],
    [560, 1768, 1.15, true], [640, 1828, 1.05, false], [500, 1890, 1.2, true],
    [530, 1818, 1.0, false], [544, 1824, 1.1, true],
    [170, 1088, 1.1, true], [230, 1120, 1.0, false], [160, 980, 1.15, true],
    [200, 1048, 1.05, false], [-30, 1240, 1.1, true], [70, 1220, 1.0, false],
    [760, 1620, 1.15, true], [800, 1688, 1.05, false],
    [258, 1654, 0.95, false], [292, 1658, 1.05, true], [250, 1682, 0.9, false],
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
