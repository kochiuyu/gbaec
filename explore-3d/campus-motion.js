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
  [17,7.15],
];

// The loading lanes run 0.24 south per unit east in the Lands Department
// orthophoto. Use the intercept v at x=0 for paving, furniture and vehicles.
export const rankPoint = (x,v) => [x,v+.24*x];
export const bays = [
  { v:11.6, stop:6.25,  entry:[[24,4],[25.7,7.9],[24.9,11.6]], leave:[[1,11.6],[-4,14.5],[-10.8,15.1],[-12.5,11]] },
  { v:14.8, stop:6.7,  entry:[[26,4],[27,10],[27,14.8]], leave:[[1,14.8],[-4,15.28],[-12.1,15.62],[-13.3,11]] },
  { v:25.05, stop:-5,  entry:[[36,17],[35,25.05]], leave:[[-14,25.05],[-15.7,20],[-13.55,12.25]] },
  { v:28.775, stop:-5,  entry:[[34,19],[29,28.775]], leave:[[-15,28.775],[-16.3,21],[-13.55,12.25]] },
  { v:32.15, stop:-2,  entry:[[34,20],[31,32.15]], leave:[[-15.5,32.15],[-16.5,22],[-13.55,12.25]] },
  { v:35.45, stop:-2,  entry:[[35,21],[29,35.45]], leave:[[-14.8,34.8],[-16.9,25],[-13.55,12.25]] },
  { v:38.85, stop:-2,  entry:[[35,22],[28,33],[19,38.85]], leave:[[-10,38.85],[-16.3,32],[-16.8,24],[-13.55,12.25]] },
];

// The green splitter, taxi queue, shared pedestrian peninsula and narrow
// boarding islands. All polygons are convex so clearance tests can sweep
// the actual vehicle bodies against the same outlines used for rendering.
function island(start,end,v,width) {
  const r=width/2;
  return [[start,v-.17],[start+.35,v-r],[end-.35,v-r],[end,v-.17],
    [end,v+.17],[end-.35,v+r],[start+.35,v+r],[start,v+.17]];
}
export const islands = [
  [[-10,10],[-8.8,7.4],[-6,6.45],[4.2,6.45],[.25,10.4],[-5,13.1],[-8,13.25],[-9.65,12.2]],
  island(4,20,13.2,1.24),
  [[-13.55,20.65],[-12.9,18.6],[-11.45,17.9],[-7.15,16.8],[-5.9,17.7],[-5.9,23.8],
    [-10.8,23.9],[-12.6,23.2]],
  // Taxi kerb and the central pick-up lane meet the head of the peninsula.
  island(-1,20.3,16.18,1.04),
  island(-6.65,30.15,22.09,3.6),
  island(-9.85,22.5,27.1,1.29),
  island(-9.55,19.5,30.45,1.34),
  island(-7.2,16.5,33.85,1.23),
  island(-5,12.2,37.05,1.17),
].map(ring=>ring.map(p=>rankPoint(...p)));
// East splitter 1230631550, in scene coordinates.
islands.push([[28.1,12.8],[33.4,13.9],[36.2,16.7],[36.9,20.7],[34,22.8],[29.9,20.8],[28.1,15.7]]);

export const forecourt = circuit([
  [-4,2.5],[-4.8,1.45],[-.1,1.45],[1,1.55],[18,5.45],[33,9],
  [40.3,12.4],[41,20],[37,30],[32,41.6],[25,45.8],[18,45.6],[13,43.8],[5,41.2],
  [-6,39.3],[-11,37.9],[-16.7,32.4],[-18.4,25],[-18.4,18],[-17.7,14],
  [-13,6],[-12.8,1.6],[-9.45,1.6],[-9.1,4.4],[-6.5,4],
]).points;
// One weekday morning frequency sample (08:48 HKT), compressed fourfold.
// The 20 minute sample has four 272K departures, two each for 272A and
// 87K, and one for 289K. Only intervals are compressed. The vehicles still
// accelerate, turn and brake in local scene metres. See BRIDGES.md.
export const period = 300;
// Seconds at the front door, independent of the compressed service clock.
// Split dwell into independent phases. The KMB clip shows a 2.2 s
// pause after the doors shut. Station photos 23 s apart show the same
// minibus open. The 24 s allowance is an estimate (see BRIDGES.md).
function boardingCycle(settle, opening, clear, closing, departure) {
  const dwell = settle + opening + clear + closing + departure;
  return { dwell, settle, opening, closing, departure };
}
const bus = boardingCycle(.4, 1.2, 16.2, 2, 2.2);
const minibus = boardingCycle(.5, 1.5, 24, 1.5, 1.5);
function doorPosition(age, cycle) {
  const opening = (age-cycle.settle)/cycle.opening;
  const closing = (cycle.dwell-cycle.departure-age)/cycle.closing;
  const f = Math.max(0, Math.min(1, opening, closing));
  return f*f*(3-2*f);
}

