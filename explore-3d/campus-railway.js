/**
 * Continuous MTR East Rail Line through the CUHK campus, plus University Station
 * connections that sit beside the Rev 91 hero model.
 *
 * Survey frame matches campus.js / walkthrough.js:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 *
 * Track centre-line samples come from harbour-dispatch East Rail geometry
 * (east/south Explorer metres). Inside the Rev 91 station tile the line blends
 * onto the approved hero rails so the corridor stays seamless.
 */
import * as THREE from 'three';

const SCALE = 0.55;
const ANCHOR = [636, 2529];
const CYT_SCENE = [0, 50];

const TRACK_SEP = 1.45;
const RAIL_HALF = 0.42;
const BALLAST_HALF = 2.85;
const FORMATION_HALF = 4.55;
const REV91_RAIL_Y = 3.2;
const HERO_Z0 = -58.2;
const HERO_Z1 = 43.4;
const BLEND = 78;

/** harbour-dispatch East Rail Line through the CUHK campus window. */
const EAL_SURVEY = [
  [-170, 684], [-85, 780], [85, 868], [408, 1077], [577, 1197], [675, 1270],
  [721, 1312], [768, 1367], [803, 1413], [838, 1475], [869, 1546], [890, 1620],
  [900, 1670], [906, 1727], [907, 1810], [903, 1849], [892, 1913], [877, 1962],
  [867, 1986], [842, 2031], [820, 2064], [794, 2094], [685, 2199], [643, 2243],
  [615, 2282], [590, 2332], [578, 2368], [568, 2415], [565, 2462], [566, 2493],
  [569, 2519], [578, 2561], [590, 2596], [605, 2629], [620, 2666], [628, 2685],
  [639, 2710], [664, 2770], [672, 2796], [682, 2844],
];

/** Rev 91 University Station rail centre-line, scene units. */
const REV91_RAIL = [
  [-14.1, -58.2], [-19.2, -46.8], [-24.7, -31.0], [-27.0, -21.9], [-28.1, -15.7],
  [-29.0, -10.2], [-29.7, -4.1], [-30.1, 1.5], [-30.4, 9.3], [-29.6, 19.1],
  [-28.5, 26.6], [-26.9, 35.1], [-25.1, 43.4],
];

const STATION_EXITS = [
  { id: 'A', east: 556, south: 2379, side: -1, label: 'Exit A' },
  { id: 'C', east: 569, south: 2337, side: -1, label: 'Exit C' },
  { id: 'D', east: 636, south: 2223, side: 1, label: 'Exit D' },
];

function surveyToSceneDefault(east, south) {
  return [
    CYT_SCENE[0] + (east - ANCHOR[0]) * SCALE,
    CYT_SCENE[1] + (south - ANCHOR[1]) * SCALE,
  ];
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function polyLen(pts) {
  let L = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    L += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  }
  return L;
}

function samplePoly(pts, s) {
  let remain = Math.max(0, s);
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0];
    const dz = pts[i + 1][1] - pts[i][1];
    const len = Math.hypot(dx, dz) || 1e-6;
    if (remain <= len || i === pts.length - 2) {
      const u = clamp(remain / len, 0, 1);
      return {
        x: pts[i][0] + dx * u,
        z: pts[i][1] + dz * u,
        yaw: Math.atan2(dx, dz),
        tx: dx / len,
        tz: dz / len,
      };
    }
    remain -= len;
  }
  const n = pts.length - 1;
  const dx = pts[n][0] - pts[n - 1][0];
  const dz = pts[n][1] - pts[n - 1][1];
  const len = Math.hypot(dx, dz) || 1e-6;
  return { x: pts[n][0], z: pts[n][1], yaw: Math.atan2(dx, dz), tx: dx / len, tz: dz / len };
}

