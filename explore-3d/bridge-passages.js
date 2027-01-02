import { stationDrop } from './landmarks/station-datum.js';
import { MMW_NORTH, mongNorthPoint } from './landmarks/mong-hillside.js';
import { LEE_EAST_MPD, LEE_PORCH } from './bridge-levels.js';
import graph from './data/cuhk-walks.json' with { type: 'json' };
import { cutOpenings } from './passage-openings.js';

// Outdoor survey coordinates fix the thresholds. Indoor turns follow the
// mapped ways where available. See BRIDGES.md for sources and limitations.
export function buildPassages(THREE, landmarks, surfaces, toScene, station) {
  const root = new THREE.Group();
  root.name = 'bridge-passages';
  const cuts = new Map(), lifts = [], halls = [];
  const landings = new Map();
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
  function hall(building, title, points, level, stop, width = 1.8, vertical = 1) {
    const half = width/2;
    // The station tunnel is enclosed even at the shop end. Use the
    // muted tile colours in the aisle photo, retaining the strip lights.
    const stationAisle = building === 'University Station';
    const lining = stationAisle ? material(0x978e81,0x181513) : wall;
    const floorTile = stationAisle ? material(0x877f76,0x171513) : tile;
    const path = points.map((p,i) => {
      const [x,z] = typeof p === 'number' ? node(p) : p;
      return {x,z,y:Array.isArray(level) ? level[i] : level};
    });
    if (!path.every(p => Number.isFinite(p.x+p.y+p.z))) throw Error('Unknown landing at '+title);
    // The walking graph shares one plan point between the different
    // floors. Keep the lift doors behind it, so it is possible to reach
    // the landing and turn back without crossing the closed doors.
    if (stop?.approach != null) {
      const a = path.at(-2), b = path.at(-1);
      const extra = .72 / Math.hypot(b.x-a.x,b.z-a.z);
      b.x += (b.x-a.x)*extra;
      b.z += (b.z-a.z)*extra;
      let from = graph.nodes[stop.approach];
      for (let i=1; i<points.length; i++) {
        const to = graph.nodes[points[i]];
        const ceiling = Math.max(path[i-1].y,path[i].y)+.42;
        for (const [u,v] of [[from,to],[to,from]]) {
          if (!landings.has(u)) landings.set(u,new Map());
          landings.get(u).set(v,ceiling);
        }
        from = to;
      }
    }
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
      const low = Math.min(a.y,b.y)-.09, high = Math.max(a.y,b.y)+2.4*vertical;
      const bounds = new THREE.Box3().setFromPoints([new THREE.Vector3(a.x,low,a.z),
        new THREE.Vector3(b.x,high,b.z)]).expandByScalar(2*reach);
      if (!cuts.has(building)) cuts.set(building,[]);
      // Start the recess at the MMW door frame. Extending a passage
      // width beyond it would remove the front apron under the walker.
      const before = i === 1 && stop?.lift === 'mmw' ? .03 : reach;
      cuts.get(building).push({bounds,planes:[
        p=>along(p)+before, p=>length+reach-along(p),
        p=>reach-across(p), p=>reach+across(p), p=>p[1]-low, p=>high-p[1],
      ]});
    }
    for (const [i,p] of path.entries()) {
      const a=sections[i-1] || sections[0], b=sections[i] || a;
      const k=1/(1+a.dx*b.dx+a.dz*b.dz);
      p.nx=(a.dz+b.dz)*k;
      p.nz=-(a.dx+b.dx)*k;
    }
    const corner = (p,side,h) => [p.x+p.nx*side,p.y+h*vertical,p.z+p.nz*side];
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
      const floor=strip(a,b,-half,half,0,0,floorTile);
      surfaces.add(floor,'passage');
      const turn=stationAisle ? 2.90*.55 : 0;
      const reveal=turn ? {...b,x:b.x-dx*turn,z:b.z-dz*turn} : b;
      strip(a,b,-half,half,2.33,2.33,ceiling);
      for (const s of [-1,1]) {
        const edge=s*half;
        // Leave the north wall open at Exit B for the 2.90 m turn
        // onto the restaurant ramp. The floor carries on to opening 7.
        const end=s===1 ? reveal : b;
        strip(a,end,edge,edge,-.03,2.34,lining);
        strip(a,end,edge*.99,edge*.99,0,.14,frame);
        if (!stationAisle) {
          strip(a,end,edge*.99,edge*.99,.83,.94,stripe);
          strip(a,end,edge*.99,edge*.99,.96,.99,brass);
        }
      }
      // The station has one narrow run of lights down the middle.
      // The low entrance has its own fitting below the main run.
      const run=length-turn;
      if (stationAisle)
        panel((a.x+reveal.x)/2,a.y+2.30*vertical,(a.z+reveal.z)/2,yaw,.15,.05,run,frame);
      const count = Math.max(1,Math.round(run/2.3));
      for (let j=0; j<count; j++) {
        const t=(j+.5)/count;
        const x=a.x+dx*t*run, z=a.z+dz*t*run, y=a.y+(b.y-a.y)*t+2.30*vertical;
        if (stationAisle) panel(x,y-.03,z,yaw,.072,.023,run/count-.18,lamp);
        else panel(x,y,z,yaw,.74,.035,.32,lamp);
      }
    }
    // The first end opens to a bridge or an approach. A through passage
    // has a second opening. A lift lobby has a solid back and a call panel.
    function threshold(p,yaw) {
      const at = (s,h,w,height,d,mat) => panel(p.x+s*Math.cos(yaw),p.y+h*vertical,p.z-s*Math.sin(yaw),
        yaw,w,height*vertical,d,mat);
      for(const sign of [-1,1]) at(sign*half,1.17,.14,2.42,.18,frame);
      at(0,2.27,width+.2,.22,.2,frame);
      at(0,2.22,width-.1,.045,.21,brass);
      at(0,.012,width,.024,.28,steel);
    }
    threshold(path[0],sections[0].yaw);
    const end=sections.at(-1);
    if (!stop) {
      // Exit B has its own recessed shopfront and flush portal.
      if (!stationAisle) threshold(end.b,end.yaw);
    } else {
      const {b,dx,dz,yaw} = end;
      const face=(s,h,w,height,depth,mat) => panel(b.x+s*dz-dx*depth,b.y+h*vertical,b.z-s*dx-dz*depth,
        yaw,w,height*vertical,.045,mat);
      face(0,1.16,width,2.34,0,frame);
      if (stop.lift) {
        for (const sign of [-1,1]) face(sign*.31,.97,.605,1.94,.04,steel);
        face(0,2.1,.32,.08,.05,brass);
        face(Math.min(.72,half-.08),1.07,.085,.18,.065,lamp);
        lifts.push({...end,...stop});
      } else {
        face(0,1.12,width-.14,2.12,.04,wall);
        face(0,.9,width-.14,.1,.07,stripe);
      }
    }
  }

  // The west entrance and tunnel (OSM 523681723) meet outside the
  // building. Cut only the covered part, leaving the junction open.
  const hangSeng = [toScene(52,1376.36), toScene(59.45,1373.62)];
  hall('hang-seng-hall', 'Hang Seng Hall · covered path', hangSeng,
    hangSeng.map(([x,z]) => surfaces.height(x,z)), null, 1.22);

  // Each lift joins distinct horizontal corridors. Never interpolate a
  // walkable ramp through the intermediate floors of a tower.
  // OSM 1492178657 connects the two entrances through an elevator.
  // Keep the floors independent where the two corridors overlap.
  // The canopy and main roof give less headroom than the high bridge
  // lobbies. Keep a 2.71 m ceiling and leave the bilingual signs intact.
  const mmw = 'mong-man-wai-building', title = 'Mong Man Wai Building';
  hall(mmw,title,[toScene(...mongNorthPoint(0,1.2)),4033,4326,3880],(MMW_NORTH.level-12)*.55,
    {lift:'mmw',to:'New Asia Circle · 7/F',approach:4254},1.55,.64);
  hall(mmw,title,[node(4532),3881,3880],(94.35-12)*.55,
    {lift:'mmw',to:'Central Avenue · G/F',approach:4532},1.55,.64);
  const ho='ho-sin-hang-engineering', mong='william-mong-engineering';
  const east=deck(-172.24,-301.56);
  hall(ho,'Ho Sin-Hang · 5/F',[[-189.59,-307.1],3970,[-177.65,-301.56]],east,null);
  hall(mong,'Mong Engineering',[[-166.85,-301.56],3882,3883],east,{lift:'mong',to:'Ho Sin-Hang',approach:761});
  hall(mong,'Mong Engineering',[[-151.44,-310.08],3884,3883],slab(755,756),
    {lift:'mong',to:'North bridge',approach:755});
  hall(mong,'Mong Engineering',[[-146.45,-293.73],3883],[27.35,27.75],{lift:'mong',to:'East exit',approach:579});
  hall('lee-shau-kee-building','Lee Shau Kee',[[-380.59,-405.8],3885],slab(1060,164),
    {lift:'lee',to:'United College bridge',approach:1060});
  hall('lee-shau-kee-building','Lee Shau Kee',[toScene(-43.52,1710.31),3885],(LEE_EAST_MPD-12)*.55,
    {lift:'lee',to:'East exit',approach:1471},2.18);

  // Recess the Lee Shau Kee south stair and the adjacent covered bay.
  // Their walking faces and side walls are in library-west.js.
  const porch=LEE_PORCH;
  const opening=(n,s,h)=>{
    const [x,z]=toScene(porch.back,n), [u,v]=toScene(porch.front,s);
    const y=(porch.level-12)*.55, top=y+h*.55;
    return {
      bounds:new THREE.Box3(new THREE.Vector3(x,y-.05,z),new THREE.Vector3(u,top,v)),
      planes:[p=>p[0]-x,p=>u-p[0],p=>p[1]-y+.05,p=>top-p[1],p=>p[2]-z,p=>v-p[2]],
    };
  };
  cuts.set('lee-shau-kee-south-wing',[
    opening(porch.north,porch.divide,porch.low),
    opening(porch.divide,porch.south,porch.high),
  ]);
  hall('chan-chun-ha-hostel','Chan Chun Ha · check access',
    [[-314.87,-526.35],[-324,-526.46],3879,3878,[-333.3,-525.49]],
    [66.96,67.08,66.61,66.12,66.12],null,1.46);
  // Chung Chi Student Development Complex. The walking graph represents
  // the lower deck. Keep the second one separate from route projection.
  const low = 'kunkle-student-centre', high = 'leung-fung-yee-building';
  const centre = 'Kunkle Student Centre', theatre = 'Leung Fung Yee';
  const shaft = [-115,-254.35], lowDoor = [-120.27,-259.72];
  const upper = 26.55;
  hall(low,centre,[lowDoor,shaft],slab(3354,3355),{lift:'ksc',to:'Lower bridge'},2.1);
  hall(low,centre,[lowDoor,shaft],upper,{lift:'ksc',to:'Upper bridge'},2.1);
  hall(low,centre,[[-111.22,-246.58],[-112.6,-248.12],shaft],[15.55,15.72,16.65],
    {lift:'ksc',to:'Entrance steps'},2.3);

  // The bridge continues across the branching path to the theatre podium.
  const highDoor = [-137.95,-276.7];
  hall(high,theatre,[highDoor,[-139.1,-278.3],[-138.7,-281.75],4211],
    [22.56,23.13,23.83,23.84],null,1.63);
  hall(high,theatre,[highDoor,[-139.1,-278.3],[-139.1,-286.6],[-139.9,-289.45]],
    upper,null,1.8);

  // The open deck has continuous upstands, slim metal rails and a
  // translucent canopy. Keep the lower deck open at the side path.
  const glass = material(0x8fbab9);
  glass.transparent = true;
  glass.opacity = .42;
  glass.depthWrite = false;
  function span(a,b,h0,h1,width,kind,rails=false) {
    const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
    const yaw=Math.atan2(dx,dz), x=(a[0]+b[0])/2, z=(a[1]+b[1])/2;
    const slab = new THREE.BoxGeometry(width,.16,len);
    const v = slab.attributes.position;
    const along = Array.from({length:v.count},(_,i)=>.5+v.getZ(i)/len);
    slab.rotateY(yaw).translate(x,0,z);
    for (let i=0;i<v.count;i++) {
      const floor = h0+(h1-h0)*along[i];
      // Fill risers down to the hillside, leaving suspended decks open below.
      const base = kind === 'passage' ? floor-.16
        : Math.min(floor-.2,surfaces.terrain(v.getX(i),v.getZ(i))-.05);
      v.setY(i,v.getY(i)<0 ? base : floor);
    }
    slab.computeVertexNormals();
    const mesh = new THREE.Mesh(slab,tile);
    root.add(mesh);
    // Only index the top face. The soffit is never a second walking plane.
    const {start, count: size} = slab.groups[2]; // BoxGeometry +Y
    surfaces.add({attributes:slab.attributes,index:{array:slab.index.array.subarray(start,start+size)}},kind);
    if (!rails) return;
    const count=Math.ceil(len/2.5);
    for (const side of [-1,1]) {
      const u=x+side*dz/len*(width/2-.05), w=z-side*dx/len*(width/2-.05);
      panel(u,h0-.1,w,yaw,.11,.27,len,frame);
      panel(u,h0+.41,w,yaw,.055,.82,len,glass);
      panel(u,h0+.86,w,yaw,.1,.075,len,frame);
      panel(u,h0+2.36,w,yaw,.12,.15,len,frame);
      for (let j=0;j<=count;j++) {
        const t=j/count-.5;
        panel(u+t*dx,h0+1.17,w+t*dz,yaw,.085,2.34,.085,frame);
        // Carry the canopy posts down to the existing lower span.
        const below = deck(x+t*dx,z+t*dz);
        if (j>0 && j<count && below<h0 && Number.isFinite(below))
          panel(u+t*dx,(below+h0)/2,w+t*dz,yaw,.085,h0-below,.085,frame);
        if (side===1) panel(x+t*dx,h0+2.38,z+t*dz,yaw,width,.08,.12,steel);
      }
    }
    panel(x,h0+2.41,z,yaw,width,.04,len,glass);
  }
  span(lowDoor,highDoor,upper,upper,1.78,'passage',true);
  span(node(3356),highDoor,slab(3356,3355),22.56,1.62,'passage');
  // The mapped approach to Mong also passes under the high block.
  hall(high,theatre,[[-132.96,-285.39],3358,[-137.2,-288.78]],
    [24.19,24.75,25.38],null,1.52);
  const junction=[-140.4,-292];
  span([-139.9,-289.45],junction,upper,26.73,1.43,'path');
  span([-137.2,-288.78],junction,25.38,26.73,1.43,'path');
  span(junction,node(579),26.73,27.4,1.43,'path');
  // Outdoor stairs descend from the recessed southeast entrance towards
  // the courtyard, then the path follows the gap beside Pommerenke.
  const top=[-111.45,-246.83], bottom=[-110.1,-245.36];
  const at = t => top.map((value,k)=>value+(bottom[k]-value)*t);
  for (let j=0;j<8;j++) {
    const y = 15.55-.176*j;
    span(at(j/8),at((j+1)/8),y,y,1.9,'steps');
    const [x,z]=at((j+.5)/8);
    const yaw=Math.atan2(bottom[0]-top[0],bottom[1]-top[1]);
    for (const side of [-1,1]) {
      // Leave the inside of the turn clear where the path joins sideways.
      if (side===-1 && j>=6) continue;
      const u=x+side*.91*Math.cos(yaw), v=z-side*.91*Math.sin(yaw);
      const base=surfaces.terrain(u,v)-.1;
      panel(u,(base+y)/2,v,yaw,.125,y-base+.18,.26,tile);
      panel(u,y+.39,v,yaw,.055,.8,.055,frame);
      panel(u,y+.8,v,yaw,.075,.08,.32,steel).rotateX(.61);
    }
  }
  span(bottom,[-112.67,-243.78],14.27,14.54,1.45,'path');
  span([-112.67,-243.78],[-114.85,-243.7],14.54,14.91,1.45,'path');
  span([-114.85,-243.7],node(88),14.91,16.66,1.45,'path');

  const shaw=deck(-546.15,-631.72);
  hall('yat-sen-hall','Yat Sen Hall · residents',
    [[-546.15,-629.58],[-546.15,-625],[-539,-621],[-536.5,-608.4],4297],shaw,null,1.5);
  hall('shaw-hostel-ii-low','Hostel II · residents',
    [[-546.15,-634.3],[-546.15,-638],[-543.55,-642]],shaw,{lift:'shaw',to:'Hostel bridge'});
  hall('shaw-hostel-ii-low','Hostel II · residents',
    [4233,[-543.55,-642]],[17.5,18.72],{lift:'shaw',to:'North exit'});

  // Join the path to the curb at Mong’s east exit. The other end of
  // Engineering Bridge has a full level return in engineering-walk.js.
  function apron(x,z,y,slope) {
    const geo = new THREE.PlaneGeometry(.84,1.12).rotateX(-Math.PI/2);
    const v = geo.attributes.position;
    for(let i=0; i<v.count; i++) v.setY(i,v.getX(i)*slope);
    geo.translate(x,y,z);
    geo.computeVertexNormals();
    root.add(new THREE.Mesh(geo,tile));
    surfaces.add(geo,'path');
  }
  apron(-143.1,-293.75,27.46,.14);
  apron(-145.52,-293.73,27.27,.15);

  // Mapped covered walks (985480337/336 and 1018457592). Fit the
  // passage floors to the outside paths, keeping the side walls solid.
  const north = toScene(43.5, 1865.8), south = toScene(43.5, 1879.2);
  hall('benjamin-franklin-centre', 'Benjamin Franklin Centre', [north, south],
    [43.38, 42.63], null, 1.64);
  // Keep both edges of the sloping floor clear of the crossfall at the
  // north door, while staying within a single step of the two landings.
  hall('chung-chi-admin', 'Chung Chi College Administration', [3252, 3082],
    [10.30, 11.01], null, 1.6);

  // The unpaid concourse crosses under the tracks (MTR University layout).
  // Cut just the station shell on the surveyed pedestrian axis, way 1228641962.
  // Follow the whole axis from the A-side turn to the public exit by B.
  // Its width is three survey metres and the soffit clears the track slab.
  hall('University Station', 'University Station · public passage',
    [3361,3362], .161, null, 1.65, .73);

  for (const [id,boxes] of cuts) {
    cutOpenings(THREE, id === 'University Station' ? station : landmarks.getObjectByName(id), boxes);
  }
  landmarks.add(root);
  root.updateWorldMatrix(true,true);

  function locate(p,eye) {
    const feet=p.y-eye+stationDrop(p.x,p.z);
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
  // Select the corridor by the incoming edge. A height interpolated
  // between different lift stops can put a walker inside a floor slab.
  function landingHeight(x,z,from,to) {
    const ceiling = landings.get(from)?.get(to);
    if (ceiling == null) return;
    const height = surfaces.height(x,z,ceiling-stationDrop(x,z),'passage');
    return Number.isFinite(height) ? height : surfaces.height(x,z,Infinity,null,'bridge');
  }
  return { locate, lifts, landingHeight };
}
