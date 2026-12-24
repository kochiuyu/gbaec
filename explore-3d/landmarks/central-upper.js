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
 * Run Run Shaw rainbow fins, Lady Shaw circular windows, Ho Sin-Hang and
 * Mong engineering towers, Mong Man Wai lime shaft, Lee Shau Kee,
 * Sir Run Run Shaw Hall, Benjamin Franklin Centre and the 50 m pool.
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
  exclusion('tin-ka-ping-building', ringBox(-8.4, 1721.6, 13.4, 1757.4)),
  exclusion('university-library-entrance', ringBox(65.6, 1736.6, 75.4, 1745.4)),
  exclusion('university-library-north-terrace', ringBox(-9.2, 1703.6, 64.4, 1722.4)),
  exclusion('lee-shau-kee-building', [
    [-123.0, 1703.2], [-44.0, 1703.2], [-44.0, 1778.6], [-56.4, 1778.6],
    [-56.4, 1763.0], [-68.0, 1763.0], [-68.0, 1720.2], [-123.0, 1720.2],
  ]),
  exclusion('fung-king-hey-building', ringBox(-160.0, 1730.0, -80.0, 1750.0)),
  exclusion('science-centre-south-wing', [
    [302.6, 1721.6], [442.4, 1721.6], [442.4, 1758.4], [302.6, 1758.4],
  ]),
  exclusion('science-centre-north-wing', ringBox(309.6, 1704.6, 427.4, 1725.4)),
  exclusion('charles-kuen-kao-building', ringBox(310.4, 1703.4, 422.6, 1725.6)),
  exclusion('science-centre-south-block', ringBox(309.6, 1754.6, 422.4, 1774.4)),
  exclusion('science-centre-lecture-hall', [
    [341.6, 1720.6], [377.4, 1720.6], [377.4, 1753.4], [341.6, 1753.4],
  ]),
  exclusion('science-centre-east-block', ringBox(431.4, 1755.4, 451.6, 1795.6)),
  exclusion('run-run-shaw-science', [
    [418, 1789], [370, 1786], [349, 1795], [319, 1820], [314, 1828], [323, 1844],
    [355, 1820], [378, 1810], [420, 1807], [420, 1798],
  ]),
  exclusion('lady-shaw-building', ringBox(214.4, 1769.4, 286.6, 1835.6)),
  // The lime shaft projects east only at the north end. Leave the
  // southeast corner open for Village Path beside International House.
  exclusion('mong-man-wai-building', [
    [457, 1636], [506, 1636], [506, 1690], [500, 1690], [500, 1719], [457, 1719],
  ]),
  exclusion('ho-sin-hang-engineering', ringBox(268.4, 1878.4, 315.6, 1938.6)),
  exclusion('william-mong-engineering', ringBox(333.4, 1873.4, 368.6, 1917.6)),
  exclusion('sir-run-run-shaw-hall', ringBox(246.4, 1646.4, 301.6, 1688.6)),
  exclusion('university-administration-building', ringBox(57.4, 1785.4, 109.6, 1814.6)),
  exclusion('cho-yiu-conference-hall', ringBox(40.4, 1779.4, 62.6, 1795.6)),
  exclusion('sui-loong-pao-building', ringBox(120.4, 1701.4, 146.6, 1724.6)),
  exclusion('pi-chiu-building', ringBox(150.4, 1703.4, 246.6, 1724.6)),
  exclusion('institute-of-chinese-studies', ringBox(114.0, 1754.8, 163.0, 1787.6)),
  exclusion('art-museum', ringBox(161.4, 1753.4, 184.6, 1789.6)),
  exclusion('benjamin-franklin-centre', ringBox(35.4, 1839.4, 125.6, 1881.6)),
  exclusion('john-fulton-centre', ringBox(-0.6, 1864.4, 36.6, 1899.6)),
  exclusion('university-swimming-pool', ringBox(118.0, 1794.0, 186.0, 1828.0)),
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
  labelAt('tin-ka-ping', 'Tin Ka Ping Building', 2.5, 1739.5, 44, { band: 'mid', priority: 14 }),
  labelAt('science', 'Science Centre', 353, 1743, 16, { band: 'mid', priority: 10 }),
  labelAt('kao', 'Charles Kuen Kao Building', 366.5, 1715, 20, { band: 'mid', priority: 15 }),
  labelAt('rrs', 'Run Run Shaw Science Building', 365, 1804, 32, { band: 'mid', priority: 9 }),
  labelAt('lady-shaw', 'Lady Shaw Building', 248.2, 1803.9, 18, { band: 'mid', priority: 16 }),
  labelAt('mmw', 'Mong Man Wai Building', 484, 1678, 32, { band: 'mid', priority: 12 }),
  labelAt('ho-sin-hang', 'Ho Sin-Hang Engineering Building', 290, 1906, 40, { band: 'mid', priority: 17 }),
  labelAt('mong-eng', 'William M.W. Mong Engineering Building', 352, 1896, 40, { band: 'mid', priority: 18 }),
  labelAt('pool', 'University Swimming Pool', 148, 1812, 6, { band: 'mid', priority: 13 }),
  labelAt('bfc', 'Benjamin Franklin Centre', 78.3, 1862.7, 18, { band: 'mid', priority: 19 }),
  labelAt('fulton', 'John Fulton Centre', 14.6, 1878.6, 18, { band: 'mid', priority: 20 }),
  labelAt('uab', 'University Administration Building', 86.4, 1795.2, 14, { band: 'mid', priority: 21 }),
  labelAt('shaw-hall', 'Sir Run Run Shaw Hall', 273, 1667, 16, { band: 'mid', priority: 22 }),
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
  ctx.fillStyle = '#6a6d68';
  ctx.fillRect(0, 0, w, h);
  const tile = 28;
  for (let y = 0; y < h; y += tile) {
    for (let x = 0; x < w; x += tile) {
      const shade = 98 + ((x * 13 + y * 7) % 18);
      ctx.fillStyle = `rgb(${shade},${shade + 2},${shade - 3})`;
      ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
    }
  }
  ctx.strokeStyle = '#ece8de';
  ctx.lineWidth = 3.2;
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
  for (let x = 6; x < w - 6; x += 34) {
    fret(x, 8, 26);
    fret(x, h - 34, 26);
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
      color: 0x071016,
      roughness: 0.012,
      metalness: 0.86,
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
    trim: mat(THREE, 0xd5d0c6, { roughness: 0.66 }),
    roof: mat(THREE, 0x8d8a84, { roughness: 0.78 }),
    bamboo: mat(THREE, 0x7f944c, { roughness: 0.84 }),
    greyShaft: mat(THREE, 0x8d9498, { roughness: 0.62 }),
    silver: mat(THREE, 0xc5ccd0, { roughness: 0.42, metalness: 0.28 }),
    chevron: mat(THREE, 0xe8ecee, { roughness: 0.6, map: chevronTex }),
    rainbow: mat(THREE, 0xffffff, { roughness: 0.28, metalness: 0.12, map: rainbowTex }),
    crest: mat(THREE, 0xffffff, { roughness: 0.45, map: crestTex }),
    flagRed: mat(THREE, 0xb4232a, { roughness: 0.55 }),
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

function addRibbonWindows(THREE, parent, mats, w, d, floors, y0, pitch, glassMat = mats.glassDeep) {
  for (let i = 0; i < floors; i++) {
    const yy = y0 + i * pitch;
    box(THREE, parent, w - 0.7, pitch * 0.42, 0.07, glassMat, 0, yy, d / 2 + 0.03, false);
    box(THREE, parent, w - 0.7, pitch * 0.42, 0.07, glassMat, 0, yy, -d / 2 - 0.03, false);
    box(THREE, parent, 0.07, pitch * 0.42, d - 0.7, glassMat, w / 2 + 0.03, yy, 0, false);
    box(THREE, parent, 0.07, pitch * 0.42, d - 0.7, glassMat, -w / 2 - 0.03, yy, 0, false);
    box(THREE, parent, w + 0.08, 0.1, d + 0.08, mats.whiteConcrete, 0, yy + pitch * 0.32, 0, false);
  }
}

function addVerticalFins(THREE, parent, mats, count, span, y, h, z, finW = 0.16, finD = 0.28) {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const x = -span / 2 + t * span;
    box(THREE, parent, finW, h, finD, mats.white, x, y, z, true);
  }
}

function addWindowGrid(THREE, parent, mats, w, d, floors, cols, y0, pitch, glassMat = mats.glassDeep) {
  const paneH = Math.min(0.72, pitch * 0.42);
  const paneW = Math.max(0.28, (w - 1.2) / Math.max(2, cols) * 0.62);
  for (let f = 0; f < floors; f++) {
    const yy = y0 + f * pitch;
    for (let c = 0; c < cols; c++) {
      const xx = -w / 2 + 0.7 + (c + 0.5) * ((w - 1.4) / cols);
      box(THREE, parent, paneW, paneH, 0.07, glassMat, xx, yy, d / 2 + 0.04, false);
      box(THREE, parent, paneW, paneH, 0.07, glassMat, xx, yy, -d / 2 - 0.04, false);
    }
    const sideCols = Math.max(2, Math.round(cols * (d / Math.max(w, 0.1))));
    const sideW = Math.max(0.24, (d - 1.2) / sideCols * 0.58);
    for (let c = 0; c < sideCols; c++) {
      const zz = -d / 2 + 0.7 + (c + 0.5) * ((d - 1.4) / sideCols);
      box(THREE, parent, 0.07, paneH, sideW, glassMat, w / 2 + 0.04, yy, zz, false);
      box(THREE, parent, 0.07, paneH, sideW, glassMat, -w / 2 - 0.04, yy, zz, false);
    }
    box(THREE, parent, w + 0.1, 0.08, d + 0.1, mats.whiteConcrete, 0, yy + pitch * 0.34, 0, false);
  }
}

