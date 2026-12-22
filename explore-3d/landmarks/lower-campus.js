/**
 * Cartoon-3D hero landmarks for CUHK Lower Campus and Chung Chi College.
 * Standalone Three.js ES module. Scene transform matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 */

const SCALE = 0.55;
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

const TRACK_RING = [
  [459.3, 2193.5], [461.1, 2246.0], [463.1, 2295.3], [465.6, 2305.9], [467.9, 2312.1],
  [471.3, 2318.4], [477.3, 2325.2], [485.0, 2328.9], [494.6, 2332.8], [508.6, 2334.1],
  [519.9, 2332.0], [532.2, 2327.0], [537.6, 2323.2], [544.7, 2316.2], [548.0, 2308.7],
  [549.5, 2302.7], [550.5, 2293.5], [548.4, 2243.2], [546.8, 2190.9], [545.9, 2183.5],
  [543.6, 2177.3], [540.2, 2171.0], [533.1, 2162.8], [524.6, 2156.7], [514.9, 2152.8],
  [501.6, 2151.4], [489.5, 2153.6], [477.9, 2159.5], [470.5, 2166.1], [464.9, 2174.1],
  [461.7, 2181.4], [460.2, 2187.4],
];

const YIA = { e: 679.5, s: 2092.0, angle: -21 };
const CHAPEL = { e: 259.0, s: 2128.5, angle: 6.5 };
const PAVILION = { e: 496.62, s: 2120.83 };
const ARCH = [[474, 2133], [474, 2150]];
const CROOKED = [[551, 2168], [569, 2162], [573, 2141], [595, 2133]];
const STADIUM = { e: 504.9, s: 2242.8 };
const HALL = { e: 436.2, s: 2248.0 };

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
  });
}

