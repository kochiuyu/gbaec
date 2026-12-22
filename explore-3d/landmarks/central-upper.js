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
  exclusion('mong-man-wai-building', ringBox(457.0, 1636.0, 506.0, 1719.0)),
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
  labelAt('rrs', 'Run Run Shaw Science Building', 367, 1811, 28, { band: 'mid', priority: 9 }),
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
    libraryWhite: mat(THREE, 0xe8dcc8, { roughness: 0.62 }),
    librarySand: mat(THREE, 0xdccfb8, { roughness: 0.7 }),
    waffle: mat(THREE, 0xffffff, { roughness: 0.64, map: waffleTex }),
    concrete: mat(THREE, 0xc5c2bb, { roughness: 0.78 }),
    concreteDark: mat(THREE, 0x9a9892, { roughness: 0.8 }),
    warmGrey: mat(THREE, 0xb7b3aa, { roughness: 0.8 }),
    ribbed: mat(THREE, 0xcfc6b4, { roughness: 0.8 }),
    scienceCream: mat(THREE, 0xd9d0c0, { roughness: 0.76 }),
    scienceGrey: mat(THREE, 0xb8b3a8, { roughness: 0.8 }),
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
    bronze: mat(THREE, 0x4a3b2e, { roughness: 0.4, metalness: 0.5 }),
    bronzeLite: mat(THREE, 0x5d4a38, { roughness: 0.38, metalness: 0.46 }),
    pinkGranite: mat(THREE, 0xc4a090, { roughness: 0.7 }),
    reflect: new THREE.MeshStandardMaterial({
      color: 0x7ec4d4,
      roughness: 0.04,
      metalness: 0.55,
      transparent: true,
      opacity: 0.92,
      envMapIntensity: 1.7,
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
  const floors = Math.max(3, Math.round(hM / 3.6));
  const pitch = (h - 1.1) / floors;
  for (let i = 0; i < floors; i++) {
    const yy = 1.15 + i * pitch + pitch * 0.42;
    box(THREE, g, w - 1.5, pitch * 0.38, 0.08, mats.glassDeep, 0, yy, d / 2 + 0.02, false);
    box(THREE, g, w - 1.5, pitch * 0.38, 0.08, mats.glassDeep, 0, yy, -d / 2 - 0.02, false);
    box(THREE, g, w + 0.18, 0.16, d + 0.18, mats.scienceGrey, 0, yy + pitch * 0.28, 0, false);
  }
  const fins = Math.max(10, Math.round(wM / 3.4));
  for (let c = 0; c <= fins; c++) {
    const mx = -w / 2 + 0.4 + (c / fins) * (w - 0.8);
    box(THREE, g, 0.16, h * 0.94, 0.48, mats.scienceGrey, mx, 0.45 + h / 2, d / 2 + 0.22, true);
    box(THREE, g, 0.16, h * 0.94, 0.48, mats.scienceGrey, mx, 0.45 + h / 2, -d / 2 - 0.22, true);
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
  box(THREE, hall, 32.4, 0.28, 24.8, mats.granite, 0, 0.14, 0, false);
  box(THREE, hall, 9.2, 4.8, 11.0, mats.scienceGrey, 5.6, 2.4, 0);
  for (const sz of [-1, 1]) {
    cyl(THREE, hall, 0.82, 0.88, 7.0, mats.scienceGrey, -10.2, 3.5, sz * 8.8, 16);
    cyl(THREE, hall, 0.82, 0.88, 7.0, mats.scienceGrey, 9.6, 3.5, sz * 8.8, 16);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      box(THREE, hall, 0.08, 6.2, 0.08, mats.concreteDark, -10.2 + Math.cos(a) * 0.78, 3.5, sz * 8.8 + Math.sin(a) * 0.78, false);
    }
  }
  // Cantilevered lecture-theatre wing facing University Mall, with the CUHK crest.
  const drum = box(THREE, hall, 31.6, 9.2, 23.4, mats.scienceCream, -3.4, 9.7, 0);
  drum.rotation.y = 0.02;
  box(THREE, hall, 32.6, 0.46, 24.2, mats.scienceGrey, -3.4, 14.45, 0, false);
  box(THREE, hall, 22.4, 2.6, 0.42, mats.concreteDark, -3.4, 9.7, 11.85, false);
  box(THREE, hall, 18.6, 1.15, 3.4, mats.scienceGrey, -8.8, 5.55, 0, false);
  for (let i = -9; i <= 9; i++) {
    box(THREE, hall, 29.4, 0.38, 0.42, mats.scienceGrey, -3.4, 5.25, i * 1.22, true);
  }
  for (const sz of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      box(THREE, hall, 0.18, 8.4, 0.42, mats.scienceGrey, -3.4 - 12.4 + i * 3.4, 9.7, sz * 11.85, true);
    }
  }
  addSpiralStair(THREE, hall, mats, -12.2, 0.2, -9.1, 2.35, 9.1);
  addSpiralStair(THREE, hall, mats, -12.2, 0.2, 9.1, 2.35, 9.1);
  box(THREE, hall, 0.62, 9.4, 15.2, mats.scienceCream, -19.35, 9.85, 0);
  const crest = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), mats.crest);
  crest.position.set(-19.72, 10.15, 0);
  crest.rotation.y = -Math.PI / 2;
  addMesh(hall, crest, false);
  g.add(hall);

  const court = placeGroup(THREE, 'science-centre-courtyard', 353.0, 1738.0, getGroundY);
  box(THREE, court, 26 * SCALE, 0.1, 22 * SCALE, mats.graniteLite, 0, 0.08, 0, false);
  box(THREE, court, 12 * SCALE, 0.12, 9 * SCALE, mats.lawn, -3.4, 0.16, 1.6, false);
  box(THREE, court, 9 * SCALE, 0.12, 7.2 * SCALE, mats.lawnLite, 4.8, 0.16, -2.4, false);
  addCanopyTree(THREE, court, mats, -5.2, 0.18, 2.4, 1.28);
  addCanopyTree(THREE, court, mats, 5.6, 0.18, -2.8, 1.18);
  addTree(THREE, court, mats, 1.4, 0.18, 4.8, 1.28);
  addTree(THREE, court, mats, -1.6, 0.18, -4.2, 1.15);
  g.add(court);
  return g;
}

