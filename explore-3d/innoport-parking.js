import { surveyToScene } from './campus.js';
import { batch } from './harbour-mesh.js';
import { innoPortY, INNOPORT_KERB } from './landmarks/innoport-grade.js';

// Surface the yard as a single apron, including the central double bank
// and the splay in front of InnoPort. The five OSM centrelines still
// supply junctions and clearances. Their independent kerbs would otherwise
// wall off the parking spaces and leave a triangular hole by the last row.
function innoPortApron({asphalt,curb,skirt,walk,white}, terrain) {
  const at=([e,s],[u,v],t)=>[e+(u-e)*t,s+(v-s)*t];
  function point(buf,[e,s],lift=0) {
    const [x,z]=surveyToScene(e,s);
    const y = buf===skirt && lift<0 ? terrain(x,z)-.09 : innoPortY(e,s)+lift;
    return buf.vert(x,y,z,x*.12,z*.12);
  }
  function edge(a,b,entrance=false) {
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    const n=Math.ceil(length/1.3);
    const off=p=>[p[0]-dz*.21/length,p[1]+dx*.21/length];
    for(let j=0;j<n;j++) {
      const p=at(a,b,j/n),q=at(a,b,(j+1)/n);
      // Open the kerb where the paved reception path crosses the row.
      if (entrance && (p[1]+q[1])/2>2445.1 && (p[1]+q[1])/2<2447.4) continue;
      const wall=(buf,h,base)=>buf.quad(point(buf,p,h),point(buf,q,h),point(buf,q,base),point(buf,p,base));
      wall(skirt,0,-1);
      wall(curb,.062,0);
      curb.quad(...[p,off(p),off(q),q].map(v=>point(curb,v,.062)));
    }
  }
  // Sample long edges as well as the grade breaks, so wheel stops and
  // painted lines follow the surface on the turn onto the rising lane.
  function strip(a,b,openWest=false,entrance=false) {
    const n=Math.ceil(Math.max(b[0][1]-a[0][1],b[1][1]-a[1][1])/1.1);
    const m=Math.ceil(Math.max(a[1][0]-a[0][0],b[1][0]-b[0][0])/1.1);
    let last;
    for(let j=0;j<=n;j++) {
      const p=at(a[0],b[0],j/n),q=at(a[1],b[1],j/n);
      const row=Array.from({length:m+1},(_,k)=>point(asphalt,at(p,q,k/m)));
      if(last) for(let k=1;k<=m;k++) asphalt.quad(last[k-1],row[k-1],row[k],last[k]);
      last=row;
    }
    edge(a[1],b[1]);
    if (!openWest) edge(b[0],a[0],entrance);
  }

  // West and east ends of each section. Both aisle mouths reach the
  // uphill drive but the garden between them stays recessed.
  const north=[[513.5,2395.55],[539.4,2391.3]];
  const upper=[[514.3,2400.85],[540.4,2396.58]];
  const centre=[[515.1,2405.88],[543.7,2401.19]];
  const lower=[[516.75,2415.92],[545.1,2411.27]];
  const turn=[[524.9,2421.47],[545.2,2418.14]];
  function aisle(a,b,start,end) {
    strip([start,a[1]],[end,b[1]],true);
    edge(start,a[0]);
    edge(b[0],end);
  }
  edge(...north);
  strip(north,upper);
  aisle(upper,centre,[505.67,2402.26],[506.48,2407.30]);
  strip(centre,lower);
  aisle(lower,turn,[508.22,2417.32],[509.12,2424.06]);

  // The rail-side bays widen the apron only alongside the building.
  const rows=[turn,[[528.9,2431.78],[545.2,2431.78]],[[530,2435.7],[545.2,2435.7]]];
  const wide=[[[530,2435.7],[INNOPORT_KERB,2435.7]],[[534,2450.4],[INNOPORT_KERB,2450.4]],
    [[540.5,2454],[INNOPORT_KERB,2454]],[[542.2,2459.4],[INNOPORT_KERB,2459.4]]];
  for (const run of [rows,wide])
    for (let i=1;i<run.length;i++) strip(run[i-1],run[i],false,run[i-1]===wide[0]);
  edge(rows.at(-1)[1],wide[0][1]);
  const neck=[wide.at(-1)[0],[547.7,2459.4]];
  const end=[[543.15,2465],[548.15,2465]];
  edge(wide.at(-1)[1],neck[1]);
  strip(neck,end);
  edge(end[1],end[0]);

  // Bridge the verge between the Project E gate and the lane. The
  // crossover ends at the closed hoarding, away from the meeting point.
  walk.quad(point(walk,[499.53,2401.26],.05), point(walk,[500.4,2407.4],.05),
    point(walk,[503.06,2407.03],.005), point(walk,[502.07,2400.9],.005));

  // The site photo shows a white direction arrow along the lane.
  const arrow=(u,v)=>point(white,[502.9+.986*u+.165*v,2395.8-.165*u+.986*v],.017);
  white.quad(arrow(-.14,-1.8),arrow(-.14,.2),arrow(.14,.2),arrow(.14,-1.8));
  white.tri(arrow(-.68,.2),arrow(0,1.56),arrow(.68,.2));
}

