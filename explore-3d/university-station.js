import { recessExitB } from './scene/university-exit-b.js';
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
import graph from './data/cuhk-walks.json' with { type: 'json' };
import { cutOpenings } from './passage-openings.js';
import { PLAZA_DROP, stationDrop } from './landmarks/station-datum.js';
import { addExitD } from './landmarks/university-exit-d.js?level=2';
import { addCampusJunction, westWallRuns, passageOffset } from './landmarks/university-junction.js?level=2';
import { createEntranceSigns } from './landmarks/university-signs.js';

const SIGN_FONT = '"WenQuanYi Micro Hei", "Noto Sans CJK HK", "Noto Sans", sans-serif';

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
    ctx.translate(166,0);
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

function paveY(getGroundY, x, z, lift = 0.22) {
  // chak-cheung-lawn uses polygonOffset, so the station paving has to sit
  // clearly above both the lawn and the terrain.
  const floor = .1-stationDrop(x,z);
  return Math.abs(passageOffset(x,z)) < 2.6 ? floor : Math.max(floor, getGroundY(x, z) + lift);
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

// The A/B podium sits on a separate datum. Stop its generic paving
// before the northern cutting, where D has its own level forecourt.
const PLAZA_SOUTH0 = 2290;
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
  // The legacy terrain rises to meet the Exit B pad. The unsampled
  // 72 cm clearance there used to cover the A doorway and tactile strip.
  const [e,s] = sceneToSurvey(x,z);
  const apron = THREE.MathUtils.smoothstep(Math.min(e-539,s-2357,2409-s),0,9);
  return Math.max(.1-stationDrop(x,z),ground+.72*(1-apron)+.04*apron);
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

// At shallow viewing angles the paving's depth bias can pull it through
// the tunnel floor. Leave the 3 m strip between the two thresholds to
// bridge-passages.js, keeping the depth bias on the outdoor paving.
const passageHalfWidth = .825;
function passageFloorCut(toScene) {
  const [x,z] = toScene(...graph.nodes[3361]);
  const [u,v] = toScene(...graph.nodes[3362]);
  const dx = u-x, dz = v-z;
  const lengthSq = dx*dx + dz*dz;
  const along = ([a,,b]) => (a-x)*dx + (b-z)*dz;
  const bounds = new THREE.Box3().setFromPoints([
    new THREE.Vector3(x,-Infinity,z), new THREE.Vector3(u,Infinity,v),
  ]).expandByScalar(passageHalfWidth);
  const planes = [along, p => lengthSq-along(p),
    p => passageHalfWidth-passageOffset(p[0],p[2]),
    p => passageHalfWidth+passageOffset(p[0],p[2])];
  return mesh => cutOpenings(THREE, mesh, [{ bounds, planes }]);
}

function addCampusPlaza(group, mats, stretch, getGroundY, toScene, cutFloor) {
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
  cutFloor(forecourt);
  plaza.add(forecourt);
  group.add(plaza);

  const concourse = stretch.filter(p => sceneToSurvey(p.x,p.z)[1] >= PLAZA_SOUTH0);
  const under = new THREE.Mesh(groundRibbon(concourse, -5.4, 5.4, getGroundY), mats.concrete);
  under.name = 'university-concourse-floor';
  under.receiveShadow = true;
  cutFloor(under);
  group.add(under);

  const eastApron = new THREE.Mesh(
    groundRibbon(concourse, 5.75, 10.6, getGroundY),
    mats.plaza,
  );
  eastApron.name = 'university-chak-cheung-apron';
  eastApron.receiveShadow = true;
  recessExitB(eastApron,0);
  cutFloor(eastApron);
  group.add(eastApron);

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

// Cut the two retaining faces at the *same* northings. Their offsets
// from the curved track differ, so a shared index would wall off one end.
function passageWall(stretch, lat, bottom, top) {
  const positions = [], indices = [];
  const edge = stretch.map(p => ({ ...offsetPoint(p,0,lat), lo:bottom(p), hi:top(p) }));
  for (let i=1; i<edge.length; i++) {
    const a=edge[i-1], b=edge[i];
    const da = passageOffset(a.x,a.z), db = passageOffset(b.x,b.z);
    const side = d => THREE.MathUtils.clamp((d-da)/(db-da),0,1);
    const start = side(-passageHalfWidth), end = side(passageHalfWidth);
    for (const [u,v,lintel] of [[0,start,false],[start,end,true],[end,1,false]]) {
      if (u===v) continue;
      const j=positions.length/3;
      for (const t of [u,v]) {
        const at=k=>a[k]+(b[k]-a[k])*t;
        positions.push(at('x'),lintel ? 1.92-PLAZA_DROP : at('lo'),at('z'),at('x'),at('hi'),at('z'));
      }
      indices.push(j,j+2,j+1,j+1,j+2,j+3);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function addWestFacade(group, mats, stretch, getGroundY, cutFloor) {
  if (stretch.length < 2) return;
  const facade = new THREE.Group();
  facade.name = 'university-west-concourse';
  const retaining = new THREE.Mesh(
    passageWall(stretch, 6.05, p => Math.min(p.ground, p.y-.2)-.35, p => p.y+.5),
    mats.retaining,
  );
  retaining.name = 'university-campus-retaining-wall';
  retaining.castShadow = true;
  retaining.receiveShadow = true;
  facade.add(retaining);
  for (const run of westWallRuns(stretch)) addGallery(facade,mats,run);
  addApron(facade,mats,stretch.filter(p => sceneToSurvey(p.x,p.z)[1] >= PLAZA_SOUTH0),getGroundY,cutFloor);
  group.add(facade);
}

function addGallery(facade,mats,stretch) {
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

}

function addApron(facade,mats,stretch,getGroundY,cutFloor) {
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
  cutFloor(apronMesh);
  facade.add(apronMesh);
}

export function addUniversityStationSurroundings(group, { centerline, mats, toScene, getGroundY, access }) {
  const stretch = centerline.filter((p) => p.z >= -116 && p.z <= 64);
  const signs = {
    ...createEntranceSigns(),
    exitD: exitDBandTexture(),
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
  const cutFloor = passageFloorCut(toScene);
  addCampusPlaza(group, localMats, stretch, getGroundY, toScene, cutFloor);
  addWestFacade(group, localMats, stretch, getGroundY, cutFloor);
  addCampusJunction(access, localMats, stretch, toScene, signs);
  addExitD(access, localMats, centerline, toScene, signs);
  const east = new THREE.Mesh(passageWall(stretch.filter(p => p.z >= -48 && p.z <= 18),
    -6.15, p => p.ground+.05, p => p.y-.08), concWall);
  east.name = 'university-platform2-concourse';
  group.add(east);
}
