import graph from './data/cuhk-walks.json' with { type: 'json' };
import { cutOpenings } from './passage-openings.js';

// Outdoor survey coordinates fix the thresholds. Indoor turns follow the
// mapped ways where available. See BRIDGES.md for sources and limitations.
export function buildPassages(THREE, landmarks, surfaces, toScene) {
  const root = new THREE.Group();
  root.name = 'bridge-passages';
  const cuts = new Map(), lifts = [], halls = [];
  const node = i => toScene(...graph.nodes[i]);
  const deck = (x,z) => surfaces.height(x,z,Infinity,'bridge');
  const slab = (i,j) => {
    const [x,z] = node(i), [u,v] = node(j);
    const t = .025 / Math.hypot(u-x,v-z);
    return deck(x+(u-x)*t,z+(v-z)*t);
  };
  const material = (color, glow = 0) => new THREE.MeshStandardMaterial({
    color, roughness: .7, emissive: glow, side: THREE.DoubleSide,
  });
  const tile = material(0xc7c4b6, 0x393933), wall = material(0xf3ede1, 0x686357);
  const ceiling = material(0xede9db, 0x535049), stripe = material(0x286b70, 0x103133);
  const frame = material(0x28444e, 0x142327), steel = material(0x99aab0, 0x34464e);
  const lamp = material(0xfff7de, 0xfff7de), brass = material(0xe8af49, 0x906219);
  function panel(x,y,z,yaw,w,h,d,mat) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat);
    mesh.position.set(x,y,z);
    mesh.rotation.y = yaw;
    root.add(mesh);
    return mesh;
  }

  // A mitred strip keeps the inside of a turn clear. The visual floor and
  // the walkable triangles use exactly the same vertices.
  function hall(building, title, points, level, stop, width = 1.8) {
    const half = width/2;
    const path = points.map((p,i) => {
      const [x,z] = typeof p === 'number' ? node(p) : p;
      return {x,z,y:Array.isArray(level) ? level[i] : level};
    });
    if (!path.every(p => Number.isFinite(p.x+p.y+p.z))) throw Error('Unknown landing at '+title);
    const sections = [];
    for (let i=1; i<path.length; i++) {
      const a=path[i-1], b=path[i], length=Math.hypot(b.x-a.x,b.z-a.z);
      const dx=(b.x-a.x)/length, dz=(b.z-a.z)/length;
      const along = ([x,,z]) => (x-a.x)*dx + (z-a.z)*dz;
      const across = ([x,,z]) => (x-a.x)*dz - (z-a.z)*dx;
      const yaw = Math.atan2(dx,dz);
      const section = {a,b,dx,dz,length,along,across,yaw,half,title,stop};
      sections.push(section);
      halls.push(section);
      const reach = half+.12;
      const low = Math.min(a.y,b.y)-.09, high = Math.max(a.y,b.y)+2.4;
      const bounds = new THREE.Box3().setFromPoints([new THREE.Vector3(a.x,low,a.z),
        new THREE.Vector3(b.x,high,b.z)]).expandByScalar(2*reach);
      if (!cuts.has(building)) cuts.set(building,[]);
      cuts.get(building).push({bounds,planes:[
        p=>along(p)+reach, p=>length+reach-along(p),
        p=>reach-across(p), p=>reach+across(p), p=>p[1]-low, p=>high-p[1],
      ]});
    }
    for (const [i,p] of path.entries()) {
      const a=sections[i-1] || sections[0], b=sections[i] || a;
      const k=1/(1+a.dx*b.dx+a.dz*b.dz);
      p.nx=(a.dz+b.dz)*k;
      p.nz=-(a.dx+b.dx)*k;
    }
    const corner = (p,side,h) => [p.x+p.nx*side,p.y+h,p.z+p.nz*side];
    function strip(a,b,left,right,low,high,mat) {
      const points=[corner(a,left,low),corner(b,left,low),corner(b,right,high),corner(a,right,high)];
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(),3));
      geo.setIndex([0,1,2,0,2,3]);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo,mat);
      root.add(mesh);
      return geo;
    }
    for (const {a,b,yaw,dx,dz,length} of sections) {
      const floor=strip(a,b,-half,half,0,0,tile);
      surfaces.add(floor,'passage');
      strip(a,b,-half,half,2.33,2.33,ceiling);
      for (const s of [-1,1]) {
        const edge=s*half;
        strip(a,b,edge,edge,-.03,2.34,wall);
        for (const [h,top,mat] of [[0,.14,frame],[.83,.94,stripe],[.96,.99,brass]]) {
          strip(a,b,edge*.99,edge*.99,h,top,mat);
        }
      }
      const count = Math.max(1,Math.round(length/2.3));
      for (let j=0; j<count; j++) {
        const t=(j+.5)/count;
        panel(a.x+dx*t*length,a.y+(b.y-a.y)*t+2.30,a.z+dz*t*length,yaw,.74,.035,.32,lamp);
      }
    }
    // The first end opens to a bridge or an approach. A through passage
    // has a second opening. A lift lobby has a solid back and a call panel.
    function threshold(p,yaw) {
      const at = (s,h,w,height,d,mat) => panel(p.x+s*Math.cos(yaw),p.y+h,p.z-s*Math.sin(yaw),
        yaw,w,height,d,mat);
      for(const sign of [-1,1]) at(sign*half,1.17,.14,2.42,.18,frame);
      at(0,2.27,width+.2,.22,.2,frame);
      at(0,2.22,width-.1,.045,.21,brass);
      at(0,.012,width,.024,.28,steel);
    }
    threshold(path[0],sections[0].yaw);
    const end=sections.at(-1);
    if (!stop) threshold(end.b,end.yaw);
    else {
      const {b,dx,dz,yaw} = end;
      const face=(s,h,w,height,depth,mat) => panel(b.x+s*dz-dx*depth,b.y+h,b.z-s*dx-dz*depth,
        yaw,w,height,.045,mat);
      face(0,1.16,width,2.34,0,frame);
      if (stop.lift) {
        for (const sign of [-1,1]) face(sign*.31,.97,.605,1.94,.04,steel);
        face(0,2.1,.32,.08,.05,brass);
        face(.72,1.07,.085,.18,.065,lamp);
        lifts.push({...end,...stop});
      } else {
        face(0,1.12,width-.14,2.12,.04,wall);
        face(0,.9,width-.14,.1,.07,stripe);
      }
    }
  }

  // Each lift joins distinct horizontal corridors. Never interpolate a
  // walkable ramp through the intermediate floors of a tower.
  const ho='ho-sin-hang-engineering', mong='william-mong-engineering';
  const east=deck(-172.24,-301.56);
  hall(ho,'Ho Sin-Hang',[[-189.59,-307.1],3970],slab(1062,1061),
    {lift:'ho',to:'Engineering Bridge'});
  hall(ho,'Ho Sin-Hang',[[-177.65,-301.56],3970],east,{lift:'ho',to:'Mong footbridge'});
  hall(mong,'Mong Engineering',[[-166.85,-301.56],3882,3883],east,{lift:'mong',to:'Ho Sin-Hang'});
  hall(mong,'Mong Engineering',[[-151.44,-310.08],3884,3883],slab(755,756),
    {lift:'mong',to:'North bridge'});
  hall(mong,'Mong Engineering',[[-146.45,-293.73],3883],[27.35,27.75],{lift:'mong',to:'East exit'});
  hall('lee-shau-kee-building','Lee Shau Kee',[[-380.59,-405.8],3885],slab(1060,164),
    {lift:'lee',to:'United College bridge'});
  hall('lee-shau-kee-building','Lee Shau Kee',[[-373.15,-399.56],3885],56.43,
    {lift:'lee',to:'East exit'});
  hall('chan-chun-ha-hostel','Chan Chun Ha · check access',
    [[-314.87,-526.35],[-324,-526.46],3879,3878,[-333.3,-525.49]],
    [66.96,67.08,66.61,66.12,66.12],null,1.46);
  hall('kunkle-student-centre','Kunkle Student Centre',
    [[-120.27,-259.72],[-116.25,-255.85]],slab(3354,3355),{});

  const shaw=deck(-546.15,-631.72);
  hall('yat-sen-hall','Yat Sen Hall · residents',
    [[-546.15,-629.58],[-546.15,-625],[-539,-621],[-536.5,-608.4],4297],shaw,null,1.5);
  hall('shaw-hostel-ii-low','Hostel II · residents',
    [[-546.15,-634.3],[-546.15,-638],[-543.55,-642]],shaw,{lift:'shaw',to:'Hostel bridge'});
  hall('shaw-hostel-ii-low','Hostel II · residents',
    [4233,[-543.55,-642]],[17.5,18.72],{lift:'shaw',to:'North exit'});

  // Join the path to the curb at both east exits and the north end of
  // Engineering Bridge. Small gaps can otherwise catch a short stride.
  function apron(x,z,y,slope,north=false) {
    const geo = new THREE.PlaneGeometry(.84,1.12).rotateX(-Math.PI/2);
    const v = geo.attributes.position;
    for(let i=0; i<v.count; i++) v.setY(i,v.getX(i)*slope);
    if (north) geo.rotateY(Math.PI/2);
    geo.translate(x,y,z);
    geo.computeVertexNormals();
    root.add(new THREE.Mesh(geo,tile));
    surfaces.add(geo,'path');
  }
  apron(-143.1,-293.75,27.46,.14);
  apron(-145.52,-293.73,27.27,.15);
  apron(-365.45,-400.35,56.91,.21);
  apron(-189.53,-333.76,40.85,.56,true);

  for (const [id,boxes] of cuts) cutOpenings(THREE, landmarks.getObjectByName(id), boxes);
  landmarks.add(root);
  root.updateWorldMatrix(true,true);

  function locate(p,eye) {
    const feet=p.y-eye;
    let current;
    for (const h of halls) {
      if (Math.abs(feet-h.a.y)>1.2 || Math.abs(p.x-h.a.x)>h.length+2 || Math.abs(p.z-h.a.z)>h.length+2) continue;
      const point=[p.x,p.y,p.z], d=h.along(point);
      if (d >= -.05 && d <= h.length+.05 && Math.abs(h.across(point)) <= h.half+.03) {
        current=h;
        break;
      }
    }
    const lift=lifts.find(h=>Math.abs(feet-h.b.y)<.5 && Math.hypot(p.x-h.b.x,p.z-h.b.z)<2.25);
    return {current,lift};
  }
  return { locate, lifts };
}
