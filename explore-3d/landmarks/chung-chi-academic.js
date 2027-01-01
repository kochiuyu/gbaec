/**
 * Photo-accurate cartoon-3D landmarks for CUHK Chung Chi College.
 * Standalone Three.js ES module. Scene frame matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 * Survey coordinates are LAE/Explorer east-south metres.
 *
 * Architecture follows CUHK / Wikimedia photographs: Lake Ad Excellentiam
 * jade water, Lions Pavilion glazed roof, Crooked and Arched bridges,
 * Chung Chi Chapel stone gable and glazed cross, Ho Tim, Esther Lee, Pommerenke,
 * Sino Building, Elisabeth Luce Moore Library, Theology and Administration.
 */
import { addSurveySkirt, seatSurveyMass, harbourSite, buildHillsideHall, roofFrame, box } from './survey-building.js';
import { buildChapel } from './chapel.js';
import { buildLadyShaw } from './lady-shaw.js?lsb=4';

import { addChungChiNeighbours, CHUNG_CHI_NEIGHBOURS } from './chung-chi-neighbours.js';
import { engineeringGuards } from './engineering-walk.js';
import { ENGINEERING_LANDING } from '../bridge-levels.js';

const SCALE = 0.55;
const ANCHOR_EAST = 636;
const ANCHOR_SOUTH = 2529;
const CYT_SCENE_Z = 50;
const DATUM_M = 12;
const FLATTEN = { east: [575, 790], south: [2388, 2720] };

export const CHUNG_CHI_ACADEMIC_FRAME = {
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
  return [east0, south0, east1, south1];
}

function sceneBoxFromSurvey(box) {
  const [e0, s0, e1, s1] = box;
  const a = surveyToScene(e0, s0);
  const b = surveyToScene(e1, s1);
  return {
    minX: Math.min(a[0], b[0]),
    maxX: Math.max(a[0], b[0]),
    minZ: Math.min(a[1], b[1]),
    maxZ: Math.max(a[1], b[1]),
  };
}

function exclusion(id, name, surveyBox, ring) {
  return {
    id,
    name,
    surveyBox,
    ring: ring || [
      [surveyBox[0], surveyBox[1]],
      [surveyBox[2], surveyBox[1]],
      [surveyBox[2], surveyBox[3]],
      [surveyBox[0], surveyBox[3]],
    ],
    scene: sceneBoxFromSurvey(surveyBox),
    sceneBox: sceneBoxFromSurvey(surveyBox),
  };
}

const POM = harbourSite('pommerenke-student-centre', 'pommerenke-student-centre', [119, 364], [429, 2011]);
// Campus rings 120–122 complete the three lower Pommerenke wings.
// Reuse the corner of the taller harbour section and split the shared
// diagonal at the north wing's existing return so party walls coincide.
const POM_WINGS = [
  {
    id: 'pommerenke-middle', name: 'Pommerenke middle wing', buildingIds: [120],
    roofSurvey: [[444, 1986], [429, 2000], POM.roofSurvey[0], [463, 2012], [450, 2000], [456, 1998]],
    party: [0, 1, 2, 3, 4, 5], front: 5,
  },
  {
    id: 'pommerenke-east', name: 'Pommerenke east wing', buildingIds: [121],
    roofSurvey: [
      [450, 2000], [463, 2012], POM.roofSurvey[0], [447, 2028], [451, 2031],
      [471, 2021], [468, 2018], [474, 2012], [458, 1996], [456, 1998],
    ],
    party: [0, 1, 2, 8, 9], front: 4,
  },
  {
    id: 'pommerenke-north', name: 'Pommerenke north wing', buildingIds: [122],
    roofSurvey: [[473, 1987], [458, 1972], [444, 1986], [456, 1998], [458, 1996], [461, 1999]],
    party: [2, 3], front: 0,
  },
].map((wing) => ({ ...wing, h: 25.2, floors: 7 }));

const ESTHER = harbourSite('esther-lee-block', 'esther-lee', [115, 729], [405, 2347]);
// South of Tai Po Road, the composite residential record 722
// encloses all eight lower houses. Keep their individual setbacks
// and roof heights instead of extruding the entire terrace twice.
const SOUTH_HOUSES = [
  [717, 7.5, [[209, 2293], [206, 2293], [198, 2298], [203, 2308], [214, 2302]]],
  [718, 7.5, [[207, 2316], [218, 2310], [214, 2304], [203, 2310]]],
  [719, 7.5, [[222, 2318], [219, 2312], [207, 2318], [211, 2324]]],
  [720, 7.1, [[215, 2329], [216, 2331], [226, 2326], [223, 2320], [211, 2326], [213, 2330]]],
  [721, 7.4, [[219, 2337], [220, 2339], [230, 2334], [227, 2328], [215, 2334]]],
  [723, 7.4, [[235, 2342], [231, 2335], [219, 2342], [224, 2347]]],
  [724, 7.4, [[242, 2352], [237, 2343], [224, 2349], [229, 2358]]],
  [725, 7.4, [[247, 2363], [242, 2353], [230, 2360], [235, 2369]]],
].map(([index, h, roofSurvey], i) => ({
  id: 'south-house-' + (i + 16),
  name: 'House ' + (i + 16),
  buildingIds: [index, 722],
  h,
  roofSurvey,
}));

const WEN = harbourSite('wen-lin-tang', 'wen-lin-tang', [116, 726]);
const KUNKLE = harbourSite('kunkle-student-centre', 'kunkle-student-centre', [225, 401], [430, 1976]);
const MOORE = harbourSite('elm-library', 'moore', [191, 685], [422, 2072]);
const ACADEMIC_ONE = harbourSite('academic-building-1', 'academic-building-no-1', [198, 313], [290, 1970]);
const THEOLOGY = harbourSite('theology-building', 'theology-building', [61, 129, 675, 676], [209, 1959]);
const HO_SIN_HANG = harbourSite('ho-sin-hang-engineering', 'ho-sin-hang', [178, 711], [290, 1909]);
const MONG_ENGINEERING = harbourSite('william-mong-engineering', 'mong-engineering', [181, 712], [351, 1895]);
const LADY_SHAW = {
  ...harbourSite('lady-shaw-building', 'lady-shaw-building', [0, 270]),
  // Harbour Dispatch H24, survey 257987. The campus outlines omit this court.
  courts: [[[229, 1817], [229, 1795], [265, 1795], [265, 1817]]],
};
const LEUNG_KAU_KUI = harbourSite('leung-kau-kui-building', 'leung-kau-kui-building', [5, 308], [-174, 1711]);
const SINO = harbourSite('sino-building', 'sino-building', [69, 229, 344], [271, 2174]);
const CHEN = harbourSite('chen-kou-bun', 'chen-kou-bun-building', [228, 345], [291, 2209]);
const WONG = harbourSite('wong-foo-yuan', 'wong-foo-yuan', [343], [307, 2240]);
const LI = harbourSite('li-wai-chun', 'li-wai-chun-building', [227], [292, 2265]);
// Campus records 226 and 677 trace the same elevated hall. Cut back the
// three small party-wall overlaps at Li Wai Chun, Sino and Chen Kou Bun.
const LI_KOON_CHUN = {
  id: 'li-koon-chun-hall', name: 'Li Koon Chun Hall', buildingIds: [226, 677], h: 10.8,
  roofSurvey: [
    [253, 2199], [255.105263, 2202.947368], [261.35443, 2213.791512], [278, 2204],
    [275.090909, 2200], [275, 2200], [272, 2196], [270, 2193], [270, 2189],
  ],
  // Only the uphill wing occupies the ground floor. The drive passes
  // below the hall on the other side (OSM way 135098351, min_level 1).
  base: [[254.4, 2199.4], [262, 2212.3], [267.9, 2208.8], [260.3, 2195.9]],
};
const HO_TIM = harbourSite('ho-tim-building', 'ho-tim-building', [193, 681], [346, 2209]);
const ORCHID = harbourSite('orchid-lodge', 'orchid-lodge', [65]);
const ADMIN = harbourSite('chung-chi-admin', 'chung-chi-college-administration-building', [165, 728], [375, 2281]);
const HUI = harbourSite('hui-yeung-shing-building', 'hui-yeung-shing', [197, 727], [333, 2262]);

function surveyedExclusion(site) {
  const xs = site.roofSurvey.map(([e]) => e);
  const zs = site.roofSurvey.map(([, s]) => s);
  const bounds = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
  return {
    ...exclusion(site.id, site.name, bounds, site.roofSurvey),
    buildingIds: site.buildingIds, replacesRoadMask: true,
  };
}

const RINGS = {
  mongPodium: [
    [368, 1867], [407, 1877], [410, 1884], [408, 1874], [371, 1880], [368, 1875],
  ],
  leeHysan: [
    [404, 2313], [401, 2314], [401, 2316], [405, 2318], [404, 2321], [392, 2315],
    [386, 2314], [379, 2318], [400, 2359], [410, 2375], [408, 2376], [428, 2413],
    [431, 2414], [431, 2408], [435, 2414], [432, 2417], [428, 2418], [431, 2424],
    [436, 2425], [441, 2433], [450, 2428], [436, 2404], [442, 2401], [436, 2391],
    [439, 2385], [443, 2375], [442, 2351], [438, 2340], [436, 2340], [433, 2334],
    [431, 2333], [429, 2335], [431, 2339], [425, 2329], [417, 2321],
  ],
};

/**
 * Generic OSM / survey extrusions the main map should hide so these hero
 * models stay unique. Each item exposes surveyBox
 * [eastMin, southMin, eastMax, southMax] and the matching scene AABB.
 */
// Survey 133 includes the connecting podium beneath Esther Lee.
// Fit three lower levels beneath the teaching block.
const CONCERT = {
  id: 'lee-hysan-concert-hall', name: 'Lee Hysan Concert Hall',
  buildingIds: [133, 738], roofSurvey: RINGS.leeHysan, baseM: 34.8, h: 12, floors: 3,
};

export const CHUNG_CHI_ACADEMIC_EXCLUSIONS = [
  surveyedExclusion(HO_SIN_HANG),
  // Clear the roadside canopy trees from the west entrance steps without
  // extending the ring onto Chung Chi Road.
  exclusion('ho-sin-hang-west-entrance', 'Ho Sin-Hang west entrance',
    ringBox(259.15, 1922.38, 269.8, 1931.68),
    [[269.8, 1930.74], [269.0, 1922.38], [259.15, 1923.31], [259.95, 1931.68]]),
  surveyedExclusion(MONG_ENGINEERING),
  exclusion('mong-engineering-podium', 'Mong Engineering podium', ringBox(366, 1865, 412, 1892), RINGS.mongPodium),
  surveyedExclusion(ESTHER),
  { ...surveyedExclusion(CONCERT), blocksWalks: true },
  surveyedExclusion(POM),
  ...POM_WINGS.map((wing) => ({ ...surveyedExclusion(wing), blocksWalks: true })),
  surveyedExclusion(MOORE),
  surveyedExclusion(KUNKLE),
  surveyedExclusion(SINO),
  surveyedExclusion(CHEN),
  surveyedExclusion(WONG),
  surveyedExclusion(HO_TIM),
  surveyedExclusion(ORCHID),
  surveyedExclusion(HUI),
  surveyedExclusion(LI),
  { ...surveyedExclusion(LI_KOON_CHUN), roadRing: LI_KOON_CHUN.base, blocksWalks: true },
  surveyedExclusion(LADY_SHAW),
  surveyedExclusion(ACADEMIC_ONE),
  surveyedExclusion(LEUNG_KAU_KUI),
  surveyedExclusion(ADMIN),
  surveyedExclusion(WEN),
  ...SOUTH_HOUSES.map((site) => ({ ...surveyedExclusion(site), blocksWalks: true })),
  surveyedExclusion(THEOLOGY),
  // Keep both edges of the slight bend at Fong Yun Wah. The straight
  // campus chord also masks the higher path beside its short approach.
  ...CHUNG_CHI_NEIGHBOURS.map(site => ({
    ...surveyedExclusion(site), replacesRoadMask: site.id !== 'fong-yun-wah-hall',
  })),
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
export const CHUNG_CHI_ACADEMIC_LABELS = [
  labelAt('ho-sin-hang', 'Ho Sin-Hang Engineering', 294.7, 1904.7, 62, { band: 'mid', priority: 1 }),
  labelAt('mong-engineering', 'Mong Engineering Building', 347.0, 1889.4, 60, { band: 'mid', priority: 2 }),
  labelAt('esther-lee', 'Esther Lee Building', 417.3, 2365.6, 22, { band: 'mid', priority: 3 }),
  labelAt('pommerenke', 'Pommerenke Student Centre', 449.8, 2002.6, 28, { band: 'mid', priority: 4 }),
  labelAt('sino', 'Sino Building', 278.9, 2172.6, 34, { band: 'mid', priority: 6 }),
  labelAt('hui-yeung-shing', 'Hui Yeung Shing Building', 340.9, 2269.5, 38, { band: 'mid', priority: 7 }),
  labelAt('ho-tim', 'Ho Tim Building', 350, 2208, 30, { band: 'mid', priority: 8 }),
  labelAt('elm-library', 'Elisabeth Luce Moore Library', 438.5, 2065.0, 20, { band: 'mid', priority: 9 }),
  labelAt('lady-shaw', 'Lady Shaw Building', 248.2, 1803.9, 12, { band: 'mid', priority: 16 }),
  labelAt('chung-chi-admin', 'Chung Chi College Administration', 376.09, 2292.97, 22, { band: 'mid', priority: 11 }),
  labelAt('wen-lin-tang', 'Wen Lin Tang', 336.18, 2426.19, 14, { band: 'mid', priority: 12 }),
  labelAt('theology', 'Theology Building', 194.23, 1976.99, 24, { band: 'mid', priority: 13 }),
  labelAt('leung-kau-kui', 'Leung Kau Kui Building', -170.91, 1682.56, 28, { band: 'mid', priority: 14 }),
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function makeTerrainSampler(terrain, datum = DATUM_M, flatten = FLATTEN) {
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

function resolveGroundY(helpers) {
  const data = helpers.campusData || helpers.data || helpers.campus || null;
  const terrain = helpers.terrain || (data && data.terrain) || null;
  const datum = (data && data.hero && data.hero.datumElevM) || helpers.datumElevM || DATUM_M;
  const flatten = (data && data.hero && data.hero.flatten) || helpers.flatten || FLATTEN;
  const sampler = helpers.sampler || makeTerrainSampler(terrain, datum, flatten);
  return function getGroundY(x, z) {
    if (typeof helpers.getGroundY === 'function') {
      const y = helpers.getGroundY(x, z);
      if (Number.isFinite(y)) return y;
    }
    if (sampler) {
      const [east, south] = sceneToSurvey(x, z);
      return sampler.sceneHeight(east, south);
    }
    return 12;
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
    metalness: 0.24,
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

function cyl(THREE, parent, rTop, rBot, h, material, x, y, z, segs = 12, cast = true) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), material);
  mesh.position.set(x, y, z);
  return addMesh(parent, mesh, cast);
}

function makePalette(THREE) {
  return {
    cream: mat(THREE, 0xe6e0d4, { roughness: 0.74 }),
    sand: mat(THREE, 0xd9cfc0, { roughness: 0.76 }),
    stoneDark: mat(THREE, 0x8f8679),
    coping: mat(THREE, 0xe9e3d7),
    stone: mat(THREE, 0xcfc6b4, { roughness: 0.8 }),
    warm: mat(THREE, 0xe4d3bc, { roughness: 0.72 }),
    sandstone: mat(THREE, 0xd8c2a0, { roughness: 0.78 }),
    terracotta: mat(THREE, 0xc47a52, { roughness: 0.7 }),
    brick: mat(THREE, 0xb56a4a, { roughness: 0.74 }),
    brickDeep: mat(THREE, 0x9a5640, { roughness: 0.76 }),
    trim: mat(THREE, 0xcfc6b8, { roughness: 0.7 }),
    roof: mat(THREE, 0xb7b0a4, { roughness: 0.82 }),
    slate: mat(THREE, 0x5c656c, { roughness: 0.62 }),
    glass: glass(THREE, 0x7aa8b8, 0.8),
    glassDeep: glass(THREE, 0x4e7384, 0.86),
    glassLite: glass(THREE, 0x9ec4d0, 0.64),
    mullion: mat(THREE, 0xe8e4dc, { roughness: 0.42, metalness: 0.12 }),
    pave: mat(THREE, 0xd8cbb4, { roughness: 0.9 }),
    paveLite: mat(THREE, 0xe6d7be, { roughness: 0.88 }),
    step: mat(THREE, 0xcbb89a, { roughness: 0.86 }),
    lawn: mat(THREE, 0x7d955c, { roughness: 0.92 }),
    leaf: mat(THREE, 0x6f9a58, { roughness: 0.86 }),
    leafDark: mat(THREE, 0x5d8a4c, { roughness: 0.86 }),
    bark: mat(THREE, 0x6b4a2e, { roughness: 0.9 }),
    concrete: mat(THREE, 0xc9c3b6, { roughness: 0.8 }),
    metal: mat(THREE, 0xc5ccd2, { roughness: 0.38, metalness: 0.28 }),
    canopy: mat(THREE, 0xe8dcc4, { roughness: 0.55 }),
    tileWhite: mat(THREE, 0xe8eaee, { roughness: 0.62 }),
    tileGrey: mat(THREE, 0xb7bdc4, { roughness: 0.7 }),
    tileBlue: mat(THREE, 0x7f97a8, { roughness: 0.58 }),
    maroon: mat(THREE, 0x7a3038, { roughness: 0.62 }),
    roseTile: mat(THREE, 0xa9464d),
    oxide: mat(THREE, 0x8c373a),
    greenRail: mat(THREE, 0x33756d),
    pinkBand: mat(THREE, 0xc9898a, { roughness: 0.66 }),
    salmon: mat(THREE, 0xd7a08c, { roughness: 0.7 }),
    stoneRubble: mat(THREE, 0x8d8680, { roughness: 0.88 }),
    libraryGrey: mat(THREE, 0xd2bea6, { roughness: 0.78 }),
    ribGrey: mat(THREE, 0xceb99f, { roughness: 0.82 }),
    hostelPink: mat(THREE, 0xc98978, { roughness: 0.72 }),
    railBlue: mat(THREE, 0x4f8fbf, { roughness: 0.4, metalness: 0.18 }),
    glassDark: glass(THREE, 0x2c4450, 0.88),
    lkkPale: mat(THREE, 0xd6ddda, { roughness: 0.7 }),
    lkkGreen: mat(THREE, 0x407463, { roughness: 0.62 }),
    jade: new THREE.MeshStandardMaterial({
      color: 0x1f7a72,
      roughness: 0.16,
      metalness: 0.18,
      emissive: 0x145850,
      emissiveIntensity: 0.28,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    jadeDeep: new THREE.MeshStandardMaterial({
      color: 0x17645e,
      roughness: 0.2,
      metalness: 0.14,
      emissive: 0x0e3e3a,
      emissiveIntensity: 0.18,
    }),
    shoreStone: mat(THREE, 0xb7b1a4, { roughness: 0.86 }),
    shoreLite: mat(THREE, 0xd4cfc4, { roughness: 0.82 }),
    vermilion: mat(THREE, 0xb4332c, { roughness: 0.48 }),
    glaze: mat(THREE, 0x2f8a52, { roughness: 0.38, metalness: 0.12, emissive: 0x163d24, emissiveIntensity: 0.1 }),
    glazeDeep: mat(THREE, 0x246b40, { roughness: 0.44 }),
    cobble: mat(THREE, 0x8f877c, { roughness: 0.9 }),
    willow: mat(THREE, 0x3d6a38, { roughness: 0.88 }),
    willowLite: mat(THREE, 0x5a8a4a, { roughness: 0.86 }),
    banyan: mat(THREE, 0x4a7340, { roughness: 0.86 }),
    hedge: mat(THREE, 0x4d7a3c, { roughness: 0.9 }),
    mosaicBlue: mat(THREE, 0x6d8eaa, { roughness: 0.52 }),
    finCream: mat(THREE, 0xddd4c4, { roughness: 0.7 }),
    ccaWall: mat(THREE, 0xe6e8ea, { roughness: 0.56 }),
    ccaTeal: mat(THREE, 0x3b7a72, { roughness: 0.46, metalness: 0.1 }),
    ccaSlate: mat(THREE, 0x7d93a3, { roughness: 0.52 }),
    ccaRecess: mat(THREE, 0x4a5560, { roughness: 0.78 }),
    brickWalk: mat(THREE, 0xb45a45, { roughness: 0.82 }),
    brickCurb: mat(THREE, 0xc47a62, { roughness: 0.8 }),
    gold: mat(THREE, 0xd4a017, { roughness: 0.32, metalness: 0.62 }),
    crapeBloom: mat(THREE, 0xc45b86, { roughness: 0.78 }),
    crapeLeaf: mat(THREE, 0x5f8a48, { roughness: 0.86 }),
    roadPaint: mat(THREE, 0xf4f6f7, { roughness: 0.42, extra: { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 } }),
  };
}

function addTree(THREE, parent, mats, x, y, z, scale = 1) {
  cyl(THREE, parent, 0.1 * scale, 0.16 * scale, 1.35 * scale, mats.bark, x, y + 0.68 * scale, z, 6);
  const leaf = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.05 * scale, 0),
    scale > 1.05 ? mats.leafDark : mats.leaf,
  );
  leaf.position.set(x, y + 1.72 * scale, z);
  leaf.scale.set(1, 0.86, 1);
  addMesh(parent, leaf, true);
}

function addCrapeMyrtle(THREE, parent, mats, x, y, z, scale = 1) {
  cyl(THREE, parent, 0.05 * scale, 0.08 * scale, 1.15 * scale, mats.bark, x, y + 0.58 * scale, z, 6);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.62 * scale, 7, 5), mats.crapeLeaf);
  crown.position.set(x, y + 1.42 * scale, z);
  crown.scale.set(1.05, 0.78, 1.05);
  addMesh(parent, crown, true);
  const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.34 * scale, 6, 5), mats.crapeBloom);
  bloom.position.set(x + 0.08 * scale, y + 1.58 * scale, z - 0.04 * scale);
  addMesh(parent, bloom, false);
}

