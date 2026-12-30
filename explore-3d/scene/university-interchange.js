// Ma Liu Shui Public Transport Interchange, looking from Exit B to CYT.
// x is scene east. v is the south intercept of the parallel boarding lanes.
// The fleet, collision tests and rendered kerbs all use the same outlines.
import * as THREE from 'three';
import { bays, forecourt, islands, rankPoint as at } from '../campus-motion.js?station=3';

export function buildForecourt(group, paving, { extrudeFootprint, mat, cartoonTree, makeNoiseCanvas }) {
  const white = mat(0xf9f7ec), charcoal = mat(0x373c41), yellow = mat(0xffc62f);
  const steel = mat(0xd7dbdb,{metalness:.32,roughness:.47}), iron = mat(0x546169);
  const green = mat(0x397460), slate = mat(0x536b8a), enamel = mat(0xe2e4dc);
  const amber = mat(0xeb591f);
  const light = mat(0xfff7de,{emissive:0xfff4cb,emissiveIntensity:.4});
  const angle = -Math.atan2(at(1,0)[1],1);
  const cube = new THREE.BoxGeometry();
  const cylinder = new THREE.CylinderGeometry(.5,.5,1,12);
  function bar([x,z],yaw,w,h,d,y,m,geometry=cube) {
    const part = new THREE.Mesh(geometry,m);
    part.scale.set(w,h,d);
    part.position.set(x,y,z);
    part.rotation.y=yaw;
    part.castShadow = y>.4;
    part.userData.noCast = !part.castShadow;
    part.receiveShadow = true;
    group.add(part);
    return part;
  }
  function round(p,d,h,y,m) {
    return bar(p,angle,d,h,d,y,m,cylinder);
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
  const apron = deck(forecourt,.16,0xb7afa4);
  const joints = makeNoiseCanvas(256,256,(ctx,w,h)=>{
    ctx.fillStyle='#fffcf8';
    ctx.fillRect(0,0,w,h);
    // A little aggregate visible at walking height. Deterministic so the
    // apron doesn't change between time-of-day presets or reloads.
    let seed=5219;
    const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
    ctx.fillStyle='#86786934';
    for (let i=0;i<2500;i++) ctx.fillRect(random()*w,random()*h,1.5,1.5);
    ctx.fillStyle='#b2aca3';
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
  // Black-and-white kerbs at the four minibus and KMB boarding tips.
  // The April 2025 taxi view shows plain concrete on the other islands.
  for (const i of [5,6,7,8]) {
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
  // Studded warning pads and the inset iron covers visible in the 2025
  // station approach photo. Keep relief flush with the walkable surfaces.
  const tactile = mat(0xdcb367,{map:makeNoiseCanvas(64,64,(ctx,w,h)=>{
    ctx.fillStyle='#ddd8c8';
    ctx.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=16) for(let j=0;j<h;j+=16) {
      ctx.fillStyle='#999180';
      ctx.fillRect(i+4,j+4,10,10);
      ctx.fillStyle='#fffaf2';
      ctx.fillRect(i+3,j+3,9,9);
    }
  })});
  const grate = mat(0x71777a,{map:makeNoiseCanvas(64,64,(ctx,w,h)=>{
    ctx.fillStyle='#dbd7c9';
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#393938';
    for(let i=4;i<60;i+=8) for(let j=4;j<60;j+=8) ctx.fillRect(i,j,6,6);
  })});
  const pad=(x,z,yaw,n)=>{
    for(let k=0;k<n;k++) {
      const t=(k-(n-1)/2)*.31;
      bar([x+t*Math.cos(yaw),z-t*Math.sin(yaw)],yaw,.304,.014,.31,.254,tactile);
    }
  };
  pad(-12.93,17.05,1.24,4);
  pad(-12.94,18.28,-1.24,4);
  pad(-11.02,20.63,-.56,5);
  bar([-12.08,16.58],angle,.34,.012,.34,.253,grate);
  bar([-10.87,18.8],angle,.28,.012,.28,.253,grate);
  for(const z of [17.39,17.75]) bar([-17.89,z],-.082,.31,.012,.33,.169,grate);
  for(const [x,v] of [[3,14.8],[-1.3,26.2],[.35,29.54],[1.1,32.95],[.82,36.18],[3,37.93]])
    bar(at(x,v),angle,.29,.012,.29,.168,grate);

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
  // The April 2025 view down the ranks shows a triangular give-way
  // marking, a short yellow crossing between the two taxi shelters and
  // paired broken white lines extending from the city taxi island.
  const tip=at(-4.1,14.8);
  for(const v of [14.05,15.55]) line(tip,at(-2.38,v),.089,white);
  line(at(-2.38,14.05),at(-2.38,15.55),.19,white);
  for(const v of [16.11,16.36])
    for(let x=-5.8;x< -1.7;x+=.71) band(x,x+.43,v,.086,white);
  crossing(at(4.29,13.82),at(4.78,15.66),.96,4);
  for(const [i,{v,stop}] of bays.entries()) {
    const start=stop-(i<2?1.42:i<4?1.96:3.3);
    const end=[20,20,22,19.3,16.3,12.4,12.4][i];
    const half=i<2?.93:i<4?1.08:1.22;
    arrow(at(i<2?19.7:end+2.7,v),angle+Math.PI);
    for(let x=start;x<end;x+=1.85) band(x,x+1.06,v-half,.078,white);
    band(start,end,v+half,.092,i<4?yellow:white);
    for(let x=start;x<end;x+=i<2?3.41:i<4?4.2:7.1)
      line(at(x,v-half),at(x,v+half),.085,white);
  }
  // The station-facing ends of the dividers taper into white painted
  // triangles. Leave the yellow pedestrian crossings clear.
  for(const [i,reach] of [[1,1.4],[3,.76],[5,.47],[6,.27]]) {
    const ring=islands[i];
    const [x,z]=ring[0], [,south]=ring[ring.length-1];
    const apex=[x-reach,(z+south)/2-.24*reach];
    for(const t of [z-.13,south+.13]) line(apex,[x,t],.064,white);
  }
  for(const p of [at(-13.16,19.08),at(-11.5,17.7)]) line(at(-14.4,18.64),p,.07,white);
  for(const v of [17.88,19.98]) band(-5.1,19.9,v,.084,yellow);
  for(let x=-5.1;x<20;x+=.89) line(at(x,17.88),at(x+.75,19.98),.083,yellow);
  for(let k=1;k<forecourt.length;k++) {
    const [x,z]=forecourt[k-1], [u,v]=forecourt[k];
    // The covered walk has its own raised kerb. Painting the apron
    // perimeter here would run the yellow lines through its tactile tiles.
    if(z<3 || (x>32 && z>19) || (x< -12 && z>6) || (x< -4 && z>37)) continue;
    const len=Math.hypot(u-x,v-z);
    for(const offset of [.14,.28]) {
      const a=(z-v)*offset/len,b=(u-x)*offset/len;
      line([x+a,z+b],[u+a,v+b],.055,yellow);
    }
  }

  // Yellow wheelchair waiting boxes on the island heads, visible in
  // the minibus close-up and in the elevated view across the KMB ranks.
  const priority = mat(0xe6a713,{alphaTest:.46,map:makeNoiseCanvas(128,128,ctx=>{
    ctx.strokeStyle=ctx.fillStyle='white';
    ctx.lineWidth=8;
    ctx.strokeRect(5,5,118,118);
    ctx.beginPath(); ctx.arc(48,27,10,0,2*Math.PI); ctx.fill();
    ctx.beginPath(); ctx.arc(51,81,23,.17,4.42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(49,40); ctx.lineTo(56,68); ctx.lineTo(81,68);
    ctx.lineTo(96,95); ctx.lineTo(108,89); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(53,52); ctx.lineTo(78,52); ctx.stroke();
  })});
  for(const i of [5,6,7,8]) {
    const [x,z]=islands[i][0];
    const centre=(z+islands[i].at(-1)[1])/2;
    bar([x+.61,at(.61,centre)[1]],angle-Math.PI/2,.62,.009,.62,.253,priority);
  }

  // Galvanised queue rails, orange bins and bracket lamps flank the
  // pedestrian line. Keep all four boarding island centrelines unobstructed.
  function rail(start,end,v,w=v) {
    const n=Math.ceil(Math.hypot(end-start,w-v)/1.16);
    for(const h of [.41,.615,.82]) line(at(start,v),at(end,w),.026,steel,h,.031);
    for(let k=0;k<=n;k++) round(at(start+(end-start)*k/n,v+(w-v)*k/n),.049,.59,.54,steel);
  }
  rail(-12.5,-11.5,18.94,18.12);
  rail(-11.48,-7.5,18.12,17.12);
  rail(-12.72,-12.55,22.26,22.82);
  rail(-12.54,-11.6,22.84,23.36);
  rail(-9.7,-6.84,23.79);
  rail(-5.85,17.7,20.6);
  rail(5.24,8.5,13.65);
  rail(9.5,19.4,13.65);
  rail(2.2,12.9,16.57);
  rail(-.53,1.87,16.55);
  // Leave the front doors of the two waiting minibuses clear.
  rail(-5.12,-2.79,26.61);
  rail(-2.42,1.6,26.61);
  rail(-5.12,-1.3,29.97);
  rail(.33,5.58,34.31);
  rail(3.25,8.4,37.46);
  // Rounded, flared Hong Kong litter bins with a recessed front mouth.
  const dome = new THREE.SphereGeometry(.5,12,5,0,Math.PI*2,0,Math.PI/2);
  for(const [x,v] of [[-8.51,26.74],[-8.28,30.09],[-6.04,33.48],[-3.8,36.72],[-10.7,18.28],[-4,23.56],[5.77,12.94]]) {
    const p=at(x,v);
    round(p,.36,.47,.481,amber);
    round(p,.38,.042,.323,amber);
    bar(p,angle,.36,.19,.36,.716,amber,dome);
    bar(at(x-.166,v),angle,.03,.119,.213,.613,charcoal);
  }
  for(const [x,v,sides] of [[-8,18.35,[1]],[5.3,21.2,[-1,1]],[20.25,21.65,[-1,1]],
      [-2.6,26.64,[1]],[14.1,30.9,[-1,1]],[-7.1,8.3,[-1]]]) {
    const p=at(x,v);
    round(p,.078,4.99,2.74,steel);
    round(p,.141,.42,.455,slate);
    for(const side of sides) {
      const q=at(x,v+side*1.36);
      bar(at(x,v+side*.58),0,.046,.046,1.6,4.91,slate);
      bar(at(x,v+side*.57),0,.044,.036,1.18,5.045,slate).rotation.x=side*.236;
      round(q,.38,.094,4.882,enamel);
      round(q,.313,.041,4.818,light);
    }
  }

  // The two long taxi shelters have pale, inclined metal roofs on an
  // open frame with a line of diagonal knees. The two short KMB roofs
  // are flatter and edged in dark grey. The two green rectangles between
  // them in aerial photos are minibuses, not another pair of roofs.
  function shelter(a,b,v,y,taxi) {
    const n=Math.ceil((b-a)/(taxi?1.32:1.7));
    const rake=taxi ? .14 : .035;
    // Offsets across a roof are perpendicular to its fascia, whereas
    // at(x,v) uses a constant east coordinate along a survey transect.
    const offset=(x,d)=>[x+d*Math.sin(angle),at(x,v)[1]+d*Math.cos(angle)];
    for(let k=0;k<=n;k++) {
      const x=a+.19+(b-a-.38)*k/n;
      round(offset(x,.37),taxi ? .063 : .089,y-.4,(y+.092)/2,steel);
      bar(at(x,v),angle,.063,.075,.91,y-.137,steel).rotateX(rake);
      if(taxi) bar(offset(x,.18),angle,.052,.055,.49,y-.285,steel).rotateX(.705);
      if(k<n) {
        const span=(b-a)/n;
        bar(at(a+span*(k+.5),v),angle,span/Math.cos(angle)-.008,.066,.93,y-.056,enamel).rotateX(rake);
      }
    }
    for(const d of [-.444,.444])
      line(offset(a,d),offset(b,d),.053,taxi?steel:iron,y-.068-d*rake,.097);
    line(offset(a+.15,-.1),offset(b-.15,-.1),.065,light,y-.101,.035);
    if(!taxi) rail(a+.23,b-.22,v+.37);
  }
  // Preserve sufficient headroom for the full-height Ground view camera.
  shelter(6.9,18.9,13.2,2.26,true);
  shelter(2.3,14.3,16.18,2.26,true);
  shelter(-6.25,.05,33.85,2.38,false);
  shelter(-3.65,2.95,37.05,2.38,false);
  // Green awnings with a low ridge and hanging front valance behind
  // the pick-up kerb. The open side faces the minibus queues.
  for(const x of [-4.7,.1]) {
    for(const side of [-1,1])
      bar(at(x,21.96+side*.34),angle,3,.063,.71,2.257,green).rotateX(side*.22);
    for(const t of [-1.28,1.28]) bar(at(x+t,21.42),angle,.073,1.96,.073,1.22,steel);
    band(x-1.45,x+1.45,22.64,.04,green,2.112,.174);
  }
  // Planted splitter and the continuous shaded strip along the pick-up kerb.
  for(const [i,u,v] of [[0,-5,8.8],[9,32,18]]) {
    const bed=islands[i].map(([x,z])=>[u+(x-u)*.9,v+(z-v)*.9]);
    group.add(extrudeFootprint(bed,.246,.32,0x66854b));
  }
  for(const [x,z,k] of [[31.6,15.2,2.25],[33.4,19.2,2.65],[-5.7,8.48,2.55],[-2.25,8.15,2.23],[-7.84,7.5,1.63]]) {
    group.add(cartoonTree(x,.32,z,k));
  }
  for(const [x,k] of [[-7.22,1.3],[-2.08,1.37],[3.2,1.7],[7.2,1.52],[11.2,1.8],[15.85,1.64],[19.2,1.49],[23.1,1.61]]) {
    bar(at(x,21.65),angle,1.3,.18,.86,.32,green);
    const [u,z]=at(x,21.65);
    group.add(cartoonTree(u,.4,z,k));
  }
}
