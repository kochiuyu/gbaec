/**
 * Surveyed Hong Kong Science Park (HKSTP) module for the CUHK explore-3d map.
 * Geometry is ported from harbour-dispatch TechTour sites (dist/campuses.js):
 * Lands Department footprints, podium bases, heights and facade styles.
 * Exterior language follows Wikimedia Commons photos of the Golden Egg,
 * Phase 1–3 silver-white aluminium and sky-blue glass towers, Green 18,
 * Central Lake, and the Tolo Harbour waterfront, plus Prof. Ko's
 * LAE Science-Park.png aerial.
 *
 * Scene transform matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 * Vertical scale is the same 0.55.
 */

import { LOWER_CAMPUS_EXCLUSIONS } from './lower-campus.js';

const SCALE = 0.55;
const ANCHOR_E = 636;
const ANCHOR_S = 2529;
const CYT_Z = 50;
const DATUM = 12;
const PODIUM_ELEV_M = 7;
const DATA_URL = new URL('../data/science-park-exteriors.json', import.meta.url);

const EGG_EAST = 686;
const EGG_SOUTH = 966;
const EGG_KEEP_OUT_M = 54;
const EGG_POOL_RADIUS_M = 22.4;
const EGG_YAW = Math.atan2(0.6, 0.8);
const EGG_TILT = 0.13;

export const SCIENCE_PARK_FRAME = {
  scale: SCALE,
  anchor: [ANCHOR_E, ANCHOR_S],
  cytScene: [0, CYT_Z],
  datumElevM: DATUM,
};

/**
 * Core HKSTP campus in survey metres.
 * South edge stops short of CUHK Academic Building No. 2 / Biotechnology Institute.
 * Western Pak Shek Kok housing stays outside.
 */
export const SCIENCE_PARK_FOOTPRINT = [
  [318.0, 668.0],
  [392.0, 648.0],
  [478.0, 642.0],
  [522.0, 646.0], // North return stays inland of the Pak Shek Kok seawall.
  // Stay inland of the promenade on the diagonal shore. The narrowest
  // strip is between Harbour View 1 and the bend in the seawall.
  [634, 728], [728, 798], [796, 849], [856, 900], [880, 915],
  [900, 944], [956, 999], [1010, 1069], [1042, 1133], [1055, 1178],
  [1066.0, 1254.0],
  [1042.0, 1332.0],
  [986.0, 1358.0],
  [868.0, 1352.0],
  [806.0, 1274.0],
  [746.0, 1214.0],
  [684.0, 1154.0],
  [622.0, 1114.0],
  [542.0, 1068.0],
  [468.0, 1016.0],
  [426.0, 974.0],
  [394.0, 934.0],
  [328.0, 896.0],
  [312.0, 812.0],
  [348.0, 742.0],
  [392.0, 698.0],
];

export const SCIENCE_PARK_PHASE_BOXES = {
  phase1: [748.0, 1036.0, 1068.0, 1356.0],
  phase2: [548.0, 748.0, 848.0, 1048.0],
  phase3: [312.0, 736.0, 568.0, 1048.0],
  goldenEggPlaza: [638.0, 918.0, 742.0, 1018.0],
  centralLake: [656.0, 892.0, 798.0, 1024.0],
  atriumLink: [624.0, 968.0, 692.0, 1026.0],
  waterfrontPavilion: [826.0, 933.0, 861.0, 956.0],
  grandPlaza: [522.0, 804.0, 588.0, 862.0],
};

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

function distToRing(east, south, ring) {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((east - a[0]) * dx + (south - a[1]) * dz) / len2));
    best = Math.min(best, Math.hypot(east - (a[0] + dx * t), south - (a[1] + dz * t)));
  }
  return best;
}

function inSurveyBox(east, south, box, pad = 0) {
  const [e0, s0, e1, s1] = box;
  return east >= Math.min(e0, e1) - pad && east <= Math.max(e0, e1) + pad
    && south >= Math.min(s0, s1) - pad && south <= Math.max(s0, s1) + pad;
}

function ringBox(ring, pad = 0) {
  const easts = ring.map((p) => p[0]);
  const souths = ring.map((p) => p[1]);
  return [
    Math.min(...easts) - pad,
    Math.min(...souths) - pad,
    Math.max(...easts) + pad,
    Math.max(...souths) + pad,
  ];
}

function boxRing(box) {
  const [e0, s0, e1, s1] = box;
  return [[e0, s0], [e1, s0], [e1, s1], [e0, s1]];
}

function exclusion(id, name, surveyBox, ring) {
  const surveyRing = ring || boxRing(surveyBox);
  return {
    id,
    name,
    surveyBox: surveyBox || [-9999, -9999, -9998, -9998],
    ring: surveyRing,
    surveyRing,
  };
}

// Most road samples are nowhere near the park. Include the phase boxes
// as well as the polygon since several terraces extend beyond its edges.
const phaseBoxes = Object.values(SCIENCE_PARK_PHASE_BOXES);
const parkBounds = ringBox([...SCIENCE_PARK_FOOTPRINT, ...phaseBoxes.flatMap(boxRing)]);

export function inScienceParkFootprint(east, south, pad = 0) {
  if (!inSurveyBox(east, south, parkBounds, Math.max(0, pad))) return false;
  if (pointInRing(east, south, SCIENCE_PARK_FOOTPRINT)) return true;
  if (pad > 0 && distToRing(east, south, SCIENCE_PARK_FOOTPRINT) <= pad) return true;
  for (const box of phaseBoxes) {
    if (inSurveyBox(east, south, box, pad)) return true;
  }
  return false;
}

export function scienceParkBuildingExcluded(ring) {
  if (!ring || ring.length < 3) return false;
  const [east, south] = ringCentroid(ring);
  if (inScienceParkFootprint(east, south, 6)) return true;
  if (ring.some((p) => inScienceParkFootprint(p[0], p[1], 3.2))) return true;
  for (const item of SCIENCE_PARK_EXCLUSIONS) {
    if (item.surveyBox && inSurveyBox(east, south, item.surveyBox, 4.5)) return true;
    const surveyRing = item.ring || item.surveyRing;
    if (surveyRing && (pointInRing(east, south, surveyRing) || ring.some((p) => pointInRing(p[0], p[1], surveyRing)))) {
      return true;
    }
  }
  return false;
}

export const SCIENCE_PARK_EXCLUSIONS = [
  exclusion('hong-kong-science-park', 'Hong Kong Science Park', null, SCIENCE_PARK_FOOTPRINT),
  exclusion('hkstp-phase-1', 'HKSTP Phase 1', SCIENCE_PARK_PHASE_BOXES.phase1),
  exclusion('hkstp-phase-2', 'HKSTP Phase 2', SCIENCE_PARK_PHASE_BOXES.phase2),
  exclusion('hkstp-phase-3', 'HKSTP Phase 3', SCIENCE_PARK_PHASE_BOXES.phase3),
  exclusion('hkstp-golden-egg-plaza', 'Golden Egg plaza', SCIENCE_PARK_PHASE_BOXES.goldenEggPlaza),
  exclusion('hkstp-central-lake', 'HKSTP central lake', SCIENCE_PARK_PHASE_BOXES.centralLake),
  exclusion('hkstp-atrium-link', 'HKSTP Atrium Link', SCIENCE_PARK_PHASE_BOXES.atriumLink),
  exclusion('hkstp-waterfront-pavilion', 'HKSTP waterfront amphitheatre', SCIENCE_PARK_PHASE_BOXES.waterfrontPavilion),
  exclusion('hkstp-grand-plaza', 'HKSTP Grand Plaza', SCIENCE_PARK_PHASE_BOXES.grandPlaza),
];

/**
 * campus-environment.rebuildFacades() redraws cuhk-campus.json masses unless
 * they sit in LOWER_CAMPUS_EXCLUSIONS. Register HKSTP there at module load so
 * the later environment pass cannot put generic pale boxes back inside the park.
 * explore.js also feeds this list into harbourIdsCoveredByExclusions().
 */
function registerScienceParkExclusionsForCampusPasses() {
  const known = new Set(LOWER_CAMPUS_EXCLUSIONS.map((item) => item.id));
  for (const item of SCIENCE_PARK_EXCLUSIONS) {
    if (known.has(item.id)) continue;
    LOWER_CAMPUS_EXCLUSIONS.push({
      id: item.id,
      name: item.name,
      surveyBox: item.surveyBox,
      surveyRing: item.surveyRing,
      ring: item.ring,
    });
    known.add(item.id);
  }
}

registerScienceParkExclusionsForCampusPasses();

function mat(THREE, color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.72,
    metalness: opts.metalness ?? 0.06,
    ...opts.extra,
  });
}

function makeCanvasTexture(THREE, draw, size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function drawCurtainWall(ctx, size, glassA, glassB, band, mullion) {
  ctx.fillStyle = glassA;
  ctx.fillRect(0, 0, size, size);
  const cols = 10;
  const rows = 12;
  const cw = size / cols;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    ctx.fillStyle = band;
    ctx.fillRect(0, r * rh, size, Math.max(5, rh * 0.12));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.fillRect(0, r * rh + Math.max(5, rh * 0.12), size, 1.5);
    for (let c = 0; c < cols; c++) {
      const x = c * cw + 2;
      const y = r * rh + rh * 0.18;
      const w = cw - 4;
      const h = rh * 0.76;
      ctx.fillStyle = (r + c) % 2 ? glassA : glassB;
      ctx.fillRect(x, y, w, h);
      const sky = ctx.createLinearGradient(x, y, x + w, y + h);
      sky.addColorStop(0, 'rgba(232, 246, 255, 0.42)');
      sky.addColorStop(0.45, 'rgba(168, 214, 232, 0.12)');
      sky.addColorStop(1, 'rgba(86, 156, 184, 0.18)');
      ctx.fillStyle = sky;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(x, y, w * 0.22, h);
    }
  }
  ctx.strokeStyle = mullion;
  ctx.lineWidth = 2.2;
  for (let c = 0; c <= cols; c++) {
    ctx.beginPath();
    ctx.moveTo(c * cw, 0);
    ctx.lineTo(c * cw, size);
    ctx.stroke();
  }
}

function drawSilverCladding(ctx, size) {
  ctx.fillStyle = '#eef2f4';
  ctx.fillRect(0, 0, size, size);
  const rows = 12;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    ctx.fillStyle = r % 2 ? '#f4f7f8' : '#e6ecef';
    ctx.fillRect(0, r * rh, size, rh * 0.2);
    ctx.fillStyle = r % 3 ? '#5eafc8' : '#78c0d4';
    ctx.fillRect(0, r * rh + rh * 0.22, size, rh * 0.74);
    ctx.fillStyle = 'rgba(232, 246, 255, 0.32)';
    ctx.fillRect(0, r * rh + rh * 0.22, size, rh * 0.18);
  }
  ctx.strokeStyle = 'rgba(214, 222, 226, 0.9)';
  ctx.lineWidth = 2;
  const cols = 10;
  for (let c = 0; c <= cols; c++) {
    ctx.beginPath();
    ctx.moveTo((c * size) / cols, 0);
    ctx.lineTo((c * size) / cols, size);
    ctx.stroke();
  }
}

function drawFinnedGlass(ctx, size) {
  drawCurtainWall(ctx, size, '#6eb4c6', '#8ac8d4', '#f4f7f8', '#e8eef0');
  ctx.fillStyle = 'rgba(244, 247, 248, 0.92)';
  for (let i = 0; i < 16; i++) {
    ctx.fillRect(i * (size / 16) + 2, 0, 3.2, size);
  }
}

function drawGranite(ctx, size) {
  ctx.fillStyle = '#d5d6d2';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1100; i++) {
    const x = (i * 47) % size;
    const y = (i * 89) % size;
    const shade = 188 + ((i * 13) % 36);
    ctx.fillStyle = `rgba(${shade}, ${shade + 1}, ${shade - 2}, 0.22)`;
    ctx.fillRect(x, y, 3 + (i % 3), 2);
  }
  ctx.strokeStyle = 'rgba(146, 150, 148, 0.62)';
  ctx.lineWidth = 2.2;
  const step = size / 8;
  for (let i = 0; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step + 0.5, 0);
    ctx.lineTo(i * step + 0.5, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * step + 0.5);
    ctx.lineTo(size, i * step + 0.5);
    ctx.stroke();
  }
}

function drawLawn(ctx, size) {
  ctx.fillStyle = '#4f8a3e';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % size;
    const y = (i * 41) % size;
    const g = 118 + ((i * 17) % 48);
    ctx.fillStyle = `rgba(${52 + (i % 18)}, ${g}, ${48 + (i % 16)}, 0.32)`;
    ctx.fillRect(x, y, 4, 3);
  }
}