function addShrub(THREE, parent, mats, x, y, z, scale = 1) {
  const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38 * scale, 0), mats.hedge);
  bush.position.set(x, y + 0.28 * scale, z);
  bush.scale.set(1.15, 0.72, 1.05);
  addMesh(parent, bush, true);
}

function addWillow(THREE, parent, mats, x, y, z, scale = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, y, z);
  tree.scale.setScalar(scale);
  cyl(THREE, tree, 0.09, 0.16, 1.7, mats.bark, 0, 0.85, 0, 7);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.15, 8, 6), mats.willowLite);
  crown.position.y = 2.15;
  crown.scale.set(1.28, 0.52, 1.28);
  addMesh(tree, crown);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const hang = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), i % 2 ? mats.willow : mats.willowLite);
    hang.position.set(Math.cos(a) * 0.95, 1.15, Math.sin(a) * 0.95);
    hang.scale.set(0.5, 2.15, 0.5);
    addMesh(tree, hang, false);
  }
  parent.add(tree);
}

function addBanyan(THREE, parent, mats, x, y, z, scale = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, y, z);
  tree.scale.setScalar(scale);
  cyl(THREE, tree, 0.16, 0.28, 1.55, mats.bark, 0, 0.78, 0, 8);
  for (const [ox, oz] of [[0.42, 0.18], [-0.38, 0.22], [0.12, -0.4]]) {
    cyl(THREE, tree, 0.05, 0.07, 1.15, mats.bark, ox, 0.55, oz, 6, false);
  }
  const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, 0), mats.banyan);
  canopy.position.y = 2.05;
  canopy.scale.set(1.35, 0.78, 1.28);
  addMesh(tree, canopy);
  const canopy2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 0), mats.leafDark);
  canopy2.position.set(0.55, 1.85, -0.35);
  canopy2.scale.set(1.1, 0.7, 1.05);
  addMesh(tree, canopy2);
  parent.add(tree);
}

function centroid(ring) {
  return [
    ring.reduce((s, p) => s + p[0], 0) / ring.length,
    ring.reduce((s, p) => s + p[1], 0) / ring.length,
  ];
}

function localRing(ring) {
  const [ce, cs] = centroid(ring);
  const [cx, cz] = surveyToScene(ce, cs);
  return ring.map(([e, s]) => {
    const [x, z] = surveyToScene(e, s);
    return [x - cx, z - cz];
  });
}

function shapeFromLocal(THREE, ring) {
  const shape = new THREE.Shape();
  ring.forEach((p, i) => {
    if (i === 0) shape.moveTo(p[0], -p[1]);
    else shape.lineTo(p[0], -p[1]);
  });
  shape.closePath();
  return shape;
}

