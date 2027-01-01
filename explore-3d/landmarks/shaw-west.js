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
 *   Sir Run Run Shaw Hall — cantilevered white auditorium box on four south
 *     brackets, fluted concrete mid-band, solid Central Avenue wall and the
 *     western foyer entrance with steps and ramp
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

import { HYATT_DECK, HYATT_SOFFIT, hyattDrive } from './hyatt-drive.js';
import {
  SCALE, ANCHOR_EAST, ANCHOR_SOUTH, CYT_SCENE_Z, surveyToScene, sceneToSurvey,
  harbourSite, lerp, addMesh, box, surveyRingGround, shapeFromLocalXZ, extrudeLocalRing,
  seatSurveyMass, addSurveySkirt, buildHillsideHall, roofFrame, surveyWing,
} from './survey-building.js';
export { surveyToScene, sceneToSurvey };

const DATUM_M = 12;

export const SHAW_WEST_FRAME = {
  scale: SCALE,
  anchor: [ANCHOR_EAST, ANCHOR_SOUTH],
  cytScene: [0, CYT_SCENE_Z],
  datumElevM: DATUM_M,
};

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

const SHAW_HALL = harbourSite('sir-run-run-shaw-hall', 'shaw-hall', [1, 262]);
// Campus 153 occupies the west notch. Clip the two square metres shared
// with the main roof at its exact intersections with the annex walls.
const SHAW_ANNEX = {
  id: 'shaw-hall-west-annex', name: 'Shaw Hall west annex', h: 16.2,
  buildingIds: [153],
  roofSurvey: [
    [256, 1647], [251, 1647], [251, 1649], [248, 1649], [248, 1672],
    [254, 1672 + 6 / 7], [254, 1671], [255 + 1 / 13, 1671],
  ],
};

const SHAW_SITES = [
  harbourSite('kuo-mou-hall', 'kuo-mou-hall-high-block', [151, 339], [-374, 1425]),
  harbourSite('kuo-mou-low', 'kuo-mou-hall-low-block', [108], [-375, 1405]),
  // Campus 339 follows the Kuo Mou dormitory around Shaw Lane. Take
  // only its eastern arm, cut at the low and high block party walls.
  // The offset copy (105) supplies the height but reaches into the road.
  {
    id: 'kuo-mou-east', name: 'Kuo Mou Hall east wing', h: 23.8,
    model: 'S2', floors: 7, front: 1, buildingIds: [105], core: [-334, 1385],
    roofSurvey: [
      [-359, 1405], [-336, 1400], [-321, 1377], [-313, 1373], [-317, 1361],
      [-329, 1365], [-344, 1389], [-345 - 77 / 268, 1389 + 75 / 268],
      [-344, 1394], [-363, 1399], [-375, 1418], [-368, 1407], [-362 - 1 / 12, 1410.55],
    ],
  },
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
const ESTATES_ANNEX = {
  id: 'estates-maintenance-annex', name: 'Estates and Maintenance Building Annex',
  roofSurvey: [[518, 1914], [522, 1905], [514, 1902], [510, 1911]], buildingIds: [12],
  baseM: 52.13, h: 8,
};
const YALI = {
  ...harbourSite('yali-guest-house', 'yali-guest-house', [174, 286]),
  edge: 7, door: -1.26, baseM: 68.67,
};
const INTER_UNIVERSITY = {
  ...harbourSite('chan-kwan-tung-inter-university-hall', 'chan-kwan-tung-inter-university-hall', [171], [643, 1692]),
  edge: 9, door: 0.1, baseM: 76.19,
};
const CHIANGS = {
  ...harbourSite('chiang', 'chiang', [167], [634, 1669]),
  edge: 15, door: -0.05, baseM: 80.08,
};
const RESIDENCES = [
  YALI, INTER_UNIVERSITY, CHIANGS,
  harbourSite('panacea-lodge', 'panacea-lodge', [168, 287]),
  harbourSite('pgh-2', 'jockey-club-postgraduate-hall-2', [144, 223, 381, 384], [191, 1002]),
  harbourSite('pgh-3', 'jockey-club-postgraduate-hall-3', [123, 250, 251, 382, 383], [137, 998]),
  harbourSite('pgh-1', 'jockey-club-postgraduate-hall-1', [166, 386], [770, 1657]),
  harbourSite('pgh-4', 'postgraduate-hall-no-4', [31, 140, 298], [41, 1259]),
  harbourSite('pgh-5', 'postgraduate-hall-no-5', [219, 296], [53, 1206]),
  harbourSite('pgh-6', 'postgraduate-hall-no-6', [220, 297], [19, 1188]),
  harbourSite('ih-1', 'international-house-1', [30, 294], [-17, 1328]),
  harbourSite('ih-2', 'international-house-2', [38, 299], [-6, 1279]),
  // CEDD 7-NE-22A puts the three hostel entrances on the Village Path
  // shelf. Keep the podiums clear of the lower Clinic Road escarpment.
  { ...harbourSite('ih-3', 'international-house-3', [188, 285], [581, 1681]), baseM: 92.86 },
  { ...harbourSite('ih-4', 'international-house-4', [170], [541, 1707]), edge: 4, door: 0.6, baseM: 92.14 },
  { ...harbourSite('ih-5', 'international-house-5', [172], [522, 1716]), edge: 7, door: -0.47, baseM: 91.96 },
];

export const SHAW_WEST_EXCLUSIONS = [
  ...[SHAW_HALL, ...SHAW_SITES, WYS, SUNNY, LWS, CWC, ESTATES_ANNEX, ...RESIDENCES].map(({ id, roofSurvey, buildingIds, name }) =>
    exclusion(id, roofSurvey, { buildingIds, name, replacesRoadMask: true })),
  exclusion(SHAW_ANNEX.id, SHAW_ANNEX.roofSurvey, {
    buildingIds: SHAW_ANNEX.buildingIds, name: SHAW_ANNEX.name, replacesRoadMask: true, blocksWalks: true,
  }),
  exclusion('morningside-college', [
    [579, 1762], [668, 1762], [668, 1823], [579, 1823],
  ], { buildingIds: [25, 179, 217, 700, 705, 715], name: 'Morningside College' }),
  exclusion('sh-ho-college', [
    // Keep the south-west edge north of University Avenue beside Lee Quo Wei Hall.
    [532, 1831], [616, 1831], [616, 1902.4], [572, 1902.4], [548.5, 1898.4], [532, 1892.2],
  ], { buildingIds: [93, 98, 190, 215, 216, 218, 693, 694, 695, 696, 698, 714], name: 'S.H. Ho College' }),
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
  ring: harbourSite('hyatt-sha-tin', 'hyatt-sha-tin', []).roofSurvey,
  // Trace the narrower upper roof separately on the Lands Department
  // aerial. The two arcs overlap at the central lift core.
  tower: [
    [665.9, 2572.7], [676.6, 2557.6], [686.3, 2565.6], [695.4, 2575.2],
    [704.2, 2588.4], [709.8, 2598.3], [702.3, 2602.1], [707, 2615],
    [710.6, 2627.1], [712.3, 2638.3], [692.4, 2641.9], [690.2, 2629.8],
    [686.8, 2616.4], [681, 2604.3], [673.6, 2594.4], [679.7, 2588.9], [674.1, 2581],
  ],
};

function hotelBase(ring) {
  // Only the upper levels reach the pointed corner above the lower
  // entrance. The ground floor is set back behind the surveyed piers.
  const foot = ring.map(p => surveyToScene(...p));
  function atBackWall(i) {
    const [x,z] = foot[i], [u,v] = foot[12];
    return sceneToSurvey(x+(u-x)*(69.22-z)/(v-z),69.22);
  }
  return [...ring.slice(0,12),atBackWall(11),atBackWall(13),...ring.slice(13)];
}
export const HYATT_BASE = hotelBase(HYATT_SHA_TIN.ring);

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
    shawHallInk: mat(THREE, 0x2a2c2e, { roughness: 0.72 }),
    shawHallRecess: mat(THREE, 0x1c1e20, { roughness: 0.78 }),
    shawHallBanner: mat(THREE, 0x2f7a45, { roughness: 0.62 }),
    shawHallBannerLite: mat(THREE, 0xf3efe4, { roughness: 0.64 }),
    shawHallBannerWarm: mat(THREE, 0xc4a15a, { roughness: 0.64 }),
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
      floors: 10, cols: 6, recess: 0.18, ac: true, balcony: true,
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
    hyattCream: mat(THREE, 0x85b6af, { roughness: 0.62 }),
    hyattBand: mat(THREE, 0xe7efec, { roughness: 0.55 }),
    hyattTeal: glass(THREE, 0x35585e, 0.9),
    hyattGlass: glass(THREE, 0x446774, 0.86),
    hyattCrown: mat(THREE, 0xd7efe8, { roughness: 0.42 }),
    hyattPodium: mat(THREE, 0xf3efe6, { roughness: 0.7 }),
    hyattStone: mat(THREE, 0xcbbba4, { roughness: 0.84 }),
    mcWhite: mat(THREE, 0xf4f6f7, { roughness: 0.48 }),
    mcSilver: mat(THREE, 0xc5ced4, { roughness: 0.34, metalness: 0.42 }),
    mcFin: mat(THREE, 0xbcc9d1, { roughness: 0.42, metalness: 0.27 }),
    mcGlass: mat(THREE, 0x527a94, { roughness: 0.23, metalness: 0.18 }),
    mcShadowGlass: mat(THREE, 0x31566e, { roughness: 0.25, metalness: 0.15 }),
    mcSpandrel: mat(THREE, 0x395267, { roughness: 0.46 }),
    mcLouvre: mat(THREE, 0x203247, { roughness: 0.59 }),
    mcGlassDeep: glass(THREE, 0x24586c, 0.92),
    mcCrown: mat(THREE, 0xd2d5d3, { roughness: 0.84 }),
    mcCoping: mat(THREE, 0xe5e8e6, { roughness: 0.56, metalness: 0.12 }),
    mcSkylight: glass(THREE, 0x83b6c5, 0.88),
    mcGarden: mat(THREE, 0x789b61, { roughness: 0.94 }),
    mcPodium: mat(THREE, 0xb7bec3, { roughness: 0.72 }),
    helipad: mat(THREE, 0x3d4a42, { roughness: 0.7 }),
  };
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

