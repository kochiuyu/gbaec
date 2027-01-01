import { stationDrop } from './landmarks/station-datum.js';
// Route legs are [OSM way ID, entry east, entry south, exit east, exit south].
// Resolve both ends on the SAME unbroken piece of rendered asphalt. At a
// roundabout the first and last frame can coincide, so prefer the short arc.
function roadLeg(roads, [id, x, z, u, v]) {
  let best;
  for (const run of roads.get(id) || []) {
    const start = [], end = [];
    for (let i = 0; i < run.length; i++) {
      const { e, s } = run[i];
      if (Math.hypot(e - x, s - z) < 0.02) start.push(i);
      if (Math.hypot(e - u, s - v) < 0.02) end.push(i);
    }
    for (const a of start) {
      for (const b of end) {
        if (a !== b && (!best || Math.abs(b - a) < best.length)) {
          best = { run, a, b, length: Math.abs(b - a) };
        }
      }
    }
  }
  if (!best) throw new Error('Missing shuttle road leg on ' + id + ' at ' + x + ', ' + z);
  const { run, a, b } = best;
  return a < b ? run.slice(a, b + 1) : run.slice(b, a + 1).reverse();
}

// Preserve every road knot, including grades. Both the ribbon and the
// vehicle use this same polyline. A spline would cut across small islands.
export function shuttlePath(THREE, route, roads, stops, toScene, surface) {
  const points = [];
  const lengths = [];
  let length = 0;
  for (const leg of route.legs) {
    const run = roadLeg(roads, leg);
    for (const f of run) {
      const p = new THREE.Vector3(f.x, f.y, f.z);
      const last = points.at(-1);
      if (last) {
        const gap = Math.hypot(p.x - last.x, p.z - last.z);
        if (f === run[0] && gap > 1.4) throw new Error('Disconnected shuttle road ' + leg[0]);
        if (gap < 0.01) {
          last.y = Math.max(last.y, p.y);
          continue;
        }
        // Check sub-metre intervals so a raised crossing cannot hide the line.
        const steps = Math.ceil(gap / 0.42);
        for (let j = 1; j < steps; j++) points.push(last.clone().lerp(p, j / steps));
      }
      points.push(p);
    }
  }
  for (const p of points) p.y = surface(p.x, p.z, p.y) - stationDrop(p.x,p.z);
  // Ease the step where one deck overlaps the edge of another.
  for (const step of [1, -1]) {
    for (let i = step > 0 ? 1 : points.length - 2; i >= 0 && i < points.length; i += step) {
      const p = points[i], q = points[i - step];
      p.y = Math.max(p.y, q.y - 0.28 * Math.hypot(p.x - q.x, p.z - q.z));
    }
  }
  for (let i = 0; i < points.length; i++) {
    if (i) length += points[i].distanceTo(points[i - 1]);
    lengths.push(length);
  }
  const closed = points[0].distanceTo(points.at(-1)) < 0.02;
  function getPointAt(u, target = new THREE.Vector3()) {
    if (closed && (u < 0 || u > 1)) u = (u + 1) % 1;
    const d = Math.max(0, Math.min(1, u)) * length;
    let a = 0, b = points.length - 1;
    while (b - a > 1) {
      const mid = (a + b) >> 1;
      if (lengths[mid] > d) b = mid;
      else a = mid;
    }
    return target.lerpVectors(points[a], points[b], (d - lengths[a]) / (lengths[b] - lengths[a]));
  }
  // Search forward so that return visits to the same stop are distinct.
  let from = 0;
  const visits = route.stops.map((id, i) => {
    const { survey: [e, s], heading } = stops.get(id);
    const [x, z] = toScene(e, s);
    let nearest = from, best = Infinity;
    for (let j = from; j < points.length; j++) {
      // Shaw's temporary bays share a road traversed in both directions.
      // A nearest point alone can select the inbound pass before the turn.
      if (heading) {
        const dx = points[Math.min(j + 1, points.length - 1)].x - points[Math.max(j - 1, 0)].x;
        if (heading === 'east' ? dx <= 0 : dx >= 0) continue;
      }
      const d = Math.hypot(points[j].x - x, points[j].z - z);
      if (d < best) { nearest = j; best = d; }
    }
    if (!Number.isFinite(best)) throw new Error('Missing shuttle visit ' + route.id + ' / ' + id);
    if (!i) nearest = 0;
    if (i === route.stops.length - 1) nearest = points.length - 1;
    from = nearest + 1;
    return { id, progress: lengths[nearest] / length, point: points[nearest] };
  });
  return { points, lengths, length, closed, visits, getPointAt };
}

// At a junction the other street may be slightly higher. Index the actual
// road triangles once, before static batching, and ignore overhead bridges.
export function asphaltHeight(geometry) {
  const cells = new Map();
  const cell = (v) => Math.floor(v / 5);
  const key = (x, z) => x * 65536 + z;
  const pos = geometry.attributes.position.array;
  const idx = geometry.index.array;
  for (let i = 0; i < idx.length; i += 3) {
    const a = 3 * idx[i], b = 3 * idx[i + 1], c = 3 * idx[i + 2];
    const x0 = cell(Math.min(pos[a], pos[b], pos[c]));
    const x1 = cell(Math.max(pos[a], pos[b], pos[c]));
    const z0 = cell(Math.min(pos[a + 2], pos[b + 2], pos[c + 2]));
    const z1 = cell(Math.max(pos[a + 2], pos[b + 2], pos[c + 2]));
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        const k = key(x, z);
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(i);
      }
    }
  }
  return (x, z, deck) => {
    let height = deck;
    for (const i of cells.get(key(cell(x), cell(z))) || []) {
      const a = 3 * idx[i], b = 3 * idx[i + 1], c = 3 * idx[i + 2];
      const dx = x - pos[a], dz = z - pos[a + 2];
      const bx = pos[b] - pos[a], bz = pos[b + 2] - pos[a + 2];
      const cx = pos[c] - pos[a], cz = pos[c + 2] - pos[a + 2];
      const det = bx * cz - cx * bz;
      if (Math.abs(det) < 1e-9) continue;
      const u = (dx * cz - dz * cx) / det, v = (bx * dz - bz * dx) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const y = (1 - u - v) * pos[a + 1] + u * pos[b + 1] + v * pos[c + 1];
      if (y < deck + 1.2) height = Math.max(height, y);
    }
    return height;
  };
}
