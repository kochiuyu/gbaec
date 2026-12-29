import * as THREE from 'three';
import { batch, rectangle } from './ma-on-shan.js';
import { cars, centre, doorAt, pitch } from './station-walks.js';
import { carLength, forward, lines, stops } from './tuen-ma-line.js';

const steel=0xb9c5cd, graphite=0x253443, red=0xbc2437, pearl=0xf1f0e9;
// The articulated section starts just inside each car's end frame.
const joint=.42;
const leafTime=.85, dwell=12, last=stops.length-1;
const travel=(a,b)=>Math.abs(b-a)/32+5;

// Build a single shared body. Open window bays allow an actual view of
// the town from inside, including on the far side of the sliding doors.
function box(mesh,x,y,z,l,h,w,color) {
  const ring=rectangle(x,z,l,w,0);
  mesh.sides(ring,y,y+h,color);
  mesh.face(ring,y+h,color);
  mesh.face(ring,y,color);
}
function carriage() {
  const group=new THREE.Group();
  const body=batch(group,'Tuen Ma carriage');
  const length=carLength-.3;
  box(body,0,-.37,0,length,.37,3.06,graphite);
  box(body,0,0,0,length,.035,3.06,0x8c9ead);
  box(body,0,2.47,0,length,.24,3.08,steel);
  box(body,0,2.43,0,length,.04,3,pearl);
  for (const x of [-5.9,5.9]) {
    box(body,x,2.71,0,3.2,.29,2.1,0x697784);
    box(body,x,-.92,0,2.45,.62,2.18,graphite);
    for (const dx of [-.84,.84]) box(body,x+dx,-1.01,0,.4,.45,1.8,0x12202a);
  }
  for (const sign of [-1,1]) {
    const z=1.47*sign;
    box(body,0,2.06,z,length,.44,.14,steel);
    box(body,0,2.09,z*1.036,length,.23,.06,red);
    box(body,0,2.38,sign*.97,length,.06,.19,0xfff6d8);
    box(body,0,2.08,sign*.67,length,.045,.045,0xffbb32);
    for (let i=-2;i<=2;i++) {
      const x=i*pitch;
      const w=Math.abs(i)===2 ? 1.28 : 2.9;
      const u=Math.abs(i)===2 ? x-Math.sign(i)*(w/2+.15) : x;
      box(body,u,0,z,w,.9,.14,steel);
      box(body,u,.18,z*1.05,w,.14,.036,red);
      for (const y of [.86,1.94]) box(body,u,y,z,w,.13,.14,graphite);
      for (const dx of [-1,1]) box(body,u+dx*(w/2-.07),.92,z,.14,1.03,.14,graphite);
      if (Math.abs(i)===2) continue;
      box(body,x,.37,sign*1.15,2.6,.13,.49,0x448795);
      box(body,x,.48,sign*1.37,2.6,.36,.09,0x57a2ac);
      for (const dx of [-1.27,1.27]) {
        box(body,x+dx,.04,sign*.87,.048,2.38,.048,0xffb824);
        box(body,x+dx,1.78,sign*.67,.045,.34,.04,0xeeae2e);
        box(body,x+dx,1.76,sign*.67,.18,.04,.04,0xeeae2e);
      }
    }
    // Saloon end frames leave the full centre aisle open. Only the
    // two driving cabs have a solid door across the centre.
    const x=sign*(carLength/2-joint);
    for (const edge of [-1,1]) {
      box(body,x,0,edge*1.14,.16,2.43,.72,pearl);
      box(body,x,.05,edge*.805,.19,2.15,.07,steel);
      box(body,x-sign*.11,.79,edge*.91,.055,1.12,.055,0xffc146);
    }
    box(body,x,2.17,0,.18,.26,1.58,pearl);
    box(body,x-sign*.10,2.22,0,.04,.09,1.21,0xfffaea);
    box(body,x-sign*.12,.037,0,.07,.009,1.55,0xf1bf4e);
    // Thresholds bridge the small gap to the island at the open doors.
    for (let j=0;j<4;j++) {
      const u=(j-1.5)*pitch;
      box(body,u,-.04,sign*1.565,1.65,.068,.23,steel);
      box(body,u,.034,sign*1.35,1.63,.01,.06,0xe7b338);
    }
  }
  // Ceiling panels and contrasting floor margins lead through the aisle.
  for (let j=-3;j<=3;j++) {
    box(body,j*2.4,2.408,0,1.94,.026,.5,0xfffbea);
    for (const side of [-1,1]) box(body,j*2.4,2.4,side*.34,2.38,.04,.035,steel);
  }
  for (const side of [-1,1]) box(body,0,.037,side*.69,17.38,.006,.035,0xbeced4);
  body.finish();
  return group;
}

