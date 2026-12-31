// Leung Hung Kee Building and clock court. Survey east/south, heights in
// mPD. See data/new-asia-terrain.md for the two levels at the crossing.
import { SCALE, surveyToScene } from './survey-building.js';

// All dimensions refer to the top of the walking surface. Each flight
// shares its profile with its rails, side walls and collision bounds.
// Entries are axis, left and right extents, start and end, levels, and count.
const steps = [
  ['s',488.35,490.75,1529.46,1530.6,139.75,140.45,4],
  ['s',487.92,498.92,1545.4,1547.8,140.50,141.72,8],
  ['s',489.35,496.50,1555.1,1558.66,141.75,143.45,12],
  ['e',1551.88,1554.88,468.5,470,143.50,142.90,4],
  ['e',1551.88,1554.88,478.5,480,142.90,142.17,5],
  ['e',1551.88,1554.88,487.25,488.50,142.10,141.72,3],
  ['e',1537.35,1544.55,526.92,528.48,140.46,139.86,4],
];

// West return alongside the entrance, and long ramp along the lawn.
const ramps = [
  ['s',485.70,487.50,1532.8,1540,140.45,141.20],
  ['s',485.70,487.50,1540,1551.5,141.20,142.10],
  ['s',484.10,486.00,1554.88,1561.5,142.10,142.91],
  ['e',1561.5,1563.90,486,490.8,142.91,143.45],
];

const guards = [];
function sides(run, style, which = [1,2]) {
  const [axis,,,a,b,h,k] = run;
  for (const side of which) guards.push([axis,run[side],a,b,h,k,style,side===1 ? 1 : -1]);
}
sides(steps[1],'rail');
sides(steps[2],'wall');
sides(steps[3],'rail');
sides(steps[4],'rail');
sides(steps[6],'rail');
for (const ramp of ramps) sides(ramp,'rail');
sides(['e',1551.88,1554.88,470,478.5,142.9,142.9],'bridge');
sides(['e',1551.88,1554.88,480,484.1,142.17,142.1],'rail');
sides(['s',489.35,496.5,1558.66,1561.5,143.45,143.45],'wall');
sides(['s',484.10,486,1561.5,1563.9,142.91,142.91],'rail',[1]);

// A wall on the upper path must never obstruct the lower path.
export function centreBlocked(e,s,feet) {
  if (e<468 || e>529 || s<1532 || s>1565) return false;
  const level = feet/SCALE+12;
  if (level<141.5 && s>1551.7 && s<1555 && e>473 && e<479) {
    return e<475.23 || e>476.77;
  }
  return guards.some(([axis,v,a,b,h,k]) => {
    const u = axis==='s' ? s : e;
    return u>=a-.1 && u<=b+.1 && Math.abs((axis==='s' ? e : s)-v)<.25
      && Math.abs(level-(h+(k-h)*(u-a)/(b-a)))<1.25;
  });
}

