import { stationDrop } from './landmarks/station-datum.js';
/**
 * Tolo Highway (Route 9) and Tai Po Road – Ma Liu Shui around the CUHK campus.
 *
 * Alignments are harbour-dispatch / OSM east-south metres, drawn in the Rev 91 frame:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 *
 * campus-roads.js and campus-railway.js can skip these corridors through
 * HIGHWAY_CORRIDOR_EXCLUSIONS so the highway, rail and Tai Po Road sit side by side.
 */
import { campusAsphalt } from './campus-asphalt.js';

const SCALE = 0.55;
const ANCHOR = [636, 2529];
const CYT_SCENE = [0, 50];

function defaultSurveyToScene(east, south) {
  return [
    CYT_SCENE[0] + (east - ANCHOR[0]) * SCALE,
    CYT_SCENE[1] + (south - ANCHOR[1]) * SCALE,
  ];
}
const HERO = { east0: 575, east1: 790, south0: 2388, south1: 2720 };
const STATION_CORE = { east0: 548, east1: 640, south0: 2368, south1: 2568 };
const TERRAIN = { east0: -430, east1: 1290, south0: 780, south1: 2780 };

// OSM Tolo Highway directional centrelines clipped to the CUHK survey window.
const TOLO_COASTAL = [
  [119, 821], [260, 914], [591, 1145], [708, 1235], [760, 1285], [809, 1339],
  [860, 1414], [900, 1496], [918, 1546], [931, 1597], [945, 1660], [951, 1707],
  [957, 1757], [959, 1797], [957, 1864], [954, 1899], [936, 1998], [934, 2004],
  [877, 2315], [861, 2399], [852, 2452], [846, 2476], [838, 2517], [837, 2524],
  [790, 2769], [786, 2787],
];
const TOLO_INLAND = [
  [109, 839], [340, 993], [580, 1162], [686, 1242], [721, 1273], [781, 1335],
  [824, 1392], [876, 1487], [903, 1564], [926, 1663], [929, 1689], [934, 1734],
  [935, 1809], [935, 1847], [934, 1886], [928, 1931], [926, 1942], [894, 2111],
  [882, 2177], [878, 2194], [868, 2260], [850, 2365], [770, 2780],
];

// Exclude both carriageways and shoulders when placing bridge piers.
// Unlike the broad corridor exclusion, this leaves room for side supports.
const toloHalf = 3.55;
export function onTolo(east, south, pad = 0) {
  const reach = (toloHalf + .55) / SCALE + pad;
  return distToLine(east, south, TOLO_COASTAL) <= reach || distToLine(east, south, TOLO_INLAND) <= reach;
}

// Shared ends of the split lanes on either side of the Lai Ping
// roundabout. The road module draws the four arms and the ring.
export const LAI_PING_ARM_HALF = 3 * SCALE;
export const LAI_PING_NORTH = [551.3, 2642.7];
export const LAI_PING_SOUTH = [559.2, 2691.9];
export const LAI_PING_CENTRE = [544.8, 2669.8];

// Set the landing above the uphill edge, then return to the
// terrain-following grade beyond the two forks and Hung Kiu Lane.
export function laiPingLandingY(e, s) {
  return 7.85 - Math.max(0, hypot2(e, s, ...LAI_PING_CENTRE) - 33) * SCALE * 0.21;
}

// OSM 772685378 from the Lai Ping fork to the foothills road. The third
// ordinate is metres above the model datum. The LandsD 3D map
// (7-NE-22C, 7-SE-2A/B) puts the crest at ~33 mPD and the footbridge at
// ~30 mPD. Blend the campus vertical offset out towards the southern join.
export const TAI_PO_SOUTH = [
  [...LAI_PING_SOUTH, 7.85 / SCALE], [561.2, 2696.6, 7.85 / SCALE],
  [566.8, 2708.9, 14.75], [574.5, 2723.4, 15.53], [583.4, 2735.9, 16.28],
  [596.5, 2753.2, 17.55], [611.6, 2771.5, 18.91], [632.1, 2796.3, 20.48],
  [641.3, 2809.7, 20.84], [646.1, 2820.5, 20.66], [649.7, 2831.4, 20.41],
  [651.8, 2843.8, 20.04], [652.3, 2855.1, 19.53], [651.8, 2865.3, 19.03],
  [649.9, 2876.2, 18.48], [647.2, 2887.8, 18.15], [643.2, 2899.1, 18.08],
  [634.1, 2920.1, 18.14], [616.4, 2954.6, 18.55], [604.8, 2979.5, 19.05],
  [594.3, 3007.9, 19.66], [582.2, 3055.3, 20.29], [574.9, 3082.8, 20.01],
  [570.6, 3095.8, 19.79], [563.7, 3110.4, 19.39], [554.7, 3126.1, 18.97],
  [548.3, 3134.8, 18.8], [541.9, 3142.5, 18.57], [532.5, 3150.3, 18.35],
  [522.9, 3157.1, 18.16], [508.8, 3165, 18.05], [501, 3168.9, 18.07],
  [480.9, 3176.8, 18.91], [466.8, 3182.2, 19.64],
];

// Share a cross-slope level with the terrain cut and footbridge landing.
export function taiPoSouthLevel(e, s) {
  const { index, t } = nearestOnLine(e, s, TAI_PO_SOUTH);
  return lerp(TAI_PO_SOUTH[index][2], TAI_PO_SOUTH[index + 1][2], t);
}

// Tai Po Road – Ma Liu Shui, OSM 3-lane alignment along the western / southern ridge.
const TAI_PO_NORTH = [
  [-414, 1759], [-390, 1778], [-321, 1834], [-269, 1875], [-238, 1893], [-217, 1900],
  [-194, 1905], [-159, 1914], [-126, 1930], [-103, 1948], [-59, 1992],
  // Follow the mapped bend with a small uphill offset past the
  // residential walls to leave room for the downhill footway.
  [27, 2072.2], [105.1, 2145.6], [167.6, 2201.2], [208.2, 2238.9],
  [238.6, 2268.4], [258.5, 2288.9], [279.8, 2312.9], [301.6, 2339.8],
  [334.2, 2382.5], [370.8, 2417.4], [400.5, 2442.7], [427.9, 2466], [501, 2525], [522, 2542], [529, 2551],
  [541, 2572], [548, 2594], [549.1, 2612.6], [549.7, 2622.9], [550.3, 2633.1],
  LAI_PING_NORTH,
];

// Four individual OSM artwork nodes (5265896248, 6238, 6254, 6231)
// in survey metres. The two pairs flank the ramp, with an open centre.
export const FOUR_PILLARS = [
  [-154.46, 1881.17], [-151.29, 1882.23], [-144.96, 1884.31], [-141.81, 1885.25],
];
const PIER_WIDTH = .44;
const axis = Math.atan2(FOUR_PILLARS[3][1] - FOUR_PILLARS[0][1], FOUR_PILLARS[3][0] - FOUR_PILLARS[0][0]);
export const pierFootprints = FOUR_PILLARS.map(([e, s]) => {
  const half = PIER_WIDTH / (2 * SCALE);
  return [[-1,-1], [1,-1], [1,1], [-1,1]].map(([a,b]) => [
    e + half * (a * Math.cos(axis) - b * Math.sin(axis)),
    s + half * (a * Math.sin(axis) + b * Math.cos(axis)),
  ]);
});

// The ramp and the highway share a level crossing. Keep the pavement
// through the paired piers level, then follow the uphill bend.
export function mainEntranceY(e, s) {
  // The uphill approach and the outside wheel track on Tai Po Road
  // meet here. Carry the crown across the entire width of the crossing.
  return Math.max(52.72 - .087 * Math.max(0, hypot2(e,s,-159.4,1914.1) - 11),
    50.64 - .07 * Math.max(0, hypot2(e,s,-148.12,1883.27) - 7));
}

// Shared with the four arcs at the hospital. Elevation in scene units.
export const MEDICAL_CIRCLE_Y = 2.5;
export const CHAK_CIRCLE_Y = 3.86;

// The gate terrace and lower service road meet the highway at
// different levels. Hold each landing flat through the crossing.
export function chungChiEntryY(e, s, gateOnly = false) {
  const gate = Math.max(0, hypot2(e, s, 427.9, 2466) - 16);
  const slip = Math.max(0, hypot2(e, s, 400.5, 2442.7) - 14);
  const gateY = 29.35 - gate * SCALE * 0.22;
  return gateOnly ? gateY : Math.max(gateY, 30.85 - slip * SCALE * 0.22);
}

export function taiPoAccessY(e, s) {
  return 32.8 - Math.max(0, hypot2(e, s, 301.6, 2339.8) - 14) * SCALE * 0.18;
}

// Hold both sides of the staggered junction on one terrace. The
// carriageway here crosses the slope between two terrain samples.
export function westJunctionY(e, s) {
  const d = hypot2(e, s, -250.2, 1887);
  return 54.65 - Math.max(0, d - 18) * SCALE * 0.18;
}
const RAMPS = [
  {
    id: 'tolo-nb-exit-chak-cheung',
    points: [[954, 1899], [954, 1938], [949, 2001], [948, 2006], [947, 2022], [926, 2183], [918, 2237], [907, 2316], [907, 2324], [914, 2343.7]],
    elevate: true,
  },
  {
    id: 'tolo-sb-slip-science-park',
    points: [[935, 1847], [915, 1929], [902, 1979], [875, 2058], [832, 2254], [811, 2285], [780.2, 2308.9], [772.4, 2320.2]],
    elevate: true,
  },
];

const CHAK_CHEUNG_FLYOVER = [
  [785, 2323], [800, 2331], [820, 2338], [850, 2344], [883, 2348], [900, 2349], [920, 2347],
];

const MAIN_JUNCTION = { east: -159.4, south: 1914.1 };
const CHUNG_CHI_GATE = { east: 436.5, south: 2453.7 };

// The two approaches to the bridge leave the campus survey at the
// southeast corner. Share their centrelines with the tree clearance mask.
export const TATE_APPROACHES = [
  [[820.1,2727.5],[839,2755.2],[866.1,2783.8],[934.5,2843.5],[1176,3054]],
  [[833.4,2542],[841,2593],[849,2655],[856.9,2683.6],[867.2,2720.3],[891.8,2767],[944,2826],[1036.8,2915.5],[1084.5,2958.7],[1184,3041]],
];

// Relative height in metres. Ease the decks onto the southern shelf,
// above both overlapping terrain meshes at the edge of the survey.
export function southernHighwayLevel(s) {
  return Math.max(0, Math.min(12.8, (s-2738)*.072));
}

export const HIGHWAY_CORRIDOR_EXCLUSIONS = [
  { id: 'tolo-highway', halfWidthM: 32, points: midpointLine(TOLO_COASTAL, TOLO_INLAND) },
  { id: 'tai-po-road-ma-liu-shui', halfWidthM: 16, points: [...TAI_PO_NORTH, ...TAI_PO_SOUTH] },
  { id: 'chak-cheung-flyover', halfWidthM: 14, points: CHAK_CHEUNG_FLYOVER },
  ...TATE_APPROACHES.map((points,i) => ({id:'tate-approach-'+i, halfWidthM:8.5, points})),
];

export function pointInHighwayCorridor(east, south, pad = 0) {
  for (const corridor of HIGHWAY_CORRIDOR_EXCLUSIONS) {
    if (distToLine(east, south, corridor.points) <= corridor.halfWidthM + pad) return true;
  }
  return false;
}

