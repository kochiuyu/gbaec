import * as THREE from 'three';
import { batch, rectangle } from './ma-on-shan.js';
import { bays, cars, centre, doorAt, doorCount, pitch, carLength, hasOpenBay, poleOffsets } from './station-walks.js';
import { forward, lines, stops } from './tuen-ma-line.js';

const steel=0xb9c5cd, graphite=0x253443, red=0xbc2437, pearl=0xf1f0e9;
// The articulated section starts just inside each car's end frame.
const joint=.46;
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
const xyz=(...p)=>new THREE.Vector3(...p);
const porcelain=0xf5f4ed, chrome=0x9ea7ad, grip=0xffc400, rubber=0x222629;
const benchRed=0xb62522;
const end=carLength/2-joint;

// Hexagonal tubing follows the bent centre line. Keep the section normal
// fixed perpendicular to the bend plane to avoid twisting at the elbows.
function rail(mesh,points,r=.019,tint=chrome,normal=xyz(0,0,1)) {
  const shades=[.45,.85,1.65,1.15,.63,.38].map(k=>new THREE.Color(tint).multiplyScalar(k).getHex());
  let prev;
  for (let i=0;i<points.length;i++) {
    const d=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]);
    const side=normal.clone().cross(d).normalize();
    const ring=shades.map((_,k)=>{
      const a=k*Math.PI/3;
      return points[i].clone().addScaledVector(side,r*Math.cos(a)).addScaledVector(normal,r*Math.sin(a));
    });
    if (prev) for (let k=0;k<6;k++) {
      const j=(k+1)%6;
      mesh.quad(prev[k],prev[j],ring[j],ring[k],shades[k]);
    }
    prev=ring;
  }
}

// Red back pads and a single pressed steel pan with a scallop for each
// seat. Leave the multipurpose bay in the third and sixth cars clear.
function bench(mesh,x,side,n) {
  const w=n*.49;
  const block=(z,y,l,h,d,c)=>box(mesh,x,y,side*z,l,h,d,c);
  block(1.3,.15,w-.24,.29,.19,0x505759);
  block(1.15,.391,w,.05,.5,0x71787a);
  block(1.346,.635,w,.201,.088,benchRed);
  block(1.346,.618,w,.023,.075,0x811920);
  block(1.348,.836,w-.015,.013,.065,0xe04538);
  block(1.13,.04,w+.03,.003,.64,0x47474a);
  const profile=[[.897,.421],[.91,.456],[.97,.47],[1.18,.449],[1.32,.453],[1.37,.49],[1.39,.618]];
  for(let j=0;j<n;j++) {
    const start=x-w/2+.49*j;
    const slice=(dx,lift)=>profile.map(([z,y])=>xyz(start+dx,y+lift,side*z));
    let a=slice(0,.021);
    for(const [dx,lift] of [[.11,0],[.38,0],[.49,.021]]) {
      const b=slice(dx,lift);
      for(let k=1;k<a.length;k++) mesh.quad(a[k-1],a[k],b[k],b[k-1],
        [0x919ba1,0xe2e5e6,0xb6bdbe,0x9ea3a7,0xd2d5d6,0x858c91][k-1]);
      a=b;
    }
  }
  for (const sign of [-1,1]) {
    const u=x+sign*w/2;
    box(mesh,u,.62,side*1.13,.065,.22,.47,benchRed);
    const p=(y,z)=>xyz(u,y,z*side);
    rail(mesh,[p(.43,1.36),p(.43,.94),p(.49,.89),p(1.84,.89),p(1.89,.94),p(1.89,1.4)],.021,chrome,xyz(1,0,0));
    rail(mesh,[p(.85,.89),p(1.77,.89)],.024,grip);
  }
}