// Move the 87K up from its closed-door hold at CYT early enough to
// preserve the departure at the covered kerb and the following merge.
// Keep the approach plus the layover in sync with the 272A departure.
const kerbLead = 88 - bus.dwell;
const ranks = [
  {profile:5, pitch:3.4, first:29, slots:2, times:[0,75,150,225]},
  {profile:4, pitch:3.4, first:42, slots:2, times:[0,75,150,225]},
  {profile:1, pitch:4.2, first:109, slots:1, times:[0,90,210], route:'807K'},
  {profile:1, pitch:4.2, first:122, slots:1, times:[0,120,210], route:'807A'},
  {profile:0, pitch:7.1, first:90, slots:0, times:[0], route:'289K'},
  {profile:2, pitch:7.1, first:3, slots:2, times:[0,75,150,225], route:'272K'},
  {profile:3, pitch:7.1, first:56, slots:2, times:[0,kerbLead,150,150+kerbLead], route:'272A'},
];

// Each vehicle returns to the back and advances when its own predecessors
// leave. 87K shares the outer staging lane and boards at the covered curve.
export const fleet = ranks.flatMap(({profile,first,times,route,slots},lane) =>
  times.map((time,i) => {
    const kerb = lane === 6 && i%2 === 1;
    const advances = [];
    for(let k=kerb ? 1 : slots;k>0;k--) {
      const preceding=times[(i-k+times.length)%times.length];
      // Drivers at the tail pull forward a little later than the front.
      advances.push((preceding-time+period)%period + 1.8*k);
    }
    return {
      profile:kerb ? 2 : profile, lane, route:kerb ? '87K' : route,
      departure:(first+time)%period, advances,
      wheelbase:profile>=4 ? 1.52 : profile===1 ? 1.91 : 3.32,
    };
  }));

// Limit speed by bend radius and leave enough distance to slow before a
// tighter curve. Integrating between adjacent samples keeps velocity
// continuous even across the join between the apron and Chak Cheung Street.
function drivingRun(path, start, end, taxi) {
  const n = Math.ceil((end-start)/.38);
  const step = (end-start)/n;
  const speeds = new Float64Array(n+1);
  const times = new Float64Array(n+1);
  const acceleration = taxi ? .91 : .67;
  const braking = taxi ? 1.06 : .80;
  for (let i=1;i<n;i++) {
    const s = start+step*i;
    const {x,z} = path.pose(s);
    const delta = path.pose(s+1).yaw-path.pose(s-1).yaw;
    const curvature = Math.abs(Math.sin(delta/2));
    const limit = z > -10 ? (taxi ? 2.72 : 2.32) : x>58 ? 3.6 : 6.1;
    speeds[i] = Math.min(limit, Math.sqrt(.88/Math.max(.001,curvature)),
      Math.sqrt(speeds[i-1]**2+2*step*acceleration));
  }
  for(let i=n-1;i>0;i--)
    speeds[i] = Math.min(speeds[i], Math.sqrt(speeds[i+1]**2+2*step*braking));
  for(let i=1;i<=n;i++) times[i] = times[i-1]+2*step/(speeds[i]+speeds[i-1]);
  return {
    duration:times[n],
    distance(t) {
      if (t<=0) return start;
      if (t>=times[n]) return end;
      let lo=0, hi=n;
      while(hi-lo>1) {
        const mid=(lo+hi)>>1;
        if(times[mid]<=t) lo=mid;
        else hi=mid;
      }
      const dt=t-times[lo];
      const a=(speeds[hi]-speeds[lo])/(times[hi]-times[lo]);
      return start+lo*step+dt*(speeds[lo]+.5*a*dt);
    },
  };
}

