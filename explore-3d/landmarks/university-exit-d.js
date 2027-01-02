import * as THREE from 'three';
import { D_RISE } from './university-grade.js';

// North pavilion, April 2025. Compare Commons University_Station_Exit_D_2025_04_part1.jpg,
// part2.jpg, University_Station_Exit_D_concourse_2025_04_part1.jpg and the clearer
// five nosings in University_Sta_Exit_D.JPG (2012). MTR layouts/uni.pdf puts the
// shop, ticket machines and gates on P1 itself. No second flight or lift here.
// Local metres: +X towards the track, +Z towards the main station, Y=0 at gates.
export function addExitD(group, mats, centerline, toScene, signs) {
  const start = centerline.findIndex(p => p.z >= -116);
  if (start < 0 || !centerline[start + 3]) return;
  const p = centerline[start + 2], scale = .55;
  const pavilion = new THREE.Group();
  pavilion.name = 'university-exit-d';
  pavilion.position.set(p.x, p.y + .44, p.z);
  pavilion.rotation.y = p.yaw;
  pavilion.scale.setScalar(scale);
  group.add(pavilion);

  const white = mats.canopyWhite, steel = mats.canopySilver;
  const stone = mats.stairConcrete, floor = mats.concrete;
  const ink = mats.escalatorTread;
  const leaves = new THREE.MeshStandardMaterial({color:0x436c35,roughness:.9});
  const warm = new THREE.MeshBasicMaterial({color:0xfffce8});
  function mesh(geo, mat, name, deck) {
    const part = new THREE.Mesh(geo, mat);
    part.name = 'university-exit-d-' + name;
    part.receiveShadow = true;
    if (deck) part.userData.walkDeck = deck;
    if (name==='hall' || name==='threshold') part.userData.recessed = true;
    pavilion.add(part);
    return part;
  }
  function block(x, y, z, w, h, d, mat, name, deck) {
    const part = mesh(new THREE.BoxGeometry(w,h,d), mat, name, deck);
    part.position.set(x,y,z);
    return part;
  }
  function quad(a,b,c,d,mat,name,deck) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a,...b,...c,...d],3));
    g.setIndex([0,1,2,0,2,3]);
    g.computeVertexNormals();
    return mesh(g,mat,name,deck);
  }
  function bar(a,b,r,mat=steel,name='rail') {
    const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const part = block(a[0]+v.x/2,a[1]+v.y/2,a[2]+v.z/2,r,v.length(),r,mat,name);
    part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
  }
  function guard(a,b,screen=false) {
    const at = (t,h) => a.map((v,i) => v+t*(b[i]-v)+(i===1 ? h : 0));
    const n = Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/1.8);
    const h = screen ? 1.08 : .91;
    bar(at(0,h),at(1,h),screen ? .064 : .047);
    for (let i=0; i<=n; i++) bar(at(i/n,-.03),at(i/n,h),.055);
    if (screen) {
      bar(at(0,.12),at(1,.12),.09,white);
      quad(at(0,.03),at(0,h),at(1,h),at(1,.03),mats.escalatorGlass,'screen');
    }
  }

  // Follow LandsD 150008050 at pavement level. Narrow the east edge
  // around the kerb of the parking drive (923320389), then open out
  // into the forecourt beside the stairs and the ramp.
  function local(e,s) {
    const [x,z] = toScene(e,s);
    const dx=x-p.x, dz=z-p.z, c=Math.cos(p.yaw), t=Math.sin(p.yaw);
    return [(dx*c-dz*t)/scale, (dx*t+dz*c)/scale];
  }
  const [roadX,roadZ] = local(636.2,2193.2);
  // Match the rendered Station Road footway at its outer kerb.
  const roadY = -D_RISE + .145;
  const [bendX,bendZ] = local(639.1,2196.3);
  const [midX,midZ] = local(632.9,2208.6);
  const toe = -D_RISE;
  const sections = [
    [[roadX,roadY,roadZ+1.55],[roadX,roadY,roadZ-1.55]],
    [[roadX+1,roadY,roadZ+1.55],[roadX+1,roadY,roadZ-1.55]],
    [[bendX-1.45,toe,bendZ+1.55],[bendX+.9,toe,bendZ-1.55]],
    [[-34.3,toe,-18],[-32.17,toe,-18]],
    [[-33.7,toe,-15],[-31.4,toe,-15]],
    [[-33.31,toe,-13],[-30.6,toe,-13]],
    [[midX-2,toe,midZ],[midX+2,toe,midZ]],
    [[-29.85,toe,-3.9],[-22.6,toe,-3.9]],
  ];
  for (let i=1; i<sections.length; i++) {
    const [a,b]=sections[i-1], [c,d]=sections[i];
    quad(a,c,d,b,floor,'approach','path');
    for (const [u,v] of [[a,c],[b,d]]) {
      quad(u,v,[v[0],toe-1,v[2]],[u[0],toe-1,u[2]],mats.retaining,'bank');
      guard(u,v,true);
    }
  }
  // The entrance landing aligns with OSM way 294923489. The ramp on
  // 294923516 returns across the windows to the same landing.
  block(-26.225,toe-.5,4.35,7.25,1,16.5,stone,'court','path');
  block(-17.25,toe-.5,4.35,10.7,1,16.5,mats.retaining,'base');
  guard([-29.85,toe,-3.9],[-29.85,toe,12.6],true);
  guard([-29.85,toe,12.6],[-22.6,toe,12.6],true);
  block(-29.87,toe-.16,4.35,.28,.32,16.46,mats.concWall,'coping');
  block(-27.63,toe+2.45,8.7,.115,4.9,.115,steel,'lamp');
  bar([-27.63,toe+4.88,8.7],[-26.58,toe+5.08,8.7],.09);
  block(-26.55,toe+5,8.7,.78,.16,.33,steel,'lamp-head');
  block(-26.55,toe+4.91,8.7,.64,.03,.24,warm,'lamp-light');
  guard([-22.6,toe,-3.9],[-22.6,toe,-2.55],true);
  block(-15.45,-.38,4.85,7.1,.76,15.3,floor,'hall','path');
  block(-19.97,-.38,.35,1.94,.76,5.9,floor,'landing','path');
  const foot = -22.6, tread = (-20.94-foot)/5;
  for (let i=0; i<5; i++) {
    const x=foot+i*tread, h=D_RISE*(i+1)/5;
    block(x+tread/2,toe+h/2,.35,tread,h,5.9,stone,'stairs','steps');
    block(x+.018,toe+h+.004,.35,.036,.008,5.65,ink,'nosing');
  }
  block(-22.95,toe+.01,.35,.49,.02,5.68,mats.hallWall,'attention');
  for (const z of [-2.52,-.53,1.23,3.22]) {
    const side = z < -2 || z > 3;
    guard([foot,toe+.08,z],[-20.94,0,z],side);
    if (!side) bar([foot-.28,toe+.99,z],[foot,toe+.99,z],.047);
  }
  // Separate the first run, level turning square and return so the
  // collision surface has the same two changes of slope as the paving.
  // Allow for the diagonal from node 1800 to 1805. A handrail on
  // the stair stringer line would pinch the inside of the lower bend.
  const inside = -21.24;
  // Split the rise in proportion to each run, keeping the turn level.
  const run = 10.55-3.3, bend = toe*run/(run+inside-foot);
  quad([-22.6,toe,10.55],[-22.6,toe,12.5],[inside,bend,12.5],[inside,bend,10.55],floor,'ramp','path');
  block((inside-19)/2,bend-.07,11.525,-19-inside,.14,1.95,floor,'turn','path');
  quad([inside,0,3.3],[inside,bend,10.55],[-19,bend,10.55],[-19,0,3.3],floor,'ramp','path');
  quad([inside,0,3.3],[inside,bend,10.55],[inside,toe,10.55],[inside,toe,3.3],stone,'ramp-side');
  guard([inside,0,3.3],[inside,bend,10.55],true);
  guard([-22.6,toe,10.55],[inside,bend,10.55],true);
  guard([-22.6,toe,12.5],[inside,bend,12.5],true);
  guard([inside,bend,12.5],[-19,bend,12.5],true);
  block(-21.92,toe+.15,6.92,1.36,.3,7.2,mats.retaining,'planter');
  block(-21.92,toe+.37,6.92,1.12,.22,6.97,leaves,'bed');
  for (const z of [4.2,6.9,9.6]) {
    const shrub=mesh(new THREE.IcosahedronGeometry(.52,1),leaves,'shrub');
    shrub.position.set(-21.92,toe+.64,z);
    shrub.scale.y=.74;
  }

  // Match the actual two segments of the curved P1 edge. The platform's
  // fall continues to the outside of the gate bank, avoiding a raised lip.
  const lip = i => {
    const q = centerline[start+i], a = q.yaw-p.yaw;
    const x=q.x-p.x, z=q.z-p.z, c=Math.cos(p.yaw), s=Math.sin(p.yaw);
    return [(x*c-z*s-5.60*Math.cos(a))/scale, (q.y-p.y)/scale,
      (x*s+z*c+5.60*Math.sin(a))/scale];
  };
  for (const i of [1,2]) {
    const a=lip(i), b=lip(i+1);
    quad([-11.9,0,a[2]],[-11.9,0,b[2]],b,a,floor,'threshold','path');
  }

  guard(lip(0),lip(1),true);
  guard(lip(1),[-11.9,0,-2.78],true);

  // Folded eaves and rooflights from LandsD imagery tile 20/856950/457267.
  // The CEDD 2020 DSM (7-NE-22A/B) falls about 2 m from the high
  // entrance ridge towards P1. The south corner turns down over the ramp.
  const ridge = x => Math.min(12, .4+1.64*(x+22.9));
  const roof = (x,z) => 6.94-.19*(x+22.9)+.105*z
    -.53*Math.max(0,.4-z)-.36*Math.max(0,z-ridge(x));
  const top = (x,z,h=0) => [x,roof(x,z)+h,z];
  const front = z => roof(-19,z);
  const bays = x => [-2.9,.4,ridge(x),12.75];
  function panel(a,b,material) {
    const u=bays(a), v=bays(b);
    for (let i=0; i<3; i++) {
      const skin=quad(top(a,u[i]),top(a,u[i+1]),top(b,v[i+1]),top(b,v[i]),material,'roof');
      skin.castShadow=material===white;
    }
  }
  panel(-22.9,-19,white);
  for (let i=0; i<8; i++) {
    const x=-19+i*1.1;
    panel(x,x+.67,white);
    panel(x+.67,x+1.1,mats.barrierGlass);
    const cuts=bays(x);
    for (let j=0; j<3; j++) bar(top(x,cuts[j],-.12),top(x,cuts[j+1],-.12),.23,white,'rib');
  }
  for (const [a,b] of [[-2.9,.4],[.4,12.75]]) {
    quad(top(-22.9,a),top(-22.9,b),top(-22.9,b,-.38),top(-22.9,a,-.38),white,'fascia');
    bar(top(-22.52,a,-.24),top(-22.52,b,-.24),.07,warm,'light');
  }
  const gable=bays(-19);
  for (let i=0; i<3; i++) {
    const a=gable[i], b=gable[i+1];
    quad([-19,3.25,a],top(-19,a),top(-19,b),[-19,3.25,b],mats.concWall,'gable');
  }
  for (const z of [-2.78,12.56]) {
    quad(top(-22.9,z),top(-19,z),[-19,0,z],[-20.1,0,z],mats.concWall,'fin');
    const edges=[-22.9,-19,-15.83,-11.9,-10.2];
    for (let j=1; j<edges.length; j++) {
      const a=edges[j-1], b=edges[j];
      if (a>=-19 && b<=-11.9) quad([a,0,z],top(a,z),top(b,z),[b,0,z],white,'end');
      const side=z<0 ? -2.9 : 12.75;
      quad(top(a,side),top(b,side),top(b,side,-.3),top(a,side,-.3),white,'fascia');
    }
  }
  block(-19.02,3.73,.35,.28,.96,5.98,white,'lintel');
  const board=mesh(new THREE.PlaneGeometry(4.17,.86),
    new THREE.MeshStandardMaterial({map:signs.exitD}),'name');
  board.position.set(-19.17,3.74,.35);
  board.rotation.y=-Math.PI/2;
  block(-19,1.66,7.89,.06,3.32,9.18,mats.escalatorGlass,'glazing');
  for (const z of [-2.62,...Array.from({length:9},(_,i)=>3.28+i*1.15)]) {
    block(-19.08,front(z)/2,z,.19,front(z),.16,white,'mullion');
  }
  quad([-11.9,0,3.46],top(-11.9,3.46),top(-11.9,12.56),[-11.9,0,12.56],mats.concWall,'rear');
  block(-15.5,1.84,9.41,6.82,3.68,5.92,mats.tealGlass,'shop');
  block(-15.5,1.56,6.41,5.5,3.1,.12,steel,'shutter');
  for (let j=0;j<12;j++) block(-15.5,.15+j*.236,6.33,5.45,.024,.025,mats.hallWall,'shutter-slat');
  block(-15.5,3.23,6.29,5.85,.34,.24,white,'shop-band');

  // Stainless ticket barriers with an open wide lane. Keep each reader
  // over its own pedestal so neither direction has a rail across the aisle.
  const violet = new THREE.MeshStandardMaterial({color:0x923e79});
  for (const z of [-2.1,-.8,.84,2.4,3.35]) {
    block(-12.92,.51,z,1.84,1.02,.32,steel,'gate');
    block(-13.64,1.055,z,.38,.09,.3,ink,'reader');
    block(-13.66,1.103,z,.18,.012,.21,mats.escalatorYellow,'pad');
    const trim = z > .9 ? mats.tealFrame : z > 0 ? violet : mats.hallWall;
    block(-13.85,.50,z,.03,.97,.30,trim,'gate-end');
    block(-13.87,.79,z,.02,.23,.22,ink,'indicator');
  }
  for (const z of [4.56,5.72]) {
    block(-12.7,1.1,z,1.14,2.2,1.08,steel,'machine');
    block(-13.29,1.4,z,.045,.54,.68,ink,'screen');
    block(-13.31,2.04,z,.06,.21,1.08,mats.escalatorYellow,'machine-band');
  }
  for (const z of [-1.33,1.88]) {
    block(-13.07,2.98,z,.16,.56,2.57,ink,'gate-board');
    for (const dz of [-.95,.95]) bar([-13.07,3.26,z+dz],[-13.07,roof(-13.07,z+dz)-.12,z+dz],.045);
  }
  const letter=mesh(new THREE.PlaneGeometry(.53,.53),
    new THREE.MeshStandardMaterial({map:signs.D}),'letter');
  letter.position.set(-12.98,2.98,1.88);
  letter.rotation.y=Math.PI/2;
  for (const z of [-1.4,.02]) {
    block(-16.45,.008,z,4.76,.016,.28,mats.hallWall,'guide');
    block(-14.52,.01,z,.57,.02,.57,mats.hallWall,'attention');
  }
}