function extrudeLocal(THREE, ring, height, material) {
  const geo = new THREE.ExtrudeGeometry(shapeFromLocal(THREE, ring), { depth: height, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function footprintGround(getGroundY, ring) {
  let maxY = -Infinity;
  for (const [e, s] of ring) {
    const [x, z] = surveyToScene(e, s);
    maxY = Math.max(maxY, getGroundY(x, z));
  }
  const [ce, cs] = centroid(ring);
  const [cx, cz] = surveyToScene(ce, cs);
  maxY = Math.max(maxY, getGroundY(cx, cz));
  return Number.isFinite(maxY) ? maxY : 0;
}

function placeGroup(getGroundY, ring) {
  const gRing = ring;
  const [ce, cs] = centroid(gRing);
  const [x, z] = surveyToScene(ce, cs);
  const y = footprintGround(getGroundY, gRing);
  return { x, z, y, local: localRing(gRing) };
}

function addRoofCap(THREE, parent, local, y, mats) {
  const cap = new THREE.Mesh(new THREE.ShapeGeometry(shapeFromLocal(THREE, local)), mats.roof);
  cap.rotateX(-Math.PI / 2);
  cap.position.y = y;
  addMesh(parent, cap, false);
  const trim = extrudeLocal(THREE, local.map(([x, z]) => [x * 1.03, z * 1.03]), 0.16, mats.trim);
  trim.position.y = y - 0.04;
  parent.add(trim);
}

function addParapetCoping(THREE, parent, local, y, mats, material) {
  const coping = extrudeLocal(THREE, local.map(([x, z]) => [x * 1.045, z * 1.045]), 0.22, material || mats.trim);
  coping.position.y = y;
  parent.add(coping);
  const cap = new THREE.Mesh(new THREE.ShapeGeometry(shapeFromLocal(THREE, local.map(([x, z]) => [x * 1.02, z * 1.02]))), mats.roof);
  cap.rotateX(-Math.PI / 2);
  cap.position.y = y + 0.24;
  addMesh(parent, cap, false);
}

function addSunFins(THREE, parent, local, material, y0, height, spacing = 1.28) {
  for (let i = 0; i < local.length; i++) {
    const a = local[i];
    const b = local[(i + 1) % local.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 2.4) continue;
    const yaw = Math.atan2(dx, dz);
    const nx = Math.cos(yaw);
    const nz = -Math.sin(yaw);
    const cols = Math.max(2, Math.round(len / spacing));
    for (let c = 0; c <= cols; c++) {
      const t = c / cols;
      const fin = box(
        THREE, parent, 0.12, height, 0.38, material,
        a[0] + dx * t + nx * 0.22, y0 + height / 2, a[1] + dz * t + nz * 0.22, false,
      );
      fin.rotation.y = yaw;
    }
  }
}

function addRecessedLobby(THREE, parent, mats, x, y, z, w, h, d, yaw = 0) {
  const lobby = new THREE.Group();
  lobby.position.set(x, y, z);
  lobby.rotation.y = yaw;
  box(THREE, lobby, w, h, 0.18, mats.glassLite, 0, h / 2, d / 2, false);
  box(THREE, lobby, w + 0.4, 0.16, d + 0.5, mats.canopy, 0, h + 0.08, 0.15);
  box(THREE, lobby, 0.18, h, d, mats.cream, -w / 2, h / 2, 0);
  box(THREE, lobby, 0.18, h, d, mats.cream, w / 2, h / 2, 0);
  parent.add(lobby);
  return lobby;
}

function addEdgeWindows(THREE, parent, local, opts) {
  const {
    y0, floors, floorH = 1.55, glassMat, mullionMat, bandMat, inset = 0.08,
  } = opts;
  for (let i = 0; i < local.length; i++) {
    const a = local[i];
    const b = local[(i + 1) % local.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 1.4) continue;
    const yaw = Math.atan2(dx, dz);
    const nx = Math.cos(yaw);
    const nz = -Math.sin(yaw);
    const mx = (a[0] + b[0]) / 2 + nx * 0.06;
    const mz = (a[1] + b[1]) / 2 + nz * 0.06;
    for (let f = 0; f < floors; f++) {
      const y = y0 + f * floorH + floorH * 0.48;
      const pane = box(THREE, parent, 0.08, 0.78, Math.max(0.7, len - inset * 2), glassMat, mx, y, mz, false);
      pane.rotation.y = yaw;
      if (bandMat) {
        const band = box(THREE, parent, 0.1, 0.12, len + 0.04, bandMat, mx, y + 0.5, mz, false);
        band.rotation.y = yaw;
      }
      const cols = Math.max(1, Math.round(len / 1.35));
      for (let c = 0; c <= cols; c++) {
        const t = c / cols;
        const px = a[0] + dx * t + nx * 0.09;
        const pz = a[1] + dz * t + nz * 0.09;
        box(THREE, parent, 0.07, 0.86, 0.07, mullionMat, px, y, pz, false);
      }
    }
  }
}

function addPenthouses(THREE, parent, mats, spots, y) {
  for (const [x, z, w, d, h] of spots) {
    box(THREE, parent, w, h, d, mats.concrete, x, y + h / 2, z);
    box(THREE, parent, w + 0.12, 0.1, d + 0.12, mats.roof, x, y + h + 0.04, z, false);
    box(THREE, parent, w * 0.42, 0.18, d * 0.38, mats.metal, x + w * 0.12, y + h + 0.16, z, false);
  }
}

function addWindowGrid(THREE, parent, mats, w, h, d, y, glassMat, cols, rows) {
  const paneW = (w * 0.86) / cols;
  const paneH = (h * 0.78) / rows;
  for (let r = 0; r < rows; r++) {
    const py = y - h / 2 + (h * 0.14) + paneH * (r + 0.5);
    box(THREE, parent, w * 0.92, 0.08, 0.08, mats.tileGrey, 0, py + paneH * 0.52, d / 2 + 0.05, false);
    for (let c = 0; c < cols; c++) {
      const px = -w * 0.43 + paneW * (c + 0.5);
      box(THREE, parent, paneW * 0.72, paneH * 0.62, 0.06, glassMat, px, py, d / 2 + 0.07, false);
    }
  }
}

function addCantileverCanopy(THREE, parent, mats, w, d, x, y, z) {
  box(THREE, parent, w, 0.16, d, mats.tileWhite, x, y, z);
  box(THREE, parent, w * 0.92, 0.08, 0.08, mats.metal, x, y - 0.18, z + d / 2 - 0.08, false);
  for (const ox of [-w * 0.38, w * 0.38]) {
    cyl(THREE, parent, 0.12, 0.14, y - 0.2, mats.concrete, x + ox, (y - 0.2) / 2, z + d * 0.28, 8);
  }
}

function addColonnade(THREE, parent, mats, x, z, count, spacing, height, axis = 'x') {
  for (let i = 0; i < count; i++) {
    const ox = axis === 'x' ? (i - (count - 1) / 2) * spacing : 0;
    const oz = axis === 'z' ? (i - (count - 1) / 2) * spacing : 0;
    cyl(THREE, parent, 0.16, 0.18, height, mats.stone, x + ox, height / 2, z + oz, 8);
  }
}

function addPhotoFacade(THREE, parent, local, opts) {
  const {
    y0, floors, floorH = 1.55, glassMat, mullionMat, bandMat, wallMat,
    inset = 0.12, recess = 0.16, louver = false, balcony = false, railMat,
  } = opts;
  for (let i = 0; i < local.length; i++) {
    const a = local[i];
    const b = local[(i + 1) % local.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 1.6) continue;
    const yaw = Math.atan2(dx, dz);
    const nx = Math.cos(yaw);
    const nz = -Math.sin(yaw);
    const mx = (a[0] + b[0]) / 2;
    const mz = (a[1] + b[1]) / 2;
    for (let f = 0; f < floors; f++) {
      const y = y0 + f * floorH + floorH * 0.5;
      if (wallMat) {
        const recessBox = box(THREE, parent, 0.1, floorH * 0.62, Math.max(0.8, len - inset * 2), wallMat, mx + nx * 0.02, y, mz + nz * 0.02, false);
        recessBox.rotation.y = yaw;
      }
      const pane = box(
        THREE, parent, 0.06, floorH * 0.48, Math.max(0.7, len - inset * 2.4),
        glassMat, mx + nx * (0.04 - recess), y, mz + nz * (0.04 - recess), false,
      );
      pane.rotation.y = yaw;
      if (bandMat) {
        const band = box(THREE, parent, 0.18, 0.16, len + 0.08, bandMat, mx + nx * 0.1, y + floorH * 0.42, mz + nz * 0.1, false);
        band.rotation.y = yaw;
      }
      if (louver) {
        for (let k = 0; k < 3; k++) {
          const lv = box(THREE, parent, 0.08, 0.05, Math.max(0.7, len - inset * 2.2), bandMat || mullionMat, mx + nx * 0.14, y - 0.18 + k * 0.16, mz + nz * 0.14, false);
          lv.rotation.y = yaw;
        }
      }
      if (balcony && f > 0) {
        const slab = box(THREE, parent, 0.42, 0.08, len * 0.92, bandMat || mullionMat, mx + nx * 0.28, y - floorH * 0.28, mz + nz * 0.28, false);
        slab.rotation.y = yaw;
        if (railMat) {
          const rail = box(THREE, parent, 0.05, 0.28, len * 0.9, railMat, mx + nx * 0.46, y - floorH * 0.12, mz + nz * 0.46, false);
          rail.rotation.y = yaw;
        }
      }
      const cols = Math.max(1, Math.round(len / 1.25));
      for (let c = 0; c <= cols; c++) {
        const t = c / cols;
        const px = a[0] + dx * t + nx * 0.08;
        const pz = a[1] + dz * t + nz * 0.08;
        box(THREE, parent, 0.08, floorH * 0.7, 0.08, mullionMat, px, y, pz, false);
      }
    }
  }
}

function hoSinHangMats(THREE) {
  return {
    mint: mat(THREE, 0xb7cdc6, { roughness: 0.62 }),
    mintLite: mat(THREE, 0xc9dbd4, { roughness: 0.58 }),
    slate: mat(THREE, 0x3f4a52, { roughness: 0.7 }),
    panel: mat(THREE, 0xd2d5d3, { roughness: 0.74 }),
    panelDeep: mat(THREE, 0xb7bbb9, { roughness: 0.76 }),
    magenta: mat(THREE, 0xb24d78, { roughness: 0.55 }),
    berry: mat(THREE, 0x8d3d68, { roughness: 0.58 }),
    maroon: mat(THREE, 0x7c2434, { roughness: 0.48, metalness: 0.18 }),
    glass: glass(THREE, 0x2a3d46, 0.9),
    glassLite: glass(THREE, 0x6d8b96, 0.72),
    canopyGlass: glass(THREE, 0xd7e4e2, 0.42),
    seafoam: mat(THREE, 0x7eaea4, { roughness: 0.55 }),
    lamp: mat(THREE, 0x8a3d78, { roughness: 0.42, metalness: 0.22 }),
    lampGlow: mat(THREE, 0xf3e6c8, { roughness: 0.28, extra: { emissive: 0xc9b48a, emissiveIntensity: 0.35 } }),
    step: mat(THREE, 0xc5c2ba, { roughness: 0.86 }),
    truss: mat(THREE, 0xc4332c, { roughness: 0.46, metalness: 0.16 }),
    louver: mat(THREE, 0x4c555c, { roughness: 0.58 }),
  };
}

function hoSinHangSign(THREE) {
  if (typeof document === 'undefined') {
    return mat(THREE, 0xe8ece8, { roughness: 0.58 });
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e4ebe7';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#2a3338';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 52px "WenQuanYi Micro Hei", "Droid Sans Fallback", sans-serif';
  ctx.fillText('何善衡工程學大樓', 512, 62);
  ctx.font = '600 30px "WenQuanYi Micro Hei", "Droid Sans Fallback", sans-serif';
  ctx.fillText('HO SIN-HANG ENGINEERING BUILDING', 512, 132);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.62, metalness: 0.04,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
}

function hoFloorY(k, landing, height, below, floors) {
  return k < below
    ? landing * k / below
    : landing + (height - landing) * (k - below) / (floors - below);
}

function hoStripeTower(THREE, face, ho, span, height, extra = 0, x = 0) {
  const top = height + extra;
  const bands = Math.max(8, Math.round(top / 1.18));
  const pitch = top / bands;
  box(THREE, face, span, top, 0.22, ho.mint, x, top / 2, 0.08);
  for (let j = 0; j < bands; j++) {
    const y = (j + 0.5) * pitch;
    box(THREE, face, span - 0.08, pitch * 0.46, 0.16, ho.slate, x, y, 0.16);
    if (j % 2 === 1) {
      box(THREE, face, Math.min(1.15, span * 0.42), pitch * 0.28, 0.08, ho.glass, x, y, 0.26, false);
    }
  }
  box(THREE, face, 0.18, top, 0.2, ho.slate, x + span * 0.38, top / 2, 0.2);
}

function hoPanelBay(THREE, face, ho, width, y, pitch, x = 0) {
  box(THREE, face, width, pitch - 0.16, 0.22, ho.panel, x, y + pitch / 2, 0.12);
  box(THREE, face, width, 0.16, 0.28, ho.slate, x, y + 0.08, 0.16);
  const slits = Math.max(2, Math.round(width / 1.55));
  for (let s = 0; s < slits; s++) {
    const sx = x + (s - (slits - 1) / 2) * (width / slits);
    box(THREE, face, 0.16, pitch * 0.62, 0.1, ho.glass, sx, y + pitch * 0.52, 0.26, false);
    box(THREE, face, 0.34, 0.08, 0.12, ho.magenta, sx, y + pitch * 0.22, 0.28, false);
  }
}

// Looking south along Engineering Bridge: NW striped tower on the right,
// 4-row light-grey panel grid, NE ribbon wing, and a deep 5/F porch.
function hoSinHangNorth(THREE, face, mats, ho, span, height, deck) {
  const stair = span * 0.205;
  const left = span * 0.292;
  const middle = span - left - stair;
  const west = (span - stair) / 2;
  const east = (left - span) / 2;
  const centre = (left - stair) / 2;
  const porchW = Math.min(7.1, middle * 0.96);
  const porchH = 2.85;

  box(THREE, face, span, height, 0.08, ho.panelDeep, 0, height / 2, 0.02);
  hoStripeTower(THREE, face, ho, stair, height, 4.2, west);
  box(THREE, face, stair + 0.12, 1.7, 1.45, ho.louver, west, height + 4.35, -0.42);
  for (let j = 0; j < 6; j++) {
    box(THREE, face, stair - 0.18, 0.08, 1.28, ho.slate, west, height + 3.65 + j * 0.24, 0.28, false);
  }
  box(THREE, face, 0.22, height + 4.0, 0.28, ho.slate, west + stair * 0.42, (height + 4.0) / 2, 0.28);

  const rows = 4;
  const bottom = deck + porchH + 0.18;
  const pitch = (height - bottom) / rows;
  const paintRow = (y, rowPitch) => {
    box(THREE, face, middle, rowPitch - 0.12, 0.26, ho.panel, centre, y + rowPitch / 2, 0.14);
    box(THREE, face, middle, 0.18, 0.32, ho.slate, centre, y + 0.06, 0.18);
    for (const side of [-1.5, -0.5, 0.5, 1.5]) {
      const x = centre + side * middle * 0.2;
      box(THREE, face, 0.42, rowPitch, 0.3, ho.slate, x, y + rowPitch / 2, 0.22);
      box(THREE, face, 0.22, rowPitch * 0.58, 0.1, ho.glass, x, y + rowPitch * 0.5, 0.4, false);
      box(THREE, face, 0.36, 0.1, 0.12, ho.magenta, x, y + rowPitch * 0.2, 0.42, false);
    }
    box(THREE, face, left, rowPitch, 0.58, ho.panel, east, y + rowPitch / 2, 0.28);
    box(THREE, face, left - 0.22, rowPitch * 0.42, 0.1, ho.glassLite, east, y + rowPitch * 0.52, 0.62, false);
    for (let m = -4; m <= 4; m++) {
      box(THREE, face, 0.06, rowPitch * 0.46, 0.07, mats.metal, east + m * left * 0.1, y + rowPitch * 0.52, 0.7, false);
    }
  };
  for (let j = 0; j < rows; j++) paintRow(bottom + j * pitch, pitch);
  for (let j = 0; j < 4; j++) paintRow(deck * j / 4, deck / 4);

  // The portal passes west of the centre column in the CSE approach
  // photo. Set its outer cheek clear of the full walking line. The
  // entrance is cut through the wall by bridge-passages.js.
  const porchX = 1.12;
  box(THREE, face, porchW, porchH, 0.1, mats.glassDark, porchX, deck + porchH / 2, 0.04, false);
  box(THREE, face, porchW - 1.1, porchH - 0.55, 0.06, ho.glass, porchX, deck + porchH / 2 - 0.08, 0.12, false);
  box(THREE, face, 0.42, porchH + 0.2, 2.55, ho.panel, porchX - porchW / 2, deck + porchH / 2, 1.22);
  box(THREE, face, 0.42, porchH + 0.2, 2.55, ho.panel, porchX + porchW / 2, deck + porchH / 2, 1.22);
  box(THREE, face, porchW + 0.85, 0.22, 2.7, ho.slate, porchX, deck + porchH + 0.08, 1.28);
  box(THREE, face, porchW + 0.2, 0.08, 2.45, mats.glassDark, porchX, deck + porchH - 0.08, 1.15, false);
  box(THREE, face, porchW + 0.55, 0.16, 2.6, ho.panel, porchX, deck - 0.09, 1.22);
  box(THREE, face, 0.36, porchH - 0.2, 0.36, ho.slate, porchX, deck + porchH / 2, 1.35);
  box(THREE, face, 2.55, 2.15, 0.06, mats.glassDark, porchX, deck + 1.12, 0.2, false);
  box(THREE, face, 0.08, 2.15, 0.06, mats.metal, porchX, deck + 1.12, 0.26, false);
}

function hoSinHangWest(THREE, face, mats, ho, span, height, landing, site, entrance, getGroundY) {
  const floors = site.floors;
  const below = 4;
  const tower = Math.min(2.4, span * 0.22);
  const towerX = entrance ? span / 2 - tower / 2 : -span / 2 + tower / 2;
  hoStripeTower(THREE, face, ho, tower, height, entrance ? 1.8 : 2.6, towerX);
  const body = span - tower - 0.2;
  const bodyX = entrance ? -tower / 2 : tower / 2;
  for (let k = 0; k < floors; k++) {
    const y = hoFloorY(k, landing, height, below, floors);
    const pitch = hoFloorY(k + 1, landing, height, below, floors) - y;
    box(THREE, face, body, pitch * 0.42, 0.12, ho.mint, bodyX, y + pitch * 0.62, 0.08);
    box(THREE, face, body, pitch * 0.28, 0.16, ho.slate, bodyX, y + pitch * 0.22, 0.12);
    const bays = Math.max(2, Math.round(body / 1.7));
    for (let j = 0; j < bays; j++) {
      const x = bodyX + (j - (bays - 1) / 2) * (body / bays);
      if (entrance && k === 0 && Math.abs(x) < 2.4) continue;
      box(THREE, face, 0.72, pitch * 0.38, 0.08, ho.glass, x, y + pitch * 0.62, 0.2, false);
    }
  }
  if (!entrance) return;

  const hall = face.parent;
  const yaw = face.rotation.y;
  const outwardX = Math.sin(yaw);
  const outwardZ = Math.cos(yaw);
  // Chung Chi Road kerb sits about 7.4 scene units out from this west face.
  const reach = 7.05;
  const roadX = hall.position.x + face.position.x + outwardX * reach;
  const roadZ = hall.position.z + face.position.z + outwardZ * reach;
  const drop = Math.max(1.15, hall.position.y - getGroundY(roadX, roadZ));
  const steps = 7;
  const rise = drop / steps;
  const run = 0.46;

  box(THREE, face, 5.6, 3.15, 0.1, mats.glassDark, 0.15, 1.62, 0.08, false);
  box(THREE, face, 5.2, 2.85, 0.08, ho.glassLite, 0.15, 1.52, 0.2, false);
  for (const x of [-1.7, -0.55, 0.6, 1.75]) {
    box(THREE, face, 0.08, 2.8, 0.08, mats.metal, x, 1.5, 0.28, false);
  }

  // Tao Ho maroon space-frame with zigzag translucent roof panels.
  const canopyY = 3.55;
  box(THREE, face, 7.4, 0.12, 0.12, ho.maroon, 0.15, canopyY, 0.55);
  box(THREE, face, 7.4, 0.12, 0.12, ho.maroon, 0.15, canopyY, 3.35);
  for (let j = -4; j <= 4; j++) {
    const x = 0.15 + j * 0.82;
    box(THREE, face, 0.1, 0.1, 2.95, ho.maroon, x, canopyY, 1.95);
    box(THREE, face, 0.1, 0.72, 0.1, ho.maroon, x, canopyY - 0.36, 0.55);
    const panel = box(THREE, face, 0.74, 0.06, 1.35, ho.canopyGlass, x, canopyY + 0.28, 1.55, false);
    panel.rotation.x = (j % 2 === 0 ? 1 : -1) * 0.62;
    const panel2 = box(THREE, face, 0.74, 0.06, 1.35, ho.canopyGlass, x, canopyY + 0.28, 2.55, false);
    panel2.rotation.x = (j % 2 === 0 ? -1 : 1) * 0.62;
  }
  box(THREE, face, 7.5, 0.1, 0.1, ho.maroon, 0.15, canopyY + 0.48, 1.95);

  for (let s = 0; s < steps; s++) {
    const z = 0.55 + s * run;
    const y = -s * rise - rise / 2;
    box(THREE, face, 5.8, rise, run, ho.step, 0.15, y, z);
  }
  const stepEnd = 0.55 + steps * run;
  const landingDepth = Math.max(2.6, reach - stepEnd + 0.42);
  const landingZ = stepEnd + landingDepth / 2 - 0.16;
  box(THREE, face, 6.5, 0.14, landingDepth, ho.step, 0.15, -drop + 0.08, landingZ);
  const wallLen = reach - 0.55;
  const wallH = drop + 0.42;
  for (const side of [-1, 1]) {
    box(THREE, face, 0.32, wallH, wallLen, ho.seafoam, 0.15 + side * 3.25, -drop / 2 + 0.16, 0.4 + wallLen / 2);
    box(THREE, face, 0.95, 0.46, 1.4, ho.mint, 0.15 + side * 3.25, 0.3, 1.15);
    cyl(THREE, face, 0.07, 0.08, 2.55, ho.lamp, 0.15 + side * 2.15, 1.28, 2.15, 8);
    cyl(THREE, face, 0.16, 0.12, 0.18, ho.lampGlow, 0.15 + side * 2.15, 2.62, 2.15, 8, false);
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 0.78), hoSinHangSign(THREE));
  sign.position.set(-4.15, 2.42, 0.24);
  face.add(sign);
}

function hoSinHangSouth(THREE, face, ho, span, height, landing, site) {
  const floors = site.floors;
  const below = 4;
  const tower = Math.min(2.6, span * 0.16);
  hoStripeTower(THREE, face, ho, tower, height, 2.8, -span / 2 + tower / 2);
  hoStripeTower(THREE, face, ho, tower, height, 2.2, span / 2 - tower / 2);
  const body = span - tower * 2 - 0.3;
  const bodyX = 0;
  for (let k = 0; k < floors; k++) {
    const y = hoFloorY(k, landing, height, below, floors);
    const pitch = hoFloorY(k + 1, landing, height, below, floors) - y;
    const gallery = k % 2 === 1;
    if (gallery) {
      box(THREE, face, body, pitch * 1.7, 0.12, ho.slate, bodyX, y + pitch * 0.75, 0.04, false);
      box(THREE, face, body - 0.3, pitch * 1.45, 0.08, ho.glass, bodyX, y + pitch * 0.78, 0.18, false);
      box(THREE, face, body - 0.4, 0.12, 1.15, ho.panel, bodyX, y + 0.1, 0.62);
      box(THREE, face, body - 0.5, 0.08, 0.08, ho.magenta, bodyX, y + 0.62, 1.15, false);
      for (let j = -2; j <= 2; j++) {
        box(THREE, face, 0.12, pitch * 1.5, 0.12, ho.slate, bodyX + j * body * 0.18, y + pitch * 0.75, 0.7);
      }
    } else {
      hoPanelBay(THREE, face, ho, body, y, pitch, bodyX);
      for (let j = -3; j <= 3; j++) {
        box(THREE, face, 0.1, pitch - 0.1, 0.28, ho.slate, bodyX + j * body * 0.13, y + pitch / 2, 0.28);
      }
    }
  }
}

function hoSinHangEast(THREE, face, mats, ho, span, height, landing, site, portal, along) {
  const floors = site.floors;
  const below = 4;
  const tower = Math.min(2.2, span * 0.2);
  hoStripeTower(THREE, face, ho, tower, height, 2.4, -span / 2 + tower / 2);
  for (let k = 0; k < floors; k++) {
    const y = hoFloorY(k, landing, height, below, floors);
    const pitch = hoFloorY(k + 1, landing, height, below, floors) - y;
    if (portal && k === below) {
      box(THREE, face, 3.4, 2.45, 0.1, mats.glassDark, along, y + 1.22, 0.08, false);
      box(THREE, face, 0.26, 2.45, 1.55, ho.panel, along - 1.7, y + 1.22, 0.8);
      box(THREE, face, 0.26, 2.45, 1.55, ho.panel, along + 1.7, y + 1.22, 0.8);
      box(THREE, face, 3.7, 0.18, 1.7, ho.slate, along, y + 2.5, 0.85);
      continue;
    }
    hoPanelBay(THREE, face, ho, span - tower - 0.3, y, pitch, tower / 2);
  }
}

function hoSinHangFace(THREE, face, mats, ho, span, height, i, landing, site, getGroundY, along) {
  if ([0, 5, 11, 12, 16, 17].includes(i)) {
    hoStripeTower(THREE, face, ho, span, height, i === 16 || i === 17 || i === 0 ? 3.6 : 2.4);
    if (i === 17 || i === 0) {
      box(THREE, face, span, 1.4, 1.2, ho.louver, 0, height + 3.7, -0.35);
    }
    return;
  }
  if (i === 14) {
    hoSinHangNorth(THREE, face, mats, ho, span, height, landing);
    return;
  }
  if (i === 1 || i === 3) {
    if (i === 3) face.userData.hoEntrance = true;
    hoSinHangWest(THREE, face, mats, ho, span, height, landing, site, i === 3, getGroundY);
    return;
  }
  if (i === 4 || i === 6) {
    hoSinHangSouth(THREE, face, ho, span, height, landing, site);
    return;
  }
  if (i === 9 || i === 13) {
    hoSinHangEast(THREE, face, mats, ho, span, height, landing, site, i === 13, along);
    return;
  }
  hoStripeTower(THREE, face, ho, span, height, 1.2);
}

function hoSinHangRoof(THREE, hall, site, ho) {
  const plant = roofFrame(THREE, hall, site, 292, 1908, 4);
  box(THREE, plant, 5.4, 1.7, 3.6, ho.panel, -2.4, 0.85, 0);
  box(THREE, plant, 4.2, 2.4, 3.1, ho.mint, 2.6, 1.2, 0.2);
  box(THREE, plant, 4.4, 0.16, 3.3, ho.slate, 2.6, 2.48, 0.2);
  const stair = roofFrame(THREE, hall, site, 278, 1888, 17);
  box(THREE, stair, 3.3, 3.1, 2.5, ho.mint, 0, 1.55, 0);
  box(THREE, stair, 3.5, 1.15, 2.7, ho.louver, 0, 3.55, 0);
  const truss = roofFrame(THREE, hall, site, 296, 1916, 4);
  for (const x of [-4.4, -1.5, 1.5, 4.4]) {
    box(THREE, truss, 0.14, 2.15, 0.14, ho.truss, x, 1.08, -1.8);
    box(THREE, truss, 0.14, 2.15, 0.14, ho.truss, x, 1.08, 1.8);
  }
  box(THREE, truss, 9.0, 0.12, 0.12, ho.truss, 0, 2.15, -1.8);
  box(THREE, truss, 9.0, 0.12, 0.12, ho.truss, 0, 2.15, 1.8);
  box(THREE, truss, 0.12, 0.12, 3.7, ho.truss, -4.4, 2.15, 0);
  box(THREE, truss, 0.12, 0.12, 3.7, ho.truss, 4.4, 2.15, 0);
  box(THREE, truss, 9.0, 0.1, 0.1, ho.truss, 0, 1.15, 0);
}

function buildEngineeringPair(THREE, mats, getGroundY) {
  const group = new THREE.Group();
  group.name = 'engineering-pair';
  const graphite = mat(THREE, 0x656569);
  const sea = glass(THREE, 0x296f6d, .94);
  const glassBand = glass(THREE, 0x37454a, .94);
  const hoMats = hoSinHangMats(THREE);
  const deckY = ENGINEERING_LANDING;

  // Keep Mong's lower entrance on the east road and its roof at the
  // surveyed height. Adjust floor pitches between the two entrances.
  group.add(engineeringGuards(THREE));
  const mongRoof = 52.34;
  const eastDoor = 27.35;
  const towers = [
    { site: { ...HO_SIN_HANG, baseM: 66.3 }, edge: 13, below: 4 },
    { site: { ...MONG_ENGINEERING, baseM: 12+mongRoof/SCALE-MONG_ENGINEERING.h }, edge: 7, below: 8 },
  ];
  const ends = [];
  for (const { site, edge, below } of towers) {
    const ho = site.id === HO_SIN_HANG.id;
    const wall = ho ? hoMats.panel : mats.tileWhite;
    const pane = ho ? glassBand : sea;
    const hall = buildHillsideHall(THREE, mats, getGroundY, site, wall, (face, span, h, i) => {
      const landing = deckY - face.parent.position.y;
      const w = span-.25;
      const door = i === edge;
      const baseZ = face.parent.position.z + face.position.z;
      const targetZ = surveyToScene(334, 1889.8)[1];
      const along = door ? (baseZ-targetZ)/Math.sin(face.rotation.y) : 0;
      if (door) {
        ends.push([face.parent.position.x+Math.cos(face.rotation.y)*along+face.position.x, targetZ]);
      }
      if (ho) {
        hoSinHangFace(THREE, face, mats, hoMats, span, h, i, landing, site, getGroundY, along);
        return;
      }
      // Vertical service strips alternate with glazed labs in the CUHK
      // photos. Keep the returns on the stepped ends substantially solid.
      const core = [2,5,9].includes(i);
      const entrance = i === 11;
      const level = 2;
      const entryX = -3.65;
      const lower = eastDoor - face.parent.position.y;
      const floorY = (k) => k <= level ? lower*k/level : k < below
        ? lower+(landing-lower)*(k-level)/(below-level)
        : landing+(h-landing)*(k-below)/(site.floors-below);
      if (core) {
        box(THREE, face, .52, h, .24, mats.tileGrey, -w/2+.21, h/2, .1);
        for (let k = 0; k < site.floors; k++) {
          const y = floorY(k), pitch = floorY(k+1)-y;
          box(THREE, face, 1.04, 1.39, .1, pane, .06, y+pitch*.52, .07, false);
        }
        return;
      }
      const bays = Math.max(1, Math.round(w/2.03));
      const step = (w-.15)/bays;
      for (let k = 0; k < site.floors; k++) {
        const y = floorY(k);
        const pitch = floorY(k+1)-y;
        const bridge = door && k === below;
        const portal = bridge ? along : entryX;
        const open = bridge || (entrance && k === level);
        box(THREE, face, w, pitch*.64, .08, pane, 0, y+pitch*.44, .06, false);
        box(THREE, face, span, pitch*.31, .24, graphite, 0, y+pitch*.12, .1);
        box(THREE, face, span, .09, .39, mats.tileGrey, 0, y+pitch*.31, .19);
        for (let j = 0; j <= bays; j++) {
          const x = step*(j-bays/2);
          if (open && Math.abs(x-portal) < 1.76) continue;
          const pier = j%4 === 0;
          box(THREE, face, pier ? .34 : .071, pitch-.13, pier ? .39 : .08,
            pier ? wall : mats.metal, x, y+pitch/2, pier ? .16 : .12, pier);
        }
        if (open) {
          const pane = box(THREE, face, 3.23, 1.87, .09, mats.glassDark, portal, y+.94, .22);
          pane.name = bridge ? 'mong-bridge-door' : 'mong-east-door';
          box(THREE, face, .08, 1.85, .09, mats.mullion, portal, y+.93, .31, false);
        }
      }
      if (!entrance) return;
      const y = floorY(level)+2.17;
      box(THREE, face, 6.8, .13, 1.54, mats.canopy, entryX, y, .74);
    });
    if (ho) {
      hoSinHangRoof(THREE, hall, site, hoMats);
    } else {
      const plant = roofFrame(THREE, hall, site, ...site.core, 10);
      box(THREE, plant, 6.9, 1.56, 4.7, mats.concrete, 0, .78, 0);
      box(THREE, plant, 7.15, .18, 4.94, wall, 0, 1.65, 0);
      for (const x of [-2.1,0,2.1]) box(THREE, plant, 1.57, .98, .12, mats.slate, x, .81, 2.39);
    }
    group.add(hall);
  }

  // Span from facade to facade. The end bearings sit just inside each
  // opening and leave the road underneath clear of supporting posts.
  const [[x0, z0], [x1, z1]] = ends;
  const bridge = new THREE.Group();
  bridge.name = 'engineering-footbridge';
  bridge.position.set((x0 + x1) / 2, deckY, (z0 + z1) / 2);
  bridge.rotation.y = Math.atan2(x1 - x0, z1 - z0);
  const length = Math.hypot(x1 - x0, z1 - z0) + 1.3;
  box(THREE, bridge, 2.36, 0.23, length, mats.concrete, 0, -0.115, 0).userData.walkDeck = true;
  // CSE's station-side photograph shows only the north portion of the
  // steel frame glazed. An open row of beams runs above the south rail.
  const mint = glass(THREE, 0x90b9a2, .76);
  const deckTile = mat(THREE, 0x837f76);
  box(THREE, bridge, 2.05, .012, length, deckTile, 0, 0, 0);
  box(THREE, bridge, 1.53, .045, length, mint, .39, 2.28, 0, false);
  const bays = 10;
  for (let k=0;k<=bays;k++) {
    box(THREE, bridge, 2.4, .09, .075, graphite, 0, 2.22, (k/bays-.5)*length);
  }
  for (const side of [-1, 1]) {
    const x = side * 1.11;
    box(THREE, bridge, .14, .36, length, mats.tileWhite, x, .18, 0);
    box(THREE, bridge, .07, .09, length, graphite, x, 2.22, 0);
    for (const y of [.39,.49,.60]) box(THREE, bridge, .048, .035, length, mats.metal, x, y, 0);
    for (let k=1;k<bays;k++) {
      const z = (k/bays-.5)*length;
      box(THREE, bridge, .054, 1.87, .054, mats.metal, x, 1.285, z);
      if (k%2) {
        box(THREE, bridge, .018, .088, .18, graphite, side*1.04, .2, z, false);
        box(THREE, bridge, .018, .051, .14, mats.tileWhite, side*1.034, .2, z, false);
      }
    }
  }
  const pierDrop = Math.max(4.2, deckY - getGroundY((x0 + x1) / 2, (z0 + z1) / 2));
  box(THREE, bridge, 0.55, pierDrop, 0.55, hoMats.panel, 0, -pierDrop / 2, 0);
  group.add(bridge);
  return group;
}

function buildEstherLee(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'esther-lee-building';
  const rose = mat(THREE,0xbf918a);
  const podium = buildHillsideHall(THREE,mats,getGroundY,CONCERT,rose,(face,span,h,i) => {
    const east = i>=22 && i<=30;
    if (east) {
      // The curved concert hall is mostly solid, with small high windows.
      // Continue its tile below the entrance level towards the roundabout.
      box(THREE,face,span,5.5,.17,rose,0,-2.74,.04);
      const bays=Math.max(1,Math.floor(span/2.74));
      for (let j=0;j<bays;j++) {
        box(THREE,face,1.05,.57,.09,mats.glassDark,span*((j+.5)/bays-.5),h-1.75,.1,false);
      }
      box(THREE,face,span,.11,.23,mats.coping,0,h-.36,.12);
      for (let j=1;j<bays;j++) {
        box(THREE,face,.045,h,.06,mats.pinkBand,span*(j/bays-.5),h/2,.05,false);
      }
      return;
    }
    if (i<=6 || i>=31) {
      box(THREE,face,span,3.45,.13,rose,0,-1.7,.03);
      dividedWindows(THREE,face,mats,span-.35,2.23,1.12,Math.ceil(span/1.5));
      if (i===4) {
        box(THREE,face,4.35,2.28,.12,mats.glassDark,-.5,-1.02,.14);
        box(THREE,face,5.45,.22,1.1,mats.canopy,-.5,.27,.53);
      }
      return;
    }
    if (i===10) return;
    dividedWindows(THREE,face,mats,span-.35,h-1.3,1.15,Math.ceil(span/1.4));
    if (i!==20) return;
    // Upper portico on the Chung Chi Gate side.
    box(THREE,face,10.8,2.3,.16,mats.glassDark,0,h-1.5,.31);
    box(THREE,face,11.4,.24,1.9,mats.canopy,0,h-.12,.96);
    for (let j=0;j<=6;j++) {
      box(THREE,face,.24,2.61,.24,mats.tileWhite,(j-3)*1.78,h-1.45,1.62);
    }
  });
  g.add(podium);

  // Survey 128868 fixes the high roof. The split at the shared deck
  // is estimated from the blue stairs and white frame in the AVSU view.
  const site = { ...ESTHER, baseM:36.5 };
  const deck = podium.position.y + CONCERT.h*SCALE;
  const levels=7;
  const hall = buildHillsideHall(THREE,mats,getGroundY,site,mats.tileWhite,(face,span,h,i) => {
    const start=deck-face.parent.position.y;
    const rise=h-start;
    const pitch=rise/levels;
    const bays=Math.max(1,Math.round(span/2.8));
    const wide=span>4.8;
    for (let j=0;j<levels;j++) {
      const y=start+(j+.55)*pitch;
      if (!wide) {
        box(THREE,face,.68,pitch*.6,.08,mats.glassDark,0,y,.055,false);
        continue;
      }
      dividedWindows(THREE,face,mats,span-.26,y,pitch*.56,bays*3,0,mats.glassDeep);
      box(THREE,face,span,.15,.56,mats.tileWhite,0,y-.72,.25);
      box(THREE,face,span,.055,.07,mats.railBlue,0,y-.45,.48,false);
    }
    for (let j=0;j<=bays;j++) {
      box(THREE,face,.19,rise+.4,.56,mats.tileWhite,(j/bays-.5)*(span-.17),start+rise/2+.15,.22);
    }
  });
  // Stacked semicircular blue handrails on the south stair.
  const stair = roofFrame(THREE, hall, site, 428.4, 2394.2, 18);
  const rise = hall.position.y + site.h * SCALE - deck;

  cyl(THREE, stair, 0.73, 0.73, rise + 0.8, mats.tileWhite, 0, 0.4 - rise / 2, 0, 16);
  for (let j = 0; j < levels; j++) {
    const y = -rise * (1 - j / levels);
    cyl(THREE, stair, 1.36, 1.36, 0.13, mats.tileWhite, 0, y, 0, 20);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.056, 6, 20, Math.PI * 1.35), mats.railBlue);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = y + 0.48;
    addMesh(stair, rail, false);
  }
  g.add(academicRoof(THREE, hall, mats, site));
  return g;
}

// The CDO photograph from the southeast plaza shows a two-level
// entrance in front of the higher blocks. The campus records repeat a
// single overall height across all four roofs. Keep the taller surveyed
// west wing, step the central hall and use the local grade at the doors.
function pommerenkeFront(THREE, face, mats, terracotta, span, h, i) {
  const entry = i === 4;
  const width = span-.28;
  const deck = h*.45;
  const count = Math.max(1, Math.round(width/1.57));
  const step = width/count;
  const right = span*.25;
  for (let j = 0; j < count; j++) {
    const x = step*(j-(count-1)/2);
    const panel = entry && (j === 0 || j === count-1 || j === count-3);
    box(THREE, face, step-.1, h-deck-.32, .1, panel ? terracotta : mats.glassDeep, x, (h+deck)/2, .06, false);
    if (!panel) box(THREE, face, step, .08, .15, mats.metal, x, h-.86, .11, false);
    box(THREE, face, step-.08, deck-.19, .06, mats.glassDark, x, deck*.46, .04, false);
  }
  for (let j = 0; j <= count; j++) {
    box(THREE, face, .11, h-deck, .23, mats.tileWhite, step*(j-count/2), (deck+h)/2, .1);
  }
  box(THREE, face, span, .19, .38, mats.tileWhite, 0, h-.09, .17);
  box(THREE, face, span, .15, .52, mats.tileWhite, 0, deck, .23);
  if (!entry) return;
  // West and east approaches end at different parts of the front.
  // Fit the projected upper room over the east entrance and leave both
  // ground-level thresholds clear.
  for (const x of [-.69,2.78]) {
    for (const side of [-1,0,1]) {
      box(THREE, face, .065, 1.97, .1, mats.metal, x+side*.96, 1, .12);
    }
    box(THREE, face, 2.09, .1, .14, mats.tileWhite, x, 1.97, .14);
  }
  const w = span*.41;
  box(THREE, face, w, .17, 1.25, mats.tileWhite, right, deck, .61);
  box(THREE, face, w, .18, 1.25, mats.tileWhite, right, h-.09, .61);
  box(THREE, face, w-.23, h-deck-.24, .08, mats.glassDark, right, (h+deck)/2, 1.16);
  box(THREE, face, w-.2, 1.06, .1, terracotta, right, deck+.63, 1.24);
  for (let j = 0; j <= 3; j++) {
    box(THREE, face, .11, h-deck, .14, mats.tileWhite, right+(w-.1)*(j/3-.5), (h+deck)/2, 1.26);
  }
  for (const side of [-1,1]) {
    box(THREE, face, .14, h-deck, 1.28, mats.tileWhite, right+side*w/2, (h+deck)/2, .63);
  }
}

function buildPommerenke(THREE, mats, getGroundY) {
  const hub = new THREE.Group();
  hub.name = 'chung-chi-student-centres';
  const terracotta = mat(THREE, 0xc49167);
  for (const wing of [POM, ...POM_WINGS]) {
    const north = wing.id === 'pommerenke-north';
    const middle = wing.id === 'pommerenke-middle';
    const east = wing.id === 'pommerenke-east';
    const site = north ? { ...wing, baseM: 33.1 }
      : middle ? { ...wing, baseM: 32.8, h: 12.6 }
      : east ? { ...wing, baseM: 27.3, h: 9.4 }
      : wing;
    const tall = site === POM;
    const block = buildHillsideHall(THREE, mats, getGroundY, site, tall ? mats.tileWhite : mats.warm,
      (face, span, h, i) => {
        if (tall && (i === 0 || i === 5)) {
          // The upper part of this party wall is exposed above the hall.
          const base = i === 0 ? 18.37 : 13.585;
          const rise = h - (base - face.parent.position.y);
          for (let j = 0; j < Math.floor(rise/2.18); j++) {
            const y = h - 1.25 - j*2.18;
            box(THREE, face, span-.45, 1.09, .08, mats.glassDeep, 0, y, .05, false);
            box(THREE, face, span, .14, .25, mats.tileWhite, 0, y-.61, .12);
          }
          return;
        }
        if (east && !site.party.includes(i)) {
          pommerenkeFront(THREE, face, mats, terracotta, span, h, i);
          return;
        }
        if (!tall && site.party.includes(i)) return;
        const terrace = tall ? i === 2 : i === site.front;
        academicFront(THREE, face, mats, span, h, site.floors, mats.tileWhite, mats.sandstone, {
          balcony: terrace, fins: true,
        });
        if (!terrace) return;
        const width = Math.min(7.6, span - 0.6);
        box(THREE, face, width, 1.8, 0.15, mats.glassLite, 0, 1.05, 0.62);
        box(THREE, face, width + 0.24, 0.16, 1.3, mats.tileWhite, 0, 2.01, 0.65);
        for (const sign of [-1, 1]) {
          box(THREE, face, 0.2, 1.98, 0.2, mats.stoneRubble, sign * (width / 2 - 0.24), 1, 1.06);
        }
        for (let j = 0; j < 3; j++) {
          box(THREE, face, width - 1, 0.09, 1.22 - j * 0.19, mats.step, 0, j * 0.09 + 0.05, 0.61 - j * 0.095);
        }
      });
    if (tall) academicRoof(THREE, block, mats, site);
    // The aerial image and CDO photograph show a solar array on the
    // lower roof southeast of the Kunkle stair tower.
    if (north) {
      const rack = roofFrame(THREE, block, site, 458.4, 1985.4, 0);
      const solar = mat(THREE, 0x354762);
      for (let i = 0; i < 7; i++) {
        for (let j = 0; j < 5; j++) {
          box(THREE, rack, 1.17, .12, 1.19, solar, (i-3)*1.23, .16, (j-2)*1.25);
        }
      }
    }
    if (middle) {
      const light = roofFrame(THREE, block, site, 445, 2005, 1);
      box(THREE, light, 6.4, 0.22, 3.45, mats.tileWhite, 0, 0.11, 0);
      for (let j = -2; j <= 2; j++) {
        box(THREE, light, 1.1, 0.19, 3.15, mats.glassDeep, j * 1.2, 0.31, 0);
      }
    }
    hub.add(block);
  }

  // The CDO photographs distinguish a screened stair tower at Kunkle
  // from the blue glazing of the theatre block. Keep the shells separate
  // for the lower and upper bridge cuts in bridge-passages.js.
  const blue = glass(THREE, 0x244e68, .95);
  const charcoal = mat(THREE, 0x4d5358);
  const white = mats.tileWhite;
  const high = { ...harbourSite('leung-fung-yee-building', 'leung-fung-yee-building', [402]), baseM: 55.5 };
  const theatre = buildHillsideHall(THREE, mats, getGroundY, high, white, (face, span, h, i) => {
    if (span < 3) return;
    const pitch = h/high.floors;
    const count = Math.max(1, Math.floor(span/2.57));
    if (i === 3 || i === 15) {
      // The solid ends have narrow horizontal lights.
      for (let f = 1; f < high.floors; f++) {
        box(THREE, face, span*.52, .64, .1, blue, 0, (f+.52)*pitch, .06, false);
      }
      return;
    }
    const width = span-.26;
    for (let f = 0; f < high.floors; f++) {
      const y = pitch*f;
      const material = f < 2 ? charcoal : blue;
      box(THREE, face, width, pitch-.25, .08, material, 0, y+pitch/2, .05, false);
      box(THREE, face, span, .19, .32, white, 0, y+pitch-.1, .14);
      for (let j = 0; j < count; j++) {
        box(THREE, face, .056, pitch-.18, .08, mats.metal, width*((j+.5)/count-.5), y+pitch/2, .11, false);
      }
    }
    for (let j = 0; j <= count; j++) {
      const x = width*(j/count-.5);
      box(THREE, face, .2, h, .36, white, x, h/2, .15);
    }
  });
  hub.add(theatre);

  // Leave room for the upper bridge at 26.55, the cut above it and
  // the roof slab. The entrance steps meet the exposed lower level.
  const low = { ...KUNKLE, baseM: 43 };
  const screen = mat(THREE, 0xa5a8aa);
  const block = buildHillsideHall(THREE, mats, getGroundY, low, white, (face, span, h, i) => {
    if (i === 2 || i === 6) {
      // Dark backing under a perforated precast screen. Thin ribs run
      // continuously across the openings to avoid hundreds of tiny holes.
      box(THREE, face, span-.12, h, .08, charcoal, 0, h/2, .05);
      for (let j = 0; j <= 9; j++) {
        box(THREE, face, .16, h, .1, screen, (span-.19)*(j/9-.5), h/2, .11, false);
      }
      for (let j = 0; j < 31; j++) {
        box(THREE, face, span, .21, .11, screen, 0, (j+.5)*h/31, .11, false);
      }
      return;
    }
    const long = span > 10;
    const pitch = h/6;
    const bays = long ? 5 : 2;
    const w = span-.4;
    for (let f = 0; f < 6; f++) {
      const y = pitch*f;
      box(THREE, face, w, pitch*.68, .1, blue, 0, y+pitch*.54, .065, false);
      box(THREE, face, span, .16, .32, white, 0, y+pitch-.08, .14);
      if (long && f > 0) {
        box(THREE, face, w, .29, .11, mats.tileGrey, 0, y+.27, .24, false);
        box(THREE, face, w, .07, .075, charcoal, 0, y+.53, .26, false);
      }
    }
    for (let j = 0; j <= bays; j++) {
      box(THREE, face, .21, h, .37, white, w*(j/bays-.5), h/2, .16);
    }
  });
  const stair = roofFrame(THREE, block, low, 429, 1974, 5);
  box(THREE, stair, 12.8, .69, 2.67, white, 0, .34, 0);
  box(THREE, stair, 12.45, .08, 2.39, mats.tileGrey, 0, .71, 0);
  hub.add(block);
  return hub;
}

function buildElmLibrary(THREE, mats, getGroundY) {
  const site = { ...MOORE, baseM: 21.5 };
  const lib = buildHillsideHall(THREE, { ...mats, stoneDark: mats.stoneRubble }, getGroundY, site, mats.libraryGrey,
    (face, span, h, i) => {
      // Cobble base and deep concrete screens on the three upper levels.
      const width = span - 0.2;
      box(THREE, face, width, 2.12, 0.19, mats.cobble, 0, 1.07, 0.1);
      box(THREE, face, width * 0.88, 1.18, 0.08, mats.glassDeep, 0, 1.24, 0.22);
      const count = Math.ceil(width / 1.08);
      const pitch = (h - 2.48) / 3;
      for (let j = 0; j < 3; j++) {
        const bottom = 2.25 + j * pitch;
        box(THREE, face, width, pitch * 0.83, 0.12, mats.glassDark, 0, bottom + pitch / 2, 0.07);
        box(THREE, face, width, .065, .17, mats.cream, 0, bottom + pitch/2, .22);
        box(THREE, face, span, 0.36, 0.47, mats.ribGrey, 0, bottom, 0.34);
      }
      for (let j = 0; j <= count; j++) {
        const x = (width - 0.15) * (j / count - 0.5);
        box(THREE, face, 0.09, h - 2.32, 0.38, mats.libraryGrey, x, (h + 2.12) / 2, 0.32);
      }
      if (i !== site.front) return;
      // The entrance is at the east end (431.4, 2081.2), near the
      // curved return. Follow the existing path grade at the threshold.
      const door = -8.22;
      box(THREE, face, 3.92, 2.14, .08, mats.glassDark, door, .89, .27);
      for (const side of [-1, 0, 1]) {
        box(THREE, face, .075, 2.14, .08, mats.cream, door + side*1.76, .89, .32);
      }
      box(THREE, face, 5.38, .19, 1.83, mats.tileWhite, door, 2.04, .91);
      for (const x of [-2.33, 2.33]) cyl(THREE, face, .13, .15, 2.3, mats.concrete, door+x, .81, 1.49);
    });
  const plant = roofFrame(THREE, lib, site, 440, 2063, site.front);
  box(THREE, plant, 4.6, 1.1, 3.2, mats.tileWhite, 0, .55, 0);
  box(THREE, plant, 2.8, 1.6, 2.4, mats.tileWhite, 5, .8, .4);
  box(THREE, plant, 1.6, .51, 1.4, mats.metal, 5, 1.85, .4, false);
  return lib;
}

// The linked C3 blocks have separate floor levels and share two end
// walls. The red sunshades and the open roof frames continue down the
// row. CUHK photos 49–51 and Lands surveys 336095–336097.
function buildTeachingRow(THREE, mats, getGroundY) {
  const row = new THREE.Group();
  row.name = 'chung-chi-teaching-row';
  const blocks = [
    { ...SINO, baseM:33.9, levels:8, party:[0], coreFace:16, door:11 },
    { ...CHEN, baseM:32.4, levels:9, party:[5,24], coreFace:2, door:13 },
    { ...WONG, baseM:33.9, levels:8, party:[21], coreFace:2, door:2 },
  ];
  for (const site of blocks) {
    const hall = buildHillsideHall(THREE, mats, getGroundY, site, mats.tileWhite,
      (face,span,h,i) => {
        if (site.party.includes(i)) return;
        const core = i === site.coreFace;
        const chenDoor = site.id===CHEN.id && core;
        const wongDoor = site.id===WONG.id && core;
        const portal = chenDoor ? -4.98 : 0;
        const pitch = (h-.5)/site.levels;
        const width = span-.22;
        const count = Math.max(1, Math.round(width/1.8));
        const bay = width/count;
        const rise = site.levels*pitch;
        // Narrow returns enclose the services. Leave solid ends against
        // the stair turrets rather than continuing a glass curtain wall.
        if (width<3.1) {
          for (let j=1;j<site.levels;j++) {
            box(THREE, face, width*.48,.47,.06,mats.glassDeep,0,(j+.58)*pitch,.05,false);
          }
          return;
        }
        for (let j=0;j<site.levels;j++) {
          const y = (j+.58)*pitch;
          const panes = j===0 && i===site.door ? mats.glassDark : mats.glassDeep;
          box(THREE,face,width,pitch*.48,.09,panes,0,y,.055,false);
          box(THREE,face,width,.055,.08,mats.mullion,0,y+.16,.12,false);
          if (j) {
            box(THREE,face,width,.13,.45,mats.oxide,0,y+pitch*.31,.2);
            box(THREE,face,width,.12,.1,mats.roseTile,0,y+pitch*.31,.43,false);
          }
        }
        for (let j=0;j<=count;j++) {
          const end = !j || j===count;
          // Recess the piers on the narrow northeast path.
          const recess = site.id===CHEN.id && (i===13 || i===14);
          const aboveDoor = (wongDoor || chenDoor) && Math.abs((j-count/2)*bay-portal)<1.7;
          const from = aboveDoor ? pitch*(wongDoor ? 3 : 2) : recess ? pitch : 0;
          box(THREE,face,end ? .19 : .073,rise-from,end ? .34 : .16,mats.tileWhite,
            (j-count/2)*bay,(rise+from)/2,.09,false);
        }
        if (!core) return;

        // Recess the entrance under a projecting tiled stair and service
        // bay. Start above the door to keep the pavement accessible.
        const w = bay*4;
        const x = chenDoor ? -4.15 : 0;
        // Wong Foo Yuan enters one level above Chen Kou Bun on the slope.
        const start = site.id===WONG.id ? 3 : site.id===CHEN.id ? 2 : 1;
        const base = Math.max(start*pitch,chenDoor ? 4.48 : 0);
        box(THREE,face,w,h-base,.56,mats.tileWhite,x,(h+base)/2,.3);
        if (start>1) {
          // Match the landings of place-49 and place-50-west.
          const sill=(wongDoor ? 15.55 : 13.49)-face.parent.position.y;
          const height=2.18;
          const canopy = Math.max(base+.18,sill+height);
          box(THREE,face,3.32,height,.05,mats.glassDark,portal,sill+height/2,.106);
          box(THREE,face,4.33,.16,1.32,mats.sand,portal,canopy,.64);
        }
        for (let j=start;j<site.levels;j++) {
          const y = (j+.54)*pitch;
          for (let k=0;k<4;k++) {
            const dx=x+bay*(k-1.5);
            box(THREE,face,bay*.64,pitch*.51,.08,mats.glassDark,dx,y,.61,false);
            box(THREE,face,bay*.69,.09,.18,mats.mullion,dx,y+.13,.67,false);
          }
        }
        // Concrete lattice over the roof plant. Its rails sit inside
        // the surveyed long wall and follow the rotation of each block.
        const run=span-1.3;
        box(THREE,face,run,.1,4.1,mats.slate,0,h+.09,-2.75);
        for (let j=0;j<=2;j++) {
          box(THREE,face,run,.19,.18,mats.salmon,0,h+.61,-.7-j*2.05);
        }
        for (let j=0;j<=4;j++) {
          const dx=(j-2)*run/4;
          box(THREE,face,.18,.19,4.28,mats.salmon,dx,h+.61,-2.75);
          for (const z of [-.7,-4.8]) box(THREE,face,.18,.6,.18,mats.trim,dx,h+.3,z);
        }
      });
    row.add(hall);
  }
  return row;
}

function buildLiKoonChun(THREE, mats, getGroundY) {
  const site = LI_KOON_CHUN;
  const hall = seatSurveyMass(THREE, getGroundY, site.roofSurvey, 1);
  hall.name = site.id;
  const { ground, local } = hall.userData;
  const h = site.h * SCALE;
  const soffit = 5.4 * SCALE;
  const drop = ground.maxY - ground.minY + 0.8;
  const base = site.base.map(([e, s]) => [(e - ground.east) * SCALE, (s - ground.south) * SCALE]);
  const wing = extrudeLocal(THREE, base, drop + soffit, mats.tileGrey);
  wing.position.y = -drop;
  hall.add(wing);

  // Columns sit along the outer edge, leaving the centre of the bay open.
  for (const [e, s] of [[268.8, 2191.6], [271.2, 2195.7], [273.5, 2199.8], [275.8, 2203.7]]) {
    box(THREE, hall, 0.26, drop + soffit, 0.26, mats.concrete,
      (e - ground.east) * SCALE, (soffit - drop) / 2, (s - ground.south) * SCALE);
  }
  const upper = extrudeLocal(THREE, local, h - soffit - 0.16, mats.cream);
  upper.position.y = soffit;
  hall.add(upper);
  const roof = extrudeLocal(THREE, local, 0.16, mats.roof);
  roof.name = site.id + '-roof';
  roof.position.y = h - 0.16;
  hall.add(roof);
  // Recessed bays on the open ends of the passage, away from the party walls.
  for (const i of [2, 8]) {
    const [x, z] = local[i];
    const [u, v] = local[(i + 1) % local.length];
    const span = Math.hypot(u - x, v - z);
    const face = new THREE.Group();
    face.position.set((x + u) / 2, soffit, (z + v) / 2);
    face.rotation.y = Math.atan2(z - v, u - x);
    hall.add(face);
    for (let j = 0; j < 6; j++) {
      box(THREE, face, span / 7.6, 1.26, 0.09, mats.glassDark, span * ((j + 0.5) / 6 - 0.5), 1.45, 0.04);
    }
    box(THREE, face, span, 0.16, 0.18, mats.maroon, 0, 0.27, 0.07);
  }
  return hall;
}

function buildHoTimBuilding(THREE, mats, getGroundY) {
  const site = HO_TIM;
  const hall = seatSurveyMass(THREE, getGroundY, site.roofSurvey, 2);
  hall.name = site.id;
  const { ground, local } = hall.userData;
  // Survey 267054 is 26.5 m above the 23.6 m datum at the low frontage.
  // Using the uphill corner for the base added four metres to the roof.
  // The lower roof breaks are estimates from the Lands aerial and CUHK
  // building 55 / AVSU entrance photos. Keep the original outer ring.
  const base = (23.6 - DATUM_M) * SCALE;
  hall.position.y = base;
  addSurveySkirt(THREE, hall, mats, local, { ...ground, maxY: base }, 1);
  const top = site.h * SCALE, main = top - 2.1, wing = 5.05;
  const join = local[11].map((v,i) => v + (local[12][i] - v) * .628);
  const body = [...local.slice(0,10), join, ...local.slice(12)];
  const annex = [...local.slice(9,12), join];
  for (const [ring, height] of [[body,main], [annex,wing]]) {
    hall.add(extrudeLocal(THREE, ring, height - .14, mats.cream));
    const roof = extrudeLocal(THREE, ring, .14, mats.roof);
    roof.position.y = height - .14;
    hall.add(roof);
  }

  // Local X follows the clockwise facade, Z points out into the court.
  function face(a,b) {
    const group = new THREE.Group();
    const dx=b[0]-a[0], dz=b[1]-a[1];
    group.position.set(a[0],0,a[1]);
    group.rotation.y = Math.atan2(-dz,dx);
    hall.add(group);
    return [group,Math.hypot(dx,dz)];
  }
  function bays(a,b,height,rows,skipLeft=0,skipRight=0,door=false) {
    const [wall,w] = face(a,b);
    box(THREE, wall, w,.19,.16, mats.tileWhite,w/2,height+.08,-.06);
    const width=w-skipLeft-skipRight;
    if (width<1.3) return;
    const count=Math.max(1,Math.round(width/1.85)), pitch=width/count;
    const middle=skipLeft+width/2;
    for (let j=0;j<rows;j++) {
      const y=height*(j+.5)/rows;
      box(THREE,wall,width,.16,.24,mats.tileWhite,middle,y+.74,.08);
      if (j===0) {
        // Red tiled plinth and lintel return along the front of the building.
        // Leave the stair landing free between the glazed doors.
        const gap=door ? 1.18 : 0;
        for (const side of [-1,1]) {
          const w=width/2-gap;
          box(THREE,wall,w,.51,.12,mats.roseTile,middle+side*(gap+w/2),.45,.04);
        }
        box(THREE,wall,width,.27,.24,mats.roseTile,middle,y+.8,.10);
      }
      for (let i=0;i<count;i++) {
        const x=skipLeft+(i+.5)*pitch;
        if (!j && (door && Math.abs(x-middle)<1.2 ||
            getGroundY(...worldXZ(wall,x)) > base+y-.32)) continue;
        box(THREE,wall,pitch-.34,1.08,.08,mats.glassDark,x,y,.045,false);
        box(THREE,wall,.055,1.08,.08,mats.trim,x,y,.1,false);
        box(THREE,wall,pitch-.32,.06,.08,mats.trim,x,y+.25,.1,false);
        box(THREE,wall,pitch-.2,.1,.25,mats.tileWhite,x,y-.56,.08);
        if (j>0 && rows===6 && i%2===0) {
          box(THREE,wall,.54,.28,.31,mats.tileGrey,x+.14,y-.46,.18,false);
          box(THREE,wall,.42,.17,.035,mats.slate,x+.14,y-.46,.342,false);
        }
      }
    }
    if (!door) return;
    // The steps and landing already belong to the walkable place-55 link.
    box(THREE,wall,2.25,1.96,.12,mats.glassDark,middle,1.15,.09);
    box(THREE,wall,.07,1.96,.07,mats.trim,middle,1.15,.17);
    for (const x of [middle-1.32,middle+1.32]) {
      box(THREE,wall,.27,2.24,1.06,mats.cream,x,1.12,.52);
    }
    box(THREE,wall,3.6,.55,1.56,mats.roseTile,middle,2.4,.74);
    for (const x of [-1,0,1]) {
      box(THREE,wall,.13,.13,1.32,mats.tileWhite,middle+x,2.1,.76);
    }
    box(THREE,wall,3.68,.09,1.6,mats.tileWhite,middle,2.71,.74);
  }
  function worldXZ(wall,x) {
    return [hall.position.x+wall.position.x+x*Math.cos(wall.rotation.y),
      hall.position.z+wall.position.z-x*Math.sin(wall.rotation.y)];
  }
  for (let i=0;i<local.length;i++) {
    if (i===11) {
      bays(local[i],join,wing,2);
      bays(join,local[12],main,6,0,3.55);
    } else if (i===9 || i===10) {
      bays(local[i],local[i+1],wing,2);
    } else {
      bays(local[i],local[(i+1)%local.length],main,6,i===12?3.55:0,0,i===3);
    }
  }

  // Square stair tower with five small corner lights and a white return.
  const [tower]=face(local[12],local[13]);
  box(THREE,tower,3.65,top,3.65,mats.tileWhite,1.72,top/2,-1.72);
  for (let j=0;j<5;j++) {
    const y=4.95+j*2.11;
    box(THREE,tower,1.05,.53,.08,mats.glassDark,.4,y,.13,false);
    box(THREE,tower,.08,.53,1.05,mats.glassDark,-.13,y,-.4,false);
  }
  box(THREE,tower,3.68,.53,.16,mats.roseTile,1.72,top-.36,.13);
  box(THREE,tower,.16,.53,3.6,mats.roseTile,-.12,top-.36,-1.72);
  // Rooftop plant and dark panel banks along the long teaching block.
  box(THREE,tower,3.1,1.16,3.2,mats.tileWhite,6.4,main+.58,-4.6);
  for (let row=0;row<4;row++) for (let col=0;col<8;col++) {
    box(THREE,tower,1.53,.13,1.08,mats.slate,9.25+col*1.62,main+.14,-2.8-row*1.19,false);
  }
  return hall;
}

// Post-war Chung Chi buildings use punched or divided windows. Keep
// mullions and the shallow projecting sill inside the pavement clearance.
function dividedWindows(THREE, face, mats, width, y, height, count, x=0, glassMat=mats.glassDeep) {
  box(THREE,face,width,height,.07,glassMat,x,y,.045,false);
  box(THREE,face,width,.06,.08,mats.mullion,x,y+height*.21,.1,false);
  for (let j=1;j<count;j++) {
    box(THREE,face,.064,height,.09,mats.mullion,x+width*(j/count-.5),y,.09,false);
  }
  box(THREE,face,width+.08,.08,.18,mats.coping,x,y-height/2,.08,false);
}

function buildLiWaiChun(THREE, mats, getGroundY) {
  // Low concrete frame and green corridor screens. The uphill ends
  // intersect the natural slope, leaving fewer exposed levels there.
  const site = { ...LI, baseM:39.7 };
  return buildHillsideHall(THREE, mats, getGroundY, site, mats.tileWhite, (face,span,h,i) => {
    const gallery = i===0 || i===8;
    const bays = Math.max(1,Math.round(span/2.25));
    const pitch=h/site.floors;
    for (let j=0;j<site.floors;j++) {
      const y=(j+.55)*pitch;
      if (i===1 || i===6) {
        box(THREE,face,span,.18,.09,mats.tileBlue,0,y,.05);
      } else {
        dividedWindows(THREE,face,mats,span-.25,y,pitch*.66,bays*2);
        box(THREE,face,span,.13,.29,mats.tileWhite,0,y+.7,.12);
        if (gallery && j>0) {
          box(THREE,face,span-.3,.41,.06,mats.greenRail,0,j*pitch+.31,.19);
          box(THREE,face,span-.3,.05,.1,mats.metal,0,j*pitch+.56,.19);
        }
      }
    }
    for (let k=0;k<=bays;k++) {
      const x=(span-.18)*(k/bays-.5);
      if (i===0 && Math.abs(x+12.1)<.72) continue; // Li Wai Chun entry landing
      box(THREE,face,.17,h,.32,mats.coping,x,h/2,.12);
    }
  });
}

function buildOrchidLodge(THREE, mats, getGroundY) {
  const site = { ...ORCHID, baseM:27 };
  return buildHillsideHall(THREE,mats,getGroundY,site,mats.cream,(face,span,h,i) => {
    box(THREE,face,span+.25,.12,.34,mats.coping,0,h,.08);
    if (i===0 || i===2) {
      // Alternating courses of local stone on the short garden ends.
      for (let row=0;row<8;row++) {
        const pieces=row%2 ? 4 : 5;
        const pitch=span/pieces;
        for (let k=0;k<pieces;k++) {
          const stone=[mats.stoneDark,mats.stoneRubble,mats.slate,mats.concrete][(k+row*3)%4];
          box(THREE,face,pitch-.035,h/8-.04,.09,stone,pitch*(k+.5)-span/2,(row+.5)*h/8,.05,false);
        }
      }
    } else {
      for (const y of [.55,1.55]) {
        dividedWindows(THREE,face,mats,span*.66,y*h/2,1.02,Math.ceil(span/1.4),0,mats.glassDark);
      }
    }
    if (i===site.front) {
      box(THREE,face,2.6,.17,1.06,mats.cream,0,2.08,.5);
      box(THREE,face,1.45,1.84,.1,mats.glassDark,0,.99,.16);
    }
  });
}

function academicFront(THREE, face, mats, span, h, levels, accent, wall, options = {}) {
  const width = span - 0.38;
  const pitch = (h - 0.42) / levels;
  const count = Math.max(1, Math.round(width / 1.85));
  for (let i = 0; i < levels; i++) {
    const y = 0.2 + pitch * (i + 0.5);
    box(THREE, face, width, pitch * 0.62, 0.08, mats.glassDeep, 0, y, 0.05, false);
    box(THREE, face, width, 0.12, 0.23, accent, 0, y + pitch * 0.37, 0.12, false);
    if (options.balcony && i > 0) {
      box(THREE, face, width, 0.09, 0.53, wall, 0, y - pitch / 2, 0.25);
      box(THREE, face, width, 0.07, 0.08, mats.metal, 0, y - pitch / 2 + 0.43, 0.49);
    }
  }
  const depth = options.balcony ? 0.55 : options.fins ? 0.4 : 0.13;
  for (let j = 0; j <= count; j++) {
    box(THREE, face, 0.13, h - 0.32, depth, wall,
      (width - 0.14) * (j / count - 0.5), h / 2, depth / 2 + 0.02);
  }
}

function academicRoof(THREE, hall, mats, site) {
  const plant = roofFrame(THREE, hall, site, ...site.core, site.front);
  box(THREE, plant, 3.2, 1.0, 1.9, mats.trim, 0, 0.5, 0);
  box(THREE, plant, 3.4, 0.14, 2.1, mats.cream, 0, 1.07, 0);
  for (let i = 0; i < 4; i++) {
    box(THREE, plant, 2.3, 0.08, 0.07, mats.slate, 0, 0.27 + i * 0.15, 0.97, false);
  }
  return hall;
}

function buildHuiYeungShing(THREE, mats, getGroundY) {
  const site = { ...HUI, baseM:36.3 };
  const tile = mat(THREE,0xcdb8b3);
  const hall = buildHillsideHall(THREE, mats, getGroundY, site, mats.tileWhite, (face,span,h,i) => {
    const bays=Math.max(1,Math.round(span/2.4));
    const pitch=h/site.floors;
    const atrium=i===11;
    box(THREE,face,span,pitch*3,.09,tile,0,pitch*1.5,.045);
    if (span<3.4) return;
    for (let j=0;j<site.floors;j++) {
      const y=(j+.54)*pitch;
      if (atrium && (j===1 || j===2)) continue;
      if (j<3) {
        for (let k=0;k<bays;k++) {
          dividedWindows(THREE,face,mats,span/bays*.58,y,1.08,2,span*((k+.5)/bays-.5));
        }
      } else {
        dividedWindows(THREE,face,mats,span-.4,y,1.04,bays*2);
        box(THREE,face,span-.23,.125,.32,mats.coping,0,y+.69,.15);
        box(THREE,face,span-.24,.095,.12,mats.pinkBand,0,y-.44,.18);
      }
    }
    if (!atrium) return;
    // The entrance tucked below the low projection faces the uphill walk.
    const x=span*.12;
    box(THREE,face,5.1,2.45,.11,mats.glassDark,x,4.05,.12);
    box(THREE,face,6.1,1.74,.94,tile,x,6.16,.46);
    for (let j=-1;j<=1;j++) {
      box(THREE,face,.95,.98,.1,mats.glassDark,x+j*1.26,6.16,.95);
      box(THREE,face,.065,1,.1,mats.mullion,x+j*1.26,6.16,1.01);
    }
  });
  return academicRoof(THREE,hall,mats,site);
}

function buildLeungKauKui(THREE, mats, getGroundY) {
  const site = LEUNG_KAU_KUI;
  const hall = buildHillsideHall(THREE, mats, getGroundY, site, mats.lkkPale, (face, span, h, i) => {
    const pitch = h / site.floors;
    const east = i === site.front || i === site.side;
    const w = span - 0.24;
    const bays = Math.max(2, Math.round(w / 1.46));
    for (let j = 0; j < site.floors; j++) {
      const y = pitch * (j + 0.5);
      box(THREE, face, w, pitch * 0.64, 0.09, mats.glassDeep, 0, y, 0.06);
      box(THREE, face, span, 0.17, east ? 0.24 : 0.4, mats.lkkGreen, 0, y + 0.71, 0.12);
      for (let k = 1; k < bays; k++) {
        box(THREE, face, 0.11, pitch * 0.72, 0.23, mats.lkkPale, w * (k / bays - 0.5), y, 0.14);
      }
    }
    if (i === site.front) {
      // Narrow roadside approach. Recess the glazing behind the jade band.
      box(THREE, face, 5.4, 2.14, 0.1, mats.glassLite, 0, 1.17, 0.24);
      box(THREE, face, 6, 0.31, 0.39, mats.lkkGreen, 0, 2.39, 0.19);
      for (const x of [-2.55, 0, 2.55]) box(THREE, face, 0.14, 2.22, 0.13, mats.lkkPale, x, 1.14, 0.32);
    }
  });
  return academicRoof(THREE, hall, mats, site);
}

function ccaSignMaterial(THREE) {
  if (typeof document === 'undefined') {
    return mat(THREE, 0xf4f1ea, { roughness: 0.55 });
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 168;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f3f0e8';
  ctx.fillRect(0, 0, 1024, 168);
  ctx.fillStyle = '#2c4d55';
  ctx.textAlign = 'center';
  ctx.font = 'bold 50px "WenQuanYi Micro Hei", "Noto Sans CJK TC", sans-serif';
  ctx.fillText('崇基學院行政樓', 512, 66);
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('CHUNG CHI COLLEGE ADMINISTRATION BUILDING', 512, 122);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.48, metalness: 0.04,
  });
}

