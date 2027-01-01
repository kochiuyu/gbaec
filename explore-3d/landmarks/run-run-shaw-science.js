/**
 * Run Run Shaw Science Building (逸夫科學大樓 / H34) and its immediate
 * hillside edges. Sir Run Run Shaw Hall and Lady Shaw Building stay in
 * their own modules.
 *
 * Footprint follows Lands Department object 110401 and OSM way 107139044.
 * Facades follow Wikimedia Commons views, HF Chow's campus photographs,
 * and RMJM's completed Centralised Science Laboratories photographs:
 *   ribbed charcoal west tower, signed east tower, one concave fold of
 *   irregular coloured glass panels, white podium with a dark louvre
 *   band, and a glazed entrance looking onto trees.
 *
 * Surrounding slopes: Lands imagery, OSM cliff lines, CEDD C137 and the
 * ground photographs show tree cover, a paved road and a low masonry wall.
 * OSM marks the south bank as a cliff, but the photos show canopy rather
 * than an exposed rock face, so no rock cutting is drawn here.
 */
import { SCALE, surveyToScene, addMesh, box } from './survey-building.js';

function mat(THREE, color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.74,
    metalness: opts.metalness ?? 0.05,
    map: opts.map || null,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    depthWrite: opts.depthWrite ?? true,
    side: opts.side ?? THREE.FrontSide,
  });
}

function glass(THREE, color, opacity = 0.88) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.14,
    metalness: 0.18,
    transparent: opacity < 0.98,
    opacity,
    depthWrite: opacity >= 0.55,
    side: THREE.DoubleSide,
  });
}