function closestOnPoly(pts, x, z) {
  let best = { d: Infinity, x: pts[0][0], z: pts[0][1], yaw: 0, s: 0 };
  let walked = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0];
    const az = pts[i][1];
    const dx = pts[i + 1][0] - ax;
    const dz = pts[i + 1][1] - az;
    const len2 = dx * dx + dz * dz || 1e-9;
    const u = clamp(((x - ax) * dx + (z - az) * dz) / len2, 0, 1);
    const px = ax + dx * u;
    const pz = az + dz * u;
    const d = Math.hypot(x - px, z - pz);
    if (d < best.d) {
      const len = Math.sqrt(len2);
      best = { d, x: px, z: pz, yaw: Math.atan2(dx, dz), s: walked + u * len };
    }
    walked += Math.sqrt(len2);
  }
  return best;
}

function catmullRom(pts, samplesPerSeg = 10) {
  if (pts.length < 2) return pts.map((p) => [p[0], p[1]]);
  const curve = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(p[0], 0, p[1])),
    false,
    'catmullrom',
    0.15,
  );
  const n = Math.max(8, (pts.length - 1) * samplesPerSeg);
  const out = [];
  for (let i = 0; i <= n; i++) {
    const v = curve.getPoint(i / n);
    out.push([v.x, v.z]);
  }
  return out;
}

function densify(pts, step) {
  const length = polyLen(pts);
  const n = Math.max(2, Math.ceil(length / step));
  const out = [];
  for (let i = 0; i <= n; i++) {
    const p = samplePoly(pts, (length * i) / n);
    out.push(p);
  }
  return out;
}

function blendWeight(z) {
  if (z >= HERO_Z0 && z <= HERO_Z1) return 1;
  if (z < HERO_Z0 && z > HERO_Z0 - BLEND) return 1 - (HERO_Z0 - z) / BLEND;
  if (z > HERO_Z1 && z < HERO_Z1 + BLEND) return 1 - (z - HERO_Z1) / BLEND;
  return 0;
}

function makeMaterials() {
  return {
    ballast: new THREE.MeshStandardMaterial({ color: 0x6d675e, roughness: 0.96 }),
    shoulder: new THREE.MeshStandardMaterial({ color: 0x8a8174, roughness: 0.92 }),
    formation: new THREE.MeshStandardMaterial({ color: 0x9a9184, roughness: 0.9 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xc5c0b6, roughness: 0.78 }),
    retain: new THREE.MeshStandardMaterial({ color: 0xb7b1a6, roughness: 0.84 }),
    rail: new THREE.MeshStandardMaterial({ color: 0xb7bec4, metalness: 0.86, roughness: 0.28 }),
    sleeper: new THREE.MeshStandardMaterial({ color: 0xcfc8bb, roughness: 0.72 }),
    mast: new THREE.MeshStandardMaterial({ color: 0x6d767c, metalness: 0.48, roughness: 0.42 }),
    wire: new THREE.MeshStandardMaterial({ color: 0x2c3338, metalness: 0.55, roughness: 0.4 }),
    barrier: new THREE.MeshStandardMaterial({ color: 0xd7dde0, roughness: 0.55, metalness: 0.08 }),
    barrierGlass: new THREE.MeshStandardMaterial({
      color: 0x9ec4c8, roughness: 0.22, metalness: 0.12, transparent: true, opacity: 0.42,
    }),
    fence: new THREE.MeshStandardMaterial({ color: 0x8b949a, metalness: 0.35, roughness: 0.5 }),
    platform: new THREE.MeshStandardMaterial({ color: 0xe4e8eb, roughness: 0.62 }),
    canopy: new THREE.MeshStandardMaterial({ color: 0x3aa8ae, roughness: 0.42, metalness: 0.06 }),
    canopyRidge: new THREE.MeshStandardMaterial({ color: 0xf3f7f6, roughness: 0.4 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xe6c200, roughness: 0.45 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xc4ced4, metalness: 0.5, roughness: 0.36 }),
    maroon: new THREE.MeshStandardMaterial({ color: 0x7c3548, roughness: 0.48 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0xc5d4dc, roughness: 0.08, metalness: 0.04, transparent: true, opacity: 0.34,
    }),
    signal: new THREE.MeshStandardMaterial({ color: 0x2a3136, roughness: 0.5 }),
    lampRed: new THREE.MeshStandardMaterial({ color: 0xc43333, emissive: 0x8a1515, emissiveIntensity: 0.7 }),
    lampGreen: new THREE.MeshStandardMaterial({ color: 0x3dbe62, emissive: 0x1d7a34, emissiveIntensity: 0.55 }),
    trainBody: new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.38 }),
    trainBlue: new THREE.MeshStandardMaterial({ color: 0x1a4f86, roughness: 0.32 }),
    trainDark: new THREE.MeshStandardMaterial({ color: 0x163a66, roughness: 0.35 }),
    trainRed: new THREE.MeshStandardMaterial({ color: 0xc4283a, roughness: 0.4 }),
  };
}