function drawBrushedGold(ctx, size) {
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#c8963a');
  grad.addColorStop(0.35, '#e8c36a');
  grad.addColorStop(0.62, '#f0d48a');
  grad.addColorStop(1, '#b8842c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 220; i++) {
    const y = (i * 17) % size;
    ctx.strokeStyle = `rgba(255, 236, 186, ${0.05 + (i % 5) * 0.018})`;
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + ((i % 7) - 3));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(92, 58, 16, 0.28)';
  ctx.lineWidth = 1.4;
  const step = size / 10;
  for (let i = 0; i <= 10; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * step);
    ctx.lineTo(size, i * step);
    ctx.stroke();
  }
}

function makePalette(THREE) {
  const navy = makeCanvasTexture(THREE, (ctx, size) => {
    drawCurtainWall(ctx, size, '#4ea4c0', '#73bdd2', '#f4f7f8', '#e4ecef');
  });
  const jade = makeCanvasTexture(THREE, (ctx, size) => {
    drawCurtainWall(ctx, size, '#3d9aaa', '#62b8c2', '#f3f8f7', '#dcecea');
  });
  const lattice = makeCanvasTexture(THREE, (ctx, size) => {
    drawCurtainWall(ctx, size, '#5aadc4', '#86c6d6', '#f7f9fa', '#eef2f4');
    ctx.strokeStyle = 'rgba(244, 247, 248, 0.9)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(i * (size / 8), 0);
      ctx.lineTo(i * (size / 8) + size * 0.18, size);
      ctx.stroke();
    }
  });
  const silverTex = makeCanvasTexture(THREE, drawSilverCladding);
  const finTex = makeCanvasTexture(THREE, drawFinnedGlass);
  const carpark = makeCanvasTexture(THREE, (ctx, size) => {
    ctx.fillStyle = '#e8ecee';
    ctx.fillRect(0, 0, size, size);
    const rows = 9;
    const rh = size / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = '#f4f7f8';
      ctx.fillRect(0, r * rh, size, 8);
      ctx.fillStyle = '#6aafc4';
      ctx.fillRect(8, r * rh + 12, size - 16, rh - 22);
    }
  });
  const goldTex = makeCanvasTexture(THREE, drawBrushedGold, 512);
  goldTex.repeat.set(2.4, 1.6);
  const goldFacet = (color, metal = 0.74, roughness = 0.2) => new THREE.MeshStandardMaterial({
    map: goldTex,
    color,
    roughness,
    metalness: metal,
    emissive: 0x8a5814,
    emissiveIntensity: 0.26,
    envMapIntensity: 1.45,
    side: THREE.DoubleSide,
  });
  const graniteTex = makeCanvasTexture(THREE, drawGranite, 512);
  graniteTex.repeat.set(10, 10);
  const lawnTex = makeCanvasTexture(THREE, drawLawn, 512);
  lawnTex.repeat.set(14, 14);
  return {
    curtain: new THREE.MeshStandardMaterial({
      map: navy,
      color: 0xf4fbff,
      roughness: 0.12,
      metalness: 0.46,
      envMapIntensity: 1.35,
      emissive: 0x6aa8be,
      emissiveIntensity: 0.08,
    }),
    jade: new THREE.MeshStandardMaterial({
      map: jade,
      color: 0xf2fcfb,
      roughness: 0.13,
      metalness: 0.4,
      envMapIntensity: 1.28,
      emissive: 0x4a9aaa,
      emissiveIntensity: 0.07,
    }),
    lattice: new THREE.MeshStandardMaterial({
      map: lattice,
      color: 0xf7fcff,
      roughness: 0.13,
      metalness: 0.42,
      envMapIntensity: 1.3,
      emissive: 0x6aadc0,
      emissiveIntensity: 0.07,
    }),
    silverGlass: new THREE.MeshStandardMaterial({
      map: silverTex,
      color: 0xffffff,
      roughness: 0.18,
      metalness: 0.38,
      envMapIntensity: 1.22,
      emissive: 0x7aa8b8,
      emissiveIntensity: 0.05,
    }),
    finned: new THREE.MeshStandardMaterial({
      map: finTex,
      color: 0xf6fcfd,
      roughness: 0.14,
      metalness: 0.4,
      envMapIntensity: 1.26,
    }),
    louvre: new THREE.MeshStandardMaterial({
      map: carpark,
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.18,
    }),
    glass: mat(THREE, 0x9fd4de, { roughness: 0.1, metalness: 0.32, extra: { transparent: true, opacity: 0.62, envMapIntensity: 1.3 } }),
    lobby: mat(THREE, 0x8ec8d4, { roughness: 0.12, metalness: 0.28, extra: { transparent: true, opacity: 0.7 } }),
    atrium: mat(THREE, 0xa8dce8, {
      roughness: 0.08,
      metalness: 0.34,
      extra: { transparent: true, opacity: 0.48, side: THREE.DoubleSide, envMapIntensity: 1.4 },
    }),
    teal: mat(THREE, 0x5eb8c0, { roughness: 0.12, metalness: 0.26, extra: { transparent: true, opacity: 0.62 } }),
    tealDeep: mat(THREE, 0x3d9aa4, { roughness: 0.14, metalness: 0.22, extra: { transparent: true, opacity: 0.5 } }),
    aluminium: mat(THREE, 0xf6f8f8, { roughness: 0.26, metalness: 0.42, extra: { envMapIntensity: 1.15 } }),
    silver: mat(THREE, 0xe8eef1, { roughness: 0.28, metalness: 0.52, extra: { envMapIntensity: 1.2 } }),
    wall: mat(THREE, 0xf7f6f2, { roughness: 0.52 }),
    podium: mat(THREE, 0xe4eaed, { roughness: 0.58, metalness: 0.16 }),
    roof: mat(THREE, 0xb4c2c8, { roughness: 0.42, metalness: 0.34 }),
    parapet: mat(THREE, 0xe8eef1, { roughness: 0.28, metalness: 0.58 }),
    coping: mat(THREE, 0xf2f5f6, { roughness: 0.22, metalness: 0.62 }),
    penthouse: mat(THREE, 0xc5d0d6, { roughness: 0.38, metalness: 0.4 }),
    screen: mat(THREE, 0xd0d8dc, { roughness: 0.34, metalness: 0.48 }),
    canopy: mat(THREE, 0xf8fafb, { roughness: 0.24, metalness: 0.46, extra: { envMapIntensity: 1.18 } }),
    skyGarden: mat(THREE, 0x5a9a48, { roughness: 0.88, metalness: 0.02 }),
    planter: mat(THREE, 0xd8d2c6, { roughness: 0.72, metalness: 0.06 }),
    palmTrunk: mat(THREE, 0x8a6a42, { roughness: 0.86 }),
    palmLeaf: mat(THREE, 0x3f7a38, { roughness: 0.82 }),
    walk: mat(THREE, 0xe8e2d4, { roughness: 0.76, metalness: 0.04 }),
    skylight: mat(THREE, 0xa9cdd6, { roughness: 0.12, metalness: 0.26, extra: { transparent: true, opacity: 0.8 } }),
    solar: mat(THREE, 0x15263c, { roughness: 0.26, metalness: 0.4 }),
    solarFrame: mat(THREE, 0x8b949a, { roughness: 0.34, metalness: 0.5 }),
    boardwalkRail: mat(THREE, 0x51483e, { roughness: 0.46, metalness: 0.58 }),
    gold: goldFacet(0xf0c45c, 0.7, 0.16),
    goldLite: goldFacet(0xffe3a0, 0.64, 0.14),
    goldDeep: goldFacet(0xd4a03a, 0.74, 0.2),
    goldUnder: goldFacet(0xa67c2c, 0.62, 0.28),
    seam: mat(THREE, 0x3d2a12, { roughness: 0.42, metalness: 0.38, extra: { side: THREE.DoubleSide } }),
    rib: mat(THREE, 0x2c2114, { roughness: 0.38, metalness: 0.46 }),
    leg: mat(THREE, 0xd9d6ce, { roughness: 0.46, metalness: 0.12 }),
    pier: mat(THREE, 0xcfcabe, { roughness: 0.58, metalness: 0.08 }),
    pierDark: mat(THREE, 0xb7b1a4, { roughness: 0.62, metalness: 0.08 }),
    skyGlass: mat(THREE, 0x8ec4d4, {
      roughness: 0.08,
      metalness: 0.28,
      extra: { transparent: true, opacity: 0.42, side: THREE.DoubleSide, envMapIntensity: 1.2 },
    }),
    skySteel: mat(THREE, 0xd5dbe0, { roughness: 0.28, metalness: 0.72, extra: { envMapIntensity: 1.15 } }),
    amphitheatre: mat(THREE, 0xd5d2c8, { roughness: 0.7, metalness: 0.06 }),
    copingLite: mat(THREE, 0xd4d7d4, { roughness: 0.42, metalness: 0.12 }),
    ripple: mat(THREE, 0xd7f3f6, {
      roughness: 0.08,
      metalness: 0.18,
      extra: { transparent: true, opacity: 0.38 },
    }),
    pavilion: mat(THREE, 0xf7f5ef, { roughness: 0.38, metalness: 0.1 }),
    terracotta: mat(THREE, 0xc4784a, {
      roughness: 0.78,
      extra: { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 },
    }),
    water: new THREE.MeshStandardMaterial({
      color: 0x3f8ea3,
      roughness: 0.1,
      metalness: 0.26,
      emissive: 0x163844,
      emissiveIntensity: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    lake: new THREE.MeshStandardMaterial({
      color: 0x2f8496,
      roughness: 0.07,
      metalness: 0.34,
      emissive: 0x123844,
      emissiveIntensity: 0.08,
      envMapIntensity: 1.15,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
    pool: new THREE.MeshStandardMaterial({
      color: 0x2eb8c4,
      roughness: 0.06,
      metalness: 0.32,
      emissive: 0x1a5c68,
      emissiveIntensity: 0.14,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
    promenade: new THREE.MeshStandardMaterial({
      map: graniteTex,
      color: 0xffffff,
      roughness: 0.8,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
    seawall: mat(THREE, 0xcfc6b6, { roughness: 0.82 }),
    lawn: new THREE.MeshStandardMaterial({
      map: lawnTex,
      color: 0x6eaa58,
      roughness: 0.92,
      metalness: 0.02,
    }),
    plaza: new THREE.MeshStandardMaterial({
      map: graniteTex,
      color: 0xf4f5f2,
      roughness: 0.78,
      metalness: 0.05,
    }),
    granite: new THREE.MeshStandardMaterial({
      map: graniteTex,
      color: 0xeef0ec,
      roughness: 0.74,
      metalness: 0.06,
    }),
    plazaGreen: mat(THREE, 0x4f8a3e, { roughness: 0.9 }),
    hedge: mat(THREE, 0x3b6836, { roughness: 0.92 }),
    bark: mat(THREE, 0x6a4e32, { roughness: 0.88 }),
    leaf: mat(THREE, 0x4d7c3a, { roughness: 0.86 }),
    leafDark: mat(THREE, 0x3a6230, { roughness: 0.88 }),
    wood: mat(THREE, 0x8a6840, { roughness: 0.7 }),
    stone: mat(THREE, 0xc4bfb4, { roughness: 0.76 }),
    ink: mat(THREE, 0x6a7c88, { roughness: 0.42, metalness: 0.28 }),
    bridge: mat(THREE, 0x8a6840, { roughness: 0.68 }),
    fountain: mat(THREE, 0xd7eef2, { roughness: 0.12, metalness: 0.18, extra: { transparent: true, opacity: 0.7 } }),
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
  const samples = [];
  for (let east = 340; east <= 1040; east += 40) {
    for (let south = 680; south <= 1340; south += 40) {
      if (!inScienceParkFootprint(east, south, 0)) continue;
      const [x, z] = surveyToScene(east, south);
      const y = getGroundY(x, z);
      if (Number.isFinite(y) && y > -4 && y < 4) samples.push(y);
    }
  }
  if (!samples.length) return (PODIUM_ELEV_M - DATUM) * SCALE + 0.18;
  samples.sort((a, b) => a - b);
  // Keep the park slab above the highest local campus terrain so the beige
  // reclamation mesh cannot poke through the lawns and granite plazas.
  return samples[samples.length - 1] + 0.16;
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
  if (site.style === 'jade' || site.kind === '18e' || site.kind === '18w') return mats.jade;
  if (site.style === 'lattice') return mats.lattice;
  if (site.style === 'fins') return mats.finned;
  if (site.style === 'silver' || site.style === 'grid') return mats.silverGlass;
  return mats.curtain;
}

function sitePhase(site) {
  if (inSurveyBox(site.east, site.south, SCIENCE_PARK_PHASE_BOXES.phase1)) return 1;
  if (inSurveyBox(site.east, site.south, SCIENCE_PARK_PHASE_BOXES.phase3)) return 3;
  if (inSurveyBox(site.east, site.south, SCIENCE_PARK_PHASE_BOXES.phase2)) return 2;
  return 2;
}

function scaleRing(ring, factor) {
  const [ce, cs] = ringCentroid(ring);
  return ring.map(([e, s]) => [ce + (e - ce) * factor, cs + (s - cs) * factor]);
}

function addFlushBands(THREE, group, ring, y0, height, mats) {
  const [ce, cs] = ringCentroid(ring);
  const [cx, cz] = surveyToScene(ce, cs);
  const floors = Math.max(2, Math.round(height / (4.35 * SCALE)));
  const floorH = height / floors;
  for (let f = 1; f < floors; f++) {
    const y = y0 + f * floorH;
    const addLouvre = f % 2 === 0;
    for (let j = 0; j < ring.length; j++) {
      const a = ring[j];
      const b = ring[(j + 1) % ring.length];
      const [x0, z0] = surveyToScene(a[0], a[1]);
      const [x1, z1] = surveyToScene(b[0], b[1]);
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 1.6) continue;
      const inset = Math.min(0.38, len * 0.08);
      const usable = len - inset * 2;
      if (usable < 0.7) continue;
      const mx = (x0 + x1) / 2;
      const mz = (z0 + z1) / 2;
      let nx = -dz / len;
      let nz = dx / len;
      if ((mx - cx) * nx + (mz - cz) * nz < 0) {
        nx = -nx;
        nz = -nz;
      }
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.08, usable),
        mats.aluminium,
      );
      band.position.set(mx + nx * 0.04, y, mz + nz * 0.04);
      band.rotation.y = Math.atan2(dx, dz);
      addMesh(group, band, false);
      if (addLouvre) {
        const fin = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.035, usable * 0.94),
          mats.canopy,
        );
        fin.position.set(mx + nx * 0.18, y + 0.07, mz + nz * 0.18);
        fin.rotation.y = Math.atan2(dx, dz);
        addMesh(group, fin, false);
      }
    }
  }
}

function addRecessedLobby(THREE, group, ring, y0, mats) {
  const lobbyRing = scaleRing(ring, 0.9);
  const lobby = new THREE.Mesh(
    extrudeRing(THREE, lobbyRing, [], 1.62, y0 + 0.04),
    mats.lobby,
  );
  addMesh(group, lobby, false);
  const canopy = new THREE.Mesh(
    extrudeRing(THREE, scaleRing(ring, 1.12), [], 0.12, y0 + 1.72),
    mats.canopy,
  );
  addMesh(group, canopy, false);
  const canopyLip = new THREE.Mesh(
    extrudeRing(THREE, scaleRing(ring, 1.1), [], 0.05, y0 + 1.82),
    mats.coping,
  );
  addMesh(group, canopyLip, false);

  const [ce, cs] = ringCentroid(ring);
  const [cx, cz] = surveyToScene(ce, cs);
  for (let j = 0; j < ring.length; j++) {
    const a = ring[j];
    const b = ring[(j + 1) % ring.length];
    const [x0, z0] = surveyToScene(a[0], a[1]);
    const [x1, z1] = surveyToScene(b[0], b[1]);
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 3.2) continue;
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    let nx = -dz / len;
    let nz = dx / len;
    if ((mx - cx) * nx + (mz - cz) * nz < 0) {
      nx = -nx;
      nz = -nz;
    }
    const cols = Math.max(2, Math.min(6, Math.round(len / 2.4)));
    for (let c = 0; c < cols; c++) {
      const t = (c + 0.5) / cols;
      const px = x0 + dx * t + nx * 0.28;
      const pz = z0 + dz * t + nz * 0.28;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.68, 8), mats.aluminium);
      col.position.set(px, y0 + 0.88, pz);
      addMesh(group, col, false);
    }
  }
}

