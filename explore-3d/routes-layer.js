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
  shuttleLift: 0.1,
  busCountPerRoute: 2,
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
  // Centripetal curves keep shuttle samples from overshooting into buildings.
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
  bus.scale.setScalar(1.28);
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
  bus.userData.wheelRadius = 0.32 * 1.28;

  return bus;
}

function routeMeta(route) {
  return {
    id: route.id,
    name: route.name,
    shortName: route.shortName || route.name,
    type: route.type,
    color: route.color,
    distanceM: route.distanceM,
    minutes: route.minutes,
    stops: (route.stops || []).slice(),
    official: route.official || null,
    note: route.note || '',
    pointCount: (route.points || []).length,
  };
}

function isClosedLoop(points) {
  if (!points || points.length < 4) return false;
  const a = points[0];
  const b = points[points.length - 1];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 2.4;
}

function sampleClearedRoute(THREE, points, closed, groundAt, clearPath, step) {
  const curve = makeCurve(THREE, points, closed, 'centripetal');
  const length = Math.max(1, curve.getLength());
  const steps = Math.max(16, Math.ceil(length / step));
  const draped = [];
  for (let i = 0; i <= steps; i++) {
    if (closed && i === steps) break;
    const u = closed ? (i / steps) : Math.min(1, i / steps);
    const point = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u);
    let x = point.x;
    let z = point.z;
    let y = groundAt(x, z, point.y);
    if (typeof clearPath === 'function') {
      const cleared = clearPath(x, y, z, tangent.x, tangent.z) || { x, z };
      x = cleared.x;
      z = cleared.z;
      y = groundAt(x, z, y);
    }
    draped.push([x, y, z]);
  }
  if (closed && draped.length) draped.push(draped[0].slice());
  return draped;
}

function drapeShuttleRoute(THREE, points, closed, groundAt, clearPath) {
  if (!points || points.length < 2 || typeof groundAt !== 'function') {
    return (points || []).map((p) => [p[0], p[1], p[2]]);
  }
  let draped = sampleClearedRoute(THREE, points, closed, groundAt, clearPath, 3.6);
  // One tighter pass catches curve overshoot without walking the loop off the road.
  draped = sampleClearedRoute(THREE, draped, closed, groundAt, clearPath, 2.2);
  return draped.length >= 2 ? draped : points.map((p) => [p[0], p[1], p[2]]);
}

/**
 * Build a campus-routes overlay.
 * @param {typeof import('three')} THREE
 * @param {object} routesData parsed cuhk-routes.json
 * @param {object} [options]
 */
