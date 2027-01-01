// Check graph provenance and level selection without a WebGL context.
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createSurfaces } from '../campus-surfaces.js';
import { addConnections, indexLandings, journeySurface } from '../campus-links.js';
import { lakeStairs, eastStair } from '../landmarks/lake-steps.js';
import { yingStair } from '../landmarks/ying-site.js';
import { inLake, lakeHeight, WATER } from '../landmarks/lake-site.js';
import { hyattDrive } from '../landmarks/hyatt-drive.js';
import { campusAsphalt } from '../campus-asphalt.js';
import { LI_STAIR_LINE } from '../landmarks/li-stair-line.js';
import { placeId } from '../building-planner.js';
import { entranceChoices } from '../building-entrances.js';
import { CHUNG_CHI_ACADEMIC_EXCLUSIONS, createChungChiAcademicLandmarks } from '../landmarks/chung-chi-academic.js';
import { NEW_ASIA_STAIR_WALK, CHIH_HSING_RAMP_WALK, newAsiaStepsBlocked, nearNewAsiaSteps } from '../landmarks/na-steps.js';
import { addClinicSteps } from '../landmarks/clinic-steps.js';
import { CLINIC_PATH, sidePoint } from '../landmarks/clinic-site.js';
import { addEngineeringWalk } from '../landmarks/engineering-walk.js';
import { createWalkWalls } from '../walk-walls.js';
import { receivingHill } from '../receiving-hill.js';
import { addVillageCut, CUT_STAIR, SERVICE_GATE } from '../landmarks/village-cut.js';
import { mongBank, VILLAGE_CANOPY } from '../landmarks/mong-hillside.js';
import { newAsiaLoopBank, newAsiaTerrain } from '../landmarks/na-terrain.js';
import { naPavilionBlocked, NA_PAVILION } from '../landmarks/na-pavilion.js';
import { centreBlocked } from '../landmarks/na-centre.js';
import { forecourtBlocked } from '../landmarks/na-forecourt.js';
import { naGroundsBlocked } from '../landmarks/na-grounds.js';
import { createNaUcLandmarks, humanitiesBlocked, NEW_ASIA_BUILDINGS, NA_UC_EXCLUSIONS, sceneToSurvey, surveyToScene } from '../landmarks/na-uc-colleges.js';
import harbour from '../data/cuhk-harbour-exteriors.json' with { type: 'json' };
import paths from '../data/cuhk-pedestrian.json' with { type: 'json' };
import graph from '../data/cuhk-walks.json' with { type: 'json' };
import directory from '../data/cuhk-buildings.json' with { type: 'json' };

const edges = new Set(graph.edges.map(([a,b]) => [Math.min(a,b), Math.max(a,b)].join('/')));
assert.ok(!edges.has('728/729'), 'United stairs must not cross the kerb guard');
// Only the uphill turn off Engineering Bridge should announce steps.
for (const [a,b,name] of [[758,757,''],[757,4528,''],[757,4531,'Steps'],[4531,1056,'Steps'],
  [1056,1057,''],[1057,1058,'Steps']]) {
  const edge = graph.edges.find(([i,j]) => (a===i && b===j) || (a===j && b===i));
  assert.equal(graph.names[edge?.[2]],name,'Engineering Bridge segment '+a+'/'+b);
}
// Public approaches must join the network, not just pass close to it.
for (const route of [
  [2948,4539,4540,graph.access['place-48']],
  [4039,4270,4542,graph.access['place-48-west']],
  [graph.access['place-51'],3814,3815,4041,3816,graph.access['place-49']],
  [4037,graph.access['place-47']],
  paths.links.find(l=>l.id==='place-47-bank').nodes,
  paths.links.find(l=>l.id===696387734).nodes,
  [graph.access['place-22'],3349],
  [graph.access['place-33-exit-d'],757,758,759],
  [757,4531,1056,1057,1058,1059,525],
  [713,714,715,716,717,718,719,720,721,722,723,724,725,726,727,728,4497,4498,4499,4500,4501,4502,4503,4504,4505,156],
  [2421,2422,2423,2424,2425,2426,2427,2428,2429,2430,2431,2432,2433,2434,2435,2436,2437,4093,4324,4325],
  [2851,3656,3657,3658,973,945,951,940,3661,3662,2437],
  [973,972,971,2853,964], [945,944,2854,873], [951,950,949,1877],
  [3361,3362], [2437,3662,3661,940,939,938,4330,1877,1876,1875,1874,2438,3363],
  [graph.access['place-station-b'],2495,2496,2424],
  [4324,4346,4347,4348,4349,4350,4351,4352,4339,4357,graph.access['place-136-station']],
  [4350,4358,4359,4357],
  [874,4334,4335,4336,4337,2788,4338,4339,4352,4351,4353,4354,4355,4356,4335],
  [4336,4340,4341,4342,4343,4344,4345,2796,2797,2798,2799,2800,2801,2802,2781,2803,2804,2805,2806,2807,2808,2809],
  // New Asia Circle to Ch'ien Mu Library, its side ramp,
  // Humanities, Cheng Ming and both amphitheatre aisles.
  [1221,4391,4392,4393,4394,4395,4396,4397,1625,4060,4405,4283,4284],
  // Lower Humanities entrances, the climb to the courtyard and
  // the path along New Asia Circle to the Friendship Lodge bridge.
  [4393,4468,4469,4470,4471,4472,4482,4483,4485,4486,4488,4489,4490,4491,4492,4493,4494,4495,4061,4496,4232],
  [4472,4473,4474,4475,4476,4477,4478,4479,4480,4481,1625],
  [4483,4484], [4486,4487],
  [710,4462,762,4463,4464,763,4465,4466,764,4467,765,766,4061,767,768],
  [4405,4406,4407,4408,4284], [4060,4409,4410,4411,4282],
  [4060,4412,4413,4411], [711,4398,4399,4400,4401,4402,1625],
  [4402,1600,4060], [4059,4403,4404,4281], [4399,4403,4423,4414],
  [4364,4363,4414,4415,4416,4417,1601,1600],
  [4364,4418,4419,4420,4421,4422,3261,3262,3263,3264,3265,3266,4424,3267],
  [1601,1602,1603,1604,1605,1606,3259,3260,3261], // Staff Student Centre, both levels of the bridge
  [1606,1607,1608,4425,4426,4427,4428,4429,4430,4431,4432,4433,4434],
  [770,4436,4437,4438,4439,4440,4441,4442,4443,4444,4430,4431,4432,4433,4434],
  [4441,4447,4448,4449,4427,4435,4433,4434], [4442,4445,4446,4361,775],
  [4437,4450,4451,4452,4453,4454,4455,4456,4457,4458],
  [1846,1845,4253,4254,4033,4326,3880,3881,4532,3826],
  [1618,4533,4254], [121,4534,4532],
  [1618,4459,4535,4536,4460,4537,4538,4461,1619,4273],
  [776,1438,1439,4390,4285], [1438,4387,4386,4365,4366], [1438,4388,4389,4390], [774,4368,4367,4365],
  [4367,4369,1437], [1437,4369,4370,4371,...NEW_ASIA_STAIR_WALK.map((_,i)=>i+4372)],
  [2804,graph.access['place-136']],
]) {
  for (let i=1; i<route.length; i++) {
    const a=route[i-1], b=route[i];
    assert(edges.has([Math.min(a,b),Math.max(a,b)].join('/')));
  }
}
assert(!edges.has('2788/2809') && !edges.has('2793/2796'));
assert(!edges.has('1877/3662') && !edges.has('2437/2438'));
// Centreline samples from the Lands Department 3D Visualisation Map.
// A flat replacement or a second road under the ramp must fail here.
const hotel = createSurfaces(() => -.18);
const arrival = hyattDrive(THREE);
const asphalt = campusAsphalt(THREE);
const drive = arrival.getObjectByName('hyatt-paving');
assert.equal(drive.material.map,asphalt.map,'Hotel and station share the campus road texture');
assert.equal(drive.material.polygonOffset,false,'The paint on a broad slab must remain visible');
assert.equal(drive.geometry.attributes.uv.count,drive.geometry.attributes.position.count);
assert.notEqual(arrival.getObjectByName('hyatt-pavements').material.map,asphalt.map);
indexLandings(arrival,hotel);
for (const [i,metres] of [
  [2732,7.13],[2733,8.55],[2735,9.51],[2737,10.69],[2739,11.74],
  [2741,12.87],[2742,13.30],[2744,14.79],[2746,15.309],[955,15.309],
  [958,15.309],[2780,15.309],[2788,7.13],[4339,7.13],
]) {
  const [x,z] = surveyToScene(...graph.nodes[i]);
  const y = .155 + (metres-7.13)*.55;
  assert(Math.abs(hotel.height(x,z)-y)<.12, 'Hyatt level at '+i);
  if (metres > 8) assert(!Number.isFinite(hotel.height(x,z,.4,'campus-roads')), 'Duplicate lane at '+i);
}
// Check the full length of the lower paths. A gap at the planted fork
// can leave both endpoints on the pavement but drop a walker in between.
for (const path of [
  [4347,4348,4349,4350,4351,4352,4339,4357,4360],
  [4350,4358,4359,4357],
  [4351,4353,4354,4355,4356,4335],
]) {
  for (let i=1; i<path.length; i++) {
    const [x,z] = surveyToScene(...graph.nodes[path[i-1]]);
    const [u,v] = surveyToScene(...graph.nodes[path[i]]);
    const n = Math.ceil(Math.hypot(u-x,v-z)/.05);
    for (let j=0; j<=n; j++) {
      const y = hotel.height(x+(u-x)*j/n,z+(v-z)*j/n);
      assert(y >= .2 && y <= .23, 'Lower Hyatt pavement at '+[path[i-1],path[i],j/n,y]);
    }
  }
}
const seen = new Set();
for (const link of paths.links) {
  if (!link.nodes) {
    assert.equal(link.id, 746662490);
    assert(link.points.length >= 2);
    continue;
  }
  for (let i = 1; i < link.nodes.length; i++) {
    const a = link.nodes[i - 1], b = link.nodes[i];
    const edge = [Math.min(a,b), Math.max(a,b)].join('/');
    assert(edges.has(edge) && !seen.has(edge), edge);
    seen.add(edge);
  }
}

