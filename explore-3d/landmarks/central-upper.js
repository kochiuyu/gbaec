/**
 * Cartoon-3D hero landmarks for CUHK Central Campus and Upper Campus.
 * Standalone Three.js ES module. Scene frame matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 * Survey coordinates are LAE/Explorer east-south metres.
 */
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

function exclusion(id, ring, extra = {}) {
  return {
    id,
    ring,
    scene: sceneAabbFromSurveyRing(ring),
    ...extra,
  };
}

/**
 * Generic OSM / survey extrusions the main map should hide so these hero
 * models stay unique. Rings are survey east-south metres. `scene` is the
 * matching axis-aligned box in Rev 91 scene units.
 */
export const CENTRAL_UPPER_EXCLUSIONS = [
  exclusion('university-library-main', [
    [23.0, 1721.6], [66.4, 1721.6], [66.4, 1757.7], [23.0, 1757.7],
  ]),
  exclusion('university-library-extension', [
    [-9.0, 1721.7], [24.0, 1721.7], [24.0, 1757.9], [-9.0, 1757.9],
  ]),
  exclusion('university-library-entrance', ringBox(65.6, 1736.6, 75.4, 1745.4)),
  exclusion('university-library-north-terrace', ringBox(-9.2, 1703.6, 64.4, 1722.4)),
  exclusion('lee-shau-kee-building', [
    [-123.0, 1703.2], [-44.0, 1703.2], [-44.0, 1778.6], [-56.4, 1778.6],
    [-56.4, 1763.0], [-68.0, 1763.0], [-68.0, 1720.2], [-123.0, 1720.2],
  ]),
  exclusion('science-centre-south-wing', [
    [302.6, 1721.6], [442.4, 1721.6], [442.4, 1758.4], [302.6, 1758.4],
  ]),
  exclusion('science-centre-north-wing', ringBox(309.6, 1704.6, 427.4, 1725.4)),
  exclusion('science-centre-south-block', ringBox(309.6, 1754.6, 422.4, 1774.4)),
  exclusion('science-centre-lecture-hall', [
    [341.6, 1720.6], [377.4, 1720.6], [377.4, 1753.4], [341.6, 1753.4],
  ]),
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
  labelAt('gate', 'Gate of Wisdom', 91, 1740, 10, { band: 'mid', priority: 3 }),
  labelAt('library', 'University Library', 44.5, 1739.5, 16, { band: 'mid', priority: 5 }),
  labelAt('science', 'Science Centre', 353, 1743, 16, { band: 'mid', priority: 10 }),
  labelAt('lsk', 'Lee Shau Kee Building', -56.9, 1734.2, 20, { band: 'mid', priority: 11 }),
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
    ...opts.extra,
  });
}

function glass(THREE, color = 0x7aa8b8, opacity = 0.72) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.18,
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

function cyl(THREE, parent, rTop, rBot, h, material, x, y, z, segs = 12, cast = true) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), material);
  mesh.position.set(x, y, z);
  return addMesh(parent, mesh, cast);
}

function windowBand(THREE, parent, mats, w, d, y, thick = 0.08) {
  box(THREE, parent, w + 0.04, 0.72, thick, mats.glass, 0, y, d / 2 + 0.03, false);
  box(THREE, parent, w + 0.04, 0.72, thick, mats.glass, 0, y, -d / 2 - 0.03, false);
  box(THREE, parent, thick, 0.72, d + 0.04, mats.glass, w / 2 + 0.03, y, 0, false);
  box(THREE, parent, thick, 0.72, d + 0.04, mats.glass, -w / 2 - 0.03, y, 0, false);
}

function roofTrim(THREE, parent, mats, w, d, y) {
  box(THREE, parent, w + 0.28, 0.16, d + 0.28, mats.trim, 0, y, 0, false);
  box(THREE, parent, w + 0.08, 0.1, d + 0.08, mats.roof, 0, y + 0.12, 0, false);
}

