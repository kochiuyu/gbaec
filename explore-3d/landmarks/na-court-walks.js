// The library, Humanities and Cheng Ming wrap a lawn with a walk along
// each side. LandsD pedestrian routes 150001080, 1271, 1209 and 0996.
// Survey east/south metres. Elevations refer to the finished walking face.
import { SCALE, surveyToScene } from './survey-building.js';

export function buildCourtWalks(THREE) {
  const root = new THREE.Group();
  root.name = 'new-asia-court-walks';
  const paving = [], edge = [], trim = [];
  function face(batch,a,b,c,d) {
    for (const [e,s,h] of [a,b,c,a,c,d]) {
      const [x,z] = surveyToScene(e,s);
      batch.push(x,(h-12)*SCALE,z);
    }
  }
  function slab(a,b,c,d,base) {
    face(paving,a,b,c,d);
    const foot = ([x,z]) => [x,z,base];
    for (const [p,q] of [[a,b],[b,c],[c,d],[d,a]]) face(edge,q,p,foot(p),foot(q));
  }
  function panel(x,z,u,v,h,k=h,base=Math.min(h,k)-.7) {
    slab([x,z,h],[x,v,h],[u,v,k],[u,z,k],base);
  }

  // The library forecourt is level through to the shallow threshold.
  // Keep the open lawn between the two long paths. Darker stone borders
  // follow the paving up to the upper lip of the amphitheatre.
  const level = 143.6;
  panel(322,1514.4,335,1533,level);
  panel(324.9,1533,334.65,1543.5,level);
  panel(335,1518.45,386,1522.35,level);
  panel(335,1530.3,386,1533,level);
  panel(386,1514.4,401,1533,level);
  panel(388,1533,401,1541.35,level);
  for (const s of [1518.56,1522.05,1530.45,1532.72]) {
    const h = level+.008;
    face(trim,[335,s,h],[335,s+.11,h],[386,s+.11,h],[386,s,h]);
  }
  for (let e=337; e<386; e+=3.8) {
    for (const [s,t] of [[1518.56,1522.16],[1530.45,1532.83]]) {
      const h = level+.006;
      face(trim,[e,s,h],[e,t,h],[e+.032,t,h],[e+.032,s,h]);
    }
  }

  // New Asia Circle stop. Tie the broad staircase into the east kerb.
  panel(310.4,1514.4,312.6,1526.4,140.10);
  slab([310.4,1526.4,140.10],[310.4,1540,140.39],
       [312.6,1540,140.39],[312.6,1526.4,140.10],139.6);

  // Lower path along the foot of the Cheng Ming stone bank (150001129,
  // 150001112). Keep the slight longitudinal grade towards the stage.
  panel(320.1,1553.3,329.5,1556.23,140.26,140.30);
  panel(329.5,1553.3,350.42,1556.23,140.30,140.50);
  panel(350.42,1553.3,384,1556.23,140.50,140.60,139.6);
  panel(381.7,1556.23,384,1559.25,140.56,140.60);

  // From the east aisle, follow the lip of the higher garden towards
  // the tower. Use the same cross section at both ends of each bend.
  // LandsD 150001207, 1097, 1095 and 1319. The final risers are
  // estimated from the rise between landings under the tree canopy.
  const path = [
    [409.7,1566.65,143.65], [409.3,1587.1,143.62], [414.3,1592.3,143.92],
    [419.3,1598.2,147.11,20],
    // Finish the grade before the apron crosses the path diagonally.
    [420.62,1600,147.38], [421.5,1601.2,147.38],
  ];
  // Level return in front of the tower shaft, link 150001167.
  panel(420.85,1599.94,428.9,1601.77,147.39);
  const normals = path.slice(1).map(([e,s],i) =>
    new THREE.Vector2(path[i][1]-s,e-path[i][0]).normalize());
  const ends = path.map(([e,s],i) => {
    const a = normals[i-1] || normals[0], b = normals[i] || a;
    const m = a.clone().add(b).multiplyScalar(1.25/(1+a.dot(b)));
    return [new THREE.Vector2(e-m.x,s-m.y), new THREE.Vector2(e+m.x,s+m.y)];
  });
  for (let i=1; i<path.length; i++) {
    const low = path[i-1][2], [, , high, steps] = path[i];
    const count = steps || 1;
    function point(side,t,h) {
      const p = ends[i-1][side].clone().lerp(ends[i][side], t);
      return [p.x,p.y,h];
    }
    for (let j=0; j<count; j++) {
      const u=j/count, v=(j+1)/count, top=low+(high-low)*v;
      const base = steps ? top : low;
      slab(point(0,u,base),point(1,u,base),point(1,v,top),point(0,v,top),low-1.3);
      if (steps) face(trim,point(0,u,top+.005),point(1,u,top+.005),
        point(1,u+.006,top+.005),point(0,u+.006,top+.005));
    }
  }

  for (const [id,vertices,color] of [
    ['paving',paving,0xc2b8ab], ['retaining',edge,0x948479], ['border',trim,0x817467],
  ]) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.87}));
    mesh.name = 'new-asia-court-'+id;
    mesh.receiveShadow = true;
    if (vertices === paving) mesh.userData.walkDeck = 'terrace';
    root.add(mesh);
  }
  return root;
}
