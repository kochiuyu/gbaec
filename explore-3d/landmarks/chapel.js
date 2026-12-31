// Chung Chi College Chapel. All geometry uses metres relative to the
// lower gallery. See data/campus-detail.md for the plan and survey ties.
import { SCALE, surveyToScene, box, addMesh } from './survey-building.js';
import { chapel } from './chapel-site.js';

// A small tile of irregular masonry. The second-nearest centre gives a
// pale mortar joint that crosses the wrap seamlessly. No image requests.
function rubble(THREE) {
  const n = 256, cells = 12, data = new Uint8Array(n*n*4);
  let seed = 1961;
  const random = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296;
  const tones = [0x615856,0x776960,0x85786d,0x635f5d,0x8c7a65,0x4e5053,0x9f8874,0x797571];
  const sites = Array.from({length:cells*cells},()=>[
    .12+.76*random(), .12+.76*random(), tones[Math.floor(random()*tones.length)],
  ]);
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
    const a=x*cells/n, b=y*cells/n;
    let d=Infinity, next=Infinity, colour;
    for (let i=Math.floor(a)-1;i<=Math.floor(a)+1;i++)
      for (let j=Math.floor(b)-1;j<=Math.floor(b)+1;j++) {
        const point=sites[(i+cells)%cells+cells*((j+cells)%cells)];
        const r=(a-i-point[0])**2+(b-j-point[1])**2;
        if (r<d) { next=d; d=r; colour=point[2]; }
        else if (r<next) next=r;
      }
    const seam=Math.sqrt(next)-Math.sqrt(d);
    if (seam<.085) colour=0xd5c9ae;
    const k=4*(y*n+x), grain=Math.floor(random()*25)-12;
    for (let i=0;i<3;i++) data[k+i]=((colour>>(16-i*8))&255)+grain;
    data[k+3]=255;
  }
  const map = new THREE.DataTexture(data,n,n);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return new THREE.MeshStandardMaterial({map,roughness:.97});
}

// Offset rows of T blocks cut through to the gallery. A repeated cutout
// avoids building thousands of tiny meshes for the two long screens.
function fretwork(THREE) {
  const data = new Uint8Array(64*64*4);
  for (let y=0;y<64;y++) for (let x=0;x<64;x++) {
    const row=y%32, col=(x+(y<32?0:32))%64;
    const k=4*(y*64+x);
    const shade=row===0 || col===28 ? 37 : row===8 ? 16 : 0;
    data[k]=244-shade; data[k+1]=222-shade; data[k+2]=193-shade;
    data[k+3]=row<8 || Math.abs(col-32)<5 ? 255 : 0;
  }
  const map=new THREE.DataTexture(data,64,64);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,alphaTest:.32});
}

