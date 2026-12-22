/**
 * Toggleable CUHK walking and shuttle overlay for the explore-3d campus scene.
 * Scene coordinates match campus.js / Rev 91:
 *   scene_x = (east - 636) * 0.55
 *   scene_z = 50 + (south - 2529) * 0.55
 */

const DEFAULTS = {
  walkingRadius: 0.95,
  shuttleRadius: 1.28,
  stopRadius: 1.35,
  tubeSegments: 8,
  radialSegments: 7,
  walkingLift: 0.08,
  shuttleLift: 0.16,
};

function asColor(THREE, value, fallback) {
  if (value == null) return new THREE.Color(fallback);
  return new THREE.Color(value);
}

function pointsToVectors(THREE, points, lift) {
  return points.map((p) => new THREE.Vector3(p[0], p[1] + lift, p[2]));
}

function makeTube(THREE, points, color, radius, options) {
  const vectors = pointsToVectors(THREE, points, 0);
  const curve = new THREE.CatmullRomCurve3(vectors, false, 'catmullrom', 0.12);
  const tubular = Math.max(8, Math.min(options.tubeSegments * vectors.length, 640));
  const geo = new THREE.TubeGeometry(curve, tubular, radius, options.radialSegments, false);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.42,
    metalness: 0.08,
    emissive: color,
    emissiveIntensity: 0.12,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  return mesh;
}

function makeStopMarker(THREE, stop, color) {
  const group = new THREE.Group();
  group.name = 'stop-' + stop.id;
  const [x, y, z] = stop.pos;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.16, 3.4, 8),
    new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.55 })
  );
  pole.position.set(x, y + 1.7, z);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(DEFAULTS.stopRadius * 0.72, 14, 12),
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.38,
      metalness: 0.12,
      emissive: color,
      emissiveIntensity: 0.18,
    })
  );
  head.position.set(x, y + 3.55, z);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.12, 8, 20),
    new THREE.MeshStandardMaterial({ color, roughness: 0.45 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, y + 0.18, z);
  group.add(pole, head, ring);
  group.userData.stop = stop;
  return group;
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

/**
 * Build a campus-routes overlay.
 * @param {typeof import('three')} THREE
 * @param {object} routesData parsed cuhk-routes.json
 * @param {object} [options]
 * @returns {{
 *   group: THREE.Group,
 *   routes: object[],
 *   stops: object[],
 *   getRoute: Function,
 *   getStop: Function,
 *   setRouteVisible: Function,
 *   setTypeVisible: Function,
 *   setStopsVisible: Function,
 *   setAllVisible: Function,
 *   dispose: Function,
 * }}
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

  for (const route of routesData.routes) {
    const meta = routeMeta(route);
    routeIndex.set(route.id, meta);
    const color = asColor(THREE, route.color, route.type === 'shuttle' ? 0xc9a227 : 0xc46b2c);
    const radius = route.type === 'shuttle' ? opts.shuttleRadius : opts.walkingRadius;
    const lift = route.type === 'shuttle' ? opts.shuttleLift : opts.walkingLift;
    const lifted = (route.points || []).map((p) => [p[0], p[1] + lift, p[2]]);
    const holder = new THREE.Group();
    holder.name = 'route-' + route.id;
    holder.userData.route = meta;
    if (lifted.length >= 2) {
      holder.add(makeTube(THREE, lifted, color, radius, opts));
    }
    group.add(holder);
    routeGroups.set(route.id, holder);
  }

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
    stopRoot.add(marker);
    stopGroups.set(stop.id, marker);
  }
  group.add(stopRoot);

  function setRouteVisible(id, visible) {
    const holder = routeGroups.get(id);
    if (holder) holder.visible = !!visible;
  }

  function setTypeVisible(type, visible) {
    for (const route of routesData.routes) {
      if (route.type === type) setRouteVisible(route.id, visible);
    }
  }

  function setStopsVisible(visible) {
    stopRoot.visible = !!visible;
  }

  function setAllVisible(visible) {
    group.visible = !!visible;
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
    getRoute: (id) => routeIndex.get(id) || null,
    getStop: (id) => stopIndex.get(id) || null,
    setRouteVisible,
    setTypeVisible,
    setStopsVisible,
    setAllVisible,
    dispose,
  };
}

export default createCampusRoutesLayer;