const ground = (x, z) => 45 - .07 * z;
const surfaces = createSurfaces(ground);
const group = new THREE.Group();
addConnections(THREE, group, surfaces, () => false, () => false);
// Check the exposed Central Avenue stair in local metres, from the
// pier towards the intermediate rest. The grab rail follows the noses.
{
  const [e,s] = graph.nodes[727], [u,v] = graph.nodes[728];
  const length = Math.hypot(u-e,v-s), dx = (u-e)/length, dz = (v-s)/length;
  const local = (attr,i) => {
    const [x,z] = sceneToSurvey(attr.getX(i),attr.getZ(i));
    return [(x-e)*dx+(z-s)*dz,(z-s)*dx-(x-e)*dz,attr.getY(i)/.55+12];
  };
  const rails = group.getObjectByName('campus-united-handrails').geometry.attributes.position;
  const firstNose = 1+(length-2-1.35)/28;
  for (const side of [-1,1]) {
    const offsets = [];
    for (let i=0; i<rails.count; i++) {
      const [d,w,h] = local(rails,i);
      if (Math.abs(d-firstNose)<.002 && w*side>0 && Math.abs(h-110.88-.96)<.002) offsets.push(Math.abs(w));
    }
    assert(Math.abs(Math.min(...offsets)-.625)<.002 && Math.abs(Math.max(...offsets)-.675)<.002,
      'Handrail height or width at the first nosing');
  }
  // Open undersides still need a vertical face between successive treads.
  const span = group.getObjectByName('campus-united-span').geometry.attributes.position;
  let faces = 0;
  for (let i=0; i<span.count; i+=3) {
    const [a,b,c] = [0,1,2].map(j=>local(span,i+j));
    if (a[0]<1.2 || a[0]>length-.9 || Math.abs(b[0]-a[0])>.002 || Math.abs(c[0]-a[0])>.002) continue;
    const rise = Math.max(a[2],b[2],c[2])-Math.min(a[2],b[2],c[2]);
    const width = Math.max(a[1],b[1],c[1])-Math.min(a[1],b[1],c[1]);
    if (width>1.4 && rise>.14 && rise<.19) faces++;
  }
  assert.equal(faces, 28*2, 'Open riser on the two lower flights');
}
// The overview must not pay to expand handrails. On a nearby stair they
// should appear immediately, survive a round trip, and never change footing.
const camera = new THREE.PerspectiveCamera();
const stairs = group.getObjectByName('campus-stone-treads').geometry.attributes.position;
const railMeshes = () => group.children.filter(m => m.name === 'campus-handrails');
const before = surfaces.stats();
camera.position.set(0, 2000, 0);
group.userData.railDetail(camera);
assert.equal(railMeshes().length, 0);
camera.position.fromBufferAttribute(stairs, 0);
group.userData.railDetail(camera);
const local = railMeshes();
assert(local.length && local.every(m => m.visible));
camera.position.y += 2000;
group.userData.railDetail(camera);
assert(local.every(m => !m.visible));
camera.position.fromBufferAttribute(stairs, 0);
group.userData.railDetail(camera);
assert.equal(railMeshes().length, local.length);
assert(local.every(m => m.visible));
assert.deepEqual(surfaces.stats(), before);

for (const m of group.children) {
  assert(m.geometry.attributes.position.array.every(Number.isFinite), m.name);
  assert(m.geometry.attributes.normal.array.every(Number.isFinite), m.name);
}
const places = new Map(directory.places.map(p => [placeId(p), p.area]));
const areas = new Set(), stops = new Set();
for (const [id, place] of [['ying-lin-court', 'place-69'], ['morningside-court', 'place-157']]) {
  const lane = paths.links.find(w => w.id === id);
  const entrance = paths.links.find(w => w.id === place);
  assert(lane.nodes.includes(entrance.nodes[0]), id);
  assert(group.userData.connections.features.some(([key, n]) => key === id && n > 0), id);
}
assert(group.getObjectByName('campus-landing-glass').geometry.attributes.position.count > 0);
const approaches = new Map(places);
for (const [place, area] of places) {
  for (const { key } of entranceChoices(place)) if (!places.has(key)) approaches.set(key, area);
}
for (const link of paths.links.filter(w => w.sill)) {
  const end = link.nodes.at(-1);
  assert(approaches.has(link.id) && !stops.has(end), link.id);
  assert.equal(graph.access[link.id], end);
  assert(link.sill.length === 2 && link.sill.every(d => d > .02 && d < 2));
  assert(group.userData.connections.features.some(([id, n]) => id === link.id && n > 1));
  areas.add(approaches.get(link.id));
  stops.add(end);
}
assert.deepEqual(areas, new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]));
// The custom stairways have their own walkable treads and thresholds.
for (const key of [
  'place-82', 'place-83', 'place-83-west', 'place-83-east', 'place-84',
  'place-85', 'place-85-south', 'place-85-west', 'place-155', 'place-155-uphill',
  'place-86', 'place-86-north', 'place-87', 'place-89-west',
]) {
  const end = graph.access[key];
  assert(Number.isInteger(end) && !stops.has(end));
  assert(!paths.links.some(link => link.id === key));
  assert.equal(graph.edges.filter(([a,b]) => a === end || b === end).length, key === 'place-84' ? 2 : 1);
  stops.add(end);
}
// The porch opens into the 7/F passage. A solid sill would seal the door.
const upper = paths.links.find(w => w.id === 'place-39');
assert.deepEqual(upper.nodes, [1845,4253,4254]);
assert.equal(upper.sill, undefined);
assert.equal(graph.access['place-39'], upper.nodes.at(-1));
stops.add(upper.nodes.at(-1));
// Hui Yeung Shing and the lane below Li Wai Chun replace the former
// generic sills. Check their custom routes and the two new court stairs.
for (const key of ['place-47','place-47-bank','place-48','place-48-west','place-49','place-51']) {
  const end=graph.access[key], link=paths.links.find(l=>l.id===key);
  assert(link.approach && end===link.nodes.at(-1) && !stops.has(end),key);
  stops.add(end);
}
assert.equal(stops.size, 144);
// Lo Kwee Seong Pavilion shares the East Wing approach on University Mall.
assert.equal(graph.access['place-10'], graph.access['place-141']);
assert(stops.has(graph.access['place-10']));
assert(!paths.links.some(link => link.id === 'place-10'));
// The old stair node is now the street crossing. It has no branch to the glazing.
assert.deepEqual(graph.nodes[4193], [194.2, 1838.3]);
assert.deepEqual(graph.edges.filter(([a,b]) => a === 4193 || b === 4193)
  .map(([a,b,label]) => [a === 4193 ? b : a, graph.names[label]]).sort((a,b) => a[0]-b[0]),
  [[519, 'University Avenue'], [4014, 'University Avenue']]);
