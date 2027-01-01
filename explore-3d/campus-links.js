import { yingStair, rampSteps, roadSection, crescent } from './landmarks/ying-site.js';
import { teachingLinks } from './landmarks/teaching-walk.js';
import { lakeStairs as gardenPaths } from './landmarks/lake-steps.js';
import { lakeWalks as gardenLinks } from './landmarks/lake-bridges.js';
// Public outdoor connections in the CUHK survey frame. Keep the graph node
// indices so route playback and the architecture follow identical bends.
import { MMW_NORTH, mongNorthPoint, MMW_STAIR, MMW_RAMP, mongStairPoint } from './landmarks/mong-hillside.js';
import { SERVICE_GATE, villageApron } from './landmarks/village-cut.js';
import { addClinicSteps } from './landmarks/clinic-steps.js';
import { addEngineeringWalk } from './landmarks/engineering-walk.js';
import { addPondWalk, fitPondSteps } from './landmarks/pond-walk.js';
import { fitLittleBridge, addStreamDetails } from './landmarks/chung-chi-stream.js';
import { addMuseumWalk, museumPaving } from './landmarks/museum-walk.js';
import { addLibraryCourt, libraryPaving } from './landmarks/library-court.js';
import { addUnitedLanding } from './landmarks/united-landing.js';
import { finishSteps } from './progressive.js';
import { ENGINEERING_LANDING, LEE_EAST_MPD, LADY_SHAW_RF } from './bridge-levels.js';
import graph from './data/cuhk-walks.json' with { type: 'json' };
import data from './data/cuhk-pedestrian.json' with { type: 'json' };
const { links } = data;

const scale = 0.55;
const mix = (a, b, t) => a + (b - a) * t;
const scene = ([e, s]) => [(e - 636) * scale, 50 + (s - 2529) * scale];
const dist = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
const unitedFlight = 136991777, unitedCrest = 230085262;
const unitedHalf = .71 * scale; // 1.30 m rail centres with a narrow concrete margin.
const namedStairs = new Set([191766973, 191770423, 230172579, 746662490]);
// Only spans with identifiable landings. The other bridge tags include
// sidewalks on road bridges, elevated stations and building interiors.
const bridges = new Map([
  [1426728929, 'Yasumoto west approach'],
  [188010215, 'Engineering Bridge'], [219389533, 'Little Bridge'],
  [230183235, 'Chan Bridge'],
  [923320397, 'Lake island'], [136995431, 'Mong Engineering'],
  [188010214, 'United College approach'], [230238510, 'University Mall'],
]);
// These spans meet a pavement, a building, or another deck. Their ends
// need a shared level, including the turn above the Lee Woo Sing stairs.
const collegeSpans = new Set([
  1564302982, 230172775, 1116933332, 230129219, 230129224,
  201907978, 1349568931,
]);
// At-grade links beside Station Road, Pond Crescent, the InnoPort
// drive and the Chung Chi and Clinic Road junctions. The terrain grid
// can be several metres below the paved edge on the downhill side.
const roadside = new Set([
  923320410, 230397274, 201856374, 697781252, 1442185700,
]);
// Surveyed at-grade walks that meet a cut or a raised road. Include
// the adjoining flights and side paths so a high kerb at a fork can
// taper along all its branches. Keep bridges and tunnels independent.
// At-grade pedestrian routes along Science Park Road, through the
// courtyards and between the Ma Liu Shui service lanes and waterfront.
// Keep the low walks separate where the Chak Cheung flyover passes overhead.
const lakeWalks = new Set([174307338, 1327028921, 704299303, 1571021427, 174307340, 1571021428, 174307345]);
const waterfront = new Set([
  ...lakeWalks,
  1539452193, 135736412, 135737755, 204545717, 204545725, 204545726, 246067100,
  246067103, 255891646, 255891654, 255891715, 255891737, 255891744,
  255891755, 393231690, 514911182, 740448714, 740448715, 740448719,
  740448720, 740448734, 740448737, 744824700, 874485580, 874735348,
  874735349, 908022483, 935023454, 936110779, 936110780, 936110782,
  936110783, 936110785, 988196643, 1076344824, 1092705532, 1092705534,
  1255479554, 1255479555, 1280810965, 1280810966, 1280810967, 1280810969,
  1326082640, 1326087010, 1326178878, 1326178882, 1345790054, 1346001883,
  1346001884, 1346014665, 1346014677, 1370428891, 1427327581, 1427327583,
  1427327585, 1507387543, 1537997636, 1539035261, 1539035262, 1539087699,
  1571021422, 1571021424, 1280810964, 246067101, 255891655, 744824701,
  1255479557, 558847078, 204545718, 255891626, 744824699, 744824703,
  1255479562, 204545719, 255891713, 1430432433, 1255479553,
  558847070, 558847075, 255891651, 962844370, 1430432431,
  204545722, 204545728, 558847076, 255891648, 1430432430, 1430432432, 255891650,
]);
// Covered stretches with fitted paths on both sides.
const underpasses = new Set([523681723, 204545722, 204545728, 558847076, 255891650]);
// East of Tolo the pavement branches down the stairs to the ferry
// stop. The lower path passes under both the ramp and this deck.
const chakSpans = new Set([558847072, 558847073, 1531267330, 962844371, 255891649]);
const chakLandings = new Map([
  [2174, 4.68], [1745, 4.68], [2180, 2.92], [2181, 1.95],
  [3237, 1.61], [1749, .91], [1746, .64],
]);
const hillside = new Set([
  ...chakSpans,
  // Yasumoto forecourt, both stair runs to Wu Ho Man Yuen and the
  // west bridge landings. Each intermediate landing is a shared node.
  201907975, 201907979, 201907980, 201907987, 201907988, 201907990,
  213437744, 213437748, 213507293, 213508481, 923320417, 923320418,
  923320419, 923320420, 923320421, 1426636966, 1426636967, 1426636968,
  1426636969, 1426636970, 1426636971, 1426636972, 1426636973, 1426636974,
  1426636975, 1426636976, 1426636977, 1426636978, 1426636979, 1426636980,
  1426636982, 1426636983, 1426728928, 1426728932,
  ...waterfront, ...links.filter(link => link.verge).map(link => link.id),
  // Chung Chi Chapel, concert hall steps and the library approaches.
  1379216536, 230397275, 230397276, 1442185678, 1442185679, 1442185682, 1442185683, 1561388755,
  923320411, 923320412, 923320413, 923320415, 1568123092, 746662484, 746662480,
  // Hang Seng Hall west wing and the Central Avenue pavement
  1328111904, 213510395, 523681723, 523681724, 1564297938, 1442185687,
  // Lee Woo Sing, Shaw and United College
  696387724, 696387722, 545778816, 230286882,
  unitedCrest, unitedFlight, 746662482, 136993548, 192060067,
  // New Asia and the paths beside International House
  230177369, 1442185688, 1442185689, 1442185690, 1442185691, 1442185692, 191767357,
  // Stair gap between Hui Yeung Shing and Wong Foo Yuan
  696387734,
  // University Mall and the approaches to Sir Run Run Shaw Hall
  955764567, 955764568, 955764571, 955764572, 1072300295, 1072300297,
  217711327, 217711329, 230238509, 230238514, 1442185681, 218318692, 1072300308,
  // Clinic Road and Pond Crescent
  445173967, 445173968, 135312909, 219393507, 1204917331, 1442185693, 1442185694, 1442185695, 213508865,
  923320405, 923320406, 923320414, 1018457593,
  // Northern hillside crossings and west-side pavements
  'north-car-park', 721592475, 721592476, 721592477, 721592481, 721592483, 721592486,
  721592488, 721592498, 721592500, 1058569037, 1058569040, 1058569041, 1454719617,
  // Tai Po Road, the staff quarters and the western paths
  1314644861, 1314644862, 1314644863, 1314644864, 1314644865, 1314644866,
  58702475, 1310799186, 1310799196,
]);
// Only the eastern end descends. The Administration Building
// approaches cross the level garden terrace.
const mallFlights = new Set([1072300308]);
// Survey metres. The road renderer uses the same paths to drop the
// outer wall caps and lips before we sample those surfaces for walking.
export function hillsideWalks() {
  const hostel = [[776,1438,1439], [774,4368,4367]].map(run => run.map(i => graph.nodes[i]));
  return links.filter(link => hillside.has(link.id) && !link.bridge && !link.tunnel)
    .map(link => link.nodes.map(i => graph.nodes[i])).concat(hostel);
}
const leeFlight = 696387725;
// The short approaches to the arched and crooked bridges meet the end
// slabs above the shoreline. Each pair is ordered from bank to deck.
const lakeStairs = new Map([[170336283, [798, 799]], [948693807, [1985, 3187]],
  [948693809, [2030, 808]], [170336287, [812, 811]]]);
