/**
 * Photo-accurate cartoon-3D landmarks for CUHK Chung Chi College.
 * Standalone Three.js ES module. Scene frame matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 * Survey coordinates are LAE/Explorer east-south metres.
 *
 * Architecture follows CUHK / Wikimedia photographs: Lake Ad Excellentiam
 * jade water, Lions Pavilion glazed roof, Crooked and Arched bridges,
 * Chung Chi Chapel gable and cross tower, Ho Tim, Esther Lee, Pommerenke,
 * Sino Building, Elisabeth Luce Moore Library, Theology and Administration.
 */
import { harbourSite, buildHillsideHall, roofFrame } from './survey-building.js';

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
  hoSinHang: [
    [280, 1879], [280, 1895], [273, 1895], [272, 1916], [269, 1916], [270, 1938],
    [302, 1938], [302, 1922], [310, 1921], [310, 1918], [308, 1918], [307, 1899],
    [315, 1899], [315, 1895], [312, 1895], [311, 1879], [284, 1882], [284, 1879],
  ],
  mong: [
    [368, 1917], [368, 1877], [361, 1877], [361, 1875], [345, 1874], [345, 1877],
    [337, 1877], [337, 1886], [334, 1887], [334, 1904], [337, 1905], [337, 1917],
  ],
  mongPodium: [
    [368, 1867], [407, 1877], [410, 1884], [408, 1874], [371, 1880], [368, 1875],
  ],
  estherLee: [
    [433, 2386], [421, 2363], [423, 2362], [411, 2338], [406, 2332], [404, 2334],
    [398, 2322], [385, 2329], [419, 2393], [425, 2390], [428, 2396], [430, 2396],
    [429, 2390], [430, 2387],
  ],
  leeHysan: [
    [404, 2313], [401, 2314], [401, 2316], [405, 2318], [404, 2321], [392, 2315],
    [386, 2314], [379, 2318], [400, 2359], [410, 2375], [408, 2376], [428, 2413],
    [431, 2414], [431, 2408], [435, 2414], [432, 2417], [428, 2418], [431, 2424],
    [436, 2425], [441, 2433], [450, 2428], [436, 2404], [442, 2401], [436, 2391],
    [439, 2385], [443, 2375], [442, 2351], [438, 2340], [436, 2340], [433, 2334],
    [431, 2333], [429, 2335], [431, 2339], [425, 2329], [417, 2321],
  ],
  pommerenke: [
    [418.0, 2011.0], [434.0, 1995.0], [455.0, 1974.0], [458.0, 1971.0], [474.0, 1987.0],
    [462.0, 1999.0], [479.0, 2018.0], [451.0, 2032.0], [437.0, 2016.0], [430.0, 2023.0],
  ],
  elmLibrary: [
    [412, 2089], [463, 2065], [467, 2071], [474, 2063], [475, 2058], [473, 2052],
    [463, 2056], [459, 2048], [463, 2046], [460, 2041], [402, 2069],
  ],
  shawHall: [
    [257.3, 1649.8], [267.5, 1649.8], [267.5, 1646.4], [293.3, 1646.5], [293.2, 1658.4],
    [300.9, 1658.4], [300.7, 1676.1], [296.8, 1676.1], [296.7, 1687.1], [247.2, 1686.8],
    [247.3, 1675], [253.4, 1675], [253.5, 1671.2], [257.1, 1671.2],
  ],
  sino: [
    [272, 2196], [291, 2186], [289, 2183], [286, 2185], [280, 2175], [295, 2166],
    [289, 2156], [279, 2162], [276, 2161], [271, 2160], [257, 2168], [270, 2189],
  ],
  chenKouBun: [
    [272, 2196], [276, 2200], [293, 2231], [312, 2221], [316, 2202], [310, 2191],
    [299, 2197], [294, 2201], [289, 2192], [291, 2186],
  ],
  hoTim: [
    [353, 2231], [365, 2223], [368, 2217], [362, 2207], [357, 2210], [348, 2195],
    [375, 2180], [368, 2169], [326, 2193], [341, 2220], [349, 2229], [352, 2228],
  ],
  liWaiChun: [
    [273, 2234], [239, 2175], [229, 2181], [264, 2240], [269, 2237], [289, 2274],
    [300, 2267], [279, 2231],
  ],
  ladyShaw: [
    [219.6, 1840], [278.9, 1840.9], [278.7, 1830.2], [278.1, 1789.4], [288.1, 1783.7],
    [287.9, 1778.9], [279.9, 1770.6], [275, 1769.8], [270.5, 1774.7], [217, 1775.7],
    [217.2, 1790.3], [219.5, 1792.6],
  ],
  academic1: [
    [281.0, 1953.0], [314.0, 1953.0], [314.0, 1979.0], [281.0, 1979.0],
  ],
  runRunShawScience: [
    [418, 1789], [370, 1786], [349, 1795], [319, 1820], [314, 1828], [323, 1844],
    [355, 1820], [378, 1810], [420, 1807], [420, 1798],
  ],
  leungKauKui: [
    [-155.0, 1647.0], [-164.0, 1641.0], [-167.0, 1648.0], [-169.0, 1647.0], [-171.0, 1651.0],
    [-169.0, 1652.0], [-174.0, 1667.0], [-179.0, 1678.0], [-180.0, 1683.0], [-180.0, 1692.0],
    [-181.0, 1692.0], [-180.0, 1706.0], [-182.0, 1708.0], [-181.0, 1710.0], [-182.0, 1711.0],
    [-181.0, 1712.0], [-183.0, 1713.0], [-179.0, 1720.0], [-169.0, 1720.0], [-169.0, 1718.0],
    [-166.0, 1713.0], [-167.0, 1712.0], [-166.0, 1708.0], [-169.0, 1706.0], [-169.0, 1684.0],
  ],
  wenLinTang: [
    [346.0, 2444.0], [352.0, 2439.0], [347.0, 2433.0], [349.0, 2430.0], [344.0, 2425.0],
    [342.0, 2426.0], [338.0, 2422.0], [340.0, 2420.0], [329.0, 2409.0], [321.0, 2417.0],
    [322.0, 2418.0], [321.0, 2419.0], [328.0, 2426.0], [327.0, 2427.0], [328.0, 2430.0],
    [330.0, 2430.0], [332.0, 2428.0], [340.0, 2439.0],
  ],
  theology: [
    [172.0, 2004.0], [175.0, 2008.0], [179.0, 2004.0], [182.0, 2006.0], [180.0, 2008.0],
    [182.0, 2010.0], [184.0, 2008.0], [186.0, 2010.0], [188.0, 2008.0], [186.0, 2006.0],
    [188.0, 2004.0], [186.0, 2002.0], [184.0, 2004.0], [181.0, 2000.0], [180.0, 2000.0],
    [221.0, 1954.0], [213.0, 1947.0], [210.0, 1949.0], [211.0, 1950.0], [207.0, 1954.0],
    [205.0, 1952.0], [206.0, 1950.0], [204.0, 1948.0], [203.0, 1950.0], [202.0, 1949.0],
    [199.0, 1952.0], [204.0, 1957.0], [184.0, 1980.0], [185.0, 1981.0], [168.0, 1999.0],
    [172.0, 2003.0], [173.0, 2002.0],
  ],
};

/**
 * Generic OSM / survey extrusions the main map should hide so these hero
 * models stay unique. Each item exposes surveyBox
 * [eastMin, southMin, eastMax, southMax] and the matching scene AABB.
 */
