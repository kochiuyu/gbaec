/**
 * Lady Shaw Building (邵逸夫夫人樓, H24).
 * Roof garden sits at University Mall / R/F. Occupied floors drop down
 * the south slope. Survey footprint keeps the sawtooth east and west wings.
 */
import { ENGINEERING_LANDING, LADY_SHAW_RF } from '../bridge-levels.js';
import {
  SCALE, surveyToScene, seatSurveyMass, addSurveySkirt, extrudeLocalRing, box,
} from './survey-building.js';

const COURT = [[229, 1817], [229, 1795], [265, 1795], [265, 1817]];

function mat(THREE, color, opts = {}) {
  const material = new THREE.MeshStandardMaterial({
    color, roughness: opts.roughness ?? 0.72, metalness: opts.metalness ?? 0.04,
  });
  if (opts.transparent) {
    material.transparent = true;
    material.opacity = opts.opacity;
    material.depthWrite = opts.depthWrite;
  }
  return material;
}

function glass(THREE, color, opacity = 0.86) {
  return mat(THREE, color, { roughness: 0.16, metalness: 0.22, transparent: true, opacity, depthWrite: opacity >= 0.55 });
}

function cyl(THREE, parent, rTop, rBot, h, material, x, y, z, segs = 14, cast = true) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function localOf(hall, east, south) {
  const [x, z] = surveyToScene(east, south);
  return [x - hall.position.x, z - hall.position.z];
}

function addFace(THREE, hall, ring, i, winding) {
  const [x, z] = ring[i];
  const [u, v] = ring[(i + 1) % ring.length];
  const span = Math.hypot(u - x, v - z);
  const face = new THREE.Group();
  face.position.set((x + u) / 2, 0, (z + v) / 2);
  face.rotation.y = Math.atan2(winding * (v - z), winding * (x - u));
  hall.add(face);
  return { face, span };
}

function ringWinding(ring, inner) {
  return (inner ? -1 : 1) * Math.sign(ring.reduce((sum, [x, z], i) => {
    const [u, v] = ring[(i + 1) % ring.length];
    return sum + x * v - z * u;
  }, 0));
}

function edgeKind(ring, i) {
  const a = ring[i], b = ring[(i + 1) % ring.length];
  const midE = (a[0] + b[0]) / 2, midS = (a[1] + b[1]) / 2;
  const de = Math.abs(b[0] - a[0]), ds = Math.abs(b[1] - a[1]);
  if (midS > 1832 && de > 20) return 'south';
  if (midE > 275 && midS > 1822 && ds > de) return 'se';
  if (midE < 219 && midS > 1822 && ds > de) return 'sw';
  if (midS < 1778 && de > 20) return 'north';
  if (midE > 275.4 && midS > 1788 && midS < 1822) return 'east-tooth';
  if (midE < 218.6 && midS > 1788 && midS < 1822) return 'west-tooth';
  return 'plain';
}

function porthole(THREE, face, mats, x, y, r, hood) {
  const pane = cyl(THREE, face, r, r, 0.1, mats.glassDark, x, y, 0.08, 24, false);
  pane.rotation.x = Math.PI / 2;
  const rim = cyl(THREE, face, r + 0.08, r + 0.08, 0.06, mats.white, x, y, 0.04, 24, false);
  rim.rotation.x = Math.PI / 2;
  if (hood) {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(r + 0.16, r + 0.16, 0.34, 20, 1, false, 0, Math.PI),
      mats.shade,
    );
    cap.rotation.z = Math.PI / 2;
    cap.rotation.y = Math.PI / 2;
    cap.position.set(x, y + r * 0.08, 0.2);
    cap.castShadow = true;
    face.add(cap);
  }
}

