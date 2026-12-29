/**
 * Photomatched hero landmarks for CUHK Lower Campus and Chung Chi College.
 * Standalone Three.js ES module. Scene transform matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 */

import { seatSurveyMass, addSurveySkirt, harbourSite, buildHillsideHall, surveyRingGround, roofFrame, box as panel, boxGeometry } from './survey-building.js';

import { addResearchBuildings, LAB_SITES } from './chung-chi-labs.js';

const HUA_LIEN = harbourSite('hua-lien-tang', 'hua-lien', [58, 690]);
const TANG = harbourSite('chung-chi-tang', 'chung-chi-tang', [62, 691]);
const MING = harbourSite('ming-hua-tang', 'ming-hua', [13, 280], [611, 1966]);
const YING = harbourSite('ying-lin-tang', 'ying-lin', [67, 702], [662, 2058]);
const LEE_SHU_PUI = harbourSite('lee-shu-pui-hall', 'lee-shu-pui', [17, 283], [678, 2012]);
const STAFF_S = harbourSite('chung-chi-staff-quarters-s', 'chung-chi-staff-quarters-s', [20, 282], [705, 2020]);
const WEN_CHIH = harbourSite('wen-chih-tang', 'wen-chih-tang', [15, 279], [733, 1969]);
const MADAM_HO = harbourSite('madam-ho', 'madam-ho', [16, 281], [709, 1963]);
const WMY = harbourSite('wu-ho-man-yuen-building', 'wu-ho-man-yuen-building', [102, 716]);
const YIA_TOWER = harbourSite('yasumoto', 'yasumoto', []);
const ARCH_SCHOOL = harbourSite('architecture', 'architecture', [186, 710], [749, 2099]);
// The roof spans the main staircase and the shaded railway colonnade.
// Use the recessed walls for the skirt and Ground view collision.
export const ARCHITECTURE_BASE = [
  ...ARCH_SCHOOL.roofSurvey.slice(0,5),
  [733.59,2093.81], [737.66,2097.94], [729.14,2106.37],
  ...ARCH_SCHOOL.roofSurvey.slice(6,9),
  [727.27,2121.56], [733.39,2127.75], [774.98,2088.75], [769.01,2082.7],
  ARCH_SCHOOL.roofSurvey[13],
];
// Several small trackside roofs appear twice in the campus data.
// Keep one surface per site and use that same polygon to stop footpaths.
// Keep the roof exclusion for both source copies, but leave the
// platform walkable. The glass roof and terrace follow the boarding lane.
const PIAZZA_SHELTER = {
  id: 'pond-crescent-shelter', name: 'Pond Crescent shelter', buildingIds: [145, 732],
  roofSurvey: [[508, 2371], [511, 2374], [517, 2368], [527, 2366], [526, 2362], [515, 2365]],
};
const STATION_SITES = [
  {
    id: 'station-yard-south', name: 'South service building', buildingIds: [77], h: 8, yard: true,
    roofSurvey: [[551, 2499], [555, 2499], [557, 2497], [556, 2490], [550, 2490]],
  },
  {
    id: 'station-yard-north', name: 'North service building', buildingIds: [146], h: 8, yard: true,
    roofSurvey: [[543, 2489], [550, 2488], [550, 2480], [542, 2481]],
  },
  {
    // C29 remains a directory destination during Project E construction.
    // Campus 278 bounds the cleared pad, not the future twin buildings.
    id: 'staff-quarters-e-site', name: 'Staff Quarters E redevelopment', buildingIds: [278],
    roofSurvey: [[489, 2400], [500, 2398], [504, 2431], [494, 2433]],
  },
  {
    id: 'station-approach', name: 'Station approach', buildingIds: [60, 706], h: 5.8, station: true,
    roofSurvey: [[647, 2227], [639, 2220], [628, 2232], [636, 2240]],
  },
  {
    id: 'station-trackside-south', name: 'South trackside building', buildingIds: [701, 194], h: 4.2,
    roofSurvey: [[625, 2252], [634, 2241], [627, 2236], [619, 2247]],
  },
  {
    id: 'station-trackside-north', name: 'North trackside building', buildingIds: [22, 707], h: 3.8,
    roofSurvey: [[663, 2212], [678, 2196], [673, 2191], [657, 2206]],
  },
  {
    id: 'station-parking', name: 'Station Road parking structure', buildingIds: [709, 185], h: 2.7,
    roofSurvey: [[701, 2153], [704, 2157], [709, 2152], [708, 2146]],
  },
];

// The two campus records overlap. The smaller ring agrees with
// OSM 772869174 and leaves the eastern lane outside the building.
const ESTATES_OFFICE = {
  id: 'estates-office', name: 'Estates Management Office', buildingIds: [130, 398],
  roofSurvey: [[846, 1779], [846, 1750], [859, 1750], [858, 1774], [858, 1779]],
  h: 3.7, levels: 1,
};

// Campus rings along the Haddon-Cave north apron. The two centre
// sections share a wall and the same 8 m roof level.
const GYM_ROW = [
  {
    id: 'gym-west-1', name: 'Haddon-Cave north annex', buildingIds: [237], h: 9.5,
    roofSurvey: [[718, 1726], [728, 1726], [728, 1696], [718, 1696]],
  },
  {
    id: 'gym-west-2', name: 'Haddon-Cave north annex', buildingIds: [232], h: 9.4,
    roofSurvey: [[731, 1726], [731, 1696], [741, 1697], [741, 1726]],
  },
  {
    id: 'gym-west-3', name: 'Haddon-Cave north annex', buildingIds: [234], h: 9.5,
    roofSurvey: [[743, 1696], [753, 1696], [753, 1726], [743, 1726]],
  },
  {
    id: 'gym-middle', name: 'Haddon-Cave north annex', buildingIds: [235, 254], h: 8.0,
    roofSurvey: [[759, 1711], [759, 1725], [771, 1725], [770, 1710], [770, 1696], [759, 1696]],
  },
  {
    id: 'university-gymnasium', name: 'University Gymnasium', buildingIds: [233], h: 10.0,
    roofSurvey: [[773, 1725], [785, 1725], [784, 1696], [773, 1696]],
  },
  {
    id: 'gym-east', name: 'Haddon-Cave north annex', buildingIds: [236], h: 9.8,
    roofSurvey: [[786, 1725], [797, 1725], [796, 1695], [786, 1695]],
  },];

const SPORTS = harbourSite('university-sports-centre', 'sports-centre', [177, 708]);
const KWOK = harbourSite('kwok-sports', 'kwok-sports', [176, 704]);
const MISSION_HIGH = harbourSite('pentecostal-mission-high', 'pentecostal-mission-hall-high-block-sir-cho-yiu-hall', [86, 689], [506, 1844]);
const MISSION_LOW = harbourSite('pentecostal-mission-low', 'pentecostal-mission-hall-low-block', [175, 692], [553, 1812]);
const LADY_HO = harbourSite('lady-ho-tung-hall', 'lady-ho-tung-hall', [87, 688], [466, 1838]);
const SCALE = 0.55;

// Sir Cho Yiu and Lady Ho Tung share a wall. At metre precision their
// survey edges enclose a 2.19 m² sliver twice. Return the lower roof at
// the intersection of the two edges, preserving the combined perimeter.
const LADY_HO_ROOF = {
  ...LADY_HO,
  roofSurvey: [
    LADY_HO.roofSurvey[0], MISSION_HIGH.roofSurvey[0], MISSION_HIGH.roofSurvey[16],
    [479.375, 1839.25], ...LADY_HO.roofSurvey.slice(1),
  ],
};
const ANCHOR_E = 636;
const ANCHOR_S = 2529;
const CYT_Z = 50;
const DATUM = 12;
const FLATTEN = { east: [575, 790], south: [2388, 2720] };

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

export const TRACK_RING = [
  [459.3, 2193.5], [461.1, 2246.0], [463.1, 2295.3], [465.6, 2305.9], [467.9, 2312.1],
  [471.3, 2318.4], [477.3, 2325.2], [485.0, 2328.9], [494.6, 2332.8], [508.6, 2334.1],
  [519.9, 2332.0], [532.2, 2327.0], [537.6, 2323.2], [544.7, 2316.2], [548.0, 2308.7],
  [549.5, 2302.7], [550.5, 2293.5], [548.4, 2243.2], [546.8, 2190.9], [545.9, 2183.5],
  [543.6, 2177.3], [540.2, 2171.0], [533.1, 2162.8], [524.6, 2156.7], [514.9, 2152.8],
  [501.6, 2151.4], [489.5, 2153.6], [477.9, 2159.5], [470.5, 2166.1], [464.9, 2174.1],
  [461.7, 2181.4], [460.2, 2187.4],
];

// 2D tower ring (campus 362 / harbour cuhk-yasumoto): long axis ~21.2° east of south.
const YIA = { e: 679.5, s: 2092.0 };
// Podium wings from campus buildings 147 / 363. The west ring follows that
// footprint and sits back from Pond Crescent, including the sidewalk verge.
const YIA_WEST_WING_RING = [
  [637.5, 2094.0], [644.0, 2088.0], [654.0, 2082.0], [663.0, 2075.0],
  [668.0, 2089.0], [667.0, 2100.0], [662.0, 2104.0], [657.0, 2105.5],
  [652.0, 2107.0], [647.0, 2108.0], [643.5, 2109.0],
];
// Set back the downhill storeys beside the covered northwest passage.
// The path through (659.4, 2078.1) stays under the cantilever.
export const YIA_WEST_BASE = [
  ...YIA_WEST_WING_RING.slice(0, 3), [656.7, 2079.9], [667.3, 2096.7],
  ...YIA_WEST_WING_RING.slice(5),
];
const YIA_COMPLEX_RING = [
  [637.5, 2094.0], [643.5, 2109.0], [657.0, 2105.5], [668.0, 2121.0], [676.0, 2128.0],
  [684.0, 2117.0], [691.0, 2116.0], [695.0, 2114.4], [719.0, 2082.0], [730.0, 2071.0],
  [746.0, 2026.0], [754.0, 2023.0], [745.0, 2010.0], [732.0, 2025.0],
  [714.0, 2054.0], [688.0, 2066.0], [679.0, 2061.0], [654.9, 2071.0], [657, 2079],
];
const CHAPEL = { e: 264.5, s: 2127.0, angle: 83.3 };
const PAVILION = { e: 496.62, s: 2120.83 };
const ARCH = [[474, 2133], [474, 2150]];
const CROOKED = [[551, 2168], [569, 2162], [573, 2141], [595, 2133]];
// © OpenStreetMap contributors. Football pitches 170336290 / 170336289,
// north courts 955764575–77 and south courts 174133740 / 42 / 43.
const LINGNAN_FIELDS = [
  [[460.91, 2193.52], [545.28, 2190.94], [546.92, 2243.12], [462.71, 2245.88]],
  [[462.71, 2245.88], [546.92, 2243.12], [549.04, 2293.33], [464.69, 2294.95]],
  [[479.34, 2162.01], [495.46, 2161.53], [496.34, 2190.41], [480.21, 2190.89]],
  [[495.46, 2161.53], [511.56, 2161.05], [512.43, 2189.93], [496.34, 2190.41]],
  [[511.56, 2161.05], [527.64, 2160.57], [528.51, 2189.45], [512.43, 2189.93]],
  [[483.73, 2296.3], [499.85, 2295.83], [500.72, 2324.71], [484.6, 2325.18]],
  [[499.85, 2295.83], [515.94, 2295.35], [516.81, 2324.23], [500.72, 2324.71]],
  [[515.94, 2295.35], [532.02, 2294.87], [532.89, 2323.75], [516.81, 2324.23]],
];
const LINGNAN_HALL = {
  id: 'lingnan-hall', name: 'Lingnan Stadium grandstand', h: 9.7,
  buildingIds: [149, 686], roofSurvey: [[429.19, 2263.53], [444.4, 2262.93], [443.18, 2232.49], [427.97, 2233.08]],
};

function surveyToScene(east, south) {
  return [
    (east - ANCHOR_E) * SCALE,
    CYT_Z + (south - ANCHOR_S) * SCALE,
  ];
}

function sceneToSurvey(x, z) {
  return [
    ANCHOR_E + x / SCALE,
    ANCHOR_S + (z - CYT_Z) / SCALE,
  ];
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function makeTerrainSampler(terrain, datum = DATUM, flatten = FLATTEN) {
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
    const h = lerp(lerp(at(elev, i, j), at(elev, i + 1, j), fu), lerp(at(elev, i, j + 1), at(elev, i + 1, j + 1), fu), fv);
    const w = lerp(lerp(at(water, i, j), at(water, i + 1, j), fu), lerp(at(water, i, j + 1), at(water, i + 1, j + 1), fu), fv);
    return { elev: h, water: w };
  }
  function sceneHeight(east, south) {
    const { elev: h, water: w } = sample(east, south);
    if (w > 0.55) return -0.55;
    let y = (h - datum) * SCALE;
    if (flatten) {
      const [e0, e1] = flatten.east;
      const [s0, s1] = flatten.south;
      const pad = 90;
      const dx = east < e0 ? e0 - east : east > e1 ? east - e1 : 0;
      const dz = south < s0 ? s0 - south : south > s1 ? south - s1 : 0;
      const d = Math.hypot(dx, dz);
      if (d <= 0) y = -0.06;
      else if (d < pad) y = lerp(-0.06, y, d / pad);
    }
    return y;
  }
  return { sample, sceneHeight };
}

function resolveHelpers(helpers = {}) {
  const campus = helpers.campusData || helpers.data || helpers.campus || null;
  const toScene = typeof helpers.surveyToScene === 'function' ? helpers.surveyToScene : surveyToScene;
  let sampler = null;
  if (campus && campus.terrain) {
    sampler = makeTerrainSampler(
      campus.terrain,
      campus.hero?.datumElevM ?? DATUM,
      campus.hero?.flatten ?? FLATTEN
    );
  }
  const getGroundY = (x, z) => {
    if (typeof helpers.getGroundY === 'function') {
      const y = helpers.getGroundY(x, z);
      if (Number.isFinite(y)) return y;
    }
    if (sampler) {
      const [east, south] = sceneToSurvey(x, z);
      return sampler.sceneHeight(east, south);
    }
    return 0;
  };
  const lake = (campus && campus.lake && campus.lake[0]) || LAKE_RING;
  return { campus, toScene, getGroundY, sampler, lake };
}

function mat(THREE, color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    map: opts.map || null,
    roughness: opts.roughness ?? 0.78,
    metalness: opts.metalness ?? 0.04,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    depthWrite: opts.depthWrite ?? true,
    side: opts.side ?? THREE.FrontSide,
    polygonOffset: !!opts.polygonOffset,
    polygonOffsetFactor: opts.polygonOffsetFactor ?? -1,
    polygonOffsetUnits: opts.polygonOffsetUnits ?? -1,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    alphaTest: opts.alphaTest ?? 0,
  });
}

function canvasTex(THREE, w, h, paint, repeat) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  if (repeat) tex.repeat.set(repeat[0], repeat[1]);
  tex.needsUpdate = true;
  return tex;
}

function addMesh(group, mesh, cast = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function box(THREE, w, h, d, material, x, y, z) {
  const mesh = new THREE.Mesh(boxGeometry(THREE, w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

function cyl(THREE, rTop, rBot, h, material, x, y, z, segs = 16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), material);
  mesh.position.set(x, y, z);
  return mesh;
}

function plane(THREE, w, h, material, x, y, z, rx = 0, ry = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, 0);
  return mesh;
}

function placeSurvey(group, toScene, getGroundY, east, south, yLift = 0) {
  const [x, z] = toScene(east, south);
  group.position.set(x, getGroundY(x, z) + yLift, z);
  return [x, z];
}

function footprintGround(toScene, getGroundY, points) {
  let maxY = -Infinity;
  let sx = 0;
  let sz = 0;
  for (const [e, s] of points) {
    const [x, z] = toScene(e, s);
    maxY = Math.max(maxY, getGroundY(x, z));
    sx += x;
    sz += z;
  }
  const n = Math.max(1, points.length);
  const [cx, cz] = toScene(
    points.reduce((a, p) => a + p[0], 0) / n,
    points.reduce((a, p) => a + p[1], 0) / n
  );
  maxY = Math.max(maxY, getGroundY(cx, cz));
  return { y: Number.isFinite(maxY) ? maxY : 0, x: sx / n, z: sz / n };
}

function makeStoneTexture(THREE) {
  return canvasTex(THREE, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#7b7770';
    ctx.fillRect(0, 0, w, h);
    const tones = ['#6a665f', '#8a847b', '#5f5b55', '#918a80', '#736e66', '#847e74', '#5a564f'];
    for (let i = 0; i < 420; i++) {
      const x = (i * 97) % w;
      const y = (i * 53) % h;
      const rw = 10 + (i * 13) % 22;
      const rh = 8 + (i * 7) % 16;
      ctx.fillStyle = tones[i % tones.length];
      ctx.beginPath();
      ctx.moveTo(x, y + 2);
      ctx.lineTo(x + rw * 0.7, y);
      ctx.lineTo(x + rw, y + rh * 0.45);
      ctx.lineTo(x + rw * 0.55, y + rh);
      ctx.lineTo(x + 1, y + rh * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(48,44,40,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }, [2.4, 2.2]);
}

function makeLatticeTexture(THREE) {
  return canvasTex(THREE, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d8cfbc';
    ctx.fillRect(0, 0, w, h);
    const cell = 32;
    for (let y = 0; y < h; y += cell) {
      for (let x = 0; x < w; x += cell) {
        ctx.fillStyle = '#cfc4ae';
        ctx.fillRect(x, y, cell, cell);
        ctx.fillStyle = '#8d8678';
        ctx.fillRect(x + 7, y + 7, cell - 14, cell - 14);
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(x + 1, y + 1, cell - 2, 2);
      }
    }
  }, [6, 3]);
}

function makeStainedGlassTexture(THREE) {
  return canvasTex(THREE, 256, 512, (ctx, w, h) => {
    const panes = ['#7eb7c9', '#d9c56a', '#c96b5a', '#6aa37a', '#8aa0d4', '#e8dcc0', '#5f8f9c'];
    const cols = 4;
    const rows = 10;
    const pw = w / cols;
    const ph = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = panes[(r * 3 + c * 5) % panes.length];
        ctx.fillRect(c * pw + 2, r * ph + 2, pw - 4, ph - 4);
      }
    }
    ctx.strokeStyle = '#ece7dc';
    ctx.lineWidth = 3;
    for (let c = 0; c <= cols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * pw, 0);
      ctx.lineTo(c * pw, h);
      ctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * ph);
      ctx.lineTo(w, r * ph);
      ctx.stroke();
    }
  });
}

function makeTileTexture(THREE) {
  return canvasTex(THREE, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2d6a45';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 10) {
      for (let x = 0; x < w; x += 12) {
        const ox = (Math.floor(y / 10) % 2) * 6;
        ctx.fillStyle = y % 20 === 0 ? '#3a7d54' : '#2f704a';
        ctx.beginPath();
        ctx.ellipse(x + ox + 6, y + 5, 6, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(12,28,18,0.35)';
        ctx.stroke();
      }
    }
  }, [4, 3]);
}

function makeWaterTexture(THREE) {
  return canvasTex(THREE, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3a6e6a';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 80; i++) {
      ctx.strokeStyle = `rgba(190, 220, 210, ${0.08 + (i % 5) * 0.025})`;
      ctx.beginPath();
      const y = (i * 17) % h;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y + 4, w * 0.6, y - 3, w, y + 1);
      ctx.stroke();
    }
  }, [6, 6]);
}

function makeGrassTexture(THREE) {
  return canvasTex(THREE, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#5a9a48';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#6aaa52' : i % 3 === 1 ? '#4e8a3e' : '#5f9c4a';
      ctx.fillRect((i * 37) % w, (i * 19) % h, 2, 3);
    }
  }, [8, 12]);
}

function makeTrackTexture(THREE) {
  return canvasTex(THREE, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8d2a22';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(70, 18, 14, ${0.05 + (i % 4) * 0.02})`;
      ctx.fillRect(0, i * 6, w, 2);
    }
  }, [4, 10]);
}