export const CHUNG_CHI_ACADEMIC_EXCLUSIONS = [
  exclusion('ho-sin-hang-engineering', 'Ho Sin-Hang Engineering Building', ringBox(267, 1877, 317, 1940), RINGS.hoSinHang),
  exclusion('william-mong-engineering', 'William M.W. Mong Engineering Building', ringBox(332, 1872, 370, 1919), RINGS.mong),
  exclusion('mong-engineering-podium', 'Mong Engineering podium', ringBox(366, 1865, 412, 1892), RINGS.mongPodium),
  exclusion('esther-lee-building', 'Esther Lee Building', ringBox(383, 2320, 435, 2398), RINGS.estherLee),
  exclusion('lee-hysan-concert-hall', 'Lee Hysan Concert Hall', ringBox(377, 2311, 452, 2435), RINGS.leeHysan),
  exclusion('pommerenke-student-centre', 'Pommerenke Student Centre', ringBox(416, 1969, 481, 2034), RINGS.pommerenke),
  exclusion('pommerenke-wing-a', 'Pommerenke west wing', ringBox(427, 1984, 465, 2026)),
  exclusion('pommerenke-wing-b', 'Pommerenke east wing', ringBox(445, 1994, 476, 2033)),
  exclusion('pommerenke-wing-c', 'Pommerenke north wing', ringBox(442, 1970, 475, 2001)),
  exclusion('pommerenke-wing-d', 'Pommerenke south wing', ringBox(416, 1998, 453, 2030)),
  exclusion('elm-library', 'Elisabeth Luce Moore Library', ringBox(400, 2039, 477, 2091), RINGS.elmLibrary),
  exclusion('sir-run-run-shaw-hall', 'Sir Run Run Shaw Hall', ringBox(245, 1644, 303, 1690), RINGS.shawHall),
  exclusion('shaw-hall-west-annex', 'Shaw Hall west annex', ringBox(246, 1645, 257, 1675)),
  exclusion('sino-building', 'Sino Building', ringBox(255, 2154, 301, 2198), RINGS.sino),
  exclusion('chen-kou-bun', 'Chen Kou Bun Building', ringBox(270, 2184, 322, 2233), RINGS.chenKouBun),
  exclusion('ho-tim-building', 'Ho Tim Building', ringBox(324, 2167, 377, 2233), RINGS.hoTim),
  surveyedExclusion(HUI),
  exclusion('li-wai-chun', 'Li Wai Chun Building', ringBox(227, 2173, 302, 2276), RINGS.liWaiChun),
  exclusion('chung-chi-admin-annex', 'Chung Chi academic annex', ringBox(251, 2187, 280, 2216)),
  exclusion('lady-shaw-building', 'Lady Shaw Building', ringBox(215, 1768, 290, 1843), RINGS.ladyShaw),
  exclusion('academic-building-1', 'Academic Building No. 1', ringBox(274, 1951, 316, 1984), RINGS.academic1),
  exclusion('run-run-shaw-science', 'Run Run Shaw Science Building', ringBox(312, 1784, 422, 1846), RINGS.runRunShawScience),
  exclusion('leung-kau-kui', 'Leung Kau Kui Building', ringBox(-186, 1638, -152, 1724), RINGS.leungKauKui),
  surveyedExclusion(ADMIN),
  exclusion('wen-lin-tang', 'Wen Lin Tang', ringBox(318, 2406, 356, 2448), RINGS.wenLinTang),
  exclusion('theology-building', 'Theology Building', ringBox(164, 1944, 224, 2014), RINGS.theology),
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
  labelAt('shaw-hall', 'Sir Run Run Shaw Hall', 273.7, 1666.3, 22, { band: 'mid', priority: 5 }),
  labelAt('sino', 'Sino Building', 278.9, 2172.6, 34, { band: 'mid', priority: 6 }),
  labelAt('hui-yeung-shing', 'Hui Yeung Shing Building', 340.9, 2269.5, 38, { band: 'mid', priority: 7 }),
  labelAt('ho-tim', 'Ho Tim Building', 355.1, 2210.1, 30, { band: 'mid', priority: 8 }),
  labelAt('elm-library', 'Elisabeth Luce Moore Library', 438.5, 2065.0, 20, { band: 'mid', priority: 9 }),
  labelAt('lady-shaw', 'Lady Shaw Building', 258.2, 1793.2, 32, { band: 'mid', priority: 10 }),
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

function box(THREE, parent, w, h, d, material, x, y, z, cast = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return addMesh(parent, mesh, cast);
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
    pinkBand: mat(THREE, 0xc9898a, { roughness: 0.66 }),
    salmon: mat(THREE, 0xd7a08c, { roughness: 0.7 }),
    stoneRubble: mat(THREE, 0x8d8680, { roughness: 0.88 }),
    libraryGrey: mat(THREE, 0x9aa0a4, { roughness: 0.78 }),
    ribGrey: mat(THREE, 0x8d9398, { roughness: 0.82 }),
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
    chapelStone: mat(THREE, 0x8a8174, { roughness: 0.88 }),
    chapelWhite: mat(THREE, 0xf1f3f4, { roughness: 0.58 }),
    stained: new THREE.MeshStandardMaterial({
      color: 0x6aa0c8,
      roughness: 0.18,
      metalness: 0.08,
      emissive: 0x3d6f9a,
      emissiveIntensity: 0.22,
      transparent: true,
      opacity: 0.88,
    }),
    stainedAmber: new THREE.MeshStandardMaterial({
      color: 0xc9a15a,
      roughness: 0.2,
      metalness: 0.06,
      emissive: 0x8a5a22,
      emissiveIntensity: 0.18,
      transparent: true,
      opacity: 0.86,
    }),
    stainedRuby: new THREE.MeshStandardMaterial({
      color: 0xa84a58,
      roughness: 0.2,
      metalness: 0.06,
      emissive: 0x6a2430,
      emissiveIntensity: 0.16,
      transparent: true,
      opacity: 0.86,
    }),
    breeze: mat(THREE, 0xd8c7a4, { roughness: 0.78 }),
    cobble: mat(THREE, 0x8f877c, { roughness: 0.9 }),
    willow: mat(THREE, 0x3d6a38, { roughness: 0.88 }),
    willowLite: mat(THREE, 0x5a8a4a, { roughness: 0.86 }),
    banyan: mat(THREE, 0x4a7340, { roughness: 0.86 }),
    hedge: mat(THREE, 0x4d7a3c, { roughness: 0.9 }),
    mosaicBlue: mat(THREE, 0x6d8eaa, { roughness: 0.52 }),
    finCream: mat(THREE, 0xddd4c4, { roughness: 0.7 }),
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

function addEggCrate(THREE, parent, local, mats, y0, floors, floorH) {
  for (let i = 0; i < local.length; i++) {
    const a = local[i];
    const b = local[(i + 1) % local.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 2.2) continue;
    const yaw = Math.atan2(dx, dz);
    const nx = Math.cos(yaw);
    const nz = -Math.sin(yaw);
    const cols = Math.max(2, Math.round(len / 1.15));
    for (let f = 0; f < floors; f++) {
      const y = y0 + f * floorH + floorH * 0.5;
      for (let c = 0; c < cols; c++) {
        const t = (c + 0.5) / cols;
        const px = a[0] + dx * t + nx * 0.05;
        const pz = a[1] + dz * t + nz * 0.05;
        const pane = box(THREE, parent, 0.06, floorH * 0.4, 0.68, mats.glassDark, px - nx * 0.08, y, pz - nz * 0.08, false);
        pane.rotation.y = yaw;
        const fin = box(THREE, parent, 0.22, floorH * 0.78, 0.34, mats.libraryGrey, a[0] + dx * (c / cols) + nx * 0.22, y, a[1] + dz * (c / cols) + nz * 0.22, false);
        fin.rotation.y = yaw;
      }
      const band = box(THREE, parent, 0.38, 0.2, len + 0.08, mats.ribGrey, (a[0] + b[0]) / 2 + nx * 0.24, y + floorH * 0.42, (a[1] + b[1]) / 2 + nz * 0.24, false);
      band.rotation.y = yaw;
    }
  }
}

function buildEngineeringTower(THREE, mats, getGroundY, spec) {
  const g = new THREE.Group();
  g.name = spec.name;
  const placed = placeGroup(getGroundY, spec.ring);
  g.position.set(placed.x, placed.y, placed.z);
  const h = spec.heightM * SCALE;
  const podiumH = spec.podiumH ?? 2.4;
  const podiumRing = spec.ring === RINGS.mong
    ? placed.local
    : placed.local.map(([x, z]) => [x * 1.08, z * 1.08]);
  const podium = extrudeLocal(THREE, podiumRing, podiumH, mats.sandstone);
  g.add(podium);
  const shaft = extrudeLocal(THREE, placed.local, h - podiumH, spec.wall || mats.sand);
  shaft.position.y = podiumH;
  g.add(shaft);
  addRoofCap(THREE, g, placed.local, h, mats);
  const floors = spec.floors;
  addEdgeWindows(THREE, g, placed.local, {
    y0: podiumH + 0.35,
    floors,
    floorH: (h - podiumH - 1.1) / floors,
    glassMat: spec.glass || mats.glassDeep,
    mullionMat: mats.mullion,
    bandMat: mats.trim,
  });
  addPenthouses(THREE, g, mats, spec.penthouses || [[0, 0, 4.2, 3.4, 1.5], [3.2, -2.1, 2.4, 2.2, 1.1]], h);
  if (spec.core) {
    box(THREE, g, spec.core[0], h * 0.92, spec.core[1], mats.concrete, spec.core[2], podiumH + h * 0.46, spec.core[3]);
  }
  g.userData.top = h;
  return g;
}

function buildHoSinHang(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'ho-sin-hang-engineering';
  const tower = buildEngineeringTower(THREE, mats, getGroundY, {
    name: 'ho-sin-hang-tower',
    ring: RINGS.hoSinHang,
    heightM: 55.7,
    floors: 10,
    podiumH: 2.8,
    wall: mats.sandstone,
    glass: mats.glassDeep,
    penthouses: [[-1.4, 1.2, 5.2, 3.8, 1.7], [3.6, -2.4, 2.8, 2.4, 1.2], [-4.2, -1.6, 2.2, 2.0, 1.0]],
    core: [3.4, 4.6, 6.4, 2.2],
  });
  g.add(tower);

  // Bookcase-like sandstone fins on the long west facade.
  const fins = new THREE.Group();
  fins.position.copy(tower.position);
  const local = localRing(RINGS.hoSinHang);
  let west = local[0];
  for (const p of local) if (p[0] < west[0]) west = p;
  for (let i = 0; i < 8; i++) {
    box(THREE, fins, 0.28, 24.2, 0.42, mats.warm, west[0] - 0.18, 15.4, west[1] + 2.2 + i * 2.15, false);
  }
  g.add(fins);

  // Stepped plaza toward Chung Chi Road.
  const [px, pz] = surveyToScene(286, 1946);
  const py = getGroundY(px, pz);
  for (let i = 0; i < 5; i++) {
    box(THREE, g, 16, 0.18, 1.5, i % 2 ? mats.step : mats.paveLite, px, py + 0.1 + i * 0.16, pz + i * 0.7, false);
  }
  return g;
}

function buildMongEngineering(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'william-mong-engineering';
  const tower = buildEngineeringTower(THREE, mats, getGroundY, {
    name: 'mong-engineering-tower',
    ring: RINGS.mong,
    heightM: 54.5,
    floors: 11,
    podiumH: 3.1,
    wall: mats.cream,
    glass: mats.glass,
    penthouses: [[0.4, 0.6, 4.6, 3.2, 1.6], [-3.1, 2.2, 2.5, 2.1, 1.15]],
    core: [2.8, 3.8, -5.2, -1.4],
  });
  g.add(tower);

  // The tower's own surveyed ring is the only ground-floor solid. Do not
  // extrude the separate triangular approach polygon over University Avenue.
  const podium = new THREE.Group();
  podium.name = 'mong-engineering-podium';
  tower.add(podium);
  addEdgeWindows(THREE, podium, localRing(RINGS.mong), {
    y0: 0.28,
    floors: 1,
    floorH: 2.48,
    glassMat: mats.glassDeep,
    mullionMat: mats.metal,
    bandMat: mats.trim,
  });
  return g;
}

function buildEngineeringBridge(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'engineering-footbridge';
  const a = surveyToScene(316.5, 1906);
  const b = surveyToScene(333.5, 1896);
  const y0 = getGroundY(a[0], a[1]);
  const y1 = getGroundY(b[0], b[1]);
  const deckY = Math.max(y0, y1) + 16.8;
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  const mx = (a[0] + b[0]) / 2;
  const mz = (a[1] + b[1]) / 2;
  const deck = box(THREE, g, 2.4, 0.22, len + 0.4, mats.paveLite, mx, deckY, mz);
  deck.rotation.y = yaw;
  const glassL = box(THREE, g, 0.08, 1.15, len, mats.glassLite, mx, deckY + 0.7, mz, false);
  glassL.rotation.y = yaw;
  glassL.position.x += Math.cos(yaw) * 1.15;
  glassL.position.z -= Math.sin(yaw) * 1.15;
  const glassR = box(THREE, g, 0.08, 1.15, len, mats.glassLite, mx, deckY + 0.7, mz, false);
  glassR.rotation.y = yaw;
  glassR.position.x -= Math.cos(yaw) * 1.15;
  glassR.position.z += Math.sin(yaw) * 1.15;
  const roof = box(THREE, g, 2.7, 0.12, len + 0.5, mats.canopy, mx, deckY + 1.45, mz, false);
  roof.rotation.y = yaw;
  for (const t of [0.18, 0.5, 0.82]) {
    const x = a[0] + dx * t;
    const z = a[1] + dz * t;
    const gy = getGroundY(x, z);
    cyl(THREE, g, 0.18, 0.22, deckY - gy - 0.1, mats.concrete, x, gy + (deckY - gy) / 2, z, 8);
  }
  return g;
}

function buildEstherLee(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'esther-lee-building';

  const hall = new THREE.Group();
  hall.name = 'esther-lee-block';
  const placed = placeGroup(getGroundY, RINGS.estherLee);
  hall.position.set(placed.x, placed.y, placed.z);
  const podium = extrudeLocal(THREE, placed.local.map(([x, z]) => [x * 1.08, z * 1.08]), 3.4, mats.stone);
  hall.add(podium);
  addPhotoFacade(THREE, hall, placed.local, {
    y0: 0.35, floors: 2, floorH: 1.45, glassMat: mats.glassDark, mullionMat: mats.tileWhite,
    bandMat: mats.railBlue, wallMat: mats.stone, balcony: true, railMat: mats.railBlue,
  });
  const body = extrudeLocal(THREE, placed.local, 16.4, mats.tileWhite);
  body.position.y = 3.4;
  hall.add(body);
  addRoofCap(THREE, hall, placed.local, 19.9, mats);
  addParapetCoping(THREE, hall, placed.local, 19.92, mats, mats.tileWhite);
  addPhotoFacade(THREE, hall, placed.local, {
    y0: 3.7, floors: 8, floorH: 1.9, glassMat: mats.glassDeep, mullionMat: mats.tileWhite,
    bandMat: mats.tileGrey, wallMat: mats.tileWhite, balcony: true, railMat: mats.railBlue, louver: true,
  });
  addSunFins(THREE, hall, placed.local, mats.tileWhite, 3.8, 15.4, 1.35);
  addPenthouses(THREE, hall, mats, [[0.4, -1.2, 3.4, 2.6, 1.2], [-3.6, 1.4, 2.2, 1.8, 0.9]], 19.9);
  addWindowGrid(THREE, hall, mats, 8.4, 14.6, 6.2, 11.4, mats.glassDeep, 6, 8);
  addWindowGrid(THREE, hall, mats, 14.8, 13.6, 4.8, 11.2, mats.glassLite, 8, 7);
  addCantileverCanopy(THREE, hall, mats, 7.8, 3.4, -1.6, 3.55, 6.4);
  box(THREE, hall, 2.2, 17.4, 2.4, mats.tileWhite, -6.2, 11.2, -1.4);
  box(THREE, hall, 1.3, 15.2, 0.1, mats.glassDeep, -6.2, 11.0, -0.12, false);

  // Photo: stepped hillside teaching slab with glass-and-stone bands overlooking Chung Chi.
  for (let i = 0; i < 4; i++) {
    box(THREE, hall, 7.6 - i * 0.55, 0.22, 3.2, mats.tileWhite, -2.4, 4.4 + i * 3.7, 5.6 - i * 0.35, false);
    box(THREE, hall, 7.2 - i * 0.55, 1.15, 0.08, mats.glassLite, -2.4, 5.15 + i * 3.7, 7.15 - i * 0.35, false);
  }
  const curve = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 8.6, 18, 1, false, 0, Math.PI * 0.72), mats.tileWhite);
  curve.position.set(4.8, 8.2, -3.4);
  curve.rotation.y = 0.55;
  addMesh(hall, curve);
  box(THREE, hall, 3.6, 7.8, 0.1, mats.glassDeep, 6.4, 8.2, -1.6, false);

  // Photo: white stair tower with stacked circular blue-rail balconies.
  const [tx, tz] = surveyToScene(428.4, 2394.2);
  const stair = new THREE.Group();
  stair.position.set(tx - placed.x, 0, tz - placed.z);
  box(THREE, stair, 2.4, 18.6, 2.6, mats.tileWhite, 0, 9.4, 0);
  box(THREE, stair, 1.5, 3.4, 0.18, mats.tileWhite, 0, 20.2, 0);
  box(THREE, stair, 0.18, 3.4, 1.6, mats.tileWhite, 0.7, 20.2, 0);
  for (let i = 0; i < 8; i++) {
    const y = 4.2 + i * 1.85;
    cyl(THREE, stair, 1.55, 1.55, 0.12, mats.tileWhite, 1.55, y, 0, 16, false);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.05, 6, 18, Math.PI * 1.15), mats.railBlue);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(1.55, y + 0.42, 0);
    addMesh(stair, rail, false);
  }
  hall.add(stair);
  g.add(hall);

  const concert = new THREE.Group();
  concert.name = 'lee-hysan-concert-hall';
  const cPlace = placeGroup(getGroundY, RINGS.leeHysan);
  concert.position.set(cPlace.x, cPlace.y, cPlace.z);
  const cBody = extrudeLocal(THREE, cPlace.local, 8.6, mats.cream);
  concert.add(cBody);
  addRoofCap(THREE, concert, cPlace.local, 8.7, mats);
  addEdgeWindows(THREE, concert, cPlace.local, {
    y0: 1.1,
    floors: 3,
    floorH: 2.15,
    glassMat: mats.glass,
    mullionMat: mats.mullion,
    bandMat: mats.trim,
  });
  // Concert-hall drum facing the Chung Chi entrance.
  const [dx, dz] = surveyToScene(430, 2398);
  const drumX = dx - cPlace.x;
  const drumZ = dz - cPlace.z;
  cyl(THREE, concert, 5.4, 5.8, 7.4, mats.sandstone, drumX, 3.8, drumZ, 20);
  cyl(THREE, concert, 5.6, 5.6, 0.28, mats.trim, drumX, 7.6, drumZ, 20, false);
  cyl(THREE, concert, 4.6, 4.8, 1.3, mats.glassDeep, drumX, 4.4, drumZ, 20, false);
  g.add(concert);

  // Shaded entrance colonnade and plaza steps toward the bus hub.
  const [ex, ez] = surveyToScene(428, 2398);
  const ey = getGroundY(ex, ez);
  box(THREE, g, 14.5, 0.18, 6.4, mats.canopy, ex, ey + 4.15, ez);
  addColonnade(THREE, g, mats, ex, ez + 2.2, 6, 2.3, 3.9, 'x');
  for (let i = 0; i < 6; i++) {
    box(THREE, g, 13.2, 0.16, 1.15, i % 2 ? mats.step : mats.pave, ex, ey + 0.1 + i * 0.15, ez + 4.4 + i * 0.85, false);
  }
  box(THREE, g, 22, 0.1, 16, mats.paveLite, ex - 2, ey + 0.08, ez + 10, false);
  return g;
}