function buildMall(THREE, mats, getGroundY) {
  const g = new THREE.Group();
  g.name = 'university-mall';
  const yMall = getGroundY(...surveyToScene(191, 1738));

  for (let east = 108; east <= 312; east += 7.2) {
    const south = 1738.2 + (east - 106) * 0.003;
    const [x, z] = surveyToScene(east + 3.4, south);
    const y = getGroundY(x, z);
    const slab = box(THREE, g, 7.3 * SCALE + 0.08, 0.18, 26.4 * SCALE, mats.granite, x, y + 0.38, z, false);
    slab.material.polygonOffset = true;
    slab.material.polygonOffsetFactor = -1;
    slab.material.polygonOffsetUnits = -1;
    slab.receiveShadow = true;
    box(THREE, g, 7.3 * SCALE, 0.04, 1.35 * SCALE, mats.graniteLite, x, y + 0.18, z - 9.2 * SCALE, false);
    box(THREE, g, 7.3 * SCALE, 0.04, 1.35 * SCALE, mats.graniteLite, x, y + 0.18, z + 9.2 * SCALE, false);
  }

  for (let i = 0; i < 10; i++) {
    const east = 64 + i * 4.6;
    const [x, z] = surveyToScene(east, 1740);
    const y = getGroundY(x, z);
    box(THREE, g, 4.5 * SCALE, 0.16, 32 * SCALE, i % 2 ? mats.graniteLite : mats.granite, x, y + 0.1 + i * 0.07, z, false);
  }
  const [px, pz] = surveyToScene(86, 1740);
  const py = getGroundY(px, pz);
  box(THREE, g, 26 * SCALE, 0.16, 36 * SCALE, mats.graniteLite, px, py + 0.22, pz, false);

  // Terraced lawns and a long reflecting pool along the mall axis.
  for (const side of [-1, 1]) {
    for (let east = 118; east <= 292; east += 22) {
      const south = 1738.2 + (east - 106) * 0.003 + side * 16.8;
      const [x, z] = surveyToScene(east, south);
      const y = getGroundY(x, z);
      box(THREE, g, 20 * SCALE, 0.14, 8.4 * SCALE, mats.lawn, x, y + 0.2, z, false);
      box(THREE, g, 18.4 * SCALE, 0.1, 6.6 * SCALE, mats.lawnLite, x, y + 0.3, z, false);
    }
  }

  const [rx, rz] = surveyToScene(176, 1738.4);
  const ry = getGroundY(rx, rz);
  box(THREE, g, 46 * SCALE, 0.26, 8.4 * SCALE, mats.stoneRim, rx, ry + 0.3, rz, false);
  const pool = box(THREE, g, 44.2 * SCALE, 0.14, 7.1 * SCALE, mats.reflect, rx, ry + 0.48, rz, false);
  pool.receiveShadow = true;
  box(THREE, g, 44.6 * SCALE, 0.07, 0.22, mats.graniteLite, rx, ry + 0.56, rz - 3.45 * SCALE, false);
  box(THREE, g, 44.6 * SCALE, 0.07, 0.22, mats.graniteLite, rx, ry + 0.56, rz + 3.45 * SCALE, false);

  const [lx, lz] = surveyToScene(104, 1740);
  const ly = getGroundY(lx, lz);
  box(THREE, g, 18 * SCALE, 0.12, 10 * SCALE, mats.lawn, lx, ly + 0.18, lz - 12.2 * SCALE, false);
  box(THREE, g, 18 * SCALE, 0.12, 10 * SCALE, mats.lawn, lx, ly + 0.18, lz + 12.2 * SCALE, false);

  for (const side of [-1, 1]) {
    cyl(THREE, g, 0.07, 0.09, 7.4, mats.silver, px + side * 4.6, py + 3.9, pz - 8.8, 10);
    box(THREE, g, 1.5, 0.9, 0.04, mats.flagRed, px + side * 4.6 + 0.78, py + 6.9, pz - 8.8, false);
  }

  for (const side of [-1, 1]) {
    for (let east = 112; east <= 304; east += 14) {
      const south = 1738.2 + (east - 106) * 0.003 + side * 13.8;
      const [x, z] = surveyToScene(east, south);
      const y = getGroundY(x, z);
      box(THREE, g, 6.8 * SCALE, 0.16, 6.8 * SCALE, mats.graniteDark, x, y + 0.1, z, false);
      box(THREE, g, 6.0 * SCALE, 0.14, 6.0 * SCALE, mats.lawn, x, y + 0.22, z, false);
      addCanopyTree(THREE, g, mats, x, y + 0.28, z, 1.55);
    }
  }

  g.userData.groundY = yMall;
  return g;
}

