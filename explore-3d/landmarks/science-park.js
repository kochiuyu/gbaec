/**
 * Surveyed Hong Kong Science Park (HKSTP) module for the CUHK explore-3d map.
 * Geometry is ported from harbour-dispatch TechTour sites (dist/campuses.js):
 * Lands Department footprints, podium bases, heights and facade styles.
 *
 * Scene transform matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 * Vertical scale is the same 0.55.
 */

const SCALE = 0.55;
const ANCHOR_E = 636;
const ANCHOR_S = 2529;
const CYT_Z = 50;
const DATUM = 12;
const PODIUM_ELEV_M = 7;
const DATA_URL = new URL('../data/science-park-exteriors.json', import.meta.url);

export const SCIENCE_PARK_FRAME = {
  scale: SCALE,
  anchor: [ANCHOR_E, ANCHOR_S],
  cytScene: [0, CYT_Z],
  datumElevM: DATUM,
};

/** Core HKSTP campus in survey metres. Western Pak Shek Kok housing stays outside. */
export const SCIENCE_PARK_FOOTPRINT = [
  [470.0, 650.0],
  [560.0, 650.0],
  [640.0, 740.0],
  [720.0, 790.0],
  [800.0, 830.0],
  [860.0, 860.0],
  [930.0, 910.0],
  [980.0, 980.0],
  [1020.0, 1060.0],
  [1055.0, 1160.0],
  [1060.0, 1260.0],
  [1035.0, 1340.0],
  [980.0, 1370.0],
  [860.0, 1360.0],
  [800.0, 1280.0],
  [740.0, 1220.0],
  [680.0, 1160.0],
  [620.0, 1120.0],
  [540.0, 1100.0],
  [470.0, 1040.0],
  [430.0, 980.0],
  [400.0, 940.0],
  [330.0, 900.0],
  [320.0, 820.0],
  [400.0, 740.0],
  [430.0, 700.0],
];

export function surveyToScene(east, south) {
  return [
    (east - ANCHOR_E) * SCALE,
    CYT_Z + (south - ANCHOR_S) * SCALE,
  ];
}

export function sceneToSurvey(x, z) {
  return [
    ANCHOR_E + x / SCALE,
    ANCHOR_S + (z - CYT_Z) / SCALE,
  ];
}

function pointInRing(east, south, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[j];
    if ((az > south) !== (bz > south) && east < ((bx - ax) * (south - az)) / ((bz - az) || 1e-12) + ax) {
      inside = !inside;
    }
  }
  return inside;
}

function ringCentroid(ring) {
  return [
    ring.reduce((s, p) => s + p[0], 0) / ring.length,
    ring.reduce((s, p) => s + p[1], 0) / ring.length,
  ];
}

export function inScienceParkFootprint(east, south, pad = 0) {
  if (pointInRing(east, south, SCIENCE_PARK_FOOTPRINT)) return true;
  if (pad <= 0) return false;
  for (let i = 0; i < SCIENCE_PARK_FOOTPRINT.length; i++) {
    const a = SCIENCE_PARK_FOOTPRINT[i];
    const b = SCIENCE_PARK_FOOTPRINT[(i + 1) % SCIENCE_PARK_FOOTPRINT.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((east - a[0]) * dx + (south - a[1]) * dz) / len2));
    if (Math.hypot(east - (a[0] + dx * t), south - (a[1] + dz * t)) <= pad) return true;
  }
  return false;
}

export function scienceParkBuildingExcluded(ring) {
  if (!ring || ring.length < 3) return false;
  const [east, south] = ringCentroid(ring);
  if (inScienceParkFootprint(east, south, 2.4)) return true;
  return ring.some((p) => inScienceParkFootprint(p[0], p[1], 1.2));
}

export const SCIENCE_PARK_EXCLUSIONS = [
  {
    id: 'hong-kong-science-park',
    ring: SCIENCE_PARK_FOOTPRINT,
    surveyRing: SCIENCE_PARK_FOOTPRINT,
    name: 'Hong Kong Science Park',
  },
];

function mat(THREE, color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.72,
    metalness: opts.metalness ?? 0.06,
    ...opts.extra,
  });
}