function service({v,stop,entry,leave},lane) {
  const axis = x => rankPoint(x,v);
  const side = points => points.map(p=>rankPoint(...p));
  // The taxi ranks turn before the eastern planted island. All the
  // larger vehicles go around the harbour side and cross the yellow box.
  const east = lane<2 ? [] : [[30,10.35],[37.5,12],[39.2,16.7],[37.3,23]];
  const path = circuit([axis(stop+4),axis(stop),axis(stop-4),...side(leave),
    [-11.6,8], ...outside, ...east, ...side(entry),axis(16),axis(11)]);
  // Anchor the timetable to the actual boarding position, in the straight
  // section between the two fans. Transit time varies with circuit length.
  const start = path.points.findIndex(([x,z]) => x <= stop && Math.abs(z-.24*x-v) < .01);
  // Place the rear of the returning queue on the straight part of the rank.
  const {pitch,slots} = ranks[lane];
  const spacing = Math.hypot(...rankPoint(pitch,0));
  const origin = path.lengths[start], back = origin+path.length-slots*spacing;
  const run = drivingRun(path,origin,back,lane<2);
  const advance = stoppingRun(spacing,lane<2 ? 4 : lane<4 ? 5 : 7,1.5);
  let approach, onward;
  if (lane===6) {
    const k=path.points.findIndex(([x,z])=>x< -16 && z<24);
    const boarding=path.lengths[k];
    approach=drivingRun(path,origin,boarding,false);
    // The extra boarding stop lets the queue advance once before the
    // 87K returns. Its first target is one place nearer the head.
    onward=drivingRun(path,boarding,back+spacing,false);
  }
  return (t,vehicle) => {
    const {route,wheelbase,advances,profile}=vehicle;
    const cycle = profile===1 ? minibus : bus;
    // In the straight ranks most of the wait is layover. Only open at
    // the head of the queue, shortly before the scheduled departure.
    let age=t-period+cycle.dwell, d;
    if(route==='87K') {
      age=t-approach.duration;
      const after=age-cycle.dwell;
      d=after<0 ? approach.distance(t) : onward.distance(after);
    } else d=run.distance(t);
    for(const at of advances) d+=advance(t-at);
    const pose=path.pose(d,wheelbase);
    pose.door=route ? doorPosition(age,cycle) : 0;
    // The kerbside lamps flash at about 1.15 s intervals in the KMB
    // clip. Tie them to the boarding stop, including the closed-door pause.
    pose.flash=cycle===bus && !!route && age>=.25 && age<cycle.dwell && (age-.25)%1.15<.55;
    return pose;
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
      const { x,z,yaw,door,flash } = services[lane](t,fleet[i]);
      vehicle.userData.boarding = door;
      vehicle.userData.setDoor?.(door,flash);
      const dx = Math.sin(yaw)*wheelbase/2, dz = Math.cos(yaw)*wheelbase/2;
      const front = height(x+dx,z+dz), rear = height(x-dx,z-dz);
      vehicle.position.set(x,(front+rear)/2,z);
      vehicle.rotation.set(-Math.atan2(front-rear,wheelbase),yaw,0,'YXZ');
    }
  }
  update(0);
  return { vehicles, period, update, setRoadHeight(sample) { height = sample; update(0); } };
}

// A taxi at the campus scale is only a few pixels long. Keep recognisable
// liveries in a single draw, loading the detailed meshes onto the GPU only
// when the station is close enough for mirrors and wheel arches to show.
export function addFleetDetail(THREE, vehicles, batch) {
  const profiles = [
    [10.8, 2.44, 4.46, 0xbe2330, 0xd23a3f],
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