function addMallColonnade(THREE, parent, mats, x, y, z, span, alongX = true) {
  const n = Math.max(4, Math.round(span / 2.4));
  for (let i = 0; i < n; i++) {
    const t = -span / 2 + (span * (i + 0.5)) / n;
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
    const r = 1.35 + (i % 5) * 0.72;
    const pad = cyl(THREE, parent, 0.82, 0.82, 0.07, mats.lotus, x + Math.cos(a) * r, y, z + Math.sin(a) * r * 0.78, 16, false);
    pad.rotation.y = a;
    if (i % 2 === 0) {
      cyl(THREE, parent, 0.2, 0.26, 0.34, mats.lotusBloom, x + Math.cos(a) * r, y + 0.2, z + Math.sin(a) * r * 0.78, 8, false);
    }
  }
}

function addSpiralStair(THREE, parent, mats, x, y, z, radius, height) {
  cyl(THREE, parent, radius, radius * 1.04, height, mats.concrete, x, y + height / 2, z, 20);
  cyl(THREE, parent, radius * 0.22, radius * 0.22, height * 0.96, mats.concreteDark, x, y + height / 2, z, 10);
  const steps = 22;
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

function scienceWing(THREE, mats, name, east, south, wM, dM, hM, getGroundY) {
  const g = placeGroup(THREE, name, east, south, getGroundY);
  const w = wM * SCALE;
  const d = dM * SCALE;
  const h = hM * SCALE;
  box(THREE, g, w, 0.45, d, mats.scienceGrey, 0, 0.22, 0);
  box(THREE, g, w - 0.12, h, d - 0.12, mats.scienceCream, 0, 0.45 + h / 2, 0);
  // Recessed charcoal wall so the sun-breakers cast a readable brutalist rhythm.
  box(THREE, g, w - 0.4, h - 0.4, 0.08, mats.concreteDark, 0, 0.45 + h / 2, d / 2 + 0.02, false);
  box(THREE, g, w - 0.4, h - 0.4, 0.08, mats.concreteDark, 0, 0.45 + h / 2, -d / 2 - 0.02, false);
  box(THREE, g, 0.08, h - 0.4, d - 0.4, mats.concreteDark, w / 2 + 0.02, 0.45 + h / 2, 0, false);
  box(THREE, g, 0.08, h - 0.4, d - 0.4, mats.concreteDark, -w / 2 - 0.02, 0.45 + h / 2, 0, false);
  const floors = Math.max(3, Math.round(hM / 3.6));
  const pitch = (h - 1.1) / floors;
  for (let i = 0; i < floors; i++) {
    const yy = 1.15 + i * pitch + pitch * 0.42;
    box(THREE, g, w - 1.5, pitch * 0.38, 0.08, mats.glassDeep, 0, yy, d / 2 + 0.08, false);
    box(THREE, g, w - 1.5, pitch * 0.38, 0.08, mats.glassDeep, 0, yy, -d / 2 - 0.08, false);
  }
  // Signature brutalist horizontal concrete sun-shading ribs.
  const ribs = Math.max(18, Math.round(hM / 0.55));
  for (let i = 0; i < ribs; i++) {
    const yy = 1.05 + i * ((h - 1.4) / Math.max(1, ribs - 1));
    box(THREE, g, w + 1.7, 0.28, 2.05, mats.scienceCream, 0, yy, d / 2 + 0.98, true);
    box(THREE, g, w + 1.7, 0.28, 2.05, mats.scienceCream, 0, yy, -d / 2 - 0.98, true);
    box(THREE, g, 2.05, 0.28, d + 1.7, mats.scienceCream, w / 2 + 0.98, yy, 0, true);
    box(THREE, g, 2.05, 0.28, d + 1.7, mats.scienceCream, -w / 2 - 0.98, yy, 0, true);
    box(THREE, g, w + 1.35, 0.12, 1.82, mats.concreteDark, 0, yy - 0.2, d / 2 + 0.86, false);
    box(THREE, g, w + 1.35, 0.12, 1.82, mats.concreteDark, 0, yy - 0.2, -d / 2 - 0.86, false);
    box(THREE, g, 1.82, 0.12, d + 1.35, mats.concreteDark, w / 2 + 0.86, yy - 0.2, 0, false);
    box(THREE, g, 1.82, 0.12, d + 1.35, mats.concreteDark, -w / 2 - 0.86, yy - 0.2, 0, false);
    box(THREE, g, w + 1.18, 0.1, 0.42, mats.whiteConcrete, 0, yy + 0.18, d / 2 + 1.82, false);
    box(THREE, g, w + 1.18, 0.1, 0.42, mats.whiteConcrete, 0, yy + 0.18, -d / 2 - 1.82, false);
  }
  const cols = Math.max(8, Math.round(wM / 4.2));
  for (let c = 0; c <= cols; c++) {
    const mx = -w / 2 + 0.5 + (c / cols) * (w - 1.0);
    box(THREE, g, 0.12, h * 0.9, 0.1, mats.concreteDark, mx, 0.45 + h / 2, d / 2 + 0.08, false);
    box(THREE, g, 0.12, h * 0.9, 0.1, mats.concreteDark, mx, 0.45 + h / 2, -d / 2 - 0.08, false);
  }
  box(THREE, g, w + 0.2, 0.22, d + 0.2, mats.concreteDark, 0, h + 0.55, 0, false);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cyl(THREE, g, 1.05, 1.12, h + 0.7, mats.scienceGrey, sx * (w / 2 - 0.35), (h + 0.7) / 2, sz * (d / 2 - 0.25), 16);
    }
  }
  return g;
}

function buildScienceCentre(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'science-centre';
  // Charles Kuen Kao Building is the north laboratory wing of the courtyard.
  g.add(scienceWing(THREE, mats, 'charles-kuen-kao-building', 366.5, 1715.0, 111, 21, 19.2, getGroundY));
  g.add(scienceWing(THREE, mats, 'science-south-wing', 384.5, 1751.5, 112, 28, 18.9, getGroundY));
  g.add(scienceWing(THREE, mats, 'science-south-block', 366.0, 1764.5, 112, 19, 18.9, getGroundY));
  g.add(scienceWing(THREE, mats, 'science-centre-east-block', 441.5, 1775.5, 19, 39, 32.0, getGroundY));

  const hall = placeGroup(THREE, 'science-centre-auditorium', 353.0, 1743.0, getGroundY);
  box(THREE, hall, 34.2, 0.32, 26.4, mats.granite, 0, 0.16, 0, false);
  box(THREE, hall, 10.4, 5.2, 12.2, mats.scienceGrey, 5.6, 2.6, 0);
  for (const sz of [-1, 1]) {
    cyl(THREE, hall, 0.92, 0.98, 7.4, mats.scienceGrey, -10.2, 3.7, sz * 8.8, 18);
    cyl(THREE, hall, 0.92, 0.98, 7.4, mats.scienceGrey, 9.6, 3.7, sz * 8.8, 18);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      box(THREE, hall, 0.07, 6.6, 0.07, mats.concreteDark, -10.2 + Math.cos(a) * 0.88, 3.7, sz * 8.8 + Math.sin(a) * 0.88, false);
      box(THREE, hall, 0.07, 6.6, 0.07, mats.concreteDark, 9.6 + Math.cos(a) * 0.88, 3.7, sz * 8.8 + Math.sin(a) * 0.88, false);
    }
  }
  // Cantilevered lecture-theatre "mushroom" facing University Mall, with the CUHK crest.
  const drum = box(THREE, hall, 36.4, 11.2, 27.4, mats.scienceGrey, -4.2, 10.45, 0);
  drum.rotation.y = 0.02;
  box(THREE, hall, 37.6, 0.62, 28.6, mats.concreteDark, -4.2, 16.2, 0, false);
  box(THREE, hall, 26.2, 3.4, 0.62, mats.concreteDark, -4.2, 10.45, 13.85, false);
  box(THREE, hall, 22.2, 1.45, 4.2, mats.scienceGrey, -9.4, 5.95, 0, false);
  for (let i = -14; i <= 14; i++) {
    box(THREE, hall, 35.2, 0.42, 0.62, mats.scienceCream, -4.2, 5.55, i * 0.92, true);
    box(THREE, hall, 34.8, 0.1, 0.5, mats.concreteDark, -4.2, 5.28, i * 0.92, false);
  }
  for (let i = 0; i < 11; i++) {
    box(THREE, hall, 35.8, 0.18, 27.6, mats.concreteDark, -4.2, 6.15 + i * 0.92, 0, false);
    box(THREE, hall, 36.2, 0.32, 0.48, mats.scienceCream, -4.2, 6.38 + i * 0.92, 13.85, false);
    box(THREE, hall, 36.2, 0.32, 0.48, mats.scienceCream, -4.2, 6.38 + i * 0.92, -13.85, false);
  }
  for (const sz of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      box(THREE, hall, 0.2, 10.2, 0.58, mats.scienceGrey, -4.2 - 15.2 + i * 2.45, 10.45, sz * 13.85, true);
    }
  }
  addSpiralStair(THREE, hall, mats, -13.0, 0.2, -9.4, 2.55, 9.8);
  addSpiralStair(THREE, hall, mats, -13.0, 0.2, 9.4, 2.55, 9.8);
  box(THREE, hall, 0.85, 10.6, 16.8, mats.scienceCream, -21.15, 10.35, 0);
  box(THREE, hall, 0.32, 10.0, 10.0, mats.whiteConcrete, -21.85, 10.75, 0, false);
  const crest = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6), mats.crest);
  crest.position.set(-22.05, 10.75, 0);
  crest.rotation.y = -Math.PI / 2;
  addMesh(hall, crest, false);
  for (let i = 0; i < 10; i++) {
    box(THREE, hall, 0.48, 0.32, 26.2, mats.scienceCream, -22.25, 6.35 + i * 0.92, 0, true);
  }
  box(THREE, hall, 8.4, 0.22, 18.6, mats.graniteLite, -24.6, 0.22, 0, false);
  for (let i = 0; i < 6; i++) {
    box(THREE, hall, 1.15, 0.14, 16.8, i % 2 ? mats.granite : mats.graniteLite, -26.4 - i * 0.42, 0.1 + i * 0.12, 0, false);
  }
  g.add(hall);

  const court = placeGroup(THREE, 'science-centre-courtyard', 353.0, 1738.0, getGroundY);
  box(THREE, court, 28 * SCALE, 0.12, 24 * SCALE, mats.graniteLite, 0, 0.08, 0, false);
  box(THREE, court, 26.4 * SCALE, 0.08, 22.4 * SCALE, mats.granite, 0, 0.16, 0, false);
  box(THREE, court, 12 * SCALE, 0.14, 9 * SCALE, mats.lawn, -3.4, 0.22, 1.6, false);
  box(THREE, court, 9 * SCALE, 0.14, 7.2 * SCALE, mats.lawnLite, 4.8, 0.22, -2.4, false);
  box(THREE, court, 8.4 * SCALE, 0.1, 3.2 * SCALE, mats.graniteLite, 0.4, 0.2, 8.4 * SCALE, false);
  for (let i = 0; i < 5; i++) {
    box(THREE, court, 10.4, 0.12, 0.62, mats.graniteLite, 0, 0.08 + i * 0.12, 11.2 - i * 0.42, false);
  }
  addCanopyTree(THREE, court, mats, -5.2, 0.22, 2.4, 1.28);
  addCanopyTree(THREE, court, mats, 5.6, 0.22, -2.8, 1.18);
  addTree(THREE, court, mats, 1.4, 0.22, 4.8, 1.28);
  addTree(THREE, court, mats, -1.6, 0.22, -4.2, 1.15);
  g.add(court);
  return g;
}