function southBay(THREE, face, mats, span, h, lower) {
  const bays = Math.max(10, Math.round(span / 1.35));
  const step = (span - 0.5) / bays;
  const upper = h - lower;
  const pitch = upper / 4;
  box(THREE, face, span, lower, 0.12, mats.mauve, 0, lower / 2, 0.05);
  box(THREE, face, span + 0.3, 0.16, 0.7, mats.white, 0, lower + 0.02, 0.28);
  for (let floor = 0; floor < 4; floor++) {
    const y = lower + floor * pitch;
    for (let j = 0; j < bays; j++) {
      const x = step * (j - (bays - 1) / 2);
      box(THREE, face, step * 0.7, pitch * 0.62, 0.05, mats.reveal, x, y + pitch * 0.5, 0.04, false);
      box(THREE, face, step * 0.58, pitch * 0.5, 0.05, mats.glass, x, y + pitch * 0.5, 0.08, false);
      const fin = box(THREE, face, 0.14, pitch * 0.96, 1.05, mats.white, x - step * 0.42, y + pitch * 0.5, 0.52);
      fin.rotation.y = 0.48;
      box(THREE, face, step * 0.84, 0.09, 0.78, mats.shade, x + 0.06, y + pitch * 0.88, 0.42, false);
      box(THREE, face, step * 0.84, 0.055, 0.62, mats.shade, x + 0.06, y + pitch * 0.74, 0.34, false);
    }
    box(THREE, face, span, 0.1, 0.16, mats.white, 0, y + pitch - 0.03, 0.08);
  }
}

function northFront(THREE, face, mats, span, h, hall, getGroundY) {
  const [lx, lz] = localOf(hall, 253.2, 1776);
  const grade = getGroundY(hall.position.x + lx, hall.position.z + lz) - hall.position.y;
  const sill = Math.max(0.4, grade);
  const visible = Math.max(1.6, h - sill);
  box(THREE, face, span, Math.min(h, sill + 0.15), 0.1, mats.mauve, 0, Math.min(h, sill + 0.15) / 2, 0.04);
  // Car-park / lift-lobby bay on the north frontage, east of the bridge.
  const doorX = lx - face.position.x;
  box(THREE, face, 3.2, 2.05, 0.08, mats.glassDark, doorX, sill + 1.05, 0.08, false);
  box(THREE, face, 3.6, 0.12, 0.9, mats.white, doorX, sill + 2.16, 0.42);
  box(THREE, face, 0.12, 2.05, 0.12, mats.white, doorX - 1.7, sill + 1.05, 0.12);
  box(THREE, face, 0.12, 2.05, 0.12, mats.white, doorX + 1.7, sill + 1.05, 0.12);
  const bands = Math.max(1, Math.round(visible / 1.45));
  for (let floor = 0; floor < bands; floor++) {
    const y = sill + 0.35 + floor * (visible - 0.4) / bands;
    if (y > h - 0.45) break;
    box(THREE, face, span - 0.6, 0.72, 0.06, mats.glass, 0, y + 0.4, 0.07, false);
    box(THREE, face, span, 0.1, 0.14, mats.white, 0, y + 0.9, 0.08);
  }
}

function sawtoothFace(THREE, face, mats, span, h, lower, outward, west) {
  if (span < 0.35) return;
  const pitch = (h - lower) / 4;
  box(THREE, face, Math.max(0.18, span - 0.04), h - 0.25, 0.06, mats.glass, 0, h / 2 + 0.05, 0.06, false);
  if (outward) {
    // Leave headroom above the west stair alongside the projecting fins.
    const start = west ? lower + pitch : 0;
    box(THREE, face, 0.2, h - start - 0.08, 1.28, mats.white, span * 0.22, (h + start) / 2, 0.66);
  } else {
    box(THREE, face, Math.max(0.16, span * 0.7), 0.08, 0.22, mats.shade, 0, lower + 0.2, 0.14, false);
  }
  for (let floor = 0; floor < 4; floor++) {
    const y = lower + floor * pitch;
    box(THREE, face, Math.max(0.16, span * 0.72), 0.06, 0.34, mats.shade, 0, y + pitch * 0.84, 0.18, false);
  }
}

