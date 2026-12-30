// Hyatt Regency Sha Tin. Points are [x, z] in the station scene. The two
// edges of the ramp follow LandsD 7-NE-22D-6/11. The last column is the
// centre grade in mPD. Reference the survey to the existing street joint.
import { paveSlab } from '../campus-asphalt.js';

const street = .155;
const level = mPD => street + (mPD - 7.13) * .55;
export const HYATT_DECK = level(15.309);
export const HYATT_SOFFIT = level(11.747);

const sections = [
  [32.32, 61.58, 32.99, 54.10, 7.13],
  [34.33, 61.58, 34.92, 54.98, 7.40],
  [36.34, 61.59, 36.90, 55.34, 7.80],
  [38.35, 61.60, 38.87, 55.69, 8.15],
  [40.24, 61.61, 40.93, 56.05, 8.55],
  [42.13, 61.68, 42.99, 56.42, 8.91],
  [44.00, 62.04, 45.03, 56.78, 9.29],
  [45.38, 62.50, 47.31, 57.47, 9.73],
  [47.05, 63.26, 49.26, 58.32, 10.16],
  [48.38, 64.10, 51.26, 59.42, 10.64],
  [49.48, 64.91, 53.22, 60.80, 10.99],
  [50.94, 66.28, 54.73, 62.11, 11.37],
  [51.94, 67.38, 56.31, 63.83, 11.74],
  [52.90, 68.54, 57.69, 65.71, 12.12],
  [54.06, 70.18, 58.74, 67.42, 12.43],
  [54.59, 71.87, 59.72, 69.37, 12.75],
  [54.92, 73.14, 60.56, 71.64, 13.01],
  [55.24, 74.60, 61.09, 73.90, 13.30],
  [55.42, 76.08, 61.32, 76.24, 13.74],
  [55.33, 78.08, 61.36, 78.24, 14.23],
  [55.07, 79.61, 61.22, 80.55, 14.71],
  [54.72, 80.81, 60.92, 83.11, 15.00],
  [53.76, 82.58, 60.68, 85.15, 15.18],
  [53.26, 83.10, 60.45, 87.15, 15.309],
];
const stone = 0xba9679, coping = 0xe3d7c2, shadow = 0x765c48, glass = 0x213f45;
const kerb = 0xdad4c5, white = 0xf6f4e8;
const mix = (a,b,t) => a.map((v,i) => v + (b[i]-v)*t);
const raise = ([x,z,y],dy) => [x,z,y+dy];
const at = (points,y) => points.map(([x,z]) => [x,z,y]);
const loop = pts => [...pts,pts[0]];
const arc = (x,z,r,n,a=0,b=2*Math.PI) => Array.from({length:n+1},(_,i) => {
  const t = a+(b-a)*i/n;
  return [x+r*Math.cos(t),z+r*Math.sin(t)];
});

