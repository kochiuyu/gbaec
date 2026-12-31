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
// Neither LandsD connector at the trail fork is a flight. Also check
// the pool approach above the ground and the breaks in the long descent.
for (const [x,z,u,v,level] of [
  [175.77,1861.93,178.88,1862.29,75.3],[178.88,1862.29,179.13,1863.94,75.3],
  [181.1,1874.29,181.34,1875.53,69.34],[183.24,1885.51,183.48,1886.75,64],
  [189.89,1902.32,191.42,1903.18,58.9],[127.48,1858.4,127.48,1870.28,90.04],
  [127.48,1873.5,127.48,1874.5,88.32],
]) {
  for (let j=0;j<=40;j++) {
    const p=surveyToScene(x+(u-x)*j/40,z+(v-z)*j/40);
    const h=surfaces.height(...p,Infinity,'steps')/SCALE+12;
    assert(Math.abs(h-level)<.001,'Uneven landing '+[x,z,j,h]);
  }
}

// Measure the built widths across the centre of each landing. A vertical
// ray through each rail must hit both tubes at the fitted separation.
const detail=group.getObjectByName('museum-detail');
const ray=new THREE.Raycaster();
for (const [x,z,u,v,width,level,centres=[.465,.9]] of [
  [148.52,1840.37,148.88,1840.85,1.25,89,[.5,.975]],
  [158.96,1849.49,159.96,1849.88,1.25,82.71],
  [181.1,1874.29,181.34,1875.53,1.35,69.34],
  [189.89,1902.32,191.42,1903.18,1.2,58.9],
  [127.48,1873.5,127.48,1874.5,1.66,88.32],
]) {
  const d=Math.hypot(u-x,v-z);
  for (const sign of [-1,1]) {
    const at=r=>surveyToScene((x+u)/2+sign*r*(v-z)/d,(z+v)/2-sign*r*(u-x)/d);
    const paved=r=>Number.isFinite(surfaces.height(...at(r),Infinity,'steps'));
    assert(paved(width/2-.02) && !paved(width/2+.02),'Stair width '+[x,z,sign]);
    const [e,s]=at(width/2-.055);
    ray.set(new THREE.Vector3(e,(level+1.2-12)*SCALE,s),new THREE.Vector3(0,-1,0));
    const hits=ray.intersectObject(detail).map(hit=>hit.point.y/SCALE+12-level);
    for (const centre of centres) {
      for (const r of [-.025,.025])
        assert(hits.some(h=>Math.abs(h-centre-r)<.006),'Missing rail '+[x,z,sign,centre,r,hits]);
    }
  }
}
assert.equal(graph.access['place-10'],graph.access['place-141']);
assert(!paths.links.some(l=>l.id==='place-10'));
for (let s=1824;s<1837;s+=.3) {
  assert.equal(surfaces.height(...surveyToScene(189.45,s),Infinity,'steps'),-Infinity);
}
console.log('PASS 83 + 85 hillside steps, 22 modelled pool steps, widths, handrails, landings and Art Museum arrival');
