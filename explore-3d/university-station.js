/**
 * University Station campus-side architecture and plaza, matched to OSM
 * exit nodes, platform ways 138225491/493, Lands Department imagery, and
 * station photographs.
 *
 * Survey frame: scene_x = (east - 636) * 0.55, scene_z = 50 + (south - 2529) * 0.55
 * OSM exits (explorer east/south):
 *   A 556.0, 2378.6   C 568.9, 2337.4   D 636.4, 2223.4   B 602.2, 2421.2
 * Exit C is the covered stair and escalator from the Platform 1 west
 * concourse down to the CUHK plaza. Exit A opens in the station wall
 * immediately south of those stairs. Exit D is the 2012 pavilion at the
 * north end of Platform 1. Exit B faces Chak Cheung Street and the PTI.
 */
import * as THREE from 'three';

const SIGN_FONT = '"WenQuanYi Micro Hei", "Noto Sans CJK HK", "Noto Sans", sans-serif';

const EXITS = {
  A: { east: 556.0, south: 2378.6 },
  C: { east: 568.9, south: 2337.4 },
  D: { east: 636.4, south: 2223.4 },
  B: { east: 602.2, south: 2421.2 },
};

function closestOn(samples, x, z) {
  let best = samples[0];
  let bestD = Infinity;
  for (const p of samples) {
    const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function makeSignTexture(draw, w, h) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function stationNameTexture() {
  return makeSignTexture((ctx, w, h) => {
    ctx.fillStyle = '#f7f4ee';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#7c3548';
    ctx.beginPath();
    ctx.ellipse(78, h * 0.5, 46, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 28px ${SIGN_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MTR', 78, h * 0.5);
    ctx.fillStyle = '#1b1f22';
    ctx.textAlign = 'left';
    ctx.font = `700 64px ${SIGN_FONT}`;
    ctx.fillText('大學站', 140, h * 0.38);
    ctx.font = `600 34px ${SIGN_FONT}`;
    ctx.fillText('University Station', 140, h * 0.72);
  }, 768, 160);
}

function exitLetterTexture(letter) {
  return makeSignTexture((ctx, w, h) => {
    ctx.fillStyle = '#1f8fbe';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 132px ${SIGN_FONT}`;
    ctx.fillText(letter, w * 0.5, h * 0.4);
    ctx.font = `600 34px ${SIGN_FONT}`;
    ctx.fillText(`${letter}出口`, w * 0.5, h * 0.78);
  }, 256, 256);
}

function exitDBandTexture() {
  return makeSignTexture((ctx, w, h) => {
    ctx.fillStyle = '#1a2744';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#7c3548';
    ctx.beginPath();
    ctx.ellipse(70, h * 0.5, 40, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 22px ${SIGN_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MTR', 70, h * 0.5);
    ctx.textAlign = 'left';
    ctx.font = `700 50px ${SIGN_FONT}`;
    ctx.fillText('大學站', 128, h * 0.38);
    ctx.font = `600 28px ${SIGN_FONT}`;
    ctx.fillText('University Station', 128, h * 0.72);
  }, 768, 160);
}

function calligraphyTexture() {
  return makeSignTexture((ctx, w, h) => {
    ctx.fillStyle = '#4eb7dc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f4fbfe';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 168px ${SIGN_FONT}`;
    ctx.fillText('大學', w * 0.42, h * 0.46);
    ctx.font = `600 42px ${SIGN_FONT}`;
    ctx.fillText('University', w * 0.78, h * 0.62);
  }, 1024, 256);
}

function loWuTexture() {
  return makeSignTexture((ctx, w, h) => {
    ctx.fillStyle = '#1c2430';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#3dbe62';
    ctx.beginPath();
    ctx.moveTo(28, h * 0.7);
    ctx.lineTo(52, h * 0.22);
    ctx.lineTo(76, h * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(46, h * 0.52, 12, h * 0.28);
    ctx.fillStyle = '#3ec6e0';
    ctx.beginPath();
    ctx.arc(112, h * 0.5, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 36px ${SIGN_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1', 112, h * 0.52);
    ctx.fillStyle = '#f4f7f8';
    ctx.textAlign = 'left';
    ctx.font = `700 34px ${SIGN_FONT}`;
    ctx.fillText('往羅湖 / 落馬洲', 156, h * 0.36);
    ctx.font = `600 24px ${SIGN_FONT}`;
    ctx.fillText('Lo Wu / Lok Ma Chau', 156, h * 0.7);
    ctx.strokeStyle = '#e23b3b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(w - 62, h * 0.28);
    ctx.lineTo(w - 28, h * 0.72);
    ctx.moveTo(w - 28, h * 0.28);
    ctx.lineTo(w - 62, h * 0.72);
    ctx.stroke();
  }, 896, 128);
}

function trackFrame(p) {
  return {
    fx: Math.sin(p.yaw),
    fz: Math.cos(p.yaw),
    cx: -Math.cos(p.yaw),
    cz: Math.sin(p.yaw),
  };
}

function offsetPoint(p, along, campus) {
  const f = trackFrame(p);
  return {
    x: p.x + f.fx * along + f.cx * campus,
    z: p.z + f.fz * along + f.cz * campus,
  };
}

function addBox(group, w, h, d, material, x, y, z, name) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (name) mesh.name = name;
  group.add(mesh);
  return mesh;
}

function addSign(texture, w, h, x, y, z, yaw, name) {
  const mat = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.42,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = yaw;
  if (name) mesh.name = name;
  return mesh;
}

function paveY(getGroundY, x, z, lift = 0.22) {
  // chak-cheung-lawn uses polygonOffset, so the station paving has to sit
  // clearly above both the lawn and the terrain.
  return Math.max(0.1, getGroundY(x, z) + lift);
}

function groundRibbon(samples, latA, latB, getGroundY) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i];
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    const ax = p.x + nx * latA;
    const az = p.z + nz * latA;
    const bx = p.x + nx * latB;
    const bz = p.z + nz * latB;
    positions.push(ax, paveY(getGroundY, ax, az), az);
    positions.push(bx, paveY(getGroundY, bx, bz), bz);
    uvs.push(0, i / Math.max(1, samples.length - 1), 1, i / Math.max(1, samples.length - 1));
    if (i < samples.length - 1) {
      const j = i * 2;
      indices.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function addStairs(group, mats, origin, yaw, rise, run, width, name) {
  const stairs = new THREE.Group();
  stairs.name = name;
  const steps = Math.max(8, Math.round(rise / 0.16));
  const stepH = rise / steps;
  const stepD = run / steps;
  for (let i = 0; i < steps; i++) {
    const tread = new THREE.Mesh(new THREE.BoxGeometry(width, stepH, stepD), mats.concrete);
    tread.position.set(0, stepH * (i + 0.5), -run * 0.5 + stepD * (i + 0.5));
    tread.castShadow = true;
    tread.receiveShadow = true;
    stairs.add(tread);
  }
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.14, Math.max(1.1, rise * 0.55), run), mats.stairBlue);
    wall.position.set(side * (width * 0.5 + 0.08), Math.max(1.1, rise * 0.55) * 0.5, 0);
    wall.castShadow = true;
    stairs.add(wall);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, run), mats.steel);
    rail.position.set(side * (width * 0.5 + 0.08), rise * 0.72, 0);
    stairs.add(rail);
  }
  stairs.position.copy(origin);
  stairs.rotation.y = yaw;
  group.add(stairs);
  return stairs;
}

function addCoveredWalk(group, mats, samples, lat, getGroundY) {
  if (samples.length < 2) return;
  const roofY = (x, z) => paveY(getGroundY, x, z) + 3.35;
  const positions = [];
  const indices = [];
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i];
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    for (const latOff of [lat - 2.6, lat + 2.6]) {
      const x = p.x + nx * latOff;
      const z = p.z + nz * latOff;
      positions.push(x, roofY(x, z), z);
    }
    if (i < samples.length - 1) {
      const j = i * 2;
      indices.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const roof = new THREE.Mesh(geo, mats.canopyWhite);
  roof.name = 'university-campus-covered-walk';
  roof.castShadow = true;
  group.add(roof);

  const dummy = new THREE.Object3D();
  const n = Math.max(4, Math.floor((samples.at(-1).s - samples[0].s) / 3.6));
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.11, 3.3, 8), mats.canopyWhite, n + 1);
  posts.name = 'university-campus-walk-columns';
  posts.castShadow = true;
  for (let i = 0; i <= n; i++) {
    const idx = Math.round((i / n) * (samples.length - 1));
    const p = samples[idx];
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    const x = p.x + nx * lat;
    const z = p.z + nz * lat;
    dummy.position.set(x, paveY(getGroundY, x, z) + 1.65, z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    posts.setMatrixAt(i, dummy.matrix);
  }
  posts.instanceMatrix.needsUpdate = true;
  group.add(posts);
}

