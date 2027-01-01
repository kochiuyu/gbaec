/**
 * William M.W. Mong Engineering Building (ERB / H32) and its immediate
 * podium, west skybridge dressing, forecourt and hillside edges.
 * Ho Sin-Hang stays in chung-chi-academic.js and is not rebuilt here.
 */
import {
  SCALE, surveyToScene, buildHillsideHall, box,
} from './survey-building.js';

// OSM 135311816, snapped west onto ERB's east wall so the Phase II wing reads attached.
export const MONG_PODIUM_RING = [
  [409.9, 1884.2], [380.3, 1890.3], [379.9, 1886.4],
  [368.15, 1885.8], [368.15, 1879.7], [408.2, 1874.1],
];

function mat(THREE, color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.78,
    metalness: opts.metalness ?? 0.04,
    ...opts.extra,
  });
}

function glass(THREE, color, opacity = 0.86) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.16,
    metalness: 0.22,
    transparent: opacity < 0.98,
    opacity,
    depthWrite: opacity >= 0.55,
  });
}

export function mongEngineeringMats(THREE) {
  return {
    pier: mat(THREE, 0x90959a, { roughness: 0.7 }),
    pierDeep: mat(THREE, 0x8a8f94, { roughness: 0.72 }),
    cornice: mat(THREE, 0x8e9398, { roughness: 0.68 }),
    spandrel: mat(THREE, 0x9aa0a4, { roughness: 0.74 }),
    spandrelLite: mat(THREE, 0xedf0f2, { roughness: 0.62 }),
    panel: mat(THREE, 0xe6eaee, { roughness: 0.64 }),
    panelCool: mat(THREE, 0xdde3e7, { roughness: 0.66 }),
    core: mat(THREE, 0xeef1f4, { roughness: 0.58 }),
    coreJoint: mat(THREE, 0xd5dbe0, { roughness: 0.62 }),
    charcoal: mat(THREE, 0x2c3136, { roughness: 0.55 }),
    teal: glass(THREE, 0x3f847c, 0.9),
    tealLite: glass(THREE, 0x468b82, 0.86),
    tealDeep: glass(THREE, 0x3b7d75, 0.92),
    recess: glass(THREE, 0x1d3332, 0.94),
    interior: mat(THREE, 0x24302f, { roughness: 0.88 }),
    mullion: mat(THREE, 0xf4f6f8, { roughness: 0.38, metalness: 0.12 }),
    annex: mat(THREE, 0xf2f4f6, { roughness: 0.6 }),
    roof: mat(THREE, 0xc9ced2, { roughness: 0.8 }),
    roofLite: mat(THREE, 0xd8dde0, { roughness: 0.78 }),
    solar: mat(THREE, 0x1b2836, { roughness: 0.38, metalness: 0.28 }),
    plant: mat(THREE, 0xb7bec3, { roughness: 0.7 }),
    bridgeWhite: mat(THREE, 0xf3f5f7, { roughness: 0.52 }),
    bridgeGlass: glass(THREE, 0xc5ddd8, 0.42),
    pave: mat(THREE, 0xcfc8bb, { roughness: 0.9 }),
    paveLite: mat(THREE, 0xddd6c8, { roughness: 0.88 }),
    curb: mat(THREE, 0xe8e4dc, { roughness: 0.76 }),
    bay: mat(THREE, 0xf0eee8, { roughness: 0.7 }),
    rail: mat(THREE, 0xf2f3f4, { roughness: 0.5 }),
    leaf: mat(THREE, 0x6f9a58, { roughness: 0.86 }),
    leafDark: mat(THREE, 0x5d8a4c, { roughness: 0.86 }),
    bark: mat(THREE, 0x6b4a2e, { roughness: 0.9 }),
    canopy: mat(THREE, 0x7a2430, { roughness: 0.48, metalness: 0.12 }),
    podium: mat(THREE, 0xe4e8eb, { roughness: 0.66 }),
    podiumTrim: mat(THREE, 0x8f959a, { roughness: 0.7 }),
  };
}

