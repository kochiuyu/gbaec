// Walk the baked planner geometry over the actual step triangles. The
// browser suite also checks the adjoining kerbs, walls and input controls.
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createSurfaces } from '../campus-surfaces.js';
import { addMuseumWalk } from '../landmarks/museum-walk.js';
import { createWalkWalls } from '../walk-walls.js';
import { buildLadyShaw } from '../landmarks/lady-shaw.js';
import { unitedTerrain } from '../landmarks/united-road.js';
import { harbourSite, surveyToScene, sceneToSurvey, SCALE } from '../landmarks/survey-building.js';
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
// A fin on the west sawtooth wall used to cut straight across a flight.
const site=harbourSite('lady-shaw-building','lady-shaw-building',[0,270]);
const stone=new THREE.MeshBasicMaterial();
const hall=buildLadyShaw(THREE,{stone,stoneDark:stone,lawn:stone},surfaces.terrain,site);
hall.updateMatrixWorld(true);
const wall=createWalkWalls(THREE,[hall],new Set(),surfaces.terrain);
function walkSteps(id,route,start,end,expected) {
  for (const d of [-.32,0,.32]) {
    // Sample both shoulders of the actual route without depending on
    // the stair builder's edge coordinates or its number of divisions.
    const path=route.map(([x,z],i)=>{
      const [a,b]=route[i-1] ?? route[i], [c,e]=route[i+1] ?? route[i];
      const k=d/Math.hypot(c-a,e-b);
      return [x+k*(e-b),z-k*(c-a)];
    });
    const sign=Math.sign(end-start);
    let previous=start,count=0;
    for (let i=1;i<path.length;i++) {
      const [x,z]=path[i-1], dx=path[i][0]-x,dz=path[i][1]-z;
      const n=Math.ceil(Math.hypot(dx,dz)/.05);
      for (let j=0;j<=n;j++) {
        const e=x+dx*j/n,s=z+dz*j/n, p=surveyToScene(e,s);
        const h=surfaces.height(...p,Infinity,'steps');
        assert(Number.isFinite(h) && h>=surfaces.terrain(...p), 'Missing or buried tread '+[id,e,s,h,surfaces.terrain(...p)]);
        assert(!wall(...p,h,h+1.62),'Blocked at '+[id,e,s]);
        const mpd=h/SCALE+12, rise=(mpd-previous)*sign;
        assert(rise>=-.001 && rise<.23,'Invalid rise '+[id,e,s,rise]);
        if (rise>.05) count++;
        previous=mpd;
      }
    }
    assert(Math.abs(previous-end)<.001);
    assert.equal(count,expected);
  }
}
for (const [id,start,end] of [[1379216538,75.3,89],[1379216539,57.3,75.3],[217710676,90.04,86.27]]) {
  const link=paths.links.find(l=>l.id===id);
  const route=link.nodes.map(i=>graph.nodes[i]);
  const expected=Number(link.step_count || 22);
  walkSteps(id,route,start,end,expected);
  assert.equal(stats.features.find(f=>f[0]===id)[1],expected);
}
// No graph links for these LandsD stairs. Test the walkable meshes
// from the avenue, including the turn out onto the lane at the top.
walkSteps('west corner',[[166.1,1831.33],[167.74,1829.91],[174.16,1825.28],
  [176.32,1825.28]],88.22,90.68,15);
walkSteps('Lady Shaw west',[[214.22,1836.45],[214.9,1833.35],[214.9,1826.53],
  [214.04,1823.03],[214.04,1817.1],[213.78,1814.36],
  [213.78,1792.22],[210.5,1792.22]],84.56,91.51,43);
walkSteps('Lady Shaw lower strip',[[214.88,1826.18],[215.90,1824.12],
  [215.90,1819]],86.84,86.89,0);