function sceneToSurvey(x, z) {
  return [636 + x / 0.55, 2529 + (z - 50) / 0.55];
}

function distToPolyline(east, south, pts) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1];
    const [bx, bz] = pts[i];
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((east - ax) * dx + (south - az) * dz) / len2));
    const d = Math.hypot(east - (ax + dx * t), south - (az + dz * t));
    if (d < best) best = d;
  }
  return best;
}

// Station Road, the sports-field roundabout, and the car-park access.
// Clearances include the carriageway half-width plus the roadside sidewalk.
const STATION_KEEP_CLEAR = [
  {
    clear: 11.4,
    pts: [[573.0, 2305.0], [568.2, 2308.5], [565.0, 2312.7], [554.1, 2333.8], [550.3, 2339.3], [543.7, 2345.8], [506.6, 2364.6], [498.1, 2367.4]],
  },
  {
    clear: 11.2,
    pts: [[573.0, 2305.0], [567.5, 2304.4], [565.0, 2302.8], [562.0, 2297.7], [562.5, 2291.8], [566.5, 2287.4], [569.1, 2286.4], [574.7, 2286.7], [579.1, 2290.1], [580.5, 2293.0], [580.2, 2299.2], [578.5, 2301.9], [573.0, 2305.0]],
  },
  {
    clear: 11.0,
    pts: [[577.1, 2288.1], [615.4, 2215.0], [630.6, 2190.9], [667.8, 2149.7]],
  },
  {
    clear: 9.6,
    pts: [[600.9, 2241.7], [604.4, 2250.7], [604.3, 2257.9], [586.4, 2290.9], [580.2, 2299.2]],
  },
  {
    clear: 9.2,
    pts: [[498.1, 2367.4], [512.0, 2449.6]],
  },
  // InnoPort service yard west of the south platform. Keep the forecourt
  // off the carriageway and its verge.
  {
    clear: 6.4,
    pts: [[504.5, 2405.2], [522.0, 2402.3], [534.8, 2400.2], [541.0, 2404.6], [541.8, 2409.5], [542.8, 2416.1]],
  },
  {
    clear: 6.4,
    pts: [[542.8, 2416.1], [533.6, 2417.6], [507.3, 2422.0]],
  },
  {
    clear: 6.4,
    pts: [[542.8, 2416.1], [542.8, 2450.5], [545.4, 2464.5]],
  },
];

const PLAZA_SOUTH0 = 2206;
const PLAZA_SOUTH1 = 2428;

const PLATFORM_WEST = [
  [650.1, 2231.3], [628.6, 2258.1], [613.1, 2282.0], [602.3, 2300.5],
  [593.1, 2319.9], [587.2, 2333.5], [582.7, 2346.0], [575.6, 2369.6],
  [573.4, 2378.8], [569.7, 2394.9], [567.1, 2409.6], [564.6, 2428.0],
];

function platformWestEast(south) {
  if (south <= PLATFORM_WEST[0][1]) return PLATFORM_WEST[0][0];
  for (let i = 1; i < PLATFORM_WEST.length; i++) {
    const [e0, s0] = PLATFORM_WEST[i - 1];
    const [e1, s1] = PLATFORM_WEST[i];
    if (south <= s1) {
      const t = (south - s0) / ((s1 - s0) || 1e-9);
      return e0 + (e1 - e0) * t;
    }
  }
  return PLATFORM_WEST.at(-1)[0];
}