const residenceSteps = paths.links.find(l => l.id === 230131246);
assert.equal(residenceSteps.nodes[0], graph.access['place-ih-fork']);
assert.equal(paths.links.find(l => l.id === 'place-107').nodes[0], residenceSteps.nodes[0]);
console.log('PASS', stops.size, 'distinct building approaches across', areas.size, 'campus areas');
// A centreline test cannot see an inner tread folding at a switchback.
// In the unindexed top meshes every forward-facing triangle winds the
// same way in plan, including the two halves of each skewed threshold.
const offsets = new Map();
// The last tread can align with the survey but stop short of a
// simplified model. Check both corners against the actual wall outline.
const walls = new Map([
  ['place-77', 'innoport'], ['place-78', 'wen-lin-tang'],
  ['place-29', 'panacea-lodge'], ['place-122', 'university-residence-no-14'],
  ['place-Mona Shaw Hall', 'mona-shaw-hall'], ['place-mona-passage', 'mona-shaw-hall'],
  ['place-Choi Kai Yau Residence', 'choi-kai-yau-residence'], ['place-99-south', 'chan-chun-ha-hostel'],
  ['place-99', 'chan-chun-ha-hostel'],
]);
const turns = new Set([230172775, 696387725, 230129219, 230129224]);
for (const [id, count,, mesh] of group.userData.connections.features) {
  const link = paths.links.find(w => w.id === id);
  const start = offsets.get(mesh) ?? 0, end = start + count * 18;
  offsets.set(mesh, end);
  if (!link.approach && !turns.has(id)) continue;
  const v = group.getObjectByName('campus-' + mesh).geometry.attributes.position.array;
  if (walls.has(id)) {
    const name = walls.get(id);
    const ring = NA_UC_EXCLUSIONS.find(e => e.id === name)?.ring
      ?? harbour.buildings.find(b => b.id === 'cuhk-' + name).roofSurvey;
    const points = ring.map(([x, z]) => new THREE.Vector3(x, 0, z));
    const sides = points.map((p, i) => new THREE.Line3(p, points[(i + 1) % points.length]));
    for (const i of [end - 12, end - 3]) {
      const [x, z] = sceneToSurvey(v[i], v[i + 2]);
      const p = new THREE.Vector3(x, 0, z);
      assert(sides.some(side => side.closestPointToPoint(p, true, new THREE.Vector3()).distanceTo(p) < .05),
        id + ' sill misses the facade');
    }
    walls.delete(id);
  }
  for (let i = start; i < end; i += 9) {
    const area = (v[i + 3] - v[i]) * (v[i + 8] - v[i + 2]) - (v[i + 6] - v[i]) * (v[i + 5] - v[i + 2]);
    assert(area < 0, 'Folded section ' + id);
  }
}
assert.equal(walls.size, 0, 'Missing building sills');
console.log('PASS college turn and threshold winding');

