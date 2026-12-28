/** Opposite bank of Tolo Harbour. All geometry below uses survey metres.
 * The coast and town share a single transform, including the terrain grid.
 * See tools/bake_ma_on_shan.py for the three source building layers.
 */
import * as THREE from 'three';
import survey from './data/ma-on-shan.json' with { type: 'json' };

const LEVEL = 4;
const sand = 0xd9ceb0;
const path = 0xe2d8c3;

// One repeating bay per storey. Mipmaps blend the windows at campus
// distances without drawing thousands of individual balcony rails.
function windows() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fcfaf5';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#728b9d';
  ctx.fillRect(7, 9, 50, 38);
  ctx.fillStyle = '#536879';
  ctx.fillRect(7, 9, 50, 6);
  ctx.fillStyle = '#d8e3e5';
  ctx.fillRect(30, 9, 4, 38);
  ctx.fillRect(7, 39, 50, 3);
  ctx.fillStyle = '#b9b8b0';
  ctx.fillRect(0, 57, 64, 5);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// Batch by finish. Ring vertices stay in survey order so even the small
// re-entrant corners of the cruciform housing blocks have their own normals.
function batch(parent, name, map = null) {
  const positions = [], colors = [], uv = [], indices = [];
  const color = new THREE.Color();
  function vertex([x, z], y, tint, u = 0, v = 0) {
    positions.push(x, y, z);
    color.setHex(tint);
    colors.push(color.r, color.g, color.b);
    if (map) uv.push(u, v);
  }
  function face(ring, y, tint) {
    const base = positions.length / 3;
    for (const p of ring) vertex(p, y, tint);
    const outline = ring.map(([x, z]) => new THREE.Vector2(x, z));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outline, [])) {
      indices.push(base + a, base + c, base + b);
    }
  }
  function sides(ring, low, high, tint) {
    const floors = Math.max(1, Math.round((high - low) / 3.1));
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const width = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.7));
      const j = positions.length / 3;
      vertex(a, low, tint);
      vertex(b, low, tint, width);
      vertex(b, high, tint, width, floors);
      vertex(a, high, tint, 0, floors);
      indices.push(j, j + 1, j + 2, j, j + 2, j + 3);
    }
  }
  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    if (map) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map, side: THREE.DoubleSide }));
    // Match the light campus facades even when the western faces are
    // backlit by the morning sun. Keep the normal daylight shading.
    mesh.material.toneMapped = false;
    mesh.material.color.multiplyScalar(map ? 2.9 : 1.6);
    mesh.name = name;
    mesh.userData.noCast = true;
    parent.add(mesh);
  }
  return { face, sides, finish };
}

function addEstates(town, deck) {
  const walls = batch(town, 'ma-on-shan-facades', windows());
  // Approximate estate finishes. Preserve the measured changes of height
  // between neighbours, including the low podiums under multiple towers.
  const finishes = [0xecd5bd, 0xf5e8d7, 0xdbe7e9, 0xf3dcc7, 0xf7f2e8, 0xd3e0d9];
  for (const [height, ring] of survey.blocks) {
    const [e, s] = ring[0];
    const tint = finishes[(Math.floor(s / 218) + Math.floor(e / 245)) % finishes.length];
    const roof = LEVEL + height;
    const parapet = roof - (height > 40 ? 2.6 : 1.2);
    walls.sides(ring, LEVEL, parapet, tint);
    deck.sides(ring, parapet, roof, tint);
    deck.face(ring, roof, height > 40 ? 0xdad9d2 : 0xbabdbb);
  }
  walls.finish();
}