function makeCanvasTexture(THREE, draw, size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makePalette(THREE) {
  const curtain = makeCanvasTexture(THREE, (ctx, size) => {
    ctx.fillStyle = '#c5d0d4';
    ctx.fillRect(0, 0, size, size);
    const cols = 6;
    const rows = 8;
    const cw = size / cols;
    const rh = size / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = '#d9e1e4';
      ctx.fillRect(0, r * rh, size, 6);
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = r % 2 ? '#3f6d82' : '#4d7c90';
        ctx.fillRect(c * cw + 3, r * rh + 8, cw - 6, rh - 14);
        ctx.fillStyle = 'rgba(220,236,242,0.32)';
        ctx.fillRect(c * cw + 4, r * rh + 9, (cw - 8) * 0.38, rh - 16);
      }
    }
    ctx.strokeStyle = '#e8eef0';
    ctx.lineWidth = 2.4;
    for (let c = 0; c <= cols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * cw, 0);
      ctx.lineTo(c * cw, size);
      ctx.stroke();
    }
  });
  const louvre = makeCanvasTexture(THREE, (ctx, size) => {
    ctx.fillStyle = '#e4e0d6';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 10) {
      ctx.fillStyle = y % 20 === 0 ? '#cfd6d8' : '#9eb4be';
      ctx.fillRect(0, y, size, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(0, y, size, 2);
    }
  });
  return {
    curtain: new THREE.MeshStandardMaterial({
      map: curtain,
      color: 0xe7eef1,
      roughness: 0.32,
      metalness: 0.18,
    }),
    louvre: new THREE.MeshStandardMaterial({
      map: louvre,
      color: 0xf0eee6,
      roughness: 0.48,
      metalness: 0.08,
    }),
    glass: mat(THREE, 0x7aa8b8, { roughness: 0.18, metalness: 0.22 }),
    jade: mat(THREE, 0x6aa090, { roughness: 0.28, metalness: 0.16 }),
    aluminium: mat(THREE, 0xd8dde0, { roughness: 0.38, metalness: 0.28 }),
    wall: mat(THREE, 0xe8e4da, { roughness: 0.7 }),
    podium: mat(THREE, 0xd5d0c6, { roughness: 0.78 }),
    roof: mat(THREE, 0xc5c8c4, { roughness: 0.74 }),
    penthouse: mat(THREE, 0xcfd3d4, { roughness: 0.62 }),
    gold: mat(THREE, 0xf0c14d, {
      roughness: 0.22,
      metalness: 0.55,
      extra: { emissive: 0xb8860b, emissiveIntensity: 0.22 },
    }),
    goldDeep: mat(THREE, 0xd4a017, { roughness: 0.28, metalness: 0.48 }),
    champagne: mat(THREE, 0xffe09a, { roughness: 0.2, metalness: 0.42 }),
    leg: mat(THREE, 0xd5dee4, { roughness: 0.34, metalness: 0.3 }),
    water: new THREE.MeshStandardMaterial({
      color: 0x4f93a6,
      roughness: 0.12,
      metalness: 0.22,
      emissive: 0x1a3c48,
      emissiveIntensity: 0.08,
    }),
    lake: new THREE.MeshStandardMaterial({
      color: 0x5ea0b2,
      roughness: 0.14,
      metalness: 0.16,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    promenade: mat(THREE, 0xd9c7a4, { roughness: 0.88 }),
    seawall: mat(THREE, 0xcfc6b6, { roughness: 0.82 }),
    lawn: mat(THREE, 0x8eae78, { roughness: 0.9 }),
    plaza: mat(THREE, 0xe6dcc8, { roughness: 0.84 }),
    plazaGreen: mat(THREE, 0x849f70, { roughness: 0.88 }),
    highway: mat(THREE, 0x5f656c, { roughness: 0.84 }),
    ink: mat(THREE, 0x2c4450, { roughness: 0.55 }),
  };
}

function shapeFromSurveyRing(THREE, ring, holes = []) {
  const shape = new THREE.Shape();
  ring.forEach((p, i) => {
    const [x, z] = surveyToScene(p[0], p[1]);
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  for (const hole of holes) {
    if (!hole || hole.length < 3) continue;
    const path = new THREE.Path();
    hole.forEach((p, i) => {
      const [x, z] = surveyToScene(p[0], p[1]);
      if (i === 0) path.moveTo(x, -z);
      else path.lineTo(x, -z);
    });
    path.closePath();
    shape.holes.push(path);
  }
  return shape;
}

function applyFacadeUVs(THREE, geo, tileW, tileH) {
  geo.computeVertexNormals();
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = Math.abs(nor.getY(i));
    if (ny > 0.65) {
      uv[i * 2] = x / (tileW * 2.2);
      uv[i * 2 + 1] = z / (tileH * 2.2);
    } else {
      const along = Math.abs(nor.getX(i)) > Math.abs(nor.getZ(i)) ? z : x;
      uv[i * 2] = along / tileW;
      uv[i * 2 + 1] = y / tileH;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function extrudeRing(THREE, ring, holes, height, y0) {
  const geo = new THREE.ExtrudeGeometry(shapeFromSurveyRing(THREE, ring, holes), {
    depth: Math.max(0.2, height),
    bevelEnabled: false,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y0, 0);
  return geo;
}

function addMesh(parent, mesh, cast = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function groundSampler(helpers) {
  const data = helpers.campusData || helpers.data || null;
  const terrain = (data && data.terrain) || helpers.terrain || null;
  const flatten = data && data.hero && data.hero.flatten;
  return function getGroundY(x, z) {
    if (typeof helpers.getGroundY === 'function') {
      const y = helpers.getGroundY(x, z);
      if (Number.isFinite(y)) return y;
    }
    if (terrain && helpers.sampler && typeof helpers.sampler.sceneHeight === 'function') {
      const [east, south] = sceneToSurvey(x, z);
      return helpers.sampler.sceneHeight(east, south, flatten);
    }
    return (PODIUM_ELEV_M - DATUM) * SCALE;
  };
}

function podiumHeight(getGroundY) {
  const samples = [
    [686, 966], [727, 1013], [624, 935], [882, 1100], [793, 902],
    [512, 892], [732, 1158], [911, 1312], [804, 1061],
  ].map(([e, s]) => {
    const [x, z] = surveyToScene(e, s);
    return getGroundY(x, z);
  }).filter((y) => Number.isFinite(y) && y > -4 && y < 4);
  if (!samples.length) return (PODIUM_ELEV_M - DATUM) * SCALE;
  samples.sort((a, b) => a - b);
  return samples[Math.floor(samples.length / 2)];
}

function ringGround(ring, getGroundY, podiumY) {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [east, south] of ring) {
    const [x, z] = surveyToScene(east, south);
    const y = getGroundY(x, z);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const [ce, cs] = ringCentroid(ring);
  const [cx, cz] = surveyToScene(ce, cs);
  const centre = getGroundY(cx, cz);
  const y = Math.max(podiumY, Math.min(centre, maxY));
  return { y, minY, maxY };
}

function facadeMaterial(mats, site) {
  if (site.kind === '3w') return mats.louvre;
  if (site.style === 'jade') return mats.jade;
  if (site.style === 'silver' || site.style === 'lattice') return mats.curtain;
  if (site.style === 'fins' || site.style === 'grid') return mats.louvre;
  return mats.curtain;
}

function addLouvres(THREE, group, ring, y0, height, mats) {
  const bands = Math.max(2, Math.round(height / (3.4 * SCALE)));
  for (let i = 1; i < bands; i++) {
    const y = y0 + (height * i) / bands;
    for (let j = 0; j < ring.length; j++) {
      const a = ring[j];
      const b = ring[(j + 1) % ring.length];
      const [x0, z0] = surveyToScene(a[0], a[1]);
      const [x1, z1] = surveyToScene(b[0], b[1]);
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 1.4) continue;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(len, 0.07, 0.11),
        mats.aluminium,
      );
      mesh.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
      mesh.rotation.y = Math.atan2(x1 - x0, z1 - z0);
      addMesh(group, mesh, false);
    }
  }
}

function addPenthouse(THREE, group, site, yTop, mats) {
  if (site.heightM < 28 || site.podium) return;
  const [x, z] = surveyToScene(site.east, site.south);
  const w = Math.max(1.6, Math.min(4.2, site.heightM * 0.045));
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 1.15, w * 0.78), mats.penthouse);
  mesh.position.set(x, yTop + 0.62, z);
  addMesh(group, mesh);
}

function buildSurveyedMass(THREE, site, mats, getGroundY, podiumY) {
  const group = new THREE.Group();
  group.name = site.id;
  const { y } = ringGround(site.ring, getGroundY, podiumY);
  const baseH = Math.max(0, (site.baseM || 0) * SCALE);
  const totalH = Math.max(0.8, site.heightM * SCALE);
  const bodyH = Math.max(0.6, totalH - baseH);
  const sink = 0.18;
  const y0 = y - sink;

  if (baseH > 0.15) {
    const podium = new THREE.Mesh(
      extrudeRing(THREE, site.ring, site.holes, baseH + sink, y0),
      mats.podium,
    );
    applyFacadeUVs(THREE, podium.geometry, 3.2, 3.2);
    addMesh(group, podium);
  }

  const wallMat = site.podium ? mats.podium : facadeMaterial(mats, site);
  const body = new THREE.Mesh(
    extrudeRing(THREE, site.ring, site.holes, bodyH, y0 + baseH),
    wallMat,
  );
  applyFacadeUVs(THREE, body.geometry, site.style === 'glass' ? 2.3 : 2.8, 3.1);
  addMesh(group, body);

  const roof = new THREE.Mesh(
    extrudeRing(THREE, site.ring, site.holes, 0.28, y0 + totalH - 0.04),
    mats.roof,
  );
  addMesh(group, roof);

  if (!site.podium && site.kind !== 'egg' && site.kind !== 'plaza' && site.kind !== 'link') {
    addLouvres(THREE, group, site.ring, y0 + baseH + 0.4, bodyH - 0.6, mats);
    addPenthouse(THREE, group, site, y0 + totalH + 0.2, mats);
  }

  if (site.kind === 'innocell') {
    const [x, z] = surveyToScene(site.east, site.south);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.6, 6.2), mats.ink);
    crown.position.set(x, y0 + totalH + 1.1, z);
    addMesh(group, crown);
  }

  if (site.kind === '3w') {
    const [x, z] = surveyToScene(site.east, site.south);
    for (let i = 0; i < 6; i++) {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(18, 0.12, 12), mats.aluminium);
      deck.position.set(x, y0 + 1.1 + i * 1.35, z);
      addMesh(group, deck, false);
    }
  }

  group.userData.groundY = y;
  group.userData.height = totalH;
  return group;
}