function midpointLine(a, b) {
  const n = Math.max(a.length, b.length);
  const out = [];
  for (let i = 0; i < n; i++) {
    const pa = a[Math.min(a.length - 1, Math.round((i / (n - 1)) * (a.length - 1)))];
    const pb = b[Math.min(b.length - 1, Math.round((i / (n - 1)) * (b.length - 1)))];
    out.push([(pa[0] + pb[0]) * 0.5, (pa[1] + pb[1]) * 0.5]);
  }
  return out;
}

function hypot2(ax, az, bx, bz) {
  return Math.hypot(bx - ax, bz - az);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function distToSegment(px, pz, a, b) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / len2));
  return Math.hypot(px - (a[0] + dx * t), pz - (a[1] + dz * t));
}

function distToLine(east, south, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    best = Math.min(best, distToSegment(east, south, line[i], line[i + 1]));
  }
  return best;
}

function nearestOnLine(east, south, line) {
  let best = { d: Infinity, e: east, s: south, tx: 1, tz: 0 };
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i];
    const b = line[i + 1];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((east - a[0]) * dx + (south - a[1]) * dz) / len2));
    const e = a[0] + dx * t;
    const s = a[1] + dz * t;
    const d = Math.hypot(east - e, south - s);
    if (d < best.d) {
      const len = Math.hypot(dx, dz) || 1;
      best = { d, e, s, tx: dx / len, tz: dz / len, index: i, t };
    }
  }
  return best;
}

function inHero(east, south, pad = 0) {
  return east >= HERO.east0 - pad && east <= HERO.east1 + pad
    && south >= HERO.south0 - pad && south <= HERO.south1 + pad;
}

function inStationCore(east, south) {
  return east >= STATION_CORE.east0 && east <= STATION_CORE.east1
    && south >= STATION_CORE.south0 && south <= STATION_CORE.south1;
}

function inTerrain(east, south, pad = 20) {
  return east >= TERRAIN.east0 - pad && east <= TERRAIN.east1 + pad
    && south >= TERRAIN.south0 - pad && south <= TERRAIN.south1 + pad;
}

function clipToTerrain(line) {
  return line.filter((p) => inTerrain(p[0], p[1], 8));
}

function dedupe(line, eps = 0.35) {
  const out = [];
  for (const p of line) {
    if (!out.length || hypot2(out[out.length - 1][0], out[out.length - 1][1], p[0], p[1]) >= eps) {
      out.push([p[0], p[1]]);
    }
  }
  return out;
}

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function smoothResample(line, step = 6) {
  const pts = dedupe(line);
  if (pts.length < 2) return pts;
  if (pts.length === 2) {
    const len = hypot2(pts[0][0], pts[0][1], pts[1][0], pts[1][1]);
    const n = Math.max(1, Math.round(len / step));
    const out = [];
    for (let i = 0; i <= n; i++) out.push([lerp(pts[0][0], pts[1][0], i / n), lerp(pts[0][1], pts[1][1], i / n)]);
    return out;
  }
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const segLen = hypot2(p1[0], p1[1], p2[0], p2[1]);
    const n = Math.max(2, Math.ceil(segLen / Math.max(1.8, step * 0.5)));
    for (let k = 0; k < n; k++) dense.push(catmullRom(p0, p1, p2, p3, k / n));
  }
  dense.push(pts[pts.length - 1]);
  const out = [dense[0]];
  let acc = 0;
  for (let i = 1; i < dense.length; i++) {
    acc += hypot2(dense[i - 1][0], dense[i - 1][1], dense[i][0], dense[i][1]);
    if (acc >= step || i === dense.length - 1) {
      out.push(dense[i]);
      acc = 0;
    }
  }
  return dedupe(out, 0.2);
}

function framesFromSurvey(line, surveyToScene) {
  const scene = line.map((p) => {
    const [x, z] = surveyToScene(p[0], p[1]);
    return { e: p[0], s: p[1], x, z };
  });
  const frames = [];
  let dist = 0;
  for (let i = 0; i < scene.length; i++) {
    const prev = scene[Math.max(0, i - 1)];
    const next = scene[Math.min(scene.length - 1, i + 1)];
    let tx = next.x - prev.x;
    let tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    tx /= len;
    tz /= len;
    if (i) dist += Math.hypot(scene[i].x - scene[i - 1].x, scene[i].z - scene[i - 1].z);
    frames.push({ ...scene[i], tx, tz, nx: -tz, nz: tx, dist });
  }
  return frames;
}

function offsetPoint(frame, lateral) {
  return [frame.x + frame.nx * lateral, frame.z + frame.nz * lateral];
}

class MeshBuf {
  constructor() {
    this.pos = [];
    this.uv = [];
    this.idx = [];
  }
  vert(x, y, z, u, v) {
    this.pos.push(x, y, z);
    this.uv.push(u, v);
    return this.pos.length / 3 - 1;
  }
  quad(a, b, c, d) {
    this.idx.push(a, b, c, a, c, d);
  }
  tri(a, b, c) {
    this.idx.push(a, b, c);
  }
  geometry(THREE) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setIndex(this.idx);
    geo.computeVertexNormals();
    return geo;
  }
}

function addMesh(THREE, group, buf, material, name) {
  if (!buf.idx.length) return null;
  const mesh = new THREE.Mesh(buf.geometry(THREE), material);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.userData.noCast = true;
  mesh.name = name;
  group.add(mesh);
  return mesh;
}

function emitStrip(buf, frames, lat0, lat1, y0fn, y1fn) {
  let prev = null;
  for (const frame of frames) {
    const [x0, z0] = offsetPoint(frame, lat0);
    const [x1, z1] = offsetPoint(frame, lat1);
    const a = buf.vert(x0, y0fn(frame), z0, 0, frame.dist * 0.12);
    const b = buf.vert(x1, y1fn(frame), z1, 1, frame.dist * 0.12);
    if (prev) buf.quad(prev[0], prev[1], b, a);
    prev = [a, b];
  }
}

function emitWall(buf, frames, lateral, yTop, yBot) {
  let prev = null;
  for (const frame of frames) {
    const [x, z] = offsetPoint(frame, lateral);
    const a = buf.vert(x, yTop(frame), z, 0, frame.dist * 0.1);
    const b = buf.vert(x, yBot(frame), z, 1, frame.dist * 0.1);
    if (prev) buf.quad(prev[0], a, b, prev[1]);
    prev = [a, b];
  }
}