function makeMaterials(THREE) {
  const stoneMap = makeStoneTexture(THREE);
  const latticeMap = makeLatticeTexture(THREE);
  const glassMap = makeStainedGlassTexture(THREE);
  const tileMap = makeTileTexture(THREE);
  const waterMap = makeWaterTexture(THREE);
  const grassMap = makeGrassTexture(THREE);
  const trackMap = makeTrackTexture(THREE);
  return {
    white: mat(THREE, 0xf2f4f5, { roughness: 0.62 }),
    whiteSoft: mat(THREE, 0xe8ecee, { roughness: 0.7 }),
    core: mat(THREE, 0x3d3c3b, { roughness: 0.78 }),
    glassDark: mat(THREE, 0x1c2a33, { roughness: 0.12, metalness: 0.42, transparent: true, opacity: 0.88 }),
    glassDeep: mat(THREE, 0x243844, { roughness: 0.14, metalness: 0.38, transparent: true, opacity: 0.86 }),
    glassClear: mat(THREE, 0x8fb4c4, { roughness: 0.1, metalness: 0.28, transparent: true, opacity: 0.55, depthWrite: false }),
    silver: mat(THREE, 0xc5ccd2, { roughness: 0.28, metalness: 0.72 }),
    silverLite: mat(THREE, 0xd5dbe0, { roughness: 0.32, metalness: 0.64 }),
    stone: mat(THREE, 0x7b7770, { map: stoneMap, roughness: 0.9 }),
    chapelGranite: mat(THREE, 0x7a766e, { roughness: 0.86 }),
    stonePale: mat(THREE, 0xc8c4ba, { roughness: 0.82 }),
    stoneDark: mat(THREE, 0x5c5852, { roughness: 0.88 }),
    lattice: mat(THREE, 0xd8cfbc, { map: latticeMap, roughness: 0.86 }),
    cream: mat(THREE, 0xe8e0d0, { roughness: 0.74 }),
    stained: mat(THREE, 0xffffff, { map: glassMap, roughness: 0.22, metalness: 0.08, transparent: true, opacity: 0.92 }),
    blueRail: mat(THREE, 0x2b5f9a, { roughness: 0.42, metalness: 0.28 }),
    coping: mat(THREE, 0xeeeae3),
    roof: mat(THREE, 0xbab4ad),
    hutRoof: mat(THREE, 0xaaaead, { roughness: 0.8, metalness: 0.19 }),
    roofWhite: mat(THREE, 0xf4f6f7, { roughness: 0.58 }),
    water: mat(THREE, 0x2f5d5a, {
      roughness: 0.18, metalness: 0.16, emissive: 0x2a5854, emissiveIntensity: 0.32, polygonOffset: true,
    }),
    willow: mat(THREE, 0x2e5429, { roughness: 0.88 }),
    willowLite: mat(THREE, 0x3d6a34, { roughness: 0.88 }),
    cypress: mat(THREE, 0x7c4627, { roughness: 0.86 }),
    cypressDeep: mat(THREE, 0x5c341c, { roughness: 0.88 }),
    trunk: mat(THREE, 0x5a3c28, { roughness: 0.92 }),
    vermilion: mat(THREE, 0x9e2a25, { roughness: 0.5 }),
    tile: mat(THREE, 0x3d8a58, { map: tileMap, roughness: 0.42, metalness: 0.08, emissive: 0x1a3d28, emissiveIntensity: 0.12 }),
    tileDeep: mat(THREE, 0x2f6a45, { roughness: 0.48 }),
    grass: mat(THREE, 0x6aaf52, { roughness: 0.88, polygonOffset: true }),
    track: mat(THREE, 0x8d2a22, { map: trackMap, roughness: 0.78, polygonOffset: true }),
    courtRed: mat(THREE, 0xb44532, { roughness: 0.74, polygonOffset: true }),
    courtGreen: mat(THREE, 0x3d7a45, { roughness: 0.74, polygonOffset: true }),
    line: mat(THREE, 0xf4f1e8, { roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    paving: mat(THREE, 0xd8d4cc, { roughness: 0.86 }),
    concrete: mat(THREE, 0xc5c2ba, { roughness: 0.8 }),
    concreteLite: mat(THREE, 0xd9d6ce, { roughness: 0.76 }),
    hedge: mat(THREE, 0x3a6234, { roughness: 0.9 }),
    lamp: mat(THREE, 0xe8edf0, { roughness: 0.35, metalness: 0.2, emissive: 0xf2f0d8, emissiveIntensity: 0.18 }),
    metal: mat(THREE, 0x9aa3aa, { roughness: 0.38, metalness: 0.45 }),
    courtBlue: mat(THREE, 0x2f6fad, { roughness: 0.42, metalness: 0.2 }),
    maroon: mat(THREE, 0x6e2430, { roughness: 0.7 }),
    archBrown: mat(THREE, 0x4a2e22, { roughness: 0.58 }),
    archBronze: mat(THREE, 0x4a2e22, { roughness: 0.52, metalness: 0.12 }),
    canopyBronze: mat(THREE, 0x5a3828, { roughness: 0.5, metalness: 0.1, side: THREE.DoubleSide }),
    canopyWhite: mat(THREE, 0xf3f1ea, { roughness: 0.52, side: THREE.DoubleSide }),
    canopyUnder: mat(THREE, 0xe8e4da, { roughness: 0.62, side: THREE.DoubleSide }),
    seatGrey: mat(THREE, 0xb7b3aa, { roughness: 0.78 }),
    warmGranite: mat(THREE, 0xd4b48a, { roughness: 0.78, polygonOffset: true }),
    lawn: mat(THREE, 0x89966b, { map: grassMap, roughness: 0.92, polygonOffset: true }),
    pool: mat(THREE, 0x2aa8b8, {
      roughness: 0.12, metalness: 0.18, emissive: 0x147888, emissiveIntensity: 0.22, polygonOffset: true,
    }),
    poolDeck: mat(THREE, 0xe8e2d4, { roughness: 0.78 }),
    ambulance: mat(THREE, 0x3d4348, { roughness: 0.88, polygonOffset: true }),
    canopyWalk: mat(THREE, 0xd9d3c6, { roughness: 0.7 }),
    atriumGlass: mat(THREE, 0x9ec4d4, { roughness: 0.08, metalness: 0.34, transparent: true, opacity: 0.42, depthWrite: false }),
    bronzeLouver: mat(THREE, 0x8a7354, { roughness: 0.42, metalness: 0.28 }),
    porticoGlow: mat(THREE, 0xf3ead2, { roughness: 0.32, emissive: 0xf0d9a0, emissiveIntensity: 0.42 }),
    yiaCurve: mat(THREE, 0xe8ecee, { roughness: 0.58 }),
    wuGlass: mat(THREE, 0x34576b, { roughness: .18, metalness: .23 }),
    wuStone: mat(THREE, 0x514942, { roughness: .86 }),
    yiaGlass: mat(THREE, 0x2a4452, { roughness: 0.12, metalness: 0.4, transparent: true, opacity: 0.84 }),
    yiaCharcoal: mat(THREE, 0x3c4044, { roughness: 0.72 }),
    yiaLouver: mat(THREE, 0x4a5158, { roughness: 0.46, metalness: 0.22 }),
    yiaFin: mat(THREE, 0x2c3338, { roughness: 0.4, metalness: 0.28 }),
    yiaCanopy: mat(THREE, 0x7ec8c4, { roughness: 0.18, metalness: 0.22, transparent: true, opacity: 0.62, depthWrite: false }),
    yiaRed: mat(THREE, 0xc42832, { roughness: 0.42 }),
    yiaRedDeep: mat(THREE, 0x8e1c28, { roughness: 0.5 }),
    yiaSoffit: mat(THREE, 0xc4a46a, { roughness: 0.7 }),
    archConcrete: mat(THREE, 0xfaf9f6, { map: makeArchitectureConcreteTexture(THREE), roughness: 0.9 }),
    archConcreteLite: mat(THREE, 0xc9c5bc, { roughness: 0.86 }),
    archWhite: mat(THREE, 0xe8e6e0, { roughness: 0.62 }),
    archMetal: mat(THREE, 0xc5c2ba, { roughness: 0.38, metalness: 0.42 }),
    archRed: mat(THREE, 0xc4122f, { roughness: 0.48 }),
    archGarden: mat(THREE, 0x89966b, { map: grassMap, roughness: 0.92, polygonOffset: true }),
    archGlass: mat(THREE, 0x2a3c46, { roughness: 0.14, metalness: 0.36, transparent: true, opacity: 0.82 }),
  };
}

function makeArchitectureConcreteTexture(THREE) {
  return canvasTex(THREE, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#ecebe8';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      const n = (i * 47) % 19;
      ctx.fillStyle = n < 7 ? 'rgba(150,146,138,0.28)' : n < 13 ? 'rgba(176,172,164,0.22)' : 'rgba(132,128,120,0.18)';
      ctx.fillRect((i * 37) % w, (i * 19) % h, 2 + (i % 3), 2 + (i % 2));
    }
    ctx.strokeStyle = 'rgba(92,88,82,0.28)';
    ctx.lineWidth = 1;
    for (let y = 0; y <= h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let x = 0; x <= w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 32; y < h; y += 64) {
      for (let x = 32; x < w; x += 64) {
        ctx.fillStyle = '#6f6b64';
        ctx.beginPath();
        ctx.arc(x, y, 3.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8d8982';
        ctx.beginPath();
        ctx.arc(x - 0.6, y - 0.6, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, [3.2, 2.4]);
}

function extrudeLocalRing(THREE, ring, depth, y, material, hole) {
  const shape = new THREE.Shape();
  ring.forEach((p, i) => {
    if (i === 0) shape.moveTo(p[0], -p[1]);
    else shape.lineTo(p[0], -p[1]);
  });
  shape.closePath();
  if (hole) shape.holes.push(new THREE.Path(hole.map(([x,z]) => new THREE.Vector2(x,-z))));
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, steps: 1 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y, 0);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

function extrudeSurveyRing(THREE, toScene, ring, depth, y, material) {
  const local = ring.map(([e, s]) => toScene(e, s));
  return extrudeLocalRing(THREE, local, depth, y, material);
}

function addWindowGrid(THREE, group, mats, opts) {
  const {
    bays, floors, bayW, floorH, originX, originY, originZ, face = 1, depth = 0.38,
  } = opts;
  const width = bays * bayW;
  const height = floors * floorH;
  const glassZ = originZ - face * depth;
  addMesh(
    group,
    box(THREE, width + 0.2, height + 0.2, 0.08, mats.glassDark, originX, originY + height / 2, glassZ),
    false
  );
  addMesh(group, box(THREE, width + 1.05, 0.34, 0.42, mats.white, originX, originY + height + 0.12, originZ), false);
  addMesh(group, box(THREE, width + 1.05, 0.34, 0.42, mats.white, originX, originY - 0.12, originZ), false);
  addMesh(group, box(THREE, 0.34, height + 0.5, 0.42, mats.white, originX - width / 2 - 0.28, originY + height / 2, originZ), false);
  addMesh(group, box(THREE, 0.34, height + 0.5, 0.42, mats.white, originX + width / 2 + 0.28, originY + height / 2, originZ), false);
  for (let f = 0; f <= floors; f++) {
    const y = originY + f * floorH;
    addMesh(group, box(THREE, width + 0.85, 0.28, 0.78, mats.white, originX, y, originZ + face * 0.2), false);
  }
  for (let b = 0; b <= bays; b++) {
    const x = originX - width / 2 + b * bayW;
    addMesh(group, box(THREE, 0.18, height + 0.12, 0.56, mats.white, x, originY + height / 2, originZ + face * 0.14), false);
  }
  for (let f = 0; f < floors; f++) {
    for (let b = 0; b < bays; b++) {
      const x = originX - width / 2 + (b + 0.5) * bayW;
      const y = originY + (f + 0.52) * floorH;
      addMesh(
        group,
        box(THREE, bayW - 0.32, floorH - 0.4, 0.05, mats.glassDeep, x, y, glassZ + face * 0.03),
        false
      );
    }
  }
}

// The long white grid overlooks Pond Crescent. The deep grey services
// sit behind the grid on the Station Road side of the same surveyed roof.
function addYiaTower(THREE, group, mats, toScene, base) {
  const ring = YIA_TOWER.roofSurvey.map(([e,s]) => toScene(e,s));
  const h = 4.1 + YIA_TOWER.h * SCALE - base;
  const floors = 12;
  const pitch = h / floors;
  addMesh(group, extrudeLocalRing(THREE, ring, 0.28, base - 0.28, mats.white));
  addMesh(group, extrudeLocalRing(THREE, ring, h, base, mats.whiteSoft)).name = 'yia-tower-shell';
  addMesh(group, extrudeSurveyRing(THREE, toScene,
    [[673,2068],[678.5,2063],[695.3,2104.7],[690,2110]],1.48,base+h,mats.yiaCharcoal));
  ring.forEach(([x, z], i) => {
    const [u, v] = ring[(i + 1) % ring.length];
    const face = new THREE.Group();
    face.position.set((x + u) / 2, base, (z + v) / 2);
    face.rotation.y = Math.atan2(v - z, x - u);
    group.add(face);
    const w = Math.hypot(u - x, v - z);
    if (i === 1 || i === 4 || i === 6 || i === 7) {
      panel(THREE, face, w, h, 0.14, mats.yiaCharcoal, 0, h / 2, 0.066);
      return;
    }
    const long = i === 9 || i === 8 || i === 3 || i === 5;
    const bays = Math.max(1, Math.round(w / (i === 9 ? 2.64 : 2.2)));
    panel(THREE, face, w, h, 0.08, mats.archGlass, 0, h / 2, 0.05, false);
    for (let f = 1; f <= floors; f++) {
      const y = f * pitch;
      const frame = long && (f === floors - 2 || f === floors);
      panel(THREE, face, w, frame ? 0.62 : i === 9 ? 0.54 : 0.36, frame ? 0.48 : 0.32,
        mats.white, 0, y - 0.11, 0.17);
      if (f <= floors - 2) {
        panel(THREE, face, w, 0.07, 0.13, mats.yiaLouver, 0, y - 0.68, 0.26, false);
      }
    }
    for (let j = 0; j <= bays; j++) {
      const col = w * (j / bays - 0.5);
      panel(THREE, face, i === 9 ? 0.32 : 0.1, h, 0.19, mats.white, col, h / 2, 0.16);
      if (j < bays) {
        panel(THREE, face, 0.06, h, 0.07, mats.archMetal, col + w / (2 * bays), h / 2, 0.12, false);
      }
    }
    if (long) {
      const ends = i === 9 ? [-1, 1] : [i === 3 ? 1 : -1];
      for (const end of ends) {
        panel(THREE, face, 0.48, 2 * pitch, 0.48, mats.white, end * (w - 0.48) / 2, h - pitch, 0.17);
      }
    }
  });
}

// At Pond Crescent the rounded glass end is under the SOUTH tip of the
// slab. It is part of the podium (campus ring 363), not the tower outline.
function addYiaAtrium(THREE, g, mats, toScene) {
  const [x,z] = toScene(674.2,2120.8);
  const drum = new THREE.Group();
  drum.name = 'yia-south-atrium';
  drum.position.set(x,3.56,z);
  g.add(drum);
  const radius = 6.45 * SCALE, height = 9.8;
  const glass = mat(THREE, 0x365567, { transparent: true, opacity: .42, depthWrite: false });
  // Continue the curve back up the hill alongside the entrance staircase.
  const curve = [];
  for (let i = 0; i <= 20; i++) {
    const angle = (i / 20 - .12) * Math.PI;
    curve.push([radius * Math.cos(angle), radius * Math.sin(angle)]);
  }
  const outline = [...curve, [-4.25,-4.1], [-3.36,-8.55], [1.25,-10.3], [4.35,-6.4]];
  addMesh(drum, extrudeLocalRing(THREE, outline, height, 0, glass), false);
  addMesh(drum, extrudeLocalRing(THREE, outline, .22, height, mats.white));
  addMesh(drum, extrudeLocalRing(THREE, outline, .36, 0, mats.concreteLite));
  const projection = outline.map(([u,v]) => [u*1.045,v*1.025]);
  // Thin external sunshades leave a clear sightline to the red pod.
  const inner = outline.map(([u,v]) => [u*.985,v*.985]);
  addMesh(drum, extrudeLocalRing(THREE, inner, 2.3, 0, mats.yiaGlass), false);
  for (let i=0; i<13; i++) {
    addMesh(drum, extrudeLocalRing(THREE, projection, .074, 1.95 + .61*i, mats.yiaLouver, inner), false);
  }
  for (const [u,v] of outline) {
    panel(THREE, drum, .064, height, .064, mats.yiaFin, u, height/2, v, false);
  }
  for (let i=1; i<14; i++) {
    const t = i/14;
    panel(THREE, drum, .16, height-.4, .075, mats.yiaFin,
      lerp(-4.25,-3.36,t), height/2, lerp(-4.1,-8.55,t), false);
  }
  const pod = new THREE.Group();
  pod.position.set(-.5,5.65,-3.75);
  pod.rotation.z = .36;
  pod.rotation.x = -.22;
  addMesh(pod, cyl(THREE, 2.8, 1.95, 5.25, mats.yiaRed, 0, 0, 0, 22));
  addMesh(pod, cyl(THREE, 2, 2, .16, mats.yiaSoffit, 0, -2.62, 0, 22));
  drum.add(pod);
  for (const [u,v] of [[-2,-3],[.6,-4],[.2,-1.9]]) {
    addMesh(drum, cyl(THREE, .13, .15, 4.2, mats.white, u, 2.1, v, 10));
  }
}

// The main flight climbs northeast from Pond Crescent. The separate
// Station Road flight on the other side of the drum belongs to campus-links.
function addYiaEntrance(THREE, g, mats, toScene, getGroundY) {
  const [x,z] = toScene(654,2120);
  const [endX,endZ] = toScene(664.5,2107);
  const steps = new THREE.Group();
  steps.name = 'yia-pond-steps';
  steps.position.set(x,getGroundY(x,z)+.055,z);
  steps.rotation.y = Math.atan2(x-endX,z-endZ);
  g.add(steps);
  const length = Math.hypot(endX-x,endZ-z);
  const rise = getGroundY(endX,endZ)+.19-steps.position.y;
  const n = 15, run = length/n;
  for (let i=0; i<n; i++) {
    const top = rise*(i+1)/n;
    panel(THREE, steps, 3.7, .36, run, mats.stonePale, 0, top-.18, -(i+.5)*run, false)
      .userData.walkDeck = 'steps';
  }
  for (const side of [-1,1]) {
    const rail = panel(THREE, steps, .065, .065, Math.hypot(length,rise), mats.silver,
      side*1.75, rise/2+.62, -length/2);
    rail.rotation.x = Math.atan2(rise,length);
    for (let i=0; i<=5; i++) {
      panel(THREE, steps, .05,.62,.05,mats.silver,side*1.75,rise*i/5+.31,-length*i/5);
    }
  }
  // The left-hand escalator and the glazed gallery across the upper landing.
  const escalator = panel(THREE, steps, .85, .22, Math.hypot(length,rise),
    mats.yiaLouver, -1.27,rise/2+.1,-length/2);
  escalator.rotation.x = Math.atan2(rise,length);
  const [bx,bz] = toScene(664,2103);
  const gallery = new THREE.Group();
  gallery.position.set(bx,11.2,bz);
  gallery.rotation.y = -.32;
  g.add(gallery);
  panel(THREE,gallery,7.65,1.74,2.3,mats.archGlass,0,.87,0);
  for (const y of [0,1.74]) panel(THREE,gallery,7.8,.14,2.45,mats.white,0,y,0);
  for (let i=-4;i<=4;i++) panel(THREE,gallery,.055,1.74,.07,mats.archMetal,i*.85,.87,1.16);
}

function buildYIA(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'yia-yasumoto';
  const [x,z] = toScene(YIA.e,YIA.s);
  // Keep the harbour roof vertices in the survey frame. The lobby and
  // podium face different roads and do not share the slab's local axes.
  const base = 16.55;
  addYiaTower(THREE,g,mats,toScene,base);
  addYiaAtrium(THREE,g,mats,toScene);
  addYiaEntrance(THREE,g,mats,toScene,getGroundY);
  for (const [e,s,r] of [[667,2082,.6],[673,2089,.78],[680,2106,.6],[685,2096,.46],[680,2073,.45]]) {
    const [u,v] = toScene(e,s);
    const bottom = getGroundY(u,v)-.35;
    addMesh(g, cyl(THREE,r,r,base-bottom,mats.concreteLite,u,(base+bottom)/2,v));
  }
  // The dark stair core runs down to Station Road, beside the side stairs.
  addMesh(g,extrudeSurveyRing(THREE,toScene,[[690,2092],[695.6,2104.7],[692.6,2108],[683,2098.5]],
    base-4.2,4.2,mats.yiaCharcoal));
  g.userData.anchor = [x,44,z];
  return g;
}

function addYiaWingFacade(THREE, group, mats, toScene, ring, height) {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const [ax, az] = toScene(a[0], a[1]);
    const [bx, bz] = toScene(b[0], b[1]);
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    // The west entrance curves through several short surveyed edges.
    // Continue the window bands above it and keep the doorway clear.
    const west = ring === YIA_WEST_BASE || ring === YIA_WEST_WING_RING;
    if (len < (west ? 1.8 : 3.2)) continue;
    const mx = (ax + bx) / 2;
    const mz = (az + bz) / 2;
    const yaw = Math.atan2(-dz, dx);
    const floors = 2;
    const floorH = height / floors;
    const first = ring === YIA_WEST_BASE && len < 3.2 ? 1 : 0;
    for (let f = first; f < floors; f++) {
      const glass = box(THREE, len - 0.15, floorH * (west ? .79 : .52), 0.08, mats.yiaGlass, mx, (f + .49) * floorH, mz);
      glass.rotation.y = yaw;
      addMesh(group, glass, false);
      const louver = box(THREE, len - 0.2, 0.07, 0.12, mats.yiaLouver, mx, (f + 1) * floorH - 0.12, mz);
      louver.rotation.y = yaw;
      addMesh(group, louver, false);
      if (!west) continue;
      for (let j=1; j<len/1.2; j++) {
        const t = j / Math.ceil(len/1.2);
        const fin = box(THREE,.07,floorH,.19,mats.yiaFin,ax+t*dx,(f+.5)*floorH,az+t*dz);
        fin.rotation.y = yaw;
        addMesh(group,fin,false);
      }
    }
  }
}

// Campus ring 147 wraps the open stairs as well as the built podium.
// End the filled terrace at the top of the YIA flight, beside the two
// parallel uphill routes. The glass cover follows the WMY wall only.
function addWuCourt(THREE, g, mats, toScene, getGroundY) {
  const rim = [[696,2105],[719,2082],[714,2066],[708,2063],[701,2067],
    [704,2070],[688.5,2091],[690,2092]];
  const top = 8.38;
  addMesh(g, extrudeSurveyRing(THREE,toScene,rim,top-4.2,4.1,mats.yiaCharcoal));
  const tiles = canvasTex(THREE, 128, 128, ctx => {
    ctx.fillStyle = '#827f7a';
    ctx.fillRect(0,0,128,128);
    for (let i=0; i<16; i++) {
      ctx.fillStyle = ['#dddcd8','#c5c3bc','#a8a6a2','#cbcac6'][(i+Math.floor(i/4)*3)%4];
      ctx.fillRect(i%4*32,Math.floor(i/4)*32,31,31);
    }
  }, [.38,.38]);
  tiles.rotation = Math.PI/4;
  const deck = extrudeSurveyRing(THREE,toScene,rim,.1,top-.1,mat(THREE,0xffffff,{map:tiles}));
  deck.name = 'yia-wmy-court';
  addMesh(g,deck,false);
  const [fx,fz] = toScene(707.5,2093.5);
  const wall = new THREE.Group();
  wall.position.set(fx,0,fz);
  wall.rotation.y = Math.PI/4;
  g.add(wall);
  panel(THREE,wall,17.9,.62,.22,mats.stonePale,0,top+.23,-.1);
  for (let j=-3; j<=3; j++) {
    panel(THREE,wall,1.56,1.35,.12,mats.archGlass,j*2.36,7.22,.04);
    panel(THREE,wall,1.68,.09,.28,mats.yiaLouver,j*2.36,7.91,.12);
  }
  for (const x of [-6,-2,2,6]) {
    panel(THREE,wall,2.6,.34,1.9,mats.archConcreteLite,x,top+.17,-2.1);
    panel(THREE,wall,2.36,.05,1.66,mats.archGarden,x,top+.35,-2.1);
    addCampusTree(THREE,mats,wall,x,top+.37,-2.1,1.65);
  }

  // Fit the aprons to grade below the existing treads and their landings.
  // The uphill flight begins at the court and finishes beside the north door.
  function apron(a, b, c, d, segments) {
    const geo = new THREE.PlaneGeometry(1,1,segments,4);
    const pos = geo.attributes.position;
    for (let i=0; i<pos.count; i++) {
      const t = pos.getX(i)+.5, u = .5-pos.getY(i);
      const at = k => (c[k]*(1-t)+d[k]*t)*(1-u) + (a[k]*(1-t)+b[k]*t)*u;
      const [x,z] = toScene(at(0),at(1));
      pos.setXYZ(i,x,getGroundY(x,z)+.034,z);
    }
    geo.computeVertexNormals();
    addMesh(g,new THREE.Mesh(geo,mats.paving),false);
  }
  apron([714,2066],[745,2023],[707,2062],[740,2015],36);
  apron([745,2023],[751,2026],[740,2015],[754,2021],6);
  apron([727,2078],[735,2073],[726,2074],[733,2070],6);
  for (const [e,s] of [[700,2061],[710,2051],[717,2043],[725,2030],[733,2020]]) {
    const [x,z] = toScene(e,s);
    addCampusTree(THREE,mats,g,x,getGroundY(x,z),z,1.84);
  }
}

function buildYiaWings(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'yia-wings-and-wu-link';
  addWuCourt(THREE,g,mats,toScene,getGroundY);
  const ring = YIA_WEST_WING_RING;
  const wing = new THREE.Group();
  const bottom = 9.4, top = 13.55;
  wing.position.y = bottom;
  g.add(wing);
  addMesh(wing, extrudeSurveyRing(THREE, toScene, ring, top-bottom, 0, mats.whiteSoft));
  addMesh(g, extrudeSurveyRing(THREE, toScene, ring, .22, top-.02, mats.white), false);
  const cx = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
  const cs = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
  const inset = ring.map(([e,s]) => [cx+(e-cx)*.86, cs+(s-cs)*.86]);
  addMesh(g, extrudeSurveyRing(THREE, toScene, inset, .08, top+.18, mats.archGarden), false);
  addYiaWingFacade(THREE, wing, mats, toScene, ring, top-bottom);

  const base = new THREE.Group();
  base.name = 'yia-west-entrance';
  base.position.y = surveyRingGround(getGroundY, YIA_WEST_BASE, 2).minY - .5;
  const drop = bottom - base.position.y;
  addMesh(base, extrudeSurveyRing(THREE, toScene, YIA_WEST_BASE, drop, 0, mats.whiteSoft));
  addYiaWingFacade(THREE, base, mats, toScene, YIA_WEST_BASE, drop);
  g.add(base);
  return g;
}

// The two doors sit 7.4 m apart vertically. The Station Road portal is
// below the glazed stair slot. The uphill door opens onto the last flight.
function addWuEntrance(THREE, face, mats, w, soffit, street) {
  const level = street ? 0 : 4.07;
  const lintel = level + 2.65;
  const rise = soffit - lintel;
  panel(THREE,face,w-.12,rise,.08,mats.wuGlass,0,lintel+rise/2,.07);
  for (let j=-2; j<=2; j++) {
    panel(THREE,face,.052,rise,.1,mats.archMetal,j*(w-.22)/4,lintel+rise/2,.15,false);
  }
  for (let y=lintel+1.2; y<soffit; y+=1.27) {
    panel(THREE,face,w-.14,.044,.06,mats.yiaLouver,0,y,.12,false);
  }
  panel(THREE,face,2.46,1.74,.07,mats.yiaGlass,0,level+.87,.045,false);
  for (const x of [-1.22,-.62,0,.62,1.22]) {
    panel(THREE,face,.055,1.74,.08,mats.archMetal,x,level+.87,.1,false);
  }
  for (const x of [-1.34,1.34]) {
    panel(THREE,face,.2,1.74,.47,mats.stonePale,x,level+.87,.24);
  }
  panel(THREE,face,2.88,.91,.5,mats.stonePale,0,lintel-.455,.25);
  panel(THREE,face,3.07,.067,1.49,mats.yiaCanopy,0,lintel+.04,.78,false);
  for (const x of [-1.4,1.4]) {
    panel(THREE,face,.05,.07,1.5,mats.silver,x,lintel,.78);
    panel(THREE,face,.043,.043,1.56,mats.silver,x,lintel+.52,.78).rotation.x = .58;
  }
}

// The sloping walk has a series of glazed awnings, not a second building.
// Step them above each landing and stop short of the exposed outer stairs.
function addWuAwnings(THREE, face, mats, w, upper) {
  const n = Math.ceil(w/2.8), span = w/n;
  const drop = (upper ? 1.78 : 1.94)/n;
  const slope = -Math.atan2(drop,span);
  const length = Math.hypot(drop,span);
  for (let j=0; j<n; j++) {
    const x = (j+.5)*span-w/2;
    const y = (upper ? 7.42 : 5.64) - (j+.5)*drop;
    panel(THREE,face,length,.065,1.94,mats.yiaCanopy,x,y,1,false).rotation.z = slope;
    panel(THREE,face,.07,.09,1.97,mats.archMetal,x,y-.065,1);
    panel(THREE,face,length,.085,.08,mats.archMetal,x,y,1.95).rotation.z = slope;
  }
}

// CUHK directory photo 154 shows individual projecting sunshades over
// the lab windows. The short YIA return has continuous horizontal fins.
function addWuWindows(THREE, face, mats, w, base, pitch, ribbon) {
  const width = w - (ribbon ? .46 : 1.06);
  const count = Math.round(width/2.75), step = width/count;
  const rows = ribbon ? 5 : 7;
  const rise = pitch*rows;
  panel(THREE,face,w,.38,.64,mats.white,0,base,.31);
  for (let j=0; j<=count; j++) {
    const x = j*step-width/2;
    panel(THREE,face,ribbon ? .08:.41,rise,ribbon ? .22:.44,mats.white,
      x,base+rise/2,ribbon ? .11:.22);
    if (j<count) {
      panel(THREE,face,.06,rise,.09,mats.archMetal,x+step/2,base+rise/2,.13,false);
    }
  }
  for (let f=0; f<rows; f++) {
    const y = base+(f+.5)*pitch;
    panel(THREE,face,width,pitch*.75,.1,mats.wuGlass,0,y,.06,false);
    panel(THREE,face,width,.095,.21,mats.yiaLouver,0,y-.84,.12);
    panel(THREE,face,width,.055,.16,mats.archMetal,0,y+.19,.13,false);
    if (ribbon) {
      for (const dy of [-.66,-.38,.58,.82]) {
        panel(THREE,face,width,.055,.59,mats.archMetal,0,y+dy,.31,false);
      }
    } else {
      for (let j=0; j<count; j++) {
        const x = (j+.5)*step-width/2;
        panel(THREE,face,step-.43,.078,.76,mats.yiaLouver,x,y+.23,.39);
        panel(THREE,face,step-.44,.065,.32,mats.archMetal,x,y-.6,.2,false);
      }
    }
  }
  if (ribbon) {
    panel(THREE,face,.24,pitch*2,.24,mats.white,0,base+rise+pitch,-.46);
    panel(THREE,face,w,.31,.66,mats.white,0,base+rise,.32);
  }
}

function buildWuHoManYuen(THREE, mats, getGroundY) {
  const cap = 3.34, soffit = WMY.h*SCALE-cap, base = 6.45;
  const pitch = (soffit-base)/7;
  // Two storeys pull back above the five bands of ribbon windows.
  const setback = {
    bottom: base+5*pitch, top: soffit,
    ring: [WMY.roofSurvey[0], [719,2068], ...WMY.roofSurvey.slice(3)],
  };
  const hall = buildHillsideHall(THREE, mats, getGroundY, { ...WMY, baseM: 26.3, setback }, mats.whiteSoft,
    (face,w,h,i) => {
      panel(THREE,face,w,cap,.1,mats.yiaCharcoal,0,h-cap/2,.06);
      for (let j=1; j<12; j++) {
        panel(THREE,face,w,.055,.1,mats.yiaLouver,0,h-cap*j/12,.14,false);
      }
      panel(THREE,face,w,.21,.96,mats.white,0,soffit,.46);
      panel(THREE,face,w,base,.04,mats.wuStone,0,base/2,.021);
      if (i===3 || i===7) {
        addWuEntrance(THREE,face,mats,w,soffit,i===3);
        return;
      }
      if (i===5) {
        panel(THREE,face,w*.65,soffit-base,.1,mats.wuStone,w*.175,(soffit+base)/2,.055);
        for (let j=0; j<7; j++) {
          panel(THREE,face,w*.31,.65,.08,mats.wuGlass,-w*.31,base+(j+.5)*pitch,.065,false);
        }
        return;
      }
      if (i===4) {
        panel(THREE,face,w-1,2.2,.11,mats.yiaFin,0,base-1.1,.09);
        for (let j=0; j<5; j++) {
          panel(THREE,face,w-1,.09,.17,mats.yiaLouver,0,2.64+j*.26,.13,false);
        }
      } else {
        panel(THREE,face,w-.38,base-3.28,.08,mats.archGlass,0,(base+3.28)/2,.07,false);
        if (i>=8) addWuAwnings(THREE,face,mats,w,i===8);
      }
      addWuWindows(THREE,face,mats,w,base,pitch,i<2);
    });

  // Low banks of plant parallel to the road edge in Lands Department imagery.
  for (const [e,s] of [[732.3,2063],[739,2056],[745.7,2049],[752.4,2042]]) {
    const rack = roofFrame(THREE,hall,WMY,e,s,4);
    panel(THREE,rack,4.75,.16,3.65,mats.yiaLouver,0,.08,0);
    for (const x of [-1,1]) {
      panel(THREE,rack,1.68,.22,2.85,mats.archConcreteLite,x,.27,0);
      for (const z of [-.66,.66]) addMesh(rack,cyl(THREE,.54,.54,.06,mats.yiaCharcoal,x,.41,z,10));
    }
  }
  return hall;
}

// Station Road slopes down from survey corner 4 to 5. Distances along
// this face are in survey metres, with positive local z pointing
// out towards the road. The steps and glass doors share a landing level.
function addArchitectureDoors(THREE, face, mats, span, base) {
  const at = metres => metres*SCALE - span/2;
  const entry = at(43), upper = at(31);
  const sill = 7.42 - 6.16;
  // Brick forecourt along the inside of the public footway. Follow the
  // two pavement grades without draping the stair treads down the hill.
  const brick = mat(THREE,0xb36e52);
  for (const [a,b,from,to] of [[0,29,8.96,7.51],[29,49,7.51,6.33]]) {
    const tilt = Math.atan2(to-from,(b-a)*SCALE);
    const slab = panel(THREE,face,Math.hypot((b-a)*SCALE,to-from),1.5,1.55,brick,
      at((a+b)/2)+.75*Math.sin(tilt), (from+to)/2-6.16-.75*Math.cos(tilt),.79,false);
    slab.rotation.z = tilt;
    slab.userData.walkDeck = 'terrace';
  }
  function doors(x, z, width) {
    panel(THREE,face,width,2.26,.09,mats.wuGlass,x,sill+1.13,z+.05);
    for (const j of [-2,-1,0,1,2]) {
      panel(THREE,face,.058,2.26,.085,mats.archMetal,x+j*width/4,sill+1.13,z+.12);
    }
    for (const dy of [.06,1.74,2.26]) {
      panel(THREE,face,width,.074,.1,mats.archMetal,x,sill+dy,z+.13);
    }
    for (const dx of [-.09,.09]) {
      panel(THREE,face,.034,.47,.065,mats.silver,x+dx,sill+.82,z+.19);
    }
  }
  // The southwest studio cantilevers over a broad flight. Set the doors
  // back against the wall, leaving the front corner open around the pier.
  const back = -5.8*SCALE;
  doors(entry,back,3.1);
  for (const dx of [-2.17,2.17]) {
    panel(THREE,face,.48,base,.6,mats.archConcrete,entry+dx,base/2,back+.25);
  }
  addMesh(face,cyl(THREE,.32,.32,base+1,mats.archConcrete,at(47.9),base/2-.5,-.6));
  for (let i=0; i<8; i++) {
    const y = sill-(7-i)*.095;
    panel(THREE,face,4.52,y+1.2,.272,mats.yiaLouver,entry,(y-1.2)/2,.55-i*.27,false)
      .userData.walkDeck = 'steps';
  }
  panel(THREE,face,4.52,sill+1.2,1.77,mats.stone,entry,(sill-1.2)/2,-2.35,false)
    .userData.walkDeck = 'steps';
  for (const dx of [-1.5,0,1.5]) {
    panel(THREE,face,.29,.037,.27,mats.porticoGlow,entry+dx,base-.04,-1.22,false);
  }

  // Uphill, a second set of doors opens directly onto the footway.
  const end = at(37);
  panel(THREE,face,37*SCALE,2.37,.08,mats.yiaFin,at(18.5),1.26,.05);
  panel(THREE,face,37*SCALE,.48,.08,mats.archGlass,at(18.5),2.8,.05,false);
  panel(THREE,face,37*SCALE,.1,.22,mats.archMetal,at(18.5),3.1,.1);
  doors(upper,.1,2.68);
  panel(THREE,face,.32,base,.29,mats.archConcrete,end-.16,base/2,.16);
  panel(THREE,face,2.96,.14,.72,mats.archConcrete,upper,sill+2.39,.35);
  panel(THREE,face,2.96,sill+.2,1.06,mats.stonePale,upper,(sill-.2)/2,.54,false)
    .userData.walkDeck = 'terrace';
}

// Four bands of wraparound glazing with white spandrels, and the open
// stair beside the southwest corner in CUHK directory photograph 155.
function addArchitectureStudios(THREE, face, mats, span, base, h, front) {
  const pitch = (h-base-.21)/4;
  const width = span-.34, bays = Math.ceil(width/1.45);
  for (let f=0; f<4; f++) {
    const y = base + pitch*f;
    panel(THREE,face,width,pitch-.62,.12,mats.wuGlass,0,y+pitch/2+.22,.08);
    panel(THREE,face,span,.6,.51,mats.white,0,y+.21,.24);
    panel(THREE,face,width,.081,.33,mats.archMetal,0,y+pitch-.55,.17);
    for (let j=1; j<bays; j++) {
      panel(THREE,face,.048,pitch-.63,.09,mats.archMetal,
        width*(j/bays-.5),y+pitch/2+.22,.18,false);
    }
  }
  if (!front) return;
  const x = 35*SCALE-span/2;
  panel(THREE,face,2.46,h-base,.16,mats.yiaFin,x,(h+base)/2,.46);
  for (const dx of [-1.28,1.28]) {
    panel(THREE,face,.22,h-base,.84,mats.archConcrete,x+dx,(h+base)/2,.4);
  }
  for (let j=0; j<8; j++) {
    const y = base+(j+.5)*pitch/2;
    for (const dy of [0,.52]) {
      panel(THREE,face,2.67,dy ? .065 : .16,.24,dy ? mats.yiaCharcoal : mats.white,
        x,y+dy,.68).rotation.z = (j%2 ? -1 : 1)*.49;
    }
  }
  // Slatted concrete brow above the sunlit outer corner.
  panel(THREE,face,span,.24,.3,mats.archConcrete,0,h-.12,1.05);
  for (let i=0; i<=28; i++) {
    panel(THREE,face,.095,.18,1.12,mats.archConcrete,(span-.12)*(i/28-.5),h-.12,.55);
  }
}

// The railway elevation has a deep white end frame and two tiers of
// closely spaced fins above a recessed dark base (CUHK CDO, AITB).
function addArchitectureRail(THREE, face, mats, span, h, end) {
  const base = 5.75, rise = h-base;
  const width = end ? span-.54 : span*.66;
  const x = end ? 0 : span*.148;
  panel(THREE,face,span,.43,.69,mats.white,0,base,.33);
  panel(THREE,face,span,.43,.69,mats.white,0,h-.24,.33);
  panel(THREE,face,width,rise-.84,.1,mats.wuGlass,x,base+rise/2,.07);
  const split = base+rise*.35;
  panel(THREE,face,width,.16,.74,mats.white,x,split,.36);
  const bays = end ? 7 : 32;
  const y = end ? split : base+.2;
  for (let i=0; i<=bays; i++) {
    panel(THREE,face,.15,h-y-.4,.64,mats.white,x+width*(i/bays-.5),(y+h-.4)/2,.32);
  }
  if (end) {
    for (const dx of [-1,1]) {
      panel(THREE,face,.3,rise,.72,mats.white,dx*(span/2-.15),base+rise/2,.35);
    }
    panel(THREE,face,width,.63,.08,mats.atriumGlass,0,base+.51,.66,false);
  } else {
    panel(THREE,face,span,.7,.065,mats.atriumGlass,0,h+.35,-.15,false);
    panel(THREE,face,span,.06,.1,mats.archMetal,0,h+.72,-.15);
    panel(THREE,face,span-4,5.7,.16,mats.yiaCharcoal,0,1.22,-1.37);
    for (let j=-3; j<=3; j++) {
      panel(THREE,face,.74,base+2.2,1.16,mats.archConcrete,j*4.81,base/2-1.1,-1.26);
    }
  }
}

function buildArchitectureBuilding(THREE, mats, toScene, getGroundY) {
  const base = 4.22;
  const site = { ...ARCH_SCHOOL, baseM: 23.2, footingSurvey: ARCHITECTURE_BASE,
    setback: { bottom: 0, top: base, ring: ARCHITECTURE_BASE } };
  const g = buildHillsideHall(THREE, { ...mats, roof: mats.archConcreteLite, coping: mats.archMetal },
    getGroundY, site, mats.archConcrete, (face,span,h,i) => {
      if (i===4) addArchitectureDoors(THREE,face,mats,span,base);
      if ([1,3,4,5].includes(i)) addArchitectureStudios(THREE,face,mats,span,base,h,i===4);
      if (i===9 || i===10) addArchitectureRail(THREE,face,mats,span,h,i===9);
      if (i===7) {
        for (let j=0; j<4; j++) {
          panel(THREE,face,span-.4,.86,.12,mats.yiaCharcoal,0,base+1.1+j*2.37,.08);
          panel(THREE,face,span,.18,.55,mats.white,0,base+.6+j*2.37,.26);
        }
      }
    });

  // Screen the railway-side plinth without planting on the rail bed.
  for (const [e,s] of [[743,2127],[749,2122],[756,2115],[761,2111],[768,2104],[774,2098]]) {
    const [x,z] = toScene(e,s);
    addCampusTree(THREE,mats,g,x-g.position.x,getGroundY(x,z)-g.position.y,z-g.position.z,1.83);
  }
  const deck = roofFrame(THREE, g, site, ...site.core, 10);
  // Lands Department imagery shows a long central rooflight, with
  // separate planting to the southeast and rectangular bays to the NW.
  for (const [x0,x1,z0,z1] of [[-18.65,-7,1.34,6.58],[-6.6,5.1,1.34,6.58],[5.5,14.98,1.34,6.58]]) {
    const w = x1-x0, d = z1-z0;
    const x = (x0+x1)/2, z = (z0+z1)/2;
    panel(THREE,deck,w,.16,d,mats.archWhite,x,.08,z);
    panel(THREE,deck,w-.27,.08,d-.27,mats.archGarden,x,.2,z);
  }
  for (let j=0; j<7; j++) {
    const x = -8.57+j*3.69;
    panel(THREE,deck,3.44,.19,3.66,mats.archWhite,x,.1,-5.73);
    panel(THREE,deck,3.15,.09,3.34,mats.archConcreteLite,x,.21,-5.73);
  }
  panel(THREE,deck,25.4,.45,4.05,mats.archWhite,-1.55,.23,-1.03);
  panel(THREE,deck,25,.08,3.8,mats.wuGlass,-1.55,.49,-1.03);
  for (const side of [-1,1]) {
    const z = -1.03+side*.95;
    panel(THREE,deck,25.06,.08,1.94,mats.atriumGlass,-1.55,.76,z,false).rotation.x = side*.2;
    for (let j=-10; j<=10; j++) {
      panel(THREE,deck,.087,.09,1.97,mats.archMetal,j*1.25-1.55,.82,z).rotation.x = side*.2;
    }
  }
  panel(THREE,deck,25.2,.1,.13,mats.white,-1.55,1.04,-1.03);
  panel(THREE,deck,1.28,1.6,7.52,mats.yiaCharcoal,11.93,.8,.22);
  for (let j=-6; j<=6; j++) {
    panel(THREE,deck,.12,1.53,.061,mats.archMetal,11.27,.77,.22+j*.58);
  }
  const [ax, az] = toScene(...site.core);
  g.userData.anchor = [ax, g.position.y + site.h * SCALE + 4, az];
  return g;
}

function addBlueRail(THREE, group, mats, x0, z0, x1, z1, y) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  const rail = box(THREE, 0.06, 0.06, len, mats.blueRail, (x0 + x1) / 2, y + 0.92, (z0 + z1) / 2);
  rail.rotation.y = yaw;
  addMesh(group, rail, false);
  const mid = box(THREE, 0.04, 0.04, len, mats.blueRail, (x0 + x1) / 2, y + 0.5, (z0 + z1) / 2);
  mid.rotation.y = yaw;
  addMesh(group, mid, false);
  const posts = Math.max(2, Math.round(len / 0.85));
  for (let i = 0; i <= posts; i++) {
    const t = i / posts;
    addMesh(group, box(THREE, 0.05, 0.95, 0.05, mats.blueRail, x0 + dx * t, y + 0.48, z0 + dz * t), false);
  }
}

function buildChapel(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'chung-chi-chapel';
  const eastRing = [[277.8, 2120.0], [278.8, 2126.2], [277.9, 2134.5], [275.3, 2140.7]];
  const ring = [...eastRing, [241.3, 2115.6], [238.7, 2136.5]];
  const eastPad = footprintGround(toScene, getGroundY, eastRing);
  let minY = Infinity;
  for (const [e, s] of ring) {
    const [px, pz] = toScene(e, s);
    minY = Math.min(minY, getGroundY(px, pz));
  }
  const y = eastPad.y;
  const skirtBot = (Number.isFinite(minY) ? minY - y : 0) - 2.2;
  const [x, z] = toScene(CHAPEL.e, CHAPEL.s);
  g.position.set(x, y, z);
  g.rotation.y = THREE.MathUtils.degToRad(CHAPEL.angle);

  // Photo: hillside chapel with two lower floors, rubble-stone front, glass wall,
  // breeze-block side screens, folded white roof and a slim spire.
  const plinthH = 0.22 - skirtBot;
  addMesh(g, box(THREE, 14.6, plinthH, 19.6, mats.paving, 0, 0.22 - plinthH / 2, 1.8), false);
  addMesh(g, box(THREE, 11.6, 2.55, 20.8, mats.cream, 0, 1.38, 0));
  addMesh(g, box(THREE, 11.8, 2.55, 20.4, mats.whiteSoft, 0, 4.05, 0));
  for (const pz of [-8.4, -4.2, 0, 4.2, 8.4]) {
    addMesh(g, cyl(THREE, 0.26, 0.28, 2.5, mats.white, 5.4, 1.35, pz, 12));
    addMesh(g, cyl(THREE, 0.26, 0.28, 2.5, mats.white, -5.4, 1.35, pz, 12));
    addMesh(g, box(THREE, 0.9, 1.15, 0.08, mats.glassClear, 5.55, 1.4, pz, false), false);
  }
  addMesh(g, box(THREE, 12.0, 0.2, 21.0, mats.white, 0, 2.72, 0), false);
  addMesh(g, box(THREE, 12.8, 0.18, 21.6, mats.white, 0.15, 5.4, 0), false);
  addBlueRail(THREE, g, mats, 6.2, -10.5, 6.2, 10.5, 2.72);
  addBlueRail(THREE, g, mats, -6.1, -10.5, -6.1, 10.5, 2.72);
  addBlueRail(THREE, g, mats, 6.25, -10.5, 6.25, 10.5, 5.4);
  addBlueRail(THREE, g, mats, -6.15, -10.5, -6.15, 10.5, 5.4);

  const stair = new THREE.Group();
  stair.position.set(5.6, 0, 8.8);
  for (let i = 0; i < 14; i++) {
    addMesh(stair, box(THREE, 1.55, 0.16, 0.42, mats.concreteLite, 0, 0.18 + i * 0.28, 1.9 - i * 0.36), false);
  }
  addBlueRail(THREE, stair, mats, 0.82, 2.1, 0.82, -2.6, 0.2);
  addBlueRail(THREE, stair, mats, -0.82, 2.1, -0.82, -2.6, 0.2);
  g.add(stair);

  addMesh(g, box(THREE, 8.8, 7.6, 0.48, mats.stone, 0, 9.4, 10.1));
  addMesh(g, box(THREE, 2.7, 6.7, 0.16, mats.glassClear, 0, 9.5, 10.38), false);
  addMesh(g, box(THREE, 0.18, 6.5, 0.2, mats.white, 0, 9.55, 10.5), false);
  for (let i = 0; i < 5; i++) {
    addMesh(g, box(THREE, 2.55, 0.08, 0.12, mats.white, 0, 6.6 + i * 1.25, 10.5), false);
  }
  addMesh(g, box(THREE, 3.1, 0.18, 1.4, mats.white, 0, 6.05, 10.7), false);

  addMesh(g, box(THREE, 10.8, 6.8, 19.8, mats.cream, 0, 8.95, -0.2));
  for (const side of [-1, 1]) {
    addMesh(g, plane(THREE, 18.6, 3.6, mats.lattice, side * 5.52, 7.5, 0, 0, side > 0 ? Math.PI / 2 : -Math.PI / 2), false);
    addMesh(g, box(THREE, 0.08, 1.4, 18.6, mats.glassClear, side * 5.48, 10.6, 0), false);
    for (let i = 0; i < 12; i++) {
      addMesh(g, box(THREE, 0.1, 1.4, 0.12, mats.white, side * 5.54, 10.6, -8.5 + i * 1.55), false);
    }
    addMesh(g, plane(THREE, 6.4, 2.4, mats.lattice, side * 5.7, 4.15, 7.4, 0, side > 0 ? Math.PI / 2 : -Math.PI / 2), false);
  }

  const roof = new THREE.Group();
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-7.4, 0);
  roofShape.lineTo(-2.2, 1.55);
  roofShape.lineTo(0, 2.55);
  roofShape.lineTo(2.2, 1.55);
  roofShape.lineTo(7.4, 0);
  roofShape.lineTo(7.4, -0.24);
  roofShape.lineTo(0, 2.22);
  roofShape.lineTo(-7.4, -0.24);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 22.8, bevelEnabled: false });
  roofGeo.translate(0, 0, -11.4);
  const roofMesh = new THREE.Mesh(roofGeo, mats.roofWhite);
  roofMesh.position.set(0, 12.2, 0);
  addMesh(roof, roofMesh);
  g.add(roof);

  addMesh(g, cyl(THREE, 0.09, 0.14, 5.4, mats.white, 0, 17.05, 8.1, 8));
  addMesh(g, cyl(THREE, 0.025, 0.09, 1.25, mats.white, 0, 20.25, 8.1, 8), false);

  g.userData.anchor = [x, y + 19.2, z];
  return g;
}