function mongFloorY(k, landing, height, below, floors, lower) {
  const level = 2;
  return k <= level ? lower * k / level
    : k < below ? lower + (landing - lower) * (k - level) / (below - level)
    : landing + (height - landing) * (k - below) / (floors - below);
}

function paintWindowBand(THREE, face, erb, width, y, pitch, x, pane) {
  const bandH = pitch * 0.52;
  const bandY = y + pitch * 0.58;
  box(THREE, face, width, bandH, 0.08, pane, x, bandY, 0.07, false);
  const cols = Math.max(2, Math.round(width / 1.15));
  for (let j = 0; j <= cols; j++) {
    const mx = x + width * (j / cols - 0.5);
    box(THREE, face, 0.055, bandH + 0.02, 0.07, erb.mullion, mx, bandY, 0.12, false);
  }
  box(THREE, face, width, 0.045, 0.07, erb.mullion, x, bandY, 0.13, false);
}

function paintGridFloor(THREE, face, erb, span, y, pitch, kind, pane, skipCenter = false) {
  const pierW = 0.72;
  const inset = 0.18;
    if (kind === 'south') {
    const bay = (span - pierW * 4) / 3;
    const xs = [
      -span / 2 + pierW + bay / 2,
      0,
      span / 2 - pierW - bay / 2,
    ];
    for (let b = 0; b < 3; b++) {
      if (skipCenter && b === 1) continue;
      const spandrel = b === 1 ? erb.spandrelLite : erb.spandrel;
      box(THREE, face, bay - 0.06, pitch * 0.36, 0.18, spandrel, xs[b], y + pitch * 0.2, 0.11);
      paintWindowBand(THREE, face, erb, bay - 0.12, y, pitch, xs[b], pane);
    }
    for (const x of [-span / 2 + pierW / 2, -bay / 2 - pierW / 2, bay / 2 + pierW / 2, span / 2 - pierW / 2]) {
      box(THREE, face, pierW, pitch, 0.42, erb.pier, x, y + pitch / 2, 0.18);
    }
    return;
  }
  const wall = kind === 'west' ? erb.spandrel : erb.panelCool;
  box(THREE, face, span - inset, pitch * 0.34, 0.16, wall, 0, y + pitch * 0.2, 0.1);
  paintWindowBand(THREE, face, erb, span - 0.42, y, pitch, 0, pane);
  const bays = Math.max(2, Math.round(span / 3.4));
  for (let j = 0; j <= bays; j++) {
    const x = (span - 0.3) * (j / bays - 0.5);
    box(THREE, face, 0.28, pitch, 0.34, erb.pier, x, y + pitch / 2, 0.16);
  }
}

function paintSouthSpecial(THREE, face, erb, span, y, pitch, floorspan) {
  const pierW = 0.72;
  const bay = (span - pierW * 4) / 3;
  if (floorspan === 'glass') {
    box(THREE, face, bay - 0.1, pitch * 1.94, 0.12, erb.tealLite, 0, y + pitch * 0.97, 0.16, false);
    const cols = Math.max(3, Math.round((bay - 0.2) / 1.05));
    for (let j = 0; j <= cols; j++) {
      const mx = (bay - 0.2) * (j / cols - 0.5);
      box(THREE, face, 0.06, pitch * 1.92, 0.08, erb.mullion, mx, y + pitch * 0.97, 0.24, false);
    }
    box(THREE, face, bay - 0.12, 0.06, 0.08, erb.mullion, 0, y + pitch, 0.25, false);
    box(THREE, face, bay + 0.08, 0.16, 0.28, erb.spandrelLite, 0, y + pitch * 1.96, 0.18);
    return;
  }
  // The survey shell stays solid, so the recess is a shaded exterior
  // shadow box: projecting cheeks, floor plates, glass rails and inner glazing.
  const openH = pitch * 1.92;
  const openY = y + pitch * 0.96;
  box(THREE, face, bay - 0.18, openH, 0.08, erb.interior, 0, openY, 0.05, false);
  for (const t of [0.34, 1.18]) {
    const gy = y + pitch * t;
    box(THREE, face, bay - 0.78, pitch * 0.46, 0.06, erb.tealDeep, 0, gy, 0.12, false);
    const cols = 4;
    for (let j = 0; j <= cols; j++) {
      box(THREE, face, 0.045, pitch * 0.46, 0.05, erb.mullion, (bay - 0.86) * (j / cols - 0.5), gy, 0.16, false);
    }
  }
  box(THREE, face, 0.24, openH, 1.18, erb.pierDeep, -(bay - 0.06) / 2, openY, 0.58);
  box(THREE, face, 0.24, openH, 1.18, erb.pierDeep, (bay - 0.06) / 2, openY, 0.58);
  box(THREE, face, bay + 0.12, 0.16, 1.22, erb.spandrelLite, 0, y + openH + 0.02, 0.6);
  box(THREE, face, bay - 0.28, 0.1, 1.05, erb.spandrelLite, 0, y + 0.08, 0.52);
  for (const t of [0.62, 1.28]) {
    const fy = y + pitch * t;
    box(THREE, face, bay - 0.42, 0.08, 0.92, erb.panel, 0, fy, 0.5);
    box(THREE, face, bay - 0.5, 0.42, 0.04, erb.bridgeGlass, 0, fy + 0.28, 0.92, false);
    box(THREE, face, bay - 0.5, 0.04, 0.05, erb.mullion, 0, fy + 0.5, 0.94, false);
  }
}