function ecoRoof(site) {
  return site.kind === '18e' || site.kind === '18w'
    || site.kind === '12w' || site.kind === '16w' || site.kind === '15w'
    || site.kind === '17w' || site.kind === '19w' || site.kind === '20e'
    || site.kind === '22e' || site.style === 'jade';
}

// Test the complete rack footprint, including its setback, against roof edges
// and courtyards. Corner-only tests miss concave parapets and narrow notches.
function roofRackClearance(site, outerRing) {
  const rings = [site.ring, outerRing, ...(site.holes || [])].map(ring =>
    ring.map(([east, south]) => surveyToScene(east, south)),
  );
  return (cx, cz, halfX, halfZ, setback = 0.24) => {
    const hx = halfX + setback;
    const hz = halfZ + setback;
    for (let r = 0; r < rings.length; r++) {
      const ring = rings[r];
      if (ring.length < 3) {
        if (r < 2) return false;
        continue;
      }
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const ax = ring[j][0] - cx;
        const az = ring[j][1] - cz;
        const bx = ring[i][0] - cx;
        const bz = ring[i][1] - cz;
        if ((az > 0) !== (bz > 0) && ax + (bx - ax) * (-az) / (bz - az) > 0) {
          inside = !inside;
        }
        if (Math.min(ax, bx) > hx || Math.max(ax, bx) < -hx
          || Math.min(az, bz) > hz || Math.max(az, bz) < -hz) continue;
        const dx = bx - ax;
        const dz = bz - az;
        if (Math.abs(dx * az - dz * ax) <= Math.abs(dx) * hz + Math.abs(dz) * hx) {
          return false;
        }
      }
      if (r < 2 ? !inside : inside) return false;
    }
    return true;
  };
}

function addRoofDetail(THREE, group, site, yTop, mats) {
  if (site.podium) return;
  const parapetRing = scaleRing(site.ring, 0.97);
  const parapet = new THREE.Mesh(
    extrudeRing(THREE, parapetRing, site.holes, 0.36, yTop),
    mats.parapet,
  );
  addMesh(group, parapet);
  const coping = new THREE.Mesh(
    extrudeRing(THREE, scaleRing(site.ring, 0.978), site.holes, 0.055, yTop + 0.36),
    mats.coping,
  );
  addMesh(group, coping, false);

  const [x, z] = surveyToScene(site.east, site.south);
  const house = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.92, 2.7), mats.penthouse);
  house.position.set(x + 0.45, yTop + 0.7, z - 0.3);
  addMesh(group, house);
  for (const side of [-1.28, 1.28]) {
    const screen = new THREE.Mesh(new THREE.BoxGeometry(3.95, 1.05, 0.08), mats.screen);
    screen.position.set(x + 0.45, yTop + 0.78, z - 0.3 + side);
    addMesh(group, screen, false);
  }
  const screenEnd = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 2.7), mats.screen);
  screenEnd.position.set(x + 2.38, yTop + 0.78, z - 0.3);
  addMesh(group, screenEnd, false);

  const sky = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.1, 0.72), mats.skylight);
  sky.position.set(x - 0.4, yTop + 0.28, z + 0.15);
  addMesh(group, sky, false);
  const sky2 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 3.4), mats.skylight);
  sky2.position.set(x + 1.8, yTop + 0.28, z + 0.9);
  addMesh(group, sky2, false);

  const duct = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.38, 1.05), mats.silver);
  duct.position.set(x - 1.7, yTop + 0.42, z + 0.85);
  addMesh(group, duct, false);

  const house2 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.72, 1.8), mats.silver);
  house2.position.set(x - 1.55, yTop + 0.58, z - 1.15);
  addMesh(group, house2);
  const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.55, 8), mats.aluminium);
  vent.position.set(x - 1.55, yTop + 1.12, z - 1.15);
  addMesh(group, vent, false);

  if (site.heightM >= 26 || ecoRoof(site)) {
    const cols = ecoRoof(site) || site.heightM >= 42 ? 5 : 3;
    const rows = ecoRoof(site) ? 2 : 1;
    const fits = roofRackClearance(site, parapetRing);
    const [ce, cs] = ringCentroid(parapetRing);
    const [cx, cz] = surveyToScene(ce, cs);
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < cols; i++) {
        const px = cx + (i - (cols - 1) / 2) * 1.55;
        const pz = cz + 1.86 + r * 1.08;
        if (!fits(px, pz, 0.745, 0.51)) continue;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.49, 0.045, 0.98), mats.solarFrame);
        frame.position.set(px, yTop + 0.56, pz);
        frame.rotation.x = -0.18;
        addMesh(group, frame, false);
        const panel = new THREE.Mesh(new THREE.BoxGeometry(1.43, 0.04, 0.92), mats.solar);
        panel.position.set(px, yTop + 0.604, pz);
        panel.rotation.x = -0.18;
        addMesh(group, panel, false);
        for (const side of [-0.34, 0.34]) {
          const rackH = 0.145 + side * Math.tan(0.18);
          const rack = new THREE.Mesh(new THREE.BoxGeometry(1.28, rackH, 0.045), mats.solarFrame);
          rack.position.set(px, yTop + 0.415 + rackH / 2, pz + side);
          addMesh(group, rack, false);
        }
      }
    }
  }
}

function addRoofCanopy(THREE, group, site, yTop, mats) {
  if (site.podium) return;
  const ring = site.ring;
  const canopyRing = scaleRing(ring, 0.93);
  const canopy = new THREE.Mesh(
    extrudeRing(THREE, canopyRing, site.holes, 0.13, yTop + 0.62),
    mats.canopy,
  );
  addMesh(group, canopy, false);
  const lip = new THREE.Mesh(
    extrudeRing(THREE, scaleRing(ring, 0.945), site.holes, 0.045, yTop + 0.75),
    mats.coping,
  );
  addMesh(group, lip, false);
  const soffit = new THREE.Mesh(
    extrudeRing(THREE, scaleRing(ring, 0.91), site.holes, 0.06, yTop + 0.56),
    mats.silver,
  );
  addMesh(group, soffit, false);

  const [ce, cs] = ringCentroid(ring);
  const [cx, cz] = surveyToScene(ce, cs);
  const phase = sitePhase(site);
  const pergolaCount = phase === 1 ? 7 : 5;
  const fits = roofRackClearance(site, canopyRing);
  let rackScale = 1;
  while (rackScale >= 0.45 && !fits(cx, cz, 3.3 * rackScale, 2.8 * rackScale)) {
    rackScale -= 0.05;
  }
  if (rackScale < 0.45) return;
  for (let i = 0; i < pergolaCount; i++) {
    const t = (i + 0.5) / pergolaCount - 0.5;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 5.6 * rackScale), mats.solarFrame);
    beam.position.set(cx + t * 6.4 * rackScale, yTop + 0.98, cz);
    addMesh(group, beam, false);
  }
  for (const side of [-2.6, 2.6]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(6.6 * rackScale, 0.07, 0.07), mats.solarFrame);
    rail.position.set(cx, yTop + 0.92, cz + side * rackScale);
    addMesh(group, rail, false);
    for (const end of [-2.8, 2.8]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.13, 0.075), mats.solarFrame);
      foot.position.set(cx + end * rackScale, yTop + 0.855, cz + side * rackScale);
      addMesh(group, foot, false);
    }
  }
  if (site.heightM >= 28) {
    for (let i = 0; i < 4; i++) {
      const px = cx + (i - 1.5) * 1.55 * rackScale;
      const pz = cz + 1.7 * rackScale;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.45 * rackScale, 0.05, 1.05 * rackScale), mats.solar);
      panel.position.set(px, yTop + 1.045 + 0.095 * rackScale, pz);
      panel.rotation.x = -0.18;
      addMesh(group, panel, false);
      for (const side of [-0.4, 0.4]) {
        const rackH = 0.01 + (0.095 + side * Math.tan(0.18)) * rackScale;
        const support = new THREE.Mesh(new THREE.BoxGeometry(1.4 * rackScale, rackH, 0.045), mats.solarFrame);
        support.position.set(px, yTop + 1.01 + rackH / 2, pz + side * rackScale);
        addMesh(group, support, false);
      }
    }
  }
}

function addCornerAtrium(THREE, group, site, y0, bodyH, mats) {
  // The ramp at 5E takes the full width up to the wall.
  if (site.podium || bodyH < 8 || site.id === 'tech-5e') return;
  // 9W and 11W share this corner. A projecting atrium here would
  // double up across the party wall and reach into the loading lane.
  // Keep the two energy centres flush with their service façades too.
  if (['9w', '11w', 'energy1', 'energy2'].includes(site.kind)) return;
  const ring = site.ring;
  const [ce, cs] = ringCentroid(ring);
  let best = ring[0];
  let bestD = -1;
  for (const p of ring) {
    const d = Math.hypot(p[0] - ce, p[1] - cs);
    if (d > bestD) {
      bestD = d;
      best = p;
    }
  }
  if (Math.hypot(best[0] - EGG_EAST, best[1] - EGG_SOUTH) < EGG_KEEP_OUT_M + 4) return;
  const [x, z] = surveyToScene(best[0], best[1]);
  const [cx, cz] = surveyToScene(ce, cs);
  const yaw = Math.atan2(x - cx, z - cz);
  const h = Math.min(bodyH * 0.78, 13.2);
  const atrium = new THREE.Mesh(new THREE.BoxGeometry(3.1, h, 3.1), mats.atrium);
  // Recess the street-facing glazing at tight loading corners to
  // keep the atrium frame behind the kerb at vehicle height.
  const loadingCorner = ['tech-2w', 'tech-5w', 'tech-17w'].includes(site.id);
  const tightTurn = ['tech-3w', 'tech-6w', 'tech-12e', 'tech-16e', 'tech-6e'].includes(site.id);
  const outset = tightTurn ? -1.9 : loadingCorner ? -1.55 : 0.85;
  atrium.position.set(x + Math.sin(yaw) * outset, y0 + h * 0.5 + 1.4, z + Math.cos(yaw) * outset);
  atrium.rotation.y = yaw + 0.48;
  addMesh(group, atrium, false);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.12, 3.25), mats.aluminium);
  frame.position.set(atrium.position.x, y0 + h + 1.45, atrium.position.z);
  frame.rotation.y = atrium.rotation.y;
  addMesh(group, frame, false);
}

