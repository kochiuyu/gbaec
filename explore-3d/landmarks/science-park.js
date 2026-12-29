/**
 * Surveyed Hong Kong Science Park (HKSTP) module for the CUHK explore-3d map.
 * Geometry is ported from harbour-dispatch TechTour sites (dist/campuses.js):
 * Lands Department footprints, podium bases, heights and facade styles.
 * Exterior language follows Wikimedia Commons photos of the Golden Egg,
 * Phase 1–3 silver-white aluminium and sky-blue glass towers, Green 18,
 * Central Lake, and the Tolo Harbour waterfront, plus Prof. Ko's
 * LAE Science-Park.png aerial. Further detail from Lands Department
 * orthophotos and HKSTP's official map and photo galleries:
 *   https://www.hkstp.org/en/visit/park-map
 *   https://www.hkstp.org/en/visit
 *   https://www.hkstp.org/en/park-life
 *   https://www.hkstp.org/en/park-life/pet-friendly-environment
 *   https://www.hkstp.org/en/rental/hkstp-mice-venues
 *   https://www.hkstp.org/en/rental/space/accomodation/innocell
 *
 * Scene transform matches Rev 91 / campus.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 * Vertical scale is the same 0.55.
 */

import { LOWER_CAMPUS_EXCLUSIONS } from './lower-campus.js';
import { writeFacadeBox } from './survey-building.js';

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
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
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
    ctx.fillStyle = r % 3 ? '#3e5664' : '#577482';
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
  drawCurtainWall(ctx, size, '#446876', '#406372', '#b9c3c9', '#99a4ab');
  ctx.fillStyle = 'rgba(244, 247, 248, 0.92)';
  for (let i = 0; i < 16; i++) {
    ctx.fillRect(i * (size / 16) + 2, 0, 3.2, size);
  }
}

// Paired residential bays, light spandrels and dark side louvres, as
// seen on HKSTP's InnoCell accommodation page.
function drawInnoCell(ctx, size) {
  const w = size / 4;
  const h = size / 4;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const x = i * w, y = j * h;
      ctx.fillStyle = '#414d58';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = (i + j) % 3 ? '#a5b9bf' : '#728e9e';
      ctx.fillRect(x + 4, y + 3, w * 0.78, h * 0.63);
      ctx.fillStyle = '#e8e0d6';
      ctx.fillRect(x + 4, y + h * 0.7, w * 0.78, h * 0.28);
      ctx.fillStyle = '#768186';
      for (let k = 0; k < 8; k++) ctx.fillRect(x + w * 0.85, y + k * h / 8, w * 0.14, h * 0.04);
    }
  }
}

function drawPanelGrid(ctx, size) {
  const pitch = size / 4;
  ctx.fillStyle = '#cad3d8';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      ctx.fillStyle = (i + j * 2) % 5 ? '#465c72' : '#50697e';
      ctx.fillRect(i * pitch + 1, j * pitch + 1, pitch - 2, pitch - 2);
      ctx.fillStyle = '#778da3';
      ctx.fillRect(i * pitch + 2, (j + 0.5) * pitch, pitch - 4, 1);
    }
  }
}

function drawFan(ctx, size) {
  const r = size / 2;
  ctx.fillStyle = '#b6c0c2';
  ctx.fillRect(0, 0, size, size);
  ctx.translate(r, r);
  for (const [scale, color] of [[0.94, '#e3e8e8'], [0.81, '#2d3742'], [0.18, '#afbabe']]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#657482';
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(r * 0.19, 0, r * 0.52, r * 0.18);
  }
}

// Interlocking bands of warm and cool paving in the Grand Plaza photo.
function drawPlaza(ctx, size) {
  ctx.fillStyle = '#dedbd1';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#9caeb6';
  ctx.lineWidth = size * 0.14;
  ctx.beginPath();
  ctx.moveTo(0, 0.48 * size);
  ctx.bezierCurveTo(0.25 * size, 0.2 * size, 0.62 * size, 0.92 * size, size, 0.44 * size);
  ctx.moveTo(0.15 * size, size);
  ctx.bezierCurveTo(0.45 * size, 0.16 * size, 0.82 * size, 0.84 * size, 0.66 * size, 0);
  ctx.stroke();
  ctx.fillStyle = 'rgba(90, 85, 77, 0.13)';
  for (let i = 0; i < size; i += 8) {
    ctx.fillRect(i, 0, 1, size);
    ctx.fillRect(0, i, size, 1);
  }
}

function drawGranite(ctx, size) {
  ctx.fillStyle = '#b9b8b3';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1100; i++) {
    const x = (i * 47) % size;
    const y = (i * 89) % size;
    const shade = 188 + ((i * 13) % 36);
    ctx.fillStyle = `rgba(${shade}, ${shade + 1}, ${shade - 2}, 0.22)`;
    ctx.fillRect(x, y, 3 + (i % 3), 2);
  }
  ctx.strokeStyle = 'rgba(98, 109, 109, 0.58)';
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
  ctx.fillStyle = '#81a762';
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
  grad.addColorStop(0, '#e9bb79');
  grad.addColorStop(0.35, '#f5da9c');
  grad.addColorStop(0.62, '#fff8e3');
  grad.addColorStop(1, '#ce9548');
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
}

