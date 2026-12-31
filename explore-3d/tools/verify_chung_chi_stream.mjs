// Run with node tools/verify_chung_chi_stream.mjs. No WebGL context needed.
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import campus from '../data/cuhk-campus.json' with {type:'json'};
import { createSurfaces } from '../campus-surfaces.js';
import { addPondWalk } from '../landmarks/pond-walk.js';
import { terrainPatch } from '../receiving-hill.js';
import { SCALE, sceneToSurvey, surveyToScene } from '../landmarks/survey-building.js';
import { addStreamDetails, belowChungChiBank, chungChiValley, fitLittleBridge, nearChungChiWater } from '../landmarks/chung-chi-stream.js';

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
for (let e=190;e<=390;e++) for (let s=2040;s<=2160;s++)
  assert(Number.isFinite(height(e,s)),'Invalid dry or wet terrain at '+[e,s]);
for (let i=0;i<=240;i++) {
  for (const [e,s] of [[190+i*5/6,2040],[190+i*5/6,2160],[190,2040+i/2],[390,2040+i/2]])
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
// Check the relative fall that is common to both LiDAR epochs, and
// require one continuous waterline all the way under the shelter.
const fall=(water(242,2063.5)-water(249.5,2063.8))/SCALE;
assert(fall>1.6 && fall<2.3,'Wrong drop over the ledges');
const pool=water(361,2110);
const upstream=(water(200,2052.4)-water(239,2063.3))/SCALE;
assert(upstream>1.7 && upstream<2.3,'Wrong slope above Little Bridge');
assert(height(372,2122)<height(361,2110)-.4*SCALE,'Missing deeper eastern bed');
for (const p of [[351.8,2117.5],[353.17,2119.32],[354.6,2118.4],[374,2125]])
  assert(Math.abs(water(...p)-pool)<.0001,'Tilted pond at '+p);
for (let e=292;e<300;e+=.25) {
  const h=water(e,2108.5);
  assert(Math.abs(h-water(e,e<293.5 ? 2109.5 : 2110.5))<.001,'Sideways drop on the shoal at '+e);
  assert(Math.abs(h-water(e+.25,2108.5))<.1*SCALE,'Steep shoal at '+e);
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
assert(Math.abs((bridge[8].y-bridge[0].y)/SCALE-.84)<.13,'Southern slope differs from LandsD mesh');
assert(bridge[10].y>Math.max(bridge[0].y,bridge.at(-1).y),'Missing arch');
assert(!nearChungChiWater(325,2135),'Staff Club inside water buffer');
// The roof and rails must not become walking surfaces. Check the actual
// sloping path and the platform rather than just the declared deck height.
const surfaces=createSurfaces((x,z)=>{
  const [e,s]=sceneToSurvey(x,z);
  return height(e,s) ?? base(e,s);
});
const barriers=[];
addPondWalk(THREE,group,surfaces,barriers);
addStreamDetails(THREE,group,surfaces,barriers);
for (const item of group.children)
  assert(item.geometry.attributes.position.array.every(Number.isFinite),item.name);
// Check a vertex on each of the split slab, the two central wedges
// and the arch shoulders. Each side should cross the actual bed mesh
// and extend out of the water, even in the deeper part of the channel.
const details=group.getObjectByName('chung-chi-stream-details');
const stones=details.geometry.attributes.position;
for (const [e,s] of [[247.11,2064.36],[247.02,2063.60],[247.47,2062.93],
  [243.30,2062.04],[245.72,2061.14]]) {
  const [x,z]=surveyToScene(e,s);
  let low=Infinity, high=-Infinity;
  for (let i=0;i<stones.count;i++) {
    if (Math.abs(stones.getX(i)-x)>.001 || Math.abs(stones.getZ(i)-z)>.001) continue;
    low=Math.min(low,stones.getY(i));
    high=Math.max(high,stones.getY(i));
  }
  assert(low<height(e,s) && high>height(e,s),'Detached or buried stone '+[e,s,low,high]);
  const level=water(e,s);
  if (Number.isFinite(level)) assert(high>level,'Drowned rock shoulder '+[e,s]);
}
const rails=barriers.filter(r=>r.every(([x])=>x>251 && x<253) && Math.abs(r[2][1]-r[0][1])>9);
assert.equal(rails.length,2);
for (const r of rails) {
  const x=(r[0][0]+r[1][0])/2;
  assert(Math.abs(Math.abs(x-251.9)-.71)<.01,'Rail clear width');
  // Verify the top surface of the actual tube against the walking plane.
  const [u,v]=surveyToScene(x,2067.5);
  ray.set(new THREE.Vector3(u,bridge[10].y+1.6*SCALE,v),new THREE.Vector3(0,-1,0));
  const hit=ray.intersectObject(details)[0];
  assert(Math.abs((hit.point.y-bridge[10].y)/SCALE-1.01)<.012,'Bridge guard height');
  // Measure between posts, where the lower red tube is exposed.
  const [e,s]=surveyToScene(x,2068.5);
  ray.set(new THREE.Vector3(e,bridge[8].y+1.5*SCALE,s),new THREE.Vector3(0,-1,0));
  const profile=ray.intersectObject(details).map(h=>(h.point.y-bridge[8].y)/SCALE);
  for (const h of [.45-.036,.45+.036,.97-.04,.97+.04])
    assert(profile.some(y=>Math.abs(y-h)<.006),'Bridge tube section '+h);
}
const deck=surfaces.height(...surveyToScene(353.25,2118.25),Infinity,'path');
assert(Math.abs((deck-pool)/SCALE-1.30)<.01,'Changed shelter clearance');
for (const p of [[351.79,2119.17],[352.10,2116.98],[354.85,2117.36],[354.60,2119.54]]) {
  const floor=surfaces.height(...surveyToScene(...p),Infinity,'path');
  assert(Math.abs(floor-deck)<.001 && Math.abs(water(...p)-pool)<.001,'Shelter corner '+p);
}
// Start below the canopy for the two tubes on the narrow stone shelf.
const [shelfX,shelfZ]=surveyToScene(249.945,2066.425);
ray.set(new THREE.Vector3(shelfX,(44.5-12)*SCALE,shelfZ),new THREE.Vector3(0,-1,0));
const shelf=ray.intersectObject(details);
for (const h of [.43,.91]) {
  const centre=(42.87+h-12)*SCALE;
  for (const radius of [-.024,.024]) {
    assert(shelf.some(hit=>Math.abs(hit.point.y-centre-radius*SCALE)<.004),'Low guard tube section');
  }
}
// Start below the eaves to measure the north guard above the deck.
const [frontX,frontZ]=surveyToScene(353.475,2117.17);
ray.set(new THREE.Vector3(frontX,deck+1.65*SCALE,frontZ),new THREE.Vector3(0,-1,0));
const front=ray.intersectObject(group.getObjectByName('chung-chi-pond-walk'))[0];
assert(Math.abs((front.point.y-deck)/SCALE-1.048)<.01,'Pond guard height');
// Check the two terrain strips relative to the pond. The lawn rises
// eastwards, then falls steeply north and levels out at the shelter.
const approach=[[347.29,2147.29,11.48],[350.88,2150.89,11.59],[352.09,2150.29,11.72],
  [360.33,2146.78,14.69],[362.51,2146.67,14.62],[364.29,2145.36,14.58],
  [367.03,2144.57,14.51],[369.17,2144.57,14.48],[372.90,2145.16,14.46],
  [375.92,2146.27,14.44],[377.31,2146.64,14.44],[377.39,2146.01,14.44],
  [378.31,2136.71,9.69],[378.34,2136.30,9.69],[359.56,2132.33,8.80],
  [357.01,2127.14,8.20],[356.18,2125.75,8.20],[355.22,2122.04,8.20],
  [353.11,2119.37,8.20],[353.36,2118.25,8.20]];
for (const [e,s,h] of approach) {
  const y=surfaces.height(...surveyToScene(e,s),Infinity,'path');
  assert(Math.abs((y-pool)/SCALE-(h-6.9))<.025,'Pond route height at '+[e,s,h]);
}
// Independent half-metre CEDD returns on the exposed part of the descent.
for (const [x,s,h] of [[377.83,2141.53,12.36],[377.98,2140.04,11.5],[378.08,2139.04,10.91]]) {
  const y=surfaces.height(...surveyToScene(x,s),Infinity,'path');
  assert(Math.abs((y-pool)/SCALE-(h-6.9))<.2,'Eastern stair profile at '+s);
}
// Both pipes must clear both intermediate landings at the fitted height.
for (const [d,h] of [[2.2,12.53],[5.45,13.61]]) for (const w of [-.64,.64]) {
  const [e,s]=surveyToScene(352.09+.92*d+.392*w,2150.29-.392*d+.92*w);
  const floor=pool+(h-6.9)*SCALE;
  ray.set(new THREE.Vector3(e,floor+1.3*SCALE,s),new THREE.Vector3(0,-1,0));
  const hits=ray.intersectObject(group.getObjectByName('chung-chi-pond-walk'));
  for (const axis of [.49,.93]) for (const radius of [-.025,.025])
    assert(hits.some(r=>Math.abs((r.point.y-floor)/SCALE-axis-radius)<.005),'West stair guard '+[d,w,axis]);
}
for (const side of [-.35,0,.35]) {
  // Offset continuously around the corners. Independently offsetting
  // the ends of two links would teleport the walker across each turn.
  const route=approach.map(([e,s],i)=>{
    const [a,b]=approach[Math.max(0,i-1)], [c,d]=approach[Math.min(approach.length-1,i+1)];
    const scale=side/Math.hypot(c-a,d-b);
    return [e-(d-b)*scale,s+(c-a)*scale];
  });
  let previous;
  const drops=[], climbs=[];
  for (let i=1;i<approach.length;i++) {
    const [a,b]=route[i-1], [c,d]=route[i], length=Math.hypot(c-a,d-b);
    const count=Math.ceil(length/.085);
    for (let j=0;j<=count;j++) {
      const e=a+(c-a)*j/count, s=b+(d-b)*j/count;
      const [x,z]=surveyToScene(e,s), y=surfaces.height(x,z,Infinity,'path');
      assert(Number.isFinite(y) && !belowChungChiBank(e,s,y),'Missing pond walk at '+[e,s]);
      assert(Math.abs(y-surfaces.height(x,z))<.001,'Obstructed pond walk at '+[e,s]);
      assert(previous===undefined || Math.abs(y-previous)<.18*SCALE,'High step at '+[e,s]);
      if (previous-y>.1*SCALE) drops.push(e);
      if (y-previous>.1*SCALE) climbs.push(e);
      previous=y;
    }
  }
  // Photo and terrain fits. A downhill western walk would invert these.
  assert.deepEqual([climbs.filter(e=>e<354.1).length,climbs.filter(e=>e>=354.1 && e<357.1).length,
    climbs.filter(e=>e>=357.1 && e<361).length],[6,8,8],'West lawn flights');
  assert.equal(climbs.length,22,'Unexpected uphill step');
  assert.equal(drops.filter(e=>e>376).length,30,'East lawn descent');
  assert.equal(drops.length,30,'Unexpected step at foot or by shelter');
}
console.log('Chung Chi stream, pond, banks and crossings passed');