const mallNorth = 1424900703;
const existing = new Set([136995433, 948693808, 170336286]);

// Preserve the exact footprint of the custom lake and engineering spans,
// even after their scene nodes have been folded into static draw batches.
export function indexLandings(group, surfaces) {
  group.updateWorldMatrix(true, true);
  group.traverse(obj => {
    if (!obj.userData.walkDeck) return;
    // Graded aprons use planes or custom triangles. Preserve their heights
    // instead of inferring a level top from the dimensions of a box.
    if (obj.geometry.type==='PlaneGeometry' || obj.geometry.type==='BufferGeometry') {
      const world=obj.geometry.clone().applyMatrix4(obj.matrixWorld);
      surfaces.add(world,obj.userData.walkDeck);
      if (obj.userData.recessed) surfaces.add(world,'passage');
      return;
    }
    const { width, height, depth } = obj.geometry.parameters;
    const corners = [];
    const v = obj.position.clone();
    for (const x of [-width / 2, width / 2]) {
      for (const z of [-depth / 2, depth / 2]) {
        corners.push(...v.set(x, height / 2, z).applyMatrix4(obj.matrixWorld).toArray());
      }
    }
    const face = { attributes: { position: { array: corners } }, index: { array: [0, 1, 2, 2, 1, 3] } };
    // Exposed steps recessed into a building's plan are visible from
    // above and have to clear the coarse footprint at street level.
    if (obj.userData.recessed) surfaces.add(face, 'passage');
    surfaces.add(face, obj.userData.walkDeck === true ? 'bridge' : obj.userData.walkDeck);
  });
}

// Rectangular cross sections. A shared mitre at each corner keeps both
// rails and the outer stair cheeks connected through a change of heading.
function frames(link, spacing, half, fitted) {
  const pts = (link.points || link.nodes.map(i => graph.nodes[i])).map(p => {
    const [x, z] = scene(p);
    return { x, z };
  }).filter((p, i, arr) => !i || dist(p, arr[i - 1]) > 0.001);
  if (pts.length < 2) return [];
  const run = [], corners = [];
  const total = pts.slice(1).reduce((d, p, i) => d + dist(pts[i], p), 0);
  let length = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], len = dist(a, b);
    // Distribute surveyed counts across all legs, including split edges.
    const count = +link.step_count ? Math.max(1, Math.round((length + len) / total * link.step_count)
      - Math.round(length / total * link.step_count)) : Math.ceil(len / spacing);
    corners.push(run.length);
    for (let j = 0; j < count; j++) {
      const t = j / count;
      run.push({ x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), d: length + len * t });
    }
    length += len;
  }
  corners.push(run.length);
  run.push({ ...pts.at(-1), d: length });
  // Use the same mitre on the two ways at each join. Even a small
  // angle at node 756 leaves a crack between the bridge and stairs.
  const tip = node => {
    const [x, z] = scene(graph.nodes[node]);
    return { x, z };
  };
  for (const [i, p] of run.entries()) {
    const a = run[i - 1] || (link.id === 1442185689 ? tip(3829) : link.id === 1349568930 ? tip(755) : p);
    const b = run[i + 1] || (link.id === 1442185687 ? tip(458) : link.id === 136995431 ? tip(1247) : p);

    const direction = (o, q) => [(q.x - o.x) / dist(o, q), (q.z - o.z) / dist(o, q)];
    const [x0, z0] = a === p ? direction(p, b) : direction(a, p);
    const [x1, z1] = b === p ? direction(a, p) : direction(p, b);
    const den = Math.max(0.85, 1 + x0 * x1 + z0 * z1);
    p.nx = -(z0 + z1) * half / den;
    p.nz = (x0 + x1) * half / den;
  }
  if (link.nodes && corners.length === link.nodes.length) {
    corners.forEach((i, j) => { run[i].node = link.nodes[j]; });
  }
  // A mitre can extend farther than a single tread on a tight turn.
  // Subdivide the two edges of each flight between its corner frames.
  if (fitted) {
    for (let i = 1; i < corners.length; i++) {
      const a = corners[i - 1], b = corners[i];
      for (let j = a + 1; j < b; j++) {
        const t = (j - a) / (b - a);
        run[j].nx = mix(run[a].nx, run[b].nx, t);
        run[j].nz = mix(run[a].nz, run[b].nz, t);
      }
    }
  }
  return run;
}

function at(p, offset, y = p.y) {
  const t = offset * ((offset < 0 ? p.left : p.right) ?? 1);
  return [p.x + p.nx * t, y, p.z + p.nz * t];
}
function quad(out, a, b, c, d) {
  // Avoid allocating a spread argument list for every face of every rail.
  out.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2],
    a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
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

// Look just inside the first slab. The graph node can sit on the bank.
// Without a custom lake model, leave the original bank paths at grade.
function lakeLanding(nodes, surfaces) {
  if (!nodes) return;
  const to = nodes[1];
  const span = links.find(l => existing.has(l.id) && l.nodes.includes(to));
  const next = span.nodes[0] === to ? span.nodes[1] : span.nodes.at(-2);
  const [u, v] = scene(graph.nodes[to]), [x, z] = scene(graph.nodes[next]);
  const t = .32 / Math.hypot(x - u, z - v);
  const landing = { x: mix(u, x, t), z: mix(v, z, t) };
  landing.y = surfaces.height(landing.x, landing.z, Infinity, 'bridge');
  return Number.isFinite(landing.y) ? landing : null;
}

function gradeLakeSteps(run, surfaces, landing) {
  const end = run.at(-1);
  const startY = surfaces.height(run[0].x, run[0].z, Infinity, null, 'bridge');
  for (const p of run) {
    p.bed = surfaces.terrain(p.x, p.z);
    p.y = Math.max(p.bed + .04, mix(startY, landing.y, p.d / end.d));
  }
  // Extend the last tread across any gap between the pin and the slab.
  run.push({ ...end, ...landing, d: end.d + .32 });
}

// Bridge profiles use graded bearings and preserve vehicle headroom.
// Terrain is a 20 m grid, so intermediate elevations are approximations.
function grade(run, bridge, stair, surfaces, id, endLanding = -Infinity, startLanding = -Infinity) {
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
    if (!bridge) p.y = Math.max(p.y, surfaces.height(p.x, p.z, Infinity, null, 'bridge') + .045);
  }
  if (id === 475648093) end.y = Math.max(end.y, endLanding);
  if (roadside.has(id)) {
    for (const p of run) {
      // Catch narrow kerbs even where the centre falls just off the
      // terrace. Keep the outer edge clear of the running lane.
      for (const side of [-1, 1]) {
        const x = p.x + p.nx * side, z = p.z + p.nz * side;
        p.y = Math.max(p.y, surfaces.height(x, z, Infinity, null, 'bridge') + .025);
      }
      if (Number.isFinite(p.road)) p.y = p.road + .025;
      else trimAtRoad(p, q => Number.isFinite(surfaces.height(q.x, q.z, Infinity, 'campus-roads')));
    }
    // The stadium footway closes on itself at Station Road.
    const start = run[0];
    if (dist(start, end) < .001) start.y = end.y = Math.max(start.y, end.y);
  }
  if (bridge) {
    // Some bridges meet a building on one side and a paved apron on
    // the other. Attach that end to the apron, not to an overhead deck.
    const portal = id === 188010214;
    const ladyShaw = id === 230238510;
    // Engineering Bridge continues level into the Lady Shaw landing.
    const north = portal || ladyShaw;
    const landing = Math.max(startLanding, run[0].y, run[0].road + .05);
    // LandsD 290045929 reaches the Lee Shau Kee bridge entrance at
    // 125.4 mPD. Do not let the ground at the base of the tower pull
    // the upper passage down when grading Central Avenue below it.
    let left = landing, right = portal ? (125.4 - 12) * scale
      : ladyShaw ? LADY_SHAW_RF : Math.max(end.y, endLanding);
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
      // Carry the level north pavement through the start of the span.
      const t = portal ? Math.max(0, (p.d - 3.3) / (end.d - 3.3)) : p.d / end.d;
      const deck = id === 188010215 ? ENGINEERING_LANDING : mix(left, right, t) + .18 * Math.sin(t * Math.PI);
      // Keep the north joint flush with University Mall. The clearance
      // envelope above the parking road must not lift the path endpoint.
      // Lady Shaw still meets R/F at the far end of the span.
      p.y = Math.max(p.minimum, north ? Math.min(deck, landing + p.d * .44) : deck);
      if (ladyShaw && p === end) p.y = LADY_SHAW_RF;
    }
  }
  for (const direction of [1, -1]) {
    for (let i = direction > 0 ? 1 : run.length - 2; run[i]; i += direction) {
      const p = run[i], q = run[i - direction];
      if (roadside.has(id) && Number.isFinite(p.road)) continue;
      p.y = Math.max(p.y, q.y - Math.min(.21, (id === mallNorth ? .65 : stair || bridge ? .5 : .22) * dist(p, q)));
    }
  }
}