function mallTerraceGrade(getGroundY) {
  // Sample the complete terrace footprint, not individual paving modules.
  let high = -Infinity;
  let low = Infinity;
  for (let east = 64; east <= 206; east += 1) {
    for (let south = 1721; south <= 1757; south += 1) {
      const y = getGroundY(...surveyToScene(east, south));
      high = Math.max(high, y);
      low = Math.min(low, y);
    }
  }
  return { top: high + 0.34, bottom: low - 0.24 };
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

function buildMall(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'university-mall';
  const grade = mallTerraceGrade(getGroundY);
  const yMall = grade.top;
  const [deckX, deckZ] = surveyToScene(135, 1739);
  const foundationH = grade.top - grade.bottom - 0.16;
  box(THREE, g, 142 * SCALE, foundationH, 36 * SCALE, mats.graniteDark, deckX, grade.bottom + foundationH / 2, deckZ, false);
  box(THREE, g, 142 * SCALE, 0.16, 36 * SCALE, mats.granite, deckX, yMall - 0.08, deckZ, false);
  for (const side of [-1, 1]) {
    box(THREE, g, 142 * SCALE, 0.022, 0.48 * SCALE, mats.graniteLite, deckX, yMall + 0.011, deckZ + side * 16.9 * SCALE, false);
  }

  // Solid, adjoining treads meet the terrace at its two transverse edges.
  for (const [edge, direction, run] of [[64, -1, 6], [206, 1, 4]]) {
    const endEast = edge + direction * run;
    const endY = direction > 0
      ? getGroundY(...surveyToScene(213.6, 1738.512)) + 0.47
      : getGroundY(...surveyToScene(endEast, 1739)) + 0.08;
    const count = Math.max(4, Math.ceil(Math.abs(yMall - endY) / 0.16));
    const tread = run / count;
    const baseY = Math.min(grade.bottom, endY - 0.24);
    for (let i = 0; i < count; i++) {
      const [x, z] = surveyToScene(edge + direction * (i + 0.5) * tread, 1739);
      const top = yMall + (endY - yMall) * (i + 1) / count;
      box(THREE, g, tread * SCALE, top - baseY, 26.4 * SCALE, i % 2 ? mats.granite : mats.graniteLite, x, (top + baseY) / 2, z, false);
    }
  }

  for (let east = 210; east <= 312; east += 7.2) {
    const south = 1738.2 + (east - 106) * 0.003;
    const [x, z] = surveyToScene(east + 3.6, south);
    const y = getGroundY(x, z);
    const slab = box(THREE, g, 7.2 * SCALE, 0.18, 26.4 * SCALE, mats.granite, x, y + 0.38, z, false);
    slab.material.polygonOffset = true;
    slab.material.polygonOffsetFactor = -1;
    slab.material.polygonOffsetUnits = -1;
    slab.receiveShadow = true;
    box(THREE, g, 7.3 * SCALE, 0.04, 1.35 * SCALE, mats.graniteLite, x, y + 0.18, z - 9.2 * SCALE, false);
    box(THREE, g, 7.3 * SCALE, 0.04, 1.35 * SCALE, mats.graniteLite, x, y + 0.18, z + 9.2 * SCALE, false);
  }

  const [px, pz] = surveyToScene(86, 1740);
  const py = yMall - 0.2;

  // The plaza and all reflecting basins share the same finished paving level.
  for (const side of [-1, 1]) {
    const [bx, bz] = surveyToScene(106, 1739 + side * 11.4);
    addMallBasin(THREE, g, mats, bx, bz, 15.6 * SCALE, 5.8 * SCALE, yMall);
  }
  const [libraryX, libraryZ] = surveyToScene(76, 1740);
  addMallBasin(THREE, g, mats, libraryX, libraryZ, 6.4 * SCALE, 18 * SCALE, yMall);

  // Terraced lawn planters and a long reflecting pool along the mall axis.
  for (const side of [-1, 1]) {
    for (let east = 140; east <= 292; east += 22) {
      const south = 1738.2 + (east - 106) * 0.003 + side * 16.8;
      const [x, z] = surveyToScene(east, south);
      const y = east <= 206 ? yMall - 0.05 : getGroundY(x, z);
      box(THREE, g, 20.4 * SCALE, 0.22, 8.8 * SCALE, mats.graniteDark, x, y + 0.16, z, false);
      box(THREE, g, 19.2 * SCALE, 0.14, 7.6 * SCALE, mats.lawn, x, y + 0.3, z, false);
      box(THREE, g, 17.6 * SCALE, 0.1, 6.2 * SCALE, mats.lawnLite, x, y + 0.4, z, false);
    }
  }

  const [rx, rz] = surveyToScene(176, 1738.4);
  addMallBasin(THREE, g, mats, rx, rz, 46 * SCALE, 8.4 * SCALE, yMall);

  for (const side of [-1, 1]) {
    cyl(THREE, g, 0.07, 0.09, 7.4, mats.silver, px + side * 4.6, py + 3.9, pz - 8.8, 10);
    box(THREE, g, 1.5, 0.9, 0.04, mats.flagRed, px + side * 4.6 + 0.78, py + 6.9, pz - 8.8, false);
  }

  for (const side of [-1, 1]) {
    for (let east = 112; east <= 304; east += 14) {
      const treeEast = east === 112 ? 118 : east;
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
      const south = 1738.2 + (bayEast - 106) * 0.003 + side * 12.15;
      const [x, z] = surveyToScene(bayEast, south);
      const y = bayEast <= 206 ? yMall : getGroundY(x, z) + 0.18;
      addMallColonnade(THREE, g, mats, x, y, z, (east === 116 ? 9.6 : 16.4) * SCALE, true);
    }
  }

  // A single axial Beacon basin replaces the overlapping plaza pool meshes.
  const [gx, gz] = surveyToScene(118.5, 1740);
  addMallBasin(THREE, g, mats, gx, gz, 22.4 * SCALE, 13.2 * SCALE, yMall);

  // Keep secondary flights beyond the level reflecting-pool terrace.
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
  const g = placeGroup(THREE, 'gate-of-wisdom', 91, 1740, getGroundY);
  g.rotation.y = Math.PI / 2;
  const grade = mallTerraceGrade(getGroundY);
  // Preserve the sculptor's local coordinates while seating the bronze on the deck.
  g.position.y = grade.top - 1.28;
  g.userData.groundY = grade.top;
  box(THREE, g, 12.8, 0.045, 9.4, mats.graniteLite, 0, 1.3025, 0, false);
  box(THREE, g, 11.2, 0.025, 8.0, mats.pinkGranite, 0, 1.3375, 0, false);

  // Ju Ming Gate of Wisdom: two carved bronze masses, walk-through arch, split lintel.
  const leftPier = box(THREE, g, 1.72, 4.15, 1.62, mats.bronze, -3.55, 3.42, 0.02);
  leftPier.rotation.z = 0.02;
  const leftFoot = box(THREE, g, 2.15, 1.15, 1.85, mats.bronzeLite, -3.72, 1.92, 0.06);
  leftFoot.rotation.z = 0.04;
  const leftWing = box(THREE, g, 2.35, 1.55, 1.42, mats.bronze, -4.85, 4.55, 0.18);
  leftWing.rotation.z = 0.42;
  leftWing.rotation.y = 0.18;
  const leftHaunch = box(THREE, g, 2.55, 1.22, 1.48, mats.bronzeLite, -3.95, 5.55, 0.08);
  leftHaunch.rotation.z = 0.22;
  const leftBeam = box(THREE, g, 5.35, 1.28, 1.38, mats.bronze, -1.05, 6.28, 0);
  leftBeam.rotation.z = 0.04;
  const leftRidge = box(THREE, g, 4.55, 0.32, 1.12, mats.bronzeLite, -0.95, 7.02, 0.02);
  leftRidge.rotation.z = 0.03;
  const leftNose = box(THREE, g, 0.95, 0.88, 1.05, mats.bronze, -2.15, 5.72, 0.1);
  leftNose.rotation.z = -0.22;

  const rightPier = box(THREE, g, 1.82, 4.25, 1.72, mats.bronze, 3.48, 3.48, -0.04);
  rightPier.rotation.z = -0.03;
  const cavity = box(THREE, g, 0.78, 1.55, 0.62, mats.charcoal, 3.92, 2.55, 0.62, false);
  cavity.rotation.z = -0.1;
  const rightHaunch = box(THREE, g, 2.35, 1.35, 1.52, mats.bronzeLite, 3.95, 5.62, -0.06);
  rightHaunch.rotation.z = -0.28;
  const rightHead = box(THREE, g, 1.85, 1.72, 1.42, mats.bronze, 4.35, 6.85, -0.08);
  rightHead.rotation.z = -0.48;
  rightHead.rotation.y = -0.16;
  const rightBeam = box(THREE, g, 4.65, 1.18, 1.32, mats.bronze, 1.15, 6.42, 0);
  rightBeam.rotation.z = -0.03;
  const rightNose = box(THREE, g, 0.92, 0.95, 1.02, mats.bronze, 2.15, 5.82, -0.05);
  rightNose.rotation.z = 0.18;

  // Signature split in the lintel so the two Ju Ming masses stay readable.
  box(THREE, g, 0.12, 1.42, 1.22, mats.bronzeLite, 0.04, 6.38, 0, false);

  for (const [fx, fy, fz, rw, rh, rd, rz, ry] of [
    [-4.55, 4.15, 0.78, 0.88, 1.45, 0.42, 0.16, 0.12],
    [-2.95, 5.85, -0.58, 1.12, 0.78, 0.48, -0.14, -0.08],
    [-5.15, 5.55, 0.22, 0.78, 0.95, 0.55, 0.28, 0.16],
    [4.45, 4.25, 0.72, 0.88, 1.28, 0.44, -0.2, -0.12],
    [2.85, 5.95, -0.55, 1.05, 0.72, 0.44, 0.12, 0.08],
    [4.85, 5.85, -0.16, 0.72, 1.05, 0.5, -0.26, -0.14],
  ]) {
    const facet = box(THREE, g, rw, rh, rd, mats.bronzeLite, fx, fy, fz, true);
    facet.rotation.z = rz;
    facet.rotation.y = ry;
  }

  // Basin geometry belongs to buildMall so the rotated sculpture cannot duplicate it.
  return g;
}

function libraryFins(THREE, parent, mats, w, d, y0, h) {
  const n = 28;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.42 + i * ((w - 0.84) / (n - 1));
    for (const face of [1, -1]) {
      const z = face * (d / 2 + 0.28);
      const fin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.52, 0.52, h, 16, 1, false, face > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI),
        mats.libraryWhite,
      );
      fin.position.set(x, y0 + h / 2, z);
      addMesh(parent, fin, true);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 10, 0, Math.PI), mats.limestoneLite);
      cap.position.set(x, y0 + h, z);
      cap.rotation.y = face > 0 ? 0 : Math.PI;
      cap.scale.set(1, 0.72, 1);
      addMesh(parent, cap, true);
      box(THREE, parent, 0.09, h * 0.84, 0.05, mats.glassDeep, x, y0 + h / 2, z + face * 0.4, false);
      // Stepped concrete sun-breaker shelves between the cylindrical fins.
      for (let s = 0; s < 4; s++) {
        box(THREE, parent, 0.58, 0.08, 0.34, mats.librarySand, x, y0 + h * (0.16 + s * 0.22), z + face * 0.28, false);
      }
    }
  }
  const m = 20;
  for (let i = 0; i < m; i++) {
    const z = -d / 2 + 0.55 + i * ((d - 1.1) / (m - 1));
    for (const face of [1, -1]) {
      const x = face * (w / 2 + 0.28);
      const fin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.44, 0.44, h, 14, 1, false, face > 0 ? 0 : Math.PI, Math.PI),
        mats.libraryWhite,
      );
      fin.position.set(x, y0 + h / 2, z);
      addMesh(parent, fin, true);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.44, 12, 8, 0, Math.PI), mats.limestoneLite);
      cap.position.set(x, y0 + h, z);
      cap.rotation.y = face > 0 ? Math.PI / 2 : -Math.PI / 2;
      cap.scale.set(1, 0.72, 1);
      addMesh(parent, cap, true);
    }
  }
}

