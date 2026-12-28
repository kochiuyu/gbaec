// Run with node tools/verify_surfaces.mjs. Same test triangles as the map,
// including a sloping approach and a crossing with two distinct levels.
import assert from 'node:assert/strict';
import { createSurfaces } from '../campus-surfaces.js';
import { terrainPatch } from '../receiving-hill.js';

const map = createSurfaces((x, z) => Math.max(0, z - 10));
function deck(x0, x1, y0, y1, kind) {
  const array = [x0,y0,-1, x0,y0,1, x1,y1,-1, x1,y1,1];
  map.add({ attributes: { position: { array } }, index: { array: [0, 1, 2, 2, 1, 3] } }, kind);
}
deck(-25, 25, .1, .1, 'road');
deck(-20, -5, .1, 4, 'approach');
deck(-5, 5, 4, 4, 'bridge');
deck(5, 20, 4, .1, 'approach');
for (const sign of [1, -1]) {
  let y = .1;
  for (let i = -200; i <= 200; i++) {
    const x = sign * i / 10;
    y = map.walk(x, 0, y);
    assert(Math.abs(y - Math.min(4, .1 + (20 - Math.abs(x)) * .26)) < 1e-6);
  }
}
for (let i = -10; i <= 10; i++) {
  assert(Math.abs(map.walk(0, i / 10, .1) - .1) < 1e-6);
}
assert.equal(map.height(0, 0), 4);
assert(map.cameraFloor(0, 0) > 4);
assert(map.cameraFloor(0, 50) > 40);
assert.equal(map.walk(0, 50, -1), 40);
assert.equal(map.height(0, 0, Infinity, 'approach'), -Infinity);
console.log('PASS bridge, road beneath, both approaches and hillside recovery');

// University Mall is built on a solid podium, unlike an overhead bridge.
// An approach from the low side should meet a wall until it reaches steps.
deck(26, 34, 4, 4, 'terrace');
assert.equal(map.walk(28, 0, .1), 4);
assert.equal(map.height(28, 0, Infinity, null, 'bridge'), 4);
assert.equal(map.walk(25.9, 0, .1), 0);
console.log('PASS raised terrace replaces underlying ground');

// A low span must stop the walker before the near plane reaches its
// underside. At an overpass the walkway and road remain independent.
deck(40, 45, 1.8, 1.8, 'bridge');
assert(!map.headroom(42, 0, .1, 1.72));
assert(map.headroom(0, 0, .1, 1.72));
assert(map.headroom(42, 0, 1.8, 3.42));
for (const kind of ['steps', 'path']) {
  deck(50, 55, 2, 2, kind);
  assert.equal(map.walk(52, 0, 0), 2);
}
console.log('PASS headroom below decks and solid path sides');

// Lingnan uses a rectangular refinement. Compare every rendered triangle
// with the Ground view sampler, including the final row and column.
const patch = terrainPatch(450, 2140, 120, 200, 2, (e, s) =>
  Math.sin(e / 7) * Math.cos(s / 9));
const positions = [0, 0, 0], indices = [];
patch.add(positions, [], indices, (e, s) => [e, s], {r: 0, g: 1, b: 0});
assert.equal(indices.length, 60 * 100 * 6);
for (let i = 0; i < indices.length; i += 3) {
  const mean = k => (positions[3 * indices[i] + k] + positions[3 * indices[i + 1] + k]
    + positions[3 * indices[i + 2] + k]) / 3;
  assert(Math.abs(patch.height(mean(0), mean(2)) - mean(1)) < 1e-6);
}
assert.equal(patch.height(570, 2340), positions.at(-2));
assert.equal(patch.height(571, 2340), undefined);
console.log('PASS Lingnan terrain triangle heights and boundaries');