function addSkyGarden(THREE, group, site, y0, bodyH, mats) {
  if (site.podium || site.heightM < 34) return;
  const ring = site.ring;
  const terraceY = y0 + bodyH * 0.46;
  const shelf = new THREE.Mesh(
    extrudeRing(THREE, scaleRing(ring, 1.045), site.holes, 0.16, terraceY),
    mats.canopy,
  );
  addMesh(group, shelf, false);
  const garden = new THREE.Mesh(
    extrudeRing(THREE, scaleRing(ring, 1.02), site.holes, 0.1, terraceY + 0.16),
    mats.skyGarden,
  );
  addMesh(group, garden, false);
  const hedge = new THREE.Mesh(
    extrudeRing(THREE, scaleRing(ring, 1.05), site.holes, 0.22, terraceY + 0.18),
    mats.hedge,
  );
  addMesh(group, hedge, false);
}

function addVerticalFins(THREE, group, site, y0, bodyH, mats) {
  if (site.podium) return;
  if (!(site.style === 'jade' || site.style === 'fins' || site.kind === '18e' || site.kind === '18w')) return;
  const ring = site.ring;
  const [ce, cs] = ringCentroid(ring);
  const [cx, cz] = surveyToScene(ce, cs);
  for (let j = 0; j < ring.length; j++) {
    const a = ring[j];
    const b = ring[(j + 1) % ring.length];
    const [x0, z0] = surveyToScene(a[0], a[1]);
    const [x1, z1] = surveyToScene(b[0], b[1]);
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 3.4) continue;
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    let nx = -dz / len;
    let nz = dx / len;
    if ((mx - cx) * nx + (mz - cz) * nz < 0) {
      nx = -nx;
      nz = -nz;
    }
    const count = Math.max(2, Math.min(8, Math.round(len / 1.7)));
    for (let c = 0; c < count; c++) {
      const t = (c + 0.5) / count;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.07, bodyH * 0.86, 0.16), mats.aluminium);
      fin.position.set(x0 + dx * t + nx * 0.12, y0 + bodyH * 0.52, z0 + dz * t + nz * 0.12);
      fin.rotation.y = Math.atan2(dx, dz);
      addMesh(group, fin, false);
    }
  }
}

// The one-way return is covered along the south-east face of 17W
// (OSM 1537997621). Estimate a recessed glass lobby and six piers
// under the surveyed roof. Road clearance uses these same bases.
function westArcadePier(t) {
  const length = Math.hypot(25, 35);
  const de = -25 / length;
  const ds = 35 / length;
  return [[-0.6, 0.3], [0.6, 0.3], [0.6, 1.15], [-0.6, 1.15]].map(([u, v]) => [
    466 - 25 * t + u * de - v * ds, 936 + 35 * t + u * ds + v * de,
  ]);
}

export const WEST_ARCADE_BASES = [
  [[459.43, 931.11], [433.26, 965.38], [401, 942], [400, 940], [401, 934], [423, 904]],
  ...[0.08, 0.25, 0.42, 0.59, 0.76, 0.93].map(westArcadePier),
];

// These three low buildings are in the campus packet but outside
// the Science Park tower survey. The park exclusion hides the generic
// copies. Use the same outlines as the road clearance model.
function buildServiceHall(THREE, site, mats, getGroundY, podiumY) {
  const group = new THREE.Group();
  group.name = site.id;
  group.userData.ring = site.ring;
  const { minY, y } = ringGround(site.ring, getGroundY, podiumY);
  const grade = y + 0.35;
  const bottom = Math.min(minY, podiumY) - 0.45;
  const roof = grade + site.heightM * SCALE;
  addMesh(group, new THREE.Mesh(
    extrudeRing(THREE, site.ring, [], roof - bottom, bottom), mats.wall,
  ));
  addMesh(group, new THREE.Mesh(
    extrudeRing(THREE, site.ring, [], 0.16, roof), mats.roof,
  ));
  const pump = site.id === 'tech-pump';
  site.ring.forEach(([e, s], i) => {
    const [e1, s1] = site.ring[(i + 1) % site.ring.length];
    const [ax, az] = surveyToScene(e, s);
    const [bx, bz] = surveyToScene(e1, s1);
    const span = Math.hypot(bx - ax, bz - az);
    const yaw = Math.atan2(az - bz, bx - ax);
    function panel(t, level, w, h, d, material) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      m.rotation.y = yaw;
      m.position.set(ax + t * (bx - ax), level, az + t * (bz - az));
      addMesh(group, m, false);
    }
    panel(0.5, roof - 0.17, span, 0.22, 0.12, mats.aluminium);
    if (span < 9) {
      panel(0.5, grade + 1.06, Math.min(span * 0.7, 2.75), 2.12, 0.09, mats.louvre);
      panel(0.5, grade + 2.25, Math.min(span * 0.8, 3.1), 0.12, 0.48, mats.silver);
      return;
    }
    const bays = Math.floor(span / 2.5);
    for (let j = 0; j < bays; j++) {
      panel((j + 0.5) / bays, roof - 1.22, span / bays - 0.29, 1.2, 0.08,
        pump ? mats.louvre : mats.atrium);
    }
  });
  return group;
}

function buildSurveyedMass(THREE, site, mats, getGroundY, podiumY) {
  const group = new THREE.Group();
  group.name = site.id;
  // Both Lakeside podiums clear the 25 m plaza. The wider tree
  // setback around the Egg must not move the surveyed wall vertices.
  const ring = site.ring;
  const holes = site.holes || [];
  const { y } = ringGround(ring, getGroundY, podiumY);
  const baseH = Math.max(0, (site.baseM || 0) * SCALE);
  const totalH = Math.max(0.8, site.heightM * SCALE);
  const arcade = site.id === 'tech-17w';
  const facadeBase = arcade ? 7 * SCALE : baseH;
  const bodyH = Math.max(0.6, totalH - facadeBase);
  const sink = 0.16;
  const y0 = y - sink + 0.03;

  if (baseH > 0.15) {
    const podium = new THREE.Mesh(
      extrudeRing(THREE, ring, holes, baseH + sink, y0),
      mats.podium,
    );
    addMesh(group, podium);
  }

  const wallMat = site.podium ? mats.podium : facadeMaterial(mats, site);
  const body = new THREE.Mesh(
    extrudeRing(THREE, ring, holes, bodyH, y0 + facadeBase),
    wallMat,
  );
  applyFacadeUVs(THREE, body.geometry, 3.2, 3.9);
  addMesh(group, body);

  const roof = new THREE.Mesh(
    extrudeRing(THREE, ring, holes, 0.2, y0 + totalH + 0.01),
    mats.roof,
  );
  addMesh(group, roof);

  if (!site.podium) {
    if (arcade) {
      WEST_ARCADE_BASES.forEach((base, index) => {
        const pier = new THREE.Mesh(extrudeRing(THREE, base, [], facadeBase, y0),
          index ? mats.silver : mats.lobby);
        pier.name = index ? '17w-pier' : '17w-lobby';
        addMesh(group, pier);
      });
    } else if (site.id !== 'tech-8w' && site.id !== 'tech-10w') {
      // The two Lakeside podiums already enclose their lobby floors.
      addRecessedLobby(THREE, group, ring, y0 + baseH, mats);
    }
    addFlushBands(THREE, group, ring, y0 + facadeBase + 1.7, bodyH - 1.9, mats);
    addVerticalFins(THREE, group, { ...site, ring }, y0 + facadeBase, bodyH, mats);
    addCornerAtrium(THREE, group, { ...site, ring }, y0 + facadeBase, bodyH, mats);
    addSkyGarden(THREE, group, { ...site, ring }, y0 + facadeBase, bodyH, mats);
    addRoofDetail(THREE, group, { ...site, ring }, y0 + totalH + 0.2, mats);
    addRoofCanopy(THREE, group, { ...site, ring }, y0 + totalH + 0.2, mats);
  }

  if (site.kind === 'innocell') {
    const [x, z] = surveyToScene(site.east, site.south);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.6, 6.2), mats.silver);
    crown.position.set(x, y0 + totalH + 1.15, z);
    addMesh(group, crown);
    const crownGlass = new THREE.Mesh(new THREE.BoxGeometry(8.1, 1.15, 0.08), mats.atrium);
    crownGlass.position.set(x, y0 + totalH + 1.15, z + 3.12);
    addMesh(group, crownGlass, false);
  }

  group.userData.groundY = y;
  group.userData.height = totalH;
  group.userData.ring = ring;
  return group;
}

function eggLocal(cx, cz, u, y, v) {
  return [cx + 0.8 * u - 0.6 * v, y, cz + 0.6 * u + 0.8 * v];
}

function surveyPointToScene(east, height, south, y0) {
  const [x, z] = surveyToScene(east, south);
  return [x, y0 + height * SCALE, z];
}

function pushTri(target, a, b, c) {
  target.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
}

function meshFromPositions(THREE, positions, material) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

function addBeam(THREE, parent, material, a, b, radiusA, radiusB = radiusA, segs = 8) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  if (len < 0.04) return null;
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusB, radiusA, len, segs), material);
  mesh.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(dx, dy, dz).normalize(),
  );
  return addMesh(parent, mesh, true);
}

// Keep every surveyed corner on the widest row of panels. Subdivide
// the long edges for the seams, without moving the outline towards 8W.
function eggCourses(ring) {
  const course = [];
  ring.forEach(([e, s], i) => {
    const [x, z] = ring[(i + 1) % ring.length];
    const count = Math.ceil(Math.hypot(x - e, z - s) / 4.2);
    for (let j = 0; j < count; j++) {
      course.push([e + (x - e) * j / count, s + (z - s) * j / count]);
    }
  });
  return course;
}

function eggWorldPoint(site, edge, phi, y0, centreH, scale = 1) {
  const radius = Math.sin(phi) * scale;
  const de = (edge[0] - site.east) * radius;
  const ds = (edge[1] - site.south) * radius;
  // The long axis runs north-east. Fade the pitch towards both
  // poles so that the crown stays over the glass lobby.
  const pitch = (0.8 * de - 0.6 * ds) * Math.sin(EGG_TILT) * radius;
  const h = centreH + 7.7 * Math.cos(phi) * scale + pitch;
  return surveyPointToScene(site.east + de, h, site.south + ds, y0);
}

function shrinkFacet(quad, amount = 0.1) {
  const mid = [
    (quad[0][0] + quad[1][0] + quad[2][0] + quad[3][0]) / 4,
    (quad[0][1] + quad[1][1] + quad[2][1] + quad[3][1]) / 4,
    (quad[0][2] + quad[1][2] + quad[2][2] + quad[3][2]) / 4,
  ];
  return quad.map((p) => [
    p[0] + (mid[0] - p[0]) * amount,
    p[1] + (mid[1] - p[1]) * amount,
    p[2] + (mid[2] - p[2]) * amount,
  ]);
}

