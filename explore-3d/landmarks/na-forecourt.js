// New Asia College. Survey coordinates in metres, elevations in mPD.
// LandsD 7-NE-17C tiles 13/14/18/19 and pedestrian links 150001227,
// 150001230, 150001169, 150001060. Use CEDD 2020 surface returns at the upper
// Humanities entrance. The terrain grid samples the garden underneath.
// CUHK campus photos /english/images/campus/photos/large/buildings/82–84.jpg
// show the retaining bank, concrete cheeks and short ramp at the library.
import { SCALE, surveyToScene } from './survey-building.js';

// The existing straight runs go east or north. Stations give easting or southing,
// height, then the number of risers from the preceding station. Zero means
// an unbroken landing or ramp. Widths and riser counts are photo estimates.
// 150001093. The west stair climbs south, so its first edge is the
// eastern stringer. CEDD returns give three long rises and a short one
// after the landing. Keep the rails continuous across intermediate flats.
const circle = {
  left: 326.82, right: 324.8,
  stations: [[1497.55,138.25],[1499.65,139.5,8],[1501,139.5],[1503.75,141.2,10],
    [1504.7,141.2],[1507.50,142.95,10],[1510.30,142.95],[1511.15,143.40,3],[1514.4,143.6]],
};
// Road end and orthonormal axes of the Friendship Lodge bridge,
// B395553139201063A0. Local u increases towards the entrance.
const lodge = { e:432.366, s:1486.621, x:.5966, z:-.80254 };
// CUHK photo 87 shows a two-bar rail along the drop outside the bend.
// Follow the back of the curved footway. Split it at the bridge landing.
const lodgeRails = [
  [[414.9,1475.85,137.97],[416.53,1476.16,137.99],[418.11,1476.56,138],
   [419.77,1477.12,138.01],[421.67,1477.98,138.03],[423.4,1479.05,138.04],
   [424.84,1480.13,138.05],[426.03,1481.11,138.06],[427.51,1482.32,138.08],
   [429.35,1483.89,138.1],[430.82,1485.21,138.12]],
  [[433.82,1487.45,138.15],[435.35,1488.54,138.18],[437.23,1489.87,138.21],
   [439.23,1491.26,138.24],[441.27,1492.63,138.25]],
].flatMap(points => points.slice(1).map(([u,v,k],i) => {
  const [e,s,h] = points[i], length = Math.hypot(u-e,v-s);
  return {e,s,h,k,length,x:(u-e)/length,z:(v-s)/length,start:i===0};
}));
const bus = {
  east: true, left: 1514.4, right: 1526.4,
  stations: [[312.6,140.1],[313.6,140.1],[317,141.85,11],[318.45,141.85],[321.95,143.6,11],[322,143.6]],
};
const west = {
  left: 324.9, right: 334.65,
  stations: [[1553.3,140.3],[1553.12,140.3],[1548.7,142.5,14],[1545.42,142.5],[1543.5,143.6,7]],
};
const cheng = {
  left: 346.67, right: 354.17,
  stations: [[1554.18,140.515],[1553.18,140.515],[1548.88,142.9,15],[1547.59,142.9]],
};
const humanities = {
  left: 387.55, right: 391.25,
  stations: [[1515.4,143.615],[1514.4,143.615],[1512.05,144.65,7],[1504.85,144.65]],
};
const upperRamp = {
  left: humanities.right, right: 393.07,
  stations: [[1517,143.615],[1516,143.615],[1507.03,144.65],[1504.85,144.65]],
};
const library = {
  east: true, left: 1518.4, right: 1525.6,
  stations: [[397.35,143.615],[398.35,143.615],[399.15,143.88,2],[401,143.88]],
};
const libraryRamp = {
  east: true, left: 1516.65, right: library.left,
  stations: [[393.35,143.615],[394.35,143.615],[399.15,143.88],[401,143.88]],
};

// Each barrier shares the edge and station range of its visible wall or rail.
// Leave the full width of both upper turns open between stair and ramp.
const guards = [
  [circle,circle.left,0,7], [circle,circle.right,0,7],
  [bus,bus.left,1,4], [bus,bus.right,1,4],
  [west,west.left,1,4], [west,west.right,1,4],
  [cheng,cheng.left,1,2], [cheng,cheng.right,1,2],
  [humanities,humanities.left,1,3], [upperRamp,upperRamp.left,1,2], [upperRamp,upperRamp.right,1,3],
  [libraryRamp,libraryRamp.left,1,3], [libraryRamp,libraryRamp.right,1,2],
];
const banks = [[334.78,cheng.left],[cheng.right,366.08]];