function addMesh(group, geo, material, name) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (name) mesh.name = name;
  group.add(mesh);
  return mesh;
}

function ribbonGeometry(samples, latA, latB, yA, yB) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i];
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    const ya = typeof yA === 'function' ? yA(p, i) : p.y + yA;
    const yb = typeof yB === 'function' ? yB(p, i) : p.y + yB;
    positions.push(p.x + nx * latA, ya, p.z + nz * latA);
    positions.push(p.x + nx * latB, yb, p.z + nz * latB);
    uvs.push(0, i / (samples.length - 1), 1, i / (samples.length - 1));
    if (i < samples.length - 1) {
      const j = i * 2;
      indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function wallGeometry(samples, lateral, y0fn, y1fn) {
  return ribbonGeometry(samples, lateral, lateral, y0fn, y1fn);
}

function extrudeStrip(samples, halfWidth, yTop, yBot) {
  const positions = [];
  const indices = [];
  const push = (x, y, z) => {
    positions.push(x, y, z);
    return positions.length / 3 - 1;
  };
  const rings = samples.map((p) => {
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    const yt = typeof yTop === 'function' ? yTop(p) : p.y + yTop;
    const yb = typeof yBot === 'function' ? yBot(p) : yBot;
    return {
      lT: push(p.x + nx * -halfWidth, yt, p.z + nz * -halfWidth),
      rT: push(p.x + nx * halfWidth, yt, p.z + nz * halfWidth),
      lB: push(p.x - nx * halfWidth, yb, p.z - nz * halfWidth),
      rB: push(p.x + nx * halfWidth, yb, p.z + nz * halfWidth),
    };
  });
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i];
    const b = rings[i + 1];
    indices.push(a.lT, b.lT, a.rT, a.rT, b.lT, b.rT);
    indices.push(a.lB, a.rB, b.lB, a.rB, b.rB, b.lB);
    indices.push(a.lT, a.lB, b.lT, b.lT, a.lB, b.lB);
    indices.push(a.rT, b.rT, a.rB, a.rT, a.rB, b.rB);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildCenterline(toScene, getGroundY) {
  const surveyScene = EAL_SURVEY.map(([e, s]) => toScene(e, s));
  const smoothSurvey = catmullRom(surveyScene, 12);
  const surveySamples = densify(smoothSurvey, 2.1);
  const revLen = polyLen(REV91_RAIL);
  const blended = surveySamples.map((p) => {
    const w = blendWeight(p.z);
    if (w <= 0.001) return { ...p };
    const hit = closestOnPoly(REV91_RAIL, p.x, p.z);
    const yaw = Math.atan2(
      lerp(Math.sin(p.yaw), Math.sin(hit.yaw), w),
      lerp(Math.cos(p.yaw), Math.cos(hit.yaw), w),
    );
    return {
      x: lerp(p.x, hit.x, w),
      z: lerp(p.z, hit.z, w),
      yaw,
      tx: Math.sin(yaw),
      tz: Math.cos(yaw),
    };
  });

  // Re-space after the lateral blend so sleepers stay even.
  const spaced = densify(blended.map((p) => [p.x, p.z]), 1.85);

  const rawY = spaced.map((p) => {
    const ground = getGroundY(p.x, p.z);
    const w = blendWeight(p.z);
    const seated = ground + 0.58;
    return lerp(seated, REV91_RAIL_Y, w);
  });

  // Smooth the grade and keep it from diving through the terrain.
  const y = rawY.slice();
  for (let pass = 0; pass < 8; pass++) {
    for (let i = 1; i < y.length - 1; i++) {
      y[i] = y[i] * 0.5 + (y[i - 1] + y[i + 1]) * 0.25;
    }
  }
  const maxGrade = 0.028;
  for (let i = 1; i < y.length; i++) {
    const ds = Math.hypot(spaced[i].x - spaced[i - 1].x, spaced[i].z - spaced[i - 1].z) || 1e-3;
    const dy = y[i] - y[i - 1];
    const lim = maxGrade * ds;
    if (dy > lim) y[i] = y[i - 1] + lim;
    if (dy < -lim) y[i] = y[i - 1] - lim;
  }
  for (let i = y.length - 2; i >= 0; i--) {
    const ds = Math.hypot(spaced[i + 1].x - spaced[i].x, spaced[i + 1].z - spaced[i].z) || 1e-3;
    const dy = y[i] - y[i + 1];
    const lim = maxGrade * ds;
    if (dy > lim) y[i] = y[i + 1] + lim;
    if (dy < -lim) y[i] = y[i + 1] - lim;
  }
  for (let i = 0; i < spaced.length; i++) {
    const ground = getGroundY(spaced[i].x, spaced[i].z);
    y[i] = Math.max(y[i], ground + 0.42);
    spaced[i].y = y[i];
    spaced[i].ground = ground;
    spaced[i].s = i === 0 ? 0 : spaced[i - 1].s + Math.hypot(
      spaced[i].x - spaced[i - 1].x,
      spaced[i].z - spaced[i - 1].z,
    );
    spaced[i].hero = spaced[i].z >= HERO_Z0 - 1.2 && spaced[i].z <= HERO_Z1 + 1.2;
  }
  spaced.revLen = revLen;
  return spaced;
}

function corridorStretches(centerline) {
  const north = [];
  const south = [];
  for (const p of centerline) {
    if (p.z < HERO_Z0 - 0.4) north.push(p);
    else if (p.z > HERO_Z1 + 0.4) south.push(p);
  }
  return [north, south].filter((s) => s.length >= 2);
}

function addBallastAndFormation(group, samples, mats, getGroundY) {
  if (samples.length < 2) return;
  addMesh(
    group,
    ribbonGeometry(samples, -BALLAST_HALF, BALLAST_HALF, 0.02, 0.02),
    mats.ballast,
    'east-rail-ballast',
  );
  addMesh(
    group,
    ribbonGeometry(samples, -FORMATION_HALF, -BALLAST_HALF, -0.04, 0.0),
    mats.shoulder,
    'east-rail-shoulder-w',
  );
  addMesh(
    group,
    ribbonGeometry(samples, BALLAST_HALF, FORMATION_HALF, 0.0, -0.04),
    mats.shoulder,
    'east-rail-shoulder-e',
  );
  addMesh(
    group,
    extrudeStrip(
      samples,
      FORMATION_HALF + 0.35,
      (p) => p.y - 0.02,
      (p) => Math.min(p.ground - 0.04, p.y - 0.18),
    ),
    mats.formation,
    'east-rail-embankment',
  );

  const cuts = [];
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i];
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    for (const side of [-1, 1]) {
      const gx = p.x + nx * side * (FORMATION_HALF + 1.4);
      const gz = p.z + nz * side * (FORMATION_HALF + 1.4);
      const g = getGroundY(gx, gz);
      if (g > p.y + 0.35) cuts.push({ i, side, rise: g - p.y });
    }
  }
  if (!cuts.length) return;
  const wallSamplesL = [];
  const wallSamplesR = [];
  for (const p of samples) {
    wallSamplesL.push(p);
    wallSamplesR.push(p);
  }
  const needL = cuts.some((c) => c.side < 0);
  const needR = cuts.some((c) => c.side > 0);
  if (needL) {
    addMesh(
      group,
      wallGeometry(
        samples,
        -(FORMATION_HALF + 0.42),
        (p) => p.y - 0.05,
        (p) => Math.max(p.y + 1.15, getGroundY(
          p.x + Math.cos(p.yaw) * -(FORMATION_HALF + 1.4),
          p.z - Math.sin(p.yaw) * -(FORMATION_HALF + 1.4),
        ) + 0.2),
      ),
      mats.retain,
      'east-rail-retain-w',
    );
  }
  if (needR) {
    addMesh(
      group,
      wallGeometry(
        samples,
        FORMATION_HALF + 0.42,
        (p) => p.y - 0.05,
        (p) => Math.max(p.y + 1.15, getGroundY(
          p.x + Math.cos(p.yaw) * (FORMATION_HALF + 1.4),
          p.z - Math.sin(p.yaw) * (FORMATION_HALF + 1.4),
        ) + 0.2),
      ),
      mats.retain,
      'east-rail-retain-e',
    );
  }
}