function hexRoofGeometry(THREE, radius, rise, kick) {
  const positions = [];
  const indices = [];
  const rings = 7;
  const sides = 6;
  for (let r = 0; r <= rings; r++) {
    const t = r / rings;
    const rad = radius * t;
    const y = rise * (1 - t) + kick * Math.pow(t, 3.2);
    for (let s = 0; s <= sides; s++) {
      const a = (s / sides) * Math.PI * 2 - Math.PI / 6;
      const corner = s % 1 === 0;
      const rr = rad * (1 + 0.04 * t);
      positions.push(Math.cos(a) * rr, y + (corner ? kick * 0.15 * t : 0), Math.sin(a) * rr);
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

function buildPavilion(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'lions-pavilion';
  placeSurvey(g, toScene, getGroundY, PAVILION.e, PAVILION.s, 0.04);

  addMesh(g, cyl(THREE, 3.15, 3.25, 0.28, mats.stonePale, 0.4, 0.12, 0.8, 6));
  addMesh(g, cyl(THREE, 2.55, 2.55, 0.12, mats.paving, 0, 0.3, 0, 6), false);
  addMesh(g, box(THREE, 3.4, 0.22, 2.2, mats.stonePale, 1.6, 0.18, 1.5), false);

  const colR = 1.72;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    addMesh(g, cyl(THREE, 0.13, 0.15, 2.15, mats.vermilion, Math.cos(a) * colR, 1.38, Math.sin(a) * colR, 12));
  }
  addMesh(g, cyl(THREE, 2.05, 2.12, 0.16, mats.vermilion, 0, 2.5, 0, 6));
  const eave = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.62, 0.16, 6), mats.tile);
  eave.position.y = 2.68;
  eave.rotation.y = Math.PI / 6;
  addMesh(g, eave, false);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.72, 1.72, 6), mats.tile);
  roof.position.y = 3.42;
  roof.rotation.y = Math.PI / 6;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);
  const under = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.5, 6), mats.vermilion);
  under.position.y = 3.28;
  under.rotation.y = Math.PI / 6;
  addMesh(g, under, false);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const tip = box(THREE, 0.22, 0.12, 0.72, mats.tile, Math.cos(a) * 2.55, 2.78, Math.sin(a) * 2.55);
    tip.rotation.y = -a + Math.PI / 2;
    tip.rotation.x = -0.55;
    addMesh(g, tip, false);
  }
  addMesh(g, cyl(THREE, 0.08, 0.12, 0.48, mats.tileDeep, 0, 4.42, 0, 8));
  addMesh(g, cyl(THREE, 0.18, 0.18, 0.12, mats.vermilion, 0, 4.7, 0, 8), false);

  const [x, z] = toScene(PAVILION.e, PAVILION.s);
  g.userData.anchor = [x, g.position.y + 6.2, z];
  return g;
}