function addAcademicElevations(THREE, parent, ring, mats, base, floors, floorH, roofY, trim, glazing) {
  // Compute outward normals from the actual survey winding, including returns.
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const outward = area >= 0 ? -1 : 1;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.18) continue;
    const face = new THREE.Group();
    face.position.set((ax + bx) / 2, 0, (az + bz) / 2);
    face.rotation.y = -Math.atan2(dz, dx);
    parent.add(face);
    const edge = (width, height, depth, material, x, y, projection) => {
      box(THREE, face, width, height, depth, material, x, y, outward * projection, false);
    };
    // A narrow metal weather cap and a darker reveal finish every roof edge.
    edge(len, 0.12, 0.18, mats.ribGrey, 0, roofY + 0.06, 0.005);
    edge(len, 0.25, 0.16, trim, 0, roofY + 0.245, -0.005);
    edge(len + 0.035, 0.075, 0.245, mats.metal, 0, roofY + 0.4075, 0.005);
    if (len < 1.05) continue;
    const clear = len - 0.42;
    const bays = Math.max(1, Math.round(clear / 1.5));
    const pitch = clear / bays;
    for (let f = 0; f < floors; f++) {
      const yy = base + (f + 0.52) * floorH;
      const glassH = floorH * 0.59;
      edge(clear, glassH, 0.1, glazing, 0, yy, 0.045);
      edge(clear + 0.08, 0.075, 0.19, mats.metal, 0, yy - glassH / 2, 0.085);
      edge(len - 0.06, 0.12, 0.3, trim, 0, yy + glassH / 2 + 0.075, 0.14);
      edge(clear, 0.045, 0.12, mats.mullion, 0, yy + glassH * 0.19, 0.085);
    }
    for (let k = 0; k <= bays; k++) {
      const pier = k === 0 || k === bays || k % 4 === 0;
      const xx = -clear / 2 + k * pitch;
      edge(pier ? 0.14 : 0.06, floors * floorH - 0.06, pier ? 0.26 : 0.15, pier ? trim : mats.mullion, xx, base + floors * floorH / 2, pier ? 0.12 : 0.07);
    }
  }
}