function makePalette(THREE) {
  const navy = makeCanvasTexture(THREE, (ctx, size) => {
    drawCurtainWall(ctx, size, '#264557', '#355f72', '#657984', '#c8d5db');
  });
  const jade = makeCanvasTexture(THREE, (ctx, size) => {
    drawCurtainWall(ctx, size, '#276069', '#368482', '#9ebcb6', '#dcecea');
  });
  const lattice = makeCanvasTexture(THREE, (ctx, size) => {
    drawCurtainWall(ctx, size, '#29465d', '#436886', '#97aab3', '#d9e0e2');
    ctx.strokeStyle = 'rgba(244, 247, 248, 0.6)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(i * (size / 8), 0);
      ctx.lineTo(i * (size / 8), size);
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
      ctx.fillStyle = '#384657';
      ctx.fillRect(8, r * rh + 12, size - 16, rh - 22);
    }
  });
  const goldTex = makeCanvasTexture(THREE, drawBrushedGold, 512);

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
  graniteTex.repeat.set(1 / (11 * SCALE), 1 / (11 * SCALE));
  const lawnTex = makeCanvasTexture(THREE, drawLawn, 512);
  lawnTex.repeat.set(1 / (8 * SCALE), 1 / (8 * SCALE));
  const gridTex = makeCanvasTexture(THREE, drawPanelGrid, 128);
  return {
    box: new THREE.BoxGeometry(),
    trunk: new THREE.CylinderGeometry(0.071, 0.108, 1.82, 6, 1, true),
    crown: new THREE.IcosahedronGeometry(1, 0),
    mosaic: mat(THREE, 0xffffff, { extra: { map: makeCanvasTexture(THREE, drawPlaza, 256) } }),
    blue: mat(THREE, 0x2457a7),
    yellow: mat(THREE, 0xffcc26),
    coral: mat(THREE, 0xd0443e, { extra: { side: THREE.DoubleSide } }),
    sail: mat(THREE, 0xfff7ea, { extra: { side: THREE.DoubleSide } }),
    leafLight: mat(THREE, 0x76964c, { roughness: 0.86 }),
    panels: mat(THREE, 0xc6d2e0, { extra: { map: gridTex } }),
    roofLight: mat(THREE, 0xffffff, { extra: { map: gridTex, emissive: 0x63a5ba } }),
    fan: mat(THREE, 0xffffff, { extra: { map: makeCanvasTexture(THREE, drawFan, 128) } }),
    innoCell: mat(THREE, 0xffffff, { extra: { map: makeCanvasTexture(THREE, drawInnoCell, 256) } }),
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
    shadeGlass: mat(THREE, 0x325568, { roughness: 0.14, metalness: 0.28 }),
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
    roof: mat(THREE, 0x959d9f, { roughness: 0.42, metalness: 0.34 }),
    parapet: mat(THREE, 0xe8eef1, { roughness: 0.48, metalness: 0.24 }),
    canopy: mat(THREE, 0xf8fafb, { roughness: 0.24, metalness: 0.46, extra: { envMapIntensity: 1.18 } }),
    skyGarden: mat(THREE, 0x5a9a48, { roughness: 0.88, metalness: 0.02 }),
    planter: mat(THREE, 0xd8d2c6, { roughness: 0.72, metalness: 0.06 }),
    palmTrunk: mat(THREE, 0x8a6a42, { roughness: 0.86 }),
    palmLeaf: mat(THREE, 0x3f7a38, { roughness: 0.82, extra: { side: THREE.DoubleSide } }),
    boardwalkRail: mat(THREE, 0x51483e, { roughness: 0.46, metalness: 0.58 }),
    gold: goldFacet(0xffce87, 0.36, 0.21),
    goldLite: goldFacet(0xffd99a, 0.39, 0.16),
    goldDeep: goldFacet(0xffdc9e, 0.35, 0.19),
    goldUnder: goldFacet(0xd7ad6c, 0.4, 0.28),
    seam: mat(THREE, 0x855c2f, { roughness: 0.42, metalness: 0.38, extra: { side: THREE.DoubleSide } }),
    rib: mat(THREE, 0x734115, { roughness: 0.38, metalness: 0.46 }),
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
    // The deck is higher than the water. A negative polygon offset
    // lifted the lake through it when viewed at a grazing angle.
    lake: new THREE.MeshStandardMaterial({
      color: 0x2f8496,
      roughness: 0.07,
      metalness: 0.34,
      emissive: 0x123844,
      emissiveIntensity: 0.08,
      envMapIntensity: 1.15,
    }),
    seawall: mat(THREE, 0xcfc6b6, { roughness: 0.82 }),
    lawn: new THREE.MeshStandardMaterial({
      map: lawnTex,
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.02,
    }),
    granite: new THREE.MeshStandardMaterial({
      map: graniteTex,
      color: 0xeef0ec,
      roughness: 0.74,
      metalness: 0.06,
    }),
    hedge: mat(THREE, 0x3b6836, { roughness: 0.92 }),
    bark: mat(THREE, 0x6a4e32, { roughness: 0.88 }),
    leaf: mat(THREE, 0x4d7c3a, { roughness: 0.86 }),
    leafDark: mat(THREE, 0x3a6230, { roughness: 0.88 }),
    wood: mat(THREE, 0x8a6840, { roughness: 0.7 }),
    stone: mat(THREE, 0xc4bfb4, { roughness: 0.76 }),
    ink: mat(THREE, 0x6a7c88, { roughness: 0.42, metalness: 0.28 }),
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

// Ten panes by twelve floors per curtain-wall tile. Repeating once per
// window used to give these buildings dozens of extra rows of glass.
function applyFacadeUVs(geo, bayWidth, storeyHeight, base, cols = 10, rows = 12) {
  const { position, normal, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const along = position.getX(i) * normal.getZ(i) - position.getZ(i) * normal.getX(i);
    uv.setXY(i, along / (cols * bayWidth), (position.getY(i) - base) / (rows * storeyHeight));
  }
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
  if (site.kind === '8w' || site.kind === '10w') return mats.jade;
  if (site.kind === 'innocell') return mats.innoCell;
  if (site.style === 'jade' || site.kind === '18e' || site.kind === '18w') return mats.jade;
  if (site.style === 'lattice') return mats.lattice;
  if (site.style === 'fins') return mats.finned;
  if (site.style === 'silver' || site.style === 'grid') return mats.silverGlass;
  return mats.curtain;
}

function scaleRing(ring, factor) {
  const [ce, cs] = ringCentroid(ring);
  return ring.map(([e, s]) => [ce + (e - ce) * factor, cs + (s - cs) * factor]);
}

// Write the fins, floor edges and roof copings straight into indexed
// buffers. This avoids constructing thousands of transient Mesh objects.
function addTrim(THREE, group, template, boxes, material) {
  if (!boxes.length) return;
  const vertices = template.attributes.position.count;
  const indices = template.index.count;
  const positions = new Float32Array(vertices * boxes.length * 3);
  const normals = new Float32Array(positions.length);
  const elements = new Uint16Array(indices * boxes.length);
  boxes.forEach((box, i) => {
    writeFacadeBox(template, box, positions, normals, elements, vertices * i, indices * i);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setIndex(new THREE.BufferAttribute(elements, 1));
  addMesh(group, new THREE.Mesh(geometry, material), false);
}

// Pedestrian and terrace frontages, by edge of the survey ring. The
// lengths of the projecting glass shades are estimates. A scaled copy
// of the whole ring would span courtyards and extend into service roads.
const ARCADE_FRONTS = {
  '1e': [0, 8], '2e': [1, 16], '3e': [1, 9], '5e': [9, 10], '6e': [0, 10],
  '12e': [0, 8], '16e': [0, 4], '18e': [4, 7], '20e': [12, 14, 16], '22e': [7, 9, 11],
  '1w': [4], '2w': [1, 14], '5w': [12, 15], '6w': [9, 13], '9w': [0, 1], '11w': [0, 11],
  '12w': [8], '15w': [4, 8], '16w': [4], '18w': [0], '19w': [2, 3], innocell: [8],
};

function addFacadeFrame(THREE, group, site, base, floors, floorH, mats) {
  const { ring, style, kind } = site;
  const boxes = [], shades = [], glazing = [], paving = [];
  const fins = style === 'jade' || style === 'fins';
  // A centroid test points into the building on some of the inner
  // returns at Lakeside, 5E and InnoCell. Use the winding of the ring.
  const side = Math.sign(THREE.ShapeUtils.area(ring.map(([x, y]) => ({ x, y }))));
  for (let j = 0; j < ring.length; j++) {
    const [x, z] = surveyToScene(...ring[j]);
    const [x1, z1] = surveyToScene(...ring[(j + 1) % ring.length]);
    const dx = x1 - x, dz = z1 - z;
    const len = Math.hypot(dx, dz);
    if (len < 1.6) continue;
    const yaw = Math.atan2(-dz, dx);
    const nx = side * dz / len, nz = -side * dx / len;
    for (let f = 1; f < floors; f++) {
      const depth = f % 2 || kind === 'innocell' ? 0.1 : 0.3;
      boxes.push([len - 0.04, 0.09, depth, yaw, x + dx / 2 + nx * depth * 0.42,
        base + floorH * f, z + dz / 2 + nz * depth * 0.42]);
    }
    if (ARCADE_FRONTS[kind]?.includes(j)) {
      const width = Math.min(16.8 * SCALE, len * 0.72);
      const depth = 1.8 * SCALE;
      const top = base + floorH * 0.86;
      const mx = x + dx / 2, mz = z + dz / 2;
      // Cantilever off the mullions. Keep the pedestrian strip open.
      shades.push([width, 0.055, depth, yaw, mx + nx * depth / 2, top, mz + nz * depth / 2]);
      boxes.push([width, 0.13, 0.08, yaw, mx + nx * depth, top, mz + nz * depth]);
      glazing.push([width, top - base, 0.05, yaw, mx + nx * 0.025, (top + base) / 2, mz + nz * 0.025]);
      boxes.push([width, 0.06, 0.12, yaw, mx + nx * 0.05, top - 0.42, mz + nz * 0.05]);
      if (!site.baseM) {
        // A flush threshold on the lawns, below the existing plaza slabs.
        const apron = depth + 0.18;
        paving.push([width + 0.45, 0.14, apron, yaw, mx + nx * apron / 2, base + 0.06, mz + nz * apron / 2]);
      }
      const bays = Math.max(2, Math.round(width / (2.6 * SCALE)));
      for (let i = 0; i <= bays; i++) {
        const t = (i / bays - 0.5) * width / len;
        const px = mx + t * dx, pz = mz + t * dz;
        boxes.push([0.07, 0.1, depth, yaw, px + nx * depth / 2, top - 0.07, pz + nz * depth / 2]);
        boxes.push([0.085, top - base, 0.16, yaw, px + nx * 0.065, (top + base) / 2, pz + nz * 0.065]);
      }
    }
    // The two suspended louvre grids face The Square. Their bottom
    // edges are well above the pedestrian arcade and podium terraces.
    if ((kind === '8w' && j === 18) || (kind === '10w' && j === 13)) {
      const width = len * 0.94, height = floorH * floors * 0.76;
      const mid = base + floorH * floors - height / 2 + 0.35;
      function beam(u, v, w, h, depth = 0.11, out = 1.05) {
        boxes.push([w, h, depth, yaw, x + dx * u / len + nx * out, mid + v,
          z + dz * u / len + nz * out]);
      }
      const start = len * 0.03;
      for (let i = 0; i <= 14; i++) {
        const u = start + width * i / 14;
        beam(u, 0, 0.08, height);
        if (i % 7 === 0) {
          for (const k of [-0.47, 0, 0.47]) beam(u, k * height, 0.1, 0.1, 1.08, 0.54);
        }
      }
      for (let i = 0; i <= 20; i++) beam(start + width / 2, height * (i / 20 - 0.5), width, 0.065);
    }
    if (len < 3.4 || !(fins || kind === 'innocell')) continue;
    const count = Math.max(2, Math.round(len / (fins ? 1.7 : 2.2)));
    for (let c = 0; c < count; c++) {
      const t = (c + 0.5) / count;
      boxes.push([0.08, floorH * floors, 0.21, yaw, x + dx * t + nx * 0.09,
        base + floorH * floors / 2, z + dz * t + nz * 0.09]);
    }
  }
  addTrim(THREE, group, mats.box, boxes, mats.aluminium);
  addTrim(THREE, group, mats.box, shades, mats.lobby);
  addTrim(THREE, group, mats.box, glazing, mats.shadeGlass);
  addTrim(THREE, group, mats.box, paving, mats.stone);
}

// Positions of the large rooftop banks estimated from Lands Department
// orthophotos (WGS84 imagery z19, 428470–81 / 228610–21) in the surveyed
// building frame. Finer equipment types, heights and spacing are indicative.
// [east, south, degrees towards south from east, ...[type, u, v, w, d]]
// All dimensions and offsets in metres. Banks clear the courtyards too.
const ROOF_BANKS = {
  '8w': [719.2, 1027.0, 36.0, ['rack', 0, -32, 57, 20], ['grille', -20, 17, 12, 38], ['fans', -8, 17, 9, 31], ['unit', -8, 36, 9, 5]],
  '10w': [614.9, 949.3, 36.7, ['rack', 0, -32, 57, 20], ['grille', 20, 17, 12, 38], ['fans', 8, 17, 9, 31], ['unit', 8, 36, 9, 5]],
  '1e': [881.3, 1101.9, 39.8, ['rack', -4, -14, 55, 8], ['unit', -6, -5, 35, 8], ['rack', -4, 5, 55, 9]],
  '2e': [1018.8, 1247.6, -26.6, ['rack', -19, -1, 12, 42], ['rack', 19, -1, 12, 42], ['light', 0, -10, 19, 18], ['rack', 0, 9, 18, 13]],
  '3e': [1008.9, 1172.6, -27.3, ['slat', 0, -19, 29, 6], ['rack', 0, -11, 29, 8], ['rack', -5, 0, 19, 11], ['fans', 10, 0, 6, 11], ['slat', 0, 10, 29, 7], ['rack', 0, 20, 29, 8]],
  '5e': [975.0, 1094.0, -26.6, ['rack', -6, -21, 7, 25], ['slat', 5, -21, 10, 21], ['rack', -7, 21, 9, 24], ['slat', 5, 21, 12, 25], ['fans', -16, 21, 7, 24]],
  '6e': [907.2, 993.5, 47.0, ['slat', -32, 0, 7, 25], ['rack', -23, 0, 8, 25], ['rack', 20, -4, 35, 11], ['slat', 20, 5, 35, 6]],
  '12e': [798.9, 911.5, 36.1, ['grille', -16, -3, 10, 40], ['fans', -4, -13, 10, 16], ['slat', -4, 2, 10, 12], ['unit', -5, 18, 9, 16], ['light', 11, -19, 16, 12]],
  '16e': [703.0, 841.0, 35.3, ['grille', 16, -3, 10, 40], ['fans', 4, -13, 10, 16], ['slat', 4, 2, 10, 12], ['unit', 4, 18, 10, 16], ['light', -11, -19, 17, 13]],
  '18e': [664.1, 801.1, 36.6, ['rack', -2, -15, 19, 9], ['light', -2, 0, 17, 19], ['fans', 12, 0, 7, 21], ['slat', -2, 15, 19, 7]],
  '20e': [586.3, 750.3, -6.7, ['rack', 7, -8, 39, 10], ['unit', 1, 5, 24, 8], ['fans', -17, 0, 7, 23], ['rack', 23, 6, 9, 10]],
  '22e': [517.4, 703.3, -6.7, ['rack', 7, -8, 39, 10], ['unit', 1, 5, 24, 8], ['fans', -17, 0, 7, 23], ['rack', -25, 5, 7, 11]],
  '1w': [843.0, 1115.6, 37.6, ['rack', -15, -15, 27, 9], ['rack', -16, 2, 25, 18], ['rack', 14, 2, 28, 18], ['slat', 6, 16, 34, 7]],
  '2w': [863.7, 1236.2, 37.2, ['rack', 0, -12, 57, 8], ['rack', 0, 1, 57, 13], ['fans', 4, 13, 34, 7], ['slat', -21, 13, 11, 7]],
  '3w': [793.2, 1199.9, 37.5, ['rack', 3, 5, 23, 36], ['unit', 4, -20, 17, 6], ['slat', -13, 2, 6, 35]],
  '5w': [807.7, 1063.1, 39.8, ['rack', -8, 0, 14, 65], ['slat', 5, 0, 10, 40], ['fans', 5, 26, 9, 10], ['fans', 5, -26, 9, 10]],
  '6w': [731.9, 1159.5, 36.5, ['rack', -19, -3, 22, 12], ['rack', 19, -3, 20, 10], ['unit', 0, -3, 11, 7], ['slat', -19, 7, 22, 5], ['slat', 19, 7, 22, 5]],
  '9w': [631.8, 1085.6, 36.1, ['rack', -24, 1, 7, 29], ['fans', -10, -7, 10, 18], ['fans', 4, 0, 9, 29], ['fans', 17, 1, 9, 18], ['unit', -10, 10, 9, 6]],
  '11w': [583.0, 1050.6, 36.5, ['rack', 24, 1, 7, 29], ['fans', 10, -7, 10, 18], ['fans', -4, 0, 9, 29], ['fans', -17, 1, 9, 18], ['unit', 10, 10, 9, 6]],
  '12w': [510.1, 892.1, -6.5, ['rack', -5, -18, 48, 9], ['rack', -23, 0, 19, 15], ['unit', 17, 0, 11, 14], ['fans', 32, -6, 8, 27], ['rack', -21, 17, 16, 7]],
  '16w': [469.4, 785.5, -7.0, ['rack', -6, -17, 44, 7], ['fans', -20, 0, 15, 14], ['unit', 18, 0, 11, 14], ['rack', 25, 15, 18, 9], ['slat', -8, 17, 31, 5]],
  '15w': [488.7, 981.2, 33.7, ['rack', 2, -11, 43, 10], ['unit', 0, 0, 35, 8], ['slat', 0, 10, 44, 9]],
  '17w': [431.9, 937.4, 35.9, ['slat', -9, -2, 16, 11], ['fans', 10, -2, 17, 11], ['cool', -1, 11, 32, 7]],
  '18w': [547.5, 944.5, 36.6, ['rack', 8, -15, 18, 6], ['unit', -8, 0, 5, 17], ['slat', 14, -2, 6, 14], ['slat', -15, 3, 6, 16], ['rack', 0, 15, 34, 6]],
  '19w': [376.4, 874.6, 37.0, ['rack', 6, -16, 25, 9], ['slat', 5, 0, 17, 19], ['unit', 5, 15, 17, 9], ['rack', 12, 26, 20, 9]],
  'innocell': [913.5, 1316.1, -23.4, ['unit', -15, -8, 19, 9], ['fans', 5, -8, 12, 9], ['slat', 3, 4, 6, 6]],
  'energy1': [675.0, 1116.0, 36.3, ['cool', -6, 1, 7, 31], ['slat', 4, 4, 7, 22], ['unit', 4, -11, 7, 6]],
  'energy2': [543.0, 1018.0, 37.2, ['cool', 6, 1, 7, 31], ['slat', -4, 4, 7, 22], ['unit', -4, -11, 7, 6]],
};

function addRoofDetail(THREE, group, site, yTop, mats) {
  const trim = [];
  for (const ring of [site.ring, ...(site.holes || [])]) {
    ring.forEach((p, i) => {
      const [a, b] = surveyToScene(...p);
      const [x, z] = surveyToScene(...ring[(i + 1) % ring.length]);
      const len = Math.hypot(x - a, z - b);
      if (len > 0.01) trim.push([len + 0.06, 0.4, 0.18, Math.atan2(b - z, x - a),
        (x + a) / 2, yTop + 0.18, (z + b) / 2]);
    });
  }
  const [east, south, angle, ...banks] = ROOF_BANKS[site.kind] || [0, 0, 0];
  const yaw = -angle * Math.PI / 180;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for (const [type, u, v, w, d] of banks) {
    const [x, z] = surveyToScene(east + c * u + s * v, south + c * v - s * u);
    const width = w * SCALE, depth = d * SCALE;
    const height = { unit: 1.27, cool: 1.06, fans: 0.78, slat: 0.62, light: 0.55, rack: 0.38, grille: 0.5 }[type];
    trim.push([width, height, depth, yaw, x, yTop + height / 2, z]);
    if (type === 'unit') {
      // Raised service core with a recessed lid and dark vent slots.
      const vent = new THREE.Mesh(new THREE.BoxGeometry(width - 0.2, 0.21, depth - 0.2), mats.ink);
      vent.name = 'roof-bank-unit';
      vent.position.set(x, yTop + height + 0.08, z);
      vent.rotation.y = yaw;
      addMesh(group, vent, false);
      trim.push([width - 0.06, 0.11, depth - 0.06, yaw, x, yTop + height + 0.22, z]);
      continue;
    }
    const fan = type === 'cool' || type === 'fans';
    const material = fan ? mats.fan : type === 'light' ? mats.roofLight : mats.panels;
    const top = new THREE.Mesh(new THREE.BoxGeometry(width - 0.24, 0.08, depth - 0.24), material);
    top.name = 'roof-bank-' + type;
    top.position.set(x, yTop + height + 0.04, z);
    top.rotation.y = yaw;
    const pitch = type === 'cool' ? 6.3 : type === 'fans' ? 4.2 : 2.3;
    const cols = Math.max(1, Math.round(w / pitch)) / (fan ? 1 : 4);
    const rows = Math.max(1, Math.round(d / pitch)) / (fan ? 1 : 4);
    const uv = top.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * cols, uv.getY(i) * rows);
    addMesh(group, top, false);
    if (type === 'slat' || type === 'grille' || type === 'light') {
      const alongX = w > d;
      const n = Math.ceil(Math.max(w, d) / (type === 'slat' ? 1.1 : 3.5));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n - 0.5;
        const dx = alongX ? width * t : 0;
        const dz = alongX ? 0 : depth * t;
        trim.push([alongX ? 0.1 : width, 0.1, alongX ? depth : 0.1, yaw,
          x + dx * c + dz * s, yTop + height + 0.11, z + dz * c - dx * s]);
      }
    }
  }
  addTrim(THREE, group, mats.box, trim, mats.parapet);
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

// Exposed podium edges between the survey's upper and lower outlines.
// The outboard lip and low planting stop short of each corner.
const TERRACE_EDGES = {
  base8w: [0, 2, 6, 12, 14, 17, 18, 19, 20, 22],
  base10w: [1, 2, 3, 6, 8, 13, 14, 15, 16, 17],
  base12e: [15], base16e: [3],
  base12w: [8, 12, 16, 19, 22, 23, 28, 29, 31, 47, 51],
  base15w: [9], base18w: [0, 12],
};

function addPodiumTrim(THREE, group, site, y, mats) {
  const coping = [], planting = [];
  const { ring, kind } = site;
  const side = Math.sign(THREE.ShapeUtils.area(ring.map(([x, y]) => ({ x, y }))));
  for (const i of TERRACE_EDGES[kind] || []) {
    const [x, z] = surveyToScene(...ring[i]);
    const [x1, z1] = surveyToScene(...ring[(i + 1) % ring.length]);
    const dx = x1 - x, dz = z1 - z;
    const len = Math.hypot(dx, dz);
    const yaw = Math.atan2(-dz, dx);
    const nx = -side * dz / len, nz = side * dx / len;
    const mx = x + dx / 2, mz = z + dz / 2;
    coping.push([len - 0.06, 0.39, 0.17, yaw, mx + nx * 0.1, y + 0.19, mz + nz * 0.1]);
    coping.push([len - 0.06, 0.09, 0.25, yaw, mx + nx * 0.1, y + 0.43, mz + nz * 0.1]);
    if (len < 9) continue;
    planting.push([len * 0.74, 0.52, 0.54, yaw, mx + nx * 0.47, y + 0.26, mz + nz * 0.47]);
  }
  addTrim(THREE, group, mats.box, coping, mats.aluminium);
  addTrim(THREE, group, mats.box, planting, mats.hedge);

  if (kind !== 'base12w') return;
  // Upper court between 12W and 16W. Keep the shaded walk through
  // the garden, and anchor the tent and beds to the surveyed podium.
  const beds = [
    [[453, 823], [465, 817], [475, 816], [483, 819], [480, 823], [471, 824], [459, 832], [453, 842]],
    [[456, 855], [466, 842], [479, 840], [486, 845], [488, 855], [505, 853], [506, 862], [477, 865], [463, 869], [456, 871]],
    [[493, 814], [503, 815], [504, 829], [498, 828], [494, 823]],
    [[549, 867], [574, 865], [576, 891], [552, 894]],
  ];
  for (const bed of beds) {
    addPlazaPad(THREE, group, bed, [], y - 0.015, mats.planter, 'terrace-planter');
    group.add(waterMesh(THREE, bed, y + 0.2, mats.lawn, 'terrace-green'));
  }
  for (const [e, s] of [
    [456, 825], [464, 822], [476, 820], [458, 855], [467, 845], [472, 843],
    [481, 848], [494, 857], [500, 859], [468, 864], [497, 818], [500, 825],
    [552, 870], [556, 891], [572, 884],
  ]) addParkTree(THREE, group, mats, e, s, y + 0.2, 1.28 + e % 4 * 0.12);
  addShade(THREE, group, mats, 495, 838, y, 12.8);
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

  const residence = site.kind === 'innocell';
  const wallMat = site.podium ? mats.silverGlass : facadeMaterial(mats, site);
  const floors = Math.max(1, Math.round(bodyH / ((residence ? 3.2 : 4.35) * SCALE)));
  const storey = bodyH / floors;
  const body = new THREE.Mesh(
    extrudeRing(THREE, ring, holes, bodyH, y0 + facadeBase),
    wallMat,
  );
  applyFacadeUVs(body.geometry, (residence ? 3.5 : 1.8) * SCALE, storey, y0 + facadeBase,
    residence ? 4 : 10, residence ? 4 : site.kind === '3w' ? 9 : 12);
  addMesh(group, body);

  const roof = new THREE.Mesh(
    extrudeRing(THREE, ring, holes, 0.2, y0 + totalH + 0.01),
    site.podium ? mats.granite : mats.roof,
  );
  addMesh(group, roof);

  if (site.podium) {
    addPodiumTrim(THREE, group, site, y0 + totalH + 0.21, mats);
  } else {
    if (arcade) {
      WEST_ARCADE_BASES.forEach((base, index) => {
        const pier = new THREE.Mesh(extrudeRing(THREE, base, [], facadeBase, y0),
          index ? mats.silver : mats.lobby);
        pier.name = index ? '17w-pier' : '17w-lobby';
        addMesh(group, pier);
      });
    }
    addFacadeFrame(THREE, group, site, y0 + facadeBase, floors, storey, mats);
    addCornerAtrium(THREE, group, { ...site, ring }, y0 + facadeBase, bodyH, mats);
    if (['18e', '18w', '20e', '22e'].includes(site.kind)) addSkyGarden(THREE, group, site, y0 + facadeBase, bodyH, mats);
    addRoofDetail(THREE, group, site, y0 + totalH + 0.21, mats);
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
  if (material.map) {
    const [x, z] = surveyToScene(EGG_EAST, EGG_SOUTH);
    const uv = new Float32Array(positions.length / 3 * 2);
    for (let i = 0, j = 0; i < positions.length; i += 3) {
      uv[j++] = (positions[i] - x) / 23 + 0.5;
      uv[j++] = (positions[i + 2] - z) / 23 + 0.5;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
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
  const h = centreH + (phi < Math.PI / 2 ? 9.25 : 7.7) * Math.cos(phi) * scale + pitch;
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
  // The Square in HKSTP's visitor and venue photographs is dry
  // granite right up to the splayed feet of the auditorium.
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(plazaR, plazaR, 0.12, 48), mats.granite);
  const { position, uv } = floor.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) + x, -position.getZ(i) - z);
  }
  floor.position.set(x, y + 0.09, z);
  addMesh(group, floor, false);
  const edging = [];
  for (let i = -2; i <= 2; i++) {
    const v = i * 4.4;
    const length = 2 * Math.sqrt(plazaR * plazaR - v * v);
    for (const [angle, dx, dz] of [[-EGG_YAW, -0.6, 0.8], [Math.PI / 2 - EGG_YAW, 0.8, 0.6]]) {
      edging.push([length, 0.016, 0.14, angle, x + dx * v, y + 0.155, z + dz * v]);
    }
  }
  addTrim(THREE, group, mats.box, edging, mats.stone);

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
      const facet = shrinkFacet(quad, 0.022);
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

  const equator = [];
  for (let i = 0; i <= segsU; i++) {
    equator.push(shell(i, segsV / 2));
  }
  for (let i = 0; i < segsU; i++) {
    const seam = addBeam(THREE, group, mats.rib, equator[i], equator[i + 1], 0.045, 0.045, 6);
    seam.name = 'egg-equator';
  }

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
  // Keep the annex circulation inside its envelope, clear of The Square.
  group.userData.groundY = y;
  group.userData.height = (centreH + 10.2) * SCALE;
  return group;
}

// Keep the auditorium footprint and legs clear of the routes across The Square.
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

// The small sails north of Grand Plaza and the larger shade
// over the 12W terrace are visible on the Lands Department imagery.
// Approximate the stretched fabric with a low, double-curved fan.
function addShade(THREE, group, mats, e, s, base, span) {
  const [x, z] = surveyToScene(e, s);
  const half = span * SCALE / 2;
  const rim = base + 1.95 + half * 0.23;
  const top = rim + half * 0.43;
  const faces = [];
  const at = (i, f) => {
    const a = i * Math.PI / 8;
    const r = half * (1.14 + 0.24 * Math.cos(a * 4)) * f;
    return [x + r * Math.cos(a), top - (top - rim) * Math.sqrt(f)
      + half * 0.13 * f * Math.cos(4 * a), z + r * Math.sin(a)];
  };
  for (let i = 0; i < 16; i++) {
    const a = at(i, 1), b = at(i + 1, 1);
    const m = at(i, 0.4), n = at(i + 1, 0.4);
    pushTri(faces, [x, top, z], n, m);
    pushTri(faces, m, n, b);
    pushTri(faces, m, b, a);
    if (i % 4 === 0) addBeam(THREE, group, mats.aluminium, [a[0], base, a[2]], a, 0.064);
  }
  addMesh(group, meshFromPositions(THREE, faces, mats.sail));
}

// Approximate terrace tiers and light poles from HKSTP's Grand Plaza
// venue photograph. The central paving stays open to both west entries.
function buildGrandPlaza(THREE, mats, podiumY) {
  const group = new THREE.Group();
  group.name = 'grand-plaza';
  group.userData.ring = GRAND_PLAZA;
  const plaza = addPlazaPad(THREE, group, GRAND_PLAZA, [], podiumY + 0.07,
    mats.mosaic, 'grand-plaza-paving');
  const [x0, z0] = surveyToScene(545, 850);
  const { uv, position } = plaza.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, (position.getX(i) - x0) / (37 * SCALE), (z0 - position.getZ(i)) / (36 * SCALE));
  }
  const y = podiumY + 0.27;
  for (const [start, end] of [[-2.7, -1.75], [-0.83, -0.16], [0.14, 0.83]]) {
    for (let j = 0; j < 5; j++) {
      const radius = 10.5 + j * 1.09;
      const arc = [];
      for (const r of [radius, radius - 1.09]) {
        for (let k = 0; k <= 8; k++) {
          const a = start + (end - start) * (r === radius ? k : 8 - k) / 8;
          arc.push([563 + r * Math.cos(a), 832 + r * Math.sin(a)]);
        }
      }
      const height = (j + 1) * 0.16;
      addMesh(group, new THREE.Mesh(extrudeRing(THREE, arc, [], height + 0.04, y - 0.04),
        mats.wall), false);
      group.add(waterMesh(THREE, arc, y + height + 0.008, mats.lawn, 'grass-terrace'));
    }
  }
  for (const [e, s] of [[551, 840], [569, 844], [568, 823], [553, 818]]) {
    const [x, z] = surveyToScene(e, s);
    addBeam(THREE, group, mats.yellow, [x, y, z], [x, y + 4.5, z], 0.08, 0.055, 6);
    for (let i = 0; i < 3; i++) {
      const lamp = new THREE.Mesh(mats.box, mats.ink);
      lamp.position.set(x + 0.15, y + 4.35 - i * 0.29, z);
      lamp.scale.set(0.22, 0.12, 0.16);
      addMesh(group, lamp, false);
    }
  }
  for (const [e, s] of [[534, 811], [545, 807], [558, 810], [572, 812]]) {
    addShade(THREE, group, mats, e, s, podiumY - 0.04, 4.5);
  }
  return group;
}

