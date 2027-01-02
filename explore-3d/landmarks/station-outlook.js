// Sloped lookout behind Station Piazza. Survey metres in plan, heights
// in mPD. See data/university-station.md for the mesh and DSM controls.
import { batch } from '../harbour-mesh.js';
import { SCALE, surveyToScene } from './survey-building.js';
import { wireMesh } from './wire-mesh.js';
import { PLAZA_DROP } from './station-datum.js';

const at = ([x,z],[u,v],t) => [x+(u-x)*t,z+(v-z)*t];
const front = e => 2388.95-.047*(e-506);
const rear = e => 2394.91-.164*(e-513.5); // setback from the north parking kerb
const levels = [[506,5.90],[511,6.30],[519,7],[527,7.50],[531,7.80],[536.7,7.83325],[543,7.87]];
function deck([e]) {
  for (let i=1;i<levels.length;i++) {
    const [a,h]=levels[i-1], [b,k]=levels[i];
    if (e<=b) return h+(k-h)*(e-a)/(b-a);
  }
  return levels.at(-1)[1];
}

export function addStationOutlook(THREE, root, getGroundY) {
  const group=new THREE.Group();
  group.name='station-outlook';
  // The entire site is inside the constant part of the station datum.
  const [x,z]=surveyToScene(0,0);
  group.position.set(x,PLAZA_DROP-12*SCALE,z);
  group.scale.setScalar(SCALE);
  root.add(group);
  // Repeat the fine joints across the grade breaks without referencing
  // a photographed texture. The lawn faces sample a plain texel.
  const tile=document.createElement('canvas');
  tile.width=tile.height=64;
  const ctx=tile.getContext('2d');
  ctx.fillStyle='#c4c4c4';
  ctx.fillRect(0,0,64,64);
  ctx.fillStyle='#a8a8a8';
  for (const y of [16,48]) ctx.fillRect(0,y,64,1);
  ctx.fillRect(16,16,1,32);
  ctx.fillRect(48,0,1,16);
  ctx.fillRect(48,48,1,16);
  const finish=new THREE.CanvasTexture(tile);
  finish.colorSpace=THREE.SRGBColorSpace;
  finish.wrapS=finish.wrapT=THREE.RepeatWrapping;
  finish.anisotropy=4;
  const paving=batch(group,'outlook-paving',finish);
  const trim=batch(group,'outlook-stone-and-metal');
  const ground=([e,s])=>12+(getGroundY(...surveyToScene(e,s))-PLAZA_DROP)/SCALE;
  const square=(p,h)=>[p[0],p[1],h];
  function paved(p) {
    const h=ground(p)+.095;
    // Fan the last two metres of paving up to the ramp sill.
    const t=Math.min(1, Math.max(0,1-Math.abs(p[0]-506)/1.8));
    return h+(levels[0][1]-h)*t*Math.min(1,Math.max(0,(p[1]-2385)/3.9));
  }
  const limestone=0xc7beb0, steel=0x959f9e;
  const mesh=wireMesh(THREE,group,'outlook-infill');
  const overhang=536.7;
  const upper=batch(group,'outlook-span',finish);
  function strip(a,b,c,d,height,tint,target=paving) {
    const n=Math.ceil(Math.max(Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(c[0]-d[0],c[1]-d[1]))/1.3);
    const m=Math.ceil(Math.max(Math.hypot(a[0]-d[0],a[1]-d[1]),Math.hypot(c[0]-b[0],c[1]-b[1]))/1.3);
    const point=(i,j)=>{
      const p=at(at(a,b,i/n),at(d,c,i/n),j/m);
      return square(p,height(p));
    };
    for (let i=0;i<n;i++) for (let j=0;j<m;j++) {
      target.face([point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)],0,
        Array.isArray(tint) ? tint[(i*17+j*7+i*j)%tint.length] : tint,
        [],height===deck || height===paved ? -.047 : undefined);
    }
  }

  // The two lawns leave a through path between the bus canopy and the
  // lookout. Keep the original graph paths a few cm above the infill.
  const granite=[0xb5b0a8,0xb9b4ac,0xb6b2ab,0xb9b5b0];
  strip([504,2375.5],[511,2375.5],[511,2385],[505.6,2385],paved,granite);
  strip([511,2375.5],[545,2363.7],[545,2384],[511,2385],paved,granite);
  strip([545,2363.7],[549.7,2362],[551,2384],[545,2384],paved,granite);
  strip([505.6,2385],[511,2385],[511,front(511)],[506,front(506)],paved,granite);
  strip([511,2385],[545,2384],[545,front(545)],[511,front(511)],paved,granite);
  strip([545,2384],[551,2384],[551,front(551)],[545,front(545)],paved,granite);
  // Pave beneath the open span right up to the north parking kerb.
  // The terrain alone sits 14 cm below the asphalt at that edge.
  strip([overhang,front(overhang)],[539.4,front(539.4)],[539.4,2391.32],
    [overhang,rear(overhang)+.66],paved,granite);
  strip([539.4,front(539.4)],[543,front(543)],[543,rear(543)],[539.4,2391.32],paved,granite);
  strip([543,front(543)],[551,front(551)],[551,2391],[543,rear(543)],paved,granite);
  strip([503.4,2384],[505.44,2384],[505.6,2385],[503.55,2385],paved,granite);
  strip([503.55,2385],[505.6,2385],[506,front(506)],[504.2,front(506)],paved,granite);
  strip([504.2,front(506)],[506,front(506)],[506,rear(506)],[505.4,rear(506)],paved,granite);
  trim.panel([506,front(506)],[506,rear(506)],5.5,deck([506]),limestone);
  const beds=[
    [[511.5,2376.65],[515.5,2375.3],[516.6,2378.85],[512.2,2378.95]],
    [[518.45,2374.22],[542.6,2366.7],[542.6,2379],[519.5,2378.95]],
  ];
  for (const ring of beds) {
    const grass=p=>paved(p)+.095;
    strip(...ring,grass,[0x71944e,0x789a53,0x759951,0x76974e]);
    const inner=ring.map(([e,s],i)=>[e+(i===0||i===3 ? .18 : -.18),s+(i<2 ? .18 : -.18)]);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4, a=ring[i], b=ring[j];
      strip(a,b,inner[j],inner[i],p=>grass(p)+.03,limestone,trim);
      const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1]));
      for (let k=0;k<n;k++) {
        const p=at(a,b,k/n), q=at(a,b,(k+1)/n);
        trim.panel(square(p,grass(p)),square(q,grass(q)),-.15,.03,limestone);
      }
    }
  }

  // A dark paved incline, then a nearly level viewing area. Divide the
  // slab at each change of gradient so the visual and walk planes agree.
  for (let i=1;i<levels.length;i++) {
    const a=levels[i-1][0], b=levels[i][0];
    strip([a,front(a)],[b,front(b)],[b,rear(b)],[a,rear(a)],deck,
      [0x72676a,0x796f70,0x786b69,0x716869,0x756866],a>=overhang ? upper : paving);
    strip([a,front(a)],[a+.12,front(a+.12)],[a+.12,rear(a+.12)],[a,rear(a)],
      p=>deck(p)+.01,0xa7978b,trim);
  }
  paving.finish();
  group.children.at(-1).userData.walkDeck='path';

  // Only the east span has room to pass underneath. The approach stays
  // solid so a walk from the lower pavement cannot enter the retaining wall.
  upper.finish();
  group.children.at(-1).userData.walkDeck='bridge';

  function band(a,b,width,low,high,tint) {
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const u=(b[1]-a[1])*width/(2*len),v=(a[0]-b[0])*width/(2*len);
    const side=(p,k)=>[p[0]+k*u,p[1]+k*v,deck(p)];
    const ring=[side(a,1),side(b,1),side(b,-1),side(a,-1)];
    trim.sides(ring,low,high,tint);
    trim.face(ring,high,tint);
    trim.face(ring,low,tint);
  }
  // July 2023 Streetscape panoramas. Ten roughly 1.2 m bays between
  // the last screen and the tip. Keep the guard continuous at the grade
  // breaks, with shared corner posts and a completely open west end.
  const rail=1.10;
  function upright([e,s],w,h,tint=steel) {
    band([e-w/2,s],[e+w/2,s],w,0,h,tint);
  }
  function guard(a,b,n) {
    for (let i=0;i<n;i++) {
      const p=at(a,b,i/n), q=at(a,b,(i+1)/n);
      upright(p,.06,rail);
      upright(p,.115,.043,0x68736f);
      band(p,q,.063,rail-.062,rail,0xbac3c1);
      band(p,q,.035,.855,.89,steel);
      band(p,q,.04,.046,.086,steel);
      mesh.panel(square(p,deck(p)),square(q,deck(q)),.05,rail-.03,0x697675,
        Math.hypot(q[0]-p[0],q[1]-p[1])/.075,(rail-.08)/.075);
    }
  }
  const concrete=0xa9a59e;
  for (const side of [front,rear]) {
    for (let i=1;i<levels.length;i++) {
      const a=levels[i-1][0], b=levels[i][0];
      const p=[a,side(a)], q=[b,side(b)];
      trim.panel(square(p,deck(p)),square(q,deck(q)),a>=overhang ? -.46 : -3,0,concrete);
      band(p,q,.14,-.06,.045,limestone);
      guard(p,q,Math.round((b-a)/1.2));
    }
  }
  const north=[543,front(543)], south=[543,rear(543)];
  guard(north,south,3);
  upright(south,.06,rail);
  upright(south,.115,.043,0x68736f);
  mesh.finish();

  // The high end is a cantilever on round columns. Keep the lower path
  // and the north parking kerb clear of the two supports.
  const end=[north,south,[overhang,rear(overhang)],[overhang,front(overhang)]]
    .map(p=>square(p,deck(p)));
  trim.panel(end[0],end[1],-.46,0,concrete);
  trim.panel(end[2],end[3],-3,0,concrete);
  trim.face(end,-.46,0x8d8b86);
  for (const [e,s] of [[540.35,front(540.35)+.56],[541,rear(541)-.56]]) {
    const ring=Array.from({length:16},(_,i)=>[e+.225*Math.cos(i*Math.PI/8),s+.225*Math.sin(i*Math.PI/8)]);
    trim.sides(ring,ground([e,s])-.16,deck([e])-.44,concrete);
  }

  // The concrete screens have level crests despite the sloping deck.
  // Return both ends into the folds seen from above. The two narrow
  // openings retain the mesh barrier along the parking side.
  const back=(e,d=.205)=>[e,rear(e)-d];
  function screen(a,b,h) {
    const dx=b[0]-a[0], dz=b[1]-a[1], k=.11/Math.hypot(dx,dz);
    const offset=([e,s],sign)=>[e+sign*k*dz,s-sign*k*dx];
    const ring=[offset(a,1),offset(b,1),offset(b,-1),offset(a,-1)];
    trim.sides(ring,Math.min(deck(a),deck(b))-.26,h,concrete);
    trim.face(ring,h,limestone);
  }
  for (const [a,b,h] of [[512.5,518.86,9.5],[520,521.2,9.5],[521.2,524.85,10.6],[525.85,531.31,10.6]]) {
    screen(back(a),back(b),h);
  }
  for (const [a,b,h] of [[518.86,518.5,9.5],[520,522,9.5],[524.85,523.1,10.6],
    [525.85,526.2,10.6],[531.31,529.4,10.6]]) screen(back(a),back(b,1.65),h);
  band(back(531.31),back(536.2),.12,2.71,2.83,steel);
  upright(back(536.2),.12,2.83);

  // Square planters on the wall side of the brick incline.
  const pots=[514.35,517.1].map(e=>back(e,1.11));
  for (const [e,s] of pots) {
    const box=[[e-.68,s-.68],[e+.68,s-.68],[e+.68,s+.68],[e-.68,s+.68]];
    const h=deck([e])+.38;
    trim.sides(box,h-.55,h,0x847979);
    trim.face(box,h,limestone);
    trim.face(box.map(p=>at(p,[e,s],.2)),h+.01,0x534339);
  }
  trim.finish();

  // Shrubs at the foot of the north wall, clear of the station path.
  const leaves=new THREE.IcosahedronGeometry(1,0);
  const hedge=new THREE.InstancedMesh(leaves,new THREE.MeshLambertMaterial(),34+pots.length);
  hedge.name='outlook-hedge';
  const m=new THREE.Matrix4();
  for (let i=0;i<34;i++) {
    const e=514+i*.53,s=front(e)-1.16+.13*Math.sin(2*i);
    const r=.96+.14*Math.sin(7*i), h=.5+.34*(deck([e])-ground([e,s]));
    m.makeRotationY(i).scale(new THREE.Vector3(r,h,r)).setPosition(e,ground([e,s])+h*.77,s);
    hedge.setMatrixAt(i,m);
    hedge.setColorAt(i,new THREE.Color([0x406330,0x536d32,0x325734,0x638044][i%4]));
  }
  pots.forEach(([e,s],i)=>{
    m.makeScale(.79,.75,.77).setPosition(e,deck([e])+1.02,s);
    hedge.setMatrixAt(34+i,m);
    hedge.setColorAt(34+i,new THREE.Color(0x637536));
  });
  group.add(hedge);
}
