/**
 * Photo-matched 3D landmarks for CUHK Central Campus and Upper Campus.
 * Standalone Three.js ES module. Scene frame matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 * Survey coordinates are LAE/Explorer east-south metres.
 *
 * Architecture follows Wikimedia Commons / CUHK photographs: University
 * Library finned reading floors, Tin Ka Ping crown, Gate of Wisdom,
 * University Mall granite paving, Science Centre courtyard and crest drum,
 * Run Run Shaw rainbow fins, Mong Man Wai twin yellow cylinders, Lee Shau Kee,
 * Benjamin Franklin Centre and the 50 m pool.
 */
import { MMW_NORTH, MMW_STAIR, MMW_RAMP, mongStairPoint } from './mong-hillside.js';
import { EAST_CAMPUS_SITES, buildEastCampus } from './east-campus.js';
import { MALL_LEVEL } from './library-grade.js';
import { harbourSite, surveyWing, buildHillsideHall, roofFrame, seatSurveyMass, addSurveySkirt, extrudeLocalRing, box } from './survey-building.js';

const SCALE = 0.55;
const ANCHOR_EAST = 636;
const ANCHOR_SOUTH = 2529;
const CYT_SCENE_Z = 50;
const DATUM_M = 12;

export const CENTRAL_UPPER_FRAME = {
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
  const easts = ring.map((p) => p[0]);
  const souths = ring.map((p) => p[1]);
  return [Math.min(...easts), Math.min(...souths), Math.max(...easts), Math.max(...souths)];
}

function exclusion(id, ring, extra = {}) {
  return {
    id,
    ring,
    surveyBox: extra.surveyBox || surveyBoxFromRing(ring),
    scene: sceneAabbFromSurveyRing(ring),
    ...extra,
  };
}

function surveyedExclusion(site) {
  return exclusion(site.id, site.roofSurvey, {
    buildingIds: site.buildingIds, name: site.name, replacesRoadMask: true, blocksWalks: true,
  });
}

const CHARLES_KAO = harbourSite('charles-kuen-kao-building', 'charles-kuen-kao-building', [55, 273]);
const SCIENCE_EAST = harbourSite('science-centre-east-block', 'science-centre-east-block', [88, 687]);
const MEDICAL_SCIENCES = harbourSite('choh-ming-li-basic-medical-sciences-building',
  'choh-ming-li-basic-medical-sciences-building', [173, 274]);
const RC_LEE = harbourSite('science-centre-lecture-hall', 'science-centre', [126, 276]);
// The north entrances in the lecture hall survey project into Charles
// Kuen Kao. Follow the party wall at the two intersections, preserving
// the union of the two surveys. The remaining curved bays are unchanged.
const LECTURE_DRUM = {
  ...RC_LEE,
  roofSurvey: [
    ...RC_LEE.roofSurvey.slice(0, 4),
    [359, 1724], [364, 1724], [364, 1729], [367 + 4 / 7, 1724],
    [372, 1724], [373, 1725], [373 + 2 / 3, 1725],
    ...RC_LEE.roofSurvey.slice(9),
  ],
};
// Campus 89 follows the notches on the courtyard side of the south wing.
const SCIENCE_SOUTH = {
  id: 'science-centre-south-block', name: 'Science Centre South Block',
  buildingIds: [89, 682], h: 18.9, floors: 5,
  roofSurvey: [
    [418, 1757], [403, 1755], [403, 1757], [397, 1757], [395, 1755], [375, 1757],
    [373, 1755], [372, 1757], [345, 1757], [343, 1755], [342, 1757], [323, 1757],
    [323, 1755], [321, 1755], [320, 1757], [314, 1757], [312, 1755], [310, 1757],
    [310, 1774], [422, 1774], [422, 1757], [420, 1755],
  ],
};
// Campus 152 spans the open court below R.C. Lee. Trim its small overlaps
// with the north and south laboratories at their shared corners.
const SCIENCE_COURT = {
  id: 'science-centre-courtyard', name: 'Science Centre courtyard', buildingIds: [152],
  roofSurvey: [
    [310, 1757], [312, 1755], [314, 1757], [320, 1757], [321, 1755], [323, 1755],
    [323, 1757], [342, 1757], [343, 1755], [345, 1757], [372, 1757], [373, 1755],
    [375, 1757], [395, 1755], [397, 1757], [403, 1757], [403, 1755], [408, 1755 + 2 / 3],
    [408, 1754], [411 + 4 / 7, 1756 + 1 / 7], [413, 1756 + 1 / 3],
    // End the upper terrace at the west labs. Extending the retaining
    // wall to the East Block hides the BMS lower-ground entrance.
    [413, 1751],
    [406, 1751], [406, 1730], [435, 1730], [435, 1725], [419, 1725], [403, 1725],
    [396, 1725], [394, 1725], [375, 1725], [373, 1725], [342, 1725], [324, 1725],
    [322, 1725], [314, 1725], [312, 1725], [311.5, 1724], [311, 1724], [311, 1723],
    [303, 1722], [303, 1758], [310, 1758],
  ],
};
// The low east return shares its two inner edges with the tower.
const MONG_EAST = {
  id: 'mong-east', name: 'Mong Man Wai east wing', buildingIds: [150], baseM: 92.25, h: 10.65,
  roofSurvey: [[508, 1692], [500, 1694], [500, 1704], [514, 1700], [513, 1698], [510, 1699]],
};
const MONG_MAN_WAI = {
  ...harbourSite('mong-man-wai-building', 'mong-man-wai', [196, 277]),
  baseM: 94.35, h: 138.2 - 94.35,
};
const PI_CHIU = harbourSite('pi-chiu-building', 'pi-chiu', [83, 259]);
const SUI_LOONG_PAO = harbourSite('sui-loong-pao-building', 'sui-loong-pao', [117, 261]);
// CUHK campus map, Central Campus 50. The Harbour Dispatch plan places
// the 50 m pool east of John Fulton Centre, south of Benjamin Franklin.
const POOL_DECK = ringBox(69, 1894, 125, 1918);

// Moving the pool exposes two copies of the same roof beside the
// museum drive. Campus 212 and 672 differ only in the starting corner.
const MUSEUM_ANNEX = {
  id: 'museum-drive-annex', name: 'Museum drive annex', buildingIds: [212, 672], h: 4.7,
  roofSurvey: [[158, 1810], [176, 1810], [176, 1802], [158, 1802]],
};

const CHINESE_STUDIES = {
  ...harbourSite('institute-of-chinese-studies', 'chinese-studies', [127, 375]),
  // Four ranges around a pool. The inner dimensions follow the courtyard
  // model in Harbour Dispatch, centred on its anchor at (139, 1771).
  // Two storeys stand above the mall terrace. The skirt forms the lower podium.
  h: 11.95,
  courts: [[[126.75, 1763.325], [151.25, 1763.325], [151.25, 1778.675], [126.75, 1778.675]]],
};
const PAVILION = {
  ...harbourSite('lo-kwee-seong-pavilion', 'lo-kwee-seong', [213, 311]),
  // Preserve the existing roof datum as the road bank below is regraded.
  baseM: 96.392,
  h: 20,
};
const MUSEUM_SITE = harbourSite('art-museum', 'art-museum', [90, 366, 673]);
// The museum overlaps the institute and pavilion by 9 and 0.15 m².
// Split the shared walls at their intersections, retaining the exterior.
const ART_MUSEUM = {
  ...MUSEUM_SITE,
  roofSurvey: [
    ...MUSEUM_SITE.roofSurvey.slice(0, 2),
    [183.5, 1789], [183.5, 1788.7], [184, 1788.7],
    ...MUSEUM_SITE.roofSurvey.slice(3, 6),
    [162.4 + 0.4 / 208, 1763], [162.5 - 0.4 / 208, 1783],
  ],
};
// Campus 211 is the east wing alongside the museum. Follow the pavilion
// wall where the two outlines meet on the downhill side.
const MUSEUM_EAST = {
  id: 'art-museum-east', name: 'Art Museum east wing', buildingIds: [211], h: 16.8,
  roofSurvey: [
    [184, 1788.7], [195.1, 1788.7], [195.55714286, 1787.32857143],
    [195.6, 1786.3], [195.89853659, 1786.30439024],
    [196, 1786], [202, 1786], [202, 1761], [196, 1754], [189, 1754],
    [189, 1756], [184, 1756],
  ],
};

const ADMINISTRATION = harbourSite('university-administration-building', 'university-administration-building', [8, 346]);
const CHO_YIU = harbourSite('cho-yiu-conference-hall', 'cho-yiu-conference-hall', [222, 260]);
const BENJAMIN_FRANKLIN = harbourSite('benjamin-franklin-centre', 'benjamin-franklin-centre', [6, 310]);
const FULTON = harbourSite('john-fulton-centre', 'john-fulton', [7, 312]);
const LIBRARY = harbourSite('library-main', 'library', [3, 275]);
const TIN_KA_PING = harbourSite('tin-ka-ping-building', 'tin-ka-ping', [2, 272]);
// The wider campus 2 polygon is the two-storey base under the tower.
// Along the north edge, campus 245 is the extension (Central Campus 5).
// Cut the three small overlaps at the neighbouring library walls.
const LIBRARY_BASE = {
  id: 'library-podium', name: 'Library podium', buildingIds: [2, 272], h: 6.2,
  roofSurvey: [[-8.3, 1757.9], [23.5, 1757.7], [23.2, 1721.7], [-8.6, 1721.9]],
};
const LIBRARY_NORTH = {
  id: 'university-library-extension', name: 'Li Dak Sum Yip Yio Chin Building', buildingIds: [245, 356], h: 16.5,
  roofSurvey: [
    [-9, 1704], [-9, 1722], [-8.59916667, 1722], [-8.6, 1721.9], [23.2, 1721.7],
    [64, 1721.600729927], [64, 1704],
  ],
};
const LIBRARY_ENTRY = {
  id: 'library-entrance', name: 'University Library entrance', buildingIds: [256], h: 6,
  roofSurvey: [[75, 1745], [75, 1737], [66.2, 1737], [66.2, 1740.2], [66.296, 1745]],
};

const FUNG_KING_HEY = harbourSite('fung-king-hey-building', 'fung-king-hey-building', [4, 307], [-93, 1740]);
const LEE_SHAU_KEE = harbourSite('lee-shau-kee-building', 'lee-shau-kee-building', [9, 355], [-56, 1726]);
const LI_DAK_SUM = harbourSite('li-dak-sum-building', 'li-dak-sum-building', [156, 354], [-88, 1756]);
// Campus 355 spans both the north return and the return to the
// south. Keep its lower roof where it extends beyond the surveyed tower.
const LEE_NORTH = {
  id: 'lee-shau-kee-north-wing', name: 'Lee Shau Kee north wing', h: 29, floors: 7, buildingIds: [9, 355],
  roofSurvey: [
    [-122, 1703], [-122, 1720], [-68, 1720], [-68, 1750], [-67, 1750], [-67, 1703 + 5 / 6],
  ],
};
const LEE_SOUTH = {
  id: 'lee-shau-kee-south-wing', name: 'Lee Shau Kee south wing', h: 29, floors: 7, buildingIds: [9, 355],
  roofSurvey: [[-56, 1778], [-45, 1778], [-45 + 3 / 11, 1760], [-53, 1760], [-53, 1765], [-56, 1765]],
};

const FOK_YING_TUNG = harbourSite('fok-ying-tung-remote-sensing-science-building',
  'fok-ying-tung-remote-sensing-science-building', [26, 340], [242, 1553]);
// Campus 242 is the octagonal receiver base, west of the angled laboratory.
// Split the utility blocks along its walls and survey 17954. Campus 340
// is an offset copy of the lab which also straddles the south utility.
const RECEIVER = {
  id: 'satellite-receiving-station', name: 'Satellite Remote Sensing Receiving Station',
  buildingIds: [242], h: 8,
  roofSurvey: [
    [212, 1560], [217, 1561], [221, 1559], [223, 1554],
    [219, 1548], [213, 1548], [211, 1550], [209, 1556],
  ],
};
const RECEIVER_NORTH = {
  id: 'receiving-station-north', name: 'North service wing', buildingIds: [243], h: 8,
  roofSurvey: [
    [228 + 4 / 27, 1546 + 4 / 27], [226, 1544], [229 + 6 / 37, 1540 + 5 / 37],
    [229, 1539], [205, 1541], [205, 1548],
  ],
};
const RECEIVER_SOUTH = {
  id: 'receiving-station-south', name: 'South service wing', buildingIds: [164], h: 8,
  roofSurvey: [
    [217, 1561], [217, 1562], [220, 1566], [227, 1565], [227 + 1 / 7, 1564 + 1 / 7],
    [227, 1564], [227 + 1 / 3, 1563], [228, 1559], [221, 1559],
  ],
};

/**
 * Generic OSM / survey extrusions the main map should hide so these hero
 * models stay unique. Rings are survey east-south metres. `scene` is the
 * matching axis-aligned box in Rev 91 scene units.
 */
export const CENTRAL_UPPER_EXCLUSIONS = [
  surveyedExclusion(FULTON),
  surveyedExclusion(BENJAMIN_FRANKLIN),
  surveyedExclusion(CHO_YIU),
  surveyedExclusion(ADMINISTRATION),
  surveyedExclusion(CHINESE_STUDIES),
  surveyedExclusion(ART_MUSEUM),
  surveyedExclusion(MUSEUM_EAST),
  surveyedExclusion(PAVILION),
  surveyedExclusion(SUI_LOONG_PAO),
  surveyedExclusion(PI_CHIU),
  surveyedExclusion(MONG_MAN_WAI),
  surveyedExclusion(MONG_EAST),
  surveyedExclusion(LIBRARY),
  surveyedExclusion(LIBRARY_BASE),
  surveyedExclusion(TIN_KA_PING),
  surveyedExclusion(LIBRARY_NORTH),
  surveyedExclusion(LIBRARY_ENTRY),
  surveyedExclusion(LEE_SHAU_KEE),
  surveyedExclusion(LEE_NORTH),
  surveyedExclusion(LEE_SOUTH),
  surveyedExclusion(LI_DAK_SUM),
  surveyedExclusion(FUNG_KING_HEY),
  surveyedExclusion(FOK_YING_TUNG),
  ...EAST_CAMPUS_SITES.map(surveyedExclusion),
  surveyedExclusion(RECEIVER),
  surveyedExclusion(RECEIVER_NORTH),
  surveyedExclusion(RECEIVER_SOUTH),
  surveyedExclusion(CHARLES_KAO),
  surveyedExclusion(LECTURE_DRUM),
  surveyedExclusion(SCIENCE_EAST),
  surveyedExclusion(MEDICAL_SCIENCES),
  surveyedExclusion(SCIENCE_SOUTH),
  surveyedExclusion(SCIENCE_COURT),
  exclusion('run-run-shaw-science', [
    [418, 1789], [370, 1786], [349, 1795], [319, 1820], [314, 1828], [323, 1844],
    [355, 1820], [378, 1810], [420, 1807], [420, 1798],
  ], { blocksWalks: true, replacesRoadMask: true, buildingIds: [110, 713] }),
  surveyedExclusion(MUSEUM_ANNEX),
  exclusion('university-swimming-pool', POOL_DECK, { blocksWalks: true }),
  exclusion('new-asia-water-tower-pad', ringBox(422.6, 1600.6, 431.4, 1608.4), {
    hideTowers: ['new-asia'],
  }),
  exclusion('united-water-tower-pad', ringBox(73.6, 1586.6, 81.4, 1596.4), {
    hideTowers: ['united'],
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
export const CENTRAL_UPPER_LABELS = [
  labelAt('mall', 'University Mall', 191, 1738, 8, { band: 'mid', priority: 4 }),
  labelAt('gate', 'Gate of Wisdom', 91, 1739.55, 6.6, { band: 'mid', priority: 3 }),
  labelAt('library', 'University Library', 44.5, 1739.5, 18, { band: 'mid', priority: 5 }),
  labelAt('tin-ka-ping', 'Tin Ka Ping Building', 2.5, 1739.5, 44, { band: 'mid', priority: 14 }),
  labelAt('science', 'Science Centre', 353, 1743, 16, { band: 'mid', priority: 10 }),
  labelAt('kao', 'Charles Kuen Kao Building', 366.5, 1715, 20, { band: 'mid', priority: 15 }),
  labelAt('rrs', 'Run Run Shaw Science Building', 365, 1804, 32, { band: 'mid', priority: 9 }),
  labelAt('mmw', 'Mong Man Wai Building', 484, 1678, 32, { band: 'mid', priority: 12 }),
  labelAt('pool', 'University Swimming Pool', 97, 1906, 6, { band: 'mid', priority: 13 }),
  labelAt('bfc', 'Benjamin Franklin Centre', 78.3, 1862.7, 18, { band: 'mid', priority: 19 }),
  labelAt('fulton', 'John Fulton Centre', 14.6, 1878.6, 18, { band: 'mid', priority: 20 }),
  labelAt('uab', 'University Administration Building', 86.4, 1795.2, 14, { band: 'mid', priority: 21 }),
  labelAt('lsk', 'Lee Shau Kee Building', -56.9, 1734.2, 20, { band: 'mid', priority: 11 }),
  labelAt('art-museum', 'Art Museum', 173, 1772, 16, { band: 'mid', priority: 23 }),
  labelAt('ics', 'Institute of Chinese Studies', 139, 1771, 18, { band: 'mid', priority: 24 }),
  labelAt('harmony', 'Pavilion of Harmony', 564, 1518, 12, { band: 'far', priority: 6 }),
  labelAt('new-asia-water-tower', 'New Asia Water Tower', 427, 1604.5, 38, { band: 'far', priority: 7 }),
  labelAt('united-water-tower', 'United College Water Tower', 77.5, 1591.5, 36, { band: 'far', priority: 8 }),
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
    return 48;
  };
}

function mat(THREE, color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.78,
    metalness: opts.metalness ?? 0.04,
    map: opts.map || null,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    depthWrite: opts.depthWrite ?? true,
    side: opts.side ?? THREE.FrontSide,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    envMapIntensity: opts.envMapIntensity ?? 1,
  });
}

function glass(THREE, color = 0x8eb8c6, opacity = 0.42) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.08,
    metalness: 0.22,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 1.35,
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