function shapeFromXZ(THREE, pts, holes = []) {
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

function extrude(THREE, parent, pts, yBot, yTop, material, { cast = true, holes = [] } = {}) {
  const height = yTop - yBot;
  if (height <= 1e-4 || pts.length < 3) return null;
  const geo = new THREE.ExtrudeGeometry(shapeFromXZ(THREE, pts, holes), {
    depth: height,
    bevelEnabled: false,
    steps: 1,
  });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = yBot;
  return addMesh(parent, mesh, cast);
}

function ribbon(THREE, parent, pts, normals, yBot, yTop, material, facing = 1) {
  const n = pts.length;
  if (n < 2) return null;
  const positions = new Float32Array(n * 2 * 3);
  const normArr = new Float32Array(n * 2 * 3);
  const indices = [];
  for (let i = 0; i < n; i++) {
    const [x, z] = pts[i];
    const [nx, nz] = normals[i];
    positions[i * 6] = x;
    positions[i * 6 + 1] = yBot;
    positions[i * 6 + 2] = z;
    positions[i * 6 + 3] = x;
    positions[i * 6 + 4] = yTop;
    positions[i * 6 + 5] = z;
    normArr[i * 6] = facing * nx;
    normArr[i * 6 + 2] = facing * nz;
    normArr[i * 6 + 3] = facing * nx;
    normArr[i * 6 + 5] = facing * nz;
  }
  for (let i = 0; i < n - 1; i++) {
    const b0 = i * 2;
    const t0 = b0 + 1;
    const b1 = b0 + 2;
    const t1 = b0 + 3;
    if (facing >= 0) {
      indices.push(b0, t0, t1, b0, t1, b1);
    } else {
      indices.push(b0, b1, t1, b0, t1, t0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  geo.setIndex(indices);
  return addMesh(parent, new THREE.Mesh(geo, material), false);
}

function southCurtainMaterial(THREE) {
  if (typeof document === 'undefined') return glass(THREE, 0x2c6278, 0.94);
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  // Texture u=0 is the east tower. Photographs from the south show the
  // reverse order: blue and orange west bays, a green fold, then blue
  // east bays, with wider grey and clear panels rather than equal stripes.
  const westToEast = [
    [3, '#2a5f96'], [2, '#d4783a'], [2, '#c5d0d6'], [3, '#1e4a78'], [2, '#e6eef0'],
    [2, '#3d7eb0'], [3, '#c45a32'], [2, '#8aa0aa'], [3, '#2a5f96'], [2, '#dfe6ea'],
    [2, '#1e4a78'], [3, '#6aa0c4'], [2, '#d4783a'], [2, '#2f6f9c'],
    [3, '#2f8a55'], [2, '#3aa86a'], [3, '#1f6a44'], [2, '#7dcea0'], [2, '#246848'],
    [3, '#2f8a55'], [2, '#1f5c78'],
    [3, '#2a5f96'], [2, '#c5d0d6'], [3, '#3d7eb0'], [2, '#1e4a78'], [2, '#e6eef0'],
    [3, '#2f6f9c'], [2, '#d4783a'], [3, '#6aa0c4'], [2, '#8aa0aa'], [3, '#1e4a78'],
    [2, '#3d7eb0'], [2, '#cfd8de'], [3, '#2a5f96'], [2, '#1c303c'], [3, '#3d78b0'],
  ];
  const panels = westToEast.slice().reverse();
  const total = panels.reduce((sum, [w]) => sum + w, 0);
  let x = 0;
  for (const [w, color] of panels) {
    const pw = (w / total) * canvas.width;
    ctx.fillStyle = color;
    ctx.fillRect(x, 0, pw + 0.6, canvas.height);
    ctx.fillStyle = 'rgba(18, 22, 26, 0.55)';
    ctx.fillRect(x, 0, 2.2, canvas.height);
    x += pw;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.2,
    metalness: 0.16,
    side: THREE.DoubleSide,
  });
}

function curtain(THREE, parent, pts, normals, yBot, yTop, material) {
  const n = pts.length;
  if (n < 2) return null;
  const positions = new Float32Array(n * 2 * 3);
  const normArr = new Float32Array(n * 2 * 3);
  const uvs = new Float32Array(n * 2 * 2);
  const indices = [];
  for (let i = 0; i < n; i++) {
    const [x, z] = pts[i];
    const [nx, nz] = normals[i];
    const u = i / (n - 1);
    positions[i * 6] = x;
    positions[i * 6 + 1] = yBot;
    positions[i * 6 + 2] = z;
    positions[i * 6 + 3] = x;
    positions[i * 6 + 4] = yTop;
    positions[i * 6 + 5] = z;
    normArr[i * 6] = nx;
    normArr[i * 6 + 2] = nz;
    normArr[i * 6 + 3] = nx;
    normArr[i * 6 + 5] = nz;
    uvs[i * 4] = u;
    uvs[i * 4 + 1] = 0;
    uvs[i * 4 + 2] = u;
    uvs[i * 4 + 3] = 1;
  }
  for (let i = 0; i < n - 1; i++) {
    const b0 = i * 2;
    const t0 = b0 + 1;
    const b1 = b0 + 2;
    const t1 = b0 + 3;
    indices.push(b0, t0, t1, b0, t1, b1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return addMesh(parent, new THREE.Mesh(geo, material), false);
}

function signTexture(THREE, kind) {
  if (typeof document === 'undefined') {
    return mat(THREE, kind === 'east' ? 0x1a1c1e : 0xf2f3f4, { roughness: 0.55 });
  }
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (kind === 'east') {
    canvas.width = 256;
    canvas.height = 1024;
    ctx.fillStyle = '#1b1d20';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#f4f1e6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 28px "WenQuanYi Micro Hei", sans-serif';
    ctx.fillText('RUN RUN SHAW', 128, 48);
    ctx.font = '600 22px "WenQuanYi Micro Hei", sans-serif';
    ctx.fillText('SCIENCE BUILDING', 128, 82);
    ctx.font = '400 78px "WenQuanYi Micro Hei", "Droid Sans Fallback", sans-serif';
    [...'逸夫科學大樓'].forEach((ch, i) => ctx.fillText(ch, 128, 180 + i * 130));
  } else {
    canvas.width = 1024;
    canvas.height = 256;
    ctx.fillStyle = '#eceae3';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#1a1c1e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 78px "WenQuanYi Micro Hei", "Droid Sans Fallback", sans-serif';
    ctx.fillText('逸夫科學大樓', 512, 92);
    ctx.font = '600 36px "WenQuanYi Micro Hei", sans-serif';
    ctx.fillText('RUN RUN SHAW SCIENCE BUILDING', 512, 178);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.52, metalness: 0.04 });
}

function addTree(THREE, parent, mats, getGroundY, east, south, scale = 1) {
  const [x, z] = surveyToScene(east, south);
  const g = new THREE.Group();
  g.position.set(x, getGroundY(x, z), z);
  parent.add(g);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08 * scale, 0.12 * scale, 1.2 * scale, 6),
    mats.bark,
  );
  trunk.position.y = 0.6 * scale;
  trunk.castShadow = true;
  g.add(trunk);
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.92 * scale, 7, 6),
    scale > 1.08 ? mats.leafDark : mats.leaf,
  );
  crown.position.y = 1.52 * scale;
  crown.castShadow = true;
  g.add(crown);
}

