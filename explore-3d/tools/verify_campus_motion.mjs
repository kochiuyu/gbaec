// Node 22+. Sweep the full bodies, not just the axle coordinates.
import assert from 'node:assert/strict';
import { rankPoint, bays, islands, forecourt, fleet as schedule, period, createInterchange } from '../campus-motion.js';
import { Group } from '../vendor/three.module.min.js';

function hull({ x, z, yaw }, length, width) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b]) =>
    [x + a*s*length/2 + b*c*width/2, z + a*c*length/2 - b*s*width/2]);
}

// Most vehicles are well apart. Only project the hulls onto every edge
// normal when their bounds overlap, including any contact on an edge.
function bounds(ring) {
  const xs = ring.map(([x]) => x), zs = ring.map(([,z]) => z);
  return { ring, left:Math.min(...xs), right:Math.max(...xs), top:Math.min(...zs), bottom:Math.max(...zs) };
}

function separated(first,second) {
  if (first.right < second.left || second.right < first.left ||
      first.bottom < second.top || second.bottom < first.top) return true;
  const a = first.ring, b = second.ring;
  return [a,b].some(poly => poly.some(([x,z], i) => {
    const nx = z - poly[(i+1)%poly.length][1], nz = poly[(i+1)%poly.length][0] - x;
    const project = ([u,v]) => u*nx + v*nz;
    const p = a.map(project), q = b.map(project);
    return Math.max(...p) < Math.min(...q) || Math.max(...q) < Math.min(...p);
  }));
}

const sizes = [[6.06,1.55],[3.5,1.27],[6.06,1.55],[4.86,1.5],[2.64,1.07],[2.64,1.07]];
const fleet = schedule.map(() => {
  const mesh = new Group();
  mesh.userData.setDoor = (open,flash) => { mesh.userData.flash = flash; };
  return mesh;
});
const simulation = createInterchange(fleet);

function contains(ring,x,z) {
  let inside = false;
  for (let i=0,j=ring.length-1; i<ring.length; j=i++) {
    const [a,b] = ring[j], [u,v] = ring[i];
    if ((b>z) !== (v>z) && x < a + (u-a)*(z-b)/(v-b)) inside = !inside;
  }
  return inside;
}

// Lands Department 3D Pedestrian Network, in scene coordinates. The paths
// continue across the road at the noses. Check just the shared straight run.
// Comments give the last three digits of each 150008xxx pedestrian link.
for (const [id,path] of [
  [1, [[4.899,14.163],[7.082,14.683],[20.469,17.869]]], // 844, 827
  [3, [[3.089,16.689],[5.018,17.161],[22.944,21.537]]], // 970, 855
  [4, [[.499,23.307],[1.157,23.461],[31.395,30.632]]], // 712, 713
  [5, [[-11.646,24.501],[-.424,27.241],[1.157,27.627],[13.92,30.743],[23.232,33.148]]], // 590
  [6, [[-10.964,27.996],[19.538,35.812]]], // 572
  [7, [[-8.516,31.76],[17.018,38.294]]], // 463
  [8, [[-6.096,35.558],[11.898,40.175]]], // 554
]) {
  const xs = islands[id].map(([x]) => x);
  const start = Math.max(path[0][0], Math.min(...xs) + .5);
  const end = Math.min(path.at(-1)[0], Math.max(...xs) - .5);
  assert(end > start, 'Missing island ' + id);
  for (let i=0; i<80; i++) {
    const x = i===79 ? end : start + (end-start)*i/79;
    const j = path.findIndex(([u],k) => k>0 && u>=x);
    const [a,b] = path[j-1], [u,v] = path[j];
    const z = b+(v-b)*(x-a)/(u-a);
    assert(contains(islands[id],x,z), ['outside boarding kerb',id,x,z]);
  }
}

