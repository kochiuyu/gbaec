import { stoppingRun } from './campus-motion.js';
import { asphaltHeight, shuttlePath } from './shuttle-path.js';

/**
 * Toggleable CUHK walking and shuttle overlay for the explore-3d campus scene.
 * Scene coordinates match campus.js / Rev 91:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 */

const DEFAULTS = {
  walkingRadius: 0.28,
  shuttleRadius: 0.2,
  aerialRadiusScale: 6,
  aerialStartY: 20,
  aerialFullY: 315,
  stopRadius: 1.05,
  tubeSegments: 10,
  radialSegments: 8,
  walkingLift: 0.16,
  shuttleLift: 0.13,
  busSpeed: 5.6,
};

const CUHK_PURPLE = 0x4a235a;
const CUHK_GOLD = 0xc9a227;
const BUS_WHITE = 0xf4f1ea;
const BUS_GLASS = 0x1c2a38;
const HEADLIGHT = 0xfff1c2;
const TAILLIGHT = 0xc42828;

function asColor(THREE, value, fallback) {
  if (value == null) return new THREE.Color(fallback);
  return new THREE.Color(value);
}

function pointsToVectors(THREE, points) {
  return points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
}

function makeCurve(THREE, points, closed, kind = 'catmullrom') {
  const vectors = pointsToVectors(THREE, points);
  const tension = kind === 'centripetal' ? 0.5 : 0.08;
  return new THREE.CatmullRomCurve3(vectors, !!closed, kind, tension);
}

function makeTube(THREE, points, color, radius, options, extras = {}) {
  const closed = !!extras.closed;
  const curve = makeCurve(THREE, points, closed);
  const tubular = Math.max(12, Math.min(options.tubeSegments * points.length, 720));
  const geo = new THREE.TubeGeometry(curve, tubular, radius, options.radialSegments, closed);
  // TubeGeometry normals point radially away from each sampled centreline.
  // A relative morph widens only the cross-section, never the route coordinates.
  // Allocate once; subsequent altitude updates change a single GPU influence.
  const radialExpansion = geo.getAttribute('normal').clone();
  const extraRadius = radius * (Math.max(1, options.aerialRadiusScale) - 1);
  for (let i = 0; i < radialExpansion.array.length; i++) {
    radialExpansion.array[i] *= extraRadius;
  }
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = [radialExpansion];
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: extras.walking ? 0.34 : 0.4,
    metalness: extras.walking ? 0.12 : 0.08,
    emissive: color,
    emissiveIntensity: extras.walking ? 0.22 : 0.14,
    transparent: true,
    opacity: extras.walking ? 0.92 : 0.78,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = extras.walking ? 5 : 3;
  mesh.frustumCulled = false;
  mesh.name = extras.name || 'route-tube';
  mesh.userData.curve = curve;
  mesh.userData.baseRadius = radius;
  return mesh;
}

function makeStopMarker(THREE, stop, color) {
  const group = new THREE.Group();
  group.name = 'stop-' + stop.id;
  const [x, y, z] = stop.pos;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.14, 3.1, 8),
    new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.55 })
  );
  pole.position.set(x, y + 1.55, z);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(DEFAULTS.stopRadius * 0.62, 14, 12),
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.38,
      metalness: 0.12,
      emissive: color,
      emissiveIntensity: 0.18,
    })
  );
  head.position.set(x, y + 3.28, z);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.28, 0.09, 8, 20),
    new THREE.MeshStandardMaterial({ color, roughness: 0.45 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, y + 0.12, z);
  group.add(pole, head, ring);
  group.userData.stop = stop;
  // Keep references to the symbols so scaling never moves their world anchors.
  return { group, head, ring };
}

function addBox(THREE, parent, w, h, d, color, x, y, z, extras = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: extras.roughness ?? 0.48,
    metalness: extras.metalness ?? 0.08,
    emissive: extras.emissive ?? 0x000000,
    emissiveIntensity: extras.emissiveIntensity ?? 0,
    transparent: extras.transparent || false,
    opacity: extras.opacity ?? 1,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = extras.castShadow !== false;
  mesh.receiveShadow = true;
  if (extras.name) mesh.name = extras.name;
  parent.add(mesh);
  return mesh;
}