function buildPommerenke(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'pommerenke-student-centre';
  const placed = placeGroup(getGroundY, RINGS.pommerenke);
  const body = new THREE.Group();
  body.position.set(placed.x, placed.y, placed.z);

  // Photo: renovated lakeside student hub with glass curtain, beige tile wings,
  // cantilevered terraces, stone retaining wall and a covered entrance bridge.
  const podium = extrudeLocal(THREE, placed.local.map(([x, z]) => [x * 1.06, z * 1.06]), 2.4, mats.stoneRubble);
  body.add(podium);
  const mass = extrudeLocal(THREE, placed.local, 11.8, mats.tileWhite);
  mass.position.y = 2.4;
  body.add(mass);
  addRoofCap(THREE, body, placed.local, 14.2, mats);
  addAcademicElevations(THREE, body, placed.local, mats, 2.65, 6, 1.86, 14.2, mats.tileWhite, mats.glassDeep);
  // Warm tile spandrels contrast with the blue-grey curtain wall and white fins.
  addSunFins(THREE, body, placed.local, mats.sandstone, 2.68, 11.1, 2.9);
  addRecessedLobby(THREE, body, mats, 0.4, 2.4, 5.6, 5.4, 2.6, 1.8, 0.2);
  for (let i = 0; i < 4; i++) {
    box(THREE, body, 9.4 - i * 0.4, 0.16, 3.4, mats.tileWhite, 1.2, 4.6 + i * 1.85, 6.4, false);
    box(THREE, body, 9.2 - i * 0.4, 0.08, 0.08, mats.metal, 1.2, 5.15 + i * 1.85, 8.05, false);
  }
  addPenthouses(THREE, body, mats, [[-2.2, 1.4, 3.8, 2.8, 1.25], [3.4, -2.0, 2.4, 2.2, 1.0]], 14.3);
  addWindowGrid(THREE, body, mats, 9.6, 10.4, 7.2, 8.2, mats.glassLite, 7, 6);
  box(THREE, body, 11.6, 8.4, 0.12, mats.glassLite, 0.4, 8.1, 7.35, false);
  for (let i = 0; i < 6; i++) {
    box(THREE, body, 0.08, 8.2, 0.1, mats.tileWhite, -5.0 + i * 2.05, 8.1, 7.44, false);
  }
  addCantileverCanopy(THREE, body, mats, 8.2, 3.6, 0.6, 3.15, 6.8);
  box(THREE, body, 2.4, 12.6, 2.6, mats.tileWhite, -4.6, 8.4, -1.2);
  box(THREE, body, 1.4, 10.8, 0.1, mats.glassDeep, -4.6, 8.2, 0.18, false);
  g.add(body);

  const [bx, bz] = surveyToScene(448.5, 2028.5);
  const by = getGroundY(bx, bz);
  box(THREE, g, 8.6, 0.16, 3.2, mats.glassLite, bx, by + 4.4, bz, false);
  box(THREE, g, 8.8, 0.12, 3.4, mats.tileWhite, bx, by + 5.55, bz);
  for (const ox of [-3.4, 3.4]) {
    cyl(THREE, g, 0.16, 0.18, 4.3, mats.metal, bx + ox, by + 2.2, bz + 1.2, 8);
  }

  const [px, pz] = surveyToScene(456, 2040);
  const py = getGroundY(px, pz);
  box(THREE, g, 28, 0.12, 18, mats.paveLite, px, py + 0.08, pz, false);
  box(THREE, g, 16.5, 0.16, 5.2, mats.canopy, px - 1.5, py + 3.85, pz + 6.4);
  addColonnade(THREE, g, mats, px - 1.5, pz + 8.2, 7, 2.2, 3.6, 'x');
  for (let i = 0; i < 5; i++) {
    box(THREE, g, 15.4, 0.16, 1.05, i % 2 ? mats.step : mats.pave, px - 1.5, py + 0.1 + i * 0.15, pz + 10.2 + i * 0.8, false);
  }
  return g;
}