function buildGoldenEgg(THREE, site, mats, getGroundY, podiumY) {
  const group = new THREE.Group();
  group.name = 'golden-egg';
  const [x, z] = surveyToScene(site.east, site.south);
  const y = Math.max(podiumY, getGroundY(x, z));

  const podium = new THREE.Mesh(
    extrudeRing(THREE, site.ring, [], 1.35, y - 0.12),
    mats.podium,
  );
  addMesh(group, podium);

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(11.6, 12.2, 0.28, 28), mats.wall);
  deck.position.set(x, y + 1.28, z);
  addMesh(group, deck);

  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), mats.gold);
  shell.scale.set(22.4 * SCALE, 11.6 * SCALE, 14.2 * SCALE);
  shell.position.set(x, y + 3.15 + 9.2 * SCALE, z);
  shell.rotation.y = Math.atan2(0.6, 0.8);
  addMesh(group, shell);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), mats.champagne);
  cap.scale.set(16.8 * SCALE, 5.2 * SCALE, 10.6 * SCALE);
  cap.position.set(x, y + 3.15 + 13.6 * SCALE, z);
  cap.rotation.y = shell.rotation.y;
  addMesh(group, cap);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(12.4 * SCALE, 0.22, 8, 36), mats.goldDeep);
  belt.rotation.x = Math.PI / 2;
  belt.position.set(x, y + 3.15 + 8.4 * SCALE, z);
  addMesh(group, belt, false);

  const legOffsets = [
    [8.2, 5.8], [8.2, -5.8], [-8.2, 5.8], [-8.2, -5.8],
  ];
  for (const [dx, dz] of legOffsets) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.78, 8.4, 10), mats.leg);
    leg.position.set(x + dx * 0.78, y + 4.3, z + dz * 0.78);
    leg.rotation.z = dx > 0 ? -0.32 : 0.32;
    leg.rotation.x = dz > 0 ? 0.26 : -0.26;
    addMesh(group, leg);
  }
  return group;
}

