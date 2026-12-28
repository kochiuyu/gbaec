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

// Round each corner with three passes of Chaikin subdivision.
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
  return { length, points, pose, lengths };
}

// The approach follows the two sides of Chak Cheung Street from the
// pedestrian refuge outside Exit B to the roundabout by the medical centre.
// Scene coordinates sampled from 33276973 and 230187897, northbound first.
const street = [
  [-9.4,-12.87],[-5.4,-27.8],[-.9,-43.8],[1.95,-48.9],[8.85,-55.8],
  [15,-60.1],[21,-61.9],[26.8,-62.94],[33,-61.8],[49,-59],[53.5,-58.45],
  [58.9,-61.75],[63,-62.3],
];
function streetLane(direction) {
  const points = street.map(([x,z], i) => {
    const [a,b] = street[Math.max(0,i-1)];
    const [u,v] = street[Math.min(street.length-1,i+1)];
    // Allow room for the rear overhang on the two outbound bends.
    const lane = direction < 0 ? .88 : x === 58.9 ? .37 : i >= 2 && i <= 7 ? .76 : .88;
    const scale = direction * lane / Math.hypot(v-b,u-a);
    return [x+(v-b)*scale, z-(u-a)*scale];
  });
  return direction > 0 ? points : points.reverse();
}
const outside = [
  [-11.1,2],[-11.85,-3],[-11.55,-6.6],[-10.8,-10],
  ...streetLane(1), [69.4,-64],[76,-65.25],[81,-64.4],[85.2,-60],[86,-54],
  [82,-48.6],[76.5,-46.6],[70.5,-50.8],
  // Exit clockwise onto the southern arm (230187894), then merge
  // before the bend. Returning via the entry would require a U-turn.
  [66.5,-53.2],[60,-55.1],[55,-56.98],
  ...streetLane(-1).slice(3), [-7.95,-10],[-6.35,-6],[-3.1,.7],[-.8,2.9],
  [17,7.15],[29,10],
];

// Westbound boarding lanes, north to south. The shelter and vehicle use
// the same axis. The split by taxi colour is illustrative.
export const bays = [
  { z:9.6, slope:.21, turn:[28,14.43], exit:[-11.25,6.18] },
  { z:13.45, slope:.21, turn:[29,18.49], exit:[-11.6,9.96] },
  { z:17.5, slope:.19, turn:[33,22.82], exit:[-13.6,13.97] },
  { z:21.65, slope:.16, turn:[31,25.81], exit:[-16,18.29] },
  { z:25.85, slope:.15, turn:[28,29.3], exit:[-14,23] },
];
export const forecourt = circuit([
  [-4,2.5],[-4.8,1.45],[-.1,1.45],[1,1.55],[18,5.45],[33,9],
  [40.3,12.4],[41.3,21.5],[35,29.6],[29,33.6],[17,30.8],[2,29.25],
  [-6,28],[-14.7,25.8],[-18.4,20],[-17.7,14],[-13,6],[-12.8,1.6],
  [-9.45,1.6],[-9.1,4.4],[-6.5,4],
]).points;
// Stagger the merges on both sides of the refuge. Each row is one
// vehicle, with its model profile, boarding lane and departure in seconds.
export const fleet = [
  [0,4,2], [1,2,13], [2,3,8], [3,4,62], [1,2,83], [0,3,71],
  [4,0,19], [5,1,30], [4,0,56], [5,1,76], [4,0,95], [5,1,113],
].map(([profile,lane,departure]) => ({
  profile, lane, departure, wheelbase: profile >= 4 ? 1.52 : profile === 1 ? 1.91 : 3.32,
}));
export const period = 120;
const travel = 87;

function service({z,slope,turn,exit}, lane) {
  const axis = x => [x,z+(x-5)*slope];
  const west = [
    [],
    [],
    [[-11.3,7]],
    [[-15.5,13],[-11.6,8]],
    [[-16.7,18],[-15.4,13],[-11.6,8]],
  ][lane];
  const east = [
    [[34.5,11.4],[33,15.65]],
    [[37.5,12.3],[36,19.96]],
    [[38.1,12.7],[38.6,20.5]],
    [[38.1,12.7],[38.6,20.5]],
    [[38.1,12.7],[38.6,20.5],[34,27]],
  ][lane];
  const path = circuit([axis(10), axis(0), axis(-4), exit, ...west,
    ...outside, ...east, turn, axis(18)]);
  // Anchor the timetable at the stop, independent of approach length.
  const start = path.points.findIndex(([x,v]) => x <= 5 && Math.abs(v-z) < 1);
  // Give the narrow turns and passenger crossings more time than the
  // open street. Interpolate the distance table before sampling each axle.
  const times = [0], distances = [0];
  const count = path.points.length - 1;
  for (let i=0; i<count; i++) {
    const k = (start+i) % count;
    const [x,v] = path.points[k];
    const ds = path.lengths[k+1]-path.lengths[k];
    const slow = Math.min(1, Math.max(0, (v+24)/22, (x-58)/17));
    times.push(times[i] + ds*(1 + .95*slow));
    distances.push(distances[i] + ds);
  }
  const run = stoppingRun(times[count], travel, 3);
  return (t,base) => {
    const cost = run(t);
    let lo = 0, hi = count;
    while (hi-lo > 1) {
      const mid = (hi+lo) >> 1;
      if (times[mid] <= cost) lo = mid;
      else hi = mid;
    }
    const f = (cost-times[lo]) / (times[hi]-times[lo]);
    return path.pose(path.lengths[start]+distances[lo]+f*(distances[hi]-distances[lo]),base);
  };
}

export function createInterchange(vehicles) {
  const services = bays.map(service);
  let elapsed = 0;
  let height = () => .16;
  function update(dt) {
    elapsed = (elapsed + dt) % period;
    for (const [i,vehicle] of vehicles.entries()) {
      const { departure, lane, wheelbase } = fleet[i];
      const t = (elapsed + period - departure) % period;
      const { x,z,yaw } = services[lane](t,wheelbase);
      const dx = Math.sin(yaw)*wheelbase/2, dz = Math.cos(yaw)*wheelbase/2;
      const front = height(x+dx,z+dz), rear = height(x-dx,z-dz);
      vehicle.position.set(x,(front+rear)/2,z);
      vehicle.rotation.set(-Math.atan2(front-rear,wheelbase),yaw,0,'YXZ');
    }
  }
  update(0);
  return { vehicles, update, setRoadHeight(sample) { height = sample; update(0); } };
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
    const { profile } = fleet[i];
    if (!views.has(profile)) views.set(profile, silhouette(profile));
    const close = new THREE.Group();
    close.add(...vehicle.children.slice());
    const lod = new THREE.LOD();
    lod.addLevel(close, 0);
    lod.addLevel(views.get(profile).clone(), 105, .08);
    vehicle.add(lod);
  });
}