function addMesh(group, mesh, cast = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function box(THREE, w, h, d, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

function cyl(THREE, rTop, rBot, h, material, x, y, z, segs = 16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), material);
  mesh.position.set(x, y, z);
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

function makeMaterials(THREE) {
  return {
    sandstone: mat(THREE, 0xe2d0b4, { roughness: 0.82 }),
    cream: mat(THREE, 0xf0e6d4, { roughness: 0.74 }),
    ivory: mat(THREE, 0xf6efe2, { roughness: 0.7 }),
    terracotta: mat(THREE, 0xc46a45, { roughness: 0.68 }),
    clay: mat(THREE, 0xb85a3a, { roughness: 0.7 }),
    roof: mat(THREE, 0xcfc3b0, { roughness: 0.8 }),
    trim: mat(THREE, 0xd9cbb6, { roughness: 0.62 }),
    glass: mat(THREE, 0x7eafc4, { roughness: 0.12, metalness: 0.22, transparent: true, opacity: 0.72, depthWrite: false }),
    glassDeep: mat(THREE, 0x4f87a0, { roughness: 0.16, metalness: 0.18, transparent: true, opacity: 0.78, depthWrite: false }),
    stone: mat(THREE, 0xcfc6b4, { roughness: 0.8 }),
    stoneDark: mat(THREE, 0xb7ad9a, { roughness: 0.84 }),
    paving: mat(THREE, 0xded5bf, { roughness: 0.86 }),
    rail: mat(THREE, 0xe8e4d6, { roughness: 0.55 }),
    red: mat(THREE, 0xa83527, { roughness: 0.58 }),
    jade: mat(THREE, 0x47794e, { roughness: 0.56 }),
    jadeLite: mat(THREE, 0x54865b, { roughness: 0.56 }),
    grass: mat(THREE, 0x6f9a4e, { roughness: 0.9, polygonOffset: true }),
    grassLite: mat(THREE, 0x7eaa58, { roughness: 0.9, polygonOffset: true }),
    track: mat(THREE, 0xc45c38, { roughness: 0.72, polygonOffset: true }),
    lane: mat(THREE, 0xf0e2c8, { roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    water: mat(THREE, 0x6aa8b8, { roughness: 0.22, metalness: 0.08, transparent: true, opacity: 0.9, polygonOffset: true }),
    willow: mat(THREE, 0x7eaa62, { roughness: 0.88 }),
    willowDeep: mat(THREE, 0x5d8a4c, { roughness: 0.88 }),
    trunk: mat(THREE, 0x6b4a2e, { roughness: 0.9 }),
    canopy: mat(THREE, 0xe8dcc4, { roughness: 0.55 }),
    seat: mat(THREE, 0xd8c4a4, { roughness: 0.76 }),
    metal: mat(THREE, 0xc5ccd2, { roughness: 0.38, metalness: 0.28 }),
    line: mat(THREE, 0xf4efe2, { roughness: 0.55, polygonOffset: true }),
  };
}

function buildYIA(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'yia-yasumoto';
  const pad = footprintGround(toScene, getGroundY, [
    [633, 2092], [745, 2010], [768, 2032], [681, 2128], [640, 2114],
  ]);
  const [x, z] = toScene(YIA.e, YIA.s);
  g.position.set(x, pad.y, z);
  g.rotation.y = THREE.MathUtils.degToRad(YIA.angle);

  // Cultural plaza and stepped sandstone podium.
  addMesh(g, box(THREE, 52, 0.28, 40, mats.paving, 0, 0.14, 2), false);
  addMesh(g, box(THREE, 46, 2.4, 34, mats.sandstone, 0, 1.34, 0));
  addMesh(g, box(THREE, 40, 2.2, 28, mats.cream, -1.2, 3.64, -0.6));
  addMesh(g, box(THREE, 34, 2.0, 23, mats.sandstone, -2.0, 5.74, -1.1));
  addMesh(g, box(THREE, 46.4, 0.18, 34.4, mats.trim, 0, 2.58, 0), false);
  addMesh(g, box(THREE, 40.4, 0.16, 28.4, mats.trim, -1.2, 4.78, -0.6), false);
  addMesh(g, box(THREE, 34.4, 0.16, 23.4, mats.trim, -2.0, 6.78, -1.1), false);

  // Roof gardens on the stepped terraces.
  addMesh(g, box(THREE, 8.5, 0.22, 6.2, mats.grassLite, 14.5, 2.78, 10.5), false);
  addMesh(g, box(THREE, 7.2, 0.22, 5.4, mats.grass, -15.5, 4.96, 8.2), false);
  addMesh(g, box(THREE, 6.4, 0.22, 4.8, mats.grassLite, 12.2, 6.96, -7.4), false);

  // Teaching slab with cream grid and glass-blue bays.
  addMesh(g, box(THREE, 17.6, 27.4, 12.2, mats.ivory, 5.0, 20.6, -1.6));
  addMesh(g, box(THREE, 18.2, 0.48, 12.8, mats.trim, 5.0, 34.5, -1.6), false);
  addMesh(g, box(THREE, 7.4, 1.6, 5.0, mats.sandstone, 8.8, 35.5, -1.4));
  for (let i = 0; i < 7; i++) {
    const y = 8.8 + i * 3.55;
    addMesh(g, box(THREE, 17.9, 0.2, 12.5, mats.cream, 5.0, y + 3.2, -1.6), false);
    addMesh(g, box(THREE, 16.2, 2.05, 0.12, mats.glassDeep, 5.0, y + 1.55, 4.6), false);
    addMesh(g, box(THREE, 16.2, 2.05, 0.12, mats.glass, 5.0, y + 1.55, -7.8), false);
    addMesh(g, box(THREE, 0.12, 2.05, 10.8, mats.glassDeep, 13.9, y + 1.55, -1.6), false);
    addMesh(g, box(THREE, 17.8, 0.12, 0.42, mats.terracotta, 5.0, y + 2.7, 4.85), false);
  }
  for (let i = 0; i <= 7; i++) {
    addMesh(g, box(THREE, 0.32, 26.2, 0.42, mats.cream, -3.2 + i * 2.35, 20.4, 4.85), false);
  }
  const bow = new THREE.Mesh(
    new THREE.CylinderGeometry(8.8, 9.1, 26.4, 22, 1, false, -Math.PI * 0.18, Math.PI * 0.72),
    mats.glass
  );
  bow.position.set(5.0, 20.4, 1.4);
  addMesh(g, bow, false);

  // Curved glazed atrium facing the station / lower campus.
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(7.4, 7.6, 16.8, 28, 1, false, Math.PI * 0.08, Math.PI * 1.05),
    mats.glass
  );
  drum.position.set(-10.6, 10.6, 10.4);
  drum.rotation.y = Math.PI * 0.18;
  addMesh(g, drum, false);
  const drumCore = new THREE.Mesh(
    new THREE.CylinderGeometry(6.7, 6.9, 16.2, 24, 1, false, Math.PI * 0.1, Math.PI * 1.0),
    mats.glassDeep
  );
  drumCore.position.copy(drum.position);
  drumCore.rotation.y = drum.rotation.y;
  addMesh(g, drumCore, false);
  for (let j = 0; j < 9; j++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(7.72, 0.11, 6, 28, Math.PI * 1.05),
      mats.terracotta
    );
    ring.rotation.x = Math.PI / 2;
    ring.rotation.z = Math.PI * 0.08 + drum.rotation.y;
    ring.position.set(-10.6, 3.4 + j * 1.7, 10.4);
    addMesh(g, ring, false);
  }
  addMesh(g, cyl(THREE, 7.9, 7.9, 0.38, mats.ivory, -10.6, 19.15, 10.4, 24));

  // Sandstone / terracotta louvers on the west teaching wing.
  addMesh(g, box(THREE, 12.5, 14.8, 16.4, mats.sandstone, -12.8, 14.2, -4.6));
  for (let i = 0; i < 8; i++) {
    addMesh(g, box(THREE, 12.8, 0.18, 0.55, mats.terracotta, -12.8, 8.0 + i * 1.7, 3.85), false);
    addMesh(g, box(THREE, 0.55, 0.18, 16.6, mats.clay, -19.2, 8.0 + i * 1.7, -4.6), false);
  }

  // Entrance canopy and stair toward University Station.
  addMesh(g, box(THREE, 12.4, 0.28, 6.2, mats.canopy, -2.4, 4.55, 16.6));
  addMesh(g, box(THREE, 0.28, 3.4, 0.28, mats.metal, -7.8, 2.7, 18.8), false);
  addMesh(g, box(THREE, 0.28, 3.4, 0.28, mats.metal, 3.0, 2.7, 18.8), false);
  addMesh(g, box(THREE, 10.6, 2.6, 0.12, mats.glass, -2.4, 2.5, 14.9), false);
  for (let i = 0; i < 6; i++) {
    addMesh(g, box(THREE, 11.2, 0.22, 0.85, mats.stone, -2.4, 0.2 + i * 0.28, 19.4 - i * 0.7), false);
  }

  g.userData.anchor = [x, pad.y + 38, z];
  return g;
}

function buildChapel(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'chung-chi-chapel';
  const ring = [[278.8, 2126.2], [241.3, 2115.6], [238.7, 2136.5], [275.3, 2140.7]];
  const pad = footprintGround(toScene, getGroundY, ring);
  const [x, z] = toScene(CHAPEL.e, CHAPEL.s);
  g.position.set(x, pad.y, z);
  g.rotation.y = THREE.MathUtils.degToRad(CHAPEL.angle);

  addMesh(g, box(THREE, 20.4, 0.28, 11.6, mats.paving, 0, 0.12, 0), false);
  addMesh(g, box(THREE, 19.6, 6.4, 10.9, mats.cream, 0, 3.4, 0));
  addMesh(g, box(THREE, 20.2, 0.28, 11.5, mats.trim, 0, 6.7, 0), false);
  addMesh(g, box(THREE, 19.9, 3.6, 11.2, mats.ivory, 0, 8.6, 0));
  addMesh(g, box(THREE, 20.6, 0.55, 11.9, mats.roof, 0, 10.6, 0));
  addMesh(g, box(THREE, 21.0, 0.22, 12.3, mats.terracotta, 0, 10.95, 0), false);
  addMesh(g, box(THREE, 4.2, 1.1, 4.2, mats.sandstone, 8.4, 11.3, 0));
  addMesh(g, cyl(THREE, 0.18, 0.18, 2.4, mats.metal, 8.4, 13.0, 0, 8));
  addMesh(g, box(THREE, 1.3, 0.12, 0.12, mats.metal, 8.4, 13.7, 0), false);

  // Concrete screen bands: T-blocks below, interlocking lights above.
  for (const side of [-1, 1]) {
    addMesh(g, box(THREE, 19.2, 2.7, 0.12, mats.glassDeep, 0, 2.0, side * 5.52), false);
    addMesh(g, box(THREE, 19.2, 1.3, 0.12, mats.glass, 0, 7.55, side * 5.58), false);
    for (let i = 0; i < 12; i++) {
      addMesh(g, box(THREE, 0.22, 4.4, 0.28, mats.ivory, -8.8 + i * 1.6, 3.3, side * 5.62), false);
    }
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 10; c++) {
        addMesh(
          g,
          box(THREE, 0.7, 0.12, 0.16, mats.cream, -8.2 + c * 1.7, 8.0 + r * 0.7, side * 5.66),
          false
        );
      }
    }
  }
  addMesh(g, box(THREE, 3.4, 3.2, 0.16, mats.glassDeep, 0, 1.9, 5.55), false);
  addMesh(g, box(THREE, 4.6, 0.18, 2.2, mats.canopy, 0, 3.7, 6.5));
  g.userData.anchor = [x, pad.y + 13.5, z];
  return g;
}

