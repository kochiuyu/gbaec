// Compare a split family with the original campus-wide draw, without WebGL.
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { batchStaticRoots } from '../static-batch.js';

function build(cellSize, transparent = false) {
  const root = new THREE.Group();
  root.position.set(20, 0, 15);
  const source = new THREE.Group();
  root.add(source);
  const target = new THREE.Group();
  target.position.set(4, 3, 2);
  root.add(target);
  const grid = new THREE.PlaneGeometry(8, 4, 56, 56);
  const red = new THREE.MeshStandardMaterial({ color: 'red', roughness: .45, transparent });
  const blue = new THREE.MeshStandardMaterial({ color: 'blue', roughness: .46, transparent });
  const first = new THREE.Mesh(grid, red);
  const second = new THREE.Mesh(grid, blue);
  second.position.x = -300;
  second.scale.x = -1;
  source.add(first, second);
  const stats = batchStaticRoots(THREE, target, [source], { cellSize });
  assert.equal(stats.mergedMeshes, 2);
  assert.equal(stats.geometriesDisposed, 1);
  assert.equal(red.color.getHex(), 0xff0000);
  return target.children;
}

const [single] = build();
const tiles = build(140);
assert.equal(tiles.length, 2);
assert.equal(tiles[0].material, tiles[1].material);
assert.equal(tiles[0].material.roughness, single.material.roughness);
for (const name of Object.keys(single.geometry.attributes)) {
  const expected = single.geometry.attributes[name].array;
  let offset = 0;
  for (const tile of tiles) {
    const a = tile.geometry.attributes[name].array;
    assert.deepEqual(a, expected.subarray(offset, offset + a.length));
    offset += a.length;
  }
  assert.equal(offset, expected.length);
}
const indices = tiles.flatMap((tile, i) => Array.from(tile.geometry.index.array,
  index => index + (i ? tiles[0].geometry.attributes.position.count : 0)));
assert.deepEqual(indices, Array.from(single.geometry.index.array));
assert(tiles.every(tile => tile.geometry.boundingSphere.radius < 5));
assert.equal(build(140, true).length, 1);
console.log('PASS spatial culling preserves materials, attributes, winding and transparent draws');

// Large continuous surfaces need triangle-level partitioning too. A skew
// triangle spans many cells even though its first vertex belongs to one.
const campus = new THREE.Group(), output = new THREE.Group();
const road = new THREE.PlaneGeometry(1600, 90, 230, 180).rotateX(-Math.PI / 2);
const material = new THREE.MeshStandardMaterial();
const crossing = new THREE.PlaneGeometry(1600, 12).rotateX(-Math.PI / 2);
campus.add(new THREE.Mesh(road, material), new THREE.Mesh(crossing, material));
batchStaticRoots(THREE, output, [campus], { cellSize: 140 });
assert(output.children.length > 2);
const expected = new Map();
for (const [geo, offset] of [[road, 0], [crossing, road.attributes.position.count]]) {
  for (let j = 0; j < geo.index.count; j += 3) {
    const [a, b, c] = geo.index.array.subarray(j, j + 3);
    expected.set([a + offset, b + offset, c + offset].join(), true);
  }
}
const vertex = new THREE.Vector3();
for (const { geometry } of output.children) {
  assert.equal(geometry.attributes.position, output.children[0].geometry.attributes.position);
  for (let j = 0; j < geometry.index.count; j += 3) {
    const tri = geometry.index.array.subarray(j, j + 3);
    assert(expected.delete(tri.join()));
    for (const i of tri) {
      vertex.fromBufferAttribute(geometry.attributes.position, i);
      assert(geometry.boundingBox.containsPoint(vertex));
      assert(geometry.boundingSphere.distanceToPoint(vertex) < 1e-6);
    }
  }
}
assert.equal(expected.size, 0);
console.log('PASS continuous pavement triangles, shared vertices and bounds');