function buildGoldenEgg(THREE, site, mats, getGroundY, podiumY) {
  const group = new THREE.Group();
  group.name = 'golden-egg';
  const [x, z] = surveyToScene(site.east, site.south);
  const y = Math.max(podiumY, getGroundY(x, z)) + 0.14;
  const centreH = site.heightM - 9.25;
  const course = eggCourses(site.ring);

  const plazaR = 25 * SCALE;
  const poolR = EGG_POOL_RADIUS_M * SCALE;
  const lawnRing = new THREE.Mesh(new THREE.CylinderGeometry(plazaR + 0.36, plazaR + 0.44, 0.08, 40), mats.lawn);
  lawnRing.position.set(x, y + 0.04, z);
  addMesh(group, lawnRing, false);
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(plazaR, plazaR + 0.4, 0.16, 44), mats.granite);
  plaza.position.set(x, y + 0.1, z);
  addMesh(group, plaza, false);
  const plazaRim = new THREE.Mesh(new THREE.TorusGeometry(plazaR - 0.1, 0.1, 8, 44), mats.copingLite);
  plazaRim.rotation.x = Math.PI / 2;
  plazaRim.position.set(x, y + 0.2, z);
  addMesh(group, plazaRim, false);

  const pool = new THREE.Mesh(new THREE.CylinderGeometry(poolR, poolR + 0.22, 0.12, 44), mats.pool);
  pool.position.set(x, y + 0.2, z);
  addMesh(group, pool, false);
  const poolCoping = new THREE.Mesh(new THREE.TorusGeometry(poolR + 0.12, 0.16, 8, 44), mats.copingLite);
  poolCoping.rotation.x = Math.PI / 2;
  poolCoping.position.set(x, y + 0.28, z);
  addMesh(group, poolCoping, false);

  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(poolR * (0.28 + i * 0.16), 0.035, 6, 36), mats.ripple);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y + 0.28, z);
    addMesh(group, ring, false);
  }

  const podium = new THREE.Mesh(new THREE.CylinderGeometry(8.6 * SCALE, 10.4 * SCALE, 1.55, 28), mats.pier);
  podium.position.set(x, y + 0.95, z);
  addMesh(group, podium);
  const podiumLip = new THREE.Mesh(new THREE.TorusGeometry(8.8 * SCALE, 0.12, 8, 28), mats.copingLite);
  podiumLip.rotation.x = Math.PI / 2;
  podiumLip.position.set(x, y + 1.74, z);
  addMesh(group, podiumLip, false);

  const lobby = new THREE.Mesh(new THREE.CylinderGeometry(5.8 * SCALE, 6.2 * SCALE, 3.4, 22), mats.glass);
  lobby.position.set(x, y + 3.35, z);
  addMesh(group, lobby, false);
  const lobbyRing = new THREE.Mesh(new THREE.TorusGeometry(6.05 * SCALE, 0.08, 8, 22), mats.skySteel);
  lobbyRing.rotation.x = Math.PI / 2;
  lobbyRing.position.set(x, y + 5.05, z);
  addMesh(group, lobbyRing, false);

  const segsU = course.length;
  const segsV = 18;
  const goldPos = [];
  const litePos = [];
  const deepPos = [];
  const underPos = [];
  const innerPos = [];
  const shell = (i, j, scale = 1) => eggWorldPoint(
    site,
    course[i % segsU],
    (j / segsV) * Math.PI,
    y,
    centreH,
    scale,
  );
  for (let i = 0; i < segsU; i++) {
    pushTri(deepPos, shell(i, 0), shell(i + 1, 1), shell(i, 1));
    pushTri(underPos, shell(i, segsV), shell(i, segsV - 1), shell(i + 1, segsV - 1));
    for (let j = 1; j < segsV - 1; j++) {
      const quad = [shell(i, j), shell(i + 1, j), shell(i + 1, j + 1), shell(i, j + 1)];
      const inner = [shell(i, j, 0.965), shell(i + 1, j, 0.965), shell(i + 1, j + 1, 0.965), shell(i, j + 1, 0.965)];
      const facet = shrinkFacet(quad, 0.07);
      const midY = (quad[0][1] + quad[1][1] + quad[2][1] + quad[3][1]) / 4;
      const bucket = midY < y + centreH * SCALE - 1.4
        ? underPos
        : (j < 5 ? deepPos : ((i + j) % 2 === 0 ? litePos : goldPos));
      pushTri(bucket, facet[0], facet[2], facet[1]);
      pushTri(bucket, facet[0], facet[3], facet[2]);
      pushTri(innerPos, inner[0], inner[1], inner[2]);
      pushTri(innerPos, inner[0], inner[2], inner[3]);
    }
  }
  addMesh(group, meshFromPositions(THREE, innerPos, mats.seam));
  addMesh(group, meshFromPositions(THREE, goldPos, mats.gold));
  addMesh(group, meshFromPositions(THREE, litePos, mats.goldLite));
  addMesh(group, meshFromPositions(THREE, deepPos, mats.goldDeep));
  addMesh(group, meshFromPositions(THREE, underPos, mats.goldUnder));

  for (let i = 0; i < segsU; i += 2) {
    for (let j = 2; j < segsV - 2; j += 1) {
      addBeam(THREE, group, mats.rib, shell(i, j, 1.004), shell(i + 1, j + 1, 1.004), 0.016, 0.016, 4);
      addBeam(THREE, group, mats.rib, shell(i + 1, j, 1.004), shell(i, j + 1, 1.004), 0.016, 0.016, 4);
    }
  }

  const equator = [];
  for (let i = 0; i <= segsU; i++) {
    equator.push(shell(i, segsV / 2));
  }
  for (let i = 0; i < segsU; i++) {
    const seam = addBeam(THREE, group, mats.rib, equator[i], equator[i + 1], 0.045, 0.045, 6);
    seam.name = 'egg-equator';
  }

  const crown = shell(0, 0);
  const keel = shell(0, segsV);
  const crownCap = new THREE.Mesh(new THREE.SphereGeometry(1.55, 16, 10), mats.goldLite);
  crownCap.position.set(crown[0], crown[1], crown[2]);
  crownCap.scale.set(1.15, 0.55, 1.15);
  addMesh(group, crownCap, false);
  const keelCap = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), mats.gold);
  keelCap.position.set(keel[0], keel[1], keel[2]);
  keelCap.scale.set(1.1, 0.5, 1.1);
  addMesh(group, keelCap, false);

  const pierCount = 8;
  for (let i = 0; i < pierCount; i++) {
    const edge = course[Math.floor((i + 0.5) * segsU / pierCount)];
    const [tx, topY, tz] = eggWorldPoint(site, edge, Math.PI * 0.73, y, centreH, 0.98);
    const [fx, fz] = surveyToScene(
      site.east + (edge[0] - site.east) * 0.92,
      site.south + (edge[1] - site.south) * 0.92,
    );
    const footY = y + 0.22;
    addBeam(THREE, group, i % 2 ? mats.pier : mats.leg, [fx, footY, fz], [tx, topY, tz], 0.78, 0.52, 12);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.05, 0.28, 12), mats.pierDark);
    collar.position.set(fx, y + 0.28, fz);
    addMesh(group, collar, false);
    const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.22, 10), mats.pierDark);
    capital.position.set(tx, topY + 0.04, tz);
    addMesh(group, capital, false);
  }

  const annex = eggLocal(site.east, site.south, 20, 0, 20);
  const [ax, az] = surveyToScene(annex[0], annex[2]);
  const box = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.4, 3.2), mats.wall);
  box.position.set(ax, y + 2.05, az);
  box.rotation.y = EGG_YAW;
  addMesh(group, box);
  const annexGlass = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 0.08), mats.skyGlass);
  annexGlass.position.set(ax + Math.cos(EGG_YAW) * 1.62, y + 2.15, az - Math.sin(EGG_YAW) * 1.62);
  annexGlass.rotation.y = EGG_YAW;
  addMesh(group, annexGlass, false);
  const annexRoof = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.14, 3.5), mats.copingLite);
  annexRoof.position.set(ax, y + 3.82, az);
  annexRoof.rotation.y = EGG_YAW;
  addMesh(group, annexRoof, false);
  // Keep the annex circulation inside its envelope, clear of the reflection plaza.
  group.userData.groundY = y;
  group.userData.height = (centreH + 10.2) * SCALE;
  return group;
}

// Keep the pool coping clear of the simplified routes across the plaza.
export const EGG_PLAZA = Array.from({ length: 48 }, (_, i) => {
  const a = i * Math.PI / 24;
  return [EGG_EAST + 25.9 * Math.cos(a), EGG_SOUTH + 25.9 * Math.sin(a)];
});

// Keep the annex beside the coping and use its outer eaves for clearance.
export const EGG_ANNEX = [[-4.5, -3.2], [4.5, -3.2], [4.5, 3.2], [-4.5, 3.2]]
  .map(([u, v]) => [EGG_EAST + 4 + 0.8 * u + 0.6 * v, EGG_SOUTH + 28 - 0.6 * u + 0.8 * v]);

export function atriumRoof(ring) {
  // Retract the western end 2.2 m along the surveyed axis to clear
  // the 10W podium. Keep the two eastern corners fixed beside 8W.
  const de = ring[1][0] - ring[0][0];
  const ds = ring[1][1] - ring[0][1];
  const k = 2.2 / Math.hypot(de, ds);
  return ring.map(([e, s], i) => i === 0 || i === 3 ? [e + k * de, s + k * ds] : [e, s]);
}

function buildAtriumLink(THREE, site, mats, getGroundY, podiumY) {
  const group = new THREE.Group();
  group.name = 'atrium-link';
  const ring = atriumRoof(site.ring);
  group.userData.ring = ring;
  const { y } = ringGround(ring, getGroundY, podiumY);
  const canopyY = y + 4.55;
  const canopy = new THREE.Mesh(
    extrudeRing(THREE, ring, [], 0.14, canopyY),
    mats.teal,
  );
  addMesh(group, canopy, false);
  const canopyGlass = new THREE.Mesh(
    extrudeRing(THREE, scaleRing(ring, 0.96), [], 0.06, canopyY + 0.12),
    mats.tealDeep,
  );
  addMesh(group, canopyGlass, false);
  const canopyFrame = new THREE.Mesh(
    extrudeRing(THREE, scaleRing(ring, 0.99), [], 0.05, canopyY - 0.04),
    mats.aluminium,
  );
  addMesh(group, canopyFrame, false);

  const [ce, cs] = ringCentroid(ring);
  const axis = [ring[1][0] - ring[0][0], ring[1][1] - ring[0][1]];
  const axisLen = Math.hypot(axis[0], axis[1]) || 1;
  const ux = axis[0] / axisLen;
  const uz = axis[1] / axisLen;
  const vx = -uz;
  const vz = ux;
  const halfW = 5.4;
  const [x0, z0] = surveyToScene(ce - ux * axisLen * 0.42, cs - uz * axisLen * 0.42);
  const [x1, z1] = surveyToScene(ce + ux * axisLen * 0.42, cs + uz * axisLen * 0.42);
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  const ribCount = 9;
  for (let i = 0; i < ribCount; i++) {
    const t = (i + 0.5) / ribCount;
    const east = ce + (t - 0.5) * axis[0] * 0.84;
    const south = cs + (t - 0.5) * axis[1] * 0.84;
    const [rx, rz] = surveyToScene(east, south);
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(halfW * SCALE, 0.07, 8, 18, Math.PI),
      mats.aluminium,
    );
    rib.position.set(rx, canopyY + 0.02, rz);
    rib.rotation.y = yaw + Math.PI / 2;
    addMesh(group, rib, false);
    for (const side of [-halfW, halfW]) {
      const [px, pz] = surveyToScene(east + vx * side, south + vz * side);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 4.5, 8), mats.aluminium);
      col.position.set(px, y + 2.25, pz);
      addMesh(group, col);
    }
  }
  return group;
}

// Pedestrian boundary from OpenStreetMap way 733045761, in survey
// metres. Keep the two west entrances and eastern stairs unobstructed.
export const GRAND_PLAZA = [
  [578.32, 821.72], [576.49, 817.92], [574.09, 821.61], [570.08, 822.48],
  [568.6, 821.85], [564.09, 818.04], [563.41, 817.11], [564.16, 814.69],
  [556.94, 815.12], [553.67, 816.15], [550.03, 818.99], [547.08, 822.58],
  [546.24, 826.81], [547.25, 831.18], [547.4, 834.42], [547.47, 835.7],
  [547.79, 840.22], [547.91, 841.99], [548.17, 843.07], [548.88, 845.95],
  [557.23, 843.85], [562.19, 847.77], [563.66, 848.93], [566.16, 848.67],
  [567.37, 848.55], [572.6, 847.16], [577.46, 843.75], [578.87, 842.09],
  [580.38, 838.52], [580.68, 834.96], [580.68, 830.33], [579.18, 824.77],
];

function buildGrandPlaza(THREE, mats, podiumY) {
  const group = new THREE.Group();
  group.name = 'grand-plaza';
  group.userData.ring = GRAND_PLAZA;
  addPlazaPad(THREE, group, GRAND_PLAZA, [], podiumY + 0.07,
    mats.granite, 'grand-plaza-paving');
  const y = podiumY + 0.27;
  const [x, z] = surveyToScene(563.2, 832.2);
  const lawn = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.65, 0.1, 36), mats.lawn);
  lawn.position.set(x, y + 0.05, z);
  addMesh(group, lawn, false);
  const hedge = new THREE.Mesh(new THREE.TorusGeometry(2.68, 0.12, 8, 36), mats.hedge);
  hedge.rotation.x = Math.PI / 2;
  hedge.position.set(x, y + 0.12, z);
  addMesh(group, hedge, false);

  // Estimated low stepped seats. Leave gaps across both axes so
  // the connecting walks reach the central garden.
  for (const start of [0.32, 1.95, 3.57, 5.08]) {
    for (let j = 0; j < 3; j++) {
      const height = (j + 1) * 0.18;
      const outer = 4.62 + j * 0.57;
      // Clip the sector to a narrow band and close both cut ends.
      const arc = [];
      for (const [radius, side] of [[outer, 1], [outer - 0.55, -1]]) {
        for (let k = 0; k <= 12; k++) {
          const angle = start + 0.82 * (side > 0 ? k : 12 - k) / 12;
          arc.push([563.2 + Math.sin(angle) * radius / SCALE,
            832.2 + Math.cos(angle) * radius / SCALE]);
        }
      }
      const seat = new THREE.Mesh(extrudeRing(THREE, arc, [], height + 0.04, y - 0.04),
        j === 1 ? mats.granite : mats.wall);
      addMesh(group, seat);
    }
  }
  return group;
}