// Use the rendered terrace triangles and the same collision masks as
// Ground view. The former selection box hid the entire pavilion floor.
{
  const base = (e,s) => 60 - .04*e + .02*s;
  const bank = newAsiaTerrain(base,12);
  for (const e of [290,690]) for (let s=1440; s<=1640; s+=2.5) {
    assert(Math.abs(bank.height(e,s) - base(e,s)) < 1e-5);
  }
  // The southern edge now continues across Central Avenue. At the
  // shared vertices the two meshes must agree in absolute elevation.
  for (const s of [1440,1640]) for (let e=290; e<=690; e+=5) {
    const expected = (mongBank(e,s,base(e,s)/.55+12)-12)*.55;
    assert(Math.abs(bank.height(e,s) - expected) < 1e-5);
  }
  // Village Path crosses the foot of a rock cut. A coarser terrain
  // blend raised the road by over 8 m and erased the lower terraces.
  const grade = (e,s) => mongBank(e,s,base(e,s)/.55+12);
  for (const [e,s,level] of [
    [524,1699,91.62], [552,1687.5,92.02], [562.2,1679.9,92.24],
    [513,1689,98.5], [536,1670,111], [514,1664,120.6],
  ]) {
    assert(Math.abs(grade(e,s)-level)<.65,'Village Path bank '+[e,s,grade(e,s)]);
  }
  assert(VILLAGE_CANOPY.some(([e,s,r,h])=>s<1650 && h>9),'Missing woodland above C147');
  assert(!VILLAGE_CANOPY.some(([e,s])=>e>517 && e<542 && s>1685 && !(e===531 && s===1688)),
    'Tree on the exposed face');
  assert(VILLAGE_CANOPY.some(([e,s,r,h])=>e===531 && s===1688 && h>5),'Missing tree over the ledge');
  assert(!VILLAGE_CANOPY.some(([e,s,r,h])=>s>=1671 && s<1685 && Math.abs(e-536-.4*(s-1672))<2 && h>3),
    'Tree through the utility pipes');
  const cut = new THREE.Group();
  cut.userData.getTerrainY = (x,z) => (grade(...sceneToSurvey(x,z))-12)*.55;
  addVillageCut(THREE,cut);
  for (const [e,s] of SERVICE_GATE)
    assert(Math.abs(grade(e,s)-91.8)<.5,'Gated stair above Village Path');
  for (const name of ['concrete','metal','scrub']) {
    const detail=cut.getObjectByName('village-cut-'+name);
    assert(detail.count>0 && detail.instanceMatrix.array.every(Number.isFinite));
    assert(Number.isFinite(detail.boundingSphere.radius));
  }
  for (const name of ['stair','west','netting']) {
    const detail=cut.getObjectByName('village-cut-'+name);
    for (const attr of Object.values(detail.geometry.attributes)) {
      assert(attr.count>0 && attr.array.every(Number.isFinite),'Invalid Village Path '+name);
    }
  }
  // Count distinct, level tread tops in the actual geometry. The gate
  // sill is separate. The rest shares its level with the preceding tread.
  const risers=new Set();
  const stair=cut.getObjectByName('village-cut-stair').geometry.attributes.position;
  for (let i=0; i<stair.count; i+=3) {
    if (stair.getY(i)===stair.getY(i+1) && stair.getY(i)===stair.getY(i+2)) {
      risers.add(Math.round((stair.getY(i)/.55+12)*100));
    }
  }
  assert.equal(risers.size,42);
  assert.equal([...risers].filter(h=>h<=9913).length,34);
  assert(risers.has(10084));
  const metal=cut.getObjectByName('village-cut-metal');
  const railEnds=[];
  const matrix=new THREE.Matrix4();
  for (let i=0;i<metal.count;i++) {
    metal.getMatrixAt(i,matrix);
    for (const end of [-.5,.5]) railEnds.push(new THREE.Vector3(0,0,end).applyMatrix4(matrix));
  }
  for (const [e,s,h] of CUT_STAIR) {
    const [x,z]=surveyToScene(e,s);
    for (const rise of [.51,.95]) {
      const y=(h+rise-12)*.55;
      assert(railEnds.some(p=>Math.hypot(p.x-x,p.y-y,p.z-z)<.001),'Missing rail at '+[e,s,rise]);
    }
  }
  console.log('PASS Village Path rock, netting, 34 + 8 maintenance rises, rail heights and canopy');
  // The two finer meshes share the raised parking terrace at e290.
  // Check the actual boundary segments above a low coarse sample.
  const low = () => (134-12)*.55;
  const eastBank = newAsiaTerrain(low,12);
  const westBank = receivingHill((e,s) => newAsiaLoopBank(e,s,low(),12),.55,12);
  for (let s=1480; s<=1600; s+=.5) {
    assert(Math.abs(eastBank.height(290,s)-westBank.height(290,s)) < 1e-5);
  }
  assert(eastBank.height(290,1530) > (139.5-12)*.55);
  const terrain = (x,z) => {
    const [e,s] = sceneToSurvey(x,z);
    return bank.height(e,s) ?? base(e,s);
  };
  const college = createNaUcLandmarks(THREE,{ getGroundY: terrain });
  const floors = createSurfaces(terrain);
  indexLandings(college,floors);
  const endpoint = name => graph.nodes[graph.access['place-' + name]];
  const underGlass = endpoint('Pavilion of Harmony');
  assert.deepEqual(graph.nodes.slice(4372,4386), NEW_ASIA_STAIR_WALK);
  assert.deepEqual([graph.nodes[1438],...graph.nodes.slice(4388,4391),endpoint('86')], CHIH_HSING_RAMP_WALK);
  // Check the final render triangles, including every bend and each
  // mapped landing, rather than just the graph endpoints.
  function level(point) {
    const [x,z] = surveyToScene(...point);
    const y = Math.max(floors.height(x,z,Infinity,'terrace'), floors.height(x,z,Infinity,'steps'), floors.height(x,z,Infinity,'bridge'));
    assert(Number.isFinite(y) && y >= terrain(x,z), 'Missing or buried paving at '+point);
    return y/.55 + 12;
  }
  function checkRoute(route, limit) {
    let h = level(route[0]);
    for (let i=1; i<route.length; i++) {
      const [x,z] = route[i-1], [u,v] = route[i];
      const n = Math.ceil(Math.hypot(u-x,v-z)/.08);
      for (let j=1; j<=n; j++) {
        const p = [x+(u-x)*j/n,z+(v-z)*j/n], next = level(p);
        assert(!naPavilionBlocked(...p) && !newAsiaStepsBlocked(...p) && Math.abs(next-h) <= limit, 'Bad transition at '+p);
        h = next;
      }
    }
    return h;
  }
  // Climb at 4 cm intervals so two adjacent risers cannot count as
  // one jump. Verify the walking face, including the return ramps.
  function climb(route, expectedSteps, finish) {
    let last, risers = 0;
    for (let i=1; i<route.length; i++) {
      const [x,z] = graph.nodes[route[i-1]], [u,v] = graph.nodes[route[i]];
      const n = Math.ceil(Math.hypot(u-x,v-z)/.04);
      for (let j=0; j<=n; j++) {
        const p = [x+(u-x)*j/n,z+(v-z)*j/n];
        const next = level(p);
        assert(!forecourtBlocked(...p) && !naGroundsBlocked(...p) && !newAsiaStepsBlocked(...p)
          && !centreBlocked(...p,(next-12)*.55) && !humanitiesBlocked(...p,(next-12)*.55), 'Blocked at '+p);
        const rise = next - (last ?? next);
        assert(rise >= -.055 && rise < .18, 'Bad rise at '+p);
        if (rise > .08) risers++;
        last = next;
      }
    }
    assert.equal(risers,expectedSteps,route.join(" / "));
    assert(Math.abs(last-finish) < .01, 'Landing at '+route.at(-1)+' is '+last);
  }
  climb([4393,4394,4395,4396,4397,1625,4060,4405,4283],22,143.615);
  climb([4473,4474,4475,4476,4477,4478,4479,4480,4481,1625],31,143.60);
  assert(forecourtBlocked(324.8,1501.6) && forecourtBlocked(326.82,1501.6));
  for (const key of ['83-west','83-east']) {
    assert(approaches.has('place-'+key));
    assert(Math.abs(level(endpoint(key))-137.90)<.01, 'Lower Humanities entrance '+key);
  }
  // Stop at the actual lower façade and beside the recessed columns.
  assert(humanitiesBlocked(344.82,1495.91) && humanitiesBlocked(387.59,1491.75));
  assert(!humanitiesBlocked(344.82,1495.35) && !humanitiesBlocked(389.35,1491.75));
  // The opening at the bottom of the switchback is closed upstairs.
  assert(!humanitiesBlocked(406.25,1485.38,(137.90-12)*.55));
  assert(humanitiesBlocked(406.25,1485.38,(139.60-12)*.55));
  assert(humanitiesBlocked(408.5,1486.53,(139.60-12)*.55));
  assert(forecourtBlocked(426.03,1481.11) && forecourtBlocked(435.35,1488.54));
  assert(!forecourtBlocked(432.366,1486.621));
  // Check the rendered posts too. The bank rail and bridge rail run on
  // different axes and neither pair should cut across the landing.
  college.updateMatrixWorld(true);
  const posts = college.getObjectByName('forecourt-railings');
  const railAt = createWalkWalls(THREE,[posts],new Set(),terrain);
  const railBlocks = p => railAt(...surveyToScene(...p), (138-12)*.55, (139.62-12)*.55);
  assert(railBlocks([426.03,1481.11]) && railBlocks([435.35,1488.54]));
  const crossing = new THREE.Vector2(...graph.nodes[4061]);
  for (let i=0; i<=70; i++) {
    const p = crossing.clone().lerp(new THREE.Vector2(...graph.nodes[4496]),i/70);
    assert(!railBlocks(p), 'Rail across Friendship Lodge crossing');
  }
  // The Friendship Lodge bridge runs obliquely to wall 7. Sample the
  // full walk up to the door and both edges of the opening on the wall.
  const foot = new THREE.Vector2(...graph.nodes[4496]);
  const door = new THREE.Vector2(...endpoint('87'));
  const along = door.clone().sub(foot).normalize();
  const across = new THREE.Vector2(-along.y,along.x);
  for (let d=.4; d<foot.distanceTo(door); d+=.08) {
    const p = foot.clone().addScaledVector(along,d);
    assert(!forecourtBlocked(...p));
    assert(Math.abs(level(p)-138.065) < (d<1.32 ? .05 : .01), 'Friendship Lodge bridge at '+d);
    if (d>1.32) for (const side of [-1,1]) {
      assert(forecourtBlocked(...p.clone().addScaledVector(across,1.26*side)));
      assert(!forecourtBlocked(...p.clone().addScaledVector(across,.8*side)));
    }
  }
  const [a,b] = NA_UC_EXCLUSIONS.find(item=>item.id==='friendship-lodge').ring.slice(7,9);
  const wall = new THREE.Vector2(...b).sub(new THREE.Vector2(...a)).normalize();
  const corner = new THREE.Vector2(...a);
  const centre = corner.clone().addScaledVector(wall,door.clone().sub(corner).dot(wall));
  for (const offset of [-.85,0,.85]) {
    assert(Math.abs(level(centre.clone().addScaledVector(wall,offset))-138.065)<.01, 'Friendship Lodge sill');
  }
  console.log('PASS New Asia Circle climb, lower Humanities doors and Friendship Lodge bridge');
  climb([4283,4284],2,143.88);
  climb([4405,4406,4407,4408,4284],0,143.88);
  climb([4060,4409,4410,4411,4282],7,144.65);
  climb([4060,4412,4413,4411,4282],0,144.65);
  climb([4399,4400,4401,4402,1625],21,143.60);
  climb([4403,4404,4281],15,142.90);
  climb([4364,4363,4414,4415,4416,4417,1601],19,143.65);
  climb([4364,4418,4419,4420,4421,4422,3261],19,143.65);
  climb([3264,3265,3266,4424,3267],20,147.39);
  assert(Math.abs(level(graph.nodes[4364])-140.6) < .01);
  assert(forecourtBlocked(315,1514.4) && forecourtBlocked(396,1518.4));
  assert.equal(graph.edges.find(([a,b]) => a === 4283 && b === 4284)[2],0);
  console.log('PASS New Asia bus stop steps, library forecourt, both ramps, stage aisles and tower');
  // Follow the lower entrance beneath the same east-west span used
  // by the upper entrance. Distinguish the two decks in directions too.
  const staffLevel = journeySurface(floors);
  for (const [a,b,mpd] of [[1608,4425,142.90],[4454,4455,139.86]]) {
    const [x,z] = surveyToScene(476,1553.38);
    for (const [u,v] of [[a,b],[b,a]]) {
      const y = staffLevel(x,z,graph.nodes[u],graph.nodes[v]);
      assert(Math.abs((y/.55+12)-mpd)<.02);
      assert(floors.headroom(x,z,y,y+1.62*.55));
      assert(!centreBlocked(476,1553.38,y));
    }
  }
  assert(centreBlocked(476,1551.9,(142.90-12)*.55));
  assert(!centreBlocked(476,1551.9,(139.82-12)*.55));
  climb([4430,4429,4428,4427,4426,4425,1608,1607,1606],12,143.65);
  climb([4439,4440,4441,4442,4443,4444,4430,4431,4432,4433,4434],24,143.45);
  climb([4441,4447,4448,4449,4427,4435,4433,4434],0,143.45);
  console.log('PASS Staff Student Centre steps, ramp and independent crossing levels');
  const east = graph.nodes.slice(4369,4386);
  assert(Math.abs(checkRoute(east,.19) - 128.8614) < .01);
  assert(Math.abs(checkRoute(east.slice(-2),.02) - 128.8614) < .01);
  assert(Math.abs(level([552.25,1554.04])-level([553.61,1554.04])) < .001);
  // Count the fitted risers independently of the graph samples. The last
  // three points are a gently inclined apron, with no additional flight.
  climb(Array.from({length:13},(_,i)=>4384-i),68,level(graph.nodes[4372]));
  const bridge = college.getObjectByName('harmony-grace-tien-steps');
  bridge.updateMatrixWorld(true);
  // Sample the two CEDD rests across the actual walking width. These
  // are inside graph edges, so checking node elevations alone misses them.
  const steel = bridge.getObjectByName('grace-tien-stair-rails');
  for (const [index,start,end,h,first,last] of [
    [4380,2.2,3.22,132.44,8,9], [4381,.41,1.46,130.78,1,10],
  ]) {
    const [a,b] = graph.nodes[index], [u,v] = graph.nodes[index+1];
    const len = Math.hypot(u-a,v-b), dx=(u-a)/len, dz=(v-b)/len;
    const point = (t,d) => [a+t*dx-d*dz,b+t*dz+d*dx];
    for (const d of [-.35,0,.35]) {
      for (let t=start+.07;t<end-.07;t+=.06) {
        assert(Math.abs(level(point(t,d))-h)<.003,'Uneven hillside landing at '+point(t,d));
      }
    }
    const mid=(start+end)/2;
    for (const side of [-1,1]) {
      const rail=point(mid,side*.78);
      assert(newAsiaStepsBlocked(...rail),'Unprotected landing at '+rail);
      const [x,z]=surveyToScene(...rail);
      const ray=new THREE.Raycaster(new THREE.Vector3(x,100,z),new THREE.Vector3(0,-1,0));
      const hits=ray.intersectObject(steel).map(hit=>hit.point.y/.55+12-h);
      for (const cap of [.545,1.065]) {
        assert(hits.some(y=>Math.abs(y-cap)<.003),'Rail height at '+rail+' '+hits);
      }
    }
    let previous=level(point(0,0)), counts=[0,0];
    for (let t=.02;t<len;t+=.02) {
      const height=level(point(t,0));
      if(previous-height>.08) counts[Number(t>mid)]++;
      previous=height;
    }
    assert.deepEqual(counts,[first,last],'Risers either side of landing '+h);
  }
  console.log('PASS Pavilion hillside rests, tubular guard levels and split flights');
  for (const e of [600,606,612]) {
    const t=(e-599.63)/14.42, s=1526.8-.1*t, deck=128.68+.19*t;
    for (const side of [-1,1]) {
      const middle=1.145+(side>0 ? .215 : .244)/2;
      for (const [z,h] of [[0,0],[1.15,.584],[middle,.854]]) {
        const [x,y]=surveyToScene(e,s+side*z);
        const ray = new THREE.Raycaster(new THREE.Vector3(x,100,y),new THREE.Vector3(0,-1,0));
        const hit = ray.intersectObject(bridge,true)[0];
        assert(Math.abs(hit?.point.y/.55+12-deck-h)<.003, 'Bridge section at '+[e,z,h]);
      }
    }
  }
  // Guard against foliage masking the rails. Check the planted trees
  // in the scene as well as the clearance used for aerial infill.
  for (const side of [-1,1]) {
    assert(nearNewAsiaSteps(604,1526.75+side*4));
    const [x,z]=surveyToScene(600,1526.80+side*1.03);
    const dir = new THREE.Vector3(14.42,.19,-.10).normalize();
    const ray = new THREE.Raycaster(new THREE.Vector3(x,(128.68+.82-12)*.55,z),dir,0,12*.55);
    assert.equal(ray.intersectObject(college,true).length,0,'Obstruction inside Grace Tien rail');
  }
  const landings = [139.95,137.06,137.08,137.13,134.65,133.82,133.75,130.95,129.12,128.84];
  landings.forEach((h,i) => assert(Math.abs(level(NEW_ASIA_STAIR_WALK[i+2])-h) < .19));
  climb([1438,1439,4390,4285],6,141.28);
  climb([1438,4387,4386,4365,4366],5,141.28);
  climb([1438,4388,4389,4390,4285],0,141.28);
  assert(Math.abs(checkRoute([4369,4367,4365,4366].map(i => graph.nodes[i]),.19) - 141.28) < .01);
  assert(Math.abs(checkRoute(CHIH_HSING_RAMP_WALK,.02) - 141.28) < .01);
  // Keep the central walk clear between each pair of hostel handrails.
  // The glazed high-level bridge crosses the road on a single round pier.
  for (const p of [[550,1553.27],[550,1554.81],[561,1533.535],[561,1534.925],
    [606,1525.61],[606,1527.89],[622.14,1531.19]]) assert(newAsiaStepsBlocked(...p), 'Missing guard at '+p);
  for (const p of [[550,1554.04],[561,1534.23],[606,1526.75],[623,1534]]) {
    assert(!newAsiaStepsBlocked(...p), 'Blocked hostel approach at '+p);
  }
  const inside = ([e,s],[x,z]) => (x-e)*(underGlass[1]-s) > (z-s)*(underGlass[0]-e);
  assert(NA_PAVILION.roof.every((p,i,r) => inside(p,r[(i+1)%r.length])));
  assert(Math.abs(bank.height(...underGlass)/.55+12 - 140.5) < .6);
  assert(!naPavilionBlocked(...underGlass));
  for (const p of [[561,1516],[568,1519]]) {
    assert(naPavilionBlocked(...p));
    assert.equal(floors.height(...surveyToScene(...p),Infinity,'terrace'),-Infinity);
  }
  for (const point of [underGlass,[555.7,1522.6],[552.75,1518.5]]) {
    const [x,z] = surveyToScene(...point);
    assert(Math.abs(floors.height(x,z,Infinity,'terrace') - (140.8 - 12)*.55) < .001);
  }
  assert(!naGroundsBlocked(...endpoint('New Asia Amphitheatre')));
  assert(naGroundsBlocked(427,1604.5));
  const clock = directory.places.find(p => p.landmark === 'na-clock');
  const [e,s] = endpoint(clock.name);
  assert(Math.hypot(e - clock.survey[0],s - clock.survey[1]) < 5);
  assert.equal(NEW_ASIA_BUILDINGS.length,10);
  for (const {id,ring} of NEW_ASIA_BUILDINGS) {
    const name = id === 'leung-hung-kee-staff-student-centre' ? 'leung-hung-kee' : id;
    const models = college.getObjectsByProperty('name',name);
    assert.equal(models.length,1,id);
    assert.deepEqual(models[0].userData.ring,ring,id);
  }
  console.log('PASS New Asia buildings, clock approach, stage and pool deck');
}