function makeCanvasTexture(THREE, draw, w = 256, h = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

const SIGN_FONT_CJK = '"WenQuanYi Micro Hei", "Droid Sans Fallback", "Noto Sans CJK TC", sans-serif';
const SIGN_FONT_LATIN = '"Noto Sans", "WenQuanYi Micro Hei", Arial, sans-serif';

function makeSignTexture(THREE, spec) {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#00703c';
  ctx.fillRect(0, 0, 1536, 768);
  ctx.strokeStyle = '#f4f7f2';
  ctx.lineWidth = 22;
  ctx.strokeRect(22, 22, 1492, 724);
  ctx.strokeStyle = '#d7eadc';
  ctx.lineWidth = 4;
  ctx.strokeRect(46, 46, 1444, 676);

  const rows = spec.rows || [];
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  rows.forEach((row, i) => {
    const y = 168 + i * 168;
    ctx.fillStyle = '#f7fbf6';
    ctx.font = `bold 92px ${SIGN_FONT_CJK}`;
    ctx.fillText(row.zh, 92, y - 28);
    ctx.font = `bold 54px ${SIGN_FONT_LATIN}`;
    ctx.fillText(row.en, 96, y + 48);
    ctx.beginPath();
    ctx.moveTo(1288, y);
    ctx.lineTo(1398, y);
    ctx.lineTo(1398, y - 22);
    ctx.lineTo(1468, y + 18);
    ctx.lineTo(1398, y + 58);
    ctx.lineTo(1398, y + 36);
    ctx.lineTo(1288, y + 36);
    ctx.closePath();
    ctx.fill();
  });

  if (spec.route) {
    ctx.fillStyle = '#f7fbf6';
    ctx.fillRect(92, 78, 118, 62);
    ctx.fillStyle = '#00703c';
    ctx.font = `bold 42px ${SIGN_FONT_LATIN}`;
    ctx.textAlign = 'center';
    ctx.fillText(spec.route, 151, 110);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function sampleDeck(getGroundY, frame, half, lift) {
  const [lx, lz] = offsetPoint(frame, -half);
  const [rx, rz] = offsetPoint(frame, half);
  const hL = getGroundY(lx, lz);
  const hC = getGroundY(frame.x, frame.z);
  const hR = getGroundY(rx, rz);
  return {
    hL,
    hC,
    hR,
    deck: Math.max(hL, hC, hR) + lift,
  };
}

function smoothHeights(frames, key, radius = 3) {
  const src = frames.map((f) => f[key]);
  for (let i = 0; i < frames.length; i++) {
    let sum = 0;
    let n = 0;
    for (let k = i - radius; k <= i + radius; k++) {
      if (k < 0 || k >= frames.length) continue;
      sum += src[k];
      n += 1;
    }
    frames[i][key] = sum / n;
  }
  for (const frame of frames) {
    frame[key] = Math.max(frame[key], frame.hL, frame.hC, frame.hR);
  }
}

function prepareFrames(line, surveyToScene, getGroundY, half, lift, step) {
  const frames = framesFromSurvey(smoothResample(clipToTerrain(line), step), surveyToScene);
  for (const frame of frames) {
    const sample = sampleDeck(getGroundY, frame, half, lift);
    frame.hL = sample.hL;
    frame.hC = sample.hC;
    frame.hR = sample.hR;
    frame.deck = sample.deck;
  }
  smoothHeights(frames, 'deck', 4);
  return frames;
}

function lerpLaneFrame(a, b, u) {
  const nx = lerp(a.nx, b.nx, u);
  const nz = lerp(a.nz, b.nz, u);
  const nlen = Math.hypot(nx, nz) || 1;
  return {
    x: lerp(a.x, b.x, u),
    z: lerp(a.z, b.z, u),
    nx: nx / nlen,
    nz: nz / nlen,
    deck: lerp(a.deck, b.deck, u),
    dist: lerp(a.dist, b.dist, u),
  };
}

// The aerial over Chek Nai Ping shows white hatching along the centre
// of Tai Po Road, including the gap between the two hillside meshes.
// Each half starts at the same survey station and runs away from it.
export function villageMedian(points, scale, quad) {
  const half = 1.18 * scale, line = .075 * scale;
  const at = (p,k) => [p.x+k*p.nx, p.y+.086*scale, p.z+k*p.nz];
  for (let i=1; i<points.length; i++) {
    const a=points[i-1], b=points[i];
    for (const k of [-half,half]) {
      quad(at(a,k-line),at(a,k+line),at(b,k-line),at(b,k+line));
    }
    // Interpolate across each pair of sections so stripes stay on the
    // crown through the bend and the change in gradient.
    const corner = (d,k) => {
      const t=(d-a.d)/(b.d-a.d), end=at(b,k);
      return at(a,k).map((v,j)=>lerp(v,end[j],t));
    };
    const period=2.8*scale, span=1.42*scale;
    for (let d=period*Math.floor(a.d/period)+.68*scale; d<b.d; d+=period) {
      const lo=Math.max(a.d,d), hi=Math.min(b.d,d+span);
      if (lo>=hi) continue;
      const k=half*(1-2*(lo-d)/span), m=half*(1-2*(hi-d)/span);
      quad(corner(lo,k-line*2),corner(lo,k+line*2),corner(hi,m-line*2),corner(hi,m+line*2));
    }
  }
}

function addDashedLane(buf, frames, lateral, yLift, dash = 3.8, gap = 2.8, halfW = 0.09) {
  if (!frames || frames.length < 2) return;
  const period = dash + gap;
  const step = 0.38;
  let prev = null;
  let prevDrawing = false;
  const emit = (frame) => {
    const phase = ((frame.dist % period) + period) % period;
    const drawing = phase < dash;
    if (!drawing) {
      prev = null;
      prevDrawing = false;
      return;
    }
    const y = frame.deck + yLift;
    const [x0, z0] = offsetPoint(frame, lateral - halfW);
    const [x1, z1] = offsetPoint(frame, lateral + halfW);
    const a = buf.vert(x0, y, z0, 0, frame.dist);
    const b = buf.vert(x1, y, z1, 1, frame.dist);
    if (prev && prevDrawing) buf.quad(prev[0], prev[1], b, a);
    prev = [a, b];
    prevDrawing = true;
  };
  emit(frames[0]);
  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i];
    const b = frames[i + 1];
    const span = Math.max(1e-6, b.dist - a.dist);
    const n = Math.max(1, Math.ceil(span / step));
    for (let k = 1; k <= n; k++) emit(lerpLaneFrame(a, b, k / n));
  }
}

function addWBeamBarrier(THREE, group, frames, lateral, name) {
  if (!frames || frames.length < 2) return;
  const steel = new THREE.MeshStandardMaterial({
    color: 0xe4eaee, roughness: 0.22, metalness: 0.82, side: THREE.DoubleSide,
  });
  const postMat = new THREE.MeshStandardMaterial({ color: 0xc5ced4, roughness: 0.28, metalness: 0.74 });
  const rubMat = new THREE.MeshStandardMaterial({ color: 0x3a4046, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide });
  const rail = new MeshBuf();
  emitStrip(rail, frames, lateral - 0.11, lateral + 0.11, (f) => f.deck + 0.76, (f) => f.deck + 0.76);
  emitStrip(rail, frames, lateral - 0.1, lateral + 0.1, (f) => f.deck + 0.5, (f) => f.deck + 0.5);
  emitWall(rail, frames, lateral - 0.11, (f) => f.deck + 0.84, (f) => f.deck + 0.4);
  emitWall(rail, frames, lateral + 0.11, (f) => f.deck + 0.84, (f) => f.deck + 0.4);
  addMesh(THREE, group, rail, steel, name);
  const rub = new MeshBuf();
  emitStrip(rub, frames, lateral - 0.12, lateral + 0.12, (f) => f.deck + 0.38, (f) => f.deck + 0.38);
  addMesh(THREE, group, rub, rubMat, name + '-rub');
  const postGeo = new THREE.BoxGeometry(0.09, 0.78, 0.09);
  const capGeo = new THREE.BoxGeometry(0.16, 0.05, 0.12);
  let next = frames[0].dist;
  for (const frame of frames) {
    if (frame.dist < next) continue;
    next += 3.4;
    const [x, z] = offsetPoint(frame, lateral);
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(x, frame.deck + 0.39, z);
    post.castShadow = true;
    group.add(post);
    const cap = new THREE.Mesh(capGeo, steel);
    cap.position.set(x, frame.deck + 0.78, z);
    group.add(cap);
  }
}

function addMedianCrashBarrier(THREE, group, frames) {
  addWBeamBarrier(THREE, group, frames, -0.22, 'tolo-median-crash-barrier-a');
  addWBeamBarrier(THREE, group, frames, 0.22, 'tolo-median-crash-barrier-b');
  const steel = new THREE.MeshStandardMaterial({ color: 0xd5dbe0, roughness: 0.24, metalness: 0.8 });
  const cap = new MeshBuf();
  emitStrip(cap, frames, -0.28, 0.28, (f) => f.deck + 0.82, (f) => f.deck + 0.82);
  addMesh(THREE, group, cap, steel, 'tolo-median-crash-cap');
}

function outerLateralSign(frame, other, half) {
  const plus = offsetPoint(frame, half);
  const minus = offsetPoint(frame, -half);
  const dPlus = Math.hypot(plus[0] - other.x, plus[1] - other.z);
  const dMinus = Math.hypot(minus[0] - other.x, minus[1] - other.z);
  return dPlus >= dMinus ? 1 : -1;
}

function addOuterCrashBarrier(THREE, group, frames, otherFrames, half, name) {
  if (!frames.length || !otherFrames.length) return;
  const shifted = frames.map((frame, i) => {
    const other = otherFrames[Math.min(otherFrames.length - 1, Math.round((i / Math.max(1, frames.length - 1)) * (otherFrames.length - 1)))];
    const sign = outerLateralSign(frame, other, half + 0.28);
    const [x, z] = offsetPoint(frame, sign * (half + 0.28));
    return { ...frame, x, z };
  });
  addWBeamBarrier(THREE, group, shifted, 0, name);
}

function addMedianLamps(THREE, group, frames) {
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xcfd4d8, roughness: 0.28, metalness: 0.62 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xf4f0e2, roughness: 0.28, metalness: 0.08, emissive: 0xfff1c2, emissiveIntensity: 0.42,
  });
  const poleGeo = new THREE.CylinderGeometry(0.07, 0.1, 6.35, 10);
  const armGeo = new THREE.BoxGeometry(2.15, 0.06, 0.06);
  const headGeo = new THREE.BoxGeometry(0.62, 0.1, 0.28);
  let next = 16;
  for (const frame of frames) {
    if (frame.dist < next) continue;
    next += 26;
    if (inStationCore(frame.e, frame.s)) continue;
    const lamp = new THREE.Group();
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 3.18;
    pole.castShadow = true;
    lamp.add(pole);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 10), poleMat);
    collar.position.y = 6.28;
    lamp.add(collar);
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(armGeo, poleMat);
      arm.position.set(side * 0.92, 6.18, 0);
      const head = new THREE.Mesh(headGeo, lampMat);
      head.position.set(side * 1.92, 6.04, 0);
      lamp.add(arm, head);
    }
    lamp.position.set(frame.x, frame.deck, frame.z);
    lamp.rotation.y = Math.atan2(frame.tx, frame.tz);
    lamp.name = 'tolo-median-lamp';
    group.add(lamp);
  }
}

function nearestFrameBySouth(frames, south) {
  return frames.reduce((best, f) => (Math.abs(f.s - south) < Math.abs(best.s - south) ? f : best), frames[0]);
}

function outerShoulderPoint(frame, other, lateral) {
  const plus = offsetPoint(frame, lateral);
  const minus = offsetPoint(frame, -lateral);
  const dPlus = Math.hypot(plus[0] - other.x, plus[1] - other.z);
  const dMinus = Math.hypot(minus[0] - other.x, minus[1] - other.z);
  return dPlus >= dMinus ? plus : minus;
}

function addGantry(THREE, group, coastalFrame, inlandFrame, signTex, name) {
  const steel = new THREE.MeshStandardMaterial({ color: 0x8d949b, roughness: 0.38, metalness: 0.55 });
  const concrete = new THREE.MeshStandardMaterial({ color: 0xc8c2b6, roughness: 0.88 });
  const gantry = new THREE.Group();
  gantry.name = name;
  const postH = 7.65;
  const chordDrop = 1.08;
  const shoulder = 5.28;
  const left = outerShoulderPoint(inlandFrame, coastalFrame, shoulder);
  const right = outerShoulderPoint(coastalFrame, inlandFrame, shoulder);
  const deck = Math.max(coastalFrame.deck, inlandFrame.deck);
  const dx = right[0] - left[0];
  const dz = right[1] - left[1];
  const span = Math.hypot(dx, dz) || 1;
  const yawSpan = Math.atan2(dx, dz);
  const mx = (left[0] + right[0]) * 0.5;
  const mz = (left[1] + right[1]) * 0.5;
  const tx = coastalFrame.tx;
  const tz = coastalFrame.tz;
  for (const [x, z] of [left, right]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.34, postH, 0.34), steel);
    post.position.set(x, deck + postH * 0.5, z);
    gantry.add(post);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.92), concrete);
    foot.position.set(x, deck + 0.11, z);
    gantry.add(foot);
  }
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, span + 0.42), steel);
  top.position.set(mx, deck + postH, mz);
  top.rotation.y = yawSpan;
  gantry.add(top);
  const lower = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, span + 0.42), steel);
  lower.position.set(mx, deck + postH - chordDrop, mz);
  lower.rotation.y = yawSpan;
  gantry.add(lower);
  const braceCount = 10;
  for (let i = 0; i <= braceCount; i++) {
    const t = i / braceCount;
    const x = lerp(left[0], right[0], t);
    const z = lerp(left[1], right[1], t);
    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.07, chordDrop, 0.07), steel);
    upright.position.set(x, deck + postH - chordDrop * 0.5, z);
    gantry.add(upright);
    if (i < braceCount) {
      const nx = lerp(left[0], right[0], (i + 0.5) / braceCount);
      const nz = lerp(left[1], right[1], (i + 0.5) / braceCount);
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.06, chordDrop * 1.18, 0.06), steel);
      brace.position.set(nx, deck + postH - chordDrop * 0.5, nz);
      brace.rotation.z = (i % 2 === 0 ? 0.62 : -0.62);
      brace.rotation.y = yawSpan;
      gantry.add(brace);
    }
  }
  const signW = 10.6;
  const signH = 2.62;
  const signTop = postH - chordDrop - 0.28;
  const signY = deck + signTop - signH * 0.5;
  const signMat = new THREE.MeshBasicMaterial({ map: signTex, side: THREE.FrontSide });
  const hangers = [-3.4, 3.4];
  const boards = [
    { frame: coastalFrame, dir: 1 },
    { frame: inlandFrame, dir: -1 },
  ];
  for (const board of boards) {
    const along = 0.78 * board.dir;
    const sx = board.frame.x + tx * along;
    const sz = board.frame.z + tz * along;
    const yaw = Math.atan2(tx, tz) + (board.dir < 0 ? Math.PI : 0);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), signMat);
    sign.position.set(sx, signY, sz);
    sign.rotation.y = yaw;
    gantry.add(sign);
    const signBack = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), signMat);
    signBack.position.set(sx - tx * 0.04 * board.dir, signY, sz - tz * 0.04 * board.dir);
    signBack.rotation.y = yaw + Math.PI;
    gantry.add(signBack);
    for (const lat of hangers) {
      const hx = sx + Math.cos(yaw) * lat;
      const hz = sz - Math.sin(yaw) * lat;
      const hanger = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.06), steel);
      hanger.position.set(hx, deck + signTop + 0.12, hz);
      gantry.add(hanger);
    }
  }
  group.add(gantry);
}

function noiseBarrierStretch(frames, south0, south1) {
  return frames.filter((f) => f.s >= south0 && f.s <= south1);
}