function gardenFrame(e, s, degrees) {
  const a = degrees * Math.PI / 180;
  const c = Math.cos(a), t = Math.sin(a);
  const point = (u, v) => [e + c * u - t * v, s + t * u + c * v];
  const oval = (w, d) => Array.from({ length: 36 }, (_, i) => {
    const theta = i * Math.PI / 18;
    return point(w * Math.cos(theta), d * Math.sin(theta));
  });
  return { point, oval };
}

// The ovals on HKSTP's 2025 park map, fitted between the mapped walks.
// The exercise equipment follows the Park Life pet-friendly gallery.
// Individual obstacle and tree positions inside the fence are estimates.
function buildGardens(THREE, mats, podiumY) {
  const group = new THREE.Group();
  group.name = 'science-park-gardens';
  const forum = gardenFrame(645, 1014, 35);
  const forumY = podiumY + 0.03;
  addPlazaPad(THREE, group, forum.oval(11, 14), [], forumY - 0.2, mats.stone, 'forum-rim');
  group.add(waterMesh(THREE, forum.oval(9, 12), forumY + 0.02, mats.lawn, 'forum-lawn'));
  const seats = [];
  for (let i = 0; i < 24; i++) {
    if (i % 6 === 0) continue;
    const a = i * Math.PI / 12;
    const [x, z] = surveyToScene(...forum.point(9.7 * Math.cos(a), 12.7 * Math.sin(a)));
    seats.push([1.25, 0.23, 0.33, -a - Math.PI / 2 - 35 * Math.PI / 180, x, forumY + 0.115, z]);
  }
  addTrim(THREE, group, mats.box, seats, mats.wood);

  const { point, oval } = gardenFrame(752, 877, 32);
  const y = podiumY + 0.21;
  // The southern tip is just beyond the granite pad. A low plinth
  // ties it back to the lawn at the same level as the northern end.
  addPlazaPad(THREE, group, oval(12, 18), [], y - 0.28, mats.stone, 'furtopia-rim', 0.28);
  group.add(waterMesh(THREE, oval(11, 17), y + 0.02, mats.lawn, 'furtopia-lawn'));
  const perimeter = oval(10.8, 16.8);
  const rails = [];
  perimeter.forEach((p, i) => {
    if (i % 18 === 0) return;
    const [x, z] = surveyToScene(...p);
    const [x1, z1] = surveyToScene(...perimeter[(i + 1) % perimeter.length]);
    const span = Math.hypot(x1 - x, z1 - z), yaw = Math.atan2(z - z1, x1 - x);
    for (const h of [0.12, 0.64]) {
      rails.push([span, 0.026, 0.034, yaw, (x + x1) / 2, y + h, (z + z1) / 2]);
    }
    rails.push([0.048, 0.68, 0.048, yaw, x, y + 0.34, z]);
  });
  addTrim(THREE, group, mats.box, rails, mats.ink);
  for (const [u, v, scale] of [[-7, -6, 1.9], [-3, -13, 1.7], [6, -8, 1.65], [2, 12, 2.1], [-6, 7, 1.8]]) {
    addParkTree(THREE, group, mats, ...point(u, v), y + 0.02, scale);
  }
  for (const u of [-1.4, 0, 1.4]) {
    const [x, z] = surveyToScene(...point(u, 5));
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.034, 5, 16), mats.blue);
    hoop.position.set(x, y + 0.55, z);
    hoop.rotation.y = -32 * Math.PI / 180;
    addMesh(group, hoop, false);
    addBeam(THREE, group, mats.blue, [x, y, z], [x, y + 0.19, z], 0.036);
  }
  const [x, z] = surveyToScene(...point(-2, -4));
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 1.62, 16, 1, true), mats.coral);
  tunnel.position.set(x, y + 0.4, z);
  tunnel.rotation.set(Math.PI / 2, -32 * Math.PI / 180, 0, 'YXZ');
  addMesh(group, tunnel);
  for (const u of [4, 5.6]) {
    const [px, pz] = surveyToScene(...point(u, -1));
    addBeam(THREE, group, mats.blue, [px, y, pz], [px, y + 0.25, pz], 0.14, 0.054);
  }
  const bar = new THREE.Mesh(mats.box, mats.yellow);
  const [bx, bz] = surveyToScene(...point(4.8, -1));
  bar.rotation.y = -32 * Math.PI / 180;
  bar.scale.set(1, 0.04, 0.04);
  bar.position.set(bx, y + 0.21, bz);
  addMesh(group, bar, false);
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