function buildLibrary(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'university-library';

  const main = placeGroup(THREE, 'library-main', 44.7, 1739.6, getGroundY);
  const mw = 42.4 * SCALE;
  const md = 35.2 * SCALE;
  const podiumH = 7.4 * SCALE;
  box(THREE, main, mw, 0.55, md, mats.librarySand, 0, 0.28, 0);
  box(THREE, main, mw - 0.3, podiumH, md - 0.3, mats.libraryWhite, 0, 0.55 + podiumH / 2, 0);
  for (const zz of [-md * 0.32, -md * 0.16, 0, md * 0.16, md * 0.32]) {
    box(THREE, main, 0.08, podiumH * 0.78, 0.18, mats.glassDeep, mw / 2 + 0.04, 0.7 + podiumH * 0.42, zz, false);
    box(THREE, main, 0.08, podiumH * 0.78, 0.18, mats.glassDeep, -mw / 2 - 0.04, 0.7 + podiumH * 0.42, zz, false);
  }
  for (let i = -6; i <= 6; i++) {
    box(THREE, main, 0.14, podiumH * 0.74, 0.08, mats.glassDeep, i * 1.55, 0.7 + podiumH * 0.42, -md / 2 - 0.04, false);
    box(THREE, main, 0.14, podiumH * 0.74, 0.08, mats.glassDeep, i * 1.55, 0.7 + podiumH * 0.42, md / 2 + 0.04, false);
  }
  box(THREE, main, mw + 1.35, 2.15, md + 1.35, mats.chevron, 0, 0.55 + podiumH + 1.08, 0);
  box(THREE, main, mw + 1.25, 0.14, md + 1.25, mats.librarySand, 0, 0.55 + podiumH + 0.08, 0, false);
  box(THREE, main, mw + 1.25, 0.14, md + 1.25, mats.librarySand, 0, 0.55 + podiumH + 2.08, 0, false);
  const finH = 8.4 * SCALE;
  const finY = 0.55 + podiumH + 2.22;
  box(THREE, main, mw + 1.15, finH, md + 1.15, mats.waffle, 0, finY + finH / 2, 0);
  libraryFins(THREE, main, mats, mw + 1.15, md + 1.15, finY, finH);
  box(THREE, main, mw + 1.5, 0.22, md + 1.5, mats.librarySand, 0, finY + finH + 0.12, 0, false);
  box(THREE, main, 10.6, 3.4, 8.4, mats.slate, -1.1, finY + finH + 1.85, 0);
  box(THREE, main, 11.0, 0.16, 8.8, mats.charcoal, -1.1, finY + finH + 3.62, 0, false);
  for (let i = -3; i <= 3; i++) {
    box(THREE, main, 0.7, 0.85, 0.1, mats.glassLite, -1.1 + i * 1.25, finY + finH + 1.9, 4.26, false);
  }
  g.add(main);

  const tower = placeGroup(THREE, 'tin-ka-ping-building', 2.5, 1739.5, getGroundY);
  const tw = 21.0 * SCALE;
  const td = 35.0 * SCALE;
  const shaftH = 32.4 * SCALE;
  box(THREE, tower, tw + 1.4, 6.2 * SCALE, td + 0.6, mats.libraryWhite, 0, 3.1 * SCALE, 0);
  for (let i = -7; i <= 7; i++) {
    box(THREE, tower, 0.22, 4.6 * SCALE, 0.22, mats.librarySand, i * 0.78, 2.4 * SCALE, td / 2 + 0.55);
  }
  box(THREE, tower, tw + 1.6, 0.22, 1.4, mats.librarySand, 0, 5.55 * SCALE, td / 2 + 0.7, false);
  for (let i = -6; i <= 6; i++) {
    box(THREE, tower, 0.16, 4.4 * SCALE, 0.08, mats.glassDeep, i * 0.72, 3.2 * SCALE, td / 2 + 0.38, false);
  }
  // Glass-and-limestone atrium extension: limestone piers, glass curtain, crisp mullions.
  const shaftMat = mat(THREE, 0x7f8a90, { roughness: 0.56 });
  box(THREE, tower, tw, shaftH, td, shaftMat, 0, 6.2 * SCALE + shaftH / 2, 0);
  box(THREE, tower, tw + 2.6, shaftH * 0.94, 1.55, mats.glassBlue, 0, 6.2 * SCALE + shaftH * 0.5, td / 2 + 0.92, false);
  box(THREE, tower, tw + 2.8, 0.22, 1.75, mats.limestoneLite, 0, 6.2 * SCALE + shaftH * 0.97, td / 2 + 0.98, false);
  const pierN = 8;
  for (let i = 0; i <= pierN; i++) {
    const px = -tw / 2 + (tw * i) / pierN;
    box(THREE, tower, 0.34, shaftH * 0.94, 0.52, mats.limestoneLite, px, 6.2 * SCALE + shaftH * 0.5, td / 2 + 1.58, true);
    box(THREE, tower, 0.28, shaftH * 0.9, 0.36, mats.limestoneLite, px, 6.2 * SCALE + shaftH * 0.5, -td / 2 - 0.28, true);
  }
  for (let yy = 8.2 * SCALE; yy <= 36.5 * SCALE; yy += 2.05 * SCALE) {
    box(THREE, tower, tw - 0.4, 0.78, 0.08, mats.glassDeep, 0, yy, td / 2 + 1.64, false);
    box(THREE, tower, tw - 0.4, 0.78, 0.08, mats.glassDeep, 0, yy, -td / 2 - 0.06, false);
    box(THREE, tower, 0.08, 0.78, td - 0.6, mats.glassDeep, tw / 2 + 0.05, yy, 0, false);
    box(THREE, tower, 0.08, 0.78, td - 0.6, mats.glassDeep, -tw / 2 - 0.05, yy, 0, false);
    box(THREE, tower, tw + 0.35, 0.1, 0.18, mats.silver, 0, yy + 0.5, td / 2 + 1.7, false);
    box(THREE, tower, tw + 0.2, 0.08, 0.14, mats.silver, 0, yy + 0.5, -td / 2 - 0.12, false);
    for (let m = -4; m <= 4; m++) {
      box(THREE, tower, 0.06, 0.78, 0.09, mats.silver, m * 1.15, yy, td / 2 + 1.68, false);
      box(THREE, tower, 0.06, 0.78, 0.09, mats.silver, m * 1.15, yy, -td / 2 - 0.1, false);
    }
  }
  // Connecting atrium volume between the 1972 library and Tin Ka Ping shaft.
  box(THREE, tower, tw + 4.6, 8.4 * SCALE, 6.4, mats.glassLite, tw / 2 + 3.4, 6.2 * SCALE + 4.2 * SCALE, 0, false);
  box(THREE, tower, tw + 4.8, 0.18, 6.6, mats.limestoneLite, tw / 2 + 3.4, 6.2 * SCALE + 8.5 * SCALE, 0, false);
  const crownH = 6.4 * SCALE;
  const crownY = 6.2 * SCALE + shaftH;
  box(THREE, tower, tw + 0.9, crownH, td + 0.9, mats.libraryWhite, 0, crownY + crownH / 2, 0);
  addVerticalFins(THREE, tower, mats, 18, tw + 0.4, crownY + crownH / 2, crownH - 0.15, td / 2 + 0.52, 0.16, 0.28);
  addVerticalFins(THREE, tower, mats, 18, tw + 0.4, crownY + crownH / 2, crownH - 0.15, -td / 2 - 0.52, 0.16, 0.28);
  for (let i = -7; i <= 7; i++) {
    box(THREE, tower, 0.42, crownH * 0.62, 0.08, mats.glassDeep, i * 0.72, crownY + crownH * 0.48, td / 2 + 0.58, false);
  }
  box(THREE, tower, tw + 0.9, 0.18, td + 0.9, mats.white, 0, crownY + crownH + 0.1, 0, false);
  g.add(tower);

  const entry = placeGroup(THREE, 'library-entrance', 70.6, 1740.4, getGroundY);
  for (let i = 0; i < 16; i++) {
    box(THREE, entry, 18.6 * SCALE, 0.14, 26.8 * SCALE - i * 0.1, i % 2 ? mats.granite : mats.graniteLite, -0.4 + i * 0.26, 0.08 + i * 0.13, 0, false);
  }
  box(THREE, entry, 7.4, 0.22, 16.8 * SCALE, mats.graniteLite, 3.6, 2.18, 0, false);
  box(THREE, entry, 4.8, 4.35, 13.6 * SCALE, mats.libraryWhite, -1.15, 4.35, 0);
  box(THREE, entry, 0.14, 3.65, 10.8 * SCALE, mats.glassDeep, 1.35, 4.15, 0, false);
  for (const sz of [-5.8, -2.9, 0, 2.9, 5.8]) {
    box(THREE, entry, 0.5, 4.15, 0.5, mats.limestoneLite, 3.85, 4.25, sz);
  }
  box(THREE, entry, 9.4, 0.32, 16.6 * SCALE, mats.libraryWhite, 2.15, 6.55, 0);
  box(THREE, entry, 9.8, 0.12, 17.0 * SCALE, mats.white, 2.15, 6.78, 0, false);
  box(THREE, entry, 7.2, 0.1, 5.4, mats.limestoneLite, 1.55, 6.28, 0, false);
  g.add(entry);
  return g;
}