function addAcousticBarriers(THREE, group, frames, lateral, curved) {
  if (frames.length < 2) return;
  const postMat = new THREE.MeshStandardMaterial({ color: 0x8ebfbb, roughness: 0.34, metalness: 0.38 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xc5ddd9, roughness: 0.3, metalness: 0.42 });
  const panelMat = new THREE.MeshStandardMaterial({
    color: 0x3eaaa4, roughness: 0.12, metalness: 0.12, transparent: true, opacity: 0.68, side: THREE.DoubleSide,
  });
  const paleMat = new THREE.MeshStandardMaterial({
    color: 0xa9d4d0, roughness: 0.16, metalness: 0.1, transparent: true, opacity: 0.52, side: THREE.DoubleSide,
  });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xb7b1a6, roughness: 0.86, side: THREE.DoubleSide });
  const base = new MeshBuf();
  const panel = new MeshBuf();
  const pale = new MeshBuf();
  emitWall(base, frames, lateral, (f) => f.deck + 0.85, (f) => f.deck + 0.02);
  emitWall(panel, frames, lateral, (f) => f.deck + 3.15, (f) => f.deck + 0.85);
  emitWall(pale, frames, lateral, (f) => f.deck + 4.35, (f) => f.deck + 3.15);
  addMesh(THREE, group, base, baseMat, 'tolo-noise-barrier-base');
  addMesh(THREE, group, panel, panelMat, 'tolo-noise-barrier');
  addMesh(THREE, group, pale, paleMat, 'tolo-noise-barrier-pale');
  const rail = new MeshBuf();
  emitStrip(rail, frames, lateral - 0.05, lateral + 0.05, (f) => f.deck + 4.42, (f) => f.deck + 4.42);
  addMesh(THREE, group, rail, railMat, 'tolo-noise-barrier-rail');
  if (curved) {
    const lip = new MeshBuf();
    emitStrip(
      lip,
      frames,
      lateral,
      lateral + Math.sign(lateral || 1) * 1.15,
      (f) => f.deck + 4.35,
      (f) => f.deck + 5.15,
    );
    addMesh(THREE, group, lip, panelMat, 'tolo-noise-barrier-curve');
  }
  const postGeo = new THREE.CylinderGeometry(0.07, 0.08, 4.48, 8);
  const capGeo = new THREE.BoxGeometry(0.2, 0.08, 0.2);
  let next = frames[0].dist;
  for (const frame of frames) {
    if (frame.dist < next) continue;
    next += 3.05;
    const [x, z] = offsetPoint(frame, lateral);
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(x, frame.deck + 2.26, z);
    post.name = 'tolo-noise-barrier-post';
    group.add(post);
    const cap = new THREE.Mesh(capGeo, railMat);
    cap.position.set(x, frame.deck + 4.5, z);
    group.add(cap);
  }
}

function makeVehicle(THREE, kind) {
  const g = new THREE.Group();
  const paint = {
    'silver-car': 0xcfd5da,
    'white-car': 0xf2f4f6,
    'red-car': 0xb42332,
    taxi: 0xc4162a,
    kmb: 0xc8102e,
    truck: 0xe8eef2,
  };
  const bodyMat = new THREE.MeshStandardMaterial({
    color: paint[kind] || 0xd8dde2, roughness: 0.38, metalness: 0.22,
  });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a2830, roughness: 0.16, metalness: 0.24 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1e22, roughness: 0.7 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xf4f1d8, roughness: 0.28, emissive: 0xfff3c4, emissiveIntensity: 0.45 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x8a1c1c, roughness: 0.32, emissive: 0x6a1010, emissiveIntensity: 0.35 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf0e2b8, roughness: 0.42, metalness: 0.08 });
  const silverRoof = new THREE.MeshStandardMaterial({ color: 0xd9dee3, roughness: 0.34, metalness: 0.28 });
  const isBus = kind === 'kmb';
  const isCar = kind !== 'kmb' && kind !== 'truck';
  if (isBus) {
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.92, 5.7), bodyMat);
    lower.position.y = 0.78;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.86, 5.55), bodyMat);
    upper.position.y = 1.68;
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 5.62), creamMat);
    band.position.y = 1.22;
    const glassLo = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.38, 4.7), glassMat);
    glassLo.position.y = 0.92;
    const glassHi = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 4.7), glassMat);
    glassHi.position.y = 1.78;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 5.4), creamMat);
    roof.position.y = 2.14;
    g.add(lower, upper, band, glassLo, glassHi, roof);
  } else if (kind === 'truck') {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.28, 1.45), bodyMat);
    cab.position.set(0, 0.92, 1.5);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.48, 3.15), bodyMat);
    box.position.set(0, 1.12, -0.68);
    g.add(cab, box);
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.52, 2.28), bodyMat);
    body.position.y = 0.48;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.44, 1.12), glassMat);
    cabin.position.set(0, 0.92, -0.06);
    g.add(body, cabin);
    if (kind === 'taxi') {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 1.16), silverRoof);
      roof.position.set(0, 1.16, -0.06);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.16), creamMat);
      lamp.position.set(0, 1.24, -0.06);
      g.add(roof, lamp);
    }
  }
  const nose = isBus ? 2.82 : kind === 'truck' ? 2.22 : 1.12;
  const tail = isBus ? -2.82 : kind === 'truck' ? -2.22 : -1.12;
  const lampY = isCar ? 0.5 : 0.7;
  for (const x of [-0.36, 0.36]) {
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.06), lampMat);
    head.position.set(x, lampY, nose);
    g.add(head);
    const rear = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.05), tailMat);
    rear.position.set(x, lampY, tail);
    g.add(rear);
  }
  const wheelR = 0.2;
  const axleZ = isCar ? [-0.68, 0.68] : [-1.7, 1.55];
  const axleX = isBus ? 0.5 : 0.48;
  for (const z of axleZ) {
    for (const x of [-axleX, axleX]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.15, 10), darkMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, wheelR, z);
      g.add(wheel);
    }
  }
  g.userData.kind = kind;
  g.userData.halfWidth = isBus ? 0.7 : kind === 'truck' ? 0.68 : 0.58;
  g.scale.setScalar(1.08);
  g.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return g;
}

function sampleHighwayFrame(frames, dist) {
  const last = frames[frames.length - 1].dist;
  const target = ((dist % last) + last) % last;
  let lo = 0;
  let hi = frames.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].dist <= target) lo = mid;
    else hi = mid;
  }
  const a = frames[lo];
  const b = frames[hi];
  const span = (b.dist - a.dist) || 1e-6;
  const u = (target - a.dist) / span;
  return {
    x: lerp(a.x, b.x, u),
    z: lerp(a.z, b.z, u),
    tx: lerp(a.tx, b.tx, u),
    tz: lerp(a.tz, b.tz, u),
    nx: lerp(a.nx, b.nx, u),
    nz: lerp(a.nz, b.nz, u),
    deck: lerp(a.deck, b.deck, u),
    pitch: Math.atan2(b.deck - a.deck, span),
  };
}

function addHighwayTraffic(THREE, group, coastal, inland, taiPo) {
  const fleet = [];
  const specs = [
    { frames: coastal, dir: 1, lanes: [-2.05, 0, 2.05], count: 15 },
    { frames: inland, dir: -1, lanes: [-2.05, 0, 2.05], count: 15 },
    // Increasing chainage has its left kerb on the negative normal.
    { frames: taiPo, dir: 1, lanes: [-1.55], count: 8 },
    { frames: taiPo, dir: -1, lanes: [1.55], count: 8 },
  ];
  const kinds = ['white-car', 'silver-car', 'taxi', 'kmb', 'red-car', 'silver-car', 'white-car', 'kmb', 'taxi'];
  specs.forEach((spec, si) => {
    const last = spec.frames[spec.frames.length - 1].dist;
    for (let i = 0; i < spec.count; i++) {
      const kind = kinds[(i + si) % kinds.length];
      const mesh = makeVehicle(THREE, kind);
      mesh.name = `tolo-traffic-${si}-${i}`;
      const lane = spec.lanes[i % spec.lanes.length];
      const dist = (last * (i + 0.35 + si * 0.17)) / spec.count;
      // One speed per lane prevents faster cars overtaking through buses.
      const speed = (si < 2 ? 11.5 + .85 * lane * spec.dir : 6.3) * spec.dir;
      fleet.push({ mesh, frames: spec.frames, lane, dist, speed });
      group.add(mesh);
    }
  });
  const place = (item) => {
    const f = sampleHighwayFrame(item.frames, item.dist);
    const nlen = Math.hypot(f.nx, f.nz) || 1;
    item.mesh.position.set(f.x + (f.nx / nlen) * item.lane, f.deck + 0.012, f.z + (f.nz / nlen) * item.lane);
    item.mesh.position.y -= stationDrop(item.mesh.position.x,item.mesh.position.z);
    const dir = Math.sign(item.speed);
    item.mesh.rotation.set(-f.pitch * dir, Math.atan2(f.tx * dir, f.tz * dir), 0, 'YXZ');
  };
  fleet.forEach(place);
  group.userData.update = dt => {
    for (const item of fleet) {
      const last = item.frames.at(-1).dist;
      item.dist = (item.dist + item.speed * dt + last) % last;
      place(item);
    }
  };
}

function addPiers(THREE, group, frames, getGroundY, every = 16) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xc8c2b6, roughness: 0.86 });
  let next = 8;
  for (const frame of frames) {
    if (frame.dist < next) continue;
    next += every;
    const ground = getGroundY(frame.x, frame.z);
    const h = Math.max(1.2, frame.deck - ground);
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, h, 10), mat);
    pier.position.set(frame.x, ground + h * 0.5, frame.z);
    pier.name = 'highway-bridge-pier';
    group.add(pier);
  }
}

function nearCampusGate(east, south) {
  return Math.hypot(east - MAIN_JUNCTION.east, south - MAIN_JUNCTION.south) < 28
    || Math.hypot(east - CHUNG_CHI_GATE.east, south - CHUNG_CHI_GATE.south) < 28;
}

function addGuardrail(THREE, group, frames, lateral) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xb7bec4, roughness: 0.4, metalness: 0.45 });
  const buf = new MeshBuf();
  const openFrames = frames.filter((f) => !nearCampusGate(f.e, f.s));
  emitStrip(buf, openFrames.length > 1 ? openFrames : frames, lateral - 0.04, lateral + 0.04, (f) => f.deck + 0.72, (f) => f.deck + 0.72);
  addMesh(THREE, group, buf, mat, 'tai-po-guardrail');
  const postGeo = new THREE.BoxGeometry(0.08, 0.72, 0.08);
  let next = 0;
  for (const frame of frames) {
    if (frame.dist < next) continue;
    next += 4.2;
    if (nearCampusGate(frame.e, frame.s)) continue;
    const [x, z] = offsetPoint(frame, lateral);
    const post = new THREE.Mesh(postGeo, mat);
    post.position.set(x, frame.deck + 0.36, z);
    group.add(post);
  }
}

// A single tile for the tall exposed faces above University Station and
// along Tai Po Road. Joints and weep holes are illustrative. Keep the
// courses at a fixed scale as the height of the retaining wall changes.
function retainingFinish(THREE) {
  const map = makeCanvasTexture(THREE, ctx => {
    for (let i=0; i<4; i++) {
      const x=(i%2)*128, y=Math.floor(i/2)*80;
      ctx.fillStyle=['#cbc5b8','#d0cabd','#c9c5ba','#cecabe'][i];
      ctx.fillRect(x,y,128,80);
      ctx.fillStyle='#a19f99';
      ctx.fillRect(x,y,2,80);
      ctx.fillRect(x,y,128,1);
      ctx.fillStyle='#e4ded3';
      ctx.fillRect(x+2,y+1,1,79);
      ctx.fillRect(x+2,y+1,126,1);
      for (const u of [x+32,x+96]) {
        const wash=ctx.createLinearGradient(u,y+48,u,y+79);
        wash.addColorStop(0,'rgba(89,98,78,.25)');
        wash.addColorStop(1,'rgba(89,98,78,0)');
        ctx.fillStyle=wash;
        ctx.fillRect(u-2,y+48,4,32);
        ctx.fillStyle='#737876';
        ctx.beginPath();
        ctx.arc(u,y+48,2.6,0,2*Math.PI);
        ctx.fill();
      }
    }
  },256,160);
  return new THREE.MeshStandardMaterial({ map, roughness: .95, side: THREE.DoubleSide });
}