function makePalette(THREE) {
  return {
    cream: mat(THREE, 0xe6e0d4, { roughness: 0.74 }),
    sand: mat(THREE, 0xd9cfc0, { roughness: 0.76 }),
    stone: mat(THREE, 0xcfc6b4, { roughness: 0.8 }),
    warm: mat(THREE, 0xe4d3bc, { roughness: 0.72 }),
    terracotta: mat(THREE, 0xc47a52, { roughness: 0.7 }),
    brick: mat(THREE, 0xb56a4a, { roughness: 0.74 }),
    trim: mat(THREE, 0xcfc6b8, { roughness: 0.7 }),
    roof: mat(THREE, 0xb7b0a4, { roughness: 0.82 }),
    slate: mat(THREE, 0x5c656c, { roughness: 0.62 }),
    darkSlate: mat(THREE, 0x3e474e, { roughness: 0.48, metalness: 0.12 }),
    bronze: mat(THREE, 0x8b6746, { roughness: 0.42, metalness: 0.38 }),
    bronzeLite: mat(THREE, 0xb08d57, { roughness: 0.38, metalness: 0.42 }),
    gold: mat(THREE, 0xc4a15a, { roughness: 0.36, metalness: 0.46 }),
    glass: glass(THREE, 0x7aa8b8, 0.78),
    glassDeep: glass(THREE, 0x4e7384, 0.86),
    glassLite: glass(THREE, 0x9ec4d0, 0.62),
    pave: mat(THREE, 0xd8cbb4, { roughness: 0.9 }),
    paveLite: mat(THREE, 0xe6d7be, { roughness: 0.88 }),
    step: mat(THREE, 0xcbb89a, { roughness: 0.86 }),
    lawn: mat(THREE, 0x7d955c, { roughness: 0.92 }),
    leaf: mat(THREE, 0x6f9a58, { roughness: 0.86 }),
    leafDark: mat(THREE, 0x5d8a4c, { roughness: 0.86 }),
    bark: mat(THREE, 0x6b4a2e, { roughness: 0.9 }),
    water: new THREE.MeshStandardMaterial({
      color: 0x6aa8b8,
      roughness: 0.12,
      metalness: 0.18,
      transparent: true,
      opacity: 0.82,
    }),
    skyMirror: new THREE.MeshStandardMaterial({
      color: 0x9fd0dc,
      roughness: 0.04,
      metalness: 0.55,
      transparent: true,
      opacity: 0.88,
      emissive: 0x3d6d78,
      emissiveIntensity: 0.12,
    }),
    concrete: mat(THREE, 0xc9c3b6, { roughness: 0.8 }),
    tower: mat(THREE, 0xd4cbbd, { roughness: 0.72 }),
    towerEdge: mat(THREE, 0xe3dbca, { roughness: 0.68 }),
    bamboo: mat(THREE, 0x8a9e54, { roughness: 0.84 }),
  };
}

function addTree(THREE, parent, mats, x, y, z, scale = 1) {
  const trunk = cyl(THREE, parent, 0.1 * scale, 0.16 * scale, 1.35 * scale, mats.bark, x, y + 0.68 * scale, z, 6);
  const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05 * scale, 0), scale > 1.05 ? mats.leafDark : mats.leaf);
  leaf.position.set(x, y + 1.72 * scale, z);
  leaf.scale.set(1, 0.86, 1);
  addMesh(parent, leaf, true);
  return trunk;
}

function buildMall(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'university-mall';
  const yMall = getGroundY(...surveyToScene(191, 1738));

  // Stepped avenue from Science Centre west toward the library terrace.
  for (let east = 108; east <= 304; east += 8) {
    const south = 1738.2 + (east - 106) * 0.003;
    const [x, z] = surveyToScene(east + 4, south);
    const y = getGroundY(x, z);
    const rise = (east - 108) * 0.012;
    box(THREE, g, 8 * SCALE + 0.06, 0.14, 16.8 * SCALE, mats.pave, x, y + 0.1 + rise * 0.02, z, false);
    box(THREE, g, 8 * SCALE - 0.15, 0.05, 11.4 * SCALE, mats.paveLite, x, y + 0.19 + rise * 0.02, z, false);
  }

  // Forum plaza and library approach steps.
  for (let i = 0; i < 7; i++) {
    const east = 68 + i * 5.2;
    const [x, z] = surveyToScene(east, 1740);
    const y = getGroundY(x, z);
    box(THREE, g, 5.0 * SCALE, 0.16, 28 * SCALE, i % 2 ? mats.step : mats.paveLite, x, y + 0.1 + i * 0.07, z, false);
  }
  const [px, pz] = surveyToScene(86, 1740);
  const py = getGroundY(px, pz);
  box(THREE, g, 22 * SCALE, 0.12, 32 * SCALE, mats.paveLite, px, py + 0.18, pz, false);

  // Flanking beds and avenue trees.
  for (const side of [-1, 1]) {
    for (let east = 112; east <= 296; east += 18) {
      const south = 1738.2 + (east - 106) * 0.003 + side * 9.4;
      const [x, z] = surveyToScene(east, south);
      const y = getGroundY(x, z);
      box(THREE, g, 14 * SCALE, 0.08, 2.4 * SCALE, mats.lawn, x, y + 0.1, z, false);
      addTree(THREE, g, mats, x, y + 0.12, z, 1.55 + ((east / 18) % 3) * 0.12);
    }
  }

  // Low forum seat walls.
  for (const side of [-1, 1]) {
    const [x, z] = surveyToScene(128, 1738 + side * 14);
    const y = getGroundY(x, z);
    box(THREE, g, 18 * SCALE, 0.42, 0.38, mats.stone, x, y + 0.32, z);
  }

  g.userData.groundY = yMall;
  return g;
}