function endWallSE(THREE, face, mats, span, h) {
  box(THREE, face, span, h, 0.1, mats.white, 0, h / 2, 0.04);
  const r = 0.7;
  for (let i = 0; i < 4; i++) {
    porthole(THREE, face, mats, (i - 1.5) * Math.min(1.7, span / 5), h - 1.45, r, false);
  }
  for (let row = 0; row < 3; row++) {
    const y = 2.15 + row * 1.55;
    box(THREE, face, span * 0.78, 0.12, 0.55, mats.shade, 0, y + 0.72, 0.3);
    box(THREE, face, span * 0.78, 0.07, 0.42, mats.shade, 0, y + 0.54, 0.24, false);
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * Math.min(1.2, span / 6);
      box(THREE, face, 0.09, 1.05, 0.12, mats.fin, x, y, 0.1, false);
      box(THREE, face, 0.78, 0.88, 0.05, mats.glass, x, y, 0.07, false);
    }
  }
}

function endWallSW(THREE, face, mats, span, h) {
  box(THREE, face, span, h, 0.1, mats.white, 0, h / 2, 0.04);
  porthole(THREE, face, mats, -0.95, h - 1.5, 0.66, true);
  porthole(THREE, face, mats, 0.95, h - 1.5, 0.66, true);
  for (let row = 0; row < 3; row++) {
    const y = 2.05 + row * 1.5;
    box(THREE, face, span * 0.74, 0.12, 0.52, mats.shade, 0, y + 0.66, 0.28);
    box(THREE, face, span * 0.74, 0.07, 0.4, mats.shade, 0, y + 0.5, 0.22, false);
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * Math.min(1.15, span / 5);
      box(THREE, face, 0.09, 1.0, 0.12, mats.fin, x, y, 0.1, false);
      box(THREE, face, 0.72, 0.84, 0.05, mats.glass, x, y, 0.07, false);
    }
  }
}

function courtFace(THREE, face, mats, span, h) {
  if (span < 1.2) return;
  box(THREE, face, span, h, 0.08, mats.white, 0, h / 2, 0.03);
  const pitch = h / 5;
  for (let floor = 0; floor < 5; floor++) {
    const y = floor * pitch;
    box(THREE, face, span - 0.7, 0.52, 0.04, mats.glassLite, 0, y + pitch * 0.55, 0.07, false);
    box(THREE, face, span, 0.07, 0.1, mats.fin, 0, y + pitch - 0.05, 0.08);
  }
}

function ribbon(THREE, garden, hall, mats, points, width, y, material, walk) {
  for (let i = 0; i < points.length - 1; i++) {
    const [e0, s0] = points[i], [e1, s1] = points[i + 1];
    const [x0, z0] = localOf(hall, e0, s0);
    const [x1, z1] = localOf(hall, e1, s1);
    const len = Math.hypot(x1 - x0, z1 - z0);
    const slab = box(THREE, garden, width, 0.05, len + 0.05, material, (x0 + x1) / 2, y, (z0 + z1) / 2, false);
    slab.rotation.y = Math.atan2(x1 - x0, z1 - z0);
    if (walk) slab.userData.walkDeck = 'terrace';
  }
}

function loopPath(cx, cs, rx, rs, n = 56) {
  const path = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    const pinch = 1 - 0.08 * Math.max(0, -Math.sin(t));
    path.push([cx + Math.cos(t) * rx * pinch, cs + Math.sin(t) * rs]);
  }
  return path;
}

