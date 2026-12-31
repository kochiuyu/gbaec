// Walk the baked planner geometry over the actual step triangles. The
// browser suite also checks the adjoining kerbs, walls and input controls.
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createSurfaces } from '../campus-surfaces.js';
import { addMuseumWalk } from '../landmarks/museum-walk.js';
import { unitedTerrain } from '../landmarks/united-road.js';
import { surveyToScene, sceneToSurvey, SCALE } from '../landmarks/survey-building.js';
import graph from '../data/cuhk-walks.json' with {type:'json'};
import paths from '../data/cuhk-pedestrian.json' with {type:'json'};

const group=new THREE.Group();
group.userData.museumEdges=[];
const grade=unitedTerrain(()=>42,SCALE,12);
const surfaces=createSurfaces((x,z)=>grade.height(...sceneToSurvey(x,z)));
const stats={steps:0,stairs:0,length:0,features:[]};
addMuseumWalk(THREE,group,surfaces,[],stats);
for (const mesh of group.children) {
  assert(mesh.geometry.attributes.position.array.every(Number.isFinite),mesh.name);
}
for (const [id,start,end] of [[1379216538,75.3,89],[1379216539,57.3,75.3],[217710676,90.04,86.27]]) {
  const link=paths.links.find(l=>l.id===id);
  const path=link.nodes.map(i=>graph.nodes[i]);
  const sign=Math.sign(end-start);
  let previous=start,count=0;
  for (let i=1;i<path.length;i++) {
    const [x,z]=path[i-1], dx=path[i][0]-x,dz=path[i][1]-z;
    const n=Math.ceil(Math.hypot(dx,dz)/.05);
    for (let j=0;j<=n;j++) {
      const e=x+dx*j/n,s=z+dz*j/n, p=surveyToScene(e,s);
      const h=surfaces.height(...p,Infinity,'steps');
      assert(Number.isFinite(h) && h>=surfaces.terrain(...p), 'Missing or buried tread '+[id,e,s,h,surfaces.terrain(...p)]);
      const mpd=h/SCALE+12, rise=(mpd-previous)*sign;
      assert(rise>=-.001 && rise<.23,'Invalid rise '+[id,e,s,rise]);
      if (rise>.05) count++;
      previous=mpd;
    }
  }
  assert(Math.abs(previous-end)<.001);
  assert.equal(count,Number(link.step_count || 22));
  assert.equal(stats.features.find(f=>f[0]===id)[1],count);
}
assert.equal(graph.access['place-10'],graph.access['place-141']);
assert(!paths.links.some(l=>l.id==='place-10'));
for (let s=1824;s<1837;s+=.3) {
  assert.equal(surfaces.height(...surveyToScene(189.45,s),Infinity,'steps'),-Infinity);
}
console.log('PASS 83 + 85 hillside steps, 22 modelled pool steps and Art Museum arrival');