// CEDD 7-NE-22A samples across the split and along the gently rising
// 12 m upper walk. The lower branch must never snap up to the steps.
for (const [e,s,y] of [[214.35,1820.17,87.46],[215.85,1820.17,86.89],
  [214.35,1811.17,89.71],[214.35,1800.17,89.80]]) {
  const p=surveyToScene(e,s);
  const h=surfaces.height(...p,Infinity,'steps');
  assert(Math.abs(h/SCALE+12-y)<.04 && h>=surfaces.terrain(...p),'Survey level '+[e,s]);
}
// Neither LandsD connector at the trail fork is a flight. Also check
// the pool approach above the ground and the breaks in the long descent.
for (const [x,z,u,v,level] of [
  [214.04,1826.2,214.04,1823.3,86.84],[214.04,1821.5,214.04,1819.1,87.47],
  [175.77,1861.93,178.88,1862.29,75.3],[178.88,1862.29,179.13,1863.94,75.3],
  [180.13,1869.19,180.31,1870.13,72.28],[182.29,1880.53,182.48,1881.52,66.53],
  [184.61,1892.67,184.81,1893.76,61.8],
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

// Measure the built widths across the landings. A vertical
// ray through each rail must hit both tubes at the fitted separation.
const detail=group.getObjectByName('museum-detail');
const ray=new THREE.Raycaster();
function railHits([e,s],level) {
  ray.set(new THREE.Vector3(e,(level+1.2-12)*SCALE,s),new THREE.Vector3(0,-1,0));
  return ray.intersectObject(detail).map(hit=>hit.point.y/SCALE+12-level);
}
for (const [x,z,u,v,width,level,centres=[.52,.975],t=.5] of [
  [148.52,1840.37,149.08,1841.12,1.25,89,[.44,.975],.75],
  [158.96,1849.49,159.96,1849.88,1.25,82.71],
  [181.1,1874.29,181.34,1875.53,1.4,69.34],
  [189.89,1902.32,191.42,1903.18,1.25,58.9],
  [127.48,1873.5,127.48,1874.5,1.66,88.32,[.465,.90]],
]) {
  const d=Math.hypot(u-x,v-z);
  for (const sign of [-1,1]) {
    const at=r=>surveyToScene(x+(u-x)*t+sign*r*(v-z)/d,z+(v-z)*t-sign*r*(u-x)/d);
    const paved=r=>Number.isFinite(surfaces.height(...at(r),Infinity,'steps'));
    assert(paved(width/2-.02) && !paved(width/2+.02),'Stair width '+[x,z,sign]);
    const hits=railHits(at(width/2-.055),level);
    for (const centre of centres) {
      for (const r of [-.025,.025])
        assert(hits.some(h=>Math.abs(h-centre-r)<.006),'Missing rail '+[x,z,sign,centre,r,hits]);
    }
  }
}
// The rails stay on the two sides of the broad lower landing beside
// Lady Shaw. Its opening is clear for the entire flight to the avenue.
for (const sign of [-1,1]) {
  const hits=railHits(surveyToScene(214.90+sign*1.785,1828.30),86.36);
  assert(hits.some(h=>Math.abs(h-1.1)<.005),'Missing Lady Shaw grip '+sign);
  const flight=railHits(surveyToScene(214.90+sign*1.785,1831.62),85.65);
  const top=flight[0];
  for (const offset of [.14,.284,.428,.572,.716,.86]) {
    assert(flight.some(y=>Math.abs(top-y-offset)<.005),'Missing stair infill '+[sign,offset]);
  }
}
// Halfway between the grips a horizontal ray should pass through
// the open loop and meet its turned-down end 0.48 m from the post.
for (const sign of [-1,1]) {
  const [e,s]=surveyToScene(149.08+sign*.57*.8,1841.12-sign*.57*.6);
  const dir=new THREE.Vector3(-.6+sign*.044,0,-.8-sign*.033).normalize();
  ray.set(new THREE.Vector3(e,(89+.7-12)*SCALE,s),dir);
  const returnEnd=ray.intersectObject(detail).find(hit=>hit.distance>.1*SCALE);
  assert(returnEnd && Math.abs(returnEnd.distance/SCALE-(.48-.025))<.01,'Missing folded end '+sign);
}
// Check the slope as well as the landings. On each of the four runs
// find a nosing from the surface transition, then cast through both
// tubes. Their vertical sections are deeper than on the flat.
for (const [x,z,u,v] of [
  [179.13,1863.94,180.13,1869.19],[180.31,1870.13,181.1,1874.29],
  [181.34,1875.53,182.29,1880.53],[182.48,1881.52,183.24,1885.51],
]) {
  const d=Math.hypot(u-x,v-z), dx=(u-x)/d, dz=(v-z)/d;
  const at=(t,r=0)=>surveyToScene(x+t*dx-r*dz,z+t*dz+r*dx);
  const level=t=>surfaces.height(...at(t),Infinity,'steps')/SCALE+12;
  let t=d*.4;
  while (t<d && level(t)-level(t+.005)<.1) t+=.005;
  assert(t<d,'Missing nosing '+[x,z]);
  for (const r of [-.645,.645]) {
    const hits=railHits(at(t,r),level(t));
    for (const centre of [.52,.975]) {
      const ends=hits.filter(h=>Math.abs(h-centre)<.04);
      assert(ends.length>=2 && Math.abs((Math.max(...ends)+Math.min(...ends))/2-centre)<.008,
        'Wrong grip height above nosing '+[x,z,t,r,hits]);
    }
  }
}
assert.equal(graph.access['place-10'],graph.access['place-141']);
assert(!paths.links.some(l=>l.id==='place-10'));
for (let s=1824;s<1837;s+=.3) {
  assert.equal(surfaces.height(...surveyToScene(189.45,s),Infinity,'steps'),-Infinity);
}
console.log('PASS 83 + 85 hillside steps, 22 modelled pool steps, both museum side stairs, widths, handrails, landings and Art Museum arrival');