function buildGateOfWisdom(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'gate-of-wisdom';
  const [x, z] = surveyToScene(91, 1740);
  const y = getGroundY(x, z);
  g.position.set(x, y, z);

  // Beacon / 烽火台 stepped plinth.
  const steps = [
    [11.2, 11.2, 0.28, 0.14, mats.stone],
    [9.4, 9.4, 0.26, 0.4, mats.sand],
    [7.6, 7.6, 0.24, 0.64, mats.warm],
    [5.8, 5.8, 0.22, 0.86, mats.paveLite],
  ];
  for (const [w, d, h, yy, material] of steps) {
    box(THREE, g, w * SCALE, h, d * SCALE, material, 0, yy, 0);
  }

  // Ju Ming bronze gate: two figures forming an angular arch, scaled to read
  // from the mall aerial without swallowing the library terrace.
  const bronze = mats.bronze;
  const bronzeLite = mats.bronzeLite;
  const s = 1.9;
  box(THREE, g, 0.78 * s, 2.7 * s, 0.58 * s, bronze, -1.22 * s, 1.05 + 1.35 * s, 0.1);
  box(THREE, g, 0.78 * s, 2.7 * s, 0.58 * s, bronze, 1.22 * s, 1.05 + 1.35 * s, -0.1);
  box(THREE, g, 0.62 * s, 1.25 * s, 0.5 * s, bronzeLite, -0.95 * s, 1.05 + 2.85 * s, 0.05);
  box(THREE, g, 0.62 * s, 1.25 * s, 0.5 * s, bronzeLite, 0.95 * s, 1.05 + 2.85 * s, -0.05);
  const lintel = box(THREE, g, 2.7 * s, 0.46 * s, 0.54 * s, mats.gold, 0, 1.05 + 3.45 * s, 0);
  lintel.rotation.z = 0.05;
  box(THREE, g, 0.74 * s, 0.74 * s, 0.5 * s, bronze, -1.22 * s, 1.05 + 2.7 * s, 0.1);
  box(THREE, g, 0.74 * s, 0.74 * s, 0.5 * s, bronze, 1.22 * s, 1.05 + 2.7 * s, -0.1);
  box(THREE, g, 0.38 * s, 0.38 * s, 0.38 * s, mats.gold, -1.22 * s, 1.05 + 3.25 * s, 0.1);
  box(THREE, g, 0.38 * s, 0.38 * s, 0.38 * s, mats.gold, 1.22 * s, 1.05 + 3.25 * s, -0.1);
  return g;
}

