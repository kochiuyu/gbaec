// Run with node tools/verify_chung_chi_stream.mjs. No WebGL context needed.
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import campus from '../data/cuhk-campus.json' with {type:'json'};
import { createSurfaces } from '../campus-surfaces.js';
import { addPondWalk } from '../landmarks/pond-walk.js';
import { terrainPatch } from '../receiving-hill.js';
import { SCALE, sceneToSurvey, surveyToScene } from '../landmarks/survey-building.js';
import { belowChungChiBank, chungChiValley, fitLittleBridge, nearChungChiWater } from '../landmarks/chung-chi-stream.js';

// Reproduce the 20 m parent mesh over the valley from the campus survey.
const {east0,south0,step,cols,elev}=campus.terrain;
const {height:base}=terrainPatch(190,2040,200,120,20,(e,s)=>{
  const u=(e-east0)/step, v=(s-south0)/step;
  const k=Math.floor(v)*cols+Math.floor(u);
  const row=i=>THREE.MathUtils.lerp(elev[i],elev[i+1],u%1);
  return (THREE.MathUtils.lerp(row(k),row(k+cols),v%1)-campus.hero.datumElevM)*SCALE;
});
const group=new THREE.Group();
const {height}=chungChiValley(THREE,group,base);
const mesh=group.getObjectByName('chung-chi-water');
for (const attr of Object.values(mesh.geometry.attributes)) assert(attr.array.every(Number.isFinite));
for (let i=0;i<=200;i++) {
  for (const [e,s] of [[190+i,2040],[190+i,2140],[190,2040+i/2],[390,2040+i/2]])
    assert(Math.abs(height(e,s)-base(e,s))<.0001,'Patch seam at '+[e,s]);
}

// A shoreline vertex must meet the terrain, while interior water must
// remain above its bed. Count triangle edges to distinguish the two.
const edges=new Map(), vertices=mesh.geometry.attributes.position;
for (let i=0;i<vertices.count;i++) {
  const x=vertices.getX(i), y=vertices.getY(i), z=vertices.getZ(i);
  const [e,s]=sceneToSurvey(x,z);
  assert(e>194 && e<379 && s>2045 && s<2132,'Spill at '+[e,s]);
  assert(y>=height(e,s)-.001,'Buried water at '+[e,s]);
  const j=i%3===2 ? i-2 : i+1;
  const key=[[x,y,z],[vertices.getX(j),vertices.getY(j),vertices.getZ(j)]].sort().join('/');
  if (edges.has(key)) edges.delete(key);
  else edges.set(key,[e,s,y]);
}
for (const [e,s,y] of edges.values())
  assert(Math.abs(height(e,s)-y)<.001,'Detached shoreline at '+[e,s]);

const ray=new THREE.Raycaster();
function water(e,s) {
  const [x,z]=surveyToScene(e,s);
  ray.set(new THREE.Vector3(x,60,z),new THREE.Vector3(0,-1,0));
  return ray.intersectObject(mesh)[0]?.point.y;
}
// Independent LandsD centreline checks on both sides of Chung Chi Road.
for (const run of [
  [[200,2052.4],[214,2060],[225,2062.7],[239,2063.3],[249.5,2063.8],[254,2064.8],
    [264,2069.2],[275,2077.3],[277.7,2085.5],[275,2094.6],[275.4,2098.1],
    [286.2,2106.9],[300,2109.6],[306,2109.3]],
  [[323,2111.3],[340,2111],[360,2113],[374,2123]],
]) {
  let previous=Infinity;
  for (let i=1;i<run.length;i++) {
    const [a,b]=run[i-1], [c,d]=run[i], n=Math.ceil(Math.hypot(c-a,d-b)*2);
    for (let j=0;j<=n;j++) {
      const e=a+(c-a)*j/n, s=b+(d-b)*j/n, h=water(e,s);
      assert(Number.isFinite(h) && h<=previous+.02,'Broken stream at '+[e,s,h,previous]);
      assert(nearChungChiWater(e,s) && belowChungChiBank(e,s,height(e,s)),'Walkable bed at '+[e,s]);
      previous=h;
    }
  }
}
for (let i=-5;i<=5;i++) {
  const e=313.7+.6*i, s=2111-.8*i;
  assert.equal(water(e,s),undefined,'Flooded road at '+[e,s]);
  assert(Math.abs(base(e,s)-height(e,s))<.001 && !belowChungChiBank(e,s,height(e,s)));
}
// Little Bridge runs south to north. Only its deck should be walkable over water.
const bridge=Array.from({length:21},(_,i)=>({d:i*.5*SCALE}));
fitLittleBridge(219389533,bridge);
for (const {d,y} of bridge) {
  const e=251.9, s=2072.5-d/SCALE;
  assert(y>height(e,s) && !belowChungChiBank(e,s,y),'Blocked Little Bridge at '+s);
}
assert(bridge[10].y>Math.max(bridge[0].y,bridge.at(-1).y),'Missing arch');
assert(!nearChungChiWater(325,2135),'Staff Club inside water buffer');
// The roof and rails must not become walking surfaces. Check the actual
// sloping path and the platform rather than just the declared deck height.
const surfaces=createSurfaces((x,z)=>{
  const [e,s]=sceneToSurvey(x,z);
  return height(e,s) ?? base(e,s);
});
addPondWalk(THREE,group,surfaces,[]);
const approach=[[377.39,2146.01],[378.34,2136.3],[359.56,2132.33],[357.01,2127.14],
  [356.18,2125.75],[355.22,2122.04],[353.17,2119.32],[353.25,2118.25]];
for (const side of [-.35,0,.35]) {
  let previous;
  for (let i=1;i<approach.length;i++) {
    const [a,b]=approach[i-1], [c,d]=approach[i], length=Math.hypot(c-a,d-b);
    const count=Math.ceil(length/.085);
    for (let j=0;j<=count;j++) {
      const e=a+(c-a)*j/count-(d-b)*side/length, s=b+(d-b)*j/count+(c-a)*side/length;
      const [x,z]=surveyToScene(e,s), y=surfaces.height(x,z,Infinity,'path');
      assert(Number.isFinite(y) && !belowChungChiBank(e,s,y),'Missing pond walk at '+[e,s]);
      assert(Math.abs(y-surfaces.height(x,z))<.001,'Obstructed pond walk at '+[e,s]);
      assert(previous===undefined || Math.abs(y-previous)<.18*SCALE,'High step at '+[e,s]);
      previous=y;
    }
  }
}
console.log('Chung Chi stream, pond, banks and crossings passed');