// A sloping site must not lift Ho Tim's roof by the full uphill rise.
const chungChi = createChungChiAcademicLandmarks(THREE, {
  getGroundY: x => 6.3 - (x + 150) * .105,
});
// A narrow gap can fall between Ground view strides. Sample the actual
// mesh at centimetre intervals across the landing and apron joints.
{
  const court = createSurfaces(()=>-Infinity);
  indexLandings(chungChi,court);
  const {nodes,access}=graph;
  for (const [key,expected] of [['place-58',13.8],['place-145',11.15],['place-145-west',11.15]]) {
    const [x,z]=surveyToScene(...nodes[access[key]]);
    assert(Math.abs(court.height(x,z)/.55+12-expected)<.02,'Wrong entrance level '+key);
  }
  for (const route of [
    [1976,1975,1974,1973,2945,1514,1515,1516,1517,1518,[535.2,2027.4]],
    [1515,[472.6,2013.1],[470.2,2010.6],[463,2003],[459.2,2006.9],
      [451.7,1998.3],[449.22,2000.78]],
    [2460,2459,2458,2457,1338], [2459,2461,2462],
  ]) {
    const pts=route.map(p=>Array.isArray(p)?p:nodes[p]);
    let y=court.height(...surveyToScene(...pts[0]));
    for(let i=1;i<pts.length;i++) {
      const [a,b]=pts[i-1],[c,d]=pts[i], n=Math.ceil(Math.hypot(c-a,d-b)*100);
      for(let j=1;j<=n;j++) {
        const e=a+(c-a)*j/n,s=b+(d-b)*j/n;
        const top=court.height(...surveyToScene(e,s));
        assert(Math.abs(top-y)<.12,'Broken step or landing at '+[e,s]);
        y=top;
      }
    }
  }
  console.log('PASS Moore and Pommerenke entrance levels, bridge, stairs and plaza');
}
// Pond Crescent has two street levels. Count the changes in the actual
// walk meshes and check that the rest platforms join at the right height.
{
  const court=createSurfaces(()=>-Infinity);
  indexLandings(chungChi,court);
  const height=(e,s)=>court.height(...surveyToScene(e,s))/.55+12;
  const point=p=>typeof p==='number'?graph.nodes[p]:p;
  function climb(route,start,end,count) {
    let y=height(...point(route[0])),rises=0;
    assert(Math.abs(y-start)<.03,'Foot of flight '+[route[0],y]);
    for(let i=1;i<route.length;i++) {
      const [x,z]=point(route[i-1]),[u,v]=point(route[i]);
      const n=Math.ceil(Math.hypot(u-x,v-z)*50);
      for(let j=1;j<=n;j++){
        const e=x+(u-x)*j/n,s=z+(v-z)*j/n;
        const h=height(e,s);
        assert(h-y<.195 && h-y>-.04,'Broken tread at '+[e,s,y,h]);
        if(h-y>.1) rises++;
        y=h;
      }
    }
    assert(Math.abs(y-end)<.03,'Top of flight '+[route.at(-1),y]);
    assert.equal(rises,count);
  }
  climb([2592,4569,4568,3758,4567,4566,3757,3756,3755],12.06,25.43,78);
  climb([2926,4574,4570,4573,4571,4572,2597],10.46,11.64,8);
  climb([[661.6,2113.7],[662.6,2112.7],[669.9,2105.2],[672.8,2101.6]],10.4,15.32,30);
  climb([[656,2108.7],[657.2,2108],[668,2101.6],[670.2,2100.8]],10.4,15.32,30);
  assert(Math.abs(height(...point(4277))-10.4)<.03);
  console.log('PASS Ying Lin Tang stair landings and both Yasumoto approaches');
}
// Fitted entrances and stairs on the two sides of Chung Chi Road.
{
  const site=createSurfaces(()=>-Infinity);
  indexLandings(chungChi,site);
  const level=i=>site.height(...surveyToScene(...graph.nodes[i]))/.55+12-10.25;
  for (const [key,h] of [['48',26.25],['48-west',30.98],['49',28.6],['51',28.6],
    ['50',24.4],['50-west',31.91],['51-north',25.30],['47-bank',36.63]]) {
    assert(Math.abs(level(graph.access['place-'+key])-h)<.07,'Chung Chi door '+key);
  }
  // Count vertical discontinuities in the rendered walk surfaces. The
  // link boundary between the first and second climbs is a level rest.
  function risers(line,expected) {
    let last, count=0;
    for(let i=1;i<line.length;i++) {
      const [e,s]=line[i-1], [x,z]=line[i];
      const n=Math.ceil(Math.hypot(x-e,z-s)/.025);
      for(let j=0;j<=n;j++) {
        const pos=surveyToScene(e+(x-e)*j/n,s+(z-s)*j/n);
        const h=site.height(...pos)/.55+12-10.25;
        assert(Number.isFinite(h),'Gap in Chung Chi steps '+[e,s,j]);
        if(last!==undefined) {
          assert(Math.abs(h-last)<.205,'Broken stair at '+[e,s,j,h,last]);
          if(h-last>.07) count++;
        }
        last=h;
      }
    }
    assert.equal(count,expected,'Modelled rises from '+line[0]);
  }
  const court=(x,s)=>[284+.8660254*x+.5*s,2213.5-.5*x+.8660254*s];
  for(const [centre,count] of [[-20.7,28],[20.35,27]]) {
    for(const offset of [-2.2,0,2.2]) {
      risers([court(36,centre+offset),court(21.1,centre+offset)],count);
    }
  }
  const lower=graph.nodes[4564], upper=graph.nodes[4328];
  const slope=(d,t=0)=>[lower[0]-.863*d+.506*t,lower[1]+.506*d+.863*t];
  for(const offset of [-.55,0,.55]) {
    risers([slope(-.3,offset),slope(5,offset)],13);
    risers([slope(5,offset),slope(10,offset)],0);
    risers([slope(10,offset),slope(16,offset)],14);
    risers([slope(16,offset),slope(21.1,offset)],13);
  }
  assert(Math.abs(site.height(...surveyToScene(...upper))/.55+12-10.25-30.55)<.02);
  risers([[322.831,2264.832],graph.nodes[4543]],3);
  const bank=paths.links.find(l=>l.id==='place-47-bank').nodes.map(i=>graph.nodes[i]);
  assert.deepEqual(bank,LI_STAIR_LINE.map(p=>p.slice(0,2)));
  for(const start of [3,5,7,9,13]) risers(bank.slice(start,start+2),start===13?8:6);

  // Check the guard heights against the actual top faces, independent
  // of surface indexing. Metal and foliage must never become treads.
  function grip(mesh,point,expected) {
    const [x,z]=surveyToScene(...point);
    const ray=new THREE.Raycaster(new THREE.Vector3(x,40,z),new THREE.Vector3(0,-1,0));
    const surface=chungChi.getObjectByName(mesh+'-stonework');
    assert(!surface.userData.walkDeck);
    const heights=ray.intersectObject(surface).map(hit=>hit.point.y/.55+12-10.25);
    assert(heights.some(y=>Math.abs(y-expected)<.035),'Missing handrail '+[point,expected,heights]);
  }
  for(const side of [-1,1]) {
    grip('teaching-walk',slope(6,side*.935),26.2+.91+.0225);
    for(const centre of [-20.7,20.35]) for(const t of [1.03,1.27]) {
      grip('teaching-courts',court(23.81,centre+side*t),28.6+.93+.024);
    }
  }
  // Midway down the entrance ramp, both bars of the outer guard
  // should clear the pavement. There is just one wall-mounted grip.
  const rampPoint=z=>[326+(14*5.53-23*z)/Math.hypot(14,23),2267+(23*5.53+14*z)/Math.hypot(14,23)];
  const rampHeight=(30.98+30.13)/2;
  for (const height of [.46,.9]) grip('hui-approaches',rampPoint(2.25),rampHeight+height+.021);
  grip('hui-approaches',rampPoint(.13),rampHeight+.9+.022);
  const [a,b]=bank.slice(3,5), dx=b[0]-a[0], dy=b[1]-a[1];
  for(const side of [-1,1]) {
    const k=side*.74/Math.hypot(dx,dy);
    grip('li-bank',[(a[0]+b[0])/2+dy*k,(a[1]+b[1])/2-dx*k],31.535+1.03+.025);
  }
  console.log('PASS Chung Chi courtyard, bank and hillside stair counts, rail heights and thresholds');
}
// Sample the rendered deck triangles. A shoreline polygon can be correct
// while an independent, simplified graph still puts a bend in open water.
{
  const garden = chungChi.getObjectByName('excellentiam-garden');
  const deck = createSurfaces(()=>-Infinity);
  indexLandings(garden,deck);
  const height = (point,kind) => deck.height(...surveyToScene(...point),Infinity,kind);
  // Use the campus datum independently of the lake conversion. The old
  // translation left every relative measurement correct but 8.5 m high.
  const mPD = y => y/.55+12;
  assert(Math.abs(mPD(garden.getObjectByName('excellentiam-water').position.y)-3.40)<.001);
  for (const p of [[571.05,2163.45],[573.45,2140.3]]) {
    assert(Math.abs(mPD(height(p,'bridge'))-3.99)<.001,'Missing viewing bay at '+p);
  }
  const hill=yingStair.line;
  assert.deepEqual(hill.map(p=>p[3]).filter(Boolean),[8,8,8,9,9,8,9,8,11]);
  for (const {line} of [...lakeStairs,{line:eastStair},yingStair]) {
    for (let i=1;i<line.length;i++) {
      const p=line[i-1],q=line[i],n=q[3];
      if (!n) continue;
      const rise=(q[2]-p[2])/n;
      assert(Math.abs(rise)<.2);
      for(let j=0;j<n;j++) {
        const centre=p.slice(0,2).map((v,k)=>v+(q[k]-v)*(j+.5)/n);
        const level=p[2]+j*rise+Math.max(0,rise);
        assert(Math.abs(mPD(height(centre,'steps'))-level)<.005,'Missing tread at '+centre);
      }
    }
  }
  // Actual upper faces of both tubes, clear of their posts. The rail
  // must stay level until one going before the next uphill nosing.
  const metal=garden.getObjectByName('excellentiam-stonework');
  const ray=new THREE.Raycaster();
  for(const side of [-1,1]) {
    const railAt=e=>surveyToScene(e,2079.2+(e-604.2)/44+side*.862);
    for(const [e,h] of [[606.78,13.62],[607.17,13.62],[610.48,14.91],
      [611.0,14.91],[614.35,16.23],[614.78,16.23]]) {
      const [x,z]=railAt(e);
      ray.set(new THREE.Vector3(x,12,z),new THREE.Vector3(0,-1,0));
      const hits=ray.intersectObject(metal,false).map(hit=>mPD(hit.point.y)-h);
      for(const y of [.45-.019,.45+.019,.90-.024,.90+.024])
        assert(hits.some(v=>Math.abs(v-y)<.005),'Ying Lin landing rail '+[side,e,y,hits]);
    }
    const [x,z]=railAt(603.72);
    ray.set(new THREE.Vector3(x,(12.4+.6+.1525-12)*.55,z),new THREE.Vector3(1,0,0));
    // Measure the projection relative to its own upright. The two
    // first posts are slightly staggered along the mitred entrance.
    const [a,b,c,d]=ray.intersectObject(metal,false).map(hit=>hit.distance/.55);
    assert(Math.abs((c+d-a-b)/2-.24)<.008,'Ying Lin rail return '+side);
  }
  console.log('PASS Ying Lin Tang tread levels, landing rails and lower returns');
  // The two-bar north inlet rails have a post at each end and halfway
  // along the run. Measure the actual tube geometry across both sides
  // at the top nosing, clear of the first pair of posts.
  const work=garden.getObjectByName('excellentiam-stonework').geometry.attributes.position;
  const railHeights=[[],[]];
  for (let i=0;i<work.count;i++) {
    const [e,s]=sceneToSurvey(work.getX(i),work.getZ(i));
    if (Math.abs(e-422)>.3 || Math.abs(s-2119.32)>.7) continue;
    const t=((e-421.5)*6.6+(s-2119.2)*1.5)/(6.6**2+1.5**2);
    if (Math.abs(t-1/13)<.018) railHeights[Number(s>2119.32)].push(mPD(work.getY(i))-8.2);
  }
  for (const heights of railHeights) {
    for (const [centre,r] of [[.45,.019],[.90,.024]]) {
      const tube=heights.filter(h=>Math.abs(h-centre)<.04);
      assert(Math.abs(Math.min(...tube)-(centre-r))<.003);
      assert(Math.abs(Math.max(...tube)-(centre+r))<.003);
    }
  }
  for (const p of [[542,2138],[455,2140],[570,2224]]) {
    assert(inLake(...p,lakeHeight(WATER)), 'Missing water at '+p);
    assert.equal(height(p),-Infinity);
  }
  for (const [a,b] of [[808,809],[809,810],[810,811]]) {
    const start=graph.nodes[a], end=graph.nodes[b];
    for (let i=0;i<=80;i++) {
      const p=start.map((v,j)=>v+(end[j]-v)*i/80);
      const h=height(p,'bridge');
      assert(Math.abs(h-lakeHeight(3.99))<.001 && !inLake(...p,h),'Crooked Bridge at '+p);
    }
  }
  const crown=height([474.6,2140.7],'bridge');
  assert(Math.abs(mPD(crown)-6.15)<.001);
  for (const end of [799,3187]) {
    // Sample one centimetre on either side of the shared float32 edge.
    const [e,s]=graph.nodes[end], inward=end===799 ? .01 : -.01;
    const h=height([e,s+inward],'bridge');
    assert(crown-h>.65 && Math.abs(h-height([e,s-inward],'path'))<.002);
  }
  assert(Math.abs(height([496.3,2120.5])-lakeHeight(4.96))<.001);
  console.log('PASS Lake Ad Excellentiam shore, Crooked Bridge, Arched Bridge and Lions Pavilion');
}

