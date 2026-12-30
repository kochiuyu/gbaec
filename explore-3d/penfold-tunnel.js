/** Gate 1 pedestrian subway. See SHA-TIN.md for survey link IDs and levels.
 * In this frame u follows the bore towards Penfold Park, v points right.
 * The park plaza is at 6.08 mPD and the existing path mesh is at 14.05.
 * Carry a single translation through both stairways and the two lifts. */
import * as THREE from 'three';

const angle=Math.atan2(48.99,57.95), c=Math.cos(angle), s=Math.sin(angle);
const east=-29.58, south=3996.28, datum=14.05-6.08;
const floor=datum+1.99, west=datum+6.7, park=datum+4.82;
const point=(u,y,v)=>[east+c*u-s*v,y,south+s*u+c*v];
const local=(e,z)=>[c*(e-east)+s*(z-south),c*(z-south)-s*(e-east)];
const lifts=[[-6.51,.85,-7.14,.91,west,0,1],[79.21,-4.26,79.18,-4.63,park,1,0]]
  .map(([u,v,x,z,y,du,dv])=>{
    const stops=[[u,v,floor,'Tunnel'],[x,z,y,'Street level']].map(([a,b,h,name],i)=>{
      const [e,,s0]=point(a,h,b), sign=i?1:-1;
      return {title:'Penfold Park lift',name,h,
        arrival:{e,s:s0,h,de:sign*(du*c-dv*s),ds:sign*(du*s+dv*c),pitch:-.09}};
    });
    for(const stop of stops) stop.targets=stops.filter(t=>t!==stop);
    return stops;
  });

export function penfoldLift(e,z,h) {
  if(e<-38 || e>36 || z<3990 || z>4047) return;
  for(const stops of lifts) for(const stop of stops) {
    if(Math.abs(stop.h-h)<.2 && Math.hypot(e-stop.arrival.e,z-stop.arrival.s)<1.03) return stop;
  }
}

// Remove only the staircase wells from the two ground skins. The race
// surfaces between them must still be visible from the stands. Clip each
// intersected triangle in local coordinates, preserving winding and colour.
const wells=[[-9.35,-4.15,-26.52,-4.53],[77.25,99,-6.4,2.1]];
export function openPenfoldWells(geometry,project,scale) {
  const {position}=geometry.attributes, indices=geometry.index.array;
  const [x,z]=project(east,south);
  const bounds=wells.map(([u,w,v,d])=>{
    const corners=[[u,v],[u,d],[w,d],[w,v]].map(([a,b])=>project(...plan(a,b)));
    const xs=corners.map(p=>p[0]), zs=corners.map(p=>p[1]);
    return [Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)];
  });
  const attributes=Object.entries(geometry.attributes);
  // Carry all vertex attributes through edge intersections, including
  // the terrain colour gradient and normals.
  const vertex=i=>{
    const coords=local(east+(position.getX(i)-x)/scale,south+(position.getZ(i)-z)/scale);
    for(const [,attr] of attributes) coords.push(attr.getX(i),attr.getY(i),attr.getZ(i));
    return coords;
  };
  const extra=[], keep=[];
  function clip(polygon,well) {
    const fragments=[];
    for(let j=0;j<4 && polygon.length;j++) {
      const axis=j>>1, side=j%2?-1:1, offset=p=>side*(p[axis]-well[j]);
      const outside=[], inside=[];
      let a=polygon.at(-1), da=offset(a);
      for(const b of polygon) {
        const db=offset(b);
        if((da>=0)!==(db>=0)) {
          const p=a.map((n,i)=>n+(b[i]-n)*da/(da-db));
          outside.push(p);
          inside.push(p);
        }
        (db<0?outside:inside).push(b);
        a=b;
        da=db;
      }
      if(outside.length>=3) fragments.push(outside);
      polygon=inside;
    }
    return fragments;
  }
  for(let i=0;i<indices.length;i+=3) {
    const a=indices[i],b=indices[i+1],d=indices[i+2];
    let polygons;
    for(let j=0;j<bounds.length;j++) {
      const [l,r,n,t]=bounds[j];
      if(Math.max(position.getX(a),position.getX(b),position.getX(d))<l ||
         Math.min(position.getX(a),position.getX(b),position.getX(d))>r ||
         Math.max(position.getZ(a),position.getZ(b),position.getZ(d))<n ||
         Math.min(position.getZ(a),position.getZ(b),position.getZ(d))>t) continue;
      // Some turf triangles span both wells. The second cut must also
      // apply to all fragments retained after the first cut.
      polygons??=[[vertex(a),vertex(b),vertex(d)]];
      polygons=polygons.flatMap(p=>clip(p,wells[j]));
    }
    if(!polygons) keep.push(a,b,d);
    else for(const polygon of polygons) {
      const first=position.count+extra.length;
      extra.push(...polygon);
      for(let k=2;k<polygon.length;k++) keep.push(first,first+k-1,first+k);
    }
  }
  attributes.forEach(([name,attribute],k)=>{
    const values=new Float32Array(attribute.array.length+extra.length*3);
    values.set(attribute.array);
    const start=2+3*k;
    extra.forEach((p,j)=>values.set(p.slice(start,start+3),attribute.array.length+3*j));
    geometry.setAttribute(name,new THREE.BufferAttribute(values,3));
  });
  geometry.setIndex(keep);
}