function ridge(project, scale) {
  const { heights, step, origin } = survey;
  const positions = [], indices = [];
  const cols = heights[0].length;
  heights.forEach((row, j) => row.forEach((h, i) => {
    // The first row below the deck closes the foot of the hills.
    const [x, z] = project(origin[0] + step * i, origin[1] + step * j);
    positions.push(x, (h || -3) * scale, z);
    if (!i || !j) return;
    const n = j * cols + i;
    indices.push(n - cols - 1, n - 1, n, n - cols - 1, n, n - cols);
  }));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Offset a polyline by its local normal. The seawall turns almost 90°
// at the pools, so a constant easting offset would fold the path over.
function offset(line, metres) {
  return line.map(([e, s], i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
    const k = metres / Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [e + (b[1] - a[1]) * k, s - (b[0] - a[0]) * k];
  });
}

function oval(x, z, rx, rz, yaw = 0, count = 40) {
  return Array.from({ length: count }, (_, i) => {
    const a = i * 2 * Math.PI / count;
    const u = Math.cos(a) * rx, v = Math.sin(a) * rz;
    return [x + u * Math.cos(yaw) - v * Math.sin(yaw), z + u * Math.sin(yaw) + v * Math.cos(yaw)];
  });
}

function track(radius) {
  const ends = [];
  for (const sign of [1, -1]) {
    for (let i = 0; i <= 20; i++) {
      const angle = Math.PI * i / 20;
      const x = Math.cos(angle) * sign * radius;
      const z = (42 + Math.sin(angle) * radius) * sign;
      ends.push([2444 + x * .94 - z * .34, 1600 + x * .34 + z * .94]);
    }
  }
  return ends;
}

function addWaterfront(deck, shore) {
  const land = [...shore, [920, 3800], [6700, 4800], [6700, -31]];
  deck.face(land, LEVEL, 0x668659);
  deck.sides(land, -3, LEVEL, 0x968c7c);
  const strip = (line, from, to, height, color) =>
    deck.face([...offset(line, from), ...offset(line, to).reverse()], LEVEL + height, color);
  const front = shore.slice(shore.findIndex(([e]) => e === 2994));
  strip(front, 0, 3, .2, 0x958d83);
  strip(front, 3, 9, .24, path);
  strip(front, 9, 13, .25, 0xb76653);
  strip(front, 13, 21, .18, 0x8fac66);
  strip(shore.slice(6, 17), 0, 15, .22, sand);

  // Ma On Shan pier, park amphitheatre, swimming complex and sports
  // ground traced at landscape scale from Lands Department imagery.
  const pier = [[3131, 737], [3137, 731], [3042, 632], [3034, 638]];
  deck.face(pier, LEVEL + .4, path);
  deck.sides(pier, -2, LEVEL + .4, 0x8e8c84);
  deck.face(oval(2757, 800, 30, 19), LEVEL + .3, path);
  deck.face(oval(2757, 800, 20, 13), LEVEL + .5, 0x86b8bd);
  deck.face(oval(2754, 873, 18, 18), LEVEL + .3, sand);
  deck.face(oval(2754, 873, 13, 13), LEVEL + .5, 0xb3906e);
  strip([[2757, 795], [2754, 869], [2686, 935]], -3, 3, .28, path);
  deck.face([[2486,835],[2590,818],[2659,888],[2630,950],[2454,893]], LEVEL + .3, sand);
  deck.face([[2600,888],[2645,912],[2633,935],[2588,911]], LEVEL + .6, 0x3997b6);
  deck.face(oval(2534, 866, 25, 19), LEVEL + .6, 0x65c2d4);
  deck.face(track(48), LEVEL + .4, 0xbf6052);
  deck.face(track(38), LEVEL + .6, 0x92b56d);

  // Parallel road and railway through the reclaimed strip.
  const { spine } = survey;
  strip(spine, -10, 10, .18, 0x9c9e91);
  strip(spine, 0, 9, .36, 0x595e62);
  strip(spine, -9, -1, .4, 0x71797e);
  strip(spine, -6, -4, .6, 0xc3c6c5);
  return front;
}

function addTrees(town, front) {
  const row = offset(front, 17);
  const trees = survey.trees.slice();
  for (let i = 1; i < row.length; i++) {
    const [x, z] = row[i - 1], dx = row[i][0] - x, dz = row[i][1] - z;
    const count = Math.round(Math.hypot(dx, dz) / 12);
    for (let n = 0; n < count; n++) trees.push([x + dx * n / count, z + dz * n / count]);
  }
  for (const [e, s, rx, rz] of [[2690,845,39,33],[2823,856,41,23],[2720,931,49,30],[2477,884,14,41]]) {
    for (let i = 1; i <= 42; i++) {
      const r = Math.sqrt(i / 42);
      trees.push([e + rx * r * Math.cos(i * 2.4), s + rz * r * Math.sin(i * 2.4)]);
    }
  }
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshLambertMaterial(), trees.length);
  const matrix = new THREE.Matrix4();
  const tint = new THREE.Color();
  trees.forEach(([x, z], i) => {
    const r = 4.6 + 1.5 * Math.sin(i * 67);
    crowns.setMatrixAt(i, matrix.makeScale(r, r * 1.35, r).setPosition(x, LEVEL + r, z));
    crowns.setColorAt(i, tint.setHex([0x376e49, 0x63894a, 0x42743f, 0x396450][i % 4]));
  });
  crowns.name = 'ma-on-shan-promenade-trees';
  crowns.material.toneMapped = false;
  crowns.material.color.multiplyScalar(2);
  crowns.userData.noCast = true;
  town.add(crowns);
}

export function addMaOnShan(parent, coast, project, scale, hillMaterial) {
  const shore = [...coast.oppositeShore, ...coast.southShore.filter(([e, s]) => e >= 1440 && s > 2560)];
  const town = new THREE.Group();
  town.name = 'ma-on-shan-waterfront';
  const deck = batch(town, 'ma-on-shan-shore');
  const front = addWaterfront(deck, shore);
  addEstates(town, deck);
  deck.finish();
  addTrees(town, front);
  // The atmospheric shader uses scene-space distances for ridge haze.
  const hill = new THREE.Mesh(ridge(project, scale), hillMaterial);
  hill.name = 'ma-on-shan-massif';
  hill.userData.noCast = true;
  parent.add(hill);
  const [x, z] = project(0, 0);
  town.position.set(x, 0, z);
  town.scale.setScalar(scale);
  parent.add(town);
  return shore.map(([e, s]) => project(e, s));
}