function ccaPairedWindows(THREE, face, mats, span, y, height) {
  const pairs = Math.max(1, Math.round(span / 2.35));
  const step = (span - 0.28) / pairs;
  for (let j = 0; j < pairs; j++) {
    const x = step * (j - (pairs - 1) / 2);
    const frameW = Math.min(1.18, step * 0.72);
    box(THREE, face, frameW, height + 0.12, 0.07, mats.ccaTeal, x, y, 0.07, false);
    box(THREE, face, frameW * 0.4, height - 0.04, 0.05, mats.glassLite, x - frameW * 0.23, y, 0.12, false);
    box(THREE, face, frameW * 0.4, height - 0.04, 0.05, mats.glassLite, x + frameW * 0.23, y, 0.12, false);
    box(THREE, face, 0.045, height, 0.06, mats.ccaTeal, x, y, 0.14, false);
  }
}

function hallLocal(hall, east, south) {
  const [x, z] = surveyToScene(east, south);
  return [x - hall.position.x, z - hall.position.z];
}

function buildChungChiAdmin(THREE, mats, getGroundY) {
  // Keep the surveyed roof slab at 21.45. Six storeys read as five
  // teal-framed floors over the shaded ground-floor colonnade.
  const site = { ...ADMIN, baseM: 33.6, floors: 6 };
  const hall = buildHillsideHall(THREE, mats, getGroundY, site, mats.ccaWall, (face, span, h, i) => {
    const pitch = h / 6;
    const long = span >= 3.4;
    const colonnade = i === 10 || i === 20 || i === 21 || i === 22;
    if (long) {
      box(THREE, face, span - 0.12, pitch * 0.92, 0.16, mats.ccaRecess, 0, pitch * 0.46, 0.05, false);
      if (colonnade) {
        const cols = Math.max(2, Math.round(span / 2.6));
        for (let j = 0; j < cols; j++) {
          const x = (span - 0.5) * (j / (cols - 1) - 0.5);
          box(THREE, face, 0.18, pitch * 0.9, 0.18, mats.tileWhite, x, pitch * 0.45, 0.28);
        }
        box(THREE, face, span - 0.2, 0.07, 0.08, mats.railBlue, 0, pitch * 0.42, 0.4, false);
        box(THREE, face, span - 0.2, 0.05, 0.07, mats.railBlue, 0, pitch * 0.62, 0.4, false);
      }
      if (i === 0 || i === 11 || i === 20) {
        box(THREE, face, Math.min(2.4, span * 0.42), pitch * 0.72, 0.08, mats.glassLite, 0, pitch * 0.4, 0.18, false);
      }
    }
    for (let j = 1; j < 6; j++) {
      const y = pitch * (j + 0.52);
      if (span < 2.2) {
        box(THREE, face, Math.max(0.7, span - 0.3), pitch * 0.42, 0.07, mats.glassDeep, 0, y, 0.06, false);
      } else {
        ccaPairedWindows(THREE, face, mats, span, y, pitch * 0.46);
      }
      box(THREE, face, span, 0.11, 0.16, mats.ccaSlate, 0, pitch * j, 0.09, false);
    }
    box(THREE, face, span, 0.16, 0.22, mats.tileWhite, 0, h - 0.04, 0.08, false);
    if (i === 0 || i === 20 || i === 22) {
      box(THREE, face, span, 1.7, 0.14, mats.ccaWall, 0, -0.92, 0.04);
      if (span >= 2.4) ccaPairedWindows(THREE, face, mats, span, -0.88, 0.72);
    }
  });

  const corner = roofFrame(THREE, hall, site, 377.5, 2273.7, 0);
  const towerH = site.h * SCALE + 1.35;
  cyl(THREE, corner, 2.05, 2.12, towerH, mats.ccaWall, 0, -site.h * SCALE / 2 - 0.55, 0, 24);
  for (let j = 0; j < 6; j++) {
    const y = -site.h * SCALE * ((j + 0.48) / 6);
    for (const a of [-0.7, 0, 0.7]) {
      const slot = box(THREE, corner, 0.72, 0.28, 0.08, mats.glassDark,
        Math.sin(a) * 2.08, y, Math.cos(a) * 2.08, false);
      slot.rotation.y = a;
    }
    cyl(THREE, corner, 2.12, 2.12, 0.07, mats.ccaSlate, 0, y + 0.34, 0, 24);
  }
  cyl(THREE, corner, 2.18, 2.18, 0.16, mats.tileWhite, 0, 0.08, 0, 24);

  const roofY = site.h * SCALE;
  const [plantX, plantZ] = hallLocal(hall, 374.8, 2296.2);
  box(THREE, hall, 4.4, 1.2, 2.5, mats.tileWhite, plantX, roofY + 0.6, plantZ);
  box(THREE, hall, 4.7, 0.12, 2.75, mats.ccaWall, plantX, roofY + 1.24, plantZ);
  // Open rectangular concrete frame flush on the rectangular wing's east parapet,
  // south of the rounded cylinder so the fin rises from the rectangular corner.
  const [frameA0, frameA1] = hallLocal(hall, 385.35, 2286.55);
  const [frameB0, frameB1] = hallLocal(hall, 386.15, 2295.35);
  const frameYaw = Math.atan2(frameB0 - frameA0, frameB1 - frameA1);
  const frameLen = Math.hypot(frameB0 - frameA0, frameB1 - frameA1);
  const frameX = (frameA0 + frameB0) / 2;
  const frameZ = (frameA1 + frameB1) / 2;
  for (const t of [-0.5, 0.5]) {
    const px = frameX + Math.sin(frameYaw) * frameLen * t;
    const pz = frameZ + Math.cos(frameYaw) * frameLen * t;
    box(THREE, hall, 0.16, 1.88, 0.16, mats.tileWhite, px, roofY + 0.94, pz).rotation.y = frameYaw;
  }
  box(THREE, hall, 0.16, 0.16, frameLen, mats.tileWhite, frameX, roofY + 1.86, frameZ).rotation.y = frameYaw;
  box(THREE, hall, 0.18, 0.10, frameLen, mats.tileWhite, frameX, roofY + 0.06, frameZ).rotation.y = frameYaw;
  // Thin vertical portal fin from the outer rectangular parapet corner.
  const [finX, finZ] = hallLocal(hall, 385.55, 2285.85);
  box(THREE, hall, 0.09, 3.72, 0.16, mats.tileWhite, finX, roofY + 1.86, finZ).rotation.y = frameYaw;

  const signMat = ccaSignMaterial(THREE);
  if (signMat.map) signMat.side = THREE.DoubleSide;
  const [nx, nz] = surveyToScene(370.7, 2273.2);
  const [sx, sz] = surveyToScene(379.2, 2289.2);
  const northYaw = Math.atan2(nx - sx, nz - sz);
  const southYaw = Math.atan2(sx - nx, sz - nz);
  for (const [east, south, yaw, shift] of [
    [370.7, 2273.2, northYaw, -0.72],
    [379.2, 2289.2, southYaw, 0.78],
  ]) {
    const [lx, lz] = hallLocal(hall, east, south);
    const ox = Math.sin(yaw) * 0.52;
    const oz = Math.cos(yaw) * 0.52;
    const rx = Math.cos(yaw) * shift;
    const rz = -Math.sin(yaw) * shift;
    const signY = 2.02;
    const back = box(THREE, hall, 2.92, 0.52, 0.06, mats.tileWhite, lx + ox + rx, signY, lz + oz + rz);
    back.rotation.y = yaw;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.82, 0.46), signMat);
    board.position.set(
      lx + ox + rx + Math.sin(yaw) * 0.04,
      signY,
      lz + oz + rz + Math.cos(yaw) * 0.04,
    );
    board.rotation.y = yaw;
    addMesh(hall, board, false);
    const px = lx + Math.sin(yaw) * 0.16;
    const pz = lz + Math.cos(yaw) * 0.16;
    box(THREE, hall, 2.45, 0.12, 0.16, mats.tileWhite, px, 1.82, pz).rotation.y = yaw;
    for (const side of [-1.12, 1.12]) {
      const jx = px + Math.cos(yaw) * side;
      const jz = pz - Math.sin(yaw) * side;
      box(THREE, hall, 0.14, 1.78, 0.14, mats.tileWhite, jx, 0.90, jz);
    }
  }
  return hall;
}