function clearOfStationRoads(east, south) {
  if (Math.hypot(east - 571.2, south - 2295.7) < 19.5) return false;
  return STATION_KEEP_CLEAR.every((road) => distToPolyline(east, south, road.pts) >= road.clear);
}

function plazaPointFits(east, south) {
  return clearOfStationRoads(east, south) && distToPolyline(east, south, PLATFORM_WEST) <= 26;
}

function plazaBand(south) {
  if (south < PLAZA_SOUTH0 || south > PLAZA_SOUTH1) return null;
  const eastEdge = platformWestEast(south) - 0.35;
  if (!plazaPointFits(eastEdge, south)) return null;
  let lo = eastEdge - 28;
  let hi = eastEdge;
  // hi stays inside the plaza, lo walks west until the curb or the 26 m band.
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) * 0.5;
    if (plazaPointFits(mid, south)) hi = mid;
    else lo = mid;
  }
  const westEdge = hi;
  if (eastEdge - westEdge < 1.2) return null;
  return { south, west: westEdge, east: eastEdge };
}

function smoothPlazaBands(bands) {
  const west = bands.map((band) => band.west);
  // Wide smoothing turns the curb contour into one continuous grass edge.
  for (let pass = 0; pass < 10; pass++) {
    const next = west.slice();
    for (let i = 2; i < west.length - 2; i++) {
      next[i] = (
        west[i - 2] * 0.1
        + west[i - 1] * 0.2
        + west[i] * 0.4
        + west[i + 1] * 0.2
        + west[i + 2] * 0.1
      );
    }
    for (let i = 0; i < west.length; i++) west[i] = next[i];
  }
  return bands.map((band, i) => {
    let edge = Math.min(band.east - 1.2, west[i]);
    // Keep the smoothed lip off the carriageway, roundabout, and sidewalk.
    if (!plazaPointFits(edge, band.south) || edge < band.west - 0.15) {
      edge = band.west;
      while (edge < band.east - 1.2 && !plazaPointFits(edge, band.south)) edge += 0.05;
    }
    return { ...band, west: edge };
  }).filter((band) => band.east - band.west >= 1.2);
}

function plazaY(getGroundY, x, z) {
  // The grass slope is a triangulated bank. A paving sheet that only clears
  // the sampled height lets those triangles cut a sawtooth through the edge.
  // Seat the sheet above the local slope so the grass boundary stays smooth.
  let ground = getGroundY(x, z);
  for (const [dx, dz] of [
    [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1],
    [0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8],
  ]) {
    ground = Math.max(ground, getGroundY(x + dx, z + dz));
  }
  return Math.max(0.1, ground + 0.72);
}

function plazaRuns() {
  const runs = [];
  let run = [];
  for (let south = PLAZA_SOUTH0; south <= PLAZA_SOUTH1; south += 0.4) {
    const band = plazaBand(south);
    if (!band) {
      if (run.length) runs.push(run);
      run = [];
      continue;
    }
    run.push(band);
  }
  if (run.length) runs.push(run);
  return runs.map((raw) => (raw.length < 2 ? null : smoothPlazaBands(raw))).filter((bands) => bands && bands.length > 1);
}

