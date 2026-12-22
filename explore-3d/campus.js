/**
 * Wider CUHK campus grafted onto the Rev 91 survey frame.
 * Survey metres come from harbour-dispatch; scene units match walkthrough.js.
 */
import * as THREE from 'three';

const SCALE = 0.55;
const ANCHOR = [636, 2529];
const CYT_SCENE = [0, 50];

export function surveyToScene(east, south) {
  return [
    CYT_SCENE[0] + (east - ANCHOR[0]) * SCALE,
    CYT_SCENE[1] + (south - ANCHOR[1]) * SCALE,
  ];
}

function hash2(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function makeTerrainSampler(terrain, datum) {
  const { east0, south0, step, cols, rows, elev, water } = terrain;
  function at(i, j) {
    const ii = Math.max(0, Math.min(cols - 1, i));
    const jj = Math.max(0, Math.min(rows - 1, j));
    return elev[jj * cols + ii];
  }
  function waterAt(i, j) {
    const ii = Math.max(0, Math.min(cols - 1, i));
    const jj = Math.max(0, Math.min(rows - 1, j));
    return water[jj * cols + ii];
  }
  function sample(east, south) {
    const u = (east - east0) / step;
    const v = (south - south0) / step;
    const i = Math.floor(u);
    const j = Math.floor(v);
    const fu = u - i;
    const fv = v - j;
    const h = lerp(lerp(at(i, j), at(i + 1, j), fu), lerp(at(i, j + 1), at(i + 1, j + 1), fu), fv);
    const w = lerp(lerp(waterAt(i, j), waterAt(i + 1, j), fu), lerp(waterAt(i, j + 1), waterAt(i + 1, j + 1), fu), fv);
    return { elev: h, water: w };
  }
  function sceneHeight(east, south, flatten) {
    const { elev: h, water: w } = sample(east, south);
    if (w > 0.55) return -0.55;
    let y = (h - datum) * SCALE;
    if (flatten) {
      const [e0, e1] = flatten.east;
      const [s0, s1] = flatten.south;
      const pad = 90;
      const dx = east < e0 ? e0 - east : east > e1 ? east - e1 : 0;
      const dz = south < s0 ? s0 - south : south > s1 ? south - s1 : 0;
      const d = Math.hypot(dx, dz);
      if (d <= 0) y = -0.06;
      else if (d < pad) y = lerp(-0.06, y, d / pad);
    }
    return y;
  }
  return { sample, sceneHeight };
}

function shapeFromRing(ring) {
  const shape = new THREE.Shape();
  ring.forEach((p, i) => {
    const [x, z] = surveyToScene(p[0], p[1]);
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  return shape;
}

function buildingColor(height, east, south) {
  const t = hash2(east, south);
  if (height >= 40) return t > 0.5 ? 0xd9cfc0 : 0xcfc6b8;
  if (height >= 24) return t > 0.55 ? 0xe4ddd0 : 0xd5cbbd;
  if (south > 2000 && east > 200) return t > 0.5 ? 0xe7d3c4 : 0xdcc4b4; // Chung Chi warmer brick
  if (south < 1650) return t > 0.5 ? 0xd7ddd4 : 0xcfd6cc; // hill colleges cooler
  return t > 0.5 ? 0xe6e0d4 : 0xd8d1c4;
}

function addLake(group, lake, sampler, datum, flatten) {
  if (!lake || !lake[0] || lake[0].length < 3) return;
  const shape = shapeFromRing(lake[0]);
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      color: 0x6aa8b8,
      roughness: 0.22,
      metalness: 0.08,
      transparent: true,
      opacity: 0.88,
    })
  );
  const [cx, cz] = surveyToScene(
    lake[0].reduce((s, p) => s + p[0], 0) / lake[0].length,
    lake[0].reduce((s, p) => s + p[1], 0) / lake[0].length
  );
  const y = Math.max(0.04, sampler.sceneHeight(
    lake[0].reduce((s, p) => s + p[0], 0) / lake[0].length,
    lake[0].reduce((s, p) => s + p[1], 0) / lake[0].length,
    flatten
  ) + 0.08);
  mesh.position.y = y;
  mesh.receiveShadow = true;
  mesh.name = 'lake-ad-excellentiam';
  mesh.userData.noCast = true;
  group.add(mesh);
  void cx; void cz; void datum;
}

function addPavilion(group, lakeside, sampler, flatten) {
  if (!lakeside) return;
  const [e, s] = lakeside.pavilion;
  const [x, z] = surveyToScene(e, s);
  const y = sampler.sceneHeight(e, s, flatten);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const stone = new THREE.MeshStandardMaterial({ color: 0xcfc6b4, roughness: 0.78 });
  const red = new THREE.MeshStandardMaterial({ color: 0xa83527, roughness: 0.62 });
  const jade = new THREE.MeshStandardMaterial({ color: 0x47794e, roughness: 0.58 });
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.16, 20), stone);
  deck.position.y = 0.08;
  g.add(deck);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.55, 8), red);
    col.position.set(Math.cos(a) * 1.52, 0.9, Math.sin(a) * 1.52);
    g.add(col);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.15, 1.15, 16), jade);
  roof.position.y = 2.15;
  g.add(roof);
  g.name = 'lions-pavilion';
  group.add(g);
}