function paintMongSign(ctx, canvas, kind) {
  ctx.fillStyle = kind === 'core' ? '#eef1f4' : '#f4f6f7';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#243036';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (kind === 'core') {
    ctx.font = '700 108px "WenQuanYi Micro Hei", "Noto Sans CJK TC", "Droid Sans Fallback", sans-serif';
    [...'蒙民偉工程學大樓'].forEach((ch, i) => ctx.fillText(ch, 148, 78 + i * 112));
    ctx.font = '700 54px "WenQuanYi Micro Hei", "Noto Sans CJK TC", "Droid Sans Fallback", sans-serif';
    ctx.fillStyle = '#12191d';
    ['William', 'M.W. Mong', 'Engineering', 'Building'].forEach((line, i) => {
      ctx.fillText(line, 428, 286 + i * 68);
    });
  } else {
    ctx.font = '700 64px "WenQuanYi Micro Hei", "Noto Sans CJK TC", "Droid Sans Fallback", sans-serif';
    ctx.fillText('蒙民偉工程學大樓', canvas.width / 2, 72);
    ctx.font = '600 34px "WenQuanYi Micro Hei", "Noto Sans CJK TC", sans-serif';
    ctx.fillText('William M.W. Mong Engineering Building', canvas.width / 2, 148);
  }
}

function mongSignMaterial(THREE, kind) {
  if (typeof document === 'undefined') {
    return mat(THREE, 0xeef1f4, { roughness: 0.58 });
  }
  const canvas = document.createElement('canvas');
  canvas.width = kind === 'core' ? 640 : 1024;
  canvas.height = kind === 'core' ? 980 : 220;
  const ctx = canvas.getContext('2d');
  paintMongSign(ctx, canvas, kind);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const material = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.58, metalness: 0.03,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const redraw = () => {
    paintMongSign(ctx, canvas, kind);
    tex.needsUpdate = true;
  };
  if (document.fonts?.load) {
    Promise.all([
      document.fonts.load('700 108px "WenQuanYi Micro Hei"'),
      document.fonts.load('700 54px "WenQuanYi Micro Hei"'),
      document.fonts.load('700 64px "WenQuanYi Micro Hei"'),
    ]).then(redraw).catch(() => {});
  }
  return material;
}