function smoothPlazaGeometry(toScene, getGroundY) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const cols = 36;
  for (const bands of plazaRuns()) {
    let written = 0;
    for (const band of bands) {
      for (let c = 0; c <= cols; c++) {
        const t = c / cols;
        const east = band.west + (band.east - band.west) * t;
        const [x, z] = toScene(east, band.south);
        positions.push(x, plazaY(getGroundY, x, z), z);
          uvs.push(t, (band.south - PLAZA_SOUTH0) / (PLAZA_SOUTH1 - PLAZA_SOUTH0));
      }
      if (written > 0) {
        const row = cols + 1;
        const base = positions.length / 3 - row * 2;
        for (let c = 0; c < cols; c++) {
          const a = base + c;
          indices.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
        }
      }
      written += 1;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function addCampusPlaza(group, mats, stretch, getGroundY, toScene) {
  if (stretch.length < 2) return;
  const plaza = new THREE.Group();
  plaza.name = 'university-campus-plaza';

  // One continuous forecourt from the station wall to a smooth curb line.
  // The road-side edge follows the Station Road, roundabout, car-park, and
  // south service-yard clearance instead of axis-aligned tiles, so the grass
  // boundary stays smooth through the slope beside Exit C and the south verge.
  const forecourt = new THREE.Mesh(smoothPlazaGeometry(toScene, getGroundY), mats.plaza);
  forecourt.name = 'university-campus-plaza-tile';
  forecourt.receiveShadow = true;
  plaza.add(forecourt);
  group.add(plaza);

  const under = new THREE.Mesh(groundRibbon(stretch, -5.4, 5.4, getGroundY), mats.concrete);
  under.name = 'university-concourse-floor';
  under.receiveShadow = true;
  group.add(under);

  const eastApron = new THREE.Mesh(
    groundRibbon(stretch, 5.75, 10.6, getGroundY),
    mats.plaza,
  );
  eastApron.name = 'university-chak-cheung-apron';
  eastApron.receiveShadow = true;
  group.add(eastApron);

  // Leave the Exit A/C junction open so the piazza canopy and stairs stay visible.
  addCoveredWalk(group, mats, stretch.filter((p) => p.z > -68 && p.z < -62), -10.2, getGroundY);
  addCoveredWalk(group, mats, stretch.filter((p) => p.z > -26 && p.z < -16), -10.2, getGroundY);
}

function wallStrip(stretch, campusLat, y0fn, y1fn) {
  const positions = [];
  const indices = [];
  for (let i = 0; i < stretch.length; i++) {
    const p = stretch[i];
    const at = offsetPoint(p, 0, campusLat);
    positions.push(at.x, y0fn(p), at.z, at.x, y1fn(p), at.z);
    if (i < stretch.length - 1) {
      const j = i * 2;
      indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function addWestFacade(group, mats, stretch, getGroundY) {
  if (stretch.length < 2) return;
  const facade = new THREE.Group();
  facade.name = 'university-west-concourse';

  const retaining = new THREE.Mesh(
    wallStrip(stretch, 6.05, (p) => Math.min(p.ground, p.y - 0.2) - 0.35, (p) => p.y + 0.5),
    mats.retaining,
  );
  retaining.name = 'university-campus-retaining-wall';
  retaining.castShadow = true;
  retaining.receiveShadow = true;
  facade.add(retaining);

  const gallery = new THREE.Mesh(
    wallStrip(stretch, 6.35, (p) => p.y + 0.38, (p) => p.y + 2.72),
    mats.tealFrame,
  );
  gallery.name = 'university-west-concourse-gallery';
  gallery.castShadow = true;
  facade.add(gallery);

  const glass = new THREE.Mesh(
    wallStrip(stretch, 6.5, (p) => p.y + 0.85, (p) => p.y + 2.35),
    mats.tealGlass,
  );
  glass.name = 'university-west-concourse-windows';
  facade.add(glass);

  const roof = new THREE.Mesh(
    wallStrip(stretch, 6.7, (p) => p.y + 2.68, (p) => p.y + 2.92),
    mats.canopyWhite,
  );
  roof.name = 'university-west-concourse-roof';
  facade.add(roof);

  const length = stretch[stretch.length - 1].s - stretch[0].s;
  const nMullion = Math.max(8, Math.round(length / 2.1));
  const mullionGeo = new THREE.BoxGeometry(0.08, 1.62, 0.08);
  const mullions = new THREE.InstancedMesh(mullionGeo, mats.tealFrame, nMullion + 1);
  mullions.name = 'university-west-concourse-mullions';
  const dummy = new THREE.Object3D();
  for (let i = 0; i <= nMullion; i++) {
    const idx = Math.round((i / nMullion) * (stretch.length - 1));
    const p = stretch[idx];
    const at = offsetPoint(p, 0, 6.52);
    dummy.position.set(at.x, p.y + 1.5, at.z);
    dummy.rotation.set(0, p.yaw, 0);
    dummy.updateMatrix();
    mullions.setMatrixAt(i, dummy.matrix);
  }
  mullions.instanceMatrix.needsUpdate = true;
  facade.add(mullions);

  const apron = [];
  const apronIdx = [];
  for (let i = 0; i < stretch.length; i++) {
    const p = stretch[i];
    const inner = offsetPoint(p, 0, 5.85);
    const outer = offsetPoint(p, 0, 12.2);
    // Seat the wall apron above the grass bank, matching the forecourt sheet.
    apron.push(
      inner.x, plazaY(getGroundY, inner.x, inner.z) + 0.02, inner.z,
      outer.x, plazaY(getGroundY, outer.x, outer.z) + 0.02, outer.z,
    );
    if (i < stretch.length - 1) {
      const j = i * 2;
      apronIdx.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
    }
  }
  const apronGeo = new THREE.BufferGeometry();
  apronGeo.setAttribute('position', new THREE.Float32BufferAttribute(apron, 3));
  apronGeo.setIndex(apronIdx);
  apronGeo.computeVertexNormals();
  const apronMesh = new THREE.Mesh(apronGeo, mats.plaza);
  apronMesh.name = 'university-west-wall-apron';
  apronMesh.receiveShadow = true;
  facade.add(apronMesh);
  group.add(facade);
}

function addCoveredSlope(parent, mats, p, campusHigh, campusLow, yHigh, yLow, width, name) {
  const high = offsetPoint(p, 0, campusHigh);
  const low = offsetPoint(p, 0, campusLow);
  const dx = low.x - high.x;
  const dz = low.z - high.z;
  const run = Math.hypot(dx, dz) || 1;
  const drop = yHigh - yLow;
  const len = Math.hypot(run, drop);
  const bay = new THREE.Group();
  bay.name = name;
  bay.position.set((high.x + low.x) * 0.5, (yHigh + yLow) * 0.5, (high.z + low.z) * 0.5);
  // Local +Z points from the concourse down toward the piazza.
  bay.rotation.y = Math.atan2(dx, dz);
  const pitch = Math.atan2(drop, run);

  // Open glazed sides only, so the escalator treads stay visible from the piazza.
  for (const side of [-1, 1]) {
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.35, len * 0.98), mats.tealGlass);
    glass.position.set(side * (width * 0.5), 0.15, 0);
    glass.rotation.x = pitch;
    bay.add(glass);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), mats.steel);
    rail.position.set(side * (width * 0.5), 0.86, 0);
    rail.rotation.x = pitch;
    bay.add(rail);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.45, 0.12, len + 0.55), mats.canopyWhite);
  roof.position.y = 1.05;
  roof.rotation.x = pitch;
  roof.castShadow = true;
  roof.name = `${name}-roof`;
  bay.add(roof);
  parent.add(bay);
  return bay;
}

function addSlopedRail(group, mats, length, pitch, x, y, z) {
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, length), mats.steel);
  rail.position.set(x, y, z);
  rail.rotation.x = -pitch;
  group.add(rail);
  return rail;
}

