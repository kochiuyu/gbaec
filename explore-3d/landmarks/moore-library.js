import { SCALE, addMesh, box, extrudeLocalRing, surveyToScene } from './survey-building.js';

// Local metres from the SW corner of the reading rooms. +Z faces Pond
// Crescent. The 2025 CUHK CCL plans put the main doors in the second
// bay, not at the midpoint of the whole (including LG) survey outline.
const GROUND = 13.8;
const ROOF = 26.25 - GROUND;
const ENTRY = 12.2;
const ANGLE = Math.atan2(24.6, 50.6);
const COS = Math.cos(ANGLE), SIN = Math.sin(ANGLE);
const origin = [411.9,2089.5];
function local(e,s) {
  return [(e-origin[0])*COS - (s-origin[1])*SIN, (e-origin[0])*SIN + (s-origin[1])*COS];
}

// Keep the sloping 1.25 m terrain mesh below the terrace, stair
// nosings and brick apron. Stop before the kerb on Pond Crescent.
export function cutLibrary(e,s,level) {
  if (e<405 || e>439 || s<2074 || s>2103) return level;
  const [x,z] = local(e,s);
  if (x < -4 || x > 24.6 || z < -3 || z > 10) return level;
  const outside = Math.max(0,-2.87-x,x-23.6,-1.82-z,z-8.8);
  const west = Math.min(.44,Math.max(0,1.1-z)*.4) * Math.min(1,Math.max(0,-x));
  const east = Math.min(1.76,Math.max(0,x-19.2)*1.76/3.55);
  const steps = Math.max(0,z-5.15) * .645;
  const foot = x<1 ? 12.5 : 11.93;
  const terrace = GROUND + west - east;
  return Math.min(level, Math.min(terrace,Math.max(foot,GROUND-steps)) - .24 + outside*.72);
}

function lintel(THREE, fallback) {
  if (typeof document === 'undefined') return fallback;
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  if (!ctx) return fallback;
  ctx.fillStyle = '#dbd4c5';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#38332f';
  ctx.font = '600 49px sans-serif';
  ctx.fillText('崇基學院牟路思怡圖書館', 384, 53);
  ctx.font = '600 28px sans-serif';
  ctx.fillText('ELISABETH LUCE MOORE LIBRARY', 384, 93);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({map});
}