// Keep only the actual paving triangles in the walk index. The vertical
// masonry, columns and glass go through the normal wall collision pass.
export function hyattDrive(THREE) {
  const root = new THREE.Group();
  root.name = 'hyatt-arrival';
  const deck = HYATT_DECK;
  const colors = new Map();
  function batch(name, walkDeck) {
    const road = walkDeck === 'campus-roads';
    const positions = [], rgb = [];
    function face(color,...points) {
      if (!road && !colors.has(color)) colors.set(color,new THREE.Color(color));
      const c = colors.get(color);
      for (let i=1; i<points.length-1; i++) {
        for (const [x,z,y] of [points[0],points[i],points[i+1]]) {
          positions.push(x,y,z);
          if (!road) rgb.push(c.r,c.g,c.b);
        }
      }
    }
    function finish() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      if (!road) geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo,road ? paveSlab(THREE,geo) : new THREE.MeshStandardMaterial({
        vertexColors:true,side:THREE.DoubleSide,roughness:.85,
      }));
      m.name = name;
      if (walkDeck) m.userData.walkDeck = walkDeck;
      m.receiveShadow = true;
      m.castShadow = !walkDeck;
      root.add(m);
    }
    return {face,finish};
  }
  const drive = batch('hyatt-paving','campus-roads');
  const walk = batch('hyatt-pavements','campus-sidewalks');
  const beds = batch('hyatt-islands','campus-road-islands');
  const body = batch('hyatt-podium');
  function fill(layer,ring,y,color,holes=[]) {
    const outline = points => points.map(([x,z]) => new THREE.Vector2(x,z));
    const vertices = at(ring.concat(...holes),y);
    for (const [a,b,c] of THREE.ShapeUtils.triangulateShape(outline(ring),holes.map(outline))) {
      layer.face(color,vertices[a],vertices[b],vertices[c]);
    }
  }
  function strip(layer,left,right,color) {
    for (let i=1;i<left.length;i++) layer.face(color,left[i-1],right[i-1],right[i],left[i]);
  }
  function wall(points,bottom,top,color) {
    strip(body,at(points,bottom),at(points,top),color);
  }
  function block(points,bottom,top,color,layer=body) {
    wall(loop(points),bottom,top,color);
    fill(layer,points,top,color);
  }
  // A run of narrow slabs, including the cap and both vertical faces.
  function beam(a,b,w,h,color) {
    const dx=b[0]-a[0], dz=b[1]-a[1];
    const k=w/(2*Math.hypot(dx,dz));
    const corners = [a,b,b,a].map(([x,z,y],i) => {
      const side = i<2 ? k : -k;
      return [x+dz*side,z-dx*side,y];
    });
    const top=corners.map(p=>raise(p,h));
    strip(body,loop(corners),loop(top),color);
    body.face(color,...top);
    body.face(color,...corners);
  }
  function line(path,y,width,height,color) {
    const p=at(path,y);
    for(let i=1;i<p.length;i++) beam(p[i-1],p[i],width,height,color);
  }
  function post(x,z,y,w,h,color) {
    beam([x-w/2,z,y],[x+w/2,z,y],w,h,color);
  }
  function arrow(x,z,angle,y) {
    const c=Math.cos(angle),s=Math.sin(angle);
    fill(body,[[-.1,-1],[.1,-1],[.1,.17],[.41,.01],[0,1],[-.41,.01],[-.1,.17]]
      .map(([u,v])=>[x+c*u+s*v,z-s*u+c*v]),y+.02,white);
  }
  function parking(a,b,n,depth,y) {
    const dx=b[0]-a[0],dz=b[1]-a[1],k=depth/Math.hypot(dx,dz);
    const back = [a,b].map(([x,z])=>[x-k*dz,z+k*dx]);
    line(back,y+.014,.05,.006,white);
    for (let j=0;j<=n;j++) {
      line([mix(a,b,j/n),mix(...back,j/n)],y+.014,.055,.006,white);
    }
  }
  const inner = sections.map(([x,z,,,h])=>[x,z,level(h)]);
  const outer = sections.map(([,,x,z,h])=>[x,z,level(h)]);
  const inset = k => inner.map((p,i)=>mix(p,outer[i],k));
  strip(drive,inner,outer);
  // Narrow raised pavement on the inside of the bend. Continue it past
  // the flared mouth. The last slab is flush with the hotel forecourt.
  const lip=pts=>pts.map((p,i)=>raise(p,i===0 || i===pts.length-1 ? .01 : .075));
  const edge=inset(.195);
  strip(walk,lip(inner),lip(edge),kerb);
  strip(body,edge,lip(edge),coping);
  strip(body,lip(inset(.14)).map(p=>raise(p,.004)),lip(inset(.15)).map(p=>raise(p,.004)),0xa69a86);
  const top = inner.map(([x,z],i)=>[x,z,level(i<15?16.765:16.64)]);
  strip(body,inner,top,stone);
  const high = top.map((p,i)=>mix(p,[...outer[i].slice(0,2),p[2]],.047));
  strip(body,top,high,coping);
  strip(body,high,inner.map((p,i)=>mix(p,outer[i],.047)),stone);
  const border=outer.map(p=>raise(p,.63));
  // Leave a clear opening where service way 804319426 ducks under
  // the eastern bend. Its sloped ceiling follows the vehicle slab.
  const lower=outer.map(p=>raise(p,-.24));
  const course=outer.map(p=>raise(p,-.14));
  strip(body,course,border,stone);
  strip(body,lower,course,shadow);
  for (const run of [lower.slice(0,12),lower.slice(16)]) {
    strip(body,at(run,-.55),run,stone);
  }
  for (const i of [11,16]) {
    beam(raise(lower[i],-3.5),raise(mix(lower[i],inner[i],.75),-3.5),.23,3.5,stone);
  }
  strip(body,lower.slice(11,17),inner.slice(11,17).map(p=>raise(p,-.24)),0x6d645b);
  strip(body,at(inner,-.55),inner,stone);
  for (let i=1;i<inner.length;i++) {
    const a=outer[i-1],b=outer[i];
    beam(a,b,.26,.63,stone);
    beam(raise(a,.63),raise(b,.63),.3,.06,coping);
    // Light stone courses cross the two lanes in the daylight atlas.
    if (i%2===0 && i<17) {
      const start=mix(inner[i-1],a,.2), end=mix(inner[i],b,.2);
      const band = t=>[raise(mix(start,end,t),.012),raise(mix(a,b,t),.012)];
      strip(body,band(.36),band(.57),0xc6b9a3);
    }
  }

  // The teardrop and the inside wall form the boundary of the upper
  // platform. Share the final ramp section exactly with the flat apron.
  const island = [[54.59,71.87],[48.76,76.36],[48.34,75.97],[47.28,77.12],
    [46.97,78.48],[46.95,79.69],[47.21,81.06],[48.07,82.44],[49.25,83.4],
    [50.73,83.86],[52.07,83.72],[53.26,83.10]];
  const turn = arc(48.02,122.56,6.79,32,-.08,Math.PI+.355);
  const outside = [[60.45,87.15],[55.5,116.63],...turn];
  const apron = [[26.64,61.95],...inner.slice(0,15),...island,...outside,
    [28,120.2],[27.87,115.45],[47.32,113.64],[46.34,107.56],[44.72,101.2],
    [43.16,96.61],[41.16,91.61],[42.31,91.1],[38.16,83.39],
    [33.34,76.44],[27.94,70.29],[22.45,65.25],[24.8,64.28],[25.76,63.33]];
  const circles = [[39.52,69.22,2.62],[48.02,122.56,3.04]];
  const rings = circles.map(([x,z,r]) => arc(x,z,r,40).slice(0,-1));
  fill(drive,apron,deck,null,rings);
  // The western pool shares the garden terrace. Continue the podium
  // under the existing water and coping, meeting the upper garden path.
  const pool=[[13.54,69.11],[24,69.11],[24,111.99],
    [16.3,113.93],[11.3,113.7],[5.2,111.45],[.8,108.1],[-4.1,92.8],
    [-3.8,88.23],[.94,79.02],[.94,73.22],[9.38,70.3],[8.76,68.52],[12.88,67.14]];
  fill(walk,pool,deck-.05,0xd1c4ab);
  wall(loop(pool),-.6,deck-.05,stone);
  line(pool.slice(5),deck-.05,.23,.65,coping);
  const parapet = [[26.64,61.95],...inner.slice(0,15),...island];
  line(parapet,deck,.26,.72,stone);
  line(parapet,deck+.72,.3,.055,coping);
  line(parapet.slice(0,17),deck+.775,.1,.045,0x6d6255);
  const planting = [...island,...inner.slice(16,-1).reverse()];
  fill(body,planting,deck+.72,0x456736);
  // Tan fascia, recessed service openings and metal rail along the side
  // of the drive visible from Tolo Highway.
  wall(outside,-.6,deck+.22,stone);
  line(outside,deck+.21,.29,.065,coping);
  line(outside,deck+.6,.07,.058,0x4e5552);
  line(outside,deck+.44,.045,.035,0x696e65);
  for(let i=1;i<outside.length;i++) {
    const a=outside[i-1], b=outside[i];
    const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.75);
    for (let j=0;j<count;j++) post(...mix(a,b,j/count).slice(0,2),deck+.2,.065,.45,0x4e5552);
  }
  for(let j=0;j<7;j++) {
    const ends=[j+.075,j+.925].map(k=>mix(outside[0],outside[1],k/7));
    line(ends,.43,.08,2.63,0x34413e);
    for(let i=0;i<6;i++) line(ends,.64+.4*i,.11,.07,0x6d7871);
    line(ends,3.04,.22,.12,shadow);
  }
  // Lobby and garden turning heads, including the two planted centres.
  for (const [i,[x,z,r]] of circles.entries()) {
    const ring=rings[i];
    block(ring,deck,deck+.1,0x648548,beds);
    line(loop(ring),deck+.1,.15,.055,coping);
    line(arc(x,z,r+.24,40),deck+.016,.07,.006,white);
  }
  // Dark basin, narrow lawn and the two concentric pale bands.
  block(arc(39.52,69.22,1.64,36).slice(0,-1),deck+.1,deck+.63,0x465054);
  fill(body,arc(39.52,69.22,1.49,36).slice(0,-1),deck+.64,0x47767c);
  line(arc(39.52,69.22,6.85,64),deck+.011,.22,.005,0xd3c5ae);
  line(arc(39.52,69.22,9.25,32,-.8,1.89),deck+.011,.13,.005,0xd3c5ae);
  arrow(39.8,64.56,Math.PI/2,deck);
  arrow(44.02,70.85,-.36,deck);
  arrow(35.59,72.18,-2.45,deck);
  arrow(48,127.45,-Math.PI/2,deck);
  arrow(48,117.8,Math.PI/2,deck);
  arrow(51.06,108.29,0,deck);
  arrow(53.07,108.64,Math.PI,deck);
  // Three marked spaces face the planting. The two short strokes to
  // the south are directional arrows, not a second row of parking.
  parking([47.62,73.75],[51.18,70.98],3,2.22,deck);
  arrow(43.87,83.8,-.5,deck);
  arrow(45.69,82.53,2.64,deck);
  line([[43.48,85.43],[48.46,83.39]],deck+.013,.15,.006,coping);
  line([[36.59,75.22],[41.2,82.8],[44.7,88.2]],deck+.014,.084,.006,white);
  // Planted verge where the ramp levels out and the south wing begins.
  const bed=[[58.94,88.78],[57.38,89.85],[55.58,92.52],[54.85,95.36],
    [55.21,98.57],[56.57,100.64],[57.71,101.55]];
  block(bed,deck,deck+.18,kerb);
  fill(body,bed,deck+.2,0x658345);

  // The canopy curves back over the turning head. The underside of the
  // source mesh spans this arc with one chord, so use the fascia for the
  // outline. The first pier is square to the CYT wall, not the garage.
  const lipEdge = [[12.88,67.13],[12.32,65.51],[14.83,64.76],[16.2,64.3],
    [17.36,65.02],[18.55,65.43],[19.82,65.63],[21.11,65.58],[22.37,65.29],
    [23.55,64.78],[24.61,64.05],[25.53,63.13],[26.49,61.55],[32.02,61.57]];
  const portal = [...lipEdge,[31.99,69.15],[13.54,69.11]];
  const soffit = HYATT_SOFFIT;
  block(portal,soffit,deck-.025,stone);
  fill(body,portal,soffit-.005,0x756c62);
  line(lipEdge,deck-.025,.22,.745,stone);
  line(lipEdge,deck+.72,.24,.055,coping);
  line(lipEdge,soffit,.09,.076,shadow);
  line(lipEdge,level(13.437),.032,.023,0x967b65);
  // Return into the retaining wall at the foot of the incline.
  wall([[32.02,61.57],[32.32,61.58]],-.4,deck,stone);
  wall([[32.02,61.57],[31.99,69.15],[13.54,69.11],[12.88,67.13]],-.4,soffit,stone);
  const piers = [
    [[17.45,65.74],[17.14,66.43],[17.91,66.77],[18.21,66.08]],
    [[23.74,66.02],[22.9,66.04],[22.92,66.8],[23.76,66.77]],
  ];
  for (const column of piers) {
    block(column,-.3,soffit,stone);
    line(loop(column),.21,.053,.19,shadow);
    for (const y of [.92,1.63,2.34]) line(loop(column),y,.017,.015,0x967b65);
  }
  // The back wall is surveyed. The position of the glazed bay between
  // the columns is an estimate. End the public walk outside the glazing.
  function panel(x,u,z,y,h,w,color) {
    line([[x,z],[u,z]],y,w,h,color);
  }
  panel(24.1,31.75,69,.16,soffit-.16,.16,0x20292b);
  for (let j=0;j<10;j++) panel(24.13,31.72,68.9,.38+.225*j,.044,.058,0x414b4b);
  for (const x of [15.15,18.4,20.55,22.7,25.8,29.5]) {
    panel(x-.45,x+.45,67.55,soffit-.058,.045,.142,0xffe8c0);
  }
  const bronze = 0x8b7f6a;
  panel(17.8,23.3,68.98,.22,2.29,.11,glass);
  panel(17.76,23.34,68.91,2.48,.115,.22,bronze);
  panel(17.8,23.3,68.9,1.93,.066,.13,bronze);
  panel(17.8,23.3,68.9,.23,.105,.13,bronze);
  for (const x of [17.8,18.7,19.64,20.55,21.46,22.4,23.3]) {
    post(x,68.91,.22,.057,2.27,bronze);
  }
  for (const x of [20.4,20.7]) post(x,68.81,.78,.042,.56,coping);
  panel(19.49,21.61,68.49,.237,.008,.74,0x474343);
  // Horizontal grilles in the curved wall overlooking the ramp. Keep
  // every slat on the pavement-facing surface as the ramp turns.
  function grille(start,end,y,h,n) {
    for (let i=Math.floor(start);i<end;i++) {
      const a=high[i], b=high[i+1];
      const w=[mix(a,b,Math.max(0,start-i)),mix(a,b,Math.min(1,end-i))];
      line(w,y,.052,h,0x394445);
      for (let j=0;j<n;j++) line(w,y+(j+.35)*h/n,.086,.034,0x7e827b);
    }
  }
  for(const [a,b] of [[.5,1.6],[2.55,3.15],[3.5,4.6],[5.5,6.7]]) grille(a,b,.42,1.32,9);
  grille(2.03,2.42,.18,1.58,0);
  for(const [a,b] of [[2.45,3.15],[5.65,6.65],[9.68,10.36]]) grille(a,b,3.69,.32,3);

  // The entrance loop is distinct from the upper ramp. Use one kerb
  // outline for both the asphalt and the curving outer footway.
  const kerbEdge = [[24.7,52.25],[25.25,53.84],[26.17,59.88],[25.53,61.49],
    [24.63,62.73],[23.11,63.86],[21.72,64.28],[20.38,64.45],[18.41,64.17],
    [16.58,63.31],[15.31,62.28],[14.48,60.83],[13.98,58.52],[14.32,54.06],
    [15.39,52.73],[17.23,51.67],[18.37,51.49],[21.79,52.1]];
  const fork = [[23.48,52.67],kerbEdge[1]];
  const junction = [[31.32,43.3],[36.06,45.62],[34.71,51.09],
    [33.44,52.22],outer[0],inner[0],[32,68.94],[15.3,68.94],...kerbEdge.slice(10),
    ...fork,[26.18,52.83],[25.9,50.53],[25.23,45.65]];
  const islandEdge = [[20.2,54.95],[21.17,54.65],[22.09,54.88],[22.48,55.55],
    [22.42,56.48],[22.06,57.02],[22.24,57.68],[22.46,58.81],[22.16,59.95],
    [21.39,60.88],[20.35,61.38],[19.21,61.31],[18.13,60.78],[17.41,59.8],
    [17.2,58.48],[17.48,57.28],[18.09,56.37],[19.04,55.58]];
  fill(drive,junction,.18,null,[islandEdge]);
  block(islandEdge,street,.28,0x4a633c,beds);
  line(loop(islandEdge),.24,.12,.074,kerb);
  arrow(15.79,57.98,3.03,.18);
  arrow(21.18,63.09,-1.67,.18);
  arrow(24.14,57.95,.14,.18);
  // Two halves of the speed hump at the start of the incline.
  for (const [a,b] of [[[26.22,50.58],[28.83,51.15]],[[29.62,51.33],[32.72,52.02]]]) {
    for (let j=0;j<12;j++) line([mix(a,b,j/12),mix(a,b,(j+1)/12)],.181,.28,.028,j%2 ? 0xf6c043 : 0x24272a);
  }
  const median = [[29,50.56],[29.91,47.25],[30.35,47.41],[29.48,50.7]];
  block(median,.18,.266,kerb,beds);
  line([[23.37,52.89],[22.78,54.56]],.18,.21,.076,kerb);

  // Carry the pavement past the garage and along the CYT return to the
  // lower entrance. A continuous apron between the piers is walkable.
  const outerWalk = [[25.13,45.58],[26.08,50.94],[27.55,60.18],[26.29,62.43],
    [24.04,65.11],[23.93,69.09],[13.54,69.09],[11.57,62.6],[11.31,59.75],
    [9.05,56.77],[7.27,52.53],[3.09,47.92],[2.26,47.18]];
  const footway = [[23.97,45.7],...kerbEdge.slice(0,16),[16.46,50.43],[11.73,47.77],
    [7.09,46.24],[4.91,45.16],[2.26,45.34]];
  const forecourt=[...outerWalk,...footway.slice().reverse()];
  block(forecourt,.015,.222,0xd4cbbb,walk);
  // Ease down to the CYT vestibule along the first two paving panels.
  strip(walk,[[1.35,46.05,.033],[2.26,47.18,.222]],
    [[2.2,44.5,.033],[2.26,45.34,.222]],0xd4cbbb);
  line(kerbEdge.slice(1,16),.221,.133,.014,kerb);
  fill(walk,[[26.13,59.25],[32.72,59.55],[32.28,60.98],[26.5,60.67]],.22,kerb);
  // Flush stone bands guide the eye round the pillars. Keep the ramp
  // connection, the public turning loop and the CYT lobby thresholds open.
  for (const z of [67.07,68.09]) panel(14.13,23.91,z,.222,.006,.064,0xb9af9e);
  for (let x=14.5;x<23.95;x+=1.02) line([[x,66.92],[x,68.86]],.223,.018,.004,0xaea598);
  const seam = [[3,46.31],[7.94,50.94],[10.91,56.64],[12.51,59.98],[13.06,62.4],[15.23,66.89]];
  line(seam,.222,.103,.006,0xb2a38e);
  for (const [a,b] of [[[8.18,54.92],[13.23,52.39]],[[9.53,57.69],[13.79,56.14]],
    [[11.67,60.76],[14.18,60.02]],[[12.16,63.56],[14.98,62.41]],
    [[12.84,65.48],[15.96,63.36]]]) line([a,b],.223,.023,.004,0xb4aa97);
  // The two trees on the station side grow on a separate paved island.
  const clump = [[14.09,48.73],[15.69,46.91],[19.23,47.06],[23.39,47.41],
    [23.95,49.68],[22.09,50.74],[17.01,50.09],[15.05,49.62]];
  block(clump,.013,.31,0x535e3a,beds);
  line(loop(clump),.29,.17,.079,kerb);
  // Share the entire edge with the road at the fork, including the
  // triangular return where the two paths meet behind the trees.
  const treeWalk = [[13.03,45.77],[16.5,45.72],[19.48,45.67],[21.5,45.88],[24.31,46.15]];
  fill(walk,[...treeWalk,[25.02,51.06],
    ...fork.slice().reverse(),...kerbEdge.slice(15).reverse(),[12,47.84]],.205,0xc5bdb1);
  // Ease the east approach up from the CYT paving alongside the curved
  // interchange kerb. Leave the yellow lines on the carriageway.
  strip(walk,[[11.5,43.48,.02],[13.03,43.85,.032],[16.5,44.99,.154],
    [19.48,45.49,.166],[21.5,45.67,.18],[24.31,45.57,.205]],
    [[11.5,44.9,.02],...at(treeWalk,.205)],0xc5bdb1);
  // Raised planting between the parking aisle and ramp, shaped to
  // leave the lane and the service portal clear at the eastern end.
  const verge = [[33.44,52.22],[34.71,51.09],[37.4,51.18],[45.17,53.12],
    [52.64,54.89],[55.4,56.42],[56.18,58.47],[54.24,60.77],[51.36,58.83],
    [48.03,56.96],[43.92,55.78],[36.32,54.62],[33.88,53.91]];
  block(verge,-.18,.37,0x566438,beds);
  line(loop(verge),.29,.15,.13,stone);
  // The ground-level branch goes under the ramp. End it at the shaded
  // garage, well short of the public arrival above.
  const branch = [[53.65,50.2],[58.9,55.27],[59.7,57.74],[58.8,60.8],
    [55,64.9],[52.3,67.86],[55.55,70.41],[61.06,64.45],[63.58,60.8],
    [63.96,56.6],[62.57,53.32],[56.7,47.31]];
  fill(drive,branch,street+.02);
  line(branch.slice(0,6),street,.15,.11,kerb);
  line(branch.slice(6),street,.15,.11,kerb);
  const mouth = [[51.97,67.42],[55.58,70.53]];
  line(mouth,-.2,.32,2.77,0x182729);
  for (let j=0;j<7;j++) line(mouth,.27+.28*j,.36,.035,0x485459);

  // Short-stay bays by the station. Keep the mouth of the service
  // road and the pedestrian crossing clear.
  const yard=street+.065;
  fill(drive,[[35.21,40.4],[38.47,29.72],[55.26,34.05],[55.66,46.17],
    [53.67,48.91],[47.49,48.73],[38.54,46.51],[35.58,44.47]],yard);
  parking([40.58,37.48],[54.38,40.92],10,-2.79,yard);
  parking([39.76,40.97],[53.56,44.41],10,2.79,yard);

  // Upper pedestrian edge and arrival canopy. The soffit undulates over
  // the entry while the edge fastened to the glass stays at 22.063 mPD.
  const path = [[22.6,65.25],[28.07,70.17],[33.55,76.36],[38.48,83.32],
    [42.55,91.19],[41.44,91.73],[43.41,96.53],[45.01,101.32],[46.69,107.6],
    [47.66,113.82],[28,116.41]];
  const curb = [[24.43,64.57],[29.4,68.97],[35.12,75.06],[40.04,82.33],
    [44.66,91.88],[43.74,92.31],[45.3,96.16],[46.84,100.79],[48.52,107.22],
    [49.83,115.7],[28,118.57]];
  strip(walk,at(path,deck+.071),at(curb,deck+.071),kerb);
  wall(curb,deck,deck+.07,coping);
  line(curb,deck+.068,.13,.015,coping);
  const front = [[28.62,67.29,22.063],[29.76,68.16,22.224],[30.64,68.84,22.348],
    [31.67,69.84,22.58],[32.69,70.83,22.808],[33.43,71.74,22.808],[34.34,72.86,22.808],
    [35.06,74,22.585],[35.83,75.22,22.348],[36.63,76.44,22.205],[37.41,77.65,22.063],
    [38.24,78.82,22.063],[39.08,80,22.063]].map(([x,z,h])=>[x,z,level(h)]);
  const rear = front.map(([x,z])=>[x-2.33,z+1.79,level(22.063)]);
  const below=p=>raise(p,-.154);
  strip(body,front,rear,0x687476);
  strip(body,front.map(below),rear.map(below),0x364343);
  strip(body,front,front.map(below),0xd2d7d4);
  for(let i=1;i<front.length;i++){
    beam(below(front[i-1]),below(front[i]),.095,.05,0x273a3f);
    for(let j=0;j<3;j++){
      const a=mix(below(front[i-1]),below(front[i]),j/3);
      const b=mix(below(rear[i-1]),below(rear[i]),j/3);
      beam(raise(a,-.038),raise(b,-.038),.045,.038,0x1b2b2f);
    }
  }
  for(const i of [0,front.length-1]) beam(below(front[i]),below(rear[i]),.095,.154,coping);

  // The road edge is screened by trees in the aerial. Keep trunks
  // outside the walkway, the returning lanes and the service opening.
  function tree(x,z,y,r,shade,palm=false) {
    const h = r*(palm ? 2.25 : 1.55);
    post(x,z,y,.14*r,h,0x695336);
    const crown = new THREE.IcosahedronGeometry(r,0);
    const v=crown.attributes.position;
    for(let j=0;j<v.count;j+=3) {
      const pts=[j,j+1,j+2].map(i=>[x+v.getX(i),z+v.getZ(i),y+h+.69*v.getY(i)]);
      body.face(shade,...pts);
    }
    if(palm) for(let i=0;i<9;i++) {
      const a=2*Math.PI*i/9, dx=r*Math.cos(a), dz=r*Math.sin(a);
      const mid=[x+dx,z+dz,y+h+.36*r];
      const end=[x+dx*1.42,z+dz*1.42,y+h-r*(.45+.15*(i%3))];
      const l=[mid[0]+dz*.31,mid[1]-dx*.31,mid[2]-.23];
      const b=[mid[0]-dz*.31,mid[1]+dx*.31,mid[2]-.23];
      for(const pt of [l,b]) body.face(i%2?0x4c7d3e:shade,[x,z,y+h],pt,end,mid);
    }
  }
  tree(56.46,95.44,deck+.2,1.64,0x326734);
  tree(57.29,92.53,deck+.2,1.22,0x517833);
  // Broad crowns on the lower court, fan palms at the ramp. Reuse one
  // unit mesh for the clipped hedge and the overlapping leaf clusters.
  const leaves = new THREE.IcosahedronGeometry(1,0).attributes.position;
  function shrub(x,z,y,r,h,color) {
    for (let j=0;j<leaves.count;j+=3) {
      body.face(color,...[j,j+1,j+2].map(i=>[x+r*leaves.getX(i),z+r*leaves.getZ(i),y+h*leaves.getY(i)]));
    }
  }
  function foliage(x,z,y,r,top) {
    const trunk=top-1.15*r;
    post(x,z,y,.148*r,trunk-y,0x67533b);
    shrub(x,z,trunk+.52*r,r,.77*r,0x375f31);
    for(let j=0;j<8;j++) {
      const a=2.4*j+x, dx=.54*r*Math.cos(a), dz=.54*r*Math.sin(a);
      const peak=j%3*.24+.14;
      beam([x,z,trunk-.34*r],[x+dx,z+dz,trunk+.16*r],.07*r,.09*r,0x6d553b);
      shrub(x+dx,z+dz,trunk+r*peak,r*.66,r*.63,[0x567637,0x426833,0x668841][j%3]);
    }
  }
  function hedge(pts,cx,cz,y) {
    for (let i=1;i<pts.length;i++) {
      const [a,b]=[pts[i-1],pts[i]].map(p=>mix(p,[cx,cz],.15));
      const count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.4);
      for (let j=0;j<count;j++) {
        const k=Math.sin(i*1.29+j*2.4);
        shrub(...mix(a,b,j/count),y+.155,.35+.038*k,.27+.042*k,
          [0x7a913f,0x91a04a,0x637d3d,0x729047][(3*j+i)%4]);
      }
    }
  }
  foliage(19.81,58.74,.28,2.43,6.89);
  foliage(20.85,55.88,.28,1.32,2.94);
  foliage(17.1,49.03,.31,2.41,5.43);
  foliage(22.06,49.24,.31,2.48,5.52);
  hedge(loop(islandEdge),20,58.4,.28);
  hedge(loop(clump),19,48.5,.31);
  for (let i=0;i<7;i++) {
    shrub(16.32+i,48.13+.5*Math.sin(i),.52,.63,.39,i%2 ? 0x577639 : 0x6f883d);
  }
  hedge(loop(verge),44,54.7,.37);
  for (const [x,z,r] of [[34.9,52.79,.76],[37.14,52.88,1.51],[40.17,53.56,.74],
    [45.7,54.89,1.33],[48.7,55.84,.99],[52.25,56.93,1.79],[54.31,58.02,1.14]]) {
    tree(x,z,.37,r,0x345e30,true);
  }
  for (const [x,z] of [[50.1,80.8],[51.6,78.4],[53.3,75.98]]) {
    tree(x,z,deck+.72,.99,0x345b38,true);
  }
  for(let j=0;j<71;j++) {
    const z=35.2+j*1.34+1.3*Math.sin(3.5*j);
    const x=(z<73 ? 65.4 : 64.5-(z-73)*.145)+2.22*Math.sin(7*j)+(j%3)*2.5;
    const r=2.28+1.16*Math.sin(j*3.8);
    if (x+r > 73-Math.max(0,z-82)*.19) continue;
    tree(x,z,-.4,r,[0x53743d,0x275739,0x436838,0x365635][j%4]);
  }

  drive.finish();
  walk.finish();
  beds.finish();
  body.finish();
  return root;
}