function buildPavilion(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'lions-pavilion';
  placeSurvey(g, toScene, getGroundY, PAVILION.e, PAVILION.s, 0.02);
  addMesh(g, cyl(THREE, 2.15, 2.2, 0.2, mats.stone, 0, 0.1, 0, 24));
  addMesh(g, cyl(THREE, 1.95, 1.95, 0.08, mats.paving, 0, 0.22, 0, 24), false);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    addMesh(g, cyl(THREE, 0.13, 0.14, 1.7, mats.red, Math.cos(a) * 1.55, 1.05, Math.sin(a) * 1.55, 10));
  }
  addMesh(g, cyl(THREE, 2.05, 2.2, 0.22, mats.red, 0, 1.98, 0, 20));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.28, 1.35, 20), mats.jade);
  roof.position.y = 2.72;
  addMesh(g, roof);
  addMesh(g, cyl(THREE, 0.12, 0.16, 0.42, mats.jadeLite, 0, 3.5, 0, 8));
  addMesh(g, cyl(THREE, 0.28, 0.28, 0.12, mats.red, 0, 3.74, 0, 8), false);
  const [x, z] = toScene(PAVILION.e, PAVILION.s);
  g.userData.anchor = [x, g.position.y + 5.2, z];
  return g;
}

function addRailRun(THREE, group, mats, x0, z0, x1, z1, y, width) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  for (const side of [-1, 1]) {
    const ox = Math.cos(yaw) * side * width;
    const oz = -Math.sin(yaw) * side * width;
    const rail = box(THREE, 0.08, 0.08, len, mats.rail, (x0 + x1) / 2 + ox, y + 0.72, (z0 + z1) / 2 + oz);
    rail.rotation.y = yaw;
    addMesh(group, rail, false);
    const posts = Math.max(2, Math.round(len / 1.3));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      addMesh(
        group,
        box(THREE, 0.1, 0.78, 0.1, mats.stone, x0 + dx * t + ox, y + 0.4, z0 + dz * t + oz),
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
  const base = Math.max(y0, y1, 0.15);
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  const segs = 18;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const tm = (t0 + t1) / 2;
    const rise = 1.05 * Math.sin(Math.PI * tm);
    const slab = box(THREE, 1.9, 0.16, len / segs + 0.04, mats.paving, 0, 0, 0);
    slab.position.set(x0 + dx * tm, base + 0.42 + rise, z0 + dz * tm);
    slab.rotation.y = yaw;
    addMesh(g, slab);
    const soffit = box(THREE, 1.7, 0.18, len / segs + 0.02, mats.stoneDark, 0, 0, 0);
    soffit.position.set(x0 + dx * tm, base + 0.18 + rise * 0.35, z0 + dz * tm);
    soffit.rotation.y = yaw;
    addMesh(g, soffit, false);
  }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(len * 0.42, 0.16, 8, 18, Math.PI), mats.stone);
  arch.position.set((x0 + x1) / 2, base + 0.08, (z0 + z1) / 2);
  arch.rotation.y = yaw + Math.PI / 2;
  arch.rotation.z = Math.PI;
  addMesh(g, arch);
  addRailRun(THREE, g, mats, x0, z0, x1, z1, base + 0.95, 0.92);
  g.userData.anchor = [(x0 + x1) / 2, base + 3.2, (z0 + z1) / 2];
  return g;
}

