// Sloped lookout behind Station Piazza. Survey metres in plan, heights
// in mPD. See data/university-station.md for the mesh and DSM controls.
import { batch } from '../harbour-mesh.js';
import { SCALE, surveyToScene } from './survey-building.js';
import { PLAZA_DROP } from './station-datum.js';

const at = ([x,z],[u,v],t) => [x+(u-x)*t,z+(v-z)*t];
const front = e => 2388.95-.047*(e-506);
const rear = e => 2394.91-.164*(e-513.5); // setback from the north parking kerb
const levels = [[506,5.90],[511,6.30],[519,7],[527,7.50],[531,7.80],[543,7.87]];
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
  const limestone=0xc7beb0, steel=0x384848;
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
      [0x72676a,0x796f70,0x786b69,0x716869,0x756866]);
    strip([a,front(a)],[a+.12,front(a+.12)],[a+.12,rear(a+.12)],[a,rear(a)],
      p=>deck(p)+.01,0xa7978b,trim);
  }
  paving.finish();
  group.children.at(-1).userData.walkDeck='path';

  // All walls and pickets have real vertical edges for Ground view.
  // The western mouth stays open to the piazza and the uphill lane.
  function band(a,b,width,low,high,tint) {
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const u=(b[1]-a[1])*width/(2*len),v=(a[0]-b[0])*width/(2*len);
    const side=(p,k)=>[p[0]+k*u,p[1]+k*v,deck(p)];
    const ring=[side(a,1),side(b,1),side(b,-1),side(a,-1)];
    trim.sides(ring,low,high,tint);
    trim.face(ring,high,tint);
    trim.face(ring,low,tint);
  }
  function edge(a,b,screen=false) {
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/1.55);
    for (let i=0;i<n;i++) {
      const p=at(a,b,i/n), q=at(a,b,(i+1)/n);
      if (!screen) {
        trim.panel(square(p,deck(p)),square(q,deck(q)),-3,0,0xa49a8b);
        band(p,q,.25,-.18,.13,limestone);
        band(p,q,.065,1.055,1.12,steel);
        band(p,q,.045,.24,.283,steel);
        for (let j=0;j<6;j++) {
          const c=at(p,q,j/6), w=j===0 ? .082 : .045;
          band([c[0]-w/2,c[1]],[c[0]+w/2,c[1]],w,0,1.09,steel);
        }
      } else {
        band(p,q,.23,-.04,2.92,0xd6cfc0);
        band(p,q,.27,2.92,2.99,0xede5d4);
      }
    }
  }
  for (const side of [front,rear]) for (let i=1;i<levels.length;i++) {
    const a=levels[i-1][0], b=levels[i][0];
    edge([a,side(a)],[b,side(b)]);
  }
  edge([543,front(543)],[543,rear(543)]);
  // Folded white screens visible against the parking side of LandsD
  // tile +264 +203. Preserve a clear strip past both inner points.
  const folds=[[518.5,1.68],[520.3,.23],[523.1,1.87],[524.6,.23],
    [525.7,1.8],[526.1,.23],[529.4,1.83],[530.7,.23]].map(([e,d])=>[e,rear(e)-d]);
  for (let i=1;i<folds.length;i++) edge(folds[i-1],folds[i],true);
  // Recessed panels and piers beneath the high end facing the parked cars.
  for (let i=0;i<7;i++) {
    const a=531+1.65*i, b=a+1.42;
    band([a,rear(a)+.04],[b,rear(b)+.04],.06,-2.55,-.34,0x53605d);
    for (let j=0;j<5;j++) band([a,rear(a)+.08],[b,rear(b)+.08],.048,-.74+j*.08,-.702+j*.08,0x87918b);
  }
  trim.finish();

  // Shrubs at the foot of the north wall, clear of the station path.
  const leaves=new THREE.IcosahedronGeometry(1,0);
  const hedge=new THREE.InstancedMesh(leaves,new THREE.MeshLambertMaterial(),34);
  hedge.name='outlook-hedge';
  const m=new THREE.Matrix4();
  for (let i=0;i<hedge.count;i++) {
    const e=514+i*.53,s=front(e)-1.16+.13*Math.sin(2*i);
    const r=.96+.14*Math.sin(7*i), h=.5+.34*(deck([e])-ground([e,s]));
    m.makeRotationY(i).scale(new THREE.Vector3(r,h,r)).setPosition(e,ground([e,s])+h*.77,s);
    hedge.setMatrixAt(i,m);
    hedge.setColorAt(i,new THREE.Color([0x406330,0x536d32,0x325734,0x638044][i%4]));
  }
  group.add(hedge);
}