function cab() {
  const group=new THREE.Group(), front=batch(group,'Driving cab');
  box(front,-joint,.01,0,.15,2.39,1.6,steel);
  box(front,-joint-.09,.93,0,.03,1,.95,graphite);
  box(front,.12,-.19,0,.68,2.71,2.94,red);
  box(front,.48,.59,0,.14,1.77,2.73,graphite);
  box(front,.56,.95,0,.05,1.1,2.36,0x244459);
  box(front,.48,-.12,0,.22,.33,2.78,steel);
  for (const z of [-1,1]) box(front,.57,.42,z,.1,.24,.48,0xfff1b3);
  front.finish();
  return group;
}

// Both sliding leaves share geometry across every car. The matching
// half-height leaves on each platform move in the same direction.
function leaves(sign,platform) {
  const group=new THREE.Group();
  const mesh=batch(group,platform?'Platform gates':'Train doors');
  for (let i=0;i<(platform?cars*4:4);i++) {
    const x=(platform?doorAt(i):(i-1.5)*pitch)+sign*.42;
    box(mesh,x,0,0,.84,platform ? .54 : .91,.08,steel);
    box(mesh,x,platform?1.47:1.86,0,.84,platform ? .12 : .21,.08,graphite);
    box(mesh,x-sign*.38,.51,0,.065,platform ? .99 : 1.47,.08,graphite);
    if (platform) box(mesh,x,.77,0,.84,.055,.08,steel);
    else {
      box(mesh,x,.86,0,.84,.1,.08,graphite);
      box(mesh,x+sign*.37,.89,0,.094,.99,.08,graphite);
    }
  }
  mesh.finish();
  return group;
}