export function buildRunRunShawScience(THREE, getGroundY) {
  const g = new THREE.Group();
  g.name = 'run-run-shaw-science-building';

  const charcoal = mat(THREE, 0x2a2d31, { roughness: 0.62, metalness: 0.08 });
  const charcoalLite = mat(THREE, 0x3a3e44, { roughness: 0.58, metalness: 0.1 });
  const rib = mat(THREE, 0x23262a, { roughness: 0.7 });
  const white = mat(THREE, 0xe8eaec, { roughness: 0.62 });
  const podium = mat(THREE, 0xf1f2f3, { roughness: 0.58 });
  const louvre = mat(THREE, 0x2c3136, { roughness: 0.55, metalness: 0.12 });
  const northWall = mat(THREE, 0xc5c8c4, { roughness: 0.7 });
  const roofDeck = mat(THREE, 0xb7bcc0, { roughness: 0.76 });
  const silver = mat(THREE, 0xd5d8dc, { roughness: 0.38, metalness: 0.28 });
  const granite = mat(THREE, 0xb7b1a6, { roughness: 0.82 });
  const graniteLite = mat(THREE, 0xcfc8bb, { roughness: 0.8 });
  const stoneWall = mat(THREE, 0x9a9488, { roughness: 0.88 });
  const darkGlass = glass(THREE, 0x1c2830, 0.92);
  const clearGlass = glass(THREE, 0x8aa0aa, 0.55);
  const leaf = mat(THREE, 0x4f7d3c, { roughness: 0.86 });
  const leafDark = mat(THREE, 0x3d682f, { roughness: 0.86 });
  const bark = mat(THREE, 0x6b4a2e, { roughness: 0.9 });
  const treeMats = { leaf, leafDark, bark };

  // Lands / OSM crescent, east tower at u=0, southwest tower at u=1.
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
    return { x, z, tx: dx / len, tz: dz / len, nx: dz / len, nz: -dx / len };
  }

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
      outer.push(offsetPt(c, outerFn(c, u), ext));
      inner.push(offsetPt(c, innerFn(c, u), ext));
    }
    return [...outer, ...inner.reverse()];
  }

  // One concave fold, deepest just west of centre. Negative because
  // a positive offset is the south face.
  function southWave(u) {
    const t = (u - 0.20) / 0.58;
    if (t <= 0 || t >= 1) return 0;
    return -2.4 * Math.sin(t * Math.PI);
  }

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

  const skirtBotY = minGroundY - 2.2;
  const upperBaseY = maxGroundY + 0.28;
  const podiumFloorY = upperBaseY - 3.15;
  const roofY = minGroundY + 40.4 * SCALE;
  const towerRoofY = roofY + 1.15;
  const SEGS = 40;
  const eastTowerU = 0.115;
  const westTowerU = 0.885;

  // Hillside retaining skirt under the podium.
  const skirtRing = stripRing(0, 1, SEGS, (c) => -c.hw - 0.16, (c) => c.hw + 0.16, 0.12);
  extrude(THREE, g, skirtRing, skirtBotY, podiumFloorY - 0.18, white, { cast: true });

  // White podium slab and dark louvre band, matching the Central Avenue photos.
  const podiumRing = stripRing(0, 1, SEGS, (c) => -c.hw - 0.34, (c, u) => c.hw + 0.38 + southWave(u), 0.22);
  extrude(THREE, g, podiumRing, podiumFloorY - 0.18, podiumFloorY + 0.08, podium, { cast: true });
  const podiumCore = stripRing(0, 1, SEGS, (c) => -c.hw - 0.08, (c, u) => c.hw + 0.08 + southWave(u), 0.08);
  extrude(THREE, g, podiumCore, podiumFloorY + 0.08, upperBaseY, podium, { cast: true });

  const louvreSouth = [];
  const louvreNorms = [];
  for (let i = 0; i <= 28; i++) {
    const u = 0.04 + 0.92 * (i / 28);
    const c = sampleCurve(u);
    louvreSouth.push(offsetPt(c, c.hw + 0.12 + southWave(u)));
    louvreNorms.push([c.nx, c.nz]);
  }
  ribbon(THREE, g, louvreSouth, louvreNorms, podiumFloorY + 1.15, upperBaseY - 0.42, louvre, 1);
  // White fascia under the glass, matching the Central Avenue photographs.
  const fasciaPts = [];
  const fasciaNorms = [];
  for (let i = 0; i <= 28; i++) {
    const u = 0.03 + 0.94 * (i / 28);
    const c = sampleCurve(u);
    fasciaPts.push(offsetPt(c, c.hw + 0.16 + southWave(u)));
    fasciaNorms.push([c.nx, c.nz]);
  }
  ribbon(THREE, g, fasciaPts, fasciaNorms, upperBaseY - 0.42, upperBaseY + 0.08, podium, 1);

  // Upper laboratory mass. End towers stay charcoal; the middle is the folded glass wall.
  const coreSouth = [];
  for (let i = 0; i <= SEGS; i++) {
    const u = i / SEGS;
    const c = sampleCurve(u);
    const south = (u > eastTowerU && u < westTowerU)
      ? c.hw - 0.18 + southWave(u)
      : c.hw + 0.04;
    coreSouth.push(offsetPt(c, south));
  }
  const coreNorth = [];
  for (let i = SEGS; i >= 0; i--) {
    const c = sampleCurve(i / SEGS);
    coreNorth.push(offsetPt(c, -c.hw));
  }
  extrude(THREE, g, [...coreSouth, ...coreNorth], upperBaseY, roofY, northWall, { cast: true });

  // Dark end towers, slightly taller than the lab roof.
  for (const [u0, u1, west] of [[0, eastTowerU + 0.01, false], [westTowerU - 0.01, 1, true]]) {
    const ring = stripRing(u0, u1, 8, (c) => -c.hw - 0.06, (c) => c.hw + 0.08, 0.04);
    extrude(THREE, g, ring, upperBaseY - 0.05, towerRoofY, charcoal, { cast: true });
    const cap = stripRing(u0, u1, 8, (c) => -c.hw - 0.12, (c) => c.hw + 0.14, 0.08);
    extrude(THREE, g, cap, towerRoofY, towerRoofY + 0.16, charcoalLite, { cast: false });
    // West tower photographs show an open dark frame above the ribbed shaft.
    if (west) {
      const frame = stripRing(u0 + 0.01, u1 - 0.01, 6, (c) => -c.hw + 0.15, (c) => c.hw - 0.15);
      const hole = stripRing(u0 + 0.025, u1 - 0.025, 6, (c) => -c.hw + 0.55, (c) => c.hw - 0.55);
      extrude(THREE, g, frame, towerRoofY + 0.16, towerRoofY + 1.35, charcoal, { cast: true, holes: [hole] });
    }
    // Horizontal rib courses on the west tower cladding.
    if (west) {
      for (let r = 0; r < 18; r++) {
        const y = upperBaseY + 0.35 + r * ((towerRoofY - upperBaseY - 0.5) / 18);
        const ribRing = stripRing(u0, u1, 8, (c) => c.hw + 0.08, (c) => c.hw + 0.14);
        extrude(THREE, g, ribRing, y, y + 0.045, rib, { cast: false });
      }
    }
    // Small punched windows on the tower ends and north return.
    const floors = 5;
    const storey = (roofY - upperBaseY - 1.1) / floors;
    for (let f = 0; f < floors; f++) {
      const yy = upperBaseY + 0.85 + (f + 0.5) * storey;
      const mid = sampleCurve((u0 + u1) / 2);
      const yawEnd = west ? Math.atan2(mid.tx, mid.tz) : Math.atan2(-mid.tx, -mid.tz);
      const [ex, ez] = offsetPt(mid, 0, west ? 0.1 : -0.1);
      const win = box(THREE, g, mid.hw * 0.9, storey * 0.28, 0.07, darkGlass, ex, yy, ez, false);
      win.rotation.y = yawEnd;
    }
  }

  // Continuous folded curtain of vertical coloured glass. Photographs show
  // a closed wall of thin fins, not a colonnade or an open rainbow grid.
  const glassU0 = eastTowerU + 0.012;
  const glassU1 = westTowerU - 0.012;
  const floors = 5;
  const sillH = 0.42;
  const headerH = 0.48;
  const clearBotY = upperBaseY + sillH;
  const clearTopY = roofY - headerH;
  const storeyH = (clearTopY - clearBotY) / floors;

  const backPts = [];
  const backNorms = [];
  const glassPts = [];
  for (let i = 0; i <= 64; i++) {
    const u = glassU0 + (glassU1 - glassU0) * (i / 64);
    const c = sampleCurve(u);
    const wave = southWave(u);
    backPts.push(offsetPt(c, c.hw - 0.28 + wave));
    glassPts.push(offsetPt(c, c.hw + 0.06 + wave));
    backNorms.push([c.nx, c.nz]);
  }
  ribbon(THREE, g, backPts, backNorms, clearBotY, clearTopY, darkGlass, 1);
  curtain(THREE, g, glassPts, backNorms, clearBotY, clearTopY, southCurtainMaterial(THREE));

  // White floor bands across the folded glass.
  for (let f = 0; f <= floors; f++) {
    const fy = clearBotY + f * storeyH;
    const band = [];
    const norms = [];
    for (let i = 0; i <= 64; i++) {
      const u = glassU0 + (glassU1 - glassU0) * (i / 64);
      const c = sampleCurve(u);
      band.push(offsetPt(c, c.hw + 0.1 + southWave(u)));
      norms.push([c.nx, c.nz]);
    }
    ribbon(THREE, g, band, norms, fy - 0.08, fy + 0.08, silver, 1);
  }

  // North elevation facing the Science Centre: grey wall and ribbon windows.
  const northPts = [];
  const northNorms = [];
  for (let i = 0; i <= SEGS; i++) {
    const c = sampleCurve(0.03 + 0.94 * (i / SEGS));
    northPts.push(offsetPt(c, -c.hw - 0.04));
    northNorms.push([c.nx, c.nz]);
  }
  for (let f = 0; f < floors; f++) {
    const yy = clearBotY + (f + 0.5) * storeyH;
    ribbon(THREE, g, northPts, northNorms, yy - storeyH * 0.22, yy + storeyH * 0.22, darkGlass, -1);
  }

  // North entrance core, canopy and steps facing the Science Centre.
  const northCore = stripRing(0.43, 0.57, 8, (c) => -c.hw - 1.42, (c) => -c.hw + 0.2);
  extrude(THREE, g, northCore, skirtBotY, roofY - 0.4, northWall, { cast: true });
  const coreMid = sampleCurve(0.5);
  const coreYaw = Math.atan2(-coreMid.nx, -coreMid.nz);
  const [edx, edz] = offsetPt(coreMid, -coreMid.hw - 1.46);
  const northDoor = box(THREE, g, 3.5, 2.3, 0.1, darkGlass, edx, upperBaseY + 1.18, edz, false);
  northDoor.rotation.y = coreYaw;
  const [ecx, ecz] = offsetPt(coreMid, -coreMid.hw - 2.2);
  const canopy = box(THREE, g, 4.8, 0.16, 1.55, silver, ecx, upperBaseY + 2.48, ecz, true);
  canopy.rotation.y = coreYaw;
  const stepFootGy = Math.min(
    getGroundY(...offsetPt(sampleCurve(0.455), -sampleCurve(0.455).hw - 3.6)),
    getGroundY(...offsetPt(coreMid, -coreMid.hw - 3.6)),
    getGroundY(...offsetPt(sampleCurve(0.545), -sampleCurve(0.545).hw - 3.6)),
  );
  const landingBotY = stepFootGy - 1.6;
  const landingRing = stripRing(0.452, 0.548, 6, (c) => -c.hw - 2.45, (c) => -c.hw - 1.38);
  extrude(THREE, g, landingRing, landingBotY, upperBaseY - 0.06, graniteLite, { cast: true });
  const stepMidGy = getGroundY(...offsetPt(coreMid, -coreMid.hw - 3.6));
  const totalRise = Math.max(0.6, upperBaseY - 0.06 - stepMidGy);
  for (let s = 0; s < 5; s++) {
    const t0 = s / 5;
    const t1 = (s + 1) / 5;
    const stepTop = upperBaseY - 0.06 - t1 * totalRise;
    const sRing = stripRing(0.460, 0.540, 4, (c) => -c.hw - 2.45 - t1 * 1.2, (c) => -c.hw - 2.45 - t0 * 1.2);
    extrude(THREE, g, sRing, landingBotY, stepTop, s % 2 ? granite : graniteLite, { cast: false });
  }

  // Roof deck, parapet and modest plant on the lab roof; dark caps already on the towers.
  const roofRing = stripRing(eastTowerU, westTowerU, SEGS, (c) => -c.hw + 0.05, (c) => c.hw - 0.05);
  extrude(THREE, g, roofRing, roofY, roofY + 0.12, roofDeck, { cast: false });
  const parapet = stripRing(eastTowerU, westTowerU, SEGS, (c) => -c.hw, (c) => c.hw, 0.04);
  const parapetHole = stripRing(eastTowerU + 0.02, westTowerU - 0.02, SEGS, (c) => -c.hw + 0.38, (c) => c.hw - 0.38);
  extrude(THREE, g, parapet, roofY + 0.1, roofY + 0.52, northWall, { cast: true, holes: [parapetHole] });
  const plant = stripRing(0.28, 0.46, 8, (c) => -c.hw * 0.42, (c) => c.hw * 0.36);
  extrude(THREE, g, plant, roofY + 0.12, roofY + 1.55, northWall, { cast: true });
  const plant2 = stripRing(0.58, 0.72, 8, (c) => -c.hw * 0.36, (c) => c.hw * 0.3);
  extrude(THREE, g, plant2, roofY + 0.12, roofY + 1.22, podium, { cast: true });

  // Signs sit proud of the tower face, cap and west-tower ribs.
  const eastTower = sampleCurve(0.04);
  const eastYaw = Math.atan2(eastTower.nx, eastTower.nz);
  const [ebx, ebz] = offsetPt(eastTower, eastTower.hw + 0.22);
  const eastBack = box(THREE, g, 1.28, 5.55, 0.06, charcoal, ebx, roofY - 4.4, ebz, false);
  eastBack.rotation.y = eastYaw;
  const eastSign = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 5.4), signTexture(THREE, 'east'));
  const [esx, esz] = offsetPt(eastTower, eastTower.hw + 0.28);
  eastSign.position.set(esx, roofY - 4.4, esz);
  eastSign.rotation.y = eastYaw;
  addMesh(g, eastSign, false);

  const westTower = sampleCurve(0.96);
  const westYaw = Math.atan2(westTower.nx, westTower.nz);
  const [wbx, wbz] = offsetPt(westTower, westTower.hw + 0.24);
  const westBack = box(THREE, g, 4.78, 1.28, 0.08, mat(THREE, 0xe7e4dc, { roughness: 0.55 }), wbx, towerRoofY - 0.85, wbz, false);
  westBack.rotation.y = westYaw;
  const westSign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15), signTexture(THREE, 'west'));
  const [wsx, wsz] = offsetPt(westTower, westTower.hw + 0.32);
  westSign.position.set(wsx, towerRoofY - 0.85, wsz);
  westSign.rotation.y = westYaw;
  addMesh(g, westSign, false);

  return g;
}

