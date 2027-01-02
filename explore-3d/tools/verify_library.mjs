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
// The bend at the Leung Kau Kui entrance descends towards the
// Fung King Hey drive. Sample the landed stairs separately from its grade.
for (const [e,s] of [[-162,1688],[-162,1703],[-156,1703],[-162,1688],[-156,1703],[-156,1688]]) {
  const [x,z]=surveyToScene(e,s);
  vertices.push(x,(114.94-.091*(s-1696)-12)*SCALE,z);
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
  for (const [x,z,y] of [[54.92,s-sign*.19,98.43],[61.12,s+sign*.01,100.84]]) {
    const ends=section('library-court-detail',x,z);
    assert(ends.some(h=>Math.abs(h-y)<.03),'Detached handrail end at '+[x,s]);
  }
  // The under-grip brackets cross the gap between the wall and tube.
  // Probe midway across that gap, away from the rail and screw plates.
  for (const e of [55.09,56.12,57.13,57.78,58.52,59.33,60.13,60.9]) {
    const bracket=section('library-court-detail',e,s+sign*.045);
    const grip=section('library-court-detail',e,s+sign*.09)[0];
    assert(Math.abs(grip-bracket[0]-.09)<.02,'Missing rail support at '+[e,s]);
  }
  for (const [x,level] of [[55.39,97.85],[56.00,98.15],[57.85,98.72],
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
  for (const [start,count] of [[1717.9,2],[1722.5,4],[1731.2,6],[1745.3,3],[1750,4],[1752.8,4]]) {
    let n=0, previous;
    for (let i=0;i<=50;i++) {
      const s=start+.005+i*.04;
      const [x,z]=surveyToScene(e,s);
      const y=surfaces.height(x,z,Infinity,'campus-sidewalks')/SCALE+12;
      const top=section('library-boulevard-gardens',e,s)[0];
      assert(Math.abs(y-top)<.005,'Obstructed walking face at '+[e,s]);
      if (previous-y>.1) {
        assert(previous-y<.181,'High riser at '+[e,s]);
        n++;
      }
      previous=y;
    }
    assert.equal(n,count,'Short flight at '+[e,start]);
  }
}
// Measure rail height over the upper nosing of each step, including
// the landing where the north rail used to break behind the trees.
for (const s of [1718.04,1719.49,1722.64,1723.34,1727.83,1731.31,1732.67,1733.95,
  1745.44,1746.16,1747.2,1750.14,1751.22]) {
  const hits=section('library-boulevard-gardens',-10.96,s);
  const y=surfaces.height(...surveyToScene(-12.05,s-.01),Infinity,'campus-sidewalks')/SCALE+12;
  for (const h of s<1748 ? [.74,.97] : [.97])
    assert(hits.some(v=>Math.abs(v-y-h)<.04),'Missing Tin Ka Ping rail at '+[s,h]);
}
for (const s of [1736,1739.74,1740.4,1743]) {
  const h=surfaces.height(...surveyToScene(-12.05,s),Infinity,'campus-sidewalks')/SCALE+12;
  assert(Math.abs(h-100.90)<.035,'Sunken entrance at '+s);
}

// Check the changing length of the lower stair and both sets of
// grips at the upper step edges. The pavement drops away to the south.
for (const [s,count,top] of [[1709.4,10,105.45],[1768.17,5,99],[1772.17,9,99],[1776.17,13,99]]) {
  let previous, n=0;
  for (let i=0;i<=150;i++) {
    const e=-43.12+i*.035;
    const y=surfaces.height(...surveyToScene(e,s),Infinity,'campus-sidewalks')/SCALE+12;
    assert(Math.abs(section('library-boulevard-gardens',e,s)[0]-y)<.005,'West stair at '+[e,s]);
    if (!i) assert(Math.abs(y-top)<.01,'Landing at '+[e,s]);
    if (previous-y>.1) {
      assert(previous-y<.16,'West riser at '+[e,s]);
      n++;
    }
    previous=y;
  }
  assert.equal(n,count,'Lee Shau Kee flight at '+s);
}
for (const [s,first,pitch,top,rise,count] of [[1708.215,-41.78,.267,105.45,.13,10],
  [1712.095,-41.78,.267,105.45,.13,10],[1767.82,-42.44,.29,99,.15,5],[1776.51,-42.44,.29,99,.15,13]]) {
  for (let i=0;i<count;i++) {
    const hits=section('library-boulevard-gardens',first+pitch*i,s);
    for (const h of [.74,.97])
      assert(hits.some(v=>Math.abs(v-(top-i*rise+h))<.035),'West handrail at '+[s,i,h]);
  }
}
// The upper stair and lower bay share a footprint with the building.
// Check the clear headroom and the line of each rail under the canopy.
for (const [e,s,level] of [[-44.6,1774,99],[-49.3,1774,100.8],[-54.15,1774,102.6],[-54.15,1769,99]]) {
  const [x,z]=surveyToScene(e,s);
  const feet=surfaces.height(x,z);
  assert(Math.abs(feet/SCALE+12-level)<.01 && surfaces.inPassage(x,z,feet),'Porch level at '+[e,s]);
  const overhead=section('library-boulevard-gardens',e,s).filter(y=>y>level+.01);
  assert(overhead.length && Math.min(...overhead)>level+3.6,'Low or missing soffit at '+[e,s]);
}
for (const s of [1771.34,1776.46]) {
  for (const [x,level] of [[-45.37,99.15],[-48.67,100.8],[-49.98,100.95],[-53.28,102.6]]) {
    const hits=section('library-boulevard-gardens',x,s);
    for (const h of [.74,.97])
      assert(hits.some(v=>Math.abs(v-level-h)<.035),'Covered stair grip at '+[x,s]);
  }
}
// Check the modelled levels independently of the graph's landing tags.
const ground=(e,s)=>surfaces.height(...surveyToScene(e,s))/SCALE+12;
for (const [e,s,h] of [[-168,1695.5,116.6],[-164.88,1695.5,115.9],[-180.8,1690.65,112],
  [-68.9,1731.8,111],[-74.5,1731.8,111],[-42.75,1710.31,105.45]])
  assert(Math.abs(ground(e,s)-h)<.01,'Threshold at '+[e,s]);
for (const [e,h] of [[-162.81,115.308],[-164.05,115.9],[-165.52,116.04],[-166.76,116.6]]) {
  for (const s of [1693.31,1697.69]) {
    const hits=section('library-court-detail',e,s);
    for (const y of [.55,.96])
      assert(hits.some(v=>Math.abs(v-h-y)<.04),'Leung guard at '+[e,s,y]);
  }
}
let count=0,previous;
for (let i=0;i<=100;i++) {
  const v=1.88-i*.018, y=ground(-157.72+1.4-.354*v,1654.2+.53+.935*v);
  if (y-previous>.1) count++;
  previous=y;
}
assert.equal(count,3,'Leung north entrance');
for (const mesh of group.children.filter(c=>c.name.startsWith('library-court-')))
  assert(mesh.geometry.attributes.position.array.every(Number.isFinite), mesh.name);
console.log('PASS Lee Shau Kee and Leung Kau Kui thresholds, northern steps and main entrance rails');
console.log('PASS library wall returns, 16 brackets, 12 beds, 23 east steps, west approaches, covered stair, rail heights and doorway');