// Each bellows ring spans the two adjacent car end transforms. Its
// threshold and the passenger use the same interpolation across a bend.
function gangway(group,left,right) {
  const positions=[], colors=[], indices=[];
  const edge=carLength/2-joint;
  const anchors=[];
  function quad(a,b,y,z,Y,Z,tint) {
    const i=anchors.length;
    const color=new THREE.Color(tint);
    for (const [t,h,v] of [[a,y,z],[a,Y,Z],[b,Y,Z],[b,y,z]]) {
      anchors.push([t,h,v]);
      positions.push(0,0,0);
      colors.push(color.r,color.g,color.b);
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  for (let i=0;i<10;i++) {
    const a=i/10,b=(i+1)/10;
    const tint=i%2 ? 0x536272 : 0x2b3746;
    quad(a,b,.046,-.8,.046,.8,i%2 ? 0x778594 : 0x8999a5);
    quad(a,b,2.21,-.8,2.21,.8,tint);
    for (const side of [-1,1]) {
      quad(a,b,0,side*.78,2.23,side*.78,tint);
      quad(a,b,-.18,side*1.37,2.43,side*1.37,tint);
    }
  }
  const geometry=new THREE.BufferGeometry();
  const attribute=new THREE.Float32BufferAttribute(positions,3);
  geometry.setAttribute('position',attribute);
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.name='Flexible gangway';
  mesh.userData.noCast=true;
  group.add(mesh);
  const a=new THREE.Vector3(),b=new THREE.Vector3();
  function point(t,y,z) {
    a.set(edge,y,z).applyMatrix4(left.matrix);
    b.set(-edge,y,z).applyMatrix4(right.matrix);
    return a.lerp(b,t);
  }
  function update() {
    anchors.forEach(([t,y,z],i)=>{
      const v=point(t,y,z);
      attribute.setXYZ(i,v.x,v.y,v.z);
    });
    attribute.needsUpdate=true;
    geometry.computeBoundingSphere();
  }
  return {update,point};
}

function buildTrain(line,group,parts) {
  const {side,marks,sample}=line;
  const fleet=Array.from({length:cars},(_,i)=>{
    const car=parts.body.clone();
    if (!i || i===cars-1) {
      const nose=parts.cab.clone();
      nose.position.x=(i?1:-1)*carLength/2;
      if (!i) nose.rotation.y=Math.PI;
      car.add(nose);
    }
    const doors=[];
    for (const sign of [-1,1]) for (const panel of parts.doors) {
      const leaf=panel.clone();
      leaf.position.z=sign*1.55;
      car.add(leaf);
      if (sign===-side) doors.push(leaf);
    }
    group.add(car);
    return {car,doors};
  });
  const joints=fleet.slice(1).map(({car},i)=>gangway(group,fleet[i].car,car));
  function passenger(x,z,eye) {
    const i=Math.floor(x/carLength+cars/2);
    const car=fleet[i].car;
    const u=x-(i-(cars-1)/2)*carLength;
    let yaw=car.rotation.y;
    if (Math.abs(u)<=carLength/2-joint) {
      eye.set(u,1.62,z).applyMatrix4(car.matrix);
    } else {
      const j=u<0 ? i-1 : i;
      const k=(x-(j+1-cars/2)*carLength+joint)/(2*joint);
      eye.copy(joints[j].point(k,1.62,z));
      const start=fleet[j].car.rotation.y;
      const delta=fleet[j+1].car.rotation.y-start;
      yaw=start+k*Math.atan2(Math.sin(delta),Math.cos(delta));
    }
    group.localToWorld(eye);
    return yaw;
  }
  const gates=stops.map(r=>{
    const frame=new THREE.Group();
    const [x,z]=r.at(centre(r),4.65*side*forward(r));
    frame.position.set(x,r.platform,z);
    frame.rotation.y=-r.yaw;
    frame.add(...parts.gates.map(p=>p.clone()));
    group.add(frame);
    return frame.children;
  });
  function slide(pair,k) {
    pair[0].position.x=-.86*k;
    pair[1].position.x=.86*k;
  }
  let distance;
  function place(d,open) {
    for (let i=0;i<cars;i++) {
      const {car,doors}=fleet[i];
      slide(doors,open);
      if (distance===d) continue;
      const u=d+(i-(cars-1)/2)*carLength;
      const a=sample(u-6),b=sample(u+6);
      car.position.copy(a).lerp(b,.5);
      const dir=b.sub(a).normalize();
      car.rotation.set(0,-Math.atan2(dir.z,dir.x),Math.asin(dir.y),'YXZ');
      car.updateMatrix();
    }
    if (distance!==d) for (const link of joints) link.update();
    distance=d;
    gates.forEach((pair,i)=>slide(pair,d===marks[i]?open:0));
  }
  // Both independent shuttles reverse at the limits of the model. Use
  // a trapezoidal speed profile, braking to rest before doors release.
  const train={side,from:side<0?0:last,dir:-side,phase:'stop',time:0};
  function dock(index,dir) {
    Object.assign(train,{from:index,dir,phase:'stop',time:0});
    place(marks[index],1);
  }
  function arrive() {
    const index=train.from+train.dir;
    dock(index,index===last?-1:index===0?1:train.dir);
  }
  function depart() {
    train.phase='run';
    train.time=0;
  }
  function tick(dt) {
    train.time+=dt;
    const a=marks[train.from];
    if (train.phase==='stop') {
      if (train.time>=dwell) depart();
      return;
    }
    const b=marks[train.from+train.dir], duration=travel(a,b);
    const t=train.time-leafTime;
    if (t<0) return place(a,-t/leafTime);
    if (t>=duration+leafTime) return arrive();
    if (t>=duration) return place(b,(t-duration)/leafTime);
    const elapsed=Math.min(t,duration-t);
    const ramp=elapsed<5?elapsed*elapsed/10:elapsed-2.5;
    const k=ramp/(duration-5);
    place(THREE.MathUtils.lerp(a,b,t<duration/2?k:1-k),0);
  }
  dock(train.from,train.dir);
  return Object.assign(train,{dock,depart,arrive,tick,
    fraction:()=> (distance-marks[train.from])/(marks[train.from+train.dir]-marks[train.from]),
    passenger});
}

export function createTrains(town) {
  const group=new THREE.Group();
  group.name='Tuen Ma Line';
  group.userData.noBatch=true;
  town.add(group);
  const parts={body:carriage(),cab:cab(),doors:[leaves(-1,false),leaves(1,false)],
    gates:[leaves(-1,true),leaves(1,true)]};
  return lines.map(line=>buildTrain(line,group,parts));
}