export function buildRunRunShawSurroundings(THREE, getGroundY) {
  const g = new THREE.Group();
  g.name = 'run-run-shaw-science-surroundings';
  const leaf = mat(THREE, 0x4f7d3c, { roughness: 0.86 });
  const leafDark = mat(THREE, 0x3d682f, { roughness: 0.86 });
  const bark = mat(THREE, 0x6b4a2e, { roughness: 0.9 });
  const stoneWall = mat(THREE, 0x9a9488, { roughness: 0.88 });
  const treeMats = { leaf, leafDark, bark };

  // Vegetated south verge between the podium and Central Avenue.
  // Photographs show trees here, not bare rock. Keep the carriageway clear.
  const vergeTrees = [
    [404.0, 1813.2, 1.05], [398.0, 1812.6, 0.98], [392.0, 1813.0, 1.12],
    [386.0, 1813.6, 1.02], [380.0, 1814.4, 1.08], [374.5, 1815.4, 0.96],
    [368.0, 1817.2, 1.1], [360.0, 1820.4, 1.04], [354.0, 1823.6, 1.14],
    [348.0, 1826.8, 1.08], [342.0, 1830.0, 1.02], [338.0, 1832.4, 1.12],
    [332.0, 1836.6, 1.06], [328.0, 1840.5, 1.16], [322.5, 1848.0, 1.08],
    [318.0, 1852.4, 1.02],
  ];
  for (const [e, s, sc] of vergeTrees) addTree(THREE, g, treeMats, getGroundY, e, s, sc);

  // Wooded CEDD slope C137 south of Central Avenue. Cover is trees, not rock.
  const slopeTrees = [
    [338, 1862, 1.28], [348, 1868, 1.22], [360, 1864, 1.32], [372, 1866, 1.18],
    [386, 1862, 1.26], [400, 1858, 1.2], [414, 1856, 1.12], [426, 1860, 1.08],
    [330, 1876, 1.3], [346, 1882, 1.24], [362, 1880, 1.28], [378, 1878, 1.22],
    [394, 1874, 1.18], [408, 1872, 1.16], [424, 1870, 1.1], [344, 1874, 1.14],
    [356, 1872, 1.2], [368, 1874, 1.16], [382, 1870, 1.22], [396, 1868, 1.12],
    [412, 1866, 1.08], [352, 1888, 1.18], [370, 1886, 1.14], [388, 1884, 1.1],
    [334, 1868, 1.16], [342, 1870, 1.22], [350, 1876, 1.12], [364, 1868, 1.18],
    [376, 1864, 1.14], [390, 1864, 1.2], [404, 1862, 1.1], [418, 1864, 1.06],
    [336, 1884, 1.2], [358, 1890, 1.16], [380, 1890, 1.12], [400, 1882, 1.08],
  ];
  for (const [e, s, sc] of slopeTrees) addTree(THREE, g, treeMats, getGroundY, e, s, sc);

  // West woodland beside the Engineering Bridge stairs.
  for (const [e, s, sc] of [[308, 1812, 1.1], [304, 1822, 1.18], [300, 1832, 1.05], [312, 1804, 0.95]]) {
    addTree(THREE, g, treeMats, getGroundY, e, s, sc);
  }

  // Low stone wall on the building side of Central Avenue, outside the
  // carriageway and sidewalk. Length is along local X, so yaw follows that axis.
  // The bend tightens until the podium meets the sidewalk, so the wall
  // stops there and resumes on the east verge instead of crossing the road.
  const wallRuns = [
    [[328.4, 1843.2], [336.2, 1843.6], [347.8, 1843.0], [353.6, 1842.8], [353.8, 1834.8], [353.9, 1827.6]],
    [[365.6, 1813.4], [376.0, 1812.2], [386.0, 1811.1], [392.5, 1810.4]],
  ];
  for (const wallPts of wallRuns) for (let i = 1; i < wallPts.length; i++) {
    const [e0, s0] = wallPts[i - 1];
    const [e1, s1] = wallPts[i];
    const [x0, z0] = surveyToScene(e0, s0);
    const [x1, z1] = surveyToScene(e1, s1);
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    const len = Math.hypot(x1 - x0, z1 - z0);
    const y = getGroundY(mx, mz);
    const wall = box(THREE, g, len + 0.04, 0.72, 0.28, stoneWall, mx, y + 0.36, mz, true);
    wall.rotation.y = Math.atan2(-(z1 - z0), x1 - x0);
  }

  return g;
}