function buildLibrary(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'university-library';

  // Main modernist reading block facing the mall (east).
  const main = new THREE.Group();
  main.name = 'library-main';
  const [mx, mz] = surveyToScene(44.7, 1739.6);
  const my = getGroundY(mx, mz);
  main.position.set(mx, my, mz);
  const mw = 42.4 * SCALE;
  const md = 35.2 * SCALE;
  box(THREE, main, mw, 1.1, md, mats.stone, 0, 0.55, 0);
  box(THREE, main, mw - 0.3, 7.6, md - 0.3, mats.cream, 0, 4.7, 0);
  for (const yy of [2.3, 4.15, 6.0, 7.85]) windowBand(THREE, main, mats, mw - 0.3, md - 0.3, yy);
  // Glazed reading facade on the mall side.
  box(THREE, main, 0.18, 6.6, md - 1.8, mats.glassDeep, mw / 2 + 0.12, 4.55, 0, false);
  for (let i = -6; i <= 6; i++) {
    box(THREE, main, 0.1, 6.5, 0.12, mats.trim, mw / 2 + 0.16, 4.5, i * 1.35, false);
  }
  // Upper cantilever toward the mall.
  box(THREE, main, 7.2, 2.7, md - 0.8, mats.warm, mw / 2 + 2.8, 8.7, 0);
  box(THREE, main, 7.4, 0.2, md - 0.4, mats.trim, mw / 2 + 2.8, 10.12, 0, false);
  box(THREE, main, 7.0, 1.5, md - 1.6, mats.glassLite, mw / 2 + 2.85, 8.65, 0, false);
  roofTrim(THREE, main, mats, mw, md, 8.55);
  box(THREE, main, 8.4, 1.1, 6.2, mats.sand, -4, 9.4, 0);
  g.add(main);

  // Li Dak Sum Yip Yio Chin extension tower to the west.
  const tower = new THREE.Group();
  tower.name = 'library-extension';
  const [tx, tz] = surveyToScene(7.4, 1739.8);
  const ty = getGroundY(tx, tz);
  tower.position.set(tx, ty, tz);
  const tw = 31.6 * SCALE;
  const td = 35.4 * SCALE;
  box(THREE, tower, tw, 1.2, td, mats.stone, 0, 0.6, 0);
  box(THREE, tower, tw - 0.4, 21.4, td - 0.4, mats.sand, 0, 12.2, 0);
  for (let yy = 2.6; yy <= 21.4; yy += 2.15) windowBand(THREE, tower, mats, tw - 0.4, td - 0.4, yy, 0.07);
  roofTrim(THREE, tower, mats, tw, td, 23.05);
  box(THREE, tower, 6.2, 1.4, 5.4, mats.roof, 2.2, 24.0, -2);
  g.add(tower);

  // Front entrance terrace and canopy.
  const entry = new THREE.Group();
  entry.name = 'library-entrance';
  const [ex, ez] = surveyToScene(70.6, 1740.4);
  const ey = getGroundY(ex, ez);
  entry.position.set(ex, ey, ez);
  box(THREE, entry, 10.4 * SCALE, 0.22, 12.2 * SCALE, mats.paveLite, 0, 0.2, 0, false);
  box(THREE, entry, 8.6 * SCALE, 3.4, 10.4 * SCALE, mats.cream, -0.4, 1.9, 0);
  box(THREE, entry, 0.12, 2.6, 8.4 * SCALE, mats.glassDeep, 8.6 * SCALE / 2, 1.7, 0, false);
  box(THREE, entry, 4.8, 0.16, 11.2 * SCALE, mats.trim, 2.4, 3.55, 0);
  for (const side of [-1, 1]) {
    box(THREE, entry, 0.22, 3.3, 0.22, mats.stone, 3.6, 1.75, side * 4.6);
  }
  g.add(entry);
  return g;
}

function scienceWing(THREE, mats, name, east, south, wM, dM, hM, getGroundY) {
  const g = new THREE.Group();
  g.name = name;
  const [x, z] = surveyToScene(east, south);
  const y = getGroundY(x, z);
  g.position.set(x, y, z);
  const w = wM * SCALE;
  const d = dM * SCALE;
  const h = hM * SCALE;
  box(THREE, g, w, 0.7, d, mats.stone, 0, 0.35, 0);
  box(THREE, g, w - 0.2, h, d - 0.2, mats.cream, 0, 0.7 + h / 2, 0);
  const floors = Math.max(3, Math.round(hM / 4.2));
  for (let i = 1; i <= floors; i++) {
    windowBand(THREE, g, mats, w - 0.2, d - 0.2, 0.7 + (h / (floors + 0.4)) * i, 0.07);
  }
  roofTrim(THREE, g, mats, w, d, 0.78 + h);
  for (let i = -2; i <= 2; i++) {
    box(THREE, g, 2.4, 0.7, 2.1, mats.roof, i * 4.2, 1.2 + h, 0);
  }
  return g;
}

