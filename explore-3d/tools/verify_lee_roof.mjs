// Query the actual building meshes against the heights in the LandsD
// model. Only canvas painting is stubbed in this headless check.
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createCentralUpperLandmarks, surveyToScene } from '../landmarks/central-upper.js';
import { LEE_PORCH } from '../bridge-levels.js';
import rooftops from '../data/cuhk-roofs.json' with { type:'json' };
import { SCALE } from '../landmarks/survey-building.js';

const ctx = new Proxy({}, { get: () => () => ctx });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
const getGroundY=()=>(110-12)*SCALE;
const campus=createCentralUpperLandmarks(THREE,{getGroundY});
campus.updateMatrixWorld(true);
const high=campus.getObjectByName('lee-shau-kee-building');
const low=campus.getObjectByName('lee-shau-kee-south-wing');
const west=campus.getObjectByName('li-dak-sum-building');
// Old absolute roof records floated above the new buildings even when
// the underlying meshes were correct. These areas now own their details.
for (const [e,s] of rooftops) {
  const fitted = (e>=-76 && e<=-44 && s>=1702 && s<=1778)
    || (e>=-122 && e<=-67 && s>=1703 && s<=1720)
    || (e>=-101 && e<=-76 && s>=1750 && s<=1763)
    || (e>=-183 && e<=-155 && s>=1641 && s<=1720);
  assert(!fitted, 'Duplicate roof equipment at '+[e,s]);
}
const ray=new THREE.Raycaster();
function section(obj,e,s,mpd=160,up=false) {
  const [x,z]=surveyToScene(e,s);
  ray.ray.origin.set(x,(mpd-12)*SCALE,z);
  ray.ray.direction.set(0,up?1:-1,0);
  const hit=ray.intersectObject(obj)[0];
  assert(hit,'Missing structure at '+[e,s]);
  return hit.point.y/SCALE+12;
}
function matches(value,expected,where,tolerance=.025) {
  assert(Math.abs(value-expected)<tolerance,where+' at '+value+' mPD, expected '+expected);
}
for (const [x,z,y] of [
  [-58.6,1733,150.35], [-57,1741,145.63], [-56.5,1749.6,145.63],
  [-55,1758,145.63], [-54.3,1746,150.26], [-54.4,1753,150.15], [-55,1761.5,149.56],
  [-65.95,1742,146.33], [-52.4,1757,150.35], [-72,1762,120.66],
]) matches(section(high,x,z),y,[x,z],.095);
matches(section(west,-91,1759),140.81,'West return');
matches(section(high,-55,1764,127,true),135.52,'South balcony underside');
matches(section(high,-55,1765,137.8,true),139.75,'South recess head');
matches(section(high,-55,1765,137.8),136.20,'South recess floor');
// The panel and screen must remain outside the bay cut in bridge-passages.
const front=LEE_PORCH.front;
matches(section(low,front+.25,1774,100,true),105.98,'Name board');
matches(section(low,front+.08,1773,100,true),104.625,'Louvres');
console.log('PASS Lee Shau Kee roof, fan well, joint, balcony and south stair screen');