export function createCampusRoutesLayer(THREE, routesData, options = {}) {
  if (!THREE) throw new Error('createCampusRoutesLayer requires the Three.js namespace');
  if (!routesData || !Array.isArray(routesData.routes)) {
    throw new Error('createCampusRoutesLayer requires cuhk-routes.json data');
  }
  const opts = { ...DEFAULTS, ...options };
  const group = new THREE.Group();
  group.name = 'cuhk-campus-routes';

  const routeGroups = new Map();
  const stopGroups = new Map();
  const routeIndex = new Map();
  const stopIndex = new Map();
  const shuttleFleet = [];
  const walkingTubes = [];
  const shuttleTubes = [];
  const lookTarget = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const orient = new THREE.Matrix4();

  const fleetRoot = new THREE.Group();
  fleetRoot.name = 'cuhk-shuttle-fleet';

  for (const route of routesData.routes) {
    const meta = routeMeta(route);
    routeIndex.set(route.id, meta);
    const color = asColor(THREE, route.color, route.type === 'shuttle' ? CUHK_GOLD : 0xc46b2c);
    const radius = route.type === 'shuttle' ? opts.shuttleRadius : opts.walkingRadius;
    const lift = route.type === 'shuttle' ? opts.shuttleLift : opts.walkingLift;
    const closed = route.type === 'shuttle' && isClosedLoop(route.points || []);
    const draped = route.type === 'shuttle'
      ? drapeShuttleRoute(THREE, route.points || [], closed, opts.groundAt, opts.clearPath)
      : (route.points || []);
    const lifted = draped.map((p) => [p[0], p[1] + lift, p[2]]);
    const holder = new THREE.Group();
    holder.name = 'route-' + route.id;
    holder.userData.route = meta;
    if (lifted.length >= 2) {
      const tube = makeTube(THREE, lifted, color, radius, opts, {
        walking: route.type === 'walking',
        closed,
        name: 'tube-' + route.id,
      });
      holder.add(tube);
      if (route.type === 'walking') walkingTubes.push(tube);
      else shuttleTubes.push(tube);

      if (route.type === 'shuttle') {
        const roadCurve = makeCurve(
          THREE,
          draped.map((p) => [p[0], p[1] + 0.02, p[2]]),
          closed,
          'centripetal'
        );
        const count = Math.max(1, opts.busCountPerRoute | 0);
        for (let i = 0; i < count; i++) {
          const bus = makeShuttleBus(THREE, route.id, i);
          // Keep one bus of each route waiting at the start so the fleet reads
          // immediately when Shuttles is toggled on. Offset routes so they do not stack.
          const routeSlot = Math.max(0, ['shuttle-1a-1b', 'shuttle-2', 'shuttle-3'].indexOf(route.id));
          const progress = i === 0
            ? 0.003 + routeSlot * 0.007
            : (0.46 + i * 0.22) % 1;
          fleetRoot.add(bus);
          shuttleFleet.push({
            mesh: bus,
            curve: roadCurve,
            closed,
            progress,
            startProgress: progress,
            hold: i === 0 ? 3.4 : 0,
            speed: opts.busSpeed * (0.92 + (i % 3) * 0.05),
            length: Math.max(1, roadCurve.getLength()),
            lastPos: new THREE.Vector3(),
            placed: false,
          });
        }
      }
    }
    group.add(holder);
    routeGroups.set(route.id, holder);
  }
  group.add(fleetRoot);

  const stopRoot = new THREE.Group();
  stopRoot.name = 'cuhk-route-stops';
  for (const stop of routesData.stops || []) {
    stopIndex.set(stop.id, stop);
    const serving = (stop.routes || [])
      .map((id) => routeIndex.get(id))
      .find(Boolean);
    const color = asColor(
      THREE,
      serving ? serving.color : stop.kind === 'shuttle' ? '#c9a227' : '#c46b2c',
      0xc46b2c
    );
    const marker = makeStopMarker(THREE, stop, color);
    stopRoot.add(marker.group);
    stopGroups.set(stop.id, marker);
  }
  group.add(stopRoot);

  function placeBus(entry) {
    const u = entry.closed ? ((entry.progress % 1) + 1) % 1 : Math.min(0.999, Math.max(0, entry.progress));
    const point = entry.curve.getPointAt(u);
    const tangent = entry.curve.getTangentAt(u).normalize();
    if (typeof opts.roadAt === 'function') {
      const road = opts.roadAt(point.x, point.z);
      if (road && Number.isFinite(road.tx) && Number.isFinite(road.tz)) {
        const along = tangent.x * road.tx + tangent.z * road.tz;
        const sign = along < 0 ? -1 : 1;
        tangent.set(road.tx * sign, 0, road.tz * sign).normalize();
      }
    }
    entry.mesh.position.copy(point);
    // Matrix4.lookAt uses the camera convention, so local -Z (the nose) follows the road.
    lookTarget.copy(point).add(tangent);
    orient.lookAt(point, lookTarget, up);
    entry.mesh.quaternion.setFromRotationMatrix(orient);
    const radius = entry.mesh.userData.wheelRadius || 0.34;
    const wheels = entry.mesh.userData.wheels || [];
    if (entry.placed) {
      const travelled = entry.lastPos.distanceTo(point);
      if (travelled > 1e-4 && travelled < 8) {
        const spin = travelled / radius;
        for (const axle of wheels) axle.rotation.x += spin;
      }
    }
    entry.lastPos.copy(point);
    entry.placed = true;
  }

  shuttleFleet.forEach(placeBus);

  function setRouteVisible(id, visible) {
    const holder = routeGroups.get(id);
    if (holder) holder.visible = !!visible;
  }

  function resetLeadBuses() {
    for (const entry of shuttleFleet) {
      if (entry.startProgress == null || entry.startProgress > 0.05) continue;
      entry.progress = entry.startProgress;
      entry.hold = 3.4;
      entry.placed = false;
      placeBus(entry);
    }
  }

  function setTypeVisible(type, visible) {
    for (const route of routesData.routes) {
      if (route.type === type) setRouteVisible(route.id, visible);
    }
    if (type === 'shuttle') {
      const turningOn = !!visible && !fleetRoot.visible;
      fleetRoot.visible = !!visible;
      if (turningOn) resetLeadBuses();
    }
  }

  function setStopsVisible(visible) {
    stopRoot.visible = !!visible;
  }

  function setAllVisible(visible) {
    group.visible = !!visible;
  }

  function update(dt, view = {}) {
    const t = view.time || 0;
    const camY = Number.isFinite(view.cameraY) ? view.cameraY : 0;
    const aerial = THREE.MathUtils.smoothstep(camY, opts.aerialStartY, opts.aerialFullY);
    const walkPulse = 0.18 + 0.1 * (0.5 + 0.5 * Math.sin(t * 0.0034));
    const shuttlePulse = 0.1 + 0.06 * (0.5 + 0.5 * Math.sin(t * 0.0022));
    walkingTubes.forEach((tube) => {
      tube.morphTargetInfluences[0] = aerial;
      tube.material.emissiveIntensity = walkPulse + 0.38 * aerial;
      tube.material.opacity = 0.94 + 0.06 * aerial;
    });
    shuttleTubes.forEach((tube) => {
      tube.morphTargetInfluences[0] = aerial;
      tube.material.opacity = 0.72 + 0.24 * aerial;
      tube.material.emissiveIntensity = shuttlePulse + 0.44 * aerial;
    });
    if (stopRoot.visible) {
      for (const { head, ring } of stopGroups.values()) {
        head.scale.setScalar(1 + 2.5 * aerial);
        head.material.emissiveIntensity = 0.18 + 0.4 * aerial;
        ring.scale.setScalar(1 + 1.3 * aerial);
      }
    }
    if (!fleetRoot.visible) return;
    const step = Math.max(0, Math.min(0.05, dt || 0.016));
    for (const entry of shuttleFleet) {
      if (entry.hold > 0) {
        entry.hold = Math.max(0, entry.hold - step);
        placeBus(entry);
        continue;
      }
      entry.progress += (entry.speed * step) / entry.length;
      if (entry.closed) entry.progress %= 1;
      else if (entry.progress > 1) entry.progress -= 1;
      placeBus(entry);
    }
  }

  function dispose() {
    group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m.dispose && m.dispose());
      }
    });
    if (group.parent) group.parent.remove(group);
  }

  return {
    group,
    routes: [...routeIndex.values()],
    stops: [...stopIndex.values()],
    frame: routesData.frame || null,
    fleet: shuttleFleet,
    getRoute: (id) => routeIndex.get(id) || null,
    getStop: (id) => stopIndex.get(id) || null,
    setRouteVisible,
    setTypeVisible,
    setStopsVisible,
    setAllVisible,
    update,
    dispose,
  };
}

export default createCampusRoutesLayer;