function addPiazzaStairs(group, mats, origin, yaw, rise, run, width, name) {
  const stairs = new THREE.Group();
  stairs.name = name;
  const steps = Math.max(10, Math.round(rise / 0.15));
  const stepH = rise / steps;
  const stepD = run / steps;
  const pitch = Math.atan2(rise, run);
  const slope = Math.hypot(run, rise);
  for (let i = 0; i < steps; i++) {
    const tread = new THREE.Mesh(new THREE.BoxGeometry(width, stepH, stepD * 1.02), mats.stairConcrete);
    tread.position.set(0, stepH * (i + 0.5), -run * 0.5 + stepD * (i + 0.5));
    tread.castShadow = true;
    tread.receiveShadow = true;
    stairs.add(tread);
  }
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, slope), mats.stairBlue);
    wall.position.set(side * (width * 0.5 + 0.1), rise * 0.5 + 0.42, 0);
    wall.rotation.x = -pitch;
    wall.castShadow = true;
    stairs.add(wall);
    addSlopedRail(stairs, mats, slope * 0.96, pitch, side * (width * 0.5 + 0.1), rise * 0.5 + 0.98, 0);
  }
  const centerRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, slope * 0.94), mats.steel);
  centerRail.position.set(0, rise * 0.5 + 0.98, 0);
  centerRail.rotation.x = -pitch;
  centerRail.name = 'university-exit-c-center-rail';
  stairs.add(centerRail);
  for (let i = 1; i < 5; i++) {
    const t = i / 5;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.92, 0.04), mats.steel);
    post.position.set(0, rise * t + 0.46, -run * 0.5 + run * t);
    stairs.add(post);
  }
  stairs.position.copy(origin);
  stairs.rotation.y = yaw;
  group.add(stairs);
  return stairs;
}

function addEscalator(group, mats, origin, yaw, rise, run, width, name) {
  const escalator = new THREE.Group();
  escalator.name = name;
  const steps = Math.max(12, Math.round(rise / 0.18));
  const stepH = rise / steps;
  const stepD = run / steps;
  const pitch = Math.atan2(rise, run);
  const slope = Math.hypot(run, rise);
  for (let i = 0; i < steps; i++) {
    const z = -run * 0.5 + stepD * (i + 0.5);
    const y = stepH * (i + 0.5);
    const tread = new THREE.Mesh(new THREE.BoxGeometry(width, stepH * 0.92, stepD * 0.92), mats.escalatorTread);
    tread.position.set(0, y, z);
    tread.castShadow = true;
    escalator.add(tread);
    const comb = new THREE.Mesh(new THREE.BoxGeometry(width * 0.98, 0.035, 0.055), mats.escalatorYellow);
    comb.position.set(0, y + stepH * 0.5, z + stepD * 0.4);
    escalator.add(comb);
  }
  for (const side of [-1, 1]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, slope), mats.steel);
    skirt.position.set(side * (width * 0.5 + 0.05), rise * 0.5 + 0.08, 0);
    skirt.rotation.x = -pitch;
    escalator.add(skirt);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, slope * 0.96), mats.escalatorGlass);
    glass.position.set(side * (width * 0.5 + 0.08), rise * 0.5 + 0.62, 0);
    glass.rotation.x = -pitch;
    escalator.add(glass);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, slope * 0.98), mats.handrail);
    hand.position.set(side * (width * 0.5 + 0.08), rise * 0.5 + 1.02, 0);
    hand.rotation.x = -pitch;
    escalator.add(hand);
  }
  const combLow = new THREE.Mesh(new THREE.BoxGeometry(width, 0.04, 0.16), mats.escalatorYellow);
  combLow.position.set(0, 0.03, -run * 0.5);
  escalator.add(combLow);
  const combHigh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.04, 0.16), mats.escalatorYellow);
  combHigh.position.set(0, rise + 0.02, run * 0.5);
  escalator.add(combHigh);
  escalator.position.copy(origin);
  escalator.rotation.y = yaw;
  group.add(escalator);
  return escalator;
}

