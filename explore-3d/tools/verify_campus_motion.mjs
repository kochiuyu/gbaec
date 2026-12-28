// Node 22+. Sweep the full bodies, not just the axle coordinates.
import assert from 'node:assert/strict';
import { bays, forecourt, fleet as schedule, period, createInterchange } from '../campus-motion.js';
import { Group } from '../vendor/three.module.min.js';

function hull({ x, z, yaw }, length, width) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b]) =>
    [x + a*s*length/2 + b*c*width/2, z + a*c*length/2 - b*s*width/2]);
}

function separated(a,b) {
  return [a,b].some(poly => poly.slice(0,2).some(([x,z], i) => {
    const nx = z - poly[i+1][1], nz = poly[i+1][0] - x;
    const project = ([u,v]) => u*nx + v*nz;
    const p = a.map(project), q = b.map(project);
    return Math.max(...p) < Math.min(...q) || Math.max(...q) < Math.min(...p);
  }));
}

const sizes = [[6.06,1.55],[3.5,1.27],[6.06,1.55],[4.86,1.5],[2.64,1.07],[2.64,1.07]];
const fleet = schedule.map(() => new Group());
const simulation = createInterchange(fleet);
const islands = bays.map(({z,slope}) => hull({x:6,z:z+slope+2.05,yaw:-Math.atan(slope)},1.52,20));
function onApron(x,z) {
  let inside = false;
  for (let i=1; i<forecourt.length; i++) {
    const [a,b] = forecourt[i-1], [u,v] = forecourt[i];
    if ((b>z) !== (v>z) && x < a + (u-a)*(z-b)/(v-b)) inside = !inside;
  }
  return inside;
}

const origin = fleet.map(o => o.position.clone());
const previous = origin.map(p => p.clone());
const stops = fleet.map(() => new Set());
const excursions = fleet.map(() => new Set());
const fps = 60;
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
      if (v>4) assert(onApron(u,v), ['off apron',frame,i,u,v]);
    }
    const ds = mesh.position.distanceTo(previous[i]);
    assert(ds < 8/fps, ['jump',frame,i,ds]);
    if (ds < 1e-7) {
      const lane = bays.findIndex(bay => Math.abs(bay.z+(x-5)*bay.slope-z) < .01);
      assert(lane >= 0 && Math.abs(x-5) < 1, ['off stop',frame,i,x,z]);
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
  assert(profile >= 4 ? lane === profile-4 : profile === 1 ? lane === 2 : lane >= 3);
}
assert.equal(new Set(stops.flatMap(s => [...s])).size,5);
console.log('PASS full fleet cycle, five loading lanes, roundabout, swept bodies and shelter clearance');