function buildAtriumLink(THREE, site, mats, getGroundY, podiumY) {
  const group = new THREE.Group();
  group.name = 'atrium-link';
  const { y } = ringGround(site.ring, getGroundY, podiumY);
  const canopy = new THREE.Mesh(
    extrudeRing(THREE, site.ring, [], 0.22, y + 4.6),
    mats.glass,
  );
  addMesh(group, canopy, false);
  const [ce, cs] = ringCentroid(site.ring);
  for (let i = -3; i <= 6; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 6.4), mats.aluminium);
    const [x, z] = surveyToScene(ce + i * 3.4, cs + i * 2.4);
    rib.position.set(x, y + 4.78, z);
    rib.rotation.y = 0.64;
    addMesh(group, rib, false);
  }
  for (const [east, south] of site.ring) {
    const [x, z] = surveyToScene(east, south);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 4.6, 8), mats.aluminium);
    col.position.set(x, y + 2.3, z);
    addMesh(group, col);
  }
  return group;
}

function buildGrandPlaza(THREE, site, mats, getGroundY, podiumY) {
  const group = new THREE.Group();
  group.name = 'grand-plaza';
  const [x, z] = surveyToScene(site.east, site.south);
  const y = Math.max(podiumY, getGroundY(x, z));
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 17.2, 0.22, 28), mats.plaza);
  pad.position.set(x, y + 0.08, z);
  addMesh(group, pad, false);
  for (let j = 0; j < 5; j++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(7.2 + j * 1.35, 0.42, 8, 28, Math.PI * 1.15),
      j % 2 ? mats.plaza : mats.plazaGreen,
    );
    ring.rotation.x = Math.PI / 2;
    ring.rotation.z = 0.55;
    ring.position.set(x, y + 0.28 + j * 0.22, z);
    addMesh(group, ring, false);
  }
  return group;
}