export function buildMoore(THREE, m, site) {
  const lib = new THREE.Group();
  const [x, z] = surveyToScene(...origin);
  lib.position.set(x, (GROUND - 12) * SCALE, z);
  lib.scale.setScalar(SCALE);
  lib.rotation.y = ANGLE;
  lib.name = site.id;
  lib.userData.ring = site.roofSurvey;
  const part = (x,y,z,w,h,d,mat,cast = false) => box(THREE,lib,w,h,d,mat,x,y,z,cast);
  // CEDD 7NE22A. Only the 1/F and 2/F reading rooms and the east
  // lift rise above the low, curved wing next to the sunken court.
  part(24.3, -1.4,-11.3, 48.6,6.5,22.6,m.cobble,true);
  part(24.3, (3.65+ROOF)/2-.1,-11.3,48.6,ROOF-3.85,22.6,m.libraryGrey,true);
  part(24.3, ROOF-.1,-11.3,48.6,.2,22.6,m.roof,true).name = site.id+'-roof';
  const wing = [[48.6,0], ...site.roofSurvey.slice(1,27).map(p => local(...p)), [48.6,-22.6]];
  const low = extrudeLocalRing(THREE,wing,6.65,m.concrete);
  low.position.y = -4.65;
  const cap = extrudeLocalRing(THREE,wing,.3,m.roof);
  cap.position.y = 2;
  lib.add(low,cap);
  // Vertical piers following the radius of the glazed east return.
  for (let i = 4; i < 20; ++i) {
    const [a,b] = wing[i], [c,d] = wing[i+1];
    const turn = Math.atan2(b-d,c-a);
    const pane = part((a+c)/2,-.7,(b+d)/2,Math.hypot(c-a,d-b),3.32,.08,m.glassDark);
    pane.rotation.y = turn;
    if (i%2 === 0) part(a,-.7,b,.24,3.65,.32,m.stone).rotation.y = turn;
  }
  part(51.4,9.58,-13.1,5.6,14.66,7.35,m.concrete,true);
  part(50.1,17.45,-14.2,3,7.7,4.9,m.sand,true);
  part(52.9,16.93,-13.1,2.65,.25,7.4,m.coping);
  for (let j=0; j<3; j++) {
    part(54.23,1.98+j*4,-13.1,.09,2.5,4.35,m.glassDark);
    part(54.35,3.3+j*4,-13.1,.42,.16,4.6,m.cream);
  }

  // Photo 58. Two inset tiers of four horizontal lights, with the
  // deep sun-breaks interrupted by solid spandrels between storeys.
  for (const side of [1,-1]) {
    const front = side === 1 ? 0 : -22.6;
    for (const y of [6.38,10.23]) {
      part(24.3,y,front+.055*side,47.9,2.45,.15,m.glassDark);
      for (let i=-2; i<=2; i++)
        part(24.3,y+i*.6,front+.29*side,48.4,.092,.58,m.concrete);
      for (let i=0; i<=32; i++)
        part(.3+i*1.5,y,front+.34*side,.15,2.5,.68,m.trim);
    }
    part(24.3,ROOF+.13,front-.1*side,48.6,.26,.2,m.coping);
    part(24.3,1.95,front+.045*side,48.2,3.28,.14,m.glassDeep);
    for (let i=0; i<=24; i++) part(.3+i*2,1.95,front+.14*side,.1,3.4,.16,m.metal);
    for (const y of [1,2.72]) part(24.3,y,front+.13*side,48.2,.085,.12,m.slate);
    part(24.3,3.74,front+.26*side,48.6,.32,.6,m.trim);
  }
  for (const end of [0,48.6]) part(end,ROOF+.13,-11.3,.19,.26,22.3,m.coping);
  part(-.03,2,-5.6,.13,3.35,10.9,m.glassDeep);
  for (let i=1;i<6;i++) part(-.12,2,-2*i,.18,3.4,.11,m.metal);
  // Rooftop service room, tanks and two separate photovoltaic fields
  // traced from the Lands Department orthophoto.
  part(15.55,ROOF+1.72,-4.45,13.8,3.44,7.1,m.trim,true);
  part(15.55,ROOF+3.46,-4.45,14,.16,7.3,m.coping);
  for (const x of [29.2,39.3]) {
    const drum = addMesh(lib,new THREE.Mesh(new THREE.CylinderGeometry(1.52,1.52,2.85,16),m.cream));
    drum.position.set(x,ROOF+1.42,-3.2);
    const lid = addMesh(lib,new THREE.Mesh(new THREE.CylinderGeometry(1.64,1.64,.18,16),m.tileWhite));
    lid.position.set(x,ROOF+2.9,-3.2);
  }
  const cells = new THREE.MeshStandardMaterial({color:0x324456,roughness:.43});
  function array(x,y,z,columns,rows) {
    part(x,y,z,columns*1.1+.15,.15,rows*2+.15,m.metal);
    part(x,y+.1,z,columns*1.1,.08,rows*2,cells);
    for (let i=1;i<columns;i++) part(x+(i-columns/2)*1.1,y+.15,z,.045,.035,rows*2,m.slate);
    for (let i=1;i<rows;i++) part(x,y+.16,z+(i-rows/2)*2,columns*1.1,.04,.071,m.slate);
  }
  array(20.4,ROOF+.14,-15.5,35,6);
  array(15.55,ROOF+3.64,-4.45,10,2);
  array(4.25,ROOF+.14,-5.2,5,4);

  // Broad, flat porte-cochère and two square piers outside the door.
  part(ENTRY,3.55,3.53,7.56,.45,7.06,m.coping,true);
  for (const offset of [-2.78,2.78]) part(ENTRY+offset,1.72,4.7,.49,3.44,.58,m.sand,true);
  part(ENTRY,1.38,.26,5.38,2.76,.12,m.glassDark);
  part(ENTRY,2.96,.32,5.38,.76,.18,lintel(THREE,m.cream));
  for (const i of [-2,-1,0,1,2]) part(ENTRY+i*1.29,1.3,.35,.075,2.6,.08,m.metal);
  for (const i of [-1,1]) part(ENTRY+i*.19,1.13,.43,.052,.63,.095,m.cream);
  part(ENTRY,1.02,.365,5.15,.048,.04,m.metal);

  buildTerrace(THREE,lib,part,m);
  return lib;
}