function addCampusJunction(group, mats, centerline, toScene, getGroundY, signs) {
  const [cx, cz] = toScene(EXITS.C.east, EXITS.C.south);
  const p = closestOn(centerline, cx, cz);
  const foot = offsetPoint(p, 0, 14.2);
  const y = paveY(getGroundY, foot.x, foot.z);
  const deck = p.y + 0.46;
  const rise = Math.max(2.8, deck - y);
  const lowerRise = Math.min(1.65, rise * 0.36);
  const upperRise = Math.max(2.35, rise - lowerRise);
  const stairRun = 6.8;
  const stairWidth = 5.4;
  const climbYaw = p.yaw + Math.PI / 2;

  // Lower concrete flight from the piazza, then dual escalators and a side
  // stair continue up into the Platform 1 west concourse.
  const exitC = new THREE.Group();
  exitC.name = 'university-exit-c';
  const stairFootCampus = 15.1;
  const stairHeadCampus = stairFootCampus - stairRun;
  const stairCenter = offsetPoint(p, 0, (stairFootCampus + stairHeadCampus) * 0.5);
  addPiazzaStairs(
    exitC,
    mats,
    new THREE.Vector3(stairCenter.x, y, stairCenter.z),
    climbYaw,
    lowerRise,
    stairRun,
    stairWidth,
    'university-exit-c-stairs',
  );

  const landingY = y + lowerRise;
  // Keep most of each escalator in front of the retaining wall so the
  // treads, skirts, and handrails read from the piazza.
  const escRun = 3.3;
  const escLowCampus = stairHeadCampus + 0.05;
  const escHighCampus = escLowCampus - escRun;
  for (const side of [-0.86, 0.86]) {
    const at = offsetPoint(p, side, (escLowCampus + escHighCampus) * 0.5);
    addEscalator(
      exitC,
      mats,
      new THREE.Vector3(at.x, landingY, at.z),
      climbYaw,
      upperRise,
      escRun,
      1.38,
      'university-exit-c-escalator',
    );
  }
  const dividerAt = offsetPoint(p, 0, (escLowCampus + escHighCampus) * 0.5);
  const divider = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, Math.hypot(escRun, upperRise)), mats.steel);
  divider.position.set(dividerAt.x, landingY + upperRise * 0.5 + 0.08, dividerAt.z);
  divider.rotation.y = climbYaw;
  divider.rotation.x = -Math.atan2(upperRise, escRun);
  divider.name = 'university-exit-c-escalator-divider';
  exitC.add(divider);

  const upperStairAt = offsetPoint(p, -2.15, (escLowCampus + escHighCampus) * 0.5);
  addPiazzaStairs(
    exitC,
    mats,
    new THREE.Vector3(upperStairAt.x, landingY, upperStairAt.z),
    climbYaw,
    upperRise,
    escRun,
    1.35,
    'university-exit-c-upper-stairs',
  );

  const headerAt = offsetPoint(p, 0, stairHeadCampus + 0.85);
  exitC.add(addSign(
    signs.loWu,
    5.8,
    0.72,
    headerAt.x,
    landingY + 1.85,
    headerAt.z,
    p.yaw - Math.PI / 2,
    'university-exit-c-header',
  ));
  const letterAt = offsetPoint(p, -3.4, 15.4);
  const letterPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.12), mats.canopyWhite);
  letterPost.position.set(letterAt.x, y + 1.05, letterAt.z);
  exitC.add(letterPost);
  exitC.add(addSign(
    signs.C,
    0.85,
    0.85,
    letterAt.x,
    y + 1.85,
    letterAt.z,
    p.yaw - Math.PI / 2,
    'university-exit-c-letter',
  ));

  // Open glazed enclosure from the west concourse down to the stair head,
  // meeting both the concourse roof and the piazza canopy.
  const canopyY = y + 5.15;
  addCoveredSlope(
    exitC,
    mats,
    p,
    escHighCampus - 1.1,
    11.6,
    deck + 2.35,
    canopyY + 0.04,
    6.4,
    'university-exit-c-bridge',
  );
  const joinAt = offsetPoint(p, 0, 11.2);
  const join = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.12, 1.6), mats.canopyWhite);
  join.position.set(joinAt.x, canopyY + 0.02, joinAt.z);
  join.rotation.y = p.yaw;
  join.name = 'university-exit-c-roof-join';
  exitC.add(join);

  // Short accessible ramp south of the lower stairs, into the lift lobby.
  const rampRun = 3.4;
  const rampRise = 0.42;
  const rampAt = offsetPoint(p, 3.55, stairFootCampus - 1.7);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, Math.hypot(rampRun, rampRise)), mats.stairConcrete);
  ramp.position.set(rampAt.x, y + rampRise * 0.5, rampAt.z);
  ramp.rotation.y = climbYaw;
  ramp.rotation.x = -Math.atan2(rampRise, rampRun);
  ramp.name = 'university-exit-c-ramp';
  exitC.add(ramp);
  const rampRail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, rampRun), mats.steel);
  rampRail.position.set(rampAt.x, y + 0.95, rampAt.z);
  rampRail.rotation.y = climbYaw;
  exitC.add(rampRail);

  const bay = offsetPoint(p, 4.15, stairHeadCampus + 1.3);
  const bayGroup = new THREE.Group();
  bayGroup.name = 'university-exit-c-lift-bay';
  addBox(bayGroup, 2.6, 2.7, 3.4, mats.liftBlue, 0, y + 1.35, 0);
  addBox(bayGroup, 0.08, 2.15, 1.25, mats.elevatorGlass, -1.32, y + 1.15, 0.1);
  bayGroup.position.set(bay.x, 0, bay.z);
  bayGroup.rotation.y = p.yaw;
  exitC.add(bayGroup);
  group.add(exitC);

  // Exit A sits in the lower station wall, immediately south of the Exit C stairs.
  const exitA = new THREE.Group();
  exitA.name = 'university-exit-a';
  const wallAt = offsetPoint(p, 8.2, 6.15);
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.15, 8.4), mats.liftBlue);
  lower.position.set(wallAt.x, y + 1.58, wallAt.z);
  lower.rotation.y = p.yaw;
  lower.castShadow = true;
  lower.name = 'university-exit-a-wall';
  exitA.add(lower);
  const openingAt = offsetPoint(p, 8.2, 6.85);
  const opening = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.35, 2.5), mats.hallWall);
  opening.position.set(openingAt.x, y + 1.2, openingAt.z);
  opening.rotation.y = p.yaw;
  exitA.add(opening);
  const headerPos = offsetPoint(p, 8.2, 6.95);
  exitA.add(addSign(
    signs.name,
    4.4,
    0.86,
    headerPos.x,
    y + 2.85,
    headerPos.z,
    p.yaw - Math.PI / 2,
    'university-exit-a-name',
  ));
  const plaque = offsetPoint(p, 10.6, 6.95);
  exitA.add(addSign(
    signs.A,
    0.95,
    0.95,
    plaque.x,
    y + 2.05,
    plaque.z,
    p.yaw - Math.PI / 2,
    'university-exit-a-letter',
  ));
  group.add(exitA);

  // Solid paving at the Exit A threshold, covering the grass strip that
  // otherwise shows between the forecourt and the station wall.
  const threshold = new THREE.Group();
  threshold.name = 'university-exit-a-threshold';
  const padAt = offsetPoint(p, 10.4, 9.4);
  const padY = plazaY(getGroundY, padAt.x, padAt.z) + 0.03;
  const pad = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.08, 12.5), mats.plaza);
  pad.position.set(padAt.x, padY, padAt.z);
  pad.rotation.y = p.yaw;
  pad.receiveShadow = true;
  pad.name = 'university-exit-a-threshold-pad';
  threshold.add(pad);
  group.add(threshold);

  // Tall light-blue lift tower on the north side of the junction.
  const towerAt = offsetPoint(p, -6.2, 7.6);
  const towerH = Math.max(8.4, deck - y + 5.2);
  const tower = new THREE.Group();
  tower.name = 'university-lift-tower';
  addBox(tower, 2.8, towerH, 2.8, mats.liftBlue, 0, y + towerH * 0.5, 0, 'university-lift-tower-shaft');
  addBox(tower, 3.05, 0.2, 3.05, mats.canopyWhite, 0, y + towerH + 0.08, 0);
  addBox(tower, 0.08, 2.2, 1.2, mats.elevatorGlass, -1.42, y + 1.2, 0);
  tower.position.set(towerAt.x, 0, towerAt.z);
  tower.rotation.y = p.yaw;
  group.add(tower);

  // Lower light-blue service volume tucked against the retaining wall, south of Exit A.
  const serviceAt = offsetPoint(p, 13.4, 7.1);
  const service = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.45, 6.2), mats.liftBlue);
  service.position.set(serviceAt.x, y + 1.22, serviceAt.z);
  service.rotation.y = p.yaw;
  service.castShadow = true;
  service.name = 'university-west-lower-concourse';
  group.add(service);

  // White steel-frame canopy over Exit A and the head of the Exit C stairs,
  // reaching north toward the existing glass shelter.
  const canopy = new THREE.Group();
  canopy.name = 'university-piazza-canopy';
  const roofCenter = offsetPoint(p, -0.4, 11.2);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.14, 20.4), mats.canopyWhite);
  roof.position.set(roofCenter.x, canopyY, roofCenter.z);
  roof.rotation.y = p.yaw;
  roof.castShadow = true;
  roof.name = 'university-piazza-canopy-roof';
  canopy.add(roof);
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.05, 20.0), mats.canopySilver);
  soffit.position.set(roofCenter.x, canopyY - 0.12, roofCenter.z);
  soffit.rotation.y = p.yaw;
  canopy.add(soffit);
  for (const along of [-9.4, -5.2, -1.0, 3.2, 7.4]) {
    for (const campus of [7.4, 15.0]) {
      // The inner column beside Exit A sat in the doorway and crossed the
      // station-name sign. Keep that post on the south edge of the bay.
      const shift = campus < 10 && along === 7.4 ? 2.4 : 0;
      // Keep the stair mouth open: the inner post nearest Exit C sits beside the flight.
      const stairClear = campus < 10 && along === -1.0 ? -2.3 : 0;
      const col = offsetPoint(p, along + 1.6 + shift + stairClear, campus);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 5.0, 10), mats.canopyWhite);
      post.position.set(col.x, y + 2.5, col.z);
      post.castShadow = true;
      canopy.add(post);
    }
  }
  for (const along of [-6.4, -1.6, 3.2, 7.4]) {
    const beamAt = offsetPoint(p, along + 1.6, 10.4);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.12, 0.14), mats.canopyWhite);
    beam.position.set(beamAt.x, canopyY - 0.24, beamAt.z);
    beam.rotation.y = p.yaw;
    canopy.add(beam);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 18.0), mats.canopyWhite);
    cross.position.set(beamAt.x, canopyY - 0.24, beamAt.z);
    cross.rotation.y = p.yaw;
    canopy.add(cross);
  }
  group.add(canopy);

  // Planter, bench, and station sign on the campus side of Exit C,
  // beside the existing curved glass shelter.
  const shelter = new THREE.Group();
  shelter.name = 'university-piazza-planter-group';
  const planterAt = offsetPoint(p, -5.2, 15.6);
  const shelterY = paveY(getGroundY, planterAt.x, planterAt.z);
  const planter = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, 0.58, 14), mats.retaining);
  planter.position.set(planterAt.x, shelterY + 0.3, planterAt.z);
  planter.name = 'university-piazza-planter';
  shelter.add(planter);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.42), mats.concrete);
  const benchAt = offsetPoint(p, -5.2, 17.1);
  bench.position.set(benchAt.x, shelterY + 0.44, benchAt.z);
  bench.rotation.y = p.yaw;
  shelter.add(bench);
  const signAt = offsetPoint(p, -7.0, 16.2);
  const signPost = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.1), mats.canopyWhite);
  signPost.position.set(signAt.x, shelterY + 0.75, signAt.z);
  shelter.add(signPost);
  shelter.add(addSign(
    signs.name,
    3.1,
    0.64,
    signAt.x,
    shelterY + 1.55,
    signAt.z,
    p.yaw - Math.PI / 2,
    'university-piazza-station-sign',
  ));
  group.add(shelter);
}