function buildGateOfWisdom(THREE, mats, getGroundY) {
  const g = placeGroup(THREE, 'gate-of-wisdom', 91, 1740, getGroundY);
  g.rotation.y = Math.PI / 2;

  // Grey granite steps on four sides, pink granite plates on the plinth.
  for (let i = 0; i < 4; i++) {
    box(THREE, g, 18.6 - i * 1.05, 0.18, 13.8 - i * 0.74, mats.graniteLite, 0, 0.09 + i * 0.17, 0, false);
  }
  box(THREE, g, 13.4, 0.2, 9.6, mats.granite, 0, 0.84, 0, false);
  box(THREE, g, 11.4, 0.09, 7.8, mats.pinkGranite, 0, 0.98, 0, false);

  // Ju Ming twin-arch: two monumental bronze masses leaning into a hollow gate.
  const left = new THREE.Group();
  left.position.set(-3.15, 1.02, 0.08);
  const leftFoot = box(THREE, left, 2.55, 2.85, 2.35, mats.bronze, 0, 1.42, 0);
  leftFoot.rotation.z = 0.04;
  const leftHip = box(THREE, left, 2.85, 1.55, 2.15, mats.bronzeLite, 0.18, 3.15, 0.06);
  leftHip.rotation.z = -0.28;
  const leftShoulder = box(THREE, left, 3.35, 1.85, 2.05, mats.bronze, -0.42, 4.55, 0.02);
  leftShoulder.rotation.z = 0.22;
  leftShoulder.rotation.y = 0.12;
  const leftCrown = box(THREE, left, 2.55, 1.7, 1.85, mats.bronze, -1.05, 5.85, 0.1);
  leftCrown.rotation.z = 0.48;
  leftCrown.rotation.y = 0.2;
  const leftBeam = box(THREE, left, 5.6, 1.35, 1.7, mats.bronze, 2.15, 6.35, 0);
  leftBeam.rotation.z = 0.08;
  g.add(left);

  const right = new THREE.Group();
  right.position.set(3.05, 1.02, -0.1);
  const rightFoot = box(THREE, right, 2.45, 3.05, 2.4, mats.bronze, 0, 1.52, 0);
  rightFoot.rotation.z = -0.06;
  const hollow = box(THREE, right, 1.15, 1.55, 1.35, mats.bronzeLite, 0.42, 1.55, 0.55, false);
  hollow.rotation.z = -0.18;
  const rightHip = box(THREE, right, 2.55, 1.45, 2.05, mats.bronzeLite, -0.16, 3.35, -0.06);
  rightHip.rotation.z = 0.3;
  const rightShoulder = box(THREE, right, 2.95, 1.75, 1.95, mats.bronze, 0.38, 4.75, -0.04);
  rightShoulder.rotation.z = -0.26;
  rightShoulder.rotation.y = -0.16;
  const rightCrown = box(THREE, right, 2.15, 1.85, 1.75, mats.bronze, 0.95, 6.15, -0.08);
  rightCrown.rotation.z = -0.58;
  rightCrown.rotation.y = -0.24;
  const rightBeam = box(THREE, right, 5.2, 1.28, 1.62, mats.bronze, -2.05, 6.55, 0);
  rightBeam.rotation.z = -0.06;
  g.add(right);

  const lintel = box(THREE, g, 7.4, 1.28, 1.85, mats.bronze, 0.04, 7.35, 0);
  lintel.rotation.z = 0.04;
  const lintelCap = box(THREE, g, 6.4, 0.48, 1.52, mats.bronzeLite, 0.12, 8.12, 0.03);
  lintelCap.rotation.z = -0.03;
  const peak = box(THREE, g, 2.05, 1.15, 1.4, mats.bronze, 2.55, 8.22, -0.06);
  peak.rotation.z = -0.46;
  peak.rotation.y = -0.16;
  box(THREE, g, 0.18, 1.55, 1.55, mats.bronzeLite, 0.08, 7.55, 0, false);

  // Fountain basins flanking the plinth, as on the Library terrace.
  for (const side of [-1, 1]) {
    box(THREE, g, 3.1, 0.24, 2.0, mats.graniteLite, side * 7.6, 0.2, 5.1, false);
    box(THREE, g, 2.6, 0.07, 1.5, mats.reflect, side * 7.6, 0.34, 5.1, false);
  }
  g.scale.setScalar(1.42);
  return g;
}