function seatSlab(THREE, parent, getGroundY, east, south, w, d, h, material, yaw = 0, lift = 0.03) {
  const [x, z] = surveyToScene(east, south);
  const y = getGroundY(x, z);
  const slab = box(THREE, parent, w, h, d, material, x, y + h / 2 + lift, z, false);
  slab.rotation.y = yaw;
  return slab;
}

function paveSurvey(THREE, parent, getGroundY, points, width, material, height = 0.06, lift = 0.05, overlap = 0) {
  for (let i = 0; i < points.length - 1; i++) {
    const [e0, s0] = points[i];
    const [e1, s1] = points[i + 1];
    const [x0, z0] = surveyToScene(e0, s0);
    const [x1, z1] = surveyToScene(e1, s1);
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.25) continue;
    const y0 = getGroundY(x0, z0);
    const y1 = getGroundY(x1, z1);
    const slab = box(THREE, parent, width, height, len + overlap, material, (x0 + x1) / 2, (y0 + y1) / 2 + lift, (z0 + z1) / 2, false);
    slab.rotation.y = Math.atan2(x1 - x0, z1 - z0);
    slab.rotation.x = Math.atan2(y0 - y1, len);
  }
}

function addRailRun(THREE, parent, mats, getGroundY, points) {
  for (let i = 0; i < points.length - 1; i++) {
    const [e0, s0] = points[i];
    const [e1, s1] = points[i + 1];
    const [x0, z0] = surveyToScene(e0, s0);
    const [x1, z1] = surveyToScene(e1, s1);
    const len = Math.hypot(x1 - x0, z1 - z0);
    const y0 = getGroundY(x0, z0);
    const y1 = getGroundY(x1, z1);
    const yaw = Math.atan2(x1 - x0, z1 - z0);
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    const my = (y0 + y1) / 2;
    const rail = box(THREE, parent, 0.05, 0.05, len, mats.metal, mx, my + 0.92, mz, false);
    rail.rotation.y = yaw;
    const posts = Math.max(2, Math.round(len / 1.15));
    for (let j = 0; j <= posts; j++) {
      const t = j / posts;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      box(THREE, parent, 0.05, 0.95, 0.05, mats.metal, x, getGroundY(x, z) + 0.48, z, false);
    }
  }
}