export function forecourtBlocked(e, s) {
  if (e>414 && e<442 && s>1475 && s<1493 && lodgeRails.some(r => {
    const x=e-r.e, z=s-r.s, u=x*r.x+z*r.z;
    return u>-.16 && u<r.length+.16 && Math.abs(z*r.x-x*r.z)<.22;
  })) return true;
  if (e>430 && e<439 && s>1478 && s<1489) {
    const x=e-lodge.e, z=s-lodge.s;
    const u=x*lodge.x + z*lodge.z, v=z*lodge.x - x*lodge.z;
    return u>1.16 && u<8.2 && Math.abs(Math.abs(v)-1.26)<.30;
  }
  if (e < 312 || e > 402 || s < 1497 || s > 1555) return false;
  if (s >= 1547.45 && s <= 1553.4 && banks.some(([a,b]) => e >= a-.32 && e <= b+.32)) return true;
  if (s >= 1504 && s <= 1505.18 && e > 391 && e <= upperRamp.right+.2) return true;
  return guards.some(([run,edge,i,j]) => {
    const a = run.stations[i][0], b = run.stations[j][0];
    const u = run.east ? e : s, v = run.east ? s : e;
    return Math.abs(v-edge) < .26 && u >= Math.min(a,b)-.18 && u <= Math.max(a,b)+.18;
  });
}

