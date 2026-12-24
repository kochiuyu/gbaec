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

import harbourData from '../data/cuhk-harbour-exteriors.json' with { type: 'json' };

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

// The roof, the OSM replacement and the road mask share one survey.
// Keep the two Kuo Mou blocks separate even though OSM 339 spans both.
function harbourSite(id, surveyId, buildingIds, core) {
  const site = harbourData.buildings.find((b) => b.id === 'cuhk-' + surveyId);
  if (!site) throw new Error('Missing campus survey: ' + surveyId);
  return { ...site, id, buildingIds, core };
}

const SHAW_SITES = [
  harbourSite('kuo-mou-hall', 'kuo-mou-hall-high-block', [151, 339], [-374, 1425]),
  harbourSite('kuo-mou-low', 'kuo-mou-hall-low-block', [105, 108], [-375, 1405]),
  harbourSite('shaw-lecture-theatre', 'shaw-lecture', [109, 338]),
  harbourSite('wen-lan-tang', 'wen-lan-tang', [107, 337], [-281, 1331]),
  harbourSite('ya-qun-lodge', 'ya-qun', [155, 379]),
  harbourSite('huen-wing-ming', 'huen-wing-ming-building', [154, 380]),
  harbourSite('yat-sen-hall', 'yat-sen-hall', [241, 335], [-343, 1309]),
  harbourSite('shaw-hostel-ii-low', 'student-hostel-ii-low-block', [106, 336], [-342, 1273]),
  harbourSite('mona-shaw-hall', 'mona-shaw-hall', [201], [-289, 1276]),
];

const WYS = harbourSite('wu-yee-sun', 'wu-yee-sun', [104, 207, 360]);
// Extra surveyed roof 378 in cuhk-campus.json. The estate outline at
// index 79 is a second copy offset to the south.
const SUNNY = {
  id: 'house-of-sunny-living', name: 'House of Sunny Living', h: 12.2, buildingIds: [79, 378],
  roofSurvey: [
    [-195, 1426], [-192, 1412], [-186, 1413], [-186, 1411], [-182, 1412], [-180, 1404],
    [-166, 1408], [-169, 1419], [-173, 1417], [-175, 1423], [-172, 1424], [-174, 1431],
    [-180, 1430], [-179, 1427], [-184, 1426], [-184, 1424], [-187, 1423], [-188, 1427],
  ],
};

const LWS = harbourSite('lee-woo-sing-college', 'lee-woo-sing', [85, 99, 100, 101, 206, 359, 361, 385]);
const CWC = harbourSite('cw-chu-college', 'c-w-chu-college-piazza', [96, 358]);
const RESIDENCES = [
  harbourSite('pgh-4', 'postgraduate-hall-no-4', [31, 140, 298], [41, 1259]),
  harbourSite('pgh-5', 'postgraduate-hall-no-5', [219, 296], [53, 1206]),
  harbourSite('pgh-6', 'postgraduate-hall-no-6', [220, 297], [19, 1188]),
  harbourSite('ih-1', 'international-house-1', [30, 294], [-17, 1328]),
  harbourSite('ih-2', 'international-house-2', [38, 299], [-6, 1279]),
  harbourSite('ih-3', 'international-house-3', [188, 285], [581, 1681]),
  harbourSite('ih-4', 'international-house-4', [170], [541, 1707]),
  harbourSite('ih-5', 'international-house-5', [150, 172], [522, 1716]),
];