function addRetainingWalls(THREE, group, frames, half, getGroundY, mat) {
  let leftDrop = 0;
  let rightDrop = 0;
  for (const frame of frames) {
    const [lx, lz] = offsetPoint(frame, -half - 0.35);
    const [rx, rz] = offsetPoint(frame, half + 0.35);
    leftDrop += Math.max(0, frame.deck - getGroundY(lx, lz));
    rightDrop += Math.max(0, frame.deck - getGroundY(rx, rz));
  }
  const wallBuf = new MeshBuf();
  const lateral = leftDrop >= rightDrop ? -half - 0.2 : half + 0.2;
  let previous;
  for (const f of frames) {
    const [x,z]=offsetPoint(f,lateral);
    const top=f.deck+.04, bottom=Math.min(f.deck-.2,getGroundY(x,z)-.15);
    const u=f.dist/(8*SCALE);
    const a=wallBuf.vert(x,top,z,u,1);
    const b=wallBuf.vert(x,bottom,z,u,1-(top-bottom)/(5*SCALE));
    if (previous) wallBuf.quad(previous[0],a,b,previous[1]);
    previous=[a,b];
  }
  addMesh(THREE, group, wallBuf, mat, 'tai-po-retaining-wall');
  addGuardrail(THREE, group, frames, lateral);
}

function addBusLayby(THREE, group, frames, east, south, getGroundY, label) {
  const hit = nearestOnLine(east, south, frames.map((f) => [f.e, f.s]));
  if (hit.d > 30) return;
  const frame = frames.reduce((best, f) => (Math.hypot(f.e - hit.e, f.s - hit.s) < Math.hypot(best.e - hit.e, best.s - hit.s) ? f : best), frames[0]);
  const chungChi = label === 'chung-chi';
  const [x, z] = offsetPoint(frame, chungChi ? -5.86 : 5.86);
  const y = frame.deck + 0.08;
  const yaw = Math.atan2(-frame.tz, frame.tx);
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(7.4, 0.08, 2.6),
    new THREE.MeshStandardMaterial({ color: 0x4a5056, roughness: 0.86 })
  );
  pad.position.set(x, y, z);
  pad.rotation.y = yaw;
  pad.name = `bus-layby-${label}`;
  group.add(pad);
  const shelter = new THREE.Group();
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.1, 1.5),
    new THREE.MeshStandardMaterial({ color: 0xd9dde0, roughness: 0.55 })
  );
  roof.position.y = 2.35;
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 2.1, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x8aa0a8, roughness: 0.4, transparent: true, opacity: 0.55 })
  );
  back.position.set(0, 1.15, -0.7);
  shelter.add(roof, back);
  shelter.position.set(x, y, z);
  shelter.rotation.y = yaw;
  group.add(shelter);
}

function addFourPillars(THREE, group, surveyToScene, getGroundY) {
  // CUHK's University Main Entrance photograph shows slim fluted piers
  // with short transverse arms. There is no lintel over the vehicle lanes.
  const root = new THREE.Group();
  root.name = 'cuhk-four-pillars';
  const stone = new THREE.MeshStandardMaterial({ color: 0xf5f2e6, roughness: .78 });
  const flute = new THREE.MeshStandardMaterial({ color: 0xc4bfb0, roughness: .82 });
  const height = 5.35;
  const datum = mainEntranceY(-148.12, 1883.27) + .10;
  for (const [i, point] of FOUR_PILLARS.entries()) {
    const [x, z] = surveyToScene(...point);
    const pier = new THREE.Group();
    pier.name = 'entrance-pier-' + (i + 1);
    pier.position.set(x, datum, z);
    pier.rotation.y = -axis;
    const block = (w,h,d,u,v,t,mat = stone) => {
      const part = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat);
      part.position.set(u,v,t);
      pier.add(part);
    };
    const depth = Math.max(.32, datum - getGroundY(x,z) + .25);
    block(PIER_WIDTH, height + depth, PIER_WIDTH, 0,(height - depth)/2,0);
    for (const side of [-1,1]) {
      block(.20,height - .1,.012,0,height/2,side*.22,flute);
      block(.28,.38,.61,0,height - 1,side*.515);
    }
    root.add(pier);
  }
  group.add(root);
}

function addChungChiGate(THREE, group, surveyToScene, getGroundY) {
  const [x, z] = surveyToScene(CHUNG_CHI_GATE.east, CHUNG_CHI_GATE.south);
  const y = chungChiEntryY(CHUNG_CHI_GATE.east, CHUNG_CHI_GATE.south, true);
  const yaw = Math.atan2(435.2 - 437.2, 2456.7 - 2450.3);
  const stone = new THREE.MeshStandardMaterial({ color: 0xe7dfd0, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x6d3b32, roughness: 0.7 });
  const root = new THREE.Group();
  root.name = 'chung-chi-gate';
  for (const lat of [-2.75, 2.75]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.4, 0.7), stone);
    pier.position.set(lat, 2.2, 0);
    root.add(pier);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.55, 0.85), stone);
  lintel.position.y = 4.35;
  root.add(lintel);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.28, 1.5), roofMat);
  roof.position.y = 4.78;
  root.add(roof);
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.7, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x2f4a38, roughness: 0.6 })
  );
  plaque.position.set(0, 4.35, 0.48);
  root.add(plaque);
  // Seat each post on its own footing. The centre stays open.
  for (const lat of [-2.75, 2.75]) {
    const drop = Math.max(0.3, y - getGroundY(x + Math.cos(yaw) * lat, z - Math.sin(yaw) * lat) + 0.6);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1, drop + 0.28, 1.14), stone);
    base.position.set(lat, (0.28 - drop) / 2, 0);
    root.add(base);
  }
  root.position.set(x, y, z);
  root.rotation.y = yaw;
  group.add(root);
}

// Ma Liu Shui interchange, LandsD 7-NE-22D. Cross sections are
// [scene z, west x, east x, mPD]. Adjacent legs share their edge
// vertices at the forks. Keep the main highway free below the span.
const aboveStreet = mPD => .155 + (mPD-7.13)*SCALE;
export const TATE_JOIN = aboveStreet(17.05)/SCALE;
export const HOTEL_SLIP_JOIN = aboveStreet(10.25)/SCALE;

function drawMaLiuShui(buffers, getGroundY) {
  const { asphalt, skirt, white, curb } = buffers;
  // The hospital circle has a fitted height. Blend to the observed
  // retaining wall before reaching the hotel and the parking area.
  const stem = [
    [-42.2,76.3,82.3,7.13+(MEDICAL_CIRCLE_Y-.155)/SCALE],[-38,79,85.3,12.02],[-33.7,81.2,86.9,12.54],
    [-29,83.25,88.86,12.97],[-23.5,84.65,89.98,13.13],[-18,85.15,90.37,13.23],
    [-12.5,85.05,90.26,13.1],[0,83.45,88.71,13],[10,81.91,87.15,12.9],
    [20,80.28,85.64,12.9],[30,79.02,84.21,13.2],[40,77.93,83.04,13.5],
    [50.4,76.85,81.95,13.8],[61,75.6,81.7,14.35],[70,74.77,81.87,14.8],
    [76,74.29,82.07,15.01],[82,73.7,82.43,15.31],
  ];
  const hotel = [
    [82,73.7,78.34,15.31],[90,73.23,77.99,15.6],[100,71.76,76.51,15.5],
    [110,69.99,74.74,15.3],[120,68.06,72.78,14.6],[130,66.13,70.95,14],
    [140,64.17,68.91,13.4],[150,61.96,66.68,12.5],[160,59.93,64.45,11.8],
    [170,58.27,62.39,10.9],[178.15,57.15,60.55,10.25],
  ];
  const west = [
    [82,78.34,82.43,15.31],[90,78.1,81.9,15.44],[95,78.0,81.7,15.55],
    [100,78.3,81.8,15.62],
  ];
  // The inland arm has two lanes. Its kerbs converge with the
  // single-lane arm at the start of the three-lane span.
  const east = [
    [-54,116.78,120.96,6.98],[-44,111.15,116.04,6.98],[-34,106.44,111.64,6.98],
    [-24,103.16,108.26,7.02],[-10,99.72,105.2,7.43],[0,97.7,103.3,8.06],
    [10,95.6,101.4,8.68],[20,93.5,99.4,9.31],[35,90.4,96.6,10.22],
    [50,87.3,93.8,11.21],[65,84.4,91.0,12.34],[80,83,89.2,13.89],
    [82,82.83,88.95,14.09],[90,82.3,88.3,14.72],[95,82.1,88,15.06],
    [100,81.8,87.7,15.62],
  ];
  const [[e,s],[e1,s1]]=TATE_APPROACHES[0];
  const [x,z]=defaultSurveyToScene(e,s);
  const k=8*SCALE/Math.hypot(e1-e,s1-s);
  const joined = [
    [100,78.3,87.7,15.62],[110,79.7,88.7,15.8],[120,81.4,89.7,16.11],
    [130,84.0,92.3,16.55],[140,86.9,95.4,16.9,.45],[150,91.1,99.3,17,1.25],
    [z,x-k*(s1-s),x+k*(s1-s),17.05,k*(e1-e)],
  ];
  function point([z,l,r,h,skew=0],t,dy=0) {
    return [lerp(l,r,t),aboveStreet(h)+dy,z+skew*(1-2*t)];
  }
  function quad(buf,a,b,c,d) {
    buf.quad(buf.vert(...a,0,0),buf.vert(...b,1,0),buf.vert(...c,1,1),buf.vert(...d,0,1));
  }
  function band(buf,a,b,l,r,h) {
    quad(buf,point(a,l,h),point(a,r,h),point(b,r,h),point(b,l,h));
  }
  function segment(rows,bridgeStart=Infinity,lanes=1) {
    for (let i=1;i<rows.length;i++) {
      const a=rows[i-1], b=rows[i];
      const bridge=a[0]>=bridgeStart;
      band(asphalt,a,b,0,1,0);
      if (bridge) band(skirt,a,b,0,1,-1.32);
      // White lane dividers measured along the road, independent of
      // the irregular spacing of the cross sections.
      const pitch=5.5;
      const sample = z => a.map((n,j)=>lerp(n,b[j],(z-a[0])/(b[0]-a[0])));
      for(let z=Math.floor(a[0]/pitch)*pitch;z<b[0];z+=pitch) {
        if(z+2.6<=a[0]) continue;
        const start=sample(Math.max(z,a[0])), end=sample(Math.min(z+2.6,b[0]));
        for(let j=1;j<lanes;j++) band(white,start,end,j/lanes-.008,j/lanes+.008,.028);
      }
      for(const side of [0,1]) {
        // No transverse wall or paint across the two branch mouths.
        const opening=(rows===east && a[0]<-34) || (a===stem[0]);
        const nose=(rows===east && side===0 || rows===west && side===1) && a[0]>=95;
        const [x,y,z]=point(a,side), [u,v,w]=point(b,side);
        const bottom=bridge?y-1.32:getGroundY(x,z)-.4;
        const end=bridge?v-1.32:getGroundY(u,w)-.4;
        quad(skirt,[x,y,z],[u,v,w],[u,end,w],[x,bottom,z]);
        if(opening || nose) continue;
        const toward=side? -1:1;
        const inner=side+toward*.04;
        const high=.47;
        quad(curb,point(a,side),point(b,side),point(b,side,high),point(a,side,high));
        quad(curb,point(a,inner),point(b,inner),point(b,inner,high),point(a,inner,high));
        band(curb,a,b,side,inner,high);
        band(white,a,b,side+toward*.065,side+toward*.087,.025);
      }
    }
  }
  segment(stem.slice(0,13),Infinity,2);
  segment(stem.slice(12));
  segment(hotel);
  segment(west,82);
  segment(east,82,2);
  segment(joined,100,3);
  // Both lanes lead toward the roundabout. Separate them at the fork.
  for(let i=13;i<stem.length;i++) {
    const a=stem[i-1],b=stem[i];
    const split = r => Math.max(0,(r[0]-50.4)/31.6)*.175;
    for(const side of [-1,1]) {
      const m=.5+side*(split(a)+.015), n=.5+side*(split(b)+.015);
      quad(white,point(a,m-.009,.025),point(a,m+.009,.025),point(b,n+.009,.025),point(b,n-.009,.025));
    }
    for(let t=.25;t<1;t+=.5) {
      const c=a.map((v,j)=>lerp(v,b[j],t)), d=split(c);
      const tip=[c[0]-.82,...c.slice(1)];
      for (const end of [.5-d,.5+d]) {
        quad(white,point(c,end,.028),point(tip,.5,.028),point([tip[0]+.28,...tip.slice(1)],.5,.028),
          point([c[0]+.28,...c.slice(1)],end,.028));
      }
    }
  }
  // The surveyed shafts sit beside the highway and in the central gap.
  for(const [x,z,w,d,h] of [[83.7,106.13,1.6,1.22,15.68],[88.93,134.07,1.4,1.29,16.7],
                           [96.92,153.56,1.5,1.28,17.02],[97.81,155.08,1.5,1.28,17.02]]) {
    const base=getGroundY(x,z)-.35, top=aboveStreet(h)-1.05;
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+w*a/2,z+d*b/2]);
    for(let i=0;i<4;i++) {
      const [u,v]=corners[i], [r,s]=corners[(i+1)%4];
      quad(skirt,[u,base,v],[u,top,v],[r,top,s],[r,base,s]);
    }
  }
}