function fittings(mesh) {
  for(const side of [-1,1]) {
    const z=side*.63;
    rail(mesh,[xyz(-end,2.03,z),xyz(end,2.03,z)],.023);
    for(let i=-5;i<=5;i++) {
      const x=i*pitch/2;
      rail(mesh,[xyz(x,2.04,z),xyz(x,2.28,z),xyz(x,2.36,z*1.12)],.018,chrome,xyz(1,0,0));
    }
    for(let i=-2;i<=2;i++) {
      const u=i*pitch;
      for (const dx of [-1.48,-.76,.76,1.48]) {
        const x=u+dx;
        const p=(v,y)=>xyz(x+v,y,z);
        rail(mesh,[p(0,2.05),p(-.012,1.92),p(-.064,1.8),p(-.047,1.753),
          p(.047,1.753),p(.064,1.8),p(.012,1.92),p(0,2.05)],.015,0x4681bb);
      }
      for(const edge of [-1,1]) {
        const x=u+edge*.975;
        rail(mesh,[.87,1.84].map(y=>xyz(x,y,side*1.34)),.021,grip);
        for (const y of [.86,1.84]) box(mesh,x,y,side*1.37,.05,.05,.08,chrome);
      }
    }
  }
  // Split yellow grips midway between doors, clear of every boarding line.
  for (const x of poleOffsets) {
    const p=(h,dz=0)=>xyz(x,h,dz);
    rail(mesh,[p(.035),p(.12)],.062);
    rail(mesh,[p(.1),p(.8)],.022);
    rail(mesh,[p(1.85),p(2.39)],.022);
    for(const sign of [-1,1]) {
      const d=sign*.065;
      rail(mesh,[p(.79),p(.95,d),p(1.74,d),p(1.86)],.022,chrome,xyz(1,0,0));
      rail(mesh,[p(.95,d),p(1.74,d)],.024,grip);
    }
  }
}
// Flush reveal around a real opening. The corner infills are opaque,
// so both faces of the sliding leaves retain an unobstructed view out.
function windowRim(mesh,x,z,w,bottom,top,r,tint=graphite) {
  for (const sx of [-1,1]) for (const sy of [-1,1]) {
    const y=sy<0?bottom:top;
    const at=(a,b)=>xyz(x+sx*(w/2-a),y-sy*b,z);
    for (let j=0;j<4;j++) {
      const edge=k=>at(r*(1-Math.cos(k*Math.PI/8)),r*(1-Math.sin(k*Math.PI/8)));
      mesh.quad(at(0,0),edge(j),edge(j+1),at(0,0),tint);
    }
  }
}

