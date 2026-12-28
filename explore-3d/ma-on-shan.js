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
  function sides(ring, low, high, tint, palette) {
    const floors = Math.max(1, Math.round((high - low) / 3.1));
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const width = Math.max(1, Math.round(length / 3.7));
      const solid = palette && length < 2.6;
      const finish = !palette ? tint : solid ? palette[1] : length < 5 ? palette[2] : tint;
      const u = solid ? 0 : width;
      const j = positions.length / 3;
      vertex(a, low, finish);
      vertex(b, low, finish, u);
      vertex(b, high, finish, u, floors);
      vertex(a, high, finish, 0, floors);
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

// Survey rings often have narrow returns between banks of windows.
// Keep those returns solid and carry the estate accent up the corner bays.
function addEstates(town, deck, project, scale) {
  const walls = batch(town, 'ma-on-shan-facades', windows());
  const towers = new Map();
  const labels = [];
  for (const estate of survey.estates) {
    for (const [id, e, s, radius] of estate.towers) {
      towers.set(id, { estate, e, s, radius });
    }
    const [id, e, s] = estate.towers[0];
    const [x, z] = project(e, s);
    const y = (LEVEL + survey.blocks[id][0] + 6) * scale;
    labels.push({ text: estate.name, pos: [x, y, z], tier: estate.tier, roof: id });
  }

  const finishes = [0xecd5bd, 0xf5e8d7, 0xdbe7e9, 0xf3dcc7, 0xf7f2e8, 0xd3e0d9];
  survey.blocks.forEach(([height, ring], id) => {
    const [e, s] = ring[0];
    const tower = towers.get(id);
    const palette = tower?.estate.palette;
    const tint = palette?.[0] ?? finishes[(Math.floor(s / 218) + Math.floor(e / 245)) % finishes.length];
    const roof = LEVEL + height;
    const parapet = roof - (height > 40 ? 2.6 : 1.2);
    walls.sides(ring, LEVEL, parapet, tint, palette);
    deck.sides(ring, parapet, roof, tint);
    deck.face(ring, roof, height > 40 ? 0xdad9d2 : 0xbabdbb);
    if (tower) {
      // A narrow paved apron at the base keeps towers from meeting raw
      // grass. Shared podiums naturally conceal it below their roofs.
      const apron = ring.map(([x,z]) => [x + (x - tower.e)*.28, z + (z - tower.s)*.28]);
      deck.face(apron, LEVEL + .12, 0xbebbb0);
    }
    if (!tower) return;

    // Local roof details sit inside the largest inscribed circle. The
    // cylindrical screens distinguish Sausalito along the southern bend.
    const drum = tower.estate.name === 'Sausalito';
    const core = oval(tower.e, tower.s, tower.radius, tower.radius,
      drum ? 0 : .55, drum ? 14 : 4);
    deck.sides(core, roof, roof + 3.2, drum ? 0x647276 : palette[1]);
    deck.sides(core, roof + 3.2, roof + 4, tint);
    deck.face(core, roof + 4, 0xe5e3dc);
  });
  walls.finish();
  return labels;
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

// Aerial references in HK1980 survey metres. Set podium gardens on the
// roof of the supporting block. Ground-level courtyards share the land datum.
const GARDENS = [
  // centre, radii, bearing, podium height, water colour
  [2758, 1059, 23, 9, -.34, 25, 0x40adc8],  // Bayshore Towers
  [2747, 1241, 26, 10, -.28, 21.3, 0x4a9fb4], // Sunshine City
  [2044, 1707, 27, 12, .32, 0, 0x5bafbf],  // Vista Paradiso
  [1971, 2201, 8, 18, .28, 23, 0x52abc0], // Oceanaire
  [1937, 2325, 11, 24, .29, 14.7, 0x55bfd3], // Ocean View
  [1919, 2440, 7, 10, .28, 22.3, 0x69c4d1], // La Costa
];

function addGardens(deck) {
  for (const [x, z, rx, rz, yaw, height, water] of GARDENS) {
    const y = LEVEL + height;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const point = (u, v) => [x + u*c - v*s, z + u*s + v*c];
    const rim = pad => Array.from({ length: 40 }, (_, i) => {
      const a = Math.PI * i / 20;
      // The two freeform family pools have joined lobes. The smaller
      // decks have a straighter lap section and rounded ends.
      const bulge = rx > rz ? 1 - .14 * Math.cos(4*a) : 1 + .09 * Math.cos(2*a);
      return point((rx + pad) * Math.cos(a), (rz + pad) * Math.sin(a) * bulge);
    });
    deck.face(oval(x, z, rx + 5, rz + 5, yaw), y + .25, 0xd9c8ae);
    deck.face(rim(1), y + .48, 0xf5f2e4);
    deck.face(rim(0), y + .65, water);
    for (const sign of [-1, 1]) {
      const [u, v] = point(sign * (rx + 2.5), 0);
      const bed = oval(u, v, 1.35, rz * .43, yaw, 12);
      deck.sides(bed, y + .25, y + 1.4, 0x476938);
      deck.face(bed, y + 1.4, 0x739643);
    }
  }
}

function swimmingComplex(deck) {
  deck.face([[2486,835],[2590,818],[2659,888],[2630,950],[2454,893]], LEVEL + .3, sand);
  function pool(x, z, w, d, yaw, lanes) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const rect = (a, b) => [[-w/2,a],[w/2,a],[w/2,b],[-w/2,b]].map(([u,v]) =>
      [x + u*c - v*s, z + v*c + u*s]);
    deck.face(rect(-d/2,d/2), LEVEL + .6, 0x2f9bc0);
    for (let i = 1; i < lanes; i++) {
      const t = d * (i / lanes - .5);
      deck.face(rect(t - .23, t + .23), LEVEL + .82, 0xb6e6ee);
    }
  }
  pool(2616, 911, 50, 25, .49, 8);
  pool(2592, 850, 21, 12, -.21, 1);
  pool(2595, 866, 21, 12, -.21, 1);
  pool(2573, 875, 24, 10, 1.31, 1);
  deck.face(oval(2540, 871, 24, 20), LEVEL + .6, 0x61c5d8);
  for (const [x, z, r] of [[2544,861,9],[2532,879,6],[2508,874,5]]) {
    const canopy = oval(x, z, r, r, 0, 10);
    deck.sides(oval(x, z, 1, 1, 0, 6), LEVEL, LEVEL + 5, 0xbdb5ab);
    deck.sides(canopy, LEVEL + 5, LEVEL + 6, 0xbac7cf);
    deck.face(canopy, LEVEL + 6, 0xe4eaed);
  }
}

// Landscape-scale access through the town centre and along the southern
// promenade. These strips are scenery and are not added to CUHK routing.
const ACCESS = [
  [[2940, 975], [2722, 1022], [2632, 1065], [2536, 1092], [2506, 1096], [2488, 1083], [2442, 1067], [2402, 1065], [2389, 1080]],
  [[2208, 1738], [2196, 1810], [2160, 1837], [2110, 1819], [2050, 1811], [2034, 1854], [2024, 1911], [2017, 1972], [1998, 2115]],
  [[1906, 2093], [1916, 2104], [1961, 2110], [2018, 2118], [2057, 2141], [2088, 2159], [2115, 2162]],
  [[1906, 2093], [1881, 2210], [1844, 2374], [1820, 2469], [1791, 2560], [1760, 2670], [1738, 2758], [1695, 2847]],
];

function addWaterfront(deck, shore) {
  const land = [...shore, [920, 3800], [6700, 4800], [6700, -31]];
  deck.face(land, LEVEL, 0x668659);
  deck.sides(land, -3, LEVEL, 0x968c7c);
  const strip = (line, from, to, height, color) =>
    deck.face([...offset(line, from), ...offset(line, to).reverse()], LEVEL + height, color);
  const front = shore.slice(shore.findIndex(([e]) => e === 2994));
  strip(front, 0, 3, .2, 0x958d83);
  strip(front, 3, 9, .24, path);
  const coping = [...offset(front, 2.2), ...offset(front, 3).reverse()];
  deck.face(coping, LEVEL + 1.25, 0xede8da);
  deck.sides(coping, LEVEL, LEVEL + 1.25, 0xb6b3ae);
  strip(front, 4, 5, .45, 0xad9281);
  strip(front, 9, 13, .25, 0xb76653);
  strip(front, 13, 21, .18, 0x8fac66);
  strip(front, 10.8, 11.2, .45, 0xf5dfb5);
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
  strip([[2668,821],[2714,855],[2754,873],[2811,874],[2847,848]], -2, 2, .38, path);
  strip([[2757, 795], [2754, 869], [2686, 935]], -3, 3, .28, path);
  swimmingComplex(deck);
  addGardens(deck);
  deck.face(track(48), LEVEL + .4, 0xbf6052);
  deck.face(track(38), LEVEL + .6, 0x92b56d);

  for (const line of ACCESS) {
    strip(line, -4, 4, .32, 0xbdb3a0);
    strip(line, -2.9, 2.9, .44, 0x626365);
  }
  deck.face(oval(1906, 2093, 13, 13), LEVEL + .55, 0x626365);
  deck.face(oval(1906, 2093, 8, 8), LEVEL + .72, 0x86a359);
  // Parallel road and railway through the reclaimed strip.
  const { spine } = survey;
  strip(spine, -10, 10, .18, 0x9c9e91);
  strip(spine, 0, 9, .36, 0x595e62);
  strip(spine, -9, -1, .4, 0x71797e);
  strip(spine, -6, -4, .6, 0xc3c6c5);
  return front;
}

function onAccess(x, z) {
  return ACCESS.some(line => line.some(([a,b], i) => {
    if (!i) return false;
    const dx = line[i-1][0] - a, dz = line[i-1][1] - b;
    const t = THREE.MathUtils.clamp(((x-a)*dx + (z-b)*dz) / (dx*dx + dz*dz), 0, 1);
    return Math.hypot(x-a-t*dx, z-b-t*dz) < 9;
  }));
}

function addTrees(town, front, deck) {
  const row = offset(front, 17);
  const trees = survey.trees.filter(([x,z]) => !onAccess(x,z) && !GARDENS.some(([e,s,rx,rz,yaw,h]) => {
    if (h) return false;
    const u = (x-e)*Math.cos(yaw) + (z-s)*Math.sin(yaw);
    const v = (z-s)*Math.cos(yaw) - (x-e)*Math.sin(yaw);
    return Math.hypot(u/(rx+10),v/(rz+10)) < 1;
  }));
  for (let i = 1; i < row.length; i++) {
    const [x, z] = row[i - 1], dx = row[i][0] - x, dz = row[i][1] - z;
    const count = Math.round(Math.hypot(dx, dz) / 12);
    for (let n = 0; n < count; n++) trees.push([x + dx * n / count, z + dz * n / count]);
  }
  for (const [e, s, rx, rz] of [
    [2690,845,39,33],[2823,856,41,23],[2720,931,49,30],[2477,884,14,41],
    [2636,839,24,15],[2808,919,33,22],[2668,963,22,26],[2445,871,17,22],
    [2047,1748,22,11],[2120,1758,26,14],[1993,2020,15,44],
  ]) {
    for (let i = 1; i <= 42; i++) {
      const r = Math.sqrt(i / 42);
      trees.push([e + rx * r * Math.cos(i * 2.4), s + rz * r * Math.sin(i * 2.4)]);
    }
  }
  // Break up the large terrace at Bayshore Towers with raised planting
  // on either side of the pool and above the plaza entrance.
  for (const [x,z,rx,rz,angle] of [[2715,1077,13,6,-.3],[2790,1047,10,5,-.3],[2765,1080,14,4,-.35]]) {
    const bed = oval(x,z,rx,rz,angle,12);
    deck.sides(bed, LEVEL + 25, LEVEL + 26, 0x576d44);
    deck.face(bed, LEVEL + 26, 0x8eb45e);
    for (const d of [-.55, 0, .55]) trees.push([x + d*rx*Math.cos(angle), z + d*rx*Math.sin(angle), 26]);
  }
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshLambertMaterial(), trees.length);
  const matrix = new THREE.Matrix4();
  const tint = new THREE.Color();
  trees.forEach(([x, z, base = 0], i) => {
    const r = base ? 2.6 : 4.6 + 1.5 * Math.sin(i * 67);
    crowns.setMatrixAt(i, matrix.makeScale(r, r * 1.35, r).setPosition(x, LEVEL + base + r, z));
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
  parent.userData.estates = addEstates(town, deck, project, scale);
  addTrees(town, front, deck);
  deck.finish();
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