function addRails(group, samples, mats) {
  if (samples.length < 2) return;
  for (const track of [-TRACK_SEP, TRACK_SEP]) {
    for (const rail of [-RAIL_HALF, RAIL_HALF]) {
      const lat = track + rail;
      addMesh(
        group,
        ribbonGeometry(samples, lat - 0.035, lat + 0.035, 0.20, 0.20),
        mats.rail,
        'east-rail-steel',
      );
      addMesh(
        group,
        ribbonGeometry(samples, lat - 0.028, lat + 0.028, 0.255, 0.255),
        mats.rail,
      );
    }
  }
}

function addSleepers(group, samples, mats) {
  const spacing = 0.62;
  const length = samples[samples.length - 1].s;
  const count = Math.max(1, Math.floor(length / spacing));
  const dummy = new THREE.Object3D();
  const geo = new THREE.BoxGeometry(1.42, 0.07, 0.16);
  const mesh = new THREE.InstancedMesh(geo, mats.sleeper, count * 2);
  mesh.name = 'east-rail-sleepers';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  let n = 0;
  for (let i = 0; i < count; i++) {
    const p = sampleAlong(samples, i * spacing + 0.2);
    if (p.hero) continue;
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    for (const track of [-TRACK_SEP, TRACK_SEP]) {
      dummy.position.set(p.x + nx * track, p.y + 0.12, p.z + nz * track);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(n++, dummy.matrix);
    }
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  group.add(mesh);
}

function sampleAlong(samples, s) {
  const last = samples[samples.length - 1];
  const target = clamp(s, 0, last.s);
  let lo = 0;
  let hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].s <= target) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const span = (b.s - a.s) || 1e-6;
  const u = (target - a.s) / span;
  const yaw = Math.atan2(lerp(Math.sin(a.yaw), Math.sin(b.yaw), u), lerp(Math.cos(a.yaw), Math.cos(b.yaw), u));
  return {
    x: lerp(a.x, b.x, u),
    y: lerp(a.y, b.y, u),
    z: lerp(a.z, b.z, u),
    yaw,
    ground: lerp(a.ground, b.ground, u),
    hero: a.hero && b.hero,
    s: target,
  };
}