function buildLeeShauKee(THREE, mats, getGroundY) {
  const g = placeGroup(THREE, 'lee-shau-kee-building', -56.9, 1734.2, getGroundY);
  const h = 42.2 * SCALE;
  const longW = 32 * SCALE;
  const longD = 61 * SCALE;
  box(THREE, g, longW, 0.7, longD, mats.cream, 0, 0.35, 0);
  box(THREE, g, longW - 0.25, h, longD - 0.25, mats.cream, 0, 0.7 + h / 2, 0);
  addRibbonWindows(THREE, g, mats, longW, longD, 10, 2.3, h / 10.4, mats.glassBlue);
  for (let i = 0; i < 9; i++) {
    const yy = 3.1 + i * (h / 10);
    box(THREE, g, longW + 0.7, 0.08, 0.55, mats.silver, 0, yy + 0.55, longD / 2 + 0.28, false);
    box(THREE, g, longW + 0.7, 0.08, 0.55, mats.silver, 0, yy + 0.55, -longD / 2 - 0.28, false);
  }
  box(THREE, g, longW + 0.3, 0.22, longD + 0.3, mats.slate, 0, 0.7 + h + 0.12, 0, false);

  const wing = new THREE.Group();
  wing.position.set(-28.0 * SCALE, 0, 6.0 * SCALE);
  const ww = 56 * SCALE;
  const wd = 17 * SCALE;
  const wh = 29 * SCALE;
  box(THREE, wing, ww, 0.7, wd, mats.cream, 0, 0.35, 0);
  box(THREE, wing, ww - 0.2, wh, wd - 0.2, mats.white, 0, 0.7 + wh / 2, 0);
  addRibbonWindows(THREE, wing, mats, ww, wd, 7, 2.2, wh / 7.4, mats.glassDeep);
  box(THREE, wing, ww + 0.2, 0.2, wd + 0.2, mats.slate, 0, 0.7 + wh + 0.1, 0, false);
  g.add(wing);

  for (let i = 0; i < 6; i++) {
    box(THREE, g, 10 * SCALE, 0.16, 8 * SCALE, mats.graniteLite, 8 * SCALE, 0.1 + i * 0.14, 18 * SCALE + i * 0.4, false);
  }
  return g;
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

function buildMongManWai(THREE, mats, getGroundY) {
  const g = placeGroup(THREE, 'mong-man-wai-building', 483.45, 1677.55, getGroundY);
  const w = 28 * SCALE;
  const d = 62 * SCALE;
  const h = 45.9 * SCALE;
  box(THREE, g, w + 1.2, 5.4 * SCALE, d * 0.42, mats.cream, 0, 2.7 * SCALE, d * 0.28);
  box(THREE, g, w * 0.72, 4.6 * SCALE, 0.1, mats.tealGlass, 0, 2.5 * SCALE, d * 0.28 + d * 0.21 + 0.06, false);
  box(THREE, g, w, 1.2, d, mats.whiteConcrete, 0, 0.6, 0);
  box(THREE, g, w - 0.25, h, d - 0.25, mats.white, 0, 1.2 + h / 2, 0);
  const floors = 11;
  for (let i = 0; i < floors; i++) {
    const yy = 3.0 + i * ((h - 3.4) / floors);
    box(THREE, g, w - 1.3, 1.05, 0.08, mats.tealGlass, 0, yy, d / 2 + 0.03, false);
    box(THREE, g, w - 1.3, 1.05, 0.08, mats.glassDeep, 0, yy, -d / 2 - 0.03, false);
    box(THREE, g, 0.08, 1.05, d - 1.5, mats.tealGlass, w / 2 + 0.03, yy, 0, false);
    box(THREE, g, w + 0.12, 0.12, d + 0.12, mats.whiteConcrete, 0, yy + 0.72, 0, false);
  }
  const pierN = Math.max(6, Math.round(d / 4.2));
  for (let i = 0; i <= pierN; i++) {
    const z = -d / 2 + 0.6 + (i / pierN) * (d - 1.2);
    box(THREE, g, 0.22, h - 0.4, 0.28, mats.whiteConcrete, w / 2 + 0.08, 1.2 + h / 2, z, true);
  }
  box(THREE, g, w + 0.3, 0.24, d + 0.3, mats.whiteConcrete, 0, 1.2 + h + 0.14, 0, false);

  cyl(THREE, g, 2.35, 2.45, h + 6.4, mats.lime, w / 2 + 1.6, (h + 6.4) / 2, -d / 2 + 6.5, 22);
  cyl(THREE, g, 2.5, 2.5, 0.28, mats.limeDeep, w / 2 + 1.6, h + 6.5, -d / 2 + 6.5, 22, false);
  for (let i = 0; i < 11; i++) {
    cyl(THREE, g, 2.52, 2.52, 0.08, mats.white, w / 2 + 1.6, 3.2 + i * 3.4, -d / 2 + 6.5, 22, false);
  }
  return g;
}

function buildLadyShaw(THREE, mats, getGroundY) {
  const g = placeGroup(THREE, 'lady-shaw-building', 248.18, 1803.9, getGroundY);
  const w = 62 * SCALE;
  const d = 59 * SCALE;
  const h = 16.0 * SCALE;
  box(THREE, g, w, 1.3, d, mats.charcoal, 0, 0.65, 0);
  box(THREE, g, w - 0.2, h, d - 0.2, mats.scienceCream, 0, 1.3 + h / 2, 0);
  const floors = 5;
  for (let i = 0; i < floors; i++) {
    const yy = 2.15 + i * ((h - 1.4) / floors);
    box(THREE, g, w - 1.6, 0.85, 0.08, mats.glassDeep, 0, yy, d / 2 + 0.03, false);
    box(THREE, g, w + 0.35, 0.22, d + 0.35, mats.whiteConcrete, 0, yy + 0.62, 0, false);
    const cols = 10;
    for (let c = 0; c <= cols; c++) {
      const mx = -w / 2 + 1.1 + (c / cols) * (w - 2.2);
      box(THREE, g, 0.16, 1.05, 0.22, mats.white, mx, yy, d / 2 + 0.14, false);
    }
  }
  for (let i = 0; i < 5; i++) {
    const hole = cyl(THREE, g, 0.55, 0.55, 0.18, mats.charcoal, w / 2 + 0.08, 3.4 + i * 0.05, -d * 0.28 + i * 1.35, 16, false);
    hole.rotation.z = Math.PI / 2;
  }
  for (let i = 0; i < 7; i++) {
    const tooth = box(THREE, g, 2.4, h * 0.92, 2.1, mats.white, -w / 2 - 0.4, 1.3 + h * 0.46, -d / 2 + 3.2 + i * 3.4);
    tooth.rotation.y = 0.18;
  }
  box(THREE, g, 4.2, h + 1.4, 4.6, mats.whiteConcrete, w / 2 - 1.4, (h + 1.4) / 2, d / 2 - 1.6);
  box(THREE, g, w + 0.3, 0.22, d + 0.3, mats.roof, 0, 1.3 + h + 0.12, 0, false);
  box(THREE, g, 6.4, 1.5, 4.2, mats.slate, -4, 1.3 + h + 0.9, -3);
  return g;
}

function buildHoSinHang(THREE, mats, getGroundY) {
  const g = placeGroup(THREE, 'ho-sin-hang-engineering', 290.0, 1906.0, getGroundY);
  const w = 36 * SCALE;
  const d = 48 * SCALE;
  const h = 55.7 * SCALE;
  box(THREE, g, w + 1.4, 2.2, d + 1.2, mats.sandstone, 0, 1.1, 0);
  box(THREE, g, w, h, d, mats.sandstone, 0, 2.2 + h / 2, 0);
  const floors = 13;
  for (let i = 0; i < floors; i++) {
    const yy = 3.4 + i * ((h - 2.2) / floors);
    box(THREE, g, w - 1.4, 1.15, 0.08, mats.glassDeep, 0, yy, d / 2 + 0.03, false);
    box(THREE, g, w - 1.4, 1.15, 0.08, mats.glassDeep, 0, yy, -d / 2 - 0.03, false);
    box(THREE, g, 0.08, 1.15, d - 1.4, mats.glassDeep, w / 2 + 0.03, yy, 0, false);
    box(THREE, g, w + 0.16, 0.14, d + 0.16, mats.sand, 0, yy + 0.78, 0, false);
  }
  for (const sx of [-1, 1]) {
    box(THREE, g, 3.4, h - 2.4, 4.2, mats.sand, sx * (w / 2 + 0.6), 2.2 + (h - 2.4) / 2, -d * 0.18);
    box(THREE, g, 2.6, h - 6.2, 3.4, mats.sandstone, sx * (w / 2 + 1.5), 2.2 + (h - 6.2) / 2, d * 0.22);
  }
  box(THREE, g, w + 1.8, 2.6, d + 1.4, mats.sand, 0, 2.2 + h + 1.2, 0);
  box(THREE, g, 8.4, 1.8, 6.2, mats.slate, 2.2, 2.2 + h + 3.3, -1.4);
  return g;
}

function buildMongEngineering(THREE, mats, getGroundY) {
  const g = placeGroup(THREE, 'william-mong-engineering', 352.0, 1896.0, getGroundY);
  const w = 34 * SCALE;
  const d = 43 * SCALE;
  const h = 54.5 * SCALE;
  // Recess the ground floor on all four sides, including the road frontage.
  box(THREE, g, w - 0.64, 3.2, d - 0.88, mats.silver, 0, 1.6, 0);
  box(THREE, g, w - 0.16, 0.2, d - 0.16, mats.whiteConcrete, 0, 3.3, 0);
  box(THREE, g, w, h, d, mats.white, 0, 3.4 + h / 2, 0);
  const floors = 12;
  for (let i = 0; i < floors; i++) {
    const yy = 4.6 + i * ((h - 2.4) / floors);
    box(THREE, g, w - 0.9, 1.2, 0.08, mats.glassBlue, 0, yy, d / 2 + 0.03, false);
    box(THREE, g, w - 0.9, 1.2, 0.08, mats.glassBlue, 0, yy, -d / 2 - 0.03, false);
    box(THREE, g, 0.08, 1.2, d - 0.9, mats.glassBlue, w / 2 + 0.03, yy, 0, false);
    box(THREE, g, w + 0.55, 0.08, 0.42, mats.silver, 0, yy + 0.72, d / 2 + 0.22, false);
    box(THREE, g, w + 0.55, 0.08, 0.42, mats.silver, 0, yy + 0.72, -d / 2 - 0.22, false);
  }
  box(THREE, g, Math.min(8.6, w - 1.2), 2.85, 0.12, mats.glassDeep, 0, 1.625, d / 2 - 0.39, false);
  box(THREE, g, Math.min(12.4, w - 0.8), 0.14, 0.48, mats.silver, 0, 3.12, d / 2 - 0.26, false);
  box(THREE, g, w + 0.3, 0.24, d + 0.3, mats.slate, 0, 3.4 + h + 0.12, 0, false);
  box(THREE, g, 7.2, 1.8, 5.4, mats.charcoal, -3, 3.4 + h + 1.05, 0);
  return g;
}

function buildShawHall(THREE, mats, getGroundY) {
  const g = placeGroup(THREE, 'sir-run-run-shaw-hall', 273.0, 1667.0, getGroundY);
  const w = 48 * SCALE;
  const d = 36 * SCALE;
  box(THREE, g, w, 5.4, d, mats.white, 0, 2.7, 0);
  box(THREE, g, w + 0.4, 4.6, d * 0.72, mats.whiteConcrete, 0, 7.6, -1.2);
  box(THREE, g, w * 0.86, 0.28, 7.4, mats.white, 0, 6.55, d / 2 + 2.4);
  for (const sx of [-1, 1]) {
    box(THREE, g, 0.55, 3.4, 0.55, mats.whiteConcrete, sx * 8.4, 4.7, d / 2 + 2.1);
  }
  box(THREE, g, w * 0.7, 1.6, 0.1, mats.glassDeep, 0, 2.4, d / 2 + 0.06, false);
  for (let i = 0; i < 7; i++) {
    box(THREE, g, 16, 0.16, 1.1, mats.graniteLite, 0, 0.1 + i * 0.16, d / 2 + 4.6 - i * 0.35, false);
  }
  box(THREE, g, 10.4, 6.8, 8.2, mats.white, w * 0.28, 8.8, -d * 0.22);
  box(THREE, g, w + 0.3, 0.22, d * 0.76, mats.roof, 0, 10.05, -1.2, false);
  return g;
}

function buildAdminBuilding(THREE, mats, getGroundY) {
  const g = placeGroup(THREE, 'university-administration-building', 86.41, 1795.22, getGroundY);
  const w = 48 * SCALE;
  const d = 22 * SCALE;
  const h = 13.2 * SCALE;
  const adminWall = mat(THREE, 0xd5dde0, { roughness: 0.62 });
  box(THREE, g, w + 1.2, 1.1, d + 1.0, mats.librarySand, 0, 0.55, 0);
  box(THREE, g, w, h - 1.2, d, adminWall, 0, 1.1 + (h - 1.2) / 2, 0);
  for (let i = 0; i < 3; i++) {
    const yy = 2.55 + i * 2.25;
    box(THREE, g, w - 1.4, 1.15, 0.08, mats.glassDeep, 0, yy, d / 2 + 0.04, false);
    box(THREE, g, w - 1.4, 1.15, 0.08, mats.glassDeep, 0, yy, -d / 2 - 0.04, false);
    box(THREE, g, w + 0.55, 0.2, 0.62, mats.librarySand, 0, yy + 0.78, d / 2 + 0.32, false);
    box(THREE, g, w + 0.55, 0.2, 0.62, mats.librarySand, 0, yy + 0.78, -d / 2 - 0.32, false);
    for (let k = -4; k <= 4; k++) {
      box(THREE, g, 0.12, 1.2, 0.5, mats.whiteConcrete, k * 2.6, yy, d / 2 + 0.28, false);
    }
  }
  box(THREE, g, 9.2, 0.28, 4.2, adminWall, 0, 3.35, d / 2 + 1.95);
  box(THREE, g, 8.2, 2.35, 0.1, mats.glassLite, 0, 1.75, d / 2 + 0.08, false);
  for (let i = 0; i < 5; i++) {
    box(THREE, g, 6.8, 0.14, 0.7, mats.graniteLite, 0, 0.08 + i * 0.14, d / 2 + 2.6 - i * 0.28, false);
  }
  box(THREE, g, 0.55, h - 1.4, d * 0.42, mats.librarySand, w / 2 + 0.2, 1.1 + (h - 1.4) / 2, d * 0.18);
  addWindowGrid(THREE, g, mats, w, d, 3, 11, 2.55, 2.25, mats.glassDeep);
  addMallColonnade(THREE, g, mats, 0, 0.2, d / 2 + 2.4, w * 0.78, true);
  box(THREE, g, w + 0.25, 0.22, d + 0.25, mats.whiteConcrete, 0, h + 0.05, 0, false);
  box(THREE, g, w + 0.4, 0.1, d + 0.4, mats.tileRoof, 0, h + 0.2, 0, false);
  return g;
}

function academicSlab(THREE, mats, name, east, south, wM, dM, hM, floors, getGroundY, wall = mats.white) {
  const g = placeGroup(THREE, name, east, south, getGroundY);
  const w = wM * SCALE;
  const d = dM * SCALE;
  const h = hM * SCALE;
  box(THREE, g, w, 0.5, d, mats.whiteConcrete, 0, 0.25, 0);
  box(THREE, g, w - 0.15, h, d - 0.15, wall, 0, 0.5 + h / 2, 0);
  const floorH = h / floors;
  const roofY = 0.5 + h;
  // Local facade coordinates give the short returns the same bay rhythm.
  for (let face = 0; face < 4; face++) {
    const elevation = new THREE.Group();
    const span = face % 2 ? d : w;
    const offset = (face % 2 ? w : d) / 2 - 0.075;
    const yaw = face * Math.PI / 2;
    elevation.rotation.y = yaw;
    elevation.position.set(Math.sin(yaw) * offset, 0, Math.cos(yaw) * offset);
    g.add(elevation);
    const clear = span - 1.05;
    const bays = Math.max(3, Math.round(clear / 1.85));
    for (let f = 0; f < floors; f++) {
      const yy = 0.5 + (f + 0.53) * floorH;
      box(THREE, elevation, clear, floorH * 0.56, 0.09, f === 0 ? mats.glassBlue : mats.glassDeep, 0, yy, 0.04, false);
      box(THREE, elevation, clear + 0.16, 0.09, 0.21, mats.silver, 0, yy - floorH * 0.28, 0.095, false);
      box(THREE, elevation, span - 0.16, 0.13, 0.35, mats.whiteConcrete, 0, yy + floorH * 0.32, 0.165, false);
    }
    for (let k = 0; k <= bays; k++) {
      const major = k % 4 === 0 || k === bays;
      const xx = clear * (k / bays - 0.5);
      box(THREE, elevation, major ? 0.16 : 0.065, h - 0.12, major ? 0.26 : 0.14, major ? mats.whiteConcrete : mats.silver, xx, 0.5 + h / 2, major ? 0.12 : 0.06, false);
    }
    const parapetSpan = face % 2 ? span - 0.52 : span - 0.15;
    box(THREE, elevation, parapetSpan, 0.38, 0.19, mats.whiteConcrete, 0, roofY + 0.19, -0.095, false);
    box(THREE, elevation, parapetSpan + 0.05, 0.085, 0.27, mats.silver, 0, roofY + 0.4225, -0.095, false);
  }
  box(THREE, g, w - 0.52, 0.12, d - 0.52, mats.roof, 0, roofY + 0.06, 0, false);
  return g;
}

function buildMallWings(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'university-mall-wings';
  g.add(academicSlab(THREE, mats, 'fung-king-hey-building', -117.25, 1738.13, 72, 18, 21.8, 6, getGroundY, mats.white));
  g.add(academicSlab(THREE, mats, 'cho-yiu-conference-hall', 50.24, 1787.4, 21, 15, 7.7, 2, getGroundY, mats.cream));
  g.add(academicSlab(THREE, mats, 'sui-loong-pao-building', 133.35, 1712.68, 25, 22, 15.3, 4, getGroundY, mats.stone));
  g.add(academicSlab(THREE, mats, 'pi-chiu-building', 198.67, 1713.95, 90, 20, 14.7, 4, getGroundY, mats.concrete));

  const pao = g.getObjectByName('sui-loong-pao-building');
  if (pao) {
    for (let i = 0; i < 8; i++) {
      box(THREE, pao, 0.55, 0.7, 0.7, mats.whiteConcrete, -4.2 + i * 1.15, 3.4, 11.2 * SCALE, false);
    }
  }

  const ics = placeGroup(THREE, 'institute-of-chinese-studies', 139.0, 1771.0, getGroundY);
  const iw = 47.9 * SCALE;
  const id = 31.7 * SCALE;
  const ih = 11.4 * SCALE;
  // Chinese-modernist siheyuan: white ranges around an open lotus courtyard.
  box(THREE, ics, iw + 1.4, 0.22, id + 1.2, mats.graniteLite, 0, 0.12, 0, false);
  box(THREE, ics, iw, ih, 3.15, mats.icsWhite, 0, ih / 2, -id / 2 + 1.58);
  box(THREE, ics, iw, ih, 3.15, mats.icsWhite, 0, ih / 2, id / 2 - 1.58);
  box(THREE, ics, 3.15, ih, id - 6.3, mats.icsWhite, -iw / 2 + 1.58, ih / 2, 0);
  box(THREE, ics, 3.15, ih, id - 6.3, mats.icsWhite, iw / 2 - 1.58, ih / 2, 0);
  for (let f = 0; f < 2; f++) {
    const yy = 2.05 + f * 2.25;
    for (let i = -8; i <= 8; i++) {
      box(THREE, ics, 0.68, 0.82, 0.07, mats.glassDeep, i * 1.32, yy, -id / 2 - 0.04, false);
      box(THREE, ics, 0.68, 0.82, 0.07, mats.glassDeep, i * 1.32, yy, id / 2 + 0.04, false);
    }
    for (let i = -4; i <= 4; i++) {
      box(THREE, ics, 0.07, 0.82, 0.68, mats.glassDeep, -iw / 2 - 0.04, yy, i * 1.5, false);
      box(THREE, ics, 0.07, 0.82, 0.68, mats.glassDeep, iw / 2 + 0.04, yy, i * 1.5, false);
    }
  }
  for (const sz of [-1, 1]) {
    box(THREE, ics, iw + 4.4, 0.42, 7.4, mats.tileRoof, 0, ih + 0.38, sz * (id / 2 - 1.35), false);
    box(THREE, ics, iw + 4.7, 0.2, 0.95, mats.slate, 0, ih + 0.08, sz * (id / 2 + 1.05), false);
    box(THREE, ics, iw + 4.35, 0.14, 0.46, mats.icsWhite, 0, ih + 0.64, sz * (id / 2 + 1.28), false);
    box(THREE, ics, iw * 0.78, 0.18, 0.48, mats.slate, 0, ih + 0.72, sz * (id / 2 - 1.35), false);
    for (let t = -12; t <= 12; t++) {
      box(THREE, ics, 0.14, 0.12, 6.8, mats.slate, t * 1.05, ih + 0.62, sz * (id / 2 - 1.35), false);
    }
    for (const sx of [-1, 1]) {
      const eave = box(THREE, ics, 3.15, 0.26, 2.35, mats.tileRoof, sx * (iw / 2 + 1.45), ih + 0.92, sz * (id / 2 + 0.95), false);
      eave.rotation.z = sx * -0.52;
      eave.rotation.x = sz * 0.18;
    }
  }
  for (const sx of [-1, 1]) {
    box(THREE, ics, 7.4, 0.42, id + 3.6, mats.tileRoof, sx * (iw / 2 - 1.35), ih + 0.38, 0, false);
    box(THREE, ics, 0.95, 0.2, id + 3.85, mats.slate, sx * (iw / 2 + 1.05), ih + 0.08, 0, false);
    box(THREE, ics, 0.46, 0.14, id + 3.55, mats.icsWhite, sx * (iw / 2 + 1.28), ih + 0.64, 0, false);
    box(THREE, ics, 0.48, 0.18, id * 0.78, mats.slate, sx * (iw / 2 - 1.35), ih + 0.72, 0, false);
  }
  box(THREE, ics, iw * 0.48, 0.28, 1.75, mats.tileRoof, 0, ih + 0.95, -id / 2 + 1.15, false);
  for (let f = 0; f < 2; f++) {
    const yy = 2.05 + f * 2.25;
    box(THREE, ics, iw - 7.2, 0.16, 0.12, mats.slate, 0, yy + 0.62, -id / 2 + 3.22, false);
    box(THREE, ics, iw - 7.2, 0.16, 0.12, mats.slate, 0, yy + 0.62, id / 2 - 3.22, false);
  }
  // Covered gallery colonnade around the open courtyard.
  for (const sz of [-id / 2 + 3.55, id / 2 - 3.55]) {
    for (let i = -7; i <= 7; i++) {
      box(THREE, ics, 0.2, 2.45, 0.2, mats.icsWhite, i * 1.72, 1.38, sz);
    }
    box(THREE, ics, iw - 7.4, 0.12, 1.05, mats.limestoneLite, 0, 2.68, sz, false);
  }
  box(THREE, ics, iw * 0.7, 0.08, id * 0.62, mats.limestoneLite, 0, 0.2, 0, false);
  box(THREE, ics, 18.4, 0.22, 13.6, mats.stoneRim, 0.15, 0.34, 0.05, false);
  const lotusPond = box(THREE, ics, 17.2, 0.14, 12.4, mats.lotusWater, 0.15, 0.52, 0.05, false);
  lotusPond.receiveShadow = true;
  addLotusPads(THREE, ics, mats, 0.15, 0.62, 0.05, 36);
  box(THREE, ics, 1.55, 0.1, 9.4, mats.graniteLite, 0.15, 0.62, 0.05, false);
  box(THREE, ics, 10.2, 0.1, 1.45, mats.graniteLite, 0.15, 0.62, 0.05, false);
  box(THREE, ics, 0.7, 1.15, 0.55, mats.bronze, -4.2, 0.92, 2.4);
  addCanopyTree(THREE, ics, mats, -8.6, 0.22, -5.4, 0.72);
  addCanopyTree(THREE, ics, mats, 8.4, 0.22, -4.8, 0.7);
  // Moon-gate opening on the south range facing the Mall.
  const moon = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.32, 14, 40), mats.icsWhite);
  moon.position.set(0, 3.15, id / 2 + 0.22);
  addMesh(ics, moon, false);
  const moonInner = new THREE.Mesh(new THREE.CircleGeometry(2.82, 32), mats.glassDeep);
  moonInner.position.set(0, 3.15, id / 2 + 0.08);
  addMesh(ics, moonInner, false);
  box(THREE, ics, 7.4, 0.18, 0.22, mats.slate, 0, 6.45, id / 2 + 0.16, false);
  box(THREE, ics, 12.4, 0.18, 4.2, mats.limestoneLite, 0, 3.55, id / 2 + 1.85, false);
  for (let i = 0; i < 5; i++) {
    box(THREE, ics, 8.6, 0.12, 0.72, mats.graniteLite, 0, 0.08 + i * 0.12, id / 2 + 3.4 - i * 0.28, false);
  }
  g.add(ics);

  const museum = placeGroup(THREE, 'art-museum', 173.0, 1772.0, getGroundY);
  const mw = 22 * SCALE;
  const md = 35 * SCALE;
  box(THREE, museum, mw + 1.4, 0.24, md + 1.2, mats.graniteLite, 0, 0.12, 0, false);
  box(THREE, museum, mw, 4.6, md, mats.slate, 0, 2.4, 0);
  box(THREE, museum, mw + 1.9, 6.8, md - 1.6, mats.icsWhite, 0, 8.05, 0);
  box(THREE, museum, mw + 2.2, 0.22, md - 1.2, mats.tileRoof, 0, 11.55, 0, false);
  box(THREE, museum, mw + 2.55, 0.14, 0.48, mats.slate, 0, 11.38, md / 2 - 0.55, false);
  box(THREE, museum, mw + 2.55, 0.14, 0.48, mats.slate, 0, 11.38, -md / 2 + 0.55, false);
  addWindowGrid(THREE, museum, mats, mw + 1.5, md - 1.8, 3, 6, 5.7, 1.85, mats.glassDeep);
  for (const yy of [6.45, 8.35, 10.25]) {
    box(THREE, museum, mw + 0.5, 0.95, 0.08, mats.glassDeep, 0, yy, md / 2 - 0.72, false);
    box(THREE, museum, mw + 0.5, 0.95, 0.08, mats.glassDeep, 0, yy, -md / 2 + 0.72, false);
    for (let i = -3; i <= 3; i++) {
      box(THREE, museum, 0.12, 1.08, 0.12, mats.icsWhite, i * 1.55, yy, md / 2 - 0.66, false);
      box(THREE, museum, 0.12, 1.08, 0.12, mats.icsWhite, i * 1.55, yy, -md / 2 + 0.66, false);
    }
  }
  // Glass cylinder pavilion on the mall-facing street facade.
  const cylX = -mw / 2 - 1.55;
  const cylZ = -md / 2 + 6.2;
  cyl(THREE, museum, 5.85, 5.95, 14.6, mats.glassLite, cylX, 7.4, cylZ, 36, false);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    box(
      THREE, museum, 0.1, 14.0, 0.1, mats.silver,
      cylX + Math.cos(a) * 5.92, 7.4, cylZ + Math.sin(a) * 5.92, false,
    );
  }
  for (const yy of [2.4, 5.4, 8.4, 11.4]) {
    cyl(THREE, museum, 5.98, 5.98, 0.09, mats.silver, cylX, yy, cylZ, 36, false);
  }
  cyl(THREE, museum, 6.15, 6.15, 0.28, mats.slate, cylX, 14.85, cylZ, 36, false);
  const pavilion = box(THREE, museum, mw + 2.4, 3.4, 8.6, mats.icsWhite, 0.4, 13.15, -md / 2 + 3.4);
  pavilion.rotation.x = 0.04;
  box(THREE, museum, mw + 3.2, 0.22, 9.4, mats.tileRoof, 0.4, 14.95, -md / 2 + 3.4, false);
  box(THREE, museum, mw + 3.6, 0.14, 0.7, mats.slate, 0.4, 14.72, -md / 2 - 1.15, false);
  box(THREE, museum, mw + 3.4, 0.1, 0.32, mats.icsWhite, 0.4, 15.12, -md / 2 - 1.32, false);
  for (const sx of [-1, 1]) {
    const eave = box(THREE, museum, 1.55, 0.18, 1.35, mats.tileRoof, sx * (mw / 2 + 1.95), 15.22, -md / 2 - 1.05, false);
    eave.rotation.z = sx * -0.4;
  }
  box(THREE, museum, 6.8, 2.7, 0.1, mats.glassDeep, 0.4, 1.6, -md / 2 - 0.06, false);
  box(THREE, museum, 8.6, 0.16, 3.4, mats.limestoneLite, 0.4, 3.15, -md / 2 - 1.5, false);
  for (let i = 0; i < 5; i++) {
    box(THREE, museum, 7.6, 0.12, 0.7, mats.graniteLite, 0.4, 0.08 + i * 0.12, -md / 2 - 2.7 + i * 0.28, false);
  }
  // Shared lotus court linking the Institute and the Art Museum.
  box(THREE, museum, 8.4, 0.12, 10.6, mats.limestoneLite, -mw / 2 - 5.4, 0.16, 0.2, false);
  box(THREE, museum, 6.6, 0.16, 8.2, mats.stoneRim, -mw / 2 - 5.4, 0.28, 0.2, false);
  const museumPond = box(THREE, museum, 5.8, 0.1, 7.4, mats.lotusWater, -mw / 2 - 5.4, 0.4, 0.2, false);
  museumPond.receiveShadow = true;
  addLotusPads(THREE, museum, mats, -mw / 2 - 5.4, 0.48, 0.2, 12);
  g.add(museum);
  return g;
}

