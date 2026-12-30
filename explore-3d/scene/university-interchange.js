// Ma Liu Shui Public Transport Interchange, looking from Exit B to CYT.
// x is scene east. v is the south intercept of the parallel boarding lanes.
// The fleet, collision tests and rendered kerbs all use the same outlines.
import * as THREE from 'three';
import { bays, forecourt, islands, rankPoint as at } from '../campus-motion.js?station=2';

export function buildForecourt(group, paving, { extrudeFootprint, mat, cartoonTree, makeNoiseCanvas }) {
  const white = mat(0xf9f7ec), charcoal = mat(0x373c41), yellow = mat(0xffc62f);
  const steel = mat(0xa9b2b6,{metalness:.35}), iron = mat(0x52656a);
  const green = mat(0x477462), jade = mat(0x4a9881), mint = mat(0x74b6a5);
  const amber = mat(0xe87a26), tactile = mat(0xe9b34e);
  const light = mat(0xfff7de,{emissive:0xfff4cb,emissiveIntensity:.4});
  const angle = -Math.atan2(at(1,0)[1],1);
  const cube = new THREE.BoxGeometry();
  function bar([x,z],yaw,w,h,d,y,m) {
    const part = new THREE.Mesh(cube,m);
    part.scale.set(w,h,d);
    part.position.set(x,y,z);
    part.rotation.y=yaw;
    part.castShadow = y>.4;
    part.userData.noCast = !part.castShadow;
    part.receiveShadow = true;
    group.add(part);
    return part;
  }
  function line([x,z],[u,v],w,m,y=.172,h=.012) {
    bar([(x+u)/2,(z+v)/2],-Math.atan2(v-z,u-x),Math.hypot(u-x,v-z),h,w,y,m);
  }
  function band(x,end,v,w,m,y,h) {
    line(at(x,v),at(end,v),w,m,y,h);
  }
  function deck(ring,top,color) {
    const mesh = extrudeFootprint(ring,0,top,color,{roughness:.97});
    mesh.userData.noCast = true;
    group.add(mesh);
    paving.push(mesh.geometry);
    return mesh;
  }

  // Concrete panels stop at the two asphalt approaches. Texture coordinates
  // follow the lanes, even at the curved edges of the apron.
  const apron = deck(forecourt,.16,0xb1aaa0);
  const joints = makeNoiseCanvas(256,256,(ctx,w,h)=>{
    ctx.fillStyle='#fffcf8';
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#c3c0b9';
    ctx.fillRect(0,0,w,2);
    ctx.fillRect(0,0,2,h);
  });
  const {position,uv} = apron.geometry.attributes;
  for (let i=0;i<position.count;i++) {
    const x=position.getX(i),z=position.getZ(i);
    uv.setXY(i,(x*Math.cos(angle)-z*Math.sin(angle))/3.7,(z*Math.cos(angle)+x*Math.sin(angle))/2.8);
  }
  apron.material.map=joints;
  islands.forEach(ring=>deck(ring,.246,0xd1cdc2));
  // Two short kerbs at the mouth of the central pick-up lane, followed
  // by the four striped noses between the minibus and KMB ranks.
  for (const i of [3,4,5,6,7,8]) {
    const ring=islands[i];
    for (const edge of [0,1,6,7]) {
      const [a,b]=ring[edge], [c,d]=ring[(edge+1)%ring.length];
      const n=edge===1||edge===6?5:1;
      const delta=Math.min(.32/Math.hypot(c-a,d-b),1/n);
      const along=t=>[a+(c-a)*t,b+(d-b)*t];
      for(let k=0;k<n;k++) {
        const t=edge===6?1-(k+1)*delta:k*delta;
        line(along(t),along(t+delta),.12,k%2?white:charcoal,.211,.096);
      }
    }
  }

  // The diagonal sequence of dropped kerbs is split into five crossings on
  // the Lands Department pedestrian network (150008688 through 150008515).
  function crossing([x,z],[u,v],width,n) {
    const yaw=Math.atan2(u-x,v-z),step=Math.hypot(u-x,v-z)/n;
    for(let k=0;k<n;k++) {
      const t=(k+.5)/n;
      bar([x+t*(u-x),z+t*(v-z)],yaw,width,.012,.47*step,.174,yellow);
    }
  }
  crossing([-18.22,15.8],[-13.55,17.25],2.5,8);
  crossing([-11.25,21.15],[-11.6,24.5],2.08,6);
  crossing([-11.6,24.5],[-11,28],2.08,6);
  crossing([-11,28],[-8.5,31.8],2.08,8);
  crossing([-8.5,31.8],[-6.1,35.6],2.08,8);
  crossing([-6.1,35.6],[-7.15,39],2.08,6);
  crossing([29.95,29.42],[36.8,31.5],2.05,11);
  bar([-12.91,17.52],angle,.42,.015,2.05,.256,tactile);
  bar([-11.1,20.45],.2,1.9,.015,.4,.256,tactile);
  band(-8.15,21.65,23.36,.2,tactile,.253);
  // Mark the two clear boxes on the approaches to the ranks. Clip both
  // diagonals to their rectangle instead of drawing over neighbouring lanes.
  function hatch(x,v,w,d) {
    const corner=(u,t)=>at(x+u,v+t);
    for(const u of [0,w]) line(corner(u,0),corner(u,d),.072,yellow);
    for(const t of [0,d]) line(corner(0,t),corner(w,t),.072,yellow);
    for(let k=1;k<w+d;k+=1.52) {
      const a=Math.max(0,k-d), b=Math.min(w,k);
      line(corner(a,k-a),corner(b,k-b),.068,yellow);
      line(corner(a,d-k+a),corner(b,d-k+b),.068,yellow);
    }
  }
  hatch(21.5,10.3,4.05,6.8);
  hatch(28,18.25,6.1,3.2);
  function arrow([x,z],yaw) {
    bar([x,z],yaw,1.68,.012,.13,.173,white);
    for(const s of [-1,1]) {
      const a=.68,b=s*.21;
      bar([x+Math.cos(yaw)*a+Math.sin(yaw)*b,z-Math.sin(yaw)*a+Math.cos(yaw)*b],
        yaw+s*.58,.83,.012,.135,.173,white);
    }
  }
  for(const x of [4,17,29]) arrow(at(x,3.62),angle);
  arrow([-11.3,4.4],1.54);
  arrow([-15.25,14.1],1.19);
  arrow([38.5,18.1],-1.58);
  for(let x=4;x<28;x+=2.8) band(x,x+1.35,5.56,.082,white);
  for(const [i,{v,stop}] of bays.entries()) {
    const start=stop-(i<4?1.96:3.3),end=[20,20,22,19.3,16.3,12.4,12.4][i];
    const half=i<2?.93:i<4?1.08:1.22;
    arrow(at(end+2.7,v),angle+Math.PI);
    for(let x=start;x<end;x+=1.85) band(x,x+1.06,v-half,.078,white);
    band(start,end,v+half,.092,i<4?yellow:white);
    for(let x=start;x<end;x+=i<2?3.41:i<4?4.2:7.1)
      line(at(x,v-half),at(x,v+half),.085,white);
  }
  for(const v of [17.88,19.98]) band(-5.1,19.9,v,.084,yellow);
  for(let x=-5.1;x<20;x+=.89) line(at(x,17.88),at(x+.75,19.98),.083,yellow);
  for(let k=1;k<forecourt.length;k++) {
    const [x,z]=forecourt[k-1], [u,v]=forecourt[k];
    if(z<3 || (x>32 && z>19) || (x<-13 && z>13 && z<20) || (x<-4 && z>37)) continue;
    const len=Math.hypot(u-x,v-z);
    for(const offset of [.14,.28]) {
      const a=(z-v)*offset/len,b=(u-x)*offset/len;
      line([x+a,z+b],[u+a,v+b],.055,yellow);
    }
  }

  // Galvanised queue rails, orange bins and double arm lamps flank the
  // pedestrian line. Keep all four boarding island centrelines unobstructed.
  function rail(start,end,v) {
    for(const h of [.53,.86]) band(start,end,v,.036,steel,h,.04);
    const n=Math.ceil((end-start)/1.38);
    for(let k=0;k<=n;k++) bar(at(start+(end-start)*k/n,v),angle,.05,.64,.05,.56,steel);
  }
  rail(-11.5,-7.5,18.12);
  rail(-9.7,-6.6,23.79);
  rail(-5.85,17.7,20.6);
  rail(4.5,8.5,13.65);
  rail(9.5,19.4,13.65);
  rail(2.2,12.9,16.57);
  for(const [x,v] of [[-9,26.74],[-8.8,30.09],[-6.5,33.51],[-4.55,36.74],[-11.1,18.38],[-4,23.56]]) {
    const [u,z]=at(x,v);
    const bin=new THREE.Mesh(new THREE.CylinderGeometry(.15,.18,.54,12),amber);
    bin.position.set(u,.523,z);
    group.add(bin);
    bar([u-.135,z-.032],angle,.04,.1,.17,.675,charcoal);
    bar([u,z],angle,.31,.04,.29,.804,amber);
  }
  for(const [x,v] of [[-8,18.35],[5.3,21.2],[20.25,21.65],[-2.6,26.64],[14.1,30.9],[-7.1,8.3]]) {
    bar(at(x,v),angle,.082,5,.082,2.73,steel);
    bar(at(x,v),angle,.16,.43,.16,.45,steel);
    bar(at(x,v),angle,.055,.07,2.37,5,steel);
    for(const side of [-1,1]) {
      bar(at(x,v+side*1.06),angle,.18,.106,.49,5,iron);
      bar(at(x,v+side*1.06),angle,.147,.038,.406,4.937,light);
    }
  }

  // Four narrow roof strips in the textured 3D survey. The long green
  // rectangles on the next two lanes are the roofs of minibuses.
  function shelter(a,b,v,y,paint) {
    const n=Math.ceil((b-a)/2.5);
    for(let k=0;k<=n;k++) {
      const x=a+.22+(b-a-.44)*k/n;
      bar(at(x,v+.37),angle,.078,y-.39,.078,(y+.1)/2,steel);
      bar(at(x,v),angle,.07,.09,.95,y-.13,steel);
      if(k<n) band(a+(b-a)*k/n,a+(b-a)*(k+1)/n-.03,v,.87,paint,y-.048,.088);
    }
    for(const t of [-.44,.44]) band(a,b,v+t,.064,iron,y-.079,.127);
    band(a+.15,b-.15,v-.1,.065,light,y-.106,.028);
    rail(a+.23,b-.22,v+.37);
  }
  // Preserve sufficient headroom for the full-height Ground view camera.
  shelter(6.9,18.9,13.2,2.23,mint);
  shelter(2.3,14.3,16.18,2.23,mint);
  shelter(-6.25,.05,33.85,2.38,green);
  shelter(-3.65,2.95,37.05,2.38,jade);
  // Two staggered green awnings at the entry to the minibus queues.
  for(const x of [-4.7,.1]) {
    band(x-1.5,x+1.5,21.96,1.35,green,2.26,.12);
    for(const t of [-1.28,1.28]) bar(at(x+t,21.42),angle,.084,2,.084,1.24,steel);
  }
  // Planted splitter and the continuous shaded strip along the pick-up kerb.
  for(const [i,u,v] of [[0,-5,8.8],[9,32,18]]) {
    const bed=islands[i].map(([x,z])=>[u+(x-u)*.9,v+(z-v)*.9]);
    group.add(extrudeFootprint(bed,.246,.32,0x66854b));
  }
  for(const [x,z,k] of [[31.6,15.2,2.25],[33.4,19.2,2.65],[-5.7,8.48,2.55],[-2.25,8.15,2.23],[-7.84,7.5,1.63]]) {
    group.add(cartoonTree(x,.32,z,k));
  }
  for(const [x,k] of [[-7.22,1.3],[-2.08,1.37],[2.1,1.7],[7.2,1.52],[11.2,1.8],[15.85,1.64],[19.2,1.49],[23.1,1.61]]) {
    bar(at(x,21.65),angle,1.3,.18,.86,.32,green);
    const [u,z]=at(x,21.65);
    group.add(cartoonTree(u,.4,z,k));
  }
}