export function buildForecourt(THREE) {
  const root = new THREE.Group();
  root.name = 'new-asia-forecourt';
  const treads = [], concrete = [], rails = [], nosings = [], rubble = [], granite = [];
  const point = (run,u,v,h) => run.x !== undefined
    ? [run.e+u*run.x-v*run.z,h,run.s+u*run.z+v*run.x]
    : run.east ? [u,h,v] : [v,h,u];
  function quad(batch,a,b,c,d) {
    for (const [e,h,s] of [a,b,c,a,c,d]) {
      const [x,z] = surveyToScene(e,s);
      batch.push(x,(h-12)*SCALE,z);
    }
  }

  // A tapered rectangular solid between two stations. Only the walking
  // face is indexed. In particular the guard tops cannot act as stairs.
  function slab(run,top,u,w,v,q,h,k,y,z=y) {
    const a = point(run,u,v,h), b = point(run,u,q,h);
    const c = point(run,w,q,k), d = point(run,w,v,k);
    const ha = point(run,u,v,y), hb = point(run,u,q,y);
    const hc = point(run,w,q,z), hd = point(run,w,v,z);
    const side = top === treads ? concrete : top;
    quad(top,a,b,c,d);
    quad(side,b,a,ha,hb);
    quad(side,c,b,hb,hc);
    quad(side,d,c,hc,hd);
    quad(side,a,d,hd,ha);
    quad(side,ha,hd,hc,hb);
  }

  for (const r of lodgeRails) {
    const {h,k,length} = r;
    for (const y of [.49,.99]) {
      slab(r,rails,0,length,-.032,.032,h+y,k+y,h+y-.064,k+y-.064);
    }
    if (r.start) slab(r,rails,-.04,.04,-.04,.04,h+.94,h+.94,h-.15);
    slab(r,rails,length-.04,length+.04,-.04,.04,k+.94,k+.94,k-.15);
  }
  // Tie the bottom landing to the corner of the curved pavement.
  // The lower entrances are two storeys below the courtyard entrance.
  slab(west,treads,1497.55,1495.55,324.24,326.82,138.25,138.25,137.55);
  slab(west,treads,1495.96,1489.70,343.34,346.30,137.90,137.90,137.20);
  slab(west,treads,1492.27,1491.62,357.55,360.01,137.9,137.9,137.22);
  slab(west,treads,1489.14,1485.16,387.45,391.26,137.9,137.90,137.14);
  slab(west,treads,1485.39,1485.06,405.05,407.53,137.9,137.9,137.12);

  // Use the surveyed 2.78 m span width, 2.26 m clear walk and
  // 139.417 mPD coping. Blend the first metre to the modelled kerb.
  slab(lodge,treads,.34,1.32,-1.39,1.39,138.024,138.065,137.385);
  slab(lodge,treads,1.32,8.44,-1.39,1.39,138.065,138.065,137.385);
  for (const v of [-1.26,1.26]) {
    slab(lodge,concrete,1.32,8.18,v-.13,v+.13,139.36,139.36,138.06);
    slab(lodge,rails,1.32,8.18,v-.15,v+.15,139.417,139.417,139.36);
    slab(lodge,concrete,2.4,2.66,v-.12,v+.12,137.385,137.385,133.5);
  }
  slab(lodge,concrete,5.50,8.22,-1.42,1.42,141.54,141.54,141.44);

  for (const run of [circle,bus,west,cheng,humanities,upperRamp,library,libraryRamp]) {
    const {stations,left,right} = run;
    for (let i=1; i<stations.length; i++) {
      const [start,low] = stations[i-1], [end,high,steps] = stations[i];
      const count = steps || 1, du = (end-start)/count;
      for (let n=0; n<count; n++) {
        const u = start+n*du, w = start+(n+1)*du;
        const h = low+(high-low)*(n+1)/count;
        // The Humanities landing spans a lower garden. The other runs
        // are retained down to grade at the outside edges.
        const raised = run === humanities || run === upperRamp, top = steps ? h : low;
        const base = stations[0][1]-.36;
        slab(run,treads,u,w,left,right,top,h,raised ? top-.37 : base,raised ? h-.37 : base);
        if (!steps) continue;
        const nose = (p,v) => point(run,p,v,h+.005);
        const lip = u+Math.sign(du)*.043;
        // A narrow return on the leading edge keeps the upper risers
        // visible from below, even when the tread tops are out of view.
        const edge = run === circle ? u-.008 : u;
        quad(nosings,nose(edge,left),nose(edge,right),nose(lip,right),nose(lip,left));
        if (run === circle) {
          quad(nosings,point(run,edge,left,h-.027),point(run,edge,right,h-.027),
            nose(edge,right),nose(edge,left));
        }
      }
    }
  }

  for (const [run,v,i,j] of guards) {
    for (let n=i; n<j; n++) {
      const [u,h] = run.stations[n], [w,k] = run.stations[n+1];
      const cheek = run === humanities || (run === upperRamp && v === upperRamp.left);
      if (cheek) {
        // The inner parapet is common to both flights. It reaches full
        // height over the short stair before the ramp catches up.
        const parapet = (s) => 144.65+.97-1.035*Math.max(0,Math.min(1,(s-1512.05)/2.35));
        const bend = run === upperRamp ? [u,1514.4,1512.05,w] : [u,w];
        for (let l=1; l<bend.length; l++) {
          const a = bend[l-1], b = bend[l];
          const base = s => h+(k-h)*(s-u)/(w-u)-.34;
          slab(run,concrete,a,b,v-.105,v+.105,parapet(a),parapet(b),base(a),base(b));
        }
      }
      if (run === humanities) continue;
      const edge = cheek ? v+.16 : v;
      for (const y of [.58,1.01]) {
        const radius = run === circle ? -.026 : .026;
        slab(run,rails,u,w,edge-radius,edge+radius,h+y,k+y,h+y-.05,k+y-.05);
      }
      const posts = Math.ceil(Math.abs(u-w)/1.4);
      for (let p=0; p<posts+(n===j-1 ? 1 : 0); p++) {
        const x = u+(w-u)*p/posts, y = h+(k-h)*p/posts;
        const d = run.east ? .029 : -.029;
        slab(run,rails,x-d,x+d,edge-.029,edge+.029,y+1,y+1,y-.06);
      }
    }
  }
  slab(upperRamp,concrete,1505.04,1504.85,391,upperRamp.right,145.62,145.62,144.33);

  // Sloped stone revetment beside Cheng Ming's south door, with a narrow
  // coping and staggered courses, set clear of the pedestrian landing.
  for (const [a,b] of banks) {
    const h = s => 140.51+(1553.18-s)*2.38/4.3;
    slab(cheng,concrete,1553.18,1548.88,a,b,140.51,142.89,139.95);
    slab(cheng,concrete,1548.88,1547.42,a,b,142.89,142.89,139.95);
    for (let i=0; i<11; i++) {
      const s = 1553.18-i*4.3/11-.013, t = s-4.3/11+.025;
      for (let x=a-(i%2)*.33,j=0; x<b; x+=.66,j++) {
        const m = Math.max(a,x+.013), n = Math.min(b,x+.647);
        if (m>=n) continue;
        const y = h(s)+.024, z = h(t)+.024;
        quad((i+2*j)%5<2 ? granite : rubble,[m,y,s],[n,y,s],[n,z,t],[m,z,t]);
      }
    }
  }
  function add(name,vertices,color) {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geom.computeVertexNormals();
    const mesh = new THREE.Mesh(geom,new THREE.MeshStandardMaterial({color,roughness:.83}));
    mesh.name = name;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }
  add('forecourt-entrance-decks',treads,0xcac4bc).userData.walkDeck = 'terrace';
  add('forecourt-risers',concrete,0xaca69c);
  add('forecourt-railings',rails,0x839398);
  add('forecourt-nosings',nosings,0xe7dfcd);
  add('cheng-ming-revetment',rubble,0xae937f);
  add('cheng-ming-granite',granite,0x897e73);
  return root;
}
