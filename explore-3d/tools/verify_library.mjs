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
for (const [e,s] of [[-162,1688],[-162,1717],[-156,1717],[-162,1688],[-156,1717],[-156,1688]]) {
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
for (const [s,count,top] of [[1710.31,10,105.45],[1768.17,5,99],[1772.17,9,99],[1776.17,13,99]]) {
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
  [1712.095,-41.78,.267,105.45,.13,10],[1767.82,-42.82,.29,99,.15,5],[1776.51,-42.82,.29,99,.15,13]]) {
  for (let i=0;i<count;i++) {
    const hits=section('library-boulevard-gardens',first+pitch*i,s);
    for (const h of [.74,.97])
      assert(hits.some(v=>Math.abs(v-(top-i*rise+h))<.035),'West handrail at '+[s,i,h]);
  }
}
// The upper stair and lower bay share a footprint with the building.
// Check the clear headroom and the line of each rail under the canopy.
for (const [e,s,level] of [[-44.6,1774,99],[-49.3,1774,101.25],[-54.15,1774,103.2],[-54.15,1769,99]]) {
  const [x,z]=surveyToScene(e,s);
  const feet=surfaces.height(x,z);
  assert(Math.abs(feet/SCALE+12-level)<.01 && surfaces.inPassage(x,z,feet),'Porch level at '+[e,s]);
  const overhead=section('library-boulevard-gardens',e,s).filter(y=>y>level+.01);
  assert(overhead.length && Math.min(...overhead)>level+3.6,'Low or missing soffit at '+[e,s]);
}
for (const s of [1771.34,1776.46]) {
  for (const [x,level] of [[-44.72,99.15],[-48.78,101.25],[-50.28,101.4],[-53.76,103.2]]) {
    const hits=section('library-boulevard-gardens',x,s);
    for (const h of [.74,.97])
      assert(hits.some(v=>Math.abs(v-level-h)<.035),'Covered stair grip at '+[x,s]);
  }
}
// The optically narrow bars between the centre treads must be above
// their own flight. The sloping apron exposes a different length at each.
for (const [s,first,pitch,top,rise,count,offset] of [
  ...[1709.56,1710.86].map(s=>[s,-41.78,.267,105.45,.13,10,.74]),
  ...[[1770.11,7],[1771.58,8],[1774.18,11]].map(([s,n])=>[s,-42.82,.29,99,.15,n,.8]),
  ...[1772.94,1774.83].flatMap(s=>[[-48.78,101.25,15],[-53.76,103.2,13]].map(([e,h,n])=>[s,e,.29,h,.15,n,.8]))
]) {
  for (let i=0;i<count-1;i++) {
    const e=first+i*pitch;
    const hits=section('library-boulevard-gardens',e,s);
    assert(hits.some(h=>Math.abs(h-top+i*rise-offset)<.03),'Centre grip at '+[s,e]);
  }
}
// Compare with the CEDD surface medians independently of the route tags.
const ground=(e,s)=>surfaces.height(...surveyToScene(e,s))/SCALE+12;
for (const [e,s,h] of [[-168,1695.5,116.4],[-165.85,1691.4,115.29],[-165.85,1695.5,115.6],
  [-165.5,1705.5,114.25],[-165.83,1710,113.43],[-165.83,1714,112.7],[-180.8,1690.65,112.36],
  [-68.9,1731.8,111],[-74.5,1731.8,111],[-42.75,1710.31,105.44]])
  assert(Math.abs(ground(e,s)-h)<.026,'Threshold at '+[e,s]);
function metal(e,s,h) {
  const hits=section('library-court-detail',e,s);
  assert(hits.some(v=>Math.abs(v-h)<.035),'Leung rail at '+[e,s,h]);
}
for (const s of [1692.96,1695.5,1699.7,1701.93])
  for (const y of [.33,.61,.89]) metal(-165,s,115.6+y);
for (const s of [1692.762,1698.238]) {
  for (let i=1;i<=4;i++) metal(-166.66-.29*i,s,115.6+.16*(i+1)+.87);
}
// Check all three bars, and measure each independent wall grip
// above the nosings instead of assuming a single gradient to parking.
for (const [s,level,drop,going,n,grip] of [
  [1702.07,115.6,1.35,.304,9,.84],
  [1707.06,114.25,.82,.31,6,.85],
  [1711.43,113.43,.73,.30,7,.80],
]) {
  for (let i=0;i<n-1;i++) {
    const t=s+(i+.5)*going, h=level-(i+.5)*drop/n;
    for (const y of [.33,.61,.89]) metal(-165,t,h+y);
    metal(-166.52,t,h+grip);
  }
}

const portico=(u,v)=>[-157.72+.935*u-.354*v,1654.2+.354*u+.935*v];
for (const y of [.33,.61,.89]) metal(...portico(3.39,0),118.8+y);
function rises(start,end,n) {
  let count=0,previous;
  for (let i=0;i<=180;i++) {
    const h=ground(...start.map((p,k)=>p+(end[k]-p)*i/180));
    if (h-previous>.1) count++;
    previous=h;
  }
  assert.equal(count,n,'Leung steps at '+start);
}
for (const v of [-1,0,1]) rises(portico(2.6,v),portico(.5,v),5);
rises(portico(2.6,3.1),portico(2.6,0),3);
rises([-165.86,1691.45],[-165.86,1693],2);
for (const s of [1693.5,1695.5,1697.5]) rises([-165.9,s],[-168,s],5);
rises([-165.85,1705],[-165.85,1702],9);
rises([-165.83,1709.4],[-165.83,1707],6);
rises([-165.83,1714.3],[-165.83,1710.5],7);
for (const mesh of group.children.filter(c=>c.name.startsWith('library-court-')))
  assert(mesh.geometry.attributes.position.array.every(Number.isFinite), mesh.name);
console.log('PASS Lee Shau Kee and Leung Kau Kui thresholds, northern steps and main entrance rails');
console.log('PASS library wall returns, 16 brackets, 12 beds, 23 east steps, west approaches, covered stair, rail heights and doorway');
