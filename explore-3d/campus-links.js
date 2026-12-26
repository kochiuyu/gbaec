// Public outdoor connections in the CUHK survey frame. Keep the graph node
// indices so route playback and the architecture follow identical bends.
import graph from './data/cuhk-walks.json' with { type: 'json' };
import data from './data/cuhk-pedestrian.json' with { type: 'json' };
const { links } = data;

const scale = 0.55;
const mix = (a, b, t) => a + (b - a) * t;
const scene = ([e, s]) => [(e - 636) * scale, 50 + (s - 2529) * scale];
const dist = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
const namedStairs = new Set([136991777, 191766973, 191770423, 230172579, 746662490]);
// Only spans with identifiable landings. The other bridge tags include
// sidewalks on road bridges, elevated stations and building interiors.
const bridges = new Map([
  [188010215, 'Engineering Bridge'], [219389533, 'Little Bridge'],
  [230183235, 'Chan Bridge'],
  [923320397, 'Lake island'], [136995431, 'Mong Engineering'],
  [188010214, 'United College approach'], [230238510, 'University Mall'],
]);
const existing = new Set([136995433, 948693808, 170336286]);

// Preserve the exact footprint of the custom lake and engineering spans,
// even after their scene nodes have been folded into static draw batches.
export function indexLandings(group, surfaces) {
  group.updateWorldMatrix(true, true);
  group.traverse(obj => {
    if (!obj.userData.walkDeck) return;
    const { width, height, depth } = obj.geometry.parameters;
    const corners = [];
    const v = obj.position.clone();
    for (const x of [-width / 2, width / 2]) {
      for (const z of [-depth / 2, depth / 2]) {
        corners.push(...v.set(x, height / 2, z).applyMatrix4(obj.matrixWorld).toArray());
      }
    }
    surfaces.add({ attributes: { position: { array: corners } },
      index: { array: [0, 1, 2, 2, 1, 3] } }, 'bridge');
  });
}

// Rectangular cross sections. A shared mitre at each corner keeps both
// rails and the outer stair cheeks connected through a change of heading.
function frames(link, spacing, half) {
  const pts = (link.points || link.nodes.map(i => graph.nodes[i])).map(p => {
    const [x, z] = scene(p);
    return { x, z };
  }).filter((p, i, arr) => !i || dist(p, arr[i - 1]) > 0.001);
  if (pts.length < 2) return [];
  const run = [];
  const total = pts.slice(1).reduce((d, p, i) => d + dist(pts[i], p), 0);
  let length = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], len = dist(a, b);
    // Distribute surveyed counts across all legs, including split edges.
    const count = +link.step_count ? Math.max(1, Math.round((length + len) / total * link.step_count)
      - Math.round(length / total * link.step_count)) : Math.ceil(len / spacing);
    for (let j = 0; j < count; j++) {
      const t = j / count;
      run.push({ x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), d: length + len * t });
    }
    length += len;
  }
  run.push({ ...pts.at(-1), d: length });
  for (const [i, p] of run.entries()) {
    const a = run[i - 1] || p, b = run[i + 1] || p;

    const direction = (o, q) => [(q.x - o.x) / dist(o, q), (q.z - o.z) / dist(o, q)];
    const [x0, z0] = a === p ? direction(p, b) : direction(a, p);
    const [x1, z1] = b === p ? direction(a, p) : direction(p, b);
    const den = Math.max(0.85, 1 + x0 * x1 + z0 * z1);
    p.nx = -(z0 + z1) * half / den;
    p.nz = (x0 + x1) * half / den;
  }
  return run;
}