function libraryFins(THREE, parent, mats, w, d, y0, h) {
  const n = 22;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.55 + i * ((w - 1.1) / (n - 1));
    for (const face of [1, -1]) {
      const z = face * (d / 2 + 0.18);
      const fin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, h, 10, 1, false, face > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI),
        mats.librarySand,
      );
      fin.position.set(x, y0 + h / 2, z);
      addMesh(parent, fin, true);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8, 0, Math.PI), mats.libraryWhite);
      cap.position.set(x, y0 + h, z);
      cap.rotation.y = face > 0 ? 0 : Math.PI;
      addMesh(parent, cap, true);
      box(THREE, parent, 0.1, h * 0.78, 0.05, mats.glassDeep, x, y0 + h / 2, z + face * 0.36, false);
    }
  }
  const m = 16;
  for (let i = 0; i < m; i++) {
    const z = -d / 2 + 0.7 + i * ((d - 1.4) / (m - 1));
    for (const face of [1, -1]) {
      const x = face * (w / 2 + 0.18);
      const fin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.4, h, 10, 1, false, face > 0 ? 0 : Math.PI, Math.PI),
        mats.librarySand,
      );
      fin.position.set(x, y0 + h / 2, z);
      addMesh(parent, fin, true);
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
  for (const zz of [-md * 0.28, 0, md * 0.28]) {
    box(THREE, main, 0.08, podiumH * 0.72, 0.22, mats.glassDeep, mw / 2 + 0.04, 0.7 + podiumH * 0.42, zz, false);
  }
  for (let i = -5; i <= 5; i++) {
    box(THREE, main, 0.16, podiumH * 0.7, 0.08, mats.glassDeep, i * 1.85, 0.7 + podiumH * 0.42, -md / 2 - 0.04, false);
    box(THREE, main, 0.16, podiumH * 0.7, 0.08, mats.glassDeep, i * 1.85, 0.7 + podiumH * 0.42, md / 2 + 0.04, false);
  }
  box(THREE, main, mw + 0.9, 1.55, md + 0.9, mats.chevron, 0, 0.55 + podiumH + 0.78, 0);
  const finH = 8.4 * SCALE;
  const finY = 0.55 + podiumH + 1.55;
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
  // North extension: glass curtain over a stone shaft, cantilevered toward the Mall.
  box(THREE, tower, tw, shaftH, td, mats.librarySand, 0, 6.2 * SCALE + shaftH / 2, 0);
  box(THREE, tower, tw + 1.8, shaftH * 0.92, 1.15, mats.glassLite, 0, 6.2 * SCALE + shaftH * 0.5, td / 2 + 0.7, false);
  box(THREE, tower, tw + 2.1, 0.22, 1.45, mats.libraryWhite, 0, 6.2 * SCALE + shaftH * 0.96, td / 2 + 0.78, false);
  for (let yy = 8.2 * SCALE; yy <= 36.5 * SCALE; yy += 2.15 * SCALE) {
    box(THREE, tower, tw - 0.8, 0.55, 0.07, mats.glassLite, 0, yy, td / 2 + 1.22, false);
    box(THREE, tower, tw - 0.8, 0.55, 0.07, mats.glassDeep, 0, yy, -td / 2 - 0.03, false);
    box(THREE, tower, 0.07, 0.55, td - 0.8, mats.glassLite, tw / 2 + 0.03, yy, 0, false);
    box(THREE, tower, 0.07, 0.55, td - 0.8, mats.glassLite, -tw / 2 - 0.03, yy, 0, false);
    box(THREE, tower, tw + 0.18, 0.1, 0.18, mats.silver, 0, yy + 0.42, td / 2 + 1.28, false);
  }
  const crownH = 6.4 * SCALE;
  const crownY = 6.2 * SCALE + shaftH;
  box(THREE, tower, tw + 0.7, crownH, td + 0.7, mats.libraryWhite, 0, crownY + crownH / 2, 0);
  addVerticalFins(THREE, tower, mats, 16, tw + 0.2, crownY + crownH / 2, crownH - 0.2, td / 2 + 0.42, 0.14, 0.22);
  addVerticalFins(THREE, tower, mats, 16, tw + 0.2, crownY + crownH / 2, crownH - 0.2, -td / 2 - 0.42, 0.14, 0.22);
  box(THREE, tower, tw + 0.9, 0.18, td + 0.9, mats.white, 0, crownY + crownH + 0.1, 0, false);
  g.add(tower);

  const entry = placeGroup(THREE, 'library-entrance', 70.6, 1740.4, getGroundY);
  for (let i = 0; i < 7; i++) {
    box(THREE, entry, 10.2 * SCALE, 0.16, 13.4 * SCALE - i * 0.12, mats.graniteLite, 0.35 + i * 0.16, 0.1 + i * 0.15, 0, false);
  }
  box(THREE, entry, 7.2 * SCALE, 3.6, 9.4 * SCALE, mats.libraryWhite, -0.6, 2.65, 0);
  for (const sz of [-3.4, -1.15, 1.15, 3.4]) {
    box(THREE, entry, 0.32, 3.2, 0.32, mats.librarySand, 3.15, 2.35, sz);
  }
  box(THREE, entry, 0.1, 2.7, 7.2 * SCALE, mats.glassDeep, 6.4 * SCALE / 2 - 0.35, 2.35, 0, false);
  box(THREE, entry, 5.0, 0.18, 10.2 * SCALE, mats.librarySand, 2.05, 4.5, 0);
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