function carriage() {
  const group=new THREE.Group();
  const body=batch(group,'Tuen Ma carriage');
  const inner=batch(group,'C-Train saloon');
  const length=2*end;
  box(body,0,-.37,0,length,.37,3.06,graphite);
  box(inner,0,0,0,length,.035,3.06,0x646467);
  box(body,0,2.47,0,length,.24,3.08,steel);
  box(inner,0,2.43,0,length,.04,3,porcelain);
  for (const x of [-8,8]) {
    box(body,x,2.71,0,3.2,.29,2.1,0x697784);
    box(body,x,-.92,0,2.45,.62,2.18,graphite);
    for (const dx of [-.84,.84]) box(body,x+dx,-1.01,0,.4,.45,1.8,0x12202a);
  }
  for (const sign of [-1,1]) {
    const z=1.47*sign;
    box(body,0,2.06,z,length,.44,.14,steel);
    box(body,0,2.09,z*1.036,length,.23,.06,red);
    box(inner,0,2.365,sign*.92,length,.07,.33,0xfffef9);
    box(inner,0,2.34,sign*1.125,length,.09,.08,rubber);
    box(inner,0,2.054,sign*1.31,length,.32,.29,porcelain);
    box(inner,0,2.04,sign*1.33,length,.019,.28,0xb4b2af);
    box(inner,0,2.36,sign*.47,length,.07,.026,chrome);
    for (let k=-10;k<=10;k++) {
      box(inner,k*1.08,2.361,sign*.92,.018,.006,.338,0xadada9);
    }
    for (const k of [.14,.2,.26,.32]) box(inner,0,2.416,sign*k,length,.016,.024,chrome);
    for (let i=0;i<=bays;i++) {
      const outer=i===0||i===bays;
      const a=i===0?-end:(i-3)*pitch+.84;
      const b=i===bays?end:(i-2)*pitch-.84;
      const u=(a+b)/2,w=b-a;
      box(body,u,0,z,w,.94,.14,steel);
      box(body,u,.18,z*1.05,w,.14,.036,red);
      box(inner,u,.036,sign*1.387,w,.91,.04,porcelain);
      box(inner,u,.036,sign*1.36,w,.092,.025,chrome);
      const width=1.46;
      const strip=(w-width)/2;
      for (const dx of [-1,1]) {
        box(body,u+dx*(w-strip)/2,.91,z,strip,1.16,.14,steel);
        box(inner,u+dx*(w-strip)/2,.91,sign*1.387,strip,1.16,.04,porcelain);
        box(inner,u+dx*(width/2+.026),.929,sign*1.36,.055,.968,.04,rubber);
      }
      box(inner,u,1.88,sign*1.38,width,.19,.05,porcelain);
      for(const y of [.94,1.875]) box(inner,u,y,sign*1.36,width+.1,.045,.038,rubber);
      windowRim(inner,u,sign*1.357,width,.96,1.855,.109,rubber);
      box(body,u,1.878,z,width,.19,.14,steel);
      if(!outer && i!==2) {
        box(inner,u,2.068,sign*1.16,.51,.28,.029,rubber);
        box(inner,u,2.082,sign*1.14,.48,.25,.019,0x5e849e);
      }
      if (i===2 && sign===1) continue;
      bench(inner,u,sign,outer?4:3);
    }
    // Recessed ceiling panels and transverse vents at the gangways.
    for (const k of [1.46,1.21,.96]) {
      box(inner,sign*(end-k),2.401,0,.019,.034,.8,chrome);
    }
    const x=sign*end;
    for (const edge of [-1,1]) {
      box(inner,x,0,edge*1.14,.16,2.43,.72,porcelain);
      box(inner,x,.05,edge*.805,.19,2.15,.07,steel);
      const bar=xyz(x-sign*.16,.79,edge*.96);
      rail(inner,[bar,bar.clone().setY(1.86)],.025,grip);
      for (const y of [.79,1.86]) box(inner,x-sign*.12,y,edge*.96,.112,.046,.045,chrome);
    }
    box(inner,x,2.17,0,.18,.26,1.58,porcelain);
    box(inner,x-sign*.10,2.208,0,.04,.148,.87,0xb8d6e0);
    for(const k of [-1,1]) box(inner,x-sign*.108,2.22,k*.55,.045,.09,.09,0xfffbeb);
    for (let j=0;j<bays;j++) {
      const u=(j-2)*pitch;
      box(body,u,-.04,sign*1.565,1.65,.068,.23,steel);
      for(const k of [1.47,1.52,1.57,1.62]) box(inner,u,.03,sign*k,1.66,.009,.019,0x717478);
      box(inner,u+.66,2.112,sign*1.15,.076,.076,.022,0x323640);
      box(inner,u+.66,2.121,sign*1.137,.06,.06,.009,0xd64632);
      box(inner,u,2.08,sign*1.16,.97,.244,.023,0xd7ebec);
      box(inner,u,2.08,sign*1.145,.97,.04,.015,grip);
      for(const dx of [-1,1]) {
        const x=u+dx*.87;
        box(inner,x,.045,sign*1.414,.057,1.985,.15,grip);
        for(let i=0;i<26;i++) {
          const y=.052+i*.076;
          inner.quad(xyz(x-.028,y,sign*1.335),xyz(x+.028,y+.031,sign*1.335),
            xyz(x+.028,y+.067,sign*1.335),xyz(x-.028,y+.036,sign*1.335),rubber);
        }
      }
    }
  }
  fittings(inner);
  body.finish();
  inner.finish(true);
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
  for (let i=0;i<(platform?doorCount:bays);i++) {
    const x=(platform?doorAt(i):(i-2)*pitch)+sign*.42;
    if (platform) {
      box(mesh,x,0,0,.84,.54,.08,steel);
      box(mesh,x,1.47,0,.84,.12,.08,graphite);
      box(mesh,x-sign*.38,.51,0,.065,.99,.08,graphite);
      box(mesh,x,.77,0,.84,.055,.08,steel);
      continue;
    }
    box(mesh,x,.012,0,.84,.923,.077,porcelain);
    box(mesh,x,1.86,0,.84,.21,.077,porcelain);
    for (const edge of [-1,1]) {
      box(mesh,x+edge*.3675,.928,0,.105,.94,.077,porcelain);
      box(mesh,x+edge*.32,.913,0,.048,.977,.081,rubber);
    }
    for (const y of [.915,1.84]) box(mesh,x,y,0,.65,.05,.081,rubber);
    for(const z of [-.041,.041]) windowRim(mesh,x,z,.592,.965,1.84,.075,rubber);
    box(mesh,x-sign*.407,.013,0,.027,2.05,.085,rubber);
    box(mesh,x,.016,0,.804,.055,.086,chrome);
  }
  mesh.finish(!platform);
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
  // Ribbed sill plates move between the two curved grey shrouds.
  // Keep the darker external bellows behind the passenger lining.
  for (let i=0;i<14;i++) {
    const a=i/14,b=(i+1)/14;
    const tint=i%2 ? 0x536272 : 0x2b3746;
    quad(a,b,.046,-.8,.046,.8,i%2 ? 0x778594 : 0xb4babf);
    quad(a,b,2.21,-.8,2.21,.8,i%2 ? 0xe3e1dd : 0xc9ccd0);
    for (const side of [-1,1]) {
      quad(a,b,.16,side*.78,2.23,side*.78,i===7 ? 0x71777d : (i<3||i>11 ? 0xacafb4 : 0xd7d8db));
      quad(a,b,0,side*.78,.16,side*.78,0x767b83);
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
    if (!hasOpenBay(i)) car.add(parts.seat.clone());
    else car.add(parts.bay.clone());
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
  const seat=new THREE.Group(), bay=new THREE.Group();
  const row=batch(seat,'Three seats'), bar=batch(bay,'Multipurpose area');
  bench(row,-pitch/2,1,3);
  box(bar,-pitch/2,.77,1.29,1.6,.16,.11,benchRed);
  rail(bar,[xyz(-pitch/2-.79,.67,1.22),xyz(-pitch/2+.79,.67,1.22)]);
  row.finish(true);
  bar.finish(true);
  const parts={seat,bay,body:carriage(),cab:cab(),doors:[leaves(-1,false),leaves(1,false)],
    gates:[leaves(-1,true),leaves(1,true)]};
  return lines.map(line=>buildTrain(line,group,parts));
}