function buildCrookedBridge(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'crooked-bridge';
  let maxY = 0;
  for (let i = 0; i < CROOKED.length - 1; i++) {
    const [x0, z0] = toScene(CROOKED[i][0], CROOKED[i][1]);
    const [x1, z1] = toScene(CROOKED[i + 1][0], CROOKED[i + 1][1]);
    const y = Math.max(getGroundY(x0, z0), getGroundY(x1, z1), 0.2) + 0.62;
    maxY = Math.max(maxY, y);
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    const deck = box(THREE, 1.7, 0.16, len, mats.paving, (x0 + x1) / 2, y, (z0 + z1) / 2);
    deck.rotation.y = yaw;
    addMesh(g, deck);
    const wall = box(THREE, 1.85, 0.28, len, mats.stone, (x0 + x1) / 2, y - 0.18, (z0 + z1) / 2);
    wall.rotation.y = yaw;
    addMesh(g, wall, false);
    addRailRun(THREE, g, mats, x0, z0, x1, z1, y, 0.82);
    if (i > 0) {
      addMesh(g, box(THREE, 2.9, 0.16, 2.9, mats.ivory, x0, y, z0));
      addMesh(g, cyl(THREE, 0.28, 0.32, 0.7, mats.stoneDark, x0, y - 0.4, z0, 8));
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
  waterY = Math.max(0.12, waterY + 0.18);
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
  water.position.y = waterY;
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
    const coping = box(THREE, 0.55, 0.18, len + 0.06, mats.stone, mx, Math.max(ground, waterY) + 0.16, mz);
    coping.rotation.y = yaw;
    addMesh(g, coping, false);
    const walk = box(THREE, 1.15, 0.07, len + 0.03, mats.paving, mx, Math.max(ground, waterY) + 0.26, mz);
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
  addMesh(tree, cyl(THREE, 0.12, 0.2, 1.7, mats.trunk, 0, 0.85, 0, 7));
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.35, 8, 6), mats.willow);
  crown.position.y = 2.25;
  crown.scale.set(1.25, 0.7, 1.25);
  addMesh(tree, crown);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const hang = new THREE.Mesh(new THREE.SphereGeometry(0.38, 6, 5), i % 2 ? mats.willow : mats.willowDeep);
    hang.position.set(Math.cos(a) * 1.05, 1.15, Math.sin(a) * 1.05);
    hang.scale.set(0.7, 2.1, 0.7);
    addMesh(tree, hang, false);
  }
  group.add(tree);
}