function buildElmLibrary(THREE, mats, getGroundY) {
  const lib = new THREE.Group();
  lib.name = 'elm-library';
  const lPlace = placeGroup(getGroundY, RINGS.elmLibrary);
  lib.position.set(lPlace.x, lPlace.y, lPlace.z);

  // Photo: 1971 brutalist Chung Chi library — hammer-dressed ribbed concrete,
  // egg-crate sunshades, cobble podium, white cantilever canopy and lakeside steps.
  const podium = extrudeLocal(THREE, lPlace.local.map(([x, z]) => [x * 1.05, z * 1.05]), 2.7, mats.cobble);
  lib.add(podium);
  const lBody = extrudeLocal(THREE, lPlace.local, 6.6, mats.libraryGrey);
  lBody.position.y = 2.7;
  lib.add(lBody);
  addRoofCap(THREE, lib, lPlace.local, 9.4, mats);
  addParapetCoping(THREE, lib, lPlace.local, 9.42, mats, mats.libraryGrey);
  addEggCrate(THREE, lib, lPlace.local, mats, 3.05, 3, 1.95);
  addPhotoFacade(THREE, lib, lPlace.local, {
    y0: 0.4, floors: 1, floorH: 2.15, glassMat: mats.glassDeep, mullionMat: mats.tileWhite,
    bandMat: mats.libraryGrey, wallMat: mats.cobble,
  });
  addSunFins(THREE, lib, lPlace.local, mats.ribGrey, 3.0, 6.05, 1.08);
  addRecessedLobby(THREE, lib, mats, 0.2, 0.12, 5.2, 6.4, 2.55, 1.55, 0);

  const [cx, cz] = surveyToScene(448.0, 2084.0);
  const canopy = box(THREE, lib, 9.2, 0.24, 5.8, mats.tileWhite, cx - lPlace.x, 3.28, cz - lPlace.z);
  canopy.rotation.y = THREE.MathUtils.degToRad(-25.5);
  cyl(THREE, lib, 0.3, 0.34, 3.1, mats.concrete, cx - lPlace.x - 2.6, 1.62, cz - lPlace.z + 1.5, 10);
  cyl(THREE, lib, 0.3, 0.34, 3.1, mats.concrete, cx - lPlace.x + 2.4, 1.62, cz - lPlace.z - 1.1, 10);
  addColonnade(THREE, lib, mats, 0, 4.4, 8, 2.35, 2.55, 'x');
  box(THREE, lib, 10.6, 0.14, 3.4, mats.libraryGrey, 0.2, 2.62, 5.6, false);

  // Warm terrace steps stop short of Lake Ad Excellentiam.
  for (let i = 0; i < 6; i++) {
    box(THREE, lib, 8.8 - i * 0.2, 0.16, 0.85, i % 2 ? mats.step : mats.cobble, 0.4, 0.12 + i * 0.16, 7.4 + i * 0.72, false);
  }
  box(THREE, lib, 11.4, 0.55, 0.42, mats.cobble, 0.2, 0.32, 6.9, false);

  // Rooftop plant rooms and the white plaster core from the aerial photos.
  box(THREE, lib, 4.6, 2.4, 3.2, mats.tileWhite, -2.4, 10.7, -1.2);
  box(THREE, lib, 2.8, 3.6, 2.4, mats.tileWhite, 3.2, 11.3, 0.6);
  box(THREE, lib, 1.6, 1.1, 1.4, mats.metal, 3.2, 13.3, 0.6, false);
  return lib;
}

function buildShawHall(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'sir-run-run-shaw-hall';
  const placed = placeGroup(getGroundY, RINGS.shawHall);
  g.position.set(placed.x, placed.y, placed.z);

  const podium = extrudeLocal(THREE, placed.local.map(([x, z]) => [x * 1.04, z * 1.04]), 1.3, mats.stone);
  g.add(podium);
  const foyer = extrudeLocal(THREE, placed.local, 5.4, mats.brick);
  foyer.position.y = 1.3;
  g.add(foyer);
  addEdgeWindows(THREE, g, placed.local, {
    y0: 1.7,
    floors: 2,
    floorH: 2.15,
    glassMat: mats.glassDeep,
    mullionMat: mats.mullion,
    bandMat: mats.warm,
  });

  // Iconic curved / fan-shaped auditorium roof, opening toward University Mall.
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(7.4, 7.4, 22.5, 28, 1, false, 0, Math.PI),
    mats.brickDeep,
  );
  barrel.rotation.z = Math.PI / 2;
  barrel.rotation.y = Math.PI / 2;
  barrel.position.set(0.2, 6.7, 0.4);
  addMesh(g, barrel);
  const barrelCap = new THREE.Mesh(
    new THREE.CylinderGeometry(7.55, 7.55, 22.8, 28, 1, false, 0, Math.PI),
    mats.roof,
  );
  barrelCap.rotation.z = Math.PI / 2;
  barrelCap.rotation.y = Math.PI / 2;
  barrelCap.position.set(0.2, 6.78, 0.4);
  addMesh(g, barrelCap, false);
  box(THREE, g, 18.6, 2.2, 8.4, mats.warm, -1.2, 7.7, -5.4);
  box(THREE, g, 19.0, 0.22, 8.8, mats.trim, -1.2, 8.9, -5.4, false);
  // Fan ribs across the curved roof.
  for (let i = -4; i <= 4; i++) {
    const rib = box(THREE, g, 0.12, 0.16, 14.6, mats.trim, i * 2.15, 10.55, 0.6, false);
    rib.rotation.x = -0.08;
  }

  // Entrance foyer canopy and stair toward the mall.
  box(THREE, g, 12.4, 0.18, 4.6, mats.canopy, 0.2, 4.55, 12.4);
  addColonnade(THREE, g, mats, 0.2, 14.1, 5, 2.4, 4.3, 'x');
  box(THREE, g, 8.6, 3.4, 0.14, mats.glass, 0.2, 2.5, 10.6, false);
  for (let i = 0; i < 6; i++) {
    box(THREE, g, 11.6, 0.16, 1.05, i % 2 ? mats.step : mats.paveLite, 0.2, 0.1 + i * 0.15, 15.4 + i * 0.78, false);
  }
  return g;
}

function buildAcademicBlock(THREE, mats, getGroundY, spec) {
  const g = new THREE.Group();
  g.name = spec.name;
  const placed = placeGroup(getGroundY, spec.ring);
  g.position.set(placed.x, placed.y, placed.z);
  const h = spec.heightM * SCALE;
  const podiumH = spec.podiumH ?? 1.2;
  const podium = extrudeLocal(
    THREE,
    placed.local.map(([x, z]) => [x * 1.04, z * 1.04]),
    podiumH,
    mats.stone,
  );
  g.add(podium);
  const body = extrudeLocal(THREE, placed.local, h - podiumH, spec.wall || mats.cream);
  body.position.y = podiumH;
  g.add(body);
  addRoofCap(THREE, g, placed.local, h, mats);
  const floors = spec.floors || Math.max(2, Math.round(spec.heightM / 4.1));
  addEdgeWindows(THREE, g, placed.local, {
    y0: podiumH + 0.3,
    floors,
    floorH: (h - podiumH - 0.8) / floors,
    glassMat: spec.glass || mats.glassDeep,
    mullionMat: mats.mullion,
    bandMat: mats.trim,
  });
  if (spec.penthouse !== false) {
    addPenthouses(THREE, g, mats, spec.penthouses || [[0.4, -0.6, 2.8, 2.2, 1.05]], h);
  }
  return g;
}