function buildChungChiAdminGrounds(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'chung-chi-admin-grounds';

  // Continuous red-brick sidewalk covering the Pond Crescent pavement,
  // with a low curb at the road edge and lawn left inland of the walk.
  const pondWalk = [
    [385.19, 2272.62], [386.29, 2275.52], [387.40, 2278.42], [388.50, 2281.32],
    [389.61, 2284.22], [390.86, 2287.09], [392.08, 2289.29], [393.36, 2291.59],
    [394.64, 2293.89], [397.18, 2297.42], [399.58, 2299.82], [402.18, 2302.42],
    [404.78, 2305.02], [408.56, 2308.14], [412.03, 2310.84], [415.76, 2313.74],
    [419.49, 2316.64],
  ];
  paveSurvey(THREE, g, getGroundY, pondWalk, 1.34, mats.brickWalk, 0.035, 0.48, 0.42);
  paveSurvey(THREE, g, getGroundY, [
    [386.03, 2272.30], [387.13, 2275.20], [388.24, 2278.10], [389.34, 2281.00],
    [390.45, 2283.90], [391.64, 2286.65], [392.87, 2288.85], [394.14, 2291.15],
    [395.42, 2293.45], [397.82, 2296.78], [400.22, 2299.18], [402.82, 2301.78],
    [405.42, 2304.38], [409.11, 2307.43], [412.58, 2310.13], [416.31, 2313.03],
    [420.04, 2315.93],
  ], 0.16, mats.brickCurb, 0.11, 0.51, 0.32);
  // Tidy landing apron on the flat ground at the stair foot, not on the treads.
  seatSlab(THREE, g, getGroundY, 388.20, 2283.20, 1.90, 1.40, 0.035, mats.brickWalk, 0.38, 0.48);
  seatSlab(THREE, g, getGroundY, 389.05, 2282.40, 1.75, 0.14, 0.10, mats.brickCurb, 0.38, 0.51);

  const myrtles = [
    [381.4, 2276.4, 0.92], [382.2, 2282.6, 1.02], [383.0, 2288.4, 0.96],
    [384.2, 2294.6, 1.05], [386.0, 2300.4, 0.98], [388.6, 2306.0, 1.04],
    [392.6, 2311.4, 0.94], [380.8, 2273.2, 0.88], [380.0, 2271.6, 0.9],
    [382.6, 2285.6, 0.95], [385.2, 2297.4, 1.02], [390.8, 2308.6, 0.97],
  ];
  for (const [e, s, sc] of myrtles) {
    const [x, z] = surveyToScene(e, s);
    addCrapeMyrtle(THREE, g, mats, x, getGroundY(x, z), z, sc);
  }
  for (const [e, s, sc] of [
    [381.8, 2279.8, 1.05], [383.2, 2291.2, 0.95], [385.6, 2302.8, 1.1],
    [389.6, 2309.2, 0.92], [354.2, 2296.4, 0.88], [360.6, 2303.8, 0.9],
    [389.6, 2315.0, 1.08], [396.8, 2320.4, 0.96],
  ]) {
    const [x, z] = surveyToScene(e, s);
    addShrub(THREE, g, mats, x, getGroundY(x, z), z, sc);
  }

  const [sx, sz] = surveyToScene(383.8, 2268.6);
  const sy = getGroundY(sx, sz);
  box(THREE, g, 0.95, 0.72, 0.95, mats.tileWhite, sx, sy + 0.36, sz);
  const gold = new THREE.Mesh(new THREE.TorusKnotGeometry(0.38, 0.11, 56, 10), mats.gold);
  gold.position.set(sx, sy + 1.18, sz);
  gold.rotation.x = 0.55;
  addMesh(g, gold, true);

  addRailRun(THREE, g, mats, getGroundY, [
    [361.6, 2270.4], [362.4, 2278.2], [363.2, 2286.4], [363.8, 2293.6],
  ]);
  addRailRun(THREE, g, mats, getGroundY, [
    [391.8, 2282.4], [393.6, 2291.2], [395.2, 2300.4],
  ]);

  const [rx, rz] = surveyToScene(357.8, 2298.1);
  const ry = getGroundY(rx, rz) + 1.440;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.70, 0.92, 72), mats.roadPaint);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(rx, ry, rz);
  addMesh(g, ring, false);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + 0.22;
    for (let k = 0; k < 6; k++) {
      const t = a + k * 0.13;
      const seg = box(THREE, g, 0.11, 0.003, 0.16, mats.roadPaint,
        rx + Math.sin(t) * 0.48, ry + 0.002, rz + Math.cos(t) * 0.48, false);
      seg.rotation.y = t + Math.PI / 2;
    }
    const tip = a + 0.82;
    const head = box(THREE, g, 0.22, 0.003, 0.14, mats.roadPaint,
      rx + Math.sin(tip) * 0.48, ry + 0.002, rz + Math.cos(tip) * 0.48, false);
    head.rotation.y = tip + Math.PI / 2 + 0.78;
  }

  for (const [e, s, yaw] of [[353.6, 2295.4, 0.7], [362.8, 2303.2, -0.9]]) {
    const [x, z] = surveyToScene(e, s);
    const y = getGroundY(x, z);
    box(THREE, g, 0.08, 1.35, 0.08, mats.metal, x, y + 0.68, z, false);
    const board = box(THREE, g, 0.72, 0.95, 0.06, mats.tileWhite, x, y + 1.42, z, false);
    board.rotation.y = yaw;
  }

  // Seat the Esther Lee podium against CCA with a short retaining run.
  paveSurvey(THREE, g, getGroundY, [
    [382.4, 2314.6], [388.6, 2318.8], [396.2, 2324.4], [404.8, 2330.6],
  ], 1.2, mats.step);
  for (const [e, s] of [[386.4, 2316.8], [393.8, 2322.2], [401.6, 2328.4]]) {
    seatSlab(THREE, g, getGroundY, e, s, 2.8 * SCALE, 0.42 * SCALE, 0.55, mats.brickCurb, 0.55);
  }
  return g;
}