function addWestCore(THREE, hall, erb, x, z, height, extra, signed) {
  const core = new THREE.Group();
  core.position.set(x, 0, z);
  hall.add(core);
  const w = 3.55;
  const d = 3.85;
  const top = height + extra;
  box(THREE, core, w, top, d, erb.core, 0, top / 2, 0);
  for (let y = 1.1; y < top - 0.4; y += 1.35) {
    box(THREE, core, w + 0.02, 0.035, d + 0.02, erb.coreJoint, 0, y, 0, false);
  }
  // Signature west face looks toward SHB. Keep the two charcoal window
  // columns on the left/centre so the upper-right stays a solid sign wall.
  for (const z of [-1.05, -0.38]) {
    box(THREE, core, 0.08, top - 2.6, 0.28, erb.charcoal, -w / 2 - 0.03, top / 2 - 0.15, z, false);
    for (let k = 0; k < 12; k++) {
      box(THREE, core, 0.06, 0.38, 0.2, erb.tealDeep, -w / 2 - 0.08, 1.6 + k * 2.4, z, false);
    }
  }
  for (const x of [-0.92, -0.42]) {
    box(THREE, core, 0.28, top - 2.6, 0.08, erb.charcoal, x, top / 2 - 0.15, d / 2 + 0.03, false);
    for (let k = 0; k < 12; k++) {
      box(THREE, core, 0.2, 0.38, 0.06, erb.tealDeep, x, 1.6 + k * 2.4, d / 2 + 0.08, false);
    }
  }
  box(THREE, core, w + 0.22, 0.26, d + 0.22, erb.core, 0, top + 0.1, 0);
  if (signed) {
    const westMat = mongSignMaterial(THREE, 'core');
    westMat.side = THREE.DoubleSide;
    const westSign = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 2.63), westMat);
    westSign.position.set(-w / 2 - 0.045, top - 4.35, 0.82);
    // Face west toward SHB. A +PI/2 turn shows the back of the canvas.
    westSign.rotation.y = -Math.PI / 2;
    westSign.castShadow = false;
    westSign.userData.noBatch = true;
    core.add(westSign);
    const southSign = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 2.94), mongSignMaterial(THREE, 'core'));
    southSign.position.set(0.62, top - 4.45, d / 2 + 0.045);
    southSign.castShadow = false;
    southSign.userData.noBatch = true;
    core.add(southSign);
  }
  return core;
}

function mongFacade(THREE, face, erb, mats, span, height, i, landing, site, along, lower) {
  const floors = site.floors;
  const below = 8;
  const pane = erb.teal;
  const door = i === 7;
  const entrance = i === 11;
  const south = i === 10;
  const west = i >= 5 && i <= 9;
  const kind = south ? 'south' : west ? 'west' : 'side';

  box(THREE, face, span, 0.28, 0.55, erb.cornice, 0, height + 0.02, 0.12, false);

  if (span < 2.4) {
    box(THREE, face, span, height, 0.16, erb.panel, 0, height / 2, 0.06);
    return;
  }

  for (let k = 0; k < floors; k++) {
    const y = mongFloorY(k, landing, height, below, floors, lower);
    const pitch = mongFloorY(k + 1, landing, height, below, floors, lower) - y;
    const bridge = door && k === below;
    const entry = entrance && k === 2;
    const open = bridge || entry;

    if (south && (k === 3 || k === 4)) {
      paintGridFloor(THREE, face, erb, span, y, pitch, 'south', pane, true);
      if (k === 3) paintSouthSpecial(THREE, face, erb, span, y, pitch, 'recess');
      continue;
    }
    if (south && (k === 5 || k === 6)) {
      paintGridFloor(THREE, face, erb, span, y, pitch, 'south', pane, true);
      if (k === 5) paintSouthSpecial(THREE, face, erb, span, y, pitch, 'glass');
      continue;
    }

    paintGridFloor(THREE, face, erb, span, y, pitch, kind, pane);

    if (open) {
      const portal = bridge ? along : entrance ? -3.65 : 0;
      const pane = box(THREE, face, 3.23, 1.87, 0.09, mats.glassDark, portal, y + 0.94, 0.22, false);
      if (bridge) pane.name = 'mong-bridge-door';
      else if (entry) pane.name = 'mong-east-door';
      box(THREE, face, 0.08, 1.85, 0.09, erb.mullion, portal, y + 0.93, 0.31, false);
    }
  }

  if (entrance) {
    const y = mongFloorY(2, landing, height, below, floors, lower) + 2.17;
    box(THREE, face, 6.8, 0.13, 1.54, erb.canopy, -3.65, y, 0.74);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.72), mongSignMaterial(THREE, 'entry'));
    sign.position.set(-3.65, y - 1.55, 0.2);
    sign.castShadow = false;
    face.add(sign);
  }
}