function at(p, offset, y = p.y) {
  return [p.x + p.nx * offset, y, p.z + p.nz * offset];
}
function quad(out, a, b, c, d) {
  out.push(...a, ...b, ...c, ...a, ...c, ...d);
}
function strip(out, a, b, left, right, h = 0, bottom = 0) {
  const v = [at(a, left, a.y + h), at(a, right, a.y + h), at(b, right, b.y + h), at(b, left, b.y + h)];
  quad(out, ...v);
  if (!bottom) return;
  const lo = v.map(([x, y, z]) => [x, y - bottom, z]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quad(out, v[j], v[i], lo[i], lo[j]);
  }
  quad(out, ...lo.reverse());
}
function post(out, p, side, bottom, top, radius) {
  const [x, , z] = at(p, side);
  const a = { x, y: top, z: z - radius, nx: radius, nz: 0 };
  strip(out, a, { ...a, z: z + radius }, -1, 1, 0, top - bottom);
}
function guideRail(out, a, b, side, bridge) {
  strip(out, a, b, side - .04, side + .04, .62, .055);
  if (bridge) strip(out, a, b, side - .025, side + .025, .34, .035);
}

// Bridge profiles use graded bearings and preserve vehicle headroom.
// Terrain is a 20 m grid, so intermediate elevations are approximations.
function grade(run, bridge, stair, surfaces, id) {
  const terrain = surfaces.terrain;
  const end = run.at(-1);
  // Chan Bridge meets the side of a sloping path. Keep both directions
  // of that T junction within a walkable step of the bridge.
  const lift = bridge ? (id === 230183235 ? .12 : .24) : stair ? .14 : .075;
  for (const p of run) {
    p.bed = Math.max(terrain(p.x, p.z), terrain(p.x + p.nx, p.z + p.nz),
      terrain(p.x - p.nx, p.z - p.nz));
    p.road = surfaces.height(p.x, p.z, Infinity, 'campus-roads');
    p.y = p.bed + lift;
    if (!bridge) p.y = Math.max(p.y, surfaces.height(p.x, p.z) + .045);
  }
  if (bridge) {
    // Some bridges meet a building on one side and a paved apron on
    // the other. Attach that end to the apron, not to an overhead deck.
    const portal = id === 188010214;
    const north = portal || id === 188010215 || id === 230238510;
    const landing = Math.max(run[0].y, run[0].road + .05);
    let left = landing, right = end.y;
    for (const p of run) {
      // Respect the road grade along the entire crossing, including the two
      // edges of the deck. No columns are placed in the carriageway.
      const clearance = Math.max(p.road,
        surfaces.height(p.x + p.nx, p.z + p.nz, Infinity, 'campus-roads'),
        surfaces.height(p.x - p.nx, p.z - p.nz, Infinity, 'campus-roads'));
      p.minimum = portal && p.d < 3 ? Math.max(p.y, p.road + .04) : Math.max(p.y, clearance + 3.1);
      const y = p.minimum;
      left = Math.max(left, y - p.d * .15);
      right = Math.max(right, y - (end.d - p.d) * .15);
    }
    for (const p of run) {
      const t = p.d / end.d;
      const deck = mix(left, right, t) + .18 * Math.sin(t * Math.PI);
      p.y = Math.max(p.minimum, north ? Math.min(deck, landing + p.d * .44) : deck);
    }
  }
  for (const direction of [1, -1]) {
    for (let i = direction > 0 ? 1 : run.length - 2; run[i]; i += direction) {
      const p = run[i], q = run[i - direction];
      p.y = Math.max(p.y, q.y - Math.min(.21, (stair || bridge ? .5 : .22) * dist(p, q)));
    }
  }
}