function buildBfcAndFulton(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'bfc-fulton';
  const bfc = placeGroup(THREE, 'benjamin-franklin-centre', 78.25, 1862.74, getGroundY);
  const bw = 78 * SCALE;
  const bd = 36 * SCALE;
  const bh = 17.8 * SCALE;
  box(THREE, bfc, bw, 0.6, bd, mats.whiteConcrete, 0, 0.3, 0);
  box(THREE, bfc, bw - 0.2, bh * 0.55, bd - 0.2, mats.white, 0, 0.6 + bh * 0.28, 0);
  box(THREE, bfc, bw * 0.72, bh * 0.42, bd * 0.78, mats.white, -bw * 0.08, 0.6 + bh * 0.76, 0);
  addRibbonWindows(THREE, bfc, mats, bw, bd, 4, 1.8, 2.05);
  addWindowGrid(THREE, bfc, mats, bw, bd, 4, 14, 1.8, 2.05, mats.glassDeep);
  box(THREE, bfc, bw + 0.4, 0.16, 0.32, mats.limestone, 0, 5.55, bd / 2 + 0.2, false);
  box(THREE, bfc, bw * 0.5, 0.16, 6.4, mats.whiteConcrete, 2, 5.4, bd / 2 + 2.4, false);
  addMallColonnade(THREE, bfc, mats, 0, 0.15, -bd / 2 - 1.6, bw * 0.86, true);
  box(THREE, bfc, bw + 0.2, 0.18, bd + 0.2, mats.roof, 0, bh + 0.7, 0, false);
  g.add(bfc);

  const fulton = placeGroup(THREE, 'john-fulton-centre', 14.55, 1878.64, getGroundY);
  const fw = 34 * SCALE;
  const fd = 30 * SCALE;
  const fh = 17.4 * SCALE;
  box(THREE, fulton, fw + 0.6, 1.2, fd + 0.6, mats.librarySand, 0, 0.6, 0);
  box(THREE, fulton, fw, fh - 0.8, fd, mats.cream, 0, 1.2 + (fh - 0.8) / 2, 0);
  for (let i = 0; i < 4; i++) {
    const yy = 2.35 + i * 2.15;
    box(THREE, fulton, fw - 1.1, 1.05, 0.08, mats.glassDeep, 0, yy, fd / 2 + 0.04, false);
    box(THREE, fulton, fw - 1.1, 1.05, 0.08, mats.glassDeep, 0, yy, -fd / 2 - 0.04, false);
    box(THREE, fulton, fw + 0.4, 0.18, 0.38, mats.librarySand, 0, yy + 0.68, fd / 2 + 0.2, false);
    box(THREE, fulton, fw + 0.4, 0.18, 0.38, mats.librarySand, 0, yy + 0.68, -fd / 2 - 0.2, false);
  }
  addWindowGrid(THREE, fulton, mats, fw, fd, 4, 9, 2.35, 2.15, mats.glassDeep);
  box(THREE, fulton, fw + 0.3, 0.14, 0.28, mats.limestone, 0, 4.55, fd / 2 + 0.18, false);
  box(THREE, fulton, 10.4, 0.28, 4.8, mats.white, 0, 3.5, fd / 2 + 2.1);
  box(THREE, fulton, 7.2, 2.4, 0.1, mats.glassDeep, 0, 1.5, fd / 2 + 0.06, false);
  addMallColonnade(THREE, fulton, mats, 0, 0.15, fd / 2 + 2.6, fw * 0.78, true);
  box(THREE, fulton, fw + 0.2, 0.18, fd + 0.2, mats.roof, 0, fh + 0.1, 0, false);
  box(THREE, fulton, 4.2, 1.4, 3.2, mats.slate, -4.2, fh + 0.85, -2.2);
  g.add(fulton);
  return g;
}