function addExitD(group, mats, centerline, toScene, getGroundY, signs) {
  const [sx, sz] = toScene(EXITS.D.east, EXITS.D.south);
  const p = closestOn(centerline, sx, sz);
  const nx = Math.cos(p.yaw);
  const nz = -Math.sin(p.yaw);
  // Keep the pavilion on the campus side of Platform 1, clear of the tracks.
  const px = p.x + nx * -8.4;
  const pz = p.z + nz * -8.4;
  const y = paveY(getGroundY, px, pz);
  const pavilion = new THREE.Group();
  pavilion.name = 'university-exit-d';
  pavilion.position.set(px, y, pz);
  // Local -X faces the Station Road forecourt.
  pavilion.rotation.y = p.yaw;

  addBox(pavilion, 9.2, 0.14, 8.0, mats.concrete, 0.2, 0.07, 0);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.16, 8.8), mats.canopyWhite);
  roof.position.set(0.3, 5.15, 0);
  roof.rotation.z = 0.1;
  roof.castShadow = true;
  roof.name = 'university-exit-d-roof';
  pavilion.add(roof);
  const roofUnder = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.08, 8.4), mats.canopySilver);
  roofUnder.position.set(0.3, 4.97, 0);
  roofUnder.rotation.z = 0.1;
  pavilion.add(roofUnder);
  addBox(pavilion, 0.18, 4.5, 8.4, mats.canopyWhite, 4.8, 2.25, 0);
  addBox(pavilion, 8.6, 3.5, 0.1, mats.glass, 0.2, 2.05, 4.15);
  addBox(pavilion, 7.4, 3.2, 0.08, mats.glass, -0.4, 1.9, -3.85);
  for (let i = 0; i < 7; i++) {
    addBox(pavilion, 0.08, 3.3, 0.08, mats.canopyWhite, -3.2 + i * 1.05, 1.95, -3.85);
  }
  addBox(pavilion, 1.5, 3.6, 0.16, mats.canopyWhite, -4.15, 1.85, -2.6);
  addBox(pavilion, 1.5, 3.6, 0.16, mats.canopyWhite, -4.15, 1.85, 2.6);
  pavilion.add(addSign(signs.exitD, 4.8, 1.05, -4.55, 3.72, 0.15, -Math.PI / 2, 'university-exit-d-name'));
  pavilion.add(addSign(signs.D, 0.82, 0.82, -4.55, 2.55, -1.7, -Math.PI / 2, 'university-exit-d-letter'));
  group.add(pavilion);

  addStairs(
    group,
    mats,
    new THREE.Vector3(px + nx * -4.8, y, pz + nz * -4.8),
    p.yaw + Math.PI / 2,
    1.2,
    3.6,
    3.4,
    'university-exit-d-stairs',
  );
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 6.6), mats.concrete);
  ramp.position.set(px + nx * -3.6 + Math.sin(p.yaw) * 4.4, y + 0.45, pz + nz * -3.6 + Math.cos(p.yaw) * 4.4);
  ramp.rotation.y = p.yaw;
  ramp.rotation.x = -0.12;
  ramp.name = 'university-exit-d-ramp';
  ramp.receiveShadow = true;
  group.add(ramp);

  const rise = Math.max(1.6, p.y - y + 0.1);
  addStairs(
    group,
    mats,
    new THREE.Vector3((px + p.x) * 0.5, y, (pz + p.z) * 0.5),
    p.yaw + Math.PI / 2,
    rise,
    5.4,
    2.4,
    'university-exit-d-platform-stairs',
  );

  const lift = new THREE.Group();
  lift.name = 'university-elevator-D';
  addBox(lift, 1.45, rise + 1.3, 1.45, mats.elevatorGlass, 0, (rise + 1.3) * 0.5, 0);
  addBox(lift, 1.6, 0.12, 1.6, mats.canopyWhite, 0, rise + 1.36, 0);
  lift.position.set(px + Math.sin(p.yaw) * 3.6, y, pz + Math.cos(p.yaw) * 3.6);
  group.add(lift);
}