const hoTim = chungChi.getObjectByName('ho-tim-building');
const survey = harbour.buildings.find(b => b.survey === 267054);
assert.deepEqual(hoTim.userData.ring, survey.roofSurvey);
const highPoint = new THREE.Box3().setFromObject(hoTim, true).max.y;
assert(Math.abs(highPoint - (23.6 + survey.h - 12) * .55) < .001);
assert(Math.abs(highPoint - directory.places.find(p => p.id === 55).roofY) < .01);
console.log('PASS Ho Tim footprint and height on a slope');

// Check the modelled roof slab itself, excluding plant rooms and parapets.
// These buildings each have a different platform on the slope.
chungChi.updateMatrixWorld(true);
for (const [id, name, surveyId] of [
  [34, 'ho-sin-hang-engineering', 'cuhk-ho-sin-hang'],
  [40, 'william-mong-engineering', 'cuhk-mong-engineering'],
  [41, 'academic-building-1', 272621],
  [44, 'esther-lee-block', 128868],
  [45, 'lee-hysan-concert-hall'],
  [46, 'chung-chi-admin', 245028],
  [47, 'li-wai-chun', 334593],
  [48, 'hui-yeung-shing-building', 272259],
  [49, 'wong-foo-yuan', 336097],
  [50, 'chen-kou-bun', 336095],
  [51, 'sino-building', 336096],
  [53, 'theology-building', 29804],
  [56, 'orchid-lodge', 30793],
  [57, 'staff-club', 246412],
  [58, 'elm-library', 'cuhk-moore'],
  [60, 'fong-yun-wah-hall', 246219],
  [61, 'fong-shu-chuen-building', 244185],
  [62, 'staff-quarters-a', 273212],
  [63, 'chung-chi-staff-quarters-b', 269612],
  [64, 'chung-chi-staff-quarters-c', 120021],
  [77, 'innoport', 'cuhk-innoport'],
  [78, 'wen-lin-tang', 129291],
  [178, 'leung-fung-yee-building'],
  [179, 'kunkle-student-centre', 331187],
]) {
  const model = chungChi.getObjectByName(name);
  const slab = model.getObjectByName(name + '-roof');
  const height = new THREE.Box3().setFromObject(slab, true).max.y;
  const place = directory.places.find(p => p.id === id);
  assert(Math.abs(height - place.roofY) < .01, name + ' roof ' + height);
  if (surveyId) {
    const footprint = harbour.buildings.find(b => b.survey === surveyId || b.id === surveyId);
    assert.deepEqual(model.userData.ring, footprint.roofSurvey, name);
    const replacement = CHUNG_CHI_ACADEMIC_EXCLUSIONS.find(e => e.id === name);
    assert.deepEqual(replacement.ring, footprint.roofSurvey, name + " exclusion");
  }
}
console.log('PASS Chung Chi roof slabs and replacement footprints');