const origin = fleet.map(o => o.position.clone());
const previous = origin.map(p => p.clone());
const queues = fleet.map(() => new Set());
const stops = fleet.map(() => new Set());
const excursions = fleet.map(() => new Set());
// Measure intervals between actual departures, including the cyclic seam.
// 87K boards at the kerb and its roll out of the staging queue is excluded.
const fps = 60;
const kerbFrames = fleet.map(() => 0);
const cycles = fleet.map(o => ({ last:o.userData.boarding, lit:o.userData.flash, opening:0, clear:0, closing:0, hold:0, count:0, lastShut:null, pullAway:[], flashes:[], atStand:0 }));
const boarding = fleet.map(() => false);
const departures = new Map();
const kerbs = islands.map(bounds);
for (let frame=1; frame<=period*fps; frame++) {
  simulation.update(1/fps);
  const occupied = [...kerbs];
  for (const [i,mesh] of fleet.entries()) {
    const {x,z} = mesh.position;
    const polygon = hull({x,z,yaw:mesh.rotation.y}, ...sizes[schedule[i].profile]);
    const vehicle = bounds(polygon);
    for (const [j,body] of occupied.entries()) {
      assert(separated(body,vehicle), ['overlap',frame,i,j,x,z]);
    }
    occupied.push(vehicle);
    for (const [u,v] of polygon) {
      if (v>4) assert(contains(forecourt,u,v), ['off apron',frame,i,u,v]);
    }
    const ds = mesh.position.distanceTo(previous[i]);
    assert(ds < 8/fps, ['jump',frame,i,ds]);
    if (z>0) assert(ds<2.8/fps, ['apron speed',frame,i,ds*fps]);
    const {route,lane:rank} = schedule[i];
    const stopped = ds < 1e-7;
    const atStop = route === '87K' ? x < -16 && x > -17 && z > 21 && z <= 24
      : Math.abs(x - bays[rank].stop)<.3 && Math.abs(rankPoint(x,bays[rank].v)[1]-z)<.01;
    const cycle = cycles[i], door = mesh.userData.boarding;
    assert(door>=0 && door<=1 && Math.abs(door-cycle.last)<.025, ['door jump',frame,i]);
    if (door>0) {
      assert(route && stopped && atStop, ['opened outside boarding stop',frame,i]);
      if (!cycle.last) cycle.count++;
      if (door===1) cycle.clear++;
      else if (door>cycle.last) cycle.opening++;
      else cycle.closing++;
    }
    if (route==='87K' && stopped && Math.abs(x-bays[rank].stop)<.3) cycle.hold++;
    if (stopped && atStop) cycle.atStand++;
    if (mesh.userData.flash) {
      assert(stopped && atStop && route && schedule[i].profile!==1, ['flashing outside stop',i]);
      if (!cycle.lit) cycle.flashes.push(frame);
    }
    cycle.lit=mesh.userData.flash;
    if (!door && cycle.last) cycle.lastShut=frame;
    if (cycle.lastShut!==null && !stopped) {
      cycle.pullAway.push((frame-cycle.lastShut)/fps);
      cycle.lastShut=null;
    }
    cycle.last=door;
    if (route && boarding[i] && !stopped) {
      if (!departures.has(route)) departures.set(route,[]);
      departures.get(route).push(frame);
    }
    boarding[i] = stopped && atStop;
    if (stopped) {
      if (route === '87K' && atStop) {
        kerbFrames[i]++;
        continue;
      }
      const lane = bays.findIndex(bay => Math.abs(rankPoint(x,bay.v)[1]-z) < .01);
      assert(lane >= 0, ['off stop',frame,i,x,z]);
      const step=lane<2?3.4:lane<4?4.2:7.1;
      const slot=Math.round((x-bays[lane].stop)/step);
      assert(Math.abs(x-bays[lane].stop-slot*step)<.3, ['queue drift',frame,i,x,z]);
      queues[i].add(slot);
      stops[i].add(lane);
    }
    if (x > 80) excursions[i].add('roundabout');
    if (z < -20 && z > -30) excursions[i].add(z > previous[i].z ? 'in' : 'out');
    previous[i].copy(mesh.position);
  }
}
for (const [i,mesh] of fleet.entries()) {
  assert(mesh.position.distanceTo(origin[i]) < .001);
  assert.equal(excursions[i].size,3);
  assert.deepEqual([...stops[i]], [schedule[i].lane]);
  const lane = [...stops[i]][0], profile = schedule[i].profile;
  const slots = lane === 4 ? [0] : profile===1 || schedule[i].route==='87K' ? [0,1] : [0,1,2];
  assert.deepEqual([...queues[i]].sort(), slots);
  const { count, opening, clear, closing, hold } = cycles[i];
  assert.equal(count, schedule[i].route ? 1 : 0);
  if (count) {
    const expected = profile===1 ? [1.5,24,1.5] : [1.2,16.2,2];
    [opening,clear,closing].forEach((n,k) => assert(Math.abs(n/fps-expected[k])<.05,
      ['boarding phase',i,k,n/fps]));
    const [delay] = cycles[i].pullAway;
    assert(Math.abs(delay-(profile===1?1.5:2.2))<.05,['pull-away delay',i,delay]);
  }
  if (schedule[i].route==='272K') assert(cycles[i].atStand/fps>=48, '272K stand time');
  if (schedule[i].route==='289K') assert(cycles[i].atStand/fps>=31, '289K stand time');
  const flashes=cycles[i].flashes;
  if (count && profile!==1) {
    assert.equal(flashes.length,19, 'one KMB boarding sequence');
    // Intervals do not include the long time the vehicle is off the stand.
    const gaps=flashes.map((t,k)=>(t-(flashes[k-1] ?? flashes.at(-1)-period*fps))/fps);
    assert.equal(gaps.filter(dt=>Math.abs(dt-1.15)<.03).length,18,'KMB flashes');
  } else assert.equal(flashes.length,0);
  if (schedule[i].route === '87K') {
    assert(hold/fps>=23,'87K CYT layover');
    assert(Math.abs(kerbFrames[i]/fps-22)<.05,'87K boarding time');
  }
  assert(profile >= 4 ? lane === 5-profile : profile === 1 ? [2,3].includes(lane) : lane >= 4);
}
for (const [route,minutes] of Object.entries({
  '807K':[6,6,8], '807A':[6,6,8], '289K':[20], '272K':[5,5,5,5], '272A':[10,10], '87K':[10,10],
})) {
  const times=departures.get(route);
  assert.equal(times?.length,minutes.length,route);
  const intervals=times.map((t,i)=>((times[i+1] ?? times[0]+period*fps)-t)/fps).sort((a,b)=>a-b);
  minutes.forEach((m,i)=>assert(Math.abs(intervals[i]-m*60/4)<.05, [route,intervals]));
}
assert.deepEqual(bays.map((_,i) => schedule.find(v => v.lane === i).route),
  [undefined, undefined, '807K', '807A', '289K', '272K', '272A']);
assert.equal(new Set(stops.flatMap(s => [...s])).size,7);
console.log('PASS full fleet cycle, seven loading lanes, 87K kerb, roundabout, swept bodies and shelter clearance');