function waterMesh(THREE, ring, y, material, name) {
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shapeFromSurveyRing(THREE, ring)), material);
  mesh.rotateX(-Math.PI / 2);
  mesh.position.y = y;
  mesh.name = name;
  mesh.userData.noCast = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildParkGround(THREE, data, mats, podiumY) {
  const group = new THREE.Group();
  group.name = 'science-park-ground';

  const podium = new THREE.Mesh(
    extrudeRing(THREE, data.footprint, [], 0.42, podiumY - 0.38),
    mats.promenade,
  );
  podium.name = 'science-park-podium';
  addMesh(group, podium, false);

  const west = data.footprint;
  const highway = [];
  for (let i = 0; i < west.length; i++) {
    const a = west[i];
    if (a[0] > 520) continue;
    highway.push(a);
  }
  if (highway.length >= 2) {
    for (let i = 0; i < highway.length - 1; i++) {
      const [x0, z0] = surveyToScene(highway[i][0] - 18, highway[i][1]);
      const [x1, z1] = surveyToScene(highway[i + 1][0] - 18, highway[i + 1][1]);
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 1) continue;
      const road = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.08, len), mats.highway);
      road.position.set((x0 + x1) / 2, podiumY + 0.06, (z0 + z1) / 2);
      road.rotation.y = Math.atan2(x1 - x0, z1 - z0);
      addMesh(group, road, false);
    }
  }
  return group;
}

const WATERFRONT_SHORE = [
  [792, 800],
  [848, 850],
  [910, 900],
  [962, 960],
  [1004, 1030],
  [1036, 1110],
  [1052, 1190],
  [1044, 1270],
  [1018, 1345],
  [980, 1390],
];

function buildWaterfront(THREE, data, mats, podiumY, campusData) {
  const group = new THREE.Group();
  group.name = 'pak-shek-kok-waterfront';
  const shore = WATERFRONT_SHORE;

  for (let i = 0; i < shore.length - 1; i++) {
    const [x0, z0] = surveyToScene(shore[i][0], shore[i][1]);
    const [x1, z1] = surveyToScene(shore[i + 1][0], shore[i + 1][1]);
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.4) continue;
    const yaw = Math.atan2(x1 - x0, z1 - z0);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, len + 0.4), mats.seawall);
    wall.position.set((x0 + x1) / 2, podiumY - 0.15, (z0 + z1) / 2);
    wall.rotation.y = yaw;
    addMesh(group, wall, false);
    const walk = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.1, len + 0.3), mats.promenade);
    walk.position.set((x0 + x1) / 2 - Math.cos(yaw) * 2.4, podiumY + 0.08, (z0 + z1) / 2 + Math.sin(yaw) * 2.4);
    walk.rotation.y = yaw;
    addMesh(group, walk, false);
  }

  if (shore.length >= 2) {
    const waterRing = [];
    for (const [east, south] of shore) waterRing.push([east + 4, south]);
    for (let i = shore.length - 1; i >= 0; i--) waterRing.push([shore[i][0] + 520, shore[i][1]]);
    const harbour = waterMesh(THREE, waterRing, -0.74, mats.water, 'science-park-harbour');
    group.add(harbour);
  }
  return group;
}

