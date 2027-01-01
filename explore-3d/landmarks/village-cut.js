// CEDD 7NE-C/C147, between Mong Man Wai Building and Village Path.
// Survey metres, east/south/mPD. The benches carry drainage and access
// for maintenance. The gated flight is outside the public walk network.
import { SCALE, surveyToScene } from './survey-building.js';

export const SERVICE_GATE = [[516.04,1697.63],[516.96,1697.63],[516.96,1697.77],[516.04,1697.77]];

// Paved forecourt between the tower and the stair. Rows run from the
// wall to the kerb. Keep the crossfall in both rendering and Ground view.
const apron = [
  [499,1703.9,92.57,1717.65,92.67],
  [502,1703.2,92.31,1714.46,92.32],
  [505,1702.4,92.25,1711.79,92.07],
  [507,1701.8,92.25,1709.75,92.01],
  [510,1700.9,92.25,1706.28,91.92],
  [512,1696.6,92.14,1704.18,91.87],
  [514,1696.6,92.07,1702.48,91.86],
  [516,1697.4,91.97,1701.08,91.86],
  [517,1697.4,91.97,1700.48,91.86],
];
const hurdles = [
  [[503.4,1712.68,92.19],[506.5,1709.7,92.03]],
  [[507.7,1708.23,91.98],[510.1,1705.68,91.93]],
];

export function villageApron(quad,barriers) {
  const paving=[];
  const vertex=(e,s,h)=>{
    const [x,z]=surveyToScene(e,s);
    return [x,(h-12)*SCALE,z];
  };
  let last;
  for (const [e,s,h,t,y] of apron) {
    const a=vertex(e,s,h), b=vertex(e,t,y), c=vertex(e,t,y-.45);
    if (last) {
      quad(paving,last.a,last.b,b,a);
      quad(paving,last.b,last.c,c,b);
    }
    if (!last || e===apron.at(-1)[0]) quad(paving,a,b,c,vertex(e,s,h-.45));
    last={a,b,c};
  }
  for (const [[e,s],[u,v]] of hurdles) {
    barriers.push([[e-.03,s-.03],[u-.03,v-.03],[u+.03,v+.03],[e+.03,s+.03]]);
  }
  return paving;
}

// Breaks and returns visible in the 7-NE-17C and 7-NE-22A textured
// models. Preserve the gaps at the stair head and at the pipe crossing.
const benches = [
  [[508.7,1689.6,98.84],[512,1689.4,98.86],[516.8,1689,98.91]],
  [[518.3,1689,98.88],[521,1689.4,98.91],[523.9,1689.8,97.95]],
  [[507.8,1686,101.1],[513,1685.3,101],[516.8,1685.2,100.86],[519.3,1685.4,100.8]],
  [[520.5,1686.1,100.55],[523,1685.1,100.85],[527.5,1685,99.56],[529,1685.4,98.91],
   [536.4,1684.5,98.22],[539.11,1685.35,98.47],[541.87,1684.12,98.66]],
  [[543,1683.3,98.64],[547.3,1678.9,99],[552,1676.8,99.36],[556,1675.6,99.52],[558.6,1672.6,99.7]],
  [[502.2,1675.2,111.6],[506.2,1675.7,111.4],[509,1675.9,111.45]],
  [[517.8,1678.3,109.1],[520.6,1677.8,109.55],[522.5,1677.2,109.7]],
  [[530,1673,111.14],[533.8,1670.8,111.36],[536.3,1670.1,111.28],[542.1,1667.5,111.2],
   [546.5,1665.2,111.23],[550.2,1662.7,111.15],[555,1659.8,110.55],[557.6,1658.2,109.01],
   [561,1655.9,106.95],[565,1654.4,104.95],[569,1653.2,102.46],[572.9,1651.3,100.55],
   [575,1649.9,99.4],[578.1,1645.8,97.87]],
  [[505.6,1664.7,120.85],[510.5,1664.7,120.9],[514.4,1664.4,120.65],[521.4,1663.6,120.72]],
  [[531.2,1659.9,120.6],[537,1657.4,120.39],[540.5,1655.6,120.14],[544.6,1653.7,120.23]],
];

