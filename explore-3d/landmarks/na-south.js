// Staff Student Centre south stair from New Asia Circle. Horizontal control
// follows LandsD 150001074 and 150001376. Use the 134 mPD road bench from
// 7NE17C at the foot and keep the 139.92 mPD door landing level.
// Width, riser counts and rail dimensions are estimates under the canopy.
import { SCALE, surveyToScene } from './survey-building.js';

// East, south, mPD, number of risers since the preceding point. Keep the
// tightest turn on a level landing, and widen the apron at the entrance.
const stations = [
  [478.78,1626.34,134.07], [478.74,1625.95,134.12], [478.65,1624.96,134.20],
  // Eleven apparent risers to the first horizontal rail in the street panorama.
  [479.71,1623.72,134.92,5], [479.87,1622.72,135.35,3], [479.85,1621.87,135.78,3],
  [479.40,1621.09,135.78], [479.11,1620.74,135.94,1],
  [478.12,1620.08,136.44,3], [477.52,1619.48,136.78,2], [476.73,1618.33,137.45,4],
  [476.73,1617.90,137.45], [476.72,1615.62,138.60,7], [476.71,1614.48,138.60],
  [476.70,1612.07,139.92,8], [476.71,1611.05,139.92], [476.71,1609.03,139.92],
];

const normals = stations.slice(1).map(([x,z],i) => {
  const dx = x - stations[i][0], dz = z - stations[i][1], length = Math.hypot(dx,dz);
  return [dz/length,-dx/length];
});
const edges = stations.map(([x,z,h],i) => {
  const [a,b] = normals[i-1] || normals[0], [c,d] = normals[i] || [a,b];
  const halfWidth = i >= stations.length-2 ? 2.15 : .82;
  const k = halfWidth/(1+a*c+b*d);
  return [1,-1].map(sign => [x+sign*k*(a+c),z+sign*k*(b+d),h]);
});
const guards = [];
for (let i=3; i<edges.length; i++) {
  for (const side of [0,1]) guards.push([edges[i-1][side],edges[i][side]]);
}

export function southStepsBlocked(e,s) {
  if (e<474 || e>482 || s<1609 || s>1626) return false;
  return guards.some(([[x,z],[u,v]]) => {
    const dx = u-x, dz = v-z;
    const t = Math.max(0,Math.min(1,((e-x)*dx+(s-z)*dz)/(dx*dx+dz*dz)));
    return Math.hypot(e-x-t*dx,s-z-t*dz) < .23;
  });
}

export function buildSouthSteps(THREE) {
  const root = new THREE.Group();
  root.name = 'staff-student-centre-south-steps';
  const paving = [], concrete = [], edgesPaint = [], steel = [];
  const lift = ([x,z,h],dy) => [x,z,h+dy];
  const mix = (p,q,t) => p.map((v,i) => v + (q[i]-v)*t);
  function quad(list,a,b,c,d) {
    for (const [e,s,h] of [a,b,c,a,c,d]) {
      const [x,z] = surveyToScene(e,s);
      list.push(x,(h-12)*SCALE,z);
    }
  }
  for (let i=1; i<stations.length; i++) {
    const count = stations[i][3] || 1;
    const section = t => edges[i-1].map((a,j) => mix(a,edges[i][j],t));
    for (let j=0; j<count; j++) {
      const [a,b] = section(j/count), [d,c] = section((j+1)/count);
      if (stations[i][3]) {
        const left = lift(a,d[2]-a[2]), right = lift(b,c[2]-b[2]);
        quad(concrete,a,b,right,left);
        a[2] = b[2] = d[2];
        quad(edgesPaint,lift(a,.004),lift(b,.004),lift(mix(b,c,.12),.004),lift(mix(a,d,.12),.004));
      }
      quad(paving,a,b,c,d);
      for (const [p,q] of [[a,d],[c,b]]) {
        quad(concrete,p,q,lift(q,-1.45),lift(p,-1.45));
      }
    }
  }

  // Two sloped rails and vertical posts follow the same mitres as the
  // collision edges. Only the walking faces enter the floor index.
  for (const [a,b] of guards) {
    const dx = b[0]-a[0], dz = b[1]-a[1], length = Math.hypot(dx,dz);
    const offset = ([x,z,h],r) => [x+dz*r/length,z-dx*r/length,h];
    for (const y of [.58,1.01]) {
      const u = lift(a,y), v = lift(b,y);
      const p = offset(u,.025), q = offset(u,-.025), r = offset(v,-.025), s = offset(v,.025);
      quad(steel,p,q,r,s);
      quad(steel,p,s,lift(s,-.05),lift(p,-.05));
      quad(steel,r,q,lift(q,-.05),lift(r,-.05));
      quad(steel,lift(s,-.05),lift(r,-.05),lift(q,-.05),lift(p,-.05));
      quad(steel,q,p,lift(p,-.05),lift(q,-.05));
      quad(steel,s,r,lift(r,-.05),lift(s,-.05));
    }
    const count = Math.ceil(length/1.4);
    // Adjacent runs share one end post at every turn.
    for (let j=edges[2].includes(a) ? 0 : 1; j<=count; j++) {
      const [x,z,h] = mix(a,b,j/count);
      const post = [[-.03,-.03],[.03,-.03],[.03,.03],[-.03,.03]].map(([u,v]) => [x+u,z+v,h-.04]);
      for (let k=0; k<4; k++) {
        const p = post[k], q = post[(k+1)%4];
        quad(steel,p,lift(p,1.04),lift(q,1.04),q);
      }
    }
  }
  function add(name,list,color) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(list,3));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:.82}));
    mesh.name = name;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }
  add('south-entry-treads',paving,0xcac4bc).userData.walkDeck = 'terrace';
  add('south-entry-retaining-walls',concrete,0xaca69c);
  add('south-entry-nosing',edgesPaint,0xe7dfcd);
  add('south-entry-handrails',steel,0xd9ddd5);
  return root;
}