// Verify both handrail tubes against the actual walking faces on the
// side-door landing and the first level return on the west descent.
{
  const model = new THREE.Group(), guards = [];
  const floors = createSurfaces(() => 0);
  const stats = {length:0,steps:0,stairs:0,paths:0,features:[]};
  addClinicSteps(THREE,model,floors,guards,stats);
  assert.deepEqual(stats.features.map(f => f[1]), [8,5,6,18,3,7]);
  const detail = model.getObjectByName('clinic-detail');
  const ray = new THREE.Raycaster();
  const centreOf = points => [0,1].map(i => points.reduce((sum,p) => sum+p[i],0)/points.length);
  for (const [guard,centre] of [
    [sidePoint(8.41,-2.35,0),sidePoint(8.41,-1.45,0)],
    [centreOf(guards[1]), centreOf(CLINIC_PATH.slice(2,4))],
  ]) {
    const [x,z] = surveyToScene(...guard);
    const base = floors.height(...surveyToScene(...centre));
    ray.set(new THREE.Vector3(x,base+1,z),new THREE.Vector3(0,-1,0));
    const hit = ray.intersectObject(detail).map(r => (r.point.y-base)/.55);
    for (const height of [.48,.94])
      assert(hit.some(h => Math.abs(h-height)<.031),'Clinic guard at '+[x,z,height,hit]);
  }
}
console.log('PASS clinic stair flights and paired handrail heights');