function buildRunRunShaw(THREE, mats, getGroundY) {
  const g = placeGroup(THREE, 'run-run-shaw-science-building', 366.0, 1805.0, getGroundY);
  const w = 96 * SCALE;
  const d = 42 * SCALE;
  const h = 40.4 * SCALE;
  box(THREE, g, w + 2.4, 3.1, d + 2.2, mats.whiteConcrete, 0, 1.55, 0.4);
  box(THREE, g, w * 0.18, h, d * 0.78, mats.charcoal, -w * 0.4, 3.1 + h / 2, -0.6);
  box(THREE, g, w * 0.16, h * 0.92, d * 0.7, mats.charcoal, w * 0.4, 3.1 + h * 0.46, -0.8);
  box(THREE, g, w * 0.62, h - 1.2, d * 0.62, mats.charcoal, 0.4, 3.1 + (h - 1.2) / 2, -1.4);

  const facadeY = 3.1 + (h - 2.4) / 2;
  const stripeColors = [0xc43b3b, 0xe07a2f, 0xe2c23a, 0x2f9a62, 0x2aa3a0, 0x3d8ec4, 0x5a4ea8, 0x7a3d9a];
  const stripeMats = stripeColors.map((color) => mat(THREE, color, { roughness: 0.26, metalness: 0.18 }));
  const stripes = 52;
  const frameW = w * 0.78;
  for (let i = 0; i < stripes; i++) {
    const t = (i / (stripes - 1) - 0.5) * 1.18;
    const sx = ((i / (stripes - 1)) - 0.5) * frameW;
    const sz = d / 2 + 1.15 + Math.cos(t) * 3.6;
    const panel = box(THREE, g, frameW / stripes + 0.06, h - 4.4, 0.2, stripeMats[i % stripeMats.length], sx, facadeY, sz, false);
    panel.rotation.y = t * 0.38;
  }
  box(THREE, g, w * 0.82, 0.9, 2.4, mats.charcoal, 0.2, 3.1 + h - 0.4, d / 2 + 0.7);
  box(THREE, g, w * 0.82, 0.7, 2.4, mats.charcoal, 0.2, 3.35, d / 2 + 0.7);
  for (let i = 0; i < 6; i++) {
    box(THREE, g, w * 0.74, 0.12, 0.18, mats.silver, 0.2, 5.4 + i * ((h - 8) / 6), d / 2 + 1.85, false);
  }
  box(THREE, g, w + 0.5, 0.35, d + 0.5, mats.slate, 0, 3.1 + h + 0.15, 0.2, false);
  box(THREE, g, 9.2, 2.4, 6.4, mats.charcoal, -6, 3.1 + h + 1.4, -2.2);
  box(THREE, g, 4.6, 1.6, 3.2, mats.slate, 8.4, 3.1 + h + 1.0, -1.4);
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
  box(THREE, g, w + 2.2, 3.4, d + 1.8, mats.silver, 0, 1.7, 0);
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
  box(THREE, g, 8.6, 4.2, 0.16, mats.glassDeep, 0, 2.3, d / 2 + 0.9, false);
  box(THREE, g, 12.4, 0.22, 4.6, mats.silver, 0, 4.5, d / 2 + 1.8, false);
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
  box(THREE, g, w + 0.25, 0.22, d + 0.25, mats.whiteConcrete, 0, h + 0.05, 0, false);
  return g;
}