export function buildChapel(THREE) {
  const g=new THREE.Group();
  g.name='w4a-chung-chi-chapel';
  const [x,z]=surveyToScene(chapel.east,chapel.south);
  g.position.set(x,(chapel.lower-12)*SCALE,z);
  g.rotation.y=-chapel.angle;
  g.scale.setScalar(SCALE);
  const gallery=3.8, hall=chapel.upper-chapel.lower, ridge=-.75;
  const roofY=v=>18.75-Math.abs(v-ridge)*.21;
  const mat=color=>new THREE.MeshStandardMaterial({color,roughness:.78});
  const white=mat(0xf8f4eb), warm=mat(0xece2ce), slab=mat(0xd2c6b6);
  const metal=mat(0x464948), glass=mat(0x395457), aqua=mat(0x8db7b5);
  const lavender=mat(0xc7b2c2), wood=mat(0x935132), bronze=mat(0x482e25);
  const blue=mat(0x235786), gold=mat(0xd7a03e), cement=mat(0xb9ae9f);
  const stone=rubble(THREE), brick=fretwork(THREE);
  function block(m,x,y,z,w,h,d,cast=false) {
    const obj=box(THREE,g,w,h,d,m,x,y,z,cast);
    if (m===stone) {
      // Planar UVs in metres, including the returns behind the fins.
      const geo=obj.geometry=obj.geometry.clone();
      const {position:p,normal,uv}=geo.attributes;
      for(let i=0;i<p.count;i++) {
        // Clip the top of each stone pier to the sloping soffit.
        if (y>10 && p.getY(i)>0) p.setY(i,roofY(p.getZ(i)+z)-.315-y);
        const u=normal.getX(i) ? p.getZ(i)+z : p.getX(i)+x;
        const v=normal.getY(i) ? p.getZ(i)+z : p.getY(i)+y;
        uv.setXY(i,u/4,v/4);
      }
    }
    return obj;
  }
  function floor(m,x0,x1,z0,z1,top,depth,kind='bridge') {
    const obj=block(m,(x0+x1)/2,top-depth/2,(z0+z1)/2,x1-x0,depth,z1-z0);
    obj.userData.walkDeck=kind;
    return obj;
  }
  function beam(m,a,b,w,d=w) {
    const dir=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const bar=block(m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,dir.length(),d);
    bar.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  }
  function screen(x,y,z,w,h,end=false,cell=.37) {
    const geo=new THREE.PlaneGeometry(w,h);
    const uv=geo.attributes.uv;
    for (let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*Math.round(w/cell),uv.getY(i)*Math.round(h/cell));
    const mesh=addMesh(g,new THREE.Mesh(geo,brick),false);
    mesh.position.set(x,y,z);
    if(end) mesh.rotation.y=Math.PI/2;
  }

  // The ridge extends past both ends of the eaves. Each roof slope
  // has a continuous soffit, narrow fascia and standing seam battens.
  const roof=mat(0xc49180), seam=mat(0xe0b4a2);
  for (const side of [-1,1]) {
    const edge=ridge+side*7.75;
    const corners=[[-21.6,18.75,ridge],[23.1,18.75,ridge],
      [20,roofY(edge),edge],[-20,roofY(edge),edge]];
    const geo=new THREE.BufferGeometry();
    const positions=[...corners,...corners.map(([u,y,v])=>[u,y-.32,v])];
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions.flat(),3));
    const indices=[0,2,1,0,3,2,4,5,6,4,6,7];
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      indices.push(i,j,j+4,i,j+4,i+4);
    }
    geo.setIndex(side===1?indices:indices.reverse());
    const shell=addMesh(g,new THREE.Mesh(geo.toNonIndexed(),white));
    shell.geometry.computeVertexNormals();
    shell.name='chapel-folded-eave';
    const tile=new THREE.BufferGeometry();
    tile.setAttribute('position',new THREE.Float32BufferAttribute(corners.flat(),3));
    tile.setIndex(side===1?[0,2,1,0,3,2]:[0,1,2,0,2,3]);
    tile.computeVertexNormals();
    addMesh(g,new THREE.Mesh(tile,roof),false).position.y=.018;
    for (let i=-24;i<=24;i++) beam(seam,[i*.81,18.78,ridge],[i*.81,roofY(edge)+.03,edge],.036);
  }
  // A pin on the ridge, distinct from the cross on the window.
  block(metal,14.1,21.48,ridge,.083,5.54,.083);
  block(white,14.1,18.93,ridge,.23,.45,.23);
  block(metal,-19,19.03,ridge,.075,.64,.075);

  // Stone gable, four lights and a shallow glazed return behind each fin.
  block(warm,-.3,11.78,ridge,34,9.95,12.32,true);
  block(white,0,17.22,ridge,36.9,1.12,4.4);
  for (const side of [-1,1]) {
    block(stone,16.95,11.61,ridge+side*5.1,2.95,10.22,2.48,true);
    block(stone,17.76,11.9,ridge+side*4.02,1.32,10.72,1.16);
    block(glass,18.75,11.95,ridge+side*3.42,2.36,10.97,.18);
    block(stone,19.89,12.18,ridge+side*2.79,1.12,11.68,1.46,true);
    for(let i=0;i<8;i++) block(metal,18.97,7+i*1.32,ridge+side*3.48,1.81,.07,.06);
  }
  block(glass,19.8,17.75,ridge,.38,.47,4.18);
  block(aqua,19.94,11.98,ridge,.22,11.52,4.22);
  for(let i=-2;i<=2;i++) block(metal,20.13,12.01,ridge+i*1.025,.105,11.46,.073);
  for(let i=0;i<11;i++) block(metal,20.13,6.44+i*1.123,ridge,.11,.069,4.13);
  for(let i=-7;i<8;i++) if(i%4) block(warm,20.057,11.96,ridge+i*.256,.012,11.12,.023);
  block(white,20.32,14.47,ridge,.19,5.34,.225,true).name='chapel-window-cross';
  block(white,20.32,15.52,ridge,.19,.23,2.48,true);
  block(stone,18.94,6.17,ridge,2.85,.93,6.51);
  block(white,20.1,6.61,ridge,3.4,.31,7.97,true);
  block(warm,20.11,6.86,ridge,3.45,.12,8.04);

  // The east doors serve the lower floor. The sanctuary is another
  // two flights of stairs above the balcony, entered from the side.
  block(white,1.5,2.87,0,33.34,7.94,13.6,true);
  floor(slab,12.6,24.33,-10.53,10.53,0,.31,'path');
  floor(white,18.12,24.33,-10.53,10.53,gallery,.31);
  floor(white,18.12,20.55,-10.53,10.53,hall,.27);
  for(const v of [-10.2,-4.94,4.94,10.2]) {
    block(white,23.65,1.78,v,.54,3.56,.51,true);
    block(white,20.9,3.38,v,6.28,.3,.46);
    block(white,20.18,5.32,v,.44,3.13,.46);
  }
  for(let i=-2;i<=2;i++) {
    const v=i*2.64;
    block(bronze,18.26,1.45,v,.18,2.9,1.76);
    block(glass,18.36,2.61,v,.04,.39,1.56);
    for(const side of [-1,1]) {
      block(glass,18.36,1.32,v+side*.39,.055,1.96,.7);
      block(gold,18.44,1.19,v+side*.11,.057,.57,.037);
      for (const y of [.92,1.46]) block(gold,18.415,y,v+side*.11,.09,.036,.036);
    }
    block(glass,18.27,5.09,v,.19,2.52,1.72);
    block(white,18.38,5.1,v,.085,2.57,.054);
    block(white,18.38,5.83,v,.085,.065,1.77);
    block(warm,21.32,3.19,v,.37,.083,.37);
    if(i===2) continue;
    block(bronze,18.26,1.32,v+1.32,.095,1.93,.79);
    block(cement,18.32,1.32,v+1.32,.046,1.79,.68);
    block(metal,18.27,2.62,v+1.32,.22,.27,.32);
    block(white,18.4,2.62,v+1.32,.05,.17,.24);
  }

  // Royal blue frames with inset gold rectangles around the gallery.
  function guard(x0,z0,x1,z1,y,count) {
    const dx=(x1-x0)/count, dz=(z1-z0)/count;
    for(let i=0;i<=count;i++) {
      const a=x0+i*dx, b=z0+i*dz;
      block(blue,a,y+.53,b,.056,1.06,.056);
      if(i===count) continue;
      for(const t of [.22,.91])
        beam(gold,[a+.12*dx,y+t,b+.12*dz],[a+.88*dx,y+t,b+.88*dz],.034);
      for(const t of [.12,.88]) block(gold,a+t*dx,y+.565,b+t*dz,.034,.71,.034);
    }
    for (const t of [.11,1.05]) beam(blue,[x0,y+t,z0],[x1,y+t,z1],.056);
  }
  guard(24.17,-10.38,24.17,10.38,gallery,14);

  for(const side of [-1,1]) {
    // Two back-and-forth stairs at each end of the gallery. There is
    // open space beneath the second stair. Index each individual top.
    guard(18.14,side*10.38,24.17,side*10.38,gallery,4);
    for (const [lo,hi,n] of [[0,gallery,11],[gallery,hall,10]]) {
      const mid=(lo+hi)/2;
      const start=18.12, stop=14.81;
      floor(white,13.16,stop,side>0?6.98:-10.5,side>0?10.5:-6.98,mid,.2);
      guard(13.27,side*7.05,13.27,side*10.39,mid,2);
      for (const outside of [true,false]) {
        const u=outside?start:stop, run=outside?stop-start:start-stop;
        const v=side*(outside?9.6:7.85), base=outside?lo:mid, rise=(hi-lo)/2;
        for(let i=0;i<n;i++) {
          const a=u+i*run/n, b=a+run/n;
          floor(white,Math.min(a,b),Math.max(a,b),v-.87,v+.87,base+(i+1)*rise/n,.235);
        }
        for (const edge of [-.78,.78]) {
          const w=v+edge;
          for(const t of [0,.5,1])
            block(blue,u+t*run,base+t*rise+.54,w,.058,1.08,.058);
          for(const t of [.19,.78,1.06])
            beam(t===1.06?blue:gold,[u,base+t,w],[u+run,base+rise+t,w],.055);
        }
      }
    }
    // Recessed lower windows and thin blade columns behind the landings.
    for(let i=0;i<4;i++) {
      const u=3.15+i*2.65;
      block(glass,u,5.4,side*6.82,2.31,1.62,.1);
      block(white,u,5.4,side*6.9,.09,1.62,.09);
      block(white,u+1.28,3.54,side*6.88,.24,6.9,.4);
      block(glass,u,1.64,side*6.82,2.31,1.72,.1);
    }
    // Deep open side galleries with perforated, staggered blockwork.
    const z=side*10.43;
    floor(white,-18.4,13.16,side>0?6.82:-10.5,side>0?10.5:-6.82,hall,.32);
    block(white,1.99,10.76,side*8.32,37.28,.25,4.47,true);
    screen(5.76,8.86,z,29.04,3.47);
    screen(20.35,8.86,side*8.38,3.94,3.47,true);
    block(white,5.72,hall+.1,z,29.49,.24,.21);
    block(white,20.37,8.83,z,.31,3.77,.28);
    for(let j=0;j<7;j++) {
      const u=-14.96+j*4.23;
      const plane=ridge+side*6.23;
      block(lavender,u,12.45,plane,4.17,3.19,.23);
      block(metal,u,15.51,plane,4.08,2.69,.19);
      for(let row=0;row<2;row++) for(let k=-1;k<=1;k++)
        block(glass,u+1.31*k,14.85+row*1.32,plane+side*.11,1.23,1.23,.065);
      block(white,u-2.03,13.7,plane+side*.1,.37,6.2,.44);
      block(white,u,14.13,plane+side*.13,4.2,.16,.25);
      if (j<5) {
        block(white,u,11.33,plane+side*.68,1.23,.89,.58);
        block(cement,u,11.33,plane+side*.99,.99,.67,.05);
      }
    }
    block(glass,14.82,13.72,ridge+side*6.19,4.82,5.74,.14);
    screen(14.87,13.69,ridge+side*6.32,4.8,5.88,false,.7);
  }

  // West end of the nave, above the service windows and rear bays.
  block(white,-17.61,11.94,ridge,2.74,9.72,13.09,true);
  block(white,-18.04,10.1,ridge,3.26,3.32,12.33,true);
  for(let i=-2;i<=2;i++) {
    const v=ridge+i*2.39;
    block(glass,-19.05,14.42,v,.15,5.03,2.24);
    for(let row=0;row<5;row++) block(metal,-19.16,12.01+row*.98,v,.075,.07,2.32);
    block(glass,-19.73,9.03,v,.15,1.42,2.11);
    block(metal,-19.83,9.04,v,.09,1.51,.09);
  }
  block(white,-19.34,10.66,ridge,2.49,.24,13.34,true);
  floor(cement,-22.1,-18.27,-11,10.72,hall,.41,'path');
  for(let i=-4;i<=4;i++) {
    block(gold,-20.89,hall+.014,i*1.45,2.11,.023,.082).rotation.y=.6;
  }

  // The two opposing entrances are on the long sides of the hall.
  // July 2022 college plan, with the larger porte-cochère to the south.
  for(const side of [-1,1]) {
    const south=side>0, outer=south?15.2:14.25;
    const h=hall+(south?4.47:3.68);
    floor(cement,-20.5,-5.5,south?10.1:-15.5,south?16.6:-10.1,hall,.45,'path');
    block(stone,-16.25,hall+1.99,side*8.46,4.12,4.15,3.93,true);
    block(white,-11.49,hall+3.34,side*9.8,5.62,1.57,1.25);
    block(white,-11.49,h,side*(outer+9.93)/2,5.79,.29,outer-9.93,true);
    for (const sign of [-1,1]) {
      block(white,-11.49+sign*2.36,(h+hall)/2,side*(outer-.22),.34,h-hall,.34);
      block(white,-11.49+sign*2.56,hall+1.41,side*9.84,.48,2.86,1.22);
      block(wood,-11.49+sign*.62,hall+1.28,side*9.58,1.19,2.51,.18);
      block(gold,-11.49+sign*.19,hall+1.12,side*9.72,.058,.57,.083);
      block(glass,-11.49+sign*1.8,hall+1.28,side*9.56,1.01,2.48,.17);
    }
    block(bronze,-11.49,hall+1.27,side*9.41,4.88,2.64,.19);
    block(white,-11.49,hall+2.76,side*10.28,3.18,.13,.58);
    floor(slab,-13.76,-9.22,south?9.4:-10.92,south?10.92:-9.4,hall+.105,.14,'path');
    for(const u of [-18.42,-15.68,-8.31,-5.94])
      block(white,u,hall+.014,side*13.42,.085,.023,4.75);
  }

  // Lawns on either side of the plain centre walk. Eight exposed risers
  // lead up from the road. Keep the transverse walk across the top clear.
  floor(slab,24.33,31.37,-2.15,.65,0,.26,'path');
  for(let i=0;i<8;i++) {
    const u=31.37+i*.36;
    const stair=floor(cement,u,u+.36,-2.15,.65,-(i+1)*.158,.36,'steps');
    stair.name='chapel-lawn-step';
    for (const v of [-2.2,.7]) block(white,u+.18,-(i+1)*.158-.075,v,.36,.32,.12);
  }
  floor(cement,34.25,35.8,-2.33,.83,-1.264,.28,'path');
  for(let i=0;i<4;i++) block(cement,25.1+1.61*i,.007,ridge,.022,.011,2.8);
  for(const v of [-2.22,.72]) block(warm,27.84,0,v,7.03,.112,.12);

  // Twin lawn lamps, the clipped hedge and windbreak beside the lower
  // car park. The narrow north strip is in the shade of the stream trees.
  const leaf=[mat(0x365a31),mat(0x244937),mat(0x648440)];
  const crown=new THREE.IcosahedronGeometry(1,1);
  function bush(u,v,y,r,h,m) {
    const top=addMesh(g,new THREE.Mesh(crown,m));
    top.scale.set(r,h,r*.91);
    top.position.set(u,y+h,v);
    top.rotation.y=u;
  }
  for(const sign of [-1,1]) {
    const v=ridge+sign*1.86;
    block(metal,26.68,.89,v,.058,1.86,.058);
    block(metal,26.68,.14,v,.21,.34,.2);
    block(metal,26.68,1.84,v+sign*.14,.08,.067,.36);
    block(metal,26.68,1.65,v+sign*.28,.23,.32,.21);
    block(warm,26.68,1.64,v+sign*.28,.235,.18,.219);
    for (let j=0;j<5;j++) {
      const x=32.15+.48*j;
      bush(x,ridge+sign*2.24,-.6-.19*j,.61,.75,leaf[j%2]);
    }
  }
  for(let i=0;i<5;i++) {
    const u=25.67+.4*Math.sin(i*2), v=4.75+1.38*i;
    block(bronze,u,.56,v,.21,1.31,.21);
    const size=2.45+.34*Math.sin(i*3.8);
    bush(u,v,.39,.87,size,leaf[1]);
    bush(u+.13,v,2,.48,size-.36,leaf[0]);
  }
  for(let j=0;j<8;j++) {
    bush(29.6,-4.1-j*1.31,-.23,.94,.73,leaf[j%3]);
    bush(30.9,2.31+j*1.18,-.24,.69,.63,leaf[(j+1)%3]);
  }
  for(let i=0;i<=7;i++)
    block(white,11.22+2.49*i,-.032,13.58,.09,.024,4.86);
  floor(cement,11.02,28.84,10.51,16.25,-.048,.29,'path');
  return g;
}