function plan(u,v) {
  const [e,,z]=point(u,0,v);
  return [e,z];
}

export function penfoldAccess({cell,quad,paving,covered,guard}) {
  const concrete=0xb8b4a7, trim=0xe3ded0, wall=0xe9e7d8, olive=0x898e60;
  const silver=0xa5adb0, rail=0x6e4e41, steel=0x536066, path=0xd8c8ab;
  function box(u,v,y,width,depth,h,color) {
    const [x,,z]=point(u,y,v);
    cell(x,z).solids.push([x,y+h/2,z,width,h,depth,angle,color]);
  }
  function flat(u,w,v,d,h,color,draw=quad) {
    draw(point(u,h,v),point(u,h,d),point(w,h,v),point(w,h,d),color);
  }
  function panel(u,v,x,z,lo,hi,color) {
    quad(point(u,lo,v),point(u,hi,v),point(x,lo,z),point(x,hi,z),color);
  }
  // The mask is local to the buried passage. Surface taps on the turf
  // cannot place a walker downstairs.
  flat(-2.5,77.25,-2.1,2.1,floor,0x777269,covered);
  for (let i=0;i<25;i++) flat(i*3,i*3+.025,-2.1,2.1,floor+.006,0x66635e);
  flat(-9.35,-2.5,-4.53,2.1,floor,concrete,covered);
  flat(74.25,77.25,-5.94,-2.1,floor,concrete,covered);
  flat(77.25,80.4,-5.85,-3.08,floor,concrete,covered);
  const ceiling=floor+2.73;
  flat(-9.35,77.25,-2.1,2.1,ceiling,0xcecec4);
  flat(-9.35,-2.5,-4.53,-2.1,ceiling,0xcecec4);
  flat(74.25,77.25,-5.94,-2.1,ceiling,0xcecec4);
  flat(77.25,80.4,-5.85,-3.08,park-.17,trim);
  function lining(a,b,d,e) {
    panel(a,b,d,e,floor, floor+.17,0x70745b);
    panel(a,b,d,e,floor+.17,floor+1.36,olive);
    panel(a,b,d,e,floor+1.36,ceiling,wall);
  }
  lining(-9.35,2.1,77.25,2.1);
  lining(-9.35,2.1,-9.35,-4.53);
  lining(-2.5,-4.53,-2.5,-2.1);
  lining(-2.5,-2.1,74.25,-2.1);
  lining(74.25,-2.1,74.25,-5.94);
  lining(74.25,-5.94,80.4,-5.94);
  lining(80.4,-5.94,80.4,-3.08);
  lining(80.4,-3.08,77.25,-3.08);
  lining(77.25,-3.08,77.25,-2.1);
  // Two rows of strip lights, conduits, cable ladder and exhibition bays.
  // Use abstract colour panels without reproducing historic posters.
  for(const sign of [-1,1]) {
    const v=sign*2.1;
    const edge=sign>0?1.79:-2.1;
    flat(-2.5,74.25,edge,edge+.31,floor+.013,0xc4bda2);
    box(36,v*.88,ceiling-.14,76,.085,.09,steel);
    const soffit=sign>0?1.74:-2.1;
    flat(-2.5,74.25,soffit,soffit+.36,ceiling-.08,0xaaa594);
    box(36,sign*.99,ceiling-.16,76,.14,.12,trim);
    for(let j=0;j<20;j++) {
      const u=j*3.72;
      box(u,v*.82,ceiling-.17,1.62,.19,.09,steel);
      flat(u-.76,u+.76,v*.82-.075,v*.82+.075,ceiling-.18,0xfffef5);
      panel(u-1.59,v*.99,u+1.59,v*.99,floor+.38,floor+2.18,0xb3b4a8);
      panel(u-1.52,v*.98,u+1.52,v*.98,floor+.45,floor+2.1,[0x417094,0x45787c,0xb88967,0x41638d][j%4]);
      panel(u-1.52,v*.97,u+1.52,v*.97,floor+.45,floor+.93,0x698260);
    }
    box(36,.57+sign*.28,ceiling-.23,76,.045,.22,0x3b4647);
  }
  for(let i=0;i<62;i++) box(i*1.21,.57,ceiling-.23,.09,.56,.07,steel);

  // Lift doors are recessed into the two short branches downstairs.
  for (const [u,v,turn] of [[-6.51,2.07,true],[80.37,-4.26,false]]) {
    const door=(x,y,w,h,color)=>turn?panel(u+x,v,u+x+w,v,floor+y,floor+y+h,color):
      panel(u,v+x,u,v+x+w,floor+y,floor+y+h,color);
    door(-1.02,0,.16,2.34,steel);
    door(.86,0,.16,2.34,steel);
    door(-1.02,2.34,2.04,.18,steel);
    door(-.86,0,.84,2.34,0xa2aaaa);
    door(.02,0,.84,2.34,0x96a1a2);
    door(-.02,0,.04,2.34,steel);
  }

  // Stair wells retain the surrounding turf. The west stairs run across
  // the tunnel axis. At the other end, the park gates are straight ahead.
  function flight(cross,a,b,lo,hi,count) {
    const at=(u,v,y)=>cross?point(v,y,u):point(u,y,v);
    const left=cross?-9.35:-2.1, right=cross?-4.15:2.1;
    const divider=cross?-6.84:-.44;
    const dy=(hi-lo)/count, step=(b-a)/count;
    for(let j=0;j<count;j++) {
      const x=a+j*step, z=x+step, y=lo+dy*j;
      const surface=(l,r)=>paving(at(x,l,y),at(x,r,y),at(z,l,y),at(z,r,y),dy?0x958f84:concrete);
      // The grandstand also has a divider. Keep its pickets and the
      // walking boundary on the same axis through the intermediate landings.
      surface(left+.08,divider-.10);
      surface(divider+.10,right-.08);
      quad(at(x,divider-.10,y),at(x,divider+.10,y),
        at(z,divider-.10,y),at(z,divider+.10,y),steel);
      if(!dy) continue;
      quad(at(z,left,y),at(z,right,y),at(z,left,y+dy),at(z,right,y+dy),0x696962);
      // Place each contrast band on the high side of the riser in
      // either direction, including the lip of the upper landing.
      const high=Math.max(y,y+dy)+.008, edge=z+Math.sign(dy)*.058;
      quad(at(edge,left,high),at(edge,right,high),at(z,left,high),at(z,right,high),trim);
    }
    for(const v of [left+.16,divider,right-.16]) {
      const center=v===divider, n=Math.ceil((b-a)/(center ? .16 : 1.8));
      const colour=center?wall:silver;
      const base=(u,h)=>[...(cross?plan(v,u):plan(u,v)),h];
      guard(base(a,lo),base(b,hi));
      for(let j=0;j<=n;j++) {
        const start=a+(b-a)*j/n, y=lo+(hi-lo)*j/n;
        const [x,,z]=at(start,v,y);
        cell(x,z).solids.push([x,y+.37,z,.044,1.16,.044,angle,colour]);
      }
      quad(at(a,v,lo+.89),at(a,v,lo+.95),at(b,v,hi+.89),at(b,v,hi+.95),colour);
      quad(at(a,v-.03,lo+.95),at(a,v+.03,lo+.95),at(b,v-.03,hi+.95),at(b,v+.03,hi+.95),trim);
    }
  }
  const stair=(...args)=>flight(true,...args);
  // Orthorectified 7-SE-2C-16/17 textures constrain the pitches
  // and the landings. The shaded flights are estimates (SHA-TIN.md).
  stair(-26.52,-24.7,15.16,15.16,1);
  stair(-24.7,-21.8,15.16,13.43,10);
  stair(-21.8,-18.9,13.43,13.43,1);
  stair(-18.9,-15.7,13.43,11.7,10);
  stair(-15.7,-12,11.7,11.7,1);
  stair(-12,-8.8,11.7,floor,10);
  stair(-8.8,-4.53,floor,floor,1);
  const exit=(...args)=>flight(false,...args);
  exit(77.25,78.65,floor,floor,1);
  exit(78.65,81.25,floor,11.17,8);
  exit(81.25,83.25,11.17,11.17,1);
  exit(83.25,86.5,11.17,12.66,10);
  exit(86.5,88,12.66,12.66,1);
  exit(88,90.8,12.66,14.05,9);
  flat(90.8,99,-2.1,2.1,14.05,path,paving);
  for(const u of [-9.35,-4.15]) {
    box(u,-15.525,floor,.15,22,5.82,wall);
    box(u,-15.525,15.78,.2,22,.1,rail);
  }
  for(const v of [-6.4,-2.1,2.1]) {
    box(88.125,v,floor,21.75,.15,4.84,wall);
    box(88.125,v,14.8,21.75,.2,.1,rail);
  }
  panel(-9.35,-26.52,-4.15,-26.52,13,15.16,concrete);
  panel(-9.35,-4.53,-4.15,-4.53,ceiling,15.78,wall);
  panel(77.25,-2.1,77.25,2.1,ceiling,14.8,wall);
  panel(77.25,-6.4,77.25,-2.1,park,14.8,wall);
  panel(99,-6.4,99,2.1,12,14,concrete);

  // Lift lobbies open in opposite directions on their two levels.
  // Roof elevations and shaft footprints follow 7-SE-2C. Only the door
  // opening and cabin are walk surfaces inside each housing.
  flat(-8.15,-5.59,-1.36,2.65,west,concrete,paving);
  flat(-7.69,-6.06,2.65,2.96,west,concrete,paving);
  flat(-8.5,-5.1,2.96,3.2,west,path,paving);
  flat(77.42,81.5,-5.21,-3.12,park,concrete,paving);
  flat(81.5,81.69,-4.97,-3.36,park,concrete,paving);
  flat(77.25,81.69,-6.4,-2.1,park-.03,concrete);
  paving(point(81.69,park,-6.32),point(81.69,park,-2.18),
    point(99,14,-6.32),point(99,14,-2.18),path);
  for(const [u,v,h,turn,w,d,roof] of [
    [-6.875,.63,west,true,2.93,4.38,datum+11.70],
    [79.445,-4.165,park,false,2.39,4.49,datum+9.20],
  ]) {
    const frame=(x,z,y,a,b,t,color)=>turn?box(u+x,v+z,h+y,a,b,t,color):
      box(u+z,v+x,h+y,b,a,t,color);
    const height=roof-h-.34, side=w/2-.08, front=d/2-.08;
    frame(0,0,height,w+.24,d+.24,.22,steel);
    frame(0,0,height+.22,w,d,.12,trim);
    frame(0,-front,-.04,w,.12,height+.04,0x779598);
    for(const sign of [-1,1]) {
      frame(sign*side,0,-.04,.11,d,height+.04,0x80a3a5);
      for(const z of [-front,0,front]) frame(sign*side,z,0,.15,.15,height,steel);
      const jamb=w/2-.87;
      frame(sign*(.87+jamb/2),front,0,jamb,.11,height,trim);
      frame(sign*.88,front,0,.11,.15,2.49,steel);
    }
    frame(0,front,2.45,1.74,.11,height-2.45,0x779598);
    frame(0,front,2.45,1.96,.16,.27,trim);
    frame(0,front,height-.36,w,.16,.16,steel);
  }
  // Raised footways either side of the track. Tie into the existing
  // park loop at the upper landing. Avoid a flat shortcut over the well.
  function pathSegment(u,v,x,z,y,h,width) {
    const r=width/(2*Math.hypot(x-u,z-v)), du=(z-v)*r, dv=(u-x)*r;
    const a=point(u-du,y,v-dv),b=point(u+du,y,v+dv),d=point(x-du,h,z-dv),e=point(x+du,h,z+dv);
    paving(a,b,d,e,path);
    const base=([a0,,b0])=>[a0,13.3,b0];
    for(const [p,q] of [[a,b],[a,d],[b,e],[d,e]]) quad(p,q,base(p),base(q),concrete);
  }
  // The apron stays level across its full width, but each half must
  // snap to its own stair lane. A single centreline faces the divider.
  for(const [left,right] of [[-9.35,-6.84],[-6.84,-4.15]]) {
    const middle=(left+right)/2;
    pathSegment(middle,-31,middle,-26.52,15.16,15.16,right-left);
  }
  pathSegment(-12.18,-29.62,-9.35,-29.62,15.1,15.16,2.7);
  pathSegment(-12.18,-31,-12.41,-9.74,15.1,15.5,3.3);
  pathSegment(-12.41,-9.74,-11.89,40.65,15.5,15.44,3.3);
  pathSegment(-11.89,39.05,-6.74,39.33,15.44,15.31,2.6);
  pathSegment(-7.15,3.2,-6.74,40.57,west,15.33,2.7);
  pathSegment(-30.01,28.36,-16.05,27.83,15.9,15.65,3.1);
  pathSegment(-16.05,27.83,-15.57,38.84,15.65,15.46,2.7);
  pathSegment(-15.57,38.84,-11.89,39.05,15.46,15.44,2.7);
  pathSegment(-24,-9.74,-12.41,-9.74,15.51,15.5,3);
  flat(99,104,-6.4,2.1,14.05,path,paving);
  pathSegment(104,0,107.88,.27,14.05,14.07,3.8);
  // The closely spaced stair balusters change to double tubes on the
  // level approach. Leave room beyond the ends for the lift ramp turn.
  for(const v of [-1.94,-.44,1.94]) {
    guard([...plan(90.8,v),14.05],[...plan(95.6,v),14.05]);
    for(const u of [90.8,92.4,94,95.6]) {
      box(u,v,14.05,.15,.15,.045,steel);
      box(u,v,14.05,.053,.053,.95,silver);
    }
    for(const y of [14.49,14.97]) box(93.2,v,y,4.8,.061,.061,silver);
  }
  // The divider ends before the gate. The retaining wall between the
  // landing and lift ramp continues past it to the open plaza.
  guard([...plan(81.69,-2.1),park],[...plan(99,-2.1),14.05]);
  // Green tiled ridge and upturned eaves on the park side.
  const gate=96.4;
  for(const sign of [-1,1]) {
    guard([...plan(gate-.24,sign*2.24),14.05],[...plan(gate+.24,sign*2.24),14.05],.42);
    box(gate,sign*2.24,14.05,.75,.75,.5,trim);
    box(gate,sign*2.24,14.55,.41,.41,2.28,0xa33527);
    box(gate,sign*2.24,16.63,.77,.8,.3,0xd0ab68);
    for(let j=0;j<2;j++) {
      const v=j?2.52:0,d=j?3.17:2.52, rise=j?.3:0;
      for(const k of [-1,1]) {
        quad(point(gate,17.99,k*v),point(gate+sign*1.2,17.19,k*v),
          point(gate,17.99+rise,k*d),point(gate+sign*1.2,17.19+rise,k*d),0x15655d);
      }
    }
  }
  for(let j=-15;j<=15;j++) {
    const v=j*.2, rise=Math.max(0,Math.abs(v)-2.52)*.46;
    for(const side of [-1,1]) {
      quad(point(gate,18.02+rise,v-.034),point(gate,18.02+rise,v+.034),
        point(gate+side*1.22,17.22+rise,v-.034),point(gate+side*1.22,17.22+rise,v+.034),0x347d72);
    }
  }
  for(const v of [-3,0,3]) box(gate,v,18.08,.21,.21,.38,0x286660);
  box(gate,0,16.57,.56,4.5,.26,0x824125);
  box(gate,0,16.83,2.4,6.13,.28,0x763c2c);
  box(gate,0,17.11,2.45,6.17,.09,0xd7b477);
  box(gate,0,17.96,.24,6.34,.19,0x315445);
}