function drawCarriageway(buffers, frames, half, opts) {
  const deckOf = (f) => f.deck;
  emitStrip(buffers.asphalt, frames, -half, half, deckOf, deckOf);
  if (opts.subways) {
    // Cut the retaining walls at the two ferry paths. Close the roof
    // and both jambs so walkers see a passage through the embankment.
    const soffit = f => f.deck - .24;
    for (let i = 1; i < frames.length; i++) {
      const pair = [frames[i-1],frames[i]];
      const open = opts.subways.some(s => pair[0].s <= s && pair[1].s > s);
      emitWall(buffers.skirt, pair, -half, deckOf, open ? soffit : f => f.hL - .02);
      emitWall(buffers.skirt, pair, half, deckOf, open ? soffit : f => f.hR - .02);
      if (!open) continue;
      const wall = buffers.skirt;
      emitStrip(wall, pair, -half, half, soffit, soffit);
      for (const f of pair) {
        const [x,z] = offsetPoint(f, -half), [u,v] = offsetPoint(f, half);
        wall.quad(wall.vert(x,soffit(f),z,0,0), wall.vert(u,soffit(f),v,1,0),
          wall.vert(u,f.hR-.02,v,1,1), wall.vert(x,f.hL-.02,z,0,1));
      }
    }
  } else if (!opts.openUnderside) {
    emitWall(buffers.skirt, frames, -half, deckOf, (f) => Math.min(f.deck - 0.08, f.hL - 0.02));
    emitWall(buffers.skirt, frames, half, deckOf, (f) => Math.min(f.deck - 0.08, f.hR - 0.02));
  }
  if (opts.edge) {
    emitStrip(buffers.white, frames, -half + 0.06, -half + 0.28, (f) => f.deck + 0.055, (f) => f.deck + 0.055);
    emitStrip(buffers.white, frames, half - 0.28, half - 0.06, (f) => f.deck + 0.055, (f) => f.deck + 0.055);
  }
  if (opts.lanes === 3) {
    const lane = (half - 0.62) / 3;
    addDashedLane(buffers.white, frames, -lane, 0.062, 4.4, 2.2, 0.16);
    addDashedLane(buffers.white, frames, lane, 0.062, 4.4, 2.2, 0.16);
  } else if (opts.centerDash) {
    addDashedLane(buffers.yellow, frames, 0, 0.035, 2.6, 2.2, 0.06);
  }
  if (opts.doubleYellow) {
    emitStrip(buffers.yellow, frames, -half + 0.02, -half + 0.1, (f) => f.deck + 0.032, (f) => f.deck + 0.032);
    emitStrip(buffers.yellow, frames, -half + 0.14, -half + 0.22, (f) => f.deck + 0.032, (f) => f.deck + 0.032);
    emitStrip(buffers.yellow, frames, half - 0.22, half - 0.14, (f) => f.deck + 0.032, (f) => f.deck + 0.032);
    emitStrip(buffers.yellow, frames, half - 0.1, half - 0.02, (f) => f.deck + 0.032, (f) => f.deck + 0.032);
  }
}

// Fill the two corners between the uphill ramp and the north pavement.
// Project the inner kerb onto the highway edge, leaving the mouth open.
function gateCorner(buffers, top, edge, f, next, half, ground) {
  const [a, b] = edge;
  const at = (frame, offset) => {
    const [x,z] = offsetPoint(frame, -half - offset);
    return [x, frame.deck + .12, z];
  };
  const p = at(f, 1.25), q = at(f, 0), r = at(next, 0);
  const dx = r[0] - q[0], dz = r[2] - q[2];
  // The eastern corner reaches beyond the next sample on Tai Po Road.
  // Project onto the edge line so the apron meets the full kerb.
  const t = ((a[0] - q[0])*dx + (a[2] - q[2])*dz) / (dx*dx + dz*dz);
  const c = [q[0] + t*dx, a[1], q[2] + t*dz];
  for (const mesh of [buffers.walk, top]) {
    const [i,j,k,l,m] = [p,q,c,a,b].map(pt => mesh.vert(...pt, 0, 0));
    mesh.tri(i,j,m);
    mesh.tri(j,k,m);
    mesh.tri(k,l,m);
  }
  for (const [u,v] of [[p,b],[q,c],[c,a]]) {
    const wall = buffers.skirt;
    const base = ([x,y,z]) => wall.vert(x, Math.min(y-.15, ground(x,z)-.1), z, 0, 1);
    wall.quad(wall.vert(...u,0,0), wall.vert(...v,1,0), base(v), base(u));
  }
}

function drawSidewalk(buffers, frames, inner, outer) {
  emitStrip(buffers.walk, frames, inner, outer, (f) => f.deck + 0.12, (f) => f.deck + 0.12);
  emitWall(buffers.curb, frames, inner, (f) => f.deck + 0.12, (f) => f.deck);
}

// Paint the splitter between the Lai Ping lanes on a continuous apron.
// Keep the asphalt below the six arm meshes.
function laiPingAprons(THREE, buffers, surveyToScene, surfaces) {
  const top = new MeshBuf(), y = laiPingLandingY(...LAI_PING_CENTRE);
  function point(buf, [e,s], level) {
    const [x,z] = surveyToScene(e,s);
    return buf.vert(x,level,z,x/4,z/4);
  }
  for (const ring of [
    [[547,2657],[551,2647],[553,2651],[553,2658]],
    [[548,2683],[555,2679],[559,2684],[558,2689],[551,2688]],
  ]) {
    for (const buf of [buffers.asphalt, top]) {
      const v = ring.map(p => point(buf,p,y-.012));
      for (let i=2;i<v.length;i++) buf.tri(v[0],v[i-1],v[i]);
    }
  }
  if (surfaces) surfaces.add(top.geometry(THREE), 'path');
  const paint = buffers.white;
  function stripe(a,b) {
    const dx = b[0]-a[0], dz = b[1]-a[1], r = .105/Math.hypot(dx,dz);
    const at = ([e,s],k) => point(paint,[e-k*dz*r,s+k*dx*r],y+.028);
    paint.quad(at(a,1),at(a,-1),at(b,-1),at(b,1));
  }
  const a=[550.4,2683.9], b=[556.3,2682.9], c=[560.7,2694.8];
  stripe(a,b);
  stripe(b,c);
  stripe(c,a);
  for (let i=1;i<7;i++) {
    const edge = p => [lerp(p[0],c[0],i/7),lerp(p[1],c[1],i/7)];
    stripe(edge(a),edge(b));
  }
}