function buildSinoBuilding(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'sino-building';
  const placed = placeGroup(getGroundY, RINGS.sino);
  g.position.set(placed.x, placed.y, placed.z);
  const podium = extrudeLocal(THREE, placed.local.map(([x, z]) => [x * 1.05, z * 1.05]), 2.2, mats.tileBlue);
  g.add(podium);
  const body = extrudeLocal(THREE, placed.local, 14.2, mats.tileWhite);
  body.position.y = 2.2;
  g.add(body);
  addRoofCap(THREE, g, placed.local, 16.5, mats);
  addParapetCoping(THREE, g, placed.local, 16.52, mats, mats.tileWhite);
  addPhotoFacade(THREE, g, placed.local, {
    y0: 2.5, floors: 8, floorH: 1.65, glassMat: mats.glassDeep, mullionMat: mats.tileGrey,
    bandMat: mats.maroon, wallMat: mats.tileWhite, louver: true,
  });
  addSunFins(THREE, g, placed.local, mats.tileWhite, 2.6, 13.4, 1.22);
  for (let i = 0; i < 8; i++) {
    box(THREE, g, 6.8, 0.12, 0.08, mats.mosaicBlue, 0.1, 3.15 + i * 1.65, 3.55, false);
  }
  box(THREE, g, 3.4, 15.8, 1.15, mats.tileGrey, 0.15, 9.5, 3.15);
  box(THREE, g, 2.7, 14.6, 0.16, mats.glassLite, 0.15, 9.4, 3.78, false);
  for (let i = 0; i < 8; i++) {
    box(THREE, g, 3.1, 0.12, 0.18, mats.maroon, 0.15, 2.7 + i * 1.65, 3.82, false);
  }
  addRecessedLobby(THREE, g, mats, 0.1, 0.15, 4.4, 6.6, 2.35, 1.7, 0);
  box(THREE, g, 5.4, 0.55, 0.12, mats.tileGrey, 0.1, 2.85, 5.15, false);
  addCantileverCanopy(THREE, g, mats, 8.6, 3.2, 0.1, 2.95, 5.6);
  box(THREE, g, 2.8, 15.8, 1.6, mats.tileWhite, 0.15, 9.6, 2.55);
  for (let i = 0; i < 8; i++) {
    box(THREE, g, 2.2, 0.85, 0.08, mats.glassLite, 0.15, 3.3 + i * 1.65, 3.4, false);
    box(THREE, g, 2.4, 0.1, 0.12, mats.tileGrey, 0.15, 3.85 + i * 1.65, 3.42, false);
  }
  box(THREE, g, 2.6, 1.4, 1.8, mats.tileWhite, 0.15, 17.4, 2.4);
  addWindowGrid(THREE, g, mats, 7.2, 12.8, 5.4, 9.2, mats.glassDeep, 5, 8);
  addPenthouses(THREE, g, mats, [[0.2, -0.4, 3.2, 2.4, 1.35], [2.4, 1.6, 1.8, 1.6, 0.9]], 16.5);
  return g;
}

function buildHoTimBuilding(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'ho-tim-building';
  const placed = placeGroup(getGroundY, RINGS.hoTim);
  g.position.set(placed.x, placed.y, placed.z);
  const podium = extrudeLocal(THREE, placed.local.map(([x, z]) => [x * 1.05, z * 1.05]), 1.6, mats.brick);
  g.add(podium);
  const body = extrudeLocal(THREE, placed.local, 12.8, mats.cream);
  body.position.y = 1.6;
  g.add(body);
  addRoofCap(THREE, g, placed.local, 14.4, mats);
  addAcademicElevations(THREE, g, placed.local, mats, 1.84, 7, 1.74, 14.4, mats.warm, mats.glassDeep);
  addSunFins(THREE, g, placed.local, mats.cream, 1.88, 12.1, 2.7);
  // Photo: cream/brick teaching wings, recessed horizontal bands, sheltered ground colonnade.
  addColonnade(THREE, g, mats, 0.2, 4.6, 6, 1.85, 2.35, 'x');
  box(THREE, g, 11.4, 0.16, 2.6, mats.canopy, 0.2, 2.55, 4.7);
  addRecessedLobby(THREE, g, mats, 0.2, 0.1, 4.2, 4.8, 2.2, 1.5, 0);
  cyl(THREE, g, 1.55, 1.65, 13.6, mats.tileWhite, 4.6, 8.2, -1.4, 16);
  for (let i = 0; i < 7; i++) {
    box(THREE, g, 0.9, 0.55, 0.08, mats.glassDeep, 4.6, 2.6 + i * 1.7, -2.95, false);
    box(THREE, g, 8.4, 0.14, 0.1, mats.pinkBand, -0.6, 2.55 + i * 1.7, 3.7, false);
  }
  box(THREE, g, 8.8, 0.18, 2.2, mats.tileWhite, -1.2, 14.7, 3.4, false);
  addWindowGrid(THREE, g, mats, 8.6, 11.4, 5.2, 8.4, mats.glassDeep, 6, 7);
  addCantileverCanopy(THREE, g, mats, 7.4, 2.8, 0.2, 2.7, 5.3);
  box(THREE, g, 2.2, 13.8, 2.4, mats.cream, -4.4, 8.2, -0.6);
  box(THREE, g, 1.2, 11.6, 0.08, mats.glassDeep, -4.4, 8.0, 0.68, false);
  addPenthouses(THREE, g, mats, [[-1.4, 0.6, 2.6, 2.1, 1.05], [2.2, -1.4, 1.8, 1.6, 0.85]], 14.5);
  return g;
}

// Local +Z points out of the wall. The surveyed edges set the direction
// of glazing, floor bands and entrance features, even on a stepped plan.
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
  const site = HUI;
  const hall = buildHillsideHall(THREE, mats, getGroundY, site, mats.tileWhite, (face, span, h, i) => {
    const front = i === site.front;
    academicFront(THREE, face, mats, span, h, site.floors, mats.pinkBand, mats.tileWhite, {
      balcony: front || i === site.side,
    });
    if (!front) return;
    box(THREE, face, 1.18, h, 0.6, mats.tileGrey, -span * 0.31, h / 2, 0.32);
    box(THREE, face, 0.54, h, 0.12, mats.pinkBand, -span * 0.31, h / 2, 0.67, false);
    box(THREE, face, 3.8, 1.7, 0.16, mats.glassDeep, 1.2, 1.09, 0.59);
    box(THREE, face, 4.6, 0.14, 0.92, mats.canopy, 1.2, 2.04, 0.46);
    for (let j = 0; j < 3; j++) {
      box(THREE, face, 4.1, 0.09, 0.88 - j * 0.17, mats.step, 1.2, 0.05 + 0.09 * j, 0.44 - j * 0.085);
    }
  });
  return academicRoof(THREE, hall, mats, site);
}

function buildLeungKauKui(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'leung-kau-kui-building';
  const placed = placeGroup(getGroundY, RINGS.leungKauKui);
  g.position.set(placed.x, placed.y, placed.z);
  const podium = extrudeLocal(THREE, placed.local.map(([x, z]) => [x * 1.04, z * 1.04]), 1.8, mats.lkkPale);
  g.add(podium);
  const body = extrudeLocal(THREE, placed.local, 12.0, mats.lkkPale);
  body.position.y = 1.8;
  g.add(body);
  addRoofCap(THREE, g, placed.local, 13.9, mats);
  addPhotoFacade(THREE, g, placed.local, {
    y0: 2.1, floors: 6, floorH: 1.85, glassMat: mats.glassDeep, mullionMat: mats.lkkPale,
    bandMat: mats.lkkGreen, wallMat: mats.lkkPale, louver: true,
  });
  addPenthouses(THREE, g, mats, [[0.3, -0.5, 2.8, 2.2, 1.1]], 13.9);
  return g;
}

function buildChungChiAdmin(THREE, mats, getGroundY) {
  const site = ADMIN;
  const hall = buildHillsideHall(THREE, mats, getGroundY, site, mats.cream, (face, span, h, i) => {
    // The short returns at the northeast bend back directly onto a curb.
    if (i === 21 || i === 22) {
      for (let j = 0; j < site.floors; j++) {
        box(THREE, face, span - 0.5, 1.0, 0.04, mats.glassDeep, 0, (j + 0.5) * h / site.floors, 0.025);
      }
      return;
    }
    academicFront(THREE, face, mats, span, h, site.floors, mats.terracotta, mats.warm, { fins: true });
    if (i !== site.front) return;
    const w = span - 0.7;
    box(THREE, face, w, 1.88, 0.11, mats.glassLite, 0, 0.96, 0.45);
    box(THREE, face, w, 0.16, 1.15, mats.canopy, 0, 2.0, 0.58);
    for (let j = 0; j <= 6; j++) {
      box(THREE, face, 0.18, 2.0, 0.18, mats.cream, (w - 0.36) * (j / 6 - 0.5), 1.0, 0.98);
    }
  });
  return academicRoof(THREE, hall, mats, site);
}