function mongRoof(THREE, hall, site, erb) {
  const h = site.h * SCALE;
  box(THREE, hall, 17.2, 0.07, 20.4, erb.roofLite, 0.4, h + 0.05, 0.2, false);

  // Eastern half of the roof carries the dark solar field.
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 8; j++) {
      const panel = box(THREE, hall, 1.42, 0.08, 1.9, erb.solar, 3.3 + i * 1.55, h + 0.18, -7.2 + j * 2.02, false);
      panel.rotation.x = -0.16;
    }
  }

  box(THREE, hall, 4.4, 1.15, 3.1, erb.plant, -2.6, h + 0.62, -1.4);
  box(THREE, hall, 3.2, 0.85, 2.3, erb.plant, -3.4, h + 0.46, 2.6);
  box(THREE, hall, 2.1, 0.7, 1.7, erb.panel, -1.2, h + 0.38, 3.4);
  box(THREE, hall, 4.6, 0.12, 3.3, erb.cornice, -2.6, h + 1.26, -1.4);

  // Stepped west roof terrace under the taller cores.
  box(THREE, hall, 4.6, 0.2, 9.2, erb.roof, -6.8, h + 0.14, 1.4);
}

function addSouthAnnex(THREE, hall, erb, getGroundY, height) {
  const annex = new THREE.Group();
  hall.add(annex);
  const samples = [];
  for (const e of [338.4, 345.2, 352.2, 359.2, 366.0]) {
    for (const s of [1917.6, 1920.2, 1922.9]) {
      const [x, z] = surveyToScene(e, s);
      samples.push(getGroundY(x, z));
    }
  }
  const low = Math.min(...samples);
  const high = Math.max(...samples);
  const bottom = low - hall.position.y - 0.18;
  const top = high - hall.position.y + 1.42;
  const rise = top - bottom;
  const [cx, cz] = surveyToScene(352.2, 1920.2);
  const lx = cx - hall.position.x;
  const lz = cz - hall.position.z;
  const depth = 3.7;
  box(THREE, annex, 15.8, rise, depth, erb.annex, lx, (bottom + top) / 2, lz);
  box(THREE, annex, 16.1, 0.12, depth + 0.22, erb.annex, lx, top + 0.05, lz);
  const southZ = lz + depth / 2 + 0.03;
  for (let j = 0; j < 7; j++) {
    const east = 340.4 + j * 3.9;
    const [wx, wz] = surveyToScene(east, 1922.7);
    const ground = getGroundY(wx, wz) - hall.position.y;
    const wy = Math.min(top - 0.52, Math.max(bottom + 0.72, ground + 0.7));
    box(THREE, annex, 1.35, 0.78, 0.08, erb.teal, wx - hall.position.x, wy, southZ, false);
  }
  box(THREE, annex, 4.7, 1.02, 0.1, erb.annex, lx, top + 0.58, southZ, false);
  const entrySign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.88), mongSignMaterial(THREE, 'entry'));
  entrySign.position.set(lx, top + 0.58, southZ + 0.06);
  entrySign.castShadow = false;
  annex.add(entrySign);
}

export function buildMongEngineering(THREE, mats, getGroundY, site, deckY, ends, eastDoor) {
  const erb = mongEngineeringMats(THREE);
  const hall = buildHillsideHall(THREE, mats, getGroundY, site, erb.panel, (face, span, h, i) => {
    const landing = deckY - face.parent.position.y;
    const lower = eastDoor - face.parent.position.y;
    const door = i === 7;
    const baseZ = face.parent.position.z + face.position.z;
    const targetZ = surveyToScene(334, 1889.8)[1];
    const along = door ? (baseZ - targetZ) / Math.sin(face.rotation.y) : 0;
    if (door) {
      ends.push([
        face.parent.position.x + Math.cos(face.rotation.y) * along + face.position.x,
        targetZ,
      ]);
    }
    mongFacade(THREE, face, erb, mats, span, h, i, landing, site, along, lower);
  });

  const pitch = site.h * SCALE / site.floors;
  addWestCore(THREE, hall, erb, -8.15, -5.35, site.h * SCALE, pitch * 1.45, false);
  addWestCore(THREE, hall, erb, -8.15, 11.15, site.h * SCALE, pitch * 1.3, true);
  mongRoof(THREE, hall, site, erb);
  addSouthAnnex(THREE, hall, erb, getGroundY, site.h * SCALE);
  hall.userData.erbMats = erb;
  return hall;
}