function buildSouthHouse(THREE, mats, getGroundY, site) {
  return buildHillsideHall(THREE, mats, getGroundY, site, mats.cream, (face, span, h) => {
    // Narrow end walls face one another across the service gaps.
    if (span < 3.1) return;
    const bays = Math.max(2, Math.floor(span / 1.6));
    const width = span / bays;
    for (let i = 0; i < bays; i++) {
      const x = (i - (bays - 1) * 0.5) * width;
      for (const y of [h * 0.28, h * 0.74]) {
        box(THREE, face, width * 0.65, 0.82, 0.04, mats.glassDeep, x, y, 0.025, false);
      }
    }
    box(THREE, face, span - 0.14, 0.09, 0.09, mats.sandstone, 0, h * 0.5, 0.04);
  });
}

function buildWenLinTang(THREE, mats, getGroundY) {
  // The steps reach a middle level at scene y 39.44. The narrow dark
  // stair windows project at the corners of the otherwise plain wings.
  const site = { ...WEN, baseM: 80.8 };
  return buildHillsideHall(THREE, mats, getGroundY, site, mats.tileWhite, (face, span, h, i) => {
    const pitch = h/3;
    if (i === 11) {
      box(THREE, face, 2.49, 2.02, .08, mats.glassDark, 1.42, pitch+.92, .05);
      for (const side of [-1, 0, 1]) {
        box(THREE, face, .09, 2.07, .12, mats.slate, 1.42+side*1.13, pitch+.93, .09);
      }
      box(THREE, face, 2.75, .14, .67, mats.slate, 1.42, pitch+2.02, .32);
      return;
    }
    if (span < 4) return;
    const stair = i === 7 || i === 16;
    if (stair) {
      const x = span*.29;
      box(THREE, face, 1.02, h-.32, .4, mats.slate, x, h/2, .19);
      for (let k = 0; k < 6; k++) {
        box(THREE, face, .84, .66, .06, mats.glassDark, x, (k+.5)*h/6, .41, false);
      }
    }
    for (let k = 0; k < 3; k++) {
      const y = (k+.55)*pitch;
      const x = -span*.25;
      box(THREE, face, .89, .97, .08, mats.glassDeep, x, y, .06, false);
      box(THREE, face, 1.06, .09, .19, mats.tileWhite, x, y-.5, .1);
    }
  });
}

function buildTheologyBuilding(THREE, mats, getGroundY) {
  // Survey 29804. The pale stair tower and horizontal gallery screens
  // are prominent in the Theology entrance view (CUHK building 53).
  const site = { ...THEOLOGY, baseM: 56.3 };
  const screen = mat(THREE, 0x92928b);
  const block = buildHillsideHall(THREE, mats, getGroundY, site, mats.cream, (face, span, h, i) => {
    const front = i === 14;
    if (span < 7) {
      if (span > 4) {
        for (let j = 0; j < 14; j++) {
          box(THREE, face, span-.64, .1, .21, screen, 0, h-1-j*.36, .1, false);
        }
      }
      return;
    }
    const pitch = h/site.floors;
    const bays = Math.floor(span/2.58);
    const step = (span-.25)/bays;
    for (let j = 0; j < bays; j++) {
      const x = step*(j-(bays-1)/2);
      if (front && j < 2) continue;
      for (let f = 0; f < site.floors; f++) {
        if (front && f < 2 && Math.abs(x+1.26) < 2.5) continue;
        const y = pitch*(f+.57);
        box(THREE, face, step-.14, 1.04, .09, mats.glassDark, x, y, .05, false);
        box(THREE, face, .08, 1.04, .1, mats.mullion, x, y, .11, false);
      }
    }
    const width = front ? span-2*step : span;
    for (let f = front ? 2 : 1; f < site.floors; f++) {
      const x = (span-width)/2;
      box(THREE, face, width, .21, .68, mats.tileWhite, x, pitch*f, .31);
      for (let j = 0; j < 3; j++) {
        box(THREE, face, width, .09, .14, screen, x, pitch*f+.24+j*.19, .53, false);
      }
    }
    box(THREE, face, width, .23, .76, mats.tileWhite, (span-width)/2, h-.09, .37);
    if (!front) return;
    box(THREE, face, 2*step, h, .45, mats.tileWhite, step-span/2, h/2, .2);
    const x = -1.26;
    box(THREE, face, 3.68, 2.15, .08, mats.glassDark, x, 2.22, .05);
    for (const side of [-1,0,1]) {
      box(THREE, face, .09, 2.17, .1, mats.tileWhite, x+side*1.77, 2.22, .12);
    }
    box(THREE, face, 4.6, .2, 1.17, mats.tileWhite, x, 3.39, .53);
  });
  return academicRoof(THREE, block, mats, site);
}

function buildAcademicOne(THREE, mats, getGroundY) {
  // CUHK photo 41. Open balcony stacks and a pale slab end with
  // regularly spaced windows distinguish this building from the labs.
  const site = { ...ACADEMIC_ONE, baseM: 54.2 };
  const block = buildHillsideHall(THREE, mats, getGroundY, site, mats.tileWhite, (face, span, h, i) => {
    const balconies = i === 0 || i === 6;
    const pitch = h/site.floors;
    const bays = Math.max(1, Math.round(span/2.7));
    const step = (span-.28)/bays;
    for (let f = 0; f < site.floors; f++) {
      const y = f*pitch;
      box(THREE, face, span, .11, .18, mats.cream, 0, y+pitch-.07, .07);
      for (let j = 0; j < bays; j++) {
        const x = step*(j-(bays-1)/2);
        if (i === 8 && !f) continue;
        const gallery = balconies && j%2 === 0 && f;
        box(THREE, face, gallery ? step-.32 : 1.22, gallery ? 1.43 : 1.03, .09, mats.glassDark, x, y+pitch*.55, .06, false);
        box(THREE, face, .07, 1.07, .1, mats.metal, x, y+pitch*.55, .12, false);
        if (gallery) {
          box(THREE, face, step, .13, 1.02, mats.tileWhite, x, y, .5);
          box(THREE, face, step, .46, .1, mats.tileWhite, x, y+.27, .93);
          for (const side of [-1,1]) box(THREE, face, .1, .46, .9, mats.tileWhite, x+side*(step/2-.05), y+.27, .46);
        } else {
          box(THREE, face, .46, .33, .31, mats.metal, x+.36, y+pitch*.39, .15, false);
        }
      }
    }
    if (i !== 8) return;
    box(THREE, face, 2.58, 2.05, .07, mats.glassDark, .64, .83, .04);
    box(THREE, face, 3.34, .15, .89, mats.tileWhite, .64, 1.89, .43);
  });
  return academicRoof(THREE, block, mats, site);
}

function buildLadyShawHall(THREE, mats, getGroundY) {
  return buildLadyShaw(THREE, mats, getGroundY, LADY_SHAW);
}

function buildAcademicCore(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'chung-chi-academic-core';
  addChungChiNeighbours(THREE, g, mats, getGroundY);
  g.add(buildTeachingRow(THREE, mats, getGroundY));
  g.add(buildLiKoonChun(THREE, mats, getGroundY));
  g.add(buildOrchidLodge(THREE, mats, getGroundY));
  g.add(buildHoTimBuilding(THREE, mats, getGroundY));
  g.add(buildHuiYeungShing(THREE, mats, getGroundY));
  g.add(buildLeungKauKui(THREE, mats, getGroundY));
  g.add(buildChungChiAdmin(THREE, mats, getGroundY));
  g.add(buildChungChiAdminGrounds(THREE, mats, getGroundY));
  g.add(buildWenLinTang(THREE, mats, getGroundY));
  for (const site of SOUTH_HOUSES) g.add(buildSouthHouse(THREE, mats, getGroundY, site));
  g.add(buildTheologyBuilding(THREE, mats, getGroundY));
  g.add(buildLiWaiChun(THREE, mats, getGroundY));
  g.add(buildLadyShawHall(THREE, mats, getGroundY));
  g.add(buildAcademicOne(THREE, mats, getGroundY));

  // Hillside walk paving and cartoon trees framing Chung Chi academic core.
  const walk = [
    [286, 1868], [330, 1854], [360, 1828], [270, 1704],
  ];
  for (let i = 0; i < walk.length - 1; i++) {
    const [x0, z0] = surveyToScene(walk[i][0], walk[i][1]);
    const [x1, z1] = surveyToScene(walk[i + 1][0], walk[i + 1][1]);
    const y0 = getGroundY(x0, z0);
    const y1 = getGroundY(x1, z1);
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    // Skip the long jumps between disconnected paving runs so no tan ribbons
    // cut diagonally across the grass from Esther Lee Building.
    if (len < 0.4 || len > 28) continue;
    const slab = box(THREE, g, 1.35, 0.06, len, mats.pave, (x0 + x1) / 2, (y0 + y1) / 2 + 0.06, (z0 + z1) / 2, false);
    slab.rotation.y = Math.atan2(dx, dz);
  }

  const trees = [
    [262, 2148, 1.15], [248, 2188, 1.05], [317, 2157, 1.2], [318, 2198, 1.1],
    [342, 2173, 1.25], [367, 2202, 1.05], [312, 2278, 1.18], [364, 2269, 1.08],
    [366, 2244, 1.12], [286, 2238, 1.0], [237, 2214, 1.22], [404, 2054, 1.16],
    [482, 2038, 1.1], [438, 1988, 1.04], [404, 2308, 1.2], [448, 2347, 1.08],
    [372, 2388, 1.14], [263, 1866, 1.18], [322, 1864, 1.06], [358, 1928, 1.22],
    [292, 1948, 1.1], [236, 1688, 1.16], [308, 1672, 1.24], [262, 1718, 1.08],
    [283, 1823, 1.12], [292, 1826, 1.2], [423, 1793, 1.05],
  ];
  for (const [e, s, sc] of trees) {
    const [x, z] = surveyToScene(e, s);
    addTree(THREE, g, mats, x, getGroundY(x, z), z, sc);
  }
  return g;
}