function addStoneRail(THREE, group, mats, x0, z0, x1, z1, y, width) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  for (const side of [-1, 1]) {
    const ox = Math.cos(yaw) * side * width;
    const oz = -Math.sin(yaw) * side * width;
    const rail = box(THREE, 0.1, 0.1, len, mats.stonePale, (x0 + x1) / 2 + ox, y + 0.78, (z0 + z1) / 2 + oz);
    rail.rotation.y = yaw;
    addMesh(group, rail, false);
    const posts = Math.max(2, Math.round(len / 1.15));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      addMesh(
        group,
        box(THREE, 0.14, 0.82, 0.14, mats.stonePale, x0 + dx * t + ox, y + 0.42, z0 + dz * t + oz),
        false
      );
    }
  }
}

function buildArchBridge(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'arched-bridge';
  const [e0, s0] = ARCH[0];
  const [e1, s1] = ARCH[1];
  const [x0, z0] = toScene(e0, s0);
  const [x1, z1] = toScene(e1, s1);
  const y0 = getGroundY(x0, z0);
  const y1 = getGroundY(x1, z1);
  const base = Math.max(y0, y1, 0.18);
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  const segs = 22;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const tm = (t0 + t1) / 2;
    const rise = 1.35 * Math.sin(Math.PI * tm);
    const slab = box(THREE, 2.15, 0.16, len / segs + 0.04, mats.stonePale, 0, 0, 0);
    slab.position.set(x0 + dx * tm, base + 0.55 + rise, z0 + dz * tm);
    slab.rotation.y = yaw;
    addMesh(g, slab);
    const soffit = box(THREE, 1.95, 0.2, len / segs + 0.02, mats.stonePale, 0, 0, 0);
    soffit.position.set(x0 + dx * tm, base + 0.22 + rise * 0.28, z0 + dz * tm);
    soffit.rotation.y = yaw;
    addMesh(g, soffit, false);
  }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(len * 0.46, 0.2, 10, 24, Math.PI), mats.stonePale);
  arch.position.set((x0 + x1) / 2, base + 0.12, (z0 + z1) / 2);
  arch.rotation.y = yaw + Math.PI / 2;
  arch.rotation.z = Math.PI;
  addMesh(g, arch);
  addStoneRail(THREE, g, mats, x0, z0, x1, z1, base + 1.15, 1.02);
  g.userData.anchor = [(x0 + x1) / 2, base + 3.4, (z0 + z1) / 2];
  return g;
}

function buildCrookedBridge(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'crooked-bridge';
  let maxY = 0;
  for (let i = 0; i < CROOKED.length - 1; i++) {
    const [x0, z0] = toScene(CROOKED[i][0], CROOKED[i][1]);
    const [x1, z1] = toScene(CROOKED[i + 1][0], CROOKED[i + 1][1]);
    const y = Math.max(getGroundY(x0, z0), getGroundY(x1, z1), 0.22) + 0.58;
    maxY = Math.max(maxY, y);
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    const deck = box(THREE, 1.85, 0.14, len, mats.stonePale, (x0 + x1) / 2, y, (z0 + z1) / 2);
    deck.rotation.y = yaw;
    addMesh(g, deck);
    const wall = box(THREE, 2.0, 0.26, len, mats.stoneDark, (x0 + x1) / 2, y - 0.16, (z0 + z1) / 2);
    wall.rotation.y = yaw;
    addMesh(g, wall, false);
    addStoneRail(THREE, g, mats, x0, z0, x1, z1, y, 0.88);
    if (i > 0) {
      addMesh(g, box(THREE, 2.7, 0.14, 2.7, mats.stonePale, x0, y, z0));
      addMesh(g, cyl(THREE, 0.26, 0.3, 0.62, mats.stoneDark, x0, y - 0.38, z0, 8));
    }
  }
  const mid = CROOKED[1];
  const [mx, mz] = toScene(mid[0], mid[1]);
  g.userData.anchor = [mx, maxY + 2.4, mz];
  return g;
}

function buildLakeEdge(THREE, mats, toScene, getGroundY, lake) {
  const g = new THREE.Group();
  g.name = 'lake-ad-excellentiam-edge';
  const ring = lake && lake.length >= 3 ? lake : LAKE_RING;
  let waterY = -0.2;
  let cx = 0;
  let cz = 0;
  for (const [e, s] of ring) {
    const [x, z] = toScene(e, s);
    waterY = Math.max(waterY, getGroundY(x, z));
    cx += x;
    cz += z;
  }
  waterY = Math.max(0.16, waterY + 0.2);
  cx /= ring.length;
  cz /= ring.length;

  const shape = new THREE.Shape();
  ring.forEach((p, i) => {
    const [x, z] = toScene(p[0], p[1]);
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  const water = new THREE.Mesh(new THREE.ShapeGeometry(shape), mats.water);
  water.rotateX(-Math.PI / 2);
  water.position.y = waterY + 0.12;
  water.receiveShadow = true;
  water.userData.noCast = true;
  g.add(water);

  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const [x0, z0] = toScene(a[0], a[1]);
    const [x1, z1] = toScene(b[0], b[1]);
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) continue;
    const yaw = Math.atan2(dx, dz);
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    const ground = Math.max(getGroundY(mx, mz), waterY);
    const wall = box(THREE, 0.42, 0.55, len + 0.05, mats.stoneDark, mx, waterY + 0.12, mz);
    wall.rotation.y = yaw;
    addMesh(g, wall, false);
    const coping = box(THREE, 0.62, 0.12, len + 0.06, mats.stonePale, mx, Math.max(ground, waterY) + 0.28, mz);
    coping.rotation.y = yaw;
    addMesh(g, coping, false);
    const walk = box(THREE, 1.2, 0.06, len + 0.03, mats.paving, mx, Math.max(ground, waterY) + 0.36, mz);
    walk.rotation.y = yaw;
    addMesh(g, walk, false);
  }
  g.userData.anchor = [cx, waterY + 4.5, cz];
  g.userData.waterY = waterY;
  return g;
}

function addWillow(THREE, mats, group, x, y, z, scale = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, y, z);
  tree.scale.setScalar(scale);
  addMesh(tree, cyl(THREE, 0.11, 0.2, 1.85, mats.trunk, 0, 0.92, 0, 7));
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.35, 8, 6), mats.willowLite);
  crown.position.y = 2.45;
  crown.scale.set(1.35, 0.55, 1.35);
  addMesh(tree, crown);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const hang = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 5), i % 2 ? mats.willow : mats.willowLite);
    hang.position.set(Math.cos(a) * 1.15, 1.25, Math.sin(a) * 1.15);
    hang.scale.set(0.55, 2.4, 0.55);
    addMesh(tree, hang, false);
  }
  group.add(tree);
}

function addCypress(THREE, mats, group, x, y, z, scale = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, y, z);
  tree.scale.setScalar(scale);
  addMesh(tree, cyl(THREE, 0.1, 0.18, 2.6, mats.trunk, 0, 1.3, 0, 7));
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.72 - i * 0.07, 7, 6),
      i % 2 ? mats.cypress : mats.cypressDeep
    );
    puff.position.y = 1.85 + i * 0.62;
    puff.scale.set(1.05, 0.85, 1.05);
    addMesh(tree, puff);
  }
  group.add(tree);
}

function buildLakesideTrees(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'lakeside-willows';
  const willows = [
    [448, 2148, 1.05], [470, 2102, 0.95], [520, 2098, 1.1], [568, 2110, 1.0],
    [590, 2148, 0.92], [588, 2208, 1.08], [554, 2197, 1.12], [442, 2134, 0.88],
    [530, 2144, 0.86], [455, 2168, 1.0], [478, 2118, 0.9], [545, 2106, 1.02],
  ];
  const cypress = [
    [572, 2250, 1.05], [544, 2167, 0.95], [512, 2092, 1.1], [584, 2128, 0.98],
    [460, 2178, 0.92], [553, 2181, 1.0], [598, 2188, 1.08], [488, 2108, 0.9],
  ];
  for (const [e, s, sc] of willows) {
    const [x, z] = toScene(e, s);
    addWillow(THREE, mats, g, x, getGroundY(x, z), z, sc);
  }
  for (const [e, s, sc] of cypress) {
    const [x, z] = toScene(e, s);
    addCypress(THREE, mats, g, x, getGroundY(x, z), z, sc);
  }
  return g;
}