function addRoofGarden(THREE, hall, mats, site, h) {
  const garden = new THREE.Group();
  garden.name = 'lady-shaw-roof-garden';
  garden.position.y = h;
  hall.add(garden);

  const local = hall.userData.local;
  const deck = extrudeLocalRing(THREE, local, 0.1, mats.deck, false, hall.userData.courts);
  deck.position.y = 0.01;
  deck.userData.walkDeck = 'terrace';
  garden.add(deck);

  const lawns = [
    [246, 1785.4, 34, 9.2],
    [246, 1827.0, 36, 8.0],
    [222.4, 1806, 8.2, 18.5],
    [272.2, 1806, 7.6, 18],
    [232, 1788, 8, 5],
    [262, 1788, 8, 5],
  ];
  for (const [e, s, w, d] of lawns) {
    const [x, z] = localOf(hall, e, s);
    const lawn = box(THREE, garden, w * SCALE, 0.06, d * SCALE, mats.lawn, x, 0.1, z, false);
    lawn.userData.walkDeck = 'terrace';
  }

  const path = loopPath(247, 1806, 23.2, 17.4);
  ribbon(THREE, garden, hall, mats, path, 1.15, 0.13, mats.path, true);
  const gravel = loopPath(247, 1806, 21.4, 15.7);
  ribbon(THREE, garden, hall, mats, gravel, 0.32, 0.12, mats.gravel, false);

  const court = COURT;
  for (let i = 0; i < court.length; i++) {
    const a = court[i], b = court[(i + 1) % court.length];
    const [x0, z0] = localOf(hall, a[0], a[1]);
    const [x1, z1] = localOf(hall, b[0], b[1]);
    const len = Math.hypot(x1 - x0, z1 - z0);
    const rail = box(THREE, garden, 0.08, 0.78, len, mats.rail, (x0 + x1) / 2, 0.5, (z0 + z1) / 2, false);
    rail.rotation.y = Math.atan2(x1 - x0, z1 - z0);
    const cap = box(THREE, garden, 0.12, 0.07, len, mats.white, (x0 + x1) / 2, 0.92, (z0 + z1) / 2, false);
    cap.rotation.y = rail.rotation.y;
    for (let k = 0; k <= Math.floor(len / 1.1); k++) {
      const t = k / Math.max(1, Math.floor(len / 1.1));
      box(THREE, garden, 0.07, 0.78, 0.07, mats.rail, x0 + (x1 - x0) * t, 0.5, z0 + (z1 - z0) * t, false);
    }
  }

  for (let i = 0; i < site.roofSurvey.length; i++) {
    const a = site.roofSurvey[i], b = site.roofSurvey[(i + 1) % site.roofSurvey.length];
    if (Math.min(a[1], b[1]) < 1778 && Math.max(a[0], b[0]) > 236 && Math.min(a[0], b[0]) < 256) continue;
    const [x0, z0] = localOf(hall, a[0], a[1]);
    const [x1, z1] = localOf(hall, b[0], b[1]);
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.45) continue;
    const rail = box(THREE, garden, 0.06, 0.58, len, mats.rail, (x0 + x1) / 2, 0.4, (z0 + z1) / 2, false);
    rail.rotation.y = Math.atan2(x1 - x0, z1 - z0);
  }

  const [px, pz] = localOf(hall, 245.7, 1779.4);
  const pavilion = new THREE.Group();
  pavilion.position.set(px, 0, pz);
  garden.add(pavilion);
  const pad = box(THREE, pavilion, 5.0, 0.08, 4.2, mats.path, 0, 0.12, 0, false);
  pad.userData.walkDeck = 'terrace';
  box(THREE, pavilion, 5.2, 0.12, 4.4, mats.white, 0, 2.42, 0);
  box(THREE, pavilion, 4.7, 1.85, 0.07, mats.glassLite, 0, 1.28, 2.05, false);
  box(THREE, pavilion, 4.7, 1.85, 0.07, mats.glassLite, 0, 1.28, -2.05, false);
  box(THREE, pavilion, 0.07, 1.85, 4.0, mats.glassLite, 2.4, 1.28, 0, false);
  box(THREE, pavilion, 0.07, 1.85, 4.0, mats.glassLite, -2.4, 1.28, 0, false);
  for (const x of [-2.35, 2.35]) {
    for (const z of [-2.0, 2.0]) box(THREE, pavilion, 0.12, 2.25, 0.12, mats.white, x, 1.18, z);
  }

  const [nx, nz] = localOf(hall, 221.6, 1782.4);
  cyl(THREE, garden, 1.7, 1.7, 0.1, mats.path, nx, 0.13, nz, 28, false);
  cyl(THREE, garden, 1.15, 1.15, 0.08, mats.lawn, nx, 0.18, nz, 28, false);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    box(THREE, garden, 0.07, 0.52, 0.07, mats.rail, nx + Math.cos(a) * 1.7, 0.4, nz + Math.sin(a) * 1.7, false);
  }

  const [ex, ez] = localOf(hall, 280.2, 1778.8);
  const shell = cyl(THREE, garden, 3.3, 3.3, 0.09, mats.path, ex, 0.13, ez, 22, false);
  shell.scale.z = 0.7;
  shell.userData.walkDeck = 'terrace';

  const [lx, lz] = localOf(hall, 252.8, 1828.6);
  box(THREE, garden, 3.8, 1.75, 2.7, mats.white, lx, 0.98, lz);
  box(THREE, garden, 4.3, 0.14, 3.15, mats.white, lx, 1.94, lz);
  box(THREE, garden, 1.25, 1.3, 0.07, mats.glassDark, lx, 0.78, lz - 1.32, false);

  const [mx, mz] = localOf(hall, 236.2, 1828.4);
  box(THREE, garden, 4.4, 1.05, 2.5, mats.white, mx, 0.64, mz);
  box(THREE, garden, 4.6, 0.1, 2.7, mats.deck, mx, 1.22, mz);

  return garden;
}