function addCatenary(group, samples, mats) {
  const spacing = 16.5; // ~30 m
  const length = samples[samples.length - 1].s;
  const dummy = new THREE.Object3D();
  const posts = [];
  for (let s = 8; s < length - 4; s += spacing) {
    const p = sampleAlong(samples, s);
    if (p.hero) continue;
    posts.push(p);
  }
  if (!posts.length) return;
  const mastGeo = new THREE.BoxGeometry(0.12, 4.55, 0.12);
  const mastMesh = new THREE.InstancedMesh(mastGeo, mats.mast, posts.length * 2);
  mastMesh.name = 'east-rail-catenary-masts';
  mastMesh.castShadow = true;
  let mi = 0;
  const beamGeo = new THREE.BoxGeometry(4.15, 0.08, 0.08);
  const beamMesh = new THREE.InstancedMesh(beamGeo, mats.mast, posts.length);
  beamMesh.castShadow = true;
  posts.forEach((p, idx) => {
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    for (const side of [-1, 1]) {
      dummy.position.set(
        p.x + nx * side * 2.05,
        p.y + 2.28,
        p.z + nz * side * 2.05,
      );
      dummy.rotation.set(0, p.yaw, 0);
      dummy.updateMatrix();
      mastMesh.setMatrixAt(mi++, dummy.matrix);
    }
    dummy.position.set(p.x, p.y + 4.48, p.z);
    dummy.rotation.set(0, p.yaw, 0);
    dummy.updateMatrix();
    beamMesh.setMatrixAt(idx, dummy.matrix);
  });
  mastMesh.instanceMatrix.needsUpdate = true;
  beamMesh.instanceMatrix.needsUpdate = true;
  group.add(mastMesh, beamMesh);

  for (const stretch of corridorStretches(samples)) {
    for (const track of [-TRACK_SEP, TRACK_SEP]) {
      addMesh(
        group,
        ribbonGeometry(stretch, track - 0.018, track + 0.018, 4.22, 4.22),
        mats.wire,
        'east-rail-contact-wire',
      );
      addMesh(
        group,
        ribbonGeometry(stretch, track - 0.012, track + 0.012, 4.46, 4.46),
        mats.wire,
      );
    }
  }
}