// The HKSTP venue guide places the outdoor amphitheatre next to 6E.
// Roof perimeter from OpenStreetMap way 733045757, © OpenStreetMap
// contributors (https://www.openstreetmap.org/copyright), in survey metres.
export const AMPHITHEATRE_ROOF = [
  [852.32, 933.82], [845.70, 933.37], [838.26, 933.63], [834.25, 934.40],
  [831.66, 935.65], [829.52, 937.49], [828.07, 939.78], [827.25, 942.63],
  [827.17, 945.80], [827.84, 948.39], [829.25, 950.91], [831.30, 953.02],
  [835.12, 954.64], [838.98, 954.98], [843.42, 954.07], [847.81, 952.65],
  [852.76, 950.51], [856.27, 948.53], [858.40, 946.79], [859.70, 945.25],
  [860.42, 943.39], [860.58, 941.73], [860.42, 939.74], [859.53, 937.61],
  [858.21, 936.13], [855.92, 934.75],
];

function buildWaterfrontAmphitheatre(THREE, mats, podiumY) {
  const group = new THREE.Group();
  group.name = 'waterfront-amphitheatre';
  const ring = AMPHITHEATRE_ROOF;
  const y = podiumY + 0.26;
  const floor = new THREE.Mesh(extrudeRing(THREE, ring, [], 0.32, y - 0.32), mats.granite);
  addMesh(group, floor);

  // The membrane rises over the stage. Heights and truss spacing are
  // estimates from the HKSTP venue photograph. Interpolate inward from
  // each mapped corner so that the curved eave keeps its surveyed plan.
  function surface(e, s) {
    const [x, z] = surveyToScene(e, s);
    const u = e - 844;
    const v = s - 944;
    const rise = 8 - 0.24 * u + 0.005 * u * u + 0.012 * v * v;
    return [x, y + rise * SCALE, z];
  }
  const vertices = [...surface(844, 944)];
  const indices = [];
  const n = ring.length;
  for (let row = 0; row < 8; row++) {
    const t = (row + 1) / 8;
    ring.forEach(([e, s], i) => {
      vertices.push(...surface(844 + t * (e - 844), 944 + t * (s - 944)));
      const a = 1 + row * n + i;
      const b = 1 + row * n + (i + 1) % n;
      if (!row) indices.push(0, a, b);
      else indices.push(a - n, a, b, a - n, b, b - n);
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const fabric = mat(THREE, 0xfff9e9, { roughness: 0.85 });
  fabric.side = THREE.DoubleSide;
  const canopy = new THREE.Mesh(geo, fabric);
  canopy.name = 'amphitheatre-membrane';
  addMesh(group, canopy);

  const truss = (a, b, r) => addBeam(THREE, group, mats.skySteel, a, b, r);
  const low = ([x, h, z]) => [x, h - 0.38, z];
  const edge = ring.map(([e, s]) => surface(e, s));
  edge.forEach((a, i) => {
    const b = edge[(i + 1) % n];
    truss(a, b, 0.065);
    truss(low(a), low(b), 0.055);
    const middle = low(a.map((x, k) => (x + b[k]) / 2));
    truss(a, middle, 0.035);
    truss(middle, b, 0.035);
  });
  // Seams follow the camber. The centre rib is a deeper lattice
  // between the columns, visible from the open end of the stage.
  for (const [a, b] of [[5, 24], [6, 23], [7, 21], [8, 19], [10, 17], [11, 16]]) {
    const [e, s] = ring[a];
    let prev = edge[a];
    for (let j = 1; j <= 12; j++) {
      const t = j / 12;
      const p = surface(e + (ring[b][0] - e) * t, s + (ring[b][1] - s) * t);
      truss(prev, p, a === 7 ? 0.05 : 0.018);
      if (a === 7) {
        truss(low(prev), low(p), 0.055);
        truss(j % 2 ? prev : low(prev), j % 2 ? low(p) : p, 0.038);
      }
      prev = p;
    }
  }
  for (const i of [1, 7, 14, 18, 21, 23]) {
    const [x, h, z] = edge[i];
    const foot = [x + (i === 7 ? 0.86 : -0.25), y, z];
    addBeam(THREE, group, mats.aluminium, foot, [x, h - 0.36, z], 0.15, 0.09);
  }

  // A low west stage faces the fan of rising stone benches.
  const [x, z] = surveyToScene(835, 944);
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(2.72, 2.72, 0.28, 32), mats.copingLite);
  stage.position.set(x, y + 0.14, z);
  addMesh(group, stage);
  for (let row = 0; row < 7; row++) {
    const inner = 10 + row * 1.26;
    const arc = [];
    for (const radius of [inner, inner + 1.26]) {
      for (let j = 0; j <= 20; j++) {
        const angle = -0.54 + 0.9 * (radius === inner ? j : 20 - j) / 20;
        arc.push([835 + radius * Math.cos(angle), 944 + radius * Math.sin(angle)]);
      }
    }
    const height = (row + 1) * 0.23;
    addMesh(group, new THREE.Mesh(extrudeRing(THREE, arc, [], height, y), mats.amphitheatre));
    addMesh(group, new THREE.Mesh(extrudeRing(THREE, arc, [], 0.055, y + height), mats.copingLite));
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

const PHASE1_PLAZA = [
  [758, 1052], [900, 1042], [1046, 1142], [1052, 1286], [978, 1346],
  [858, 1336], [788, 1258], [746, 1166], [740, 1086],
];
const PHASE2_PLAZA = [
  [548, 812], [702, 792], [776, 841], [833, 891], [838, 928],
  [760, 926], [638, 924], [546, 900], [526, 878],
];
const PHASE3_PLAZA = [
  [332, 750], [502, 744], [558, 822], [566, 1026], [498, 1028],
  [398, 970], [332, 922], [320, 822],
];
const WATERFRONT_LAWN = [
  [764, 832], [796, 856], [854, 906], [876, 920], [898, 949],
  [950, 1002], [1006, 1074], [1038, 1138], [1051, 1182], [1060, 1250],
  [1058, 1266], [1050, 1213], [1026, 1140], [1000, 1077], [949, 1006],
  [895, 951], [849, 914], [788, 858],
];
const COURTYARD_LAWNS = [
  [612, 900, 11], [760, 1088, 10], [848, 1168, 9], [930, 1188, 9],
  [500, 860, 10], [448, 930, 9], [700, 1188, 8],
];

// The long banks turn with East Avenue. Offset both sides in metres
// rather than enlarging the lake about its centre across the road.
function lakeEdge(ring, metres) {
  const normals = ring.map(([e, s], i) => {
    const [x, z] = ring[(i + 1) % ring.length];
    const length = Math.hypot(x - e, z - s);
    return [(z - s) / length, (e - x) / length];
  });
  return ring.map(([e, s], i) => {
    const [a, b] = normals.at(i - 1);
    const [c, d] = normals[i];
    const k = metres / (1 + a * c + b * d);
    return [e + k * (a + c), s + k * (b + d)];
  });
}

function occupiesBuilding(east, south, sites, pad = 4) {
  for (const site of sites || []) {
    if (!site.ring || site.kind === 'plaza' || site.kind === 'link' || site.kind === 'egg') continue;
    if (pointInRing(east, south, site.ring) || distToRing(east, south, site.ring) <= pad) return true;
  }
  return false;
}

function inLakeOrPool(east, south, data, pad = 4) {
  if (data.centralLake && (pointInRing(east, south, data.centralLake) || distToRing(east, south, data.centralLake) <= pad)) {
    return true;
  }
  if (Math.hypot(east - EGG_EAST, south - EGG_SOUTH) < EGG_KEEP_OUT_M + 2) return true;
  return false;
}

function addParkTree(THREE, parent, mats, east, south, y, scale = 1.9) {
  const [x, z] = surveyToScene(east, south);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * scale, 0.16 * scale, 1.7 * scale, 6), mats.bark);
  trunk.position.set(x, y + 0.85 * scale, z);
  addMesh(parent, trunk, true);
  const canopy = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.28 * scale, 0),
    scale > 2.05 ? mats.leafDark : mats.leaf,
  );
  canopy.position.set(x, y + 2.15 * scale, z);
  canopy.scale.set(1.12, 0.86, 1.08);
  addMesh(parent, canopy, true);
}

function addPalmTree(THREE, parent, mats, east, south, y, scale = 1.7) {
  const [x, z] = surveyToScene(east, south);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08 * scale, 0.13 * scale, 2.5 * scale, 7),
    mats.palmTrunk,
  );
  trunk.position.set(x, y + 1.25 * scale, z);
  addMesh(parent, trunk, true);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.16 * scale, 0.05 * scale, 1.35 * scale), mats.palmLeaf);
    frond.position.set(
      x + Math.cos(a) * 0.55 * scale,
      y + 2.45 * scale,
      z + Math.sin(a) * 0.55 * scale,
    );
    frond.rotation.y = a;
    frond.rotation.x = 0.55;
    addMesh(parent, frond, false);
  }
}

function addPlanterBed(THREE, parent, mats, east, south, y, w = 3.4, d = 1.5) {
  const [x, z] = surveyToScene(east, south);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(w, 0.28, d), mats.planter);
  bed.position.set(x, y + 0.16, z);
  addMesh(parent, bed, false);
  const soil = new THREE.Mesh(new THREE.BoxGeometry(w - 0.22, 0.08, d - 0.22), mats.hedge);
  soil.position.set(x, y + 0.32, z);
  addMesh(parent, soil, false);
}

function addDropOffCanopy(THREE, parent, mats, east, south, y, yaw = 0.6) {
  const [x, z] = surveyToScene(east, south);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.14, 3.2), mats.canopy);
  slab.position.set(x, y + 2.35, z);
  slab.rotation.y = yaw;
  addMesh(parent, slab, false);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.06, 3.35), mats.silver);
  lip.position.set(x, y + 2.44, z);
  lip.rotation.y = yaw;
  addMesh(parent, lip, false);
  for (const side of [-2.4, 2.4]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.3, 8), mats.aluminium);
    col.position.set(x + Math.cos(yaw) * side, y + 1.15, z - Math.sin(yaw) * side);
    addMesh(parent, col, false);
  }
}

// Covered footways on the existing path layer. Survey metres, west to east.
// Keep the canopy continuous around the bends without duplicating the paving.
const COVERED_WALKS = [
  // West Avenue, OSM 936110788
  [[744.1, 1126.2], [754, 1133.8], [761.3, 1138.7], [773.1, 1146],
    [776.2, 1147.7], [790.1, 1153.8], [813.2, 1163.3], [818.5, 1165.2], [841.4, 1172.5]],
  // East Avenue platform, 1427254805
  [[838.9, 1022.8], [859.3, 1038.3], [866.7, 1043.9]],
  // Promenade approach, 1361076744 and 1446314504
  [[753, 836.3], [771.5, 849.9], [788.9, 862.8]],
];

function addArcadeWalk(THREE, parent, mats, line, y, onRoad) {
  const left = [];
  const right = [];
  const height = 2.46;
  const column = new THREE.CylinderGeometry(0.08, 0.1, height, 8);
  function support(e, s) {
    if (onRoad?.(e, s, 0.32)) return;
    const [x, z] = surveyToScene(e, s);
    const col = new THREE.Mesh(column, mats.aluminium);
    col.position.set(x, y + height / 2, z);
    addMesh(parent, col, false);
  }
  line.forEach(([e, s], i) => {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(i + 1, line.length - 1)];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nx = (b[1] - a[1]) / length;
    const nz = (a[0] - b[0]) / length;
    left.push([e + 2.2 * nx, s + 2.2 * nz]);
    right.push([e - 2.2 * nx, s - 2.2 * nz]);
    const next = line[i + 1] || [e, s];
    const count = Math.max(1, Math.round(Math.hypot(next[0] - e, next[1] - s) / 6));
    for (let k = 0; k < count; k++) {
      const x = e + (next[0] - e) * k / count;
      const z = s + (next[1] - s) * k / count;
      for (const side of [-1.85, 1.85]) support(x + side * nx, z + side * nz);
    }
  });
  const roof = extrudeRing(THREE, [...left, ...right.reverse()], [], 0.1, y + height);
  addMesh(parent, new THREE.Mesh(roof, mats.canopy), false);
}