function buildWenLinTang(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'wen-lin-tang';
  const placed = placeGroup(getGroundY, RINGS.wenLinTang);
  g.position.set(placed.x, placed.y, placed.z);
  const body = extrudeLocal(THREE, placed.local, 5.2, mats.tileWhite);
  g.add(body);
  addRoofCap(THREE, g, placed.local, 5.3, mats);
  addPhotoFacade(THREE, g, placed.local, {
    y0: 0.4, floors: 3, floorH: 1.5, glassMat: mats.glassDark, mullionMat: mats.tileWhite,
    bandMat: mats.tileGrey, wallMat: mats.tileWhite, balcony: true, railMat: mats.core || mats.slate,
  });
  return g;
}

function buildTheologyBuilding(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'theology-building';
  const placed = placeGroup(getGroundY, RINGS.theology);
  g.position.set(placed.x, placed.y, placed.z);
  const body = extrudeLocal(THREE, placed.local, 11.2, mats.tileWhite);
  g.add(body);
  addRoofCap(THREE, g, placed.local, 11.3, mats);
  addParapetCoping(THREE, g, placed.local, 11.32, mats, mats.tileWhite);
  addPhotoFacade(THREE, g, placed.local, {
    y0: 0.5, floors: 5, floorH: 2.0, glassMat: mats.glassDeep, mullionMat: mats.tileWhite,
    bandMat: mats.tileGrey, wallMat: mats.tileWhite,
  });
  addSunFins(THREE, g, placed.local, mats.tileWhite, 0.6, 10.2, 1.2);
  addRecessedLobby(THREE, g, mats, 0.2, 0.08, 4.6, 4.2, 2.3, 1.5, 0.4);
  box(THREE, g, 0.18, 8.4, 3.6, mats.tileGrey, 3.4, 6.4, 0.2, false);
  box(THREE, g, 1.6, 1.8, 0.08, mats.maroon, 3.55, 8.6, 1.6, false);
  return g;
}