function addNoiseBarriers(group, samples, mats) {
  // Campus-facing (west / negative lateral) stretches beside Chung Chi and YIA.
  const stretches = samples.filter((p) => p.z > -280 && p.z < -62);
  if (stretches.length < 2) return;
  const lat = -(FORMATION_HALF + 0.55);
  addMesh(
    group,
    wallGeometry(stretches, lat, (p) => p.y + 0.05, (p) => p.y + 1.15),
    mats.barrier,
    'east-rail-noise-barrier',
  );
  addMesh(
    group,
    wallGeometry(stretches, lat, (p) => p.y + 1.15, (p) => p.y + 2.55),
    mats.barrierGlass,
  );
  addMesh(
    group,
    wallGeometry(stretches, lat, (p) => p.y + 2.52, (p) => p.y + 2.64),
    mats.steel,
  );

  const fence = samples.filter((p) => p.z <= -280 || p.z >= 48);
  if (fence.length > 2) {
    addMesh(
      group,
      wallGeometry(fence, lat, (p) => p.y + 0.04, (p) => p.y + 1.35),
      mats.fence,
      'east-rail-fence',
    );
  }
}

function addPlatformExtensions(group, centerline, mats) {
  const north = centerline.filter((p) => p.z >= HERO_Z0 - 22 && p.z <= HERO_Z0 + 1.5);
  const south = centerline.filter((p) => p.z >= HERO_Z1 - 1.5 && p.z <= HERO_Z1 + 22);
  for (const stretch of [north, south]) {
    if (stretch.length < 2) continue;
    for (const side of [-1, 1]) {
      const plat = side * 4.25;
      addMesh(
        group,
        ribbonGeometry(stretch, plat - 1.35, plat + 1.35, 0.42, 0.42),
        mats.platform,
        'university-platform-extension',
      );
      addMesh(
        group,
        ribbonGeometry(stretch, plat - side * 1.22 - 0.07, plat - side * 1.22 + 0.07, 0.55, 0.55),
        mats.yellow,
      );
      addMesh(
        group,
        ribbonGeometry(stretch, plat - 1.45, plat + 1.45, 1.55, 1.55),
        mats.canopy,
      );
      addMesh(
        group,
        ribbonGeometry(stretch, plat - 0.18, plat + 0.18, 1.72, 1.72),
        mats.canopyRidge,
      );
    }
  }
}