function addBridge(group, pts, sampler, flatten) {
  if (!pts || pts.length < 2) return;
  const mat = new THREE.MeshStandardMaterial({ color: 0xd8d0be, roughness: 0.7 });
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = surveyToScene(pts[i][0], pts[i][1]);
    const [x1, z1] = surveyToScene(pts[i + 1][0], pts[i + 1][1]);
    const y0 = sampler.sceneHeight(pts[i][0], pts[i][1], flatten) + 0.55;
    const y1 = sampler.sceneHeight(pts[i + 1][0], pts[i + 1][1], flatten) + 0.55;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, len), mat);
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    mesh.rotation.y = Math.atan2(dx, dz);
    mesh.castShadow = true;
    group.add(mesh);
  }
}

function addTower(group, tower, sampler, flatten) {
  const [x, z] = surveyToScene(tower.e, tower.s);
  const y = sampler.sceneHeight(tower.e, tower.s, flatten);
  const h = tower.h * SCALE;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(1.7, 1.9, h, 12),
    new THREE.MeshStandardMaterial({ color: 0xd9d3c6, roughness: 0.7 })
  );
  shaft.position.set(x, y + h / 2, z);
  shaft.castShadow = true;
  group.add(shaft);
  const tank = new THREE.Mesh(
    new THREE.BoxGeometry(tower.id === 'united' ? 4.2 : 3.4, 1.6, tower.id === 'united' ? 3.2 : 4.4),
    new THREE.MeshStandardMaterial({ color: 0xcfc6b6, roughness: 0.66 })
  );
  tank.position.set(x, y + h + 0.4, z);
  group.add(tank);
}

function addTrees(group, sampler, flatten, terrain) {
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.9 });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: 0x6f9a58, roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: 0x5d8a4c, roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: 0x7eaa62, roughness: 0.86 }),
  ];
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.2, 1.3, 6);
  const leafGeo = new THREE.IcosahedronGeometry(1.15, 0);
  let planted = 0;
  for (let s = terrain.south0 + 30; s < terrain.south0 + terrain.rows * terrain.step; s += 38) {
    for (let e = terrain.east0 + 30; e < terrain.east0 + terrain.cols * terrain.step; e += 38) {
      if (planted > 420) return;
      const n = hash2(e, s);
      if (n < 0.62) continue;
      if (e > 575 && e < 790 && s > 2388 && s < 2720) continue;
      const sample = sampler.sample(e, s);
      if (sample.water > 0.4 || sample.elev < 4) continue;
      const [x, z] = surveyToScene(e + (n - 0.5) * 16, s + (hash2(s, e) - 0.5) * 16);
      const y = sampler.sceneHeight(e, s, flatten);
      const sc = 0.85 + n * 0.7;
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.set(x, y + 0.65 * sc, z);
      trunk.scale.setScalar(sc);
      const leaf = new THREE.Mesh(leafGeo, leafMats[Math.floor(n * 3) % 3]);
      leaf.position.set(x, y + 1.7 * sc, z);
      leaf.scale.set(sc, sc * 0.86, sc);
      trunk.castShadow = leaf.castShadow = true;
      group.add(trunk, leaf);
      planted += 1;
    }
  }
}