export const SHAW_WEST_EXCLUSIONS = [
  ...[...SHAW_SITES, WYS, SUNNY, LWS, CWC, ...RESIDENCES].map(({ id, roofSurvey, buildingIds, name }) =>
    exclusion(id, roofSurvey, { buildingIds, name, replacesRoadMask: true })),
  exclusion('morningside-college', [
    [579, 1762], [668, 1762], [668, 1823], [579, 1823],
  ], { buildingIds: [25, 179, 217, 700, 705, 715], name: 'Morningside College' }),
  exclusion('sh-ho-college', [
    // Keep the south-west edge north of University Avenue beside Lee Quo Wei Hall.
    [532, 1831], [616, 1831], [616, 1902.4], [572, 1902.4], [548.5, 1898.4], [532, 1892.2],
  ], { buildingIds: [93, 98, 190, 215, 216, 218, 693, 694, 695, 696, 698, 714], name: 'S.H. Ho College' }),
  exclusion('pgh-2', [
    [157, 986], [212, 986], [212, 1043], [157, 1043],
  ], { buildingIds: [144, 223, 381, 384], name: 'Jockey Club Postgraduate Hall 2' }),
  exclusion('pgh-3', [
    [109, 962], [171, 962], [171, 1046], [109, 1046],
  ], { buildingIds: [123, 250, 251, 382, 383], name: 'Jockey Club Postgraduate Hall 3' }),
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
  labelAt('shaw', 'Shaw College · 逸夫書院', -320, 1365, 28, { band: 'far', priority: 8 }),
  labelAt('kuo-mou', 'Kuo Mou Hall · 國楙樓', -374, 1425, 46, { band: 'far', priority: 9 }),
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
      floors: 8, cols: 6, recess: 0.18, ac: true, balcony: true,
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

// Each face has its own frame. Local +Z points outwards, including in the
// recesses of the hostel wings, where a vector from the centre points in.
function addShawFacade(THREE, hall, mats, site, height) {
  const { local } = hall.userData;
  const pitch = height / site.floors;
  const winding = Math.sign(local.reduce((sum, [x, z], i) => {
    const [u, v] = local[(i + 1) % local.length];
    return sum + x * v - z * u;
  }, 0));

  local.forEach(([x, z], i) => {
    const [u, v] = local[(i + 1) % local.length];
    const span = Math.hypot(u - x, v - z);
    if (span < 1.5) return;
    const face = new THREE.Group();
    face.position.set((x + u) / 2, 0, (z + v) / 2);
    face.rotation.y = Math.atan2(winding * (v - z), winding * (x - u));
    hall.add(face);
    // Set coping just inside the surveyed edge and break up the downhill
    // retaining walls with narrow horizontal stone courses.
    box(THREE, face, span, 0.19, 0.12, mats.coping, 0, height + 0.08, -0.06, false);
    const drop = hall.userData.ground.maxY - hall.userData.ground.minY;
    for (let y = -1.5; y > -drop; y -= 1.5) {
      box(THREE, face, span, 0.08, 0.13, mats.stone, 0, y, 0.04, false);
    }
    const front = i === site.front;
    const bays = Math.max(1, Math.round(span / 1.85));
    const bay = (span - 0.24) / bays;
    const left = -bay * bays / 2;

    if (site.model === 'theatre') {
      // Blue-grey tiled auditorium with a raked glass entrance on the plaza side.
      if (front) {
        box(THREE, face, span * 0.84, height * 0.8, 0.12, mats.glassDeep, 0, height * 0.41, 0.08);
        for (const side of [-1, 1]) {
          const jamb = box(THREE, face, 0.39, height * 0.87, 0.55, mats.shawBlueDeep,
            side * span * 0.43, height * 0.43, 0.26);
          jamb.rotation.z = side * 0.07;
        }
        box(THREE, face, span * 0.9, 0.36, 0.72, mats.shawBlueDeep, 0, height * 0.84, 0.32);
        box(THREE, face, span * 0.76, 0.15, 1.45, mats.metal, 0, 2.7, 0.73);
      } else if (span > 3) {
        box(THREE, face, span * 0.82, 0.66, 0.09, mats.glassDeep, 0, height - 1.35, 0.05);
      }
      return;
    }

    const gallery = site.model === 'S3';
    const balcony = site.model === 'S2' || site.model === 'ya';
    const ribbons = site.model === 'S6';
    const portal = site.model === 'S7' && front;
    for (let floor = 0; floor < site.floors; floor++) {
      const y = floor * pitch;
      const lobby = (portal || (gallery && front)) && floor < 2;
      if (ribbons || balcony || lobby) {
        box(THREE, face, span - 0.16, pitch * 0.68, 0.09, mats.glassDeep, 0, y + pitch * 0.53, 0.05);
        box(THREE, face, span, 0.12, 0.42, ribbons ? mats.warm : mats.white, 0, y + 0.1, 0.2);
        if (balcony) box(THREE, face, span, 0.28, 0.08, mats.rail, 0, y + 0.43, 0.36, false);
      } else {
        for (let j = 0; j < bays; j++) {
          const wx = left + bay * (j + 0.5);
          const paneH = site.model === 'S8' && i === site.side ? 0.38 : pitch * 0.51;
          box(THREE, face, bay * 0.78, paneH + 0.14, 0.08, mats.trim, wx, y + pitch * 0.53, 0.05, false);
          box(THREE, face, bay * 0.67, paneH, 0.08, mats.glassDeep, wx, y + pitch * 0.53, 0.1, false);
        }
      }
    }
    if (balcony || ribbons) {
      for (let j = 1; j < bays; j++) {
        box(THREE, face, 0.09, height, balcony ? 0.34 : 0.1, mats.trim,
          left + j * bay, height / 2, 0.13, false);
      }
    }
    if (gallery || portal || (site.model === 'S1' && front)) {
      const count = site.model === 'S1' ? bays * 2 : bays;
      const h = portal ? pitch * 2 : height;
      const material = portal ? mats.timber : mats.white;
      for (let j = 0; j <= count; j++) {
        box(THREE, face, portal ? 0.26 : 0.14, h, 0.38, material,
          left + bay * bays * j / count, h / 2, 0.2);
      }
      if (portal) box(THREE, face, span, 0.28, 0.44, material, 0, h, 0.22);
    }
    if (front && (gallery || site.model === 'S4a')) {
      const width = Math.min(7, span * 0.7);
      box(THREE, face, width, 0.18, 1.35, mats.white, 0, pitch + 0.1, 0.7);
      for (let j = 0; j < 4; j++) {
        const top = 0.15 - j * 0.14;
        const base = -drop - 0.6;
        box(THREE, face, width, top - base, 0.4, mats.step, 0, (top + base) / 2, 0.2 + j * 0.4);
      }
    }
  });
}

function buildShawHall(THREE, mats, getGroundY, site) {
  const hall = seatSurveyMass(THREE, getGroundY, site.roofSurvey, 2);
  hall.name = site.id;
  const { local, ground } = hall.userData;
  const h = site.h * SCALE;
  const wall = site.model === 'theatre' ? mats.shawTile : site.model === 'S6' ? mats.sand : mats.shawWhite;
  // Scaling concave foundations would pull the inner corners away from the walls.
  addSurveySkirt(THREE, hall, mats, local, ground, 1);
  hall.add(extrudeLocalRing(THREE, local, h - 0.18, wall));
  addShawFacade(THREE, hall, mats, site, h);
  const roof = extrudeLocalRing(THREE, local, 0.18, site.model === 'theatre' ? mats.shawBlueDeep : mats.roof);
  roof.position.y = h - 0.18;
  hall.add(roof);

  // A ring's mean can lie in a notch. Keep roof plant inside the broad
  // part of each wing, including the two separate Kuo Mou roof levels.
  if (site.core) {
    const [x, z] = surveyToScene(...site.core);
    const plant = new THREE.Group();
    plant.position.set(x - hall.position.x, h, z - hall.position.z);
    const [a, b] = [site.roofSurvey[site.front], site.roofSurvey[(site.front + 1) % local.length]];
    plant.rotation.y = Math.atan2(a[1] - b[1], b[0] - a[0]);
    if (site.model === 'S7') {
      addSkyGarden(THREE, plant, mats, 6.8, 3.5, 0.08);
    } else {
      box(THREE, plant, 3.2, 0.94, 2.1, wall, 0, 0.47, 0);
      box(THREE, plant, 3.4, 0.13, 2.3, mats.coping, 0, 1, 0);
      addLouvreScreen(THREE, plant, mats, 2.3, 0.68, 0, 0.5, 1.08, 6);
    }
    hall.add(plant);
  }
  return hall;
}

function buildShawCollege(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'shaw-college';
  for (const site of SHAW_SITES) root.add(buildShawHall(THREE, mats, getGroundY, site));

  // Keep the entrance terrace north of the Shaw Lane turning circle.
  const plaza = seatSurveyMass(THREE, getGroundY, [
    [-329, 1357], [-298, 1357], [-298, 1363], [-311, 1367], [-317, 1376], [-328, 1376],
  ]);
  plaza.name = 'shaw-terraced-plaza';
  addSurveySkirt(THREE, plaza, mats, plaza.userData.local, plaza.userData.ground);
  plaza.add(extrudeLocalRing(THREE, plaza.userData.local, 0.19, mats.pave));
  for (let i = 0; i < 7; i++) {
    const rise = 0.14 * (i + 1);
    box(THREE, plaza, 5.5, rise, 0.44, mats.step, -4.3, 0.19 + rise / 2, 3.94 - i * 0.44);
  }
  addCourtyard(THREE, plaza, mats, 5, 2.6, 0.25);
  root.add(plaza);

  // Both ends land inside the hostel walls. The deck clears the service road.
  const bridge = placeAt(THREE, getGroundY, -357, 1289.5);
  bridge.name = 'hostel-ii-footbridge';
  bridge.position.y = root.getObjectByName('yat-sen-hall').position.y + 0.2;
  box(THREE, bridge, 1.9, 0.25, 17 * SCALE, mats.trim, 0, 0, 0);
  for (const side of [-1, 1]) {
    box(THREE, bridge, 0.09, 0.62, 17 * SCALE, mats.rail, side * 0.9, 0.41, 0, false);
  }
  root.add(bridge);
  addCanopyGrove(THREE, root, mats, getGroundY, [
    [-380, 1370, 1.15, true], [-327, 1419, 1.2, false], [-273, 1440, 1.1, true],
    [-239, 1338, 0.95, false], [-318, 1298, 1.25, true], [-310, 1305, 1.05, false],
    [-240, 1280, 1.15, true], [-350, 1378, 0.9, false], [-281, 1351, 1.0, true],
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

// Survey coordinates already include the rotation of each wing. Fit the
// window panels in a local frame along each edge, with +Z facing outside.
function buildHillsideHall(THREE, mats, getGroundY, site, wall, facade) {
  const hall = seatSurveyMass(THREE, getGroundY, site.roofSurvey, 2);
  hall.name = site.id;
  const { ground, local } = hall.userData;
  const h = site.h * SCALE;
  addSurveySkirt(THREE, hall, mats, local, ground, 1);
  hall.add(extrudeLocalRing(THREE, local, h - 0.16, wall));
  const roof = extrudeLocalRing(THREE, local, 0.16, mats.roof);
  roof.name = site.id + '-roof';
  roof.position.y = h - 0.16;
  hall.add(roof);

  const winding = Math.sign(local.reduce((sum, [x, z], i) => {
    const [u, v] = local[(i + 1) % local.length];
    return sum + x * v - z * u;
  }, 0));
  local.forEach(([x, z], i) => {
    const [u, v] = local[(i + 1) % local.length];
    const span = Math.hypot(u - x, v - z);
    if (span < 1.2) return;
    if (site.corners && site.corners[(i + 1) % local.length] !== (site.corners[i] + 1) % site.perimeter) return;
    const face = new THREE.Group();
    face.position.set((x + u) / 2, 0, (z + v) / 2);
    face.rotation.y = Math.atan2(winding * (v - z), winding * (x - u));
    hall.add(face);
    box(THREE, face, span, 0.22, 0.14, mats.coping, 0, h + 0.1, -0.07, false);
    // Break up exposed foundations on the downhill side.
    const base = getGroundY(hall.position.x + face.position.x, hall.position.z + face.position.z);
    for (let y = -1.6; y > base - ground.maxY; y -= 1.6) {
      box(THREE, face, span, 0.1, 0.14, mats.stone, 0, y, 0.05, false);
    }
    if (span >= 2.2) facade(face, span, h, i);
  });
  return hall;
}

// Offset roof details into a specific wing, clear of courtyard cutouts.
function roofFrame(THREE, hall, site, east, south, edge) {
  const [x, z] = surveyToScene(east, south);
  const a = site.roofSurvey[edge];
  const b = site.roofSurvey[(edge + 1) % site.roofSurvey.length];
  const frame = new THREE.Group();
  frame.position.set(x - hall.position.x, site.h * SCALE, z - hall.position.z);
  frame.rotation.y = Math.atan2(a[1] - b[1], b[0] - a[0]);
  hall.add(frame);
  return frame;
}

function buildWuYeeSun(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'wu-yee-sun-college';
  const main = buildHillsideHall(THREE, mats, getGroundY, WYS, mats.wysDark, (face, span, h, edge) => {
    const court = edge === 4 || edge === 5 || edge === 6;
    const inset = Math.min(1.25, span * 0.12);
    const w = span - 2 * inset;
    const sill = court ? 5.2 : 2.1;
    const panelH = h - sill - 1.15;
    const glazing = edge === 4 ? mats.wysGreenFacade : mats.wysFacade;
    box(THREE, face, w, panelH, 0.12, glazing, 0, sill + panelH / 2, 0.07, false);
    box(THREE, face, w + 0.2, 0.18, 0.34, mats.wysMid, 0, sill, 0.15);
    if (span > 6) {
      box(THREE, face, w, sill - 0.65, 0.12, mats.glassDeep, 0, sill / 2, 0.08);
      for (let j = 0; j <= Math.round(w / 2); j++) {
        const x = w * (j / Math.round(w / 2) - 0.5);
        box(THREE, face, 0.13, sill, 0.22, mats.wysWhite, x, sill / 2, 0.2);
      }
    }
    if (edge !== 5) return;
    // Sunny Terrace projects into the open court between the two wings.
    box(THREE, face, w, 0.25, 3.8, mats.wysWhite, 0, 4.95, 1.92);
    box(THREE, face, w, 0.68, 0.07, mats.glassLite, 0, 5.41, 3.76, false);
    box(THREE, face, w, 0.07, 0.1, mats.rail, 0, 5.78, 3.76, false);
    for (const f of [-0.45, -0.15, 0.15, 0.45]) {
      cyl(THREE, face, 0.24, 0.27, 4.9, mats.wysMid, w * f, 2.45, 3.2, 10);
    }
  });
  for (const [east, south, edge] of [[-218, 1446, 0], [-168, 1443, 10]]) {
    const core = roofFrame(THREE, main, WYS, east, south, edge);
    box(THREE, core, 5.2, 1.02, 2.4, mats.wysMid, 0, 0.51, 0);
    box(THREE, core, 5.4, 0.16, 2.6, mats.wysWhite, 0, 1.1, 0);
    addLouvreScreen(THREE, core, mats, 4.4, 0.74, 0, 0.52, 1.23, 6);
  }
  root.add(main);

  const court = seatSurveyMass(THREE, getGroundY, [
    [-212, 1452], [-207, 1433], [-174, 1442], [-179, 1461],
  ], 2);
  court.name = 'sunny-terrace-courtyard';
  // Match the south wing floor so the colonnade lands on the terrace.
  court.position.y = main.position.y;
  addSurveySkirt(THREE, court, mats, court.userData.local, {
    ...court.userData.ground, maxY: court.position.y,
  }, 1);
  court.add(extrudeLocalRing(THREE, court.userData.local, 0.17, mats.paveLite));
  const garden = new THREE.Group();
  garden.rotation.y = -Math.atan2(9, 33);
  garden.position.z = -1.55;
  addCourtyard(THREE, garden, mats, 13.5, 4.3, 0.22);
  court.add(garden);
  root.add(court);

  // Independent hillside seat. This lodge is not a child of a rotated wing.
  const sunny = buildHillsideHall(THREE, mats, getGroundY, SUNNY, mats.wysWhite, (face, w, h) => {
    for (let floor = 0; floor < 3; floor++) {
      const y = (floor + 0.5) * h / 3;
      box(THREE, face, w * 0.86, 1.12, 0.1, mats.glassDeep, 0, y, 0.06);
      box(THREE, face, w, 0.14, 0.38, mats.wysGreenDeep, 0, y + 0.67, 0.16);
    }
  });
  root.add(sunny);
  return root;
}

// Split a contiguous survey only at existing corners. Internal seams are
// party walls, not extra facades. Each wing follows its own hillside grade.
function surveyWing(site, name, h, corners) {
  return {
    id: site.id + '/' + name, h,
    roofSurvey: corners.map((i) => site.roofSurvey[i]),
    corners, perimeter: site.roofSurvey.length,
  };
}

function buildLeeWooSing(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = LWS.id;
  // Campus roofs 361 and 359 give the west and north wing heights.
  // The lower return wraps around the teardrop-shaped entrance court.
  const west = surveyWing(LWS, 'west', 16.7, [0, 1, 2, 3, 42]);
  const centre = surveyWing(LWS, 'centre', LWS.h, [3, 4, 5, 12, 42]);
  const north = surveyWing(LWS, 'north', 25.2, [5, 6, 7, 8, 9, 10, 11, 12]);
  const entrance = surveyWing(LWS, 'entrance', 9.2, [
    12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
    25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42,
  ]);
  for (const wing of [west, centre, north, entrance]) {
    const hall = buildHillsideHall(THREE, mats, getGroundY, wing, mats.lwsCream, (face, span, h) => {
      const width = span - 0.55;
      const sill = wing === entrance ? 0.28 : Math.min(h * 0.28, 3);
      if (wing === entrance || wing === west) {
        const count = wing === entrance ? 2 : 4;
        for (let i = 0; i < count; i++) {
          const y = sill + (i + 0.5) * (h - sill) / count;
          box(THREE, face, width, (h - sill) * 0.6 / count, 0.12, mats.glassDeep, 0, y, 0.07);
          box(THREE, face, span, 0.14, 0.48, mats.lwsBeige, 0, y + 0.67, 0.2);
        }
      } else {
        const glazing = wing === north ? mats.lwsFacade : mats.lwsSageFacade;
        box(THREE, face, width, h - sill - 0.6, 0.12, glazing, 0, (h + sill - 0.6) / 2, 0.07, false);
      }
      if (wing === entrance) return;
      box(THREE, face, width, sill - 0.2, 0.1, mats.lwsDark, 0, sill / 2, 0.06);
      const bays = Math.max(1, Math.round(width / 2.7));
      for (let i = 0; i <= bays; i++) {
        cyl(THREE, face, 0.18, 0.21, sill, mats.lwsBeige, (width - 0.4) * (i / bays - 0.5), sill / 2, 0.21, 8);
      }
      box(THREE, face, span, 0.18, 0.65, mats.lwsBeige, 0, sill, 0.31);
    });
    if (wing === centre || wing === north) {
      const garden = wing === centre
        ? roofFrame(THREE, hall, wing, -22, 1421, 1)
        : roofFrame(THREE, hall, wing, -8, 1389, 0);
      addSkyGarden(THREE, garden, mats, 8.4, 3.8, 0.08);
    }
    root.add(hall);
  }
  const green = seatSurveyMass(THREE, getGroundY, [
    [-47, 1415], [-44, 1392], [-16, 1387], [-16, 1408],
  ], 2);
  addSurveySkirt(THREE, green, mats, green.userData.local, green.userData.ground, 1);
  const court = new THREE.Group();
  court.rotation.y = Math.atan2(7, 35);
  addCourtyard(THREE, court, mats, 13, 8, 0.19);
  green.add(court);
  root.add(green);
  return root;
}

function buildCwChu(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = CWC.id;
  // The three connected buildings share survey 99397. Keep the stepped
  // gallery and east wing below the full-height west block.
  const west = surveyWing(CWC, 'west', CWC.h, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 29]);
  const gallery = surveyWing(CWC, 'feng-yu', 15.4, [9, 10, 11, 12, 13, 14, 28, 29]);
  const east = surveyWing(CWC, 'east', 22.4, [
    14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28,
  ]);
  for (const wing of [west, gallery, east]) {
    const hall = buildHillsideHall(THREE, mats, getGroundY, wing, mats.cwcCharcoal, (face, span, h, i) => {
      const w = span - 0.48;
      const entry = wing.corners[i] === CWC.front;
      if (wing === gallery) {
        for (let floor = 0; floor < 4; floor++) {
          box(THREE, face, w, 1.55, 0.12, mats.glassDeep, 0, floor * 2 + 1, 0.07);
          box(THREE, face, span, 0.15, 0.55, mats.cwcWhite, 0, floor * 2 + 1.85, 0.24);
        }
      } else {
        box(THREE, face, w, h - 0.88, 0.15, mats.cwcFacade, 0, h / 2, 0.08, false);
      }
      if (span < 4) return;
      const bays = Math.round(w / 1.6);
      for (let j = 0; j <= bays; j++) {
        const x = (w - 0.16) * (j / bays - 0.5);
        box(THREE, face, 0.14, h, 0.42, mats.cwcPale, x, h / 2, 0.23);
        if (entry && j % 2 === 0) cyl(THREE, face, 0.13, 0.14, 3.7, mats.cwcWhite, x, 1.85, 1.26, 8);
      }
      if (entry) box(THREE, face, span, 0.21, 1.75, mats.cwcPale, 0, 3.8, 0.86);
    });
    if (wing === west) {
      addGreenRoof(THREE, roofFrame(THREE, hall, wing, 184, 1097, 3), mats, 14, 7.6, 0.08);
    } else if (wing === gallery) {
      addSkyGarden(THREE, roofFrame(THREE, hall, wing, 202, 1114, 1), mats, 8.8, 4.3, 0.08);
    } else {
      addGreenRoof(THREE, roofFrame(THREE, hall, wing, 224, 1103, 1), mats, 6, 3.6, 0.08);
    }
    root.add(hall);
    if (wing !== gallery) continue;
    const piazza = seatSurveyMass(THREE, getGroundY, [
      [192, 1106], [194, 1099], [208, 1101], [209, 1108],
    ], 2);
    piazza.position.y = hall.position.y;
    addSurveySkirt(THREE, piazza, mats, piazza.userData.local, {
      ...piazza.userData.ground, maxY: hall.position.y,
    }, 1);
    piazza.add(extrudeLocalRing(THREE, piazza.userData.local, 0.18, mats.paveLite));
    root.add(piazza);
  }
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

function surveyRingGround(getGroundY, ring, step = Infinity) {
  const [ce, cs] = surveyRingCentroid(ring);
  const samples = ring.concat([[ce, cs]]);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let j = 1; j < n; j++) {
      samples.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]);
    }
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

function seatSurveyMass(THREE, getGroundY, ring, step) {
  const ground = surveyRingGround(getGroundY, ring, step);
  const group = new THREE.Group();
  const [x, z] = surveyToScene(ground.east, ground.south);
  group.position.set(x, ground.maxY, z);
  group.userData.ground = ground;
  group.userData.local = localRingFromSurvey(ring, ground.east, ground.south);
  group.userData.ring = ring;
  return group;
}

function addSurveySkirt(THREE, group, mats, local, ground, scale = 1.025) {
  const drop = Math.max(0.85, ground.maxY - ground.minY + 0.7);
  const skirtLocal = local.map(([x, z]) => [x * scale, z * scale]);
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

function buildResidence(THREE, mats, getGroundY, site) {
  const hall = buildHillsideHall(THREE, mats, getGroundY, site, mats.ivory, (face, span, h, edge) => {
    const storey = (h - 0.4) / site.floors;
    const width = span - 0.6;
    const bays = Math.max(1, Math.round(width / 1.9));
    const front = edge === site.front || (site.model === 'PGH5' && edge === site.side);
    const panels = { PGH4: mats.pghOchreFacade, PGH5: mats.pghGreyFacade, PGH6: mats.pghCreamFacade };
    if (panels[site.model] && !front && span > 5.5) {
      box(THREE, face, width, h - 0.6, 0.14, panels[site.model], 0, h / 2, 0.08, false);
      return;
    }
    if (site.model === 'PGH4' && edge === 13) {
      // Slit lights up the end of the projecting stair shaft.
      for (let i = 0; i < site.floors; i++) {
        box(THREE, face, width * 0.53, 0.43, 0.12, mats.glassDeep, 0, (i + 0.67) * storey, 0.08);
      }
      return;
    }
    if (site.model === 'PGH6' && edge === 12) {
      for (let i = -3; i <= 3; i++) {
        box(THREE, face, 0.13, h, 0.64, mats.ivory, width * i / 7, h / 2, 0.33);
      }
    }
    if (site.model === 'IH2' && front) {
      for (let j = 0; j <= bays; j += 2) {
        box(THREE, face, 0.18, h, 0.87, mats.ivory, width * (j / bays - 0.5), h / 2, 0.44);
      }
      box(THREE, face, width, 0.16, 1.55, mats.trim, 0, storey, 0.76);
    }
    for (let i = 0; i < site.floors; i++) {
      const y = 0.2 + storey * (i + 0.5);
      box(THREE, face, width, storey * 0.61, 0.09, mats.glassDeep, 0, y, 0.05, false);
      for (let j = 1; j < bays; j++) {
        box(THREE, face, 0.18, storey * 0.65, 0.16, mats.ivory, width * (j / bays - 0.5), y, 0.1);
      }
      if (i === 0) continue;
      if (site.model === 'IH1') {
        box(THREE, face, span, 0.12, 0.54, mats.stone, 0, y + storey * 0.36, 0.24);
      }
      const ledge = y - storey / 2;
      box(THREE, face, width, 0.12, front ? 0.7 : 0.26, mats.trim, 0, ledge, front ? 0.32 : 0.1);
      if (front) box(THREE, face, width, 0.39, 0.06, mats.rail, 0, ledge + 0.24, 0.64);
    }
  });
  const core = roofFrame(THREE, hall, site, ...site.core, site.front);
  box(THREE, core, 2.6, 0.85, 1.7, mats.ivory, 0, 0.425, 0);
  box(THREE, core, 2.8, 0.12, 1.9, mats.coping, 0, 0.91, 0);
  addLouvreScreen(THREE, core, mats, 1.8, 0.5, 0, 0.44, 0.88, 4);
  return hall;
}

function buildPostgraduateAndIHouse(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'pgh-ihouse';
  for (const site of RESIDENCES) root.add(buildResidence(THREE, mats, getGroundY, site));
  const halls = [
    { id: 'pgh-2', east: 182.33, south: 1014.42, wM: 36, dM: 38, hM: 35.5, floors: 12, facade: mats.pghGreenFacade, yaw: 0.55, podium: true, skyGarden: true },
    { id: 'pgh-3', east: 142.76, south: 990.48, wM: 34, dM: 38, hM: 35.2, floors: 12, facade: mats.pghGreenFacade, yaw: 0.55, podium: true, skyGarden: true },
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
    [-70, 1468, 1.1, false], [7, 1394, 1.2, true], [-50, 1380, 0.95, false],
    [560, 1768, 1.15, true], [640, 1828, 1.05, false], [499, 1895, 1.2, true],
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