function ringCentroid(ring) {
  return [
    ring.reduce((s, p) => s + p[0], 0) / ring.length,
    ring.reduce((s, p) => s + p[1], 0) / ring.length,
  ];
}

function addFloodlight(THREE, mats, group, x, z, height = 13.8) {
  addMesh(group, cyl(THREE, 0.14, 0.26, height, mats.metal, x, height / 2, z, 10));
  addMesh(group, box(THREE, 2.05, 0.18, 0.86, mats.metal, x, height + 0.1, z), false);
  for (const ox of [-0.62, 0, 0.62]) {
    addMesh(group, box(THREE, 0.52, 0.38, 0.28, mats.lamp, x + ox, height + 0.22, z + 0.28), false);
  }
}

function cArchCurvePoints(THREE, radiusScale = 1, yLift = 0, zShift = 0) {
  const pts = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    // Sweep from the rear foot, over the crown, to the cantilevered lip facing the track (+Z).
    const a = Math.PI * (0.92 - t * 0.72);
    pts.push(new THREE.Vector3(
      0,
      1.55 + yLift + Math.sin(a) * 5.15 * radiusScale,
      -0.35 + zShift + Math.cos(a) * 5.55 * radiusScale,
    ));
  }
  return pts;
}

function makeCArch(THREE, material, x, y, z, radius = 0.62) {
  const curve = new THREE.CatmullRomCurve3(cArchCurvePoints(THREE));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 56, radius, 12, false), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addCurvedCanopy(THREE, stand, mats, width) {
  const outer = cArchCurvePoints(THREE, 1.02, 0.28, 0);
  const inner = cArchCurvePoints(THREE, 0.9, -0.22, 0.08);
  for (let i = 0; i < outer.length - 1; i++) {
    const a = outer[i];
    const b = outer[i + 1];
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const len = Math.hypot(dy, dz) + 0.05;
    const roof = box(THREE, width, 0.22, len, mats.canopyBronze, 0, (a.y + b.y) / 2, (a.z + b.z) / 2);
    roof.rotation.x = -Math.atan2(dy, dz);
    addMesh(stand, roof, true);
    const ia = inner[i];
    const ib = inner[i + 1];
    const idy = ib.y - ia.y;
    const idz = ib.z - ia.z;
    const ilen = Math.hypot(idy, idz) + 0.04;
    const under = box(THREE, width - 0.7, 0.1, ilen, mats.canopyWhite, 0, (ia.y + ib.y) / 2, (ia.z + ib.z) / 2);
    under.rotation.x = -Math.atan2(idy, idz);
    addMesh(stand, under, false);
  }
}

function addPitchMarkings(THREE, mats, group) {
  const y = 0.205;
  const line = (w, d, x, z) => addMesh(group, box(THREE, w, 0.025, d, mats.line, x, y, z), false);
  // Football / rugby pitch on the green infield.
  line(46.4, 0.12, 0, -10.4);
  line(46.4, 0.12, 0, 10.4);
  line(0.12, 20.8, -23.2, 0);
  line(0.12, 20.8, 23.2, 0);
  line(0.12, 20.8, 0, 0);
  const circle = new THREE.Mesh(new THREE.RingGeometry(3.15, 3.32, 36), mats.line);
  circle.rotateX(-Math.PI / 2);
  circle.position.set(0, y + 0.01, 0);
  group.add(circle);
  addMesh(group, cyl(THREE, 0.16, 0.16, 0.03, mats.line, 0, y, 0, 12), false);
  // Penalty boxes and six-yard boxes.
  line(0.12, 12.4, -16.4, 0);
  line(6.8, 0.12, -19.8, -6.2);
  line(6.8, 0.12, -19.8, 6.2);
  line(0.12, 12.4, 16.4, 0);
  line(6.8, 0.12, 19.8, -6.2);
  line(6.8, 0.12, 19.8, 6.2);
  line(0.12, 6.4, -20.4, 0);
  line(2.8, 0.12, -21.8, -3.2);
  line(2.8, 0.12, -21.8, 3.2);
  line(0.12, 6.4, 20.4, 0);
  line(2.8, 0.12, 21.8, -3.2);
  line(2.8, 0.12, 21.8, 3.2);
  // Rugby goal posts at each end.
  for (const gx of [-23.05, 23.05]) {
    addMesh(group, cyl(THREE, 0.06, 0.07, 3.4, mats.white, gx, 1.75, -1.55, 8), false);
    addMesh(group, cyl(THREE, 0.06, 0.07, 3.4, mats.white, gx, 1.75, 1.55, 8), false);
    addMesh(group, box(THREE, 0.07, 0.07, 3.2, mats.white, gx, 1.55, 0), false);
  }
}

function makeChongSign(THREE) {
  const make = (glyph) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#6e2430';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#e6c36a';
    ctx.font = 'bold 92px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, 128, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62 });
  };
  return { 崇: make('崇'), 基: make('基') };
}

function addCourt(THREE, mats, group, x, z, w, d) {
  addMesh(group, box(THREE, w, 0.06, d, mats.courtRed, x, 0.08, z), false);
  addMesh(group, box(THREE, w * 0.42, 0.04, d * 0.38, mats.courtGreen, x, 0.12, z), false);
  addMesh(group, box(THREE, w - 0.3, 0.02, 0.06, mats.line, x, 0.14, z - d / 2 + 0.2), false);
  addMesh(group, box(THREE, w - 0.3, 0.02, 0.06, mats.line, x, 0.14, z + d / 2 - 0.2), false);
  addMesh(group, box(THREE, 0.06, 0.02, d - 0.3, mats.line, x - w / 2 + 0.2, 0.14, z), false);
  addMesh(group, box(THREE, 0.06, 0.02, d - 0.3, mats.line, x + w / 2 - 0.2, 0.14, z), false);
  addMesh(group, cyl(THREE, 0.06, 0.06, 2.4, mats.metal, x, 1.3, z - d / 2 + 0.35, 8), false);
  addMesh(group, cyl(THREE, 0.06, 0.06, 2.4, mats.metal, x, 1.3, z + d / 2 - 0.35, 8), false);
}

function addHoop(THREE, mats, group, x, z, facing) {
  addMesh(group, cyl(THREE, 0.07, 0.08, 2.7, mats.courtBlue, x, 1.4, z, 8), false);
  addMesh(group, box(THREE, 1.15, 0.78, 0.06, mats.white, x, 2.55, z + facing * 0.18), false);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 14), mats.courtBlue);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(x, 2.28, z + facing * 0.38);
  group.add(rim);
}

function buildLingnanFields(THREE, mats, group, toScene, x, z, drop) {
  const local = (ring) => ring.map(([e, s]) => {
    const [u, v] = toScene(e, s);
    return [u - x, v - z];
  });
  const deck = local(TRACK_RING);
  const foundation = extrudeLocalRing(THREE, deck, drop, -drop, mats.concrete);
  foundation.name = 'lingnan-base';
  group.add(foundation);
  group.add(extrudeLocalRing(THREE, deck, 0.05, 0, mats.paving));

  // Follow the mapped perimeter without widening the bends into the lake path.
  deck.forEach(([ax, az], i) => {
    const [bx, bz] = deck[(i + 1) % deck.length];
    const strip = box(THREE, Math.hypot(bx - ax, bz - az) + 0.13, 0.03, 0.88,
      mats.track, (ax + bx) / 2, 0.066, (az + bz) / 2);
    strip.rotation.y = Math.atan2(az - bz, bx - ax);
    addMesh(group, strip, false);
  });

  // Keep the small deviations from a rectangle in the playing surfaces.
  // Align the painted lines to the long axis of each individual pitch.
  for (const [i, ring] of LINGNAN_FIELDS.entries()) {
    const football = i < 2;
    const corners = local(ring);
    const surface = extrudeLocalRing(THREE, corners, 0.05, 0.05, football ? mats.grass : mats.courtRed);
    surface.name = 'lingnan-surface-' + i;
    group.add(surface);
    const markings = new THREE.Group();
    markings.position.set(corners.reduce((sum, p) => sum + p[0], 0) / 4, 0.11,
      corners.reduce((sum, p) => sum + p[1], 0) / 4);
    const [[ax, az], [bx, bz]] = corners;
    markings.rotation.y = Math.atan2(az - bz, bx - ax);
    group.add(markings);
    const line = (w, d, cx, cz) => addMesh(markings,
      box(THREE, w, 0.015, d, mats.line, cx, 0.016, cz), false);
    const halfX = (football ? 39 : 7.5) * SCALE;
    const halfZ = (football ? 22 : 14) * SCALE;
    const circle = (football ? 6 : 1.8) * SCALE;
    const centre = new THREE.Mesh(new THREE.RingGeometry(circle - 0.06, circle, 40), mats.line);
    centre.rotateX(-Math.PI / 2);
    centre.position.y = 0.023;
    markings.add(centre);
    line(football ? 0.06 : halfX * 2, football ? halfZ * 2 : 0.06, 0, 0);
    for (const side of [-1, 1]) {
      line(halfX * 2, 0.06, 0, side * halfZ);
      line(0.06, halfZ * 2, side * halfX, 0);
      if (football) {
        const goalX = side * halfX;
        panel(THREE, markings, .07, .07, 4.1, mats.line, goalX, 1.34, 0);
        for (const end of [-1, 1]) {
          panel(THREE, markings, .07, 1.34, .07, mats.line, goalX, .67, end * 2);
          panel(THREE, markings, .9, .05, .05, mats.line, goalX + side * .45, .03, end * 2);
        }
        for (const [depth, width] of [[6, 13], [2.3, 6]]) {
          line(0.06, width, side * (halfX - depth), 0);
          for (const end of [-1, 1]) line(depth, 0.06, side * (halfX - depth / 2), end * width / 2);
        }
      } else {
        addMesh(markings, box(THREE, 2.7, 0.012, 3.18, mats.courtGreen,
          0, 0, side * (halfZ - 1.63)), false);
        line(2.76, 0.06, 0, side * (halfZ - 3.26));
        for (const end of [-1, 1]) line(0.06, 3.26, end * 1.35, side * (halfZ - 1.63));
        addHoop(THREE, mats, markings, 0, side * (halfZ - 0.12), -side);
      }
    }
  }
}

export function stadiumPad(getGroundY) {
  return surveyRingGround(getGroundY, TRACK_RING, 2);
}

function buildStadium(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'lingnan-stadium';
  const pad = stadiumPad(getGroundY);
  const [x, z] = toScene(pad.east, pad.south);
  g.position.set(x, pad.maxY + 0.06, z);
  buildLingnanFields(THREE, mats, g, toScene, x, z, pad.maxY - pad.minY + 0.7);

  // CUHK photo 54 and the Lands Department aerial show a single
  // cantilever canopy. The seating continues east beyond the roof.
  const { id, roofSurvey, h } = LINGNAN_HALL;
  const stand = seatSurveyMass(THREE, getGroundY, roofSurvey, 1);
  stand.name = id;
  stand.position.sub(g.position);
  g.add(stand);
  const { local, ground } = stand.userData;
  const roof = extrudeLocalRing(THREE, local, .18, h * SCALE - .18, mats.whiteSoft);
  roof.name = 'lingnan-canopy';
  addMesh(stand, roof);

  // Use the pitch level for the first row and the uphill datum for the
  // canopy. The terrace bridges the narrow gap to the existing track.
  const tiers = new THREE.Group();
  tiers.rotation.y = Math.atan2(local[1][0] - local[2][0], local[1][1] - local[2][1]);
  tiers.position.y = -stand.position.y;
  stand.add(tiers);
  const top = h * SCALE + stand.position.y;
  const drop = g.position.y - Math.min(ground.minY, pad.minY) + .45;
  const block = (w, height, d, mat, u, y, v, cast = false) =>
    panel(THREE, tiers, w, height, d, mat, u, y, v, cast);
  block(18, drop + .05, 16.5, mats.concrete, 4.95, (.05 - drop) / 2, 0);
  block(3.6, .04, 16.5, mats.grass, 11.35, .07, 0);

  const rowDepth = .87, rise = .29, front = 9.5;
  for (let i = 0; i < 14; i++) {
    const u = front - (i + .5) * rowDepth;
    const level = .09 + (i + 1) * rise;
    for (const side of [-1, 1]) {
      block(rowDepth, level, 7.45, mats.concrete, u, level / 2, side * 4.18);
      block(rowDepth, .055, 7.45, mats.concreteLite, u, level, side * 4.18);
    }
    // Two short steps per seating row up the centre aisle.
    for (const half of [-1, 1]) {
      const y = level - (half > 0 ? rise / 2 : 0);
      block(rowDepth / 2, y, .91, mats.whiteSoft, u + half * rowDepth / 4, y / 2, 0);
    }
  }
  const landing = .09 + 14 * rise;
  block(1.37, landing, 16.1, mats.concreteLite, -3.365, landing / 2, 0);
  for (const side of [-1, 1]) {
    const rail = block(13.25, .13, .18, mats.whiteSoft, 3.4, 2.65, side * 8);
    rail.rotation.z = -Math.atan2(rise, rowDepth);
    for (let i = 0; i <= 7; i++) {
      block(.1, .65, .1, mats.silver, front - i * rowDepth * 2, .49 + i * rise * 2, side * 8);
    }
  }

  // Rear piers, open bays and shallow beams under the ribbed roof.
  for (let i = -4; i <= 4; i++) {
    const v = i * 2.04;
    block(8.25, .09, .075, mats.silverLite, 0, top + .045, v);
    block(8.2, .14, .13, mats.white, 0, top - .24, v);
    if (i % 2 === 0) block(.24, top - .18, .26, mats.whiteSoft, -3.72, (top - .18) / 2, v, true);
  }
  const chong = makeChongSign(THREE);
  for (const [v, glyph] of [[-2.04, '崇'], [2.04, '基']]) {
    block(.14, 1.74, 2.9, mats.maroon, -3.78, landing + .87, v);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.64), chong[glyph]);
    plate.position.set(-3.70, landing + .87, v);
    plate.rotation.y = Math.PI / 2;
    tiers.add(plate);
  }

  // White-framed glazed booth partway down the terraces.
  block(2.5, 1.53, 3.75, mats.white, 3.92, 2.12, 0, true);
  block(.07, 1.1, 3.45, mats.glassDark, 5.18, 2.15, 0);
  block(2.9, .12, 4.1, mats.whiteSoft, 4, 2.93, 0);
  for (const v of [-.85, 0, .85]) block(.08, 1.2, .08, mats.white, 5.23, 2.15, v);
  for (const side of [-1, 1]) block(2.1, .86, .06, mats.glassDark, 4, 2.28, side * 1.88);

  // Break up the uphill retaining face with recessed ventilation bays.
  for (const v of [-6.1, -4, 1.5, 3.6, 5.7]) {
    block(.06, .72, 1.63, mats.glassDark, -4.06, 2.91, v);
    for (const y of [2.7, 2.95, 3.2]) block(.14, .055, 1.68, mats.silver, -4.11, y, v);
  }
  // The west footbridge ends under the upper rows, off the centreline.
  block(.08, 1.95, 1.75, mats.glassDark, -4.07, 1.13, -1.45);
  for (const v of [-2.33, -1.45, -.57]) block(.13, 2, .08, mats.silverLite, -4.11, 1.14, v);
  block(.45, .11, 2.1, mats.white, -3.96, 2.17, -1.45);
  g.userData.anchor = [x, pad.maxY + 10.5, z];
  return g;
}

// H21a's directory pin is on the verge. Use the nearest visible roof
// on the east side of the track (Lands Department aerial, approximate).
const FIELD_ANNEX = {
  id: 'sports-field-annex', name: 'Sports Field Annex 1', h: 3.3, buildingIds: [],
  roofSurvey: [[821, 1814], [828, 1814], [828, 1820], [821, 1820]],
};

function buildFieldAnnex(THREE, mats, getGroundY) {
  return buildHillsideHall(THREE, mats, getGroundY, FIELD_ANNEX, mats.concreteLite,
    (face, span, h, i) => {
      panel(THREE, face, span, 0.13, 0.16, mats.silver, 0, h - 0.16, 0.06);
      if (i === 3) panel(THREE, face, 0.98, 1.36, 0.08, mats.glassDeep, 0, 0.7, 0.05);
      else panel(THREE, face, span - 0.8, 0.54, 0.08, mats.glassDeep, 0, 1, 0.05);
    });
}

// Lands Department aerial, north up. The two bends share the same
// radius. The north apron ends at south 1730.26, beyond the huts' path.
export const HADDON_CAVE = {
  east: 770.95, south: 1819.36, halfStraight: 42.2, radius: 46.9,
};
export function haddonDistance(east, south) {
  const f = HADDON_CAVE;
  return Math.hypot(east - f.east, Math.max(0, Math.abs(south - f.south) - f.halfStraight)) - f.radius;
}

function buildHaddonCaveField(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'haddon-cave-sports-field';
  const { east, south, halfStraight, radius } = HADDON_CAVE;
  const [x, z] = toScene(east, south);
  const y = getGroundY(x, z) + .12;
  g.position.set(x, y, z);

  function oval(r) {
    const shape = new THREE.Shape();
    const a = halfStraight * SCALE;
    shape.absarc(0, a, r * SCALE, 0, Math.PI, false);
    shape.absarc(0, -a, r * SCALE, Math.PI, 2 * Math.PI, false);
    shape.closePath();
    return shape;
  }
  // Share the boundaries of adjacent strips. Stacking the lane paint
  // over a solid disc causes depth flicker in a high overhead view.
  function surface(r, material, inside = 0) {
    const shape = oval(r);
    if (inside) shape.holes.push(oval(inside));
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape, 32), material);
    mesh.rotateX(-Math.PI / 2);
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  const inner = 36.5, laneWidth = 1.22, paint = .075;
  const rim = oval(radius);
  rim.holes.push(oval(inner + 8 * laneWidth + paint));
  const apron = new THREE.Mesh(new THREE.ExtrudeGeometry(rim, {
    depth: .6, bevelEnabled: false, curveSegments: 32,
  }), mats.paving);
  apron.rotateX(-Math.PI / 2);
  apron.position.y = -.6;
  addMesh(g, apron, false);
  surface(inner - paint, mats.grass);
  for (let lane = 0; lane <= 8; lane++) {
    const r = inner + lane * laneWidth;
    surface(r + paint, mats.line, r - paint);
    if (lane < 8) surface(r + laneWidth - paint, mats.track, r + paint);
  }
  const pitch = new THREE.Group();
  pitch.rotation.y = Math.PI / 2;
  pitch.position.y = -.16;
  pitch.scale.set(105 * SCALE / 46.4, 1, 68 * SCALE / 20.8);
  addPitchMarkings(THREE, mats, pitch);
  g.add(pitch);

  // The spectator terrace remains on the west hillside above the pitch.
  const terrace = new THREE.Group();
  const terraceY = Math.max(...[-23, 0, 23].map(dz => getGroundY(x - 32, z + dz)));
  terrace.position.y = terraceY - y;
  g.add(terrace);
  const wall = Math.max(1.7, terraceY - y + .65);
  addMesh(terrace, box(THREE, 3.6, wall, 46.0, mats.stone, -30.4, .36 - wall / 2, 0.2), false);
  addMesh(terrace, box(THREE, 4.4, 0.12, 46.6, mats.paving, -30.2, 0.42, 0.2), false);
  addMesh(terrace, box(THREE, 4.8, 0.12, 47.0, mats.canopyWalk, -30.2, 2.72, 0.2), false);
  addMesh(terrace, box(THREE, 0.12, 0.55, 46.8, mats.hedge, -32.5, 0.78, 0.2), false);
  for (const zz of [-18.4, -9.2, 0.2, 9.6, 18.8]) {
    addMesh(terrace, cyl(THREE, 0.09, 0.1, 2.45, mats.metal, -28.3, 1.48, zz, 8), false);
    addMesh(terrace, cyl(THREE, 0.09, 0.1, 2.45, mats.metal, -32.1, 1.48, zz, 8), false);
  }

  // Photo: cantilevered grandstand faces the oval from the sports-centre side.
  // Sweeping dark-bronze C-arch concrete ribs carry a curved canopy.
  const stand = new THREE.Group();
  // Campus 244 runs from 1814 to 1863 m south. Its western edge
  // overlaps the hall by a metre, so keep the seats on the track side.
  const [sx, sz] = toScene(704.1, 1838.5);
  stand.name = 'haddon-cave-grandstand';
  stand.position.set(sx - x, terraceY - y, sz - z);
  stand.scale.set(49 * SCALE / 52.8, 1, 14 * SCALE / 14.33);
  stand.rotation.y = Math.PI / 2;
  let bottom = Infinity;
  for (let e = 696; e <= 710; e += 2) {
    for (let s = 1814; s <= 1864; s += 2) {
      const ground = getGroundY(...toScene(e, s));
      bottom = Math.min(bottom, ground);
      stand.position.y = Math.max(stand.position.y, ground - y);
    }
  }
  const drop = Math.max(1, y + stand.position.y - bottom + 0.6);
  addMesh(stand, box(THREE, 50.4, drop, 13.2, mats.stone, 0, -drop / 2, -1.1), false);
  addMesh(stand, box(THREE, 50.4, 0.55, 13.2, mats.concrete, 0, 0.18, -1.1), false);
  for (let i = 0; i < 13; i++) {
    const rowW = 48.8 - i * 0.06;
    const rowZ = 4.55 - i * 0.78;
    addMesh(stand, box(THREE, rowW, 0.36, 0.84, mats.seatGrey, 0, 0.28 + i * 0.38, rowZ));
    addMesh(stand, box(THREE, rowW + 0.12, 0.06, 0.84, mats.concreteLite, 0, 0.48 + i * 0.38, rowZ), false);
  }
  for (const ax of [-18.6, -9.3, 0, 9.3, 18.6]) {
    addMesh(stand, box(THREE, 0.55, 0.08, 11.2, mats.concrete, ax, 2.45, -2.2), false);
  }
  const canopy = new THREE.Group();
  canopy.position.set(0, 0.05, -1.15);
  addCurvedCanopy(THREE, canopy, mats, 52.8);
  stand.add(canopy);
  const archXs = [-22.4, -16.8, -11.2, -5.6, 0, 5.6, 11.2, 16.8, 22.4];
  for (const xx of archXs) {
    addMesh(stand, box(THREE, 0.48, 2.75, 0.68, mats.archBronze, xx, 1.42, -6.86));
    stand.add(makeCArch(THREE, mats.archBronze, xx, 0.02, -1.15, 0.64));
    stand.add(makeCArch(THREE, mats.canopyWhite, xx, -0.12, -1.02, 0.16));
  }
  addMesh(stand, box(THREE, 51.6, 1.55, 0.48, mats.archBronze, 0, 1.35, -8.55), false);
  addMesh(stand, box(THREE, 52.6, 0.18, 0.38, mats.canopyWhite, 0, 3.15, 5.35), false);
  g.add(stand);

  for (const [fx, fz] of [[-30, -42], [30, -42], [-30, 42], [30, 42], [-32, 0], [32, 0]]) {
    const mast = new THREE.Group();
    mast.position.y = getGroundY(x + fx, z + fz) - y;
    addFloodlight(THREE, mats, mast, fx, fz, 18.6);
    g.add(mast);
  }

  g.userData.anchor = [x, y + 12, z];
  return g;
}