function trimAtRoad(p, atRoad) {
  for (const side of [-1, 1]) {
    const hits = t => atRoad({ x: p.x + side * t * p.nx, z: p.z + side * t * p.nz });
    if (!hits(1)) continue;
    let lo = 0, hi = 1;
    for (let j = 0; j < 9; j++) {
      const mid = (lo + hi) / 2;
      if (hits(mid)) hi = mid;
      else lo = mid;
    }
    p[side < 0 ? 'left' : 'right'] = Math.max(.025, lo - .015);
  }
}

// Measure each edge against the same unmodified road and terrace meshes.
// Sharing levels by graph node avoids joining a walkway to a road below it
// simply because their projections cross.
function hillsideProfiles(surfaces, podiumY) {
  const profiles = new Map(), junctions = new Map();
  const road = (x, z) => surfaces.height(x, z, Infinity, 'campus-roads');
  const onRoad = q => Number.isFinite(road(q.x, q.z));
  const floor = (x, z) => surfaces.height(x, z, Infinity, null, 'bridge');
  for (const link of links) {
    if (!hillside.has(link.id)) continue;
    const flight = link.kind === 'steps' || link.id === 962844371;
    const span = chakSpans.has(link.id);
    // The Library Boulevard corridor has a fitted threshold of its own.
    const way = link.id === 218318692 ? { ...link, nodes: link.nodes.slice(1) } : link;
    const steps = flight || mallFlights.has(link.id);
    // The lower road and the existing upper landing differ by nearly
    // 27 m. Keep the steeper climb on the long flight, with shorter
    // treads, so it does not lift the short return off Clinic Road.
    const clinicStair = link.id === 191767357 || link.id === 1442185690;
    const spacing = clinicStair ? .141 : steps ? .17 : waterfront.has(link.id) ? .42 : .26;
    const half = link.id === unitedFlight ? unitedHalf : namedStairs.has(link.id) ? .86 : flight ? .56 : .49;
    const run = frames(way, spacing, half, true);
    // Finish the steep Tsang Shiu Tim spur before the west pavement.
    // Carrying its slope limit through the turn lifts the through walk.
    const slope = clinicStair ? .64 : link.id === 746662482 ? .44 : span ? (flight ? .56 : .13)
      : mallFlights.has(link.id) ? .57 : (steps || link.id === 1310799186) ? .5 : .28;
    profiles.set(link.id, { run, slope });
    for (const p of run) {
      p.bed = surfaces.terrain(p.x, p.z);
      p.road = span ? -Infinity : road(p.x, p.z);
      if (Number.isFinite(p.road)) {
        p.y = p.road + .018;
      } else {
        if (!span) trimAtRoad(p, onRoad);
        const [a,,b] = at(p, -1), [c,,d] = at(p, 1);
        p.y = Math.max(p.bed + .075, floor(p.x, p.z) + .035,
          floor(a, b) + .025, floor(c, d) + .025);
      }
      // Carry the ground-floor apron across the Central Avenue path.
      if (link.id === 1442185687 && !Number.isFinite(p.road)) {
        const e = 636 + p.x / scale, s = 2529 + (p.z - 50) / scale;
        if (e > 480) p.y = Math.max(p.y, scale * (94.08 - 12 - .1 * (s - 1717)
          - .15 * Math.max(0, 484 - e, e - 488.5)));
      }
      // The first flight opens onto the same level walk. Taper the
      // landing along both arms to avoid a lip across the through path.
      if (link.id === unitedCrest && !Number.isFinite(p.road)) {
        const d = p.d / scale;
        const outside = Math.max(0, 5.3 - d, d - 10);
        p.y = Math.max(p.y, (138.2 - .07 * outside - 12) * scale);
      }
      // The shoreline terrain includes the seabed. Keep the walk on
      // the reclaimed bank, just below the paved promenade and cycleway.
      if (!Number.isFinite(p.road) && (waterfront.has(link.id) || link.verge) && p.x > 92)
        p.y = Math.max(p.y, .36);
      // Carry the East Avenue crossing above Central Lake and meet the bank paths.
      if (lakeWalks.has(link.id) && !Number.isFinite(p.road)) {
        const [x, z] = scene([722, 956]);
        // The planks reach .465 above the podium. Taper beyond the crossing.
        const bank = Math.max(0, Math.hypot(p.x - x, p.z - z) - 66 * scale);
        p.y = Math.max(p.y, podiumY + .48 - bank * .14);
      }
      // Keep the through route level across the foot of the porch
      // stairs. Match the existing engineering lobby span at node 579.
      // The covered walk continues across the cut to Wu Ho Man Yuen.
      // Meet the west bridge on the hostel level above the lower plaza.
      if (link.id===1426636969 || link.id===1426728932 || p.node===3736) {
        p.y=Math.max(p.y,(25.47-12)*scale);
      }
      if (link.id===213507293) {
        const t=p.d/run.at(-1).d;
        p.y=Math.max(p.y,(12.93+2.79*t-12)*scale);
      }
      if (p.node === 579) p.y = Math.max(p.y, 27.4);
      if (p.node === 98) p.y = Math.max(p.y, 18.76);
      if (p.node === 4104) p.y = Math.max(p.y, 27.84);
      // Estimated from the adjacent flyover decks and the shared
      // landing above the underpass. Keep the half-flight at the fork.
      if (link.id === 558847072) {
        const t = p.d / run.at(-1).d;
        p.y = Math.max(p.y, Math.min(6.5, 4.35 + t * 4.4, 4.9 + (1-t) * 4.4));
      }
      if (chakLandings.has(p.node)) p.y = Math.max(p.y, chakLandings.get(p.node));
      if (p.node != null) {
        if (!junctions.has(p.node)) junctions.set(p.node, []);
        junctions.get(p.node).push(p);
      }
    }
  }

  // Square the slanting chapel path off against the straight kerb.
  // Otherwise its western corner stops short of the road surface.
  const chapel = profiles.get(1442185679).run;
  const kerb = chapel.findIndex(p => Number.isFinite(p.road));
  if (kerb > 0) {
    const a = chapel[kerb - 1], b = chapel[kerb];
    a.nx = -1.08 * scale;
    a.nz = -.2 * scale;
    a.left = 1;
    b.nx = -1.27 * scale;
    b.nz = 0;
  }
  // Share the mitre at the other end. Ease the two strips into the
  // diagonal across the turn so the inside edges cannot fold back.
  const east = profiles.get(1442185678).run;
  for (const [run, tip] of [[east, east.at(-1)], [chapel, chapel[0]]]) {
    for (const p of run) {
      const t = Math.min(1, Math.abs(p.d - tip.d) / (3 * scale));
      p.nx = mix(-.92 * scale, p.nx, t);
      p.nz = mix(.75 * scale, p.nz, t);
    }
  }

  // Share the cross section as well as the level at the angled foot
  // of the pond stair. Otherwise the outside of the turn has a gap.
  const foot = profiles.get(230397276).run.at(-1);
  const path = profiles.get(230397275).run[0];
  const nx = (foot.nx + path.nx) / 2, nz = (foot.nz + path.nz) / 2;
  foot.nx = path.nx = nx;
  foot.nz = path.nz = nz;

  // Interpolate between the landings on the bridge and stair flights.
  // The bare terrain below dips into the harbour between the ramps.
  for (const id of chakSpans) {
    const { run } = profiles.get(id);
    const anchors = run.filter(p => p.node != null && chakLandings.has(p.node));
    for (let i = 1; i < anchors.length; i++) {
      const a = anchors[i-1], b = anchors[i];
      for (const p of run) {
        if (p.d < a.d || p.d > b.d) continue;
        p.y = Math.max(p.y, mix(a.y, b.y, (p.d - a.d) / (b.d - a.d)));
      }
    }
  }
  // Level the diagonal through-path across the full width of the Daisy
  // Li landing. The grade pass below eases both approaches into it.
  const daisy = profiles.get(230177369).run;
  const hall = daisy.find(p => p.node === 4064);
  for (const p of daisy) {
    if (Math.abs(p.d - hall.d) < 1.1) p.y = Math.max(p.y, hall.y);
  }
  // Carry a high landing back down the adjoining path. Stop at the
  // carriageway itself, where the asphalt fixes the crossing level.
  for (let pass = 0; pass < profiles.size; pass++) {
    for (const { run, slope } of profiles.values()) {
      for (const dir of [1, -1]) {
        for (let i = dir === 1 ? 1 : run.length - 2; run[i]; i += dir) {
          const p = run[i], q = run[i - dir];
          if (!Number.isFinite(p.road)) p.y = Math.max(p.y, q.y - slope * Math.abs(q.d - p.d));
        }
      }
    }
    let changed = false;
    for (const joint of junctions.values()) {
      if (joint.length < 2) continue;
      const y = Math.max(...joint.map(p => p.y));
      for (const p of joint) {
        if (p.y >= y - .0001) continue;
        p.y = y;
        changed = true;
      }
    }
    if (!changed) break;
  }
  // Add a slight overlap at the exposed ends of separate runs to
  // cover the seam left by Float32 rounding of their different normals.
  for (const { run } of profiles.values()) {
    for (const [p, q] of [[run[0], run[1]], [run.at(-1), run.at(-2)]]) {
      if (Number.isFinite(p.road)) continue;
      const amount = .014 / dist(p, q);
      p.x += (p.x - q.x) * amount;
      p.z += (p.z - q.z) * amount;
    }
  }
  // Share the finished level with paths to individual doors.
  const levelAt = node => junctions.get(node)?.[0].y;
  return { profiles, levelAt };
}