function academicSlab(THREE, mats, name, east, south, wM, dM, hM, floors, getGroundY, wall = mats.white) {
  const g = placeGroup(THREE, name, east, south, getGroundY);
  const w = wM * SCALE;
  const d = dM * SCALE;
  const h = hM * SCALE;
  box(THREE, g, w, 0.5, d, mats.whiteConcrete, 0, 0.25, 0);
  box(THREE, g, w - 0.15, h, d - 0.15, wall, 0, 0.5 + h / 2, 0);
  addRibbonWindows(THREE, g, mats, w, d, floors, 1.5, Math.max(1.4, (h - 1.2) / floors));
  box(THREE, g, w + 0.2, 0.18, d + 0.2, mats.roof, 0, 0.5 + h + 0.1, 0, false);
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
  const ih = 22.8 * SCALE;
  box(THREE, ics, iw, ih, id, mats.cream, 0, ih / 2, 0);
  box(THREE, ics, iw * 0.42, ih * 0.55, id * 0.42, mats.lawn, 0, 0.2, 0, false);
  box(THREE, ics, iw - 1.2, 1.1, 0.08, mats.glassDeep, 0, ih * 0.62, id / 2 + 0.04, false);
  box(THREE, ics, 8.4, 2.6, 0.12, mats.glassDeep, 0, 1.6, id / 2 + 0.06, false);
  box(THREE, ics, iw + 0.3, 0.2, id + 0.3, mats.whiteConcrete, 0, ih + 0.1, 0, false);
  g.add(ics);

  const museum = placeGroup(THREE, 'art-museum', 173.0, 1772.0, getGroundY);
  const mw = 22 * SCALE;
  const md = 35 * SCALE;
  box(THREE, museum, mw, 4.2, md, mats.concreteDark, 0, 2.1, 0);
  box(THREE, museum, mw + 1.6, 6.4, md - 2.2, mats.white, 0, 7.6, 0);
  box(THREE, museum, mw - 1.4, 1.3, 0.08, mats.glassDeep, 0, 7.4, md / 2 - 0.9, false);
  box(THREE, museum, mw - 1.4, 1.3, 0.08, mats.glassDeep, 0, 9.2, md / 2 - 0.9, false);
  const pavilion = box(THREE, museum, mw + 2.4, 3.2, 8.4, mats.white, 0, 12.4, md / 2 - 3.2);
  pavilion.rotation.x = -0.04;
  box(THREE, museum, 6.2, 2.4, 0.1, mats.glassDeep, 0, 1.5, md / 2 + 0.06, false);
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
  box(THREE, bfc, bw * 0.5, 0.16, 6.4, mats.whiteConcrete, 2, 5.4, bd / 2 + 2.4, false);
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
  box(THREE, fulton, 10.4, 0.28, 4.8, mats.white, 0, 3.5, fd / 2 + 2.1);
  box(THREE, fulton, 7.2, 2.4, 0.1, mats.glassDeep, 0, 1.5, fd / 2 + 0.06, false);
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
  box(THREE, g, 2.7, h - 4.6, 3.3, shaft, 0, (h - 4.6) / 2, 0);
  box(THREE, g, 1.2, h - 5.4, 0.18, mats.concreteDark, 0, (h - 5.4) / 2, 1.7, false);
  cyl(THREE, g, 0.44, 0.48, h - 3.8, mats.rawTowerLite, -1.12, (h - 3.8) / 2, 1.62, 12);
  cyl(THREE, g, 0.44, 0.48, h - 3.8, mats.rawTowerLite, 1.12, (h - 3.8) / 2, 1.62, 12);
  box(THREE, g, 7.1, 4.6, 5.5, shaft, 0, h - 2.3, 0);
  box(THREE, g, 7.3, 0.18, 5.7, mats.rawTowerLite, 0, h + 0.1, 0, false);
  box(THREE, g, 6.6, 0.08, 0.08, mats.concreteDark, 0, h + 0.46, 2.7, false);
  box(THREE, g, 6.6, 0.08, 0.08, mats.concreteDark, 0, h + 0.46, -2.7, false);
  return g;
}

function buildUnitedTower(THREE, mats, getGroundY) {
  const g = placeGroup(THREE, 'united-water-tower', 77.5, 1591.5, getGroundY);
  const h = 34.8 * SCALE;
  const lady = mat(THREE, 0x8a8680, { roughness: 0.86 });
  box(THREE, g, 2.85, h - 5.8, 3.45, lady, 0, (h - 5.8) / 2, 0);
  box(THREE, g, 0.18, h - 6.6, 0.55, mats.concreteDark, 0, (h - 6.6) / 2, 1.78, false);
  const leftShoulder = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.2, 2.8, 18, 1, false, 0, Math.PI), lady);
  leftShoulder.rotation.z = Math.PI / 2;
  leftShoulder.position.set(-1.7, h - 4.65, 0);
  addMesh(g, leftShoulder, true);
  const rightShoulder = leftShoulder.clone();
  rightShoulder.position.x = 1.7;
  rightShoulder.rotation.z = -Math.PI / 2;
  addMesh(g, rightShoulder, true);
  box(THREE, g, 7.1, 4.05, 4.7, lady, 0, h - 2.02, 0);
  box(THREE, g, 7.3, 0.16, 4.9, mats.rawTowerLite, 0, h + 0.1, 0, false);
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