function addCampusTree(THREE, mats, group, x, y, z, scale = 1, palm = false) {
  addMesh(group, cyl(THREE, palm ? 0.08 * scale : 0.1 * scale, palm ? 0.12 * scale : 0.15 * scale, (palm ? 3.2 : 1.7) * scale, mats.trunk, x, y + (palm ? 1.6 : 0.85) * scale, z, 7));
  if (palm) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.2 * scale, 1.55 * scale, 5), mats.willowLite);
      frond.position.set(x + Math.cos(a) * 0.5 * scale, y + 3.2 * scale, z + Math.sin(a) * 0.5 * scale);
      frond.rotation.z = Math.cos(a) * 0.85;
      frond.rotation.x = Math.sin(a) * 0.85;
      addMesh(group, frond, true);
    }
  } else {
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05 * scale, 0), mats.willow);
    leaf.position.set(x, y + 2.2 * scale, z);
    leaf.scale.set(1.05, 0.86, 1.05);
    addMesh(group, leaf, true);
  }
}

function addGranitePlanter(THREE, mats, group, x, z, w, d) {
  addMesh(group, box(THREE, w, 0.46, d, mats.warmGranite, x, 0.32, z), false);
  addMesh(group, box(THREE, w + 0.16, 0.08, d + 0.16, mats.stonePale, x, 0.56, z), false);
  addMesh(group, box(THREE, w - 0.28, 0.22, d - 0.28, mats.hedge, x, 0.68, z), false);
}

function buildCytArrivalPlaza(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'cyt-arrival-plaza';
  // Preserve the CYT door and guided-walk coordinates. Keep all arrival
  // paving on the entrance side rather than extending toward the interchange.
  const [x, z] = toScene(636, 2486);
  g.position.set(x, Math.max(0.06, getGroundY(x, z) + 0.24), z);
  const landing = [[-12.5, 5.55], [-11.65, 4.8], [11.95, 4.8], [12.8, 5.55], [12.8, 8.32], [-12.5, 8.32]];
  addMesh(g, extrudeLocalRing(THREE, landing, 0.12, 0.02, mats.warmGranite), false);
  addMesh(g, box(THREE, 23.5, 0.045, 0.18, mats.stonePale, 0.15, 0.16, 4.91), false);
  for (let i = 0; i < 6; i++) {
    addMesh(g, box(THREE, 11.8 - i * 0.1, 0.14, 0.42, mats.stonePale, 0.3, 0.16 + i * 0.12, 5.17 + i * 0.38), false);
  }
  addGranitePlanter(THREE, mats, g, -8.0, 5.68, 2.7, 1.04);
  addGranitePlanter(THREE, mats, g, 8.4, 5.68, 2.7, 1.04);
  addGranitePlanter(THREE, mats, g, -10.85, 5.91, 2.22, 1.12);
  addGranitePlanter(THREE, mats, g, 11.25, 5.91, 2.22, 1.12);
  addCampusTree(THREE, mats, g, -8.0, 0.1, 5.68, 1.08, true);
  addCampusTree(THREE, mats, g, 8.4, 0.1, 5.68, 1.08, true);
  addCampusTree(THREE, mats, g, -10.85, 0.1, 5.91, 0.98, false);
  addCampusTree(THREE, mats, g, 11.25, 0.1, 5.91, 0.98, false);

  // Glass-and-stone atrium wings flanking the CYT doors. Centre |x|<4.4 stays
  // open so the guided walk into Room 928 is unchanged.
  for (const side of [-1, 1]) {
    const sx = side * 9.1;
    addMesh(g, box(THREE, 6.2, 5.55, 0.55, mats.stonePale, sx, 2.82, 7.85), false);
    addMesh(g, box(THREE, 5.3, 4.85, 0.1, mats.atriumGlass, sx, 2.72, 8.18), false);
    addMesh(g, box(THREE, 6.4, 0.18, 1.85, mats.warmGranite, sx, 5.68, 7.55), false);
    for (let i = 0; i < 9; i++) {
      addMesh(g, box(THREE, 5.5, 0.07, 0.22, mats.bronzeLouver, sx, 1.05 + i * 0.48, 8.32), false);
    }
    addMesh(g, box(THREE, 0.28, 5.6, 2.05, mats.stonePale, sx + side * 3.15, 2.84, 7.35), false);
  }
  addMesh(g, box(THREE, 13.6, 0.16, 2.85, mats.white, 0.2, 5.78, 7.15), false);
  addMesh(g, box(THREE, 13.2, 0.06, 2.55, mats.canopyUnder, 0.2, 5.66, 7.15), false);
  for (const lx of [-4.8, -1.6, 1.8, 5.0]) {
    addMesh(g, cyl(THREE, 0.14, 0.14, 0.07, mats.porticoGlow, lx, 5.58, 6.55, 10), false);
  }
  addMesh(g, box(THREE, 12.4, 0.2, 0.14, mats.bronzeLouver, 0.2, 5.96, 8.48), false);
  return g;
}

function buildCuhkmcApron(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'cuhkmc-ambulance-apron';
  // Register the bay directly against the surveyed northeast hospital edge.
  // Local +Z points into the building; the entire apron lies on its north side.
  const [ax, az] = toScene(710.4, 2353.2);
  const [bx, bz] = toScene(769.4, 2367.1);
  const dx = bx - ax;
  const dz = bz - az;
  const len = Math.hypot(dx, dz);
  const x = ax + dx * 0.59 + dz / len * 2.72;
  const z = az + dz * 0.59 - dx / len * 2.72;
  g.position.set(x, Math.max(0.05, getGroundY(x, z) + 0.12), z);
  g.rotation.y = Math.atan2(-dz, dx);
  const bayW = Math.min(15.4, len * 0.72);
  addMesh(g, box(THREE, bayW, 0.12, 5.24, mats.ambulance, 0, 0.06, 0), false);
  addMesh(g, box(THREE, bayW, 0.14, 0.62, mats.warmGranite, 0, 0.09, 2.39), false);
  for (const laneZ of [-1.95, 1.72]) {
    addMesh(g, box(THREE, bayW - 0.65, 0.018, 0.095, mats.line, 0, 0.132, laneZ), false);
  }
  for (const px of [-bayW * 0.28, 0, bayW * 0.28]) {
    addMesh(g, box(THREE, 0.09, 0.018, 3.63, mats.line, px, 0.133, -0.115), false);
  }
  const canopyW = bayW * 0.73;
  addMesh(g, box(THREE, canopyW, 0.16, 4.54, mats.white, 0, 3.24, 0.39), false);
  addMesh(g, box(THREE, canopyW - 0.18, 0.35, 0.09, mats.atriumGlass, 0, 3.015, -1.85), false);
  addMesh(g, box(THREE, canopyW - 0.28, 0.06, 4.24, mats.canopyUnder, 0, 3.125, 0.39), false);
  for (const side of [-1, 1]) {
    const px = side * (canopyW / 2 - 0.28);
    for (const pz of [-1.67, 2.22]) {
      addMesh(g, cyl(THREE, 0.105, 0.13, 3.06, mats.white, px, 1.65, pz, 12));
    }
    addGranitePlanter(THREE, mats, g, side * (bayW / 2 - 0.87), 1.99, 1.42, 1.0);
  }
  addCampusTree(THREE, mats, g, -bayW / 2 + 0.87, 0.1, 1.99, 1.0, false);
  addCampusTree(THREE, mats, g, bayW / 2 - 0.87, 0.1, 1.99, 1.0, true);
  return g;
}

function buildHyattGardenTerrace(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'hyatt-garden-terrace';
  // West pool and rounded shallow end, digitised from the aerial.
  const water = [
    [634.6, 2602.4], [642.1, 2600.7], [645.1, 2604.9], [650.1, 2608.7],
    [653.2, 2613.1], [654.5, 2618.3], [652, 2621.3], [651.5, 2627.9],
    [650.1, 2630.9], [647.4, 2631.8], [644.3, 2630.9], [642.9, 2627.9],
  ];
  const deck = [
    [630, 2600], [643, 2596], [660, 2612], [661, 2624],
    [653, 2635], [643, 2636], [639, 2629],
  ];
  const rim = water.map(([x, z]) => [645 + (x - 645) * 1.07, 2616 + (z - 2616) * 1.04]);
  const y = Math.max(0, ...deck.map(point => getGroundY(...toScene(...point))));
  addMesh(g, extrudeSurveyRing(THREE, toScene, deck, 0.58, y - 0.32, mats.poolDeck), false);
  addMesh(g, extrudeSurveyRing(THREE, toScene, rim, 0.12, y + 0.26, mats.stonePale), false);
  addMesh(g, extrudeSurveyRing(THREE, toScene, water, 0.06, y + 0.38, mats.pool), false);
  for (const pt of [[633, 2601], [642, 2598], [657, 2619], [646, 2634]]) {
    const [x, z] = toScene(...pt);
    addCampusTree(THREE, mats, g, x, y + 0.26, z, 0.95, true);
  }
  return g;
}

function buildMorningsideSurrounds(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'morningside-surrounds';
  // East dining terrace overlooks the sports field; seat each piece on the slope.
  const spots = [
    { kind: 'pave', east: 666, south: 1797, w: 7.0, d: 3.4 },
    { kind: 'pave', east: 649, south: 1811, w: 6.2, d: 3.1 },
    { kind: 'planter', east: 667, south: 1791, w: 3.4, d: 1.5 },
    { kind: 'planter', east: 651, south: 1816, w: 3.2, d: 1.5 },
    { kind: 'tree', east: 658.6, south: 1799.6, sc: 1.02 },
    { kind: 'tree', east: 641.5, south: 1812.4, sc: 0.96 },
    { kind: 'tree', east: 665, south: 1767, sc: 0.94 },
    { kind: 'tree', east: 628.4, south: 1818.6, sc: 0.98 },
  ];
  for (const spot of spots) {
    const [x, z] = toScene(spot.east, spot.south);
    const y = getGroundY(x, z);
    if (spot.kind === 'pave') {
      addMesh(g, box(THREE, spot.w, 0.12, spot.d, mats.stone, x, y + 0.08, z), false);
      addMesh(g, box(THREE, spot.w + 0.3, 0.06, spot.d + 0.3, mats.paving, x, y + 0.16, z), false);
    } else if (spot.kind === 'planter') {
      const before = g.children.length;
      addGranitePlanter(THREE, mats, g, x, z, spot.w, spot.d);
      for (let i = before; i < g.children.length; i++) g.children[i].position.y += y;
    } else {
      addCampusTree(THREE, mats, g, x, y + 0.04, z, spot.sc, false);
    }
  }
  return g;
}

// CUHK PE Unit court map and photo (Courts 3–5). OSM way 355111055
// gives the enclosure. Inset the playing terrace from the Kwok parking
// bays and the kerb on the northeast curve. Local dimensions are metres.
export const SPORTS_COURTS = { e:652.5, s:1895.5, width:44, depth:31 };

function buildSportsCourts(THREE, getGroundY) {
  const {e,s,width,depth} = SPORTS_COURTS;
  const [x,z] = surveyToScene(e,s);
  const g = new THREE.Group();
  g.name = 'university-tennis-courts';
  g.position.set(x,getGroundY(x,z),z);
  g.scale.setScalar(SCALE);
  const clay = mat(THREE,0xb16e5d), green = mat(THREE,0x789975);
  const chalk = mat(THREE,0xfff9ec), steel = mat(THREE,0x335653);
  const mesh = mat(THREE,0x254944,{transparent:true,opacity:.24,depthWrite:false});
  const screen = mat(THREE,0x285854), net = mat(THREE,0x243534);
  const slab = (w,h,d,m,u,y,v,cast=false) => addMesh(g,box(THREE,w,h,d,m,u,y,v),cast);
  slab(width,.12,depth,clay,0,-.04,0);
  for (const u of [-14.6,0,14.6]) {
    slab(11.6,.028,24.6,green,u,.024,0);
    for (const side of [-1,1]) {
      slab(11.05,.025,.13,chalk,u,.05,side*11.885);
      slab(8.23,.025,.10,chalk,u,.05,side*6.4);
      for (const w of [10.97,8.23]) slab(.10,.025,23.77,chalk,u+side*w/2,.05,0);
      slab(.10,1.1,.10,steel,u+side*5.94,.55,0,true);
    }
    slab(.10,.025,12.8,chalk,u,.05,0);
    slab(11.9,.88,.055,net,u,.52,0,true);
    slab(11.9,.065,.08,chalk,u,.99,0);
  }
  // Wind screens, taller open mesh and openings facing the car park and zebra.
  for (const side of [-1,1]) {
    const back = side*(depth/2-.12);
    for (let j=-5;j<=5;j++) {
      if (j === side * 2) continue;
      slab(4,1.65,.06,screen,j*4,.84,back);
      slab(4,1.85,.04,mesh,j*4,2.59,back);
    }
    for (let j=-5;j<=6;j++) slab(.095,3.55,.095,steel,j*4-2,1.78,back,true);
    slab(width,.08,.08,steel,0,3.54,back);
    const edge = side*(width/2-.1);
    slab(.05,3.5,depth,mesh,edge,1.77,0);
    slab(.09,.08,depth,steel,edge,3.54,0);
    for (let j=-3;j<=3;j++) slab(.10,3.52,.10,steel,edge,1.78,j*4.4,true);
    for (const u of [-21.6,-7.3,7.3,21.6]) {
      const v=side*10;
      slab(.14,7.6,.14,steel,u,3.8,v,true);
      slab(1.12,.55,.25,steel,u,7.55,v);
      slab(1,.43,.06,chalk,u,7.55,v-side*.15);
    }
  }
  return g;
}

function buildUniversitySportsCentre(THREE, mats, getGroundY) {
  const group = new THREE.Group();
  group.name = 'university-sports-complex';
  const sports = { ...SPORTS, baseM: 40.3 };
  const hall = buildHillsideHall(THREE, mats, getGroundY, sports, mats.white, (face, span, h, i) => {
    // The mapped entrance is on the short southwest return beside the
    // steps. The broad south glazing looks over the approach.
    if (i === 8) {
      panel(THREE, face, span - 0.2, 1.96, 0.06, mats.glassDark, 0, 0.98, 0.04);
      panel(THREE, face, span, 0.14, 0.66, mats.white, 0, 2.08, 0.32);
      return;
    }
    const bays = Math.ceil(span / 1.4);
    // The high clerestory and white scalloped fins turn along the oval.
    panel(THREE, face, span - 0.26, 0.93, 0.08, mats.glassClear, 0, h - 1.14, 0.05, false);
    for (let j = 0; j <= bays; j++) {
      const x = (span - 0.26) * (j / bays - 0.5);
      const door = i === SPORTS.front && Math.abs(x) < 3.7;
      const base = door ? 2.72 : 0.16;
      panel(THREE, face, 0.23, h - base, 0.35, mats.whiteSoft, x, (h + base) / 2, 0.17);
      panel(THREE, face, 0.29, 0.24, 0.56, mats.white, x, h - 0.23, 0.27);
    }
    if (i !== SPORTS.front) return;
    panel(THREE, face, 7.12, 2.35, 0.14, mats.glassDeep, 0, 1.32, 0.1);
    for (let j = -3; j <= 3; j++) {
      panel(THREE, face, 0.09, 2.35, 0.13, mats.silverLite, 1.16 * j, 1.32, 0.21);
    }
    panel(THREE, face, 8.1, 0.2, 1.02, mats.white, 0, 2.6, 0.51);
  });
  const roof = roofFrame(THREE, hall, SPORTS, 681.45, 1840.8, 1);
  for (let j = -5; j <= 5; j++) {
    panel(THREE, roof, 25.68, 0.15, 0.18, mats.roofWhite, 0, 0.08, j * 1.18);
  }
  group.add(hall);

  // The courts are mostly blind walls. CUHK photo 31 shows buff-pink
  // spandrels, a grey central stair and a perforated screen at the entry.
  const rose = mat(THREE, 0xe2c5b8);
  const stone = mat(THREE, 0xc4ac9e);
  const squash = buildHillsideHall(THREE, { ...mats, stoneDark: stone }, getGroundY,
    { ...KWOK, baseM: 48.45 }, rose, (face, span, h, i) => {
      const front = i === KWOK.front;
      const pitch = h / KWOK.floors;
      for (let f = 1; f < KWOK.floors; f++) {
        const y = pitch * f;
        panel(THREE, face, span, 0.29, 0.26, stone, 0, y, 0.13);
        if (!front && span > 5) {
          panel(THREE, face, span * 0.26, 0.52, 0.07, mats.glassDeep, 0, y + 0.46, 0.05, false);
        }
      }
      if (!front) return;
      panel(THREE, face, 2.18, 1.61, 0.09, mats.glassDark, 0, 0.81, 0.06);
      panel(THREE, face, 2.68, 0.14, 0.79, mats.archWhite, 0, 1.78, 0.38);
      panel(THREE, face, 1.34, h - 1.88, 0.12, mats.glassDeep, 0, h / 2 + 0.94, 0.08);
      panel(THREE, face, 1.51, h + 0.47, 0.35, mats.concreteLite, 1.56, h / 2 + 0.23, 0.18);
      for (let f = 0; f < 2; f++) {
        const y = 2.33 + 1.53 * f;
        panel(THREE, face, 1.39, 1.23, 0.08, stone, 1.56, y, 0.39);
        for (let j = -4; j <= 4; j++) {
          panel(THREE, face, 0.056, 1.24, 0.08, mats.archWhite, 1.56 + 0.145 * j, y, 0.45, false);
        }
        for (let j = -3; j <= 3; j++) {
          panel(THREE, face, 1.39, 0.06, 0.08, mats.archWhite, 1.56, y + 0.16 * j, 0.45, false);
        }
      }
    });
  const plant = roofFrame(THREE, squash, KWOK, 643, 1842, 0);
  panel(THREE, plant, 4.5, 0.78, 2.1, mats.concreteLite, 0, 0.39, 0);
  panel(THREE, plant, 4.7, 0.12, 2.3, mats.white, 0, 0.84, 0);
  group.add(squash);
  return group;
}

