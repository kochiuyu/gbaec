// Node 22+. Sweep the full bodies, not just the axle coordinates.
import assert from 'node:assert/strict';
import { busDistance, taxiDistance, busRoad, taxiRoad, platforms, rank, createInterchange } from '../campus-motion.js';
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

const sizes = [[6.72,1.71],[3.87,1.4],[6.72,1.71],[5.38,1.65],...Array(6).fill([2.92,1.18])];
const fleet = sizes.map((_,i) => {
  const obj = new Group();
  obj.userData = { taxi:i>=4, wheelbase:i>=4 ? 1.68 : i===1 ? 2.12 : 3.68 };
  return obj;
});
const simulation = createInterchange(fleet);
const distances = [];
for (const [road,half,size,base] of [[busRoad,1.76,sizes[0],3.68],[taxiRoad,1.25,sizes[4],1.68]]) {
  const samples = Array.from({length: Math.ceil(road.length*10)},(_,i)=>road.pose(i/10,0));
  let farthest = 0;
  for (const [i] of samples.entries()) {
    const p = road.pose(i/10,base);
    for (const [x,z] of hull(p,...size)) {
      let best = Infinity;
      for (const q of samples) best = Math.min(best, (q.x-x)**2+(q.z-z)**2);
      farthest = Math.max(farthest, Math.sqrt(best));
    }
  }
  distances.push(farthest);
  assert(farthest < half, [road.length, farthest, half]);
}

const roofs = [[4,18.75],[8,23.1],[5.5,26.05]].map(([x,z]) => hull({x,z,yaw:-.19},1.55,16));
const parked = [[-4,19.3],[6.6,21.07],[7.6,24.76],[-2,23.0]].map(([x,z],i) =>
  hull({x,z,yaw:-Math.PI/2-.19},...sizes[[1,0,3,1][i]]));
const trees = Array.from({length:5},(_,i) => hull({x:3+i*3.5,z:13.4+(i-2)*3.5*.19,yaw:-.19},1.8,1.8));
for (let i=0;i<parked.length;i++) for (const r of roofs) assert(separated(parked[i],r), 'parked '+i);
for (let frame=0;frame<=5400;frame++) {
  simulation.update(1/30);
  const occupied = [...roofs,...parked,...trees];
  for (const [i,mesh] of fleet.entries()) {
    const {x,z} = mesh.position;
    const polygon = hull({x,z,yaw:mesh.rotation.y}, ...sizes[i]);
    for (const [j,body] of occupied.entries()) {
      assert(separated(body,polygon), [frame,i,j,x,z]);
    }
    occupied.push(polygon);
  }
}
assert.equal(busDistance(3),platforms[0]);
assert.equal(busDistance(32),platforms[1]);
assert.equal(taxiDistance(0),rank);
assert.equal(taxiDistance(1.99),rank);
assert.equal(taxiDistance(25),rank-3*3.55);
assert(taxiDistance(7.49) > rank);
console.log('PASS 180 s fleet cycle, station dwell, advancing rank and swept corners', distances);