const LAKE_RING = [
  [463, 2120], [460, 2128], [459, 2130], [449, 2123], [454, 2118], [458, 2114],
  [463, 2109], [466, 2104], [470, 2100], [475, 2097], [481, 2095], [486, 2094],
  [492, 2094], [536, 2095], [542, 2096], [551, 2098], [562, 2103], [575, 2112],
  [586, 2120], [594, 2127], [595, 2139], [590, 2150], [581, 2165], [579, 2174],
  [583, 2184], [581, 2194], [577, 2201], [575, 2207], [576, 2217], [578, 2226],
  [580, 2241], [580, 2257], [566, 2256], [565, 2242], [565, 2221], [563, 2191],
  [561, 2179], [553, 2168], [540, 2158], [525, 2150], [506, 2146], [487, 2147],
  [454, 2154], [446, 2152], [438, 2146], [436, 2138], [441, 2130], [449, 2128],
  [457, 2132], [461, 2135], [493, 2133], [499, 2134], [504, 2133], [507, 2128],
  [509, 2124], [510, 2116], [509, 2112], [508, 2111], [505, 2108], [499, 2107],
  [495, 2106], [489, 2106], [484, 2106], [478, 2107], [473, 2109], [469, 2112],
  [465, 2116],
];
const PAVILION = { e: 496.62, s: 2120.83 };
const ARCH = [[474, 2133], [474, 2150]];
const CROOKED = [[551, 2168], [562, 2165], [569, 2162], [571, 2151], [573, 2141], [584, 2137], [595, 2133]];
const LEGACY_LAKESIDE = [
  'lake-ad-excellentiam-edge',
  'lakeside-willows',
  'arched-bridge',
  'crooked-bridge',
  'lions-pavilion',
];

function lakeRingFromHelpers(helpers) {
  const data = helpers.campusData || helpers.data || helpers.campus || null;
  const ring = data && data.lake && data.lake[0];
  return ring && ring.length >= 3 ? ring : LAKE_RING;
}

function lakeWaterY(getGroundY, ring) {
  const [cx, cz] = surveyToScene(516, 2148);
  const interior = getGroundY(cx, cz);
  const pavilion = getGroundY(...surveyToScene(PAVILION.e, PAVILION.s));
  let shoreMin = Infinity;
  for (const [e, s] of ring) {
    const [x, z] = surveyToScene(e, s);
    shoreMin = Math.min(shoreMin, getGroundY(x, z));
  }
  const bed = Number.isFinite(interior) ? interior : shoreMin;
  const waterY = Math.max(0.18, bed + 0.42);
  return Math.min(waterY, pavilion - 0.08);
}

function pavilionRoofGeometry(THREE, radius, rise, kick, sides = 18) {
  const positions = [];
  const indices = [];
  const rings = 8;
  for (let r = 0; r <= rings; r++) {
    const t = r / rings;
    const rad = radius * t;
    const y = rise * (1 - t) + kick * Math.pow(t, 2.8);
    for (let s = 0; s <= sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      const corner = s % 3 === 0;
      const rr = rad * (1 + 0.05 * t);
      positions.push(Math.cos(a) * rr, y + (corner ? kick * 0.28 * t : 0), Math.sin(a) * rr);
    }
  }
  const stride = sides + 1;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < sides; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function addStoneBalustrade(THREE, parent, mats, x0, z0, x1, z1, y, width) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  for (const side of [-1, 1]) {
    const ox = Math.cos(yaw) * side * width;
    const oz = -Math.sin(yaw) * side * width;
    const rail = box(THREE, parent, 0.12, 0.1, len, mats.shoreLite, (x0 + x1) / 2 + ox, y + 0.82, (z0 + z1) / 2 + oz, false);
    rail.rotation.y = yaw;
    const posts = Math.max(2, Math.round(len / 0.95));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      box(THREE, parent, 0.14, 0.86, 0.14, mats.shoreStone, x0 + dx * t + ox, y + 0.44, z0 + dz * t + oz, false);
    }
  }
}

function buildLakeAdExcellentiam(THREE, mats, getGroundY, helpers) {
  const g = new THREE.Group();
  g.name = 'w4a-lake-ad-excellentiam';
  const ring = lakeRingFromHelpers(helpers);
  const waterY = lakeWaterY(getGroundY, ring);
  let cx = 0;
  let cz = 0;
  const sceneRing = ring.map(([e, s]) => {
    const [x, z] = surveyToScene(e, s);
    cx += x;
    cz += z;
    return [x, z];
  });
  cx /= sceneRing.length;
  cz /= sceneRing.length;

  const shape = new THREE.Shape();
  sceneRing.forEach((p, i) => {
    if (i === 0) shape.moveTo(p[0], -p[1]);
    else shape.lineTo(p[0], -p[1]);
  });
  shape.closePath();
  const water = new THREE.Mesh(new THREE.ShapeGeometry(shape), mats.jade);
  water.rotateX(-Math.PI / 2);
  water.position.y = waterY + 0.14;
  water.receiveShadow = true;
  water.userData.noCast = true;
  g.add(water);

  const inner = new THREE.Mesh(new THREE.CircleGeometry(4.6, 24), mats.jadeDeep);
  inner.rotateX(-Math.PI / 2);
  inner.position.set(cx, waterY + 0.16, cz);
  addMesh(g, inner, false);
  cyl(THREE, g, 0.08, 0.12, 1.15, mats.shoreLite, cx, waterY + 0.7, cz, 8, false);
  const spray = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), mats.glassLite);
  spray.position.set(cx, waterY + 1.35, cz);
  spray.scale.set(1.4, 0.45, 1.4);
  addMesh(g, spray, false);

  for (let i = 0; i < sceneRing.length; i++) {
    const a = sceneRing[i];
    const b = sceneRing[(i + 1) % sceneRing.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.18) continue;
    const yaw = Math.atan2(dx, dz);
    const mx = (a[0] + b[0]) / 2;
    const mz = (a[1] + b[1]) / 2;
    const nx = Math.cos(yaw);
    const nz = -Math.sin(yaw);
    const outward = ((mx - cx) * nx + (mz - cz) * nz) >= 0 ? 1 : -1;
    const ground = Math.max(getGroundY(mx, mz), waterY);
    const wall = box(THREE, g, 0.48, 0.62, len + 0.06, mats.shoreStone, mx, waterY + 0.16, mz, false);
    wall.rotation.y = yaw;
    const coping = box(THREE, g, 0.7, 0.12, len + 0.08, mats.shoreLite, mx, Math.max(ground, waterY) + 0.32, mz, false);
    coping.rotation.y = yaw;
    const walk = box(
      THREE, g, 1.45, 0.07, len + 0.04, mats.paveLite,
      mx + nx * outward * 1.05, Math.max(ground, waterY) + 0.4, mz + nz * outward * 1.05, false,
    );
    walk.rotation.y = yaw;
    if (i % 3 === 0) {
      const step = box(
        THREE, g, 1.15, 0.12, 0.55, mats.step,
        mx + nx * outward * 1.85, Math.max(ground, waterY) + 0.28, mz + nz * outward * 1.85, false,
      );
      step.rotation.y = yaw;
    }
    if (i % 4 === 0) {
      box(
        THREE, g, 0.55, 0.42, Math.min(1.6, len), mats.hedge,
        mx + nx * outward * 2.15, Math.max(ground, waterY) + 0.58, mz + nz * outward * 2.15, false,
      ).rotation.y = yaw;
    }
  }
  g.userData.waterY = waterY;
  return g;
}

function buildLionsPavilion(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'w4a-lions-pavilion';
  const [x, z] = surveyToScene(PAVILION.e, PAVILION.s);
  const y = getGroundY(x, z) + 0.12;
  g.position.set(x, y, z);
  g.scale.setScalar(1.22);

  cyl(THREE, g, 3.95, 4.15, 0.46, mats.shoreStone, 0.12, 0.2, 0.28, 20);
  cyl(THREE, g, 2.95, 2.95, 0.12, mats.paveLite, 0, 0.4, 0, 20, false);
  box(THREE, g, 4.4, 0.2, 2.5, mats.shoreLite, 1.95, 0.2, 1.75, false);
  for (let i = 0; i < 4; i++) {
    box(THREE, g, 2.7, 0.12, 0.55, mats.step, 2.6, 0.08 + i * 0.1, 2.6 + i * 0.42, false);
  }

  const colR = 1.92;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    cyl(THREE, g, 0.15, 0.17, 2.45, mats.vermilion, Math.cos(a) * colR, 1.58, Math.sin(a) * colR, 12);
    box(THREE, g, 0.22, 0.18, 0.22, mats.vermilion, Math.cos(a) * colR, 2.84, Math.sin(a) * colR, false);
  }
  cyl(THREE, g, 2.28, 2.36, 0.16, mats.vermilion, 0, 2.9, 0, 18, false);
  cyl(THREE, g, 2.72, 2.78, 0.12, mats.glazeDeep, 0, 3.04, 0, 18, false);

  const roof = new THREE.Mesh(pavilionRoofGeometry(THREE, 3.28, 1.95, 0.72, 18), mats.glaze);
  roof.position.y = 3.08;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);
  const under = new THREE.Mesh(pavilionRoofGeometry(THREE, 3.08, 1.72, 0.56, 18), mats.vermilion);
  under.position.y = 2.98;
  addMesh(g, under, false);

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const tip = box(THREE, g, 0.26, 0.12, 1.05, mats.glaze, Math.cos(a) * 3.12, 3.22, Math.sin(a) * 3.12, false);
    tip.rotation.y = -a + Math.PI / 2;
    tip.rotation.x = -0.78;
    const ridge = box(THREE, g, 0.1, 0.08, 2.85, mats.glazeDeep, Math.cos(a) * 1.42, 4.05, Math.sin(a) * 1.42, false);
    ridge.rotation.y = -a;
    ridge.rotation.x = -0.5;
  }
  cyl(THREE, g, 0.1, 0.16, 0.58, mats.glazeDeep, 0, 5.18, 0, 8);
  cyl(THREE, g, 0.24, 0.24, 0.14, mats.vermilion, 0, 5.52, 0, 8, false);
  return g;
}

function buildArchedBridge(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'w4a-arched-bridge';
  const [x0, z0] = surveyToScene(ARCH[0][0], ARCH[0][1]);
  const [x1, z1] = surveyToScene(ARCH[1][0], ARCH[1][1]);
  const y0 = getGroundY(x0, z0);
  const y1 = getGroundY(x1, z1);
  const waterY = lakeWaterY(getGroundY, LAKE_RING);
  const base = Math.max(y0, y1, waterY + 0.08);
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  const segs = 24;
  for (let i = 0; i < segs; i++) {
    const tm = (i + 0.5) / segs;
    const rise = 1.55 * Math.sin(Math.PI * tm);
    const slab = box(THREE, g, 2.35, 0.16, len / segs + 0.05, mats.shoreLite, 0, 0, 0);
    slab.userData.walkDeck = true;
    slab.position.set(x0 + dx * tm, base + 0.62 + rise, z0 + dz * tm);
    slab.rotation.y = yaw;
    const soffit = box(THREE, g, 2.1, 0.22, len / segs + 0.03, mats.shoreStone, 0, 0, 0, false);
    soffit.position.set(x0 + dx * tm, base + 0.28 + rise * 0.32, z0 + dz * tm);
    soffit.rotation.y = yaw;
  }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(len * 0.46, 0.24, 10, 28, Math.PI), mats.shoreLite);
  arch.position.set((x0 + x1) / 2, base + 0.14, (z0 + z1) / 2);
  arch.rotation.y = yaw + Math.PI / 2;
  arch.rotation.z = Math.PI;
  addMesh(g, arch);
  addStoneBalustrade(THREE, g, mats, x0, z0, x1, z1, base + 1.28, 1.12);
  return g;
}

function buildCrookedBridge(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'w4a-crooked-bridge';
  for (let i = 0; i < CROOKED.length - 1; i++) {
    const [x0, z0] = surveyToScene(CROOKED[i][0], CROOKED[i][1]);
    const [x1, z1] = surveyToScene(CROOKED[i + 1][0], CROOKED[i + 1][1]);
    const waterY = lakeWaterY(getGroundY, LAKE_RING);
    const y = Math.max(getGroundY(x0, z0), getGroundY(x1, z1), waterY) + 0.72;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    const deck = box(THREE, g, 2.05, 0.14, len, mats.shoreLite, (x0 + x1) / 2, y, (z0 + z1) / 2);
    deck.rotation.y = yaw;
    deck.userData.walkDeck = true;
    const wall = box(THREE, g, 2.2, 0.28, len, mats.shoreStone, (x0 + x1) / 2, y - 0.16, (z0 + z1) / 2, false);
    wall.rotation.y = yaw;
    addStoneBalustrade(THREE, g, mats, x0, z0, x1, z1, y, 0.96);
    if (i > 0) {
      box(THREE, g, 2.85, 0.14, 2.85, mats.shoreLite, x0, y, z0).userData.walkDeck = true;
      cyl(THREE, g, 0.28, 0.32, 0.68, mats.shoreStone, x0, y - 0.4, z0, 8);
    }
  }
  return g;
}

function buildLakesideAccents(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'w4a-lakeside-accents';
  const willows = [
    [448, 2148, 0.92], [470, 2102, 0.86], [520, 2098, 0.95], [568, 2110, 0.9],
    [590, 2148, 0.84], [448, 2186, 0.96], [442, 2134, 0.8], [455, 2168, 0.88],
    [478, 2118, 0.82], [545, 2106, 0.9], [530, 2144, 0.78],
  ];
  const banyans = [
    [512, 2092, 0.95], [584, 2128, 0.88], [446, 2184, 0.84], [598, 2188, 0.92],
    [488, 2108, 0.8], [444, 2194, 0.86],
  ];
  for (const [e, s, sc] of willows) {
    const [x, z] = surveyToScene(e, s);
    addWillow(THREE, g, mats, x, getGroundY(x, z), z, sc * 1.15);
  }
  for (const [e, s, sc] of banyans) {
    const [x, z] = surveyToScene(e, s);
    addBanyan(THREE, g, mats, x, getGroundY(x, z), z, sc * 1.12);
  }
  return g;
}

// Called once the lower and Chung Chi models share a parent. Waiting
// for a timer can leave the old shore in the collision index on slow boots.
// The west entrance steps drop to Chung Chi Road, but the grass bank in
// front of the wall sits above that landing. Cut the stair corridor so the
// treads and the paved landing stay visible down to the kerb.
export function gradeHoSinHangEntrance(campusRoot, landmarkRoot) {
  const mesh = campusRoot?.getObjectByName('cuhk-terrain');
  const hall = landmarkRoot?.getObjectByName('ho-sin-hang-engineering');
  const pos = mesh?.geometry?.attributes?.position;
  if (!pos || !hall) return;
  let face = null;
  hall.traverse((obj) => { if (obj.userData?.hoEntrance) face = obj; });
  if (!face) return;
  hall.updateMatrixWorld(true);
  const yaw = face.rotation.y;
  const origin = face.getWorldPosition(face.position.clone());
  const ox = Math.sin(yaw);
  const oz = Math.cos(yaw);
  const tx = Math.cos(yaw);
  const tz = -Math.sin(yaw);
  const cutY = hall.position.y - 2.05;
  let dirty = false;
  for (let i = 0; i < pos.count; i++) {
    const dx = pos.getX(i) - origin.x;
    const dz = pos.getZ(i) - origin.z;
    const along = dx * ox + dz * oz;
    const across = dx * tx + dz * tz;
    if (along < 0.2 || along > 6.85 || Math.abs(across) > 4.6) continue;
    const y = pos.getY(i);
    const side = Math.max(0, Math.abs(across) - 3.55) / 1.05;
    const end = along > 6.15 ? (along - 6.15) / 0.7 : 0;
    const blend = Math.min(1, Math.max(side, end));
    const next = cutY * (1 - blend) + y * blend;
    if (next < y - 0.01) {
      pos.setY(i, next);
      dirty = true;
    }
  }
  if (!dirty) return;
  pos.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
  mesh.geometry.computeBoundingSphere();
}

export function hideLegacyLakeside(root) {
  root.traverse(obj => {
    if (LEGACY_LAKESIDE.includes(obj.name)) obj.visible = false;
  });
}

function resolveLabelPositions(getGroundY) {
  return CHUNG_CHI_ACADEMIC_LABELS.map((label) => {
    const [x, , z] = label.pos;
    const y = getGroundY(x, z) + label.heightM * SCALE;
    return { ...label, pos: [x, y, z] };
  });
}

/**
 * Build the Chung Chi Academic & Engineering Corridor hero group.
 * @param {typeof import('three')} THREE
 * @param {{ getGroundY?: (x:number,z:number)=>number, campusData?: object, terrain?: object, sampler?: object }} helpers
 */
export function createChungChiAcademicLandmarks(THREE, helpers = {}) {
  const getGroundY = resolveGroundY(helpers);
  const mats = makePalette(THREE);
  const root = new THREE.Group();
  root.name = 'cuhk-chung-chi-academic-landmarks';
  root.add(buildEngineeringPair(THREE, mats, getGroundY));
  root.add(buildEstherLee(THREE, mats, getGroundY));
  root.add(buildPommerenke(THREE, mats, getGroundY));
  root.add(buildElmLibrary(THREE, mats, getGroundY));
  root.add(buildAcademicCore(THREE, mats, getGroundY));
  root.add(buildLakeAdExcellentiam(THREE, mats, getGroundY, helpers));
  root.add(buildLionsPavilion(THREE, mats, getGroundY));
  root.add(buildArchedBridge(THREE, mats, getGroundY));
  root.add(buildCrookedBridge(THREE, mats, getGroundY));
  root.add(buildLakesideAccents(THREE, mats, getGroundY));
  root.add(buildChapel(THREE));
  root.userData.exclusions = CHUNG_CHI_ACADEMIC_EXCLUSIONS;
  root.userData.labels = resolveLabelPositions(getGroundY);
  root.userData.getGroundY = getGroundY;
  return root;
}

export function pointInExclusion(east, south, pad = 1.2) {
  for (const item of CHUNG_CHI_ACADEMIC_EXCLUSIONS) {
    const [e0, s0, e1, s1] = item.surveyBox;
    if (east >= e0 - pad && east <= e1 + pad && south >= s0 - pad && south <= s1 + pad) {
      return item.id;
    }
  }
  return null;
}