function addColonnade(THREE, hall, mats, getGroundY) {
  const lower = 2.35;
  for (let e = 220; e <= 274; e += 3.6) {
    const [x, z] = localOf(hall, e, 1836.6);
    const gy = getGroundY(hall.position.x + x, hall.position.z + z) - hall.position.y;
    const height = Math.max(1.7, lower - gy);
    cyl(THREE, hall, 0.24, 0.26, height, mats.white, x, gy + height / 2, z, 14);
  }
  for (let s = 1820; s <= 1834; s += 3.5) {
    const [x, z] = localOf(hall, 213.2, s);
    const gy = getGroundY(hall.position.x + x, hall.position.z + z) - hall.position.y;
    const height = Math.max(1.7, lower - gy);
    cyl(THREE, hall, 0.24, 0.26, height, mats.white, x, gy + height / 2, z, 14);
  }
  const [sx, sz] = localOf(hall, 247, 1835.8);
  box(THREE, hall, 31.5, 0.16, 1.5, mats.white, sx, lower, sz);
}

function addExitD(THREE, hall, mats) {
  const [x, z] = localOf(hall, 277.6, 1830.2);
  const sill = ENGINEERING_LANDING - hall.position.y;
  const door = new THREE.Group();
  door.position.set(x, 0, z);
  door.rotation.y = Math.PI / 2;
  hall.add(door);
  box(THREE, door, 2.3, 2.25, 0.1, mats.glassDark, 0, sill + 1.15, 0.1, false);
  box(THREE, door, 2.3, .06, .07, mats.white, 0, sill + 1.54, .18);
  box(THREE, door, .055, 1.54, .07, mats.white, 0, sill + .77, .18);
  for (const side of [-1,1]) {
    box(THREE, door, .025, .34, .06, mats.white, side * .12, sill + .61, .19);
  }
  box(THREE, door, 2.7, 0.12, 0.95, mats.white, 0, sill + 2.38, 0.44);
  box(THREE, door, 0.12, 2.25, 0.12, mats.white, -1.2, sill + 1.15, 0.12);
  box(THREE, door, 0.12, 2.25, 0.12, mats.white, 1.2, sill + 1.15, 0.12);
}