// LandsD 150007428 and the UC Down photo show a pale three-bar guard.
// Keep it separate from the much narrower rails on the stair.
function unitedGuard(pale, run, barriers, dark) {
  const stair = !!dark;
  const [west] = scene([70, 0]), [east] = scene([150, 0]);
  const points = stair ? run.slice(1) : run.filter(p => p.x >= west && p.x <= east);
  if (points.length < 2) return;
  // Measurements across the two exposed turns put the centres about
  // 1.30 m apart. Sections and heights in the shade are estimated.
  const offset = stair ? .65 * scale / unitedHalf : .93;
  const radius = stair ? .025 * scale / unitedHalf : .03;
  const corners = points.flatMap((p, i) => p.node != null || p.post || !i || i === points.length - 1 ? [i] : []);
  const lastTurn = stair ? points.findIndex(p => p.node === 726) : -1;
  for (const side of stair ? [-offset,offset] : [offset]) {
    const lo = side - radius, hi = side + radius;
    // Finish the outside of the last turn. The inside opens directly
    // onto the pavement, giving walkers the full width of the landing.
    const end = stair && side < 0 ? corners.findIndex(i => points[i].node === 728) : corners.length;
    const anchor = i => {
      const p = points[i], prev = points[i-1];
      // Treads are level at their uphill end's height all the way to
      // the nosing. Refer the rail to that edge, not the next step down.
      const nose = stair && prev && !prev.landing;
      const y = nose ? prev.y - .09 * scale : p.y;
      const [x,,z] = at(p, side);
      return { ...p, x, z, y, base: p.y };
    };
    let a = anchor(0), lastPost = a;
    const support = (out,p,r) => post(out,p,0,p.base,p.y+(stair ? 1.05 : 1.10)*scale,r*scale);
    support(pale,a,.032);
    for (let i=1; i<end; i++) {
      const j = corners[i-1], k = corners[i], b = anchor(k);
      const bars = lastTurn >= 0 && j >= lastTurn;
      const out = bars ? dark : pale;
      const heights = !stair ? [.35,.71,1.10] : bars ? [.13,1.05] : [.55,1.05];
      // The centred anchors retain the mitre normals, so both the
      // rail and its collision strip turn at exactly the same place.
      for (const h of heights) strip(out,a,b,-radius,radius,h*scale,(h < .2 ? .026 : .05)*scale);
      barriers.push([at(points[j],lo),at(points[k],lo),at(points[k],hi),at(points[j],hi)]
        .map(([x,,z])=>[x/scale+636,(z-50)/scale+2529]));

      // Space posts on each edge independently. Otherwise three posts
      // can overlap on the inside and leave a wide gap on the outside.
      const length = dist(a,b)/scale;
      const spans = Math.max(1,Math.ceil(length / (stair ? 1.8 : 2.4)));
      const divisions = bars ? spans * Math.ceil(length / spans / .15) : spans;
      for (let n=1; n<divisions; n++) {
        const t = n/divisions;
        const p = { nx:0, nz:0, x:mix(a.x,b.x,t), z:mix(a.z,b.z,t), y:mix(a.y,b.y,t),
          base:mix(a.base,b.base,t) };
        support(out,p, n % (divisions/spans) === 0 ? .029 : .011);
      }
      if (dist(lastPost,b) > .16*scale) {
        support(out,b,.032);
        lastPost = b;
      }
      a = b;
    }
  }
}

// The 2010 and 2020 CEDD profiles locate the level stretches under
// trees. The upper and middle counts are fits to those drops. See
// data/campus-detail.md for the photo counts on the exposed flights.
function unitedSteps(run, surfaces) {
  const corners = run.filter(p => p.node != null);
  const foot = corners[15];
  const sidewalk = surfaces.height(foot.x, foot.z, Infinity, 'campus-sidewalks');
  const levels = [138.2, 135.88, 134.12, 132.04, 129.64, 125.8, 124.8, 124.28,
    122, 122, 117.2, 116, 114.56, 113.28, 110.88, 105.84].map(h => (h - 12) * scale);
  levels[0] = Math.max(levels[0], corners[0].y);
  const street = Number.isFinite(sidewalk) ? sidewalk + .012 : levels[15];
  levels[15] = street + .32*scale;
  const result = [{ ...corners[0], y: levels[0], landing: true }];
  // Half-lengths of the mitred landings in metres along the centreline.
  const landings = [4.85, .91, .85, 1.05, 1.1, 1.1, 1.1, 1.1,
    1.1, 1.1, 1.1, 1.15, .43, .73, 1, 1];
  for (let i = 1; i < levels.length; i++) {
    const a = corners[i-1], b = corners[i];
    const length = dist(a,b) / scale;
    const from = levels[i-1], to = levels[i];
    if (i === 6 || i === 7 || i === 9) {
      for (const p of run.slice(run.indexOf(a)+1, run.indexOf(b)+1)) {
        result.push({ ...p, y: mix(from,to,(p.d-a.d)/(length*scale)), landing:true });
      }
      continue;
    }
    const first = landings[i-1], last = length - landings[i];
    function sample(d, y, landing, post) {
      const x = mix(a.x,b.x,d/length), z = mix(a.z,b.z,d/length);
      result.push({ x,z,d:a.d+d*scale,y,
        nx:(a.z-b.z)*unitedHalf/(length*scale), nz:(b.x-a.x)*unitedHalf/(length*scale),
        bed:surfaces.terrain(x,z), landing, post });
    }
    function flight(start, end, top, bottom, count, rest=0) {
      const mid = Math.floor(count/2);
      for (let j=0; j<=count; j++) {
        const d = mix(start,end-rest,j/count) + (j>mid ? rest : 0);
        const y = mix(top,bottom,j/count);
        const landing = j===count || (rest>0 && j===mid);
        sample(d,y,landing, j<=1 || landing || (rest>0 && j===mid+1));
        if (rest && j===mid) sample(d+rest,y,false,true);
      }
    }
    if (i === 1) {
      // Set the first guard posts back from the level, paved fork.
      sample(3.4,from,true,true);
      flight(first,last,from,to,14);
    } else if (i === 4) {
      // The last three metres are nearly level before the south turn.
      flight(first,7.35,from,to,15);
    } else if (i === 8) {
      // Graded walk between two short descents. Keep the second close
      // to the bend rather than stretching its treads down the path.
      const high = (123.48-12)*scale, low = (122.64-12)*scale;
      flight(3.1,4.6,from,high,5);
      flight(17.7,18.9,low,to,4);
    } else if (i === 11) {
      flight(8.6,10.4,(116.96-12)*scale,to,6);
    } else if (i === 13) {
      // Eight visible nosings, seven full goings. The first tread
      // shares the level top of the turn, leaving both mitres clear.
      result.at(-1).landing = false;
      for (let j=1; j<=8; j++)
        sample(mix(first,last,(j-1)/7),mix(from,to,j/8),j===8,j===1 || j===8);
    } else if (i === 15) {
      // Central Avenue side photographs show fourteen risers on
      // each side of the rest, on a concrete span over the bank.
      flight(first,last,from,to,28,1.35);
    } else {
      const count = Math.round((from-to)/(.16*scale));
      flight(first,last,from,to,count,count>18 ? .9 : 0);
    }
    result.push({ ...b, y:to, landing:true });
  }
  // Two final risers face the pavement at right angles to the
  // suspended stair. The first one clears the whole inside mitre.
  const end = corners[16], length = dist(foot,end);
  result.at(-1).landing = false;
  for (const [d,rise] of [[.78,.16],[1.08,0]]) {
    const t = d*scale/length;
    const x = mix(foot.x,end.x,t), z = mix(foot.z,end.z,t);
    result.push({ x,z,nx:end.nx,nz:end.nz,d:foot.d+d*scale,y:street+rise*scale,
      bed:surfaces.terrain(x,z), post:true, landing:!rise });
  }
  return result;
}