function buildCampusPlazas(THREE, data, mats, podiumY, onRoad) {
  const group = new THREE.Group();
  group.name = 'science-park-campus-plazas';
  const sites = data.sites || [];
  const y = podiumY + 0.02;
  const blocked = (e, s, pad) => onRoad?.(e, s, pad)
    || occupiesBuilding(e, s, sites, pad) || inLakeOrPool(e, s, data, pad)
    || pointInRing(e, s, GRAND_PLAZA) || distToRing(e, s, GRAND_PLAZA) < pad;

  for (const line of COVERED_WALKS) addArcadeWalk(THREE, group, mats, line, y, onRoad);

  const dropOffs = [
    [746.5, 1050.3, 0.72],
    [824.2, 1179.9, 0.7],
    [427, 970.8, 0.4],
  ];
  for (const [east, south, yaw] of dropOffs) {
    if (!inScienceParkFootprint(east, south, 0)) continue;
    if (blocked(east, south, 6.85)) continue;
    addDropOffCanopy(THREE, group, mats, east, south, y, yaw);
  }

  const planters = [
    [708, 1036], [612, 978], [588, 958],
    [543.9, 840.2], [568, 828], [860, 1136], [888, 1072],
    [808.4, 1144.3], [492, 848], [458.3, 905.5], [418, 962],
    [640, 888], [760, 890], [820, 1048], [898.8, 1190.4],
  ];
  for (const [east, south] of planters) {
    if (!inScienceParkFootprint(east, south, 0)) continue;
    if (blocked(east, south, 3.6)) continue;
    addPlanterBed(THREE, group, mats, east, south, y, 3.2, 1.4);
  }

  const palms = [
    [702, 1042, 1.65], [616, 986, 1.68],
    [586, 964, 1.6], [537.5, 842.4, 1.7], [562, 811, 1.62],
    [852, 1142, 1.74], [892, 1064, 1.66], [814.6, 1145.5, 1.7],
    [486, 838, 1.68], [449.5, 896.9, 1.64], [412, 954, 1.72],
    [648, 876, 1.58], [766.8, 877.8, 1.6], [836, 1036, 1.66],
    [914.1, 1205.9, 1.7], [980, 1168, 1.62], [1004, 1248, 1.68],
  ];
  for (const [east, south, scale] of palms) {
    if (!inScienceParkFootprint(east, south, 0)) continue;
    if (blocked(east, south, 4)) continue;
    addPalmTree(THREE, group, mats, east, south, y, scale);
  }
  return group;
}

function addHedgeRun(THREE, parent, mats, a, b, y) {
  const [x0, z0] = surveyToScene(a[0], a[1]);
  const [x1, z1] = surveyToScene(b[0], b[1]);
  const len = Math.hypot(x1 - x0, z1 - z0);
  if (len < 1.2) return;
  const hedge = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, len), mats.hedge);
  hedge.position.set((x0 + x1) / 2, y + 0.28, (z0 + z1) / 2);
  hedge.rotation.y = Math.atan2(x1 - x0, z1 - z0);
  addMesh(parent, hedge, false);
}

function addPlazaPad(THREE, group, ring, holes, y, material, name) {
  const pad = new THREE.Mesh(extrudeRing(THREE, ring, holes, 0.07, y), material);
  pad.name = name;
  addMesh(group, pad, false);
  return pad;
}

function buildParkGround(THREE, data, mats, podiumY) {
  const group = new THREE.Group();
  group.name = 'science-park-ground';

  const podium = new THREE.Mesh(
    extrudeRing(THREE, SCIENCE_PARK_FOOTPRINT, [], 0.32, podiumY - 0.36),
    mats.lawn,
  );
  podium.name = 'science-park-podium';
  addMesh(group, podium, false);

  // Keep plaza slabs slightly below Science Park road decks so roads ride cleanly on top.
  const plazaY = podiumY - 0.03;
  // The lake sits above these slabs and extends beyond the phase boundary.
  addPlazaPad(THREE, group, PHASE1_PLAZA, [], plazaY, mats.granite, 'phase1-granite-plaza');
  addPlazaPad(THREE, group, PHASE2_PLAZA, [], plazaY, mats.granite, 'phase2-granite-plaza');
  addPlazaPad(THREE, group, PHASE3_PLAZA, [], plazaY, mats.granite, 'phase3-granite-plaza');

  group.add(waterMesh(THREE, WATERFRONT_LAWN, podiumY + 0.24, mats.lawn, 'waterfront-park-lawn'));


  for (const [east, south, radius] of COURTYARD_LAWNS) {
    if (Math.hypot(east - EGG_EAST, south - EGG_SOUTH) < EGG_KEEP_OUT_M) continue;
    const [x, z] = surveyToScene(east, south);
    const lawn = new THREE.Mesh(new THREE.CylinderGeometry(radius * SCALE, radius * SCALE, 0.05, 18), mats.lawn);
    lawn.position.set(x, podiumY + 0.18, z);
    addMesh(group, lawn, false);
    const hedge = new THREE.Mesh(new THREE.TorusGeometry(radius * SCALE + 0.12, 0.1, 6, 18), mats.hedge);
    hedge.rotation.x = Math.PI / 2;
    hedge.position.set(x, podiumY + 0.28, z);
    addMesh(group, hedge, false);
  }

  // Chong San Road and the Fo Yin connector are built by campus-roads.
  // The podium outline doubles back across the offices here.
  return group;
}

function buildLandscape(THREE, data, mats, podiumY, onRoad) {
  const group = new THREE.Group();
  group.name = 'science-park-landscape';
  const sites = data.sites || [];
  const y = podiumY + 0.24;

  const blocked = (e, s, pad) => onRoad?.(e, s, pad) || inLakeOrPool(e, s, data, pad)
    || pointInRing(e, s, GRAND_PLAZA) || distToRing(e, s, GRAND_PLAZA) < pad || occupiesBuilding(e, s, sites, pad)
    || pointInRing(e, s, AMPHITHEATRE_ROOF) || distToRing(e, s, AMPHITHEATRE_ROOF) <= pad + 1.5;
  function tree(e, s, scale) {
    if (blocked(e, s, 2) || !pointInRing(e, s, SCIENCE_PARK_FOOTPRINT)) return;
    addParkTree(THREE, group, mats, e, s, y, scale);
  }

  const hedgeLoops = [PHASE1_PLAZA, PHASE2_PLAZA, PHASE3_PLAZA, WATERFRONT_LAWN];
  for (const ring of hedgeLoops) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      if (Math.hypot(a[0] - EGG_EAST, a[1] - EGG_SOUTH) < EGG_KEEP_OUT_M + 6) continue;
      // Fit runs between doorways and road edges. A 1.6 m test disc
      // covers the entire half-metre-wide margin on a two-metre step.
      const count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
      const at = (k) => [a[0] + (b[0] - a[0]) * k / count, a[1] + (b[1] - a[1]) * k / count];
      let start = null;
      for (let k = 0; k < count; k++) {
        if (blocked(...at(k + 0.5), 1.6)) {
          if (start) addHedgeRun(THREE, group, mats, start, at(k), y);
          start = null;
        } else if (!start) start = at(k);
      }
      if (start) addHedgeRun(THREE, group, mats, start, b, y);
    }
  }

  const promenade = WATERFRONT_SHORE;
  for (let i = 0; i < promenade.length - 1; i++) {
    const a = promenade[i];
    const b = promenade[i + 1];
    const steps = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 16));
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const east = a[0] + (b[0] - a[0]) * t - 10;
      const south = a[1] + (b[1] - a[1]) * t;
      if (!inScienceParkFootprint(east, south, 0)) continue;
      if (occupiesBuilding(east, south, sites, 5) || inLakeOrPool(east, south, data, 6)) continue;
      tree(east, south, 1.85 + (k % 3) * 0.14);
    }
  }

  if (data.centralLake) {
    const lakeTrees = lakeEdge(data.centralLake, 5);
    for (let i = 0; i < lakeTrees.length; i++) {
      const [east, south] = lakeTrees[i];
      if (occupiesBuilding(east, south, sites, 4) || inLakeOrPool(east, south, data, 3)) continue;
      tree(east, south, 1.92);
      const next = lakeTrees[(i + 1) % lakeTrees.length];
      tree((east + next[0]) / 2, (south + next[1]) / 2, 1.78);
    }
  }

  const avenues = [
    [[560, 860], [560, 1000]],
    [[640, 820], [780, 860]],
    [[800, 1080], [800, 1260]],
    [[900, 1080], [980, 1220]],
    [[430, 800], [430, 980]],
    [[500, 1000], [560, 1040]],
  ];
  for (const [a, b] of avenues) {
    const steps = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 18));
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      for (const side of [-8, 8]) {
        const east = a[0] + (b[0] - a[0]) * t + side;
        const south = a[1] + (b[1] - a[1]) * t;
        if (!inScienceParkFootprint(east, south, 0)) continue;
        if (occupiesBuilding(east, south, sites, 5) || inLakeOrPool(east, south, data, 5)) continue;
        tree(east, south, 1.82);
      }
    }
  }

  for (const [east, south] of [[839, 900], [850, 917], [883, 937]]) {
    tree(east, south, 1.88);
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const east = EGG_EAST + Math.cos(a) * 30;
    const south = EGG_SOUTH + Math.sin(a) * 30;
    if (occupiesBuilding(east, south, sites, 4) || inLakeOrPool(east, south, data, 2)) continue;
    tree(east, south, 1.7);
  }
  return group;
}

const WATERFRONT_SHORE = [
  [728, 798], [796, 849], [856, 900], [880, 915], [900, 944],
  [956, 999], [1010, 1069], [1042, 1133], [1055, 1178], [1066, 1254],
];

function buildWaterfront(THREE, mats, podiumY) {
  const group = new THREE.Group();
  group.name = 'pak-shek-kok-waterfront';
  const shore = WATERFRONT_SHORE;

  // Coastline and cycle-track modules already draw the seawall, promenade, and harbour.
  // Keep the granite path just inside the podium. WATERFRONT_LAWN supplies the planting strip.
  for (let i = 0; i < shore.length - 1; i++) {
    const inland0 = [shore[i][0] - 4, shore[i][1]];
    const inland1 = [shore[i + 1][0] - 4, shore[i + 1][1]];
    const [x0, z0] = surveyToScene(inland0[0], inland0[1]);
    const [x1, z1] = surveyToScene(inland1[0], inland1[1]);
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.4) continue;
    const yaw = Math.atan2(x1 - x0, z1 - z0);
    // Meet the grade of the connecting 6E walk, with just enough
    // separation at the join to keep the footpath material on top.
    const apron = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.54, len + 0.2), mats.granite);
    apron.position.set((x0 + x1) / 2, podiumY + 0.21, (z0 + z1) / 2);
    apron.rotation.y = yaw;
    addMesh(group, apron, false);
  }

  // Close the northern podium return at the actual footprint boundary rather
  // than extending the waterfront apron across the harbour or planting strips.
  const northSouth = 650;
  let eastEnd = null;
  for (let east = shore[0][0]; east >= 0; east -= 1) {
    if (inScienceParkFootprint(east, northSouth + 0.5, 0)) {
      eastEnd = east;
      break;
    }
  }
  if (eastEnd !== null) {
    let westEnd = eastEnd;
    while (westEnd > 0 && inScienceParkFootprint(westEnd - 1, northSouth + 0.5, 0)) {
      westEnd -= 1;
    }
    const [x0, z0] = surveyToScene(westEnd, northSouth);
    const [x1, z1] = surveyToScene(eastEnd, northSouth);
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len > 0.4) {
      const yaw = Math.atan2(x1 - x0, z1 - z0);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.72, 3.2, len + 0.12), mats.seawall);
      wall.name = 'pak-shek-kok-north-seawall';
      wall.position.set((x0 + x1) / 2, podiumY - 1.44, (z0 + z1) / 2);
      wall.rotation.y = yaw;
      addMesh(group, wall, false);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.12, len + 0.2), mats.copingLite);
      cap.name = 'pak-shek-kok-north-coping';
      cap.position.set((x0 + x1) / 2, podiumY + 0.21, (z0 + z1) / 2);
      cap.rotation.y = yaw;
      addMesh(group, cap, false);
    }
  }
  return group;
}