// Three lanes south of Lai Ping, with two northbound climbing lanes.
// OSM footways 772685375 / 830378833 flank the road. Use the same
// sections for mesh and walk heights, including the East Rail landing.
function drawTaiPoSouth(THREE, group, buffers, frames, half, wallMaterial, surfaces, surveyToScene) {
  const deck = f => f.deck;
  const pavement = f => f.deck + .12;
  const top = new MeshBuf(), walls = new MeshBuf();
  const outer = half + 1.25;
  // KMB platforms 5001221340/1 at Lai Ping, 5001221342 at Seaview
  // Villa and 3035867003 at Kau To Shan. Approximate the tapers under
  // the trees, carrying both kerbs outwards with the paved bays.
  function bays(side, stops) {
    const shifted = frames.slice();
    for (const [centre, extent, taper, width] of stops) {
      const start = frames.findLastIndex(f => f.s <= centre-extent-taper);
      const end = frames.findIndex(f => f.s >= centre+extent+taper);
      const turn = frames.slice(start, end+1);
      turn.forEach((f,i) => {
        const t = Math.min(1, Math.max(0, (extent+taper-Math.abs(f.s-centre))/taper));
        const [x,z] = offsetPoint(f, side*width*t*SCALE);
        shifted[start+i] = { ...f, x, z };
      });
      addDashedLane(buffers.white, turn, side*(half-.08), .03, 1.15, .85, .044);
    }
    return shifted;
  }
  const east = bays(-1, [[2767,7,8,3.35], [3176.5,2.2,2.8,1.65]]);
  const west = bays(1, [[2741,7,9,3.1], [2981,8,10,2.6]]);
  // Keep the centre markings fixed. Only the road edges widen.
  const deckFrames = frames.map((f,i) => {
    const [ax,az] = offsetPoint(east[i],-half);
    const [bx,bz] = offsetPoint(west[i],half);
    return { dist:f.dist, deck:f.deck, x:(ax+bx)/2, z:(az+bz)/2, nx:(bx-ax)/2, nz:(bz-az)/2 };
  });
  emitStrip(buffers.asphalt, deckFrames, -1, 1, deck, deck);
  emitStrip(top, deckFrames, -1, 1, deck, deck);
  // The two 9 m hillside ribbons diverge with different end normals.
  // Span the intervening wedges with a common apron at Kau To Shan,
  // tying its first edge to the actual three-lane deck.
  const endFrame = frames.at(-1);
  const tie = [
    [offsetPoint(endFrame,half),offsetPoint(endFrame,-half)],
    [surveyToScene(459.8,3177.8),surveyToScene(466.2,3189.5)],
    [surveyToScene(452,3180.5),surveyToScene(456.7,3193.5)],
    [surveyToScene(449.6,3184.3),surveyToScene(452.6,3192.9)],
  ];
  for (const buf of [buffers.asphalt, top]) {
    let previous;
    tie.forEach((points,i) => {
      const row = points.map(([x,z],j) => buf.vert(x,endFrame.deck + (i ? .025 : 0),z,j,i*.43));
      if (previous) buf.quad(previous[0],previous[1],row[1],row[0]);
      previous = row;
    });
  }
  addDashedLane(buffers.white, frames, half/3, .035, 2.35, 2.7, .045);
  for (const offset of [-.085, .085]) {
    const k = -half/3 + offset;
    emitStrip(buffers.white, frames, k-.04, k+.04, f => f.deck+.035, f => f.deck+.035);
  }

  function verge(part, side) {
    const kerb = side * half, edge = side * outer;
    drawSidewalk(buffers, part, kerb, edge);
    emitStrip(top, part, kerb, edge, pavement, pavement);
    emitStrip(buffers.white, part, kerb-side*.18, kerb-side*.09, f => f.deck+.03, f => f.deck+.03);
    let last;
    for (const f of part) {
      const [x,z] = offsetPoint(f, edge);
      const y = pavement(f);
      // The campus DEM clamps outside the survey. Continue the wall into
      // the neighbouring foothill cut instead of sampling a distant hill.
      const base = f.s < TERRAIN.south1-8 ? Math.min(y-.35, (side<0 ? f.hL : f.hR)-.25)
        : f.s < 2845 ? -.5 : y-2;
      const u = f.dist/(8*SCALE);
      const a = walls.vert(x,y,z,u,1);
      const b = walls.vert(x,base,z,u,1-(y-base)/(5*SCALE));
      if (last) walls.quad(last[0],a,b,last[1]);
      last = [a,b];
    }
    // Close the exposed pavement ends at Hung Kiu Lane and the drive.
    for (const f of [part[0], part.at(-1)]) {
      const [x,z] = offsetPoint(f,edge), [u,v] = offsetPoint(f,kerb);
      const y = pavement(f), low = f.s < 2780 ? Math.min(y-.35, (side<0 ? f.hL : f.hR)-.25) : y-.65;
      walls.quad(walls.vert(x,y,z,0,1), walls.vert(u,y,v,.28,1),
        walls.vert(u,low,v,.28,1-(y-low)/(5*SCALE)), walls.vert(x,low,z,0,1-(y-low)/(5*SCALE)));
    }
  }
  verge(east, -1);
  // Leave the uphill service drive (446719421) clear of kerbs and walls.
  const start = frames.findLastIndex(f => f.s < 3005.6);
  const end = frames.findIndex(f => f.s > 3010.2);
  verge(west.slice(0, start+1), 1);
  verge(west.slice(end), 1);
  addMesh(THREE, group, walls, wallMaterial, 'tai-po-south-retaining-walls');

  // A low two-rail parapet along the drop to East Rail. Keep the
  // footbridge landing open, with no triangles spanning its mouth.
  const rail = -outer+.08;
  for (const part of [east.filter(f => f.s < 2882), east.filter(f => f.s > 2885)]) {
    for (const h of [.44, .73]) {
      emitWall(buffers.curb, part, rail, f => f.deck+h, f => f.deck+h-.045);
      emitStrip(buffers.curb, part, rail-.023, rail+.023, f => f.deck+h, f => f.deck+h);
    }
    for (const f of part) {
      const [x,z] = offsetPoint(f,rail);
      const b = buffers.curb;
      const at = (d,h) => b.vert(x+d*f.tx, f.deck+h, z+d*f.tz, 0, 0);
      b.quad(at(-.033,.12),at(.033,.12),at(.033,.73),at(-.033,.73));
    }
  }
  // The pale blue Lai Ping roof appears on both the LandsD aerial
  // and the 3D mesh (~35.5 mPD over a ~32.5 mPD pavement).
  const stop = nearestFrameBySouth(east, 2770);
  const [x,z] = offsetPoint(stop, -outer+.47);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.05,.085,1.03),
    new THREE.MeshStandardMaterial({color:0x79a7ad, roughness:.65}));
  roof.position.set(x, pavement(stop)+1.58, z);
  roof.rotation.y = Math.atan2(-stop.tz,stop.tx);
  roof.name = 'lai-ping-road-shelter';
  group.add(roof);
  const postGeo = new THREE.BoxGeometry(.07,1.68,.07);
  const steel = new THREE.MeshStandardMaterial({ color:0xb7bec4, metalness:.45 });
  for (const d of [-1.22, 0, 1.22]) {
    const post = new THREE.Mesh(postGeo, steel);
    post.position.set(d,-.84,-.36);
    roof.add(post);
  }
  if (surfaces) surfaces.add(top.geometry(THREE), 'path');
}

function addCoastalShoulderGrass(THREE, group, frames, getGroundY) {
  if (frames.length < 2) return;
  const grass = new THREE.MeshStandardMaterial({ color: 0x5b9740, roughness: 0.95, side: THREE.DoubleSide });
  const buf = new MeshBuf();
  const open = frames.filter((f) => !(f.s > 1968 && f.s < 2034) && !(f.s > 2226 && f.s < 2288));
  const use = open.length > 2 ? open : frames;
  const lat0 = 3.72;
  const lat1 = 13.8;
  let prev = null;
  for (const frame of use) {
    const plus = offsetPoint(frame, lat1);
    const minus = offsetPoint(frame, -lat1);
    const harbour = Math.hypot(plus[0] - frame.x, plus[1] - frame.z) && (plus[0] > minus[0] ? 1 : -1);
    const inner = offsetPoint(frame, harbour * lat0);
    const outer = offsetPoint(frame, harbour * lat1);
    const y0 = Math.max(frame.deck - 0.02, getGroundY(inner[0], inner[1]) + 0.04);
    const y1 = getGroundY(outer[0], outer[1]) + 0.05;
    const a = buf.vert(inner[0], y0, inner[1], 0, frame.dist * 0.12);
    const b = buf.vert(outer[0], y1, outer[1], 1, frame.dist * 0.12);
    if (prev) buf.quad(prev[0], prev[1], b, a);
    prev = [a, b];
  }
  addMesh(THREE, group, buf, grass, 'tolo-coastal-shoulder-grass');
}

/**
 * Build Tolo Highway, the Ma Liu Shui interchange, Tai Po Road and the two roadside gates.
 * @param {typeof import('three')} THREE
 * @param {{ getGroundY: Function, surveyToScene?: Function, campusData?: object }} options
 */