function buildLakes(THREE, data, mats, podiumY) {
  const group = new THREE.Group();
  group.name = 'science-park-lakes';
  const lakeY = podiumY + 0.04;
  if (data.centralLake) {
    const shoreRing = data.centralLake.map(([e, s], _, ring) => {
      const ce = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
      const cs = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
      return [ce + (e - ce) * 1.08, cs + (s - cs) * 1.08];
    });
    group.add(waterMesh(THREE, shoreRing, lakeY - 0.03, mats.lawn, 'central-lake-shore'));
    group.add(waterMesh(THREE, data.centralLake, lakeY, mats.lake, 'central-lake'));
  }
  if (data.eggPool) {
    group.add(waterMesh(THREE, data.eggPool, lakeY + 0.01, mats.lake, 'golden-egg-pool'));
  }

  const amph = new THREE.Group();
  amph.name = 'science-park-amphitheatre';
  const [ax, az] = surveyToScene(948, 1048);
  for (let j = 0; j < 4; j++) {
    const tier = new THREE.Mesh(
      new THREE.TorusGeometry(6.4 + j * 1.15, 0.38, 7, 22, Math.PI * 0.95),
      j % 2 ? mats.plaza : mats.plazaGreen,
    );
    tier.rotation.x = Math.PI / 2;
    tier.rotation.z = -0.7;
    tier.position.set(ax, podiumY + 0.22 + j * 0.2, az);
    addMesh(amph, tier, false);
  }
  group.add(amph);
  return group;
}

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

export const SCIENCE_PARK_LABELS = [
  labelAt('science-park', 'Hong Kong Science Park', 760, 1040, 18, { band: 'far', priority: 9 }),
  labelAt('golden-egg', 'Golden Egg · Charles K. Kao Auditorium', 686, 966, 16, { band: 'mid', priority: 7 }),
  labelAt('grand-plaza', 'Grand Plaza', 555, 833, 8, { band: 'far', priority: 12 }),
];

async function loadExteriors(helpers) {
  if (helpers.scienceParkData) return helpers.scienceParkData;
  const response = await fetch(DATA_URL);
  if (!response.ok) throw new Error('Could not load Science Park exteriors');
  return response.json();
}

/**
 * Build the Hong Kong Science Park hero group.
 * @param {typeof import('three')} THREE
 * @param {{ getGroundY?: Function, campusData?: object, sampler?: object, scienceParkData?: object }} helpers
 */
export async function createScienceParkLandmarks(THREE, helpers = {}) {
  const data = await loadExteriors(helpers);
  const getGroundY = groundSampler(helpers);
  const mats = makePalette(THREE);
  const podiumY = podiumHeight(getGroundY);
  const root = new THREE.Group();
  root.name = 'hkstp-science-park';

  root.add(buildParkGround(THREE, data, mats, podiumY));
  root.add(buildWaterfront(THREE, data, mats, podiumY, helpers.campusData));
  root.add(buildLakes(THREE, data, mats, podiumY));

  let buildingCount = 0;
  for (const site of data.sites || []) {
    if (site.kind === 'egg') {
      root.add(buildGoldenEgg(THREE, site, mats, getGroundY, podiumY));
      buildingCount += 1;
      continue;
    }
    if (site.kind === 'link') {
      root.add(buildAtriumLink(THREE, site, mats, getGroundY, podiumY));
      continue;
    }
    if (site.kind === 'plaza') {
      root.add(buildGrandPlaza(THREE, site, mats, getGroundY, podiumY));
      continue;
    }
    root.add(buildSurveyedMass(THREE, site, mats, getGroundY, podiumY));
    if (!site.podium) buildingCount += 1;
  }

  const labels = SCIENCE_PARK_LABELS.map((label) => {
    const [x, , z] = label.pos;
    return { ...label, pos: [x, getGroundY(x, z) + label.heightM * SCALE, z] };
  });

  root.userData.labels = labels;
  root.userData.exclusions = SCIENCE_PARK_EXCLUSIONS;
  root.userData.getGroundY = getGroundY;
  root.userData.buildingCount = buildingCount;
  root.userData.podiumY = podiumY;
  return root;
}