export function buildLadyShaw(THREE, mats, getGroundY, site) {
  const palette = {
    white: mat(THREE, 0xf4f5f3, { roughness: 0.6 }),
    mauve: mat(THREE, 0x8a838a, { roughness: 0.78 }),
    shade: mat(THREE, 0x2f363b, { roughness: 0.52 }),
    fin: mat(THREE, 0xe7e9e6, { roughness: 0.58 }),
    reveal: mat(THREE, 0x3d474c, { roughness: 0.5 }),
    glass: glass(THREE, 0x4a6a78, 0.88),
    glassDark: glass(THREE, 0x1d3038, 0.92),
    glassLite: glass(THREE, 0x9ec0cc, 0.5),
    deck: mat(THREE, 0xd5d1c8, { roughness: 0.82 }),
    path: mat(THREE, 0xf0ece4, { roughness: 0.74 }),
    lawn: mats.lawn,
    gravel: mat(THREE, 0x5c5954, { roughness: 0.92 }),
    rail: mat(THREE, 0xf7f7f5, { roughness: 0.42, metalness: 0.14 }),
  };

  const hall = seatSurveyMass(THREE, getGroundY, site.roofSurvey, 2);
  hall.name = site.id;
  const h = site.h * SCALE;
  const base = LADY_SHAW_RF - h;
  hall.position.y = base;
  const { ground, local } = hall.userData;
  const courts = [COURT].map((ring) => ring.map(([e, s]) => localOf(hall, e, s)));
  hall.userData.courts = courts;
  addSurveySkirt(THREE, hall, mats, local, { ...ground, maxY: base }, 1);

  const lower = 2.35;
  hall.add(extrudeLocalRing(THREE, local, lower, palette.mauve, true, courts));
  const upper = extrudeLocalRing(THREE, local, h - lower - 0.08, palette.white, true, courts);
  upper.position.y = lower;
  hall.add(upper);

  const survey = site.roofSurvey;
  const winding = ringWinding(local, false);
  local.forEach((_, i) => {
    const { face, span } = addFace(THREE, hall, local, i, winding);
    const kind = edgeKind(survey, i);
    if (kind === 'south') southBay(THREE, face, palette, span, h, lower);
    else if (kind === 'se') endWallSE(THREE, face, palette, span, h);
    else if (kind === 'sw') endWallSW(THREE, face, palette, span, h);
    else if (kind === 'north') northFront(THREE, face, palette, span, h, hall, getGroundY);
    else if (kind === 'east-tooth' || kind === 'west-tooth') {
      const a = survey[i], b = survey[(i + 1) % survey.length];
      const midE = (a[0] + b[0]) / 2;
      const outward = kind === 'east-tooth' ? midE > 277.3 : midE < 216.4;
      sawtoothFace(THREE, face, palette, span, h, lower, outward, kind === 'west-tooth');
    } else if (span >= 1.1) {
      box(THREE, face, span, h - 0.15, 0.06, palette.white, 0, h / 2, 0.04);
    }
  });

  const innerWinding = ringWinding(courts[0], true);
  courts[0].forEach((_, i) => {
    const { face, span } = addFace(THREE, hall, courts[0], i, innerWinding);
    courtFace(THREE, face, palette, span, h);
  });

  const [cx, cz] = localOf(hall, 247, 1806);
  box(THREE, hall, 19.2 * SCALE, 0.08, 11.4 * SCALE, palette.path, cx, 0.06, cz, false);
  box(THREE, hall, 7.4 * SCALE, 0.05, 3.8 * SCALE, palette.lawn, cx, 0.11, cz, false);

  addRoofGarden(THREE, hall, palette, site, h);
  addColonnade(THREE, hall, palette, getGroundY);
  addExitD(THREE, hall, palette);
  return hall;
}