function makeShuttleBus(THREE, routeId, index) {
  const bus = new THREE.Group();
  bus.name = 'cuhk-shuttle-' + routeId + '-' + index;
  bus.userData.routeId = routeId;

  // Local -Z is the nose so Object3D.lookAt aims the bus along the road.
  addBox(THREE, bus, 1.78, 1.22, 6.55, BUS_WHITE, 0, 1.16, 0, { name: 'bus-body', roughness: 0.38 });
  addBox(THREE, bus, 1.84, 0.36, 6.6, CUHK_PURPLE, 0, 0.62, 0, { name: 'bus-skirt', roughness: 0.46 });
  addBox(THREE, bus, 1.86, 0.16, 6.62, CUHK_GOLD, 0, 1.58, 0, { name: 'bus-gold-stripe', roughness: 0.32, metalness: 0.28 });
  addBox(THREE, bus, 1.62, 0.16, 6.2, CUHK_PURPLE, 0, 1.84, 0, { name: 'bus-roof', roughness: 0.42 });
  // A full-sized shuttle at 0.55 scene units per metre.
  bus.scale.setScalar(0.76);
  addBox(THREE, bus, 1.42, 0.5, 0.08, BUS_GLASS, 0, 1.26, -3.02, {
    name: 'bus-windshield',
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.82,
  });
  addBox(THREE, bus, 1.42, 0.4, 0.08, BUS_GLASS, 0, 1.24, 3.02, {
    name: 'bus-rear-window',
    roughness: 0.14,
    metalness: 0.3,
    transparent: true,
    opacity: 0.8,
  });

  for (let i = 0; i < 4; i++) {
    const z = -1.72 + i * 1.16;
    addBox(THREE, bus, 0.06, 0.44, 0.86, BUS_GLASS, 0.86, 1.26, z, {
      roughness: 0.12,
      metalness: 0.32,
      transparent: true,
      opacity: 0.78,
    });
    addBox(THREE, bus, 0.06, 0.44, 0.86, BUS_GLASS, -0.86, 1.26, z, {
      roughness: 0.12,
      metalness: 0.32,
      transparent: true,
      opacity: 0.78,
    });
  }

  addBox(THREE, bus, 0.28, 0.16, 0.08, HEADLIGHT, 0.5, 0.76, -3.06, {
    name: 'bus-headlight-l',
    emissive: HEADLIGHT,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  addBox(THREE, bus, 0.28, 0.16, 0.08, HEADLIGHT, -0.5, 0.76, -3.06, {
    name: 'bus-headlight-r',
    emissive: HEADLIGHT,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  addBox(THREE, bus, 0.26, 0.14, 0.08, TAILLIGHT, 0.52, 0.76, 3.06, {
    emissive: TAILLIGHT,
    emissiveIntensity: 0.5,
    roughness: 0.28,
  });
  addBox(THREE, bus, 0.26, 0.14, 0.08, TAILLIGHT, -0.52, 0.76, 3.06, {
    emissive: TAILLIGHT,
    emissiveIntensity: 0.5,
    roughness: 0.28,
  });
  addBox(THREE, bus, 0.88, 0.2, 0.06, CUHK_PURPLE, 0, 1.58, -3.04, { name: 'bus-destination' });
  addBox(THREE, bus, 0.08, 0.28, 1.15, CUHK_PURPLE, 0.9, 1.18, -0.2, { name: 'bus-livery-r' });
  addBox(THREE, bus, 0.08, 0.28, 1.15, CUHK_PURPLE, -0.9, 1.18, -0.2, { name: 'bus-livery-l' });

  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.72 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0xcfc8bc, roughness: 0.4, metalness: 0.35 });
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.2, 12);
  const hubGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.22, 10);
  const wheels = [];
  [[-0.76, -1.95], [0.76, -1.95], [-0.76, 1.95], [0.76, 1.95]].forEach(([x, z], i) => {
    const axle = new THREE.Group();
    axle.position.set(x, 0.32, z);
    axle.name = 'bus-axle-' + i;
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.castShadow = true;
    wheel.name = 'bus-wheel-' + i;
    const hub = new THREE.Mesh(hubGeo, hubMat);
    hub.rotation.z = Math.PI / 2;
    axle.add(wheel, hub);
    bus.add(axle);
    wheels.push(axle);
  });
  bus.userData.wheels = wheels;
  bus.userData.wheelRadius = 0.32 * bus.scale.x;

  return bus;
}