export function buildCampus(data) {
  const group = new THREE.Group();
  group.name = 'cuhk-campus';
  const datum = data.hero?.datumElevM ?? 12;
  const flatten = data.hero?.flatten;
  const sampler = makeTerrainSampler(data.terrain, datum);
  const t = data.terrain;

  // Upsample the baked 40 m survey grid so the hillside reads as a continuous slope.
  const up = 2;
  const cols = (t.cols - 1) * up + 1;
  const rows = (t.rows - 1) * up + 1;
  const positions = [];
  const colors = [];
  const indices = [];
  const land = new THREE.Color(0xc5d4a8);
  const hill = new THREE.Color(0xb7c99a);
  const shore = new THREE.Color(0xd9c7a4);
  const waterCol = new THREE.Color(0x6aa3b4);
  for (let j = 0; j < rows; j++) {
    const south = t.south0 + (j / up) * t.step;
    for (let i = 0; i < cols; i++) {
      const east = t.east0 + (i / up) * t.step;
      const [x, z] = surveyToScene(east, south);
      const sample = sampler.sample(east, south);
      const y = sampler.sceneHeight(east, south, flatten);
      positions.push(x, y, z);
      const c = sample.water > 0.55 ? waterCol : sample.elev < 8 ? shore : sample.elev > 90 ? hill : land;
      colors.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const east = t.east0 + ((i + 0.5) / up) * t.step;
      const south = t.south0 + ((j + 0.5) / up) * t.step;
      const a = j * cols + i;
      indices.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
    }
  }
  const terrainGeo = new THREE.BufferGeometry();
  terrainGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrainGeo.setIndex(indices);
  terrainGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0 })
  );
  terrainMesh.receiveShadow = true;
  terrainMesh.name = 'cuhk-terrain';
  terrainMesh.userData.noCast = true;
  group.add(terrainMesh);

  // Skirt the cropped survey window so the hillside does not read as a floating slab.
  const skirtPos = [];
  const skirtIdx = [];
  const edge = [];
  for (let i = 0; i < cols; i++) edge.push(i);
  for (let j = 1; j < rows; j++) edge.push(j * cols + (cols - 1));
  for (let i = cols - 2; i >= 0; i--) edge.push((rows - 1) * cols + i);
  for (let j = rows - 2; j > 0; j--) edge.push(j * cols);
  for (let k = 0; k < edge.length; k++) {
    const i0 = edge[k];
    const i1 = edge[(k + 1) % edge.length];
    const x0 = positions[i0 * 3], y0 = positions[i0 * 3 + 1], z0 = positions[i0 * 3 + 2];
    const x1 = positions[i1 * 3], y1 = positions[i1 * 3 + 1], z1 = positions[i1 * 3 + 2];
    const base = skirtPos.length / 3;
    skirtPos.push(x0, y0, z0, x1, y1, z1, x1, -8, z1, x0, -8, z0);
    skirtIdx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const skirtGeo = new THREE.BufferGeometry();
  skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(skirtPos, 3));
  skirtGeo.setIndex(skirtIdx);
  skirtGeo.computeVertexNormals();
  const skirt = new THREE.Mesh(
    skirtGeo,
    new THREE.MeshStandardMaterial({ color: 0xb7a48a, roughness: 0.95, side: THREE.DoubleSide })
  );
  skirt.userData.noCast = true;
  group.add(skirt);

  addLake(group, data.lake, sampler, datum, flatten);
  addPavilion(group, data.lakeside, sampler, flatten);
  if (data.lakeside) {
    addBridge(group, data.lakeside.arch, sampler, flatten);
    addBridge(group, data.lakeside.crooked, sampler, flatten);
  }

  const pathMat = new THREE.MeshStandardMaterial({ color: 0xd8cbb4, roughness: 0.88 });
  for (const line of data.paths || []) {
    for (let i = 0; i < line.length - 1; i++) {
      const [e0, s0] = line[i];
      const [e1, s1] = line[i + 1];
      if (e0 > 575 && e0 < 790 && s0 > 2388 && s0 < 2720) continue;
      const sample = sampler.sample((e0 + e1) / 2, (s0 + s1) / 2);
      if (sample.water > 0.6) continue;
      const [x0, z0] = surveyToScene(e0, s0);
      const [x1, z1] = surveyToScene(e1, s1);
      const y0 = sampler.sceneHeight(e0, s0, flatten) + 0.06;
      const y1 = sampler.sceneHeight(e1, s1, flatten) + 0.06;
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 0.4 || len > 80) continue;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, len), pathMat);
      mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      mesh.rotation.y = Math.atan2(dx, dz);
      mesh.userData.noCast = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }

  for (const b of data.buildings || []) {
    if (!b.r || b.r.length < 3) continue;
    const height = Math.max(3.2, b.h * SCALE);
    const geo = new THREE.ExtrudeGeometry(shapeFromRing(b.r), { depth: height, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const e = b.r.reduce((s, p) => s + p[0], 0) / b.r.length;
    const s = b.r.reduce((s0, p) => s0 + p[1], 0) / b.r.length;
    const y = sampler.sceneHeight(e, s, flatten);
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: buildingColor(b.h, e, s), roughness: 0.72 })
    );
    mesh.position.y = y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    const roof = new THREE.Mesh(
      new THREE.ShapeGeometry(shapeFromRing(b.r)),
      new THREE.MeshStandardMaterial({ color: 0xcfc6b8, roughness: 0.8 })
    );
    roof.rotateX(-Math.PI / 2);
    roof.position.y = y + height + 0.02;
    roof.userData.noCast = true;
    group.add(roof);
  }

  for (const tower of data.towers || []) addTower(group, tower, sampler, flatten);
  addTrees(group, sampler, flatten, t);

  group.userData.sampler = sampler;
  group.userData.landmarks = (data.landmarks || []).map((lm) => {
    const [x, z] = surveyToScene(lm.e, lm.s);
    const y = sampler.sceneHeight(lm.e, lm.s, flatten);
    return { ...lm, pos: [x, y + 8, z] };
  });
  return group;
}

export function campusExtent() {
  const a = surveyToScene(-430, 780);
  const b = surveyToScene(1280, 2780);
  return {
    minX: Math.min(a[0], b[0]),
    maxX: Math.max(a[0], b[0]),
    minZ: Math.min(a[1], b[1]),
    maxZ: Math.max(a[1], b[1]),
  };
}