// LandsD pedestrian links 150007585, 150007310 and 150007563 run
// across the terrace, not through the posts. Resolve the hidden risers
// from the landing levels and runs. These counts are estimates.
function buildTerrace(THREE,lib,part,m) {
  const bottom = -3;
  function landing(x0,x1,z0,z1,y,material=m.shoreLite,kind='terrace') {
    const block = part((x0+x1)/2,(y+bottom)/2,(z0+z1)/2,x1-x0,y-bottom,z1-z0,material);
    block.userData.walkDeck = kind;
    return block;
  }
  // A continuous crosswalk on the upper terrace, through the canopy.
  landing(-2.56,19.2,0,5.15,0);
  function stairs(from,to,width,top,base,n,centre,east=false) {
    const run = (to-from)/n;
    for (let i=0; i<n; i++) {
      const a = from+i*run, b = a+run;
      const y = top+(base-top)*i/n;
      const t = east ? [a,b,centre-width/2,centre+width/2]
        : [centre-width/2,centre+width/2,a,b];
      landing(...t,y,m.concrete,'steps');
      if (east) part(b-.04,y+.005,centre,.072,.01,width,m.coping);
      else part(centre,y+.005,b-.04,width,.01,.072,m.coping);
    }
  }
  stairs(5.15,7.75,4,0,12.2-GROUND,9,ENTRY);
  // Match the existing footway at 11.93 mPD. Use the very same
  // inclined top face for walking and rendering the pavement.
  const fall = 12.2-11.93, run = 1.47;
  const pitch = Math.atan2(fall,run);
  const apron = part(ENTRY,12.2-GROUND-fall/2-.28*Math.cos(pitch),
    7.75+run/2-.28*Math.sin(pitch),4,.56,Math.hypot(run,fall),m.brickWalk);
  apron.rotation.x = pitch;
  apron.userData.walkDeck = 'path';
  stairs(19.2,22.75,2.15,0,12.04-GROUND,10,2.7,true);
  landing(22.75,23.15,1.625,3.775,12.04-GROUND);
  // Western return. The first few steps are visible from the road;
  // the small upper flight is under the tree on the corner.
  stairs(5.15,7.1,2.45,0,12.5-GROUND,7,-1.25);
  landing(-2.475,-.025,7.1,7.75,12.5-GROUND,m.brickWalk);
  stairs(0,1.1,2.45,14.24-GROUND,0,3,-1.25);
  landing(-2.475,-.025,-1.64,0,14.24-GROUND);

  // Low stone planters flank the steps. Keep the path at z=2.7
  // clear for the side approaches and leave a gap at the portal.
  const stone = new THREE.IcosahedronGeometry(1,0);
  const rockPalette = [m.stoneDark,m.cobble,m.roof,m.stoneRubble,m.stoneDark];
  const foliage = new THREE.IcosahedronGeometry(1,1);
  // The mature tree in CUHK photo 58 shades the western return.
  // Keep the trunk between the western steps and the uphill path
  // to the pond. The higher path passes under the western crown.
  const trunk = addMesh(lib,new THREE.Mesh(new THREE.CylinderGeometry(.27,.39,9.9,9),m.bark));
  trunk.position.set(-3.15,3.3,3.56);
  for (const [x,y,z,r] of [[-3.85,7.73,3.6,3.74],[-2.16,6.22,5.33,2.73],
    [-6.24,5.88,4.64,2.52],[-4.18,6.6,.98,2.94],[.15,6.47,4.42,2.38]]) {
    const crown = addMesh(lib,new THREE.Mesh(foliage,y>6.3?m.banyan:m.willow));
    crown.position.set(x,y+3.6,z);
    crown.scale.set(r,r*.89,r);
    const start = new THREE.Vector3(-3.15,5.84,3.56);
    const branch = crown.position.clone().sub(start);
    const limb = addMesh(lib,new THREE.Mesh(new THREE.CylinderGeometry(.1,.23,branch.length(),6),m.bark));
    limb.position.copy(start).addScaledVector(branch,.5);
    limb.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),branch.normalize());
  }
  for (const [a,b] of [[.06,ENTRY-2.02],[ENTRY+2.02,19.2]]) {
    const span = b-a, mid = (a+b)/2;
    part(mid,-.76,4.72,span,2.04,1.01,m.stoneRubble);
    part(mid,.27,4.72,span,.095,1.04,m.stone);
    part(mid,.32,4.72,span-.26,.06,.74,m.bark);
    for (let j=0;j<4;j++) {
      const count = Math.round(span/.55)+j%2;
      for (let i=0;i<count;i++) {
        const style = (i*7+j*3)%5;
        const mat = rockPalette[style];
        const rock = addMesh(lib,new THREE.Mesh(stone,mat),false);
        rock.position.set(a+(i+.5)*span/count,.045-.393*j,5.207);
        rock.rotation.z = style*.96;
        rock.scale.set(span/count*.61,.235,.106);
      }
    }
    const shrubs = Math.floor(span/1.56);
    for (let i=0; i<shrubs; i++) {
      const bush = addMesh(lib,new THREE.Mesh(foliage,i%2 ? m.hedge : m.banyan));
      bush.position.set(a+(i+.5)*span/shrubs,.71,4.75);
      bush.scale.set(.66,.51+.08*(i%3),.56);
    }
  }
}