function makeExitPavilion(mats, title) {
  const g = new THREE.Group();
  g.name = `university-${title.toLowerCase().replace(' ', '-')}`;
  const hall = new THREE.Mesh(new THREE.BoxGeometry(5.4, 4.2, 6.2), mats.concrete);
  hall.position.y = 2.1;
  hall.castShadow = true;
  hall.receiveShadow = true;
  g.add(hall);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.18, 7.0), mats.steel);
  roof.position.y = 4.32;
  g.add(roof);
  const band = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.42, 0.12), mats.maroon);
  band.position.set(0, 2.85, 2.74);
  g.add(band);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.15, 0.08), mats.glass);
  glass.position.set(0, 1.25, 2.72);
  g.add(glass);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.1, 1.8), mats.canopy);
  canopy.position.set(0, 2.55, 3.4);
  g.add(canopy);
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.4, 0.12), mats.steel);
  pole.position.set(-2.4, 5.9, 0);
  g.add(pole);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 0.14), mats.maroon);
  sign.position.set(-2.4, 7.7, 0);
  g.add(sign);
  const letter = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.08), mats.canopyRidge);
  letter.position.set(-2.4, 7.7, 0.1);
  g.add(letter);
  g.userData.exit = title;
  return g;
}

function addStationConnections(group, centerline, mats, toScene) {
  const station = sampleAlong(centerline, closestOnPoly(centerline.map((p) => [p.x, p.z]), -22, -8).s);

  for (const exit of STATION_EXITS) {
    const [sx, sz] = toScene(exit.east, exit.south);
    const hit = closestOnPoly(centerline.map((p) => [p.x, p.z]), sx, sz);
    const p = sampleAlong(centerline, hit.s);
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    const pavilion = makeExitPavilion(mats, exit.label);
    const lat = exit.side * 12.2;
    pavilion.position.set(p.x + nx * lat, Math.max(p.ground, p.y - 0.4), p.z + nz * lat);
    pavilion.scale.setScalar(1.15);
    pavilion.rotation.y = p.yaw + (exit.side > 0 ? Math.PI : 0);
    group.add(pavilion);
  }

  // Pedestrian footbridge across the tracks north of the Rev 91 Exit B hall.
  const bridge = sampleAlong(centerline, closestOnPoly(centerline.map((p) => [p.x, p.z]), -18, -68).s);
  const nx = Math.cos(bridge.yaw);
  const nz = -Math.sin(bridge.yaw);
  const deck = new THREE.Group();
  deck.name = 'university-footbridge';
  const span = 18.5;
  const deckMesh = new THREE.Mesh(new THREE.BoxGeometry(span, 0.22, 3.1), mats.concrete);
  deckMesh.position.y = bridge.y + 5.35;
  deckMesh.castShadow = true;
  deck.add(deckMesh);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(span - 0.4, 0.1, 3.3), mats.canopy);
  roof.position.y = bridge.y + 7.55;
  deck.add(roof);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.9, 0.06), mats.glass);
    rail.position.set(0, bridge.y + 5.9, side * 1.52);
    deck.add(rail);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.3, 0.55), mats.concrete);
    pier.position.set(side * 7.6, bridge.y + 2.65, 0);
    pier.castShadow = true;
    deck.add(pier);
  }
  deck.position.set(bridge.x, 0, bridge.z);
  deck.rotation.y = bridge.yaw + Math.PI / 2;
  group.add(deck);

  // Covered walk from Exit A / C side toward the campus podium.
  const walkHit = closestOnPoly(centerline.map((p) => [p.x, p.z]), ...toScene(556, 2379));
  const walkP = sampleAlong(centerline, walkHit.s);
  const walk = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.12, 2.4), mats.canopy);
  walk.position.set(
    walkP.x + Math.cos(walkP.yaw) * -8.6,
    walkP.y + 2.7,
    walkP.z - Math.sin(walkP.yaw) * -8.6,
  );
  walk.rotation.y = walkP.yaw;
  walk.name = 'university-exit-a-walk';
  group.add(walk);

  // Keep a marker of the station origin so verification can find the group.
  group.userData.station = { x: station.x, y: station.y, z: station.z };
}