export function dressEngineeringFootbridge(THREE, mats, erb, bridge, length) {
  // Replace the earlier grey fittings with a clean white enclosed span.
  // Keep the walk deck mesh so landing indexers still find walkDeck.
  const keep = [];
  for (const child of [...bridge.children]) {
    if (child.userData.walkDeck) {
      child.material = erb.bridgeWhite;
      keep.push(child);
    } else {
      bridge.remove(child);
    }
  }
  box(THREE, bridge, 2.62, 0.28, length, erb.bridgeWhite, 0, -0.16, 0);
  box(THREE, bridge, 2.7, 0.12, length, erb.bridgeWhite, 0, 2.42, 0);
  box(THREE, bridge, 2.48, 0.18, length, erb.bridgeWhite, 0, 0.12, 0);
  for (const side of [-1, 1]) {
    const x = side * 1.16;
    box(THREE, bridge, 0.06, 2.22, length, erb.bridgeGlass, x, 1.22, 0, false);
    const posts = Math.max(6, Math.round(length / 1.15));
    for (let k = 0; k <= posts; k++) {
      box(THREE, bridge, 0.07, 2.22, 0.07, erb.bridgeWhite, x, 1.22, (k / posts - 0.5) * length, false);
    }
  }
}

function addTree(THREE, parent, erb, getGroundY, east, south, scale = 1) {
  const [x, z] = surveyToScene(east, south);
  const g = new THREE.Group();
  g.position.set(x, getGroundY(x, z), z);
  parent.add(g);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * scale, 0.13 * scale, 1.15 * scale, 6), erb.bark);
  trunk.position.y = 0.58 * scale;
  trunk.castShadow = true;
  g.add(trunk);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.85 * scale, 7, 6), scale > 1.05 ? erb.leafDark : erb.leaf);
  crown.position.y = 1.45 * scale;
  crown.castShadow = true;
  g.add(crown);
}

function paveSlope(THREE, parent, getGroundY, east0, south0, east1, south1, material, step = 1.4, skirt = true) {
  const cols = Math.max(1, Math.round(Math.abs(east1 - east0) / step));
  const rows = Math.max(1, Math.round(Math.abs(south1 - south0) / step));
  const positions = [];
  const indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const east = east0 + (east1 - east0) * i / cols;
      const south = south0 + (south1 - south0) * j / rows;
      const [x, z] = surveyToScene(east, south);
      positions.push(x, getGroundY(x, z) + 0.045, z);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i;
      const b = a + 1;
      const c = a + cols + 1;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  parent.add(mesh);
  if (skirt) paveSkirt(THREE, parent, getGroundY, east0, south0, east1, south1, material);
  return mesh;
}