function buildWillows(THREE, mats, toScene, getGroundY, lake) {
  const g = new THREE.Group();
  g.name = 'lakeside-willows';
  const spots = [
    [448, 2148, 1.05], [470, 2102, 0.95], [520, 2098, 1.1], [568, 2110, 1.0],
    [590, 2148, 0.92], [588, 2208, 1.08], [572, 2250, 0.98], [548, 2164, 0.9],
    [500, 2156, 1.12], [442, 2134, 0.88], [530, 2144, 0.86], [455, 2168, 1.0],
  ];
  for (const [e, s, sc] of spots) {
    const [x, z] = toScene(e, s);
    addWillow(THREE, mats, g, x, getGroundY(x, z), z, sc);
  }
  void lake;
  return g;
}

function ringCentroid(ring) {
  return [
    ring.reduce((s, p) => s + p[0], 0) / ring.length,
    ring.reduce((s, p) => s + p[1], 0) / ring.length,
  ];
}

function buildStadium(THREE, mats, toScene, getGroundY) {
  const g = new THREE.Group();
  g.name = 'lingnan-stadium';
  const pad = footprintGround(toScene, getGroundY, TRACK_RING);
  const [ce, cs] = ringCentroid(TRACK_RING);
  const [x, z] = toScene(ce, cs);
  g.position.set(x, pad.y + 0.06, z);

  const shape = new THREE.Shape();
  TRACK_RING.forEach((p, i) => {
    const [sx, sz] = toScene(p[0], p[1]);
    if (i === 0) shape.moveTo(sx - x, -(sz - z));
    else shape.lineTo(sx - x, -(sz - z));
  });
  shape.closePath();
  const track = new THREE.Mesh(new THREE.ShapeGeometry(shape), mats.track);
  track.rotateX(-Math.PI / 2);
  track.position.y = 0.04;
  track.receiveShadow = true;
  g.add(track);

  // Inner grass field, slightly inset from the running track.
  addMesh(g, box(THREE, 42.5, 0.08, 86.0, mats.grass, 0.2, 0.1, 0.4), false);
  addMesh(g, box(THREE, 28.5, 0.05, 48.0, mats.grassLite, 0.2, 0.15, 0.2), false);
  addMesh(g, box(THREE, 28.5, 0.02, 0.18, mats.line, 0.2, 0.19, 0.2), false);
  addMesh(g, box(THREE, 0.18, 0.02, 48.0, mats.line, 0.2, 0.19, 0.2), false);
  const circle = new THREE.Mesh(new THREE.RingGeometry(4.4, 4.62, 28), mats.line);
  circle.rotateX(-Math.PI / 2);
  circle.position.set(0.2, 0.2, 0.2);
  g.add(circle);

  // Lane stripes following the long sides of the track.
  for (let lane = 0; lane < 4; lane++) {
    const inset = 1.15 + lane * 0.72;
    addMesh(g, box(THREE, 0.08, 0.02, 78, mats.lane, -24.6 + inset, 0.08, 0.2), false);
    addMesh(g, box(THREE, 0.08, 0.02, 78, mats.lane, 24.4 - inset, 0.08, 0.2), false);
  }

  // Covered tiered grandstand on the east side, facing University Station.
  const stand = new THREE.Group();
  stand.position.set(28.6, 0, 1.5);
  for (let i = 0; i < 6; i++) {
    addMesh(stand, box(THREE, 3.1, 0.55, 34 - i * 0.4, mats.seat, i * 0.85, 0.4 + i * 0.55, 0));
    addMesh(stand, box(THREE, 3.1, 0.12, 34.2 - i * 0.4, mats.terracotta, i * 0.85, 0.7 + i * 0.55, 0), false);
  }
  addMesh(stand, box(THREE, 8.4, 0.22, 36.2, mats.canopy, 2.4, 5.15, 0));
  addMesh(stand, box(THREE, 8.6, 0.16, 36.4, mats.terracotta, 2.4, 5.34, 0), false);
  for (const zz of [-16.5, -8, 0, 8, 16.5]) {
    addMesh(stand, box(THREE, 0.22, 4.6, 0.22, mats.metal, 5.8, 2.7, zz), false);
    addMesh(stand, box(THREE, 0.22, 3.4, 0.22, mats.metal, -1.4, 2.1, zz), false);
  }
  addMesh(stand, box(THREE, 8.2, 2.4, 0.18, mats.cream, 2.4, 3.7, 18.1), false);
  addMesh(stand, box(THREE, 8.2, 2.4, 0.18, mats.cream, 2.4, 3.7, -18.1), false);
  g.add(stand);

  // Indoor Lingnan Stadium hall west of the track.
  const hall = new THREE.Group();
  const [hx, hz] = toScene(HALL.e, HALL.s);
  hall.position.set(hx - x, getGroundY(hx, hz) - g.position.y, hz - z);
  addMesh(hall, box(THREE, 9.2, 5.4, 16.6, mats.sandstone, 0, 2.7, 0));
  addMesh(hall, box(THREE, 9.6, 0.35, 17.0, mats.roof, 0, 5.55, 0));
  addMesh(hall, box(THREE, 8.4, 1.6, 0.1, mats.glass, 0, 3.4, 8.35), false);
  addMesh(hall, box(THREE, 4.2, 0.16, 2.4, mats.canopy, 0, 3.3, 9.3));
  g.add(hall);

  g.userData.anchor = [x, pad.y + 8.5, z];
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
  {
    id: 'yia',
    name: 'Yasumoto International Academic Park',
    surveyBox: [628, 2006, 772, 2132],
    surveyRing: [
      [633, 2092], [682, 2061], [745, 2010], [768, 2032], [730, 2071],
      [681, 2124], [640, 2114], [632, 2092],
    ],
    sceneBox: sceneBoxFromSurvey([628, 2006, 772, 2132]),
  },
  {
    id: 'chapel',
    name: 'Chung Chi College Chapel',
    surveyBox: [236, 2112, 282, 2144],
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
  {
    id: 'lingnan-hall',
    name: 'Lingnan Stadium indoor hall',
    surveyBox: [424, 2228, 448, 2268],
    surveyRing: [[429.1, 2263.6], [444.3, 2263.0], [443.1, 2232.6], [427.9, 2233.2]],
    sceneBox: sceneBoxFromSurvey([424, 2228, 448, 2268]),
  },
];

export const LOWER_CAMPUS_LABELS = [
  labelAt('yia', 'YIA · 康本國際學術園', 679.5, 2092.0, 46.0, 1),
  labelAt('lake', 'Lake Ad Excellentiam · 未圓湖', 516.0, 2142.0, 4.7, 2),
  labelAt('pavilion', 'Lions Pavilion · 獅子亭', 496.62, 2120.83, 6.4, 3),
  labelAt('arch', 'Arched Bridge', 474.0, 2141.5, 5.9, 4),
  labelAt('crooked', 'Crooked Bridge · 九曲橋', 572.0, 2152.0, 5.0, 5),
  labelAt('chapel', 'Chung Chi College Chapel', 259.0, 2128.5, 28.1, 6),
  labelAt('stadium', 'Lingnan Stadium', 504.9, 2242.8, 9.0, 7),
];

export function createLowerCampusLandmarks(THREE, helpers = {}) {
  const { toScene, getGroundY, lake } = resolveHelpers(helpers);
  const mats = makeMaterials(THREE);
  const root = new THREE.Group();
  root.name = 'cuhk-lower-campus-landmarks';

  const lakeEdge = buildLakeEdge(THREE, mats, toScene, getGroundY, lake);
  root.add(lakeEdge);
  root.add(buildWillows(THREE, mats, toScene, getGroundY, lake));
  root.add(buildArchBridge(THREE, mats, toScene, getGroundY));
  root.add(buildCrookedBridge(THREE, mats, toScene, getGroundY));
  root.add(buildPavilion(THREE, mats, toScene, getGroundY));
  root.add(buildChapel(THREE, mats, toScene, getGroundY));
  root.add(buildYIA(THREE, mats, toScene, getGroundY));
  root.add(buildStadium(THREE, mats, toScene, getGroundY));

  const labels = LOWER_CAMPUS_LABELS.map((label) => {
    const x = label.pos[0];
    const z = label.pos[2];
    const ground = getGroundY(x, z);
    const lift = label.id === 'yia' ? 40 : label.id === 'chapel' ? 14 : label.id === 'stadium' ? 10 : 6;
    return { ...label, pos: [x, ground + lift, z] };
  });

  root.userData.labels = labels;
  root.userData.exclusions = LOWER_CAMPUS_EXCLUSIONS;
  root.userData.getGroundY = getGroundY;
  return root;
}

export { surveyToScene as lowerCampusSurveyToScene };