function lowerExclusion(site) {
  const east = site.roofSurvey.map(([e]) => e);
  const south = site.roofSurvey.map(([, s]) => s);
  const surveyBox = [Math.min(...east), Math.min(...south), Math.max(...east), Math.max(...south)];
  return {
    id: site.id, name: site.name, ring: site.roofSurvey, surveyBox,
    sceneBox: sceneBoxFromSurvey(surveyBox), buildingIds: site.buildingIds, replacesRoadMask: true,
  };
}

// The aerial shows two flat sections at the centre of the row and five
// long barrel roofs. Keep their tapered campus rings, including the skew
// on the northern edge, and spring each vault above the uphill ground.
function buildGymRowHall(THREE, mats, getGroundY, site) {
  if (site.id === 'gym-middle') {
    return buildHillsideHall(THREE, { ...mats, stoneDark: mats.concreteLite }, getGroundY,
      { ...site, baseM: 27.64 }, mats.whiteSoft, (face, span, h, i) => {
        if (i !== 1) return;
        const door = -1.57;
        panel(THREE, face, 1.39, 1.7, 0.08, mats.metal, door, 0.85, 0.045);
        panel(THREE, face, 1.31, 0.43, 0.08, mats.glassDeep, door, 1.35, 0.1, false);
        panel(THREE, face, 1.76, 0.11, 0.45, mats.archWhite, door, 1.83, 0.2);
        for (let j = 0; j < 3; j++) {
          panel(THREE, face, 0.71, 0.57, 0.08, mats.glassDark, j * 1.81 - 1.81, h - 1, 0.06);
        }
      });
  }
  const hall = seatSurveyMass(THREE, getGroundY, site.roofSurvey, 1);
  hall.name = site.id;
  const { local, ground } = hall.userData;
  const byEast = (a, b) => a[0] - b[0];
  const corners = [...local].sort((a, b) => a[1] - b[1]);
  const [nw, ne] = corners.slice(0, 2).sort(byEast);
  const [sw, se] = corners.slice(2).sort(byEast);
  const x = (sw[0] + se[0]) / 2;
  const z = (sw[1] + se[1]) / 2;
  const width = se[0] - sw[0];
  const base = getGroundY(hall.position.x + x, hall.position.z + z);
  hall.position.y = base;
  addSurveySkirt(THREE, hall, { ...mats, stoneDark: mats.concreteLite }, local, { ...ground, maxY: base }, 1);
  const rise = width * 0.49;
  const eave = Math.max(site.h * SCALE - rise, ground.maxY - base + 0.08);
  addMesh(hall, extrudeLocalRing(THREE, local, eave, 0, mats.whiteSoft));

  // Use matching angles along both ends so the long seams stay straight.
  const curve = (a, b, theta) => {
    const t = (1 - Math.cos(theta)) / 2;
    return [a[0] + t * (b[0] - a[0]), eave + rise * Math.sin(theta), a[1] + t * (b[1] - a[1])];
  };
  const skin = [], ends = [];
  const south = [x, eave, z];
  const north = [(nw[0] + ne[0]) / 2, eave, (nw[1] + ne[1]) / 2];
  for (let j = 0; j < 20; j++) {
    const a = Math.PI * j / 20, b = Math.PI * (j + 1) / 20;
    const s = curve(sw, se, a), t = curve(sw, se, b);
    const n = curve(nw, ne, a), m = curve(nw, ne, b);
    skin.push(...s, ...t, ...m, ...m, ...n, ...s);
    ends.push(...south, ...t, ...s, ...north, ...n, ...m);
  }
  for (const [vertices, material] of [[skin, mats.hutRoof], [ends, mats.whiteSoft]]) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();
    addMesh(hall, new THREE.Mesh(geometry, material));
  }
  const face = new THREE.Group();
  face.position.set(x, 0, z);
  hall.add(face);
  for (const j of [-1, 0, 1]) {
    const cx = width * 0.29 * j;
    panel(THREE, face, 0.58, 0.45, 0.09, mats.glassDark, cx, eave + rise * 0.39, 0.055, false);
    panel(THREE, face, 1.14, 0.12, 0.29, mats.archWhite, cx, 1.87, 0.16);
    panel(THREE, face, 0.98, j ? 1.05 : 1.69, 0.08, j ? mats.archGlass : mats.metal,
      cx, j ? 1.14 : 0.845, 0.05, false);
    panel(THREE, face, 0.05, 1.07, 0.09, mats.archWhite, cx, 1.14, 0.12, false);
  }
  return hall;
}


// Project E is under construction. Two modelled benches follow the
// cross-slope down to the station lane. Only the outside is fenced.
function buildQuartersESite(THREE, mats, getGroundY, site) {
  const group = new THREE.Group();
  group.name = site.id;
  const [a, b, c, d] = site.roofSurvey;
  const mid = (p, q) => p.map((v, i) => (v + q[i]) / 2);
  const north = mid(a, b), south = mid(d, c);
  terrace([a, north, south, d], 1, mats.stone);
  terrace([north, b, c, south], 3, mats.concrete);
  return group;

  function terrace(ring, shared, surface) {
    const pad = seatSurveyMass(THREE, getGroundY, ring, 1);
    pad.name = site.id + (shared === 1 ? '-upper' : '-lower');
    const { local, ground } = pad.userData;
    addSurveySkirt(THREE, pad, mats, local, ground, 1);
    pad.add(extrudeLocalRing(THREE, local, .08, .14, surface));
    group.add(pad);
    local.forEach(([x, z], i) => {
      if (i === shared) return;
      const [u, v] = local[(i + 1) % local.length];
      const span = Math.hypot(u - x, v - z);
      const fence = new THREE.Group();
      fence.position.set((x + u) / 2, .22, (z + v) / 2);
      fence.rotation.y = Math.atan2(z - v, u - x);
      pad.add(fence);
      panel(THREE, fence, span, 1.16, .07, mats.silverLite, 0, .58, 0);
      panel(THREE, fence, span, .09, .1, mats.blueRail, 0, 1.12, 0);
      const bays = Math.ceil(span / 1.4);
      for (let k = 0; k <= bays; k++) {
        panel(THREE, fence, .065, 1.17, .13, mats.stoneDark, span * (k / bays - .5), .585, 0, false);
      }
    });
  }
}

// Keep the two small, separate station-yard roofs and their clipped
// corners. Service screens and banding are stylised under tree cover.
function buildStationYard(THREE, mats, getGroundY, site) {
  return buildHillsideHall(THREE, mats, getGroundY, site, mats.concrete, (face, span, h) => {
    panel(THREE, face, span, .2, .16, mats.stone, 0, .24, .04);
    panel(THREE, face, span, .15, .18, mats.whiteSoft, 0, h / 2, .05);
    const width = span - .7;
    for (const y of [h * .29, h * .77]) {
      panel(THREE, face, width, .94, .07, mats.core, 0, y, .035, false);
      for (let j = -2; j <= 2; j++) {
        panel(THREE, face, width, .08, .12, mats.hutRoof, 0, y + j * .18, .105, false);
      }
      panel(THREE, face, .1, 1, .15, mats.whiteSoft, 0, y, .09, false);
      panel(THREE, face, width + .22, .1, .32, mats.coping, 0, y + .51, .12);
    }
  });
}

function buildServiceBuilding(THREE, mats, getGroundY, site) {
  if (site.id === 'staff-quarters-e-site') return buildQuartersESite(THREE, mats, getGroundY, site);
  if (site.yard) return buildStationYard(THREE, mats, getGroundY, site);
  if (site.levels) {
    return buildHillsideHall(THREE, mats, getGroundY, site, mats.stonePale, (face, span, h, edge) => {
      const bays = Math.max(1, Math.round(span / 2.4));
      for (let level = 0; level < site.levels; level++) {
        const y = h * (level + 0.5) / site.levels;
        for (let j = 0; j < bays; j++) {
          const x = span * ((j + 0.5) / bays - 0.5);
          panel(THREE, face, span / bays * 0.73, 0.97, 0.06, mats.glassDeep, x, y, 0.04, false);
        }
        panel(THREE, face, span, 0.13, 0.17, mats.whiteSoft, 0, y - 0.56, 0.07);
        if (site===ESTATES_OFFICE && edge===3) {
          // Street-facing glazed entrance under the projecting court slab.
          panel(THREE,face,2.3,1.66,.14,mats.glassDark,.52,.83,.15);
          for (const u of [-1.1,0,1.1]) panel(THREE,face,.065,1.66,.09,mats.silver,u+.52,.83,.24);
          panel(THREE,face,2.6,.14,.51,mats.silver,.52,1.72,.25);
        }
      }
    });
  }
  return buildHillsideHall(THREE, mats, getGroundY, site, mats.whiteSoft, (face, span, h) => {
    const width = span - 0.32;
    if (site.station) {
      panel(THREE, face, width, h * 0.61, 0.07, mats.glassDark, 0, h * 0.44, 0.04, false);
      panel(THREE, face, span, 0.18, 0.19, mats.blueRail, 0, h * 0.82, 0.09);
      const count = Math.ceil(width / 1.45);
      for (let j = 1; j < count; j++) {
        panel(THREE, face, 0.09, h * 0.65, 0.13, mats.silver, width * (j / count - 0.5), h * 0.44, 0.08);
      }
    } else {
      panel(THREE, face, width * 0.82, h * 0.38, 0.07, mats.glassDeep, 0, h * 0.58, 0.04, false);
      panel(THREE, face, width * 0.88, 0.12, 0.18, mats.stonePale, 0, h * 0.36, 0.08);
    }
  });
}

// The coordinates below are along each survey face, relative to its
// midpoint. Face outward normals point towards the public approaches.
// Keep door glazing flush, including at the downhill ends of the blocks.
function hostelEntrance(THREE, face, mats, x, bottom, top, width, fascia) {
  const y = (top + bottom) * .5;
  panel(THREE, face, width, top - bottom, .04, mats.glassDark, x, y, .025);
  for (const side of [-1, 0, 1]) {
    panel(THREE, face, .065, top - bottom, .06, mats.whiteSoft, x + side * width / 2, y, .065);
  }
  panel(THREE, face, width + .66, .15, .93, fascia, x, top, .44);
  panel(THREE, face, width + .69, .05, .95, mats.whiteSoft, x, top + .1, .44);
}

function buildHuaLien(THREE, mats, getGroundY) {
  // The stone is exposed at the ends. The bent residential wings have
  // peach spandrels and pale concrete frames (CUHK photo 67).
  const site = { ...HUA_LIEN, baseM: 33.3 };
  const peach = mat(THREE, 0xe1b8a1);
  const hall = buildHillsideHall(THREE, mats, getGroundY, site, peach, (face, span, h, i) => {
    const end = i === 22 || i === 11 || i === 9;
    const count = end ? 2 : Math.max(2, Math.round(span / 1.94));
    const pitch = (span - .24) / count;
    const floor = h / site.floors;
    if (end) {
      panel(THREE, face, span, h, .06, mats.stone, 0, h / 2, .03);
      panel(THREE, face, .58, h, .09, mats.cream, 0, h / 2, .08);
    } else {
      for (let j = 0; j <= count; j++) {
        panel(THREE, face, .14, h, .16, mats.cream, (j-count/2)*pitch, h/2, .07);
      }
    }
    for (let f = 0; f < site.floors; f++) {
      const y = floor * (f + .56);
      if (!end) panel(THREE, face, span, .18, .18, mats.cream, 0, y + .53, .1);
      for (let j = 0; j < count; j++) {
        const x = pitch * (j - (count - 1) / 2);
        const w = end ? pitch * .56 : pitch - .35;
        panel(THREE, face, w, .85, .08, mats.glassDark, x, y, .105, false);
        panel(THREE, face, w + .12, .08, .21, mats.whiteSoft, x, y - .43, .12);
        panel(THREE, face, .05, .85, .04, mats.metal, x, y, .155, false);
      }
    }
  });
  // The entrance occupies a short facet at the bend, below the main floor.
  const portal = roofFrame(THREE, hall, site, 532.72, 2002.59, 20);
  portal.position.y = 0;
  hostelEntrance(THREE, portal, mats, 0, -1.24, .72, 1.7, mats.cream);
  return hall;
}

function buildChungChiTang(THREE, mats, getGroundY) {
  const site = { ...TANG, baseM: 21.3 };
  // The light sheet roof is flanked by projecting concrete ribs.
  const sheet = mat(THREE, 0xbac1c1);
  const frame = mat(THREE, 0x888f93);
  const hall = buildHillsideHall(THREE, mats, getGroundY, site, mats.concreteLite, (face, span, h, i) => {
    const bays = i === 5 || i === 11 ? 9 : Math.max(1, Math.round(span / 2.2));
    panel(THREE, face, span - 0.27, h - 0.9, 0.08, mats.glassDeep, 0, h / 2, 0.06);
    panel(THREE, face, span, 0.17, 0.37, mats.white, 0, h - 0.28, 0.17);
    for (let j = 0; j <= bays; j++) {
      const x = (span - 0.23) * (j / bays - 0.5);
      panel(THREE, face, 0.22, h, 0.36, mats.whiteSoft, x, h / 2, 0.18);
    }
    panel(THREE, face, span, .19, .36, frame, 0, 1.68, .17);
    if (i === 11) {
      hostelEntrance(THREE, face, mats, -3.94, -1.04, 1.63, 3.4, frame);
      // Elevated dining bays over the lake terrace, either side of the entry.
      for (const x of [-9, 4.6]) {
        const w = x < 0 ? 6.1 : 12;
        panel(THREE, face, w, 1.47, .85, frame, x, 2.32, .42);
        panel(THREE, face, w-.32, 1.08, .08, mats.glassDeep, x, 2.39, .88, false);
        for (let j = 1; j < Math.round(w/2); j++) {
          panel(THREE, face, .16, 1.45, .18, frame, x-w/2+2*j, 2.32, .92);
        }
      }
    }
  });

  // The ridge is parallel to the long lake frontage. The rectangular
  // gable sits between two short flat-roofed wings at the ends.
  const roof = roofFrame(THREE, hall, site, 542.55, 2053.4, 11);
  const run = 7.6;
  const rise = 2.56;
  const slope = Math.atan2(rise, run);
  const length = Math.hypot(rise, run);
  for (const side of [-1, 1]) {
    const z = side * run / 2;
    const plane = panel(THREE, roof, 25.9, 0.16, length, sheet, 0, rise / 2 + 0.15, z);
    plane.rotation.x = side * slope;
    for (let j = 0; j <= 9; j++) {
      const rib = panel(THREE, roof, 0.22, 0.43, length, frame,
        25.74 * (j / 9 - 0.5), rise / 2 + 0.26, z);
      rib.rotation.x = side * slope;
    }
  }
  // Close the two triangular ends of the ridge.
  const gable = new THREE.Shape();
  gable.moveTo(-run, 0);
  gable.lineTo(0, rise);
  gable.lineTo(run, 0);
  gable.closePath();
  const ends = new THREE.ExtrudeGeometry(gable, { depth: .13, bevelEnabled: false });
  for (const side of [-1, 1]) {
    const end = addMesh(roof, new THREE.Mesh(ends, mats.concreteLite));
    end.rotation.y = Math.PI / 2;
    end.position.set(side * 12.7, .12, 0);
  }
  panel(THREE, roof, 26.04, 0.17, 0.2, mats.concreteLite, 0, rise + 0.31, 0);
  return hall;
}

// Each window row starts and ends on a single wall. This keeps the
// horizontal bands on the two arms of the hostel aligned at the elbow.
function hostelBays(THREE, face, mats, span, h, floors, trim, balcony = false) {
  const count = Math.max(1, Math.round((span - 0.22) / 1.82));
  const step = (span - 0.25) / count;
  const pitch = (h - 0.18) / floors;
  for (let f = 0; f < floors; f++) {
    const y = 0.16 + f * pitch;
    for (let j = 0; j < count; j++) {
      const x = (j - (count - 1) / 2) * step;
      panel(THREE, face, step * 0.76, pitch * 0.61, 0.08, trim, x, y + pitch * 0.51, 0.04, false);
      panel(THREE, face, step * 0.68, pitch * 0.51, 0.07, mats.glassDeep, x, y + pitch * 0.51, 0.1, false);
      panel(THREE, face, 0.065, pitch * 0.54, 0.08, trim, x, y + pitch * 0.51, 0.13, false);
    }
    if (balcony && f > 0) {
      panel(THREE, face, span - 0.16, 0.12, 0.61, trim, 0, y, 0.31);
      panel(THREE, face, span - 0.22, 0.34, 0.08, mats.whiteSoft, 0, y + 0.21, 0.57);
      panel(THREE, face, span - 0.22, 0.06, 0.07, mats.metal, 0, y + 0.51, 0.57);
    } else {
      panel(THREE, face, span - 0.19, 0.08, 0.21, trim, 0, y + pitch * 0.17, 0.11, false);
    }
  }
}

function buildMissionHalls(THREE, mats, getGroundY) {
  const group = new THREE.Group();
  group.name = 'mission-halls';
  const lavender = mat(THREE, 0xb9afbd);
  const warmGrey = mat(THREE, 0xbfada7);
  for (const site of [MISSION_HIGH, MISSION_LOW]) {
    const high = site === MISSION_HIGH;
    // Keep the base at the actual lobby. The low block is entered at the
    // southwest corner, while the high block has a central portico.
    const block = { ...site, baseM: high ? 72 : 69.6 };
    const hall = buildHillsideHall(THREE, mats, getGroundY, block, mats.whiteSoft, (face, span, h, i) => {
      if (high && i === 16) return;
      const long = i === site.front || i === site.side;
      const lobby = 2.45;
      const levels = site.floors - 1;
      const pitch = (h - lobby - 0.14) / levels;
      const trim = high ? lavender : warmGrey;
      if (!long) {
        if (span < 4.4) return;
        for (let j = 0; j < levels; j++) {
          const y = lobby + pitch * (j + 0.5);
          for (const side of [-1, 1]) {
            panel(THREE, face, 0.49, 0.77, 0.08, mats.glassDeep, side * span * 0.31, y, 0.06, false);
          }
        }
        return;
      }
      const count = high ? 8 : 7;
      const width = (span - 0.45) / count;
      for (let j = 0; j < count; j++) {
        const x = (j - (count - 1) / 2) * width;
        const fin = x - width * 0.44;
        const depth = high ? 0.65 : 0.57;
        const top = h + (high ? 0 : 0.39);
        panel(THREE, face, 0.14, top - lobby, depth, mats.white, fin,
          (top + lobby) / 2, depth / 2);
        for (let f = 0; f < levels; f++) {
          const y = lobby + pitch * (f + 0.53);
          panel(THREE, face, width * 0.54, pitch * 0.49, 0.1, mats.glassDeep, x, y, 0.07, false);
          panel(THREE, face, 0.06, pitch * 0.5, 0.12, trim, x, y, 0.15, false);
          panel(THREE, face, width * 0.84, 0.13, depth, mats.white, x, y - pitch * 0.27, depth / 2);
          panel(THREE, face, width * 0.8, 0.14, depth, trim, x, y + pitch * 0.28, depth / 2);
          panel(THREE, face, 0.13, pitch * 0.62, depth, mats.white,
            x + width * 0.38, y, depth / 2);
        }
        if (!high) {
          const crown = panel(THREE, face, width * 0.88, 0.14, depth, mats.white,
            x, h + 0.16, depth / 2);
          crown.rotation.z = -0.23;
        }
      }
      const entry = i === site.front;
      const door = high ? 0 : -span / 2 + 1.3;
      panel(THREE, face, span - 0.44, 1.37, 0.14, mats.glassDark, 0, 1.34, 0.08, false);
      if (!entry) return;
      panel(THREE, face, high ? 4.9 : 2.6, 2.03, 0.12, mats.glassDeep, door, 1.03, 0.17);
      panel(THREE, face, span, 0.25, 1.42, mats.white, 0, lobby - 0.1, 0.71);
      // The bridge meets the raised lobby above the downhill grade. Return
      // the landing into the foundation under the entire colonnade.
      panel(THREE, face, span, 0.24, 1.36, mats.concreteLite, 0, -0.12, 0.64);
      for (const offset of [-0.46, -0.23, 0, 0.23, 0.46]) {
        const x = span * offset;
        if (Math.abs(x - door) > 1.39) panel(THREE, face, 0.28, lobby, 0.3, mats.concreteLite, x, lobby / 2, 0.95);
      }
    });
    const core = roofFrame(THREE, hall, site, ...site.core, site.front);
    panel(THREE, core, 3.25, 1.09, 2.2, mats.whiteSoft, 0, 0.55, 0);
    panel(THREE, core, 3.44, 0.12, 2.33, high ? lavender : warmGrey, 0, 1.14, 0);
    group.add(hall);
  }

  const lady = buildHillsideHall(THREE, { ...mats, stoneDark: mats.concreteLite },
    getGroundY, { ...LADY_HO_ROOF, baseM: 76.1 }, mats.concreteLite, (face, span, h, i) => {
      if (i < 4) return;
      if (i !== 11) {
        hostelBays(THREE, face, mats, span, h, LADY_HO_ROOF.floors, mats.stonePale);
        return;
      }
      // Lady Ho Tung's west entrance is framed in pale concrete. The long
      // ground-floor windows flank the glazed stair and central doors.
      const bay = (span - 0.35) / 3;
      for (const j of [-1, 0, 1]) {
        const x = j * bay;
        const glass = j ? mats.yiaCanopy : mats.glassDark;
        panel(THREE, face, bay - 0.16, 2.04, 0.04, glass, x, 1.08, 0.025, false);
        panel(THREE, face, bay - 0.16, 1.65, 0.1, mats.archGlass, x, 3.64, 0.065, false);
        panel(THREE, face, 0.07, 2.04, 0.04, mats.metal, x, 1.08, 0.048, false);
        panel(THREE, face, 0.07, 1.65, 0.1, mats.metal, x, 3.64, 0.15, false);
      }
      for (const j of [-1.5, -0.5, 0.5, 1.5]) {
        panel(THREE, face, 0.18, h, 0.39, mats.archWhite, j * bay, h / 2, 0.2);
      }
      panel(THREE, face, bay + 0.19, 0.16, 0.62, mats.whiteSoft, 0, 2.19, 0.3);
    });
  group.add(lady);
  return group;
}