function buildScienceCentre(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'science-centre';
  g.add(scienceWing(THREE, mats, 'science-south-wing', 372.5, 1740, 136, 34, 18.9, getGroundY));
  g.add(scienceWing(THREE, mats, 'science-north-wing', 366.5, 1715, 112, 20, 19.2, getGroundY));
  g.add(scienceWing(THREE, mats, 'science-south-block', 366, 1764.5, 112, 19, 18.9, getGroundY));

  // R.C. Lee Lecture Hall: rounded drum linking the wings.
  const hall = new THREE.Group();
  hall.name = 'rc-lee-lecture-hall';
  const [hx, hz] = surveyToScene(359.4, 1737.2);
  const hy = getGroundY(hx, hz);
  hall.position.set(hx, hy, hz);
  cyl(THREE, hall, 9.4 * SCALE, 10.1 * SCALE, 11.2, mats.warm, 0, 5.8, 0, 20);
  cyl(THREE, hall, 9.8 * SCALE, 9.8 * SCALE, 0.28, mats.trim, 0, 11.5, 0, 20, false);
  cyl(THREE, hall, 8.6 * SCALE, 9.2 * SCALE, 1.1, mats.glassDeep, 0, 6.4, 0, 20, false);
  box(THREE, hall, 6.4, 3.2, 4.2, mats.cream, 8.2, 1.8, 0);
  g.add(hall);

  // East court paving toward the mall.
  const [cx, cz] = surveyToScene(318, 1740);
  const cy = getGroundY(cx, cz);
  box(THREE, g, 18 * SCALE, 0.1, 22 * SCALE, mats.pave, cx, cy + 0.1, cz, false);
  return g;
}

function buildLeeShauKee(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'lee-shau-kee-building';
  const [x, z] = surveyToScene(-68.1, 1736);
  const y = getGroundY(x, z);
  g.position.set(x, y, z);

  // Long teaching bar and south return, matching the L-shaped survey ring.
  const longW = 78 * SCALE;
  const longD = 16.6 * SCALE;
  box(THREE, g, longW, 0.8, longD, mats.stone, -8 * SCALE, 0.4, -16.4 * SCALE);
  box(THREE, g, longW - 0.3, 14.6, longD - 0.3, mats.sand, -8 * SCALE, 8.1, -16.4 * SCALE);
  for (const yy of [2.6, 5.0, 7.4, 9.8, 12.2, 14.4]) {
    windowBand(THREE, g, mats, longW - 0.3, longD - 0.3, yy, 0.07);
  }
  box(THREE, g, longW + 0.28, 0.16, longD + 0.28, mats.trim, -8 * SCALE, 15.5, -16.4 * SCALE, false);
  box(THREE, g, longW + 0.08, 0.1, longD + 0.08, mats.roof, -8 * SCALE, 15.62, -16.4 * SCALE, false);

  const retW = 23.4 * SCALE;
  const retD = 58 * SCALE;
  box(THREE, g, retW, 0.8, retD, mats.stone, 16.4 * SCALE, 0.4, 8 * SCALE);
  box(THREE, g, retW - 0.3, 14.6, retD - 0.3, mats.cream, 16.4 * SCALE, 8.1, 8 * SCALE);
  for (const yy of [2.6, 5.0, 7.4, 9.8, 12.2, 14.4]) {
    box(THREE, g, 0.08, 0.7, retD - 0.6, mats.glass, 16.4 * SCALE + retW / 2, yy, 8 * SCALE, false);
    box(THREE, g, 0.08, 0.7, retD - 0.6, mats.glass, 16.4 * SCALE - retW / 2, yy, 8 * SCALE, false);
  }
  box(THREE, g, retW + 0.28, 0.16, retD + 0.28, mats.trim, 16.4 * SCALE, 15.5, 8 * SCALE, false);
  box(THREE, g, retW + 0.08, 0.1, retD + 0.08, mats.roof, 16.4 * SCALE, 15.62, 8 * SCALE, false);

  // Recessed glazed entrance and roof plant.
  box(THREE, g, 8.4, 4.2, 0.16, mats.glassDeep, 16.4 * SCALE, 2.4, 8 * SCALE + retD / 2 + 0.04, false);
  box(THREE, g, 10.2, 0.18, 3.2, mats.trim, 16.4 * SCALE, 4.6, 8 * SCALE + retD / 2 + 0.8);
  box(THREE, g, 5.4, 1.2, 4.2, mats.roof, -18 * SCALE, 16.4, -16.4 * SCALE);
  return g;
}