// Use a ribbon with one cross section per road sample. A fixed segment
// count on a ten-kilometre service would draw chords across the turns.
function shuttleRibbon(THREE, path, color, opts) {
  const positions = [], widening = [], indices = [];
  const { points } = path;
  for (let i = 0; i < points.length; i++) {
    const a = points[Math.max(i - 1, 0)], b = points[Math.min(i + 1, points.length - 1)];
    const dx = b.x - a.x, dz = b.z - a.z;
    const k = opts.shuttleRadius / (Math.hypot(dx, dz) || 1);
    const p = points[i];
    for (const sign of [-1, 1]) {
      const x = -dz * k * sign, z = dx * k * sign;
      positions.push(p.x + x, p.y + opts.shuttleLift, p.z + z);
      widening.push(x * 3, 0, z * 3);
    }
    const j = 2 * i;
    if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = [new THREE.Float32BufferAttribute(widening, 3)];
  geo.setIndex(indices);
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
}

export function createCampusRoutesLayer(THREE, routesData, options = {}) {
  const opts = { ...DEFAULTS, ...options };
  const group = new THREE.Group();
  group.name = 'cuhk-campus-routes';
  const walking = new THREE.Group();
  const walkingStops = new THREE.Group();
  walking.add(walkingStops);
  group.add(walking);
  const stops = new Map(routesData.stops.map((stop) => [stop.id, stop]));
  const services = new Map();
  const walkLines = [], markers = [];
  const surface = asphaltHeight(opts.roadGeometry);
  for (const route of routesData.routes) {
    const color = asColor(THREE, route.color, CUHK_GOLD);
    if (route.type === 'walking') {
      const lifted = route.points.map(([x, y, z]) => [x, y + opts.walkingLift, z]);
      const tube = makeTube(THREE, lifted, color, opts.walkingRadius, opts, {
        walking: true, name: 'tube-' + route.id,
      });
      walking.add(tube);
      walkLines.push(tube);
      continue;
    }
    const path = shuttlePath(THREE, route, opts.roads, stops, opts.toScene, surface);
    const holder = new THREE.Group();
    holder.name = 'route-' + route.id;
    holder.visible = false;
    const line = shuttleRibbon(THREE, path, color, opts);
    line.name = 'tube-' + route.id;
    const stopRoot = new THREE.Group();
    for (const visit of path.visits) {
      if (path.closed && visit.progress === 1) continue;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.82, 24),
        new THREE.MeshBasicMaterial({ color: 0xfff6db, side: THREE.DoubleSide }));
      ring.name = 'stop-' + visit.id;
      ring.rotation.x = -Math.PI / 2;
      ring.position.copy(visit.point);
      ring.position.y += opts.shuttleLift + 0.04;
      stopRoot.add(ring);
    }
    const mesh = makeShuttleBus(THREE, route.id, 0);
    holder.add(line, stopRoot, mesh);
    group.add(holder);
    services.set(route.id, { holder, line, stopRoot, mesh, curve: path, progress: 0 });
  }
  for (const stop of stops.values()) {
    if (stop.kind !== 'walking') continue;
    const route = routesData.routes.find((r) => r.id === stop.routes[0]);
    const marker = makeStopMarker(THREE, stop, asColor(THREE, route?.color, 0xc46b2c));
    walkingStops.add(marker.group);
    markers.push(marker);
  }

  const up = new THREE.Vector3(0, 1, 0);
  const orient = new THREE.Matrix4();
  let selected = services.keys().next().value;
  let enabled = false;
  let speed = 1;
  let ride = null;
  const front = new THREE.Vector3(), rear = new THREE.Vector3();
  function placeBus(bus) {
    const { mesh, curve, progress } = bus;
    // Use the axle positions to follow bends and changes in grade.
    const reach = Math.abs(mesh.userData.wheels[0].position.z) * mesh.scale.z / curve.length;
    curve.getPointAt(progress - reach, rear);
    curve.getPointAt(progress + reach, front);
    mesh.position.lerpVectors(rear, front, 0.5);
    mesh.position.y += 0.04;
    orient.lookAt(rear, front, up);
    mesh.quaternion.setFromRotationMatrix(orient);
  }

  // Independent of route selection. These three services cover lower,
  // central and upper campus. Phase their shared-road visits apart on a
  // repeating illustrative clock. No in-service return across an open end.
  const ambient = new THREE.Group();
  ambient.name = 'campus-shuttle-traffic';
  const departures = [['shuttle-3', 0], ['shuttle-2s', 572], ['shuttle-4', 356]];
  const buses = [];
  for (const [id, offset] of departures) {
    const curve = services.get(id)?.curve;
    if (!curve) continue;
    const mesh = makeShuttleBus(THREE, id, 1);
    ambient.add(mesh);
    const running = 712 - 5 * (curve.visits.length - 1);
    let end = 0;
    const legs = curve.visits.slice(1).map((visit, i) => {
      const from = curve.visits[i].progress;
      const distance = visit.progress - from;
      const start = end + 5;
      end = start + distance * running;
      return { from, start, end, run: stoppingRun(distance, end - start, 3) };
    });
    buses.push({ mesh, curve, legs, offset });
  }
  let elapsed = 0;
  function traffic(dt, visible) {
    ambient.visible = visible && !enabled;
    if (!ambient.visible) return;
    elapsed = (elapsed + dt) % 720;
    for (const bus of buses) {
      const t = (elapsed + bus.offset) % 720;
      bus.mesh.visible = t < 717;
      const leg = bus.legs.find(l => t < l.end);
      bus.progress = leg ? leg.from + leg.run(t - leg.start) : 1;
      placeBus(bus);
    }
  }

  // An explicitly navigated trip stays at its terminus until replayed.
  // Unattended shuttles keep their existing cycle on the map.
  function positionAtStop(bus, index, paused, singleTrip) {
    bus.progress = bus.curve.visits[index].progress;
    bus.nextStop = index + 1;
    bus.hold = 2;
    bus.paused = paused;
    bus.singleTrip = singleTrip;
    bus.mesh.visible = true;
    placeBus(bus);
  }

  function seekStop(index, paused = true) {
    const bus = services.get(selected);
    if (enabled && bus.curve.visits[index]) positionAtStop(bus, index, paused, true);
  }

  function setPlayback(paused) {
    const bus = services.get(selected);
    if (!enabled) return;
    bus.singleTrip = true;
    if (!bus.mesh.visible || (!paused && bus.progress === 1)) seekStop(0, paused);
    else bus.paused = paused;
  }

  function selectShuttle(id) {
    if (!services.has(id)) return;
    services.get(selected).holder.visible = false;
    selected = id;
    const bus = services.get(id);
    bus.holder.visible = enabled;
    positionAtStop(bus, 0, false, false);
  }

  // Borrow the service mesh and clock logic, keeping the ordinary tour's
  // position and controls intact. Draw just the ridden portion of the ribbon.
  function journeyRide(leg) {
    if (ride) {
      ride.holder.visible = false;
      ride.line.geometry.setDrawRange(0, Infinity);
      const original = services.get(ride.mesh.userData.routeId);
      if (original === services.get(selected)) placeBus(original);
      ride.mesh.visible = ride.wasVisible;
      ride = null;
    }
    if (!leg?.route) return null;
    const bus = services.get(leg.route.id);
    ride = { ...bus, endStop: leg.to, wasVisible: bus.mesh.visible };
    const { points, visits } = bus.curve;
    const start = points.indexOf(visits[leg.from].point);
    const end = points.indexOf(visits[leg.to].point);
    // Six indices per road interval in shuttleRibbon.
    ride.line.geometry.setDrawRange(6 * start, 6 * (end - start));
    positionAtStop(ride, leg.from, false, true);
    ride.holder.visible = true;
    return ride;
  }

  function setTypeVisible(type, visible) {
    if (type === 'walking') walking.visible = visible;
    if (type === 'shuttle' && enabled !== visible) {
      if (ride) journeyRide(null);
      enabled = visible;
      selectShuttle(selected);
    }
  }

  function setStopsVisible(visible) {
    walkingStops.visible = visible;
    for (const bus of services.values()) bus.stopRoot.visible = visible;
  }

  function update(dt, view = {}) {
    const aerial = THREE.MathUtils.smoothstep(view.cameraY || 0, opts.aerialStartY, opts.aerialFullY);
    if (walking.visible) {
      for (const tube of walkLines) {
        tube.morphTargetInfluences[0] = aerial;
        tube.material.emissiveIntensity = 0.23 + 0.05 * Math.sin((view.time || 0) * 0.0034) + 0.38 * aerial;
        tube.material.opacity = 0.94 + 0.06 * aerial;
      }
      for (const { head, ring } of markers) {
        head.scale.setScalar(1 + 2.5 * aerial);
        ring.scale.setScalar(1 + 1.3 * aerial);
      }
    }
    if (!enabled) return;
    const bus = ride || services.get(selected);
    if (!bus.holder.visible) return;
    const { line, mesh, curve, stopRoot } = bus;
    line.morphTargetInfluences[0] = aerial;
    for (const ring of stopRoot.children) ring.scale.setScalar(1 + 1.8 * aerial);
    if (bus.paused) return;
    const step = Math.max(0, Math.min(0.05, dt));
    if (bus.hold > 0) {
      bus.hold -= step;
      return;
    }
    if (bus.progress >= 1) {
      // An open service retires at its terminus. Never drive or interpolate
      // from the last stop back to a geographically different origin.
      if (!curve.closed && mesh.visible) {
        mesh.visible = false;
        bus.hold = 2;
      } else positionAtStop(bus, 0, false, false);
      return;
    }
    const stop = curve.visits[bus.nextStop];
    const previous = bus.progress;
    bus.progress = Math.min(stop.progress, previous + opts.busSpeed * (bus.speed ?? speed) * step / curve.length);
    if (bus.progress >= stop.progress) {
      bus.hold = 2;
      bus.nextStop++;
      if (bus.nextStop - 1 === bus.endStop || (bus.singleTrip && bus.progress === 1)) bus.paused = true;
    }
    placeBus(bus);
    const spin = (bus.progress - previous) * curve.length / mesh.userData.wheelRadius;
    for (const axle of mesh.userData.wheels) axle.rotation.x += spin;
  }

  function dispose() {
    group.traverse((obj) => {
      obj.geometry?.dispose();
      obj.material?.dispose();
    });
    ambient.traverse(obj => { obj.geometry?.dispose(); obj.material?.dispose(); });
    ambient.removeFromParent();
    group.removeFromParent();
  }

  return {
    group, services, ambient, traffic, selectShuttle, setTypeVisible, setStopsVisible, update, dispose,
    seekStop, setPlayback, journeyRide,
    setSpeed(rate) { if (Number.isFinite(rate) && rate > 0) speed = rate; },
    get activeBus() { return enabled ? ride || services.get(selected) : null; },
    get fleet() { return this.activeBus?.holder.visible ? [this.activeBus] : []; },
  };
}

export default createCampusRoutesLayer;