export function addConnections(THREE, group, surfaces, blocked, clearance) {
  const stairs = [], bridgesTop = [], paths = [], stone = [], metal = [], trim = [];
  const stats = { stairs: 0, steps: 0, bridges: 0, paths: 0, length: 0, features: [] };
  const vegetation = [];
  const inside = (x, z, pad) => blocked(x / scale + 636, (z - 50) / scale + 2529, pad / scale);
  function emit(link) {
    const stair = link.kind === 'steps', bridge = bridges.has(link.id);
    if (link.tunnel || existing.has(link.id) || (!stair && !bridge && link.bridge)) return;
    const half = bridge ? .79 : link.id === 191770423 ? .68 : namedStairs.has(link.id) ? .86 : stair ? .56 : .49;
    const run = frames(link, stair ? .36 : bridge ? .34 : .85, half);
    if (run.length < 2) return;
    grade(run, bridge, stair, surfaces, link.id);
    let metres = 0, count = 0, last = -10, start = true;
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1], b = run[i], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
      const has = kind => Number.isFinite(surfaces.height(x, z, Infinity, kind));
      const high = Math.max(a.y, b.y);
      // Respect the authored station concourse and its driveways, the mall
      // plaza, and the separate waterfront promenade and highway meshes.
      if (!bridge && ((x > -34 && x < 85 && z > -28 && z < 155)
        || x > 77 || z < -804 || inside(x, z, half + .04)
        || has('campus-roads') || has('university-station-plaza')
        || (!stair && (has('campus-footpaths') || has('campus-sidewalks')
          || has('chak-cheung-warm-granite') || high - Math.min(a.bed, b.bed) > .85)))) {
        start = true;
        continue;
      }
      const A = stair ? { ...a, y: high } : a;
      const B = stair ? { ...b, y: high } : b;
      strip(bridge ? bridgesTop : stair ? stairs : paths, A, B, -1, 1);
      const thickness = bridge ? .23 : Math.max(.11, high - Math.min(a.bed, b.bed) + .18);
      for (const side of [-1, 1]) {
        const p = at(A, side), q = at(B, side);
        const lowA = bridge ? A.y - thickness : Math.min(A.y - thickness, surfaces.terrain(p[0], p[2]) - .04);
        const lowB = bridge ? B.y - thickness : Math.min(B.y - thickness, surfaces.terrain(q[0], q[2]) - .04);
        quad(stone, p, q, at(B, side, lowB), at(A, side, lowA));
        if (stair || bridge) {
          guideRail(metal, a, b, side * .9, bridge);
          if (start || a.d - last >= 1.2) post(metal, a, side * .9, a.y, a.y + .62, .032);
          if (i === run.length - 1) post(metal, b, side * .9, b.y, b.y + .62, .032);
        }
      }
      if (start || a.d - last >= 1.2) last = a.d;
      if (stair) {
        const lip = a.y < b.y ? A : B;
        quad(stone, at(lip, -1), at(lip, 1), at(lip, 1, high - thickness), at(lip, -1, high - thickness));
        const t = Math.min(.22, .046 / dist(a, b));
        const near = { ...lip, x: mix(lip.x, lip === A ? B.x : A.x, t), z: mix(lip.z, lip === A ? B.z : A.z, t) };
        strip(trim, lip, near, -1, 1, .008);
        stats.steps++;
      }
      if (bridge) {
        quad(stone, at(a, -1, a.y - thickness), at(b, -1, b.y - thickness),
          at(b, 1, b.y - thickness), at(a, 1, a.y - thickness));
        if ((start || i % 19 === 0 || i === run.length - 1) && a.y - a.bed > .5
          && !inside(a.x, a.z, .25) && !clearance(a.x / scale + 636, (a.z - 50) / scale + 2529, 1.2)) {
          post(stone, a, 0, surfaces.terrain(a.x, a.z) - .18, a.y - .18, .18);
        }
      }
      const survey = ([x, , z]) => [x / scale + 636, (z - 50) / scale + 2529];
      vegetation.push([at(A, -1), at(A, 1), at(B, 1), at(B, -1)].map(survey));
      start = false;
      count++;
      metres += dist(a, b) / scale;
    }
    if (count) {
      stats[bridge ? 'bridges' : stair ? 'stairs' : 'paths']++;
      stats.length += metres;
      stats.features.push([link.id, count, Math.round(metres)]);
    }
  }
  for (const link of links) emit(link);
  for (const [array, name, color, kind] of [
    [stairs, 'stone-treads', 0xd9c6a7, 'steps'], [bridgesTop, 'bridge-pavement', 0xe8d7b8, 'bridge'],
    [paths, 'pedestrian-links', 0xd3c7b5, 'path'], [stone, 'retaining-stone', 0x998c79],
    [metal, 'handrails', 0x415d60], [trim, 'step-edges', 0xf9e4b3],
  ]) {
    if (!array.length) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(array, 3));
    geo.computeVertexNormals();
    if (kind) surfaces.add(geo, kind);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      color, roughness: .86, side: THREE.DoubleSide,
    }));
    mesh.name = 'campus-' + name;
    mesh.receiveShadow = true;
    mesh.castShadow = array === metal || array === stone;
    group.add(mesh);
  }
  stats.length = Math.round(stats.length);
  group.userData.connections = stats;
  return vegetation;
}