function addBoardwalk(THREE, group, mats, a, b, lakeY, width = 3.4) {
  const [x0, z0] = surveyToScene(a[0], a[1]);
  const [x1, z1] = surveyToScene(b[0], b[1]);
  const len = Math.hypot(x1 - x0, z1 - z0);
  if (len < 0.6) return;
  // Reject any span whose swept deck or end piers enter the Golden Egg plaza.
  // Checking the nearest point also catches long chords with distant midpoints.
  const [eggX, eggZ] = surveyToScene(EGG_EAST, EGG_SOUTH);
  const dx = x1 - x0;
  const dz = z1 - z0;
  const nearest = Math.max(0, Math.min(1,
    ((eggX - x0) * dx + (eggZ - z0) * dz) / (len * len),
  ));
  const clearance = Math.max(EGG_POOL_RADIUS_M, 26.8) * SCALE + width / 2 + 0.65;
  if (Math.hypot(x0 + nearest * dx - eggX, z0 + nearest * dz - eggZ) < clearance) return;
  const yaw = Math.atan2(dx, dz);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, len), mats.wood);
  deck.position.set((x0 + x1) / 2, lakeY + 0.28, (z0 + z1) / 2);
  deck.rotation.y = yaw;
  addMesh(group, deck, false);
  const stone = new THREE.Mesh(new THREE.BoxGeometry(width - 0.45, 0.08, len + 0.25), mats.copingLite);
  stone.position.set((x0 + x1) / 2, lakeY + 0.18, (z0 + z1) / 2);
  stone.rotation.y = yaw;
  addMesh(group, stone, false);
  const pierBottom = lakeY - 2.4;
  const pierTop = lakeY + 0.19;
  const bays = Math.max(1, Math.ceil(len / 9));
  for (let i = 0; i <= bays; i++) {
    const t = i / bays;
    const px = x0 + dx * t;
    const pz = z0 + dz * t;
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.54, pierTop - pierBottom, 0.62),
      mats.pierDark,
    );
    pier.position.set(px, (pierTop + pierBottom) / 2, pz);
    pier.rotation.y = yaw;
    addMesh(group, pier, false);
  }
  const postCount = Math.max(1, Math.ceil(len / 2.4));
  for (const side of [-(width * 0.44), width * 0.44]) {
    const ox = Math.cos(yaw) * side;
    const oz = -Math.sin(yaw) * side;
    for (const height of [0.62, 0.91]) {
      const profile = height > 0.8 ? 0.045 : 0.025;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(profile, profile, len), mats.boardwalkRail);
      rail.position.set((x0 + x1) / 2 + ox, lakeY + height, (z0 + z1) / 2 + oz);
      rail.rotation.y = yaw;
      addMesh(group, rail, false);
    }
    const posts = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.042, 0.58, 0.042), mats.boardwalkRail, postCount + 1,
    );
    const matrix = new THREE.Matrix4();
    for (let i = 0; i <= postCount; i++) {
      const t = i / postCount;
      matrix.makeRotationY(yaw);
      matrix.setPosition(x0 + dx * t + ox, lakeY + 0.63, z0 + dz * t + oz);
      posts.setMatrixAt(i, matrix);
    }
    posts.instanceMatrix.needsUpdate = true;
    group.add(posts);
  }
}

function buildLakes(THREE, data, mats, podiumY) {
  const group = new THREE.Group();
  group.name = 'science-park-lakes';
  const lakeY = podiumY + 0.26;
  if (data.centralLake) {
    const shoreRing = lakeEdge(data.centralLake, 3);
    const copingOuter = lakeEdge(data.centralLake, 2.2);
    group.add(waterMesh(THREE, shoreRing, lakeY - 0.02, mats.lawn, 'central-lake-shore'));
    const coping = new THREE.Mesh(
      extrudeRing(THREE, copingOuter, [data.centralLake], .2, lakeY - .12),
      mats.copingLite,
    );
    coping.name = 'central-lake-coping';
    addMesh(group, coping, false);
    const copingLip = new THREE.Mesh(
      extrudeRing(THREE, lakeEdge(data.centralLake, .45), [data.centralLake], .2, lakeY - .075),
      mats.granite,
    );
    addMesh(group, copingLip, false);
    group.add(waterMesh(THREE, data.centralLake, lakeY + 0.02, mats.lake, 'central-lake'));

    // HKSTP park map and Lands Department aerial. One crossing runs
    // from The Square towards East Avenue, between 8W and 10W.
    // The path layer draws the centre strip at podium + .48. Fit
    // the planks just beneath it along walk nodes 636, 843, 844, 860.
    addBoardwalk(THREE, group, mats, [720.2, 906], [718.4, 951.5], podiumY + .115, 2.6);
    const jets = [[647, 869], [669, 885], [695, 915], [741, 942], [773, 968]];
    for (const [east, south] of jets) {
      const [fx, fz] = surveyToScene(east, south);
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 1.7, 8), mats.fountain);
      jet.position.set(fx, lakeY + 0.95, fz);
      addMesh(group, jet, false);
      const spray = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), mats.fountain);
      spray.position.set(fx, lakeY + 1.85, fz);
      addMesh(group, spray, false);
      for (let r = 1; r <= 3; r++) {
        const ripple = new THREE.Mesh(new THREE.TorusGeometry(0.55 * r, 0.03, 6, 20), mats.ripple);
        ripple.rotation.x = Math.PI / 2;
        ripple.position.set(fx, lakeY + 0.08, fz);
        addMesh(group, ripple, false);
      }
    }
  }
  return group;
}

function addGlassSkybridge(THREE, group, mats, a, b, y, span = 0.78) {
  const [x0, z0] = surveyToScene(a[0], a[1]);
  const [x1, z1] = surveyToScene(b[0], b[1]);
  const len = Math.hypot(x1 - x0, z1 - z0) * span;
  if (len < 2.2) return;
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  const mx = (x0 + x1) / 2;
  const mz = (z0 + z1) / 2;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.2, len), mats.skySteel);
  deck.position.set(mx, y, mz);
  deck.rotation.y = yaw;
  addMesh(group, deck, false);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.07, len - 0.2), mats.skyGlass);
  floor.position.set(mx, y + 0.12, mz);
  floor.rotation.y = yaw;
  addMesh(group, floor, false);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, len), mats.skySteel);
  roof.position.set(mx, y + 1.28, mz);
  roof.rotation.y = yaw;
  addMesh(group, roof, false);
  for (const side of [-1.48, 1.48]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.22, len - 0.15), mats.skyGlass);
    wall.position.set(mx + Math.cos(yaw) * side, y + 0.72, mz - Math.sin(yaw) * side);
    wall.rotation.y = yaw;
    addMesh(group, wall, false);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, len), mats.skySteel);
    rail.position.set(mx + Math.cos(yaw) * side, y + 1.28, mz - Math.sin(yaw) * side);
    rail.rotation.y = yaw;
    addMesh(group, rail, false);
  }
  const posts = Math.max(2, Math.round(len / 4.2));
  for (let i = 0; i <= posts; i++) {
    const t = i / posts - 0.5;
    const px = mx + Math.sin(yaw) * t * len;
    const pz = mz + Math.cos(yaw) * t * len;
    for (const side of [-1.48, 1.48]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.32, 0.1), mats.skySteel);
      post.position.set(px + Math.cos(yaw) * side, y + 0.72, pz - Math.sin(yaw) * side);
      addMesh(group, post, false);
    }
  }
}

function buildSkybridges(THREE, sites, mats, podiumY) {
  const group = new THREE.Group();
  group.name = 'science-park-skybridges';
  const byId = new Map(sites.map((site) => [site.id, site]));
  const pairs = [
    ['tech-1e', 'tech-1w'],
    ['tech-9w', 'tech-11w'],
    ['tech-2e', 'tech-3e'],
    ['tech-5e', 'tech-6e'],
    ['tech-5w', 'tech-1w'],
    ['tech-15w', 'tech-18w'],
    ['tech-12w', 'tech-16w'],
    ['tech-8w', 'tech-10w'],
    ['tech-8w', 'tech-5w'],
    ['tech-10w', 'tech-18w'],
    ['tech-12e', 'tech-6e'],
    ['tech-16e', 'tech-12e'],
  ];
  for (const [aId, bId] of pairs) {
    const a = byId.get(aId);
    const b = byId.get(bId);
    if (!a || !b) continue;
    const dist = Math.hypot(a.east - b.east, a.south - b.south);
    if (dist > 96) continue;
    const crossesEgg = [0.2, 0.35, 0.5, 0.65, 0.8].some((t) => {
      const east = a.east + (b.east - a.east) * t;
      const south = a.south + (b.south - a.south) * t;
      return Math.hypot(east - EGG_EAST, south - EGG_SOUTH) < 30;
    });
    if (crossesEgg) continue;
    const y = podiumY + Math.min(a.heightM, b.heightM) * SCALE * 0.42;
    addGlassSkybridge(THREE, group, mats, [a.east, a.south], [b.east, b.south], y, 0.74);
  }

  const plazaLinks = [
    [[628, 936], [652, 948], podiumY + 9.6],
    [[724, 992], [758, 980], podiumY + 9.8],
    [[756, 1016], [804, 1042], podiumY + 10.1],
    [[608, 986], [646, 1012], podiumY + 9.0],
  ];
  for (const [a, b, y] of plazaLinks) {
    addGlassSkybridge(THREE, group, mats, a, b, y, 1);
  }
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
  labelAt('golden-egg', 'Golden Egg · Charles K. Kao Auditorium', 686, 966, 28, { band: 'mid', priority: 7 }),
  labelAt('grand-plaza', 'Grand Plaza', 563.2, 832.2, 8, { band: 'far', priority: 12 }),
];

// HKSTP's public building numbers (https://www.hkstp.org/en/visit/park-map).
// Keep the directory names of the two energy towers. Podiums, plant
// rooms and shared links do not get duplicate tower labels.
const roofAnchors = {
  // The survey centres of four concave buildings fall in open courts.
  '5e': [981, 1117], '6e': [926, 1010], '12w': [531, 880], '16w': [494, 791],
  '18w': [534, 947], // Move in from the narrow edge of the L.
};

function parkLabel(site, mass) {
  const [east, south] = roofAnchors[site.kind] || [site.east, site.south];
  const [x, z] = surveyToScene(east, south);
  const code = site.kind.toUpperCase();
  const name = { innocell: 'InnoCell', energy1: 'Energy Tower 1', energy2: 'Energy Tower 2' }[site.kind];
  return {
    id: site.id, text: name || 'Building ' + code, park: true,
    pos: [x, mass.userData.groundY + mass.userData.height + 1, z],
    band: 'near', priority: site.kind.startsWith('energy') ? 24 : 16,
  };
}

async function loadExteriors(helpers) {
  if (helpers.scienceParkData) return helpers.scienceParkData;
  const response = await fetch(DATA_URL);
  if (!response.ok) throw new Error('Could not load Science Park exteriors');
  return response.json();
}

/**
 * Build the Hong Kong Science Park hero group.
 * @param {typeof import('three')} THREE
 * @param {{ getGroundY?: Function, campusData?: object, sampler?: object, onRoad?: Function, scienceParkData?: object }} helpers
 */
export async function createScienceParkLandmarks(THREE, helpers = {}) {
  const packet = await loadExteriors(helpers);
  const service = [];
  for (const [id, index] of [
    ['tech-pump', 377], ['tech-service-west', 342], ['tech-service-east', 351],
  ]) {
    const b = helpers.campusData?.buildings?.[index];
    if (b) service.push({ id, ring: b.r, heightM: b.h, kind: 'service' });
  }
  const data = { ...packet, sites: [...(packet.sites || []), ...service] };
  const getGroundY = groundSampler(helpers);
  const mats = makePalette(THREE);
  const podiumY = podiumHeight(getGroundY);
  const root = new THREE.Group();
  root.name = 'hkstp-science-park';

  root.add(buildParkGround(THREE, data, mats, podiumY));
  root.add(buildWaterfront(THREE, mats, podiumY));
  root.add(buildLakes(THREE, data, mats, podiumY));
  root.add(buildLandscape(THREE, data, mats, podiumY, helpers.onRoad));
  root.add(buildCampusPlazas(THREE, data, mats, podiumY, helpers.onRoad));
  root.add(buildWaterfrontAmphitheatre(THREE, mats, podiumY));

  let buildingCount = 0;
  const builtSites = [];
  const roofLabels = [];
  for (const site of data.sites || []) {
    if (site.kind === 'service') {
      root.add(buildServiceHall(THREE, site, mats, getGroundY, podiumY));
      buildingCount++;
      continue;
    }
    if (site.kind === 'egg') continue;
    if (site.kind === 'link') {
      root.add(buildAtriumLink(THREE, site, mats, getGroundY, podiumY));
      continue;
    }
    if (site.kind === 'plaza') {
      root.add(buildGrandPlaza(THREE, mats, podiumY));
      continue;
    }
    const mass = buildSurveyedMass(THREE, site, mats, getGroundY, podiumY);
    root.add(mass);
    builtSites.push({ ...site, ring: mass.userData.ring || site.ring });
    if (!site.podium) {
      roofLabels.push(parkLabel(site, mass));
      buildingCount += 1;
    }
  }

  root.add(buildSkybridges(THREE, builtSites, mats, podiumY));

  const eggSite = (data.sites || []).find((site) => site.kind === 'egg');
  if (eggSite) {
    root.add(buildGoldenEgg(THREE, eggSite, mats, getGroundY, podiumY));
    buildingCount += 1;
  }

  const labels = SCIENCE_PARK_LABELS.map((label) => {
    const [x, , z] = label.pos;
    return { ...label, pos: [x, getGroundY(x, z) + label.heightM * SCALE, z] };
  });

  root.userData.labels = [...labels, ...roofLabels];
  root.userData.exclusions = SCIENCE_PARK_EXCLUSIONS;
  root.userData.getGroundY = getGroundY;
  root.userData.buildingCount = buildingCount;
  root.userData.podiumY = podiumY;
  return root;
}

export const createSciencePark = createScienceParkLandmarks;
