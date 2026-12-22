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
    if (w > 0.55) return -0.72;
    let y = (h - datum) * SCALE;
    if (flatten) {
      const [e0, e1] = flatten.east;
      const [s0, s1] = flatten.south;
      const pad = 90;
      const dx = east < e0 ? e0 - east : east > e1 ? east - e1 : 0;
      const dz = south < s0 ? s0 - south : south > s1 ? south - s1 : 0;
      const d = Math.hypot(dx, dz);
      if (d <= 0) y = -0.28;
      else if (d < pad) y = lerp(-0.28, y, d / pad);
    }
    // Recess only the compact Station–CYT–Hyatt–Medical core.
    const [x, z] = surveyToScene(east, south);
    if (x > -48 && x < 72 && z > -52 && z < 82) {
      const edge = Math.min(x + 48, 72 - x, z + 52, 82 - z);
      const recess = -0.18;
      y = edge >= 10 ? recess : lerp(y, recess, Math.max(0, edge) / 10);
    }
    return y;
  }
  return { sample, sceneHeight };
}

function pointInRing(east, south, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[j];
    if ((az > south) !== (bz > south) && east < ((bx - ax) * (south - az)) / ((bz - az) || 1e-12) + ax) {
      inside = !inside;
    }
  }
  return inside;
}

function distToRing(east, south, ring) {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((east - ax) * dx + (south - az) * dz) / len2));
    best = Math.min(best, Math.hypot(east - (ax + dx * t), south - (az + dz * t)));
  }
  return best;
}

function mergeGeometries(geometries) {
  const merged = new THREE.BufferGeometry();
  let vertCount = 0;
  let indexCount = 0;
  for (const geo of geometries) {
    vertCount += geo.getAttribute('position').count;
    indexCount += geo.index ? geo.index.count : geo.getAttribute('position').count;
  }
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const indices = vertCount > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount);
  let vOffset = 0;
  let iOffset = 0;
  for (const geo of geometries) {
    const pos = geo.getAttribute('position');
    const nor = geo.getAttribute('normal');
    positions.set(pos.array, vOffset * 3);
    if (nor) normals.set(nor.array, vOffset * 3);
    if (geo.index) {
      for (let i = 0; i < geo.index.count; i++) indices[iOffset + i] = geo.index.array[i] + vOffset;
      iOffset += geo.index.count;
    } else {
      for (let i = 0; i < pos.count; i++) indices[iOffset + i] = vOffset + i;
      iOffset += pos.count;
    }
    vOffset += pos.count;
    geo.dispose();
  }
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  if (!geometries.length) return merged;
  merged.computeVertexNormals();
  return merged;
}

