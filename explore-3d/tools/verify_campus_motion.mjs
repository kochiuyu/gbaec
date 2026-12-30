// Node 22+. Sweep the full bodies, not just the axle coordinates.
import assert from 'node:assert/strict';
import { rankPoint, bays, islands, forecourt, fleet as schedule, period, createInterchange } from '../campus-motion.js';
import { Group } from '../vendor/three.module.min.js';

function hull({ x, z, yaw }, length, width) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b]) =>
    [x + a*s*length/2 + b*c*width/2, z + a*c*length/2 - b*s*width/2]);
}

function separated(a,b) {
  return [a,b].some(poly => poly.some(([x,z], i) => {
    const nx = z - poly[(i+1)%poly.length][1], nz = poly[(i+1)%poly.length][0] - x;
    const project = ([u,v]) => u*nx + v*nz;
    const p = a.map(project), q = b.map(project);
    return Math.max(...p) < Math.min(...q) || Math.max(...q) < Math.min(...p);
  }));
}

const sizes = [[6.06,1.55],[3.5,1.27],[6.06,1.55],[4.86,1.5],[2.64,1.07],[2.64,1.07]];
const fleet = schedule.map(() => new Group());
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
const fps = 60;
let kerbFrames = 0;
for (let frame=1; frame<=period*fps; frame++) {
  simulation.update(1/fps);
  const occupied = [...islands];
  for (const [i,mesh] of fleet.entries()) {
    const {x,z} = mesh.position;
    const polygon = hull({x,z,yaw:mesh.rotation.y}, ...sizes[schedule[i].profile]);
    for (const [j,body] of occupied.entries()) {
      assert(separated(body,polygon), ['overlap',frame,i,j,x,z]);
    }
    occupied.push(polygon);
    for (const [u,v] of polygon) {
      if (v>4) assert(contains(forecourt,u,v), ['off apron',frame,i,u,v]);
    }
    const ds = mesh.position.distanceTo(previous[i]);
    assert(ds < 8/fps, ['jump',frame,i,ds]);
    if (ds < 1e-7) {
      if (schedule[i].route === '87K' && x < -16 && x > -17 && z > 21 && z <= 24) {
        kerbFrames++;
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
  assert.deepEqual([...queues[i]].sort(), profile===1 ? [0,1,2] : [0,1]);
  assert(profile >= 4 ? lane === 5-profile : profile === 1 ? [2,3].includes(lane) : lane >= 4);
}
assert(Math.abs(kerbFrames/fps - 6) < .05, 'Missing 87K stop on the covered curve');
assert.deepEqual(bays.map((_,i) => schedule.find(v => v.lane === i).route),
  [undefined, undefined, '807K', '807A', '289K', '272K', '272A']);
assert.equal(new Set(stops.flatMap(s => [...s])).size,7);
console.log('PASS full fleet cycle, seven loading lanes, 87K kerb, roundabout, swept bodies and shelter clearance');