function buildAcademicCore(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'chung-chi-academic-core';
  g.add(buildSinoBuilding(THREE, mats, getGroundY));
  g.add(buildAcademicBlock(THREE, mats, getGroundY, {
    name: 'chen-kou-bun-building', ring: RINGS.chenKouBun, heightM: 34.3, floors: 9, wall: mats.sand,
  }));
  g.add(buildHoTimBuilding(THREE, mats, getGroundY));
  g.add(buildHuiYeungShing(THREE, mats, getGroundY));
  g.add(buildLeungKauKui(THREE, mats, getGroundY));
  g.add(buildChungChiAdmin(THREE, mats, getGroundY));
  g.add(buildWenLinTang(THREE, mats, getGroundY));
  g.add(buildTheologyBuilding(THREE, mats, getGroundY));
  g.add(buildAcademicBlock(THREE, mats, getGroundY, {
    name: 'li-wai-chun-building', ring: RINGS.liWaiChun, heightM: 10.2, floors: 3, wall: mats.warm, penthouse: false,
  }));
  g.add(buildAcademicBlock(THREE, mats, getGroundY, {
    name: 'lady-shaw-building', ring: RINGS.ladyShaw, heightM: 29.0, floors: 7, wall: mats.cream,
  }));
  g.add(buildAcademicBlock(THREE, mats, getGroundY, {
    name: 'academic-building-1', ring: RINGS.academic1, heightM: 24.9, floors: 6, wall: mats.sand,
  }));
  g.add(buildAcademicBlock(THREE, mats, getGroundY, {
    name: 'run-run-shaw-science', ring: RINGS.runRunShawScience, heightM: 40.4, floors: 10, wall: mats.sandstone, glass: mats.glass,
  }));

  // Hillside walk paving and cartoon trees framing Chung Chi academic core.
  const walk = [
    [268, 2148], [292, 2188], [318, 2224],
    [430, 2088], [448, 2048], [468, 2010], [400, 2320], [418, 2368],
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
    [338, 2175, 1.25], [367, 2202, 1.05], [312, 2278, 1.18], [358, 2272, 1.08],
    [366, 2244, 1.12], [286, 2238, 1.0], [248, 2210, 1.22], [404, 2054, 1.16],
    [482, 2038, 1.1], [438, 1988, 1.04], [404, 2308, 1.2], [448, 2347, 1.08],
    [372, 2388, 1.14], [268, 1872, 1.18], [322, 1864, 1.06], [358, 1928, 1.22],
    [292, 1948, 1.1], [236, 1688, 1.16], [308, 1672, 1.24], [262, 1718, 1.08],
    [248, 1818, 1.12], [292, 1826, 1.2], [400, 1796, 1.05],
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
const CHAPEL = { e: 264.5, s: 2127.0, angle: 83.3 };
const LEGACY_LAKESIDE = [
  'lake-ad-excellentiam-edge',
  'lakeside-willows',
  'arched-bridge',
  'crooked-bridge',
  'lions-pavilion',
  'chung-chi-chapel',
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
    const wall = box(THREE, g, 2.2, 0.28, len, mats.shoreStone, (x0 + x1) / 2, y - 0.16, (z0 + z1) / 2, false);
    wall.rotation.y = yaw;
    addStoneBalustrade(THREE, g, mats, x0, z0, x1, z1, y, 0.96);
    if (i > 0) {
      box(THREE, g, 2.85, 0.14, 2.85, mats.shoreLite, x0, y, z0);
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

function buildChungChiChapel(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'w4a-chung-chi-chapel';
  const [x, z] = surveyToScene(CHAPEL.e, CHAPEL.s);
  const yaw = THREE.MathUtils.degToRad(CHAPEL.angle);
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const groundLocal = (lx, lz) => getGroundY(x + lx * cosY + lz * sinY, z - lx * sinY + lz * cosY);
  let eastY = -Infinity;
  let minY = Infinity;
  for (const lx of [-7.3, -3.5, 0, 3.5, 7.3]) {
    eastY = Math.max(eastY, groundLocal(lx, 11.2));
    for (const lz of [-9.8, 0, 11.4]) {
      minY = Math.min(minY, groundLocal(lx, lz));
    }
  }
  const y = Number.isFinite(eastY) ? eastY : getGroundY(x, z);
  const skirtBot = (Number.isFinite(minY) ? minY - y : 0) - 2.2;
  g.position.set(x, y, z);
  g.rotation.y = yaw;

  // Photo: hillside chapel on two lower floors, white colonnade, blue rails,
  // Ngo Tau Shek gable, tall glass wall, folded white roof and slim spire.
  // East (+Z) faces downhill toward Lake Ad Excellentiam & Tolo Harbour;
  // West (-Z) meets the uphill hillside beside Chapel Road.
  const plinthH = 0.26 - skirtBot;
  box(THREE, g, 14.2, plinthH, 18.8, mats.chapelStone, 0, 0.26 - plinthH / 2, 1.6, false);
  const southApronH = 0.18 - skirtBot;
  box(THREE, g, 2.6, southApronH, 4.4, mats.chapelStone, -6.9, 0.18 - southApronH / 2, 9.2, false);
  box(THREE, g, 12.6, 2.7, 20.0, mats.cream, 0, 1.5, 0.7);
  box(THREE, g, 12.8, 2.7, 20.0, mats.chapelWhite, 0, 4.25, 0.6);
  for (const pz of [-8.6, -4.3, 0, 4.3, 8.6]) {
    cyl(THREE, g, 0.28, 0.3, 2.65, mats.chapelWhite, 5.7, 1.45, pz, 12);
    cyl(THREE, g, 0.28, 0.3, 2.65, mats.chapelWhite, -5.7, 1.45, pz, 12);
    box(THREE, g, 0.95, 1.25, 0.08, mats.glassLite, 5.88, 1.48, pz, false);
    box(THREE, g, 0.95, 1.25, 0.08, mats.glassLite, -5.88, 4.28, pz, false);
  }
  box(THREE, g, 13.0, 0.18, 20.4, mats.chapelWhite, 0, 2.88, 0.6, false);
  box(THREE, g, 13.6, 0.16, 20.8, mats.chapelWhite, 0.1, 5.62, 0.6, false);
  for (const side of [-1, 1]) {
    box(THREE, g, 0.08, 0.08, 14.8, mats.railBlue, side * 6.5, 3.62, 3.2, false);
    box(THREE, g, 0.08, 0.08, 20.0, mats.railBlue, side * 6.5, 6.28, 0.6, false);
    for (let i = 0; i < 13; i++) {
      box(THREE, g, 0.06, 0.95, 0.06, mats.railBlue, side * 6.5, 3.22, -3.8 + i * 1.2, false);
    }
    for (let i = 0; i < 17; i++) {
      box(THREE, g, 0.06, 0.95, 0.06, mats.railBlue, side * 6.5, 5.88, -9.0 + i * 1.2, false);
    }
  }

  // Elevated stone approach steps and zigzag stair beside the chapel terrace.
  for (let i = 0; i < 18; i++) {
    box(THREE, g, 2.05, 0.16, 0.46, i % 2 ? mats.step : mats.chapelStone, 6.55, 0.16 + i * 0.26, 9.85 - i * 0.34, false);
  }
  box(THREE, g, 0.08, 1.1, 6.2, mats.railBlue, 7.55, 2.55, 6.85, false);
  box(THREE, g, 0.08, 1.1, 6.2, mats.railBlue, 5.55, 2.55, 6.85, false);
  for (let i = 0; i < 8; i++) {
    box(THREE, g, 2.6, 0.14, 0.7, mats.step, -6.9, 0.12 + i * 0.18, 11.1 - i * 0.55, false);
  }

  // Stone gable piers flanking the tall glazed lancet.
  box(THREE, g, 2.35, 8.8, 0.72, mats.chapelStone, -3.55, 10.15, 10.45);
  box(THREE, g, 2.35, 8.8, 0.72, mats.chapelStone, 3.55, 10.15, 10.45);
  box(THREE, g, 4.15, 8.15, 0.18, mats.glassLite, 0, 10.05, 10.72, false);
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 3; c++) {
      const paneMat = (r + c) % 3 === 0 ? mats.stainedAmber : (r + c) % 3 === 1 ? mats.stained : mats.stainedRuby;
      box(THREE, g, 1.15, 1.15, 0.08, paneMat, -1.25 + c * 1.25, 6.85 + r * 1.22, 10.84, false);
    }
  }
  box(THREE, g, 0.18, 7.4, 0.12, mats.chapelWhite, 0, 10.15, 10.92, false);
  box(THREE, g, 2.4, 0.18, 0.12, mats.chapelWhite, 0, 11.55, 10.92, false);
  box(THREE, g, 4.4, 0.2, 1.7, mats.chapelWhite, 0, 6.15, 11.15, false);

  // Cream breeze-block side screens from the chapel photographs.
  for (const sx of [-4.55, 4.55]) {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 4; c++) {
        box(THREE, g, 0.38, 0.38, 0.1, mats.breeze, sx - 0.62 + c * 0.42, 7.35 + r * 0.72, 10.82, false);
      }
    }
  }

  box(THREE, g, 11.6, 7.6, 19.8, mats.chapelWhite, 0, 9.45, 0.4);
  for (const side of [-1, 1]) {
    box(THREE, g, 0.16, 3.7, 18.8, mats.breeze, side * 5.88, 7.75, 0, false);
    for (let i = 0; i < 13; i++) {
      box(THREE, g, 0.08, 0.55, 0.55, mats.chapelWhite, side * 5.98, 7.75, -8.6 + i * 1.42, false);
    }
    box(THREE, g, 0.12, 1.5, 19.0, mats.glassLite, side * 5.78, 11.2, 0, false);
    for (let i = 0; i < 13; i++) {
      box(THREE, g, 0.1, 1.5, 0.12, mats.chapelWhite, side * 5.84, 11.2, -8.7 + i * 1.45, false);
    }
  }

  // Crisp white ribbed A-frame / pitched sanctuary roof.
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-7.0, 0);
  roofShape.lineTo(-2.3, 2.75);
  roofShape.lineTo(0, 5.85);
  roofShape.lineTo(2.3, 2.75);
  roofShape.lineTo(7.0, 0);
  roofShape.lineTo(7.0, -0.28);
  roofShape.lineTo(0, 5.42);
  roofShape.lineTo(-7.0, -0.28);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 21.2, bevelEnabled: false });
  roofGeo.translate(0, 0, -9.8);
  const roofMesh = new THREE.Mesh(roofGeo, mats.chapelWhite);
  roofMesh.position.set(0, 13.05, 0);
  addMesh(g, roofMesh);
  for (let i = -4; i <= 6; i++) {
    const rib = box(THREE, g, 0.1, 0.16, 8.6, mats.tileWhite, 0, 16.15, i * 1.12, false);
    rib.rotation.z = 0.62;
    const ribR = box(THREE, g, 0.1, 0.16, 8.6, mats.tileWhite, 0, 16.15, i * 1.12, false);
    ribR.rotation.z = -0.62;
  }
  box(THREE, g, 0.28, 0.62, 20.8, mats.chapelWhite, 0, 18.62, 0.8, false);
  box(THREE, g, 8.6, 0.12, 20.4, mats.glassLite, 0, 13.75, 0.8, false);
  box(THREE, g, 0.16, 0.16, 20.6, mats.tileGrey, -2.5, 16.55, 0.8, false);
  box(THREE, g, 0.16, 0.16, 20.6, mats.tileGrey, 2.5, 16.55, 0.8, false);

  // Slender white bell tower with open belfry and cross.
  box(THREE, g, 1.55, 16.4, 1.55, mats.chapelWhite, 0, 21.35, 8.7);
  box(THREE, g, 1.95, 0.28, 1.95, mats.chapelWhite, 0, 29.65, 8.7, false);
  box(THREE, g, 1.35, 2.15, 0.12, mats.glassLite, 0, 27.55, 9.5, false);
  box(THREE, g, 0.12, 2.15, 1.35, mats.glassLite, 0.8, 27.55, 8.7, false);
  box(THREE, g, 0.12, 2.15, 1.35, mats.glassLite, -0.8, 27.55, 8.7, false);
  cyl(THREE, g, 0.22, 0.26, 0.55, mats.metal, 0, 27.35, 8.7, 10, false);
  box(THREE, g, 0.22, 3.55, 0.22, mats.chapelWhite, 0, 31.55, 8.7, false);
  box(THREE, g, 1.85, 0.22, 0.22, mats.chapelWhite, 0, 32.15, 8.7, false);
  box(THREE, g, 0.72, 1.2, 0.1, mats.stained, 0.55, 23.1, 9.5, false);
  box(THREE, g, 0.72, 1.2, 0.1, mats.stainedAmber, -0.55, 23.1, 9.5, false);
  return g;
}

function hideLegacyLakeside(root) {
  const apply = () => {
    if (!root.parent) return false;
    let scene = root;
    while (scene.parent) scene = scene.parent;
    scene.traverse((obj) => {
      if (LEGACY_LAKESIDE.includes(obj.name)) obj.visible = false;
    });
    return true;
  };
  let tries = 0;
  const tick = () => {
    tries += 1;
    if (apply() || tries > 50) return;
    if (typeof setTimeout === 'function') setTimeout(tick, 40);
  };
  tick();
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(tick);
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
  root.add(buildHoSinHang(THREE, mats, getGroundY));
  root.add(buildMongEngineering(THREE, mats, getGroundY));
  root.add(buildEngineeringBridge(THREE, mats, getGroundY));
  root.add(buildEstherLee(THREE, mats, getGroundY));
  root.add(buildPommerenke(THREE, mats, getGroundY));
  root.add(buildElmLibrary(THREE, mats, getGroundY));
  root.add(buildShawHall(THREE, mats, getGroundY));
  root.add(buildAcademicCore(THREE, mats, getGroundY));
  root.add(buildLakeAdExcellentiam(THREE, mats, getGroundY, helpers));
  root.add(buildLionsPavilion(THREE, mats, getGroundY));
  root.add(buildArchedBridge(THREE, mats, getGroundY));
  root.add(buildCrookedBridge(THREE, mats, getGroundY));
  root.add(buildLakesideAccents(THREE, mats, getGroundY));
  root.add(buildChungChiChapel(THREE, mats, getGroundY));
  hideLegacyLakeside(root);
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