function makeCanvasTexture(THREE, draw, w = 512, h = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function drawMallPaving(ctx, w, h) {
  ctx.fillStyle = '#938e83';
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) {
    for (let x = 0; x < w; x += 32) {
      const shade = 176 + ((x*13 + y*7) % 15);
      ctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 8})`;
      ctx.fillRect(x, y, 31, 31);
    }
  }
}

function drawWaffleGrid(ctx, w, h) {
  ctx.fillStyle = '#e4d8c4';
  ctx.fillRect(0, 0, w, h);
  const cols = 18;
  const cw = w / cols;
  for (let i = 0; i < cols; i++) {
    const x = i * cw;
    ctx.fillStyle = '#d8cbb6';
    ctx.fillRect(x + cw * 0.08, 0, cw * 0.84, h);
    ctx.fillStyle = '#cfc0a8';
    ctx.beginPath();
    ctx.ellipse(x + cw * 0.5, 10, cw * 0.38, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d4a52';
    ctx.fillRect(x + cw * 0.42, 18, cw * 0.16, h - 28);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(x + cw * 0.12, 0, cw * 0.12, h);
  }
}

function drawCrest(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#f4f1ea';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#5b2d82';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.42, w * 0.28, h * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d4b15a';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.2);
  ctx.lineTo(w * 0.62, h * 0.46);
  ctx.lineTo(w * 0.5, h * 0.64);
  ctx.lineTo(w * 0.38, h * 0.46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5b2d82';
  ctx.font = `bold ${Math.round(h * 0.09)}px serif`;
  ctx.textAlign = 'center';
  ctx.fillText('CUHK', w * 0.5, h * 0.86);
}

function drawRainbow(ctx, w, h) {
  const colors = ['#c43b3b', '#e07a2f', '#e2c23a', '#2f9a62', '#2aa3a0', '#3d8ec4', '#5a4ea8', '#7a3d9a'];
  const n = 56;
  const bw = w / n;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(i * bw, 0, bw + 0.6, h);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(i * bw, 0, bw * 0.18, h);
  }
  ctx.fillStyle = 'rgba(28,32,36,0.42)';
  for (let y = 0; y < h; y += h / 6) ctx.fillRect(0, y, w, 6);
}

function drawPool(ctx, w, h) {
  ctx.fillStyle = '#3ec4d4';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  for (let i = 1; i < 8; i++) {
    const y = (h / 8) * i;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

function drawChevron(ctx, w, h) {
  ctx.fillStyle = '#e8ecee';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#c5ced4';
  ctx.lineWidth = 3;
  for (let y = -h; y < h * 2; y += 14) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w * 0.5, y + 18);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

function makePalette(THREE) {
  const mallTex = makeCanvasTexture(THREE, drawMallPaving, 512, 512);
  mallTex.repeat.set(10, 4);
  const waffleTex = makeCanvasTexture(THREE, drawWaffleGrid, 512, 512);
  waffleTex.repeat.set(3, 1.4);
  const crestTex = makeCanvasTexture(THREE, drawCrest, 256, 256);
  crestTex.wrapS = crestTex.wrapT = THREE.ClampToEdgeWrapping;
  const rainbowTex = makeCanvasTexture(THREE, drawRainbow, 1024, 512);
  rainbowTex.repeat.set(1, 1);
  const poolTex = makeCanvasTexture(THREE, drawPool, 512, 256);
  const chevronTex = makeCanvasTexture(THREE, drawChevron, 512, 256);
  return {
    mallTex,
    waffleTex,
    crestTex,
    rainbowTex,
    poolTex,
    chevronTex,
    white: mat(THREE, 0xedf0f2, { roughness: 0.62 }),
    whiteConcrete: mat(THREE, 0xe4e7ea, { roughness: 0.7 }),
    libraryWhite: mat(THREE, 0xf1eee6, { roughness: 0.58 }),
    librarySand: mat(THREE, 0xe4dccb, { roughness: 0.66 }),
    waffle: mat(THREE, 0xffffff, { roughness: 0.64, map: waffleTex }),
    concrete: mat(THREE, 0xc5c2bb, { roughness: 0.78 }),
    concreteDark: mat(THREE, 0x6f6c66, { roughness: 0.82 }),
    warmGrey: mat(THREE, 0xb7b3aa, { roughness: 0.8 }),
    ribbed: mat(THREE, 0xcfc6b4, { roughness: 0.8 }),
    scienceCream: mat(THREE, 0xb7b3aa, { roughness: 0.76 }),
    scienceGrey: mat(THREE, 0x8a8680, { roughness: 0.82 }),
    rawTower: mat(THREE, 0xcfc8bc, { roughness: 0.84 }),
    rawTowerLite: mat(THREE, 0xd8d2c6, { roughness: 0.8 }),
    slate: mat(THREE, 0x3a4046, { roughness: 0.58, metalness: 0.08 }),
    charcoal: mat(THREE, 0x2b3034, { roughness: 0.5, metalness: 0.12 }),
    granite: mat(THREE, 0xffffff, { roughness: 0.82, map: mallTex }),
    graniteLite: mat(THREE, 0xc8c4ba, { roughness: 0.7 }),
    graniteDark: mat(THREE, 0x5c6166, { roughness: 0.68 }),
    lawn: mat(THREE, 0x5f8a45, { roughness: 0.92 }),
    lawnLite: mat(THREE, 0x73964f, { roughness: 0.9 }),
    leaf: mat(THREE, 0x2f5a32, { roughness: 0.86 }),
    leafDark: mat(THREE, 0x244828, { roughness: 0.88 }),
    pine: mat(THREE, 0x1f4a2c, { roughness: 0.88 }),
    bark: mat(THREE, 0x5a3d28, { roughness: 0.9 }),
    bronze: mat(THREE, 0x1a1512, { roughness: 0.28, metalness: 0.72 }),
    bronzeLite: mat(THREE, 0x3a2e24, { roughness: 0.26, metalness: 0.66 }),
    pinkGranite: mat(THREE, 0xc4a090, { roughness: 0.7 }),
    limestone: mat(THREE, 0xe6dcc8, { roughness: 0.58 }),
    limestoneLite: mat(THREE, 0xf0e8d8, { roughness: 0.54 }),
    icsWhite: mat(THREE, 0xf2efe8, { roughness: 0.6 }),
    tileRoof: mat(THREE, 0x2c3840, { roughness: 0.46, metalness: 0.12 }),
    lotus: mat(THREE, 0x2f6b3c, { roughness: 0.72 }),
    lotusBloom: mat(THREE, 0xe8a0b4, { roughness: 0.48 }),
    lotusWater: new THREE.MeshStandardMaterial({
      color: 0x2f7f78,
      roughness: 0.04,
      metalness: 0.52,
      transparent: true,
      opacity: 0.94,
      envMapIntensity: 2.4,
    }),
    darkWater: new THREE.MeshStandardMaterial({
      color: 0x416e69,
      roughness: 0.15,
      metalness: 0.31,
      transparent: false,
      opacity: 1,
      envMapIntensity: 2.8,
    }),
    reflect: new THREE.MeshStandardMaterial({
      color: 0x1e333c,
      roughness: 0.03,
      metalness: 0.64,
      transparent: true,
      opacity: 0.94,
      envMapIntensity: 1.85,
    }),
    gold: mat(THREE, 0xc4a15a, { roughness: 0.36, metalness: 0.46 }),
    purple: mat(THREE, 0x5b2d82, { roughness: 0.48 }),
    glass: glass(THREE, 0x9ec4d0, 0.38),
    glassDeep: glass(THREE, 0x3d5560, 0.62),
    glassLite: glass(THREE, 0xc5dde6, 0.32),
    glassBlue: glass(THREE, 0x3d6d86, 0.55),
    tealGlass: glass(THREE, 0x4f9aa0, 0.5),
    lime: mat(THREE, 0xb7d24a, { roughness: 0.48 }),
    limeDeep: mat(THREE, 0x9bbb38, { roughness: 0.52 }),
    poolDeck: mat(THREE, 0xe8e6e0, { roughness: 0.7 }),
    poolWater: mat(THREE, 0x3ec4d4, { roughness: 0.12, metalness: 0.18, map: poolTex, transparent: true, opacity: 0.92 }),
    pavilionGreen: mat(THREE, 0x3f7a45, { roughness: 0.62 }),
    skyMirror: new THREE.MeshStandardMaterial({
      color: 0x6eb8cc,
      roughness: 0.03,
      metalness: 0.58,
      transparent: true,
      opacity: 0.9,
      envMapIntensity: 1.7,
    }),
    wood: mat(THREE, 0x4a3424, { roughness: 0.7 }),
    stoneRim: mat(THREE, 0x6d675c, { roughness: 0.76 }),
    cream: mat(THREE, 0xe8e2d6, { roughness: 0.72 }),
    sand: mat(THREE, 0xd9cfc0, { roughness: 0.76 }),
    sandstone: mat(THREE, 0xd4c4a4, { roughness: 0.78 }),
    stone: mat(THREE, 0xcfc6b4, { roughness: 0.8 }),
    stoneDark: mat(THREE, 0x938a7c, { roughness: 0.82 }),
    coping: mat(THREE, 0xeceae2, { roughness: 0.64 }),
    trim: mat(THREE, 0xd5d0c6, { roughness: 0.66 }),
    roof: mat(THREE, 0x8d8a84, { roughness: 0.78 }),
    bamboo: mat(THREE, 0x7f944c, { roughness: 0.84 }),
    greyShaft: mat(THREE, 0x8d9498, { roughness: 0.62 }),
    silver: mat(THREE, 0xc5ccd0, { roughness: 0.42, metalness: 0.28 }),
    chevron: mat(THREE, 0xe8ecee, { roughness: 0.6, map: chevronTex }),
    rainbow: mat(THREE, 0xffffff, { roughness: 0.28, metalness: 0.12, map: rainbowTex }),
    crest: mat(THREE, 0xffffff, { roughness: 0.45, map: crestTex }),
    water: mat(THREE, 0x4aa8b8, { roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.88 }),
  };
}

function addTree(THREE, parent, mats, x, y, z, scale = 1) {
  cyl(THREE, parent, 0.09 * scale, 0.14 * scale, 1.45 * scale, mats.bark, x, y + 0.72 * scale, z, 7);
  const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(1.12 * scale, 0), mats.leafDark);
  leaf.position.set(x, y + 1.85 * scale, z);
  leaf.scale.set(1.05, 0.9, 1.05);
  addMesh(parent, leaf, true);
}

function addCanopyTree(THREE, parent, mats, x, y, z, scale = 1.8) {
  cyl(THREE, parent, 0.12 * scale, 0.2 * scale, 2.1 * scale, mats.bark, x, y + 1.05 * scale, z, 8);
  const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(1.55 * scale, 1), mats.leafDark);
  canopy.position.set(x, y + 2.85 * scale, z);
  canopy.scale.set(1.18, 0.82, 1.12);
  addMesh(parent, canopy, true);
}

function addPine(THREE, parent, mats, x, y, z, scale = 1.4) {
  cyl(THREE, parent, 0.08 * scale, 0.14 * scale, 2.4 * scale, mats.bark, x, y + 1.2 * scale, z, 7);
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry((1.15 - i * 0.22) * scale, 1.35 * scale, 8), mats.pine);
    cone.position.set(x, y + (2.15 + i * 0.85) * scale, z);
    addMesh(parent, cone, true);
  }
}

function placeGroup(THREE, name, east, south, getGroundY) {
  const g = new THREE.Group();
  g.name = name;
  const [x, z] = surveyToScene(east, south);
  g.position.set(x, getGroundY(x, z), z);
  return g;
}

function addMallColonnade(THREE, parent, mats, x, y, z, span, alongX = true, entrance = false, stair = false) {
  const n = Math.max(4, Math.round(span / 2.4));
  for (let i = 0; i < n; i++) {
    // The south colonnade has a wider opening at the East Wing door.
    // At the east end of the terrace the third post otherwise
    // occupies the west edge of stair 217711476 (E208.55).
    const inset = entrance && i === n - 1 ? .87 : stair && i === 2 ? .68 : 0;
    const t = -span / 2 + (span * (i + 0.5)) / n - inset;
    if (alongX) box(THREE, parent, 0.28, 2.55, 0.28, mats.white, x + t, y + 1.28, z);
    else box(THREE, parent, 0.28, 2.55, 0.28, mats.white, x, y + 1.28, z + t);
  }
  if (alongX) {
    box(THREE, parent, span + 0.5, 0.16, 1.55, mats.limestoneLite, x, y + 2.64, z, false);
    box(THREE, parent, span + 0.7, 0.08, 1.72, mats.tileRoof, x, y + 2.76, z, false);
  } else {
    box(THREE, parent, 1.55, 0.16, span + 0.5, mats.limestoneLite, x, y + 2.64, z, false);
    box(THREE, parent, 1.72, 0.08, span + 0.7, mats.tileRoof, x, y + 2.76, z, false);
  }
}

function addLotusPads(THREE, parent, mats, x, y, z, count = 7) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const r = 1.3 + (i % 5) * 0.4;
    const pad = cyl(THREE, parent, 0.35, 0.35, 0.07, mats.lotus, x + Math.cos(a) * r, y, z + Math.sin(a) * r * 0.78, 16, false);
    pad.rotation.y = a;
    if (i % 2 === 0) {
      cyl(THREE, parent, 0.12, 0.15, 0.18, mats.lotusBloom, x + Math.cos(a) * r, y + 0.2, z + Math.sin(a) * r * 0.78, 8, false);
    }
  }
}

function buildRemoteSensingLab(THREE, mats, getGroundY) {
  const site = FOK_YING_TUNG;
  const hall = seatSurveyMass(THREE, getGroundY, site.roofSurvey, 1);
  hall.name = site.id;
  const { local, ground } = hall.userData;
  const h = site.h * SCALE;
  const pitch = h / site.floors;
  const blue = mat(THREE, 0x577999, { roughness: 0.56 });
  const along = (i, t) => {
    const a = local[i];
    const b = local[(i + 1) % local.length];
    return a.map((v, j) => v + (b[j] - v) * t);
  };

  // The high link is open underneath in the CUHK opening photographs.
  // Preserve the entire surveyed roof. Seat only the laboratory and the
  // far stair on continuous foundations, with a pier between them.
  const lab = [...local.slice(0, 7), along(6, 0.44), along(12, 0.42), ...local.slice(13)];
  const stair = [along(6, 0.89), ...local.slice(7, 13), along(12, 0.08)];
  for (const footprint of [lab, stair]) {
    addSurveySkirt(THREE, hall, mats, footprint, ground, 1);
    hall.add(extrudeLocalRing(THREE, footprint, h - pitch, mats.whiteConcrete));
  }
  const [x, z] = along(6, 0.66);
  const [u, v] = along(12, 0.25);
  const pierX = (x + u) / 2;
  const pierZ = (z + v) / 2;
  const bottom = getGroundY(hall.position.x + pierX, hall.position.z + pierZ) - hall.position.y - 0.8;
  cyl(THREE, hall, 0.74, 0.64, h - pitch - bottom, mats.whiteConcrete,
    pierX, (h - pitch + bottom) / 2, pierZ);
  const link = extrudeLocalRing(THREE, local, pitch - 0.16, mats.white);
  link.position.y = h - pitch;
  hall.add(link);
  const roof = extrudeLocalRing(THREE, local, 0.16, mats.roof);
  roof.name = site.id + '-roof';
  roof.position.y = h - 0.16;
  hall.add(roof);

  local.forEach(([x, z], i) => {
    const [u, v] = local[(i + 1) % local.length];
    const span = Math.hypot(u - x, v - z);
    const face = new THREE.Group();
    face.position.set((x + u) / 2, 0, (z + v) / 2);
    face.rotation.y = Math.atan2(z - v, u - x);
    hall.add(face);
    box(THREE, face, span, 0.14, 0.14, blue, 0, h - 0.08, 0, false);
    const bridge = i === site.front || i === site.side;
    if (span < 2.2 || (i > 6 && i < 12)) return;
    for (let j = 0; j < site.floors; j++) {
      const top = j === site.floors - 1;
      const length = top || !bridge ? span : span * (i === 6 ? 0.44 : 0.58);
      const centre = (i === 6 ? -1 : 1) * (span - length) / 2;
      const y = (j + 0.52) * pitch;
      const bays = Math.max(1, Math.round(length / (top ? 1.42 : 1.08)));
      box(THREE, face, length - 0.4, 1.24, 0.1, mats.glassBlue, centre, y, 0.06, false);
      box(THREE, face, length, 0.17, 0.45, mats.white, centre, y + 0.74, 0.19);
      box(THREE, face, length, 0.13, 0.21, mats.white, centre, y - 0.67, 0.1);
      for (let k = 1; k < bays; k++) {
        const pos = centre + length * (k / bays - 0.5);
        box(THREE, face, 0.13, 1.32, 0.26, mats.white, pos, y, 0.14, false);
      }
    }
  });
  const plant = roofFrame(THREE, hall, site, ...site.core, 2);
  box(THREE, plant, 3.36, 1.24, 2.4, mats.white, 0, 0.62, 0);
  box(THREE, plant, 3.5, 0.13, 2.55, mats.silver, 0, 1.28, 0);
  return hall;
}

function buildReceivingStation(THREE, mats, getGroundY) {
  const station = new THREE.Group();
  station.name = 'satellite-station';
  for (const site of [RECEIVER, RECEIVER_NORTH, RECEIVER_SOUTH]) {
    const base = buildHillsideHall(THREE, mats, getGroundY, site, mats.whiteConcrete, (face, span, h, i) => {
      if ((site === RECEIVER_NORTH && i < 3) || (site === RECEIVER_SOUTH && i > 3)) return;
      if (site === RECEIVER && i === 1) return;
      const bays = Math.max(1, Math.round(span / 1.13));
      for (let j = 0; j < bays; j++) {
        const x = span * ((j + 0.5) / bays - 0.5);
        box(THREE, face, 0.86, 0.68, 0.12, mats.glassDeep, x, h - 0.87, 0.06, false);
      }
      box(THREE, face, span, 0.14, 0.23, mats.silver, 0, h - 1.29, 0.1, false);
    });
    station.add(base);
    if (site !== RECEIVER) continue;
    const radome = roofFrame(THREE, base, site, 215.9, 1554.4, 4);
    const radius = 3.54;
    cyl(THREE, radome, 2.65, 2.84, 0.57, mats.whiteConcrete, 0, 0.28, 0, 32);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mats.white);
    shell.position.y = 2.98;
    addMesh(radome, shell);

    // Trace the pentagonal and hexagonal seams on the white radome.
    const frame = new THREE.IcosahedronGeometry(1, 0);
    const vertices = frame.attributes.position;
    const seams = [];
    function arc(a, b) {
      for (let j = 0; j < 8; j++) {
        for (const t of [j / 8, (j + 1) / 8]) {
          seams.push(a.clone().lerp(b, t).setLength(radius + 0.005));
        }
      }
    }
    for (let i = 0; i < vertices.count; i += 3) {
      const triangle = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(vertices, i + j));
      triangle.forEach((a, j) => {
        const b = triangle[(j + 1) % 3];
        const c = triangle[(j + 2) % 3];
        const first = a.clone().lerp(b, 1 / 3);
        arc(first, a.clone().lerp(c, 1 / 3));
        if (a.x < b.x || (a.x === b.x && (a.y < b.y || (a.y === b.y && a.z < b.z)))) {
          arc(first, b.clone().lerp(a, 1 / 3));
        }
      });
    }
    frame.dispose();
    shell.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seams),
      new THREE.LineBasicMaterial({ color: 0xc4c9c9 })));
  }
  // Scattered trees on the exposed shoulders below the radome. Leave
  // the service apron and the path on the north side open.
  for (const [east, south, size] of [
    [191,1551,1.27], [194,1556,.95], [197,1547,1.07], [202,1550,.82],
    [197,1564,1.2], [201,1561,1.05], [207,1568,.92], [211,1566,.74],
    [214,1572,1.09], [218,1574,.8], [231,1570,.92], [234,1566,1.06],
  ]) {
    const [x, z] = surveyToScene(east, south);
    addCanopyTree(THREE, station, mats, x, getGroundY(x, z) - .15, z, size);
  }
  return station;
}

function scienceWing(THREE, mats, getGroundY, site, terraceY) {
  const north = site === CHARLES_KAO;
  return buildHillsideHall(THREE, mats, getGroundY, site, mats.scienceCream, (face, span, h, i) => {
    const pitch = (h - 0.16) / site.floors;
    const bays = Math.max(1, Math.round((span - 0.26) / 2.25));
    // Set the shade ends back at the tight service-lane corner.
    const shadeSpan = site === SCIENCE_SOUTH && (i === 17 || i === 18) ? span - 1.3 : span;
    const w = shadeSpan - 0.28;
    const towardCourt = north ? i >= 29 || i < 3 : i < 17;
    const shade = towardCourt ? 0.44 : 0.28;
    // Leave the two link doors free of projecting window frames.
    if (north && i === 40) return;
    for (let j = 0; j < site.floors; j++) {
      const y = j * pitch;
      box(THREE, face, w, pitch * 0.62, 0.08, mats.glassDeep, 0, y + pitch / 2, 0.06, false);
      box(THREE, face, shadeSpan, 0.2, shade, mats.scienceCream, 0, y + pitch - 0.24, shade / 2);
      box(THREE, face, shadeSpan, 0.08, shade - 0.02, mats.concreteDark, 0, y + pitch - 0.38, shade / 2, false);
      for (let k = 0; k <= bays; k++) {
        const x = (w - 0.16) * (k / bays - 0.5);
        box(THREE, face, 0.16, pitch - 0.25, 0.19, mats.scienceCream, x, y + pitch * 0.46, 0.1, false);
      }
    }
  }, terraceY);
}

// CUHK building photos 16 and 17 show the East Block's narrow concrete
// bays and the Medical Sciences transfer arcade facing the same court.
function labWindows(THREE, mats, face, span, start, pitch, floors, bayWidth) {
  const width = span - 0.32;
  const bays = Math.max(1, Math.round(width / bayWidth));
  for (let j = 0; j < floors; j++) {
    const y = start + (j + 0.53) * pitch;
    box(THREE, face, width, pitch * 0.62, 0.08, mats.glassDeep, 0, y, 0.05, false);
    box(THREE, face, width, 0.055, 0.06, mats.whiteConcrete, 0, y + pitch * 0.14, 0.1, false);
    box(THREE, face, width, 0.095, 0.21, mats.concrete, 0, y - pitch * 0.32, 0.105);
  }
  for (let k = 1; k < bays; k++) {
    const x = width * (k / bays - 0.5);
    const post = k % 2 === 0;
    box(THREE, face, post ? 0.12 : 0.055, floors * pitch, post ? 0.17 : 0.125,
      mats.whiteConcrete, x, start + floors * pitch / 2, 0.07, false);
  }
}

function labDoor(THREE, mats, face, x, y) {
  box(THREE, face, 2.34, 1.82, 0.04, mats.glassDeep, x, y + 0.94, 0.025);
  for (const dx of [-1.16, 0, 1.16]) {
    box(THREE, face, 0.07, 1.82, 0.03, mats.white, x + dx, y + 0.94, 0.065, false);
  }
  box(THREE, face, 2.36, 0.07, 0.03, mats.white, x, y + 1.51, 0.065, false);
}

// Flared concrete columns beneath the projecting lab floors.
function labArcade(THREE, mats, face, width, height, bays) {
  const step = width / bays;
  const shape = new THREE.Shape();
  const neck = height - 1.16;
  shape.moveTo(-0.14, 0);
  shape.lineTo(-0.14, neck);
  shape.quadraticCurveTo(-0.14, height, -step / 2, height);
  shape.lineTo(step / 2, height);
  shape.quadraticCurveTo(0.14, height, 0.14, neck);
  shape.lineTo(0.14, 0);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.39, bevelEnabled: false, curveSegments: 5 });
  for (let i = 0; i < bays; i++) {
    const pier = new THREE.Mesh(geometry, mats.whiteConcrete);
    pier.position.set((i + 0.5) * step - width / 2, 0, 0.14);
    pier.castShadow = pier.receiveShadow = true;
    face.add(pier);
  }
  box(THREE, face, width, 0.32, 0.56, mats.whiteConcrete, 0, height + 0.15, 0.28);
}

function scienceEast(THREE, mats, getGroundY) {
  const site = { ...SCIENCE_EAST, baseM: 94.27 }; // west landing
  const hall = buildHillsideHall(THREE, { ...mats, stoneDark: mats.concrete }, getGroundY,
    site, mats.whiteConcrete, (face, span, h, i) => {
      const pitch = (h - 0.16) / site.floors;
      if (i === 6) {
        // Keep the projecting piers either side of the west approach.
        labArcade(THREE, mats, face, 10, pitch + 0.25, 4);
        labDoor(THREE, mats, face, -2.48, 0);
      }
      labWindows(THREE, mats, face, span, pitch, pitch, site.floors - 1, 1.16);
      if (i !== 6) labWindows(THREE, mats, face, span, 0, pitch, 1, 1.16);
      if (i === 6 || i === 8) {
        for (let j = 2; j < site.floors; j++) {
          for (const x of [-0.3, 0.3]) {
            box(THREE, face, 0.65, 0.43, 0.36, mats.scienceCream, x * span, j * pitch + 0.72, 0.22);
          }
        }
      }
    });
  const roof = roofFrame(THREE, hall, site, 442, 1777, 9);
  for (const x of [-7, -3.5, 0, 3.5, 7]) {
    box(THREE, roof, 1.45, 0.68, 1.35, mats.concrete, x, 0.34, 0);
  }
  return hall;
}

function medicalSciences(THREE, mats, getGroundY) {
  // Survey 246030 is a single outline. The Lands Department aerial shows
  // the narrow link and small teaching roof below the long plant deck.
  // Estimate the annex at two levels, connecting to the LG court uphill.
  const group = new THREE.Group();
  group.name = MEDICAL_SCIENCES.id;
  const main = surveyWing(MEDICAL_SCIENCES, 'labs', MEDICAL_SCIENCES.h, [0, 1, 2, 17, 18, 19, 20, 21, 22, 23]);
  const annex = surveyWing(MEDICAL_SCIENCES, 'annex', 10.6, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]);
  main.baseM = 100.2;
  annex.baseM = 93.89;
  const palette = { ...mats, stoneDark: mats.concrete };
  const hall = buildHillsideHall(THREE, palette, getGroundY, main, mats.whiteConcrete, (face, span, h, i) => {
    const edge = main.corners[i];
    const pitch = (h - 0.16) / MEDICAL_SCIENCES.floors;
    const arcade = 2 * pitch;
    if (edge === 1) {
      labArcade(THREE, mats, face, span, arcade, 10);
      // Follow the rise between the path endpoint and the threshold.
      const run = 3.6 * SCALE;
      const rise = getGroundY(...surveyToScene(429, 1751)) - (main.baseM - 12) * SCALE;
      const slope = Math.atan2(rise, run);
      const paving = box(THREE, face, 2.61, 0.12, Math.hypot(run, rise), mats.graniteLite,
        -3.3, rise / 2 - 0.02, run / 2, false);
      paving.rotation.x = slope;
      labDoor(THREE, mats, face, -3.3, rise + 0.04);
      labWindows(THREE, mats, face, span, pitch, pitch, 1, 1.06);
    } else if (edge === 23) {
      // Opposite arrival is 6.87 metres higher on the north drive.
      labDoor(THREE, mats, face, 0, 6.87 * SCALE);
    }
    if (edge !== 1 && edge !== 23 && span < 5) return;
    labWindows(THREE, mats, face, span, arcade, pitch, 4, 1.06);
    const upper = h - 0.16 - 6 * pitch;
    box(THREE, face, span - 0.32, upper, 0.09, mats.glassDeep, 0, h - 0.16 - upper / 2, 0.06, false);
    for (let j = 1; j < 3; j++) {
      box(THREE, face, span - 0.32, 0.33, 0.17, mats.concrete, 0, h - 0.16 - pitch * j, 0.09);
    }
    const fins = Math.round(span / 1.6);
    for (let j = 0; j < fins; j++) {
      box(THREE, face, 0.83, upper - 0.24, 0.57, mats.white, span * ((j + 0.5) / fins - 0.5),
        h - 0.16 - upper / 2, 0.29);
    }
  });
  const roof = roofFrame(THREE, hall, main, 450, 1740.5, 1);
  for (const z of [-3.1, 3.1]) {
    for (let i = -4; i <= 4; i++) {
      box(THREE, roof, 2.56, 1.03, 2.6, mats.concrete, i * 3.32, 0.515, z);
      box(THREE, roof, 2.15, 0.12, 2.05, mats.scienceGrey, i * 3.32, 1.06, z);
    }
  }
  group.add(hall);
  group.add(buildHillsideHall(THREE, palette, getGroundY, annex, mats.concrete, (face, span, h, i) => {
    labWindows(THREE, mats, face, span, h / 2, h / 2 - 0.2, 1, 1.1);
    if (annex.corners[i] === 14) labDoor(THREE, mats, face, -1.1, 0);
  }));
  return group;
}

function buildLectureHall(THREE, mats, getGroundY, terraceY) {
  const hall = seatSurveyMass(THREE, getGroundY, LECTURE_DRUM.roofSurvey, 1, terraceY);
  hall.name = LECTURE_DRUM.id;
  const { local, ground } = hall.userData;
  const h = LECTURE_DRUM.h * SCALE;
  addSurveySkirt(THREE, hall, mats, local, ground, 1);
  const point = (east, south) => [(east - ground.east) * SCALE, (south - ground.south) * SCALE];
  const base = 3.82;
  const [coreX, coreZ] = point(361, 1737);
  box(THREE, hall, 6.8, base, 5.3, mats.scienceGrey, coreX, base / 2, coreZ);
  for (const [e, s] of [[347, 1731], [347, 1742], [372, 1731], [372, 1742]]) {
    const [x, z] = point(e, s);
    cyl(THREE, hall, 0.6, 0.72, base, mats.concrete, x, base / 2, z, 16);
  }
  const drum = extrudeLocalRing(THREE, local, h - base - 0.2, mats.concreteDark);
  drum.position.y = base;
  hall.add(drum);
  const roof = extrudeLocalRing(THREE, local, 0.2, mats.roof);
  roof.name = hall.name + '-roof';
  roof.position.y = h - 0.2;
  hall.add(roof);
  // The lecture theatre is raised over the pedestrian court. Follow the
  // curved bays with paired concrete ribs and centre the crest on the west.
  for (let i = 0; i < local.length; i++) {
    if (i >= 3 && i <= 9) continue;
    const [x, z] = local[i];
    const [u, v] = local[(i + 1) % local.length];
    const span = Math.hypot(u - x, v - z);
    const face = new THREE.Group();
    face.position.set((x + u) / 2, base, (z + v) / 2);
    face.rotation.y = Math.atan2(v - z, x - u);
    hall.add(face);
    const rise = h - base;
    for (const y of [0.21, rise - 0.28]) {
      box(THREE, face, span, 0.44, 0.35, mats.scienceCream, 0, y, 0.13);
    }
    for (const sx of [-1, 1]) {
      box(THREE, face, 0.31, rise - 0.18, 0.4, mats.scienceCream, sx * (span / 2 - 0.15), rise / 2, 0.14);
    }
    if (i === 0) {
      box(THREE, face, 3.1, 4.3, 0.22, mats.whiteConcrete, 0, 3.1, 0.24);
      const crest = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 2.85), mats.crest);
      crest.position.set(0, 3.13, 0.36);
      addMesh(face, crest, false);
    } else {
      for (const y of [1.7, 3.1, 4.5]) {
        box(THREE, face, span, 0.16, 0.17, mats.scienceGrey, 0, y, 0.08, false);
      }
    }
  }
  return hall;
}

function buildScienceCentre(THREE, mats, getGroundY) {
  const group = new THREE.Group();
  group.name = 'science-centre';
  // Cut a stair into the west face. The outer site boundary still
  // reserves the whole approach, including the stair, in the road mask.
  const westStart = SCIENCE_COURT.roofSurvey.findIndex(([e, s]) => e === 303 && s === 1722);
  const courtRing = SCIENCE_COURT.roofSurvey.slice();
  courtRing.splice(westStart + 1, 0, [303, 1733], [318, 1733], [318, 1746], [303, 1746]);
  const court = seatSurveyMass(THREE, getGroundY, courtRing, 1);
  court.name = SCIENCE_COURT.id;
  const { local, ground } = court.userData;
  addSurveySkirt(THREE, court, mats, local, ground, 1);
  const paving = extrudeLocalRing(THREE, local, 0.08, mats.graniteLite, false);
  paving.name = court.name + '-roof';
  paving.position.y = 0.14;
  court.add(paving);
  const terraceY = ground.maxY + 0.22;
  group.add(court);
  const steps = new THREE.Group();
  steps.name = 'science-centre-court-steps';
  const startY = getGroundY(...surveyToScene(303, 1739.5));
  const bottom = ground.minY - 0.7;
  const count = Math.max(1, Math.ceil((terraceY - startY) / 0.13));
  const run = 15 / count;
  for (let i = 0; i < count; i++) {
    const [x, z] = surveyToScene(303 + (i + 0.5) * run, 1739.5);
    const top = startY + (terraceY - startY) * (i + 1) / count;
    box(THREE, steps, run * SCALE, top - bottom, 13 * SCALE,
      i % 2 ? mats.granite : mats.graniteLite, x, (top + bottom) / 2, z);
  }
  group.add(steps);
  group.add(scienceWing(THREE, mats, getGroundY, CHARLES_KAO, terraceY));
  group.add(scienceWing(THREE, mats, getGroundY, SCIENCE_SOUTH, terraceY));
  group.add(scienceEast(THREE, mats, getGroundY));
  group.add(medicalSciences(THREE, mats, getGroundY));
  group.add(buildLectureHall(THREE, mats, getGroundY, terraceY));

  // Leave a paved approach to the raised hall, framed by planted strips.
  for (const [e, s, w] of [[322, 1730, 29], [322, 1749, 29], [392, 1730, 22], [392, 1749, 22]]) {
    const [x, z] = surveyToScene(e, s);
    box(THREE, group, w * SCALE, 0.16, 2.65, mats.granite, x, terraceY + 0.08, z);
    box(THREE, group, w * SCALE - 0.36, 0.12, 2.3, mats.lawn, x, terraceY + 0.19, z);
    addCanopyTree(THREE, group, mats, x, terraceY + 0.25, z, 1.16);
  }
  return group;
}

function mallTerraceGrade(getGroundY) {
  // The surveyed paving is level. The old maximum picked up the
  // adjacent hillside and lifted the entire terrace by nine metres.
  const top = (MALL_LEVEL-DATUM_M)*SCALE;
  let low = top - .5;
  for (let east = 64; east <= 206; east += 1) {
    for (let south = 1721; south <= 1757; south += 1) {
      const y = getGroundY(...surveyToScene(east, south));
      low = Math.min(low, y);
    }
  }
  return { top, bottom: low - 0.24 };
}

function addMallBasin(THREE, parent, mats, x, z, width, depth, grade) {
  const rim = 0.42 * SCALE;
  const innerW = width - 2 * rim;
  const innerD = depth - 2 * rim;
  // A solid bed starts at the paving datum; the water stays below all four lips.
  box(THREE, parent, width, 0.09, depth, mats.stoneRim, x, grade + 0.045, z, false);
  const water = box(THREE, parent, innerW, 0.055, innerD, mats.darkWater, x, grade + 0.1175, z, false);
  water.receiveShadow = true;
  for (const side of [-1, 1]) {
    box(THREE, parent, width, 0.105, rim, mats.graniteLite, x, grade + 0.1425, z + side * (depth - rim) / 2, false);
    box(THREE, parent, rim, 0.105, innerD, mats.graniteLite, x + side * (width - rim) / 2, grade + 0.1425, z, false);
  }
}

// The Forum lies north of The Beacon. The pool edges, stepping stones,
// round platform and raked seats follow the mapped garden (OSM 230088369).
function buildForum(THREE, g, mats, grade) {
  const { top, bottom } = grade;
  const [x,z] = surveyToScene(91.95,1715.5);
  const [cx,cz] = surveyToScene(92.55,1718.1);
  const base = box(THREE,g,38*SCALE,top-bottom,5.8*SCALE,
    mats.graniteLite,cx,(top+bottom)/2,cz,false);
  base.userData.walkDeck = 'terrace';
  for (const [a,b] of [[73.8,84.6],[84.6,99.7],[99.7,111.3]]) {
    const [px,pz] = surveyToScene((a+b)/2,1720.7);
    addMallBasin(THREE,g,mats,px,pz,(b-a)*SCALE,7.8*SCALE,top);
  }
  const platform = cyl(THREE,g,3.25*SCALE,3.25*SCALE,1.05,mats.graniteLite,
    x,top-.285,z,32,false);
  platform.userData.walkDeck = 'terrace';
  for (let i=0; i<7; i++) {
    const [u,v] = surveyToScene(91.8,1719.12+i*.85);
    const stone = box(THREE,g,1.7*SCALE,.16,.72*SCALE,
      mats.limestone,u,top+.16,v,false);
    stone.userData.walkDeck = 'terrace';
  }
  // Four concentric seat rows with alternating light and dark stone. Their backs extend
  // down into the slope and the outer rail is open towards the stage.
  for (let i=0; i<4; i++) {
    const r = (3.62+.78*i)*SCALE;
    const h = top+.24+(i+1)*.23;
    for (let j=0; j<16; j++) {
      const a = (j+.5)*Math.PI/16;
      const u = x+r*Math.cos(a), v = z-r*Math.sin(a);
      const w = (r+.22)*.199;
      const seat = box(THREE,g,.44,h-bottom,w,i%2 ? mats.warmGrey : mats.ribbed,
        u,(h+bottom)/2,v,false);
      seat.rotation.y = a;
      seat.userData.walkDeck = 'terrace';
      if (i === 3) {
        box(THREE,g,.055,.06,w,mats.silver,u,h+.53,v,false).rotation.y = a;
        if (j%2 === 0) cyl(THREE,g,.024,.024,.54,mats.silver,u,h+.27,v,6);
      }
    }
  }

  // The open pergola (437403496) bends around the seats and returns
  // over the two straight benches. Keep a clear gap behind the rail.
  const roof = top+3.03;
  function bay(u,v,a,width,pillar) {
    const plinth = box(THREE,g,1.88,top+1.045-bottom,width+.08,
      mats.graniteLite,u,(top+1.045+bottom)/2,v,false);
    plinth.rotation.y = a;
    plinth.userData.walkDeck = 'terrace';
    for (const side of [-1,1]) {
      const px = u + side*.71*Math.cos(a), pz = v - side*.71*Math.sin(a);
      box(THREE,g,.09,.13,width,mats.ribbed,px,roof,pz,false).rotation.y = a;
      if (pillar) cyl(THREE,g,.075,.09,roof-bottom,mats.librarySand,
        px,(roof+bottom)/2,pz,7);
    }
    box(THREE,g,1.83,.095,.095,mats.libraryWhite,u,roof+.1,v,false).rotation.y = a;
    if (!pillar) {
      box(THREE,g,.32,top+1.31-bottom,width*.76,mats.ribbed,
        u+.59*Math.cos(a),(top+1.31+bottom)/2,v-.59*Math.sin(a),false).rotation.y = a;
    }
  }
  for (let i=0; i<=24; i++) {
    const a = .16 + (Math.PI-.32)*i/24;
    bay(x+4.98*Math.cos(a),z-4.98*Math.sin(a),a,.72,i%3 === 0);
  }
  for (const [start,end] of [[73.6,81.8],[102,111.25]]) {
    for (let i=0; i<=8; i++) {
      const [u,v] = surveyToScene(start+(end-start)*i/8,1713.75);
      bay(u,v,Math.PI/2,.68,i%4 === 0);
    }
  }
}

// Broad granite bands around The Beacon and between the two rows of
// trees are visible from the air. Preserve the through walk in both axes.
function mallPaving(THREE,g,mats,y) {
  const band = (e,s,w,d) => {
    const [x,z] = surveyToScene(e,s);
    box(THREE,g,w*SCALE,.018,d*SCALE,mats.limestoneLite,x,y+.009,z,false);
  };
  for (const side of [-1,1]) {
    band(91.8+side*13,1739.9,1,26);
    band(91.8,1739.9+side*12.5,25,1);
    band(91.8+side*6.8,1739.9,.69,14);
    band(91.8,1739.9+side*6.65,12.9,.7);
    for (let e=122; e<=202; e+=16) {
      band(e,1739+side*5.1,11.8,1.28);
      for (const edge of [-1,1]) band(e+edge*5.37,1739+side*2.23,1.06,4.46);
    }
  }
}

function buildMall(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'university-mall';
  const grade = mallTerraceGrade(getGroundY);
  const yMall = grade.top;
  const [deckX, deckZ] = surveyToScene(135, 1739);
  const foundationH = grade.top - grade.bottom - 0.16;
  box(THREE, g, 142 * SCALE, foundationH, 36 * SCALE, mats.graniteDark, deckX, grade.bottom + foundationH / 2, deckZ, false);
  // The raised mall has a solid foundation. Its top replaces the hillside
  // for pedestrians, including the entrances on the north side of the mall.
  const deck = box(THREE, g, 142 * SCALE, 0.16, 36 * SCALE, mats.granite, deckX, yMall - 0.08, deckZ, false);
  deck.userData.walkDeck = 'terrace';
  for (const side of [-1, 1]) {
    box(THREE, g, 142 * SCALE, 0.022, 0.48 * SCALE, mats.graniteLite, deckX, yMall + 0.011, deckZ + side * 16.9 * SCALE, false);
  }

  // The western flight was buried inside the library. The entrance
  // threshold now meets the mall deck. Keep the eastern flight.
  {
    const edge = 206;
    const run = 4;
    const endY = getGroundY(...surveyToScene(213.6, 1738.512)) + 0.47;
    const count = Math.max(4, Math.ceil(Math.abs(yMall - endY) / 0.16));
    const tread = run / count;
    const baseY = Math.min(grade.bottom, endY - 0.24);
    for (let i = 0; i < count; i++) {
      const [x, z] = surveyToScene(edge + (i + 0.5) * tread, 1739);
      const top = yMall + (endY - yMall) * (i + 1) / count;
      const step = box(THREE, g, tread * SCALE, top - baseY, 26.4 * SCALE,
        i % 2 ? mats.granite : mats.graniteLite, x, (top + baseY) / 2, z, false);
      step.userData.walkDeck = 'terrace';
    }
  }

  for (let east = 210; east <= 312; east += 7.2) {
    const south = 1738.2 + (east - 106) * 0.003;
    const [x, z] = surveyToScene(east + 3.6, south);
    const y = getGroundY(x, z);
    const slab = box(THREE, g, 7.2 * SCALE, 0.18, 26.4 * SCALE, mats.granite, x, y + 0.38, z, false);
    slab.userData.walkDeck = 'terrace';
    slab.material.polygonOffset = true;
    slab.material.polygonOffsetFactor = -1;
    slab.material.polygonOffsetUnits = -1;
    slab.receiveShadow = true;
    box(THREE, g, 7.3 * SCALE, 0.04, 1.35 * SCALE, mats.graniteLite, x, y + 0.18, z - 9.2 * SCALE, false);
    box(THREE, g, 7.3 * SCALE, 0.04, 1.35 * SCALE, mats.graniteLite, x, y + 0.18, z + 9.2 * SCALE, false);
  }

  buildForum(THREE,g,mats,grade);
  mallPaving(THREE,g,mats,yMall);

  // Keep the gaps between beds at the crossing paths and entrances.
  const northRow = 1732.35;
  const southRow = 1747.55;
  function lawnBed(start, end, south) {
    const east = (start + end) / 2;
    const [x, z] = surveyToScene(east, south);
    const y = east <= 206 ? yMall : getGroundY(x, z);
    const width = (end - start) * SCALE;
    box(THREE, g, width, 0.15, 1.02, mats.graniteDark, x, y + 0.08, z, false);
    box(THREE, g, width - 0.24, 0.09, 0.8, mats.lawnLite, x, y + 0.19, z, false);
  }

  for (const [a, b] of [[130, 150], [152, 166], [170, 194], [196, 205], [207, 215], [219, 239], [241, 255]]) {
    lawnBed(a, b, northRow);
  }
  for (const [a, b] of [[130, 149], [151, 172], [176, 192], [194, 205]]) {
    lawnBed(a, b, southRow);
  }

  // Clipped hedges and the paired globe lights flanking the Mall.
  const globe = new THREE.SphereGeometry(.13,8,6);
  for (const south of [northRow,southRow]) {
    for (const e of [121,145,160,181,201]) {
      const [x,z] = surveyToScene(e,south);
      box(THREE,g,2.85,.33,.87,mats.graniteLite,x,yMall+.175,z,false);
      box(THREE,g,2.62,.34,.68,mats.leaf,x,yMall+.49,z,false);
      cyl(THREE,g,.035,.055,2,mats.charcoal,x,yMall+1,z,7);
      box(THREE,g,.8,.05,.05,mats.charcoal,x,yMall+1.97,z,false);
      for (const k of [-1,1]) {
        const light = new THREE.Mesh(globe,mats.limestoneLite);
        light.position.set(x+k*.38,yMall+2.11,z);
        g.add(light);
      }
    }
  }

  // Terraced lawn planters along the east end of the mall.
  for (const side of [-1, 1]) {
    for (let east = 140; east <= 292; east += 22) {
      if (east <= (side < 0 ? 250 : 206)) continue;
      const south = 1738.2 + (east - 106) * 0.003 + side * 16.8;
      const [x, z] = surveyToScene(east, south);
      const y = east <= 206 ? yMall - 0.05 : getGroundY(x, z);
      box(THREE, g, 20.4 * SCALE, 0.22, 8.8 * SCALE, mats.graniteDark, x, y + 0.16, z, false);
      box(THREE, g, 19.2 * SCALE, 0.14, 7.6 * SCALE, mats.lawn, x, y + 0.3, z, false);
      box(THREE, g, 17.6 * SCALE, 0.1, 6.2 * SCALE, mats.lawnLite, x, y + 0.4, z, false);
    }
  }

  for (const side of [-1, 1]) {
    for (let east = 112; east <= 304; east += 14) {
      // Leave the stair at the south edge of the eastern flight clear.
      const treeEast = east === 112 ? 118 : side > 0 && east === 210 ? 216 : east;
      if (treeEast <= (side < 0 ? 252 : 206)) {
        const e = side < 0 && treeEast === 168 ? 164 : treeEast;
        const [x, z] = surveyToScene(e, side < 0 ? northRow : southRow);
        const y = treeEast <= 206 ? yMall : getGroundY(x, z);
        box(THREE, g, 1.1, 0.31, 1.1, mats.graniteDark, x, y + 0.15, z);
        box(THREE, g, 0.95, 0.08, 0.95, mats.lawn, x, y + 0.34, z);
        addCanopyTree(THREE, g, mats, x, y + 0.38, z, 0.94);
        continue;
      }
      const south = 1738.2 + (treeEast - 106) * 0.003 + side * 13.8;
      const [x, z] = surveyToScene(treeEast, south);
      const y = treeEast <= 206 ? yMall - 0.03 : getGroundY(x, z);
      box(THREE, g, 6.8 * SCALE, 0.18, 6.8 * SCALE, mats.graniteDark, x, y + 0.12, z, false);
      box(THREE, g, 6.0 * SCALE, 0.14, 6.0 * SCALE, mats.lawn, x, y + 0.26, z, false);
      addCanopyTree(THREE, g, mats, x, y + 0.32, z, 1.55);
    }
  }

  // Shaded colonnade bays along the full length of University Mall.
  for (const side of [-1, 1]) {
    for (let east = 116; east <= 304; east += 18) {
      const bayEast = east === 116 ? 123 : east;
      const south = side < 0 && bayEast <= 250
        ? 1726.6 : 1738.2 + (bayEast - 106) * 0.003 + side * 12.15;
      const [x, z] = surveyToScene(bayEast, south);
      const y = bayEast <= 206 ? yMall : getGroundY(x, z) + 0.18;
      addMallColonnade(THREE, g, mats, x, y, z, (east === 116 ? 9.6 : 16.4) * SCALE, true,
        side > 0 && east === 188, side > 0 && east === 206);
    }
  }

  // Secondary flights beyond the level terrace.
  for (const east of [214, 278]) {
    const [x, z] = surveyToScene(east, 1738.2);
    const y = getGroundY(x, z);
    for (let i = 0; i < 4; i++) {
      box(THREE, g, 8.4 * SCALE, 0.12, 1.15, mats.graniteLite, x, y + 0.42 + i * 0.1, z + 11.4 * SCALE + i * 0.28, false);
      box(THREE, g, 8.4 * SCALE, 0.12, 1.15, mats.graniteLite, x, y + 0.42 + i * 0.1, z - 11.4 * SCALE - i * 0.28, false);
    }
  }

  g.userData.groundY = yMall;
  return g;
}

function buildGateOfWisdom(THREE, mats, getGroundY) {
  const g = placeGroup(THREE, 'gate-of-wisdom', 91, 1739.55, getGroundY);
  g.rotation.y = -Math.PI / 2;
  g.position.y = mallTerraceGrade(getGroundY).top;
  g.userData.groundY = g.position.y;
  // Local metres. Fit the two footings between the mapped walks at
  // south 1735.8 and 1744.1. The width is estimated from this spacing.
  g.scale.setScalar(SCALE);
  box(THREE, g, 12.8, .045, 9.4, mats.graniteLite, 0, .0225, 0, false);
  box(THREE, g, 11.2, .025, 8, mats.granite, 0, .0575, 0, false);

  // View from the library, looking along the Mall. Two asymmetric masses
  // meet just off centre. Keep the undercuts and the split open in depth.
  // https://www.cuhk.edu.hk/english/images/campus/photos/large/landmarks/3.jpg
  const bronze = mat(THREE, 0x524942, { roughness:.71, metalness:.28 });
  const edge = mat(THREE, 0x6d6054, { roughness:.57, metalness:.3 });
  const arch = new THREE.Group();
  arch.scale.x = .92;
  g.add(arch);
  function cut(points, depth, z, material = bronze) {
    const shape = new THREE.Shape(points.map(([x,y]) => new THREE.Vector2(x,y)));
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth, bevelSize:.036, bevelThickness:.06, bevelSegments:1,
    });
    const part = new THREE.Mesh(geometry,material);
    part.position.z = z-depth/2;
    part.castShadow = part.receiveShadow = true;
    arch.add(part);
  }
  cut([[-3.5,.08],[-3.36,2.4],[-3.69,2.94],[-2.76,3.66],[-1.56,3.3],[-1.43,.08]],1.73,0);
  cut([[-3.36,2.13],[-4.1,2.7],[-3.92,3.03],[-3.39,3.26],[-2.94,3.09],
    [-2.25,3.26],[-1.42,3.12],[-1.73,2.7]],2.03,.18,edge);
  cut([[-3.91,3.16],[-4.58,4.44],[-3.94,5.14],[-2.96,4.79],[-1.86,4.94],
    [.81,5.62],[2.14,5.72],[2.03,3.85],[.43,3.65],[-1.48,3.06],[-2.06,3.25]],1.92,0);
  cut([[2.62,.08],[2.33,1.53],[2.4,2.85],[2.65,3.29],[3.48,3.44],
    [4.46,2.38],[4.34,.46],[4.06,.08]],1.7,-.05);
  cut([[2.48,2.79],[2.14,3.02],[2.41,3.67],[3.04,3.76],[3.55,3.23],[3.12,2.84]],1.54,.2,edge);
  cut([[2.25,5.73],[3.28,5.62],[4.14,5.41],[4.56,4.23],[4.44,2.6],
    [3.69,2.89],[3.19,3.78],[2.36,3.88]],1.92,-.04);
  cut([[2.74,.09],[2.53,1.58],[2.68,2.78],[3.29,2.88],[3.86,1.83],
    [3.18,1.5],[3.21,.09]],.54,.89,edge);
  // Narrow ridges retain the tool marks along the rising lintel.
  for (let i=0; i<26; i++) {
    const x = -2.45+i*.17;
    const ridge = box(THREE,arch,.036,1.26+.18*Math.sin(4*i),.034,edge,
      x,4.31+.21*x,.97,false);
    ridge.rotation.z = .12+.08*Math.cos(i);
  }
  return g;
}

function buildLibraryMain(THREE, mats, getGroundY) {
  const hall = buildHillsideHall(THREE, mats, getGroundY, LIBRARY, mats.libraryWhite, (face, span, h, i) => {
    // The podium and extension share the west and north walls.
    if (i === 1 || i === 2) return;
    const bays = Math.max(2, Math.round(span / 0.84));
    const pitch = (span - 0.18) / bays;
    const finBase = 5.16;
    const finH = h - finBase - 0.36;
    const radius = Math.min(0.37, pitch * 0.43);
    box(THREE, face, span, 1.62, 0.13, mats.chevron, 0, 4.35, 0.06, false);
    box(THREE, face, span, finH, 0.13, mats.waffle, 0, finBase + finH / 2, 0.06, false);
    for (let k = 0; k < bays; k++) {
      const x = pitch * (k - (bays - 1) / 2);
      box(THREE, face, 0.18, 2.64, 0.09, mats.glassDeep, x, 1.79, 0.05, false);
      // Half-round concrete fins and rounded caps along the original wing.
      const fin = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, finH, 14, 1, false, -Math.PI / 2, Math.PI),
        mats.libraryWhite,
      );
      fin.position.set(x, finBase + finH / 2, 0.11);
      addMesh(face, fin);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 8, 0, Math.PI), mats.librarySand);
      cap.position.set(x, finBase + finH, 0.11);
      cap.scale.y = 0.75;
      addMesh(face, cap);
      box(THREE, face, 0.085, finH * 0.86, 0.06, mats.glassDeep, x, finBase + finH / 2, radius + 0.1, false);
      for (let j = 0; j < 4; j++) {
        box(THREE, face, pitch, 0.09, 0.37, mats.librarySand, x, finBase + finH * (j + 0.5) / 4, 0.24);
      }
    }
  });
  const plant = roofFrame(THREE, hall, LIBRARY, 45, 1739.5, 0);
  box(THREE, plant, 10.6, 2.18, 8.4, mats.slate, 0, 1.09, 0);
  box(THREE, plant, 11, 0.16, 8.8, mats.charcoal, 0, 2.26, 0);
  for (let i = -3; i <= 3; i++) {
    box(THREE, plant, 0.7, 0.85, 0.1, mats.glassLite, i * 1.25, 1.19, -4.23, false);
  }
  return hall;
}

function buildLibrary(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'university-library';
  const main = buildLibraryMain(THREE, mats, getGroundY);
  const podium = buildHillsideHall(THREE, mats, getGroundY, LIBRARY_BASE, mats.libraryWhite, (face, span, h, i) => {
    if (i !== 0 && i !== 3) return;
    box(THREE, face, span - 0.3, h - 0.5, 0.11, mats.glassDeep, 0, h / 2, 0.06);
    const bays = Math.round(span / 0.95);
    for (let j = 0; j < bays; j++) {
      box(THREE, face, 0.21, h, 0.29, mats.librarySand, span * ((j + 0.5) / bays - 0.5), h / 2, 0.15);
    }
    box(THREE, face, span, 0.25, 0.66, mats.libraryWhite, 0, h - 0.16, 0.32);
  });
  const tower = buildHillsideHall(THREE, mats, getGroundY, TIN_KA_PING, mats.libraryWhite, (face, span, h, i) => {
    const base = LIBRARY_BASE.h * SCALE;
    const shaft = h - 2.6 - base;
    const pitch = shaft / 9;
    if (i !== 0) {
      box(THREE, face, span - 0.42, shaft, 0.1, mats.glassBlue, 0, base + shaft / 2, 0.06);
      const bays = Math.round(span / 1.24);
      for (let j = 1; j < bays; j++) {
        box(THREE, face, 0.17, shaft, 0.36, mats.limestoneLite, span * (j / bays - 0.5), base + shaft / 2, 0.2);
      }
      for (let j = 0; j < 9; j++) {
        const y = base + pitch * (j + 0.5);
        box(THREE, face, span - 0.42, 0.78, 0.09, mats.glassDeep, 0, y, 0.12, false);
        box(THREE, face, span, 0.13, 0.34, mats.silver, 0, y + 0.52, 0.19);
      }
      box(THREE, face, span - 0.65, 1.24, 0.09, mats.glassDeep, 0, h - 1.4, 0.06);
    }
    for (const side of [-1, 1]) {
      box(THREE, face, 0.24, h - base + 0.46, 0.24, mats.silver, side * (span / 2 - 0.14), (h + base + 0.46) / 2, 0);
    }
  }, podium.position.y);

  const extension = buildHillsideHall(THREE, mats, getGroundY, LIBRARY_NORTH, mats.limestoneLite, (face, span, h, i) => {
    if (i !== 0 && i !== 5 && i !== 6) return;
    const count = Math.round(span / 1.65);
    for (let k = 0; k < count; k++) {
      const x = span * ((k + 0.5) / count - 0.5);
      box(THREE, face, 0.83, h - 0.9, 0.13, mats.glassDeep, x, h / 2, 0.07);
      for (let j = 1; j <= 3; j++) {
        box(THREE, face, 0.85, 0.1, 0.16, mats.silver, x, h * j / 4, 0.1);
      }
    }
    box(THREE, face, span, 0.23, 0.58, mats.libraryWhite, 0, h - 0.15, 0.28);
  });
  const mallY = mallTerraceGrade(getGroundY).top;
  const entry = buildHillsideHall(THREE, mats, getGroundY, LIBRARY_ENTRY, mats.limestoneLite, (face, span, h, i) => {
    if (i !== 0) return;
    box(THREE, face, span - 0.3, h - 0.41, 0.15, mats.glassDeep, 0, h / 2, 0.08);
    for (let j = -3; j <= 3; j++) {
      box(THREE, face, 0.11, h - 0.2, 0.2, mats.librarySand, j * 0.61, h / 2, 0.18);
    }
    box(THREE, face, span, 0.24, 0.57, mats.libraryWhite, 0, h - 0.15, 0.27);
  }, mallY);
  g.add(main, podium, tower, extension, entry);
  return g;
}

function buildWestMallWing(THREE, mats, getGroundY, site) {
  const fung = site === FUNG_KING_HEY;
  const lee = site === LEE_SHAU_KEE;
  const li = site === LI_DAK_SUM;
  const wall = fung || li ? mats.whiteConcrete : mats.cream;
  const hall = buildHillsideHall(THREE, mats, getGroundY, site, wall, (face, span, h, i) => {
    if ((li && i === 0) || (lee && [0, 5, 7, 10].includes(i))) return;
    if (site === LEE_NORTH && [3, 4].includes(i)) return;
    if (site === LEE_SOUTH && i >= 2 && i <= 4) return;
    const width = span - 0.3;
    const bays = Math.max(1, Math.round(width / (lee ? 1.44 : 1.8)));
    const pitch = h / site.floors;
    const glazing = lee ? mats.glassBlue : mats.glassDeep;
    const front = (fung || lee) && i === site.front;
    for (let j = 0; j < site.floors; j++) {
      const y = pitch * (j + 0.5);
      box(THREE, face, width, pitch * (lee ? 0.86 : 0.58), 0.09, glazing, 0, y, 0.07, false);
      box(THREE, face, span, 0.14, fung ? 0.43 : 0.28, lee ? mats.silver : wall, 0, y + pitch * 0.36, 0.13);
    }
    for (let k = 0; k <= bays; k++) {
      const x = (k / bays - 0.5) * (width - 0.22);
      const start = front && fung && Math.abs(x) < 2.56 ? pitch : 0;
      if (li) {
        for (const dir of [-1, 1]) {
          box(THREE, face, 0.09, h, 0.4, mats.librarySand, x + dir * 0.1, h / 2, 0.22);
        }
      } else {
        box(THREE, face, lee ? 0.09 : 0.16, h - start, lee ? 0.18 : 0.28,
          lee ? mats.silver : wall, x, (h + start) / 2, 0.16);
      }
    }
    if (!front) return;
    // The downhill entrance to Lee Shau Kee opens in the podium.
    const approach = hallPoint(face, 1.45);
    const ground = getGroundY(approach.x, approach.z) - face.parent.position.y;
    const landing = lee ? ground + 0.6 : 0.48;
    const steps = Math.max(4, Math.ceil((landing - ground) / 0.15));
    const tread = (lee ? 1.45 : 2.1) / steps;
    box(THREE, face, 5.08, 2.38, 0.16, mats.tealGlass, 0, landing + 1.19, 0.23);
    for (const x of [-1.48, 0, 1.48]) box(THREE, face, 0.09, 2.4, 0.14, mats.silver, x, landing + 1.2, 0.36);
    box(THREE, face, 6.22, 0.23, 1.53, mats.limestoneLite, 0, landing + 2.5, 0.75);
    for (let j = 0; j < steps; j++) {
      const depth = (0.5 + j) * tread;
      const point = hallPoint(face, depth);
      const bottom = getGroundY(point.x, point.z) - face.parent.position.y - 0.32;
      const top = landing + (ground - landing) * j / steps;
      box(THREE, face, 5.62, top - bottom, tread, mats.graniteLite, 0, (top + bottom) / 2, depth);
    }
  });
  if (site.core) {
    const plant = roofFrame(THREE, hall, site, ...site.core, site.front);
    box(THREE, plant, 4.55, 1.21, 3.2, mats.whiteConcrete, 0, 0.61, 0);
    box(THREE, plant, 4.8, 0.14, 3.45, mats.slate, 0, 1.28, 0);
  }
  return hall;

  function hallPoint(face, distance) {
    return new THREE.Vector3(0, 0, distance).applyEuler(face.rotation).add(face.position).add(face.parent.position);
  }
}

function rrsShapeFromXZ(THREE, pts, holes = []) {
  const shape = new THREE.Shape();
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  }
  shape.closePath();
  for (const holePts of holes) {
    const path = new THREE.Path();
    for (let i = 0; i < holePts.length; i++) {
      const [x, z] = holePts[i];
      if (i === 0) path.moveTo(x, -z);
      else path.lineTo(x, -z);
    }
    path.closePath();
    shape.holes.push(path);
  }
  return shape;
}

function rrsExtrude(THREE, parent, pts, yBot, yTop, material, { cast = true, holes = [] } = {}) {
  const height = yTop - yBot;
  if (height <= 1e-4) return null;
  const geo = new THREE.ExtrudeGeometry(rrsShapeFromXZ(THREE, pts, holes), {
    depth: height,
    bevelEnabled: false,
    steps: 1,
  });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = yBot;
  return addMesh(parent, mesh, cast);
}

function rrsCurvedRibbon(THREE, parent, pts, normals, yBot, yTop, material, { facing = 1, cast = false } = {}) {
  const n = pts.length;
  if (n < 2) return null;
  const positions = new Float32Array(n * 2 * 3);
  const normArr = new Float32Array(n * 2 * 3);
  const uvs = new Float32Array(n * 2 * 2);
  const indices = new Uint16Array((n - 1) * 6);
  for (let i = 0; i < n; i++) {
    const [x, z] = pts[i];
    const [nx, nz] = normals[i];
    const u = i / (n - 1);
    const bi = i * 2;
    const ti = bi + 1;
    positions[bi * 3] = x;
    positions[bi * 3 + 1] = yBot;
    positions[bi * 3 + 2] = z;
    positions[ti * 3] = x;
    positions[ti * 3 + 1] = yTop;
    positions[ti * 3 + 2] = z;
    normArr[bi * 3] = facing * nx;
    normArr[bi * 3 + 1] = 0;
    normArr[bi * 3 + 2] = facing * nz;
    normArr[ti * 3] = facing * nx;
    normArr[ti * 3 + 1] = 0;
    normArr[ti * 3 + 2] = facing * nz;
    uvs[bi * 2] = u;
    uvs[bi * 2 + 1] = 0;
    uvs[ti * 2] = u;
    uvs[ti * 2 + 1] = 1;
  }
  let idx = 0;
  for (let i = 0; i < n - 1; i++) {
    const b0 = i * 2;
    const t0 = b0 + 1;
    const b1 = b0 + 2;
    const t1 = b0 + 3;
    if (facing >= 0) {
      indices[idx++] = b0;
      indices[idx++] = t0;
      indices[idx++] = t1;
      indices[idx++] = b0;
      indices[idx++] = t1;
      indices[idx++] = b1;
    } else {
      indices[idx++] = b0;
      indices[idx++] = b1;
      indices[idx++] = t1;
      indices[idx++] = b0;
      indices[idx++] = t1;
      indices[idx++] = t0;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  const mesh = new THREE.Mesh(geo, material);
  return addMesh(parent, mesh, cast);
}

function rrsSlopePlinth(THREE, parent, innerPts, outerPts, normals, yBots, yTops, material, { facing = 1, cast = true } = {}) {
  const n = outerPts.length;
  if (n < 2) return null;
  const positions = new Float32Array(n * 4 * 3);
  const normArr = new Float32Array(n * 4 * 3);
  const indices = new Uint16Array((n - 1) * 12);
  const topBase = n * 2;
  for (let i = 0; i < n; i++) {
    const [ox, oz] = outerPts[i];
    const [ix, iz] = innerPts[i];
    const [nx, nz] = normals[i];
    const yb = yBots[i];
    const yt = yTops[i];
    // Outer vertical face vertices (bot, top)
    const b = i * 2;
    const t = b + 1;
    positions[b * 3] = ox; positions[b * 3 + 1] = yb; positions[b * 3 + 2] = oz;
    positions[t * 3] = ox; positions[t * 3 + 1] = yt; positions[t * 3 + 2] = oz;
    normArr[b * 3] = facing * nx; normArr[b * 3 + 1] = 0; normArr[b * 3 + 2] = facing * nz;
    normArr[t * 3] = facing * nx; normArr[t * 3 + 1] = 0; normArr[t * 3 + 2] = facing * nz;
    // Sloped top coping face vertices (inner, outer)
    const ti = topBase + i * 2;
    const to = ti + 1;
    positions[ti * 3] = ix; positions[ti * 3 + 1] = yt; positions[ti * 3 + 2] = iz;
    positions[to * 3] = ox; positions[to * 3 + 1] = yt; positions[to * 3 + 2] = oz;
    normArr[ti * 3] = 0; normArr[ti * 3 + 1] = 1; normArr[ti * 3 + 2] = 0;
    normArr[to * 3] = 0; normArr[to * 3 + 1] = 1; normArr[to * 3 + 2] = 0;
  }
  let k = 0;
  for (let i = 0; i < n - 1; i++) {
    const b0 = i * 2;
    const t0 = b0 + 1;
    const b1 = b0 + 2;
    const t1 = b0 + 3;
    const in0 = topBase + i * 2;
    const out0 = in0 + 1;
    const in1 = in0 + 2;
    const out1 = in0 + 3;
    if (facing >= 0) {
      indices[k++] = b0; indices[k++] = t0; indices[k++] = t1;
      indices[k++] = b0; indices[k++] = t1; indices[k++] = b1;
      indices[k++] = in0; indices[k++] = in1; indices[k++] = out1;
      indices[k++] = in0; indices[k++] = out1; indices[k++] = out0;
    } else {
      indices[k++] = b0; indices[k++] = b1; indices[k++] = t1;
      indices[k++] = b0; indices[k++] = t1; indices[k++] = t0;
      indices[k++] = out0; indices[k++] = out1; indices[k++] = in1;
      indices[k++] = out0; indices[k++] = in1; indices[k++] = in0;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  return addMesh(parent, new THREE.Mesh(geo, material), cast);
}

function buildRunRunShaw(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'run-run-shaw-science-building';

  // Smooth crescent centerline (East -> SW) fitted to Lands Dept object 110401
  // and CENTRAL_UPPER_EXCLUSIONS, clearing Central Ave, University Ave and Science Centre.
  const ctrl = [
    surveyToScene(418.0, 1797.8),
    surveyToScene(375.0, 1796.2),
    surveyToScene(352.0, 1800.0),
    surveyToScene(320.0, 1835.2),
  ];

  function evalBezier(t) {
    const o = 1 - t;
    const x = o * o * o * ctrl[0][0]
      + 3 * o * o * t * ctrl[1][0]
      + 3 * o * t * t * ctrl[2][0]
      + t * t * t * ctrl[3][0];
    const z = o * o * o * ctrl[0][1]
      + 3 * o * o * t * ctrl[1][1]
      + 3 * o * t * t * ctrl[2][1]
      + t * t * t * ctrl[3][1];
    const dx = 3 * o * o * (ctrl[1][0] - ctrl[0][0])
      + 6 * o * t * (ctrl[2][0] - ctrl[1][0])
      + 3 * t * t * (ctrl[3][0] - ctrl[2][0]);
    const dz = 3 * o * o * (ctrl[1][1] - ctrl[0][1])
      + 6 * o * t * (ctrl[2][1] - ctrl[1][1])
      + 3 * t * t * (ctrl[3][1] - ctrl[2][1]);
    const len = Math.hypot(dx, dz) || 1;
    const tx = dx / len;
    const tz = dz / len;
    // South/SE concave outward normal.
    return { x, z, tx, tz, nx: tz, nz: -tx };
  }

  // Arc-length table for uniform physical spacing of louvres, mullions and windows.
  const LUT_N = 160;
  const lut = [];
  let totalLen = 0;
  let prev = evalBezier(0);
  lut.push({ t: 0, s: 0, ...prev });
  for (let i = 1; i <= LUT_N; i++) {
    const t = i / LUT_N;
    const cur = evalBezier(t);
    totalLen += Math.hypot(cur.x - prev.x, cur.z - prev.z);
    lut.push({ t, s: totalLen, ...cur });
    prev = cur;
  }

  function sampleCurve(u) {
    const uc = Math.max(0, Math.min(1, u));
    const target = uc * totalLen;
    let lo = 0;
    let hi = LUT_N;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (lut[mid].s <= target) lo = mid;
      else hi = mid;
    }
    const a = lut[lo];
    const b = lut[hi];
    const frac = b.s > a.s ? (target - a.s) / (b.s - a.s) : 0;
    const raw = evalBezier(a.t + (b.t - a.t) * frac);
    const hw = 10.0 * SCALE * (0.94 + 0.08 * Math.sin(uc * Math.PI));
    return { ...raw, hw, u: uc };
  }

  function offsetPt(c, signedOff, endExt = 0) {
    return [
      c.x + c.nx * signedOff + c.tx * endExt,
      c.z + c.nz * signedOff + c.tz * endExt,
    ];
  }

  function stripRing(u0, u1, steps, innerFn, outerFn, endPad = 0) {
    const outer = [];
    const inner = [];
    for (let i = 0; i <= steps; i++) {
      const u = u0 + (u1 - u0) * (i / steps);
      const c = sampleCurve(u);
      const ext = i === 0 ? -endPad : (i === steps ? endPad : 0);
      outer.push(offsetPt(c, outerFn(c.hw, u), ext));
      inner.push(offsetPt(c, innerFn(c.hw, u), ext));
    }
    return [...outer, ...inner.reverse()];
  }

  // Sample terrain across the full curved footprint to seat the building cleanly into the hillside slope.
  // The site drops ~5.6 m north->south (Science Centre -> Central Ave) and ~11.5 m NE->SW.
  let minGroundY = Infinity;
  let maxGroundY = -Infinity;
  for (let i = 0; i <= 40; i++) {
    const c = sampleCurve(i / 40);
    for (const off of [-c.hw - 0.35, 0, c.hw + 0.35]) {
      const [px, pz] = offsetPt(c, off);
      const gy = getGroundY(px, pz);
      if (gy < minGroundY) minGroundY = gy;
      if (gy > maxGroundY) maxGroundY = gy;
    }
  }

  // Level roofline matched to Lands Dept 40.4 m survey height above the downhill base:
  // uphill north side enters at upperBaseY (5 upper lab storeys); downhill south/SW exposes
  // LG1 recessed colonnade + LG2 stepped hillside retaining podium down to minGroundY.
  const skirtBotY = minGroundY - 2.2;
  const upperBaseY = maxGroundY + 0.35;
  const lg1FloorY = upperBaseY - 3.0;
  const roofY = minGroundY + 40.4 * SCALE;

  const concrete = mat(THREE, 0xc3c8cb, { roughness: 0.66, metalness: 0.06 });
  const podiumMat = mat(THREE, 0xd4d8da, { roughness: 0.72, metalness: 0.04 });
  const retainingMat = mat(THREE, 0xa2a7aa, { roughness: 0.80, metalness: 0.04 });
  const plinthMat = mat(THREE, 0x848a8e, { roughness: 0.84, metalness: 0.04 });
  const roofDeckMat = mat(THREE, 0xb8bcc0, { roughness: 0.76, metalness: 0.04 });
  const trimSilver = mats.silver;

  // 1. Stepped hillside podium & retaining base (LG2 foundation + LG1 recessed colonnade).
  const SEGS = 36;
  const lg2Ring = stripRing(0, 1, SEGS, (hw) => -hw - 0.14, (hw) => hw + 0.14, 0.14);
  rrsExtrude(THREE, g, lg2Ring, skirtBotY, lg1FloorY - 0.22, retainingMat, { cast: true });

  // Projecting curved LG1 terrace slab / podium datum line.
  const lg1SlabRing = stripRing(0, 1, SEGS, (hw) => -hw - 0.28, (hw) => hw + 0.28, 0.26);
  rrsExtrude(THREE, g, lg1SlabRing, lg1FloorY - 0.22, lg1FloorY + 0.04, podiumMat, { cast: true });

  // LG1 podium core (y = lg1FloorY .. upperBaseY), recessed on the downhill south curve for the colonnade.
  const lg1U0 = 0.055;
  const lg1U1 = 0.945;
  const lg1Recess = 0.74;
  const lg1South = [];
  for (let i = 0; i <= 4; i++) {
    const c = sampleCurve((lg1U0 * i) / 4);
    lg1South.push(offsetPt(c, c.hw + 0.06));
  }
  const lg1BaySteps = 30;
  for (let i = 0; i <= lg1BaySteps; i++) {
    const c = sampleCurve(lg1U0 + ((lg1U1 - lg1U0) * i) / lg1BaySteps);
    lg1South.push(offsetPt(c, c.hw - lg1Recess));
  }
  for (let i = 0; i <= 4; i++) {
    const c = sampleCurve(lg1U1 + ((1 - lg1U1) * i) / 4);
    lg1South.push(offsetPt(c, c.hw + 0.06));
  }
  const lg1North = [];
  for (let i = SEGS; i >= 0; i--) {
    const c = sampleCurve(i / SEGS);
    lg1North.push(offsetPt(c, -c.hw - 0.06));
  }
  rrsExtrude(THREE, g, [...lg1South, ...lg1North], lg1FloorY + 0.04, upperBaseY, podiumMat, { cast: true });

  // Continuous curved dark-glass LG1 gallery wall recessed behind the downhill south piers.
  const lg1GlassPts = [];
  const lg1GlassNorms = [];
  for (let i = 0; i <= lg1BaySteps; i++) {
    const c = sampleCurve(lg1U0 + ((lg1U1 - lg1U0) * i) / lg1BaySteps);
    lg1GlassPts.push(offsetPt(c, c.hw - lg1Recess + 0.05));
    lg1GlassNorms.push([c.nx, c.nz]);
  }
  rrsCurvedRibbon(THREE, g, lg1GlassPts, lg1GlassNorms, lg1FloorY + 0.14, upperBaseY - 0.22, mats.glassDeep, { facing: 1 });
  const lg1TransomRing = stripRing(lg1U0, lg1U1, lg1BaySteps, (hw) => hw - lg1Recess, (hw) => hw - lg1Recess + 0.24);
  rrsExtrude(THREE, g, lg1TransomRing, lg1FloorY + 1.55, lg1FloorY + 1.67, trimSilver, { cast: false });

  // Crisp curved upper transfer slab / cornice separating hillside podium from upper 5-storey block.
  const transferRing = stripRing(0, 1, SEGS, (hw) => -hw - 0.30, (hw) => hw + 0.30, 0.28);
  rrsExtrude(THREE, g, transferRing, upperBaseY - 0.18, upperBaseY + 0.14, mats.whiteConcrete, { cast: true });

  // Downhill south structural piers (LG1 colonnade + LG2 buttress ribs descending into the slope)
  // and recessed LG2 lower-ground window/louvre bays where the hillside drops farthest on the SW arc.
  const pierCount = 24;
  const lgBayArc = ((lg1U1 - lg1U0) * totalLen) / pierCount;
  for (let i = 0; i <= pierCount; i++) {
    const u = lg1U0 + (i / pierCount) * (lg1U1 - lg1U0);
    const c = sampleCurve(u);
    const yaw = Math.atan2(c.nx, c.nz);
    // LG1 colonnade structural pier
    const [px, pz] = offsetPt(c, c.hw - 0.12);
    const lg1Pier = box(THREE, g, 0.38, upperBaseY - lg1FloorY - 0.18, 0.56, podiumMat, px, (upperBaseY + lg1FloorY) / 2 - 0.04, pz, true);
    lg1Pier.rotation.y = yaw;
    // LG2 lower buttress pier descending below local hillside terrain where exposed
    const [bx, bz] = offsetPt(c, c.hw + 0.16);
    const localGy = getGroundY(bx, bz);
    if (lg1FloorY - localGy > 0.72) {
      const ribTop = lg1FloorY - 0.22;
      const ribBot = localGy - 1.4;
      const rib = box(THREE, g, 0.46, ribTop - ribBot, 0.26, retainingMat, bx, (ribTop + ribBot) / 2, bz, true);
      rib.rotation.y = yaw;
    }
    // LG2 recessed lower-ground window / louvre strip in deep downhill SW bays
    if (i < pierCount) {
      const mu = lg1U0 + ((i + 0.5) / pierCount) * (lg1U1 - lg1U0);
      const mc = sampleCurve(mu);
      const [wx, wz] = offsetPt(mc, mc.hw + 0.17);
      const [wLx, wLz] = offsetPt(mc, mc.hw + 0.24, -lgBayArc * 0.38);
      const [wRx, wRz] = offsetPt(mc, mc.hw + 0.24, lgBayArc * 0.38);
      const midGy = Math.max(getGroundY(wx, wz), getGroundY(wLx, wLz), getGroundY(wRx, wRz));
      const lg2Top = lg1FloorY - 0.48;
      const lg2Bot = Math.max(midGy + 0.64, lg1FloorY - 2.15);
      if (lg2Top - lg2Bot >= 0.72) {
        const myaw = Math.atan2(mc.nx, mc.nz);
        const pane = box(THREE, g, lgBayArc * 0.72, lg2Top - lg2Bot, 0.08, mats.glassDeep, wx, (lg2Top + lg2Bot) / 2, wz, false);
        pane.rotation.y = myaw;
        const [lx, lz] = offsetPt(mc, mc.hw + 0.20);
        const hood = box(THREE, g, lgBayArc * 0.78, 0.11, 0.16, trimSilver, lx, lg2Top + 0.06, lz, false);
        hood.rotation.y = myaw;
      }
    }
  }

  // Terrain-following perimeter grade plinth hugging the actual sloped ground on all 4 sides.
  const buildSlopeSide = (u0, u1, steps, facing) => {
    const innerPts = [];
    const outerPts = [];
    const norms = [];
    const yBots = [];
    const yTops = [];
    const capLimit = facing > 0 ? lg1FloorY - 0.24 : upperBaseY - 0.22;
    for (let i = 0; i <= steps; i++) {
      const u = u0 + ((u1 - u0) * i) / steps;
      const c = sampleCurve(u);
      const ext = i === 0 ? -0.22 : (i === steps ? 0.22 : 0);
      const sign = facing > 0 ? 1 : -1;
      const op = offsetPt(c, sign * (c.hw + 0.24), ext);
      const ip = offsetPt(c, sign * (c.hw + 0.06), ext);
      const gy = getGroundY(op[0], op[1]);
      outerPts.push(op);
      innerPts.push(ip);
      norms.push([c.nx, c.nz]);
      yBots.push(gy - 2.2);
      yTops.push(Math.min(capLimit, gy + 0.54));
    }
    rrsSlopePlinth(THREE, g, innerPts, outerPts, norms, yBots, yTops, plinthMat, { facing, cast: true });
  };
  buildSlopeSide(0, 1, SEGS, 1);
  buildSlopeSide(0, 1, SEGS, -1);

  const endEast = sampleCurve(0);
  const endSW = sampleCurve(1);
  const endEastYaw = Math.atan2(-endEast.tx, -endEast.tz);
  const endSWYaw = Math.atan2(endSW.tx, endSW.tz);

  // Slope-following grade plinths along East (u=0) and SW (u=1) end walls.
  const buildSlopeEnd = (c, isSW) => {
    const innerPts = [];
    const outerPts = [];
    const norms = [];
    const yBots = [];
    const yTops = [];
    const steps = 8;
    const extOut = isSW ? 0.24 : -0.24;
    const extIn = isSW ? 0.06 : -0.06;
    const enx = isSW ? c.tx : -c.tx;
    const enz = isSW ? c.tz : -c.tz;
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const off = isSW
        ? (c.hw + 0.24) * (1 - 2 * frac)
        : -(c.hw + 0.24) * (1 - 2 * frac);
      const op = offsetPt(c, off, extOut);
      const ip = offsetPt(c, off, extIn);
      const gy = getGroundY(op[0], op[1]);
      outerPts.push(op);
      innerPts.push(ip);
      norms.push([enx, enz]);
      yBots.push(gy - 2.2);
      const capLimit = gy < lg1FloorY - 0.35 ? lg1FloorY - 0.24 : upperBaseY - 0.22;
      yTops.push(Math.min(capLimit, gy + 0.54));
    }
    rrsSlopePlinth(THREE, g, innerPts, outerPts, norms, yBots, yTops, plinthMat, { facing: 1, cast: true });
  };
  buildSlopeEnd(endEast, false);
  buildSlopeEnd(endSW, true);

  // Downhill LG1 windows on the NW flank of the north wall where terrain drops below upperBaseY.
  const northLgBays = 16;
  const northLgStep = (0.90 * totalLen) / northLgBays;
  for (let i = 0; i < northLgBays; i++) {
    const u = 0.05 + ((i + 0.5) / northLgBays) * 0.90;
    const c = sampleCurve(u);
    const [nxp, nzp] = offsetPt(c, -c.hw - 0.09);
    const [nLx, nLz] = offsetPt(c, -c.hw - 0.24, -northLgStep * 0.40);
    const [nRx, nRz] = offsetPt(c, -c.hw - 0.24, northLgStep * 0.40);
    const ngy = Math.max(getGroundY(nxp, nzp), getGroundY(nLx, nLz), getGroundY(nRx, nRz));
    const winTop = upperBaseY - 0.42;
    const winBot = Math.max(lg1FloorY + 0.32, ngy + 0.62);
    if (winTop - winBot >= 0.85) {
      const nyaw = Math.atan2(-c.nx, -c.nz);
      const pane = box(THREE, g, northLgStep * 0.78, winTop - winBot, 0.08, mats.glassDeep, nxp, (winTop + winBot) / 2, nzp, false);
      pane.rotation.y = nyaw;
      const [lhx, lhz] = offsetPt(c, -c.hw - 0.14);
      const hood = box(THREE, g, northLgStep * 0.84, 0.11, 0.16, trimSilver, lhx, winTop + 0.06, lhz, false);
      hood.rotation.y = nyaw;
    }
  }

  // Slope-adapted LG1/LG2 windows & piers on East (u=0) and SW (u=1) end walls.
  const addEndLowerBays = (c, isSW, yaw) => {
    const bays = 4;
    const span = c.hw * 1.62;
    const bw = span / bays;
    const ext = isSW ? 0.045 : -0.045;
    const extLg2 = isSW ? 0.18 : -0.18;
    const extPlinth = isSW ? 0.24 : -0.24;
    for (let i = 0; i < bays; i++) {
      const off = -span / 2 + (i + 0.5) * bw;
      const [ex, ez] = offsetPt(c, off, ext);
      const [eLx, eLz] = offsetPt(c, off - bw * 0.38, extPlinth);
      const [eRx, eRz] = offsetPt(c, off + bw * 0.38, extPlinth);
      const gy = Math.max(getGroundY(ex, ez), getGroundY(eLx, eLz), getGroundY(eRx, eRz));
      const lg1Top = upperBaseY - 0.40;
      const lg1Bot = Math.max(lg1FloorY + 0.30, gy + 0.62);
      if (lg1Top - lg1Bot >= 0.82) {
        const w1 = box(THREE, g, bw * 0.76, lg1Top - lg1Bot, 0.08, mats.glassDeep, ex, (lg1Top + lg1Bot) / 2, ez, false);
        w1.rotation.y = yaw;
      }
      // LG2 lower-ground windows on the deepest downhill SW half, clearing the sloped grade plinth
      const [e2x, e2z] = offsetPt(c, off, extLg2);
      const gy2 = Math.max(getGroundY(e2x, e2z), getGroundY(eLx, eLz), getGroundY(eRx, eRz));
      const lg2Top = lg1FloorY - 0.48;
      const lg2Bot = Math.max(gy2 + 0.64, lg1FloorY - 2.10);
      if (lg2Top - lg2Bot >= 0.72) {
        const w2 = box(THREE, g, bw * 0.72, lg2Top - lg2Bot, 0.08, mats.glassDeep, e2x, (lg2Top + lg2Bot) / 2, e2z, false);
        w2.rotation.y = yaw;
      }
    }
    for (let i = 0; i <= bays; i++) {
      const pOff = -span / 2 + i * bw;
      const [rx, rz] = offsetPt(c, pOff, extLg2);
      const rgy = getGroundY(rx, rz);
      if (lg1FloorY - rgy > 0.9) {
        const ribTop = lg1FloorY - 0.22;
        const ribBot = rgy - 1.4;
        const rib = box(THREE, g, 0.34, ribTop - ribBot, 0.22, retainingMat, rx, (ribTop + ribBot) / 2, rz, true);
        rib.rotation.y = yaw;
      }
    }
  };
  addEndLowerBays(endEast, false, endEastYaw);
  addEndLowerBays(endSW, true, endSWYaw);

  // 2. Main 5-storey upper curved laboratory mass with genuine recessed south curtain-wall cavity.
  const uStart = 0.11;
  const uEnd = 0.89;
  const recess = 0.62;
  const sillH = 0.52;
  const headerH = 0.58;
  const clearBotY = upperBaseY + sillH;
  const clearTopY = roofY - headerH;
  const clearH = clearTopY - clearBotY;
  const floors = 5;
  const storeyH = clearH / floors;

  const coreSouth = [];
  const eastWingSteps = 6;
  for (let i = 0; i <= eastWingSteps; i++) {
    const c = sampleCurve((uStart * i) / eastWingSteps);
    coreSouth.push(offsetPt(c, c.hw));
  }
  const baySteps = 28;
  for (let i = 0; i <= baySteps; i++) {
    const c = sampleCurve(uStart + ((uEnd - uStart) * i) / baySteps);
    coreSouth.push(offsetPt(c, c.hw - recess));
  }
  const swWingSteps = 6;
  for (let i = 0; i <= swWingSteps; i++) {
    const c = sampleCurve(uEnd + ((1 - uEnd) * i) / swWingSteps);
    coreSouth.push(offsetPt(c, c.hw));
  }
  const coreNorth = [];
  for (let i = SEGS; i >= 0; i--) {
    const c = sampleCurve(i / SEGS);
    coreNorth.push(offsetPt(c, -c.hw));
  }
  rrsExtrude(THREE, g, [...coreSouth, ...coreNorth], upperBaseY, roofY, concrete, { cast: true });

  // 3. Curved outer aluminium sill, header and jambs framing the recessed south facade.
  const frameBand = stripRing(uStart, uEnd, baySteps, (hw) => hw - recess - 0.02, (hw) => hw);
  rrsExtrude(THREE, g, frameBand, upperBaseY, clearBotY, trimSilver, { cast: false });
  rrsExtrude(THREE, g, frameBand, clearTopY, roofY, trimSilver, { cast: false });

  for (const [uEdge, dir] of [[uStart, 1], [uEnd, -1]]) {
    const c = sampleCurve(uEdge);
    const [jx, jz] = offsetPt(c, c.hw - recess / 2, dir * 0.14);
    const jamb = box(THREE, g, 0.28, clearH, recess, trimSilver, jx, (clearBotY + clearTopY) / 2, jz, true);
    jamb.rotation.y = Math.atan2(c.nx, c.nz);
  }

  // 4. Curved recessed south dark-glass backing wall.
  const backPts = [];
  const backNorms = [];
  for (let i = 0; i <= baySteps; i++) {
    const c = sampleCurve(uStart + ((uEnd - uStart) * i) / baySteps);
    backPts.push(offsetPt(c, c.hw - recess + 0.04));
    backNorms.push([c.nx, c.nz]);
  }
  rrsCurvedRibbon(THREE, g, backPts, backNorms, clearBotY, clearTopY, mats.glassDeep, { facing: 1 });

  // Curved horizontal floor-slab spandrel transoms dividing the 5 periodic-table storeys.
  const transomBand = stripRing(uStart, uEnd, baySteps, (hw) => hw - recess, (hw) => hw - 0.04);
  for (let f = 1; f < floors; f++) {
    const fy = clearBotY + f * storeyH;
    rrsExtrude(THREE, g, transomBand, fy - 0.09, fy + 0.09, trimSilver, { cast: false });
  }

  // 5. Iconic curved periodic-table / rainbow coloured vertical glass louvres & fins.
  // Every panel and projecting fin seats directly on the curved backing glass inside the reveal.
  const stripeColors = [
    0xc84b47, // coral-red
    0xd87e3f, // amber-orange
    0xd8b847, // golden-yellow
    0x4aa06e, // emerald-green
    0x399ea0, // teal-cyan
    0x4182b6, // cobalt-blue
    0x626eb2, // indigo-slate
    0x8f5da0, // violet-plum
  ];
  const stripeMats = stripeColors.map((color) => glass(THREE, color, 0.86));
  const stripes = 54;
  const bayArcLen = (uEnd - uStart) * totalLen;
  const pitch = bayArcLen / stripes;
  const rowOffsets = [0, 0, 1, 1, 2];

  for (let i = 0; i < stripes; i++) {
    const u = uStart + ((i + 0.5) / stripes) * (uEnd - uStart);
    const c = sampleCurve(u);
    const yaw = Math.atan2(c.nx, c.nz);
    const [lx, lz] = offsetPt(c, c.hw - recess + 0.16);
    const baseCol = Math.floor(i / 2) + Math.floor(i / 14);
    for (let f = 0; f < floors; f++) {
      const fy = clearBotY + (f + 0.5) * storeyH;
      const tint = stripeMats[(baseCol + rowOffsets[f]) % stripeMats.length];
      const panel = box(THREE, g, pitch * 0.82, storeyH - 0.2, 0.2, tint, lx, fy, lz, false);
      panel.rotation.y = yaw;
    }
    // Projecting vertical architectural sun-shade fins anchored between bay pairs.
    if (i > 0 && i % 2 === 0) {
      const mu = uStart + (i / stripes) * (uEnd - uStart);
      const mc = sampleCurve(mu);
      const [mx, mz] = offsetPt(mc, mc.hw - recess + 0.30);
      const fin = box(THREE, g, 0.07, clearH, 0.50, trimSilver, mx, (clearBotY + clearTopY) / 2, mz, false);
      fin.rotation.y = Math.atan2(mc.nx, mc.nz);
    }
  }

  // 6. Curved north elevation (facing Science Centre): 5 upper ribbon windows, sun-hoods & uphill entry vestibule.
  const northPts = [];
  const northNorms = [];
  for (let i = 0; i <= SEGS; i++) {
    const u = 0.025 + 0.95 * (i / SEGS);
    const c = sampleCurve(u);
    northPts.push(offsetPt(c, -c.hw - 0.04));
    northNorms.push([c.nx, c.nz]);
  }
  const northHoodBand = stripRing(0.025, 0.975, SEGS, (hw) => -hw - 0.24, (hw) => -hw + 0.02);

  // Punched curved window strips on both south concrete end wings.
  const wingBands = [
    [0.018, uStart - 0.018, 5],
    [uEnd + 0.018, 0.982, 5],
  ].map(([ua, ub, st]) => {
    const pts = [];
    const norms = [];
    for (let i = 0; i <= st; i++) {
      const c = sampleCurve(ua + ((ub - ua) * i) / st);
      pts.push(offsetPt(c, c.hw + 0.04));
      norms.push([c.nx, c.nz]);
    }
    return { pts, norms };
  });

  for (let f = 0; f < floors; f++) {
    const yy = clearBotY + (f + 0.5) * storeyH;
    const winH = storeyH * 0.52;
    rrsCurvedRibbon(THREE, g, northPts, northNorms, yy - winH / 2, yy + winH / 2, mats.glassDeep, { facing: -1 });
    rrsExtrude(THREE, g, northHoodBand, yy + winH / 2 + 0.04, yy + winH / 2 + 0.16, trimSilver, { cast: false });
    for (const wb of wingBands) {
      rrsCurvedRibbon(THREE, g, wb.pts, wb.norms, yy - winH / 2, yy + winH / 2, mats.glassDeep, { facing: 1 });
    }
    // East and SW end-wall horizontal ribbon windows.
    const [ex, ez] = offsetPt(endEast, 0, -0.045);
    const eWin = box(THREE, g, endEast.hw * 1.56, winH, 0.08, mats.glassDeep, ex, yy, ez, false);
    eWin.rotation.y = endEastYaw;
    const [wx, wz] = offsetPt(endSW, 0, 0.045);
    const wWin = box(THREE, g, endSW.hw * 1.56, winH, 0.08, mats.glassDeep, wx, yy, wz, false);
    wWin.rotation.y = endSWYaw;
  }

  // Modest curved north lift/entrance core at the bend meeting the uphill Science Centre grade.
  const northCoreRing = stripRing(0.43, 0.57, 8, (hw) => -hw - 1.45, (hw) => -hw + 0.25);
  rrsExtrude(THREE, g, northCoreRing, skirtBotY, roofY - 0.35, concrete, { cast: true });
  const northCoreCap = stripRing(0.43, 0.57, 8, (hw) => -hw - 1.52, (hw) => -hw + 0.25, 0.06);
  rrsExtrude(THREE, g, northCoreCap, roofY - 0.35, roofY - 0.18, trimSilver, { cast: false });
  const coreMid = sampleCurve(0.5);
  const coreYaw = Math.atan2(-coreMid.nx, -coreMid.nz);
  const [ncx, ncz] = offsetPt(coreMid, -coreMid.hw - 1.49);
  const coreSlit = box(THREE, g, 1.35, clearH * 0.78, 0.08, mats.glassDeep, ncx, clearBotY + clearH * 0.56, ncz, false);
  coreSlit.rotation.y = coreYaw;

  // Uphill north entry portal, canopy & grounded granite landing steps meeting the slope.
  const [edx, edz] = offsetPt(coreMid, -coreMid.hw - 1.49);
  const northDoor = box(THREE, g, 3.6, 2.25, 0.1, mats.glassDeep, edx, upperBaseY + 1.15, edz, false);
  northDoor.rotation.y = coreYaw;
  const [ecx, ecz] = offsetPt(coreMid, -coreMid.hw - 2.15);
  const northCanopy = box(THREE, g, 4.6, 0.18, 1.45, trimSilver, ecx, upperBaseY + 2.42, ecz, true);
  northCanopy.rotation.y = coreYaw;
  const stepFootGy = Math.min(
    getGroundY(...offsetPt(sampleCurve(0.455), -sampleCurve(0.455).hw - 3.6)),
    getGroundY(...offsetPt(coreMid, -coreMid.hw - 3.6)),
    getGroundY(...offsetPt(sampleCurve(0.545), -sampleCurve(0.545).hw - 3.6)),
  );
  const landingBotY = stepFootGy - 1.8;
  const landingRing = stripRing(0.452, 0.548, 6, (hw) => -hw - 2.45, (hw) => -hw - 1.40);
  rrsExtrude(THREE, g, landingRing, landingBotY, upperBaseY - 0.08, mats.graniteLite, { cast: true });
  const stepMidGy = getGroundY(...offsetPt(coreMid, -coreMid.hw - 3.6));
  const totalRise = Math.max(0.6, upperBaseY - 0.08 - stepMidGy);
  for (let s = 0; s < 4; s++) {
    const t0 = s / 4;
    const t1 = (s + 1) / 4;
    const stepTop = upperBaseY - 0.08 - t1 * totalRise;
    const sRing = stripRing(0.460, 0.540, 4, (hw) => -hw - 2.45 - t1 * 1.15, (hw) => -hw - 2.45 - t0 * 1.15);
    rrsExtrude(THREE, g, sRing, landingBotY, stepTop, s % 2 ? mats.granite : mats.graniteLite, { cast: false });
  }
  // Solid flanking granite stair cheek walls eliminating any exposed step edges on the sloped grade.
  for (const [ua, ub] of [[0.452, 0.460], [0.540, 0.548]]) {
    const cheekRing = stripRing(ua, ub, 2, (hw) => -hw - 3.62, (hw) => -hw - 2.45);
    rrsExtrude(THREE, g, cheekRing, landingBotY, upperBaseY - 0.16, mats.granite, { cast: true });
  }

  // 7. Crisp curved light-grey roof deck, perimeter parapet coping & modest stepped rooftop penthouse.
  const fullRoofRing = stripRing(0, 1, SEGS, (hw) => -hw, (hw) => hw);
  rrsExtrude(THREE, g, fullRoofRing, roofY, roofY + 0.14, roofDeckMat, { cast: false });

  const parapetInset = 0.42;
  const duInset = parapetInset / totalLen;
  const parapetHole = stripRing(duInset, 1 - duInset, SEGS, (hw) => -hw + parapetInset, (hw) => hw - parapetInset);
  rrsExtrude(THREE, g, fullRoofRing, roofY + 0.12, roofY + 0.58, concrete, { cast: true, holes: [parapetHole] });

  const copingOuter = stripRing(0, 1, SEGS, (hw) => -hw - 0.06, (hw) => hw + 0.06, 0.06);
  const copingHole = stripRing(duInset * 1.1, 1 - duInset * 1.1, SEGS, (hw) => -hw + parapetInset + 0.04, (hw) => hw - parapetInset - 0.04);
  rrsExtrude(THREE, g, copingOuter, roofY + 0.58, roofY + 0.68, trimSilver, { cast: false, holes: [copingHole] });

  // Stepped curved mechanical plant penthouses (light grey, modest height, aligned with curve).
  const plant1Ring = stripRing(0.24, 0.44, 10, (hw) => -hw * 0.48, (hw) => hw * 0.42);
  rrsExtrude(THREE, g, plant1Ring, roofY + 0.14, roofY + 1.95, concrete, { cast: true });
  const plant1Cap = stripRing(0.24, 0.44, 10, (hw) => -hw * 0.51, (hw) => hw * 0.45, 0.08);
  rrsExtrude(THREE, g, plant1Cap, roofY + 1.95, roofY + 2.08, trimSilver, { cast: false });

  const plant1Step = stripRing(0.28, 0.39, 8, (hw) => -hw * 0.30, (hw) => hw * 0.26);
  rrsExtrude(THREE, g, plant1Step, roofY + 2.08, roofY + 2.82, podiumMat, { cast: true });
  const plant1StepCap = stripRing(0.28, 0.39, 8, (hw) => -hw * 0.33, (hw) => hw * 0.29, 0.06);
  rrsExtrude(THREE, g, plant1StepCap, roofY + 2.82, roofY + 2.92, trimSilver, { cast: false });

  const plant2Ring = stripRing(0.60, 0.74, 8, (hw) => -hw * 0.42, (hw) => hw * 0.36);
  rrsExtrude(THREE, g, plant2Ring, roofY + 0.14, roofY + 1.48, podiumMat, { cast: true });
  const plant2Cap = stripRing(0.60, 0.74, 8, (hw) => -hw * 0.45, (hw) => hw * 0.39, 0.07);
  rrsExtrude(THREE, g, plant2Cap, roofY + 1.48, roofY + 1.60, trimSilver, { cast: false });

  return g;
}

function mongLocal(hall, east, south) {
  const [x, z] = surveyToScene(east, south);
  return [x - hall.position.x, z - hall.position.z];
}

function mongMosaicTexture(THREE, base = '#e2d878', grout = '#cfc56a') {
  return makeCanvasTexture(THREE, (ctx, w, h) => {
    ctx.fillStyle = grout;
    ctx.fillRect(0, 0, w, h);
    const tile = 16;
    const rgb = [1, 3, 5].map(i => parseInt(base.slice(i,i+2),16));
    for (let y = 0; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        const n = ((x * 17 + y * 11) % 15) - 7;
        ctx.fillStyle = `rgb(${rgb[0] + n},${rgb[1] + n},${rgb[2] + n})`;
        ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
      }
    }
  }, 256, 512);
}

function mongCurvedCanopy(THREE, material) {
  const shape = new THREE.Shape();
  const half = 5.55;
  const rise = 1.72;
  const thick = 0.46;
  shape.moveTo(-half, 0);
  shape.quadraticCurveTo(0, rise, half, 0);
  shape.lineTo(half - 0.12, -thick);
  shape.quadraticCurveTo(0, rise - thick - 0.04, -half + 0.12, -thick);
  shape.closePath();
  const mesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 4.35, bevelEnabled: false, curveSegments: 36 }),
    material,
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function mongTriangle(THREE, material, w, h, d) {
  const shape = new THREE.Shape();
  shape.moveTo(0, h);
  shape.lineTo(w, 0);
  shape.lineTo(0, 0);
  shape.closePath();
  const mesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }),
    material,
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function mongSignTexture(THREE) {
  return makeCanvasTexture(THREE, (ctx, w, h) => {
    ctx.fillStyle = '#d9d4c8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2c3034';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 54px serif';
    ctx.fillText('蒙民偉樓', w * 0.28, h * 0.52);
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('MONG MAN WAI BUILDING', w * 0.68, h * 0.54);
  }, 1024, 128);
}

function mongPortholeScreen(THREE, material) {
  const shape = new THREE.Shape();
  shape.moveTo(-2.45, 0);
  shape.lineTo(2.45, 0);
  shape.lineTo(2.45, 6.35);
  shape.lineTo(-2.45, 6.35);
  shape.closePath();
  // Photo shows a smaller upper porthole over a larger lower opening.
  for (const [cy, r] of [[1.82, 1.12], [4.52, 0.78]]) {
    const hole = new THREE.Path();
    hole.absarc(0, cy, r, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.92, bevelEnabled: false, curveSegments: 36 });
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Detail in metres, with the local origin at the finished threshold and
// +Z facing away from the wall. The upper apron shares the local frame of the doors.
function mongFrame(THREE, hall, east, south, level, yaw) {
  const [x, z] = mongLocal(hall, east, south);
  const frame = new THREE.Group();
  frame.position.set(x, (level - DATUM_M) * SCALE - hall.position.y, z);
  frame.rotation.y = yaw;
  frame.scale.setScalar(SCALE);
  hall.add(frame);
  return frame;
}

function buildMongEast(THREE, mats, getGroundY) {
  // The low laboratory return is two storeys above Village Path. The
  // wall common with the main tower is blind.
  return buildHillsideHall(THREE, mats, getGroundY, MONG_EAST, mats.whiteConcrete, (face, span, h, i) => {
    if (i === 1) return;
    const width = span - 0.4;
    for (let floor = 0; floor < 2; floor++) {
      const y = (floor + 0.5) * h / 2;
      box(THREE, face, width, 1.18, 0.09, mats.tealGlass, 0, y, 0.05, false);
      box(THREE, face, width, 0.14, 0.21, mats.white, 0, y - 0.67, 0.1);
      const bays = Math.ceil(width / 1.45);
      for (let j = 1; j < bays; j++) {
        box(THREE, face, 0.09, 1.25, 0.14, mats.white, width * (j / bays - 0.5), y, 0.08);
      }
    }
    if (i === 2) {
      // The south wall has a projecting white surround and a narrow
      // vertically glazed bay next to the main building.
      box(THREE, face, 4.45, h - 0.2, 0.26, mats.white, 0.9, h / 2, 0.18);
      box(THREE, face, 3.7, h - 1.1, 0.14, mats.whiteConcrete, 0.9, h / 2, 0.33);
      box(THREE, face, 0.1, h, 0.24, mats.white, -2.9, h / 2, 0.18);
    }
  });
}

function mongDoors(THREE, frame, mats, sign, width) {
  box(THREE, frame, width, 2.7, 0.08, mats.glassDeep, 0, 1.35, -0.04, false);
  for (const side of [-1, 1]) {
    for (const dx of [0.04, width / 2]) {
      box(THREE, frame, 0.075, 2.76, 0.11, mats.trim, dx * side, 1.38, 0.02, false);
    }
    box(THREE, frame, 0.045, 0.62, 0.09, mats.white, side * 0.16, 1.14, 0.12, false);
  }
  const plaque = addMesh(frame, new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.6), sign), false);
  plaque.position.set(0, 3.12, 0.07);
}

function addMongSouthLandmark(THREE, hall, mats, yellow, sign) {
  // Central Avenue photograph (CUHK building 39 and AVSU). The cylinders
  // are part of the surveyed silhouette, not an extension into the street.
  const south = mongFrame(THREE, hall, 486, 1714.4, MONG_MAN_WAI.baseM, Math.atan(1 / 6));
  const panel = (w, h, d, material, x, y, z) =>
    box(THREE, south, w, h, d, material, x, y, z);
  const silver = mat(THREE, 0xc9d0d4, { roughness: 0.28, metalness: 0.48 });
  const dark = mat(THREE, 0x373b40);
  const tile = mat(THREE, 0xfcfcfc, { map: mongMosaicTexture(THREE, '#c8c4ba', '#b7b3aa') });
  tile.map.repeat.set(3, 6);
  const glass = mat(THREE, 0x456d7d);
  const h = MONG_MAN_WAI.h;

  // Two separate drums, narrow centre spline and stainless hoop joints.
  // The highest DSM returns (~151 mPD) are over the pair, not the main roof.
  const shaftH = 56.65;
  for (const x of [4.6, 8.05]) {
    cyl(THREE, south, 1.71, 1.71, shaftH + 2.4, yellow, x, shaftH / 2 - 1.2, 0.18, 32);
    for (let k = 1; k <= 13; k++) {
      cyl(THREE, south, 1.735, 1.735, 0.09, silver, x, shaftH * k / 13, 0.18, 32, false);
    }
  }
  // Continue foundations down to the falling grade on Village Path.
  panel(16.3, 2.85, 3.05, mats.stoneDark, 4.72, -1.46, -1.62);
  panel(4.05, 2.85, 1.48, mats.stoneDark, 11.16, -1.45, -1.25);
  panel(0.58, shaftH, 0.9, mats.white, 6.32, shaftH / 2, 0.63);
  panel(1.95, 10.2, 0.5, tile, 6.32, 2.7, 1.45);
  panel(5.4, 0.48, 5.65, dark, 10, 55.3, -0.85).rotation.z = -0.17;
  panel(6.7, 54, 10.5, mats.whiteConcrete, 8.55, 27, -5.9);
  panel(5.65, 52.6, 1.8, mats.white, 10.4, 26.3, -1.4);
  for (let k = 0; k < 13; k++) {
    panel(3.1, 3.45, 0.12, glass, 11.1, 2.08 + k * 4, -0.43);
    for (const y of [1.55, 2.65]) panel(3.12, 0.07, 0.15, silver, 11.1, y + k * 4, -0.34);
  }
  panel(0.25, 52.5, 0.45, mats.white, 11.8, 26.25, -0.23);

  // Six ribbon bands with diagonal reveals over the entrance. Keep the
  // overhang genuinely open underneath, including the two circular holes.
  const bottom = 17.4;
  panel(11, h - bottom, 5, mats.white, -2.83, (h + bottom) / 2, -1);
  for (let k = 0; k < 6; k++) {
    const y = bottom + 2.15 + k * (h - bottom) / 6;
    panel(7.25, 2.8, 0.12, glass, -4.42, y, 1.57);
    for (const dy of [-0.58, 0.46]) panel(7.26, 0.06, 0.14, silver, -4.42, y + dy, 1.66);
    panel(7.65, 0.17, 0.78, dark, -4.42, y - 1.3, 1.89);
    const opening = mongTriangle(THREE, dark, 2.49, 1.97, 0.12);
    opening.rotation.x = Math.PI;
    opening.position.set(-0.27, y + 1.06, 1.6);
    south.add(opening);
  }
  panel(11.3, 0.6, 5.15, mats.white, -2.85, bottom, -0.96);
  for (let i = 0; i < 6; i++) panel(0.22, 0.45, 4.75, mats.white, -8 + i * 2.06, 16.9, -0.83);
  for (let j = 0; j < 3; j++) panel(11, 0.45, 0.22, mats.white, -2.85, 16.9, 1.42 - j * 2);
  panel(4.68, 8.9, 0.22, glass, -5.74, 4.4, -2.35);
  panel(4.55, 1.7, 3.5, mats.stone, -5.74, -0.86, -0.26);
  panel(0.75, bottom, 0.75, mats.white, -7.75, bottom / 2, 0.7);
  const screen = mongPortholeScreen(THREE, mats.white);
  screen.scale.set(0.92, 1.42, 0.76);
  screen.position.set(-5.74, -0.03, 0.78);
  south.add(screen);
  panel(0.55, 9, 3.9, mats.white, -7.76, 4.5, -0.9);
  panel(6.85, 17, 3.3, tile, -0.28, 8.5, -1.75);
  panel(2.4, 11, 0.34, tile, -2.14, 11.52, 0.02);
  mongDoors(THREE, south, mats, sign, 3.82);
}

function addMongNorthEntrance(THREE, hall, mats, sign) {
  // The upper New Asia Circle doors are only a few metres below the
  // parapet. The curved canopy peaks about 140 mPD in the 7-NE-17C DSM.
  const north = mongFrame(THREE, hall, MMW_NORTH.e, MMW_NORTH.s, MMW_NORTH.level, Math.PI + Math.atan(1 / 6));
  const tile = mat(THREE, 0xe8e4dc);
  const brick = mat(THREE, 0x4a4c4e);
  const canopy = mat(THREE, 0x9a9b98, { side: THREE.DoubleSide });
  box(THREE, north, 10.1, 2.45, 3.8, mats.stone, 0, -1.24, -1.36);
  box(THREE, north, 8.05, 4.85, 3.55, mats.whiteConcrete, 1.0, 2.3, -2.16);
  box(THREE, north, 6.74, 4.36, 0.24, mats.tealGlass, .33, 2.2, -0.29);
  for (const x of [-2.56, -1.52, 1.52, 2.56, 3.6]) {
    box(THREE, north, 0.085, 4.35, 0.16, tile, x, 2.2, -0.1);
  }
  for (const y of [0.15, 1.4, 2.73, 4.08]) {
    box(THREE, north, 6.7, 0.085, 0.16, tile, .33, y, -0.1);
  }
  mongDoors(THREE, north, mats, sign, 3);
  for (const x of [-2.08, 2.08]) {
    cyl(THREE, north, 0.17, 0.17, 4.74, mats.cream, x, 2.37, 0.28, 14);
  }
  const stair = mongFrame(THREE,hall,MMW_STAIR.e,MMW_STAIR.s,MMW_NORTH.level,Math.PI+MMW_STAIR.angle);
  stair.name = 'mong-man-wai-side-stair';
  addMongNorthSteps(THREE,north,stair,mats);
  box(THREE, north, 1.38, 4.52, 1.16, brick, 4.33, 2.26, -0.1);
  const arch = mongCurvedCanopy(THREE, canopy);
  // Stop the canopy at the jamb. The recessed side stair is open to the sky.
  arch.scale.x=.73;
  arch.position.set(1.03, 4.65, -0.9);
  north.add(arch);
}

// Both gold rails and the break at the landing are visible from New
// Asia Circle. The two narrow flights occupy the notch in the roof plan.
// Dimensions are fitted to the doorway, footprint and 138.2 mPD roof.
function addMongNorthSteps(THREE, north, stair, mats) {
  const gold = mat(THREE, 0xd3a158, {metalness:.32, roughness:.44});
  const paving = mat(THREE, 0x8f8984), stripe = mat(THREE, 0xf0bf41);
  const mosaic = mat(THREE, 0xffffff, {map:mongMosaicTexture(THREE,'#c8b899','#b4a580')});
  mosaic.map.repeat.set(4, 6);
  const deck = (x,w,z,depth,h,parent=north) => {
    const height = h + .88;
    const slab=box(THREE,parent,w,height,depth,paving,x,h-height/2,z-depth/2);
    slab.userData.walkDeck='steps';
    slab.userData.recessed=true;
  };
  // Two long yellow nosings and the linear drain cross the entire
  // frontage. The same boxes supply the walking faces on both routes.
  deck(.5,23,5.1,1.7,-.30);
  deck(1.65,20.7,3.4,.36,-.15);
  deck(1.65,20.7,3.04,3.3,0);
  for (const [z,h] of [[3.4,-.15],[3.04,0]]) {
    box(THREE,north,11.55,.008,.058,stripe,.075,h+.004,z-.03);
  }
  box(THREE,north,23,.009,.13,mats.trim,.5,-.295,3.56);

  // The blue handrails at the east end flank a short ramp beside
  // the gridded glazing. Its 300 mm rise matches both yellow nosings.
  const blue = mat(THREE, 0x486f82);
  const r=MMW_RAMP;
  deck(r.x,r.width,r.end,r.end+.26,0);
  const run=r.start-r.end, pitch=Math.atan2(run,.30);
  const ramp=addMesh(north,new THREE.Mesh(new THREE.PlaneGeometry(r.width,Math.hypot(run,.30)),paving));
  ramp.position.set(r.x,-.15,(r.start+r.end)/2);
  ramp.rotation.x=-pitch;
  ramp.userData.walkDeck='steps';
  const rampY = z => -(z-r.end)*.30/run;
  // Close the exposed cheeks below the sloping walk surface. Keep the
  // fill out of the deck index so it can't introduce a flat step.
  const fill = new THREE.BoxGeometry(r.width,.48,run);
  const corners = fill.getAttribute('position');
  for (let i=0; i<corners.count; i++) {
    if (corners.getY(i)>0) corners.setY(i,.24+rampY(corners.getZ(i)+ramp.position.z)-.003);
  }
  fill.computeVertexNormals();
  const base = addMesh(north,new THREE.Mesh(fill,paving));
  base.position.set(r.x,-.24,ramp.position.z);
  for(const x of r.rails) {
    const mid=(r.railStart+r.railEnd)/2, length=(r.railStart-r.railEnd)/Math.sin(pitch);
    cyl(THREE,north,.026,.026,length,blue,x,rampY(mid)+.88,mid,12).rotation.x=-pitch;
    for (const z of [r.railStart,r.railEnd]) {
      cyl(THREE,north,.03,.03,.94,blue,x,rampY(z)+.42,z,12);
    }
  }
  box(THREE,north,4.05,2.95,.18,mats.tealGlass,-8.065,1.475,-.09);
  for (let i=0;i<=6;i++) box(THREE,north,.065,3,.16,mats.trim,-6.05-i*.68,1.5,.03);
  for (const h of [.06,.75,1.5,2.25,2.94]) box(THREE,north,4.1,.08,.16,mats.trim,-8.065,h,.03);
  box(THREE,north,.22,3.5,1.96,mats.cream,-10.28,1.58,.52);
  box(THREE,north,4.24,.4,.42,mats.cream,-8.14,3.16,-.06);

  // A sloping marker in a light gravel bed stands just beyond the
  // west end of the glazing, leaving the approach clear behind it.
  box(THREE,north,1.65,.035,1.18,mats.cream,6.55,.0175,.72);
  box(THREE,north,.81,.28,.32,mats.trim,6.55,.14,.64);
  box(THREE,north,.92,1.13,.12,mats.silver,6.55,.76,.73).rotation.x=.33;
  for (const z of [-4.7,-2.32,.06]) box(THREE,north,.36,2.78,.34,mats.cream,8.24,1.39,z);
  box(THREE,north,.38,.34,5.12,mats.cream,8.24,2.65,-2.32);
  for (const h of [.56,.99]) box(THREE,north,.06,.06,4.76,blue,8.24,h,-2.32);

  // Streetscape 360, 26 July 2023. Ten risers to the first landing
  // (135.9–136.0 mPD) and eleven to the roof door (about 137.7 mPD).
  // The blue ramp and the two yellow nosings are outside this count.
  const width=2.4, rise=.16, railHeight=.80;
  const lip = mat(THREE,0xbab5ab);
  const tube = (x,z,y,v,h) => {
    const length=Math.hypot(v-z,h-y);
    const rail=cyl(THREE,stair,.025,.025,length,gold,x,(y+h)/2,(z+v)/2,12);
    rail.rotation.x=Math.atan2(v-z,h-y);
  };
  let z=0, n=0;
  for (const [index,flight] of MMW_STAIR.flights.entries()) {
    const {count,tread,start,railStart,railEnd}=flight;
    const next=MMW_STAIR.flights[index+1], low=n*rise;
    z=start;
    for (let i=0;i<count;i++) {
      const depth=i!==count-1 ? tread : next ? z-next.start : 1.12;
      deck(0,width,z,depth,++n*rise,stair);
      box(THREE,stair,width,.024,.05,lip,0,n*rise-.009,z-.022,false);
      z-=depth;
    }
    const high=n*rise;
    for (const x of [-1.10,0,1.10]) {
      tube(x,railStart,low+railHeight,railEnd,high+railHeight);
      if (x===0) {
        // Place the centre upright on a tread, not through a riser.
        const mid=Math.floor((count-1)/2), post=start-(mid+.5)*tread;
        const top=low+railHeight+(high-low)*(railStart-post)/(railStart-railEnd);
        tube(x,railStart,low,railStart,low+railHeight);
        tube(x,post,low+(mid+1)*rise,post,top);
        tube(x,railEnd,high,railEnd,high+railHeight);
      } else {
        if (next) tube(x,railEnd,high+railHeight,next.railStart,high+railHeight);
        for (const [a,b] of [[railStart,low],[railEnd,high]]) {
          box(THREE,stair,.14,.05,.05,gold,x+Math.sign(x)*.05,b+railHeight,a);
        }
      }
    }
  }
  // Cream half-dome lights below the west wall rail and pale coping
  // are visible in the oblique street views. Positions are photo fits.
  const shade = mat(THREE,0xf2e7ca,{emissive:0x302510});
  for (const [d,h] of [[-1.06,1.23],[-3.06,2.10],[-6.30,3.76]]) {
    box(THREE,stair,.06,.23,.18,mats.trim,1.18,h-.04,d);
    const lamp=addMesh(stair,new THREE.Mesh(new THREE.SphereGeometry(.118,12,6,0,2*Math.PI,0,Math.PI/2),shade),false);
    lamp.position.set(1.16,h,d);
    cyl(THREE,stair,.115,.105,.025,mats.trim,1.16,h-.012,d,12,false);
  }
  for(const x of [-1.32,1.32]) {
    box(THREE,stair,.24,5.42,.68-z,mosaic,x,2.68,(z+.68)/2);
    box(THREE,stair,.265,.07,.70-z,mats.cream,x,5.425,(z+.70)/2);
  }
  const sill=n*rise;
  box(THREE,stair,3.15,sill+2.60,.26,mats.cream,0,(sill+2.60)/2,z-.13);
  box(THREE,stair,1.68,2.24,.08,mats.glassDeep,0,sill+1.12,z+.04);
  for (const x of [-.85,0,.85]) {
    box(THREE,stair,.08,2.24,.10,mats.trim,x,sill+1.12,z+.10);
  }
  box(THREE,stair,3.16,.18,1.58,mats.white,0,sill+2.38,z+.68);
}

function buildMongManWai(THREE, mats, getGroundY) {
  // CEDD 0.5 m surface sheets 7-NE-17C / 7-NE-22A put the principal roof
  // near 138.2 mPD. Count the exposed storeys *from Central Avenue*. The
  // New Asia Circle door is ~40 m higher, almost at roof level.
  const site = MONG_MAN_WAI;
  const r = site.roofSurvey;
  // The survey includes the drums and upper lobby in the silhouette.
  // Stop the coping behind these projections to avoid a horizontal slice
  // through the taller cylinders and the glass above the north doors.
  const stairWell = [[483.87,1638.31], mongStairPoint(-1.55,-1.26),
    mongStairPoint(-1.55,-8.05), mongStairPoint(1.55,-8.05)];
  const coping = [
    r[0], ...stairWell, [475.27, 1640.09],
    ...r.slice(6, 19), ...r.slice(31),
  ];
  // Set the body further back behind the open porch and overhang.
  const ring = [
    r[0], ...stairWell, [476.27, 1640.74], [465, 1644.5],
    ...r.slice(7, 13), [477.5, 1711.7], [482.5, 1711.3], [495, 1710],
    ...r.slice(34),
  ];
  const inset = { ...site, roofSurvey: coping, footingSurvey: ring,
    setback: { ring, bottom: 0, top: site.h * SCALE - 0.22 } };
  const hall = buildHillsideHall(THREE, mats, getGroundY, inset, mats.white, (face, span, h, i) => {
    if (i < 7 || (i >= 12 && i < coping.length - 4)) return;
    const pitch = (h - 0.22) / site.floors;
    const bays = Math.max(1, Math.round(span / 2.4));
    const glass = i === site.side ? mats.glassDeep : mats.tealGlass;
    const [e, s] = coping[i];
    const [endE, endS] = coping[(i + 1) % coping.length];
    const base = (site.baseM - DATUM_M) * SCALE;
    const heights = Array.from({ length: bays }, (_, j) => {
      const f = (j + 0.5) / bays;
      return getGroundY(...surveyToScene(e + (endE - e) * f, s + (endS - s) * f)) - base;
    });
    // Trim the bands to the exposed part of the slope. Omit buried
    // windows instead of placing a blank foundation across the valley.
    for (let k = 0; k < site.floors; k++) {
      const y = (k + 0.5) * pitch;
      const first = heights.findIndex(v => v < y + 0.59);
      if (first < 0) continue;
      const last = heights.findLastIndex(v => v < y + 0.59);
      const width = (last - first + 1) * span / bays;
      const x = (last + first + 1 - bays) * span / (2 * bays);
      box(THREE, face, width - 0.18, 1.22, 0.08, glass, x, y, 0.05, false);
      box(THREE, face, width, 0.12, 0.21, mats.whiteConcrete, x, y - 0.66, 0.1);
    }
    for (let j = 0; j <= bays; j++) {
      const start = Math.max(0, Math.min(heights[Math.max(j - 1, 0)], heights[Math.min(j, bays - 1)]) - pitch);
      if (start >= h - 0.26) continue;
      box(THREE, face, 0.18, h - 0.26 - start, 0.28, mats.whiteConcrete,
        (span - 0.18) * (j / bays - 0.5), (h - 0.26 + start) / 2, 0.12);
    }
  });

  // The small segments of the rounded east return form one continuous
  // wall facing Village Path.
  const east = mongFrame(THREE, hall, 500, 1701, site.baseM, Math.PI / 2);
  for (let k = 2; k < site.floors; k++) {
    const y = 2 + k * (site.h - 0.4) / site.floors;
    box(THREE, east, 13.56, 2.24, 0.14, mats.tealGlass, 0, y, 0.08, false);
    box(THREE, east, 13.85, 0.23, 0.4, mats.whiteConcrete, 0, y - 1.26, 0.16);
  }
  for (const x of [-6.85, -3.43, 0, 3.43, 6.85]) {
    box(THREE, east, 0.32, site.h - 8.32, 0.45, mats.whiteConcrete, x, site.h / 2 + 3.84, 0.21);
  }

  // Stepped plant rooms follow the raised strips west of the 138 m roof.
  const roof = hall.getObjectByName(site.id + '-roof');
  roof.material = mat(THREE, 0xac7360, { roughness: 0.84 });
  for (const [e, s, w, length, height] of [
    [473.3, 1658, 9.7, 31, 1.9], [482.8, 1686, 13.5, 28.5, 3.25],
    [485.1, 1708.1, 9, 5.7, 3.5], [494.4, 1699.5, 5, 9.3, 6.8],
  ]) {
    const frame = mongFrame(THREE, hall, e, s, site.baseM + site.h, Math.atan(0.25));
    box(THREE, frame, w, height, length, mats.whiteConcrete, 0, height / 2, 0);
    box(THREE, frame, w + 0.18, 0.17, length + 0.18, mats.roof, 0, height, 0);
    for (const dx of [-0.28, 0, 0.28]) {
      box(THREE, frame, w * 0.2, 0.9, 0.11, mats.trim, dx * w, height / 2, length / 2);
    }
  }
  const yellow = mat(THREE, 0xffffff, { roughness: 0.62, map: mongMosaicTexture(THREE) });
  yellow.map.repeat.set(5, 16);
  const sign = mat(THREE, 0xffffff, { map: mongSignTexture(THREE) });
  addMongSouthLandmark(THREE, hall, mats, yellow, sign);
  addMongNorthEntrance(THREE, hall, mats, sign);
  return hall;
}

function buildAdminBuilding(THREE, mats, getGroundY) {
  const wall = mat(THREE, 0xe4e1d5, { roughness: 0.62 });
  const admin = buildHillsideHall(THREE, mats, getGroundY, ADMINISTRATION, wall, (face, span, h, i) => {
    // The two buildings meet around the north-west corner. Keep the last
    // four metres of the main elevation and the west return unglazed.
    if (i === 1) return;
    // The downhill end of the return meets the grass verge. Use flush
    // windows and keep the projecting shades on its two long sides.
    const flush = i === 6;
    const shared = i === 0 ? 4 * SCALE : 0;
    const w = span - shared - 0.32;
    const cx = -shared / 2;
    const pitch = h / ADMINISTRATION.floors;
    const bays = Math.max(1, Math.round(w / 1.62));
    for (let j = 0; j < ADMINISTRATION.floors; j++) {
      const y = (j + 0.5) * pitch;
      for (let k = 0; k < bays; k++) {
        const x = cx + w * ((k + 0.5) / bays - 0.5);
        box(THREE, face, w / bays * 0.76, 1.21, 0.08, mats.glassDeep, x, y, 0.05, false);
        if (!flush) box(THREE, face, 0.07, 1.2, 0.09, mats.silver, x, y, 0.11, false);
      }
      if (!flush) box(THREE, face, w + 0.21, 0.2, 0.49, mats.whiteConcrete, cx, y + 0.78, 0.23);
    }
    if (i === 0) {
      for (let j = 0; j < 10; j++) {
        const x = cx + (j / 9 - 0.5) * (w - 0.3);
        box(THREE, face, 0.24, 2.24, 0.24, wall, x, 1.12, 0.71);
      }
      box(THREE, face, w, 0.21, 0.96, mats.librarySand, cx, 2.33, 0.47);
    }
    if (i === 2) {
      box(THREE, face, 6.3, 2.2, 0.11, mats.glassLite, 0, 1.18, 0.2, false);
      addMallColonnade(THREE, face, mats, 0, 0, 1.56, w - 1.42);
      box(THREE, face, w - 0.92, 0.16, 1.5, mats.limestoneLite, 0, 2.64, 0.72);
    }
  });
  const plant = roofFrame(THREE, admin, ADMINISTRATION, 97, 1792, 0);
  box(THREE, plant, 3.35, 0.8, 2.6, mats.librarySand, 0, 0.4, 0);
  box(THREE, plant, 3.61, 0.16, 2.85, mats.whiteConcrete, 0, 0.88, 0);
  return admin;
}

function buildChoYiuHall(THREE, mats, getGroundY) {
  const fascia = mat(THREE, 0x985b48, { roughness: 0.78 });
  return buildHillsideHall(THREE, mats, getGroundY, CHO_YIU, mats.cream, (face, span, h, i) => {
    if (i === 7 || i === 8) return;
    const w = span - 0.45;
    box(THREE, face, w, h - 1.16, 0.12, mats.glassDeep, 0, h / 2, 0.07, false);
    const bays = Math.max(2, Math.round(w / 1.1));
    for (let j = 0; j <= bays; j++) {
      box(THREE, face, 0.14, h - 0.3, 0.28, mats.cream, w * (j / bays - 0.5), h / 2, 0.1);
    }
    box(THREE, face, span, 0.16, 0.42, fascia, 0, h / 2, 0.18);
    const eave = i === 2 ? 0.84 : 0.56;
    box(THREE, face, span, 0.24, eave, mats.limestoneLite, 0, h - 0.2, eave / 2);
    box(THREE, face, span, 0.13, 0.12, fascia, 0, h - 0.1, eave);
    if (i === 2) {
      box(THREE, face, 3.6, 2.14, 0.14, mats.glassLite, 0, 1.12, 0.41);
      box(THREE, face, 4.44, 0.18, 0.78, mats.limestoneLite, 0, 2.3, 0.38);
    }
  });
}

function buildNorthMallWing(THREE, mats, getGroundY, site, mallY) {
  const pao = site === SUI_LOONG_PAO;
  const wall = pao ? mats.stone : mats.whiteConcrete;
  const wing = buildHillsideHall(THREE, mats, getGroundY, site, wall, (face, span, h, i) => {
    const w = span - 0.32;
    const frames = Math.max(1, Math.round(w / (pao ? 2.2 : 1.94)));
    const pitch = (h - 0.22) / site.floors;
    const doorway = i === (pao ? 0 : 15);
    // Pi Chiu's long north wall meets the grass verge of Central Avenue.
    // Set the sill and mullions back on that face.
    const roadside = !pao && i === 5;
    for (let level = 0; level < site.floors; level++) {
      const y = level * pitch;
      box(THREE, face, w, pitch * 0.72, 0.08, mats.glassDeep, 0, y + pitch * 0.5, 0.055, false);
      box(THREE, face, span, 0.19, roadside ? 0.14 : 0.34, wall, 0, y + 0.12, roadside ? 0.04 : 0.16);
      if (pao && i === 0 && level === 1) {
        for (let j = 0; j < frames; j++) {
          const x = (w - 0.22) * ((j + 0.5) / frames - 0.5);
          box(THREE, face, 0.6, 0.72, 0.48, mats.whiteConcrete, x, y + pitch * 0.53, 0.22);
        }
      }
    }
    for (let j = 0; j <= frames; j++) {
      const x = (w - 0.2) * (j / frames - 0.5);
      const sill = doorway && Math.abs(x) < 1.76 ? pitch : 0;
      box(THREE, face, pao ? 0.2 : 0.16, h - sill - 0.24, roadside ? 0.14 : pao ? 0.4 : 0.54,
        wall, x, (sill + h - 0.24) / 2, roadside ? 0.04 : 0.18);
    }
    if (!doorway) return;
    box(THREE, face, 3.52, 1.95, 0.13, mats.tealGlass, 0, 1.06, 0.19);
    box(THREE, face, 0.12, 1.95, 0.13, mats.white, 0, 1.06, 0.29);
    box(THREE, face, 4.61, 0.15, 1.1, mats.limestoneLite, 0, 2.08, 0.55);
    if (!pao) return;
    const rise = face.parent.position.y - mallY;
    for (let k = 0; k < 6; k++) {
      const stepH = rise * (6 - k) / 6;
      box(THREE, face, 3.58, stepH, 0.21, mats.graniteLite, 0, -rise + stepH / 2, 0.11 + 0.21 * k);
    }
  }, mallY);
  return wing;
}

function buildStudiesCourt(THREE, mats, getGroundY, mallY) {
  const institute = buildHillsideHall(THREE, mats, getGroundY, CHINESE_STUDIES, mats.icsWhite,
    (face, span, h, edge) => {
      // The eastern gallery shares its long wall with the Art Museum.
      if (edge === 16) return;
      const inside = edge === -1;
      const bays = Math.max(1, Math.round(span / (inside ? 2.14 : 1.58)));
      const width = (span - 0.24) / bays;
      for (let j = 0; j < bays; j++) {
        const x = (j - (bays - 1) / 2) * width;
        for (const y of [1.58, 4.5]) {
          box(THREE, face, width * (inside ? 0.92 : 0.68), inside ? 2.08 : 1.62, 0.09,
            inside ? mats.bronze : mats.glassDeep, x, y, 0.06, false);
        }
        if (inside) box(THREE, face, 0.14, h, 0.14, mats.icsWhite, x, h / 2, 0.59);
      }
      if (inside) {
        for (const y of [2.84, h - 0.42]) {
          box(THREE, face, span, 0.18, 0.84, mats.limestoneLite, 0, y, 0.4, false);
        }
      }
      box(THREE, face, span, 0.22, 0.48, mats.tileRoof, 0, h - 0.2, 0.16, false);
    }, mallY);
  institute.getObjectByName(CHINESE_STUDIES.id + '-roof').material = mats.tileRoof;

  const court = new THREE.Group();
  const [x, z] = surveyToScene(...CHINESE_STUDIES.anchor);
  court.position.set(x - institute.position.x, 0, z - institute.position.z);
  institute.add(court);
  // West gallery of the open court. Keep the passage inside the narrow
  // strip between the colonnade and the lotus pond.
  box(THREE, court, 1.35, .12, 7.86, mats.limestoneLite, -5.91, .06, 0, false)
    .userData.walkDeck = 'passage';
  box(THREE, court, 10.2, 0.15, 6.05, mats.stoneRim, 0, 0.22, 0, false);
  box(THREE, court, 9.74, 0.08, 5.61, mats.lotusWater, 0, 0.3, 0, false);
  addLotusPads(THREE, court, mats, 0, 0.37, 0, 15);
  box(THREE, court, 6.52, 0.15, 0.7, mats.limestoneLite, 2.02, 0.5, 0.21);
  for (const [rx, rz, r] of [[1.8, -1.43, 0.89], [3.25, -1.32, 0.65], [1.21, -1.79, 0.5], [-3.3, 1.16, 0.46]]) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r), mats.stoneDark);
    rock.position.set(rx, 0.44, rz);
    rock.scale.y = 1.48;
    rock.rotation.z = 0.22;
    addMesh(court, rock);
  }
  // Curved reveal on the inner north gallery.
  const moon = new THREE.Mesh(new THREE.TorusGeometry(2.47, 0.14, 8, 48), mats.bronzeLite);
  moon.scale.x = 2.35;
  moon.position.set(0, 3.24, -3.34);
  addMesh(court, moon, false);
  for (const side of [-1, 1]) {
    for (let j = -4; j <= 4; j++) {
      box(THREE, court, 3.25, 0.16, 0.13, mats.slate, side * 9.34, CHINESE_STUDIES.h * SCALE + 0.08, j * 1.68);
    }
  }
  return institute;
}

function buildMuseumWing(THREE, mats, getGroundY, site, mallY) {
  const east = site === MUSEUM_EAST;
  const wing = buildHillsideHall(THREE, mats, getGroundY, site, mats.stone, (face, span, h, i) => {
    if (east ? i < 6 || i === 11 : [4, 7].includes(i)) return;
    if (!east && i === 5) {
      // Seven tall north bays, two rows of gallery windows and a deep lintel.
      box(THREE, face, span - 0.4, 3.75, 0.09, mats.glassDeep, 0, 1.92, 0.06);
      box(THREE, face, 7.24, 3.15, 0.13, mats.bronze, 0, 6.01, 0.09);
      for (let j = -3; j <= 3; j++) {
        for (const y of [1.89, 5.26, 6.73]) {
          box(THREE, face, 0.88, y < 2 ? 2.74 : 1.32, 0.09, j % 2 ? mats.tealGlass : mats.glassLite,
            j, y, y < 2 ? 0.16 : 0.22, false);
        }
      }
      box(THREE, face, 7.75, 0.42, 1.52, mats.limestoneLite, 0, 3.96, 0.75);
      box(THREE, face, 0.44, 3.85, 1.24, mats.limestoneLite, 3.81, 1.92, 0.64);
      return;
    }
    const bays = Math.max(1, Math.round(span / 1.84));
    for (let j = 0; j < 3; j++) {
      const y = (j + 0.5) * h / 3;
      box(THREE, face, span - 0.46, 1.22, 0.11, mats.glassDeep, 0, y, 0.06, false);
      for (let k = 1; k < bays; k++) {
        box(THREE, face, 0.14, 1.3, 0.15, mats.bronze, (k / bays - 0.5) * span, y, 0.13);
      }
      box(THREE, face, span, 0.19, 0.48, mats.icsWhite, 0, y + 0.75, 0.22);
    }
  }, mallY);
  const plant = roofFrame(THREE, wing, site, east ? 193 : 174, 1774, east ? 8 : 5);
  box(THREE, plant, 4.1, 0.76, 3.26, mats.icsWhite, 0, 0.38, 0);
  box(THREE, plant, 4.36, 0.11, 3.5, mats.warmGrey, 0, 0.8, 0);
  return wing;
}

function buildLoKweeSeongPavilion(THREE, mats, getGroundY) {
  // CUHK CDO DSC_1704 and CPR ArtMuseum_newwing_05/06. The survey ends
  // at the balcony. Only the gallery projects out over the planted bank.
  const pavilion = seatSurveyMass(THREE, getGroundY, PAVILION.roofSurvey, 2);
  pavilion.name = PAVILION.id;
  pavilion.position.y = (PAVILION.baseM - DATUM_M) * SCALE;
  const { east, south } = pavilion.userData.ground;
  const x = e => (e - east) * SCALE;
  const z = s => (s - south) * SCALE;
  const west = 176.5, edge = 202.4, windowS = 1821.7, balconyS = 1824, lip = 1831.5;
  const soffit = 9.8;
  const charcoal = mat(THREE, 0x25333b);
  const glazing = mat(THREE, 0x385359, { roughness: 0.19, metalness: 0.15 });
  const plinth = mat(THREE, 0x666663);
  const concrete = mat(THREE, 0xb6ada1);
  const grooves = makeCanvasTexture(THREE, (ctx, w, h) => {
    ctx.fillStyle = '#e2dfd9';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 8) {
      ctx.fillStyle = i % 24 ? '#d1cec8' : '#bbb9b3';
      ctx.fillRect(i, 0, 2, h);
      ctx.fillStyle = '#f4f3f0';
      ctx.fillRect(i+2, 0, 1, h);
    }
  }, 128, 8);
  grooves.anisotropy = 1; // Allow the very fine grooves to mip out at a distance.
  const cladding = mat(THREE, 0xc6c3ba, { map: grooves });
  function slab(end, bottom, top, material) {
    const ring = PAVILION.roofSurvey.map(([e, s]) => [x(e), z(s === balconyS ? end : s)]);
    const mesh = extrudeLocalRing(THREE, ring, (top - bottom) * SCALE, material);
    mesh.position.y = bottom * SCALE;
    pavilion.add(mesh);
    return mesh;
  }
  function panel(w, e, n, s, bottom, top, material) {
    return box(THREE, pavilion, (e-w)*SCALE, (top-bottom)*SCALE, (s-n)*SCALE, material,
      x((e+w)/2), (top+bottom)*SCALE/2, z((n+s)/2), false);
  }
  // Side elevation in south metres and height above the balcony deck.
  function profile(points, w, e, material) {
    const curve = new THREE.Shape(points.map(([s, h]) => new THREE.Vector2(-z(s), h*SCALE)));
    const geo = new THREE.ExtrudeGeometry(curve, { depth: (e-w)*SCALE, bevelEnabled: false });
    geo.rotateY(Math.PI/2);
    const mesh = addMesh(pavilion, new THREE.Mesh(geo, material));
    mesh.position.x = x(w);
    return mesh;
  }
  slab(1816, -10, -0.84, plinth);
  slab(balconyS, -0.84, 0, concrete);
  slab(windowS, 0, soffit, glazing);
  const gallery = slab(lip, soffit, PAVILION.h - 0.15, cladding);
  const roof = slab(lip, PAVILION.h - 0.15, PAVILION.h, mats.roof);
  roof.name = PAVILION.id + '-roof';
  // The glass narrows uphill between the sloping balcony and gallery.
  const fascia = profile([[1790.8, 6.45], [1796, 6.45], [1816, soffit], [1790.8, soffit]], west-0.04, edge+0.04, cladding);
  for (const mesh of [gallery, fascia]) {
    const { position, uv } = mesh.geometry.attributes;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (position.getX(i) + position.getZ(i) + mesh.position.x)/(1.4*SCALE), 0.5);
    }
  }
  panel(edge, edge+0.02, 1796, windowS, 0, soffit, mat(THREE, 0x658494, { roughness: 0.23 }));
  profile([[1786.4, 0], [1786.4, 4.05], [1796, 4.05], [1816, 0]], edge, edge+0.08, plinth);
  profile([[1796, 4.05], [1796, 4.66], [1816, 0.61], [1816, 0]], edge, edge+0.17, concrete);
  for (let s = 1796; s < windowS; s += 1.25) {
    const t = Math.max(0, (1816-s)/20);
    panel(edge, edge+0.055, s-0.035, s+0.035, 4.05*t, soffit-3.35*t, charcoal);
  }
  for (const offset of [-2.2, 2.2]) {
    profile([[1815.65, 0], [1816.35, 0], [1816.35+offset, 9.45], [1815.65+offset, 9.45]],
      edge, edge+0.18, concrete);
  }
  // Glazed south wall and narrow seams beneath the cantilever.
  for (let i = 0; i <= 16; i++) {
    const e = west + (edge-west)*i/16;
    panel(e-0.04, e+0.04, windowS, windowS+0.12, 0, soffit, charcoal);
    panel(e-0.02, e+0.02, windowS, lip, soffit-0.035, soffit, charcoal);
    if (i % 2 === 0) panel(e-0.14, e+0.14, 1816, balconyS-0.24, -1.13, -0.84, concrete);
  }
  panel(west, edge, lip, lip+0.07, soffit, soffit+0.17, mats.silver);
  panel(196.65, 197.8, lip, lip+0.075, soffit+0.17, 19.1, charcoal);
  panel(196.8, 197.65, lip+0.075, lip+0.105, 12.2, 18.45, glazing);
  panel(west, edge, balconyS-0.16, balconyS, 0, 1.14, mats.glassDeep);
  panel(west, edge, balconyS-0.17, balconyS, 1.14, 1.22, charcoal);
  for (let e = west; e <= edge; e += 0.35) {
    panel(e-0.035, e+0.035, balconyS-0.06, balconyS+0.04, 0, 1.14, charcoal);
  }
  for (const e of [west, edge]) {
    panel(e-0.06, e+0.06, windowS, balconyS, 1.14, 1.22, charcoal);
    for (let s = windowS; s < balconyS; s += 0.35) {
      panel(e-0.04, e+0.04, s, s+0.075, 0, 1.14, charcoal);
    }
  }
  const letters = makeCanvasTexture(THREE, (ctx, w) => {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px serif';
    ctx.fillText('文 物 館 ・ 羅 桂 祥 閣', 0, 48, w);
    ctx.font = 'bold 62px serif';
    ctx.fillText('A R T  M U S E U M', 0, 114, w);
    ctx.font = 'bold 43px serif';
    ctx.fillText('Lo Kwee Seong Pavilion', 0, 165, w);
  }, 512, 176);
  const sign = addMesh(pavilion, new THREE.Mesh(new THREE.PlaneGeometry(6*SCALE, 2.06*SCALE),
    mat(THREE, 0xffffff, { map: letters, transparent: true, depthWrite: false })), false);
  sign.rotation.y = Math.PI/2;
  sign.position.set(x(edge+0.06), (soffit+2.4)*SCALE, z(lip-3.5));
  const lantern = roofFrame(THREE, pavilion, PAVILION, 191, 1807, 9);
  box(THREE, lantern, 4.4, 0.54, 6.6, mats.limestoneLite, 0, 0.27, 0);
  box(THREE, lantern, 4.1, 0.09, 6.28, mats.glassLite, 0, 0.57, 0);
  return pavilion;
}

function buildMallWings(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'university-mall-wings';
  g.add(buildHillsideHall(THREE, mats, getGroundY, MUSEUM_ANNEX, mats.limestone, (face, span, h, i) => {
    if (i === 1) return; // facing the pavilion across a narrow joint
    box(THREE, face, span - 0.48, 1.28, 0.09, mats.glassDeep, 0, h / 2, 0.055, false);
    const bays = Math.ceil(span / 1.25);
    for (let j = 1; j < bays; j++) {
      box(THREE, face, 0.1, 1.36, 0.15, mats.librarySand, (j / bays - 0.5) * span, h / 2, 0.12);
    }
    box(THREE, face, span, 0.18, 0.28, mats.limestoneLite, 0, h - 0.13, 0.12);
  }));
  const mallY = mallTerraceGrade(getGroundY).top;
  g.add(buildNorthMallWing(THREE, mats, getGroundY, SUI_LOONG_PAO, mallY));
  g.add(buildNorthMallWing(THREE, mats, getGroundY, PI_CHIU, mallY));

  g.add(buildStudiesCourt(THREE, mats, getGroundY, mallY));
  g.add(buildMuseumWing(THREE, mats, getGroundY, ART_MUSEUM, mallY));
  g.add(buildMuseumWing(THREE, mats, getGroundY, MUSEUM_EAST, mallY));
  g.add(buildLoKweeSeongPavilion(THREE, mats, getGroundY));
  return g;
}

function buildBfcAndFulton(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'bfc-fulton';
  // Leave the two open courts on either side of the connecting wing.
  const bfc = buildHillsideHall(THREE, mats, getGroundY, BENJAMIN_FRANKLIN, mats.whiteConcrete, (face, span, h, i) => {
    if (i === 17) return; // party wall with John Fulton
    const pitch = h / BENJAMIN_FRANKLIN.floors;
    const bays = Math.max(1, Math.round(span / 2.22));
    const shade = i === 4 || i === 0 || i === 20 ? 0.98 : 0.48;
    for (let j = 0; j < BENJAMIN_FRANKLIN.floors; j++) {
      const y = pitch * (j + 0.5);
      box(THREE, face, span - 0.36, 1.34, 0.09, mats.glassDeep, 0, y, 0.06, false);
      for (let k = 1; k < bays; k++) {
        const x = span * (k / bays - 0.5);
        box(THREE, face, 0.11, 1.36, 0.18, mats.silver, x, y, 0.13, false);
      }
      box(THREE, face, span, 0.18, shade, mats.white, 0, y + 0.81, shade / 2);
      box(THREE, face, span, 0.08, 0.12, mats.limestone, 0, y + 0.71, shade - 0.08, false);
    }
    if (i === 4) {
      box(THREE, face, 7.2, 2.13, 0.15, mats.tealGlass, 0, 1.19, 0.28);
      for (let k = 0; k <= 12; k++) {
        box(THREE, face, 0.27, 2.36, 0.27, mats.limestoneLite, (k / 12 - 0.5) * (span - 1.2), 1.18, 1.34);
      }
      box(THREE, face, span, 0.22, 1.75, mats.whiteConcrete, 0, 2.42, 0.86);
    }
  });
  const plant = roofFrame(THREE, bfc, BENJAMIN_FRANKLIN, 73, 1870, 4);
  box(THREE, plant, 5.4, 1.08, 3.65, mats.whiteConcrete, 0, 0.54, 0);
  box(THREE, plant, 5.72, 0.12, 3.94, mats.stone, 0, 1.14, 0);
  for (let j = -1; j <= 1; j++) {
    box(THREE, plant, 1.18, 0.43, 0.13, mats.glassDeep, j * 1.6, 0.55, 1.86, false);
  }

  const fulton = buildHillsideHall(THREE, mats, getGroundY, FULTON, mats.cream, (face, span, h, i) => {
    if (i === 16) return;
    const bays = Math.max(1, Math.round(span / 1.56));
    for (let j = 0; j < FULTON.floors; j++) {
      const y = h * (j + 0.5) / FULTON.floors;
      for (let k = 0; k < bays; k++) {
        const x = span * ((k + 0.5) / bays - 0.5);
        box(THREE, face, 1.08, 1.08, 0.08, mats.glassDeep, x, y, 0.06, false);
        box(THREE, face, 1.16, 0.09, 0.23, mats.white, x, y - 0.57, 0.12, false);
      }
      box(THREE, face, span, 0.19, 0.39, mats.librarySand, 0, y + 0.83, 0.18);
    }
    if (i === 2 || i === 8) {
      const w = Math.min(6.8, span - 0.54);
      box(THREE, face, w, 2.14, 0.15, mats.tealGlass, 0, 1.24, 0.28);
      box(THREE, face, w + 0.42, 0.25, 1.14, mats.white, 0, 2.48, 0.56);
      for (const side of [-1, 1]) {
        box(THREE, face, 0.2, 2.34, 0.2, mats.limestoneLite, side * (w / 2 - 0.24), 1.17, 0.94);
      }
    }
  });
  const core = roofFrame(THREE, fulton, FULTON, 10, 1873, 2);
  box(THREE, core, 4.2, 1.34, 3.2, mats.slate, 0, 0.67, 0);
  box(THREE, core, 4.36, 0.12, 3.42, mats.librarySand, 0, 1.4, 0);
  g.add(bfc, fulton);
  return g;
}

function buildSwimmingPool(THREE, mats, getGroundY) {
  const pool = seatSurveyMass(THREE, getGroundY, POOL_DECK, 2);
  pool.name = 'university-swimming-pool';
  const { local, ground } = pool.userData;
  addSurveySkirt(THREE, pool, mats, local, ground, 1);
  const deck = extrudeLocalRing(THREE, local, 0.12, mats.poolDeck);
  deck.name = 'university-swimming-pool-deck';
  deck.position.y = 0.14;
  pool.add(deck);

  const length = 50 * SCALE;
  const width = 20 * SCALE;
  box(THREE, pool, length + 0.6, 0.18, width + 0.6, mats.whiteConcrete, 0, 0.35, 0);
  box(THREE, pool, length, 0.12, width, mats.poolWater, 0, 0.47, 0, false);
  for (let i = 0; i < 8; i++) {
    const z = width * ((i + 0.5) / 8 - 0.5);
    box(THREE, pool, 0.54, 0.34, 0.5, mats.white, -length / 2 - 0.4, 0.43, z);
    box(THREE, pool, 0.63, 0.06, 0.6, mats.glassDeep, -length / 2 - 0.4, 0.63, z);
    if (i > 0) box(THREE, pool, length, 0.025, 0.06, mats.white, 0, 0.55, z - width / 16, false);
  }
  return pool;
}

function buildPavilion(THREE, mats, getGroundY) {
  const g = placeGroup(THREE, 'pavilion-of-harmony', 564, 1518, getGroundY);
  g.rotation.y = 0.07;

  box(THREE, g, 26.4, 0.5, 23.6, mats.stoneRim, 0.2, 0.26, 0);
  box(THREE, g, 24.6, 0.16, 21.8, mats.graniteDark, 0.2, 0.58, 0, false);
  for (let i = 0; i < 5; i++) {
    box(THREE, g, 7.2, 0.14, 0.62, mats.graniteLite, -10.4, 0.08 + i * 0.14, 8.6 - i * 0.42, false);
  }

  box(THREE, g, 20.8, 0.42, 13.2, mats.charcoal, 0.6, 0.92, -8.2);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(9.1, 40), mats.skyMirror);
  pool.rotation.x = -Math.PI / 2;
  pool.scale.set(1.18, 0.8, 1);
  pool.position.set(0.8, 1.18, -8.4);
  addMesh(g, pool, false);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(9.15, 0.18, 8, 40), mats.stoneRim);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1.18, 0.8, 1);
  rim.position.set(0.8, 1.2, -8.4);
  addMesh(g, rim, false);
  box(THREE, g, 0.16, 0.08, 12.4, mats.stoneRim, 10.6, 1.12, -8.4, false);
  cyl(THREE, g, 1.7, 1.7, 0.22, mats.stoneRim, -1.6, 1.18, -7.6, 18, false);
  addCanopyTree(THREE, g, mats, -1.6, 1.22, -7.6, 1.25);

  for (const sx of [-1, 1]) {
    for (const sz of [1.6, 7.2]) {
      box(THREE, g, 0.32, 4.2, 0.32, mats.wood, sx * 6.4, 2.85, sz + 0.3);
    }
  }
  box(THREE, g, 15.6, 0.28, 8.8, mats.wood, 0, 5.05, 4.7, false);
  const roof = box(THREE, g, 16.4, 0.18, 9.6, mats.charcoal, 0, 5.32, 4.7, false);
  roof.rotation.x = -0.04;
  box(THREE, g, 14.8, 0.12, 8.2, mats.wood, 0, 4.78, 4.7, false);
  box(THREE, g, 6.2, 0.32, 1.3, mats.stoneRim, 0, 1.2, 8.4);
  addPine(THREE, g, mats, 8.8, 0.6, 6.4, 1.35);
  addPine(THREE, g, mats, -9.2, 0.6, 5.8, 1.2);
  return g;
}

function buildNewAsiaTower(THREE, mats, getGroundY) {
  const g = placeGroup(THREE, 'new-asia-water-tower', 427, 1604.5, getGroundY);
  const h = 36.6 * SCALE;
  const shaft = mat(THREE, 0xd8d2c6, { roughness: 0.78 });
  box(THREE, g, 2.85, h - 4.8, 3.45, shaft, 0, (h - 4.8) / 2, 0);
  for (let i = -3; i <= 3; i++) {
    box(THREE, g, 0.08, h - 5.6, 0.12, mats.concreteDark, i * 0.38, (h - 5.6) / 2, 1.78, false);
  }
  box(THREE, g, 1.25, h - 5.6, 0.18, mats.concreteDark, 0, (h - 5.6) / 2, 1.78, false);
  cyl(THREE, g, 0.5, 0.54, h - 3.6, mats.rawTowerLite, -1.18, (h - 3.6) / 2, 1.7, 14);
  cyl(THREE, g, 0.5, 0.54, h - 3.6, mats.rawTowerLite, 1.18, (h - 3.6) / 2, 1.7, 14);
  box(THREE, g, 8.4, 5.2, 6.2, shaft, 0, h - 2.5, 0);
  box(THREE, g, 8.7, 0.2, 6.5, mats.rawTowerLite, 0, h + 0.18, 0, false);
  box(THREE, g, 7.6, 0.08, 0.08, mats.concreteDark, 0, h + 0.52, 3.05, false);
  box(THREE, g, 7.6, 0.08, 0.08, mats.concreteDark, 0, h + 0.52, -3.05, false);
  return g;
}

function buildUnitedTower(THREE, mats, getGroundY) {
  const g = placeGroup(THREE, 'united-water-tower', 77.5, 1591.5, getGroundY);
  const h = 34.8 * SCALE;
  const lady = mat(THREE, 0x8a8680, { roughness: 0.86 });
  box(THREE, g, 2.95, h - 5.8, 3.55, lady, 0, (h - 5.8) / 2, 0);
  for (const sx of [-0.7, 0, 0.7]) {
    box(THREE, g, 0.12, h - 6.8, 0.42, mats.concreteDark, sx, (h - 6.8) / 2, 1.82, false);
  }
  box(THREE, g, 0.18, h - 6.6, 0.55, mats.concreteDark, 0, (h - 6.6) / 2, 1.78, false);
  const leftShoulder = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.2, 2.8, 18, 1, false, 0, Math.PI), lady);
  leftShoulder.rotation.z = Math.PI / 2;
  leftShoulder.position.set(-1.7, h - 4.65, 0);
  addMesh(g, leftShoulder, true);
  const rightShoulder = leftShoulder.clone();
  rightShoulder.position.x = 1.7;
  rightShoulder.rotation.z = -Math.PI / 2;
  addMesh(g, rightShoulder, true);
  box(THREE, g, 7.4, 4.25, 4.9, lady, 0, h - 2.12, 0);
  box(THREE, g, 7.6, 0.16, 5.1, mats.rawTowerLite, 0, h + 0.12, 0, false);
  for (let i = 0; i < 5; i++) {
    box(THREE, g, 3.4 - i * 0.2, 0.1, 1.1, mats.water, 2.8, 0.2 + i * 0.18, 3.4 + i * 0.55, false);
  }
  return g;
}

function resolveLabelPositions(getGroundY) {
  return CENTRAL_UPPER_LABELS.map((label) => {
    const [x, , z] = label.pos;
    const y = getGroundY(x, z) + label.heightM * SCALE;
    return { ...label, pos: [x, y, z] };
  });
}

/**
 * Build the Central & Upper Campus hero group.
 * @param {typeof import('three')} THREE
 * @param {{ getGroundY?: (x:number,z:number)=>number, campusData?: object, terrain?: object, sampler?: object }} helpers
 */
export function createCentralUpperLandmarks(THREE, helpers = {}) {
  const getGroundY = resolveGroundY(helpers);
  const mats = makePalette(THREE);
  const root = new THREE.Group();
  root.name = 'cuhk-central-upper-landmarks';
  root.add(buildMall(THREE, mats, getGroundY));
  root.add(buildGateOfWisdom(THREE, mats, getGroundY));
  root.add(buildLibrary(THREE, mats, getGroundY));
  root.add(buildMallWings(THREE, mats, getGroundY));
  root.add(buildAdminBuilding(THREE, mats, getGroundY));
  root.add(buildChoYiuHall(THREE, mats, getGroundY));
  root.add(buildScienceCentre(THREE, mats, getGroundY));
  root.add(buildRemoteSensingLab(THREE, mats, getGroundY));
  root.add(buildEastCampus(THREE, mats, getGroundY));
  root.add(buildReceivingStation(THREE, mats, getGroundY));
  for (const site of [FUNG_KING_HEY, LEE_SHAU_KEE, LEE_NORTH, LEE_SOUTH, LI_DAK_SUM]) {
    root.add(buildWestMallWing(THREE, mats, getGroundY, site));
  }
  root.add(buildRunRunShaw(THREE, mats, getGroundY));
  root.add(buildMongManWai(THREE, mats, getGroundY), buildMongEast(THREE, mats, getGroundY));
  root.add(buildBfcAndFulton(THREE, mats, getGroundY));
  root.add(buildSwimmingPool(THREE, mats, getGroundY));
  // Pavilion of Harmony and the college water towers are owned by na-uc-colleges.js.
  root.userData.exclusions = CENTRAL_UPPER_EXCLUSIONS;
  root.userData.labels = resolveLabelPositions(getGroundY);
  root.userData.getGroundY = getGroundY;
  return root;
}

export function pointInExclusion(east, south, pad = 1.2) {
  for (const item of CENTRAL_UPPER_EXCLUSIONS) {
    const ring = item.ring;
    let minE = Infinity;
    let maxE = -Infinity;
    let minS = Infinity;
    let maxS = -Infinity;
    for (const [e, s] of ring) {
      minE = Math.min(minE, e);
      maxE = Math.max(maxE, e);
      minS = Math.min(minS, s);
      maxS = Math.max(maxS, s);
    }
    if (east >= minE - pad && east <= maxE + pad && south >= minS - pad && south <= maxS + pad) {
      return item.id;
    }
  }
  return null;
}