function buildLowerCampusHostels(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'chung-chi-lower-hostels';
  const terracotta = mat(THREE, 0xc77664);
  const buff = mat(THREE, 0xe8b8a7);
  const crimson = mat(THREE, 0x9a3638);
  for (const site of [
    { ...MING, baseM: 33.9, door: 24, x: 5.6, sill: .36 },
    { ...YING, baseM: 27.1, door: 2, x: 3.97, sill: -1.15 },
  ]) {
    const ming = site.id === MING.id;
    const block = buildHillsideHall(THREE, mats, getGroundY, site, ming ? buff : terracotta, (face, span, h, i) => {
      const end = span < 7;
      const front = i === site.door;
      const floor = (h - .1) / site.floors;
      const bays = end ? 1 : Math.round(span / 2.8);
      const step = (span - .23) / bays;
      if (end) {
        // Solid end walls, with a pale frame around the brick panels.
        for (let f = 1; f < site.floors; f++) {
          panel(THREE, face, span, .15, .13, mats.cream, 0, f * floor, .05);
        }
        return;
      }
      for (let j = 0; j <= bays; j++) {
        panel(THREE, face, .17, h, .25, mats.whiteSoft, (j-bays/2)*step, h/2, .11);
      }
      for (let f = 0; f < site.floors; f++) {
        const y = f * floor;
        panel(THREE, face, span, .17, .28, mats.cream, 0, y + floor - .15, .14);
        for (let j = 0; j < bays; j++) {
          const x = (j - (bays-1)/2) * step;
          if (front && f === 0 && Math.abs(x-site.x) < 1.6) continue;
          panel(THREE, face, step-.23, .85, .07, mats.glassDark, x, y+floor*.57, .04, false);
          for (const side of [-1,1]) {
            panel(THREE, face, .054, .86, .08, mats.cream, x+side*step*.16, y+floor*.57, .09, false);
          }
          panel(THREE, face, .39, .28, .27, mats.metal, x+step*.26, y+floor*.4, .14, false);
        }
      }
      if (front) hostelEntrance(THREE, face, mats, site.x, site.sill-.1, ming ? 2.05 : .83, 1.94, crimson);
    });
    const core = roofFrame(THREE, block, site, ...site.core, site.front);
    panel(THREE, core, 2.9, .84, 1.9, mats.cream, 0, .42, 0);
    panel(THREE, core, 3.12, .12, 2.1, mats.white, 0, .89, 0);
    g.add(block);
  }
  g.add(buildHuaLien(THREE, mats, getGroundY));
  g.add(buildChungChiTang(THREE, mats, getGroundY));
  return g;
}

function buildYiaNeighbours(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'yia-north-neighbours';
  const blue = mat(THREE, 0x85b9d3);
  const blush = mat(THREE, 0xe4b3aa);
  const paleBlue = mat(THREE, 0xb8d1de);
  const ochre = mat(THREE, 0xeeb85c);
  // Use the taller survey 11685 for Lee Shu Pui. The short OSM
  // duplicate misses several levels visible in the college photograph.
  const lee = buildHillsideHall(THREE, mats, getGroundY, { ...LEE_SHU_PUI, baseM: 34.8 }, mats.whiteSoft, (face, span, h, i) => {
    const gallery = i === 3 || i === 9 || i === 17;
    const floors = LEE_SHU_PUI.floors;
    const pitch = h / floors;
    const count = Math.round(span / 2.05);
    const step = (span - .26) / count;
    if (span < 4.5) return;
    for (let j = 0; j < count; j++) {
      const x = (j - (count - 1)/2) * step;
      for (let f = 0; f < floors; f++) {
        if (i === 17 && !f) continue;
        const y = (f + .54) * pitch;
        const w = gallery ? step-.16 : step*.58;
        panel(THREE, face, w, gallery ? 1.42 : 1.04, .08, mats.glassDeep, x, y, .05, false);
        panel(THREE, face, .06, 1.05, .09, mats.white, x, y, .1, false);
        if (!gallery) {
          panel(THREE, face, .41, .25, .24, mats.metal, x+w*.31, y-.41, .13, false);
          panel(THREE, face, w+.12, .08, .19, mats.white, x, y+.54, .1);
        }
      }
    }
    if (gallery) {
      for (let f = 1; f < floors; f++) {
        const y = f * pitch;
        panel(THREE, face, span, .22, .42, mats.white, 0, y, .2);
        panel(THREE, face, span, .06, .09, mats.metal, 0, y+.54, .34, false);
      }
    }
    for (const side of [-1,1]) {
      panel(THREE, face, .3, h+1.33, .31, mats.white, side*(span-.3)/2, h/2+.66, .12);
    }
    panel(THREE, face, span, .19, .28, mats.white, 0, h+1.22, .12);
    if (i === 17) hostelEntrance(THREE, face, mats, .65, -.12, 1.85, 2.3, mats.cream);
  });
  g.add(lee);

  // Yellow ground floor and rough stone stair screen at Quarters S.
  const quarters = buildHillsideHall(THREE, mats, getGroundY, { ...STAFF_S, baseM: 34.6 }, mats.concreteLite, (face, span, h, i) => {
    const pitch = h / STAFF_S.floors;
    panel(THREE, face, span, pitch, .06, ochre, 0, pitch/2, .03);
    if (span < 6) return;
    const count = 6;
    for (let j = 0; j < count; j++) {
      const x = (span-.18) * ((j+.5)/count-.5);
      if (j === 3 && i === 1) continue;
      for (let f = 0; f < STAFF_S.floors; f++) {
        if (!f && j === 2 && i === 1) continue;
        const y = (f+.56) * pitch;
        panel(THREE, face, 1.42, .89, .09, mats.glassDeep, x, y, .09, false);
        panel(THREE, face, 1.51, .08, .21, mats.cream, x, y+.48, .13);
        panel(THREE, face, .06, .9, .07, mats.white, x, y, .15, false);
      }
    }
    if (i === 1) {
      panel(THREE, face, 2.06, h, .29, mats.stone, 1, h/2, .14);
      for (let f = 0; f < STAFF_S.floors; f++) {
        panel(THREE, face, 1.19, .39, .07, mats.glassDeep, 1, (f+.63)*pitch, .31);
      }
      hostelEntrance(THREE, face, mats, -1.27, 0, 1.8, 1.6, mats.cream);
    }
  });
  g.add(quarters);

  const madam = buildHillsideHall(THREE, mats, getGroundY, { ...MADAM_HO, baseM: 34.4 }, mats.whiteSoft, (face, span, h, i) => {
    const front = i === MADAM_HO.front;
    const pitch = h / MADAM_HO.floors;
    const bays = Math.max(1, Math.round(span / 2.15));
    for (let f = front ? 2 : 0; f < MADAM_HO.floors; f++) {
      const y = (f + .56) * pitch;
      panel(THREE, face, span, .18, .46, mats.white, 0, y+.66, .21);
      for (let j = 0; j < bays; j++) {
        const x = (span-.21) * ((j+.5)/bays-.5);
        panel(THREE, face, 1.36, .92, .07, mats.glassDeep, x, y, .04, false);
        panel(THREE, face, .07, .95, .09, mats.white, x, y, .09, false);
        panel(THREE, face, .46, .32, .28, mats.metal, x-.45, y-.32, .16, false);
      }
    }
    if (!front) return;
    panel(THREE, face, span-.32, pitch*2, .09, mats.glassDeep, 0, pitch, .055);
    for (let j = -3; j <= 3; j++) {
      panel(THREE, face, .08, pitch*2, .09, mats.white, j*1.24, pitch, .14);
    }
    panel(THREE, face, span-.24, .16, 1.12, blush, 0, pitch, .51);
    panel(THREE, face, span-.24, .23, .41, mats.white, 0, 2*pitch, .19);
    for (const side of [-1,1]) {
      const x = side*(span/2-.8);
      panel(THREE, face, .48, h, .42, blush, x-side*.61, h/2, .2);
      addMesh(face, cyl(THREE, .63, .63, h-pitch, blue, x, (h+pitch)/2, .14, 18));
      for (let f = 2; f < MADAM_HO.floors; f++) {
        addMesh(face, cyl(THREE, .65, .65, .08, paleBlue, x, f*pitch, .14, 18));
      }
    }
  });
  g.add(madam);

  // Blue uprights frame the pink central bays at Wen Chih Tang.
  const wen = buildHillsideHall(THREE, mats, getGroundY, { ...WEN_CHIH, baseM: 32.2 }, blush, (face, span, h, i) => {
    if (i !== WEN_CHIH.front && i !== WEN_CHIH.side) return;
    const step = (span-.24)/6;
    const pitch = (h-1.9)/4;
    for (let j = 0; j <= 6; j++) {
      const x = (j-3)*step;
      const tower = j === 2 || j === 4;
      const top = tower ? h+.58 : h;
      panel(THREE, face, tower ? .62 : .18, top, .28, paleBlue, x, top/2, .12);
      if (!j) continue;
      const cx = x-step/2;
      if (i !== 11 || j !== 2) panel(THREE, face, step-.31, 1.24, .08, mats.glassDeep, cx, 1, .05, false);
      for (let f = 0; f < 4; f++) {
        const y = 1.9 + pitch * (f + .56);
        panel(THREE, face, step-.48, .79, .07, mats.glassDeep, cx, y, .04, false);
        panel(THREE, face, .07, .83, .06, mats.cream, cx, y, .09, false);
        panel(THREE, face, .39, .27, .24, mats.metal, cx+.58, y-.27, .12, false);
        panel(THREE, face, step, .1, .27, mats.cream, cx, y+.46, .12);
      }
    }
    panel(THREE, face, span, .21, .3, paleBlue, 0, 1.92, .14);
    if (i === 11) hostelEntrance(THREE, face, mats, -4.16, .15, 2.02, 2, blue);
  });
  g.add(wen);
  return g;
}

function sceneBoxFromSurvey(boxSurvey) {
  const [e0, s0, e1, s1] = boxSurvey;
  const a = surveyToScene(e0, s0);
  const b = surveyToScene(e1, s1);
  return {
    minX: Math.min(a[0], b[0]),
    maxX: Math.max(a[0], b[0]),
    minZ: Math.min(a[1], b[1]),
    maxZ: Math.max(a[1], b[1]),
  };
}

function labelAt(id, text, east, south, height, priority) {
  const [x, z] = surveyToScene(east, south);
  return {
    id,
    text,
    survey: [east, south],
    pos: [x, height, z],
    priority,
  };
}

export const LOWER_CAMPUS_EXCLUSIONS = [
  ...GYM_ROW.map((site) => ({ ...lowerExclusion(site), blocksWalks: true })),
  { ...lowerExclusion(ESTATES_OFFICE), blocksWalks: true },
  lowerExclusion(PIAZZA_SHELTER),
  ...STATION_SITES.map((site) => ({ ...lowerExclusion(site), blocksWalks: true })),
  lowerExclusion(LADY_HO_ROOF),
  lowerExclusion(MISSION_LOW),
  lowerExclusion(MISSION_HIGH),
  lowerExclusion(MADAM_HO),
  lowerExclusion(WEN_CHIH),
  lowerExclusion(STAFF_S),
  lowerExclusion(LEE_SHU_PUI),
  {
    id: 'yia',
    name: 'Yasumoto International Academic Park',
    surveyBox: [630, 2056, 712, 2130],
    surveyRing: YIA_COMPLEX_RING,
    // The wings span open walks. Ground access uses the west base and tower footprints.
    sceneBox: sceneBoxFromSurvey([630, 2056, 712, 2130]),
  },
  lowerExclusion(ARCH_SCHOOL),
  lowerExclusion(WMY),
  {
    id: 'yia-canopy-east',
    name: 'YIA east canopy clearance',
    surveyBox: [804.5, 1972.3, 812.5, 1980.3],
    sceneBox: sceneBoxFromSurvey([804.5, 1972.3, 812.5, 1980.3]),
  },
  {
    id: 'chapel',
    name: 'Chung Chi College Chapel',
    surveyBox: [228, 2104, 292, 2154],
    surveyRing: [[278.8, 2126.2], [241.3, 2115.6], [238.7, 2136.5], [275.3, 2140.7]],
    sceneBox: sceneBoxFromSurvey([236, 2112, 282, 2144]),
  },
  {
    id: 'lions-pavilion',
    name: 'Lions Pavilion',
    surveyBox: [490, 2114, 504, 2128],
    surveyRing: [[500, 2123], [494, 2124], [493, 2119], [496, 2117], [499, 2118]],
    sceneBox: sceneBoxFromSurvey([490, 2114, 504, 2128]),
  },
  { ...lowerExclusion(LINGNAN_HALL), blocksWalks: true },
  {
    id: 'haddon-cave-field',
    name: 'Sir Philip Haddon-Cave Sports Field',
    surveyBox: [712, 1724, 826, 1918],
    surveyRing: Array.from({ length: 34 }, (_, i) => {
      const a = (i % 17) * Math.PI / 16 + (i < 17 ? 0 : Math.PI);
      const f = HADDON_CAVE;
      return [f.east + Math.cos(a) * f.radius,
        f.south + (i < 17 ? f.halfStraight : -f.halfStraight) + Math.sin(a) * f.radius];
    }),
    sceneBox: sceneBoxFromSurvey([712, 1724, 826, 1918]),
  },
  { ...lowerExclusion(FIELD_ANNEX), blocksWalks: true },
  ...LAB_SITES.map(lowerExclusion),
  lowerExclusion(SPORTS),
  lowerExclusion(KWOK),
  lowerExclusion(MING),
  lowerExclusion(YING),
  lowerExclusion(HUA_LIEN),
  lowerExclusion(TANG),
];

export const LOWER_CAMPUS_LABELS = [
  labelAt('yia', 'YIA · 康本國際學術園', 679.5, 2092.0, 46.0, 1),
  labelAt('architecture', 'Lee Shau Kee Architecture Building · 李兆基建築學大樓', 751.5, 2099.7, 22.0, 2),
  labelAt('lee-shu-pui', 'Lee Shu Pui Hall · 利樹培堂', 672.47, 2008.96, 29.7, 3),
  labelAt('staff-quarters-s', 'Chung Chi Staff Quarters S', 709.75, 2020.32, 12.5, 4),
  labelAt('lake', 'Lake Ad Excellentiam · 未圓湖', 516.0, 2142.0, 4.7, 2),
  labelAt('pavilion', 'Lions Pavilion · 獅子亭', 496.62, 2120.83, 6.4, 3),
  labelAt('arch', 'Arched Bridge', 474.0, 2141.5, 5.9, 4),
  labelAt('crooked', 'Crooked Bridge · 九曲橋', 572.0, 2152.0, 5.0, 5),
  labelAt('chapel', 'Chung Chi College Chapel', 259.0, 2128.5, 28.1, 6),
  labelAt('stadium', 'Lingnan Stadium', 504.9, 2242.8, 9.0, 7),
  labelAt('haddon-cave', 'Haddon-Cave Sports Field', 770.95, 1819.36, 8.0, 8),
  labelAt('sports-tennis', 'University Tennis Courts 3–5', SPORTS_COURTS.e, SPORTS_COURTS.s, 6, 9),
  labelAt('sports-centre', 'University Sports Centre', 681, 1841, 11.0, 9),
  labelAt('ming-hua', 'Ming Hua Tang', 608.38, 1970.5, 16.0, 10),
  labelAt('chung-chi-tang', 'Chung Chi Tang', 542.5, 2053.5, 10.0, 11),
];

export function createLowerCampusLandmarks(THREE, helpers = {}) {
  const { toScene, getGroundY, lake } = resolveHelpers(helpers);
  const mats = makeMaterials(THREE);
  const root = new THREE.Group();
  root.name = 'cuhk-lower-campus-landmarks';

  const lakeEdge = buildLakeEdge(THREE, mats, toScene, getGroundY, lake);
  root.add(lakeEdge);
  root.add(buildLakesideTrees(THREE, mats, toScene, getGroundY));
  root.add(buildArchBridge(THREE, mats, toScene, getGroundY));
  root.add(buildCrookedBridge(THREE, mats, toScene, getGroundY));
  root.add(buildPavilion(THREE, mats, toScene, getGroundY));
  root.add(buildChapel(THREE, mats, toScene, getGroundY));
  root.add(buildYIA(THREE, mats, toScene, getGroundY));
  root.add(buildYiaWings(THREE, mats, toScene, getGroundY));
  root.add(buildWuHoManYuen(THREE, mats, getGroundY));
  root.add(buildArchitectureBuilding(THREE, mats, toScene, getGroundY));
  root.add(buildYiaNeighbours(THREE, mats, getGroundY));
  root.add(buildStadium(THREE, mats, toScene, getGroundY));
  root.add(buildFieldAnnex(THREE, mats, getGroundY));
  root.add(buildHaddonCaveField(THREE, mats, toScene, getGroundY));
  addResearchBuildings(THREE, root, mats, getGroundY);
  root.add(buildSportsCourts(THREE, getGroundY));
  root.add(buildUniversitySportsCentre(THREE, mats, getGroundY));
  root.add(buildLowerCampusHostels(THREE, mats, getGroundY));
  root.add(buildMissionHalls(THREE, mats, getGroundY));
  for (const site of GYM_ROW) root.add(buildGymRowHall(THREE, mats, getGroundY, site));
  root.add(buildServiceBuilding(THREE, mats, getGroundY, ESTATES_OFFICE));
  for (const site of STATION_SITES) root.add(buildServiceBuilding(THREE, mats, getGroundY, site));
  root.add(buildCytArrivalPlaza(THREE, mats, toScene, getGroundY));
  root.add(buildCuhkmcApron(THREE, mats, toScene, getGroundY));
  root.add(buildHyattGardenTerrace(THREE, mats, toScene, getGroundY));
  root.add(buildMorningsideSurrounds(THREE, mats, toScene, getGroundY));

  const labels = LOWER_CAMPUS_LABELS.map((label) => {
    const x = label.pos[0];
    const z = label.pos[2];
    const ground = getGroundY(x, z);
    const lift = label.id === 'yia' ? 40
      : label.id === 'architecture' ? 20
      : label.id === 'lee-shu-pui' ? 20
      : label.id === 'staff-quarters-s' ? 10
      : label.id === 'chapel' ? 16
      : label.id === 'stadium' ? 10
      : 6;
    return { ...label, pos: [x, ground + lift, z] };
  });

  root.userData.labels = labels;
  root.userData.exclusions = LOWER_CAMPUS_EXCLUSIONS;
  root.userData.getGroundY = getGroundY;
  return root;
}

export { surveyToScene as lowerCampusSurveyToScene };