export function buildCentreWalks(THREE) {
  const root = new THREE.Group();
  root.name = 'new-asia-staff-centre-approaches';
  const plaza=[], paving=[], bridge=[], treads=[], sides=[], stone=[], metal=[], trim=[], line=[], ochre=[];
  function face(batch,a,b,c,d) {
    for (const [e,s,h] of [a,b,c,a,c,d]) {
      const [x,z] = surveyToScene(e,s);
      batch.push(x,(h-12)*SCALE,z);
    }
  }
  // Axis-aligned, with an optional longitudinal grade. Only the top
  // face of a walk goes to the collision index, never the rail caps.
  function slab(batch,axis,l,r,a,b,h,k=h,depth=.45,edge=batch) {
    const near = axis==='e' ? l : r, far = axis==='e' ? r : l;
    const point = (u,v,y) => axis==='e' ? [u,v,y] : [v,u,y];
    const top = [point(a,near,h),point(a,far,h),point(b,far,k),point(b,near,k)];
    face(batch,...top);
    if (!depth) return;
    const bottom=top.map(([e,s,y]) => [e,s,y-depth]);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      face(edge,top[j],top[i],bottom[i],bottom[j]);
    }
    face(edge,...bottom.reverse());
  }
  const path = (axis,l,r,a,b,h,k=h,d=.45) => slab(paving,axis,l,r,a,b,h,k,d,sides);

  // 150001146. The western flight drops onto a short flat bridge.
  // The open soffit is 0.32 m below its walking face.
  path('e',1551.88,1554.88,409.9,468.5,143.63,143.5,1);
  path('e',1551.88,1554.88,470,474.98,142.9,142.9,3.8);
  slab(bridge,'e',1551.88,1554.88,474.98,477.02,142.9,142.9,.32,sides);
  path('e',1551.88,1554.88,477.02,478.5,142.9,142.9,3.8);
  path('e',1551.88,1554.88,480,484.1,142.17,142.1,2);
  path('e',1551.88,1554.88,484.1,487.25,142.1,142.1,1.2);

  // 150001026 / 150000966. The lower entrance passes under the bridge
  // in a narrow cut through a bank. Its ends flare into the lawn.
  for (const [a,b,h,k] of [
    [1529.85,1537,140.10,140.35],[1537,1546,140.35,140.05],
    [1546,1551.5,140.05,139.82],[1551.5,1555.5,139.82,139.90],
    [1555.5,1562.55,139.90,140.15],
  ]) path('s',475.05,476.95,a,b,h,k,.55);
  path('s',473.23,476.95,1562.55,1566.28,140.15);
  path('s',473.23,475.35,1566.28,1566.96,140.15);
  for (const e of [474.98,477.02]) {
    for (const [a,b,h,k] of [[1546,1551.88,140.32,142.89],[1554.88,1562.55,142.89,140.28]]) {
      slab(sides,'s',e-.09,e+.09,a,b,h,k,3.55);
      slab(stone,'s',e-.12,e+.12,a,b,h+.06,k+.06,.085);
    }
  }

  // The exposed centre of the square is almost level. Match the small
  // crossfall and stop at the tree beds on the parking side.
  path('s',488.35,490.75,1529.35,1529.46,139.75);
  path('s',485.70,490.75,1530.6,1532.8,140.45);
  path('s',487.92,490.75,1532.8,1534.25,140.45,140.5);
  slab(plaza,'e',1534.25,1545.4,487.92,526.92,140.50,140.46,.55,sides);
  const courtHeight = e => 140.50-.04*(e-487.92)/39+.006;
  for (let i=1;i<13;i++) {
    const x=487.92+i*3;
    slab(line,'e',1534.25,1545.4,x,x+.028,courtHeight(x),courtHeight(x),0);
  }
  for (const z of [1537.04,1539.82,1542.61]) {
    slab(line,'e',z,z+.028,487.92,526.92,courtHeight(487.92),courtHeight(526.92),0);
  }
  path('e',1537.35,1544.55,528.48,531.72,139.86,140.012);
  path('s',487.92,498.92,1547.8,1551.88,141.72,141.72,.85);
  path('s',488.5,498.92,1551.88,1555.1,141.72,141.75,.85);
  path('s',489.35,496.5,1558.66,1561.5,143.45,143.45,.38);
  path('s',490.8,496.5,1561.5,1563.92,143.45,143.45,.38);
  path('s',485.70,487.5,1551.5,1551.88,142.1);
  path('s',484.1,486,1561.5,1563.90,142.91);
  for (const run of ramps) path(...run);
  for (const [axis,l,r,a,b,h,k,count] of steps) {
    const pitch=(b-a)/count, rise=(k-h)/count;
    for (let i=0;i<count;i++) {
      const u=a+pitch*i, y=h+rise*(rise>0 ? i+1 : i);
      slab(treads,axis,l,r,u,u+pitch,y,y,.50,sides);
      const lip=rise>0 ? u : u+pitch-.046;
      slab(trim,axis,l,r,lip,lip+.046,y+.005,y+.005,0);
    }
  }
  // Side cheeks and continuous slim handrails follow the pitch line.
  for (const [axis,v,a,b,h,k,style,dir] of guards) {
    const wall = style==='wall', guard = style==='bridge';
    if (wall || guard) {
      const top=wall ? .93 : .52;
      slab(stone,axis,v-.10,v+.10,a,b,h+top,k+top,top+.36);
    }
    const centre=v+(wall ? dir*.17 : 0), height=guard ? 1.05 : .91;
    slab(metal,axis,centre-.025,centre+.025,a,b,h+height,k+height,.05);
    const count=Math.ceil((b-a)/1.45);
    for(let i=0;i<=count;i++) {
      const u=a+(b-a)*i/count, y=h+(k-h)*i/count;
      slab(metal,axis,centre-.027,centre+.027,u-.027,u+.027,y+height,y+height,guard ? .55 : height+.13);
    }
  }
  // Tactile pads at both ends of the parking stair and the lower path.
  for(const [x,z,y] of [[489.55,1528.7,139.77],[489.55,1531.15,140.45],[476,1536.6,140.34]]) {
    slab(ochre,'s',x-.72,x+.72,z-.24,z+.24,y+.016,y+.016,.028);
  }

  for (const [name,positions,color,kind] of [
    ['square',plaza,0xbeb4a7,'terrace'], ['stone',paving,0xb8b1a8,'terrace'],
    ['span',bridge,0xb8b1a8,'bridge'], ['treads',treads,0x918880,'steps'],
    ['cheeks',stone,0xe9e4d9], ['edges',sides,0x817770], ['rails',metal,0x9ca6a5],
    ['joints',line,0x918980], ['nosing',trim,0xece7df], ['tactile',ochre,0xedc761],
  ]) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.87}));
    mesh.name='new-asia-centre-'+name;
    mesh.receiveShadow=true;
    if (kind) mesh.userData.walkDeck=kind;
    root.add(mesh);
  }
  return root;
}