function inLakeOrSquare(east, south, data, pad = 4) {
  if (data.centralLake && (pointInRing(east, south, data.centralLake) || distToRing(east, south, data.centralLake) <= pad)) {
    return true;
  }
  if (Math.hypot(east - EGG_EAST, south - EGG_SOUTH) < EGG_KEEP_OUT_M + 2) return true;
  return false;
}

// Estimated canopy locations from the planted verges and courtyards in
// Lands Department orthophotos, thinned to leave space between crowns.
// Exclude the surveyed buildings, roads, walking graph and covered walks.
// The individual trees are stylised, particularly in deep building shade.
const GROVES = [
  [526, 810], [526, 833], [534, 822], [535, 842], [544, 850],
  [571, 852], [581, 842], [564, 804], [519, 859], [539, 855],
  [452, 663], [483, 663], [532, 667], [518, 668], [542, 679], [501, 681], [524, 681],
  [486, 682], [562, 687], [475, 696], [586, 707], [560, 708], [472, 711], [409, 718],
  [594, 721], [535, 722], [515, 723], [469, 726], [554, 728], [569, 729], [620, 732],
  [456, 736], [637, 742], [517, 745], [474, 746], [621, 752], [532, 754], [438, 756],
  [456, 758], [551, 759], [656, 765], [671, 768], [531, 772], [421, 776], [646, 779],
  [587, 784], [549, 795], [637, 798], [525, 799], [563, 801], [718, 805], [624, 810],
  [588, 813], [635, 820], [737, 822], [511, 830], [592, 830], [750, 832], [624, 841],
  [610, 842], [579, 848], [602, 854], [514, 856], [587, 869], [810, 873], [632, 883],
  [588, 885], [687, 885], [826, 891], [700, 893], [435, 908], [470, 915], [730, 915],
  [585, 926], [748, 926], [844, 928], [858, 930], [821, 932], [503, 934], [517, 936],
  [879, 940], [763, 941], [810, 947], [493, 953], [863, 954], [824, 960], [790, 962],
  [510, 966], [851, 968], [805, 974], [527, 979], [914, 979], [855, 985], [822, 986],
  [774, 988], [901, 988], [461, 993], [792, 997], [637, 999], [818, 1002], [870, 1002],
  [562, 1005], [795, 1013], [833, 1014], [611, 1015], [628, 1015], [810, 1016], [578, 1017],
  [891, 1023], [670, 1026], [956, 1028], [777, 1029], [597, 1031], [658, 1034], [902, 1036],
  [613, 1043], [843, 1044], [891, 1046], [980, 1048], [779, 1049], [625, 1052], [753, 1053],
  [914, 1054], [858, 1058], [762, 1064], [899, 1064], [988, 1064], [740, 1067], [882, 1067],
  [829, 1068], [846, 1069], [1002, 1073], [760, 1080], [704, 1082], [989, 1083], [668, 1084],
  [905, 1084], [721, 1085], [931, 1085], [743, 1087], [1010, 1090], [681, 1094], [699, 1099],
  [963, 1104], [1017, 1104], [752, 1106], [942, 1108], [715, 1111], [735, 1111], [766, 1117],
  [699, 1119], [939, 1124], [737, 1125], [923, 1127], [1015, 1127], [779, 1129], [794, 1130],
  [1028, 1134], [910, 1137], [999, 1137], [681, 1138], [695, 1140], [816, 1140], [880, 1143],
  [939, 1143], [966, 1149], [829, 1151], [950, 1152], [1033, 1152], [691, 1155], [870, 1156],
  [888, 1160], [958, 1166], [1034, 1168], [981, 1169], [854, 1172], [910, 1173], [879, 1178],
  [823, 1180], [942, 1185], [895, 1191], [972, 1191], [829, 1193], [862, 1196], [952, 1201],
  [740, 1202], [876, 1205], [914, 1206], [976, 1206], [896, 1207], [1033, 1207], [993, 1211],
  [812, 1215], [1009, 1216], [886, 1217], [963, 1222], [981, 1226], [912, 1227], [770, 1232],
  [822, 1241], [964, 1242], [903, 1243], [794, 1256], [917, 1257], [972, 1258], [826, 1259],
  [810, 1263], [900, 1265], [837, 1275], [1043, 1277], [819, 1278], [986, 1280], [852, 1286],
  [1044, 1292], [986, 1296], [939, 1299], [900, 1300], [1031, 1300], [995, 1312], [844, 1315],
  [957, 1315], [1015, 1315], [862, 1316], [1041, 1318], [996, 1326], [933, 1327], [1020, 1333],
  [956, 1335], [921, 1343], [902, 1348], [965, 1350], [951, 1352],
];

