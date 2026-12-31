// Run with node tools/verify_library.mjs. Sample the finished geometry
// independently of the renderer and of the coordinates used to build it.
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createSurfaces } from '../campus-surfaces.js';
import { addLibraryCourt } from '../landmarks/library-court.js';
import { surveyToScene, SCALE } from '../landmarks/survey-building.js';

const group = new THREE.Group();
const surfaces = createSurfaces(() => 0);
// Two simple road strips give the kerbs finite edges. The full browser
// walk separately checks the junctions on the actual sloping roads.
const lanes = new THREE.BufferGeometry();
const vertices = [];
for (const e of [-28,-17]) {
  for (const [x,s] of [[-2.5,1699],[-2.5,1820],[2.5,1820],[-2.5,1699],[2.5,1820],[2.5,1699]]) {
    const [u,v]=surveyToScene(e+x,s);
    vertices.push(u,48,v);
  }
}
lanes.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
const asphalt=new THREE.Mesh(lanes);
asphalt.name='campus-roads';
group.add(asphalt);
surfaces.add(lanes,asphalt.name);
addLibraryCourt(THREE,group,surfaces,[]);
group.updateMatrixWorld(true);

const ray=new THREE.Raycaster();
ray.ray.direction.set(0,-1,0);
function section(name,e,s) {
  const [x,z]=surveyToScene(e,s);
  ray.ray.origin.set(x,80,z);
  const hits=ray.intersectObject(group.getObjectByName(name));
  assert(hits.length, 'Missing '+name+' at '+[e,s]);
  return hits.map(hit=>hit.point.y/SCALE+12);
}

// Check both rail tubes from the first to the last riser, including
// the horizontal landing. A wall cap cannot substitute for the grip.
for (const [s,sign] of [[1759.55,1],[1776.85,-1]]) {
  // Just outside the face, the ends of the grip still have to reach
  // the front wall and the inside of the upper landing respectively.
  for (const [x,z,y] of [[54.92,s-sign*.19,98.43],[61.32,s+sign*.01,100.84]]) {
    const ends=section('library-court-detail',x,z);
    assert(ends.some(h=>Math.abs(h-y)<.03),'Detached handrail end at '+[x,s]);
  }
  for (const [x,level] of [[55.39,97.85],[56.11,98.20],[57.85,98.72],
    [58.74,98.89],[59.46,99.24],[60.57,99.77]]) {
    const rail=section('library-court-detail',x,s+sign*.09);
    const wall=section('library-court-detail',x,s-sign*.15)[0];
    assert(Math.abs((rail[0]+rail.at(-1))/2-level-.90)<.05,'Rail height at '+[x,s]);
    assert(Math.abs(rail[0]-rail.at(-1)-.045)<.01,'Grip section at '+[x,s]);
    assert(Math.abs(wall-level-1.14)<.05,'Coping height at '+[x,s]);
  }
}

// Ensure all twelve beds stay low enough to see across the garden.
for (const e of [73.5,79.65,85.75,95.35,101.45,107.55]) {
  for (const s of [1761.62,1774.93]) {
    const top=section('library-gardens',e-1.82,s-1.5)[0];
    const pavement=section('library-court-terrace',e,s)[0];
    assert(Math.abs(top-pavement-.55)<.03,'Clipped hedge at '+[e,s]);
  }
}
// Compare both edges of the clear east walk with the centre. These
// are modelled tread counts, independent of the two surveyed flights.
for (const e of [-13,-12.05,-11.35]) {
  for (const [start,count] of [[1718,2],[1722.6,4],[1731.2,5],[1745.4,3],[1750.4,3],[1752.9,3]]) {
    let n=0, previous;
    for (let i=0;i<=50;i++) {
      const s=start+i*.04;
      const [x,z]=surveyToScene(e,s);
      const y=surfaces.height(x,z,Infinity,'campus-sidewalks')/SCALE+12;
      const top=section('library-boulevard-gardens',e,s)[0];
      assert(Math.abs(y-top)<.005,'Obstructed walking face at '+[e,s]);
      if (previous-y>.1) {
        assert(previous-y<.18,'High riser at '+[e,s]);
        n++;
      }
      previous=y;
    }
    assert.equal(n,count,'Short flight at '+[e,start]);
  }
}
for (const s of [1719.49,1733.95,1747.2]) {
  const hits=section('library-boulevard-gardens',-10.96,s);
  const y=surfaces.height(...surveyToScene(-12.05,s),Infinity,'campus-sidewalks')/SCALE+12;
  for (const h of [.69,.94])
    assert(hits.some(v=>Math.abs(v-y-h)<.04),'Missing Tin Ka Ping rail at '+[s,h]);
}
console.log('PASS library rails and copings, 12 hedge beds, 6 east flights and paired rails');