function addSignals(group, centerline, mats) {
  const spots = [HERO_Z0 - 16, HERO_Z1 + 16];
  for (const z of spots) {
    const hit = closestOnPoly(centerline.map((p) => [p.x, p.z]), -20, z);
    const p = sampleAlong(centerline, hit.s);
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    for (const side of [-1, 1]) {
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 8), mats.signal);
      post.position.y = 1.2;
      g.add(post);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.16), mats.signal);
      head.position.y = 2.35;
      g.add(head);
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 8, 8),
        side < 0 ? mats.lampGreen : mats.lampRed,
      );
      lamp.position.set(0, 2.42, 0.1);
      g.add(lamp);
      g.position.set(p.x + nx * side * 3.15, p.y, p.z + nz * side * 3.15);
      g.rotation.y = p.yaw;
      group.add(g);
    }
  }
}

function addCorridorTrain(group, centerline, mats) {
  // A second R-Train on the southbound road, north of the station, so the
  // extended corridor reads as a live East Rail line without moving the Rev 91 set.
  const hit = closestOnPoly(centerline.map((p) => [p.x, p.z]), 40, -150);
  const p = sampleAlong(centerline, hit.s);
  const nx = Math.cos(p.yaw);
  const nz = -Math.sin(p.yaw);
  const train = new THREE.Group();
  train.name = 'east-rail-r-train';
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.45, 28), mats.trainBody);
  body.position.y = 1.42;
  body.castShadow = true;
  train.add(body);
  const stripeBlue = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.32, 28), mats.trainBlue);
  stripeBlue.position.y = 1.72;
  train.add(stripeBlue);
  const stripeRed = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.12, 28), mats.trainRed);
  stripeRed.position.y = 1.48;
  train.add(stripeRed);
  const roofBand = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.2, 28), mats.trainDark);
  roofBand.position.y = 2.4;
  train.add(roofBand);
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.7, 24),
    new THREE.MeshStandardMaterial({ color: 0x102433, roughness: 0.2, transparent: true, opacity: 0.62 }),
  );
  glass.position.y = 2.05;
  train.add(glass);
  train.position.set(p.x + nx * TRACK_SEP, p.y + 0.18, p.z + nz * TRACK_SEP);
  train.rotation.y = p.yaw;
  group.add(train);
}

/**
 * @param {typeof THREE} ThreeLib
 * @param {{ campusData?: object, getGroundY?: Function, surveyToScene?: Function }} helpers
 */
export function createCampusRailway(ThreeLib = THREE, helpers = {}) {
  const toScene = helpers.surveyToScene || surveyToSceneDefault;
  const getGroundY = typeof helpers.getGroundY === 'function'
    ? helpers.getGroundY
    : () => 0;
  const mats = makeMaterials();
  const group = new ThreeLib.Group();
  group.name = 'cuhk-east-rail';

  const centerline = buildCenterline(toScene, getGroundY);
  const stretches = corridorStretches(centerline);

  for (const open of stretches) {
    addBallastAndFormation(group, open, mats, getGroundY);
    addRails(group, open, mats);
    addNoiseBarriers(group, open, mats);
  }
  addSleepers(group, centerline, mats);
  addCatenary(group, centerline, mats);
  addPlatformExtensions(group, centerline, mats);
  addStationConnections(group, centerline, mats, toScene);
  addSignals(group, centerline, mats);
  addCorridorTrain(group, centerline, mats);

  group.userData.centerline = centerline;
  group.userData.surveyToScene = toScene;
  return { group, centerline };
}

export { EAL_SURVEY, REV91_RAIL, surveyToSceneDefault as surveyToScene };