function addParkTree(THREE, parent, mats, east, south, y, scale = 1.9) {
  const [x, z] = surveyToScene(east, south);
  const trunk = new THREE.Mesh(mats.trunk, mats.bark);
  trunk.name = 'park-tree-trunk';
  trunk.position.set(x, y + 0.91 * scale, z);
  trunk.scale.setScalar(scale);
  addMesh(parent, trunk, true);
  const tone = Math.floor(east + south) % 3;
  const crown = new THREE.Mesh(mats.crown, [mats.leaf, mats.leafDark, mats.leafLight][tone]);
  crown.position.set(x, y + 2.25 * scale, z);
  crown.rotation.y = east;
  crown.scale.set(1.09 * scale, (0.83 + 0.14 * tone) * scale, scale);
  addMesh(parent, crown);
  if (tone !== 1) {
    const branch = new THREE.Mesh(mats.crown, tone ? mats.leaf : mats.leafDark);
    branch.position.set(x + scale * 0.54 * Math.cos(east), y + 1.78 * scale,
      z + scale * 0.54 * Math.sin(east));
    branch.scale.setScalar(0.67 * scale);
    addMesh(parent, branch);
  }
}

function addPalmTree(THREE, parent, mats, east, south, y, scale = 1.7) {
  const [x, z] = surveyToScene(east, south);
  const top = y + 2.5 * scale;
  addBeam(THREE, parent, mats.palmTrunk, [x, y - 0.08, z], [x, top, z],
    0.13 * scale, 0.08 * scale, 7);
  const fronds = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * Math.PI / 9 + east;
    const c = Math.cos(a), s = Math.sin(a);
    const leaf = (r, h, side) => [x + scale * (r * c - side * s), top + scale * h, z + scale * (r * s + side * c)];
    const left = leaf(0.64, 0.17, 0.17), right = leaf(0.64, 0.17, -0.17);
    const tip = leaf(1.22, -(0.21 + 0.17 * (i % 3)), 0);
    const centre = leaf(0.68, 0.26, 0);
    for (const edge of [left, right]) {
      pushTri(fronds, [x, top, z], edge, centre);
      pushTri(fronds, edge, tip, centre);
    }
  }
  addMesh(parent, meshFromPositions(THREE, fronds, mats.palmLeaf));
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
    || occupiesBuilding(e, s, sites, pad) || inLakeOrSquare(e, s, data, pad)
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