// Profile each approach from the edge of its street (not the centre of
// the carriageway) to a flat sill. The plan still includes the boarding
// point on the road. Only the exterior section receives new geometry.
function fitLanding(link, run, surfaces, levelAt) {
  const id = link.id, end = run.at(-1);
  let first = 0, last = run.length - 1;
  const road = p => surfaces.height(p.x, p.z, Infinity, 'campus-roads');
  const atRoad = p => Number.isFinite(road(p));
  const floor = p => surfaces.height(p.x, p.z);
  const limit = t => Math.max(0, Math.min(1, t));
  for (const p of run) {
    p.bed = Math.max(...[-1, 0, 1].map(side =>
      surfaces.terrain(p.x + side * p.nx, p.z + side * p.nz)));
    p.y = Math.max(p.bed + .08, floor(p) + .04);
  }
  // Put terminal graph points just inside the end faces. Float32 storage
  // of an exact boundary can otherwise place a route on the ground below.
  for (const [p, q] of [[run[0], run[1]], [end, run.at(-2)]]) {
    if (atRoad(p) || (p === end && link.sill)) continue;
    if ((id === 230129219 && p === end) || (id === 230129224 && p === run[0])) continue;
    const extension = .012 / dist(p, q);
    p.x += (p.x - q.x) * extension;
    p.z += (p.z - q.z) * extension;
  }
  // The Kunkle crossing is the only one here with vehicles underneath.
  if (id === 1116933332) {
    let level = 23.45;
    for (const p of run) {
      for (const side of [-1, 0, 1]) {
        level = Math.max(level, road({ x: p.x + side * p.nx, z: p.z + side * p.nz }) + 3.2);
      }
    }
    for (const p of run) p.y = Math.max(p.y, mix(level, end.y, limit((p.d / end.d - .63) / .37)));
    return run;
  }
  while (first < last && atRoad(run[first])) first++;
  while (last > first && atRoad(run[last])) last--;
  const a = run[first], b = run[last];
  let from = first ? road(run[first - 1]) + .04 : a.y;
  // A doorway can start at the side of a high pavement (Ho Tim).
  if (!first && link.approach) from = Math.max(from, levelAt(a.node) ?? -Infinity);
  let to = last < run.length - 1 ? road(run[last + 1]) + .04 : link.landing ?? b.y;
  let flat = link.approach ? .42 : 0;
  // The InnoPort forecourt shares the drive level up to its west sill.
  if (id === 'place-77') to = from;
  if (id === 'morningside-court') to = Math.max(to, levelAt(b.node) ?? -Infinity);
  if (id === 742501025) from = 52.94;
  if (id === 230129219) to = 9.16;
  if (id === 230129224) from = 9.16;
  if (id === 1564302982) from = 34.08;
  if (id === 230172775) {
    to = 55.85;
    flat = 3.3;
  }
  if (id === leeFlight || id === 'place-169') from = 55.85;
  // The two front stairs meet C.W. Chu's existing raised piazza.
  if (id === 'place-172' || id === 'place-Feng Yu Building') flat = 3.42;
  const slope = Math.max(.01, b.d - a.d - Math.min(flat, (b.d - a.d) * .8));
  for (const p of run) {
    // Level the short crosspiece between the Lee Woo Sing flights.
    const progress = id === leeFlight
      ? (p.d - Math.max(0, Math.min(.72, p.d - 2.75))) / (end.d - .72)
      : (p.d - a.d) / slope;
    const target = mix(from, to, limit(progress));
    p.y = Math.max(target, p.y);
  }
  if (id === 'place-12') {
    // Start the entrance flight behind Central Avenue's south walk.
    const edge = 4.5 * scale;
    for (const p of run) {
      const rise = limit((p.d-edge)/(end.d-edge-flat));
      if (p.d < edge) p.y = Math.max(from, floor(p) + .008);
      else p.y = Math.max(p.bed + .08, mix(from,to,rise));
    }
  }
  // The two broad risers, upper turn and threshold are part of
  // the entrance model, indexed before these two street approaches.
  if (id === 333976465 || id === 'mmw-north') {
    const west = id === 333976465;
    for (const p of run) {
      p.y = mix(west ? (MMW_NORTH.level-.32-12)*scale : from, west ? to : (MMW_NORTH.level-.32-12)*scale, p.d/end.d);
      p.landing = true;
    }
  }
  if (id === 'place-23') {
    // Leave the Yali Guest House top landing flush with the full
    // pavement width before descending to the door.
    const edge = 5.6 * scale;
    for (const p of run) {
      const fall = limit((p.d - edge) / (end.d - edge - flat));
      p.y = Math.max(p.y, mix(from, to, fall));
    }
  }
  if (id === 'mmw-south') {
    // Carry the pavement grade across the whole width of the apron,
    // easing back towards the threshold beyond the last kerb sample.
    const paving = p => surfaces.height(p.x,p.z,Infinity,'campus-sidewalks');
    for (const p of run) p.y = Math.max(p.y, paving(p)+.004);
    for (let i=1; i<run.length; i++) {
      run[i].y = Math.max(run[i].y, run[i-1].y - .047);
    }
  }
  if (id === 'place-90') {
    // The path crosses the foot of the Daisy Li steps diagonally. Keep
    // the first 1.25 m at its level so a walker passing the hall stays
    // on the landing instead of clipping the side of a higher tread.
    const landing = levelAt(a.node) ?? from;
    for (const p of run) {
      const rise = limit((p.d - .69) / (end.d - .69 - flat));
      p.y = mix(landing, to, rise);
    }
  }
  // Feather the edge of an elevated road into the first tread. Use a
  // short overlap at road grade and keep railing posts out of traffic.
  if (first) {
    run[first].y = Math.max(run[first].y, from);
    run[--first].y = from;
    for (let i = first + 1; i <= last; i++) {
      // Friendship Lodge drops from the high sidewalk to a lower
      // landing. Keep each descent under 18 cm on the steep bank.
      const limit = id === 'place-87' || id === 'place-23' ? .098 : .18;
      run[i].y = Math.max(run[i].y, run[i - 1].y - limit);
    }
  }
  if (last < run.length - 1) run[++last].y = to;
  // At New Asia Circle the outer edge of the oblique landing reaches
  // the asphalt a tread later than the centre of the stair.
  if (id === 333976465 && last < run.length - 1) run[++last].y = to;
  // A shared mitre across both ways at the Chung Chi library turn.
  // Ease into it over several sections so the inner rail cannot fold.
  if (id === 230129219 || id === 230129224) {
    for (const p of run) {
      const d = id === 230129219 ? end.d - p.d : p.d;
      const t = limit(d / 1.45);
      p.nx = mix(.666, p.nx, t);
      p.nz = mix(1.058, p.nz, t);
      p.y = mix(9.16, p.y, t);
    }
  }
  const span = run.slice(first, last + 1);
  // A diagonal flight can have its centre off the road while a corner
  // still sticks into the lane. Trim each side to the actual paved edge.
  for (const [i, p] of span.entries()) {
    const onStreet = atRoad(p);
    if (onStreet) {
      const q = span[i ? i - 1 : 1];
      q.y = Math.min(q.y, p.y + (id === 230131246 ? .075 : .12));
      // Retain the full width of the flush joint on the street itself.
      continue;
    }
    trimAtRoad(p, atRoad);
  }
  // Keep the crossfall of the Library Boulevard footways through all
  // three doorways. Climbing from the road edge instead produced a lip
  // across the pavement at the Lee Shau Kee bridge approach.
  if (link.approach && (id === 218318692 || id === 'place-32-east' || id === 'place-6')) {
    const paving = p => surfaces.height(p.x,p.z,Infinity,'campus-sidewalks');
    const edge = span.findLastIndex(p => Number.isFinite(paving(p)));
    if (edge > 0 && edge < span.length - 1) {
      span.splice(0, edge);
      const start = span[0], h = paving(start) + .004;
      const length = Math.max(.01, end.d - start.d - flat);
      for (const p of span) p.y = Math.max(p.bed + .06, mix(h, to, limit((p.d-start.d)/length)));
    }
  }
  if (link.sill && span.at(-1) === end) {
    const [left, right] = link.sill.map(d => (d - .02) * scale);
    const dx = end.nz / .59, dz = -end.nx / .59;
    const reach = (left + right) / 2, skew = (right - left) / 2;
    span.push({ ...end, d: end.d + reach, x: end.x + dx * reach, z: end.z + dz * reach,
      nx: end.nx + dx * skew, nz: end.nz + dz * skew });
  }
  return span;
}