export function addVillageCut(THREE, root) {
  const boxes=[], pipes=[], leaves=[];
  const steel=0xbac6c4, stone=0x888275, charcoal=0x34302c, blue=0x307186;
  const ground=(e,s) => root.userData.getTerrainY(...surveyToScene(e,s))/SCALE+12;
  const point=([e,s,h]) => {
    const [x,z]=surveyToScene(e,s);
    return new THREE.Vector3(x,(h-12)*SCALE,z);
  };
  const offset=([e,s,h],x,z,y) => [e+x,s+z,h+y];
  const up=(p,h)=>offset(p,0,0,h);
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  // Each beam uses local +Z along the run, +X across it.
  function beam(a,b,w,h,colour,batch=boxes) {
    const start=point(a), end=point(b);
    const frame=new THREE.Matrix4().lookAt(end,start,new THREE.Vector3(0,1,0));
    frame.scale(new THREE.Vector3(w*SCALE,h*SCALE,start.distanceTo(end)));
    batch.push([frame.setPosition(start.lerp(end,.5)),colour]);
  }
  const tube=(a,b,d=.052,col=steel)=>beam(a,b,d,d,col,pipes);
  function guard(a,b,last) {
    for (const y of [.50,1]) tube(up(a,y),up(b,y));
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/2.05);
    for (let i=0; i<n+Number(last); i++) {
      const p=mix(a,b,i/n);
      tube(up(p,-.13),up(p,1.025),.057);
    }
  }
  // Blue pedestrian barriers and the lamp beside the service doors.
  for (const [a,b] of hurdles) {
    for(const h of [.45,1.02]) tube(up(a,h),up(b,h),.052,blue);
    for(let i=0;i<=14;i++) {
      const p=mix(a,b,i/14),post=i%7===0;
      tube(up(p,post?-.14:.45),up(p,1.02),post?.061:.026,blue);
    }
  }
  const lamp=[512.4,1703.25,91.83];
  tube(lamp,up(lamp,6.2),.127,0x666c6d);
  tube(up(lamp,6.12),offset(lamp,.64,.63,6.43),.058,0x666c6d);
  beam(offset(lamp,.57,.56,6.43),offset(lamp,1.08,1.07,6.43),.36,.18,0x595e61);
  beam(offset(lamp,.62,.61,6.32),offset(lamp,1.04,1.03,6.32),.31,.05,0xe4e2cd);
  for (const row of benches) {
    for (let i=1;i<row.length;i++) {
      const a=row[i-1], b=row[i];
      // Break long runs into short lengths. Carry the concrete down into
      // the terrain where the two surveys differ across the bench.
      const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/1.3);
      for (let j=0;j<n;j++) {
        const p=mix(a,b,j/n),q=mix(a,b,(j+1)/n),m=mix(p,q,.5);
        const d=Math.max(.25,m[2]-ground(m[0],m[1])+.32);
        beam(up(p,-d/2),up(q,-d/2),.63,d,stone);
      }
      beam(up(a,.01),up(b,.01),.29,.025,charcoal);
      guard(a,b,i===row.length-1);
    }
  }

  // The first diagonal is a narrow gated stair. The other two lines
  // climbing the cliff are an open gutter and a utility pipe run.
  const flight=[[516.5,1697.7,91.98],[516.05,1695,94.14],[516.6,1690.9,97.84],
    [517.8,1688,99.62],[519.6,1686.1,100.81]];
  for (let i=1;i<flight.length;i++) {
    const a=flight[i-1],b=flight[i],n=Math.round((b[2]-a[2])/.185);
    for (let j=1;j<=n;j++) {
      const p=mix(a,b,(j-1)/n),q=mix(a,b,j/n);
      const h=Math.max(.42,q[2]-ground(p[0],p[1])+.24);
      beam([p[0],p[1],q[2]-h/2],up(q,-h/2),.73,h,stone);
      beam([p[0],p[1],q[2]],q,.73,.018,0x686058);
    }
    guard(offset(a,.34,0,0),offset(b,.34,0,0),i===flight.length-1);
  }
  const foot=flight[0];
  for (const x of [-.395,.395]) tube(offset(foot,x,0,-.48),offset(foot,x,0,1.34),.064);
  for (let i=0;i<12;i++) {
    const x=.063*(i-5.5),h=.1+i*.109;
    beam(offset(foot,-.38,0,h),offset(foot,.38,0,h),.018,i%11===0?.054:.014,steel);
    beam(offset(foot,x,0,.1),offset(foot,x,0,1.3),.012,.012,steel);
  }
  beam(offset(foot,-.26,.026,.77),offset(foot,.26,.026,.77),.045,.34,0x24564b);
  for (const h of [.71,.79,.84]) beam(offset(foot,-.16,.05,h),offset(foot,.16,.05,h),.008,.016,steel);

  const drain=[[522.66,1695.41,91.97],[521.6,1691.2,97.13],[520.93,1689.78,98.91],
    [520.1,1686,100.55],[519.1,1678,109.43],[515,1664.4,120.65]];
  for (let i=1;i<drain.length;i++) {
    const a=drain[i-1],b=drain[i];
    beam(up(a,-.23),up(b,-.23),.75,.56,stone);
    beam(up(a,.09),up(b,.09),.51,.11,charcoal);
    for (const x of [-.33,.33]) beam(offset(a,x,0,.15),offset(b,x,0,.15),.13,.38,stone);
    const n=Math.ceil((b[2]-a[2])/.48);
    for(let j=0;j<n;j++){
      const p=mix(a,b,j/n);
      beam(offset(p,-.27,0,.165),offset(p,.27,0,.165),.11,.105,0x625749);
    }
  }
  // Concrete backing and two blue isolation valves by the second bay.
  const low=[541.9,1688.64,92.19], high=[540.8,1684.58,98.49];
  for (const side of [-1,1]) {
    const p=offset(low,.62*side,-.22*side,0), q=offset(high,.62*side,-.22*side,0);
    beam(up(p,-.24),up(q,-.24),1.27,.92,side<0?0x60534a:0x988f80);
  }
  for (const x of [-.94,.45,.94]) {
    const a=offset(low,x,.52-.32*x,.2), b=offset(high,x,.52-.32*x,.26);
    tube(a,b,.135,0x272729);
    for(const t of [.14,.51,.86]){
      tube(mix(a,b,t),mix(a,b,t+.018),.19,steel);
    }
    if (x>0) {
      const valve=offset(a,0,.35,.09);
      tube(a,valve,.19,blue);
      tube(up(valve,-.31),up(valve,.41),.089,blue);
      tube(up(valve,.41),up(valve,.46),.32,blue);
    }
    const c=offset([536,1672.4,110.81],x,-.32*x,0);
    tube(b,c,.16,0x575e5d);
  }
  // Sparse scrambling plants on the worn ledges. The heavier tree
  // cover comes from the measured canopy in the normal forest batch.
  let seed=147;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const [e,s,rx,rz] of [[512,1692,3.4,2],[514,1694,1.38,1.25],
    [519,1690,1.4,1.25],[527,1691,3,1.6],[525,1687,3.2,1.4],[514,1675,3,1],
    [527,1678,3,1.6],[535,1685,2,1],[533,1667,6,2],[550,1678,5,2],[557,1675,3,3],
    [548,1666,5,2],[562,1664,4,3],[566,1658,3,4],[572,1654,4,2],[575,1645,3,3]]) {
    for(let i=0;i<22;i++){
      const angle=random()*Math.PI*2, t=Math.sqrt(random());
      const x=e+t*rx*Math.sin(angle), z=s+t*rz*Math.cos(angle);
      const r=(.32+random()*.64)*SCALE;
      const frame=new THREE.Matrix4().makeRotationY(angle);
      frame.scale(new THREE.Vector3(r*1.26,r*.78,r));
      leaves.push([frame.setPosition(point([x,z,ground(x,z)+.15])),[0x545b27,0x384624,0x596737,0x444f30][i%4]]);
    }
  }
  // Three local batches for the whole slope. No per-post draw calls.
  function draw(parts,geo,name) {
    const mesh=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({roughness:.89}),parts.length);
    parts.forEach(([frame,colour],i)=>{
      mesh.setMatrixAt(i,frame);
      mesh.setColorAt(i,new THREE.Color(colour));
    });
    mesh.name='village-cut-'+name;
    mesh.receiveShadow=true;
    mesh.computeBoundingSphere();
    root.add(mesh);
  }
  draw(boxes,new THREE.BoxGeometry(1,1,1),'concrete');
  draw(pipes,new THREE.CylinderGeometry(.5,.5,1,8).rotateX(Math.PI/2),'metal');
  draw(leaves,new THREE.IcosahedronGeometry(1,0),'scrub');
}
