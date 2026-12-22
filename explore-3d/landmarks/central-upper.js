/**
 * Photo-matched 3D landmarks for CUHK Central Campus and Upper Campus.
 * Standalone Three.js ES module. Scene frame matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 * Survey coordinates are LAE/Explorer east-south metres.
 *
 * Architecture follows real CUHK photographs: Science Centre brutalist
 * cantilever, University Mall granite paving, Gate of Wisdom, University
 * Library fins and glass cube, Run Run Shaw rainbow facade, Mong Man Wai
 * lime tower, University swimming pool, college water towers, and the
 * Pavilion of Harmony.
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
  exclusion('run-run-shaw-science', [
    [418, 1789], [370, 1786], [349, 1795], [319, 1820], [314, 1828], [323, 1844],
    [355, 1820], [378, 1810], [420, 1807], [420, 1798],
  ]),
  exclusion('mong-man-wai-building', ringBox(457.0, 1636.0, 506.0, 1719.0)),
  exclusion('university-swimming-pool', ringBox(118.0, 1794.0, 188.0, 1832.0)),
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
  labelAt('library', 'University Library', 44.5, 1739.5, 18, { band: 'mid', priority: 5 }),
  labelAt('science', 'Science Centre', 353, 1743, 16, { band: 'mid', priority: 10 }),
  labelAt('rrs', 'Run Run Shaw Science Building', 367, 1811, 28, { band: 'mid', priority: 9 }),
  labelAt('mmw', 'Mong Man Wai Building', 484, 1678, 32, { band: 'mid', priority: 12 }),
  labelAt('pool', 'University Swimming Pool', 148, 1812, 6, { band: 'mid', priority: 13 }),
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

function box(THREE, parent, w, h, d, material, x, y, z, cast = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return addMesh(parent, mesh, cast);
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
  ctx.fillStyle = '#b9b6ae';
  ctx.fillRect(0, 0, w, h);
  const tile = 32;
  for (let y = 0; y < h; y += tile) {
    for (let x = 0; x < w; x += tile) {
      const shade = 176 + ((x * 13 + y * 7) % 16);
      ctx.fillStyle = `rgb(${shade},${shade + 1},${shade - 2})`;
      ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
    }
  }
  ctx.strokeStyle = '#d8d4cc';
  ctx.lineWidth = 3;
  const fret = (x, y, s) => {
    ctx.strokeRect(x, y, s, s);
    ctx.strokeRect(x + s * 0.22, y + s * 0.22, s * 0.56, s * 0.56);
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.5);
    ctx.lineTo(x + s * 0.22, y + s * 0.5);
    ctx.moveTo(x + s, y + s * 0.5);
    ctx.lineTo(x + s * 0.78, y + s * 0.5);
    ctx.moveTo(x + s * 0.5, y);
    ctx.lineTo(x + s * 0.5, y + s * 0.22);
    ctx.moveTo(x + s * 0.5, y + s);
    ctx.lineTo(x + s * 0.5, y + s * 0.78);
    ctx.stroke();
  };
  for (let x = 8; x < w - 8; x += 36) {
    fret(x, 10, 28);
    fret(x, h - 38, 28);
  }
}

function drawCrest(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#5b2d82';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#d4b15a';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.46, w * 0.28, h * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5b2d82';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.22);
  ctx.lineTo(w * 0.62, h * 0.5);
  ctx.lineTo(w * 0.5, h * 0.7);
  ctx.lineTo(w * 0.38, h * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f0d78a';
  ctx.font = `bold ${Math.round(h * 0.11)}px serif`;
  ctx.textAlign = 'center';
  ctx.fillText('CUHK', w * 0.5, h * 0.88);
}

function drawRainbow(ctx, w, h) {
  const colors = ['#4aa3d8', '#2f9a62', '#e07a2f', '#c43b3b', '#e2c23a', '#3d8ec4', '#1f7a4d', '#d4652a', '#b83232', '#d4b433'];
  const n = 48;
  const bw = w / n;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(i * bw, 0, bw + 0.6, h);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(i * bw, 0, bw * 0.18, h);
  }
  ctx.fillStyle = 'rgba(28,32,36,0.55)';
  for (let y = 0; y < h; y += h / 5) ctx.fillRect(0, y, w, 7);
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

function drawLibraryFins(ctx, w, h) {
  ctx.fillStyle = '#edf0f2';
  ctx.fillRect(0, 0, w, h);
  const n = 22;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * (w / n);
    ctx.fillStyle = '#d5dbe0';
    ctx.fillRect(x - 5, 0, 10, h);
    ctx.fillStyle = '#2c3a44';
    ctx.fillRect(x - 1.4, h * 0.12, 2.8, h * 0.76);
  }
}

function makePalette(THREE) {
  const mallTex = makeCanvasTexture(THREE, drawMallPaving, 512, 512);
  mallTex.repeat.set(8, 3);
  const crestTex = makeCanvasTexture(THREE, drawCrest, 256, 256);
  crestTex.wrapS = crestTex.wrapT = THREE.ClampToEdgeWrapping;
  const rainbowTex = makeCanvasTexture(THREE, drawRainbow, 1024, 512);
  rainbowTex.repeat.set(1, 1);
  const poolTex = makeCanvasTexture(THREE, drawPool, 512, 256);
  const finTex = makeCanvasTexture(THREE, drawLibraryFins, 512, 256);
  return {
    mallTex,
    crestTex,
    rainbowTex,
    poolTex,
    finTex,
    white: mat(THREE, 0xedf0f2, { roughness: 0.62 }),
    whiteConcrete: mat(THREE, 0xe4e7ea, { roughness: 0.7 }),
    concrete: mat(THREE, 0xc5c2bb, { roughness: 0.78 }),
    concreteDark: mat(THREE, 0x9a9892, { roughness: 0.8 }),
    rawTower: mat(THREE, 0xcfc8bc, { roughness: 0.84 }),
    rawTowerLite: mat(THREE, 0xd8d2c6, { roughness: 0.8 }),
    slate: mat(THREE, 0x3a4046, { roughness: 0.58, metalness: 0.08 }),
    charcoal: mat(THREE, 0x2b3034, { roughness: 0.5, metalness: 0.12 }),
    granite: mat(THREE, 0xffffff, { roughness: 0.82, map: mallTex }),
    graniteLite: mat(THREE, 0xb7b4ae, { roughness: 0.7 }),
    graniteDark: mat(THREE, 0x5c6166, { roughness: 0.68 }),
    lawn: mat(THREE, 0x5f8a45, { roughness: 0.92 }),
    leaf: mat(THREE, 0x2f5a32, { roughness: 0.86 }),
    leafDark: mat(THREE, 0x244828, { roughness: 0.88 }),
    bark: mat(THREE, 0x5a3d28, { roughness: 0.9 }),
    bronze: mat(THREE, 0x3a332c, { roughness: 0.46, metalness: 0.42 }),
    bronzeLite: mat(THREE, 0x4a4036, { roughness: 0.42, metalness: 0.4 }),
    gold: mat(THREE, 0xc4a15a, { roughness: 0.36, metalness: 0.46 }),
    purple: mat(THREE, 0x5b2d82, { roughness: 0.48 }),
    glass: glass(THREE, 0x9ec4d0, 0.38),
    glassDeep: glass(THREE, 0x5d8796, 0.5),
    glassLite: glass(THREE, 0xc5dde6, 0.32),
    lime: mat(THREE, 0xb7d24a, { roughness: 0.48 }),
    limeDeep: mat(THREE, 0x9bbb38, { roughness: 0.52 }),
    poolDeck: mat(THREE, 0xe8e6e0, { roughness: 0.7 }),
    poolWater: mat(THREE, 0x3ec4d4, { roughness: 0.12, metalness: 0.18, map: poolTex, transparent: true, opacity: 0.92 }),
    pavilionGreen: mat(THREE, 0x3f7a45, { roughness: 0.62 }),
    skyMirror: new THREE.MeshStandardMaterial({
      color: 0x1f435a,
      roughness: 0.04,
      metalness: 0.62,
      transparent: true,
      opacity: 0.92,
      envMapIntensity: 1.6,
    }),
    wood: mat(THREE, 0x4a3424, { roughness: 0.7 }),
    stoneRim: mat(THREE, 0x6d675c, { roughness: 0.76 }),
    cream: mat(THREE, 0xe8e2d6, { roughness: 0.72 }),
    sand: mat(THREE, 0xd9cfc0, { roughness: 0.76 }),
    stone: mat(THREE, 0xcfc6b4, { roughness: 0.8 }),
    trim: mat(THREE, 0xd5d0c6, { roughness: 0.66 }),
    roof: mat(THREE, 0x8d8a84, { roughness: 0.78 }),
    bamboo: mat(THREE, 0x7f944c, { roughness: 0.84 }),
    finWall: mat(THREE, 0xedf0f2, { roughness: 0.58, map: finTex }),
    rainbow: mat(THREE, 0xffffff, { roughness: 0.28, metalness: 0.12, map: rainbowTex }),
    crest: mat(THREE, 0xffffff, { roughness: 0.45, map: crestTex }),
  };
}

function addTree(THREE, parent, mats, x, y, z, scale = 1) {
  cyl(THREE, parent, 0.09 * scale, 0.14 * scale, 1.45 * scale, mats.bark, x, y + 0.72 * scale, z, 7);
  const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(1.12 * scale, 0), mats.leafDark);
  leaf.position.set(x, y + 1.85 * scale, z);
  leaf.scale.set(1.05, 0.9, 1.05);
  addMesh(parent, leaf, true);
}

function addSpiralStair(THREE, parent, mats, x, y, z, radius, height) {
  cyl(THREE, parent, radius, radius * 1.04, height, mats.concrete, x, y + height / 2, z, 20);
  cyl(THREE, parent, radius * 0.22, radius * 0.22, height * 0.96, mats.concreteDark, x, y + height / 2, z, 10);
  const steps = 26;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const a = t * Math.PI * 3.2;
    const yy = y + 0.35 + t * (height - 0.7);
    const sx = x + Math.cos(a) * radius * 0.62;
    const sz = z + Math.sin(a) * radius * 0.62;
    const tread = box(THREE, parent, radius * 0.95, 0.12, 0.42, mats.whiteConcrete, sx, yy, sz, false);
    tread.rotation.y = -a;
  }
}

function scienceWing(THREE, mats, name, east, south, wM, dM, getGroundY) {
  const g = new THREE.Group();
  g.name = name;
  const [x, z] = surveyToScene(east, south);
  const y = getGroundY(x, z);
  g.position.set(x, y, z);
  const w = wM * SCALE;
  const d = dM * SCALE;
  const h = 16.4;
  box(THREE, g, w, 0.55, d, mats.concrete, 0, 0.28, 0);
  box(THREE, g, w - 0.15, h, d - 0.15, mats.whiteConcrete, 0, 0.55 + h / 2, 0);
  for (let i = 0; i < 4; i++) {
    const yy = 2.3 + i * 3.35;
    box(THREE, g, w - 1.4, 1.15, 0.08, mats.glassDeep, 0, yy, d / 2 + 0.02, false);
    box(THREE, g, w - 1.4, 1.15, 0.08, mats.glassDeep, 0, yy, -d / 2 - 0.02, false);
    box(THREE, g, w - 0.4, 0.18, d + 0.08, mats.white, 0, yy + 0.78, 0, false);
    const cols = Math.max(6, Math.round(wM / 6));
    for (let c = 0; c <= cols; c++) {
      const mx = -w / 2 + 0.8 + (c / cols) * (w - 1.6);
      box(THREE, g, 0.07, 1.2, 0.1, mats.white, mx, yy, d / 2 + 0.06, false);
      box(THREE, g, 0.07, 1.2, 0.1, mats.white, mx, yy, -d / 2 - 0.06, false);
    }
  }
  // Dark charcoal-slate mansard fascias on the long elevations.
  const mansardN = box(THREE, g, w + 0.3, 0.18, 2.4, mats.slate, 0, h + 1.15, -d / 2 + 0.7, true);
  mansardN.rotation.x = 0.62;
  const mansardS = box(THREE, g, w + 0.3, 0.18, 2.4, mats.slate, 0, h + 1.15, d / 2 - 0.7, true);
  mansardS.rotation.x = -0.62;
  box(THREE, g, w + 0.2, 0.22, d - 2.2, mats.charcoal, 0, h + 1.55, 0, false);
  // Cylindrical concrete corner stair shafts.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cyl(THREE, g, 1.15, 1.2, h + 1.1, mats.concrete, sx * (w / 2 - 0.4), (h + 1.1) / 2, sz * (d / 2 - 0.3), 16);
    }
  }
  return g;
}

function buildScienceCentre(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'science-centre';
  g.add(scienceWing(THREE, mats, 'science-north-wing', 378.5, 1715, 96, 20, getGroundY));
  g.add(scienceWing(THREE, mats, 'science-south-wing', 384.5, 1752, 112, 28, getGroundY));
  g.add(scienceWing(THREE, mats, 'science-south-block', 378, 1768.5, 100, 18, getGroundY));

  const hall = new THREE.Group();
  hall.name = 'science-centre-auditorium';
  const [hx, hz] = surveyToScene(328.5, 1738.5);
  const hy = getGroundY(hx, hz);
  hall.position.set(hx, hy, hz);

  // Open ground-floor podium / undercroft.
  box(THREE, hall, 28.5, 0.28, 22.4, mats.granite, 0, 0.14, 0, false);
  box(THREE, hall, 8.4, 4.6, 10.2, mats.concreteDark, 4.6, 2.3, 0);
  for (const sz of [-1, 1]) {
    box(THREE, hall, 1.1, 5.4, 1.1, mats.concrete, -8.6, 2.7, sz * 8.4);
    box(THREE, hall, 1.1, 5.4, 1.1, mats.concrete, 8.8, 2.7, sz * 8.4);
  }

  // Cantilevered brutalist auditorium block spanning the mall front.
  box(THREE, hall, 26.8, 7.6, 20.6, mats.concrete, -1.2, 8.6, 0);
  box(THREE, hall, 27.4, 0.35, 21.2, mats.whiteConcrete, -1.2, 12.55, 0, false);
  box(THREE, hall, 18.4, 2.4, 0.28, mats.concreteDark, -1.2, 8.9, 10.45, false);

  // Deep exposed parallel underside ribs.
  for (let i = -6; i <= 6; i++) {
    box(THREE, hall, 24.6, 0.42, 0.38, mats.concreteDark, -1.2, 4.72, i * 1.45, true);
  }

  // Two exposed cylindrical spiral staircases flanking the undercroft.
  addSpiralStair(THREE, hall, mats, -10.6, 0.2, -8.6, 2.15, 8.4);
  addSpiralStair(THREE, hall, mats, -10.6, 0.2, 8.6, 2.15, 8.4);

  // Mall-facing fascia and painted CUHK purple-and-gold crest.
  box(THREE, hall, 0.42, 7.8, 12.4, mats.whiteConcrete, -14.7, 8.7, 0);
  const crest = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), mats.crest);
  crest.position.set(-14.95, 9.15, 0);
  crest.rotation.y = -Math.PI / 2;
  addMesh(hall, crest, false);

  g.add(hall);

  const [cx, cz] = surveyToScene(318, 1740);
  const cy = getGroundY(cx, cz);
  box(THREE, g, 22 * SCALE, 0.1, 26 * SCALE, mats.granite, cx, cy + 0.08, cz, false);
  return g;
}

function buildMall(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'university-mall';
  const yMall = getGroundY(...surveyToScene(191, 1738));

  for (let east = 108; east <= 308; east += 7.5) {
    const south = 1738.2 + (east - 106) * 0.003;
    const [x, z] = surveyToScene(east + 3.6, south);
    const y = getGroundY(x, z);
    const slab = box(THREE, g, 7.6 * SCALE + 0.08, 0.16, 24.0 * SCALE, mats.granite, x, y + 0.36, z, false);
    slab.material.polygonOffset = true;
    slab.material.polygonOffsetFactor = -1;
    slab.material.polygonOffsetUnits = -1;
    slab.receiveShadow = true;
    box(THREE, g, 7.6 * SCALE, 0.03, 1.15 * SCALE, mats.graniteLite, x, y + 0.16, z - 8.4 * SCALE, false);
    box(THREE, g, 7.6 * SCALE, 0.03, 1.15 * SCALE, mats.graniteLite, x, y + 0.16, z + 8.4 * SCALE, false);
  }

  // Forum terraces at the west end facing the Library.
  for (let i = 0; i < 8; i++) {
    const east = 66 + i * 5.0;
    const [x, z] = surveyToScene(east, 1740);
    const y = getGroundY(x, z);
    box(THREE, g, 4.8 * SCALE, 0.16, 30 * SCALE, i % 2 ? mats.graniteLite : mats.granite, x, y + 0.1 + i * 0.08, z, false);
  }
  const [px, pz] = surveyToScene(86, 1740);
  const py = getGroundY(px, pz);
  box(THREE, g, 24 * SCALE, 0.14, 34 * SCALE, mats.graniteLite, px, py + 0.2, pz, false);

  // Paired square lawn planters and dark-green shade trees.
  for (const side of [-1, 1]) {
    for (let east = 114; east <= 298; east += 16) {
      const south = 1738.2 + (east - 106) * 0.003 + side * 14.6;
      const [x, z] = surveyToScene(east, south);
      const y = getGroundY(x, z);
      box(THREE, g, 7.4 * SCALE, 0.18, 7.4 * SCALE, mats.graniteDark, x, y + 0.1, z, false);
      box(THREE, g, 6.6 * SCALE, 0.16, 6.6 * SCALE, mats.lawn, x, y + 0.22, z, false);
      addTree(THREE, g, mats, x, y + 0.28, z, 1.62);
    }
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
  g.rotation.y = Math.PI / 2;

  for (let i = 0; i < 4; i++) {
    box(THREE, g, 18.8 - i * 1.2, 0.2, 14.2 - i * 0.9, mats.graniteLite, 0, 0.12 + i * 0.2, 0, false);
  }
  box(THREE, g, 13.4, 0.48, 9.6, mats.graniteDark, 0, 1.05, 0);

  // Ju Ming paired dark-bronze monolithic tai-chi masses forming an arch.
  const left = new THREE.Group();
  left.position.set(-3.35, 1.28, 0.2);
  box(THREE, left, 2.7, 4.3, 2.3, mats.bronze, 0, 2.15, 0);
  const leftHead = box(THREE, left, 3.0, 1.9, 2.1, mats.bronzeLite, 0.45, 4.45, 0.12);
  leftHead.rotation.z = -0.22;
  const leftArm = box(THREE, left, 4.6, 1.45, 1.7, mats.bronze, 2.05, 5.25, 0);
  leftArm.rotation.z = 0.16;
  g.add(left);

  const right = new THREE.Group();
  right.position.set(3.35, 1.28, -0.2);
  box(THREE, right, 2.6, 4.4, 2.35, mats.bronze, 0, 2.2, 0);
  const rightHead = box(THREE, right, 2.9, 2.1, 2.05, mats.bronzeLite, -0.35, 4.65, -0.08);
  rightHead.rotation.z = 0.26;
  const rightArm = box(THREE, right, 4.5, 1.5, 1.75, mats.bronze, -2.0, 5.45, 0);
  rightArm.rotation.z = -0.1;
  g.add(right);

  const lintel = box(THREE, g, 6.8, 1.25, 1.8, mats.bronze, 0, 6.85, 0);
  lintel.rotation.z = 0.05;
  return g;
}

function libraryFins(THREE, parent, mats, w, d, y0, h) {
  const n = 18;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.7 + i * ((w - 1.4) / (n - 1));
    box(THREE, parent, 0.42, h, 0.55, mats.white, x, y0 + h / 2, d / 2 + 0.22, true);
    box(THREE, parent, 0.12, h * 0.78, 0.08, mats.glassDeep, x, y0 + h / 2, d / 2 + 0.48, false);
  }
}

function buildLibrary(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'university-library';

  const main = new THREE.Group();
  main.name = 'library-main';
  const [mx, mz] = surveyToScene(44.7, 1739.6);
  const my = getGroundY(mx, mz);
  main.position.set(mx, my, mz);
  const mw = 42.4 * SCALE;
  const md = 35.2 * SCALE;

  box(THREE, main, mw, 1.2, md, mats.whiteConcrete, 0, 0.6, 0);
  box(THREE, main, mw - 0.4, 6.4, md - 0.4, mats.white, 0, 4.4, 0);
  for (const yy of [2.4, 4.3, 6.2]) {
    box(THREE, main, 0.1, 1.35, md - 2.2, mats.glassDeep, mw / 2 + 0.04, yy, 0, false);
    box(THREE, main, mw - 2.4, 1.35, 0.1, mats.glassDeep, 0, yy, -md / 2 - 0.04, false);
  }
  // Chevron-scored white band under the finned reading volume.
  box(THREE, main, mw + 0.8, 1.7, md + 0.8, mats.whiteConcrete, 0, 8.15, 0);
  // Bright-white finned upper stack.
  box(THREE, main, mw + 1.1, 7.4, md + 1.1, mats.finWall, 0, 12.7, 0);
  libraryFins(THREE, main, mats, mw + 1.1, md + 1.1, 9.05, 7.2);
  box(THREE, main, mw + 1.3, 0.28, md + 1.3, mats.white, 0, 16.5, 0, false);
  // Rooftop dark mechanical penthouse.
  box(THREE, main, 10.4, 3.2, 8.2, mats.slate, -1.2, 18.2, 0);
  box(THREE, main, 10.8, 0.18, 8.6, mats.charcoal, -1.2, 19.88, 0, false);
  for (let i = -3; i <= 3; i++) {
    box(THREE, main, 0.7, 0.9, 0.12, mats.glassLite, -1.2 + i * 1.25, 18.3, 4.16, false);
  }
  g.add(main);

  // Li Dak Sum / Tin Ka Ping extension tower, bright white with horizontal bands.
  const tower = new THREE.Group();
  tower.name = 'library-extension';
  const [tx, tz] = surveyToScene(7.4, 1739.8);
  const ty = getGroundY(tx, tz);
  tower.position.set(tx, ty, tz);
  const tw = 31.6 * SCALE;
  const td = 35.4 * SCALE;
  box(THREE, tower, tw, 1.1, td, mats.whiteConcrete, 0, 0.55, 0);
  box(THREE, tower, tw - 0.3, 22.6, td - 0.3, mats.white, 0, 12.4, 0);
  for (let yy = 2.5; yy <= 22.2; yy += 2.05) {
    box(THREE, tower, tw - 0.8, 0.72, 0.08, mats.glassDeep, 0, yy, td / 2 + 0.02, false);
    box(THREE, tower, tw - 0.8, 0.72, 0.08, mats.glassDeep, 0, yy, -td / 2 - 0.02, false);
    box(THREE, tower, 0.08, 0.72, td - 0.8, mats.glassDeep, tw / 2 + 0.02, yy, 0, false);
    box(THREE, tower, 0.08, 0.72, td - 0.8, mats.glassDeep, -tw / 2 - 0.02, yy, 0, false);
  }
  box(THREE, tower, tw + 0.3, 0.28, td + 0.3, mats.whiteConcrete, 0, 23.85, 0, false);
  box(THREE, tower, 7.2, 1.6, 5.8, mats.slate, 2.4, 24.8, -1.6);
  g.add(tower);

  // Mall-facing glazed glass-cube extension and green rooftop terrace.
  const cube = new THREE.Group();
  cube.name = 'library-glass-cube';
  const [cx, cz] = surveyToScene(58.5, 1724.5);
  const cy = getGroundY(cx, cz);
  cube.position.set(cx, cy, cz);
  box(THREE, cube, 16.8, 0.3, 12.4, mats.whiteConcrete, 0, 0.2, 0, false);
  const cubeGlass = glass(THREE, 0x7eb4c6, 0.28);
  box(THREE, cube, 16.2, 8.6, 11.8, cubeGlass, 0, 4.6, 0, false);
  for (let i = -4; i <= 4; i++) {
    box(THREE, cube, 0.07, 8.4, 11.7, mats.white, i * 1.85, 4.55, 0, false);
    box(THREE, cube, 16.1, 8.3, 0.06, mats.white, 0, 4.55, i * 1.35, false);
  }
  for (let j = 0; j < 5; j++) {
    box(THREE, cube, 16.0, 0.07, 11.6, mats.white, 0, 1.2 + j * 1.7, 0, false);
  }
  box(THREE, cube, 16.6, 0.22, 12.2, mats.whiteConcrete, 0, 9.05, 0, false);
  box(THREE, cube, 15.4, 0.18, 11.0, mats.lawn, 0, 9.24, 0, false);
  g.add(cube);

  const entry = new THREE.Group();
  entry.name = 'library-entrance';
  const [ex, ez] = surveyToScene(70.6, 1740.4);
  const ey = getGroundY(ex, ez);
  entry.position.set(ex, ey, ez);
  box(THREE, entry, 10.6 * SCALE, 0.2, 13.4 * SCALE, mats.graniteLite, 0, 0.16, 0, false);
  box(THREE, entry, 7.8 * SCALE, 3.6, 9.6 * SCALE, mats.white, -0.2, 2.0, 0);
  box(THREE, entry, 0.12, 2.8, 7.6 * SCALE, mats.glassDeep, 7.8 * SCALE / 2, 1.8, 0, false);
  box(THREE, entry, 4.6, 0.16, 10.4 * SCALE, mats.whiteConcrete, 2.2, 3.85, 0);
  g.add(entry);
  return g;
}

function buildLeeShauKee(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'lee-shau-kee-building';
  const [x, z] = surveyToScene(-68.1, 1736);
  const y = getGroundY(x, z);
  g.position.set(x, y, z);

  const longW = 78 * SCALE;
  const longD = 16.6 * SCALE;
  box(THREE, g, longW, 0.8, longD, mats.whiteConcrete, -8 * SCALE, 0.4, -16.4 * SCALE);
  box(THREE, g, longW - 0.3, 14.6, longD - 0.3, mats.white, -8 * SCALE, 8.1, -16.4 * SCALE);
  for (const yy of [2.6, 5.0, 7.4, 9.8, 12.2, 14.4]) {
    box(THREE, g, longW - 1.2, 0.7, 0.08, mats.glassDeep, -8 * SCALE, yy, -16.4 * SCALE + longD / 2, false);
    box(THREE, g, longW - 1.2, 0.7, 0.08, mats.glassDeep, -8 * SCALE, yy, -16.4 * SCALE - longD / 2, false);
  }
  box(THREE, g, longW + 0.2, 0.2, longD + 0.2, mats.slate, -8 * SCALE, 15.55, -16.4 * SCALE, false);

  const retW = 23.4 * SCALE;
  const retD = 58 * SCALE;
  box(THREE, g, retW, 0.8, retD, mats.whiteConcrete, 16.4 * SCALE, 0.4, 8 * SCALE);
  box(THREE, g, retW - 0.3, 14.6, retD - 0.3, mats.white, 16.4 * SCALE, 8.1, 8 * SCALE);
  for (const yy of [2.6, 5.0, 7.4, 9.8, 12.2, 14.4]) {
    box(THREE, g, 0.08, 0.7, retD - 0.8, mats.glassDeep, 16.4 * SCALE + retW / 2, yy, 8 * SCALE, false);
    box(THREE, g, 0.08, 0.7, retD - 0.8, mats.glassDeep, 16.4 * SCALE - retW / 2, yy, 8 * SCALE, false);
  }
  box(THREE, g, retW + 0.2, 0.2, retD + 0.2, mats.slate, 16.4 * SCALE, 15.55, 8 * SCALE, false);
  box(THREE, g, 8.4, 4.2, 0.16, mats.glassDeep, 16.4 * SCALE, 2.4, 8 * SCALE + retD / 2 + 0.04, false);
  return g;
}

function buildRunRunShaw(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'run-run-shaw-science-building';
  const [x, z] = surveyToScene(367, 1811);
  const y = getGroundY(x, z);
  g.position.set(x, y, z);

  const w = 96 * SCALE;
  const d = 42 * SCALE;
  const h = 22.4;
  box(THREE, g, w + 2.2, 2.4, d + 2.4, mats.whiteConcrete, 0, 1.2, 0);
  box(THREE, g, w * 0.92, h, d * 0.72, mats.charcoal, 0, 2.4 + h / 2, -1.2);

  // Curved rainbow glass facade on the southern hillside elevation.
  const facadeY = 2.4 + h / 2;
  const stripeColors = [0x4aa3d8, 0x2f9a62, 0xe07a2f, 0xc43b3b, 0xe2c23a, 0x3d8ec4, 0x1f7a4d, 0xd4652a];
  const stripeMats = stripeColors.map((color) => mat(THREE, color, { roughness: 0.28, metalness: 0.16 }));
  const stripes = 48;
  const frameW = w * 0.92;
  for (let i = 0; i < stripes; i++) {
    const t = (i / (stripes - 1) - 0.5) * 1.15;
    const sx = ((i / (stripes - 1)) - 0.5) * frameW;
    const sz = d / 2 + 1.4 + Math.cos(t) * 3.4;
    const panel = box(THREE, g, frameW / stripes + 0.08, h - 2.2, 0.22, stripeMats[i % stripeMats.length], sx, facadeY, sz, false);
    panel.rotation.y = t * 0.35;
  }
  box(THREE, g, 1.3, h + 0.6, 2.4, mats.charcoal, -w / 2 + 0.2, facadeY, d / 2 + 0.4);
  box(THREE, g, 1.3, h + 0.6, 2.4, mats.charcoal, w / 2 - 0.2, facadeY, d / 2 + 0.4);
  box(THREE, g, w + 0.6, 1.2, 2.6, mats.charcoal, 0, 2.4 + h + 0.2, d / 2 + 0.5);
  box(THREE, g, w + 0.6, 0.8, 2.6, mats.charcoal, 0, 2.55, d / 2 + 0.5);
  for (let i = 0; i < 5; i++) {
    box(THREE, g, w * 0.82, 0.14, 0.2, mats.whiteConcrete, 0, 4.3 + i * 3.5, d / 2 + 1.7, false);
  }

  box(THREE, g, w + 0.6, 0.4, d + 0.6, mats.slate, 0, 2.4 + h + 0.2, 0.4, false);
  box(THREE, g, 8.4, 2.2, 6.2, mats.charcoal, -8, 2.4 + h + 1.3, -2);
  return g;
}

function buildMongManWai(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'mong-man-wai-building';
  const [x, z] = surveyToScene(483.7, 1678);
  const y = getGroundY(x, z);
  g.position.set(x, y, z);

  const w = 28 * SCALE;
  const d = 62 * SCALE;
  const h = 28.5;
  box(THREE, g, w, 1.4, d, mats.whiteConcrete, 0, 0.7, 0);
  box(THREE, g, w - 0.3, h, d - 0.3, mats.white, 0, 1.4 + h / 2, 0);
  for (let yy = 3.2; yy <= 27; yy += 2.4) {
    box(THREE, g, w - 1.4, 1.15, 0.08, mats.glass, 0, yy, d / 2 + 0.02, false);
    box(THREE, g, w - 1.4, 1.15, 0.08, mats.glassDeep, 0, yy, -d / 2 - 0.02, false);
    box(THREE, g, 0.08, 1.15, d - 1.6, mats.glass, w / 2 + 0.02, yy, 0, false);
  }
  box(THREE, g, w + 0.3, 0.28, d + 0.3, mats.whiteConcrete, 0, 1.4 + h + 0.2, 0, false);

  // Distinctive slender lime-yellow-green cylindrical tower.
  cyl(THREE, g, 2.35, 2.45, h + 6.4, mats.lime, w / 2 + 1.6, (h + 6.4) / 2, -d / 2 + 6.5, 22);
  cyl(THREE, g, 2.5, 2.5, 0.28, mats.limeDeep, w / 2 + 1.6, h + 6.5, -d / 2 + 6.5, 22, false);
  for (let i = 0; i < 9; i++) {
    cyl(THREE, g, 2.52, 2.52, 0.08, mats.white, w / 2 + 1.6, 3.2 + i * 3.1, -d / 2 + 6.5, 22, false);
  }
  return g;
}

function buildSwimmingPool(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'university-swimming-pool';
  const [x, z] = surveyToScene(148, 1812);
  const y = getGroundY(x, z);
  g.position.set(x, y, z);

  const len = 50 * SCALE;
  const wid = 18.2 * SCALE;
  box(THREE, g, len + 8.4, 0.22, wid + 8.0, mats.poolDeck, 0, 0.12, 0, false);
  box(THREE, g, len + 0.6, 0.55, wid + 0.6, mats.whiteConcrete, 0, 0.18, 0);
  const water = box(THREE, g, len, 0.12, wid, mats.poolWater, 0, 0.48, 0, false);
  water.receiveShadow = true;
  for (let i = 1; i < 8; i++) {
    box(THREE, g, len - 0.4, 0.02, 0.06, mats.white, 0, 0.56, -wid / 2 + (wid / 8) * i, false);
  }

  // Adjacent green conical-roof circular pavilion.
  const pav = new THREE.Group();
  pav.position.set(len / 2 + 6.4, 0, -wid / 2 - 3.2);
  cyl(THREE, pav, 3.4, 3.5, 0.28, mats.poolDeck, 0, 0.2, 0, 20, false);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    cyl(THREE, pav, 0.12, 0.14, 2.8, mats.whiteConcrete, Math.cos(a) * 2.7, 1.6, Math.sin(a) * 2.7, 8);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.15, 2.5, 20), mats.pavilionGreen);
  roof.position.y = 4.15;
  addMesh(pav, roof, true);
  g.add(pav);
  return g;
}

function buildPavilion(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'pavilion-of-harmony';
  const [x, z] = surveyToScene(564, 1518);
  const y = getGroundY(x, z);
  g.position.set(x, y, z);
  g.rotation.y = 0.07;

  box(THREE, g, 24.8, 0.46, 22.4, mats.stoneRim, 0, 0.24, 0);
  box(THREE, g, 23.2, 0.16, 20.8, mats.graniteDark, 0, 0.54, 0, false);

  // Cantilevered dark-granite infinity reflecting pool facing Tolo Harbour.
  box(THREE, g, 19.6, 0.5, 12.4, mats.charcoal, 0, 0.92, -8.6);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(8.6, 36), mats.skyMirror);
  pool.rotation.x = -Math.PI / 2;
  pool.scale.set(1.12, 0.78, 1);
  pool.position.set(0.4, 1.2, -8.8);
  addMesh(g, pool, false);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(8.7, 0.16, 8, 36), mats.stoneRim);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1.12, 0.78, 1);
  rim.position.set(0.4, 1.22, -8.8);
  addMesh(g, rim, false);

  for (const side of [-1, 1]) {
    box(THREE, g, 0.36, 2.1, 4.6, mats.concrete, side * 7.1, 0.1, -11.2);
  }

  // Minimalist dark-wood / concrete pavilion.
  for (const sx of [-1, 1]) {
    for (const sz of [1.4, 6.8]) {
      box(THREE, g, 0.28, 4.0, 0.28, mats.wood, sx * 6.2, 2.7, sz + 0.4);
    }
  }
  box(THREE, g, 15.2, 0.22, 8.6, mats.wood, 0, 4.82, 4.5, false);
  box(THREE, g, 15.6, 0.08, 9.0, mats.glassLite, 0, 5.0, 4.5, false);
  box(THREE, g, 5.6, 0.28, 1.2, mats.stoneRim, 0, 1.15, 8.0);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      cyl(THREE, g, 0.05, 0.06, 4.6, mats.bamboo, side * 7.6, 2.9, 1.8 + j * 0.55, 6, false);
    }
  }
  return g;
}

function buildNewAsiaTower(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'new-asia-water-tower';
  const [x, z] = surveyToScene(427, 1604.5);
  const y = getGroundY(x, z);
  g.position.set(x, y, z);
  const h = 36.6 * SCALE;

  // Gentleman Tower: slender raw-concrete shaft, twin cylindrical columns, T-tank.
  box(THREE, g, 2.55, h - 4.4, 3.15, mats.rawTower, 0, (h - 4.4) / 2, 0);
  box(THREE, g, 1.15, h - 5.2, 0.18, mats.concreteDark, 0, (h - 5.2) / 2, 1.62, false);
  cyl(THREE, g, 0.42, 0.46, h - 3.6, mats.rawTowerLite, -1.05, (h - 3.6) / 2, 1.55, 12);
  cyl(THREE, g, 0.42, 0.46, h - 3.6, mats.rawTowerLite, 1.05, (h - 3.6) / 2, 1.55, 12);
  box(THREE, g, 6.4, 4.3, 5.2, mats.rawTower, 0, h - 2.15, 0);
  box(THREE, g, 6.6, 0.16, 5.4, mats.rawTowerLite, 0, h + 0.08, 0, false);
  box(THREE, g, 6.2, 0.08, 0.08, mats.concreteDark, 0, h + 0.42, 2.55, false);
  box(THREE, g, 6.2, 0.08, 0.08, mats.concreteDark, 0, h + 0.42, -2.55, false);
  return g;
}

function buildUnitedTower(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'united-water-tower';
  const [x, z] = surveyToScene(77.5, 1591.5);
  const y = getGroundY(x, z);
  g.position.set(x, y, z);
  const h = 34.8 * SCALE;

  // Lady Tower: slender rectangular shaft with curved shoulders into the tank.
  box(THREE, g, 2.7, h - 5.6, 3.3, mats.rawTower, 0, (h - 5.6) / 2, 0);
  box(THREE, g, 0.18, h - 6.4, 0.55, mats.concreteDark, 0, (h - 6.4) / 2, 1.7, false);
  const leftShoulder = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.15, 2.6, 16, 1, false, 0, Math.PI), mats.rawTower);
  leftShoulder.rotation.z = Math.PI / 2;
  leftShoulder.position.set(-1.55, h - 4.5, 0);
  addMesh(g, leftShoulder, true);
  const rightShoulder = leftShoulder.clone();
  rightShoulder.position.x = 1.55;
  rightShoulder.rotation.z = -Math.PI / 2;
  addMesh(g, rightShoulder, true);
  box(THREE, g, 6.6, 3.8, 4.4, mats.rawTower, 0, h - 1.9, 0);
  box(THREE, g, 6.8, 0.16, 4.6, mats.rawTowerLite, 0, h + 0.08, 0, false);
  return g;
}

function hideGenericRunRunShaw(root) {
  const hide = () => {
    const host = root.parent;
    if (!host) return false;
    host.traverse((obj) => {
      if (obj.name === 'run-run-shaw-science') obj.visible = false;
    });
    return true;
  };
  if (hide()) return;
  let tries = 0;
  const tick = () => {
    tries += 1;
    if (hide() || tries > 180) return;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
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
  root.add(buildRunRunShaw(THREE, mats, getGroundY));
  root.add(buildMongManWai(THREE, mats, getGroundY));
  root.add(buildSwimmingPool(THREE, mats, getGroundY));
  root.add(buildPavilion(THREE, mats, getGroundY));
  root.add(buildNewAsiaTower(THREE, mats, getGroundY));
  root.add(buildUnitedTower(THREE, mats, getGroundY));
  root.userData.exclusions = CENTRAL_UPPER_EXCLUSIONS;
  root.userData.labels = resolveLabelPositions(getGroundY);
  root.userData.getGroundY = getGroundY;
  hideGenericRunRunShaw(root);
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