function addPlazaPad(THREE, group, ring, holes, y, material, name, depth = 0.2) {
  const pad = new THREE.Mesh(extrudeRing(THREE, ring, holes, depth, y), material);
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
  addPlazaPad(THREE, group, [
    [641, 974], [658, 955], [680, 925], [687, 941], [708, 952],
    [724, 956], [697, 992], [687, 1007],
  ], [], plazaY, mats.granite, 'the-square-paving');
  addPlazaPad(THREE, group, PHASE1_PLAZA, [], plazaY, mats.granite, 'phase1-granite-plaza');
  addPlazaPad(THREE, group, PHASE2_PLAZA, [], plazaY, mats.granite, 'phase2-granite-plaza');
  addPlazaPad(THREE, group, PHASE3_PLAZA, [], plazaY, mats.granite, 'phase3-granite-plaza');

  group.add(waterMesh(THREE, WATERFRONT_LAWN, podiumY + 0.24, mats.lawn, 'waterfront-park-lawn'));

  // Chong San Road and the Fo Yin connector are built by campus-roads.
  // The podium outline doubles back across the offices here.
  return group;
}

function buildLandscape(THREE, data, mats, podiumY, onRoad) {
  const group = new THREE.Group();
  group.name = 'science-park-landscape';
  const sites = data.sites || [];
  const pads = [PHASE1_PLAZA, PHASE2_PLAZA, PHASE3_PLAZA];
  const planted = [];
  const planters = [], beds = [], benches = [], frames = [];
  function tree(e, s) {
    if (!pointInRing(e, s, SCIENCE_PARK_FOOTPRINT) || onRoad?.(e, s, 2.65)
        || inLakeOrSquare(e, s, data, 3.6) || occupiesBuilding(e, s, sites, 3.6)
        || pointInRing(e, s, GRAND_PLAZA) || distToRing(e, s, GRAND_PLAZA) < 3.8
        || pointInRing(e, s, AMPHITHEATRE_ROOF) || distToRing(e, s, AMPHITHEATRE_ROOF) < 4.8
        || planted.some(([x, z]) => (x - e) ** 2 + (z - s) ** 2 < 64)) return;
    const paved = pads.some(r => pointInRing(e, s, r));
    const verge = pointInRing(e, s, WATERFRONT_LAWN);
    const y = podiumY + (verge ? 0.24 : paved ? 0.17 : -0.04);
    const variety = Math.floor(e + 3 * s) % 5;
    const scale = 1.45 + 0.14 * variety;
    planted.push([e, s]);
    addParkTree(THREE, group, mats, e, s, y, scale);

    // Park Life's Central Lake photograph shows shaded, stone-backed
    // seats along the water. Leave the walking strip clear between them.
    const lakeside = data.centralLake && distToRing(e, s, data.centralLake) < 9;
    if (lakeside || paved) {
      const yaw = s < 850 && !lakeside ? 0.11 : -EGG_YAW;
      const [x, z] = surveyToScene(e, s);
      const w = lakeside ? 1.94 : 1.56;
      planters.push([w, 0.49, 1.32, yaw, x, y - 0.07, z]);
      beds.push([w - 0.13, 0.15, 1.19, yaw, x, y + 0.22, z]);
      if (lakeside) {
        const side = s < 0.75 * e + 385 ? 1 : -1;
        for (const end of [-0.62, 0.62]) {
          const px = x + Math.cos(yaw) * end, pz = z - Math.sin(yaw) * end;
          frames.push([0.08, 0.39, 0.08, yaw, px + side * Math.sin(yaw) * 0.63, y + 0.205,
            pz + side * Math.cos(yaw) * 0.63]);
          frames.push([0.08, 0.22, 0.2, yaw, px + side * Math.sin(yaw) * 0.79, y + 0.11,
            pz + side * Math.cos(yaw) * 0.79]);
        }
        for (const [offset, h, depth] of [[0.75, 0.25, 0.32], [0.61, 0.46, 0.07]]) {
          benches.push([1.68, h < 0.4 ? 0.09 : 0.24, depth, yaw,
            x + side * Math.sin(yaw) * offset, y + h, z + side * Math.cos(yaw) * offset]);
        }
      }
    }
  }
  for (const [e, s] of GROVES) tree(e, s);
  // Shade the inland side of the granite promenade, leaving the
  // waterfront strip to the cycle-track and coastline modules.
  for (let i = 1; i < WATERFRONT_SHORE.length; i++) {
    const [e, s] = WATERFRONT_SHORE[i - 1];
    const de = WATERFRONT_SHORE[i][0] - e, ds = WATERFRONT_SHORE[i][1] - s;
    const length = Math.hypot(de, ds), count = Math.round(length / 15);
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count;
      tree(e - 4 + t * de - 7 * ds / length, s + t * ds + 7 * de / length);
    }
  }
  addTrim(THREE, group, mats.box, planters, mats.planter);
  addTrim(THREE, group, mats.box, beds, mats.hedge);
  addTrim(THREE, group, mats.box, benches, mats.wood);
  addTrim(THREE, group, mats.box, frames, mats.ink);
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
  const clearance = 26.8 * SCALE + width / 2 + 0.65;
  if (Math.hypot(x0 + nearest * dx - eggX, z0 + nearest * dz - eggZ) < clearance) return;
  const yaw = Math.atan2(dx, dz);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, len), mats.wood);
  deck.name = 'central-lake-boardwalk';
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
    // Fine ranks of jets along the banks (HKSTP Park Life), with the
    // gap in the middle kept open along the full width of the bridge.
    const nozzle = new THREE.CylinderGeometry(0.034, 0.075, 1, 5);
    const ripple = new THREE.RingGeometry(0.41, 0.48, 10);
    ripple.rotateX(-Math.PI / 2);
    for (const [a, b, count] of [
      [[624, 860], [677, 893], 14],
      [[688, 900], [711, 928], 11],
      [[731, 936], [796, 984], 21],
    ]) {
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const e = a[0] + (b[0] - a[0]) * t, s = a[1] + (b[1] - a[1]) * t;
        if (!pointInRing(e, s, data.centralLake) || distToRing(e, s, data.centralLake) < 3) continue;
        const [fx, fz] = surveyToScene(e, s);
        const h = 0.82 + 1.35 * Math.sin(Math.PI * t);
        const jet = new THREE.Mesh(nozzle, mats.fountain);
        jet.position.set(fx, lakeY + h / 2, fz);
        jet.scale.y = h;
        addMesh(group, jet, false);
        const spray = new THREE.Mesh(ripple, mats.ripple);
        spray.position.set(fx, lakeY + 0.055, fz);
        addMesh(group, spray, false);
      }
    }
  }
  return group;
}