// The orthophoto shows a double bank between the two aisles and a turn
// towards the railway. CUHK campus photo 77 shows perpendicular parking
// below InnoPort. Bay spacing, occupancy and the planting are estimates.
export function addInnoPortParking(THREE, group, buffers, terrain) {
  innoPortApron(buffers,terrain);
  const {columns,white} = buffers;
  const mesh = batch(group, 'innoport-parking-detail');
  const paint = [0, 0xb3bbc1, 0x344352, 0xe7e8e3, 0x42494e, 0x883b36, 0xa89f91];

  // u runs along the row, v across it. Sample the same finished grade
  // as the tarmac before the station layers are lowered together.
  function row([e,s], [a,b], aisle, back, cars) {
    const length = Math.hypot(a-e,b-s), pitch = length/cars.length;
    const dx = (a-e)/length, dz = (b-s)/length;
    const survey = (u,v) => [e+u*dx-v*dz, s+u*dz+v*dx];
    function point(u,v,h) {
      const site = survey(u,v), [x,z] = surveyToScene(...site);
      return new THREE.Vector3(x, innoPortY(...site) + h*.55, z);
    }
    function rectangle(u,v,w,d) {
      return [[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]];
    }
    // Use the campus paint batch and its depth bias. A plain coloured
    // quad disappears into the asphalt at shallow camera angles.
    function stripe(ring) {
      white.quad(...ring.reverse().map(([u,v])=>{
        const p = point(u,v,.032);
        return white.vert(p.x,p.y,p.z,u,v);
      }));
    }
    function slab(ring,low,high,color) {
      const top = ring.map(([u,v]) => point(u,v,high));
      mesh.quad(...top,color);
      ring.forEach(([u,v],i) => {
        const j = (i+1)%4;
        mesh.quad(point(u,v,low),point(...ring[j],low),top[j],top[i],color);
      });
    }
    const direction = Math.sign(back-aisle), depth = Math.abs(back-aisle);
    const middle = (aisle+back)/2;
    // A zero leaves a bay empty, a leading -1 reserves a planted end.
    const first = cars[0] === -1 ? 1 : 0;
    for (let i=first; i<=cars.length; i++) {
      const u = pitch*i;
      stripe(rectangle(u,middle,.11,depth));
      if (i === cars.length) break;
      // Reception footway in place of a parking bay. Leave it free
      // of the back stripe and wheel stop, including at ground level.
      if (cars[i] === -2) continue;
      const centre = u+pitch/2;
      // Only paint the shared centre stripe once.
      if (!back || back>aisle) stripe(rectangle(centre,back,pitch,.11));
      slab(rectangle(centre,back-.75*direction,1.55,.16),0,.13,0xbdb7a5);
      if (!cars[i]) continue;
      const v = middle + direction*(i%3-1)*.085;
      const mpv = cars[i] === 3 || cars[i] === 4;
      const p = (x,z,h) => point(centre+x,v+direction*z,h);
      const half = mpv ? 2.21 : 2.12;
      columns.push({r: rectangle(centre,v,1.8,2*half).map(c => survey(...c))});
      car(p,half,mpv,paint[cars[i]]);
    }
    if (first) {
      const u = pitch/2, bed = rectangle(u,middle,pitch-.28,depth-.16);
      columns.push({r: bed.map(c => survey(...c))});
      slab(bed,0,.18,0xc6bfb0);
      slab(rectangle(u,middle,pitch-.56,depth-.44),.18,.27,0x466337);
      slab(rectangle(u,middle,.24,.24),.27,2.96,0x674733);
      const height = direction>0 ? 1 : .86;
      const crown = (i,r,h) => {
        const t = i*Math.PI/4;
        return point(u+r*Math.cos(t),middle+r*Math.sin(t),h*height);
      };
      for (let i=0;i<8;i++) {
        const left = crown(i,1.86,3.81), right = crown(i+1,1.86,3.81);
        mesh.quad(crown(i,.72,2.5),crown(i+1,.72,2.5),right,left,0x2e5732);
        mesh.quad(left,right,crown(i+1,.72,5.22),crown(i,.72,5.22),0x4d7738);
        if (i%2 === 0) {
          for (const h of [2.5,5.22]) {
            mesh.quad(crown(i,.72,h),crown(i+1,.72,h),crown(i+2,.72,h),
              crown(0,0,h+.16),h>3 ? 0x61863c : 0x254829);
          }
        }
      }
    }
  }

  // One coloured mesh for the whole yard, including wheels and glazing.
  // The parked cars face the wheel stops, leaving the aisle unobstructed.
  function car(p,half,mpv,body) {
    const roof = mpv ? 1.76 : 1.46, rear = mpv ? -1.93 : -1.48;
    const glass = 0x263945, trim = 0x181d22;
    function top(w,a,b,h,color) {
      mesh.quad(p(-w,a,h),p(w,a,h),p(w,b,h),p(-w,b,h),color);
    }
    top(.88,-half,half,.045,0x171c21);
    top(.9,-half,half,.85,body);
    top(.73,rear+.38,.64,roof,body);
    for (const side of [-1,1]) {
      const x = side*.9, r = side*.73;
      mesh.quad(p(x,-half,.19),p(x,half,.19),p(x,half,.85),p(x,-half,.85),body);
      mesh.quad(p(x,rear,.85),p(x,-.27,.85),p(r,-.27,roof),p(r,rear+.38,roof),glass);
      mesh.quad(p(x,-.27,.85),p(x,-.17,.85),p(r,-.17,roof),p(r,-.27,roof),body);
      mesh.quad(p(x,-.17,.85),p(x,1.29,.85),p(r,.64,roof),p(r,-.17,roof),glass);
      const z = side*half;
      mesh.quad(p(-.9,z,.19),p(.9,z,.19),p(.9,z,.85),p(-.9,z,.85),body);
      for (const sign of [-1,1]) {
        const z1 = z+side*.015;
        const lamp = (w,h) => p(w*sign,z1,h);
        mesh.quad(lamp(.48,.56),lamp(.84,.56),lamp(.84,.76),lamp(.48,.76),side>0 ? 0xf5f4db : 0xc63935);
        // Octagonal tyre faces and a small alloy hub on both flanks.
        const wheel = (v,h,offset=.022) => p(x+side*offset,sign*1.32+v,.32+h);
        for (const [a,b,y,t] of [[.13,.32,-.32,-.13],[.32,.32,-.13,.13],[.32,.13,.13,.32]]) {
          mesh.quad(wheel(-a,y),wheel(a,y),wheel(b,t),wheel(-b,t),trim);
        }
        for (const edge of [-1,1]) {
          const a = edge*.13, b = edge*.32;
          mesh.quad(wheel(a,-.32),wheel(b,-.13),wheel(b,-.13,-.2),wheel(a,-.32,-.2),trim);
        }
        mesh.quad(wheel(-.14,-.14,.036),wheel(.14,-.14,.036),wheel(.14,.14,.036),wheel(-.14,.14,.036),0x999fa2);
      }
      const plate = (w,h) => p(w,z+side*.016,h);
      mesh.quad(plate(-.25,.36),plate(.25,.36),plate(.25,.5),plate(-.25,.5),side>0 ? 0xeeeeea : 0xe2b443);
    }
    mesh.quad(p(-.9,1.29,.85),p(.9,1.29,.85),p(.73,.64,roof),p(-.73,.64,roof),glass);
    mesh.quad(p(-.9,rear,.85),p(.9,rear,.85),p(.73,rear+.38,roof),p(-.73,rear+.38,roof),glass);
  }

  row([514,2395.8],[539,2391.7],5,0,[0,0,1,4,3,0,2,1,3,0]);
  row([516,2405.9],[537,2402.45],0,4.85,[-1,2,0,0,3,1,3,4]);
  row([516,2405.9],[537,2402.45],9.7,4.85,[-1,0,4,1,0,3,5,0]);
  row([545.4,2459],[545.4,2436],0,5,[0,1,3,0,4,0,2,1,0]);
  row([534.5,2431],[539.35,2448.4],0,5,[4,1,0,2,3,-2,6]);
  mesh.finish();
}