function addStairCore(THREE, parent, mats, x, z, h, wall = mats.shawWhite) {
  box(THREE, parent, 2.4, h, 2.6, wall, x, h / 2, z);
  box(THREE, parent, 1.5, h * 0.86, 0.1, mats.glassDeep, x, h * 0.48, z + 1.36, false);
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

function addFlutedBand(THREE, parent, mats, w, h, y, z, count = 18, fluteMat = mats.flute) {
  box(THREE, parent, w, h, 0.16, mats.fluteDeep || mats.flute, 0, y, z, false);
  for (let i = 0; i < count; i++) {
    const x = -w / 2 + (w * (i + 0.5)) / count;
    box(THREE, parent, 0.11, h * 0.96, 0.16, fluteMat, x, y, z + 0.12, false);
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
    // The western return joins the two surveyed blocks.
    if (site.id === 'kuo-mou-east' && i >= 7 && i <= 11) return;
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
  roof.name = site.id + '-roof';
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

export const SHAW_PLAZA = [
  [-326, 1344], [-308, 1344], [-308, 1359], [-326, 1359],
];

function buildShawCollege(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'shaw-college';
  for (const site of SHAW_SITES) root.add(buildShawHall(THREE, mats, getGroundY, site));

  // Keep the entrance terrace north of the Shaw Lane turning circle.
  const plaza = seatSurveyMass(THREE, getGroundY, SHAW_PLAZA);
  plaza.name = 'shaw-terraced-plaza';
  addSurveySkirt(THREE, plaza, mats, plaza.userData.local, plaza.userData.ground);
  plaza.add(extrudeLocalRing(THREE, plaza.userData.local, 0.19, mats.pave));
  for (let i = 0; i < 7; i++) {
    const rise = 0.14 * (i + 1);
    box(THREE, plaza, 5.5, rise, 0.44, mats.step, -1.8, 0.19 + rise / 2, 3.88 - i * 0.44).userData.walkDeck = 'steps';
  }
  addCourtyard(THREE, plaza, mats, 5, 2.6, 0.25);
  root.add(plaza);

  // Both ends land inside the hostel walls. The deck clears the service road.
  const bridge = placeAt(THREE, getGroundY, -357, 1289.5);
  bridge.name = 'hostel-ii-footbridge';
  bridge.position.y = root.getObjectByName('yat-sen-hall').position.y + 0.2;
  box(THREE, bridge, 1.9, 0.25, 17 * SCALE, mats.trim, 0, 0, 0).userData.walkDeck = true;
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

function shawHallLocal(hall, east, south) {
  const [x, z] = surveyToScene(east, south);
  return [x - hall.position.x, z - hall.position.z];
}

function shawHallSignMaterial(THREE) {
  if (typeof document === 'undefined') {
    return mat(THREE, 0xf6f4ee, { roughness: 0.58 });
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#2a2c2e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 54px "Noto Sans CJK TC", "Noto Sans TC", sans-serif';
  ctx.fillText('邵逸夫堂    SIR RUN RUN SHAW HALL', 512, 68);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return new THREE.MeshStandardMaterial({
    map: tex, transparent: true, roughness: 0.62, metalness: 0.04,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
}

function addShawHallBracket(THREE, parent, mats, x, y, z) {
  // White triangular corbel in the south-face frame: +Z is outward.
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(1.05, 0);
  shape.lineTo(0.16, -1.28);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.38, bevelEnabled: false });
  geo.translate(0, 0, -0.19);
  const mesh = new THREE.Mesh(geo, mats.shawHallWhite);
  mesh.position.set(x, y, z);
  mesh.rotation.y = -Math.PI / 2;
  addMesh(parent, mesh, true);
}

function shawHallStreetY(getGroundY) {
  // Central Avenue frontage. The survey ring also samples the University
  // Mall slope, which sits a full storey above the public entrance.
  return Math.min(
    shawHallGradeY(getGroundY, 251.2, 1688.2),
    shawHallGradeY(getGroundY, 258, 1688.4),
    shawHallGradeY(getGroundY, 272, 1688.6),
  ) + 0.38;
}

function shawHallSouthGrade(getGroundY) {
  // Highest ground along the Central Avenue frontage. The survey ring also
  // samples the University Mall slope, which sits a full storey higher.
  const samples = [[247, 1686.2], [258, 1687.1], [272, 1687.5], [286, 1687.8], [297, 1688.2]];
  let grade = -Infinity;
  for (const [east, south] of samples) {
    const [x, z] = surveyToScene(east, south);
    grade = Math.max(grade, getGroundY(x, z));
  }
  return grade;
}

function buildSirRunRunShawHall(THREE, mats, getGroundY) {
  const hall = seatSurveyMass(THREE, getGroundY, SHAW_HALL.roofSurvey, 1);
  hall.name = SHAW_HALL.id;
  const { ground, local } = hall.userData;
  // Keep the surveyed roof height, and set the floor on the Central
  // Avenue frontage so the south wall and foyer meet the pavement.
  const roofY = ground.maxY + SHAW_HALL.h * SCALE;
  hall.position.y = shawHallStreetY(getGroundY);
  const h = roofY - hall.position.y;
  const floorH = 2.08;
  const bandH = 1.78;
  const bandY = floorH + bandH / 2;
  const upperY = floorH + bandH;
  const foyerH = upperY + 0.22;
  const drop = Math.max(0.55, hall.position.y - ground.minY + 0.45);

  // Solid podium and foyer sit on the survey ring. The auditorium box
  // oversails the south band on four brackets instead of open stilts.
  const footing = extrudeLocalRing(THREE, local, drop, mats.stone);
  footing.position.y = -drop;
  hall.add(footing);
  hall.add(extrudeLocalRing(THREE, local, foyerH, mats.shawHallWhite));

  const auditoriumSurvey = [
    [258.15, 1688.05], [258.15, 1650], [268, 1650], [268, 1647],
    [294, 1647], [294, 1659], [301, 1659], [301, 1677],
    [297, 1677], [297, 1689.55],
  ];
  const auditorium = auditoriumSurvey.map(([east, south]) => shawHallLocal(hall, east, south));
  const upper = extrudeLocalRing(THREE, auditorium, h - upperY - 0.16, mats.shawHallWhite);
  upper.position.y = upperY;
  hall.add(upper);
  const roof = extrudeLocalRing(THREE, auditorium, 0.16, mats.roof);
  roof.name = SHAW_HALL.id + '-roof';
  roof.position.y = h - 0.16;
  hall.add(roof);
  const foyerRoofRing = [
    [247, 1686], [247, 1675], [254, 1675], [254, 1671],
    [258.15, 1671], [258.15, 1686.45],
  ].map(([east, south]) => shawHallLocal(hall, east, south));
  const foyerRoof = extrudeLocalRing(THREE, foyerRoofRing, 0.14, mats.roof);
  foyerRoof.position.y = foyerH;
  hall.add(foyerRoof);

  const front = local.length - 1;
  for (let i = 0; i < local.length; i++) {
    const [a, b] = local[i];
    const [c, d] = local[(i + 1) % local.length];
    const span = Math.hypot(c - a, d - b);
    const face = new THREE.Group();
    face.position.set((a + c) / 2, 0, (b + d) / 2);
    face.rotation.y = Math.atan2(d - b, a - c);
    hall.add(face);
    if (span < 2.5 || i === 2 || i === 3) continue;
    const south = i === front;
    const panels = Math.max(2, Math.round(span / 1.7));
    addFlutedBand(THREE, face, mats, span - 0.12, bandH - 0.08, bandY, 0.09, panels * 3);
    box(THREE, face, span, 0.16, 0.26, mats.coping, 0, upperY + 0.02, 0.12, false);
    box(THREE, face, span - 0.08, floorH, 0.1, mats.shawHallWhite,
      0, floorH / 2, 0.06, false);
  }

  const [sx, sz] = local[front];
  const [wx, wz] = local[0];
  const southFace = new THREE.Group();
  southFace.position.set((sx + wx) / 2, 0, (sz + wz) / 2);
  southFace.rotation.y = Math.atan2(wz - sz, sx - wx);
  hall.add(southFace);
  const southSpan = Math.hypot(wx - sx, wz - sz);

  // Main south wall, east of the foyer: smooth white ground floor,
  // two dark recessed strips, and the hall name. Local +X is east.
  const [eastRecessE] = shawHallFaceSurvey(hall, southFace, 12.15, 0.36);
  const eastPaveLocal = shawHallGradeY(getGroundY, eastRecessE, shawHallSouthWallSouth(eastRecessE) + 3.2) - 0.02 - hall.position.y;
  const wallBottom = Math.min(-0.12, eastPaveLocal - 0.08);
  box(THREE, southFace, 20.8, floorH - wallBottom, 0.16, mats.shawHallWhite,
    2.85, (floorH + wallBottom) / 2, 0.12);
  box(THREE, southFace, 0.78, floorH - 0.12, 0.24, mats.shawHallRecess, -7.15, floorH / 2, 0.18, false);
  const eastRecessBottom = eastPaveLocal - 0.02;
  box(THREE, southFace, 0.78, floorH - 0.04 - eastRecessBottom, 0.2, mats.shawHallRecess,
    12.15, (floorH - 0.04 + eastRecessBottom) / 2, 0.24, false);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 0.46), shawHallSignMaterial(THREE));
  sign.position.set(4.55, 1.86, 0.36);
  sign.rotation.set(0, 0, 0);
  southFace.add(sign);

  for (let j = 1; j < 16; j++) {
    box(THREE, southFace, 0.05, h - upperY - 0.28, 0.07, mats.flute,
      -6.4 + j * 1.12, upperY + (h - upperY) / 2, 1.42, false);
  }
  box(THREE, southFace, 21.6, 0.18, 1.55, mats.shawHallWhite, 2.95, upperY + 0.02, 0.55, false);
  for (const x of [-5.35, -1.15, 3.05, 7.25]) {
    addShawHallBracket(THREE, southFace, mats, x, upperY - 0.04, 0.48);
  }

  // Western foyer entrance: recessed glass, thin canopy and event banners.
  const foyerX = -11.35;
  box(THREE, southFace, 5.7, floorH - 0.08, 0.42, mats.shawHallRecess, foyerX, floorH / 2, -0.16);
  box(THREE, southFace, 5.2, 1.78, 0.06, mats.glassLite, foyerX, 1.0, 0.12, false);
  for (const dx of [-1.72, 0, 1.72]) {
    box(THREE, southFace, 0.08, 1.78, 0.08, mats.trim, foyerX + dx, 1.0, 0.16, false);
  }
  box(THREE, southFace, 1.15, 1.78, 0.06, mats.glassLite, foyerX - 2.58, 1.0, 0.12, false);
  box(THREE, southFace, 1.15, 1.78, 0.06, mats.glassLite, foyerX + 2.58, 1.0, 0.12, false);
  box(THREE, southFace, 6.5, 0.1, 1.7, mats.shawHallWhite, foyerX, 2.04, 0.88, false);
  box(THREE, southFace, 6.6, 0.06, 1.78, mats.coping, foyerX, 2.11, 0.9, false);
  const banners = [mats.shawHallBanner, mats.shawHallBannerLite, mats.shawHallBannerWarm, mats.shawHallBanner];
  banners.forEach((banner, i) => {
    box(THREE, southFace, 0.64, 1.58, 0.05, banner, foyerX - 1.15 + i * 0.76, bandY + 0.1, 0.22, false);
  });

  // Three low steps from the foyer down to the Central Avenue forecourt.
  // The approach slab sits on the same grade as the north sidewalk so the
  // last tread meets the pavement without a raised lip.
  const sidewalkY = shawHallSidewalkDeckY(getGroundY, 251.2);
  const footY = sidewalkY - hall.position.y;
  const stepW = 6.2;
  const rise = Math.max(0.08, (0.34 - footY) / 3);
  const landing = box(THREE, southFace, stepW + 0.3, 0.1, 0.7, mats.paveLite, foyerX, 0.32, 0.22);
  landing.userData.walkDeck = 'steps';
  for (let i = 0; i < 3; i++) {
    const top = 0.34 - (i + 1) * rise;
    const tread = box(THREE, southFace, stepW, rise + 0.04, 0.38, mats.stone,
      foyerX, top - rise / 2, 0.58 + i * 0.38);
    tread.userData.walkDeck = 'steps';
  }
  const approach = box(THREE, southFace, stepW, 0.025, 1.55, mats.paveLite,
    foyerX, footY - 0.012, 2.15);
  approach.userData.walkDeck = true;

  // Ramp and low white planter east of the steps, with silver handrails.
  const rampX = -6.35;
  const rampRun = 2.35;
  const rampZ = 0.42 + rampRun / 2;
  const [rampHeadE, rampHeadS] = shawHallFaceSurvey(hall, southFace, rampX, 0.42);
  const [rampFootE, rampFootS] = shawHallFaceSurvey(hall, southFace, rampX, 0.42 + rampRun);
  const rampHead = Math.max(0.32, shawHallForecourtY(getGroundY, rampHeadE, rampHeadS) - hall.position.y + 0.1);
  const rampFoot = shawHallForecourtY(getGroundY, rampFootE, rampFootS) - hall.position.y + 0.08;
  const rampPitch = Math.atan2(rampHead - rampFoot, rampRun);
  const ramp = box(THREE, southFace, 1.7, 0.08, rampRun, mats.paveLite,
    rampX, (rampHead + rampFoot) / 2 + 0.02, rampZ);
  ramp.rotation.x = rampPitch;
  ramp.userData.walkDeck = true;
  const planter = box(THREE, southFace, 0.28, 0.36, rampRun, mats.shawHallWhite,
    rampX + 1.05, (rampHead + rampFoot) / 2 + 0.2, rampZ);
  planter.rotation.x = rampPitch;
  for (const side of [-0.72, 0.72]) {
    const rail = box(THREE, southFace, 0.045, 0.045, rampRun * 0.92, mats.metal,
      rampX + side, (rampHead + rampFoot) / 2 + 0.42, rampZ, false);
    rail.rotation.x = rampPitch;
    for (const end of [-0.42, 0.42]) {
      const along = end * rampRun;
      const postY = (rampHead + rampFoot) / 2 - Math.sin(rampPitch) * along;
      box(THREE, southFace, 0.04, 0.42, 0.04, mats.metal,
        rampX + side, postY + 0.22, rampZ + along, false);
    }
  }

  const plant = roofFrame(THREE, hall, SHAW_HALL, 292, 1667, 10);
  box(THREE, plant, 4.8, 1.85, 4.6, mats.shawHallWhite, 0, 0.925, 0);
  box(THREE, plant, 5.06, 0.16, 4.86, mats.coping, 0, 1.93, 0);
  box(THREE, plant, 3.8, 0.92, 0.1, mats.glassDeep, 0, 1.05, 2.31, false);

  hall.userData.southFace = southFace;
  hall.userData.southSpan = southSpan;
  return hall;
}

function shawHallGradeY(getGroundY, east, south) {
  const [x, z] = surveyToScene(east, south);
  return getGroundY(x, z);
}

export function gradeShawHallForecourt(THREE, campusRoot, getGroundY) {
  // The south frontage DEM climbs toward the east door. The 2 m mesh now
  // continues across the hall, so this cut can level the wall without
  // pulling a 20 m triangle down through Central Avenue.
  const [wx, wz] = surveyToScene(252.0, 1690.6);
  const pad = getGroundY(wx, wz);
  const mesh = campusRoot.getObjectByName('cuhk-terrain');
  const pos = mesh?.geometry?.attributes?.position;
  if (pos) {
    const southRow = new Map();
    for (let i = 0; i < pos.count; i++) {
      const [east, south] = sceneToSurvey(pos.getX(i), pos.getZ(i));
      if (south > 1698.5 && south < 1701.5 && east > 268 && east < 322) {
        southRow.set(Math.round(east), pos.getY(i));
      }
    }
    for (let i = 0; i < pos.count; i++) {
      const [east, south] = sceneToSurvey(pos.getX(i), pos.getZ(i));
      const y = pos.getY(i);
      let next = y;
      const wall = shawHallSouthWallSouth(Math.max(247, Math.min(297, east)));
      if (east >= 244.5 && east <= 273.5 && south >= wall - 2.4 && south <= 1693.4) {
        const southT = south <= 1692.2 ? 0 : Math.min(1, (south - 1692.2) / 1.2);
        const edge = southT * southT * (3 - 2 * southT);
        next = Math.min(next, pad * (1 - edge) + y * edge);
      }
      // East of the old seam the court climbs with the street. Drop only
      // the visible 2 m vertices under the paving; getTerrainY still reads
      // the patch, so the sidewalk and carriageway keep this grade.
      if (east > 273.5 && east <= 301.5 && south >= wall - 2.4 && south <= 1693.4) {
        const southT = south <= 1692.2 ? 0 : Math.min(1, (south - 1692.2) / 1.2);
        const edge = southT * southT * (3 - 2 * southT);
        next = Math.min(next, (y - 0.22) * (1 - edge) + y * edge);
      }
      if (east >= 286 && east <= 314 && south >= 1677 && south <= 1683) {
        const flat = southRow.get(Math.round(east));
        if (flat != null) {
          const eastT = east <= 302 ? 0 : Math.min(1, (east - 302) / 12);
          const blend = eastT * eastT * (3 - 2 * eastT);
          next = Math.min(next, flat * (1 - blend) + y * blend);
        }
      }
      if (next !== y) pos.setY(i, next);
    }
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
    mesh.geometry.computeBoundingSphere();
  }
  const terrainY = campusRoot.userData.getTerrainY;
  const wrapped = (x, z) => {
    const raw = getGroundY(x, z);
    const [east, south] = sceneToSurvey(x, z);
    const wall = shawHallSouthWallSouth(Math.max(247, Math.min(297, east)));
    if (east < 245 || east > 302 || south < wall - 0.4 || south > 1695.2) return raw;
    const visible = typeof terrainY === 'function' ? terrainY(x, z) : raw;
    const southT = south <= 1693.3 ? 0 : Math.min(1, (south - 1693.3) / 1.9);
    const blend = southT * southT * (3 - 2 * southT);
    const court = Math.min(raw, visible);
    return court * (1 - blend) + raw * blend;
  };
  campusRoot.userData.getGroundY = wrapped;
  return wrapped;
}

function shawHallSouthWallSouth(east) {
  const t = Math.max(0, Math.min(1, (east - 247) / 50));
  return 1686 + 2 * t;
}

function shawHallSidewalkDeckY(getGroundY, east) {
  // Central Avenue's west sidewalk sits about 0.29 m above the graded
  // terrain. The deck settles onto the ground toward the east end.
  const ground = shawHallGradeY(getGroundY, east, 1694.8);
  const west = Math.max(0, Math.min(1, (270 - east) / 19));
  return ground + 0.29 * west;
}

function shawHallForecourtY(getGroundY, east, south) {
  // Paving stays outside the south wall and follows the frontage, then
  // eases onto the Central Avenue sidewalk so the court meets the kerb.
  const north = shawHallSouthWallSouth(east) + 0.28;
  const southEdge = 1694.2;
  const [x, z] = surveyToScene(east, south);
  const draped = getGroundY(x, z) + 0.06;
  const deck = shawHallSidewalkDeckY(getGroundY, east);
  const u = Math.max(0, Math.min(1, (south - north) / Math.max(0.4, southEdge - north)));
  if (u < 0.42) return Math.max(draped, deck);
  const t = (u - 0.42) / 0.58;
  const blend = t * t * (3 - 2 * t);
  return draped * (1 - blend) + deck * blend;
}

function shawHallFaceSurvey(hall, southFace, x, z) {
  const c = Math.cos(southFace.rotation.y);
  const s = Math.sin(southFace.rotation.y);
  const lx = southFace.position.x + x * c + z * s;
  const lz = southFace.position.z - x * s + z * c;
  return sceneToSurvey(hall.position.x + lx, hall.position.z + lz);
}

function shawHallDrapedPaving(THREE, getGroundY, material, east0, east1, south1) {
  const cols = 28;
  const rows = 8;
  const positions = [];
  const indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const east = east0 + (east1 - east0) * (i / cols);
      const south0 = shawHallSouthWallSouth(east) + 0.28;
      const south = south0 + (south1 - south0) * (j / rows);
      const [x, z] = surveyToScene(east, south);
      positions.push(x, shawHallForecourtY(getGroundY, east, south), z);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i;
      const b = a + 1;
      const c = a + (cols + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  mesh.userData.walkDeck = true;
  return mesh;
}

function buildShawHallForecourt(THREE, mats, getGroundY) {
  // Continuous paving from the foyer steps to the north sidewalk of
  // Central Avenue. Tiles follow the frontage grade so the east rise
  // does not bury a level slab, and the west entrance stays at street level.
  const court = new THREE.Group();
  court.name = 'shaw-hall-forecourt';
  const pave = shawHallDrapedPaving(THREE, getGroundY, mats.paveLite, 245.8, 298.2, 1694.2);
  court.add(pave);

  const hedge = (east, south, w, d) => {
    const [x, z] = surveyToScene(east, south);
    const y = shawHallForecourtY(getGroundY, east, south) + 0.14;
    box(THREE, court, w * SCALE, 0.28, d * SCALE, mats.leafDark, x, y, z);
  };
  hedge(268.5, 1691.5, 8.5, 0.7);
  hedge(281.5, 1691.8, 9.2, 0.7);
  hedge(292.4, 1692.0, 5.4, 0.7);
  for (const [east, south] of [[263.2, 1692.4], [274.8, 1692.7], [287.6, 1692.9]]) {
    const [x, z] = surveyToScene(east, south);
    const y = shawHallForecourtY(getGroundY, east, south);
    cyl(THREE, court, 0.08, 0.1, 0.55, mats.bark, x, y + 0.4, z, 6);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), mats.leaf);
    crown.position.set(x, y + 0.84, z);
    crown.scale.set(1.15, 0.7, 1.15);
    addMesh(court, crown, true);
  }
  for (const [east, south] of [[249.6, 1693.1], [258.8, 1693.3], [296.2, 1693.6]]) {
    const [x, z] = surveyToScene(east, south);
    const y = shawHallForecourtY(getGroundY, east, south);
    cyl(THREE, court, 0.05, 0.06, 1.35, mats.metal, x, y + 0.8, z, 8, false);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mats.shawHallWhite);
    globe.position.set(x, y + 1.54, z);
    addMesh(court, globe, false);
  }
  return court;
}

function buildShawAnnex(THREE, mats, getGroundY) {
  const seated = seatSurveyMass(THREE, getGroundY, SHAW_ANNEX.roofSurvey, 2);
  const streetY = shawHallStreetY(getGroundY);
  const roofY = seated.position.y + SHAW_ANNEX.h * SCALE;
  const site = { ...SHAW_ANNEX, h: (roofY - streetY) / SCALE };
  const annex = buildHillsideHall(THREE, mats, getGroundY, site, mats.shawHallWhite, (face, span, h, i) => {
    if (i === 5 || i === 6) return; // party wall with the auditorium
    for (const y of [1.66, 4.44, 7.22]) {
      box(THREE, face, span - 0.56, 1.02, 0.08, mats.glassDeep, 0, y, 0.055, false);
      box(THREE, face, span, 0.16, 0.17, mats.coping, 0, y + 0.67, 0.08);
    }
  });
  annex.position.y = streetY;
  return annex;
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

// Restrict the solid ground floor to the four wings west of the
// one-way drive. The return over the entrance is supported on piers.
const LWS_WEST_BASE = [[-7, 1447 - 280 / 34], [-7, 1451 + 6 / 13], ...LWS.roofSurvey.slice(22, 25)];
export const LWS_BASES = [[...LWS.roofSurvey.slice(0, 13), LWS.roofSurvey[42]], LWS_WEST_BASE];

function leeWooSingGallery(THREE, mats, getGroundY, wing) {
  const hall = seatSurveyMass(THREE, getGroundY, wing.roofSurvey, 2);
  hall.name = wing.id;
  const { local, ground } = hall.userData;
  const h = wing.h * SCALE;
  const soffit = 2.94;
  // Retain the enclosed western return. Carry the glazed gallery over
  // the drive on pilotis instead of filling its underside to the slope.
  const base = LWS_WEST_BASE.map(([e, s]) => [(e - ground.east) * SCALE, (s - ground.south) * SCALE]);
  addSurveySkirt(THREE, hall, mats, base, ground, 1);
  hall.add(extrudeLocalRing(THREE, base, soffit, mats.lwsBeige));
  const floor = extrudeLocalRing(THREE, local, 0.18, mats.lwsCream);
  floor.position.y = soffit;
  hall.add(floor);
  const glazing = extrudeLocalRing(THREE, local, h - soffit - 0.34, mats.glassDeep);
  glazing.position.y = soffit + 0.18;
  hall.add(glazing);
  const roof = extrudeLocalRing(THREE, local, 0.16, mats.roof);
  roof.name = wing.id + '-roof';
  roof.position.y = h - 0.16;
  hall.add(roof);
  for (const [e, s] of [[-0.7, 1418.2], [5, 1418.3], [13, 1419.5], [20.6, 1427.5],
    [18.3, 1437.5], [15.5, 1444.7], [11.8, 1447.5], [3, 1449], [-2, 1449.7], [12, 1426.5]]) {
    const x = (e - ground.east) * SCALE;
    const z = (s - ground.south) * SCALE;
    const bottom = getGroundY(...surveyToScene(e, s)) - ground.maxY - 0.55;
    cyl(THREE, hall, 0.19, 0.22, soffit - bottom, mats.lwsBeige, x, (bottom + soffit) / 2, z, 10);
  }
  local.forEach(([x, z], i) => {
    const [u, v] = local[(i + 1) % local.length];
    const bays = Math.ceil(Math.hypot(u - x, v - z) / 1.45);
    for (let j = 0; j < bays; j++) {
      box(THREE, hall, 0.088, h - soffit - 0.3, 0.088, mats.lwsCream,
        lerp(x, u, j / bays), (h + soffit) / 2, lerp(z, v, j / bays));
    }
  });
  return hall;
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
  root.add(leeWooSingGallery(THREE, mats, getGroundY, entrance));
  for (const wing of [west, centre, north]) {
    const hall = buildHillsideHall(THREE, mats, getGroundY, wing, mats.lwsCream, (face, span, h) => {
      const width = span - 0.55;
      const sill = Math.min(h * 0.28, 3);
      if (wing === west) {
        const count = 4;
        for (let i = 0; i < count; i++) {
          const y = sill + (i + 0.5) * (h - sill) / count;
          box(THREE, face, width, (h - sill) * 0.6 / count, 0.12, mats.glassDeep, 0, y, 0.07);
          box(THREE, face, span, 0.14, 0.48, mats.lwsBeige, 0, y + 0.67, 0.2);
        }
      } else {
        const glazing = wing === north ? mats.lwsFacade : mats.lwsSageFacade;
        box(THREE, face, width, h - sill - 0.6, 0.12, glazing, 0, (h + sill - 0.6) / 2, 0.07, false);
      }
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
// Clip the three small overlaps in campus ring 25 at the party walls
// of the Greenberg blocks. Keep the outside perimeter of the complex.
const MS_DINING_RING = [
  [648, 1766], [642.475983, 1772.528384], [643, 1773], [640.046154, 1775.4],
  [637, 1779], [627, 1786], [614, 1792], [605, 1794],
  [606, 1798], [606, 1802], [612, 1801], [613.2, 1810], [617, 1810], [618, 1815],
  [638, 1807], [651, 1798], [656, 1793], [654, 1790], [658, 1786],
  [659, 1788], [665, 1781], [666, 1779], [660, 1774], [660, 1772],
];
// The roof surveys span a service lane. These inset foundations
// follow the two sides of the covered drive, including its turning end.
const MS_LOW_BASE = [
  ...MS_LOW_RING.slice(3, 10), [586, 1795], [594, 1790.5], [602, 1789.6],
  [610, 1790], [617, 1789.7], [626, 1786.3],
];
const MS_DINING_BASE = [
  [648, 1766], [643, 1772], [645, 1771], [648, 1770], [651, 1771],
  [653, 1775], [651, 1779], [644, 1786], [636, 1791], [628, 1795],
  [619, 1798.5], [610, 1799], [606, 1799], ...MS_DINING_RING.slice(9),
];
export const MORNINGSIDE_BASES = [
  { id: 'morningside-low-base', ring: MS_LOW_BASE, replaces: [217, 700] },
  { id: 'morningside-dining-base', ring: MS_DINING_BASE, replaces: [25, 705] },
];

const HO_TIM_HALL = harbourSite('ho-tim-hall', 'ho-tim-hall', [215, 714], [584, 1843]);
const LEE_QUO_WEI = harbourSite('lee-quo-wei-hall', 'lee-quo-wei-hall', [216, 693], [550, 1876]);
const CHAN_CHUN_HA = harbourSite('chan-chun-ha-hall', 'chan-chun-ha-hall', [93, 698]);
const SHHO_COURT_RING = [
  [562, 1865], [568, 1868], [570, 1879], [602, 1874], [597, 1847], [568, 1851],
];
const SHHO_NW_RING = [
  [564, 1839], [560, 1840], [553, 1854], [562, 1859], [564, 1859], [568, 1851], [566, 1852],
];
const SHHO_SW_RING = [
  [568, 1868], [562, 1865], [550, 1889], [555, 1891], [561, 1890], [564, 1889], [563, 1885], [571, 1883],
];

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

// Seat the inset foundation on the slope while keeping the upper
// storeys in the survey frame. The cantilever closes the soffit.
function seatCoveredWing(THREE, mats, getGroundY, roof, base, lift) {
  const wing = seatSurveyMass(THREE, getGroundY, roof, 1);
  const { ground, local } = wing.userData;
  ground.maxY += lift;
  wing.position.y = ground.maxY;
  const footing = base.map(([e, s]) => [(e - ground.east) * SCALE, (s - ground.south) * SCALE]);
  addSurveySkirt(THREE, wing, mats, footing, ground, 1);
  const slab = extrudeLocalRing(THREE, local, 0.18, mats.msConcrete, false);
  slab.position.y = -0.18;
  wing.add(slab);
  return wing;
}

// Model the two residences independently from the dining terrace. The low
// block sits on an inset base alongside the lane. Its lobby is one level
// below the main slab. The high block's entrance is on the north return.
function dressGreenberg(THREE, hall, mats, height, high) {
  const { local } = hall.userData;
  const floors = high ? 11 : 6;
  const lobby = high ? 2.72 : 0;
  const pitch = (height - lobby - 0.32) / floors;
  local.forEach(([x, z], i) => {
    const [u, v] = local[(i + 1) % local.length];
    const span = Math.hypot(u - x, v - z);
    if (span < 2) return;
    const face = new THREE.Group();
    face.position.set((x + u) / 2, 0, (z + v) / 2);
    face.rotation.y = Math.atan2(z - v, u - x);
    hall.add(face);
    const entry = i === (high ? 1 : 9);
    if (entry) {
      // The recessed lower door follows the footing from (586,1795)
      // to (594,1790.5), behind the overhang of the upper floors.
      const door = new THREE.Group();
      if (!high) {
        door.position.set(0.5 * SCALE, 0, -2.25 * SCALE);
        door.rotation.y = Math.atan2(4.5, 8);
      }
      face.add(door);
      const offset = high ? 0.33 : -1.17;
      const bottom = high ? 0.08 : -2.69;
      const w = high ? 2.46 : 2.53;
      box(THREE, door, w, 2.3, 0.05, mats.glassDeep, offset, bottom + 1.15, 0.03, false);
      for (const side of [-1, 0, 1]) {
        box(THREE, door, 0.08, 2.3, 0.05, mats.metal, offset + side * w / 2, bottom + 1.15, 0.079);
      }
      box(THREE, door, w + 0.16, 0.18, 0.61, mats.msConcrete, offset, bottom + 2.38, 0.29);
    }
    if (!high && [0, 1, 2, 10, 11].includes(i)) return;
    const bays = Math.max(1, Math.round(span / (high ? 1.93 : 2.61)));
    const width = (span - 0.19) / bays;
    const rise = pitch * floors;
    const frame = high ? mats.msFrame : mats.shhoWhite;
    for (let j = 0; j < bays; j++) {
      const cx = width * (j - (bays - 1) / 2);
      const screen = high ? i === 2 || i === 3 || i === 6 : j % 3 === 1;
      if (screen) {
        box(THREE, face, width - 0.1, rise, 0.08, mats.msBrick, cx, lobby + rise / 2, 0.05);
      }
      box(THREE, face, 0.12, rise, 0.36, frame, cx - width / 2, lobby + rise / 2, 0.18);
      for (let f = 0; f < floors; f++) {
        const y = lobby + pitch * (f + 0.5);
        const w = width * (screen && !high ? 0.44 : 0.79);
        box(THREE, face, w, pitch * 0.62, 0.08, mats.glassDeep, cx, y, 0.15, false);
        box(THREE, face, 0.06, pitch * 0.63, 0.08, mats.metal, cx, y, 0.21, false);
        box(THREE, face, 0.39, 0.31, 0.26, mats.shhoGrey, cx + width * 0.24, y - 0.44, 0.3, false);
      }
    }
    for (let f = 0; f <= floors; f++) {
      const y = lobby + f * pitch;
      box(THREE, face, span, 0.16, 0.47, frame, 0, y, 0.23);
      if (high && f < floors) {
        box(THREE, face, span, 0.09, 0.08, mats.metal, 0, y + 0.7, 0.44, false);
      }
    }
  });
}

function buildMorningside(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'morningside-college';

  const low = seatCoveredWing(THREE, { ...mats, stoneDark: mats.msGrey }, getGroundY, MS_LOW_RING, MS_LOW_BASE, 0.6);
  low.name = 'morningside-low-block';
  const lowH = 25.1 * SCALE;
  low.add(extrudeLocalRing(THREE, low.userData.local, lowH, mats.shhoGrey, true));
  dressGreenberg(THREE, low, mats, lowH, false);
  addSurveyRoof(THREE, low, mats, low.userData.local, lowH + 0.04, mats.msConcrete);
  root.add(low);

  const high = seatSurveyMass(THREE, getGroundY, MS_HIGH_RING);
  high.name = 'morningside-high-block';
  const highH = 50.9 * SCALE;
  addSurveySkirt(THREE, high, mats, high.userData.local, high.userData.ground);
  high.add(extrudeLocalRing(THREE, high.userData.local, highH, mats.msGrey, true));
  dressGreenberg(THREE, high, mats, highH, true);
  addSurveyRoof(THREE, high, mats, high.userData.local, highH + 0.04, mats.msConcrete);
  box(THREE, high, 2.6, 1.05, 2.1, mats.msConcrete, 0.8, highH + 0.7, -0.6);
  root.add(high);

  // Raise the dining terrace one model storey over the turning end.
  const dining = seatCoveredWing(THREE, mats, getGroundY, MS_DINING_RING, MS_DINING_BASE, 3.5);
  dining.name = 'morningside-dining-hall';
  const diningH = 5.8 * SCALE;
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
  // Piers along the open side of the lane support the terrace overhang.
  const dg = dining.userData.ground;
  for (const [e, s] of [[614, 1798.1], [624, 1795.6], [635, 1790.8], [644, 1785.2], [652.2, 1776]]) {
    const depth = dg.maxY - getGroundY(...surveyToScene(e, s)) + 0.6;
    box(THREE, dining, 0.48, depth, 0.48, mats.msConcrete,
      (e - dg.east) * SCALE, -depth / 2, (s - dg.south) * SCALE);
  }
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
  box(THREE, bridge, 4.6, 0.22, 2.4, mats.msConcrete, 0, 4.15, 0).userData.walkDeck = true;
  box(THREE, bridge, 4.4, 1.35, 0.08, mats.glassLite, 0, 4.9, 1.15, false);
  box(THREE, bridge, 4.4, 1.35, 0.08, mats.glassLite, 0, 4.9, -1.15, false);
  root.add(bridge);

  return root;
}

// CUHK views 158–159 show the same pale precast frames on both halls.
// The narrow service strips and tall glass stair bay face the slope.
function buildHoResidence(THREE, mats, getGroundY, site) {
  const ho = site === HO_TIM_HALL;
  const level = ho ? 61.9 : 59.8;
  const hall = buildHillsideHall(THREE, { ...mats, stoneDark: mats.msConcrete }, getGroundY,
    { ...site, baseM: level }, mats.shhoWhite, (face, span, h, i) => {
      const entry = i === (ho ? 0 : 3);
      const long = span > 14;
      const podium = 2.35;
      const floors = site.floors - 1;
      const pitch = (h - podium - 0.69) / floors;
      if (!long) {
        if (span < 4) return;
        for (let f = 0; f < floors; f++) {
          box(THREE, face, span * 0.49, 0.87, 0.11, mats.glass, 0, podium + pitch * (f + 0.5), 0.07, false);
        }
        return;
      }
      const stair = Math.min(3.8, 0.17 * span);
      const left = -span / 2 + stair;
      const count = Math.round((span - stair) / 2.35);
      const width = (span - stair - 0.37) / count;
      const rise = pitch * floors;
      const cy = podium + rise / 2;
      box(THREE, face, stair - 0.21, rise, 0.13, mats.glassDeep, left - stair / 2, cy, 0.08, false);
      for (let j = 1; j < 5; j++) {
        box(THREE, face, 0.065, rise, 0.14, mats.metal, left - stair * j / 5, cy, 0.16, false);
      }
      for (let j = 0; j < count; j++) {
        const x = left + width * (j + 0.5);
        box(THREE, face, 0.12, rise, 0.28, mats.msBrickLite, x - width * 0.41, cy, 0.14);
        box(THREE, face, 0.13, rise, 0.52, mats.white, x + width * 0.4, cy, 0.26);
        for (let f = 0; f < floors; f++) {
          const y = podium + (f + 0.49) * pitch;
          box(THREE, face, width * 0.63, pitch * 0.64, 0.1, mats.glassDeep, x, y, 0.07, false);
          box(THREE, face, width * 0.76, 0.12, 0.64, mats.white, x, y - pitch * 0.33, 0.32);
          box(THREE, face, width * 0.71, 0.09, 0.08, mats.msFrame, x, y - 0.14, 0.59, false);
          box(THREE, face, 0.43, 0.32, 0.33, mats.shhoGrey, x + width * 0.21, y - 0.34, 0.34, false);
        }
      }
      box(THREE, face, span, 0.25, 0.78, mats.white, 0, h - 0.61, 0.39);
      if (!entry) return;
      const x = ho ? 8.19 : 1.01;
      box(THREE, face, 3.55, 2.11, 0.1, mats.glassDeep, x, 1.06, 0.06, false);
      box(THREE, face, 4.24, 0.17, 1.04, mats.shhoWhite, x, 2.2, 0.5);
    });
  const deck = roofFrame(THREE, hall, site, ...site.core, 0);
  box(THREE, deck, 4.15, 0.93, 2.55, mats.shhoGrey, 0, 0.45, 0);
  box(THREE, deck, 4.36, 0.11, 2.72, mats.white, 0, 0.97, 0);
  return hall;
}

// Chan Chun Ha Hall has a screened upper volume above the open-looking
// glazed entry. Keep the centre bay clear for the existing approach stairs.
function buildChanChunHa(THREE, mats, getGroundY) {
  const site = { ...CHAN_CHUN_HA, baseM: 54.6 };
  return buildHillsideHall(THREE, { ...mats, stoneDark: mats.msConcrete }, getGroundY, site,
    mats.shhoWhite, (face, span, h, i) => {
      const entry = i === 9;
      const ground = 2.12;
      const rise = h - ground - 0.19;
      if (span < 3) return;
      const bays = Math.max(1, Math.round(span / 2.6));
      const step = (span - 0.22) / bays;
      box(THREE, face, span - 0.22, rise, 0.12, mats.glass, 0, ground + rise / 2, 0.08, false);
      for (let j = 0; j <= bays; j++) {
        box(THREE, face, 0.14, rise, 0.37, mats.shhoWhite, step * (j - bays / 2), ground + rise / 2, 0.19);
      }
      for (let j = 0; j < 18; j++) {
        box(THREE, face, span - 0.16, 0.075, 0.18, mats.metal, 0,
          ground + (j + 0.5) * rise / 18, 0.32, false);
      }
      if (!entry) return;
      box(THREE, face, span, 0.16, 0.87, mats.shhoWhite, 0, ground, 0.43);
      box(THREE, face, 5.8, ground, 0.11, mats.glassDeep, -0.11, ground / 2, 0.07, false);
      for (const x of [-5.9, -3.2, 3.2, 5.9]) {
        box(THREE, face, 0.25, ground, 0.28, mats.shhoGrey, x, ground / 2, 0.33);
      }
    });
}

function buildShHo(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = 'sh-ho-college';

  root.add(buildHoResidence(THREE, mats, getGroundY, HO_TIM_HALL));
  root.add(buildHoResidence(THREE, mats, getGroundY, LEE_QUO_WEI));
  root.add(buildChanChunHa(THREE, mats, getGroundY));

  const court = seatSurveyMass(THREE, getGroundY, SHHO_COURT_RING);
  court.name = 'shho-courtyard-podium';
  const courtH = 10.8 * SCALE;
  addSurveySkirt(THREE, court, mats, court.userData.local, court.userData.ground);
  court.add(extrudeLocalRing(THREE, court.userData.local, courtH, mats.shhoWhite, true));
  addRingWindows(THREE, court, court.userData.local, 0.3, courtH, 3, mats.glassDeep, mats.shhoGrey);
  addLouvreScreen(THREE, court, mats, 7.6, 3.2, 1.4, 2.2, 5.2, 12);
  addSurveyRoof(THREE, court, mats, court.userData.local, courtH + 0.04, mats.shhoWhite);
  // The hostel lawn is on the podium. Align the grass and walkable surface
  // with its east parapet so Home sits on the lawn at the mapped position.
  const [cx,cz] = surveyToScene(584,1863.5);
  const lawn = box(THREE, court, 13.4, .12, 9.2, mats.lawn,
    cx - court.position.x, courtH + .2, cz - court.position.z, false);
  lawn.rotation.y = .166;
  lawn.userData.walkDeck = true;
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
  const stepGround = surveyRingGround(getGroundY, CHAN_CHUN_HA.roofSurvey);
  steps.position.set(sx, stepGround.minY, sz);
  steps.rotation.y = 8.3 * Math.PI / 180;
  for (let i = 0; i < 7; i++) {
    box(THREE, steps, 4.8, 0.16, 0.55, mats.step, 0, 0.12 + i * 0.18, -i * 0.48, false).userData.walkDeck = 'steps';
  }
  root.add(steps);
  return root;
}

// Buildings on the slope above University Avenue. Keep individual public
// entrances at the path elevations, including the west doors which do not
// coincide with the main survey faces.
function buildHillsideLodging(THREE, mats, getGroundY, site) {
  const yali = site === YALI;
  const chan = site === INTER_UNIVERSITY;
  const ih5 = site.id === 'ih-5';
  const staff = ih5 || site.id === 'ih-4';
  const wall = yali ? mats.shhoGrey : staff ? mats.shhoWhite : mats.ivory;
  const { edge, door } = site;
  const hall = buildHillsideHall(THREE, { ...mats, stoneDark: mats.msConcrete }, getGroundY,
    site, wall, (face, span, h, i) => {
      const entry = i === edge;
      const pitch = (h - 0.28) / site.floors;
      if (yali) {
        if (span < 3.1) return;
        // White concrete lintels above dark bands and timber entrance doors.
        for (let f = 1; f < 3; f++) {
          const y = (f + 0.5) * pitch;
          box(THREE, face, span - 0.38, 1.26, 0.09, mats.mcShadowGlass, 0, y, 0.05, false);
          box(THREE, face, span, 0.17, 0.32, mats.shhoWhite, 0, y - 0.69, 0.16);
          for (let j = -2; j <= 2; j++) {
            box(THREE, face, 0.07, 1.26, 0.14, mats.metal, j * span / 6, y, 0.12, false);
          }
        }
        for (const side of [-1, 1]) {
          box(THREE, face, 0.17, h - pitch, 0.3, mats.ivory,
            side * span * 0.34, (h + pitch) / 2, 0.16);
        }
        box(THREE, face, span + 0.2, 0.34, 0.51, mats.ivory, 0, h - 0.16, 0.24);
      } else {
        const count = Math.max(1, Math.round(span / (staff ? 2.22 : 1.53)));
        const step = (span - 0.24) / count;
        for (let j = 0; j < count; j++) {
          const x = step * (j - (count - 1) / 2);
          for (let f = 0; f < site.floors; f++) {
            if (f === 0 && entry && Math.abs(x - door) < 1.49) continue;
            const y = (f + 0.58) * pitch;
            const width = step * (staff ? 0.77 : 0.47);
            box(THREE, face, width, pitch * 0.57, 0.08, mats.glassDeep, x, y, 0.05, false);
            if (staff) {
              box(THREE, face, 0.06, pitch * 0.59, 0.08, mats.shhoGrey, x, y, 0.12, false);
              box(THREE, face, width + 0.11, 0.12, 0.31, mats.ivory, x, y - pitch * 0.31, 0.15);
              if (ih5 && span > 4) {
                box(THREE, face, width, 0.21, 0.1, mats.msGreen, x, y - 0.38, 0.32, false);
                box(THREE, face, width, 0.055, 0.09, mats.msTerracotta, x, y - 0.21, 0.33, false);
              }
            } else {
              box(THREE, face, width + 0.15, 0.1, 0.19, mats.msFrame, x, y - pitch * 0.3, 0.11);
              if (j === count - 1 && f > 0) {
                box(THREE, face, 0.39, 0.29, 0.29, mats.shhoGrey, x + 0.17, y - 0.26, 0.25, false);
              }
            }
          }
        }
        if (entry && !staff) {
          box(THREE, face, 0.35, h - pitch, 0.21, chan ? mats.msBrick : mats.shhoGrey,
            -span / 2 + 0.2, (h + pitch) / 2, 0.12);
        }
      }
      if (!entry) return;
      const w = Math.min(span - 0.45, 1.84);
      box(THREE, face, w, 1.56, 0.06, yali ? mats.msBrick : mats.glassDeep, door, 0.78, 0.035);
      for (const sign of [-1, 1]) {
        box(THREE, face, w * 0.38, 1.12, 0.06, mats.glass, door + sign * w * 0.23, 0.83, 0.08, false);
      }
      box(THREE, face, w + 0.38, 0.15, 0.7, mats.ivory, door, 1.81, 0.34);
    });
  if (site === CHIANGS) {
    // The sawtooth stair returns are too short for the normal window
    // callback. A dark slot and stacked vents mark the service bay.
    const pitch = (site.h * SCALE - 0.28) / site.floors;
    for (const i of [17, 18, 19, 20]) {
      const [x, z] = site.roofSurvey[i];
      const [u, v] = site.roofSurvey[i + 1];
      const face = roofFrame(THREE, hall, site, (x + u) / 2, (z + v) / 2, i);
      const width = Math.hypot(u - x, v - z) * SCALE;
      if (i === 18) {
        box(THREE, face, width - 0.12, pitch * 8, 0.09, mats.msGrey, 0, -pitch * 4 - 0.28, 0.06);
      }
      for (let f = 0; f < site.floors - 1; f++) {
        const y = -pitch * (f + 0.48) - 0.28;
        if (i === 18) {
          box(THREE, face, 0.42, 0.32, 0.46, mats.shhoGrey, 0, y, 0.32, false);
        } else {
          box(THREE, face, width * 0.56, 0.95, 0.09, mats.mcShadowGlass, 0, y, 0.055, false);
          box(THREE, face, width * 0.66, 0.09, 0.18, mats.msFrame, 0, y - 0.5, 0.1);
        }
      }
    }
  }
  if (site.core) {
    const roof = roofFrame(THREE, hall, site, ...site.core, 0);
    box(THREE, roof, 1.88, 0.74, 1.48, wall, 0, 0.37, 0);
    box(THREE, roof, 2.04, 0.1, 1.6, mats.shhoGrey, 0, 0.78, 0);
  }
  return hall;
}

// The maintenance annex in campus ring 12 has solid concrete walls below
// its clerestory and a deep flat eave facing the entrance path.
function buildEstatesAnnex(THREE, mats, getGroundY) {
  return buildHillsideHall(THREE, { ...mats, stoneDark: mats.msConcrete }, getGroundY,
    ESTATES_ANNEX, mats.shhoGrey, (face, w, h, i) => {
      box(THREE, face, w - 0.16, 0.77, 0.08, mats.mcShadowGlass, 0, h - 0.98, 0.055, false);
      box(THREE, face, w + 0.45, 0.48, 0.58, mats.shhoWhite, 0, h - 0.25, 0.23);
      for (let j = -2; j <= 2; j++) {
        box(THREE, face, 0.07, 0.8, 0.09, mats.msFrame, j * w / 5, h - 0.99, 0.11, false);
      }
      if (i !== 1) return;
      box(THREE, face, 1.83, 2.76, 0.09, mats.glassDeep, 0.53, 1.38, 0.05, false);
      for (const side of [-1, 1]) {
        box(THREE, face, 0.14, h - 0.45, 0.26, mats.shhoWhite, 0.53 + side, (h - 0.45) / 2, 0.14);
      }
    });
}

// The four residential rows in CUHK photo 29 are carried above a
// recessed ground floor. Keep the outer ring for the roof and columns.
function buildPanacea(THREE, mats, getGroundY, site) {
  const lobby = 1.98;
  const groundM = 93.17;
  const platform = (groundM - 12) * SCALE;
  const upper = { ...site, baseM: groundM + lobby / SCALE, footingSurvey: insetSurveyRing(site.roofSurvey, 0.73) };
  const palette = { ...mats, stoneDark: mats.msConcrete };
  const hall = buildHillsideHall(THREE, palette, getGroundY, upper, mats.shhoWhite, (face, span, h, i) => {
    const pitch = (h - 0.22) / site.floors;
    const bays = Math.max(1, Math.round(span / 1.55));
    for (let f = 0; f < site.floors; f++) {
      const y = pitch * (f + 0.51);
      if (i === 8) {
        box(THREE, face, span - 0.56, 1.02, 0.08, mats.mcShadowGlass, 0, y, 0.05);
        box(THREE, face, span - 0.5, 0.2, 0.48, mats.shhoWhite, 0, y - 0.52, 0.24);
        box(THREE, face, span - 0.5, 0.045, 0.05, mats.msFrame, 0, y - 0.02, 0.46, false);
        continue;
      }
      for (let j = 0; j < bays; j++) {
        const x = span * ((j + 0.5) / bays - 0.5);
        box(THREE, face, 0.62, 0.89, 0.08, mats.mcShadowGlass, x, y, 0.05, false);
        box(THREE, face, 0.06, 0.9, 0.04, mats.msGrey, x, y, 0.11, false);
        box(THREE, face, 0.44, 0.29, 0.28, mats.shhoGrey, x + 0.12, y - 0.44, 0.21);
      }
    }
  });
  // Inset the foundation and cap together under the overhanging slab.
  const { local } = hall.userData;
  const inset = insetSurveyRing(local, 0.73);
  for (const i of [0, 1, 5, 6, 8, 9, 10, 11]) {
    const [x, z] = local[i];
    const base = Math.min(platform, getGroundY(x + hall.position.x, z + hall.position.z));
    const height = hall.position.y - base + 0.32;
    box(THREE, hall, 0.29, height, 0.29, mats.shhoWhite, x * 0.93, -height / 2, z * 0.93);
  }
  const [a, b] = [inset[9], inset[10]];
  const entry = new THREE.Group();
  entry.rotation.y = Math.atan2(a[1] - b[1], b[0] - a[0]);
  entry.position.set((a[0] + b[0]) / 2, -lobby, (a[1] + b[1]) / 2);
  box(THREE, entry, 1.52, 1.68, 0.08, mats.mcShadowGlass, 0, 0.84, 0.05);
  box(THREE, entry, 1.85, 0.11, 1.16, mats.shhoGrey, 0, 0, 0.56);
  hall.add(entry);
  return hall;
}

// JCPGH 1 has a ground-floor lobby and rooms up to 8/F. Its radiating
// wings share a round stair, seen from the turning circle in photo 109.
function buildJockeyHall(THREE, mats, getGroundY, site) {
  const pitch = (site.h * SCALE - 0.28) / 9;
  const hall = buildHillsideHall(THREE, { ...mats, stoneDark: mats.shhoGrey }, getGroundY,
    { ...site, baseM: 35.33 }, mats.shhoWhite, (face, span, h, i) => {
      if (span < 3.4) return;
      const count = Math.max(2, Math.round(span / 1.58));
      const court = i === 60;
      // The southeast wing exposes lower service levels on the slope.
      const lower = i >= 43 && i <= 56 ? -2 : 0;
      for (let j = lower; j < 9; j++) {
        if (court && j === 0) continue;
        const y = (j + 0.54) * pitch;
        for (let k = 0; k < count; k++) {
          const x = span * ((k + 0.5) / count - 0.5);
          box(THREE, face, 1.03, 0.78, 0.12, mats.glassDeep, x, y, 0.09, false);
          box(THREE, face, 0.055, 0.8, 0.06, mats.shhoWhite, x, y, 0.17, false);
          if (j > 0) box(THREE, face, 0.42, 0.31, 0.33, mats.shhoGrey, x + 0.25, y - 0.4, 0.27, false);
        }
        box(THREE, face, span - 0.12, 0.13, 0.38, mats.ivory, 0, y - 0.59, 0.19);
      }
      if (!court) return;
      box(THREE, face, 1.97, 1.56, 0.06, mats.mcShadowGlass, 1.75, 0.78, 0.035);
      box(THREE, face, span - 0.1, 0.17, 1.22, mats.ivory, 0, pitch + 0.12, 0.61);
      for (const x of [-3.81, -1.68, 0.38, 3.51]) {
        box(THREE, face, 0.21, pitch + 0.12, 0.21, mats.shhoWhite, x, pitch / 2, 1.05);
      }
    });
  // Dark paired roof strips follow each of the six wings on the aerial.
  for (const [edge, e, s, length] of [
    [4, 805.5, 1609, 16], [9, 789.2, 1623, 15], [14, 773.6, 1640, 18],
    [19, 749.9, 1666, 17], [43, 785.5, 1667, 13], [49, 805.9, 1670, 14],
  ]) {
    const frame = roofFrame(THREE, hall, site, e, s, edge);
    for (const z of [-0.79, 0.79]) {
      for (let i = -2; i <= 2; i++) {
        const bay = length * SCALE / 5;
        box(THREE, frame, bay - 0.07, 0.14, 1.37, mats.msFrame, i * bay, 0.13, z);
      }
    }
  }
  // Centres and radii estimated from the circular caps in the aerial.
  for (const [e, s, radius] of [[767.5, 1658.6, 7.65], [795.5, 1670, 3.62]]) {
    const frame = roofFrame(THREE, hall, site, e, s, 0);
    const r = radius * SCALE;
    const h = site.h * SCALE;
    cyl(THREE, frame, r, r, h, mats.shhoWhite, 0, -h / 2, 0, 36);
    for (let j = 0; j < 8; j++) {
      cyl(THREE, frame, r + 0.04, r + 0.04, 0.94, mats.glassDeep, 0, -(j + 0.61) * pitch, 0, 36);
    }
    for (let j = 0; j < 28; j++) {
      const yaw = j * Math.PI / 14;
      box(THREE, frame, 0.08, h, 0.13, mats.shhoWhite,
        r * Math.sin(yaw), -h / 2, r * Math.cos(yaw), false).rotation.y = yaw;
    }
    cyl(THREE, frame, r + 0.18, r + 0.18, 0.26, mats.ivory, 0, 0.21, 0, 36);
  }
  return hall;
}

function buildResidence(THREE, mats, getGroundY, site) {
  if (site.id === 'panacea-lodge') return buildPanacea(THREE, mats, getGroundY, site);
  if (site.id === 'pgh-1') return buildJockeyHall(THREE, mats, getGroundY, site);
  if (site.edge !== undefined) return buildHillsideLodging(THREE, mats, getGroundY, site);
  const hall = buildHillsideHall(THREE, mats, getGroundY, site, mats.ivory, (face, span, h, edge) => {
    const storey = (h - 0.4) / site.floors;
    const width = span - 0.6;
    const bays = Math.max(1, Math.round(width / 1.9));
    const front = edge === site.front || (site.model === 'PGH5' && edge === site.side);
    const panels = {
      PGH2: mats.pghGreenFacade, PGH3: mats.pghGreenFacade,
      PGH4: mats.pghOchreFacade, PGH5: mats.pghGreyFacade, PGH6: mats.pghCreamFacade,
    };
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
    if (site.model === 'PGH2' && front) {
      box(THREE, face, width, 0.21, 1.4, mats.trim, 0, storey + 0.2, 0.7);
      box(THREE, face, 2.6, h - storey - 0.6, 0.8, mats.glassDeep, 0, (h + storey) / 2, 0.54);
      for (const x of [-1.3, 0, 1.3]) {
        box(THREE, face, 0.11, h - storey - 0.55, 0.12, mats.ivory, x, (h + storey) / 2, 0.96);
      }
    }
    if ((site.model === 'IH2' || site.model === 'PGH3') && front) {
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
  const piazza = seatSurveyMass(THREE, getGroundY, [
    [153, 1003], [160, 991], [172, 999], [165, 1011],
  ], 2);
  addSurveySkirt(THREE, piazza, mats, piazza.userData.local, piazza.userData.ground, 1);
  const garden = new THREE.Group();
  garden.rotation.y = -Math.atan2(8, 12);
  addCourtyard(THREE, garden, mats, 6.8, 6.1, 0.22);
  piazza.add(garden);
  root.add(piazza);
  return root;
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

function buildHyattRegency(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'hyatt-regency-sha-tin';
  const { ring, tower, heightM } = HYATT_SHA_TIN;
  const [x, z] = surveyToScene(...ringCentroid(tower));
  const bottom = surveyRingGround(getGroundY, ring, 2).minY - 0.48;
  const podiumH = HYATT_DECK + 3.76;
  const towerH = heightM * SCALE;
  const cap = 1.86;
  const floors = 22;
  const pitch = (towerH - podiumH - cap) / floors;

  // The podium and guest tower run in opposite directions around the
  // site. Orient +Z outwards on both, including the two recessed joins.
  function faces(outline, winding, build) {
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const [u, v] = surveyToScene(a[0] + dx / 2, a[1] + dz / 2);
      const face = new THREE.Group();
      face.position.set(u, 0, v);
      face.rotation.y = Math.atan2(winding * dz, -winding * dx);
      g.add(face);
      build(face, Math.hypot(dx, dz) * SCALE, i);
    });
  }

  g.add(extrudeSurveyRing(THREE, HYATT_BASE, HYATT_SOFFIT - bottom, mats.hyattPodium, bottom));
  g.add(extrudeSurveyRing(THREE, ring, podiumH - HYATT_SOFFIT, mats.hyattPodium, HYATT_SOFFIT));
  faces(ring, -1, (face, span, i) => {
    if (span < 1.3) return;
    // The guest entrance is on the upper drive. The lower two levels
    // behind the retaining wall are only exposed on the station side.
    const end = i === 2 || i === 12;
    const frontage = i>=8 && i<=11;
    const y = HYATT_DECK;
    const width = span - (end ? 1.04 : .14);
    if (i>=12) {
      for (const level of end ? [3.34] : [1.07,3.34]) {
        box(THREE, face, width, end ? .54 : 1.15, .08, mats.hyattTeal, 0, level, .05, false);
      }
    }
    if (frontage) {
      box(THREE, face, width, 3.52, .09, mats.hyattTeal, 0, y+1.76, .05);
      const count = Math.ceil(width/1.4);
      for (let j=0;j<=count;j++) box(THREE, face, .043, 3.5, .08, mats.mcSilver,
        width*(j/count-.5), y+1.76, .108, false);
      box(THREE, face, width, .48, .12, mats.hyattCream, 0, y+2.77, .108, false);
    } else {
      for (const h of [1.09,2.75]) {
        box(THREE, face, width, end ? .5 : .92, .08, mats.hyattTeal, 0, y+h, .05, false);
      }
    }
    if (i === 9) {
      const entry = 5.47*SCALE;
      box(THREE,face,2.8,2.26,.16,mats.glassDeep,entry,y+1.2,.18);
      for (const u of [-1.4,0,1.4]) box(THREE,face,.075,2.26,.12,mats.mcSilver,entry+u,y+1.2,.28);
      box(THREE,face,2.91,.09,.2,mats.mcSilver,entry,y+2.34,.24);
      for (const u of [-.16,.16]) box(THREE,face,.055,.64,.09,mats.hyattStone,entry+u,y+1.02,.32);
    }
    box(THREE, face, span, 0.24, 0.2, mats.hyattBand, 0, podiumH - 0.12, 0.08);
  });

  // CUHK photo 136 and the pool-side view show mint end walls, a
  // continuous narrow window stack and bright projecting balcony edges.
  g.add(extrudeSurveyRing(THREE, tower, towerH - podiumH - cap, mats.hyattCream, podiumH));
  faces(tower, 1, (face, span, i) => {
    const end = i === 0 || i === 9;
    const joint = i === 5 || i === 14;
    const rooms = Math.max(1, Math.round(span / 1.95));
    const tall = towerH - podiumH - cap;
    for (let f = 0; f < floors; f++) {
      const y = podiumH + pitch * f;
      if (end) {
        box(THREE, face, span, 0.16, 0.22, mats.hyattTeal, 0, y + 0.09, 0.09, false);
        box(THREE, face, 0.92, pitch * 0.67, 0.12, mats.mcShadowGlass, 0, y + pitch * 0.52, 0.08, false);
        continue;
      }
      box(THREE, face, span - 0.05, pitch * 0.77, 0.08, joint ? mats.hyattTeal : mats.hyattGlass,
        0, y + pitch * 0.57, 0.055, false);
      box(THREE, face, span + 0.055, 0.23, 0.44, mats.hyattBand, 0, y + 0.115, 0.2);
      box(THREE, face, span, 0.05, 0.08, mats.mcSilver, 0, y + 0.65, 0.35, false);
    }
    if (end || joint) return;
    for (let j = 0; j < rooms; j++) {
      box(THREE, face, 0.19, tall, 0.2, mats.hyattCream, span * ((j + 0.5) / rooms - 0.5),
        podiumH + tall / 2, 0.11, false);
    }
    // Keep the existing parapet lettering on the north chord facing CYT.
    if (i === 1) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.35, 1.15), canvasSign(THREE, 'HYATT', {
        bg: '#d7efe8', color: '#14302c', font: 150,
      }));
      sign.position.set(0, towerH - 0.93, 0.04);
      face.add(sign);
    }
  });
  const roof = extrudeSurveyRing(THREE, tower, cap, mats.hyattCrown, towerH - cap);
  roof.userData.roof = true;
  g.add(roof);
  addHyattRoofPlant(THREE, g, mats, tower, towerH);
  g.add(hyattDrive(THREE));
  g.userData.anchor = [x, towerH + 2, z];
  return g;
}

// Lands Department aerial, zoom 19. Six fan housings follow the northern
// arc. The broad pale core steps down to a narrower southern spine.
// Positions and bearings follow the image. Plant heights are estimated.
function addHyattRoofPlant(THREE, parent, mats, tower, top) {
  const plant = new THREE.Group();
  plant.name = 'hyatt-roof-plant';
  plant.position.y = top + 0.04;
  parent.add(plant);

  // Offset each chord inwards to keep the mint rim an even width at
  // the two re-entrant corners where the tower arcs meet.
  const normals = tower.map(([e, s], i) => {
    const [x, z] = tower[(i + 1) % tower.length];
    const len = Math.hypot(x - e, z - s);
    return [(s - z) / len, (x - e) / len];
  });
  const deck = tower.map(([e, s], i) => {
    const [x, z] = normals[i], [u, v] = normals[(i + tower.length - 1) % tower.length];
    const t = 0.48 / (1 + x * u + z * v);
    return [e + (x + u) * t, s + (z + v) * t];
  });
  const rim = shapeFromSurveyRing(THREE, tower);
  rim.holes.push(shapeFromSurveyRing(THREE, deck));
  parent.add(extrudeShape(THREE, rim, 0.33, mats.hyattBand, top));
  parent.add(extrudeSurveyRing(THREE, deck, 0.04, mats.msGrey, top));

  const core = [
    [680.3, 2599.3], [684.3, 2596.4], [684.9, 2593.2], [691.3, 2588.2], [689.9, 2585],
    [692.7, 2583.8], [696.4, 2588.2], [702.2, 2599], [692.4, 2604.1], [686.6, 2606.9],
  ];
  plant.add(extrudeSurveyRing(THREE, core, 2.25 * SCALE, mats.hyattCream, 0));
  plant.add(extrudeSurveyRing(THREE, core, 0.16 * SCALE, mats.hyattPodium, 2.25 * SCALE));
  function mount(e, s, degrees) {
    const frame = new THREE.Group();
    const [x, z] = surveyToScene(e, s);
    frame.position.set(x, 0, z);
    frame.rotation.y = -degrees * Math.PI / 180;
    frame.scale.setScalar(SCALE);
    plant.add(frame);
    return frame;
  }
  const screen = mount(695.3, 2598.7, -25);
  box(THREE, screen, 10, 0.16, 5, mats.mcShadowGlass, 0, 2.49, 0, false);
  for (const z of [-1.25, 0, 1.25]) box(THREE, screen, 10, 0.06, 0.07, mats.mcSilver, 0, 2.6, z, false);
  for (const [e, s, degrees] of [
    [678, 2563.8, 43], [682, 2567, 44], [685.5, 2570.6, 45],
    [689.3, 2574.5, 48], [693, 2579.6, 53], [696.2, 2584.2, 55],
  ]) {
    const frame = mount(e, s, degrees);
    box(THREE, frame, 3.5, 1.4, 3.5, mats.hyattBand, 0, 0.7, 0, false);
    cyl(THREE, frame, 1.33, 1.33, 0.14, mats.mcLouvre, 0, 1.47, 0, 16, false);
    cyl(THREE, frame, 0.34, 0.34, 0.12, mats.mcSilver, 0, 1.6, 0, 8, false);
    for (const z of [-0.58, 0.58]) box(THREE, frame, 2.5, 0.06, 0.1, mats.mcSilver, 0, 1.57, z, false);
  }
  // East, south, clockwise degrees, length, width and number of grilles.
  for (const [e, s, degrees, length, width, vents] of [
    [676.5, 2576.7, 43, 15, 5, 4], [682.6, 2572.6, 43, 14.8, 1.8, 3],
    [686.3, 2585.4, 51, 5.8, 4.8, 2], [680.5, 2594.5, 49, 5, 4, 2],
    [702.4, 2594, 61, 8, 3.5, 2], [697, 2617.2, 70, 19.8, 5.3, 0],
    [700.9, 2607, -24, 3.8, 3.8, 1], [706.3, 2623, 75, 21, 2.8, 6],
    [692, 2620, 70, 19, 2.3, 5], [701, 2633.4, -16, 6.2, 6.5, 0],
    [696.2, 2636.9, -16, 4.4, 2.8, 0],
  ]) {
    const frame = mount(e, s, degrees);
    const h = vents ? 0.92 : 1.85;
    box(THREE, frame, length, h, width, vents ? mats.mcSilver : mats.hyattBand, 0, h / 2, 0, false);
    for (let i = 0; i < vents; i++) {
      box(THREE, frame, length / vents - 0.3, 0.14, width - 0.38, mats.mcLouvre,
        length * ((i + 0.5) / vents - 0.5), h + 0.07, 0, false);
    }
  }
}

// Curtain walls on the exposed edges only. The towers share a continuous
// lower glass line, with a recessed dark slot between the upper floors.
function addClinicalFace(THREE, parent, mats, wing, edge, ribbon, notch) {
  const { ring, h, link } = wing;
  const [x, z] = surveyToScene(...ring[edge]);
  const [u, v] = surveyToScene(...ring[(edge + 1) % ring.length]);
  const width = Math.hypot(u - x, v - z);
  const face = new THREE.Group();
  face.position.set((x + u) / 2, 0, (z + v) / 2);
  face.rotation.y = Math.atan2(v - z, x - u);
  parent.add(face);
  const top = h - (link ? 0.52 : 1.83);
  const count = Math.ceil(width / (link ? 1.39 : 0.91));
  const floor = 2.02;
  for (let y = floor; y < top; y += floor) {
    box(THREE, face, width, link ? 0.26 : 0.105, 0.08,
      link ? mats.mcSilver : mats.mcSpandrel, 0, y, 0.045, false);
  }
  if (!link) {
    box(THREE, face, width, h - top, 0.06, mats.mcLouvre, 0, (top + h) / 2, 0.035, false);
    for (let i = 1; i <= 6; i++) {
      box(THREE, face, width, 0.04, 0.04, mats.mcSpandrel, 0, h - i * 0.26, 0.079, false);
    }
  }
  for (let j = 0; j <= count; j++) {
    const cx = width * (j / count - 0.5);
    const fin = !link && j % 2 === 0;
    box(THREE, face, fin ? 0.085 : 0.052, top - 0.18, fin ? 0.3 : 0.14,
      fin ? mats.mcFin : mats.mcSpandrel, cx, (top + 0.18) / 2, 0.08, false);
  }
  if (ribbon) {
    box(THREE, face, width, 1.22, 0.11, mats.mcLouvre, 0, 10.05, 0.26, false);
    box(THREE, face, width, 0.13, 0.42, mats.mcSilver, 0, 9.4, 0.19, false);
  }
  if (notch) {
    box(THREE, face, width * 0.56, 1.21, 0.11, mats.mcLouvre, width * 0.22, 15.7, 0.26, false);
    box(THREE, face, width * 0.56, 0.12, 0.42, mats.mcSilver, width * 0.22, 15.04, 0.19, false);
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

// Lands Department orthophoto, zoom 19. Metres from the NW roof corner
// along its north edge. The casing heights and grille divisions are estimates.
function addMedicalRoofPlant(THREE, parent, mats, [north, east, west]) {
  const [x0, z0] = surveyToScene(...north.ring[0]);
  const [x1, z1] = surveyToScene(...north.ring[1]);
  const parts = [];
  function bank(wing, kind, x, z, width, depth, yaw = 0) {
    const roof = (wing.h + 0.28) / SCALE;
    const add = (w, h, d, base, mat, offset = 0) => {
      parts.push([w, h, d, x + offset * Math.cos(yaw), roof + base + h / 2,
        z - offset * Math.sin(yaw), yaw, mat.color]);
    };
    if (kind === 'housing') {
      add(width - 0.2, 1.45, depth - 0.2, 0, mats.mcSilver);
      add(width - 0.18, 0.4, depth - 0.18, 1.45, mats.mcSpandrel);
      add(width, 0.16, depth, 1.85, mats.mcWhite);
    } else if (kind === 'panels') {
      add(width, 0.32, depth, 0, mats.mcSilver);
      add(width - 0.2, 0.12, depth - 0.2, 0.32, mats.mcShadowGlass);
      add(width - 0.2, 0.03, 0.08, 0.44, mats.mcFin);
      for (let i = -2; i <= 2; i++) {
        add(0.08, 0.04, depth, 0.44, mats.mcFin, width * i / 6);
      }
    } else {
      add(width, 0.85, depth, 0, mats.mcFin);
      const n = Math.max(1, Math.round(width / 3));
      for (let i = 0; i < n; i++) {
        add(width / n - 0.3, 0.12, depth - 0.48, 0.85, mats.mcGrey, width * ((i + 0.5) / n - 0.5));
      }
    }
  }

  const sideways = Math.PI / 2;
  for (const x of [8, 23, 38]) bank(north, 'vents', x, 3.5, 13, 3.6);
  bank(north, 'vents', 51, 3.5, 8, 3.6);
  bank(north, 'vents', 4.2, 16.8, 20, 4.8, sideways);
  for (const z of [11, 15]) bank(north, 'vents', 16, z, 13, 2.8);
  bank(north, 'housing', 17, 23, 10, 7);
  bank(north, 'vents', 37, 9.6, 23, 3);
  bank(north, 'housing', 26, 19.2, 14, 1.5, sideways);
  for (let i = 0; i < 9; i++) bank(west, 'vents', 15, 31.8 + 3.8 * i, 13, 2.5);
  bank(west, 'vents', 4.2, 44.5, 26, 4.8, sideways);
  bank(west, 'vents', 39, 55, 26, 3);
  bank(west, 'housing', 41, 62, 30, 5);
  bank(west, 'housing', 25.5, 40, 20, 1.5, sideways);

  // The two blue arrays sit oblique to the tower. Leave a 9 m clear
  // radius around the existing pad and keep the recessed lantern open.
  bank(east, 'panels', 106, 6, 14, 6, Math.PI / 15);
  bank(east, 'vents', 93, 6, 7, 3);
  bank(east, 'housing', 85, 2.5, 14, 1.6);
  bank(east, 'housing', 100, 20, 8, 4, sideways);
  for (let i = 0; i < 5; i++) bank(east, 'panels', 106, 46.5 + i * 3.75, 14, 3, Math.PI * 8 / 180);
  for (let i = 0; i < 3; i++) bank(east, 'vents', 108, 15 + i * 3.7, 10, 2.8);
  bank(east, 'housing', 113.6, 34, 12, 1.4, sideways);
  for (let i = 0; i < 4; i++) bank(east, 'vents', 85 + i * 3.3, 61.5, 6, 2.5, sideways);
  bank(east, 'housing', 92, 37, 29, 1.6, sideways);

  const plant = new THREE.InstancedMesh(new THREE.BoxGeometry(), mats.mcWhite, parts.length);
  plant.name = 'medical-roof-plant';
  plant.position.set(x0, 0, z0);
  plant.rotation.y = Math.atan2(z0 - z1, x1 - x0);
  plant.scale.setScalar(SCALE);
  const matrix = new THREE.Matrix4();
  const size = new THREE.Vector3();
  parts.forEach(([w, h, d, x, y, z, yaw, color], i) => {
    plant.setMatrixAt(i, matrix.makeRotationY(yaw).scale(size.set(w, h, d)).setPosition(x, y, z));
    plant.setColorAt(i, color);
  });
  addMesh(parent, plant, false);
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

// One-storey podium below the elevated service loop. Both the
// approach ramp and the hospital use the same finished deck level.
export function medicalPodiumY(getGroundY) {
  return footprintY(getGroundY, CUHK_MEDICAL_CENTRE.east, CUHK_MEDICAL_CENTRE.south, 152, 122) + 2.35;
}

function buildCuhkMedicalCentre(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'cuhk-medical-centre';
  const ring = CUHK_MEDICAL_CENTRE.ring;
  const east = CUHK_MEDICAL_CENTRE.east;
  const south = CUHK_MEDICAL_CENTRE.south;
  const [x, z] = surveyToScene(east, south);
  const y = medicalPodiumY(getGroundY);
  g.position.set(0, y, 0);
  const ground = footprintRange(getGroundY, east, south, 164, 138);
  const towerH = CUHK_MEDICAL_CENTRE.heightM * SCALE;
  const shell = harbourSite('cuhk-medical-centre', 'medical-centre').roofSurvey;
  const [nw, sw, se, ne] = shell;
  const split = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const north = split(nw, ne, 0.5);
  const west = split(nw, sw, 0.45);
  const centre = split(sw, se, 0.53);
  const southWall = split(sw, se, 0.64);
  const court = [north, [742.2, 2392.4], [698.8, 2394.6]];
  const depth = Math.max(2.6, y - ground.minY + 0.4);
  // The deck cantilevers over the station-side pavement at the bend.
  // Set the lower wall back while keeping the full surveyed deck perimeter.
  const footing = [[632.6, 2427.1], ...ring.slice(1, -2), [635.9, 2432.1]];
  const slab = 0.42;
  const base = extrudeSurveyRing(THREE, ring, slab, mats.mcPodium, -slab);
  base.name = 'medical-podium';
  g.add(base);
  const wall = extrudeSurveyRing(THREE, footing, depth - slab, mats.mcPodium, -depth);
  wall.name = 'medical-podium-wall';
  g.add(wall);
  // The opening between the three clinical wings is a planted podium terrace.
  g.add(extrudeSurveyRing(THREE, insetSurveyRing(court, 0.96), 0.12, mats.mcCoping, 0.08));
  g.add(extrudeSurveyRing(THREE, insetSurveyRing(court, 0.82), 0.13, mats.mcGarden, 0.2));
  g.add(extrudeSurveyRing(THREE, insetSurveyRing(court, 0.52), 0.1, mats.mcCoping, 0.33));
  g.add(extrudeSurveyRing(THREE, insetSurveyRing(court, 0.43), 0.14, mats.mcSkylight, 0.43));

  // The survey is the outer roof envelope. Divide it at the shared
  // walls of the four stepped wings around the planted court.
  const wingH = towerH - 2.35 - 2.6;
  // The 2024–25 southern views show two nearly level glazed towers
  // separated by a narrow recessed link. Keep the shared arrival deck
  // and the four outer survey corners. The split is estimated from photos.
  const linkWest = split(centre, court[2], 0.08);
  const linkEast = split(southWall, court[1], 0.08);
  const wings = [
    { ring: [nw, north, court[2], west], h: wingH, exposed: [0, 1, 3] },
    { ring: [north, ne, se, southWall, court[1]], h: wingH * 0.985, exposed: [0, 1, 2, 4], front: 2 },
    { ring: [west, court[2], centre, sw], h: wingH, exposed: [2, 3], front: 2 },
    { ring: [court[2], court[1], linkEast, linkWest], h: wingH * 0.89, exposed: [0, 2], link: true },
  ];
  for (const wing of wings) {
    const topY = wing.h;
    g.add(extrudeSurveyRing(THREE, wing.ring, topY, wing.link ? mats.mcShadowGlass : mats.mcGlass, 0));
    for (const edge of wing.exposed) {
      addClinicalFace(THREE, g, mats, wing, edge, wing.front === edge, wing === wings[1] && edge === 2);
    }
    const roof = extrudeSurveyRing(THREE, wing.ring, 0.28, mats.mcCrown, topY);
    roof.userData.roof = true;
    g.add(roof);
    addMedicalRoofCoping(THREE, g, mats, wing.ring, topY + 0.28);
  }
  addMedicalRoofPlant(THREE, g, mats, wings);

  const [southX, southZ] = surveyToScene(719, 2454.1);
  const lobby = box(THREE, g, 20, 1.62, 0.18, mats.mcGlassDeep, southX, -1.1, southZ, false);
  lobby.rotation.y = -Math.atan2(13.43, 55.1);

  const leftSign = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 1.35), canvasSign(THREE, 'Jockey Club Clinical Tower', {
    bg: '#1c2730', color: '#f4f7f8', font: 64, width: 1400, height: 180,
  }));
  mountMedicalFasciaSign(THREE, g, mats, wings[2], 2, wings[2].h, leftSign);
  const rightSign = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 1.3), canvasSign(THREE, 'Li Ka Shing Medical Tower', {
    bg: '#1c2730', color: '#f4f7f8', font: 62, width: 1400, height: 180,
  }));
  mountMedicalFasciaSign(THREE, g, mats, wings[1], 2, wings[1].h, rightSign);

  const [padX, padZ] = surveyToScene(746.5, 2415);
  const heliRoofY = wings[1].h + 0.28;
  const plantRoofY = wings[3].h + 0.28;
  // Framed atrium lantern and planted strips follow the lower central wing.
  const lantern = new THREE.Group();
  const [atriumX, atriumZ] = surveyToScene(713.5, 2411);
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
  root.add(buildShawHallForecourt(THREE, mats, getGroundY));
  root.add(buildShawAnnex(THREE, mats, getGroundY));
  root.add(buildWuYeeSun(THREE, mats, getGroundY));
  root.add(buildLeeWooSing(THREE, mats, getGroundY));
  root.add(buildCwChu(THREE, mats, getGroundY));
  root.add(buildMorningside(THREE, mats, getGroundY));
  root.add(buildShHo(THREE, mats, getGroundY));
  root.add(buildEstatesAnnex(THREE, mats, getGroundY));
  root.add(buildPostgraduateAndIHouse(THREE, mats, getGroundY));
  root.add(buildHyattRegency(THREE, mats, getGroundY));
  root.add(buildCuhkMedicalCentre(THREE, mats, getGroundY));

  addCanopyGrove(THREE, root, mats, getGroundY, [
    [-210, 1488, 1.2, true], [-160, 1470, 1.05, false], [-140, 1408, 1.15, true],
    [-70, 1468, 1.1, false], [7, 1394, 1.2, true], [-50, 1380, 0.95, false],
    [640, 1828, 1.05, false], [499, 1895, 1.2, true],
    [530, 1818, 1.0, false], [544, 1824, 1.1, true],
    [170, 1088, 1.1, true], [230, 1120, 1.0, false], [160, 980, 1.15, true],
    [200, 1048, 1.05, false], [-30, 1240, 1.1, true], [70, 1220, 1.0, false],
    [760, 1620, 1.15, true], [800, 1688, 1.05, false],
    [260, 1646, 0.95, false], [298, 1654, 1.05, true], [243.2, 1678.4, 0.9, false],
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
