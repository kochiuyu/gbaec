// Distances are in scene units. Always move along a measured path, including
// during braking. Integrate linear speed ramps so a long frame cannot overshoot.
export function stoppingRun(distance, seconds, ramp) {
  const ease = Math.min(seconds / 2, ramp);
  const speed = distance / (seconds - ease);
  return time => {
    if (time <= 0) return 0;
    if (time >= seconds) return distance;
    if (time < ease) return speed * time * time / (2 * ease);
    if (time > seconds - ease) return distance - speed * (seconds - time) ** 2 / (2 * ease);
    return speed * (time - ease / 2);
  };
}

// Round the layout once. The asphalt, kerbs, markings and vehicles all use
// these same chords, avoiding different splines at the tight eastern turn.
function circuit(corners) {
  let points = corners;
  for (let i = 0; i < 3; i++) {
    points = points.flatMap(([x,z], j) => {
      const [u,v] = points[(j + 1) % points.length];
      return [[.75*x+.25*u, .75*z+.25*v], [.25*x+.75*u, .25*z+.75*v]];
    });
  }
  points.push(points[0]);
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    const [x,z] = points[i], [u,v] = points[i - 1];
    lengths.push(lengths[i - 1] + Math.hypot(x-u,z-v));
  }
  const length = lengths.at(-1);
  function at(distance) {
    const d = (distance % length + length) % length;
    let lo = 0, hi = lengths.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (lengths[mid] <= d) lo = mid;
      else hi = mid;
    }
    const t = (d - lengths[lo]) / (lengths[hi] - lengths[lo]);
    const [x,z] = points[lo], [u,v] = points[hi];
    return { x:x+t*(u-x), z:z+t*(v-z) };
  }
  function pose(d, wheelbase = 1) {
    const a = at(d - wheelbase/2), b = at(d + wheelbase/2);
    return { x:(a.x+b.x)/2, z:(a.z+b.z)/2, yaw:Math.atan2(b.x-a.x,b.z-a.z) };
  }
  return { length, points, pose };
}

// University Station, east of Exit B. Follow the north service road and
// rounded east return from the Lands Department aerial. The south leg stays
// inside the model's covered CYT approach, which is closer than in the photo.
export const busRoad = circuit([
  [-12.3,9.2], [-9.6,4.4], [-5,2.4], [0,3.15], [17,7.15], [31,10.6],
  [37.8,13.5], [38.1,20.5], [34,26.5], [29,32.7], [24,34.8],
  [16,30.0], [11,29.23], [-5,29.25], [-13.6,26.2], [-16.8,19], [-15.2,13],
]);
export const taxiRoad = circuit([
  [-8,10.6], [-3,6.5], [6,8.7], [22,12.6], [28.5,14.3], [30.5,18.6],
  [27,21.6], [18,19.45], [1,15.3], [-6,13.6],
]);

// Each taxi advances a car length, waits, and then pulls out individually.
// Use equal headways within each circuit. There is no jump at the wrap.
const taxiPitch = 3.55;
export const rank = 70;
const advance = stoppingRun(taxiPitch, 3.4, 1.3);
const circulate = stoppingRun(taxiRoad.length - 3 * taxiPitch, 22.5, 3);
export function taxiDistance(time) {
  const t = time % 45;
  // Split the free leg's wait between pickup and the back of the queue.
  // Through the short east hairpin, ease off then recover on the straight.
  if (t < 24.5) {
    const d = circulate(t - 2);
    const turn = taxiRoad.length - rank + 39;
    const u = (d - turn) / 13;
    const delay = Math.abs(u) < 1 ? 6 * u * (1 - u*u) ** 2 : 0;
    return rank + d - delay;
  }
  const slot = Math.floor((t - 22.5) / 7.5);
  return rank - (3 - slot) * taxiPitch + advance(t % 7.5 - 4.1);
}

export const platforms = [34, 101];
const [north, south] = platforms;
const outbound = stoppingRun(south - north, 24, 3);
const inbound = stoppingRun(busRoad.length - south + north, 26, 3);
export function busDistance(time) {
  const t = time % 60;
  return t < 29 ? north + outbound(t - 5) : south + inbound(t - 34);
}

export function createInterchange(vehicles) {
  let elapsed = 0;
  const update = dt => {
    elapsed = (elapsed + dt) % 180;
    for (const [i, vehicle] of vehicles.entries()) {
      const { taxi, wheelbase } = vehicle.userData;
      const d = taxi ? taxiDistance(elapsed + (i - 4) * 7.5 + 0.8) : busDistance(elapsed + i * 15 + 2);
      const { x, z, yaw } = (taxi ? taxiRoad : busRoad).pose(d, wheelbase);
      vehicle.position.set(x, .16, z);
      vehicle.rotation.y = yaw;
    }
  };
  update(0);
  return { vehicles, update };
}

// A taxi at the campus scale is only a few pixels long. Keep recognisable
// liveries in a single draw, loading the detailed meshes onto the GPU only
// when the station is close enough for mirrors and wheel arches to show.
export function addFleetDetail(THREE, vehicles, batch) {
  const profiles = [
    [10.8, 2.44, 4.46, 0x28b850, 0x38c960],
    [6.2, 2, 2.36, 0xf5f2e9, 0x1ea866],
    [10.8, 2.44, 4.46, 0xcfb98b, 0xdccaa2],
    [8.6, 2.38, 3.1, 0xcfb98b, 0xdccaa2],
    [4.6, 1.72, 1.55, 0xc81e24, 0xe2e8ec],
    [4.6, 1.72, 1.55, 0x168a46, 0xe2e8ec],
  ];
  const views = new Map();
  function silhouette(index) {
    const group = new THREE.Group();
    const [length, width, height, paint, roof] = profiles[index];
    const cab = index >= 4;
    const side = cab ? .9 : 1.08;
    const windowLength = cab ? 2.6 : length;
    function panel(color, w, h, d, y) {
      const part = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), new THREE.MeshStandardMaterial({ color }));
      part.position.y = y;
      part.castShadow = part.receiveShadow = true;
      group.add(part);
    }
    panel(0x222730, width * .9, .32, length * .88, .18);
    panel(paint, width, side - .28, length, (side + .28) / 2);
    panel(0x20343f, width * .97, height - side - .17, windowLength, (height + side - .17) / 2);
    if (height > 4) panel(paint, width, .54, length, 2.55);
    panel(roof, width, .19, windowLength, height - .09);
    if (cab) panel(0xffe8bf, .76, .2, .27, height + .1);
    batch(group);
    return group;
  }
  vehicles.forEach((vehicle, i) => {
    const profile = i < 4 ? i : 4 + Number((i-4) % 3 === 1);
    if (!views.has(profile)) views.set(profile, silhouette(profile));
    const close = new THREE.Group();
    close.add(...vehicle.children.slice());
    const lod = new THREE.LOD();
    lod.addLevel(close, 0);
    lod.addLevel(views.get(profile).clone(), 105, .08);
    vehicle.add(lod);
  });
}
