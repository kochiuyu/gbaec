import * as THREE from 'three';
import { batch, rectangle } from './ma-on-shan.js';
import { cars, centre, doorAt, pitch } from './station-walks.js';
import { carLength, forward, lines, stops } from './tuen-ma-line.js';

const steel=0xb9c5cd, graphite=0x253443, red=0xbc2437, pearl=0xf1f0e9;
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
    box(body,sign*carLength/2,0,0,.32,2.4,2.94,graphite);
    box(body,sign*length/2,.02,0,.08,2.4,2.86,pearl);
    box(body,sign*(length/2-.05),.02,0,.04,2.19,1.33,steel);
    box(body,sign*(length/2-.09),.94,0,.025,1,.94,graphite);
  }
  body.finish();
  return group;
}

function cab() {
  const group=new THREE.Group(), front=batch(group,'Driving cab');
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
    }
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
    carAt:i=>fleet[Math.floor(i/4)].car});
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