function buildPavilion(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'pavilion-of-harmony';
  const [x, z] = surveyToScene(564, 1518);
  const y = getGroundY(x, z);
  g.position.set(x, y, z);
  g.rotation.y = 0.07;

  // Ridge terrace and dark-slate deck.
  box(THREE, g, 22.4, 0.5, 20.8, mats.stone, 0, 0.26, 0);
  box(THREE, g, 21.0, 0.18, 19.4, mats.darkSlate, 0, 0.58, 0, false);

  // Cantilevered Sky Mirror reflecting pool toward the harbour (local -Z / north).
  box(THREE, g, 18.2, 0.46, 11.2, mats.slate, 0, 0.92, -8.2);
  box(THREE, g, 16.8, 0.12, 9.8, mats.skyMirror, 0, 1.22, -8.2, false);
  box(THREE, g, 18.4, 0.14, 0.22, mats.darkSlate, 0, 1.22, -13.7, false);
  box(THREE, g, 0.22, 0.14, 10.2, mats.darkSlate, -9.1, 1.22, -8.2, false);
  box(THREE, g, 0.22, 0.14, 10.2, mats.darkSlate, 9.1, 1.22, -8.2, false);

  // Support fins under the cantilever.
  for (const side of [-1, 1]) {
    box(THREE, g, 0.34, 1.9, 4.2, mats.concrete, side * 6.6, 0.15, -10.4);
  }

  // Open pavilion: pale columns, bamboo screens, light canopy.
  for (const sx of [-1, 1]) {
    for (const sz of [1.2, 6.6]) {
      cyl(THREE, g, 0.14, 0.16, 4.2, mats.concrete, sx * 6.4, 2.8, sz + 0.6, 8);
    }
  }
  box(THREE, g, 15.4, 0.28, 9.0, mats.cream, 0, 5.12, 4.4, false);
  box(THREE, g, 15.8, 0.12, 9.4, mats.trim, 0, 5.32, 4.4, false);
  for (let i = -6; i <= 6; i++) {
    box(THREE, g, 0.07, 0.09, 7.6, mats.glassLite, i * 1.1, 5.14, 4.4, false);
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const bz = 1.8 + j * 0.58;
      cyl(THREE, g, 0.06, 0.07, 5.0 + Math.sin(j) * 0.35, mats.bamboo, side * 7.4, 3.15, bz, 6, false);
    }
  }
  box(THREE, g, 5.4, 0.32, 1.3, mats.stone, 0, 1.2, 7.6);
  return g;
}

function buildNewAsiaTower(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'new-asia-water-tower';
  const [x, z] = surveyToScene(427, 1604.5);
  const y = getGroundY(x, z);
  g.position.set(x, y, z);
  const h = 34.7 * SCALE;
  // Gentleman Tower: straight T-profile, tank longer north-south.
  box(THREE, g, 3.7, h - 3.6, 4.3, mats.tower, 0, (h - 3.6) / 2, 0);
  box(THREE, g, 4.05, 0.18, 4.65, mats.towerEdge, 0, h - 3.7, 0, false);
  box(THREE, g, 7.4, 3.5, 8.6, mats.tower, 0, h - 1.7, 0);
  box(THREE, g, 7.7, 0.22, 8.9, mats.towerEdge, 0, h + 0.12, 0, false);
  box(THREE, g, 1.3, 0.7, 1.6, mats.roof, 0.8, h + 0.5, -1.2);
  for (const side of [-1, 1]) {
    box(THREE, g, 0.08, 0.08, 8.2, mats.trim, side * 3.5, h + 0.55, 0, false);
    box(THREE, g, 7.0, 0.08, 0.08, mats.trim, 0, h + 0.55, side * 4.1, false);
  }
  return g;
}

function buildUnitedTower(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'united-water-tower';
  const [x, z] = surveyToScene(77.5, 1591.5);
  const y = getGroundY(x, z);
  g.position.set(x, y, z);
  const h = 32.8 * SCALE;
  // Lady Tower: curved shoulders where the shaft widens into the tank.
  cyl(THREE, g, 1.85, 2.05, h - 5.4, mats.tower, 0, (h - 5.4) / 2, 0, 14);
  const shoulder = new THREE.Mesh(
    new THREE.CylinderGeometry(3.35, 1.9, 2.4, 16),
    mats.tower,
  );
  shoulder.position.y = h - 4.3;
  addMesh(g, shoulder, true);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.35, 3.1, 16), mats.tower);
  tank.scale.set(1.18, 1, 0.92);
  tank.position.y = h - 1.45;
  addMesh(g, tank, true);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.55, 0.2, 16), mats.towerEdge);
  cap.scale.set(1.18, 1, 0.92);
  cap.position.y = h + 0.16;
  addMesh(g, cap, false);
  box(THREE, g, 1.2, 0.55, 1.3, mats.roof, 0.6, h + 0.48, 0.2);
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
  root.add(buildScienceCentre(THREE, mats, getGroundY));
  root.add(buildLeeShauKee(THREE, mats, getGroundY));
  root.add(buildPavilion(THREE, mats, getGroundY));
  root.add(buildNewAsiaTower(THREE, mats, getGroundY));
  root.add(buildUnitedTower(THREE, mats, getGroundY));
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