function scaleRing(ring, factor) {
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  return ring.map((p) => [cx + (p[0] - cx) * factor, cz + (p[1] - cz) * factor]);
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

function buildingStyle(height, east, south) {
  const t = hash2(east, south);
  const near = (lmE, lmS, r = 42) => Math.hypot(east - lmE, south - lmS) < r;
  if (near(679.5, 2092, 55)) return { wall: 0x8eafc0, roof: 0xd5e2e8, accent: true };
  if (near(353, 1743, 70)) return { wall: 0x9aafc0, roof: 0xd7e0e6, accent: true };
  if (near(44.5, 1739.5, 55)) return { wall: 0xcbb89a, roof: 0xe6dcc8, accent: true };
  if (near(-56.9, 1734.2, 48)) return { wall: 0xd2b48c, roof: 0xeadcc4, accent: true };
  if (height >= 40) return { wall: t > 0.5 ? 0xd9cfc0 : 0xcfc6b8, roof: 0xe8e0d4 };
  if (south > 2000 && east > 200) return { wall: t > 0.5 ? 0xd7b39a : 0xc99278, roof: 0xe8d2c2 };
  if (south < 1650) return { wall: t > 0.5 ? 0xe4dccb : 0xd5cbb8, roof: 0xefe6d6 };
  if (height >= 24) return { wall: t > 0.55 ? 0xe8dcc8 : 0xd9cbb6, roof: 0xf0e6d6 };
  return { wall: t > 0.5 ? 0xeadfce : 0xdccfbe, roof: 0xf2eadc };
}

function lakeLevel(lake, sampler, flatten) {
  const ring = lake[0];
  let sum = 0;
  for (const p of ring) sum += sampler.sceneHeight(p[0], p[1], flatten);
  return Math.max(0.18, sum / ring.length + 0.22);
}

function addLake(group, lake, waterY) {
  if (!lake || !lake[0] || lake[0].length < 3) return;
  const shore = new THREE.Mesh(
    new THREE.ShapeGeometry(shapeFromRing(scaleRing(lake[0], 1.08))),
    new THREE.MeshStandardMaterial({ color: 0xc5d4a8, roughness: 0.92 })
  );
  shore.rotateX(-Math.PI / 2);
  shore.position.y = waterY - 0.03;
  shore.receiveShadow = true;
  shore.userData.noCast = true;
  shore.name = 'lake-shore';
  group.add(shore);

  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shapeFromRing(lake[0])),
    new THREE.MeshStandardMaterial({
      color: 0x5ea0b2,
      roughness: 0.18,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  mesh.rotateX(-Math.PI / 2);
  mesh.position.y = waterY;
  mesh.receiveShadow = true;
  mesh.name = 'lake-ad-excellentiam';
  mesh.userData.noCast = true;
  group.add(mesh);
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
  const waterY = data.lake ? lakeLevel(data.lake, sampler, flatten) : 0.2;

  // Upsample the baked 40 m survey grid so the hillside reads as a continuous slope.
  const up = 2;
  const border = 3;
  const cols = (t.cols - 1) * up + 1 + border * 2;
  const rows = (t.rows - 1) * up + 1 + border * 2;
  const positions = [];
  const colors = [];
  const indices = [];
  const land = new THREE.Color(0xc5d4a8);
  const hill = new THREE.Color(0xb7c99a);
  const shore = new THREE.Color(0xd9c7a4);
  const waterCol = new THREE.Color(0x6aa3b4);
  for (let j = 0; j < rows; j++) {
    const south = t.south0 + ((j - border) / up) * t.step;
    for (let i = 0; i < cols; i++) {
      const east = t.east0 + ((i - border) / up) * t.step;
      const [x, z] = surveyToScene(east, south);
      const sample = sampler.sample(east, south);
      let y = sampler.sceneHeight(east, south, flatten);
      const lakeRing = data.lake && data.lake[0];
      if (lakeRing && (pointInRing(east, south, lakeRing) || distToRing(east, south, lakeRing) < 10)) {
        y = Math.min(y, waterY - 0.42);
      }
      const rim = Math.min(i, cols - 1 - i, j, rows - 1 - j);
      if (rim < border) y -= (border - rim) * 0.55;
      positions.push(x, y, z);
      const edgeFade = Math.min(i, cols - 1 - i, j, rows - 1 - j) / 4;
      let c = sample.water > 0.55 ? waterCol : sample.elev < 8 ? shore : sample.elev > 90 ? hill : land;
      if (edgeFade < 1) c = c.clone().lerp(sample.water > 0.35 || east > 980 ? waterCol : shore, 1 - Math.max(0, edgeFade));
      colors.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const east = t.east0 + ((i - border + 0.5) / up) * t.step;
      const south = t.south0 + ((j - border + 0.5) / up) * t.step;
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
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    })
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
    skirtPos.push(x0, y0, z0, x1, y1, z1, x1, y1 - 1.4, z1, x0, y0 - 1.4, z0);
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

  addLake(group, data.lake, waterY);

  // Compact hero pad replaces the oversized Rev 91 concrete sheet in the explorer.
  const heroPad = new THREE.Mesh(
    new THREE.PlaneGeometry(118, 132),
    new THREE.MeshStandardMaterial({ color: 0xcfc8bb, roughness: 0.92 })
  );
  heroPad.rotateX(-Math.PI / 2);
  heroPad.position.set(10, -0.015, 16);
  heroPad.receiveShadow = true;
  heroPad.userData.noCast = true;
  heroPad.name = 'hero-pad';
  group.add(heroPad);

  // Harbour water only, so the upper campus stays hillside rather than a flooded horizon.
  const tolo = new THREE.Mesh(
    new THREE.PlaneGeometry(280, 420),
    new THREE.MeshStandardMaterial({ color: 0x5e9aab, roughness: 0.24, metalness: 0.05 })
  );
  tolo.rotateX(-Math.PI / 2);
  const [tx, tz] = surveyToScene(1280, 2280);
  tolo.position.set(tx, -0.78, tz);
  tolo.name = 'tolo-harbour';
  tolo.userData.noCast = true;
  group.add(tolo);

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

  const wallBuckets = new Map();
  const roofBuckets = new Map();
  for (const b of data.buildings || []) {
    if (!b.r || b.r.length < 3) continue;
    const height = Math.max(3.2, b.h * SCALE);
    const e = b.r.reduce((s, p) => s + p[0], 0) / b.r.length;
    const s = b.r.reduce((s0, p) => s0 + p[1], 0) / b.r.length;
    const y = sampler.sceneHeight(e, s, flatten);
    const style = buildingStyle(b.h, e, s);
    const wallGeo = new THREE.ExtrudeGeometry(shapeFromRing(b.r), { depth: height, bevelEnabled: false });
    wallGeo.rotateX(-Math.PI / 2);
    wallGeo.translate(0, y, 0);
    if (!wallBuckets.has(style.wall)) wallBuckets.set(style.wall, []);
    wallBuckets.get(style.wall).push(wallGeo);

    const capH = style.accent ? 0.55 : 0.38;
    const capGeo = new THREE.ExtrudeGeometry(shapeFromRing(scaleRing(b.r, 1.045)), { depth: capH, bevelEnabled: false });
    capGeo.rotateX(-Math.PI / 2);
    capGeo.translate(0, y + height - 0.04, 0);
    if (!roofBuckets.has(style.roof)) roofBuckets.set(style.roof, []);
    roofBuckets.get(style.roof).push(capGeo);
  }
  for (const [color, geos] of wallBuckets) {
    const mesh = new THREE.Mesh(
      mergeGeometries(geos),
      new THREE.MeshStandardMaterial({ color, roughness: 0.7 })
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'campus-buildings';
    group.add(mesh);
  }
  for (const [color, geos] of roofBuckets) {
    const mesh = new THREE.Mesh(
      mergeGeometries(geos),
      new THREE.MeshStandardMaterial({ color, roughness: 0.78 })
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.noCast = false;
    mesh.name = 'campus-roofs';
    group.add(mesh);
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
