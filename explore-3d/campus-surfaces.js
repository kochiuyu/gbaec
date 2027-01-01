// Keep walkable triangles separate from visual batches. A vertical ray against
// the whole scene can land on trees, roofs, the underside of a bridge or a bus.
const CELL = 5;
const cell = v => Math.floor(v / CELL);
const key = (i, j) => i * 65536 + j;
const pavement = new Set(['campus-road-islands', 'campus-roads', 'campus-sidewalks', 'campus-curbs',
  'campus-footpaths', 'university-station-plaza', 'chak-cheung-warm-granite']);

export function createSurfaces(baseTerrain) {
  // The walk index retains local buffers before batching. Switch once
  // when the campus is placed, then add the already surveyed rail decks.
  let datum;
  const surveyed = new WeakSet();
  const terrain = (x,z) => baseTerrain(x,z) - (datum ? datum(x,z) : 0);
  const grid = new Map();
  let triangles = 0;

  // Input is world-space, indexed or unindexed. Copy only face references.
  // Batching can dispose the GPU buffers without invalidating these arrays.
  function add(geometry, kind) {
    const vertices = geometry.attributes.position.array;
    if (datum) surveyed.add(vertices);
    const index = geometry.index?.array;
    const count = index?.length ?? vertices.length / 3;
    for (let k = 0; k < count; k += 3) {
      const a = 3 * (index ? index[k] : k);
      const b = 3 * (index ? index[k + 1] : k + 1);
      const c = 3 * (index ? index[k + 2] : k + 2);
      const x = vertices[a], z = vertices[a + 2];
      const u = vertices[b], v = vertices[b + 2];
      const r = vertices[c], s = vertices[c + 2];
      const det = (u - x) * (s - z) - (r - x) * (v - z);
      if (Math.abs(det) < 1e-8) continue;
      const face = { vertices, a, b, c, det, kind };
      triangles++;
      for (let i = cell(Math.min(x, u, r)); i <= cell(Math.max(x, u, r)); ++i) {
        for (let j = cell(Math.min(z, v, s)); j <= cell(Math.max(z, v, s)); ++j) {
          const id = key(i, j);
          if (!grid.has(id)) grid.set(id, []);
          grid.get(id).push(face);
        }
      }
    }
  }

  // A walker can step up onto a landing, but should stay below an overhead
  // span when crossing the road under it. Terrain is always a lower bound.
  function height(x, z, ceiling = Infinity, kind = null, omit = null) {
    let y = kind ? -Infinity : terrain(x, z);
    const bucket = grid.get(key(cell(x), cell(z)));
    if (!bucket) return y;
    const drop = datum ? datum(x,z) : 0;
    for (const f of bucket) {
      // Indoor slabs participate in step and headroom tests. Leave the
      // outdoor height and journey preview independent of floors overhead.
      if (f.kind === 'passage' && !kind && ceiling === Infinity) continue;
      if (f.kind === omit || (kind && f.kind !== kind)) continue;
      const { vertices: p, a, b, c, det } = f;
      const dx = x - p[a], dz = z - p[a + 2];
      const u = (dx * (p[c + 2] - p[a + 2]) - dz * (p[c] - p[a])) / det;
      if (u < -1e-5 || u > 1.00001) continue;
      const v = (dz * (p[b] - p[a]) - dx * (p[b + 2] - p[a + 2])) / det;
      if (v < -1e-5 || u + v > 1.00001) continue;
      const surface = p[a + 1] * (1 - u - v) + p[b + 1] * u + p[c + 1] * v
        - (drop && !surveyed.has(p) ? drop : 0);
      // Terraces and filled paths have no space underneath. Return the top
      // even on a high step so collision checks can stop at its edge.
      if (surface > y && (surface <= ceiling || f.kind === 'terrace'
        || f.kind === 'path' || f.kind === 'steps')) y = surface;
    }
    return y;
  }

  function addRoads(group) {
    for (const name of pavement) {
      const mesh = group.getObjectByName(name);
      if (mesh) add(mesh.geometry, name);
    }
  }

  function walk(x, z, previous) {
    return height(x, z, previous + 0.42);
  }

  // A low slab is an obstacle, not a tunnel. Include the thickness of
  // the deck and the near plane when checking the walker's headroom.
  function headroom(x, z, feet, eye) {
    return height(x, z, eye + .3) <= feet + .42;
  }

  function inPassage(x,z,feet) {
    return Math.abs(height(x,z,feet + .42,'passage') - feet) <= .42;
  }

  function cameraFloor(x, z) {
    // Protect the near plane when zooming toward a steep bank.
    return Math.max(height(x, z), terrain(x + 0.15, z), terrain(x - 0.15, z),
      terrain(x, z + 0.15), terrain(x, z - 0.15)) + 0.72;
  }

  return { add, addRoads, height, walk, headroom, inPassage, cameraFloor, terrain,
    setDatum(fn) { datum = fn; },
    stats: () => ({ triangles, cells: grid.size }) };
}