function buildSwimmingPool(THREE, mats, getGroundY) {
  const g = placeGroup(THREE, 'university-swimming-pool', 148, 1812, getGroundY);
  const len = 50 * SCALE;
  const wid = 18.2 * SCALE;
  box(THREE, g, len + 8.4, 0.22, wid + 8.0, mats.poolDeck, 0, 0.12, 0, false);
  box(THREE, g, len + 0.6, 0.55, wid + 0.6, mats.whiteConcrete, 0, 0.18, 0);
  const water = box(THREE, g, len, 0.12, wid, mats.poolWater, 0, 0.48, 0, false);
  water.receiveShadow = true;
  for (let i = 1; i < 8; i++) {
    box(THREE, g, len - 0.4, 0.02, 0.06, mats.white, 0, 0.56, -wid / 2 + (wid / 8) * i, false);
  }
  for (let i = 0; i < 6; i++) {
    box(THREE, g, 0.7, 0.08, 0.7, mats.white, -len / 2 + 1.2, 0.58, -wid / 2 + 1.1 + i * ((wid - 2.2) / 5), false);
  }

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
  root.add(buildMallWings(THREE, mats, getGroundY));
  root.add(buildAdminBuilding(THREE, mats, getGroundY));
  root.add(buildScienceCentre(THREE, mats, getGroundY));
  root.add(buildLeeShauKee(THREE, mats, getGroundY));
  root.add(buildRunRunShaw(THREE, mats, getGroundY));
  root.add(buildLadyShaw(THREE, mats, getGroundY));
  root.add(buildMongManWai(THREE, mats, getGroundY));
  root.add(buildHoSinHang(THREE, mats, getGroundY));
  root.add(buildMongEngineering(THREE, mats, getGroundY));
  root.add(buildShawHall(THREE, mats, getGroundY));
  root.add(buildBfcAndFulton(THREE, mats, getGroundY));
  root.add(buildSwimmingPool(THREE, mats, getGroundY));
  // Pavilion of Harmony and the college water towers are owned by na-uc-colleges.js.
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