// A small glazed recess and canopy give raised, building-side landings
// a visible end. Orient the reveal along the surveyed wall, independent
// of the angle of the final flight. These are decorative exterior details.
function porch(p, stone, glass, metal) {
  const half = Math.hypot(p.nx, p.nz);
  const x = p.nx / half, z = p.nz / half;
  const section = (offset, top) => ({
    x: p.x - z * offset, z: p.z + x * offset, y: p.y + top, nx: x, nz: z,
  });
  // The back goes into the wall. The canopy projects over the sill.
  const panel = (out, l, r, bottom, top, depth, rear = -.035) =>
    strip(out, section(rear, top), section(depth, top), l, r, 0, top - bottom);
  panel(glass, -.51, .51, 0, 1.34, .105);
  for (const side of [-1, 1]) {
    const c = side * .55;
    panel(stone, c - .055, c + .055, 0, 1.36, .17);
  }
  panel(metal, -.018, .018, 0, 1.34, .13, .105);
  panel(metal, -.51, .51, 1.10, 1.14, .13, .105);
  panel(stone, -.72, .72, 1.34, 1.43, .52);
  panel(metal, -.72, .72, 1.43, 1.47, .52);
}

// Rails are decorative. Keep the actual stair, bridge and landing surfaces
// eager for navigation. Store spans by neighbourhood and expand their thin
// metalwork only when it is large enough to see, like the forest trunks.
function handrails(THREE, group) {
  const cells = new Map();
  const material = new THREE.MeshStandardMaterial({ color: 0x415d60, roughness: .86, side: THREE.DoubleSide });
  function span(a, b, side, bridge, first, last) {
    const key = Math.floor(a.x / 80) + ',' + Math.floor(a.z / 80);
    if (!cells.has(key)) cells.set(key, { bounds: new THREE.Box3(), spans: [] });
    const cell = cells.get(key);
    cell.bounds.expandByPoint(a).expandByPoint(b);
    cell.spans.push({ a, b, side, bridge, first, last });
  }
  function build(cell) {
    const positions = [];
    for (const { a, b, side, bridge, first, last } of cell.spans) {
      guideRail(positions, a, b, side, bridge);
      if (first) post(positions, a, side, a.y, a.y + .62, .032);
      if (last) post(positions, b, side, b.y, b.y + .62, .032);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    cell.spans = null;
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = 'campus-handrails';
    mesh.receiveShadow = mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  }
  group.userData.railDetail = camera => {
    for (const cell of cells.values()) {
      const near = cell.bounds.distanceToPoint(camera.position) < 240;
      if (near && !cell.mesh) cell.mesh = build(cell);
      if (cell.mesh) cell.mesh.visible = near;
    }
  };
  return span;
}

export function addConnections(...args) {
  return finishSteps(addConnectionsSteps(...args));
}

export function* addConnectionsSteps(THREE, group, surfaces, blocked, clearance, podiumY = -Infinity) {
  const rail = handrails(THREE, group);
  const fittedTeaching = Number.isFinite(surfaces.height(...scene(graph.nodes[4327]),Infinity,'steps'));
  const fittedCourt = Number.isFinite(surfaces.height(...scene(graph.nodes[1516]), Infinity, 'bridge'));
  const courtLinks = new Set([605860399,605860400,230129219,230129224,923320399,445173969,1424818914,1424818915,1561388755,1561388756]);
  const yingLinks = new Map([yingStair,rampSteps].map(({id,line})=>[id,line.reduce((s,p)=>s+(p[3]||0),0)]));
  for (const id of ['ying-ramp','ying-lin-court','place-69','place-153',1426728934]) yingLinks.set(id,0);
  const fittedLake = Number.isFinite(surfaces.height(...scene(graph.nodes[809]), Infinity, "bridge"));
  const pondRails = [[], []];
  const stairs = [], bridgesTop = [], littleDeck = [], paths = [], stone = [], metal = [], trim = [], glass = [];
  const stats = { stairs: 0, steps: 0, bridges: 0, paths: 0, length: 0, features: [] };
  const vegetation = [];
  if (fittedCourt) vegetation.push([[447,1994],[508,2025],[538,2029],[537,2039],
    [507,2044],[501,2067],[469,2073],[416,2099],[399,2066],[437,2046],[427,2023]]);
  const integrationCourt = [], crestRail = [], stairRail = [], concrete = [];
  group.userData.crestBarriers = [SERVICE_GATE];
  const inside = (x, z, pad) => blocked(x / scale + 636, (z - 50) / scale + 2529, pad / scale);
  const library = addLibraryCourt(THREE, group, surfaces, group.userData.crestBarriers);
  if (library) {
    addMuseumWalk(THREE, group, surfaces, group.userData.crestBarriers, stats);
    vegetation.push([[103,1826],[132,1833],[133,1860],[103,1860]]);
    // Keep the generated woodland off the finished garden beds and paving.
    vegetation.push([[-15,1757],[116.5,1757],[116.5,1781],[-15,1781]],
      [[-44,1809],[-23,1764],[-18,1764],[-18,1815],[-39,1815]]);
    stats.steps += library.risers;
    stats.stairs++;
    stats.length += library.length;
    stats.features.push([230240340, library.risers, library.length, 'library-court-steps']);
  }
  const { profiles, levelAt } = hillsideProfiles(surfaces, podiumY);
  if (library) {
    const stair = profiles.get(230397276);
    stair.run = fitPondSteps(stair.run, profiles.get(230397275).run, surfaces);
  }
  let mongLanding, stadiumLanding;
  function emit(link, landing) {
    // OSM 1492178657 and LandsD 150006963 connect through the building
    // by lift. Rendering this way on the hillside creates false steps.
    if (link.id === 1492178657 || link.id === 'place-39') return;
    // The north pavilion includes the actual D stair and folded ramp.
    if (link.id === 294923489 || link.id === 294923516) return;
    // The surveyed deck, guards and approaches are a single assembly.
    if (library && (link.id === 136995432 || link.id === 188010211 || link.id === 188010215)) return;
    if (library && (libraryPaving.has(link.id) || museumPaving.has(link.id))) return;
    // The chapel's covered south apron carries the final approach. Keep
    // a plain path only when the college model has not been indexed.
    if (link.id === 'place-52' && Number.isFinite(surfaces.height(
      ...scene(graph.nodes[link.nodes.at(-1)]), Infinity, 'path'))) return;
    // These paths run on retaining walls above the reclaimed shore.
    // Keep the road joint open and guard the exposed section like a bridge.
    const raisedWalk = ['place-126', 'place-127', 'place-128'].includes(link.id);
    const stair = link.kind === 'steps' || link.id === 962844371;
    const bridge = chakSpans.has(link.id) || bridges.has(link.id) || collegeSpans.has(link.id) || link.kind === 'gallery';
    // The 101 steps between Residence Lane 2 and the upper road need both
    // road levels. Following the coarse hillside leaves a drop at the I-House turn.
    // At New Asia Circle the southern stairs need a flush road
    // landing and the closer tread pitch used by the fitted stairways.
    const newAsiaFlight = link.id === 333976465;
    const fitted = newAsiaFlight || link.id === 213506943 || link.id === 230131246 || link.approach || collegeSpans.has(link.id) || link.id === leeFlight || link.id === 742501025;
    // The short northern sidewalk is carried by the road bridge itself.
    if ((link.tunnel && !underpasses.has(link.id)) || existing.has(link.id) || (!stair && !bridge && link.bridge && link.id !== 721592500)) return;
    // At the switchback leave a gap between parallel flights.
    const littleBridge = library && link.id === 219389533;
    const half = littleBridge ? .82*scale : link.id === leeFlight ? .31 : link.id === 230172775 ? .49
      : link.id === 'mmw-north' ? 1.75 : link.id === 'mmw-south' ? 1.08
      : link.id === 'place-47-bank' ? .74*scale
      : link.approach ? .59 : bridge ? .79 : link.id === 191770423 ? .68
      : namedStairs.has(link.id) ? .86 : stair ? .56 : .49;
    const profile = !link.approach && profiles.get(link.id);
    const verge = !!profile || roadside.has(link.id);
    // The Mei Yun Tang switchbacks cross a steep bank. The old pitch
    // gave risers exceeding 30 cm. Fit both edges through the turns.
    const meiYun = link.id === 191766973;
    const pondSteps = library && link.id === 230397276;
    const spacing = meiYun ? .17 : link.id === 'place-87' ? .086
      : verge ? .17 : landing ? .11 : link.id === mallNorth ? .24
      : fitted ? (stair ? .168 : .24) : stair ? .36 : bridge ? .34 : .85;
    let run = profile ? profile.run : frames(link, spacing, half, fitted || verge || meiYun);
    if (run.length < 2) return;
    if (link.id === unitedFlight) run = unitedSteps(run, surfaces);
    else if (landing) gradeLakeSteps(run, surfaces, landing);
    else if (fitted) run = fitLanding(link, run, surfaces, levelAt);
    else if (!profile) {
      const level = link.id === 136995431 ? mongLanding : link.id === 475648093 ? stadiumLanding
        : link.id === 230238510 ? LADY_SHAW_RF : undefined;
      // The last descending tread is drawn at the higher of its two
      // samples. Use the same height for the adjoining bridge.
      const mall = link.id === 230238510 && profiles.get(1072300308);
      const start = mall ? Math.max(levelAt(link.nodes[0]), mall.run.at(-2).y) : undefined;
      grade(run, bridge, stair, surfaces, link.id, level, start);
    }
    if (fittedLake && link.id===1426728929) {
      for (const p of run) p.y=(25.47-12)*scale;
    }
    if (fittedLake && link.id===923320395) {
      for (const p of run) {
        const e=636+p.x/scale,s=2529+(p.z-50)/scale;
        if (e<551 || s<2060) continue;
        const t=Math.min(1,(e-551)/15);
        p.y+=((roadSection(e,s,crescent)[1]+.1-12)*scale-p.y)*t;
      }
    }
    if (library) fitLittleBridge(link.id, run);
    // These trail ends join the stair landings. Fitting the path to the
    // highest edge of the bank can bury the last riser at a diagonal join.
    if (library && [445173964,219393507,217710457].includes(link.id)) {
      const tip=link.id===219393507 ? run.at(-1) : run[0];
      const floor=surfaces.height(tip.x,tip.z,Infinity,'steps');
      if (Number.isFinite(floor)) {
        for (const p of run) {
          const t=Math.min(1,Math.abs(p.d-tip.d)/(scale*3.4));
          p.y=mix(floor-.003,p.y,t);
        }
      }
    }
    if (newAsiaFlight) {
      // The centre rail divides the two lanes along both flights.
      const {railStart,railEnd}=MMW_RAMP;
      for (const x of MMW_RAMP.rails) {
        group.userData.crestBarriers.push([
          mongNorthPoint(x-.03,railEnd), mongNorthPoint(x+.03,railEnd),
          mongNorthPoint(x+.03,railStart), mongNorthPoint(x-.03,railStart),
        ]);
      }
      for (const {railStart:a,railEnd:b} of MMW_STAIR.flights) {
        group.userData.crestBarriers.push([
          mongStairPoint(-.025,a), mongStairPoint(.025,a), mongStairPoint(.025,b), mongStairPoint(-.025,b),
        ]);
      }
    }
    if (link.id === unitedCrest || link.id === unitedFlight)
      unitedGuard(crestRail, run, group.userData.crestBarriers, link.id === unitedFlight ? stairRail : null);
    // The last turn rests on a pier above the wooded bank. The deck
    // continues back into the hill on the short perpendicular flight.
    const pier = link.id === unitedFlight && run.find(p => p.node === 727);
    if (pier) post(concrete, pier, 0, pier.bed - .45, pier.y - .1, .42*scale);
    if (link.id === 744824703) {
      // The Integration sits inside a circular paved court. At this end of
      // the waterfront the terrain is well below the level promenade. Join
      // the closed, convex walk just below its surface to avoid coplanar faces.
      const [x,z] = scene([951.32,1480.09]);
      const centre = [x, run[0].y - .012, z];
      for (let i=1; i<run.length; i++) {
        const a = run[i-1], b = run[i];
        integrationCourt.push(...centre, a.x, a.y - .012, a.z, b.x, b.y - .012, b.z);
      }
    }
    if (link.id === 923320410) {
      const [x, z] = scene(graph.nodes[2033]);
      stadiumLanding = run.find(p => Math.hypot(p.x - x, p.z - z) < .001).y;
    }
    if (link.id === 1349568930) mongLanding = Math.max(run[0].y, run[1].y);
    const forks = link.id === 558847073 ? run.filter(p => p.node === 2174 || p.node === 2180) : [];
    let metres = 0, count = 0, last = -10, start = true;
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1], b = run[i], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
      // The pavilion mesh carries the brick approach and the shelter
      // walk. Keep the graph and its road junction, with no second grey
      // surface through the pool terrace or over the finished brickwork.
      if (link.id === 213510395 && x >= (536 - 636) * scale) continue;
      // The Shaw Hall forecourt already carries this entrance walk.
      // A second strip sat above the court and left a lip at the kerb.
      if (link.id === 'place-14' && (z - 50) / scale + 2529 < 1694.35) continue;
      const has = kind => Number.isFinite(surfaces.height(x, z, Infinity, kind));
      const high = Math.max(a.y, b.y);
      // Respect the authored station concourse and its driveways, the mall
      // plaza, and the separate waterfront promenade and highway meshes.
      const mallApproach = link.id === mallNorth || link.id === 230238514;
      // Carry the last few metres over the older, lower lakeside paving.
      const lakeside = link.id === 475648093 && run.at(-1).d - a.d < 5;
      if (!landing && !fitted && !bridge && ((x > -34 && x < 85 && z > -28 && z < 155)
        || (!profile && (x > 77 || z < -804))
        || (link.id !== 523681723 && inside(x, z, profile ? .1 : half + .04))
        || (verge ? Number.isFinite(a.road) && Number.isFinite(b.road) : has('campus-roads'))
        || has('university-station-plaza')
        || (!stair && !verge && !lakeside && (has('campus-footpaths') || has('campus-sidewalks')
          || has('chak-cheung-warm-granite') || (!mallApproach && !a.bankApproach && high - Math.min(a.bed, b.bed) > .85))))) {
        start = true;
        continue;
      }
      const tread = (stair && !a.landing) || (mallFlights.has(link.id) && Math.abs(a.y - b.y) > .045);
      const A = tread ? { ...a, y: high } : a;
      const B = tread ? { ...b, y: high } : b;
      strip(littleBridge ? littleDeck : bridge ? bridgesTop : stair ? stairs : paths, A, B, -1, 1);
      const suspended = pier && a.d >= pier.d - 4.5*scale && b.d <= run.at(-2).d;
      const thickness = suspended ? .26*scale : bridge ? .23 : Math.max(.11, high - Math.min(a.bed, b.bed) + .18);
      for (const side of [-1, 1]) {
        const p = at(A, side), q = at(B, side);
        const lowA = suspended ? a.y - thickness : bridge ? A.y - thickness : Math.min(A.y - thickness, surfaces.terrain(p[0], p[2]) - .04);
        const lowB = suspended ? b.y - thickness : bridge ? B.y - thickness : Math.min(B.y - thickness, surfaces.terrain(q[0], q[2]) - .04);
        quad(suspended ? concrete : stone, p, q, at(B, side, lowB), at(A, side, lowA));
        const traffic = (fitted || profile) && (has('campus-roads') || (link.id === 'place-12' && a.d < 4.5 * scale) ||
          Number.isFinite(surfaces.height(p[0], p[2], Infinity, 'campus-roads')));
        // Keep the west side of the Lee Woo Sing landing open to its
        // returning stair, and both sides open at the plaza.
        const junction = link.id === 230172775 && side < 0 && Math.abs(a.d - run.at(-1).d + 3.3) < .55;
        const plaza = (link.id === 'place-172' || link.id === 'place-Feng Yu Building')
          && a.d >= run.at(-2).d - 3.42;
        const fork = side < 0 && forks.some(p => Math.abs((a.d + b.d) / 2 - p.d) < .84);
        if (link.id === unitedFlight || newAsiaFlight || littleBridge || (pondSteps && a.pavement)) continue;
        if ((stair || bridge || raisedWalk) && !traffic && !junction && !plaza && !fork) {
          if (pondSteps) {
            const edge = pondRails[side < 0 ? 0 : 1];
            if (!edge.length) edge.push(at(a, side * .9));
            edge.push(at(B, side * .9));
          } else rail(a, b, side * .9, bridge || raisedWalk, start || a.d - last >= 1.2, i === run.length - 1);
        }
      }
      if (suspended) {
        // Continuous sloping soffit and a deeper recessed spine. Leave
        // the space below the rest open, as in the Central Avenue photos.
        const u = a.y-thickness, v = b.y-thickness;
        quad(concrete,at(a,1,u),at(b,1,v),at(b,-1,v),at(a,-1,u));
        strip(concrete,a,b,-.64,.64,-thickness,.55*scale);
      }
      if (start || a.d - last >= 1.2) last = a.d;
      if (tread && (!fitted || Math.abs(a.y - b.y) > .001)) {
        const lip = a.y < b.y ? A : B;
        // On the open span, close only the rise between the two walking
        // faces. Both ends of the upper tread are at the higher level.
        const base = suspended ? Math.min(a.y, b.y) : high - thickness;
        quad(suspended ? concrete : stone, at(lip,-1), at(lip,1), at(lip,1,base), at(lip,-1,base));
        const t = Math.min(.22, .046 / dist(a, b));
        const near = { ...lip, x: mix(lip.x, lip === A ? B.x : A.x, t), z: mix(lip.z, lip === A ? B.z : A.z, t) };
        strip(trim, lip, near, -1, 1, .008);
        stats.steps++;
      }
      if (link.sill && i === run.length - 1) {
        quad(stone, at(B, -1), at(B, 1), at(B, 1, high - thickness), at(B, -1, high - thickness));
      }
      if (bridge) {
        quad(stone, at(a, -1, a.y - thickness), at(b, -1, b.y - thickness),
          at(b, 1, b.y - thickness), at(a, 1, a.y - thickness));
        const lowerPath = chakSpans.has(link.id) && Math.abs(a.z - scene(graph.nodes[1747])[1]) < 2;
        if (!littleBridge && !lowerPath && (start || i % 19 === 0 || i === run.length - 1) && a.y - a.bed > .5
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
    // Open galleries and the C.W. Chu piazza already have their own
    // architecture. Some at-grade paths also meet bare skirts.
    const portal = link.landing != null || [
      'place-3', 'place-6', 'place-18', 'place-21', 'place-29', 'place-99', 'place-147', 'place-47', 'place-61', 'place-35', 'place-57', 'place-70', 'place-156',
      'place-Mona Shaw Hall', 'place-Choi Kai Yau Residence',
      'place-7', 'place-13', 'place-15', 'place-16', 'place-24', 'place-25', 'place-32', 'place-36', 'place-37',
      'place-49', 'place-55', 'place-79', 'place-89', 'place-141', 'place-153',
    ].includes(link.id);
    if (link.sill && portal && !bridge && ![
      'place-1', 'place-3-south', 'place-19', 'place-31', 'place-39', 'place-80', 'place-88',
      'place-37-east', 'place-50-west',
      'place-129', 'place-172', 'place-Feng Yu Building',
      'place-52', // The chapel model includes its own south entrance.
      'place-105', // Yat Sen Hall has a walk-through portal at the end of this path.
    ].includes(link.id)) {
      porch(run.at(-1), trim, glass, metal);
    }
    if (count) {
      stats[bridge ? 'bridges' : stair ? 'stairs' : 'paths']++;
      stats.length += metres;
      // A sidewalk on a road bridge shares its deck. Report the actual
      // mesh so downstream geometry checks can find its triangles.
      const mesh = littleBridge ? 'little-bridge-deck' : bridge ? 'bridge-pavement' : stair ? 'stone-treads' : 'pedestrian-links';
      stats.features.push([link.id, count, Math.round(metres), mesh]);
    }
  }
  if (library) {
    // From the two kerbside stops, walk to the G/F doors between the
    // porthole screen and yellow cylinders, and the 7/F north canopy.
    emit({ id:'mmw-south', kind:'footway', approach:true, landing:(94.35-12)*scale,
      points:[[488.7,1724.7],[486.6,1718],[486,1714.4]] });
    emit({ id:'mmw-north', kind:'footway', approach:true, landing:(MMW_NORTH.level-12)*scale,
      points:[graph.nodes[1618],graph.nodes[4533],mongNorthPoint(0,4.2)] });
  }
  // The first tread at node 756 moves with the grade of University
  // Avenue. Fit the Mong bridge to it while keeping the indoor end fixed.
  const mongStairs = links.find(link => link.id === 1349568930);
  emit(mongStairs);
  // The long lakeside path ends on the raised Station Road pavement.
  const stadium = links.find(link => link.id === 923320410);
  emit(stadium);
  for (const link of links) {
    yield;
    if (link === mongStairs || link === stadium) continue;
    const teaching = fittedTeaching && teachingLinks.has(link.id);
    const ying = fittedLake && yingLinks.has(link.id);
    if (ying || teaching || (fittedCourt && courtLinks.has(link.id))) {
      const {id,nodes}=link;
      const length=nodes.slice(1).reduce((total,i,k)=>{
        const [x,z]=graph.nodes[i], [u,v]=graph.nodes[nodes[k]];
        return total+Math.hypot(x-u,z-v);
      },0);
      const span=collegeSpans.has(id);
      const steps=ying ? yingLinks.get(id) : teaching ? teachingLinks.get(id) : ({923320399:24,1561388755:9,605860399:104,605860400:32})[id]||0;
      if (span) stats.bridges++;
      else if (steps) { stats.stairs++; stats.steps+=steps; }
      else stats.paths++;
      stats.length+=length;
      stats.features.push([id,steps||nodes.length-1,Math.round(length),ying?'ying-lin-court':teaching?'teaching-courts':span?'moore-court-bridge':'moore-court']);
      continue;
    }
    if (fittedLake && (gardenLinks.has(link.id) || gardenPaths.some(path=>path.id===link.id))) continue;
    if (link.id === 218318692) {
      // The fitted landing and ten treads replace the sloping strip
      // between the west kerb and Lee Shau Kee's east doors.
      if (!library) emit({ ...link, approach: true, landing: (LEE_EAST_MPD-12)*scale,
        points: [graph.nodes[151], [-42.5, 1711.54]] });
      emit({ ...link, nodes: link.nodes.slice(1) });
      continue;
    }
    const nodes = lakeStairs.get(link.id);
    const landing = lakeLanding(nodes, surfaces);
    if (!landing) {
      emit(link);
      continue;
    }
    emit({ ...link, kind: 'steps', nodes }, landing);
    // Only the first segment of this long footpath climbs to the bridge.
    if (link.id === 170336287) emit({ ...link, id: 'lake-east-bank', nodes: link.nodes.slice(1) });
  }
  // The survey graph places a crossing at the stair. Both kerbs
  // are fenced in the photos, so use the marked crossing to the east.
  for (const kerb of group.userData.avenueRails || []) {
    let previous;
    for (const [i,p] of kerb.entries()) {
      if (i) {
        const a = kerb[i-1];
        for (const h of [.47,.94]) strip(crestRail,a,p,-.014,.014,h*scale,.028);
        group.userData.crestBarriers.push([at(a,-.014),at(p,-.014),at(p,.014),at(a,.014)]
          .map(([x,,z])=>[x/scale+636,(z-50)/scale+2529]));
      }
      if (!previous || dist(previous,p)>1.9*scale || i===kerb.length-1) {
        post(crestRail,p,0,p.y-.04,p.y+.94*scale,.016);
        previous=p;
      }
    }
  }
  for (const [array, name, color, kind] of [
    [stairs, 'stone-treads', 0xd9c6a7, 'steps'], [bridgesTop, 'bridge-pavement', 0xe8d7b8, 'bridge'],
    [villageApron(quad,group.userData.crestBarriers), 'village-apron', 0x998780, 'path'],
    [littleDeck, 'little-bridge-deck', 0x92918b, 'bridge'],
    [crestRail, 'united-guard', 0xc9cece], [stairRail, 'united-handrails', 0x33393a],
    [concrete, 'united-span', 0xbcb7ac],
    [integrationCourt, 'integration-court', 0xe3dacf, 'path'],
    [paths, 'pedestrian-links', 0xd3c7b5, 'path'], [stone, 'retaining-stone', 0x998c79],
    [glass, 'landing-glass', 0x365e68], [metal, 'porch-frames', 0x415d60], [trim, 'step-edges', 0xf9e4b3],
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
    mesh.castShadow = array === metal || array === stone || array === crestRail || array === stairRail || array === concrete;
    group.add(mesh);
  }
  addUnitedLanding(THREE, group, surfaces, group.userData.crestBarriers);
  if (library) {
    addClinicSteps(THREE, group, surfaces, group.userData.crestBarriers, stats);
    vegetation.push([[543,1752],[550,1752],[558,1766],[582,1762],[589,1767],[605,1764],
      [611,1756],[611,1740],[609,1730],[604,1724],[608,1721],[615,1730],[617,1740],[617,1759],[609,1769],[585,1773],[580,1769],[553,1773]]);
    vegetation.push(addEngineeringWalk(THREE, group, surfaces, group.userData.crestBarriers, stats));
    vegetation.push([[285,1771],[290,1771],[291,1814],[305,1814],[317,1828],
      [313,1830],[302,1818],[290,1818],[294,1837],[277,1833],[277,1827],[285,1827]]);
    addPondWalk(THREE, group, surfaces, group.userData.crestBarriers);
    addStreamDetails(THREE, group, surfaces, group.userData.crestBarriers, pondRails);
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
        if (chakSpans.has(link.id) || bridges.has(link.id) || collegeSpans.has(link.id) || link.id === 136995433) {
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