function paveSkirt(THREE, parent, getGroundY, east0, south0, east1, south1, material) {
  const skirtMat = material.clone();
  skirtMat.side = THREE.DoubleSide;
  const edges = [
    [east0, south0, east1, south0],
    [east1, south0, east1, south1],
    [east1, south1, east0, south1],
    [east0, south1, east0, south0],
  ];
  for (const [e0, s0, e1, s1] of edges) {
    const steps = Math.max(2, Math.round(Math.hypot(e1 - e0, s1 - s0) / 0.7));
    const positions = [];
    const indices = [];
    for (let i = 0; i <= steps; i++) {
      const east = e0 + (e1 - e0) * i / steps;
      const south = s0 + (s1 - s0) * i / steps;
      const [x, z] = surveyToScene(east, south);
      const y = getGroundY(x, z);
      positions.push(x, y + 0.05, z, x, y - 0.42, z);
    }
    for (let i = 0; i < steps; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, skirtMat);
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
}

function paveCurb(THREE, parent, getGroundY, east0, south0, east1, south1, material) {
  const steps = Math.max(2, Math.round(Math.hypot(east1 - east0, south1 - south0) / 1.6));
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const e = east0 + (east1 - east0) * (t0 + t1) / 2;
    const s = south0 + (south1 - south0) * (t0 + t1) / 2;
    const [x, z] = surveyToScene(e, s);
    const len = Math.hypot(east1 - east0, south1 - south0) / steps * SCALE;
    const curb = box(THREE, parent, len + 0.04, 0.22, 0.22, material, x, getGroundY(x, z) + 0.16, z, false);
    curb.rotation.y = Math.atan2(-(south1 - south0), east1 - east0);
  }
}

export function buildMongSurroundings(THREE, mats, getGroundY) {
  const erb = mongEngineeringMats(THREE);
  const group = new THREE.Group();
  group.name = 'mong-engineering-surroundings';
  group.userData.noBatch = true;

  const podiumSite = {
    id: 'mong-engineering-podium-wing',
    roofSurvey: MONG_PODIUM_RING,
    h: 7.8,
    floors: 2,
  };
  const podium = buildHillsideHall(THREE, mats, getGroundY, podiumSite, erb.podium, (face, span, h) => {
    box(THREE, face, span, 0.16, 0.28, erb.podiumTrim, 0, h + 0.04, 0.08, false);
    const pitch = h / 2;
    for (let k = 0; k < 2; k++) {
      const y = k * pitch;
      box(THREE, face, span - 0.3, pitch * 0.42, 0.08, erb.teal, 0, y + pitch * 0.55, 0.07, false);
      const cols = Math.max(2, Math.round(span / 1.4));
      for (let j = 0; j <= cols; j++) {
        box(THREE, face, 0.05, pitch * 0.42, 0.06, erb.mullion, (span - 0.3) * (j / cols - 0.5), y + pitch * 0.55, 0.12, false);
      }
      box(THREE, face, span, 0.12, 0.18, erb.podiumTrim, 0, y + 0.08, 0.1);
    }
  });
  group.add(podium);
  const roofH = podiumSite.h * SCALE;
  for (let i = 0; i < 4; i++) {
    box(THREE, podium, 1.55, 0.08, 2.05, erb.solar, 1.4 + (i % 2) * 1.8, roofH + 0.12, -1.3 + Math.floor(i / 2) * 2.25, false);
  }
  box(THREE, podium, 1.7, 0.62, 1.3, erb.plant, -2.2, roofH + 0.36, 0.4);

  // Terrain-following paving so the hillside triangles cannot cut the slabs.
  // Tuck the north lip under the annex, then carry a readable plaza south
  // toward the service road without crossing the carriageway.
  paveSlope(THREE, group, getGroundY, 338.4, 1922.55, 364.6, 1928.55, erb.paveLite, 0.8);
  paveCurb(THREE, group, getGroundY, 338.3, 1928.62, 364.5, 1928.62, erb.curb);
  paveCurb(THREE, group, getGroundY, 338.3, 1922.7, 338.3, 1928.62, erb.curb);
  paveCurb(THREE, group, getGroundY, 364.5, 1922.7, 364.5, 1928.62, erb.curb);
  // Outdoor apron at the surveyed pin, south of the Phase II wall.
  // Keep the seam on the verge and stop before the service-road carriageway.
  paveSlope(THREE, group, getGroundY, 368.35, 1886.95, 374.55, 1892.55, erb.pave, 0.45, false);
  for (let i = 0; i < 3; i++) {
    const east = 369.05 + i * 1.85;
    paveSlope(THREE, group, getGroundY, east, 1887.45, east + 0.1, 1891.95, erb.bay, 0.45, false);
  }
  paveSlope(THREE, group, getGroundY, 372.35, 1892.4, 376.55, 1895.85, erb.pave, 0.4, false);
  paveCurb(THREE, group, getGroundY, 368.22, 1886.82, 368.22, 1892.48, erb.curb);
  paveCurb(THREE, group, getGroundY, 374.68, 1886.82, 374.68, 1892.28, erb.curb);
  paveCurb(THREE, group, getGroundY, 368.22, 1886.82, 374.68, 1886.82, erb.curb);
  paveCurb(THREE, group, getGroundY, 372.35, 1895.98, 376.55, 1895.98, erb.curb);
  paveCurb(THREE, group, getGroundY, 376.68, 1892.55, 376.68, 1895.98, erb.curb);
  paveCurb(THREE, group, getGroundY, 372.22, 1892.55, 372.22, 1895.98, erb.curb);

  // Low white rails along the south forecourt and north embankment.
  for (const [e0, s0, e1, s1] of [
    [338.4, 1928.85, 364.4, 1928.85],
    [338.2, 1869.4, 356.5, 1869.4],
  ]) {
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const e = e0 + (e1 - e0) * i / steps;
      const s = s0 + (s1 - s0) * i / steps;
      const [x, z] = surveyToScene(e, s);
      const y = getGroundY(x, z);
      box(THREE, group, 0.08, 0.92, 0.08, erb.rail, x, y + 0.46, z);
      if (i < steps) {
        const e2 = e0 + (e1 - e0) * (i + 0.5) / steps;
        const s2 = s0 + (s1 - s0) * (i + 0.5) / steps;
        const [x2, z2] = surveyToScene(e2, s2);
        const len = Math.hypot(e1 - e0, s1 - s0) / steps * SCALE;
        const rail = box(THREE, group, len, 0.06, 0.06, erb.rail, x2, getGroundY(x2, z2) + 0.86, z2, false);
        rail.rotation.y = Math.atan2(-(s1 - s0), e1 - e0);
      }
    }
  }

  // The north walkway ends at node 755 on the north-east jog. Keep that
  // deck untouched and close the last gap with a short porch, door and rails.
  addNorthPortal(THREE, group, erb, mats);

  const trees = [
    [318, 1956, 1.05], [328, 1960, 1.1], [378, 1954, 1.05], [386, 1948, 0.95],
    [314, 1944, 0.9], [390, 1938, 0.9],
    [326, 1854, 1.1], [322, 1848, 1.15], [338, 1846, 1.05], [372, 1848, 1.0],
    [416, 1868, 1.05], [418, 1878, 1.0],
    [414, 1888, 0.9], [322, 1892, 1.15], [323, 1906, 1.0],
  ];
  for (const [e, s, sc] of trees) addTree(THREE, group, erb, getGroundY, e, s, sc);

  return group;
}

