// Regression for a tilted facade with two entrances and a solid floor between.
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { cutOpenings } from '../passage-openings.js';
import { createWalkWalls } from '../walk-walls.js';

const facade = new THREE.Group();
facade.position.set(-159, 24, -302);
facade.rotation.y = .13;
const geo = new THREE.BoxGeometry(14, 16, .3);
const wall = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({side: THREE.DoubleSide}));
facade.add(wall);
facade.updateMatrixWorld();
const openings = [18, 27].map(y => ({
  bounds: new THREE.Box3(new THREE.Vector3(-160,y,-303), new THREE.Vector3(-158,y+2.4,-301)),
  planes: [p=>p[0]+160, p=>-158-p[0], p=>p[2]+303, p=>-301-p[2], p=>p[1]-y, p=>y+2.4-p[1]],
}));
cutOpenings(THREE, facade, openings);
assert.notEqual(wall.geometry, geo);
assert.equal(geo.index.count, 36);
const {position,normal,uv} = wall.geometry.attributes;
for(const attr of [position,normal,uv]) {
  assert.equal(attr.count,position.count);
  assert(attr.array.every(Number.isFinite));
}
const blocked = createWalkWalls(THREE, [facade], new Set(), ()=>16);
const ray = new THREE.Raycaster();
for (const y of [16.1,18,22,27,30]) {
  for (const x of [-162,-160.4,-159.6,-159,-158.4,-157.6,-156]) {
    const solid = !(Math.abs(x+159)<1 && (y===18 || y===27));
    const z = -302 - (x+159)*Math.tan(facade.rotation.y);
    for (const h of [.65,1.62]) {
      ray.set(new THREE.Vector3(x,y+h,z-2), new THREE.Vector3(0,0,1));
      assert.equal(ray.intersectObject(wall).length>0,solid,'rendered facade '+[x,y,h]);
    }
    assert.equal(blocked(x,z-.15,y,y+1.62),solid,'collision '+[x,y]);
  }
}
console.log('PASS two openings, adjacent walls, intervening floors and shared geometry');