function addGlassSkybridge(THREE, group, mats, a, b, y) {
  const [x0, z0] = surveyToScene(a[0], a[1]);
  const [x1, z1] = surveyToScene(b[0], b[1]);
  const len = Math.hypot(x1 - x0, z1 - z0);
  if (len < 2.2) return;
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  const mx = (x0 + x1) / 2;
  const mz = (z0 + z1) / 2;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.2, len), mats.skySteel);
  deck.name = 'park-skybridge-deck';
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

function buildSkybridges(THREE, mats, podiumY) {
  const group = new THREE.Group();
  group.name = 'science-park-skybridges';
  // Land both ends inside surveyed walls. The centre-to-centre
  // distance test missed both long northern links visible on the
  // HKSTP map and in orthophotos. The Square's crossing is the
  // separate roofed atrium below. Deck levels remain approximate.
  const links = [
    [[494, 710], [500, 767], 12],   // 22E – 16W
    [[496, 770], [565, 762], 12],   // 16W – 20E
    [[499, 980], [535, 943], 10],   // 15W – 18W
    [[618, 949], [564, 945], 10],   // 10W – 18W
    [[747, 1018], [795, 1052], 10], // 8W – 5W
    [[1010, 1192], [1030, 1232], 8], // 3E – 2E
  ];
  for (const [a, b, height] of links) {
    addGlassSkybridge(THREE, group, mats, a, b, podiumY + height * SCALE);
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
    pos: [x, mass.userData.groundY + mass.userData.height + 1.85, z],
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
  root.add(buildGardens(THREE, mats, podiumY));
  root.add(buildCampusPlazas(THREE, data, mats, podiumY, helpers.onRoad));
  root.add(buildWaterfrontAmphitheatre(THREE, mats, podiumY));

  let buildingCount = 0;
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
    if (!site.podium) {
      roofLabels.push(parkLabel(site, mass));
      buildingCount += 1;
    }
  }

  root.add(buildSkybridges(THREE, mats, podiumY));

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
