// CEDD 7NE-C/C147, between Mong Man Wai Building and Village Path.
// Survey metres, east/south/mPD. The benches carry drainage and access
// for maintenance. The gated flight is outside the public walk network.
import { SCALE, surveyToScene } from './survey-building.js';
import { addVillageRock, cutFeet } from './village-rock.js';

// Posts on the right going up. The last value is the fitted number of
// rises since the previous post. The two lower posts span eight pitches.
// The upper post feet are obscured. See data/cuhk-slopes.md.
export const CUT_STAIR = [
  [516.82,1697.55,92.19,0],
  [516.27,1695.98,93.82,8],
  [516.46,1694.25,95.49,8],
  [516.78,1692.48,97.11,8],
  [517.04,1690.83,98.33,6],
  [517.48,1689.54,99.13,4],
  [517.69,1689.08,99.13,0],
  [518.14,1688.10,100.24,5],
  [518.69,1687.26,100.84,3],
  [519.31,1686.46,100.84,0],
];
const gateLeft=[516.20,1697.82,92.19];
export const SERVICE_GATE = [[516.15,1697.78],[516.84,1697.48],[516.88,1697.61],[516.19,1697.90]];
const planter=[[513.71,1699.43],[515.54,1698.97],[515.31,1698.21],[513.49,1698.67]];
const planterReturn=[[515.25,1698.32],[516.23,1697.88],[515.93,1697.06],[515.01,1697.47]];
const sump=[[522.21,1695.34],[523.08,1695.06],[523.33,1695.81],[522.46,1696.10]];
const valveBox=[[540.40,1688.70],[543.28,1687.59],[543.80,1688.93],[540.92,1690.04]];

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
  barriers.push(planter,planterReturn,sump,valveBox,...cutFeet,
    [[515.2,1697.15],[516.08,1697.8],[516.87,1697.59],[517.1,1694.7],[514.98,1695]]);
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
  [[518.3,1689,98.88],[520.46,1689.4,98.91]],
  [[507.8,1687.6,101.1],[509.92,1687.41,100.85],[511.76,1687.05,100.88],
   [513.55,1686.52,101.01],[515.43,1686.49,100.93],[517.48,1686.95,100.65]],
  [[520.5,1686.1,100.55],[523,1685.1,100.85],[527.5,1685,99.56],[529,1685.4,98.91],
   [536.4,1684.5,98.22],[539.15,1685.25,98.69],[541.99,1683.96,98.88]],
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
  function guard(a,b,last,n=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/1.88))) {
    for (const y of [.51,.95]) tube(up(a,y),up(b,y));
    for (let i=0; i<n+Number(last); i++) {
      const p=mix(a,b,i/n);
      tube(up(p,-.13),up(p,.978),.06);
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
  const right=CUT_STAIR.map(p=>p.slice(0,3));
  const left=right.map((p,i)=>{
    if (!i) return gateLeft;
    const a=right[i-1], b=right[i+1]||p;
    const dx=b[0]-a[0], ds=b[1]-a[1], k=.66/Math.hypot(dx,ds);
    return offset(p,ds*k,-dx*k,0);
  });
  // Share the end of each tread with the next one even as the stair
  // turns. Keep the tread noses level, with a rest on each ledge.
  const concrete=0x6a6055;
  const steps=[];
  function face(...points) {
    for (const i of [0,1,2,0,2,3]) steps.push(...point(points[i]).toArray());
  }
  for (let i=1;i<right.length;i++) {
    const n=CUT_STAIR[i][3]||1;
    for (let j=0;j<n;j++) {
      const a=mix(left[i-1],left[i],j/n), b=mix(right[i-1],right[i],j/n);
      const c=mix(right[i-1],right[i],(j+1)/n), d=mix(left[i-1],left[i],(j+1)/n);
      const rise=c[2]-b[2];
      const l=up(a,rise),r=up(b,rise);
      face(l,r,c,d);
      if (rise>.001) face(a,b,r,l);
      beam(up(l,.004),up(r,.004),.045,.012,0x91887b);
      const base=p=>[p[0],p[1],Math.min(p[2]-.28,ground(p[0],p[1])-.12)];
      face(l,d,base(d),base(a));
      face(c,r,base(b),base(c));
    }
    guard(right[i-1],right[i],i===right.length-1,1);
  }
  const treadGeo=new THREE.BufferGeometry();
  treadGeo.setAttribute('position',new THREE.Float32BufferAttribute(steps,3));
  treadGeo.computeVertexNormals();
  const flight=new THREE.Mesh(treadGeo,new THREE.MeshStandardMaterial({
    color:concrete,side:THREE.DoubleSide,roughness:.92,
  }));
  flight.name='village-cut-stair';
  flight.receiveShadow=true;
  root.add(flight);

  // The gate clears a raised sill. A fine wire panel and a crossbar
  // fill each half. The sign sits just above the centre bar.
  const gate=(t,y=0)=>up(mix(gateLeft,right[0],t),y);
  beam(gate(-.06,-.37),gate(1.06,-.37),.55,.74,concrete);
  for (const x of [0,1]) tube(gate(x,-.08),gate(x,1.16),.066);
  for (const x of [.1,.9]) tube(gate(x,.03),gate(x,1.11),.048);
  for (const h of [.03,.56,1.10]) tube(gate(.08,h),gate(.92,h),.051);
  for (let i=1;i<11;i++) {
    const x=.1+.08*i;
    tube(gate(x,.03),gate(x,1.1),.008,0x82908c);
    for (const h of [.03,.56]) tube(gate(.1,h+i*.049),gate(.9,h+i*.049),.008,0x82908c);
  }
  beam(gate(.29,.76),gate(.71,.76),.036,.24,0x1e5348);
  for (const h of [.73,.79,.83]) beam(offset(gate(.35,h),.01,.02,0),offset(gate(.65,h),.01,.02,0),.008,.009,steel);

  // Grey block planter, higher return beside the gate and drain grate.
  for (const [ring,top,n] of [[planter,92.56,4],[planterReturn,92.96,6]]) {
    const at=i=>[...ring[i%4],top];
    beam(mix(at(0),at(3),.5),mix(at(1),at(2),.5),.71,.05,0x57473a);
    for (let i=0;i<4;i++) {
      const a=at(i),b=at(i+1);
      const count=Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/.39));
      for (let k=0;k<n;k++) {
        for (let j=0;j<count+k%2;j++) {
          const u=Math.max(0,(j-k%2*.5)/count),v=Math.min(1,(j+1-k%2*.5)/count);
          const h=-.085-k*.17;
          beam(up(mix(a,b,u+.005),h),up(mix(a,b,v-.005),h),.13,.165,
            [0x82786c,0x908577,0x786f65][(k+i+j)%3]);
        }
      }
    }
  }
  for (let i=0;i<2;i++) {
    const a=[515.33-i*.12,1698.63-i*.28,91.947], b=offset(a,1.16,-.41,0);
    beam(a,b,.27,.032,charcoal);
    for(let j=0;j<=23;j++) {
      const p=up(mix(a,b,j/23),.02);
      beam(offset(p,-.045,-.12,0),offset(p,.045,.12,0),.019,.022,0x787671);
    }
  }
  for (let j=0;j<19;j++) {
    const small=j<=4;
    const p=small ? [515+.16*Math.cos(j),1698.73,92.51]
      : [515.43+.18*Math.sin(17*j),1697.79+.17*Math.cos(17*j),92.91];
    const q=small ? offset(p,.25*Math.sin(j),.26*Math.cos(j),.74+.09*j)
      : offset(p,Math.sin(j)*.62,Math.cos(j)*.54,2.1+1.34*Math.cos(13*j));
    tube(p,q,.028,0x77653a);
    for(const t of [.72,1]) {
      const frame=new THREE.Matrix4().makeRotationZ(Math.sin(j)*.7);
      frame.scale(new THREE.Vector3(.21,.39,.18).multiplyScalar(SCALE));
      leaves.push([frame.setPosition(point(mix(p,q,t))),[0x637334,0x58652c,0x3d5626][j%3]]);
    }
  }

  // Cascade open to the sky. Its square catchpit stands above the
  // kerb beside the first bay, clear of the lower stair.
  const drain=[[522.69,1695.23,93.05],[521.65,1691.74,97.6],[520.93,1689.78,99.42],
    [520.1,1686,100.71],[519.1,1678,109.43],[515,1664.4,120.65]];
  for (let i=1;i<drain.length;i++) {
    const a=drain[i-1],b=drain[i];
    beam(up(a,-.23),up(b,-.23),.75,.56,concrete);
    beam(up(a,.09),up(b,.09),.51,.11,0x302a25);
    for (const x of [-.33,.33]) beam(offset(a,x,0,.15),offset(b,x,0,.15),.13,.38,0x77695e);
    const n=Math.ceil((b[2]-a[2])/.42);
    for(let j=0;j<n;j++){
      const p=mix(a,b,j/n);
      beam(offset(p,-.27,0,.165),offset(p,.27,0,.165),.11,.105,0x625749);
    }
  }
  for (let i=0;i<4;i++) {
    const a=sump[i], b=sump[(i+1)%4];
    beam([...a,92.38],[...b,92.38],.135,1.48,0x53493e);
    beam([...a,93.12],[...b,93.12],.145,.07,concrete);
  }
  beam([522.36,1695.75,92.86],[523.21,1695.47,92.86],.79,.07,0x25201c);

  // July 2023 views at 1° and 311° resolve one black downpipe and
  // a bank of five blue valve wheels, three below and two above.
  const black=0x262527, wheel=0x287091;
  const pipe=(a,b,d=.14)=>tube(a,b,d,black);
  const low=[540.98,1688.92,92.72], high=[540.54,1687.14,97.68];
  for (let j=0;j<3;j++) {
    const x=.38+.9*j;
    beam(offset(low,x,-.48-.32*x,-.37),offset(high,x,-.46-.45*x,-.24),
      1.03,.96,[0x514339,0x928678,0x817567][j]);
  }
  beam([540.77,1688.4,92.16],[543.5,1687.48,92.16],1.04,1.06,concrete);
  const feed=offset(high,1.26,-.73,.17);
  pipe(low,high);
  pipe(high,feed);
  pipe(feed,[540.3,1685.18,98.99]);
  for(const t of [.17,.43,.72,.96]){
    tube(mix(low,high,t),mix(low,high,t+.018),.182,t===.17?0xbf892f:0x545350);
  }
  const line=[[540.3,1685.18,98.99],[539.24,1681.55,99.65],
      [537.15,1676.3,106.4],[535.92,1673.05,110.37]];
  const foot=offset(line[0],-.46,.15,0);
  pipe(foot,offset(line[0],.46,-.15,0));
  for (const x of [-.46,0,.46]) {
    for(let i=1;i<line.length;i++) {
      const a=offset(line[i-1],x,-.32*x,0), b=offset(line[i],x,-.32*x,0);
      tube(a,b,.16,x===0?black:0x6c6d64);
    }
  }
  const valves=[[541.54,1688.83,93.08],[542.48,1688.57,93.09],[542.99,1688.44,93.11],
    [542.48,1688.57,93.74],[542.96,1688.43,93.75]];
  const end=[543.51,1688.3,92.7];
  pipe(low,end,.20);
  pipe(end,up(end,-.56),.20);
  for(const x of [542.19,543.25]) {
    const a=[x,1688.67-(x-542.19)*.28,92.7];
    pipe(a,up(a,.67),.18);
  }
  pipe([542.19,1688.67,93.37],[543.25,1688.37,93.37],.18);
  for (const v of valves) {
    const ring=t=>offset(v,.138*Math.sin(t),.138*Math.cos(t),0);
    tube(up(v,-.44),up(v,-.17),.205,0x264854);
    tube(up(v,-.17),v,.055,wheel);
    for(let j=0;j<12;j++) {
      const a=j*Math.PI/6;
      tube(ring(a),ring(a+Math.PI/6),.029,wheel);
      if (j%4===0) tube(v,ring(a),.022,wheel);
    }
  }
  beam([540.7,1689.23,92.09],[543.54,1688.28,92.09],1.42,.46,concrete);
  beam([541.61,1689.51,92.34],[543.53,1688.87,92.34],.84,.06,0x46413a);
  // Lamppost between the crag and the rear of the bay.
  const post=[532.3,1691.34,91.84];
  tube(post,up(post,.95),.175,0x5d6062);
  tube(post,up(post,7.35),.096,0x737472);
  tube(up(post,7.28),offset(post,.26,.74,7.63),.055,0x737472);
  beam(offset(post,.22,.68,7.6),offset(post,.46,1.38,7.6),.36,.168,0x535965);
  beam(offset(post,.26,.75,7.5),offset(post,.42,1.32,7.5),.32,.05,0xe4e2cd);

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
  addVillageRock(THREE,root,point,ground,tube,leaves);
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