// Survey links 150007945 / 150008015 and the connecting covered
// bridge must meet one walkable level at Ho Sin-Hang 5/F. Check the
// actual doors so a change of floor pitch cannot move the road exit.
const deckY = (87.6-12)*.55;
assert(Math.abs(chungChi.getObjectByName('engineering-footbridge').position.y-deckY)<.001);
for (const [door,target] of [['mong-bridge-door',deckY],['mong-east-door',27.35]]) {
  const threshold = new THREE.Box3().setFromObject(chungChi.getObjectByName(door),true).min.y;
  assert(Math.abs(threshold-target)<.01, door+' at '+threshold);
}
{
  const ground = () => (82.5-12)*.55;
  const floors = createSurfaces(ground);
  const guards = chungChi.getObjectByName('engineering-bridge-guards');
  const blocked = createWalkWalls(THREE,[guards],new Set(),ground);
  const stats = {bridges:0,length:0,steps:0,stairs:0,paths:0,features:[]};
  addEngineeringWalk(THREE,new THREE.Group(),floors,[],stats);
  for (const e of [290.6,291.3,292.5,294.4]) {
    for (let s=1830.3;s<=1881.2;s+=.15) {
      const p = surveyToScene(e,s);
      assert(Math.abs(floors.height(...p)-deckY)<.001,'Engineering Bridge grade at '+[e,s]);
    }
  }
  for (const s of [1848,1866]) {
    for (const e of [290.435,294.565]) {
      const p = surveyToScene(e,s);
      assert(blocked(...p,deckY,deckY+.89),'Missing bridge glass at '+[e,s]);
      assert(!blocked(...p,ground(),ground()+1.62),'Glass blocking the road');
      assert.equal(floors.walk(...p,ground()),ground());
    }
    assert(!blocked(...surveyToScene(291.3,s),deckY,deckY+.89));
  }
  // Fitted stair counts. The reconstructed level foot is long enough
  // for a walker to turn off the bridge before meeting the first rise.
  const h = s => floors.height(...surveyToScene(287.4,s))/.55+12;
  assert(Math.abs(h(1826.6)-87.6)<.001);
  assert(Math.abs(h(1823)-88.96)<.001);
  assert(Math.abs(h(1816.7)-90.85)<.001);
  let rises=0;
  for (let s=1828;s>1816.65;s-=.05) {
    const rise = h(s-.05)-h(s);
    if (rise>.08) rises++;
    assert(rise>=-.001 && rise<.18,'Engineering stair rise '+[s,rise]);
  }
  assert.equal(rises,17);
}
console.log('PASS Engineering Bridge level, fitted stair flights and independent road clearance');
const kunkle = chungChi.getObjectByName('kunkle-student-centre-roof');
assert(new THREE.Box3().setFromObject(kunkle, true).min.y > 26.55 + 2.4);
console.log('PASS Mong floor alignment and Kunkle upper bridge headroom');

const pk = group.userData.connections.features.find(([id]) => id === 191770423);
assert.equal(pk[1], 54);

// The deck is rotated within an offset parent, as in the lake models.
const landing = new THREE.Group();
landing.position.set(12, 90, -1);
const slab = new THREE.Mesh(new THREE.BoxGeometry(2, .2, 8));
slab.userData.walkDeck = true;
slab.position.x = -12;
slab.rotation.y = Math.PI / 2;
landing.add(slab);
indexLandings(landing, surfaces);
const sample = journeySurface(surfaces);
const [start, end] = paths.links.find(w => w.id === 948693808).nodes.map(i => graph.nodes[i]);
assert(Math.abs(sample(3, -1, start, end) - 90.1) < 1e-6);
assert.equal(sample(3, -1, start, end), sample(3, -1, end, start));
assert.equal(sample(3, -1), ground(3, -1));
assert.equal(sample(3, 2, start, end), ground(3, 2));
console.log('PASS', seen.size, 'graph edges, finite geometry, PK Stairs and level-aware crossings');

// The ground beneath a building can be several floors below its bridge.
// Sample the adjacent covered edge in both directions at the joining node.
for (const [span, approach] of [[188010215,1548082087], [136995431,1492178659], [188010214,1492178660]]) {
  const nodes = id => paths.links.find(w => w.id === id).nodes;
  const end = nodes(span).find(i => nodes(approach).includes(i));
  const adjacent = id => {
    const way = nodes(id), i = way.indexOf(end);
    return graph.nodes[way[i === 0 ? 1 : i - 1]];
  };
  const p = graph.nodes[end], a = adjacent(span), b = adjacent(approach);
  const x = (p[0] - 636) * .55, z = 50 + (p[1] - 2529) * .55;
  const deck = sample(x, z, a, p);
  assert(deck > sample(x, z) + .1);
  assert.equal(sample(x, z, p, a), deck);
  assert(Math.abs(sample(x, z, p, b) - deck) < .001);
  assert(Math.abs(sample(x, z, b, p) - deck) < .001);
}
console.log('PASS bridge endpoint continuity from either direction');
const mong = paths.links.find(w => w.id === 1492178658).nodes;
const branch = paths.links.find(w => w.id === 1492178659).nodes;
const joint = graph.nodes[branch.at(-1)];
const cross = mong.indexOf(branch.at(-1));
assert(cross > 0 && cross < mong.length - 1);
const heights = [mong[cross - 1], mong[cross + 1], branch.at(-2)].map(i =>
  sample((joint[0] - 636) * .55, 50 + (joint[1] - 2529) * .55, joint, graph.nodes[i]));
assert(Math.max(...heights) - Math.min(...heights) < .001);
console.log('PASS shared Mong corridor junction');