function addNorthPortal(THREE, group, erb, mats) {
  // The drawn deck of 136995431 stops short of the north wall. Close that
  // last gap on the walkway centreline and keep the surveyed graph untouched.
  const deck = 32.82;
  const [ax, az] = surveyToScene(359.55, 1869.55);
  const [bx, bz] = surveyToScene(360.05, 1874.35);
  const length = Math.hypot(bx - ax, bz - az);
  const porch = new THREE.Group();
  porch.position.set((ax + bx) / 2, deck, (az + bz) / 2);
  porch.rotation.y = Math.atan2(bx - ax, bz - az);
  group.add(porch);
  box(THREE, porch, 1.62, 0.12, length, erb.bridgeWhite, 0, 0.02, 0);
  box(THREE, porch, 1.78, 0.1, length * 0.78, erb.bridgeWhite, 0, 2.42, length * 0.06);
  box(THREE, porch, 1.42, 2.18, 0.08, mats.glassDark, 0, 1.14, length / 2 - 0.06, false);
  box(THREE, porch, 0.07, 2.12, 0.07, erb.mullion, 0, 1.12, length / 2 - 0.01, false);
  for (const side of [-0.74, 0.74]) {
    box(THREE, porch, 0.07, 1.02, length, erb.rail, side, 0.54, 0, false);
    box(THREE, porch, 0.07, 0.06, length, erb.rail, side, 1.06, 0, false);
  }
}