export function createCampusHighways(THREE, options) {
  const getGroundY = options.getGroundY;
  const surveyToScene = options.surveyToScene || defaultSurveyToScene;
  const group = new THREE.Group();
  group.name = 'cuhk-campus-highways';

  const mats = {
    asphalt: campusAsphalt(THREE),
    cycle: new THREE.MeshStandardMaterial({ color: 0xb85a3c, roughness: 0.78, side: THREE.DoubleSide }),
    walk: new THREE.MeshStandardMaterial({ color: 0xd5d1c8, roughness: 0.9, side: THREE.DoubleSide }),
    curb: new THREE.MeshStandardMaterial({ color: 0xc2c6c8, roughness: 0.76, side: THREE.DoubleSide }),
    skirt: new THREE.MeshStandardMaterial({ color: 0xb7b1a6, roughness: 0.92, side: THREE.DoubleSide }),
    white: new THREE.MeshBasicMaterial({
      color: 0xf8fafb, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    }),
    yellow: new THREE.MeshStandardMaterial({
      color: 0xe0b423, roughness: 0.48, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }),
    seawall: new THREE.MeshStandardMaterial({ color: 0xb9b3a6, roughness: 0.9, side: THREE.DoubleSide }),
    promenade: new THREE.MeshStandardMaterial({ color: 0xcfc6b4, roughness: 0.88, side: THREE.DoubleSide }),
  };

  const buffers = {
    asphalt: new MeshBuf(),
    cycle: new MeshBuf(),
    walk: new MeshBuf(),
    curb: new MeshBuf(),
    skirt: new MeshBuf(),
    white: new MeshBuf(),
    yellow: new MeshBuf(),
    seawall: new MeshBuf(),
    promenade: new MeshBuf(),
  };

  const coastal = prepareFrames(TOLO_COASTAL, surveyToScene, getGroundY, toloHalf, 0.16, 7);
  const inland = prepareFrames(TOLO_INLAND, surveyToScene, getGroundY, toloHalf, 0.16, 7);
  // Meet the two mapped Pak Shek Kok carriageways at their common
  // platform level. The boundary DEM contains below-sea fill values.
  for (const road of [coastal,inland]) {
    for (const frame of road) {
      const d = frame.s - road[0].s;
      if (d > 130) break;
      frame.deck = lerp(1.46*SCALE, frame.deck, d/130);
    }
  }
  for (const road of [coastal,inland]) for (const f of road) {
    // Clear the station lawn across the full width of the two low
    // carriageways, including the crossing below the interchange.
    if (f.s>2370 && f.s<2780) f.deck = Math.max(f.deck,.14-.03*Math.max(0,2400-f.s));
    if (f.s>2738) f.deck = Math.max(f.deck, southernHighwayLevel(f.s)*SCALE);
  }
  drawCarriageway(buffers, coastal, toloHalf, { lanes: 3, edge: true });
  drawCarriageway(buffers, inland, toloHalf, { lanes: 3, edge: true });

  const median = [];
  const nMed = Math.min(coastal.length, inland.length);
  for (let i = 0; i < nMed; i++) {
    const a = coastal[Math.round((i / Math.max(1, nMed - 1)) * (coastal.length - 1))];
    const b = inland[Math.round((i / Math.max(1, nMed - 1)) * (inland.length - 1))];
    const [x, z] = [(a.x + b.x) * 0.5, (a.z + b.z) * 0.5];
    const [e, s] = [(a.e + b.e) * 0.5, (a.s + b.s) * 0.5];
    median.push({
      e, s, x, z,
      tx: a.tx, tz: a.tz, nx: a.nx, nz: a.nz,
      dist: a.dist,
      deck: Math.max(a.deck, b.deck) + 0.02,
      hL: a.hL, hC: a.hC, hR: a.hR,
    });
  }
  addMedianCrashBarrier(THREE, group, median);
  addMedianLamps(THREE, group, median);
  addOuterCrashBarrier(THREE, group, coastal, inland, toloHalf, 'tolo-coastal-crash-barrier');
  addOuterCrashBarrier(THREE, group, inland, coastal, toloHalf, 'tolo-inland-crash-barrier');

  const inlandBarrier = noiseBarrierStretch(inland, 1380, 2520);
  const coastalBarrier = noiseBarrierStretch(coastal, 1680, 2280);
  addAcousticBarriers(THREE, group, inlandBarrier, -(toloHalf + 0.85), true);
  addAcousticBarriers(THREE, group, coastalBarrier, toloHalf + 0.85, false);
  addCoastalShoulderGrass(THREE, group, coastal, getGroundY);

  const gantrySpecs = [
    {
      south: 1480,
      route: '9',
      rows: [
        { zh: '大埔', en: 'TAI PO' },
        { zh: '馬料水', en: 'MA LIU SHUI' },
      ],
    },
    {
      south: 1988,
      route: '9',
      rows: [
        { zh: '馬料水', en: 'MA LIU SHUI' },
        { zh: '大埔', en: 'TAI PO' },
      ],
    },
    {
      south: 2488,
      route: '9',
      rows: [
        { zh: '沙田', en: 'SHA TIN' },
        { zh: '馬料水', en: 'MA LIU SHUI' },
      ],
    },
  ];
  gantrySpecs.forEach((spec, i) => {
    addGantry(
      THREE,
      group,
      nearestFrameBySouth(coastal, spec.south),
      nearestFrameBySouth(inland, spec.south),
      makeSignTexture(THREE, spec),
      `tolo-gantry-${i + 1}`,
    );
  });

  drawMaLiuShui(buffers,getGroundY);
  for (const ramp of RAMPS) {
    const frames = prepareFrames(ramp.points, surveyToScene, getGroundY, 1.7, ramp.elevate ? 0.2 : 0.14, 5);
    if (frames.length < 2) continue;
    if (ramp.id === 'tolo-sb-slip-science-park') {
      const joint = frames.at(-1);
      for (const f of frames) {
        const d = Math.hypot(f.x - joint.x, f.z - joint.z);
        f.deck = Math.max(f.deck, MEDICAL_CIRCLE_Y - 0.09 * d);
      }
    } else if (ramp.elevate) {
      const end = frames.at(-1);
      for (const frame of frames) {
        const d = Math.hypot(frame.x - end.x, frame.z - end.z);
        frame.deck = Math.max(frame.deck, CHAK_CIRCLE_Y - d * 0.082);
      }
    }
    if (frames.some((f) => inStationCore(f.e, f.s) && f.deck > getGroundY(f.x, f.z) + 2.8)) {
      continue;
    }
    const subways = ramp.id === 'tolo-nb-exit-chak-cheung' ? [2173, 2314.5] : null;
    if (subways) {
      // Over the lower footways (OSM 558847076 and 255891650), allow
      // for the raised path, eye height, clearance and slab thickness.
      for (const f of frames) {
        const rise = Math.max(0, subways[0] - f.s - 6);
        f.deck = Math.max(f.deck, 2.66 - rise * SCALE * .075);
      }
    }
    drawCarriageway(buffers, frames, 1.7, { lanes: 1, edge: true, subways });
  }

  // Both surveyed carriageways and their soffits are in campus-roads.
  const cycle = coastal.map((f) => {
    const harbour = 1;
    const [x, z] = offsetPoint(f, harbour * (toloHalf + 3.4));
    return { ...f, x, z, deck: Math.max(f.deck - 0.04, getGroundY(x, z) + 0.1) };
  });
  emitStrip(buffers.cycle, cycle, -1.15, 1.15, (f) => f.deck, (f) => f.deck);
  const promenade = coastal.map((f) => {
    const [x, z] = offsetPoint(f, toloHalf + 6.3);
    return { ...f, x, z, deck: Math.max(f.deck - 0.02, getGroundY(x, z) + 0.12) };
  });
  emitStrip(buffers.promenade, promenade, -1.35, 1.35, (f) => f.deck, (f) => f.deck);
  const seawall = coastal.map((f) => {
    const [x, z] = offsetPoint(f, toloHalf + 8.1);
    return { ...f, x, z, deck: Math.max(0.15, getGroundY(x, z) + 0.9) };
  });
  emitWall(buffers.seawall, seawall, 0.35, (f) => f.deck, (f) => f.deck - 1.35);
  emitStrip(buffers.seawall, seawall, -0.2, 0.55, (f) => f.deck, (f) => f.deck);

  const taiPoHalf = 3.35;
  const taiPo = prepareFrames(TAI_PO_NORTH, surveyToScene, getGroundY, taiPoHalf + 1.3, 0.18, 6);
  // This road deliberately crosses the southern edge of the campus DEM.
  const south = framesFromSurvey(smoothResample(TAI_PO_SOUTH, 2.35), surveyToScene);
  for (const f of south) {
    f.deck = taiPoSouthLevel(f.e, f.s) * SCALE;
    f.hL = getGroundY(...offsetPoint(f, -taiPoHalf - 1.25));
    f.hR = getGroundY(...offsetPoint(f, taiPoHalf + 1.25));
  }
  for (const f of taiPo) {
    // Finish the Chek Nai Ping taper on the same crown as way
    // 299581831, including its end cap at (-390.3,1778.1).
    f.deck = Math.max(f.deck, (110.09 - .14 * Math.max(0, f.e + 385)) * SCALE);
    // Allow for the uphill edge of the pavement where the long
    // approach crosses the terrain triangles below Chung Chi.
    const lift = Math.max(0, Math.min(0.14, f.e * 0.005, (385 - f.e) * 0.005));
    f.deck = Math.max(f.deck + lift, mainEntranceY(f.e, f.s), laiPingLandingY(f.e, f.s), westJunctionY(f.e, f.s), taiPoAccessY(f.e, f.s), chungChiEntryY(f.e, f.s));
  }
  // Break kerbs, retaining walls and lane markings at the
  // hillside junctions but carry the asphalt through each one.
  const wallMaterial = retainingFinish(THREE);
  // Record just this at-grade section before adding the campus paths.
  // The Tai Po Road footway (1314644864) needs both kerb heights while
  // fitting its profile. The same buffers also hold distant flyovers.
  const hillsideStart = [buffers.asphalt.idx.length, buffers.walk.idx.length];
  let hillsideEnd;
  let first = 0;
  function edgedRoad(frames, centerDash = true) {
    drawCarriageway(buffers, frames, taiPoHalf, { lanes: 2, edge: true, centerDash, doubleYellow: true });
    drawSidewalk(buffers, frames, taiPoHalf + 0.08, taiPoHalf + 1.25);
    drawSidewalk(buffers, frames, -(taiPoHalf + 1.25), -(taiPoHalf + 0.08));
    addRetainingWalls(THREE, group, frames, taiPoHalf + 1.3, getGroundY, wallMaterial);
  }
  // Chek Nai Ping joins almost parallel to the highway. Open the kerb
  // on the village side through the merge and keep the opposite footway.
  first = taiPo.findIndex(f => f.e >= -388);
  const merge = taiPo.slice(0, first + 1);
  drawCarriageway(buffers, merge, taiPoHalf, { lanes: 2 });
  drawSidewalk(buffers, merge, taiPoHalf + .08, taiPoHalf + 1.25);
  emitStrip(buffers.white, merge, taiPoHalf - .28, taiPoHalf - .06, f => f.deck + .055, f => f.deck + .055);
  for (const [west, east] of [[-264, -238], [-166, -152], [294, 310], [394, 407], [420, 435]]) {
    const start = taiPo.findIndex((f) => f.e > west);
    const end = taiPo.findIndex((f) => f.e > east);
    edgedRoad(taiPo.slice(first, start), west !== -264);
    if (west === -264) {
      const paint = buffers.white;
      const line = taiPo.slice(0,start).map(p => ({...p, y:p.deck, d:p.dist}));
      villageMedian(line, SCALE, (a,b,c,d) => {
        const vertex = p => paint.vert(...p, 0, 0);
        paint.quad(vertex(a), vertex(b), vertex(d), vertex(c));
      });
    }
    if (west === -166) hillsideEnd = [buffers.asphalt.idx.length, buffers.walk.idx.length];
    const crossing = taiPo.slice(start - 1, end + 1);
    drawCarriageway(buffers, crossing, taiPoHalf, { lanes: 2, openUnderside: true });
    // The outer pavement continues past the turn on the valley side.
    if (west === -166) drawSidewalk(buffers, crossing, taiPoHalf + .08, taiPoHalf + 1.25);
    // Keep only the grade-level entrance crossing walkable. Indexing
    // the entire highway mesh would put walkers onto overhead flyovers.
    if (options.surfaces && west === -166) {
      const top = new MeshBuf();
      emitStrip(top, crossing, -taiPoHalf, taiPoHalf, f => f.deck, f => f.deck);
      if (options.gateEdges) {
        gateCorner(buffers, top, options.gateEdges[1], crossing[0], crossing[1], taiPoHalf, getGroundY);
        gateCorner(buffers, top, options.gateEdges[-1], crossing.at(-1), crossing.at(-2), taiPoHalf, getGroundY);
      }
      options.surfaces.add(top.geometry(THREE), 'crossing');
    }
    first = end;
  }
  // Keep the last few metres open for turning traffic on the forks.
  const northEnd = taiPo.findIndex((f) => f.s > LAI_PING_NORTH[1] - 8);
  const southStart = south.findIndex((f) => f.s > LAI_PING_SOUTH[1] + 12);
  edgedRoad(taiPo.slice(first, northEnd));
  // Taper both sides and the skirts to the width of the turning
  // lanes. Leave the transverse section at the footway unchanged.
  function drawFork(frames, tip) {
    const approach = frames.map((f) => {
      const t = Math.max(0, 1 - Math.abs(f.dist - tip.dist) / (8 * SCALE));
      const ratio = lerp(1, LAI_PING_ARM_HALF / taiPoHalf, t);
      return { ...f, nx: f.nx * ratio, nz: f.nz * ratio };
    });
    drawCarriageway(buffers, approach, taiPoHalf, { lanes: 2 });
    if (tip === south[0] && options.surfaces) {
      const top = new MeshBuf();
      emitStrip(top, approach, -taiPoHalf, taiPoHalf, f => f.deck, f => f.deck);
      options.surfaces.add(top.geometry(THREE), 'path');
    }
  }
  addHighwayTraffic(THREE, group, coastal, inland, taiPo.slice(0, northEnd));
  laiPingAprons(THREE, buffers, surveyToScene, options.surfaces);
  drawFork(taiPo.slice(northEnd - 1), taiPo.at(-1));
  drawFork(south.slice(0, southStart + 1), south[0]);
  drawTaiPoSouth(THREE, group, buffers, south.slice(southStart), taiPoHalf, wallMaterial, options.surfaces, surveyToScene);
  addBusLayby(THREE, group, taiPo, -75.76, 1958.93, getGroundY, 'main-entrance');
  addBusLayby(THREE, group, taiPo, 401.5, 2431.6, getGroundY, 'chung-chi');

  // The campus road network owns the entire ramp up to Tai Po Road.
  addFourPillars(THREE, group, surveyToScene, getGroundY);
  addChungChiGate(THREE, group, surveyToScene, getGroundY);

  addMesh(THREE, group, buffers.skirt, mats.skirt, 'highway-skirts');
  const asphalt = addMesh(THREE, group, buffers.asphalt, mats.asphalt, 'highway-asphalt');
  addMesh(THREE, group, buffers.cycle, mats.cycle, 'tolo-cycle-track');
  addMesh(THREE, group, buffers.promenade, mats.promenade, 'tolo-promenade');
  addMesh(THREE, group, buffers.seawall, mats.seawall, 'tolo-seawall');
  const sidewalk = addMesh(THREE, group, buffers.walk, mats.walk, 'highway-sidewalks');
  if (options.surfaces && hillsideEnd) {
    for (const [i,mesh] of [asphalt,sidewalk].entries()) {
      const { attributes, index } = mesh.geometry;
      const array = index.array.subarray(hillsideStart[i], hillsideEnd[i]);
      // Treat the road as asphalt so footway 1314644866 stops paving
      // at the kerb. Ground view still traverses the shared surface.
      options.surfaces.add({ attributes, index: { array } }, i === 0 ? 'campus-roads' : 'path');
    }
  }
  addMesh(THREE, group, buffers.curb, mats.curb, 'highway-curbs');
  addMesh(THREE, group, buffers.white, mats.white, 'highway-white-marks');
  addMesh(THREE, group, buffers.yellow, mats.yellow, 'highway-yellow-marks');

  group.userData.toloFrames = coastal.length + inland.length;
  group.userData.taiPoFrames = taiPo.length + south.length;
  return group;
}

export default createCampusHighways;