function addUnpaidPassage(group, mats, centerline, getGroundY) {
  const p = closestOn(centerline, -22, -28);
  const passage = new THREE.Group();
  passage.name = 'university-unpaid-passage';
  const y = paveY(getGroundY, p.x, p.z);
  const span = 16.4;
  addBox(passage, span, 0.1, 3.6, mats.concrete, 0, y + 0.08, 0);
  addBox(passage, span, 2.15, 0.12, mats.hallWall, 0, y + 1.2, -1.78);
  addBox(passage, span, 2.15, 0.12, mats.hallWall, 0, y + 1.2, 1.78);
  passage.position.set(p.x, 0, p.z);
  passage.rotation.y = p.yaw + Math.PI / 2;
  group.add(passage);
}

function addPlatform2Concourse(group, mats, stretch) {
  if (stretch.length < 2) return;
  const core = stretch.filter((p) => p.z >= -48 && p.z <= 18);
  if (core.length < 2) return;
  const positions = [];
  const indices = [];
  for (let i = 0; i < core.length; i++) {
    const p = core[i];
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    const lat = 6.15;
    const x = p.x + nx * lat;
    const z = p.z + nz * lat;
    positions.push(x, p.ground + 0.05, z, x, p.y - 0.08, z);
    if (i < core.length - 1) {
      const j = i * 2;
      indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mats.concWall);
  mesh.name = 'university-platform2-concourse';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

export function addUniversityStationSurroundings(group, { centerline, mats, toScene, getGroundY }) {
  const stretch = centerline.filter((p) => p.z >= -116 && p.z <= 64);
  const signs = {
    name: stationNameTexture(),
    exitD: exitDBandTexture(),
    calligraphy: calligraphyTexture(),
    loWu: loWuTexture(),
    A: exitLetterTexture('A'),
    C: exitLetterTexture('C'),
    D: exitLetterTexture('D'),
  };
  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0xcfc8ba,
    roughness: 0.88,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const concWall = new THREE.MeshStandardMaterial({
    color: 0xd8dde0, roughness: 0.62, side: THREE.DoubleSide,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xc5c0b6, roughness: 0.78, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
  const hallWall = new THREE.MeshStandardMaterial({ color: 0x8ea0aa, roughness: 0.7 });
  const stairBlue = new THREE.MeshStandardMaterial({ color: 0x7eb7d4, roughness: 0.55 });
  const stairConcrete = new THREE.MeshStandardMaterial({ color: 0xb7b3aa, roughness: 0.86 });
  const escalatorTread = new THREE.MeshStandardMaterial({ color: 0x2c3136, roughness: 0.62, metalness: 0.18 });
  const escalatorYellow = new THREE.MeshStandardMaterial({ color: 0xe0b423, roughness: 0.45 });
  const escalatorGlass = new THREE.MeshStandardMaterial({
    color: 0xd5e4ea, roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.38, side: THREE.DoubleSide,
  });
  const handrail = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.4 });
  const retaining = new THREE.MeshStandardMaterial({
    color: 0x6e675e, roughness: 0.9, side: THREE.DoubleSide,
  });
  const tealFrame = new THREE.MeshStandardMaterial({
    color: 0x2f8f86, roughness: 0.42, metalness: 0.08, side: THREE.DoubleSide,
  });
  const tealGlass = new THREE.MeshStandardMaterial({
    color: 0xb7e4dc, roughness: 0.12, metalness: 0.04, transparent: true, opacity: 0.72,
    side: THREE.DoubleSide, emissive: 0x1d5c56, emissiveIntensity: 0.08,
  });
  const liftBlue = new THREE.MeshStandardMaterial({ color: 0x8ebfd4, roughness: 0.48 });
  const localMats = {
    ...mats,
    plaza: plazaMat,
    concWall,
    concrete: floorMat,
    hallWall,
    stairBlue,
    stairConcrete,
    escalatorTread,
    escalatorYellow,
    escalatorGlass,
    handrail,
    retaining,
    tealFrame,
    tealGlass,
    liftBlue,
  };
  addCampusPlaza(group, localMats, stretch, getGroundY, toScene);
  addWestFacade(group, localMats, stretch, getGroundY);
  addCampusJunction(group, localMats, centerline, toScene, getGroundY, signs);
  addExitD(group, localMats, centerline, toScene, getGroundY, signs);
  addUnpaidPassage(group, localMats, centerline, getGroundY);
  addPlatform2Concourse(group, localMats, stretch);
}