// Use graph adjacency to distinguish a bridge trip from a road crossing
// at the same plan coordinates. Building legs retain graph node references.
export function journeySurface(surfaces) {
  const elevated = new Map();
  const portals = new Map();
  const covered = new Map();
  const street = (x, z) => surfaces.height(x, z, Infinity, null, 'bridge');
  for (const link of links) {
    if (!link.bridge || !link.nodes) continue;
    for (let i = 1; i < link.nodes.length; i++) {
      const a = graph.nodes[link.nodes[i - 1]], b = graph.nodes[link.nodes[i]];
      for (const [from, to] of [[a, b], [b, a]]) {
        if (!elevated.has(from)) elevated.set(from, new Set());
        elevated.get(from).add(to);
        // Sample just inside the slab. A Float32 corner rounded toward
        // the span can otherwise put the exact graph endpoint on the road.
        if (bridges.has(link.id) || link.id === 136995433) {
          const [x, z] = scene(from), [u, v] = scene(to);
          const t = Math.min(.5, .02 / Math.hypot(u - x, v - z));
          const deck = surfaces.height(mix(x, u, t), mix(z, v, t), Infinity, 'bridge');
          if (Number.isFinite(deck)) portals.set(from, deck);
        }
      }
    }
  }
  // The Engineering and United College bridges end at upper floors.
  // Approximate the continuation through the building between known
  // landings instead of dropping onto the terrain at the facade.
  // Fit the main Mong corridor (1492178658) before the branch (1492178659)
  // so both use the same height at the junction.
  const levels = new Map(portals);
  for (const id of [1548082087, 1492178658, 1492178659, 1492178660]) {
    const points = links.find(link => link.id === id).nodes.map(i => graph.nodes[i]);
    const distance = [0];
    for (let i = 1; i < points.length; i++) {
      const [x, z] = scene(points[i - 1]), [u, v] = scene(points[i]);
      distance.push(distance[i - 1] + Math.hypot(u - x, v - z));
    }
    const level = p => levels.get(p) ?? street(...scene(p));
    const start = level(points[0]), end = level(points.at(-1));
    for (const [i, p] of points.entries()) {
      const h = mix(start, end, distance[i] / distance.at(-1));
      levels.set(p, Math.max(h, level(p)));
    }
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], [x, z] = scene(a), [u, v] = scene(b);
      const length = Math.hypot(u - x, v - z);
      const grade = (e, s) => mix(levels.get(a), levels.get(b), Math.hypot(e - x, s - z) / length);
      for (const [from, to] of [[a, b], [b, a]]) {
        if (!covered.has(from)) covered.set(from, new Map());
        covered.get(from).set(to, grade);
      }
    }
  }
  return (x, z, from, to) => {
    const grade = covered.get(from)?.get(to);
    if (grade) return Math.max(street(x, z), grade(x, z));
    if (!elevated.get(from)?.has(to)) return street(x, z);
    for (const p of [from, to]) {
      if (!portals.has(p)) continue;
      const [u, v] = scene(p);
      if (Math.hypot(u - x, v - z) < .001) return portals.get(p);
    }
    return surfaces.height(x, z);
  };
}
